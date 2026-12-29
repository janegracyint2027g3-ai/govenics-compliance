// src/pages/grc/PenaltyMonitorPage.tsx
// Interrelated Statutory Penalty Monitor — classifies With-Penalty vs Without-Penalty compliances,
// calculates running-basis daily & projected statutory penalty accrual, and integrates GOV_CMP_06 AI checks.

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  evaluateObligationPenalty,
  formatInrCompact,
  PENALTY_TYPE_METADATA,
  type PenaltyCalculation,
  type PenaltyCategory,
  type PenaltyType,
} from "@/utils/penaltyCalculator";
import {
  AlertOctagon,
  Clock,
  ShieldAlert,
  Wrench,
  Search,
  Award,
  CheckCircle2,
  BellRing,
  IndianRupee,
  TrendingUp,
  Scale,
  ShieldCheck,
  Sparkles,
  Calculator,
  X,
  Gavel,
  Banknote,
  FileWarning,
  Building2,
  Briefcase,
  UserCheck,
  ChevronDown,
  ChevronRight,
  Download,
  Layers,
  ListFilter,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

const BLUE_PALETTE = ["#08142E", "#102D78", "#2457D6", "#0EA5E9", "#93C5FD"];
const TOOLTIP_PROPS = {
  contentStyle: {
    backgroundColor: "#0C1B3A",
    borderColor: "#1E3A8A",
    borderRadius: "10px",
    color: "#FFFFFF",
    fontSize: "12px",
  },
  labelStyle: { color: "#FFFFFF", fontWeight: 700 },
  itemStyle: { color: "#BAE6FD", fontWeight: 600 },
};

type PenaltyTab = "all" | "with-penalty" | "without-penalty" | "overdue" | "mitigated";
type DrilldownCardId =
  | "total"
  | "with-penalty"
  | "without-penalty"
  | "overdue"
  | "accrued"
  | "daily-burn"
  | "projected-30d"
  | "prosecution";

export default function PenaltyMonitorPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode } = useInterrelatedCompliance();

  const [tab, setTab] = useState<PenaltyTab>("with-penalty");
  const [categoryFilter, setCategoryFilter] = useState<PenaltyCategory | "all">("all");
  const [penaltyTypeFilter, setPenaltyTypeFilter] = useState<PenaltyType | "all">("all");
  const [simulatedExtraDays, setSimulatedExtraDays] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState(focusObligationId);
  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownCardId | null>(null);
  const [registerView, setRegisterView] = useState<"grouped" | "table">("grouped");
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    "Criminal Penalty": true,
    "Financial Penalty": true,
  });

  // Live GOV_CMP_06 AI Penalty Agent state
  const [checkingAgentId, setCheckingAgentId] = useState<string | null>(null);
  const [agentModal, setAgentModal] = useState<{ title: string; data: any } | null>(null);

  useEffect(() => {
    document.title = "Statutory Penalty Monitor & Running Calculator | GOVENICS GRC";
  }, []);

  // Compute running-basis penalty calculations for EVERY compliance obligation
  const calculatedAll: PenaltyCalculation[] = useMemo(
    () => obligations.map((o) => evaluateObligationPenalty(o, simulatedExtraDays)),
    [obligations, simulatedExtraDays]
  );

  // Aggregate live KPIs across all obligations
  const stats = useMemo(() => {
    const total = calculatedAll.length;
    const withPenalty = calculatedAll.filter((c) => c.hasStatutoryPenalty);
    const withoutPenalty = calculatedAll.filter((c) => !c.hasStatutoryPenalty);
    const overdueAccruing = withPenalty.filter(
      (c) => c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0)
    );
    const prosecutionRisk = withPenalty.filter(
      (c) => (c.hasProsecutionRisk || c.hasLicenseSuspensionRisk) && c.obligation.status !== "Completed"
    );
    const mitigated = calculatedAll.filter((c) => c.obligation.status === "Completed");

    const totalAccruedInr = calculatedAll.reduce((sum, c) => sum + c.accruedRunningPenaltyInr, 0);
    const dailyBurnInr = overdueAccruing.reduce((sum, c) => sum + c.dailyRateInr, 0);
    const projected30dInr = withPenalty
      .filter((c) => c.obligation.status !== "Completed")
      .reduce((sum, c) => sum + c.projected30dPenaltyInr, 0);

    return {
      total,
      withPenaltyCount: withPenalty.length,
      withoutPenaltyCount: withoutPenalty.length,
      withPenaltyPct: total > 0 ? Math.round((withPenalty.length / total) * 100) : 0,
      withoutPenaltyPct: total > 0 ? Math.round((withoutPenalty.length / total) * 100) : 0,
      overdueAccruingCount: overdueAccruing.length,
      prosecutionRiskCount: prosecutionRisk.length,
      mitigatedCount: mitigated.length,
      totalAccruedInr,
      dailyBurnInr,
      projected30dInr,
    };
  }, [calculatedAll, simulatedExtraDays]);

  // Live counts & related compliances per Statutory Penalty Type (multi-label)
  const penaltyTypeStats = useMemo(() => {
    return PENALTY_TYPE_METADATA.map((meta) => {
      const matching = calculatedAll
        .filter((c) => c.penaltyTypes.includes(meta.type))
        .sort((a, b) => b.accruedRunningPenaltyInr - a.accruedRunningPenaltyInr || b.projected30dPenaltyInr - a.projected30dPenaltyInr);
      const openCount = matching.filter((c) => c.obligation.status !== "Completed").length;
      const accruedInr = matching.reduce((s, c) => s + c.accruedRunningPenaltyInr, 0);
      const projected30dInr = matching
        .filter((c) => c.obligation.status !== "Completed")
        .reduce((s, c) => s + c.projected30dPenaltyInr, 0);
      const dailyBurnInr = matching
        .filter((c) => c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0))
        .reduce((s, c) => s + c.dailyRateInr, 0);
      return {
        ...meta,
        items: matching,
        count: matching.length,
        openCount,
        accruedInr,
        projected30dInr,
        dailyBurnInr,
        pct: calculatedAll.length > 0 ? Math.round((matching.length / calculatedAll.length) * 100) : 0,
      };
    });
  }, [calculatedAll, simulatedExtraDays]);

  const toggleCategoryExpanded = (pType: PenaltyType) => {
    setExpandedCategories((prev) => ({ ...prev, [pType]: !prev[pType] }));
  };

  const expandAllCategories = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    PENALTY_TYPE_METADATA.forEach((m) => {
      next[m.type] = expand;
    });
    setExpandedCategories(next);
  };

  const downloadPenaltySummary = () => {
    const lines: string[] = [
      `# GOVENICS Statutory Penalty Classification Summary`,
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      `Mode: ${industryMode === "healthcare" ? "Healthcare" : "Enterprise"} | Delay Simulation: ${simulatedExtraDays === 0 ? "Live Today" : `+${simulatedExtraDays} Days`}`,
      ``,
      `## Executive KPIs`,
      `- Total Evaluated Compliances: ${stats.total}`,
      `- With Statutory Penalty: ${stats.withPenaltyCount} (${stats.withPenaltyPct}%)`,
      `- Without Statutory Penalty (Governance/SOP): ${stats.withoutPenaltyCount} (${stats.withoutPenaltyPct}%)`,
      `- Accrued Running Penalty: ${formatInrCompact(stats.totalAccruedInr)}`,
      `- Daily Penalty Burn Rate: ${formatInrCompact(stats.dailyBurnInr)}/day`,
      `- 30-Day Projected Exposure: ${formatInrCompact(stats.projected30dInr)}`,
      ``,
      `## Breakdown by Statutory Penalty Type`,
    ];
    penaltyTypeStats.forEach((pt) => {
      lines.push(`\n### ${pt.type} (${pt.count} compliances · ${pt.openCount} open · Accrued: ${formatInrCompact(pt.accruedInr)} · 30d Projected: ${formatInrCompact(pt.projected30dInr)})`);
      lines.push(`_${pt.description}_`);
      if (pt.items.length === 0) {
        lines.push(`- None currently applicable.`);
      } else {
        pt.items.forEach((c) => {
          lines.push(
            `- **${c.obligation.statutoryCode} — ${c.obligation.complianceName}** (${c.obligation.actAndRule}) | Due: ${c.obligation.dueDate} | Accrued: ${formatInrCompact(c.accruedRunningPenaltyInr)} | Provision: ${c.obligation.penaltyForDelay || "Governance / Internal SOP"}`
          );
        });
      }
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GOVENICS_Penalty_Categories_Summary_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart 1: Penalty vs Without-Penalty Category Breakdown
  const categoryChartData = useMemo(() => {
    const map = new Map<PenaltyCategory, number>();
    calculatedAll.forEach((c) => {
      map.set(c.penaltyCategory, (map.get(c.penaltyCategory) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [calculatedAll]);

  // Chart 2: Running Financial Exposure by Department / Function (₹)
  const deptExposureChartData = useMemo(() => {
    const map = new Map<string, { name: string; accrued: number; projected30d: number; count: number }>();
    calculatedAll
      .filter((c) => c.hasStatutoryPenalty && c.obligation.status !== "Completed")
      .forEach((c) => {
        const key = (c.obligation.functionShortName || c.obligation.department || "General").slice(0, 22);
        const cur = map.get(key) || { name: key, accrued: 0, projected30d: 0, count: 0 };
        cur.accrued += c.accruedRunningPenaltyInr;
        cur.projected30d += c.projected30dPenaltyInr;
        cur.count += 1;
        map.set(key, cur);
      });
    return Array.from(map.values())
      .sort((a, b) => b.projected30d - a.projected30d)
      .slice(0, 8);
  }, [calculatedAll]);

  // Filtered table rows
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return calculatedAll
      .filter((c) => {
        if (tab === "with-penalty" && !c.hasStatutoryPenalty) return false;
        if (tab === "without-penalty" && c.hasStatutoryPenalty) return false;
        if (tab === "overdue" && !(c.hasStatutoryPenalty && c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0))) return false;
        if (tab === "mitigated" && c.obligation.status !== "Completed") return false;
        if (categoryFilter !== "all" && c.penaltyCategory !== categoryFilter) return false;
        if (penaltyTypeFilter !== "all" && !c.penaltyTypes.includes(penaltyTypeFilter)) return false;
        if (q) {
          const hay = `${c.obligation.statutoryCode} ${c.obligation.id} ${c.obligation.complianceName} ${c.obligation.actAndRule} ${c.obligation.authority} ${c.obligation.penaltyForDelay} ${c.penaltyCategory} ${c.penaltyTypes.join(" ")} ${c.calculationBasis}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.accruedRunningPenaltyInr - a.accruedRunningPenaltyInr || b.projected30dPenaltyInr - a.projected30dPenaltyInr);
  }, [calculatedAll, tab, categoryFilter, penaltyTypeFilter, searchQuery, simulatedExtraDays]);

  // Drill-down dataset for the currently clicked stat card
  const drilldownConfig = useMemo(() => {
    if (!activeDrilldown) return null;
    switch (activeDrilldown) {
      case "total":
        return {
          title: `All Evaluated Compliances (${calculatedAll.length})`,
          subtitle: `${stats.withPenaltyCount} statutory penalty-bearing · ${stats.withoutPenaltyCount} without statutory penalty`,
          rows: calculatedAll,
          targetTab: "all" as PenaltyTab,
        };
      case "with-penalty":
        return {
          title: `Compliances With Statutory Penalty (${stats.withPenaltyCount})`,
          subtitle: "Obligations carrying monetary fines, per-day late fees, interest/damages, or legal sanctions",
          rows: calculatedAll.filter((c) => c.hasStatutoryPenalty),
          targetTab: "with-penalty" as PenaltyTab,
        };
      case "without-penalty":
        return {
          title: `Compliances Without Statutory Penalty (${stats.withoutPenaltyCount})`,
          subtitle: "Governance standards, ISO controls, and internal SOPs with zero statutory monetary penalty",
          rows: calculatedAll.filter((c) => !c.hasStatutoryPenalty),
          targetTab: "without-penalty" as PenaltyTab,
        };
      case "overdue":
        return {
          title: `Accruing Now — Delayed / Overdue (${stats.overdueAccruingCount})`,
          subtitle: simulatedExtraDays > 0 ? `Including +${simulatedExtraDays}d delay simulation` : "Currently past statutory due date",
          rows: calculatedAll.filter(
            (c) => c.hasStatutoryPenalty && c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0)
          ),
          targetTab: "overdue" as PenaltyTab,
        };
      case "accrued":
        return {
          title: `Accrued Running Penalty Breakdown (${formatInrCompact(stats.totalAccruedInr)})`,
          subtitle: "Itemized running calculation (Effective Delay Days × Daily Statutory Rate)",
          rows: calculatedAll
            .filter((c) => c.accruedRunningPenaltyInr > 0)
            .sort((a, b) => b.accruedRunningPenaltyInr - a.accruedRunningPenaltyInr),
          targetTab: "overdue" as PenaltyTab,
        };
      case "daily-burn":
        return {
          title: `Daily Penalty Burn Rate Breakdown (${formatInrCompact(stats.dailyBurnInr)}/day)`,
          subtitle: "Active delayed obligations accruing per-day statutory late fees right now",
          rows: calculatedAll
            .filter((c) => c.hasStatutoryPenalty && c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0) && c.dailyRateInr > 0)
            .sort((a, b) => b.dailyRateInr - a.dailyRateInr),
          targetTab: "overdue" as PenaltyTab,
        };
      case "projected-30d":
        return {
          title: `30-Day Projected Financial Exposure (${formatInrCompact(stats.projected30dInr)})`,
          subtitle: "Open statutory penalty obligations ranked by 30-day projected financial impact",
          rows: calculatedAll
            .filter((c) => c.hasStatutoryPenalty && c.obligation.status !== "Completed" && c.projected30dPenaltyInr > 0)
            .sort((a, b) => b.projected30dPenaltyInr - a.projected30dPenaltyInr),
          targetTab: "with-penalty" as PenaltyTab,
        };
      case "prosecution":
        return {
          title: `Prosecution & License Closure Risk (${stats.prosecutionRiskCount})`,
          subtitle: "Open statutory obligations carrying imprisonment, machine sealing, or closure/suspension risk",
          rows: calculatedAll.filter(
            (c) => c.hasStatutoryPenalty && c.obligation.status !== "Completed" && (c.hasProsecutionRisk || c.hasLicenseSuspensionRisk)
          ),
          targetTab: "with-penalty" as PenaltyTab,
        };
    }
  }, [activeDrilldown, calculatedAll, stats, simulatedExtraDays]);

  const handleCardDrilldown = (cardId: DrilldownCardId, targetTab: PenaltyTab, cat: PenaltyCategory | "all" = "all") => {
    setActiveDrilldown((prev) => (prev === cardId ? null : cardId));
    setTab(targetTab);
    setCategoryFilter(cat);
    setPenaltyTypeFilter("all");
  };

  const handlePenaltyTypeClick = (pType: PenaltyType) => {
    const next = penaltyTypeFilter === pType ? "all" : pType;
    setPenaltyTypeFilter(next);
    setCategoryFilter("all");
    setActiveDrilldown(null);
    setTab(next === "Without Statutory Penalty" ? "without-penalty" : next === "all" ? "with-penalty" : "all");
    if (next !== "all") {
      setExpandedCategories((prev) => ({ ...prev, [next]: true }));
      document.getElementById("penalty-register-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const getPenaltyTypeIcon = (pType: PenaltyType) => {
    switch (pType) {
      case "Criminal Penalty":
        return <Gavel className="w-4 h-4" />;
      case "Financial Penalty":
        return <Banknote className="w-4 h-4" />;
      case "Regulatory & Licensing Penalty":
        return <FileWarning className="w-4 h-4" />;
      case "Operational & Closure Penalty":
        return <Building2 className="w-4 h-4" />;
      case "Civil & Administrative Penalty":
        return <Briefcase className="w-4 h-4" />;
      case "Director & Officer Liability":
        return <UserCheck className="w-4 h-4" />;
      default:
        return <ShieldCheck className="w-4 h-4" />;
    }
  };

  const scrollToRegister = (targetTab: PenaltyTab) => {
    setTab(targetTab);
    document.getElementById("penalty-register-table")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const runAiPenaltyCheck = async (c: PenaltyCalculation) => {
    setCheckingAgentId(c.obligation.id);
    try {
      const res = await fetch("/api/agents/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: "GOV_CMP_06",
          input: {
            clauseRef: `${c.obligation.actAndRule} (${c.obligation.sectionRef || "Statutory Clause"})`,
            text: `${c.obligation.complianceName}. Penalty clause: ${c.obligation.penaltyForDelay}. Current delay: ${c.effectiveDelayDays} days. Estimated daily rate: Rs. ${c.dailyRateInr}/day.`,
          },
        }),
      });
      const json = await res.json();
      setAgentModal({
        title: `${c.obligation.statutoryCode} — ${c.obligation.complianceName}`,
        data: json,
      });
    } finally {
      setCheckingAgentId(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="monitoring"
          title="Statutory Penalty Monitor & Running-Basis Calculator"
          subtitle="Live separation of Penalty-Bearing vs Without-Penalty compliances, daily running penalty accrual (₹/day), 30-day exposure projection, and GOV_CMP_06 AI penalty verification."
          badgeText={industryMode === "healthcare" ? "Healthcare Penalty Engine" : "Enterprise Penalty Engine"}
          summary={summary}
        />

        {/* ── 8 Executive Penalty Stat Cards (All Click-to-Drill-Down) ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => handleCardDrilldown("total", "all")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "total" ? "border-[#102D78] ring-2 ring-[#102D78]/20 shadow-md" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-slate-500">Total Compliances</span>
              <Scale className="w-4 h-4 text-[#102D78]" />
            </div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">{stats.total}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span>{stats.withPenaltyCount} with penalty · {stats.withoutPenaltyCount} without</span>
              <span className="text-[10px] font-bold text-[#2457D6]">Drill down</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("with-penalty", "with-penalty")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "with-penalty" ? "border-[#2457D6] ring-2 ring-[#2457D6]/20 shadow-md" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">With Statutory Penalty</span>
              <AlertOctagon className="w-4 h-4 text-[#2457D6]" />
            </div>
            <div className="text-2xl font-black text-[#102D78] mt-1 tabular-nums">
              {stats.withPenaltyCount} <span className="text-xs font-bold text-[#2457D6]">({stats.withPenaltyPct}%)</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span className="truncate">Monetary fine, per-day fee, sanction</span>
              <span className="text-[10px] font-bold text-[#2457D6] shrink-0 ml-1">Drill down</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("without-penalty", "without-penalty")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "without-penalty" ? "border-[#0EA5E9] ring-2 ring-[#0EA5E9]/25 shadow-md" : "border-slate-200 hover:border-[#0EA5E9]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#0EA5E9]">Without Penalty (Governance)</span>
              <ShieldCheck className="w-4 h-4 text-[#0EA5E9]" />
            </div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">
              {stats.withoutPenaltyCount} <span className="text-xs font-bold text-slate-400">({stats.withoutPenaltyPct}%)</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span className="truncate">Internal SOPs, ISO controls</span>
              <span className="text-[10px] font-bold text-[#0EA5E9] shrink-0 ml-1">Drill down</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("overdue", "overdue")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "overdue" ? "border-[#0C1B3A] ring-2 ring-[#0C1B3A]/20 shadow-md" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">Accruing Now (Delayed)</span>
              <Clock className="w-4 h-4 text-[#2457D6]" />
            </div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">{stats.overdueAccruingCount}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span className="truncate">{simulatedExtraDays > 0 ? `+${simulatedExtraDays}d simulated` : "Past statutory due date"}</span>
              <span className="text-[10px] font-bold text-[#2457D6] shrink-0 ml-1">Drill down</span>
            </div>
          </button>

          {/* Row 2: Financial Running-Basis Drill-Down Stat Cards */}
          <button
            type="button"
            onClick={() => handleCardDrilldown("accrued", "overdue")}
            className={`text-left p-4 rounded-2xl border bg-gradient-to-br from-[#0C1B3A] to-[#102D78] text-white shadow-sm transition-all cursor-pointer ${
              activeDrilldown === "accrued" ? "border-sky-300 ring-2 ring-sky-400/50 shadow-lg" : "border-blue-800 hover:border-sky-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-blue-200">Accrued Running Penalty</span>
              <IndianRupee className="w-4 h-4 text-sky-300" />
            </div>
            <div className="text-2xl font-black mt-1 tabular-nums">{formatInrCompact(stats.totalAccruedInr)}</div>
            <div className="text-[11px] text-blue-200 mt-0.5 flex items-center justify-between">
              <span className="truncate">{simulatedExtraDays > 0 ? `At +${simulatedExtraDays}d delay` : "Live running accrual"}</span>
              <span className="text-[10px] font-bold text-sky-300 shrink-0 ml-1">Inspect →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("daily-burn", "overdue")}
            className={`text-left p-4 rounded-2xl border bg-[#EAF1FF]/75 shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "daily-burn" ? "border-[#102D78] ring-2 ring-[#2457D6]/25 shadow-md" : "border-blue-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">Daily Penalty Burn Rate</span>
              <TrendingUp className="w-4 h-4 text-[#2457D6]" />
            </div>
            <div className="text-2xl font-black text-[#102D78] mt-1 tabular-nums">
              {formatInrCompact(stats.dailyBurnInr)}<span className="text-xs font-bold text-[#2457D6]">/day</span>
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 flex items-center justify-between">
              <span className="truncate">Per-day statutory fee accrual</span>
              <span className="text-[10px] font-bold text-[#2457D6] shrink-0 ml-1">Inspect →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("projected-30d", "with-penalty")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "projected-30d" ? "border-[#2457D6] ring-2 ring-[#2457D6]/20 shadow-md" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">30-Day Projected Exposure</span>
              <Calculator className="w-4 h-4 text-[#2457D6]" />
            </div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">
              {formatInrCompact(stats.projected30dInr)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span className="truncate">If open items slip +30 days</span>
              <span className="text-[10px] font-bold text-[#2457D6] shrink-0 ml-1">Inspect →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleCardDrilldown("prosecution", "with-penalty", "Prosecution / License Closure")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all cursor-pointer ${
              activeDrilldown === "prosecution" ? "border-[#0C1B3A] ring-2 ring-[#0C1B3A]/20 shadow-md" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">Prosecution / Closure Risk</span>
              <ShieldAlert className="w-4 h-4 text-[#102D78]" />
            </div>
            <div className="text-2xl font-black text-[#0C1B3A] mt-1 tabular-nums">{stats.prosecutionRiskCount}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between">
              <span className="truncate">Imprisonment, sealing, closure</span>
              <span className="text-[10px] font-bold text-[#2457D6] shrink-0 ml-1">Drill down</span>
            </div>
          </button>
        </div>

        {/* ── Interactive Stat-Card Drill-Down Drawer ── */}
        {drilldownConfig && (
          <div className="bg-[#EAF1FF]/70 border border-blue-300 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#0C1B3A]">{drilldownConfig.title}</h3>
                <p className="text-[11px] text-slate-600">{drilldownConfig.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollToRegister(drilldownConfig.targetTab)}
                  className="px-3 py-1.5 rounded-lg bg-[#102D78] hover:bg-[#2457D6] text-white text-[11px] font-bold transition-colors"
                >
                  Open in Full Register ↓
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrilldown(null)}
                  className="p-1.5 rounded-lg bg-white border border-blue-200 text-slate-600 hover:text-[#0C1B3A]"
                  aria-label="Close drill-down"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-blue-200/80 overflow-hidden">
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Compliance</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Delay</th>
                      <th className="py-2.5 px-3">Daily Rate</th>
                      <th className="py-2.5 px-3">Accrued Now</th>
                      <th className="py-2.5 px-3">30d Projected</th>
                      <th className="py-2.5 px-3">Calculation Basis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drilldownConfig.rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-slate-500 font-semibold">
                          No obligations currently in this drill-down bucket.
                        </td>
                      </tr>
                    ) : (
                      drilldownConfig.rows.map((c) => (
                        <tr key={c.obligation.id} className="hover:bg-blue-50/40">
                          <td className="py-2 px-3 max-w-[220px]">
                            <span className="font-mono text-[10px] font-bold text-[#2457D6] mr-1">{c.obligation.statutoryCode}</span>
                            <div className="font-bold text-[#0C1B3A] truncate" title={c.obligation.complianceName}>
                              {c.obligation.complianceName}
                            </div>
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap text-[11px] font-semibold text-[#102D78]">
                            {c.penaltyCategory}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap tabular-nums font-bold text-slate-700">
                            {c.effectiveDelayDays > 0 ? `${c.effectiveDelayDays}d` : "On Track"}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap tabular-nums font-bold text-[#2457D6]">
                            {c.dailyRateInr > 0 ? `${formatInrCompact(c.dailyRateInr)}/d` : "—"}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap tabular-nums font-black text-[#0C1B3A]">
                            {formatInrCompact(c.accruedRunningPenaltyInr)}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap tabular-nums font-bold text-[#102D78]">
                            {formatInrCompact(c.projected30dPenaltyInr)}
                          </td>
                          <td className="py-2 px-3 max-w-[240px] text-[11px] text-slate-600 truncate" title={c.calculationBasis}>
                            {c.calculationBasis}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Statutory Penalty Types Classification (Criminal, Financial, Licensing, Closure, Civil, Officer Liability) ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Statutory Penalty Types Classification
              </h2>
              <p className="text-[11px] text-slate-500">
                Multi-label legal classification across Indian statutes — a single obligation may carry both Financial and Criminal or Licensing sanctions. Click any type to filter the Penalty Register.
              </p>
            </div>
            {penaltyTypeFilter !== "all" && (
              <button
                type="button"
                onClick={() => setPenaltyTypeFilter("all")}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#102D78] text-white text-[11px] font-bold hover:bg-[#2457D6] transition-colors"
              >
                Showing: {penaltyTypeFilter} <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {penaltyTypeStats.map((pt) => {
              const isSelected = penaltyTypeFilter === pt.type;
              return (
                <button
                  key={pt.type}
                  type="button"
                  onClick={() => handlePenaltyTypeClick(pt.type)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-[#EAF1FF] border-[#2457D6] ring-2 ring-[#2457D6]/20 shadow-sm"
                      : "bg-slate-50/70 border-slate-200/90 hover:border-[#2457D6] hover:bg-[#EAF1FF]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: pt.accentHex }}
                    >
                      {getPenaltyTypeIcon(pt.type)}
                    </span>
                    <span className="text-[10px] font-extrabold text-[#2457D6] tabular-nums bg-white border border-blue-100 px-1.5 py-0.5 rounded-md">
                      {pt.pct}%
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-extrabold text-[#0C1B3A] leading-snug">
                      {pt.type}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {pt.description}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 flex items-baseline justify-between">
                    <span className="text-xl font-black text-[#102D78] tabular-nums">
                      {pt.count}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {pt.openCount} open
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Live Running-Basis Penalty Simulator ── */}
        <div className="bg-white border border-blue-200 rounded-2xl p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] text-[#102D78] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs sm:text-sm font-extrabold text-[#0C1B3A]">
                Running-Basis Penalty Accrual Calculator
              </h2>
              <p className="text-[11px] text-slate-500">
                Simulate additional delay days to forecast cumulative statutory late fees across all open penalty-bearing compliances in real time.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[0, 7, 15, 30, 60, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSimulatedExtraDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  simulatedExtraDays === d
                    ? "bg-[#102D78] text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-[#EAF1FF] hover:text-[#102D78]"
                }`}
              >
                {d === 0 ? "Live Today" : `+${d} Days`}
              </button>
            ))}
          </div>
        </div>

        {/* ── 2 Blue-Family Penalty Analytics Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-0.5">With Penalty vs Without Penalty Mix</h3>
              <p className="text-[11px] text-slate-500">Click any slice or category to filter the Penalty Register below</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 mt-3">
              {/* Clean Centered Donut with Center Total (zero clipping, zero label overlap) */}
              <div className="sm:col-span-6 h-48 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      onClick={(entry: any) => {
                        if (entry?.name) {
                          const next = categoryFilter === entry.name ? "all" : (entry.name as PenaltyCategory);
                          setCategoryFilter(next);
                          setTab("all");
                        }
                      }}
                    >
                      {categoryChartData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={BLUE_PALETTE[idx % BLUE_PALETTE.length]}
                          opacity={categoryFilter !== "all" && categoryFilter !== entry.name ? 0.3 : 1}
                          className="cursor-pointer outline-none"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      {...TOOLTIP_PROPS}
                      formatter={(val: any, name: any) => {
                        const pct = stats.total > 0 ? Math.round((Number(val) / stats.total) * 100) : 0;
                        return [`${val} (${pct}%)`, name];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-black text-[#0C1B3A] tabular-nums leading-none">
                    {stats.total}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                    Total
                  </span>
                </div>
              </div>

              {/* Clean Interactive Legend List on the Right */}
              <div className="sm:col-span-6 space-y-1.5">
                {categoryChartData.map((entry, idx) => {
                  const pct = stats.total > 0 ? Math.round((entry.value / stats.total) * 100) : 0;
                  const active = categoryFilter === entry.name;
                  return (
                    <button
                      key={entry.name}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(active ? "all" : (entry.name as PenaltyCategory));
                        setTab("all");
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-all ${
                        active
                          ? "bg-[#EAF1FF] border-[#2457D6] shadow-2xs"
                          : "bg-slate-50/70 border-slate-200/70 hover:border-blue-300 hover:bg-blue-50/40"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: BLUE_PALETTE[idx % BLUE_PALETTE.length] }}
                        />
                        <span className="text-[11px] font-bold text-[#0C1B3A] truncate" title={entry.name}>
                          {entry.name}
                        </span>
                      </span>
                      <span className="text-[11px] font-extrabold text-[#102D78] tabular-nums shrink-0">
                        {entry.value} <span className="text-[10px] font-semibold text-slate-400">({pct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-1">
              Running Financial Exposure by Function (₹)
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Accrued running penalty vs 30-day projected exposure across open statutory functions
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptExposureChartData} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => formatInrCompact(Number(v))} />
                  <YAxis dataKey="name" type="category" width={125} tick={{ fontSize: 10 }} />
                  <Tooltip {...TOOLTIP_PROPS} formatter={(v: any) => [formatInrCompact(Number(v)), ""]} />
                  <Legend />
                  <Bar dataKey="accrued" fill="#0C1B3A" radius={[0, 4, 4, 0]} name="Accrued Now (₹)" />
                  <Bar dataKey="projected30d" fill="#2457D6" radius={[0, 4, 4, 0]} name="30-Day Projected (₹)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* ── AI Penalty Agent Result Drawer (GOV_CMP_06) ── */}
        {agentModal && (
          <div className="bg-[#0C1B3A] text-white rounded-2xl border border-blue-900 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-sky-300">
                <Sparkles className="w-4 h-4" />
                <span>GOV_CMP_06 AI Penalty Analysis: {agentModal.title}</span>
              </div>
              <button type="button" onClick={() => setAgentModal(null)} className="text-blue-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="text-[11px] leading-relaxed text-blue-100 bg-black/30 rounded-xl p-4 overflow-x-auto max-h-72 overflow-y-auto">
              {JSON.stringify(agentModal.data?.output || agentModal.data, null, 2)}
            </pre>
          </div>
        )}

        {/* ── Filter Tabs, View Switcher (Grouped by Penalty Category vs Flat Register) & Search ── */}
        <div id="penalty-register-table" className="scroll-mt-24 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRegisterView("grouped")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                    registerView === "grouped"
                      ? "bg-[#0C1B3A] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-[#EAF1FF] hover:text-[#102D78]"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Grouped by Penalty Category
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterView("table")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                    registerView === "table"
                      ? "bg-[#0C1B3A] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-[#EAF1FF] hover:text-[#102D78]"
                  }`}
                >
                  <ListFilter className="w-3.5 h-3.5" /> Full Penalty Register ({filteredRows.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {registerView === "grouped" && (
                  <>
                    <button
                      type="button"
                      onClick={() => expandAllCategories(true)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#102D78] hover:bg-[#EAF1FF]"
                    >
                      Expand All
                    </button>
                    <button
                      type="button"
                      onClick={() => expandAllCategories(false)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                    >
                      Collapse All
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={downloadPenaltySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2457D6] hover:bg-[#102D78] text-white text-xs font-bold transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" /> Export Penalty Summary
                </button>
              </div>
            </div>

            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all" as const, label: `All (${stats.total})` },
                  { id: "with-penalty" as const, label: `With Penalty (${stats.withPenaltyCount})` },
                  { id: "without-penalty" as const, label: `Without Penalty (${stats.withoutPenaltyCount})` },
                  { id: "overdue" as const, label: `Overdue / Accruing (${stats.overdueAccruingCount})` },
                  { id: "mitigated" as const, label: `Mitigated (${stats.mitigatedCount})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      tab === t.id
                        ? "bg-[#102D78] text-white shadow-xs"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-[#EAF1FF] hover:text-[#102D78]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
                {categoryFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2457D6] text-white text-[11px] font-bold"
                  >
                    {categoryFilter} <X className="w-3 h-3" />
                  </button>
                )}
                {penaltyTypeFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setPenaltyTypeFilter("all")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0C1B3A] text-white text-[11px] font-bold"
                  >
                    Type: {penaltyTypeFilter} <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="relative w-full xl:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search criminal, financial, Act..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-[#2457D6]"
                />
              </div>
            </div>
          </div>

          {registerView === "grouped" ? (
            <div className="p-4 space-y-3 bg-slate-50/40">
              {penaltyTypeStats
                .filter((pt) => penaltyTypeFilter === "all" || pt.type === penaltyTypeFilter)
                .map((pt) => {
                  const q = searchQuery.trim().toLowerCase();
                  const visibleItems = pt.items.filter((c) => {
                    if (tab === "with-penalty" && !c.hasStatutoryPenalty) return false;
                    if (tab === "without-penalty" && c.hasStatutoryPenalty) return false;
                    if (tab === "overdue" && !(c.hasStatutoryPenalty && c.obligation.status !== "Completed" && (c.overdueDays > 0 || simulatedExtraDays > 0))) return false;
                    if (tab === "mitigated" && c.obligation.status !== "Completed") return false;
                    if (categoryFilter !== "all" && c.penaltyCategory !== categoryFilter) return false;
                    if (q) {
                      const hay = `${c.obligation.id} ${c.obligation.complianceName} ${c.obligation.actAndRule} ${c.obligation.penaltyForDelay} ${pt.type}`.toLowerCase();
                      if (!hay.includes(q)) return false;
                    }
                    return true;
                  });
                  const isOpen = !!expandedCategories[pt.type] || penaltyTypeFilter === pt.type;
                  return (
                    <div key={pt.type} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                      <button
                        type="button"
                        onClick={() => toggleCategoryExpanded(pt.type)}
                        className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[#EAF1FF]/40 transition-colors text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: pt.accentHex }}
                          >
                            {getPenaltyTypeIcon(pt.type)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-[#0C1B3A]">{pt.type}</span>
                              <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold tabular-nums">
                                {visibleItems.length} compliances
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">{pt.description} · e.g., {pt.examples}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="text-right hidden sm:block">
                            <div className="text-[10px] font-bold uppercase text-slate-400">Accrued / 30d Proj.</div>
                            <div className="text-xs font-black text-[#102D78] tabular-nums">
                              {formatInrCompact(pt.accruedInr)} <span className="text-slate-400 font-semibold">/</span> {formatInrCompact(pt.projected30dInr)}
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-[#102D78]" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-100 overflow-x-auto">
                          {visibleItems.length === 0 ? (
                            <div className="py-5 px-4 text-center text-xs text-slate-500 font-medium">
                              No compliances in {pt.type} match the current tab/search filter.
                            </div>
                          ) : (
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-500">
                                  <th className="py-2.5 px-4">Related Compliance &amp; Governing Act</th>
                                  <th className="py-2.5 px-3">Due Date &amp; Status</th>
                                  <th className="py-2.5 px-3">Running Calculation (₹)</th>
                                  <th className="py-2.5 px-3">Statutory Sanction / Provision</th>
                                  <th className="py-2.5 px-4 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {visibleItems.map((c) => {
                                  const o = c.obligation;
                                  return (
                                    <tr key={`${pt.type}-${o.id}`} className="hover:bg-blue-50/40">
                                      <td className="py-2.5 px-4 max-w-[260px]">
                                        <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded mr-1.5">
                                          {o.statutoryCode}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-400">{o.department}</span>
                                        <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                                        <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                                      </td>
                                      <td className="py-2.5 px-3 whitespace-nowrap">
                                        <div className="font-mono font-bold text-[#0C1B3A]">{o.dueDate}</div>
                                        <div className="text-[10px] text-slate-500">{o.status} · {o.frequency}</div>
                                      </td>
                                      <td className="py-2.5 px-3 whitespace-nowrap tabular-nums">
                                        {c.hasStatutoryPenalty ? (
                                          <>
                                            <div className="font-black text-[#0C1B3A]">{formatInrCompact(c.accruedRunningPenaltyInr)}</div>
                                            <div className="text-[10px] text-[#2457D6] font-bold">
                                              {c.dailyRateInr > 0 ? `+${formatInrCompact(c.dailyRateInr)}/day` : c.penaltyCategory}
                                            </div>
                                          </>
                                        ) : (
                                          <span className="text-[11px] text-slate-400 font-semibold">₹0 (Governance)</span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3 max-w-[270px] text-slate-700 leading-relaxed">
                                        <div>{o.penaltyForDelay || "No statutory monetary penalty specified."}</div>
                                      </td>
                                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center gap-1.5">
                                          {c.hasStatutoryPenalty && (
                                            <button
                                              type="button"
                                              disabled={checkingAgentId === o.id}
                                              onClick={() => runAiPenaltyCheck(c)}
                                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#102D78] hover:bg-[#2457D6] text-white text-[10px] font-bold disabled:opacity-50"
                                            >
                                              <Sparkles className="w-3 h-3" />
                                              {checkingAgentId === o.id ? "..." : "AI Check"}
                                            </button>
                                          )}
                                          <Link
                                            to={`/grc/schedules?obligation=${o.id}`}
                                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                                          >
                                            Calendar
                                          </Link>
                                          <Link
                                            to={`/grc/remediation?obligation=${o.id}`}
                                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                                          >
                                            CAPA
                                          </Link>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Compliance &amp; Governing Act</th>
                  <th className="py-3 px-3">Penalty Classification</th>
                  <th className="py-3 px-3">Due Date &amp; Delay</th>
                  <th className="py-3 px-3">Running Calculation (₹)</th>
                  <th className="py-3 px-3">Statutory Penalty Provision</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500 font-semibold">
                      No compliances match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((c) => {
                    const o = c.obligation;
                    return (
                      <tr
                        key={o.id}
                        className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                      >
                        <td className="py-3 px-4 max-w-[250px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                              {o.statutoryCode}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500">
                              <Award className="w-2.5 h-2.5 text-[#2457D6]" /> {o.isoStandard}
                            </span>
                          </div>
                          <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                          <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                        </td>

                        <td className="py-3 px-3">
                          {c.hasStatutoryPenalty ? (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#102D78] text-white text-[10px] font-extrabold">
                                  With Penalty
                                </span>
                                <span className="text-[10px] font-bold text-[#2457D6]">{c.penaltyCategory}</span>
                              </div>
                              <div className="flex flex-wrap gap-1 max-w-[230px]">
                                {c.penaltyTypes.map((pType) => (
                                  <button
                                    key={pType}
                                    type="button"
                                    onClick={() => handlePenaltyTypeClick(pType)}
                                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border transition-colors ${
                                      pType === "Criminal Penalty"
                                        ? "bg-[#08142E] text-white border-[#08142E]"
                                        : pType === "Operational & Closure Penalty" || pType === "Regulatory & Licensing Penalty"
                                          ? "bg-[#102D78]/10 text-[#102D78] border-[#102D78]/30"
                                          : "bg-[#EAF1FF] text-[#2457D6] border-blue-200"
                                    }`}
                                    title={`Filter by ${pType}`}
                                  >
                                    {pType}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] border border-blue-200 text-[10px] font-extrabold">
                                <CheckCircle2 className="w-3 h-3" /> Without Penalty
                              </span>
                              <div className="text-[10px] text-slate-500">Governance / Internal SOP</div>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-mono font-extrabold text-[#0C1B3A]">{o.dueDate}</div>
                          <div className="text-[10px] text-slate-500">{o.frequency}</div>
                          {c.effectiveDelayDays > 0 && o.status !== "Completed" && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold tabular-nums">
                              {c.effectiveDelayDays}d delay
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          {c.hasStatutoryPenalty ? (
                            <div className="space-y-0.5 tabular-nums">
                              <div className="font-black text-[#0C1B3A]">
                                {formatInrCompact(c.accruedRunningPenaltyInr)}
                                <span className="text-[10px] font-semibold text-slate-400 ml-1">accrued</span>
                              </div>
                              {c.dailyRateInr > 0 && (
                                <div className="text-[10px] font-bold text-[#2457D6]">
                                  +{formatInrCompact(c.dailyRateInr)}/day running
                                </div>
                              )}
                              <div className="text-[10px] text-slate-500">
                                30d proj: <strong className="text-[#102D78]">{formatInrCompact(c.projected30dPenaltyInr)}</strong>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">₹0 (Non-monetary)</span>
                          )}
                        </td>

                        <td className="py-3 px-3 max-w-[260px] text-slate-700 leading-relaxed">
                          <div>{o.penaltyForDelay || "No statutory monetary penalty specified."}</div>
                          <div className="text-[10px] text-[#2457D6] font-semibold mt-0.5">{c.calculationBasis}</div>
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                            {c.hasStatutoryPenalty && (
                              <button
                                type="button"
                                disabled={checkingAgentId === o.id}
                                onClick={() => runAiPenaltyCheck(c)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#102D78] hover:bg-[#2457D6] text-white text-[10px] font-bold disabled:opacity-50"
                              >
                                <Sparkles className="w-3 h-3" />
                                {checkingAgentId === o.id ? "Checking..." : "AI Check"}
                              </button>
                            )}
                            <Link
                              to={`/grc/schedules?obligation=${o.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                            >
                              <Clock className="w-3 h-3" /> Calendar
                            </Link>
                            <Link
                              to={`/grc/notices?obligation=${o.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                            >
                              <BellRing className="w-3 h-3" /> Notice
                            </Link>
                            <Link
                              to={`/grc/remediation?obligation=${o.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                            >
                              <Wrench className="w-3 h-3" /> CAPA
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
