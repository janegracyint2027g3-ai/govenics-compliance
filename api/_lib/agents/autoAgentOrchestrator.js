// api/_lib/agents/autoAgentOrchestrator.js
// Automatic Multi-Agent Workflow Orchestrator for GOVENICS 32-Agent Framework
// Invokes relevant Vercel Non-LLM + Supabase LLM agents automatically whenever
// regulatory intelligence, penalty checking, due-date identification, applicability,
// evidence validation, risk scoring, or CAPA validation is needed.

import { executeGovenicsAgent } from "./agentRegistry.js";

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
 * 1. Regulatory Intelligence, Penalty Checking & Due-Date Identification Workflow
 * Auto-triggered when a statutory provision / regulation is ingested or analyzed.
 */
export async function runRegulatoryIntelligenceWorkflow(provision = {}, context = {}) {
  const startedAt = Date.now();
  const title = provision.actFullTitle || provision.actShortTitle || provision.title || "";
  const text = provision.provisionText || provision.complianceObligation || provision.text || "";
  const clauseRef = provision.sectionNumber || provision.clauseRef || "Section 1";

  const [
    classification,
    obligation,
    frequency,
    dueDateRule,
    penaltyCheck,
    evidenceReq,
    deptMap,
  ] = await Promise.all([
    safeRunAgent("GOV_REG_02", { title, text }, context),
    safeRunAgent("GOV_CMP_02", { clauseRef, text }, context),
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

  return {
    workflow: "regulatory-intelligence",
    autoTriggered: true,
    executedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - startedAt,
    agentsInvoked: [
      "GOV_REG_02",
      "GOV_CMP_02",
      "GOV_CMP_04",
      "GOV_CMP_05",
      "GOV_CMP_06",
      "GOV_CMP_07",
      "GOV_MAP_001",
      "GOV_MAP_002",
    ],
    results: {
      classification,
      obligation,
      frequency,
      dueDateRule,
      penaltyCheck,
      evidenceRequirement: evidenceReq,
      departmentMapping: deptMap,
      roleAssignment: roleMap,
    },
  };
}

/**
 * 2. Organizational & Process Applicability + Statutory Exemption Workflow
 * Auto-triggered when evaluating regulatory applicability for an organization.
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
 * 3. Evidence Metadata Extraction, Matching & Validation Workflow
 * Auto-triggered when compliance evidence or certificates are uploaded.
 */
export async function runEvidenceValidationWorkflow(evidence = {}, context = {}) {
  const startedAt = Date.now();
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
        compliancePeriod: evidence.expiryDate ? String(evidence.expiryDate).slice(0, 7) : new Date().toISOString().slice(0, 7),
        evidenceMetadata: {
          organizationId: evidence.companyId || context.companyId || "ORG",
          obligationId: evidence.linkedRuleId || evidence.govtCode || "OBL",
          compliancePeriod: evidence.expiryDate ? String(evidence.expiryDate).slice(0, 7) : new Date().toISOString().slice(0, 7),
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
 * 4. Risk Identification, Likelihood & Statutory Penalty Impact Workflow
 * Auto-triggered when a compliance risk item is registered.
 */
export async function runRiskPenaltyWorkflow(risk = {}, context = {}) {
  const startedAt = Date.now();
  const [riskIdentification, likelihood, impact, penaltyExposure] = await Promise.all([
    safeRunAgent(
      "GOV_RSK_01",
      {
        title: risk.title,
        description: risk.description,
        regulation: risk.regulation,
        department: risk.department,
      },
      context
    ),
    safeRunAgent(
      "GOV_RSK_02",
      {
        controlStatus: risk.controlStatus || "Partial",
        priorIncidents: Number(risk.priorIncidents || 0),
        overdueDays: Number(risk.overdueDays || 0),
      },
      context
    ),
    safeRunAgent(
      "GOV_RSK_03",
      {
        criminalPenalty: Boolean(risk.criminalPenalty),
        licenseRevocation: Boolean(risk.licenseRevocation),
        financialPenaltyInr: Number(risk.financialPenaltyInr || 100000),
      },
      context
    ),
    safeRunAgent(
      "GOV_CMP_06",
      {
        clauseRef: risk.regulation || risk.title,
        text: `${risk.title || ""} ${risk.description || ""}`.trim(),
      },
      context
    ),
  ]);

  return {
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
}

/**
 * 5. CAPA Root-Cause Evaluation, Validation & Effectiveness Criteria Workflow
 * Auto-triggered when a remediation / CAPA action is created.
 */
export async function runCapaValidationWorkflow(capa = {}, context = {}) {
  const startedAt = Date.now();
  const primaryAction = Array.isArray(capa.correctiveActions)
    ? capa.correctiveActions[0] || capa.description || capa.title
    : capa.correctiveActions || capa.description || capa.title;

  const [rootCauseEval, actionValidation, effectivenessCriteria] = await Promise.all([
    safeRunAgent(
      "GOV_CAP_01",
      {
        title: capa.title,
        description: capa.description,
        regulation: capa.regulation,
        rootCause: capa.rootCause,
      },
      context
    ),
    safeRunAgent(
      "GOV_CAP_02",
      {
        rootCause: capa.rootCause || capa.description || "Control gap identified",
        correctiveAction: primaryAction || "Implement control remediation",
        owner: capa.owner || capa.assignedTo || "Compliance Officer",
        targetDate: capa.targetCompletionDate || "",
      },
      context
    ),
    safeRunAgent(
      "GOV_CAP_03",
      {
        title: capa.title,
        correctiveAction: primaryAction,
        regulation: capa.regulation,
      },
      context
    ),
  ]);

  return {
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
    case "evidence-validation":
      return runEvidenceValidationWorkflow(payload, context);
    case "risk-penalty":
    case "risk-and-penalty":
      return runRiskPenaltyWorkflow(payload, context);
    case "capa-validation":
      return runCapaValidationWorkflow(payload, context);
    default:
      throw new Error(
        `Unknown workflow '${workflowType}'. Supported: regulatory-intelligence, due-date-penalty-check, applicability, evidence-validation, risk-penalty, capa-validation.`
      );
  }
}
