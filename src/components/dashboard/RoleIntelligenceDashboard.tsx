// src/components/dashboard/RoleIntelligenceDashboard.tsx
// Enterprise 12-Role & Functional GRC Intelligence Dashboard (100% real data, zero synthetic values)

import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
} from "recharts";
import {
  Sparkles,
  Download,
  ArrowRight,
  Info,
  Layers,
  FileCheck2,
  Search,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import type { DashboardDataBundle } from "./types";
import {
  ROLE_DEFINITIONS,
  RACI_WORKFLOWS,
  mapDesignationToRole,
  detectDefaultFunction,
  filterByFunctionScope,
  computeKpiMetrics,
  generateGroundedInsights,
  parseDueDays,
  type RoleCode,
  type FunctionScope,
  type TracedKpi,
  type JiraMonitoringSlice,
} from "./roleKpiEngine";

interface RoleIntelligenceDashboardProps {
  bundle: DashboardDataBundle;
  jira?: JiraMonitoringSlice | null;
  loading?: boolean;
  onDrillDown?: (route: string) => void;
}

const NAVY_PALETTE = ["#10B981", "#2563EB", "#F59E0B", "#EF4444", "#0C1B3A", "#64748B"];

const TONE_CLASSES: Record<TracedKpi["tone"], string> = {
  navy: "border-t-[#0C1B3A] text-[#0C1B3A]",
  blue: "border-t-[#2563EB] text-[#0C2D9C]",
  emerald: "border-t-emerald-500 text-emerald-700",
  amber: "border-t-amber-500 text-amber-700",
  rose: "border-t-rose-500 text-rose-700",
};

export const RoleIntelligenceDashboard: React.FC<RoleIntelligenceDashboardProps> = ({
  bundle,
  jira,
  loading = false,
  onDrillDown,
}) => {
  const { user, company } = useAuth();
  const navigate = useNavigate();

  const detectedRole = useMemo(() => mapDesignationToRole(user?.designation), [user?.designation]);
  const [selectedRole, setSelectedRole] = useState<RoleCode>(detectedRole);
  const [fnScope, setFnScope] = useState<FunctionScope>(() => detectDefaultFunction(user?.designation));
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    setSelectedRole(detectedRole);
    setFnScope(detectDefaultFunction(user?.designation));
  }, [detectedRole, user?.designation]);

  const roleMeta = ROLE_DEFINITIONS.find((r) => r.code === selectedRole) || ROLE_DEFINITIONS[2];

  // Role-scoped & function-scoped obligations
  const scopedItems = useMemo(() => {
    let list = bundle.checklistItems || [];
    if (selectedRole === "FO" || fnScope !== "All") {
      list = filterByFunctionScope(list, fnScope);
    } else if (selectedRole === "IT") {
      const itList = filterByFunctionScope(list, "IT");
      if (itList.length > 0) list = itList;
    } else if (selectedRole === "LEG") {
      const legList = list.filter((it) =>
        /corporate|mca|contract|legal|privacy|dpdp|labour|tax|regulatory|notice/i.test(
          `${it.category || ""} ${it.title || ""} ${it.legislation || ""}`
        )
      );
      if (legList.length > 0) list = legList;
    }
    if (categoryFilter !== "All") {
      list = list.filter((i) => (i.category || "General") === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          (i.title || "").toLowerCase().includes(q) ||
          (i.legislation || "").toLowerCase().includes(q) ||
          (i.category || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [bundle.checklistItems, selectedRole, fnScope, categoryFilter, searchQuery]);

  const scopedBundle: DashboardDataBundle = useMemo(
    () => ({ ...bundle, checklistItems: scopedItems }),
    [bundle, scopedItems]
  );

  const metrics = useMemo(() => computeKpiMetrics(scopedBundle, jira), [scopedBundle, jira]);
  const insights = useMemo(() => generateGroundedInsights(scopedBundle, jira), [scopedBundle, jira]);

  const categories = useMemo(() => {
    const s = new Set<string>();
    (bundle.checklistItems || []).forEach((i) => s.add(i.category || "General"));
    return ["All", ...Array.from(s)];
  }, [bundle.checklistItems]);

  // Build 6 Role-Specific KPIs with full Formula + Source Table traceability
  const roleKpis: TracedKpi[] = useMemo(() => {
    const compRateStr = metrics.completionRate !== null ? `${metrics.completionRate}%` : "Insufficient data";
    const capaRateStr = metrics.capaClosureRate !== null ? `${metrics.capaClosureRate}%` : "No CAPAs";
    const auditRateStr = metrics.auditCompletionRate !== null ? `${metrics.auditCompletionRate}%` : "No Audits";

    switch (selectedRole) {
      case "BOD":
        return [
          {
            id: "bod-health",
            label: "Enterprise Compliance Rate",
            value: compRateStr,
            subtext: `${metrics.completed.length} / ${metrics.applicable.length} applicable`,
            formula: "Completed / Applicable Obligations × 100",
            sourceTable: "compliance_checklists",
            tone: "navy",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "bod-crit-risks",
            label: "Critical & High Risks",
            value: metrics.criticalRisks.length,
            subtext: `of ${metrics.risks.length} total risks`,
            formula: "COUNT(risks WHERE level IN (Critical, High))",
            sourceTable: "grc_risk_items",
            tone: "rose",
            drillTarget: "/grc/risk-register",
          },
          {
            id: "bod-overdue",
            label: "Overdue Obligations",
            value: metrics.overdue.length,
            subtext: "Requires board oversight",
            formula: "COUNT(obligations WHERE due_date < TODAY AND status != Completed)",
            sourceTable: "compliance_checklists",
            tone: "amber",
            drillTarget: "/grc/penalty-monitor",
          },
          {
            id: "bod-audits",
            label: "Open Audit Findings / Gaps",
            value: metrics.openGaps.length,
            subtext: `${metrics.audits.length} audits logged`,
            formula: "COUNT(gaps WHERE status != Closed)",
            sourceTable: "grc_gaps & compliance_audits",
            tone: "blue",
            drillTarget: "/grc/gap-analysis",
          },
          {
            id: "bod-penalty",
            label: "Recorded Penalty Exposure",
            value: `₹${metrics.penaltyExposure.toLocaleString("en-IN")}`,
            subtext: `${metrics.jiraTasks.filter((t) => t.issue_type === "Task" && /Notice|Due|Penalty/i.test(t.compliance_category || t.compliance_name || "")).length} notices/dues`,
            formula: "SUM(penalty_amount) from recorded notices/dues",
            sourceTable: "jira_compliance_tasks",
            tone: "rose",
            drillTarget: "/grc/penalty-monitor",
          },
          {
            id: "bod-capa",
            label: "CAPA Closure Rate",
            value: capaRateStr,
            subtext: `${metrics.openCapas.length} open CAPAs`,
            formula: "Closed CAPAs / Total CAPAs × 100",
            sourceTable: "grc_remediation",
            tone: "emerald",
            drillTarget: "/grc/remediation",
          },
        ];

      case "CEO":
        return [
          {
            id: "ceo-score",
            label: "Org Compliance Health",
            value: compRateStr,
            subtext: company?.companyName || "Active Organisation",
            formula: "Completed / Applicable Obligations × 100",
            sourceTable: "compliance_checklists",
            tone: "navy",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "ceo-overdue",
            label: "Overdue Statutory Items",
            value: metrics.overdue.length,
            subtext: `${metrics.upcoming30d.length} due in 30d`,
            formula: "COUNT(obligations past due & incomplete)",
            sourceTable: "compliance_checklists",
            tone: "rose",
            drillTarget: "/grc/schedules",
          },
          {
            id: "ceo-risks",
            label: "High-Impact Business Risks",
            value: metrics.criticalRisks.length,
            subtext: `${metrics.risks.length} total register items`,
            formula: "COUNT(risks WHERE level IN (Critical, High))",
            sourceTable: "grc_risk_items",
            tone: "amber",
            drillTarget: "/grc/risk-register",
          },
          {
            id: "ceo-reg",
            label: "Regulatory Changes",
            value: metrics.regUpdates.length,
            subtext: "Monitored statutory updates",
            formula: "COUNT(regulatory_updates)",
            sourceTable: "regulatory_monitoring",
            tone: "blue",
            drillTarget: "/grc/regulatory-monitoring",
          },
          {
            id: "ceo-exposure",
            label: "Financial Penalty Exposure",
            value: `₹${metrics.penaltyExposure.toLocaleString("en-IN")}`,
            subtext: "Verified statutory dues only",
            formula: "SUM(penalty_amount)",
            sourceTable: "jira_compliance_tasks",
            tone: "rose",
            drillTarget: "/grc/penalty-monitor",
          },
          {
            id: "ceo-capa",
            label: "Strategic CAPA Actions",
            value: metrics.openCapas.length,
            subtext: `Closure rate: ${capaRateStr}`,
            formula: "COUNT(capas WHERE status != Closed)",
            sourceTable: "grc_remediation",
            tone: "emerald",
            drillTarget: "/grc/remediation",
          },
        ];

      case "CM":
      case "CO":
        return [
          {
            id: "co-assigned",
            label: selectedRole === "CO" ? "My Applicable Obligations" : "Total Assigned Activities",
            value: metrics.applicable.length,
            subtext: `${metrics.inProgress.length} in progress`,
            formula: "COUNT(obligations WHERE status != Not Applicable)",
            sourceTable: "compliance_checklists",
            tone: "navy",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "co-completed",
            label: "Completed Obligations",
            value: metrics.completed.length,
            subtext: `Rate: ${compRateStr}`,
            formula: "COUNT(obligations WHERE status = Completed)",
            sourceTable: "compliance_checklists",
            tone: "emerald",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "co-upcoming",
            label: "Upcoming Deadlines (30d)",
            value: metrics.upcoming30d.length,
            subtext: "Approaching statutory dates",
            formula: "COUNT(obligations WHERE 0 <= due_date - TODAY <= 30)",
            sourceTable: "compliance_checklists",
            tone: "blue",
            drillTarget: "/grc/schedules",
          },
          {
            id: "co-overdue",
            label: "Overdue Activities",
            value: metrics.overdue.length,
            subtext: `${metrics.escalations.length} escalations`,
            formula: "COUNT(obligations past due & incomplete)",
            sourceTable: "compliance_checklists",
            tone: "rose",
            drillTarget: "/grc/penalty-monitor",
          },
          {
            id: "co-evidence",
            label: "Evidence Submitted",
            value: metrics.evidence.length,
            subtext: `${metrics.pendingEvidence.length} awaiting verification`,
            formula: "COUNT(evidence_records)",
            sourceTable: "grc_evidence_repo",
            tone: "amber",
            drillTarget: "/grc/evidence",
          },
          {
            id: "co-jira",
            label: "Synced Jira Tasks (GV)",
            value: metrics.jiraTasks.length,
            subtext: `${metrics.failedJiraSyncs} failed syncs`,
            formula: "COUNT(jira_compliance_tasks)",
            sourceTable: "jira_compliance_tasks",
            tone: "blue",
            drillTarget: "/grc/schedules",
          },
        ];

      case "IA":
        return [
          {
            id: "ia-audits",
            label: "Total Audits Planned",
            value: metrics.audits.length,
            subtext: `${metrics.completedAudits.length} completed`,
            formula: "COUNT(compliance_audits)",
            sourceTable: "compliance_audits",
            tone: "navy",
            drillTarget: "/grc/assessments",
          },
          {
            id: "ia-rate",
            label: "Audit Completion Rate",
            value: auditRateStr,
            subtext: "Completed / Planned × 100",
            formula: "Completed Audits / Planned Audits × 100",
            sourceTable: "compliance_audits",
            tone: "emerald",
            drillTarget: "/grc/assessments",
          },
          {
            id: "ia-gaps",
            label: "Open Audit Findings / Gaps",
            value: metrics.openGaps.length,
            subtext: `of ${bundle.gaps.length} total findings`,
            formula: "COUNT(gaps WHERE status != Closed)",
            sourceTable: "grc_gaps",
            tone: "rose",
            drillTarget: "/grc/gap-analysis",
          },
          {
            id: "ia-capa",
            label: "Open CAPA Actions",
            value: metrics.openCapas.length,
            subtext: `Closure: ${capaRateStr}`,
            formula: "COUNT(capas WHERE status != Closed)",
            sourceTable: "grc_remediation",
            tone: "amber",
            drillTarget: "/grc/remediation",
          },
          {
            id: "ia-evid",
            label: "Evidence Awaiting Review",
            value: metrics.pendingEvidence.length,
            subtext: `${metrics.approvedEvidence.length} verified`,
            formula: "COUNT(evidence WHERE status IN (Pending, Submitted))",
            sourceTable: "grc_evidence_repo",
            tone: "blue",
            drillTarget: "/grc/evidence",
          },
          {
            id: "ia-risks",
            label: "High/Critical Audit Risks",
            value: metrics.criticalRisks.length,
            subtext: "Risk-based audit universe",
            formula: "COUNT(risks WHERE level IN (Critical, High))",
            sourceTable: "grc_risk_items",
            tone: "rose",
            drillTarget: "/grc/risk-register",
          },
        ];

      case "IT":
        return [
          {
            id: "it-controls",
            label: "IT / Cyber Obligations",
            value: metrics.applicable.length,
            subtext: `${metrics.completed.length} compliant`,
            formula: "COUNT(cyber/privacy/IT obligations)",
            sourceTable: "compliance_checklists",
            tone: "navy",
            drillTarget: "/grc/domain/cyber",
          },
          {
            id: "it-jira",
            label: "Jira Tasks Synced (GV)",
            value: metrics.jiraTasks.length,
            subtext: "Project GV integration",
            formula: "COUNT(jira_compliance_tasks)",
            sourceTable: "jira_compliance_tasks",
            tone: "blue",
            drillTarget: "/grc/schedules",
          },
          {
            id: "it-sync-logs",
            label: "Sync Audit Events",
            value: metrics.jiraLogs.length,
            subtext: `${metrics.failedJiraSyncs} failed events`,
            formula: "COUNT(jira_sync_logs)",
            sourceTable: "jira_sync_logs",
            tone: metrics.failedJiraSyncs > 0 ? "rose" : "emerald",
            drillTarget: "/grc/audit-trail",
          },
          {
            id: "it-overdue",
            label: "Overdue IT Controls",
            value: metrics.overdue.length,
            subtext: "DPDP / CERT-In / ISO 27001",
            formula: "COUNT(IT obligations past due)",
            sourceTable: "compliance_checklists",
            tone: "amber",
            drillTarget: "/grc/domain/cyber",
          },
          {
            id: "it-risks",
            label: "Open Risk Items",
            value: metrics.criticalRisks.length,
            subtext: `of ${metrics.risks.length} logged risks`,
            formula: "COUNT(risks WHERE level IN (Critical, High))",
            sourceTable: "grc_risk_items",
            tone: "rose",
            drillTarget: "/grc/risk-register",
          },
          {
            id: "it-evid",
            label: "Verified Control Evidence",
            value: metrics.approvedEvidence.length,
            subtext: `${metrics.pendingEvidence.length} pending`,
            formula: "COUNT(evidence WHERE status = Approved)",
            sourceTable: "grc_evidence_repo",
            tone: "emerald",
            drillTarget: "/grc/evidence",
          },
        ];

      default:
        // CCO, LEG, DH, FO, EC, GA
        return [
          {
            id: "def-total",
            label: selectedRole === "FO" ? `${fnScope} Applicable Rules` : "Applicable Obligations",
            value: metrics.applicable.length,
            subtext: `${metrics.completed.length} completed`,
            formula: "COUNT(obligations WHERE status != Not Applicable)",
            sourceTable: "compliance_checklists",
            tone: "navy",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "def-rate",
            label: "Compliance Completion Rate",
            value: compRateStr,
            subtext: `${metrics.inProgress.length} in progress`,
            formula: "Completed / Applicable × 100",
            sourceTable: "compliance_checklists",
            tone: "emerald",
            drillTarget: "/compliance-assessment",
          },
          {
            id: "def-overdue",
            label: "Overdue Obligations",
            value: metrics.overdue.length,
            subtext: `${metrics.upcoming30d.length} due in 30d`,
            formula: "COUNT(obligations past due & incomplete)",
            sourceTable: "compliance_checklists",
            tone: "rose",
            drillTarget: "/grc/schedules",
          },
          {
            id: "def-risks",
            label: "Critical & High Risks",
            value: metrics.criticalRisks.length,
            subtext: `of ${metrics.risks.length} total risks`,
            formula: "COUNT(risks WHERE level IN (Critical, High))",
            sourceTable: "grc_risk_items",
            tone: "amber",
            drillTarget: "/grc/risk-register",
          },
          {
            id: "def-capa",
            label: "CAPA Closure Rate",
            value: capaRateStr,
            subtext: `${metrics.openCapas.length} open CAPAs`,
            formula: "Closed CAPAs / Total CAPAs × 100",
            sourceTable: "grc_remediation",
            tone: "blue",
            drillTarget: "/grc/remediation",
          },
          {
            id: "def-evidence",
            label: "Certificates & Evidence",
            value: metrics.evidence.length,
            subtext: `${metrics.pendingEvidence.length} awaiting review`,
            formula: "COUNT(evidence_records)",
            sourceTable: "grc_evidence_repo",
            tone: "blue",
            drillTarget: "/grc/evidence",
          },
        ];
    }
  }, [selectedRole, fnScope, metrics, company?.companyName, bundle.gaps.length]);

  // Chart 1: Obligation Status Distribution
  const statusChartData = useMemo(() => {
    const completed = metrics.completed.length;
    const inProg = metrics.inProgress.length;
    const overdue = metrics.overdue.length;
    const notStarted = Math.max(0, metrics.applicable.length - completed - inProg - overdue);
    return [
      { name: "Completed", value: completed, color: "#10B981" },
      { name: "In Progress", value: inProg, color: "#2563EB" },
      { name: "Overdue", value: overdue, color: "#EF4444" },
      { name: "Not Started", value: notStarted, color: "#94A3B8" },
    ].filter((d) => d.value > 0);
  }, [metrics]);

  // Chart 2: Category Stacked Bar (Completed vs Open/Overdue)
  const categoryChartData = useMemo(() => {
    const map = new Map<string, { name: string; completed: number; pending: number; overdue: number }>();
    metrics.applicable.forEach((it) => {
      const rawCat = it.category || "General";
      const shortCat = rawCat.replace(/\s*Compliance$/i, "").slice(0, 22);
      const entry = map.get(shortCat) || { name: shortCat, completed: 0, pending: 0, overdue: 0 };
      const d = parseDueDays(it.deadline);
      if (it.status === "Completed") entry.completed += 1;
      else if (it.status === "Overdue" || (d !== null && d < 0)) entry.overdue += 1;
      else entry.pending += 1;
      map.set(shortCat, entry);
    });
    return Array.from(map.values()).slice(0, 8);
  }, [metrics.applicable]);

  // Chart 3: Risk Severity Distribution
  const riskChartData = useMemo(() => {
    const levels = ["Critical", "High", "Medium", "Low"];
    return levels
      .map((lvl) => ({
        name: lvl,
        value: metrics.risks.filter((r) => r.riskLevel === lvl).length,
      }))
      .filter((d) => d.value > 0);
  }, [metrics.risks]);

  // Chart 4: Jira / Deadline Horizon
  const horizonData = useMemo(() => {
    const overdue = metrics.overdue.length;
    const d7 = metrics.applicable.filter((i) => {
      if (i.status === "Completed") return false;
      const d = parseDueDays(i.deadline);
      return d !== null && d >= 0 && d <= 7;
    }).length;
    const d30 = metrics.applicable.filter((i) => {
      if (i.status === "Completed") return false;
      const d = parseDueDays(i.deadline);
      return d !== null && d > 7 && d <= 30;
    }).length;
    const later = metrics.applicable.filter((i) => {
      if (i.status === "Completed") return false;
      const d = parseDueDays(i.deadline);
      return d !== null && d > 30;
    }).length;
    const arr = [
      { window: "Overdue", count: overdue },
      { window: "Due <=7d", count: d7 },
      { window: "8-30 Days", count: d30 },
      { window: ">30 Days", count: later },
    ];
    return arr.some((a) => a.count > 0) ? arr : [];
  }, [metrics]);

  // Chart 5: Priority Exposure (Critical / High / Medium / Low)
  const priorityChartData = useMemo(() => {
    return ["Critical", "High", "Medium", "Low"]
      .map((p) => {
        const subset = metrics.applicable.filter((i) => (i.priority || "Medium") === p);
        return {
          priority: p,
          completed: subset.filter((i) => i.status === "Completed").length,
          open: subset.filter((i) => i.status !== "Completed").length,
        };
      })
      .filter((r) => r.completed + r.open > 0);
  }, [metrics.applicable]);

  // Chart 6: Periodicity / Frequency Breakdown
  const periodicityChartData = useMemo(() => {
    const map = new Map<string, number>();
    metrics.applicable.forEach((i) => {
      const freq = (i.frequency || "Ongoing").split("/")[0].trim();
      map.set(freq, (map.get(freq) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);
  }, [metrics.applicable]);

  // Chart 7: Department / Regulation / Domain Performance
  const deptChartData = useMemo(() => {
    const deptScores = bundle.stats?.departmentScores;
    if (Array.isArray(deptScores) && deptScores.length > 0) {
      return deptScores.map((d: any) => ({ name: d.department, rate: d.complianceRate ?? 0 }));
    }
    const regScores = bundle.stats?.regulationScores;
    if (Array.isArray(regScores) && regScores.length > 0) {
      return regScores.slice(0, 7).map((r: any) => ({
        name: String(r.regulation || "").slice(0, 18),
        rate: r.complianceRate ?? 0,
      }));
    }
    if (categoryChartData.length > 0) {
      return categoryChartData.map((c) => {
        const total = c.completed + c.pending + c.overdue;
        return {
          name: c.name,
          rate: total > 0 ? Math.round((c.completed / total) * 100) : 0,
        };
      });
    }
    return [];
  }, [bundle.stats, categoryChartData]);

  // Chart 10: Domain Compliance Radar
  const domainRadarData = useMemo(() => {
    return categoryChartData.slice(0, 6).map((c) => {
      const total = c.completed + c.pending + c.overdue;
      return {
        domain: c.name.slice(0, 14),
        score: total > 0 ? Math.round((c.completed / total) * 100) : 0,
        obligations: total,
      };
    });
  }, [categoryChartData]);

  // Chart 11: Regulatory Authority Exposure
  const authorityChartData = useMemo(() => {
    const map = new Map<string, number>();
    metrics.applicable.forEach((i) => {
      const auth = String(i.authority || "Other Authority").split("/")[0].trim().slice(0, 22);
      map.set(auth, (map.get(auth) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([authority, count]) => ({ authority, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [metrics.applicable]);

  // Chart 12: Category Volume vs Completion Area Trend
  const categoryTrendData = useMemo(() => {
    return categoryChartData.map((c) => ({
      name: c.name.slice(0, 12),
      total: c.completed + c.pending + c.overdue,
      completed: c.completed,
      open: c.pending + c.overdue,
    }));
  }, [categoryChartData]);

  // Chart 13: GRC Operations & Jira Sync Pipeline
  const opsPipelineData = useMemo(() => {
    return [
      { stage: "Assessments", count: bundle.assessments.length },
      { stage: "Open Gaps", count: metrics.openGaps.length },
      { stage: "Open CAPAs", count: metrics.openCapas.length },
      { stage: "Evidence", count: metrics.evidence.length },
      { stage: "Jira (GV)", count: metrics.jiraTasks.length },
      { stage: "Escalations", count: metrics.escalations.length },
    ];
  }, [bundle.assessments.length, metrics.openGaps.length, metrics.openCapas.length, metrics.evidence.length, metrics.jiraTasks.length, metrics.escalations.length]);

  // Chart 8: 5x5 Enterprise Risk Heatmap Grid (Likelihood 1-5 x Impact 1-5)
  const riskHeatmapCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    metrics.risks.forEach((r) => {
      const l = Math.min(5, Math.max(1, Number(r.likelihood) || 3));
      const imp = Math.min(5, Math.max(1, Number(r.impact) || 3));
      const key = `${l}-${imp}`;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [metrics.risks]);

  // Chart 9: Readiness Infographic Bars
  const readinessBars = useMemo(() => {
    const evTotal = metrics.evidence.length;
    const evRate = evTotal > 0 ? Math.round((metrics.approvedEvidence.length / evTotal) * 100) : null;
    return [
      {
        label: "Obligation Completion",
        pct: metrics.completionRate,
        detail: `${metrics.completed.length} / ${metrics.applicable.length}`,
        barCls: "bg-emerald-500",
      },
      {
        label: "Evidence Verification",
        pct: evRate,
        detail: `${metrics.approvedEvidence.length} / ${evTotal}`,
        barCls: "bg-[#2563EB]",
      },
      {
        label: "CAPA Closure Rate",
        pct: metrics.capaClosureRate,
        detail: `${metrics.closedCapas.length} / ${metrics.capas.length}`,
        barCls: "bg-[#0C2D9C]",
      },
      {
        label: "Audit Completion",
        pct: metrics.auditCompletionRate,
        detail: `${metrics.completedAudits.length} / ${metrics.audits.length}`,
        barCls: "bg-indigo-500",
      },
    ];
  }, [metrics]);

  const handleExportCsv = () => {
    const rows = [
      ["Govt Code", "Title", "Category", "Legislation", "Deadline", "Priority", "Status"],
      ...metrics.applicable.map((it) => [
        getComplianceGovtCode(it),
        `"${(it.title || "").replace(/"/g, '""')}"`,
        `"${(it.category || "").replace(/"/g, '""')}"`,
        `"${(it.legislation || "").replace(/"/g, '""')}"`,
        it.deadline || "",
        it.priority || "",
        it.status || "",
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-${selectedRole.toLowerCase()}-dashboard.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const go = (route?: string) => {
    if (!route) return;
    if (onDrillDown) onDrillDown(route);
    else navigate(route);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Role Selector & Context Header */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#0C2D9C] text-[10px] font-extrabold uppercase tracking-wider">
                {roleMeta.code} · {roleMeta.title}
              </span>
              {selectedRole === detectedRole && user?.designation && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  <UserCheck className="w-3 h-3" /> Auto-mapped from: {user.designation}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-black text-[#0C1B3A] mt-1.5">{roleMeta.objective}</h2>
            <p className="text-xs text-slate-500 mt-0.5">Focus: {roleMeta.primaryFocus}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(selectedRole === "FO" || fnScope !== "All") && (
              <select
                value={fnScope}
                onChange={(e) => setFnScope(e.target.value as FunctionScope)}
                className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/60 text-xs font-bold text-[#0C2D9C]"
                aria-label="Functional Scope"
              >
                <option value="All">All Functions</option>
                <option value="Finance">Function: Finance</option>
                <option value="HR">Function: HR &amp; Labour</option>
                <option value="EHS">Function: EHS &amp; Factory</option>
                <option value="IT">Function: IT &amp; Cyber</option>
                <option value="Procurement">Function: Procurement &amp; Trade</option>
              </select>
            )}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 max-w-[200px]"
              aria-label="Filter by Compliance Category"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Categories" : c}
                </option>
              ))}
            </select>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-[#0A247E]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 12 Role Pills */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {ROLE_DEFINITIONS.map((r) => {
            const active = selectedRole === r.code;
            return (
              <button
                key={r.code}
                type="button"
                onClick={() => setSelectedRole(r.code)}
                title={`${r.title} — ${r.objective}`}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                    : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-[#EAF1FF] hover:text-[#0C2D9C]"
                }`}
              >
                {r.shortLabel} · {r.title.split(" ")[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Role-Specific Data-Driven KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {roleKpis.map((kpi) => (
          <button
            key={kpi.id}
            type="button"
            onClick={() => go(kpi.drillTarget)}
            title={`Formula: ${kpi.formula} | Source: ${kpi.sourceTable}`}
            className={`text-left bg-white border border-slate-200/90 border-t-4 ${TONE_CLASSES[kpi.tone]} rounded-xl p-3.5 shadow-2xs hover:shadow-md transition-all group`}
          >
            <div className="flex items-start justify-between gap-1">
              <span className="text-[11px] font-bold text-slate-600 leading-tight">{kpi.label}</span>
              <Info className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#2563EB] shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-black tabular-nums mt-1.5">
              {loading ? "—" : kpi.value}
            </div>
            <div className="text-[10px] text-slate-500 mt-1 truncate">{kpi.subtext}</div>
          </button>
        ))}
      </div>

      {/* Real-Data Visualisations Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Obligation Status Donut */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Compliance Status Distribution</h3>
              <p className="text-[11px] text-slate-500">Live status breakdown across {metrics.applicable.length} applicable obligations</p>
            </div>
            <button onClick={() => go("/compliance-assessment")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Drill down →
            </button>
          </div>
          {statusChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No compliance records available for the selected organisation / filter.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={46} outerRadius={80} label>
                    {statusChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 2: Category Stacked Performance */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Category Compliance Performance</h3>
              <p className="text-[11px] text-slate-500">Completed vs Pending vs Overdue obligations by statutory domain</p>
            </div>
            <button onClick={() => go("/grc/assessments")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Assessments →
            </button>
          </div>
          {categoryChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No category obligations recorded yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" stackId="a" fill="#10B981" name="Completed" />
                  <Bar dataKey="pending" stackId="a" fill="#2563EB" name="Pending" />
                  <Bar dataKey="overdue" stackId="a" fill="#EF4444" name="Overdue" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 3: Deadline Horizon */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Deadline Horizon</h3>
              <p className="text-[11px] text-slate-500">Open obligations grouped by actual configured due-date window</p>
            </div>
            <button onClick={() => go("/grc/schedules")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Schedules →
            </button>
          </div>
          {horizonData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No ISO date-based statutory deadlines recorded on open obligations.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={horizonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="window" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0C2D9C" radius={[6, 6, 0, 0]} name="Obligations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 4: Enterprise Risk Severity */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk Register Severity Distribution</h3>
              <p className="text-[11px] text-slate-500">Verified risk items from grc_risk_items ({metrics.risks.length} total)</p>
            </div>
            <button onClick={() => go("/grc/risk-register")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Risk Register →
            </button>
          </div>
          {riskChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No risk register entries recorded for the selected organisation.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} label>
                    {riskChartData.map((_, idx) => (
                      <Cell key={idx} fill={NAVY_PALETTE[idx % NAVY_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 5: Priority Exposure Breakdown */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Priority Exposure (Completed vs Open)</h3>
              <p className="text-[11px] text-slate-500">Critical, High, Medium &amp; Low statutory priority split</p>
            </div>
            <button onClick={() => go("/grc/penalties")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Penalty Monitor →
            </button>
          </div>
          {priorityChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No priority breakdown available yet.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="priority" type="category" width={70} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completed" stackId="p" fill="#10B981" name="Completed" />
                  <Bar dataKey="open" stackId="p" fill="#F59E0B" name="Open / Pending" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 6: Periodicity & Filing Frequency */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Obligations by Filing Frequency</h3>
              <p className="text-[11px] text-slate-500">Monthly, Quarterly, Annual &amp; Event-driven cadence</p>
            </div>
            <button onClick={() => go("/grc/periodicity")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Periodicity →
            </button>
          </div>
          {periodicityChartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No periodicity frequency data recorded yet.
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodicityChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} name="Obligations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 2 Visuals: Readiness Infographic + Department/Regulation Chart + 5x5 Risk Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart 7: GRC Readiness Infographic */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">GRC Readiness Infographic</h3>
            <p className="text-[11px] text-slate-500">Verified completion percentages across core GRC pillars</p>
          </div>
          <div className="space-y-3.5">
            {readinessBars.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">{b.label}</span>
                  <span className="font-extrabold text-[#0C1B3A] tabular-nums">
                    {b.pct !== null ? `${b.pct}%` : "No records"}{" "}
                    <span className="text-[10px] font-normal text-slate-400">({b.detail})</span>
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${b.barCls}`}
                    style={{ width: `${b.pct ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 8: Department / Regulation Compliance Scores */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Department &amp; Regulation Scores</h3>
              <p className="text-[11px] text-slate-500">Compliance rate % from assessment &amp; stats records</p>
            </div>
            <button onClick={() => go("/grc/department-scorecards")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Scorecards →
            </button>
          </div>
          {deptChartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No department or regulation assessment scores recorded yet.
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="rate" fill="#0C2D9C" radius={[6, 6, 0, 0]} name="Compliance %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 9: 5x5 Enterprise Risk Heatmap */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Enterprise Risk Heatmap</h3>
              <p className="text-[11px] text-slate-500">Likelihood (Y) × Impact (X) from Risk Register</p>
            </div>
            <button onClick={() => go("/grc/risk-register")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Open →
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[5, 4, 3, 2, 1].map((likelihood) =>
              [1, 2, 3, 4, 5].map((impact) => {
                const count = riskHeatmapCounts[`${likelihood}-${impact}`] || 0;
                const score = likelihood * impact;
                const cellCls =
                  score >= 16
                    ? "bg-rose-100 border-rose-300 text-rose-800"
                    : score >= 10
                    ? "bg-amber-100 border-amber-300 text-amber-800"
                    : score >= 5
                    ? "bg-blue-50 border-blue-200 text-[#0C2D9C]"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800";
                return (
                  <div
                    key={`${likelihood}-${impact}`}
                    title={`Likelihood ${likelihood} × Impact ${impact} (Score ${score}): ${count} risk(s)`}
                    className={`h-9 rounded-lg border flex items-center justify-center text-xs font-extrabold tabular-nums ${cellCls}`}
                  >
                    {count > 0 ? count : "·"}
                  </div>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
            <span>Low (1–4) · Moderate (5–9)</span>
            <span>High (10–15) · Critical (16–25)</span>
          </div>
        </div>
      </div>

      {/* Row 3 Visuals: Domain Radar + Regulatory Authority Exposure + Area Trend + Operations Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 10: Domain Compliance Radar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Domain Compliance Radar</h3>
              <p className="text-[11px] text-slate-500">Completion % posture across top statutory compliance domains</p>
            </div>
            <button onClick={() => go("/compliance-assessment")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Checklist →
            </button>
          </div>
          {domainRadarData.length < 3 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Select at least 3 compliance domains in your checklist to render the Radar.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={domainRadarData}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis dataKey="domain" tick={{ fontSize: 10, fill: "#334155" }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Tooltip />
                  <Radar name="Completion %" dataKey="score" stroke="#0C2D9C" fill="#2563EB" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 11: Regulatory Authority Exposure */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Obligations by Regulatory Authority</h3>
              <p className="text-[11px] text-slate-500">Top governing authorities across applicable statutory rules</p>
            </div>
            <button onClick={() => go("/grc/regulatory-monitoring")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Monitoring →
            </button>
          </div>
          {authorityChartData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No regulatory authority records available yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={authorityChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="authority" type="category" width={130} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0C1B3A" radius={[0, 6, 6, 0]} name="Obligations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 12: Category Volume vs Completion Area Chart */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Domain Workload vs Completion Curve</h3>
              <p className="text-[11px] text-slate-500">Total obligations vs completed and open workload across domains</p>
            </div>
            <button onClick={() => go("/grc/analytics")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              Analytics →
            </button>
          </div>
          {categoryTrendData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No domain workload data recorded yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={categoryTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="total" stroke="#0C1B3A" fill="#0C2D9C" fillOpacity={0.14} name="Total" />
                  <Area type="monotone" dataKey="open" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.18} name="Open" />
                  <Area type="monotone" dataKey="completed" stroke="#10B981" fill="#10B981" fillOpacity={0.22} name="Completed" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Chart 13: GRC Operations & Jira Sync Pipeline */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">GRC Operations &amp; Jira (GV) Pipeline</h3>
              <p className="text-[11px] text-slate-500">Live counts across Assessments, Gaps, CAPAs, Evidence, Jira &amp; Escalations</p>
            </div>
            <button onClick={() => go("/grc/remediation")} className="text-[11px] font-bold text-[#2563EB] hover:underline">
              CAPA →
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={opsPipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} name="Records" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grounded Insights + RACI Governance Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              <span>Grounded Intelligence Insights</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Source-Backed</span>
          </div>
          <div className="space-y-2.5">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                  ins.severity === "Critical"
                    ? "bg-rose-50/70 border-rose-200"
                    : ins.severity === "High"
                    ? "bg-amber-50/70 border-amber-200"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#0C1B3A]">{ins.category}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold">
                      {ins.severity}
                    </span>
                  </div>
                  <p className="text-slate-700 font-medium">{ins.message}</p>
                  <p className="text-[11px] text-slate-500">{ins.recommendedAction}</p>
                </div>
                <button
                  onClick={() => go(ins.route)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#0C2D9C] hover:bg-blue-50"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* RACI Governance Matrix */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              <span>RACI Responsibility Matrix</span>
            </h3>
            <span className="text-[10px] font-bold text-[#0C2D9C] bg-[#EAF1FF] px-2 py-0.5 rounded-full">
              Active: {selectedRole}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-2.5 font-bold">GRC Workflow</th>
                  <th className="p-2.5 font-bold">R</th>
                  <th className="p-2.5 font-bold">A</th>
                  <th className="p-2.5 font-bold">C</th>
                  <th className="p-2.5 font-bold">I</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RACI_WORKFLOWS.map((row) => (
                  <tr key={row.workflow} className="hover:bg-slate-50/70">
                    <td className="p-2.5 font-semibold text-[#0C1B3A]">{row.workflow}</td>
                    <td className={`p-2.5 font-mono text-[11px] ${row.responsible.includes(selectedRole) ? "font-extrabold text-[#2563EB]" : "text-slate-600"}`}>{row.responsible}</td>
                    <td className={`p-2.5 font-mono text-[11px] ${row.accountable.includes(selectedRole) ? "font-extrabold text-[#2563EB]" : "text-slate-600"}`}>{row.accountable}</td>
                    <td className={`p-2.5 font-mono text-[11px] ${row.consulted.includes(selectedRole) ? "font-extrabold text-[#2563EB]" : "text-slate-600"}`}>{row.consulted}</td>
                    <td className={`p-2.5 font-mono text-[11px] ${row.informed.includes(selectedRole) ? "font-extrabold text-[#2563EB]" : "text-slate-600"}`}>{row.informed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Role Priority Action Register */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">
              {roleMeta.shortLabel} Priority Obligation &amp; Action Register ({metrics.applicable.length})
            </h3>
            <p className="text-[11px] text-slate-500">Click any obligation action to view requirements, upload certificates, or update status.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search obligations or acts..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {metrics.applicable.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No compliance records available for the selected organisation or filter.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="p-2.5 font-bold">Code</th>
                  <th className="p-2.5 font-bold">Obligation</th>
                  <th className="p-2.5 font-bold">Category</th>
                  <th className="p-2.5 font-bold">Deadline</th>
                  <th className="p-2.5 font-bold">Status</th>
                  <th className="p-2.5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.applicable.slice(0, 20).map((it, idx) => (
                  <tr key={it.ruleId || idx} className="hover:bg-slate-50/70">
                    <td className="p-2.5 font-mono text-[10px] font-bold text-[#0C2D9C] whitespace-nowrap">
                      {getComplianceGovtCode(it)}
                    </td>
                    <td className="p-2.5 font-bold text-slate-900">
                      <div>{it.title}</div>
                      {it.legislation && <div className="text-[10px] font-normal text-slate-500">{it.legislation}</div>}
                    </td>
                    <td className="p-2.5 text-slate-600">{it.category}</td>
                    <td className="p-2.5 tabular-nums text-slate-700">{it.deadline || "—"}</td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          it.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : it.status === "Overdue"
                            ? "bg-rose-50 text-rose-700"
                            : "bg-[#EAF1FF] text-[#0C2D9C]"
                        }`}
                      >
                        {it.status}
                      </span>
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => go("/compliance-assessment")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#0C2D9C] text-[10px] font-bold hover:bg-blue-100"
                      >
                        <FileCheck2 className="w-3 h-3" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
