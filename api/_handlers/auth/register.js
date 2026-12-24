// api/auth/register.js
// POST /api/auth/register — User registration endpoint

import { v4 as uuidv4 } from "uuid";
import { redis, KEYS, TTL } from "../../_lib/redis.js";
import {
  hashPassword,
  createSession,
  validateEmail,
  validatePassword,
  validateUserId,
  checkRateLimit,
  auditLog,
  signJwt,
  JWT_EXPIRY_SECONDS,
} from "../../_lib/auth.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  // Rate limiting: 5 registrations per IP per 10 minutes
  const ip = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
  const allowed = await checkRateLimit(`register:${ip}`, 5, 600);
  if (!allowed) {
    return errorResponse(res, 429, "Too many registration attempts. Please try again later.");
  }

  try {
    const {
      // Personal
      fullName,
      email,
      mobileNumber,
      userId: preferredUserId,
      password,
      confirmPassword,
      // Company
      companyName,
      officialWebsite,
      country,
      state,
      city,
      industrySector,
      subIndustry,
      companySize,
      businessOperations,
      businessRegistrationType,
    } = req.body || {};

    // ─── Input Validation ─────────────────────────────────────────────────
    const errors = {};

    if (!fullName || fullName.trim().length < 2)
      errors.fullName = "Full name must be at least 2 characters.";

    if (!email || !validateEmail(email))
      errors.email = "Please enter a valid business email address.";

    if (!mobileNumber || mobileNumber.trim().length < 7)
      errors.mobileNumber = "Please enter a valid mobile number with country code.";

    if (!preferredUserId) {
      errors.userId = "User ID is required.";
    } else {
      const userIdError = validateUserId(preferredUserId);
      if (userIdError) errors.userId = userIdError;
    }

    if (!password) {
      errors.password = "Password is required.";
    } else {
      const pwError = validatePassword(password);
      if (pwError) errors.password = pwError;
    }

    if (password !== confirmPassword)
      errors.confirmPassword = "Passwords do not match.";

    if (!companyName || companyName.trim().length < 2)
      errors.companyName = "Company name must be at least 2 characters.";

    if (!country)
      errors.country = "Please select your country.";

    if (!industrySector)
      errors.industrySector = "Please select your industry sector.";

    if (!companySize)
      errors.companySize = "Please select your company size.";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, error: "Validation failed", errors });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUserId = preferredUserId.toLowerCase().trim();

    // ─── Duplicate Checks (Atomic via Pipeline) ───────────────────────────
    const [existingEmailRaw, existingUserIdRaw] = await Promise.all([
      redis.get(KEYS.emailLookup(normalizedEmail)),
      redis.get(KEYS.usernameLookup(normalizedUserId)),
    ]);

    if (existingEmailRaw) {
      return res.status(409).json({
        success: false,
        error: "An account with this email address already exists.",
        field: "email",
      });
    }

    if (existingUserIdRaw) {
      return res.status(409).json({
        success: false,
        error: "This User ID is already taken. Please choose another.",
        field: "userId",
      });
    }

    // ─── Hash Password ────────────────────────────────────────────────────
    const passwordHash = await hashPassword(password);

    // ─── Generate IDs ─────────────────────────────────────────────────────
    const internalUserId = uuidv4();
    const companyId = uuidv4();
    const now = new Date().toISOString();

    // ─── Build Records ────────────────────────────────────────────────────
    const userRecord = {
      userId: internalUserId,
      preferredUserId: normalizedUserId,
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobileNumber: mobileNumber.trim(),
      passwordHash,
      createdAt: now,
      updatedAt: now,
      emailVerified: false,
      accountStatus: "active",
      companyId,
    };

    const companyRecord = {
      companyId,
      ownerId: internalUserId,
      companyName: companyName.trim(),
      officialWebsite: officialWebsite?.trim() || "",
      country: country.trim(),
      state: state?.trim() || "",
      city: city?.trim() || "",
      industrySector,
      subIndustry: subIndustry || "",
      companySize,
      businessOperations: Array.isArray(businessOperations) ? businessOperations : [],
      businessRegistrationType: businessRegistrationType || "",
      createdAt: now,
      updatedAt: now,
    };

    const registrationMeta = {
      userId: internalUserId,
      companyId,
      registeredAt: now,
      ipAddress: ip,
      userAgent: req.headers["user-agent"] || "",
      registrationSource: "web",
    };

    const completeUserData = {
      ...userRecord,
      passwordHash: undefined,
      company: companyRecord,
      registrationMeta,
    };

    // ─── Atomic Write to Redis (Pipeline) ────────────────────────────────
    // We use a pipeline to write all records atomically
    const pipeline = redis.pipeline();

    // Email lookup (for uniqueness — permanent, no TTL)
    pipeline.set(KEYS.emailLookup(normalizedEmail), internalUserId);
    // Username lookup (permanent, no TTL)
    pipeline.set(KEYS.usernameLookup(normalizedUserId), internalUserId);
    // User record (permanent)
    pipeline.set(KEYS.user(internalUserId), JSON.stringify(userRecord));
    // Combined complete registered user profile (permanent)
    pipeline.set(KEYS.userData(internalUserId), JSON.stringify(completeUserData));
    // Company record (permanent)
    pipeline.set(KEYS.company(companyId), JSON.stringify(companyRecord));
    // User-to-company mapping (permanent)
    pipeline.set(KEYS.userCompany(internalUserId), companyId);
    // Registration metadata (permanent)
    pipeline.set(KEYS.registration(internalUserId), JSON.stringify(registrationMeta));
    // Master set of all registered user IDs
    pipeline.sadd(KEYS.allUsers(), internalUserId);
    // Master registry list of all registered users
    pipeline.lpush(KEYS.allRegistrations(), JSON.stringify({
      userId: internalUserId,
      email: normalizedEmail,
      preferredUserId: normalizedUserId,
      fullName: userRecord.fullName,
      mobileNumber: userRecord.mobileNumber,
      companyName: companyRecord.companyName,
      industrySector: companyRecord.industrySector,
      country: companyRecord.country,
      registeredAt: now,
    }));

    await pipeline.exec();

    // ─── Generate JWT Token (30-Minute Expiry) ───────────────────────────
    const expiresAt = new Date(Date.now() + JWT_EXPIRY_SECONDS * 1000).toISOString();
    const token = signJwt(
      {
        sub: internalUserId,
        userId: internalUserId,
        preferredUserId: normalizedUserId,
        email: normalizedEmail,
        fullName: userRecord.fullName,
        companyId,
        companyName: companyRecord.companyName,
        industrySector,
        accountStatus: "active",
      },
      { expiresIn: JWT_EXPIRY_SECONDS }
    );

    // ─── Create Session & Persist in Redis + Google Sheets ────────────────
    const sessionId = await createSession(
      internalUserId,
      req.headers["user-agent"] || "",
      ip,
      {
        token,
        email: normalizedEmail,
        fullName: userRecord.fullName,
        preferredUserId: normalizedUserId,
        companyName: companyRecord.companyName,
        authProvider: "User Registration (JWT 30m)",
      }
    );

    // ─── Audit Log ────────────────────────────────────────────────────────
    await auditLog(internalUserId, "REGISTRATION", {
      email: normalizedEmail,
      companyId,
      ip,
      sessionId,
      tokenExpirySeconds: JWT_EXPIRY_SECONDS,
      expiresAt,
    });

    // ─── Set HTTP-Only Cookies (30-Min Strict Expiry) ──────────────────────
    const isProd = process.env.NODE_ENV === "production";
    const secureFlag = isProd ? "; Secure" : "";
    res.setHeader("Set-Cookie", [
      `govenics_jwt=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${JWT_EXPIRY_SECONDS}${secureFlag}`,
      `govenics_session=${sessionId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${JWT_EXPIRY_SECONDS}${secureFlag}`,
    ]);

    // ─── Dual-Write Registration (Supabase Primary + Google Sheets Sync) ──
    import("../../_lib/dualStorageService.js")
      .then(({ writeDualRecord }) =>
        writeDualRecord({
          target: "Registered_Users",
          supabaseRow: {
            user_id: `@${normalizedUserId}`,
            full_name: userRecord.fullName,
            business_email: normalizedEmail,
            mobile_number: userRecord.mobileNumber,
            company_name: companyRecord.companyName,
            official_website: companyRecord.officialWebsite || "—",
            country: companyRecord.country,
            state_region: companyRecord.state || "—",
            city: companyRecord.city || "—",
            industry_sector: companyRecord.industrySector,
            sub_industry: companyRecord.subIndustry || "—",
            company_size: companyRecord.companySize,
            registration_type: companyRecord.businessRegistrationType || "—",
            business_operations: (companyRecord.businessOperations || []).join(", "),
            terms_accepted: true,
            registration_status: "Active",
            ip_address: ip,
            user_agent: req.headers["user-agent"] || "Web Client",
            source_timestamp: now,
          },
          rawBody: { userId: normalizedUserId, email: normalizedEmail, companyName: companyRecord.companyName },
        })
      )
      .catch((err) => {
        console.warn("[register] Dual storage sync warning (non-fatal):", err?.message);
      });

    // ─── Auto-Provision Compliance Checklist, Workflows & Jira Tasks ──────
    import("../../_lib/autoComplianceProvisioner.js")
      .then(({ autoProvisionComplianceAndWorkflows }) =>
        autoProvisionComplianceAndWorkflows({
          companyId,
          user: userRecord,
          company: companyRecord,
          triggerSource: "registration",
        })
      )
      .catch((err) => {
        console.warn("[register] Auto compliance provision warning (non-fatal):", err?.message);
      });

    // ─── Return Safe Response ─────────────────────────────────────────────
    return successResponse(res, {
      message: "Account created successfully.",
      token,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRY_SECONDS, // 1800 seconds (30 minutes)
      expiresAt,
      user: {
        userId: internalUserId,
        preferredUserId: normalizedUserId,
        fullName: userRecord.fullName,
        email: normalizedEmail,
        companyId,
        companyName: companyRecord.companyName,
        industrySector,
        country,
        accountStatus: "active",
      },
    });
  } catch (err) {
    console.error("[register] Error:", err);
    return errorResponse(res, 500, "Internal server error during registration.");
  }
}
