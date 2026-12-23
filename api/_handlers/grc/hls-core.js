// api/_handlers/grc/hls-core.js
// GET, POST & PATCH /api/grc/hsl-core — Integrated HLS Core (ISO Harmonized Structure) API
// Connects ISO 9001, 14001, 45001, 27001, 22301, 22000, 37301 & 31000
// directly with existing Organization Setup, Risk Register, Remediation/CAPA, Evidence, CCO & FCO stores.

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import {
  IMPLEMENTATION_STATUSES,
  ISO_STANDARDS_REGISTRY,
  HLS_CLAUSES,
  STANDARD_REQUIREMENTS_CATALOG,
  buildDefaultMappings,
  computeHlsAnalytics,
} from "../../_lib/hlsCoreEngine.js";
import { buildVerifiedFinancialCompliances } from "../../_lib/financialComplianceCatalog.js";
import { evaluateIcpObligations, COMPLIANCE_DOMAINS } from "../../_lib/icpComplianceEngine.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const HLS_KEY = (companyId) => `govenics:hls:workspace:${companyId}`;

function defaultHlsState() {
  return {
    activeStandards: ["ISO 9001", "ISO 37301", "ISO 31000"],
    certificationStatus: {},
    implementationRecords: {},
    context: {
      internalIssues: "",
      externalIssues: "",
      interestedParties: "",
      stakeholderExpectations: "",
      scopeStatement: "",
      businessProcesses: "",
      climateChangeRelevant: false,
      climateChangeNotes: "",
      issuesRegister: [],
      interestedPartiesRegister: [],
      processRegister: [],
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
      policiesRegister: [],
      authorityRoles: [],
      leadershipReviews: [],
    },
    planning: {
      objectives: [],
      changePlans: [],
      riskOpportunities: [],
    },
    support: {
      resources: [],
      competencies: [],
      trainings: [],
      awarenessLogs: [],
      communications: [],
      resourcesNote: "",
      communicationPlan: "",
    },
    operation: {
      controls: [],
      inspections: [],
      suppliers: [],
      emergencyPlans: [],
    },
    performance: {
      kpis: [],
    },
    documents: [],
    audits: [],
    auditFindings: [],
    managementReviews: [],
    improvements: [],
    continualImprovements: [],
    mappings: [],
  };
}

function hydrateHlsState(raw) {
  const base = defaultHlsState();
  if (!raw) return base;
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  return {
    ...base,
    ...parsed,
    context: { ...base.context, ...(parsed.context || {}) },
    leadership: { ...base.leadership, ...(parsed.leadership || {}) },
    planning: { ...base.planning, ...(parsed.planning || {}) },
    support: { ...base.support, ...(parsed.support || {}) },
    operation: { ...base.operation, ...(parsed.operation || {}) },
    performance: { ...base.performance, ...(parsed.performance || {}) },
    implementationRecords: parsed.implementationRecords || {},
    certificationStatus: parsed.certificationStatus || {},
    documents: parsed.documents || [],
    audits: parsed.audits || [],
    auditFindings: parsed.auditFindings || [],
    managementReviews: parsed.managementReviews || [],
    improvements: parsed.improvements || [],
    continualImprovements: parsed.continualImprovements || [],
    mappings: parsed.mappings || [],
  };
}

async function getHlsState(companyId) {
  const raw = await redis.get(HLS_KEY(companyId));
  return hydrateHlsState(raw);
}

async function loadRedisCollection(setKey, itemKeyFn) {
  try {
    if (!redis.smembers) return [];
    const ids = await redis.smembers(setKey);
    if (!Array.isArray(ids) || ids.length === 0) return [];
    const records = await Promise.all(ids.map((id) => redis.get(itemKeyFn(id))));
    return records
      .filter(Boolean)
      .map((r) => (typeof r === "string" ? JSON.parse(r) : r));
  } catch {
    return [];
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const companyId = user.companyId || user.userId;

    if (req.method === "GET") {
      const [
        hlsState,
        companyRaw,
        chkRaw,
        clsRaw,
        ccoRaw,
        fcoRaw,
        setupRaw,
        riskItems,
        capaItems,
        evidenceItems,
      ] = await Promise.all([
        getHlsState(companyId),
        redis.get(KEYS.company(companyId)),
        redis.get(KEYS.checklist(companyId)),
        redis.get(`govenics:classification:${companyId}`),
        redis.get(`govenics:cco:workspace:${companyId}`),
        redis.get(`govenics:fco:workspace:${companyId}`),
        redis.get(`govenics:setup:${companyId}`),
        loadRedisCollection(`grc:risk:list:${companyId}`, (id) => `grc:risk:${companyId}:${id}`),
        loadRedisCollection(`grc:capa:list:${companyId}`, (id) => `grc:capa:${companyId}:${id}`),
        loadRedisCollection(`grc:evidence:list:${companyId}`, (id) => `grc:evidence:${companyId}:${id}`),
      ]);

      const company = companyRaw ? (typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw) : null;
      const checklist = chkRaw ? (typeof chkRaw === "string" ? JSON.parse(chkRaw) : chkRaw) : null;
      const classification = clsRaw ? (typeof clsRaw === "string" ? JSON.parse(clsRaw) : clsRaw) : null;
      const ccoStore = ccoRaw ? (typeof ccoRaw === "string" ? JSON.parse(ccoRaw) : ccoRaw) : { policies: [], incidents: [], risks: [], capas: [] };
      const setupStore = setupRaw ? (typeof setupRaw === "string" ? JSON.parse(setupRaw) : setupRaw) : null;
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

      const combinedRisks = [...riskItems, ...(ccoStore.risks || [])];
      const combinedCapas = [...capaItems, ...(ccoStore.capas || [])];

      const analytics = computeHlsAnalytics(hlsState, {
        obligations,
        fcoStore,
        ccoStore,
        risks: combinedRisks,
        capas: combinedCapas,
        classification,
      });

      const mappings =
        hlsState.mappings && hlsState.mappings.length > 0
          ? hlsState.mappings
          : buildDefaultMappings(obligations);

      // Extract real organization departments & personnel from Setup Centre if available
      const setupDepartments = (setupStore?.masterData?.departments || []).map((d) => d.name || d).filter(Boolean);
      const setupPersonnel = (setupStore?.keyPersons?.persons || setupStore?.roles?.assignments || []).map((p) => ({
        name: p.fullName || p.name || p.assignee || "",
        role: p.role || p.designation || "",
        department: p.department || "",
      })).filter((p) => p.name);

      return successResponse(res, {
        kpis: analytics.kpis,
        clauses: HLS_CLAUSES,
        clauseProgress: analytics.clauseProgress,
        standardProgress: analytics.standardProgress,
        departmentProgress: analytics.departmentProgress,
        standardsRegistry: ISO_STANDARDS_REGISTRY,
        standardRequirementsCatalog: STANDARD_REQUIREMENTS_CATALOG,
        implementationStatuses: IMPLEMENTATION_STATUSES,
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
          risks: combinedRisks,
          capas: combinedCapas,
          evidences: evidenceItems,
          evidenceCount: evidenceItems.length,
          setupDepartments,
          setupPersonnel,
        },
      });
    }

    if (req.method === "POST") {
      const { action, payload = {} } = req.body || {};
      if (!action) return errorResponse(res, 400, "action is required.");

      const state = await getHlsState(companyId);
      const now = new Date().toISOString();
      const actor = user.fullName || user.email || "Compliance User";
      const id = `HLS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

      // ── STANDARDS & REQUIREMENT IMPLEMENTATION ENGINE ────────────────────
      if (action === "toggleStandard") {
        const code = payload.code;
        if (!code) return errorResponse(res, 400, "Standard code is required.");
        const curr = state.activeStandards || [];
        state.activeStandards = curr.includes(code) ? curr.filter((c) => c !== code) : [...curr, code];
      } else if (action === "setCertificationStatus") {
        const { code, status } = payload;
        if (!code) return errorResponse(res, 400, "Standard code is required.");
        state.certificationStatus = { ...(state.certificationStatus || {}), [code]: status || "Internal Implementation Only" };
      } else if (action === "upsertImplementationRecord") {
        const { requirementId, standardCode, clauseNumber, status, department, responsiblePerson, targetDate, implementationNotes, naJustification } = payload;
        if (!requirementId) return errorResponse(res, 400, "requirementId is required.");
        if (status && !IMPLEMENTATION_STATUSES.includes(status)) {
          return errorResponse(res, 400, `Invalid status '${status}'.`);
        }
        if (status === "Not Applicable" && !(naJustification || "").trim()) {
          return errorResponse(res, 400, "Justification is mandatory when marking an ISO requirement as Not Applicable.");
        }
        const prev = state.implementationRecords[requirementId] || {};
        state.implementationRecords[requirementId] = {
          ...prev,
          requirementId,
          standardCode: standardCode || prev.standardCode || "",
          clauseNumber: clauseNumber || prev.clauseNumber || "",
          status: status || prev.status || "Not Started",
          department: department !== undefined ? department : (prev.department || ""),
          responsiblePerson: responsiblePerson !== undefined ? responsiblePerson : (prev.responsiblePerson || ""),
          targetDate: targetDate !== undefined ? targetDate : (prev.targetDate || ""),
          implementationNotes: implementationNotes !== undefined ? implementationNotes : (prev.implementationNotes || ""),
          naJustification: status === "Not Applicable" ? (naJustification || "").trim() : (prev.naJustification || ""),
          naApprovalStatus:
            status === "Not Applicable"
              ? prev.naApprovalStatus === "Approved" && prev.naJustification === (naJustification || "").trim()
                ? "Approved"
                : "Pending Approval"
              : "Not Required",
          reviewStatus: status === "Under Review" ? "Pending Review" : (prev.reviewStatus || "Pending Review"),
          evidenceIds: prev.evidenceIds || [],
          updatedBy: actor,
          updatedAt: now,
        };
      } else if (action === "approveRequirement") {
        const { requirementId, decision, reviewNotes } = payload;
        if (!requirementId) return errorResponse(res, 400, "requirementId is required.");
        const prev = state.implementationRecords[requirementId] || { requirementId, status: "Under Review" };
        const isNa = prev.status === "Not Applicable";
        state.implementationRecords[requirementId] = {
          ...prev,
          reviewStatus: decision || "Approved",
          naApprovalStatus: isNa ? (decision === "Approved" ? "Approved" : "Rejected") : prev.naApprovalStatus,
          reviewedBy: actor,
          reviewedAt: now,
          reviewNotes: reviewNotes || "",
          updatedAt: now,
        };

      // ── CLAUSE 04: CONTEXT OF THE ORGANIZATION ───────────────────────────
      } else if (action === "saveContext") {
        state.context = { ...state.context, ...payload, updatedAt: now, updatedBy: actor };
      } else if (action === "addContextIssue") {
        state.context.issuesRegister = [
          { id, type: payload.type || "Internal", category: payload.category || "Operational", title: payload.title, impact: payload.impact || "Medium", standardCode: payload.standardCode || "All Active", owner: payload.owner || actor, reviewStatus: "Draft", createdAt: now },
          ...(state.context.issuesRegister || []),
        ];
      } else if (action === "addInterestedParty") {
        state.context.interestedPartiesRegister = [
          { id, party: payload.party, category: payload.category || "Regulatory", requirements: payload.requirements || "", isComplianceObligation: Boolean(payload.isComplianceObligation), standardCode: payload.standardCode || "All Active", owner: payload.owner || actor, reviewStatus: "Active", createdAt: now },
          ...(state.context.interestedPartiesRegister || []),
        ];
      } else if (action === "addProcess") {
        state.context.processRegister = [
          { id, processName: payload.processName, department: payload.department || "", owner: payload.owner || actor, inputs: payload.inputs || "", outputs: payload.outputs || "", kpiRef: payload.kpiRef || "", standardCode: payload.standardCode || "ISO 9001", status: "Active", createdAt: now },
          ...(state.context.processRegister || []),
        ];

      // ── CLAUSE 05: LEADERSHIP ────────────────────────────────────────────
      } else if (action === "saveLeadership") {
        state.leadership = { ...state.leadership, ...payload, updatedAt: now, updatedBy: actor };
      } else if (action === "addPolicy") {
        state.leadership.policiesRegister = [
          { id, policyName: payload.policyName, standardCode: payload.standardCode || "ISO 9001", version: payload.version || "v1.0", owner: payload.owner || actor, reviewCycle: payload.reviewCycle || "Annual", approvalStatus: "Pending Approval", createdAt: now },
          ...(state.leadership.policiesRegister || []),
        ];
      } else if (action === "approvePolicy") {
        state.leadership.approvals = [
          { id, policyName: payload.policyName, approver: actor, role: user.designation || "Executive", decision: payload.decision || "Approved", decidedAt: now },
          ...(state.leadership.approvals || []),
        ];
        if (payload.policyId) {
          state.leadership.policiesRegister = (state.leadership.policiesRegister || []).map((p) =>
            p.id === payload.policyId ? { ...p, approvalStatus: payload.decision || "Approved", approvedBy: actor, approvedAt: now } : p
          );
        }
        if (payload.policyName === "Compliance Policy") state.leadership.compliancePolicyStatus = payload.decision || "Approved";
        if (payload.policyName === "Financial Compliance Policy") state.leadership.financialPolicyStatus = payload.decision || "Approved";
      } else if (action === "addAuthorityRole") {
        state.leadership.authorityRoles = [
          { id, roleName: payload.roleName, personName: payload.personName || "", department: payload.department || "", standardCode: payload.standardCode || "All Active", responsibilities: payload.responsibilities || "", authorityLevel: payload.authorityLevel || "Approve", createdAt: now },
          ...(state.leadership.authorityRoles || []),
        ];
      } else if (action === "addLeadershipReview") {
        state.leadership.leadershipReviews = [
          { id, reviewDate: payload.reviewDate || now.slice(0, 10), chairperson: payload.chairperson || actor, standardCode: payload.standardCode || "All Active", summary: payload.summary || "", status: "Completed", createdAt: now },
          ...(state.leadership.leadershipReviews || []),
        ];

      // ── CLAUSE 06: PLANNING (INTEGRATED WITH EXISTING RISK REGISTER) ─────
      } else if (action === "addRiskOpportunity") {
        const likelihood = Math.max(1, Math.min(5, parseInt(payload.likelihood, 10) || 3));
        const impact = Math.max(1, Math.min(5, parseInt(payload.impact, 10) || 3));
        const score = likelihood * impact;
        const level = score <= 4 ? "Low" : score <= 9 ? "Medium" : score <= 16 ? "High" : "Critical";
        let linkedRiskId = null;

        if (payload.syncToRiskRegister !== false) {
          linkedRiskId = `hls-risk-${crypto.randomBytes(4).toString("hex")}`;
          const riskObj = {
            riskId: linkedRiskId,
            companyId,
            title: payload.title || "ISO Planning Risk",
            description: `${payload.standardCode || "ISO"} (${payload.riskType || "Management System Risk"}): ${payload.treatmentPlan || ""}`,
            category: payload.riskType || "Compliance",
            department: payload.department || "",
            regulation: `${payload.standardCode || "ISO"} Clause 6.1`,
            likelihood,
            impact,
            riskScore: score,
            riskLevel: level,
            owner: payload.owner || actor,
            status: "Open",
            treatmentStrategy: payload.treatmentStrategy || "Mitigate",
            treatmentNotes: payload.treatmentPlan || "",
            createdBy: user.userId,
            createdByName: actor,
            createdAt: now,
            updatedAt: now,
          };
          await redis.set(`grc:risk:${companyId}:${linkedRiskId}`, JSON.stringify(riskObj));
          if (redis.sadd) await redis.sadd(`grc:risk:list:${companyId}`, linkedRiskId);
        }

        state.planning.riskOpportunities = [
          {
            id,
            standardCode: payload.standardCode || "ISO 9001",
            riskType: payload.riskType || "Quality Risk",
            title: payload.title,
            department: payload.department || "",
            likelihood,
            impact,
            score,
            level,
            treatmentStrategy: payload.treatmentStrategy || "Mitigate",
            treatmentPlan: payload.treatmentPlan || "",
            owner: payload.owner || actor,
            targetDate: payload.targetDate || "",
            status: "Open",
            linkedRiskId,
            createdAt: now,
          },
          ...(state.planning.riskOpportunities || []),
        ];
      } else if (action === "addObjective") {
        state.planning.objectives = [
          {
            id,
            standardCode: payload.standardCode || "ISO 9001",
            title: payload.title,
            targetMetric: payload.targetMetric || "",
            department: payload.department || "",
            owner: payload.owner || actor,
            deadline: payload.deadline || "",
            progressPct: Number(payload.progressPct) || 0,
            status: payload.status || "Active",
            createdAt: now,
          },
          ...(state.planning.objectives || []),
        ];

      // ── CLAUSE 07: SUPPORT ───────────────────────────────────────────────
      } else if (action === "addResource") {
        state.support.resources = [
          { id, resourceType: payload.resourceType || "Infrastructure", name: payload.name, department: payload.department || "", standardCode: payload.standardCode || "ISO 9001", owner: payload.owner || actor, status: payload.status || "Adequate", createdAt: now },
          ...(state.support.resources || []),
        ];
      } else if (action === "addCompetency") {
        state.support.competencies = [
          { id, employeeName: payload.employeeName, role: payload.role || "", department: payload.department || "", requiredCompetency: payload.requiredCompetency || "", currentLevel: payload.currentLevel || "Competent", certificateRef: payload.certificateRef || "", expiryDate: payload.expiryDate || "", standardCode: payload.standardCode || "ISO 9001", createdAt: now },
          ...(state.support.competencies || []),
        ];
      } else if (action === "addTraining") {
        state.support.trainings = [
          { id, programme: payload.programme, standardCode: payload.standardCode || "ISO 9001", department: payload.department || "All", trainer: payload.trainer || "", scheduledDate: payload.scheduledDate || "", completionRate: payload.completionRate || "0%", status: payload.status || "Scheduled", createdAt: now },
          ...(state.support.trainings || []),
        ];
      } else if (action === "addAwareness") {
        state.support.awarenessLogs = [
          { id, topic: payload.topic, audience: payload.audience || "All Employees", standardCode: payload.standardCode || "ISO 9001", conductedDate: payload.conductedDate || now.slice(0, 10), conductedBy: payload.conductedBy || actor, attendanceCount: Number(payload.attendanceCount) || 0, createdAt: now },
          ...(state.support.awarenessLogs || []),
        ];
      } else if (action === "addCommunication") {
        state.support.communications = [
          { id, channelType: payload.channelType || "Internal", topic: payload.topic, audience: payload.audience || "", frequency: payload.frequency || "Quarterly", owner: payload.owner || actor, standardCode: payload.standardCode || "ISO 9001", createdAt: now },
          ...(state.support.communications || []),
        ];

      // ── CLAUSE 08: OPERATION ─────────────────────────────────────────────
      } else if (action === "addOperationalControl") {
        state.operation.controls = [
          { id, controlType: payload.controlType || "SOP", title: payload.title, standardCode: payload.standardCode || "ISO 9001", department: payload.department || "", owner: payload.owner || actor, frequency: payload.frequency || "Ongoing", evidenceRef: payload.evidenceRef || "", status: payload.status || "Active", createdAt: now },
          ...(state.operation.controls || []),
        ];
      } else if (action === "addInspection") {
        state.operation.inspections = [
          { id, title: payload.title, standardCode: payload.standardCode || "ISO 45001", department: payload.department || "", inspector: payload.inspector || actor, inspectionDate: payload.inspectionDate || now.slice(0, 10), result: payload.result || "Conforming", remarks: payload.remarks || "", createdAt: now },
          ...(state.operation.inspections || []),
        ];
      } else if (action === "addSupplierControl") {
        state.operation.suppliers = [
          { id, supplierName: payload.supplierName, outsourcedProcess: payload.outsourcedProcess || "", standardCode: payload.standardCode || "ISO 9001", riskRating: payload.riskRating || "Medium", lastEvaluated: payload.lastEvaluated || now.slice(0, 10), status: payload.status || "Approved", createdAt: now },
          ...(state.operation.suppliers || []),
        ];
      } else if (action === "addEmergencyPlan") {
        state.operation.emergencyPlans = [
          { id, scenario: payload.scenario, standardCode: payload.standardCode || "ISO 45001", owner: payload.owner || actor, lastDrillDate: payload.lastDrillDate || "", nextDrillDate: payload.nextDrillDate || "", status: payload.status || "Active", createdAt: now },
          ...(state.operation.emergencyPlans || []),
        ];

      // ── CLAUSE 09: PERFORMANCE EVALUATION ────────────────────────────────
      } else if (action === "addKpi") {
        state.performance.kpis = [
          { id, name: payload.name, standardCode: payload.standardCode || "ISO 9001", department: payload.department || "", target: payload.target || "", actual: payload.actual || "", frequency: payload.frequency || "Monthly", owner: payload.owner || actor, status: payload.status || "On Track", updatedAt: now, createdAt: now },
          ...(state.performance.kpis || []),
        ];
      } else if (action === "addManagementReview") {
        state.managementReviews = [
          { id, reviewPeriod: payload.reviewPeriod, standardCode: payload.standardCode || "All Active", chairperson: payload.chairperson || actor, attendees: payload.attendees || "", decisionsSummary: payload.decisionsSummary || "", actionItems: payload.actionItems || "", reviewDate: payload.reviewDate || now.slice(0, 10), status: payload.status || "Completed", createdAt: now },
          ...(state.managementReviews || []),
        ];

      // ── CLAUSE 10: IMPROVEMENT (INTEGRATED WITH REMEDIATION & CAPA) ──────
      } else if (action === "addImprovement" || action === "addNonconformity") {
        let linkedCapaId = payload.linkedCapaId || null;
        if (payload.syncToCapa !== false) {
          linkedCapaId = `hls-capa-${crypto.randomBytes(4).toString("hex")}`;
          const capaObj = {
            capaId: linkedCapaId,
            companyId,
            title: `[${payload.standardCode || "ISO"} NC] ${payload.findingTitle || "Nonconformity"}`,
            description: payload.correction || payload.correctiveAction || "",
            regulation: `${payload.standardCode || "ISO"} Clause ${payload.clauseNumber || "10"}`,
            department: payload.department || "",
            stage: "CAPA Initiated",
            priority: payload.severity === "Major" ? "Critical" : "High",
            owner: payload.owner || actor,
            assignedTo: payload.owner || actor,
            targetCompletionDate: payload.targetDate || "",
            rootCause: payload.rootCause || "",
            correctiveActions: payload.correctiveAction ? [payload.correctiveAction] : [],
            preventiveActions: payload.preventiveAction ? [payload.preventiveAction] : [],
            createdBy: user.userId,
            createdByName: actor,
            createdAt: now,
            updatedAt: now,
          };
          await redis.set(`grc:capa:${companyId}:${linkedCapaId}`, JSON.stringify(capaObj));
          if (redis.sadd) await redis.sadd(`grc:capa:list:${companyId}`, linkedCapaId);
        }

        state.improvements = [
          {
            id,
            standardCode: payload.standardCode || "ISO 9001",
            clauseNumber: payload.clauseNumber || "10",
            severity: payload.severity || "Minor",
            findingTitle: payload.findingTitle,
            correction: payload.correction || "",
            rootCause: payload.rootCause || "",
            correctiveAction: payload.correctiveAction || "",
            preventiveAction: payload.preventiveAction || "",
            owner: payload.owner || actor,
            department: payload.department || "",
            targetDate: payload.targetDate || "",
            effectivenessVerified: false,
            verifiedBy: "",
            verifiedAt: "",
            linkedCapaId,
            stage: payload.stage || "Finding Logged",
            createdAt: now,
          },
          ...(state.improvements || []),
        ];
      } else if (action === "verifyCapaEffectiveness") {
        const { improvementId, verificationNotes } = payload;
        state.improvements = (state.improvements || []).map((im) =>
          im.id === improvementId
            ? { ...im, effectivenessVerified: true, verifiedBy: actor, verifiedAt: now, verificationNotes: verificationNotes || "Verified effective", stage: "Closed" }
            : im
        );
      } else if (action === "addContinualImprovement") {
        state.continualImprovements = [
          { id, title: payload.title, standardCode: payload.standardCode || "ISO 9001", department: payload.department || "", expectedBenefit: payload.expectedBenefit || "", owner: payload.owner || actor, status: payload.status || "In Progress", createdAt: now },
          ...(state.continualImprovements || []),
        ];

      // ── HLS DOCUMENT REPOSITORY (NEVER AUTO-MARKS IMPLEMENTED) ───────────
      } else if (action === "addDocument") {
        const docRecord = {
          id,
          title: payload.title,
          standardCode: payload.standardCode || "ISO 9001",
          clauseNumber: payload.clauseNumber || "07",
          requirementId: payload.requirementId || "",
          category: payload.category || payload.docType || "Policy / SOP",
          classification: payload.classification || "Internal",
          fileFormat: payload.fileFormat || "PDF",
          version: payload.version || "v1.0",
          owner: payload.owner || actor,
          approvalStatus: payload.approvalStatus || "Pending Review",
          reviewDate: payload.reviewDate || "",
          expiryDate: payload.expiryDate || "",
          accessPermissions: payload.accessPermissions || "All Compliance Users",
          fileUrl: payload.fileUrl || "",
          uploadedBy: actor,
          versionHistory: [{ version: payload.version || "v1.0", uploadedBy: actor, uploadedAt: now, notes: "Initial upload" }],
          createdAt: now,
        };
        state.documents = [docRecord, ...(state.documents || [])];

        // Link evidence ID to requirement record if provided — DO NOT change implementation status!
        if (payload.requirementId) {
          const prev = state.implementationRecords[payload.requirementId] || {
            requirementId: payload.requirementId,
            standardCode: payload.standardCode || "",
            clauseNumber: payload.clauseNumber || "",
            status: "Not Started",
            evidenceIds: [],
          };
          state.implementationRecords[payload.requirementId] = {
            ...prev,
            evidenceIds: Array.from(new Set([...(prev.evidenceIds || []), id])),
            updatedAt: now,
          };
        }
      } else if (action === "updateDocumentStatus") {
        const { documentId, approvalStatus, newVersion, notes } = payload;
        state.documents = (state.documents || []).map((d) => {
          if (d.id !== documentId) return d;
          const versionHistory = Array.isArray(d.versionHistory) ? [...d.versionHistory] : [];
          if (newVersion && newVersion !== d.version) {
            versionHistory.unshift({ version: newVersion, uploadedBy: actor, uploadedAt: now, notes: notes || "Revision" });
          }
          return {
            ...d,
            approvalStatus: approvalStatus || d.approvalStatus,
            version: newVersion || d.version,
            approvedBy: approvalStatus === "Approved" ? actor : d.approvedBy,
            approvedAt: approvalStatus === "Approved" ? now : d.approvedAt,
            versionHistory,
          };
        });

      // ── HLS AUDIT MANAGEMENT ─────────────────────────────────────────────
      } else if (action === "addAudit") {
        state.audits = [
          {
            id,
            programmeYear: payload.programmeYear || String(new Date().getFullYear()),
            standardCode: payload.standardCode || "ISO 9001",
            clauseNumber: payload.clauseNumber || "09",
            auditTitle: payload.auditTitle,
            auditType: payload.auditType || "Internal ISO Audit",
            scope: payload.scope || "",
            criteria: payload.criteria || `${payload.standardCode || "ISO 9001"} Requirements`,
            auditorName: payload.auditorName || actor,
            auditDate: payload.auditDate || now.slice(0, 10),
            score: payload.score || "",
            findingsCount: Number(payload.findingsCount) || 0,
            checklistSummary: payload.checklistSummary || "",
            status: payload.status || "Scheduled",
            createdAt: now,
          },
          ...(state.audits || []),
        ];
      } else if (action === "addAuditFinding") {
        const finding = {
          id,
          auditId: payload.auditId || "",
          standardCode: payload.standardCode || "ISO 9001",
          clauseNumber: payload.clauseNumber || "09",
          requirementId: payload.requirementId || "",
          classification: payload.classification || "Minor Nonconformity",
          observation: payload.observation || "",
          objectiveEvidence: payload.objectiveEvidence || "",
          owner: payload.owner || actor,
          targetDate: payload.targetDate || "",
          status: "Open",
          createdAt: now,
        };
        state.auditFindings = [finding, ...(state.auditFindings || [])];
        if (payload.auditId) {
          state.audits = (state.audits || []).map((a) =>
            a.id === payload.auditId ? { ...a, findingsCount: (Number(a.findingsCount) || 0) + 1 } : a
          );
        }

      // ── CLAUSE-TO-CONTROL MAPPING ────────────────────────────────────────
      } else if (action === "addMapping") {
        const existing = state.mappings && state.mappings.length > 0 ? state.mappings : buildDefaultMappings([]);
        state.mappings = [{ mappingId: id, ...payload }, ...existing];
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
          item.id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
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
