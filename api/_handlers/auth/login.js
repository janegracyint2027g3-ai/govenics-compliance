// api/auth/login.js
// POST /api/auth/login — Authentication endpoint

import { redis, KEYS, TTL } from "../../_lib/redis.js";
import {
  verifyPassword,
  createSession,
  validateEmail,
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

  const ip = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";

  // Rate limit: 10 login attempts per IP per 15 minutes
  const allowed = await checkRateLimit(`login:${ip}`, 10, 900);
  if (!allowed) {
    return errorResponse(res, 429, "Too many login attempts. Please try again in 15 minutes.");
  }

  try {
    const { identifier, password } = req.body || {};

    if (!identifier || !password) {
      return errorResponse(res, 400, "Email/User ID and password are required.");
    }

    // ─── Look up user by email or userId ──────────────────────────────────
    let userId = null;

    if (validateEmail(identifier)) {
      // Email login
      const normalizedEmail = identifier.toLowerCase().trim();
      userId = await redis.get(KEYS.emailLookup(normalizedEmail));
    } else {
      // Username login
      const normalizedUsername = identifier.toLowerCase().trim();
      userId = await redis.get(KEYS.usernameLookup(normalizedUsername));
    }

    // Generic error to prevent account enumeration
    const INVALID_MSG = "Invalid credentials. Please check your email/User ID and password.";

    if (!userId) {
      return errorResponse(res, 401, INVALID_MSG);
    }

    // ─── Fetch User Record ────────────────────────────────────────────────
    const userRaw = await redis.get(KEYS.user(userId));
    if (!userRaw) {
      return errorResponse(res, 401, INVALID_MSG);
    }

    const user = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;

    if (user.accountStatus !== "active") {
      return errorResponse(res, 403, "This account has been suspended. Please contact support.");
    }

    // ─── Verify Password ──────────────────────────────────────────────────
    const passwordValid = await verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      await auditLog(userId, "LOGIN_FAILED", { ip, reason: "invalid_password" });
      return errorResponse(res, 401, INVALID_MSG);
    }

    // ─── Fetch Company ────────────────────────────────────────────────────
    let company = null;
    if (user.companyId) {
      const companyRaw = await redis.get(KEYS.company(user.companyId));
      if (companyRaw) {
        company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
      }
    }

    // ─── Generate Session ID & JWT Token (30-Minute Expiry) ──────────────
    const sessionId = (await import("uuid")).v4();
    const expiresAt = new Date(Date.now() + JWT_EXPIRY_SECONDS * 1000).toISOString();
    const token = signJwt(
      {
        sub: user.userId,
        userId: user.userId,
        preferredUserId: user.preferredUserId || user.userId,
        sessionId,
        email: user.email,
        fullName: user.fullName,
        companyId: user.companyId || null,
        companyName: company?.companyName || "",
        industrySector: company?.industrySector || "",
        accountStatus: user.accountStatus,
      },
      { expiresIn: JWT_EXPIRY_SECONDS }
    );

    // ─── Create Session & Persist in Redis + Supabase ─────────────────────
    await createSession(
      userId,
      req.headers["user-agent"] || "",
      ip,
      {
        sessionId,
        token,
        email: user.email,
        fullName: user.fullName,
        preferredUserId: user.preferredUserId || user.userId,
        companyName: company?.companyName || "",
        authProvider: "Direct Password Auth (JWT 30m)",
      }
    );

    // ─── Audit Log ────────────────────────────────────────────────────────
    await auditLog(userId, "LOGIN_SUCCESS", {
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

    // ─── Dual-Write Login Event (Supabase Primary + Google Sheets Sync) ────
    import("../../_lib/dualStorageService.js")
      .then(({ writeDualRecord }) =>
        writeDualRecord({
          target: "User_Logins",
          supabaseRow: {
            user_id: `@${user.preferredUserId || user.userId}`,
            email: user.email,
            full_name: user.fullName,
            company: company?.companyName || "N/A",
            auth_provider: "Direct Password Auth (JWT 30m)",
            login_status: "Success",
            action: "LOGIN",
            session_id: sessionId,
            token_type: "Bearer JWT",
            ip_location: "Direct Web Client",
            ip_address: ip,
            user_agent: req.headers["user-agent"] || "Web Client",
            source_timestamp: new Date().toISOString(),
          },
          rawBody: { email: user.email, action: "LOGIN", sessionId },
        })
      )
      .catch((err) => {
        console.warn("[login] Dual storage telemetry error (non-fatal):", err?.message);
      });

    // ─── Return Safe User Data & Bearer JWT Token ──────────────────────────
    return successResponse(res, {
      message: "Login successful.",
      token,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRY_SECONDS, // 1800 seconds (30 minutes)
      expiresAt,
      user: {
        userId: user.userId,
        preferredUserId: user.preferredUserId,
        fullName: user.fullName,
        email: user.email,
        companyId: user.companyId,
        companyName: company?.companyName || "",
        industrySector: company?.industrySector || "",
        country: company?.country || "",
        companySize: company?.companySize || "",
        businessOperations: company?.businessOperations || [],
        accountStatus: user.accountStatus,
      },
    });
  } catch (err) {
    console.error("[login] Error:", err);
    return errorResponse(res, 500, "Internal server error during login.");
  }
}
