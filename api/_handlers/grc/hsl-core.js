// api/_handlers/grc/hsl-core.js
// GET /api/grc/hsl-core — Modular Integration Placeholder for HSL Core
// Per Phase 7 specification: HSL Core does not yet exist in the GOVENICS codebase,
// so no capabilities or legal meaning are invented.

import { getAuthenticatedUser } from "../../_lib/auth.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "GET") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  const user = await getAuthenticatedUser(req);
  if (!user) return errorResponse(res, 401, "Not authenticated.");

  return successResponse(res, {
    hslCore: {
      integrated: false,
      status: "pending_specification",
      message:
        "HSL Core specification is not yet configured in this environment. Modular hooks for CCO and FCO workspaces are ready for integration once the HSL Core API and schema are supplied.",
      workspaceHooks: [
        { workspace: "Chief Compliance Officer", endpoint: "/api/grc/cco", connectionStatus: "Pending Specification" },
        { workspace: "Financial Compliance Officer", endpoint: "/api/grc/fco", connectionStatus: "Pending Specification" },
      ],
    },
  });
}
