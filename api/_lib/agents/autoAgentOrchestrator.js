// api/_lib/agents/autoAgentOrchestrator.js
// Unified 32-Agent Automatic Workflow Orchestrator for GOVENICS GRC Platform
// Covers ALL 32 agents (16 Vercel Non-LLM + 16 Supabase LLM) across 7 automated workflows:
// 1. regulatory-intelligence (GOV_REG_01..04, GOV_CMP_01..07, GOV_MAP_001..002)
// 2. applicability (GOV_APP_01..03)
// 3. periodicity-rule (GOV_CMP_03..06, GOV_WKL_01)
// 4. evidence-validation (GOV_EVD_01..03)
// 5. risk-penalty (GOV_RSK_01..03, GOV_CMP_06)
// 6. audit-management (GOV_AUD_01..03)
// 7. capa-validation (GOV_CAP_01..03)
// 8. executive-intelligence (GOV_WKL_01, GOV_NOT_01, GOV_MGT_001, GOV_MGT_002)

import { executeGovenicsAgent } from "./agentRegistry.js";
import { storeComplianceInCms } from "./cmsCompliancePublisher.js";

async function safeRunAgent(agentId, input, context = {}) {
  try {
    const res = await executeGovenicsAgent(agentId, input, context);
    return {
      agentId,
      name: res.agent?.name || agentId,
      executedOn: res.executedOn,
      provider: res.provider || "vercel-nodejs",
      latencyMs: res.latencyMs,
      success: Boolean(res.success),
      output: res.output,
    };
  } catch (err) {
    return {
      agentId,
      success: false,
      error: err?.message || "Agent invocation failed",
    };
  }
}

/**
 * 1. Full Regulatory Intelligence, Clause Segmentation, Due-Date & Penalty Workflow (13 Agents)
 * Auto-triggered on POST /api/regulatory/extract & POST /api/agents/extract
 */
export async function runRegulatoryIntelligenceWorkflow(provision = {}, context = {}) {
  const startedAt = Date.now();
  const title = provision.actFullTitle || provision.actShortTitle || provision.title || "";
  const text = provision.provisionText || provision.complianceObligation || provision.text || "";
  const clauseRef = provision.sectionNumber || provision.clauseRef || "Section 1";
  const jurisdiction =
    Array.isArray(provision.applicableJurisdictions)
      ? provision.applicableJurisdictions[0]
      : provision.jurisdiction || "India";

  const [
    sourceRetrieval,
    classification,
    authorityVerification,
    amendmentAnalysis,
    clauseSegmentation,
    obligation,
    actionClassification,
    frequency,
    dueDateRule,
    penaltyCheck,
    evidenceReq,
    deptMap,
  ] = await Promise.all([
    safeRunAgent("GOV_REG_01", { regulationName: title, jurisdiction }, context),
    safeRunAgent("GOV_REG_02", { title, text }, context),
    safeRunAgent("GOV_REG_03", { regulationName: title, authorityCandidate: provision.regulatoryAuthority || "", jurisdiction }, context),
    safeRunAgent("GOV_REG_04", { title, text, effectiveDate: provision.effectiveDate || "" }, context),
    safeRunAgent("GOV_CMP_01", { documentId: provision.provisionId || title.slice(0, 12) || "DOC", documentText: text }, context),
    safeRunAgent("GOV_CMP_02", { clauseRef, text }, context),
    safeRunAgent("GOV_CMP_03", { obligation: provision.complianceObligation || text }, context),
    safeRunAgent("GOV_CMP_04", { clauseRef, text, deadlineOrFrequency: provision.deadlineOrFrequency }, context),
    safeRunAgent("GOV_CMP_05", { clauseRef, text, deadlineOrFrequency: provision.deadlineOrFrequency }, context),
    safeRunAgent("GOV_CMP_06", { clauseRef, text, penaltyOrConsequence: provision.penaltyOrConsequence }, context),
    safeRunAgent("GOV_CMP_07", { clauseRef, text, obligation: provision.complianceObligation }, context),
    safeRunAgent("GOV_MAP_001", { obligation: text, category: provision.offeringCategory || "" }, context),
  ]);

  const roleMap = await safeRunAgent(
    "GOV_MAP_002",
    { department: deptMap.output?.department || "Compliance", obligation: text },
    context
  );

  const workflowResult = {
    workflow: "regulatory-intelligence",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: [
      "GOV_REG_01", "GOV_REG_02", "GOV_REG_03", "GOV_REG_04",
      "GOV_CMP_01", "GOV_CMP_02", "GOV_CMP_03", "GOV_CMP_04",
      "GOV_CMP_05", "GOV_CMP_06", "GOV_CMP_07",
      "GOV_MAP_001", "GOV_MAP_002",
    ],
    results: {
      sourceRetrieval,
      classification,
      authorityVerification,
      amendmentAnalysis,
      clauseSegmentation,
      obligation,
      actionClassification,
      frequency,
      dueDateRule,
      penaltyCheck,
      evidenceRequirement: evidenceReq,
      departmentMapping: deptMap,
      roleAssignment: roleMap,
    },
  };

  workflowResult.cmsRecord = await storeComplianceInCms(
    {
      title: `${title || "Regulatory Compliance"} — ${clauseRef}`,
      workflow: workflowResult.workflow,
      agentsInvoked: workflowResult.agentsInvoked,
      metadata: {
        "Governing Act / Title": title,
        "Section / Clause": clauseRef,
        Jurisdiction: jurisdiction,
        Authority: authorityVerification?.output?.verifiedAuthority || provision.regulatoryAuthority || "Statutory Authority",
        Category: classification?.output?.categoryName || provision.offeringCategory || "Regulatory Compliance",
      },
      results: workflowResult.results,
    },
    context
  );

  return workflowResult;
}

/**
 * 2. Organizational & Process Applicability + Statutory Exemption Workflow (3 Agents)
 * Auto-triggered on POST /api/regulatory/applicability
 */
export async function runApplicabilityWorkflow(profile = {}, context = {}) {
  const startedAt = Date.now();
  const orgProfile = {
    industry: profile.industry || profile.industrySector || "Enterprise",
    state: profile.state || "Tamil Nadu",
    headcount: Number(profile.employeeCount || profile.headcount || 100),
    processes: Array.isArray(profile.processes) ? profile.processes : [],
  };
  const obligationScope = profile.obligationScope || {
    industry: orgProfile.industry,
    state: orgProfile.state,
    minEmployees: 10,
  };

  const [orgApplicability, processApplicability, exemptionCheck] = await Promise.all([
    safeRunAgent("GOV_APP_01", { obligationScope, organizationProfile: orgProfile }, context),
    safeRunAgent("GOV_APP_02", { obligation: profile.obligation || orgProfile.industry, processes: orgProfile.processes }, context),
    safeRunAgent("GOV_APP_03", { organizationProfile: orgProfile, regulation: profile.regulation || "General Indian Statutory Framework" }, context),
  ]);

  return {
    workflow: "applicability-assessment",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_APP_01", "GOV_APP_02", "GOV_APP_03"],
    results: {
      organizationalApplicability: orgApplicability,
      processApplicability,
      statutoryExemptionCheck: exemptionCheck,
    },
  };
}

/**
 * 3. Periodicity, Due-Date, Penalty & Jira Work-Item Workflow (5 Agents)
 * Auto-triggered on POST /api/compliance/periodicity (create_rule / update_rule)
 */
export async function runPeriodicityRuleWorkflow(rule = {}, context = {}) {
  const startedAt = Date.now();
  const text = `${rule.complianceName || ""} ${rule.description || ""}`.trim();
  const [actionClass, frequency, dueDateRule, penaltyCheck, jiraWorkItem] = await Promise.all([
    safeRunAgent("GOV_CMP_03", { obligation: text }, context),
    safeRunAgent("GOV_CMP_04", { clauseRef: rule.complianceName, text, deadlineOrFrequency: rule.periodicityType }, context),
    safeRunAgent("GOV_CMP_05", { clauseRef: rule.complianceName, text, deadlineOrFrequency: rule.dueDate }, context),
    safeRunAgent("GOV_CMP_06", { clauseRef: rule.complianceName, text }, context),
    safeRunAgent("GOV_WKL_01", { complianceName: rule.complianceName, dueDate: rule.dueDate, department: rule.complianceCategory }, context),
  ]);

  const workflowResult = {
    workflow: "periodicity-rule-intelligence",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_CMP_03", "GOV_CMP_04", "GOV_CMP_05", "GOV_CMP_06", "GOV_WKL_01"],
    results: {
      actionClassification: actionClass,
      frequencyInterpretation: frequency,
      dueDateRule,
      penaltyCheck,
      jiraWorkItem,
    },
  };

  workflowResult.cmsRecord = await storeComplianceInCms(
    {
      title: `Compliance Schedule: ${rule.complianceName || "Statutory Rule"}`,
      workflow: workflowResult.workflow,
      agentsInvoked: workflowResult.agentsInvoked,
      metadata: {
        "Compliance Name": rule.complianceName,
        Category: rule.complianceCategory,
        Periodicity: rule.periodicityType,
        "Due Date": rule.dueDate,
        Jurisdiction: rule.jurisdictionState || rule.jurisdictionCountry || "India",
      },
      results: workflowResult.results,
    },
    context
  );

  return workflowResult;
}

/**
 * 4. Evidence Metadata Extraction, Matching & Validation Workflow (3 Agents)
 * Auto-triggered on POST /api/grc/evidence-repo
 */
export async function runEvidenceValidationWorkflow(evidence = {}, context = {}) {
  const startedAt = Date.now();
  const period = evidence.expiryDate ? String(evidence.expiryDate).slice(0, 7) : new Date().toISOString().slice(0, 7);
  const [metadata, matching, validation] = await Promise.all([
    safeRunAgent(
      "GOV_EVD_01",
      {
        title: evidence.title,
        fileName: evidence.fileName,
        regulation: evidence.regulation,
        issuingAuthority: evidence.issuingAuthority,
        registrationNumber: evidence.registrationNumber,
        expiryDate: evidence.expiryDate,
        notes: evidence.notes,
      },
      context
    ),
    safeRunAgent(
      "GOV_EVD_02",
      {
        organizationId: evidence.companyId || context.companyId || "ORG",
        obligationId: evidence.linkedRuleId || evidence.govtCode || "OBL",
        compliancePeriod: period,
        evidenceMetadata: {
          organizationId: evidence.companyId || context.companyId || "ORG",
          obligationId: evidence.linkedRuleId || evidence.govtCode || "OBL",
          compliancePeriod: period,
        },
      },
      context
    ),
    safeRunAgent(
      "GOV_EVD_03",
      {
        title: evidence.title,
        regulation: evidence.regulation,
        issuingAuthority: evidence.issuingAuthority,
        expiryDate: evidence.expiryDate,
        registrationNumber: evidence.registrationNumber,
      },
      context
    ),
  ]);

  return {
    workflow: "evidence-validation",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_EVD_01", "GOV_EVD_02", "GOV_EVD_03"],
    results: {
      metadataExtraction: metadata,
      evidenceMatching: matching,
      evidenceValidation: validation,
    },
  };
}

/**
 * 5. Risk Identification, Likelihood & Statutory Penalty Impact Workflow (4 Agents)
 * Auto-triggered on POST /api/grc/risk-items
 */
export async function runRiskPenaltyWorkflow(risk = {}, context = {}) {
  const startedAt = Date.now();
  const [riskIdentification, likelihood, impact, penaltyExposure] = await Promise.all([
    safeRunAgent("GOV_RSK_01", { title: risk.title, description: risk.description, regulation: risk.regulation, department: risk.department }, context),
    safeRunAgent("GOV_RSK_02", { controlStatus: risk.controlStatus || "Partial", priorIncidents: Number(risk.priorIncidents || 0), overdueDays: Number(risk.overdueDays || 0) }, context),
    safeRunAgent("GOV_RSK_03", { criminalPenalty: Boolean(risk.criminalPenalty), licenseRevocation: Boolean(risk.licenseRevocation), financialPenaltyInr: Number(risk.financialPenaltyInr || 100000) }, context),
    safeRunAgent("GOV_CMP_06", { clauseRef: risk.regulation || risk.title, text: `${risk.title || ""} ${risk.description || ""}`.trim() }, context),
  ]);

  const workflowResult = {
    workflow: "risk-and-penalty",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_RSK_01", "GOV_RSK_02", "GOV_RSK_03", "GOV_CMP_06"],
    results: {
      riskIdentification,
      likelihoodAssessment: likelihood,
      impactAssessment: impact,
      penaltyExposure,
    },
  };

  workflowResult.cmsRecord = await storeComplianceInCms(
    {
      title: `Compliance Risk & Penalty Advisory: ${risk.title || "Statutory Risk"}`,
      workflow: workflowResult.workflow,
      agentsInvoked: workflowResult.agentsInvoked,
      metadata: {
        Risk: risk.title,
        Regulation: risk.regulation,
        Department: risk.department,
      },
      results: workflowResult.results,
    },
    context
  );

  return workflowResult;
}

/**
 * 6. Audit Scope, Checklist Generation & Non-Conformity Drafting Workflow (3 Agents)
 * Auto-triggered on POST /api/compliance/audits
 */
export async function runAuditWorkflow(audit = {}, context = {}) {
  const startedAt = Date.now();
  const obligations = Array.isArray(audit.applicableObligations)
    ? audit.applicableObligations
    : [{ id: "OBL-01", department: audit.department || "Compliance", title: audit.auditTitle || "Statutory Audit" }];

  const [auditScope, auditChecklist, findingDraft] = await Promise.all([
    safeRunAgent("GOV_AUD_01", { auditRequest: { title: audit.auditTitle, department: audit.department || "Compliance" }, applicableObligations: obligations }, context),
    safeRunAgent("GOV_AUD_02", { auditTitle: audit.auditTitle, auditType: audit.auditType, scope: audit.scope || audit.department || "Enterprise GRC" }, context),
    safeRunAgent("GOV_AUD_03", { auditTitle: audit.auditTitle, observations: audit.observations || audit.notes || "Initial audit review scheduled." }, context),
  ]);

  const workflowResult = {
    workflow: "audit-management",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_AUD_01", "GOV_AUD_02", "GOV_AUD_03"],
    results: {
      auditScope,
      auditChecklist,
      findingDraft,
    },
  };

  workflowResult.cmsRecord = await storeComplianceInCms(
    {
      title: `Audit Intelligence Brief: ${audit.auditTitle || "Statutory Audit"}`,
      workflow: workflowResult.workflow,
      agentsInvoked: workflowResult.agentsInvoked,
      metadata: {
        "Audit Title": audit.auditTitle,
        "Audit Type": audit.auditType,
        Department: audit.department || "Compliance",
      },
      results: workflowResult.results,
    },
    context
  );

  return workflowResult;
}

/**
 * 7. CAPA Root-Cause Evaluation, Validation & Effectiveness Criteria Workflow (3 Agents)
 * Auto-triggered on POST /api/grc/remediation
 */
export async function runCapaValidationWorkflow(capa = {}, context = {}) {
  const startedAt = Date.now();
  const primaryAction = Array.isArray(capa.correctiveActions)
    ? capa.correctiveActions[0] || capa.description || capa.title
    : capa.correctiveActions || capa.description || capa.title;

  const [rootCauseEval, actionValidation, effectivenessCriteria] = await Promise.all([
    safeRunAgent("GOV_CAP_01", { title: capa.title, description: capa.description, regulation: capa.regulation, rootCause: capa.rootCause }, context),
    safeRunAgent("GOV_CAP_02", { rootCause: capa.rootCause || capa.description || "Control gap identified", correctiveAction: primaryAction || "Implement control remediation", owner: capa.owner || capa.assignedTo || "Compliance Officer", targetDate: capa.targetCompletionDate || "" }, context),
    safeRunAgent("GOV_CAP_03", { title: capa.title, correctiveAction: primaryAction, regulation: capa.regulation }, context),
  ]);

  const workflowResult = {
    workflow: "capa-validation",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_CAP_01", "GOV_CAP_02", "GOV_CAP_03"],
    results: {
      rootCauseEvaluation: rootCauseEval,
      correctiveActionValidation: actionValidation,
      effectivenessCriteria,
    },
  };

  workflowResult.cmsRecord = await storeComplianceInCms(
    {
      title: `CAPA Remediation Record: ${capa.title || "Corrective Action"}`,
      workflow: workflowResult.workflow,
      agentsInvoked: workflowResult.agentsInvoked,
      metadata: {
        "CAPA Title": capa.title,
        Regulation: capa.regulation,
        Owner: capa.owner || capa.assignedTo || "Compliance Officer",
        "Target Date": capa.targetCompletionDate || "—",
      },
      results: workflowResult.results,
    },
    context
  );

  return workflowResult;
}

/**
 * 8. Executive Action Prioritization, Synthesis, Jira & Communication Workflow (4 Agents)
 * Auto-triggered on POST /api/compliance/generate & POST /api/agents/auto-workflow (executive-intelligence)
 */
export async function runExecutiveWorkflow(payload = {}, context = {}) {
  const startedAt = Date.now();
  const items = Array.isArray(payload.items) && payload.items.length > 0
    ? payload.items.slice(0, 20).map((it, idx) => ({
        id: it.id || it.ruleId || `ITEM-${idx + 1}`,
        title: it.title || it.complianceName || "Compliance Obligation",
        severity: it.priority || it.severity || "High",
        dueDate: it.deadline || it.dueDate || new Date().toISOString().slice(0, 10),
        downstreamDependents: Number(it.downstreamDependents || 1),
      }))
    : [{ id: "ITEM-1", title: payload.title || "Statutory Compliance Review", severity: "High", dueDate: new Date().toISOString().slice(0, 10), downstreamDependents: 1 }];

  const topItem = items[0];
  const [prioritization, synthesis, communication, jiraWorkItem] = await Promise.all([
    safeRunAgent("GOV_MGT_002", { items }, context),
    safeRunAgent("GOV_MGT_001", { companyName: payload.companyName || "Enterprise", summary: payload.summary || {}, topItems: items.slice(0, 5) }, context),
    safeRunAgent("GOV_NOT_01", { eventType: payload.eventType || "compliance_digest", complianceName: topItem.title, dueDate: topItem.dueDate, audience: "Compliance Officer" }, context),
    safeRunAgent("GOV_WKL_01", { complianceName: topItem.title, dueDate: topItem.dueDate }, context),
  ]);

  return {
    workflow: "executive-intelligence",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: ["GOV_MGT_002", "GOV_MGT_001", "GOV_NOT_01", "GOV_WKL_01"],
    results: {
      actionPrioritization: prioritization,
      riskAuditSynthesis: synthesis,
      complianceCommunication: communication,
      jiraWorkItem,
    },
  };
}

/**
 * Unified workflow dispatcher for POST /api/agents/auto-workflow
 */
export async function dispatchAutoWorkflow(workflowType, payload = {}, context = {}) {
  switch (workflowType) {
    case "regulatory-intelligence":
    case "due-date-penalty-check":
      return runRegulatoryIntelligenceWorkflow(payload, context);
    case "applicability":
    case "applicability-assessment":
      return runApplicabilityWorkflow(payload, context);
    case "periodicity-rule":
      return runPeriodicityRuleWorkflow(payload, context);
    case "evidence-validation":
      return runEvidenceValidationWorkflow(payload, context);
    case "risk-penalty":
    case "risk-and-penalty":
      return runRiskPenaltyWorkflow(payload, context);
    case "audit-management":
      return runAuditWorkflow(payload, context);
    case "capa-validation":
      return runCapaValidationWorkflow(payload, context);
    case "executive-intelligence":
      return runExecutiveWorkflow(payload, context);
    default:
      throw new Error(
        `Unknown workflow '${workflowType}'. Supported: regulatory-intelligence, due-date-penalty-check, applicability, periodicity-rule, evidence-validation, risk-penalty, audit-management, capa-validation, executive-intelligence.`
      );
  }
}
