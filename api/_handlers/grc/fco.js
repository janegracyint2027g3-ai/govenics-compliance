// api/_handlers/grc/fco.js
// GET, POST & PATCH /api/grc/fco — Financial Compliance Officer Workspace API

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { hasPermission } from "../../_lib/security/rbacService.js";
import { evaluateMcaAndGstApplicability } from "../../_lib/mcaNicClassificationEngine.js";
import { buildVerifiedFinancialCompliances } from "../../_lib/financialComplianceCatalog.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const FCO_STORE_KEY = (companyId) => `govenics:fco:workspace:${companyId}`;

function checkFcoAccess(user, action = "read") {
  const role = user.role || user.designation || "Financial Compliance Officer";
  if (
    hasPermission(role, "fco:*") ||
    hasPermission(role, "gst:*") ||
    hasPermission(role, "compliance:*")
  ) {
    return true;
  }
  if (action === "read" && hasPermission(role, "cco:*")) return true;
  return !/read-only/i.test(role) || action === "read";
}

async function getStore(companyId) {
  const raw = await redis.get(FCO_STORE_KEY(companyId));
  if (raw) {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }
  return {
    gstRegistrations: [],
    gstReturns: [],
    gstReconciliations: [],
    gstNotices: [],
    taxRecords: [],
    mcaFilings: [],
    statutoryAudits: [],
    internalAudits: [],
    financialControls: [],
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const companyId = user.companyId || user.userId;

    if (req.method === "GET") {
      if (!checkFcoAccess(user, "read")) {
        return errorResponse(res, 403, "Insufficient permissions for FCO Workspace.");
      }

      let [store, companyRaw] = await Promise.all([
        getStore(companyId),
        redis.get(KEYS.company(companyId)),
      ]);
      const company = companyRaw
        ? typeof companyRaw === "string"
          ? JSON.parse(companyRaw)
          : companyRaw
        : null;

      // Auto-populate verified financial compliance obligations on first visit
      if (
        store.gstReturns.length === 0 &&
        store.taxRecords.length === 0 &&
        store.mcaFilings.length === 0
      ) {
        const defaults = buildVerifiedFinancialCompliances(company || {});
        store = {
          ...store,
          gstReturns: defaults.gstReturns,
          taxRecords: defaults.taxRecords,
          mcaFilings: defaults.mcaFilings,
          statutoryAudits: store.statutoryAudits.length ? store.statutoryAudits : defaults.statutoryAudits,
          internalAudits: store.internalAudits.length ? store.internalAudits : defaults.internalAudits,
          financialControls: store.financialControls.length ? store.financialControls : defaults.financialControls,
        };
        await redis.set(FCO_STORE_KEY(companyId), JSON.stringify(store));
      }

      const applicability = evaluateMcaAndGstApplicability({
        entityType: company?.businessRegistrationType || "Private Limited",
        turnoverRange: company?.turnoverRange || "",
        gstRegistrations: store.gstRegistrations,
        hasGstRegistration: store.gstRegistrations.length > 0,
      });

      const totalFinancialObligations =
        store.gstReturns.length + store.taxRecords.length + store.mcaFilings.length;
      const filedGst = store.gstReturns.filter((r) => r.status === "Filed").length;
      const gstCompliancePct =
        store.gstReturns.length > 0 ? Math.round((filedGst / store.gstReturns.length) * 100) : 0;
      const pendingFilings =
        store.gstReturns.filter((r) => r.status === "Pending").length +
        store.taxRecords.filter((t) => t.status === "Pending").length +
        store.mcaFilings.filter((m) => m.status === "Pending").length;
      const overdueReturns =
        store.gstReturns.filter((r) => r.status === "Overdue").length +
        store.taxRecords.filter((t) => t.status === "Overdue").length;
      const auditFindings = store.statutoryAudits.reduce(
        (sum, a) => sum + (Number(a.findingsCount) || 0),
        0
      );
      const openControlIssues = store.financialControls.filter(
        (c) => c.effectiveness !== "Effective"
      ).length;
      const financialRiskScore =
        totalFinancialObligations > 0
          ? Math.min(100, overdueReturns * 20 + openControlIssues * 15 + auditFindings * 10)
          : 0;

      return successResponse(res, {
        kpis: {
          totalFinancialObligations,
          gstCompliancePct,
          taxFilingStatus:
            store.taxRecords.length > 0
              ? `${store.taxRecords.filter((t) => t.status === "Filed").length}/${store.taxRecords.length} Filed`
              : "No filings logged",
          pendingFilings,
          overdueReturns,
          auditFindings,
          openControlIssues,
          financialRiskScore,
        },
        applicability,
        ...store,
      });
    }

    if (req.method === "POST") {
      if (!checkFcoAccess(user, "write")) {
        return errorResponse(res, 403, "Insufficient permissions to modify FCO records.");
      }

      const { entityType, record } = req.body || {};
      if (!entityType || !record) {
        return errorResponse(res, 400, "entityType and record are required.");
      }

      const store = await getStore(companyId);
      const now = new Date().toISOString();
      const id = `FCO-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      if (entityType === "gstRegistration") {
        store.gstRegistrations.unshift({ id, ...record, status: record.status || "Active", createdAt: now });
      } else if (entityType === "gstReturn") {
        store.gstReturns.unshift({ id, ...record, status: record.status || "Pending", createdAt: now });
      } else if (entityType === "gstReconciliation") {
        const reported = Number(record.reportedAmount) || 0;
        const matched = Number(record.matchedAmount) || 0;
        store.gstReconciliations.unshift({
          id,
          ...record,
          reportedAmount: reported,
          matchedAmount: matched,
          mismatchAmount: reported - matched,
          status: reported === matched ? "Matched" : "Mismatch Detected",
          createdAt: now,
        });
      } else if (entityType === "gstNotice") {
        store.gstNotices.unshift({ id, ...record, status: record.status || "Open", createdAt: now });
      } else if (entityType === "taxRecord") {
        store.taxRecords.unshift({ id, ...record, status: record.status || "Pending", createdAt: now });
      } else if (entityType === "mcaFiling") {
        store.mcaFilings.unshift({ id, ...record, status: record.status || "Pending", createdAt: now });
      } else if (entityType === "statutoryAudit") {
        store.statutoryAudits.unshift({ id, ...record, status: record.status || "Planned", createdAt: now });
      } else if (entityType === "internalAudit") {
        store.internalAudits.unshift({ id, ...record, status: record.status || "Scheduled", createdAt: now });
      } else if (entityType === "financialControl") {
        store.financialControls.unshift({
          id,
          ...record,
          sodEnforced: record.sodEnforced !== false,
          effectiveness: record.effectiveness || "Effective",
          createdAt: now,
        });
      } else {
        return errorResponse(res, 400, "Unsupported FCO entityType.");
      }

      await redis.set(FCO_STORE_KEY(companyId), JSON.stringify(store));
      await auditLog(user.userId, `FCO_${entityType.toUpperCase()}_CREATED`, { companyId, id });
      return successResponse(res, { id, store, message: "Financial compliance record saved." });
    }

    if (req.method === "PATCH") {
      const { collection, id, updates } = req.body || {};
      const store = await getStore(companyId);
      if (Array.isArray(store[collection])) {
        store[collection] = store[collection].map((item) =>
          item.id === id ? { ...item, ...updates } : item
        );
        await redis.set(FCO_STORE_KEY(companyId), JSON.stringify(store));
        return successResponse(res, { store, message: "Record updated." });
      }
      return errorResponse(res, 400, "Invalid collection name.");
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[grc/fco] Error:", err);
    return errorResponse(res, 500, "Error in FCO Workspace API.");
  }
}
