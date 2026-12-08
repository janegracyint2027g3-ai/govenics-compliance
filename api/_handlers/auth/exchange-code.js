// api/_handlers/auth/exchange-code.js
// POST /api/auth/exchange-code — Exchanges short-lived signed handoff code for Compliance Portal session

import { redis, KEYS } from "../../_lib/redis.js";
import { createSession, signJwt, verifyJwt, JWT_EXPIRY_SECONDS } from "../../_lib/auth.js";
import { hydrateCompanyFromSupabase } from "./me.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const { code, state } = body;

    if (!code) {
      return errorResponse(res, 400, "Authorization code is required.");
    }

    const verification = verifyJwt(code);
    if (!verification.valid || !verification.payload || verification.payload.purpose !== "compliance-handoff") {
      return errorResponse(res, 401, "Authorization code is invalid or has expired.");
    }

    const payload = verification.payload;
    if (payload.state && state && payload.state !== state) {
      return errorResponse(res, 401, "Invalid handoff state parameter.");
    }

    // Single-use replay check when Redis is available
    if (payload.jti) {
      const usedKey = `gov:compliance:used:${payload.jti}`;
      const alreadyUsed = await redis.get(usedKey).catch(() => null);
      if (alreadyUsed) {
        return errorResponse(res, 401, "Authorization code has already been used.");
      }
      await redis.setex(usedKey, 180, "1").catch(() => {});
    }

    let user = null;
    try {
      const userRaw = await redis.get(KEYS.user(payload.userId));
      if (userRaw) {
        user = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;
      }
    } catch {
      /* fallback to signed handoff claims */
    }

    if (!user) {
      user = {
        userId: payload.userId,
        preferredUserId: payload.preferredUserId || payload.userId,
        fullName: payload.fullName || "Enterprise User",
        email: payload.email || "",
        mobileNumber: payload.mobileNumber || "",
        designation: payload.designation || "",
        companyId: payload.companyId || payload.company?.companyId || payload.userId,
        accountStatus: "active",
      };
      await redis.set(KEYS.user(user.userId), JSON.stringify(user)).catch(() => {});
    } else if (!user.designation && payload.designation) {
      user.designation = payload.designation;
      await redis.set(KEYS.user(user.userId), JSON.stringify(user)).catch(() => {});
    }

    if (user.accountStatus && user.accountStatus !== "active") {
      return errorResponse(res, 403, "This account has been suspended.");
    }

    let company = null;
    if (user.companyId) {
      try {
        const companyRaw = await redis.get(KEYS.company(user.companyId));
        if (companyRaw) {
          company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
        }
      } catch {
        /* non-fatal */
      }
    }

    if (!company && payload.company) {
      company = {
        ...payload.company,
        companyId: payload.company.companyId || user.companyId || user.userId,
        ownerId: user.userId,
      };
      await redis.set(KEYS.company(company.companyId), JSON.stringify(company)).catch(() => {});
    }

    if (!company || !company.companyName) {
      const hydrated = await hydrateCompanyFromSupabase(user);
      if (hydrated) company = hydrated;
    }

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
        accountStatus: user.accountStatus || "active",
      },
      { expiresIn: JWT_EXPIRY_SECONDS }
    );

    const ip = req.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";
    await createSession(user.userId, req.headers?.["user-agent"] || "", ip, {
      sessionId,
      token,
      email: user.email,
      fullName: user.fullName,
      preferredUserId: user.preferredUserId || user.userId,
      companyName: company?.companyName || "",
      authProvider: "Cross-App Compliance Handoff (JWT 30m)",
    }).catch(() => {});

    const isProd = process.env.NODE_ENV === "production";
    const secureFlag = isProd ? "; Secure" : "";
    res.setHeader("Set-Cookie", [
      `govenics_jwt=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${JWT_EXPIRY_SECONDS}${secureFlag}`,
      `govenics_session=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${JWT_EXPIRY_SECONDS}${secureFlag}`,
    ]);

    return successResponse(res, {
      message: "Compliance session established.",
      token,
      tokenType: "Bearer",
      expiresIn: JWT_EXPIRY_SECONDS,
      expiresAt,
      next: payload.targetPath || "/compliance-assessment",
      user: {
        userId: user.userId,
        preferredUserId: user.preferredUserId,
        fullName: user.fullName,
        email: user.email,
        mobileNumber: user.mobileNumber || "",
        designation: user.designation || "",
        companyId: user.companyId,
        companyName: company?.companyName || "",
        industrySector: company?.industrySector || "",
        country: company?.country || "",
        companySize: company?.companySize || "",
        businessOperations: company?.businessOperations || [],
        accountStatus: user.accountStatus || "active",
      },
      company,
    });
  } catch (err) {
    console.error("[exchange-code] Error:", err);
    return errorResponse(res, 500, "Failed to establish compliance session.");
  }
}
