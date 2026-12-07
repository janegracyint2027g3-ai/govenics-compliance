// api/_handlers/versioning/index.js
// Regulatory Version Intelligence API Gateway Handler
// Supports KPI summary, version history explorer, side-by-side comparison, and RBAC approval workflow.

import fs from "fs";
import path from "path";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { checkRateLimit, extractTokenFromRequest, verifyJwt } from "../../_lib/auth.js";

const STATE_FILE = path.resolve(process.cwd(), "compliance_platform", "reports", "versioning_state.json");

function loadLocalSnapshot() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
    }
  } catch {
    // ignore parse errors and return empty structure
  }
  return {
    generated_at: new Date().toISOString(),
    documents: [],
    versions: [],
    changes: [],
    approvals: [],
    sync_history: [],
  };
}

function saveLocalSnapshot(snapshot) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(snapshot, null, 2), "utf-8");
  } catch {
    // read-only serverless fs fallback
  }
}

async function loadVersioningState() {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const [docsRes, verRes, chgRes, appRes, syncRes] = await Promise.all([
        supabase.from("regulatory_documents").select("*").order("updated_at", { ascending: false }),
        supabase.from("regulatory_document_versions").select("*").order("created_at", { ascending: false }),
        supabase.from("regulatory_version_changes").select("*").order("created_at", { ascending: false }),
        supabase.from("regulatory_version_approvals").select("*").order("reviewed_at", { ascending: false }),
        supabase.from("regulatory_sync_history").select("*").order("processed_at", { ascending: false }).limit(50),
      ]);
      if (!docsRes.error && Array.isArray(docsRes.data) && docsRes.data.length > 0) {
        return {
          source: "supabase",
          documents: docsRes.data,
          versions: verRes.data || [],
          changes: chgRes.data || [],
          approvals: appRes.data || [],
          sync_history: syncRes.data || [],
        };
      }
    } catch {
      // Fall back to local snapshot if migration 005 has not been applied yet
    }
  }
  const local = loadLocalSnapshot();
  return { source: "local_snapshot", ...local };
}

function resolveActor(req) {
  const token = extractTokenFromRequest(req);
  if (token) {
    const decoded = verifyJwt(token);
    if (decoded) {
      return {
        authenticated: true,
        actor: decoded.email || decoded.fullName || decoded.userId || "reviewer",
        role: (decoded.role || "admin").toLowerCase(),
      };
    }
  }
  return { authenticated: false, actor: "anonymous", role: "viewer" };
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const clientIp = req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "anonymous";
    const allowed = await checkRateLimit(`reg:ver:${clientIp}`, 60, 60);
    if (!allowed) {
      return errorResponse(res, 429, "Rate limit exceeded.");
    }

    const parsed = new URL(req.url || "/", `https://${req.headers?.host || "localhost"}`);
    const pathname = parsed.pathname.replace(/\/$/, "");

    if (req.method === "GET") {
      const state = await loadVersioningState();
      const docs = state.documents || [];
      const versions = state.versions || [];
      const changes = state.changes || [];
      const approvals = state.approvals || [];
      const syncs = state.sync_history || [];

      if (pathname === "/api/versioning/summary") {
        const lastSuccess = syncs.find((s) => s.sync_status === "SUCCESS" || s.sync_status === "NO_CHANGE")?.processed_at || null;
        return successResponse(res, {
          source: state.source,
          kpis: {
            total_regulatory_documents: docs.length,
            total_versions: versions.length,
            new_amendments_detected: versions.filter((v) =>
              ["MINOR_AMENDMENT", "MAJOR_REVISION", "CONSOLIDATED"].includes(v.change_type)
            ).length,
            documents_with_changes: new Set(versions.filter((v) => v.change_type !== "INITIAL").map((v) => v.document_id)).size,
            pending_approvals: versions.filter((v) => v.approval_status === "PENDING_APPROVAL").length,
            repealed_superseded_documents: docs.filter((d) => ["REPEALED", "SUPERSEDED"].includes(d.lifecycle_status)).length,
            last_successful_synchronization: lastSuccess,
          },
        });
      }

      if (pathname === "/api/versioning/compare") {
        const versionId = parsed.searchParams.get("versionId");
        if (!versionId) return errorResponse(res, 400, "versionId query parameter is required.");
        const ver = versions.find((v) => v.id === versionId);
        if (!ver) return errorResponse(res, 404, "Version not found.");
        let comparisonReport = {};
        try {
          comparisonReport = typeof ver.comparison_json === "string" ? JSON.parse(ver.comparison_json) : (ver.comparison_json || {});
        } catch {
          comparisonReport = {};
        }
        return successResponse(res, {
          version: ver,
          comparison_report: comparisonReport,
          semantic_changes: changes.filter((c) => c.new_version_id === versionId),
        });
      }

      // Default: GET /api/versioning/documents (or /api/versioning)
      const enriched = docs.map((d) => {
        const docVersions = versions
          .filter((v) => v.document_id === d.id)
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        const current = docVersions.find((v) => v.is_current === 1 || v.is_current === true) || docVersions[docVersions.length - 1] || null;
        const previous = docVersions.length >= 2 ? docVersions[docVersions.length - 2] : null;
        let meta = {};
        try {
          meta = typeof d.metadata_json === "string" ? JSON.parse(d.metadata_json) : (d.metadata_json || {});
        } catch {
          meta = {};
        }
        return {
          ...d,
          metadata: meta,
          current_version: current,
          previous_version: previous,
          versions: docVersions,
          changes: changes.filter((c) => c.document_id === d.id),
          approvals: approvals.filter((a) => docVersions.some((v) => v.id === a.document_version_id)),
        };
      });

      return successResponse(res, {
        source: state.source,
        documents: enriched,
        sync_history: syncs,
      });
    }

    if (req.method === "POST") {
      const actorInfo = resolveActor(req);
      if (!["reviewer", "admin"].includes(actorInfo.role)) {
        return errorResponse(res, 403, "Reviewer or administrator role required for version approval actions.");
      }

      let body = req.body;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          return errorResponse(res, 400, "Invalid JSON payload.");
        }
      }

      const { versionId, action, comments = "", reviewer } = body || {};
      if (!versionId || !["APPROVED", "REJECTED", "CORRECTION_REQUESTED"].includes(action)) {
        return errorResponse(res, 400, "versionId and valid action (APPROVED | REJECTED | CORRECTION_REQUESTED) are required.");
      }

      const snapshot = loadLocalSnapshot();
      const targetVer = (snapshot.versions || []).find((v) => v.id === versionId);
      if (!targetVer) {
        return errorResponse(res, 404, `Version ${versionId} not found.`);
      }

      const now = new Date().toISOString();
      if (action === "APPROVED") {
        for (const v of snapshot.versions) {
          if (v.document_id === targetVer.document_id) {
            v.is_current = v.id === versionId ? 1 : 0;
          }
        }
        targetVer.approval_status = "APPROVED";
        const parentDoc = (snapshot.documents || []).find((d) => d.id === targetVer.document_id);
        if (parentDoc) {
          parentDoc.current_version_id = versionId;
          parentDoc.updated_at = now;
        }
      } else {
        targetVer.approval_status = action;
        targetVer.is_current = 0;
      }

      snapshot.approvals = snapshot.approvals || [];
      snapshot.approvals.unshift({
        id: `APP-${Date.now()}`,
        document_version_id: versionId,
        reviewer: reviewer || actorInfo.actor,
        approval_status: action,
        comments,
        reviewed_at: now,
      });

      saveLocalSnapshot(snapshot);
      return successResponse(res, {
        message: `Version ${targetVer.version_number} marked as ${action}.`,
        version: targetVer,
      });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[versioning/index] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
