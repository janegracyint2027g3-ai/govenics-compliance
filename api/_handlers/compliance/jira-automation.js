// api/_handlers/compliance/jira-automation.js
// Proxies Compliance Schedule & Jira Task Creation Engine calls through Supabase Edge Function

import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";
import { getAuthenticatedUser, checkRateLimit } from "../../_lib/auth.js";

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.Project_URL ||
  ""
).replace(/\/$/, "");

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.Secret_key ||
  "";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST" && req.method !== "GET") {
    return errorResponse(res, 405, "Method Not Allowed. Use GET or POST.");
  }

  try {
    const clientIp = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anonymous";
    const allowed = await checkRateLimit(`compliance:jira:${clientIp}`, 30, 60);
    if (!allowed) {
      return errorResponse(res, 429, "Rate limit exceeded.");
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return errorResponse(res, 500, "Supabase Edge Function configuration is missing on server.");
    }

    const auth = await getAuthenticatedUser(req).catch(() => null);
    const actor = auth?.email || auth?.userId || "compliance-portal";

    const payload =
      req.method === "GET"
        ? {
            action: "get_monitoring",
            companyId: req.query?.companyId || auth?.companyId || undefined,
          }
        : {
            ...(req.body || {}),
            companyId: req.body?.companyId || auth?.companyId,
            assigneeEmail: req.body?.assigneeEmail || auth?.email,
            assigneeUserId: req.body?.assigneeUserId || auth?.userId,
            actor: req.body?.actor || actor,
          };

    const fnRes = await fetch(`${SUPABASE_URL}/functions/v1/jira-compliance-engine`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        apikey: SUPABASE_SERVICE_KEY,
      },
      body: JSON.stringify(payload),
    });

    const data = await fnRes.json().catch(() => ({}));
    if (!fnRes.ok) {
      return errorResponse(res, fnRes.status || 502, data.error || "Jira Compliance Engine error", data);
    }

    return successResponse(res, data);
  } catch (err) {
    console.error("[compliance/jira-automation] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
