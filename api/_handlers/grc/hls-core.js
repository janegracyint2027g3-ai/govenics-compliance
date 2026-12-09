// api/_handlers/grc/hls-core.js
// GET, POST & PATCH /api/grc/hsl-core — Integrated HLS Core (Harmonized Structure Management System) API

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import {
  ISO_STANDARDS_REGISTRY,
  HLS_CLAUSES,
  buildDefaultMappings,
  computeClauseProgress,
} from "../../_lib/hlsCoreEngine.js";
import { buildVerifiedFinancialCompliances } from "../../_lib/financialComplianceCatalog.js";
import { evaluateIcpObligations, COMPLIANCE_DOMAINS } from "../../_lib/icpComplianceEngine.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const HLS_KEY = (companyId) => `govenics:hls:workspace:${companyId}`;

async function getHlsState(companyId) {
  const raw = await redis.get(HLS_KEY(companyId));
  if (raw) {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }
  return {
    activeStandards: ["ISO 37301", "ISO 31000", "ISO 9001"],
    context: {
      internalIssues: "",
      externalIssues: "",
      interestedParties: "",
      stakeholderExpectations: "",
      scopeStatement: "",
      businessProcesses: "",
      climateChangeRelevant: false,
      climateChangeNotes: "",
    },
    leadership: {
      commitmentStatement: "",
      compliancePolicyStatus: "Draft",
      financialPolicyStatus: "Draft",
      ccoAssigned: "",
      fcoAssigned: "",
      departmentOwners: "",
      authorityMatrix: "",
      approvals: [],
    },
    planning: {
      objectives: [],
      changePlans: [],
    },
    support: {
      trainings: [],
      resourcesNote: "",
      communicationPlan: "",
    },
    documents: [],
    audits: [],
    managementReviews: [],
    improvements: [],
    mappings: [],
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
      const [hlsState, companyRaw, chkRaw, clsRaw, ccoRaw, fcoRaw, evIds] = await Promise.all([
        getHlsState(companyId),
        redis.get(KEYS.company(companyId)),
        redis.get(KEYS.checklist(companyId)),
        redis.get(`govenics:classification:${companyId}`),
        redis.get(`govenics:cco:workspace:${companyId}`),
        redis.get(`govenics:fco:workspace:${companyId}`),
        redis.smembers ? redis.smembers(`grc:evidence:list:${companyId}`) : Promise.resolve([]),
      ]);

      const company = companyRaw ? (typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw) : null;
      const checklist = chkRaw ? (typeof chkRaw === "string" ? JSON.parse(chkRaw) : chkRaw) : null;
      const classification = clsRaw ? (typeof clsRaw === "string" ? JSON.parse(clsRaw) : clsRaw) : null;
      const ccoStore = ccoRaw ? (typeof ccoRaw === "string" ? JSON.parse(ccoRaw) : ccoRaw) : { policies: [], incidents: [], risks: [], capas: [] };
      let fcoStore = fcoRaw ? (typeof fcoRaw === "string" ? JSON.parse(fcoRaw) : fcoRaw) : null;

      if (!fcoStore) {
        fcoStore = buildVerifiedFinancialCompliances(company || {});
      }

      let obligations = checklist?.items || [];
      if (obligations.length === 0) {
        obligations = evaluateIcpObligations({
          profileInput: {
            designation: user.designation || "Chief Compliance Officer",
            companyName: company?.companyName || user.companyName || "",
            country: company?.country || "India",
            state: company?.state || "",
            industrySector: company?.industrySector || "",
            subIndustry: company?.subIndustry || "",
            employeeCount: company?.employeeCount ?? null,
            companySize: company?.companySize || "",
            businessRegistrationType: company?.businessRegistrationType || "",
            businessOperations: company?.businessOperations || [],
          },
          selectedCategories: COMPLIANCE_DOMAINS,
          assessmentScope: "Complete Compliance Assessment",
        }).obligations;
      }

      const fcoFilings = [
        ...(fcoStore.gstReturns || []),
        ...(fcoStore.taxRecords || []),
        ...(fcoStore.mcaFilings || []),
      ];

      const allAudits = [
        ...(hlsState.audits || []),
        ...(fcoStore.statutoryAudits || []),
        ...(fcoStore.internalAudits || []),
      ];

      const allCapas = [
        ...(ccoStore.capas || []),
        ...(hlsState.improvements || []),
      ];

      const clauseProgress = computeClauseProgress(hlsState, {
        obligations,
        fcoFilings,
        risks: ccoStore.risks || [],
        policies: ccoStore.policies || [],
        audits: allAudits,
        capas: ccoStore.capas || [],
        classification,
      });

      const hlsProgress = Math.round(
        clauseProgress.reduce((s, c) => s + c.progress, 0) / clauseProgress.length
      );
      const openGaps = obligations.filter((o) => o.status !== "Completed" && o.status !== "Not Applicable").length;
      const highRiskFindings = obligations.filter(
        (o) => (o.priority === "Critical" || o.priority === "High") && o.status !== "Completed"
      ).length + (ccoStore.risks || []).filter((r) => (r.inherentScore || 0) >= 12).length;
      const pendingClauseReqs = clauseProgress.filter((c) => c.progress < 100).length;

      const closedCapas = allCapas.filter((c) => c.stage === "Closed" || c.status === "Closed").length;
      const capaCompletionPct = allCapas.length > 0 ? Math.round((closedCapas / allCapas.length) * 100) : 0;

      const mappings =
        hlsState.mappings && hlsState.mappings.length > 0
          ? hlsState.mappings
          : buildDefaultMappings(obligations);

      return successResponse(res, {
        kpis: {
          hlsProgress,
          systemHealth: hlsProgress,
          applicableStandardsCount: (hlsState.activeStandards || []).length,
          openGaps,
          highRiskFindings,
          pendingClauseReqs,
          internalAuditStatus:
            allAudits.length > 0
              ? `${allAudits.filter((a) => a.status === "Completed").length}/${allAudits.length} Completed`
              : "Scheduled",
          capaCompletionPct,
          managementReviewStatus:
            (hlsState.managementReviews || []).length > 0
              ? hlsState.managementReviews[0].status
              : "Planned",
        },
        clauses: HLS_CLAUSES,
        clauseProgress,
        standardsRegistry: ISO_STANDARDS_REGISTRY,
        hlsState: {
          ...hlsState,
          mappings,
        },
        crossLinks: {
          company,
          classification,
          obligations,
          fcoStore,
          ccoStore,
          evidenceCount: Array.isArray(evIds) ? evIds.length : 0,
        },
      });
    }

    if (req.method === "POST") {
      const { action, payload } = req.body || {};
      if (!action) return errorResponse(res, 400, "action is required.");

      const state = await getHlsState(companyId);
      const now = new Date().toISOString();
      const id = `HLS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      if (action === "saveContext") {
        state.context = { ...state.context, ...payload, updatedAt: now };
      } else if (action === "saveLeadership") {
        state.leadership = { ...state.leadership, ...payload, updatedAt: now };
      } else if (action === "approvePolicy") {
        state.leadership.approvals = [
          {
            id,
            policyName: payload.policyName,
            approver: user.fullName || user.email,
            role: user.designation || "Executive",
            decision: payload.decision || "Approved",
            decidedAt: now,
          },
          ...(state.leadership.approvals || []),
        ];
        if (payload.policyName === "Compliance Policy") state.leadership.compliancePolicyStatus = payload.decision || "Approved";
        if (payload.policyName === "Financial Compliance Policy") state.leadership.financialPolicyStatus = payload.decision || "Approved";
      } else if (action === "addObjective") {
        state.planning.objectives = [{ id, ...payload, status: "Active", createdAt: now }, ...(state.planning.objectives || [])];
      } else if (action === "addTraining") {
        state.support.trainings = [{ id, ...payload, status: payload.status || "Scheduled", createdAt: now }, ...(state.support.trainings || [])];
      } else if (action === "addDocument") {
        state.documents = [{ id, ...payload, uploadedBy: user.fullName || user.email, createdAt: now }, ...(state.documents || [])];
      } else if (action === "addAudit") {
        state.audits = [{ id, ...payload, status: payload.status || "Scheduled", createdAt: now }, ...(state.audits || [])];
      } else if (action === "addManagementReview") {
        state.managementReviews = [{ id, ...payload, status: payload.status || "Completed", createdAt: now }, ...(state.managementReviews || [])];
      } else if (action === "addImprovement") {
        state.improvements = [{ id, ...payload, stage: payload.stage || "Finding Logged", createdAt: now }, ...(state.improvements || [])];
      } else if (action === "addMapping") {
        const existing = state.mappings && state.mappings.length > 0 ? state.mappings : buildDefaultMappings([]);
        state.mappings = [{ mappingId: id, ...payload }, ...existing];
      } else if (action === "toggleStandard") {
        const code = payload.code;
        const curr = state.activeStandards || [];
        state.activeStandards = curr.includes(code) ? curr.filter((c) => c !== code) : [...curr, code];
      } else {
        return errorResponse(res, 400, `Unknown HLS action '${action}'.`);
      }

      await redis.set(HLS_KEY(companyId), JSON.stringify(state));
      await auditLog(user.userId, `HLS_${action.toUpperCase()}`, { companyId, id });
      return successResponse(res, { id, hlsState: state, message: "HLS Core record saved." });
    }

    if (req.method === "PATCH") {
      const { collection, id, updates } = req.body || {};
      const state = await getHlsState(companyId);
      if (Array.isArray(state[collection])) {
        state[collection] = state[collection].map((item) =>
          item.id === id ? { ...item, ...updates } : item
        );
        await redis.set(HLS_KEY(companyId), JSON.stringify(state));
        return successResponse(res, { hlsState: state, message: "HLS Core record updated." });
      }
      return errorResponse(res, 400, "Invalid collection.");
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[grc/hsl-core] Error:", err);
    return errorResponse(res, 500, "Error in HLS Core API.");
  }
}
