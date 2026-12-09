// api/_handlers/grc/cco.js
// GET, POST & PATCH /api/grc/cco — Chief Compliance Officer Workspace API

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { hasPermission } from "../../_lib/security/rbacService.js";
import { evaluateIcpObligations, COMPLIANCE_DOMAINS } from "../../_lib/icpComplianceEngine.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const CCO_STORE_KEY = (companyId) => `govenics:cco:workspace:${companyId}`;

function checkCcoAccess(user, action = "read") {
  const role = user.role || user.designation || "Compliance Officer";
  // Allow CCO, Admins, GRC Managers, and Compliance Officers; FCO gets read-only visibility
  if (
    hasPermission(role, "cco:*") ||
    hasPermission(role, "compliance:*") ||
    hasPermission(role, "compliance:read")
  ) {
    return true;
  }
  if (action === "read" && hasPermission(role, "fco:*")) return true;
  // Default allow for authenticated enterprise users on their own org unless explicitly restricted
  return !/read-only/i.test(role) || action === "read";
}

async function getStore(companyId) {
  const raw = await redis.get(CCO_STORE_KEY(companyId));
  if (raw) {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }
  return {
    policies: [],
    incidents: [],
    risks: [],
    capas: [],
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
      if (!checkCcoAccess(user, "read")) {
        return errorResponse(res, 403, "Insufficient permissions for CCO Workspace.");
      }

      const [store, chkRaw, companyRaw] = await Promise.all([
        getStore(companyId),
        redis.get(KEYS.checklist(companyId)),
        redis.get(KEYS.company(companyId)),
      ]);

      const checklist = chkRaw ? (typeof chkRaw === "string" ? JSON.parse(chkRaw) : chkRaw) : null;
      const company = companyRaw ? (typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw) : null;
      let obligations = checklist?.items || [];

      if (obligations.length === 0) {
        const evaluated = evaluateIcpObligations({
          profileInput: {
            designation: user.designation || "Chief Compliance Officer",
            companyName: company?.companyName || user.companyName || "",
            country: company?.country || "India",
            state: company?.state || "",
            city: company?.city || "",
            industrySector: company?.industrySector || user.industry || "",
            subIndustry: company?.subIndustry || "",
            employeeCount: company?.employeeCount ?? null,
            companySize: company?.companySize || "",
            businessRegistrationType: company?.businessRegistrationType || "",
            businessOperations: company?.businessOperations || [],
          },
          selectedCategories: COMPLIANCE_DOMAINS,
          assessmentScope: "Complete Compliance Assessment",
        });
        obligations = evaluated.obligations;
      }

      const compliant = obligations.filter((o) => o.status === "Completed").length;
      const overdue = obligations.filter((o) => o.status === "Overdue").length;
      const nonCompliant = overdue;
      const pending = obligations.filter(
        (o) => o.status === "Not Started" || o.status === "In Progress" || o.status === "Under Review"
      ).length;
      const highRiskAreas = obligations.filter(
        (o) => (o.priority === "Critical" || o.priority === "High") && o.status !== "Completed"
      ).length;
      const uniqueActs = new Set(obligations.map((o) => o.legislation).filter(Boolean)).size;
      const openIssues =
        store.incidents.filter((i) => i.status !== "Closed" && i.status !== "Resolved").length +
        overdue;

      const healthScore =
        obligations.length > 0 ? checklist?.summary?.completionPercentage ?? 0 : 0;

      return successResponse(res, {
        kpis: {
          totalRegulations: uniqueActs,
          totalObligations: obligations.length,
          compliantObligations: compliant,
          nonCompliantObligations: nonCompliant,
          pendingActivities: pending,
          overdueObligations: overdue,
          highRiskAreas,
          openRegulatoryIssues: openIssues,
          healthScore,
        },
        obligations,
        policies: store.policies,
        incidents: store.incidents,
        risks: store.risks,
        capas: store.capas,
      });
    }

    if (req.method === "POST") {
      if (!checkCcoAccess(user, "write")) {
        return errorResponse(res, 403, "Insufficient permissions to modify CCO records.");
      }

      const body = req.body || {};
      const { entityType, record } = body;
      if (!entityType || !record) {
        return errorResponse(res, 400, "entityType and record are required.");
      }

      const store = await getStore(companyId);
      const now = new Date().toISOString();
      const id = `${entityType.toUpperCase().slice(0, 3)}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      if (entityType === "policy") {
        const item = {
          policyId: id,
          title: record.title,
          type: record.type || "Corporate Policy",
          version: record.version || "v1.0",
          owner: record.owner || user.fullName,
          approvalStatus: record.approvalStatus || "Pending Approval",
          reviewDate: record.reviewDate || "",
          acknowledgementsCount: 0,
          controlTested: Boolean(record.controlTested),
          createdAt: now,
        };
        store.policies.unshift(item);
      } else if (entityType === "incident") {
        const item = {
          incidentId: id,
          violationCategory: record.violationCategory,
          severity: record.severity || "High",
          rootCause: record.rootCause || "",
          financialImpact: record.financialImpact || "TBD",
          operationalImpact: record.operationalImpact || "TBD",
          department: record.department || "Compliance",
          correctiveAction: record.correctiveAction || "",
          preventiveAction: record.preventiveAction || "",
          status: "Open",
          createdAt: now,
        };
        store.incidents.unshift(item);
      } else if (entityType === "risk") {
        const l = Number(record.likelihood) || 3;
        const im = Number(record.impact) || 3;
        const item = {
          riskId: id,
          category: record.category || "Regulatory Risk",
          description: record.description,
          associatedRegulation: record.associatedRegulation || "",
          likelihood: l,
          impact: im,
          inherentScore: l * im,
          residualScore: Math.max(1, Math.round((l * im) * 0.7)),
          owner: record.owner || user.fullName,
          mitigation: record.mitigation || "",
          reviewDate: record.reviewDate || "",
          status: "Open",
          createdAt: now,
        };
        store.risks.unshift(item);
      } else if (entityType === "capa") {
        const item = {
          capaId: id,
          issue: record.issue,
          owner: record.owner || user.fullName,
          rootCause: record.rootCause || "",
          correctiveAction: record.correctiveAction || "",
          preventiveAction: record.preventiveAction || "",
          evidenceRef: record.evidenceRef || "",
          stage: record.stage || "Identified",
          createdAt: now,
        };
        store.capas.unshift(item);
      } else {
        return errorResponse(res, 400, "Unsupported entityType.");
      }

      await redis.set(CCO_STORE_KEY(companyId), JSON.stringify(store));
      await auditLog(user.userId, `CCO_${entityType.toUpperCase()}_CREATED`, { companyId, id });
      return successResponse(res, { id, store, message: "CCO record saved." });
    }

    if (req.method === "PATCH") {
      const { entityType, id, updates } = req.body || {};
      const store = await getStore(companyId);

      if (entityType === "capa") {
        store.capas = store.capas.map((c) => (c.capaId === id ? { ...c, ...updates } : c));
      } else if (entityType === "incident") {
        store.incidents = store.incidents.map((i) => (i.incidentId === id ? { ...i, ...updates } : i));
      } else if (entityType === "policy") {
        store.policies = store.policies.map((p) => (p.policyId === id ? { ...p, ...updates } : p));
      }

      await redis.set(CCO_STORE_KEY(companyId), JSON.stringify(store));
      return successResponse(res, { store, message: "CCO record updated." });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[grc/cco] Error:", err);
    return errorResponse(res, 500, "Error in CCO Workspace API.");
  }
}
