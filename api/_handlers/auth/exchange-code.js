// api/_handlers/auth/exchange-code.js
// POST /api/auth/exchange-code — Exchanges single-use cross-origin handoff code for Compliance Portal session

import { redis, KEYS } from "../../_lib/redis.js";
import { createSession, signJwt, JWT_EXPIRY_SECONDS } from "../../_lib/auth.js";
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

    const redisKey = `gov:compliance:handoff:${code}`;
    const raw = await redis.get(redisKey);
    if (!raw) {
      return errorResponse(res, 401, "Authorization code is invalid or has expired.");
    }

    // Single-use: delete immediately
    await redis.del(redisKey);

    const payload = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (payload.state && state && payload.state !== state) {
      return errorResponse(res, 401, "Invalid handoff state parameter.");
    }

    const userRaw = await redis.get(KEYS.user(payload.userId));
    if (!userRaw) {
      return errorResponse(res, 401, "User account not found.");
    }
    const user = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;
    if (user.accountStatus && user.accountStatus !== "active") {
      return errorResponse(res, 403, "This account has been suspended.");
    }

    let company = null;
    if (user.companyId) {
      const companyRaw = await redis.get(KEYS.company(user.companyId));
      if (companyRaw) {
        company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
      }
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
    });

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
      next: payload.targetPath || "/grc/overview",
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
        accountStatus: user.accountStatus || "active",
      },
      company,
    });
  } catch (err) {
    console.error("[exchange-code] Error:", err);
    return errorResponse(res, 500, "Failed to establish compliance session.");
  }
}
