// src/components/dashboard/ExecutiveKpiGrid.tsx
import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Layers,
  CheckCircle2,
  AlertOctagon,
  CalendarClock,
  Flame,
  ClipboardCheck,
  FileSearch,
  Wrench,
  FolderClock,
} from "lucide-react";
import type { DashboardDataBundle, DashboardSection, OperationsSubTab } from "./types";

interface ExecutiveKpiGridProps {
  data: DashboardDataBundle;
  isLoading: boolean;
  onSelectOperationsView: (
    section: DashboardSection,
    subTab?: OperationsSubTab,
    statusFilter?: string
  ) => void;
}

export const ExecutiveKpiGrid: React.FC<ExecutiveKpiGridProps> = ({
  data,
  isLoading,
  onSelectOperationsView,
}) => {
  const navigate = useNavigate();
  const items = data.checklistItems;
  const summary = data.checklistSummary;

  const totalObligations = summary?.totalItems ?? items.length;
  const completedObligations =
    summary?.completedItems ?? items.filter((i) => i.status === "Completed").length;
  const overdueObligations =
    summary?.overdueItems ?? items.filter((i) => i.status === "Overdue").length;

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const dueIn30Days = items.filter((i) => {
    if (i.status === "Completed" || i.status === "Not Applicable") return false;
    const dtStr = i.internalDeadline || i.deadline;
    if (!dtStr) return false;
    const parsed = new Date(dtStr);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed >= now && parsed <= in30Days;
    }
    return /monthly|7th|11th|15th|20th|30 days/i.test(String(dtStr));
  }).length;

  const healthScore =
    data.stats?.complianceRate ??
    summary?.completionPercentage ??
    0;

  const criticalRisks =
    data.risks.filter((r) => r.riskLevel === "Critical").length ||
    data.stats?.criticalRisks ||
    0;

  const pendingAssessments = data.assessments.filter(
    (a) => a.status !== "Approved"
  ).length;

  const openAuditFindings = data.audits.reduce(
    (sum, a) => sum + (Number(a.findingsCount) || 0),
    0
  );

  const pendingCapas = data.capas.filter(
    (c) => c.stage !== "Closed" && c.stage !== "Verified" && c.status !== "Closed" && c.status !== "Verified"
  ).length;

  const evidencePending = items.filter(
    (i) => i.status !== "Not Applicable" && (!i.uploadedDocuments || i.uploadedDocuments.length === 0)
  ).length;

  const kpis = [
    {
      label: "Compliance Health Score",
      value: isLoading ? "—" : `${healthScore}/100`,
      sub: "Weighted statutory maturity",
      icon: ShieldCheck,
      tone: "text-[#0C2D9C]",
      bg: "bg-blue-50/70 border-blue-200",
      onClick: () => onSelectOperationsView("analytics"),
    },
    {
      label: "Total Applicable Obligations",
      value: isLoading ? "—" : totalObligations,
      sub: "Active ICP statutory rules",
      icon: Layers,
      tone: "text-[#0C1B3A]",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "register", "All"),
    },
    {
      label: "Completed Obligations",
      value: isLoading ? "—" : completedObligations,
      sub: "Verified compliant items",
      icon: CheckCircle2,
      tone: "text-emerald-700",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "register", "Completed"),
    },
    {
      label: "Overdue Obligations",
      value: isLoading ? "—" : overdueObligations,
      sub: "Immediate statutory exposure",
      icon: AlertOctagon,
      tone: overdueObligations > 0 ? "text-rose-700" : "text-slate-800",
      bg: overdueObligations > 0 ? "bg-rose-50/50 border-rose-200" : "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "register", "Overdue"),
    },
    {
      label: "Due in 30 Days",
      value: isLoading ? "—" : dueIn30Days,
      sub: "Upcoming monthly / 30d filings",
      icon: CalendarClock,
      tone: "text-[#2563EB]",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "calendar"),
    },
    {
      label: "Critical Risks",
      value: isLoading ? "—" : criticalRisks,
      sub: "High-severity risk register items",
      icon: Flame,
      tone: criticalRisks > 0 ? "text-rose-700" : "text-slate-800",
      bg: "bg-white border-slate-200",
      onClick: () => navigate("/grc/risk-register"),
    },
    {
      label: "Pending Assessments",
      value: isLoading ? "—" : pendingAssessments,
      sub: "Draft or in-progress reviews",
      icon: ClipboardCheck,
      tone: "text-amber-700",
      bg: "bg-white border-slate-200",
      onClick: () => navigate("/grc/assessments"),
    },
    {
      label: "Open Audit Findings",
      value: isLoading ? "—" : openAuditFindings,
      sub: "Across active audit programmes",
      icon: FileSearch,
      tone: "text-[#0C1B3A]",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("risk-reports"),
    },
    {
      label: "Pending CAPA Actions",
      value: isLoading ? "—" : pendingCapas,
      sub: "Open corrective & preventive tasks",
      icon: Wrench,
      tone: "text-amber-700",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "capa"),
    },
    {
      label: "Evidence Verification Pending",
      value: isLoading ? "—" : evidencePending,
      sub: "Obligations awaiting artifacts",
      icon: FolderClock,
      tone: "text-[#0C2D9C]",
      bg: "bg-white border-slate-200",
      onClick: () => onSelectOperationsView("operations", "evidence"),
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-left">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className={`p-4 rounded-2xl border ${kpi.bg} hover:border-[#2563EB] hover:shadow-sm transition-all text-left group`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-tight">
                {kpi.label}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${kpi.tone} opacity-85 group-hover:scale-110 transition-transform`} />
            </div>
            <div className={`text-2xl font-black mt-2 font-heading ${kpi.tone}`}>{kpi.value}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">{kpi.sub}</div>
          </button>
        );
      })}
    </div>
  );
};
