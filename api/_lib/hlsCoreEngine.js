// api/_lib/hlsCoreEngine.js
// GOVENICS HLS Core (Harmonized Structure Management System) Engine
// Connects Clauses 04–10 across ISO 37301, 31000, 9001, 27001, 14001, 45001
// with CCO, FCO, Industry Classification, Risk Register, Evidence, Audits, and CAPA.

export const ISO_STANDARDS_REGISTRY = [
  {
    code: "ISO 37301",
    title: "Compliance Management Systems",
    version: "2021 (Amd 1:2024 Climate Change)",
    domain: "Enterprise & Regulatory Compliance",
    certificationType: "Certifiable Management System (Type A)",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
  },
  {
    code: "ISO 31000",
    title: "Risk Management — Guidelines",
    version: "2018",
    domain: "Enterprise Risk Framework",
    certificationType: "Guidance Standard (Non-certifiable)",
    clauseFocus: ["04", "05", "06", "09", "10"],
  },
  {
    code: "ISO 9001",
    title: "Quality Management Systems",
    version: "2015 (Amd 1:2024 Climate Change)",
    domain: "Quality & Process Governance",
    certificationType: "Certifiable Management System",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
  },
  {
    code: "ISO/IEC 27001",
    title: "Information Security Management Systems",
    version: "2022 (Amd 1:2024)",
    domain: "Cybersecurity & Data Privacy",
    certificationType: "Certifiable Management System + Annex A Controls",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
  },
  {
    code: "ISO 14001",
    title: "Environmental Management Systems",
    version: "2015 (Amd 1:2024)",
    domain: "Environmental & SPCB/CPCB Compliance",
    certificationType: "Certifiable Management System",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
  },
  {
    code: "ISO 45001",
    title: "Occupational Health and Safety Management Systems",
    version: "2018 (Amd 1:2024)",
    domain: "EHS, Factory & Workplace Safety",
    certificationType: "Certifiable Management System",
    clauseFocus: ["04", "05", "06", "07", "08", "09", "10"],
  },
];

export const HLS_CLAUSES = [
  { clauseNumber: "04", title: "Context of the Organisation", ownerRole: "CCO / Executive" },
  { clauseNumber: "05", title: "Leadership", ownerRole: "Board / CCO / FCO" },
  { clauseNumber: "06", title: "Planning", ownerRole: "CCO / Risk Owner" },
  { clauseNumber: "07", title: "Support", ownerRole: "HR / Compliance Ops" },
  { clauseNumber: "08", title: "Operation", ownerRole: "CCO & FCO" },
  { clauseNumber: "09", title: "Performance Evaluation", ownerRole: "Internal & Statutory Audit" },
  { clauseNumber: "10", title: "Improvement", ownerRole: "CCO / CAPA Owner" },
];

export function buildDefaultMappings(obligations = []) {
  const topObligation = obligations[0];
  return [
    {
      mappingId: "MAP-HLS-04",
      clauseNumber: "04",
      standardCode: "ISO 37301",
      requirementRef: "4.1–4.5 Organizational Context & Compliance Obligations",
      controlName: "MCA/NIC Industry Applicability & Legal Register Scoping",
      regulatoryObligation: topObligation?.title || "Applicable Central & State Statutory Register",
      responsibleOfficer: "Chief Compliance Officer",
      evidenceRef: "Classification & Context Report",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-05",
      clauseNumber: "05",
      standardCode: "ISO 37301",
      requirementRef: "5.1–5.3 Leadership, Policy & Governing Roles",
      controlName: "Board Compliance Charter & CCO/FCO Authority Matrix",
      regulatoryObligation: "Companies Act Sec 134(5) & Sec 173 Governance",
      responsibleOfficer: "Chief Compliance Officer / FCO",
      evidenceRef: "Signed Policy & Authority Matrix",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-06",
      clauseNumber: "06",
      standardCode: "ISO 37301 / ISO 31000",
      requirementRef: "6.1–6.3 Compliance Risk Assessment & Objectives",
      controlName: "Risk Identification, Scoring & Mitigation Control",
      regulatoryObligation: topObligation?.legislation || "Companies Act Sec 134(5)(e) Risk Control",
      responsibleOfficer: "Chief Compliance Officer",
      evidenceRef: "Risk Assessment Register",
      auditFindingRef: "Linked to Risk Heatmap",
      capaRef: "Risk Mitigation Plan",
    },
    {
      mappingId: "MAP-HLS-07",
      clauseNumber: "07",
      standardCode: "ISO/IEC 27001 / ISO 37301",
      requirementRef: "7.1–7.5 Competence, Awareness & Documented Information",
      controlName: "Version-Controlled Policy & Evidence Repository",
      regulatoryObligation: "POSH Awareness & Statutory Record Retention",
      responsibleOfficer: "HR / Compliance Officer",
      evidenceRef: "Training Logs & Evidence Vault",
      auditFindingRef: "None",
      capaRef: "None",
    },
    {
      mappingId: "MAP-HLS-08",
      clauseNumber: "08",
      standardCode: "ISO 37301 / ISO 14001 / ISO 45001",
      requirementRef: "8.1–8.4 Operational Planning, Controls & Filing Execution",
      controlName: "CCO Statutory Execution & FCO GST/Tax/MCA Maker-Checker",
      regulatoryObligation: "GST, TDS, MCA AOC-4/MGT-7, Factories & EHS Filings",
      responsibleOfficer: "CCO & Financial Compliance Officer",
      evidenceRef: "Challan, SRN, ARN & Factory Licences",
      auditFindingRef: "Audit Observation Linkage",
      capaRef: "Linked CAPA",
    },
    {
      mappingId: "MAP-HLS-09",
      clauseNumber: "09",
      standardCode: "ISO 9001 / ISO 37301",
      requirementRef: "9.1–9.3 Monitoring, Internal Audit & Management Review",
      controlName: "Statutory/Internal Audit & Board Management Review",
      regulatoryObligation: "Companies Act Sec 138 Internal Audit & Sec 143 Statutory Audit",
      responsibleOfficer: "Statutory & Internal Auditors",
      evidenceRef: "Audit Reports & MRM Minutes",
      auditFindingRef: "Open Audit Findings",
      capaRef: "Audit Follow-up CAPA",
    },
    {
      mappingId: "MAP-HLS-10",
      clauseNumber: "10",
      standardCode: "ISO 37301 / ISO 45001",
      requirementRef: "10.1–10.3 Nonconformity, Corrective Action & Continual Improvement",
      controlName: "Root Cause Analysis & Verified CAPA Closure",
      regulatoryObligation: "Incident Remediation & Non-Compliance Closure",
      responsibleOfficer: "Chief Compliance Officer",
      evidenceRef: "RCA & Closure Verification Proof",
      auditFindingRef: "Linked Non-Conformity",
      capaRef: "CAPA Closure Record",
    },
  ];
}

export function computeClauseProgress(hlsState, crossLinks) {
  const { obligations = [], fcoFilings = [], risks = [], policies = [], audits = [], capas = [] } = crossLinks;

  const c04Done = Boolean(hlsState.context?.scopeStatement || crossLinks.classification);
  const c05Done = Boolean(hlsState.leadership?.ccoAssigned && hlsState.leadership?.fcoAssigned) || policies.length > 0;
  const c06Done = risks.length > 0 || (hlsState.planning?.objectives?.length || 0) > 0;
  const c07Done = (hlsState.support?.trainings?.length || 0) > 0 || (hlsState.documents?.length || 0) > 0 || policies.length > 0;
  const c08Total = obligations.length + fcoFilings.length;
  const c08Completed =
    obligations.filter((o) => o.status === "Completed").length +
    fcoFilings.filter((f) => f.status === "Filed").length;
  const c08Pct = c08Total > 0 ? Math.round((c08Completed / c08Total) * 100) : 0;
  const c09Done = audits.length > 0 || (hlsState.managementReviews?.length || 0) > 0;
  const c10Total = capas.length + (hlsState.improvements?.length || 0);
  const c10Done =
    capas.filter((c) => c.stage === "Closed" || c.status === "Closed").length +
    (hlsState.improvements || []).filter((i) => i.stage === "Closed").length;
  const c10Pct = c10Total > 0 ? Math.round((c10Done / c10Total) * 100) : 0;

  return [
    { clause: "04", title: "Context of Organisation", progress: c04Done ? 100 : 25, status: c04Done ? "Established" : "In Progress" },
    { clause: "05", title: "Leadership", progress: c05Done ? 100 : 20, status: c05Done ? "Approved" : "Pending" },
    { clause: "06", title: "Planning", progress: c06Done ? 85 : 15, status: c06Done ? "Active" : "Pending" },
    { clause: "07", title: "Support", progress: c07Done ? 80 : 15, status: c07Done ? "Active" : "Pending" },
    { clause: "08", title: "Operation", progress: c08Pct, status: c08Total > 0 ? "Executing" : "Not Started" },
    { clause: "09", title: "Performance Evaluation", progress: c09Done ? 75 : 10, status: c09Done ? "Active" : "Pending" },
    { clause: "10", title: "Improvement", progress: c10Pct, status: c10Total > 0 ? "Tracking" : "Pending" },
  ];
}
