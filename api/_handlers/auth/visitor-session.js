// api/_handlers/auth/visitor-session.js
// Website-Entry Visitor Session & Token Management
// Creates/refreshes a visitor session & token whenever a user enters the website,
// persisting both session and token metadata in Redis AND Supabase (user_sessions + app_tokens).

import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";
import { redis } from "../../_lib/redis.js";
import { writeDualRecord } from "../../_lib/dualStorageService.js";
import { checkRateLimit } from "../../_lib/auth.js";

const VISITOR_TTL_SECONDS = 86400; // 24 hours

function parseCookies(header = "") {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const ip =
      req.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.headers?.["x-real-ip"] ||
      req.socket?.remoteAddress ||
      "Direct Web Client";

    const allowed = await checkRateLimit(`vis:sess:${ip}`, 60, 60);
    if (!allowed) return errorResponse(res, 429, "Rate limit exceeded.");

    const cookies = parseCookies(req.headers?.cookie);
    const body = typeof req.body === "string"
      ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })()
      : (req.body || {});

    const existingSid = cookies.govenics_visitor_session || body.sessionId || null;
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + VISITOR_TTL_SECONDS * 1000).toISOString();
    const userAgent = req.headers?.["user-agent"] || "Web Browser";

    // Check existing session in Redis and update real-time activity in BOTH Redis & Supabase
    if (existingSid) {
      try {
        const cached = await redis.get(`gov:visitor:session:${existingSid}`);
        if (cached) {
          const sessionObj = typeof cached === "string" ? JSON.parse(cached) : cached;
          sessionObj.lastActive = nowIso;
          sessionObj.expiresAt = expiresAt;
          sessionObj.lastPath = body.entryPath || sessionObj.lastPath || "/";
          sessionObj.pageViewsCount = (sessionObj.pageViewsCount || 1) + (req.method === "POST" ? 1 : 0);

          await redis.setex(`gov:visitor:session:${existingSid}`, VISITOR_TTL_SECONDS, JSON.stringify(sessionObj));

          if (req.method === "POST") {
            const tokenId = sessionObj.tokenId || `VIS-TOK-${now.getFullYear()}-${existingSid.slice(4, 12).toUpperCase()}`;
            await Promise.all([
              writeDualRecord({
                target: "User_Sessions",
                supabaseRow: {
                  source_record_id: existingSid,
                  session_id: existingSid,
                  user_id: existingSid,
                  email: "",
                  full_name: "Website Visitor",
                  company: "",
                  auth_provider: "Website Entry Visitor Session",
                  token_type: "Visitor Session Token",
                  masked_token: sessionObj.maskedToken,
                  status: "Active",
                  ip_address: ip,
                  user_agent: userAgent,
                  last_active: nowIso,
                  expires_at: expiresAt,
                  source_timestamp: sessionObj.createdAt || nowIso,
                  raw_payload: sessionObj,
                },
                rawBody: sessionObj,
              }),
              writeDualRecord({
                target: "App_Tokens",
                supabaseRow: {
                  source_record_id: tokenId,
                  token_id: tokenId,
                  application_name: "Website Entry Visitor Session",
                  client_owner: existingSid,
                  environment: "Production",
                  scopes: "visitor:session, telemetry:write",
                  duration_days: 1,
                  days_remaining: 1,
                  expiry_status: "Active",
                  masked_key: sessionObj.maskedToken,
                  expires_at: expiresAt,
                  last_used: nowIso,
                  ip_host: ip,
                  source_timestamp: sessionObj.createdAt || nowIso,
                  raw_payload: { tokenId, sessionId: existingSid, maskedToken: sessionObj.maskedToken, lastPath: sessionObj.lastPath },
                },
                rawBody: { tokenId, sessionId: existingSid, maskedToken: sessionObj.maskedToken },
              }),
            ]);
          }

          return successResponse(res, {
            active: true,
            updated: req.method === "POST",
            sessionId: sessionObj.sessionId,
            tokenId: sessionObj.tokenId,
            maskedToken: sessionObj.maskedToken,
            lastActive: sessionObj.lastActive,
            expiresAt: sessionObj.expiresAt,
            storage: { redis: true, supabase: true },
          });
        }
      } catch {
        // proceed to create fresh session if Redis lookup fails
      }
    }

    if (req.method === "GET") {
      return successResponse(res, { active: false, sessionId: null });
    }

    if (req.method !== "POST") {
      return errorResponse(res, 405, "Method Not Allowed");
    }

    // Create new website-entry session & visitor token
    const sessionId = `VIS-${uuidv4()}`;
    const rawVisitorToken = `gov_vis_${crypto.randomBytes(24).toString("hex")}`;
    const tokenHash = crypto.createHash("sha256").update(rawVisitorToken).digest("hex");
    const maskedToken = `${rawVisitorToken.slice(0, 14)}...${rawVisitorToken.slice(-4)}`;
    const tokenId = `VIS-TOK-${now.getFullYear()}-${sessionId.slice(4, 12).toUpperCase()}`;

    const sessionRecord = {
      sessionId,
      tokenId,
      maskedToken,
      status: "Active",
      authProvider: "Website Entry Visitor Session",
      tokenType: "Visitor Session Token",
      entryPath: body.entryPath || "/",
      referrer: body.referrer || "Direct",
      ipAddress: ip,
      userAgent,
      createdAt: nowIso,
      lastActive: nowIso,
      expiresAt,
    };

    // 1. Store session & hashed token in Redis
    let redisStored = false;
    try {
      await redis.setex(`gov:visitor:session:${sessionId}`, VISITOR_TTL_SECONDS, JSON.stringify(sessionRecord));
      await redis.setex(
        `gov:visitor:token:${tokenHash}`,
        VISITOR_TTL_SECONDS,
        JSON.stringify({ tokenId, sessionId, maskedToken, expiresAt, status: "Active" })
      );
      if (redis.sadd) {
        await redis.sadd("gov:visitor:sessions:active", sessionId);
      }
      redisStored = true;
    } catch (err) {
      console.warn("[visitor-session] Redis storage warning:", err.message);
    }

    // 2. Store session & token in Supabase (user_sessions + app_tokens)
    const [sessionDbRes, tokenDbRes] = await Promise.all([
      writeDualRecord({
        target: "User_Sessions",
        supabaseRow: {
          source_record_id: sessionId,
          session_id: sessionId,
          user_id: sessionId,
          email: "",
          full_name: "Website Visitor",
          company: "",
          auth_provider: "Website Entry Visitor Session",
          token_type: "Visitor Session Token",
          masked_token: maskedToken,
          status: "Active",
          ip_address: ip,
          user_agent: userAgent,
          last_active: nowIso,
          expires_at: expiresAt,
          source_timestamp: nowIso,
          raw_payload: sessionRecord,
        },
        rawBody: sessionRecord,
        skipSheets: true,
      }),
      writeDualRecord({
        target: "App_Tokens",
        supabaseRow: {
          source_record_id: tokenId,
          token_id: tokenId,
          application_name: "Website Entry Visitor Session",
          client_owner: sessionId,
          environment: "Production",
          scopes: "visitor:session, telemetry:write",
          duration_days: 1,
          days_remaining: 1,
          expiry_status: "Active",
          masked_key: maskedToken,
          expires_at: expiresAt,
          last_used: nowIso,
          ip_host: ip,
          source_timestamp: nowIso,
          raw_payload: { tokenId, sessionId, maskedToken, entryPath: sessionRecord.entryPath },
        },
        rawBody: { tokenId, sessionId, maskedToken },
        skipSheets: true,
      }),
    ]);

    const isProd = process.env.NODE_ENV === "production";
    const cookieFlags = `HttpOnly; SameSite=Lax; Path=/; Max-Age=${VISITOR_TTL_SECONDS}${isProd ? "; Secure" : ""}`;
    res.setHeader("Set-Cookie", [
      `govenics_visitor_session=${encodeURIComponent(sessionId)}; ${cookieFlags}`,
      `govenics_visitor_token=${encodeURIComponent(rawVisitorToken)}; ${cookieFlags}`,
    ]);

    return successResponse(
      res,
      {
        active: true,
        sessionId,
        tokenId,
        maskedToken,
        expiresAt,
        storage: {
          redis: redisStored,
          supabaseSession: sessionDbRes.success,
          supabaseToken: tokenDbRes.success,
        },
      },
      201
    );
  } catch (err) {
    console.error("[visitor-session] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
