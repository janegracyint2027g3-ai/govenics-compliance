// api/_handlers/auth/handoff.js
// POST /api/auth/handoff — Issues a short-lived signed single-use SSO handoff code
// for seamless cross-app navigation from GOVENICS Compliance Portal to Organization Setup Centre.

import { v4 as uuidv4 } from "uuid";
import { getAuthenticatedUser, signJwt } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return errorResponse(res, 401, "Not authenticated.");
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const targetPath =
      typeof body.targetPath === "string" && body.targetPath.startsWith("/") && !body.targetPath.startsWith("//")
        ? body.targetPath
        : "/";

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

    const jti = uuidv4();
    const state = uuidv4();
    const code = signJwt(
      {
        purpose: "setup-handoff",
        jti,
        state,
        userId: user.userId,
        preferredUserId: user.preferredUserId || user.userId,
        fullName: user.fullName || "",
        email: user.email || "",
        mobileNumber: user.mobileNumber || "",
        designation: user.designation || "",
        companyId: user.companyId || user.userId,
        company,
        targetPath,
      },
      { expiresIn: 120 }
    );

    return successResponse(res, { code, state, next: targetPath });
  } catch (err) {
    console.error("[compliance/handoff] Error:", err);
    return errorResponse(res, 500, "Failed to generate Setup Centre handoff code.");
  }
}
