// src/components/dashboard/roleKpiEngine.ts
// Real-data KPI, Insights & RACI Engine — strictly derived from live GOVENICS records (zero synthetic data).

import type { DashboardDataBundle } from "./types";

export type RoleCode =
  | "BOD"
  | "CEO"
  | "CCO"
  | "CM"
  | "CO"
  | "LEG"
  | "DH"
  | "FO"
  | "IA"
  | "EC"
  | "IT"
  | "GA";

export type FunctionScope = "All" | "Finance" | "HR" | "EHS" | "IT" | "Procurement";

export interface RoleMeta {
  code: RoleCode;
  shortLabel: string;
  title: string;
  objective: string;
  primaryFocus: string;
}

export const ROLE_DEFINITIONS: RoleMeta[] = [
  {
    code: "BOD",
    shortLabel: "BOD",
    title: "Board of Directors",
    objective: "Strategic governance, enterprise oversight & board-level risk intelligence",
    primaryFocus: "Enterprise Risk Heatmap, Critical Exposures, Unresolved Audit Findings & Penalties",
  },
  {
    code: "CEO",
    shortLabel: "CEO",
    title: "Chief Executive Officer",
    objective: "Organisation-wide GRC performance, business impact & strategic decisions",
    primaryFocus: "Entity Health, Departmental Overdues, Regulatory Changes & Financial Exposure",
  },
  {
    code: "CCO",
    shortLabel: "CCO",
    title: "Chief Compliance Officer",
    objective: "Enterprise compliance governance, statutory obligations & regulatory oversight",
    primaryFocus: "Obligation Completion, Non-Compliance, Amendments, Evidence & CAPA Oversight",
  },
  {
    code: "CM",
    shortLabel: "CM",
    title: "Compliance Manager",
    objective: "Compliance planning, team workload coordination, monitoring & Jira sync",
    primaryFocus: "Activity Completion, Escalations, Evidence Pending Verification & Jira Tasks",
  },
  {
    code: "CO",
    shortLabel: "CO",
    title: "Compliance Officer",
    objective: "Daily compliance execution, filings, evidence submission & deadline tracking",
    primaryFocus: "Assigned Obligations, Upcoming Deadlines, Overdue Actions & Jira Subtasks",
  },
  {
    code: "LEG",
    shortLabel: "LEG",
    title: "Legal Head / Counsel",
    objective: "Legal interpretation, statutory notices, regulatory amendments & legal risk",
    primaryFocus: "Regulatory Notices, Legal Risk Register, Amendments & Statutory Deadlines",
  },
  {
    code: "DH",
    shortLabel: "DH",
    title: "Department Head",
    objective: "Departmental accountability, ownership, audit observations & CAPA closure",
    primaryFocus: "Department Compliance Score, Owned Obligations, Risks & CAPA Progress",
  },
  {
    code: "FO",
    shortLabel: "FO",
    title: "Functional Owner",
    objective: "Execution of compliance within assigned function (Finance, HR, EHS, IT, Procurement)",
    primaryFocus: "Function-Filtered Statutory Obligations, Deadlines, Evidence & Functional Risks",
  },
  {
    code: "IA",
    shortLabel: "IA",
    title: "Internal Auditor",
    objective: "Independent assurance, audit testing, findings validation & CAPA verification",
    primaryFocus: "Planned vs Completed Audits, Finding Severity, CAPA Ageing & Evidence Review",
  },
  {
    code: "EC",
    shortLabel: "EC",
    title: "External Consultant",
    objective: "Specialist advisory, gap assessments, regulatory research & client support",
    primaryFocus: "Open Compliance Gaps, Advisory Reviews, Evidence Readiness & Deadlines",
  },
  {
    code: "IT",
    shortLabel: "IT",
    title: "IT Administrator",
    objective: "Technical configuration, cyber/privacy controls, integration & sync health",
    primaryFocus: "Cyber/DPDP Obligations, Jira Integration Health, Sync Logs & Security Risks",
  },
  {
    code: "GA",
    shortLabel: "GA",
    title: "GOVENICS Administrator",
    objective: "Platform administration, industry/ICP calibration, module & sync governance",
    primaryFocus: "Organisation Profile Calibration, Module Coverage, Assessments & Sync Health",
  },
];

export function mapDesignationToRole(designation?: string | null): RoleCode {
  const d = (designation || "").toLowerCase();
  if (/board|director|chairman|trustee/.test(d)) return "BOD";
  if (/ceo|chief executive|managing director|founder|president/.test(d)) return "CEO";
  if (/cco|chief compliance|compliance head/.test(d)) return "CCO";
  if (/compliance manager/.test(d)) return "CM";
  if (/compliance officer/.test(d)) return "CO";
  if (/legal|counsel|advocate|company secretary|\bcs\b/.test(d)) return "LEG";
  if (/department head|hod|plant head|factory manager/.test(d)) return "DH";
  if (/audit|auditor/.test(d)) return "IA";
  if (/consultant|advisor/.test(d)) return "EC";
  if (/\bit\b|ciso|cto|system admin|security/.test(d)) return "IT";
  if (/govenics admin|super admin|platform admin/.test(d)) return "GA";
  if (/cfo|finance|hr|ehs|safety|procurement|operations/.test(d)) return "FO";
  return "CCO";
}

export function detectDefaultFunction(designation?: string | null): FunctionScope {
  const d = (designation || "").toLowerCase();
  if (/cfo|finance|tax|account/.test(d)) return "Finance";
  if (/hr|human|people|payroll/.test(d)) return "HR";
  if (/ehs|safety|environment|factory/.test(d)) return "EHS";
  if (/\bit\b|cyber|ciso|cto|data/.test(d)) return "IT";
  if (/procurement|supply|vendor/.test(d)) return "Procurement";
  return "All";
}

export function filterByFunctionScope(items: any[], fnScope: FunctionScope): any[] {
  if (fnScope === "All") return items;
  const patterns: Record<Exclude<FunctionScope, "All">, RegExp> = {
    Finance: /tax|gst|tds|tcs|income|audit|financial|mca|roc|accounting|fema/i,
    HR: /labour|employment|epf|esic|posh|wage|bonus|gratuity|shop|payroll|workforce/i,
    EHS: /environment|health|safety|ehs|factory|fire|explosive|pollution|cpcb|spcb|waste|boiler/i,
    IT: /cyber|privacy|dpdp|cert-in|data|iso 27001|it act|information security/i,
    Procurement: /supply chain|vendor|trade|import|export|customs|dgft|iec|quality|bis/i,
  };
  const rx = patterns[fnScope];
  return items.filter((it) =>
    rx.test(`${it.category || ""} ${it.title || ""} ${it.legislation || ""} ${it.department || ""}`)
  );
}

export interface TracedKpi {
  id: string;
  label: string;
  value: string | number;
  subtext: string;
  formula: string;
  sourceTable: string;
  tone: "navy" | "blue" | "emerald" | "amber" | "rose";
  drillTarget?: string;
}

export interface GroundedInsight {
  id: string;
  category: string;
  severity: "Critical" | "High" | "Medium" | "Info";
  message: string;
  recordCount: number;
  recommendedAction: string;
  route: string;
}

export interface JiraMonitoringSlice {
  tasks: any[];
  logs: any[];
  metrics?: Record<string, any>;
}

export function parseDueDays(deadline?: string | null): number | null {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}/.test(String(deadline).trim())) return null;
  const ms = new Date(String(deadline).trim().slice(0, 10)).getTime();
  if (Number.isNaN(ms)) return null;
  return Math.ceil((ms - Date.now()) / 86400000);
}

export function computeKpiMetrics(bundle: DashboardDataBundle, jira?: JiraMonitoringSlice | null) {
  const items = bundle.checklistItems || [];
  const applicable = items.filter((i) => i.status !== "Not Applicable");
  const completed = applicable.filter((i) => i.status === "Completed");
  const inProgress = applicable.filter((i) => i.status === "In Progress" || i.status === "Under Review");
  const overdue = applicable.filter((i) => {
    if (i.status === "Overdue") return true;
    if (i.status === "Completed") return false;
    const d = parseDueDays(i.deadline);
    return d !== null && d < 0;
  });
  const upcoming30d = applicable.filter((i) => {
    if (i.status === "Completed") return false;
    const d = parseDueDays(i.deadline);
    return d !== null && d >= 0 && d <= 30;
  });

  const completionRate =
    applicable.length > 0 ? Math.round((completed.length / applicable.length) * 100) : null;

  const risks = bundle.risks || [];
  const criticalRisks = risks.filter((r) => r.riskLevel === "Critical" || r.riskLevel === "High");

  const capas = bundle.capas || [];
  const closedCapas = capas.filter((c) => c.status === "Closed" || c.status === "Verified" || c.status === "Completed");
  const openCapas = capas.filter((c) => c.status !== "Closed" && c.status !== "Verified" && c.status !== "Completed");
  const capaClosureRate = capas.length > 0 ? Math.round((closedCapas.length / capas.length) * 100) : null;

  const audits = bundle.audits || [];
  const completedAudits = audits.filter((a) => a.status === "Completed" || a.status === "Published" || a.status === "Closed");
  const auditCompletionRate = audits.length > 0 ? Math.round((completedAudits.length / audits.length) * 100) : null;

  const evidence = bundle.evidence || [];
  const pendingEvidence = evidence.filter((e) => e.status === "Pending" || e.status === "Submitted" || e.status === "Pending Review");
  const approvedEvidence = evidence.filter((e) => e.status === "Approved" || e.status === "Verified");

  const openGaps = (bundle.gaps || []).filter((g) => g.status !== "Closed" && g.status !== "Resolved");
  const tasks = bundle.tasks || [];
  const escalations = bundle.escalations || [];
  const regUpdates = bundle.regUpdates || [];

  const jiraTasks = jira?.tasks || [];
  const jiraLogs = jira?.logs || [];
  const failedJiraSyncs = jiraLogs.filter((l) => l.status === "failed" || l.status === "error").length;

  return {
    applicable,
    completed,
    inProgress,
    overdue,
    upcoming30d,
    completionRate,
    risks,
    criticalRisks,
    capas,
    openCapas,
    closedCapas,
    capaClosureRate,
    audits,
    completedAudits,
    auditCompletionRate,
    evidence,
    pendingEvidence,
    approvedEvidence,
    openGaps,
    tasks,
    escalations,
    regUpdates,
    jiraTasks,
    jiraLogs,
    failedJiraSyncs,
    penaltyExposure: Number(jira?.metrics?.totalPenaltyExposure || 0),
  };
}

export function generateGroundedInsights(
  bundle: DashboardDataBundle,
  jira?: JiraMonitoringSlice | null
): GroundedInsight[] {
  const m = computeKpiMetrics(bundle, jira);
  const insights: GroundedInsight[] = [];

  if (m.overdue.length > 0) {
    insights.push({
      id: "ins-overdue",
      category: "Overdue Compliance",
      severity: "Critical",
      message: `${m.overdue.length} applicable compliance obligation(s) are overdue across your register.`,
      recordCount: m.overdue.length,
      recommendedAction: "Review overdue obligations, upload required statutory receipts, or escalate to Department Head.",
      route: "/compliance-assessment",
    });
  }

  if (m.upcoming30d.length > 0) {
    insights.push({
      id: "ins-upcoming",
      category: "Statutory Deadlines",
      severity: "High",
      message: `${m.upcoming30d.length} statutory deadline(s) fall within the next 30 days.`,
      recordCount: m.upcoming30d.length,
      recommendedAction: "Prioritize filing preparation in Compliance Schedules before internal target dates.",
      route: "/grc/schedules",
    });
  }

  if (m.criticalRisks.length > 0) {
    insights.push({
      id: "ins-risks",
      category: "Risk Exposure",
      severity: "High",
      message: `${m.criticalRisks.length} Critical/High risk item(s) are currently recorded in the Risk Register.`,
      recordCount: m.criticalRisks.length,
      recommendedAction: "Assign mitigation owners and link corrective controls in Risk Register.",
      route: "/grc/risk-register",
    });
  }

  if (m.openCapas.length > 0) {
    insights.push({
      id: "ins-capa",
      category: "CAPA & Remediation",
      severity: "Medium",
      message: `${m.openCapas.length} corrective/preventive action(s) remain open awaiting closure verification.`,
      recordCount: m.openCapas.length,
      recommendedAction: "Upload closure evidence and complete verification in Remediation & CAPA.",
      route: "/grc/remediation",
    });
  }

  if (m.pendingEvidence.length > 0) {
    insights.push({
      id: "ins-evidence",
      category: "Certifications & Evidence",
      severity: "Medium",
      message: `${m.pendingEvidence.length} submitted certificate/evidence record(s) are awaiting verification.`,
      recordCount: m.pendingEvidence.length,
      recommendedAction: "Review and verify uploaded certificates in Certifications Repository.",
      route: "/grc/evidence",
    });
  }

  if (m.regUpdates.length > 0) {
    insights.push({
      id: "ins-reg",
      category: "Regulatory Monitoring",
      severity: "Info",
      message: `${m.regUpdates.length} regulatory update(s) detected from monitored statutory authorities.`,
      recordCount: m.regUpdates.length,
      recommendedAction: "Assess applicability and trigger impact review in Regulatory Monitoring.",
      route: "/grc/regulatory-monitoring",
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: "ins-insufficient",
      category: "Data Coverage",
      severity: "Info",
      message:
        m.applicable.length === 0
          ? "Insufficient data to generate insights: generate your ICP compliance checklist first."
          : "No overdue obligations, open critical risks, or pending escalations detected in current records.",
      recordCount: m.applicable.length,
      recommendedAction:
        m.applicable.length === 0
          ? "Generate your tailored statutory checklist in Compliance Checklist."
          : "Maintain scheduled reviews and certificate renewals.",
      route: "/compliance-assessment",
    });
  }

  return insights;
}

export const RACI_WORKFLOWS = [
  {
    workflow: "Governance & Compliance Planning",
    responsible: "CM / CO",
    accountable: "CCO / CEO",
    consulted: "LEG / EC",
    informed: "BOD / DH",
  },
  {
    workflow: "Statutory Obligation Execution & Filing",
    responsible: "CO / FO",
    accountable: "DH / CM",
    consulted: "LEG / CCO",
    informed: "CEO / BOD",
  },
  {
    workflow: "Risk Assessment & Mitigation",
    responsible: "DH / FO",
    accountable: "CCO / BOD",
    consulted: "LEG / IA",
    informed: "CEO / CM",
  },
  {
    workflow: "Audit, Findings & CAPA Closure",
    responsible: "FO / DH",
    accountable: "IA / CCO",
    consulted: "CM / LEG",
    informed: "BOD / CEO",
  },
];
