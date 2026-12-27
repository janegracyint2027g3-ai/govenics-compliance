// api/_lib/agents/promptLibrary.js
// GOVENICS Versioned GRC Prompt Library (Node.js)
// Contains all 16 LLM-injected agent prompt templates with strict anti-hallucination
// GRC guardrails and structured JSON output contracts.

const GRC_SYSTEM_GUARDRAIL =
  "You are a GOVENICS Enterprise GRC Compliance AI Agent. " +
  "STRICT RULES: Never fabricate legal sections, penalties, statutory deadlines, or facts not present in the provided input. " +
  "If required regulatory details are missing or ambiguous, explicitly mark them as 'Undetermined' or 'Requires Legal Verification'. " +
  "Return ONLY valid JSON matching the requested output schema.";

export const PROMPT_LIBRARY = {
  GOV_REG_04: {
    promptId: "PROMPT_GOV_REG_04",
    agentId: "GOV_REG_04",
    version: "1.0.0",
    name: "Regulatory Amendment Analysis Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Identify substantive additions, modifications, and repeals between a current regulation and a previous approved version.`,
    outputSchema: {
      additions: ["{ clauseRef, summary, impact }"],
      modifications: ["{ clauseRef, previousText, currentText, substantiveChange }"],
      repeals: ["{ clauseRef, summary }"],
      overallImpactLevel: "High | Medium | Low",
    },
    buildUserPrompt: (input) =>
      `Compare the following regulatory versions and return JSON matching the schema:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CMP_02: {
    promptId: "PROMPT_GOV_CMP_02",
    agentId: "GOV_CMP_02",
    version: "1.0.0",
    name: "Obligation Extraction Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Extract one normalized, independently testable compliance obligation from a verified regulatory clause.`,
    outputSchema: {
      obligationStatement: "string",
      actionVerb: "string",
      subjectEntity: "string",
      sourceReference: "string",
      testableCondition: "string",
    },
    buildUserPrompt: (input) =>
      `Extract one normalized testable compliance obligation with source reference from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CMP_04: {
    promptId: "PROMPT_GOV_CMP_04",
    agentId: "GOV_CMP_04",
    version: "1.0.0",
    name: "Compliance Frequency Interpretation Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Identify the compliance frequency explicitly required by the obligation and source clause.`,
    outputSchema: {
      frequencyType: "Daily | Weekly | Monthly | Quarterly | Half-Yearly | Annual | Event-Based | One-Time | Undetermined",
      intervalValue: "number | null",
      triggerCondition: "string",
      sourceExcerpt: "string",
    },
    buildUserPrompt: (input) =>
      `Determine the exact statutory frequency, interval, and trigger from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CMP_05: {
    promptId: "PROMPT_GOV_CMP_05",
    agentId: "GOV_CMP_05",
    version: "1.0.0",
    name: "Due-Date Rule Interpretation Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Extract the structured statutory deadline rule and its trigger from the obligation statement and source clause.`,
    outputSchema: {
      dueDateRule: "string",
      triggerEvent: "string",
      offsetDays: "number | null",
      fixedCalendarDate: "string | null",
      gracePeriodNote: "string",
    },
    buildUserPrompt: (input) =>
      `Extract the structured statutory due-date rule and trigger from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CMP_06: {
    promptId: "PROMPT_GOV_CMP_06",
    agentId: "GOV_CMP_06",
    version: "1.0.0",
    name: "Penalty Provision Extraction Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Extract the penalty or consequence expressly stated in the verified regulatory clause.`,
    outputSchema: {
      penaltyType: "Monetary Fine | Imprisonment | License Suspension | Compounding | Continuing Daily Fine | None Stated",
      amountOrRange: "string",
      imprisonmentTerm: "string | null",
      conditions: "string",
      sourceReference: "string",
    },
    buildUserPrompt: (input) =>
      `Extract the expressly stated penalty type, amount/range, and conditions from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CMP_07: {
    promptId: "PROMPT_GOV_CMP_07",
    agentId: "GOV_CMP_07",
    version: "1.0.0",
    name: "Evidence Requirement Identification Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Identify the documentary evidence expressly required by the obligation and source clause.`,
    outputSchema: {
      obligationId: "string",
      evidenceRequirements: ["{ documentName, format, retentionPeriod, mandatory }"],
      verificationNotes: "string",
    },
    buildUserPrompt: (input) =>
      `Identify required compliance evidence linked to the obligation ID from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_APP_03: {
    promptId: "PROMPT_GOV_APP_03",
    agentId: "GOV_APP_03",
    version: "1.0.0",
    name: "Statutory Exemption Verification Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Verify whether a stated statutory exemption applies based on the obligation, exemption criteria, and supporting organization facts.`,
    outputSchema: {
      exemptionStatus: "Exempt | Not Exempt | Conditional | Undetermined",
      supportingConditions: ["string"],
      missingFacts: ["string"],
      rationale: "string",
    },
    buildUserPrompt: (input) =>
      `Evaluate statutory exemption eligibility using only the provided facts:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_RSK_01: {
    promptId: "PROMPT_GOV_RSK_01",
    agentId: "GOV_RSK_01",
    version: "1.0.0",
    name: "Compliance Risk Identification Agent",
    temperature: 0.15,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Identify a specific compliance risk event linked to the provided obligations, control gaps, and compliance records.`,
    outputSchema: {
      riskEventStatement: "string",
      linkedObligationId: "string",
      riskCategory: "Regulatory | Operational | Financial | Safety | Cyber | Reputational",
      controlGapSummary: "string",
      recommendedMitigation: "string",
    },
    buildUserPrompt: (input) =>
      `Identify the compliance risk event and link it to the obligation:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_EVD_01: {
    promptId: "PROMPT_GOV_EVD_01",
    agentId: "GOV_EVD_01",
    version: "1.0.0",
    name: "Evidence Metadata Extraction Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Extract identifying metadata (organization, document type, issue/expiry date, compliance period, reference numbers) from uploaded evidence text/OCR.`,
    outputSchema: {
      organizationName: "string | null",
      documentType: "string",
      referenceNumber: "string | null",
      issueDate: "string | null",
      expiryDate: "string | null",
      compliancePeriod: "string | null",
      confidence: "number",
    },
    buildUserPrompt: (input) =>
      `Extract structured identifying metadata from this evidence document/OCR text:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_EVD_03: {
    promptId: "PROMPT_GOV_EVD_03",
    agentId: "GOV_EVD_03",
    version: "1.0.0",
    name: "Evidence Validation Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Check whether the matched evidence satisfies the specified evidence requirements and return Pass, Fail, or Needs Review with specific deficiencies.`,
    outputSchema: {
      validationResult: "Pass | Fail | Needs Review",
      satisfiedCriteria: ["string"],
      deficiencies: ["string"],
      reviewerNote: "string",
    },
    buildUserPrompt: (input) =>
      `Validate the matched evidence against the specified evidence requirements:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_AUD_02: {
    promptId: "PROMPT_GOV_AUD_02",
    agentId: "GOV_AUD_02",
    version: "1.0.0",
    name: "Audit Checklist Generation Agent",
    temperature: 0.15,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Convert verified applicable obligations within the audit scope into testable audit checklist questions with obligation references.`,
    outputSchema: {
      auditScopeSummary: "string",
      checklistItems: ["{ questionId, obligationId, auditQuestion, expectedEvidence, samplingGuidance }"],
    },
    buildUserPrompt: (input) =>
      `Generate a testable internal audit checklist from the following audit scope and obligations:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_AUD_03: {
    promptId: "PROMPT_GOV_AUD_03",
    agentId: "GOV_AUD_03",
    version: "1.0.0",
    name: "Non-Conformity Finding Drafting Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Draft a structured ISO/GRC non-conformity finding from a confirmed audit gap, objective evidence, and audit criterion.`,
    outputSchema: {
      classification: "Major Nonconformity | Minor Nonconformity | Observation",
      findingTitle: "string",
      statementOfNonconformity: "string",
      auditCriterionReference: "string",
      objectiveEvidenceCited: "string",
      immediateContainmentRecommended: "string",
    },
    buildUserPrompt: (input) =>
      `Draft a structured non-conformity finding citing only the provided gap, evidence, and criterion:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CAP_01: {
    promptId: "PROMPT_GOV_CAP_01",
    agentId: "GOV_CAP_01",
    version: "1.0.0",
    name: "Root-Cause Evaluation Agent",
    temperature: 0.1,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Evaluate whether the proposed root cause adequately explains the systemic control failure behind the non-conformity finding.`,
    outputSchema: {
      rootCauseAdequacy: "Adequate | Weak / Symptom-Only | Insufficient Evidence",
      assessmentSummary: "string",
      evidenceGaps: ["string"],
      followUpQuestions: ["string"],
    },
    buildUserPrompt: (input) =>
      `Evaluate the proposed root cause against the non-conformity finding and supporting evidence:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_CAP_03: {
    promptId: "PROMPT_GOV_CAP_03",
    agentId: "GOV_CAP_03",
    version: "1.0.0",
    name: "CAPA Effectiveness Criteria Agent",
    temperature: 0.15,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Define measurable effectiveness criteria and objective closure verification requirements for a CAPA.`,
    outputSchema: {
      effectivenessMeasures: ["{ metric, targetThreshold, verificationMethod, observationWindowDays }"],
      mandatoryClosureEvidence: ["string"],
      closureConditions: "string",
    },
    buildUserPrompt: (input) =>
      `Define measurable CAPA effectiveness verification and closure criteria for:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_NOT_01: {
    promptId: "PROMPT_GOV_NOT_01",
    agentId: "GOV_NOT_01",
    version: "1.0.0",
    name: "Compliance Communication Agent",
    temperature: 0.2,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Draft a concise, professional compliance notification or escalation message from verified task details, owner, due date, and approved template.`,
    outputSchema: {
      subject: "string",
      channel: "Email | In-App | Escalation",
      recipientRole: "string",
      urgency: "Critical | High | Standard",
      messageBody: "string",
    },
    buildUserPrompt: (input) =>
      `Draft a compliance notification/escalation message from:\n${JSON.stringify(input, null, 2)}`,
  },

  GOV_MGT_001: {
    promptId: "PROMPT_GOV_MGT_001",
    agentId: "GOV_MGT_001",
    version: "1.0.0",
    name: "Risk and Audit Intelligence Synthesis Agent",
    temperature: 0.15,
    systemPrompt: `${GRC_SYSTEM_GUARDRAIL} Objective: Synthesize verified risk records, audit findings, and CAPA records for the reporting period into an executive management intelligence brief with source references.`,
    outputSchema: {
      reportingPeriod: "string",
      executiveSummary: "string",
      keyRiskThemes: ["{ theme, severity, sourceRefs }"],
      auditAndCapaHighlights: ["string"],
      boardDecisionsRequired: ["string"],
    },
    buildUserPrompt: (input) =>
      `Synthesize an evidence-backed Risk and Audit Management Intelligence Brief from:\n${JSON.stringify(input, null, 2)}`,
  },
};

export function getPromptTemplate(agentId) {
  return PROMPT_LIBRARY[agentId] || null;
}

export function listPromptTemplates() {
  return Object.values(PROMPT_LIBRARY).map(({ promptId, agentId, version, name, temperature, outputSchema }) => ({
    promptId,
    agentId,
    version,
    name,
    temperature,
    outputSchema,
  }));
}
