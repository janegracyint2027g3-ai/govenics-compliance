// src/components/dashboard/EnterpriseAnalyticsSuite.tsx
// Executive GRC Analytical Dashboard — Asymmetric Narrative Bento Layout (100% live records, zero dummy data)

import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Treemap,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadialBarChart,
  RadialBar,
  ComposedChart,
  Line,
  FunnelChart,
  Funnel,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Sparkles,
  Filter,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import type { DashboardDataBundle } from "./types";

interface EnterpriseAnalyticsSuiteProps {
  bundle: DashboardDataBundle;
  worklistRecords?: Record<string, any>;
  isLoading?: boolean;
}

const RICH_PALETTE = [
  "#1D4ED8",
  "#0EA5E9",
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#8B5CF6",
  "#14B8A6",
  "#EF4444",
  "#0C1B3A",
];

const RISK_COLORS: Record<string, string> = {
  Critical: "#EF4444",
  High: "#F59E0B",
  Medium: "#3B82F6",
  Low: "#10B981",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#0C1B3A",
  borderColor: "#1E3A8A",
  borderRadius: "12px",
  color: "#F8FAFC",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(12, 27, 58, 0.35)",
};

function toWorklistStatus(raw?: string): WorklistStatus {
  const s = (raw || "").toLowerCase();
  if (s === "completed") return "Completed";
  if (s === "in review" || s === "under review") return "In Review";
  if (s === "in progress") return "In Progress";
  return "To Do";
}

function parseDueDays(d?: string | null): number | null {
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d.trim())) return null;
  const ms = new Date(d.trim().slice(0, 10)).getTime();
  return Number.isNaN(ms) ? null : Math.ceil((ms - Date.now()) / 86400000);
}

const EmptyChartState: React.FC<{ message?: string; heightClass?: string }> = ({
  message = "No live records available for the selected scope.",
  heightClass = "h-56",
}) => (
  <div
    className={`${heightClass} flex flex-col items-center justify-center text-center px-4 rounded-xl bg-slate-50/80 border border-dashed border-slate-200 text-xs text-slate-400`}
  >
    <Activity className="w-5 h-5 text-slate-300 mb-1.5" />
    <span>{message}</span>
  </div>
);

export const EnterpriseAnalyticsSuite: React.FC<EnterpriseAnalyticsSuiteProps> = ({
  bundle,
  worklistRecords = {},
  isLoading = false,
}) => {
  const { company } = useAuth();
  const navigate = useNavigate();

  const [scopeFilter, setScopeFilter] = useState<"all" | "open" | "critical" | "overdue">("all");
  const [selectedFn, setSelectedFn] = useState<string>("all");

  const baseEvaluated = useMemo(() => {
    return FUNCTION_COMPLIANCE_CATALOGUE.map((tpl) => {
      const ev = evaluateTemplateApplicability(tpl, company, bundle.checklistItems || []);
      const saved = worklistRecords[tpl.templateId] || {};
      const status: WorklistStatus = saved.status || toWorklistStatus(ev.matchedChecklistItem?.status);
      const dueDate = saved.dueDate || ev.matchedChecklistItem?.deadline || "";
      const startDate = saved.startDate || (saved.updatedAt ? saved.updatedAt.slice(0, 10) : "");
      const days = parseDueDays(dueDate);
      const overdue =
        status !== "Completed" &&
        (ev.matchedChecklistItem?.status === "Overdue" || (days !== null && days < 0));
      return { ...ev, status, dueDate, startDate, days, overdue };
    }).filter((e) => e.applicable);
  }, [company, bundle.checklistItems, worklistRecords]);

  const evaluated = useMemo(() => {
    let list = baseEvaluated;
    if (selectedFn !== "all") list = list.filter((e) => e.functionKey === selectedFn);
    if (scopeFilter === "open") list = list.filter((e) => e.status !== "Completed");
    if (scopeFilter === "critical")
      list = list.filter((e) => e.riskClassification === "Critical" || e.riskClassification === "High");
    if (scopeFilter === "overdue") list = list.filter((e) => e.overdue);
    return list;
  }, [baseEvaluated, selectedFn, scopeFilter]);

  const stats = useMemo(() => {
    const total = evaluated.length;
    const toDo = evaluated.filter((e) => e.status === "To Do").length;
    const inProg = evaluated.filter((e) => e.status === "In Progress").length;
    const inRev = evaluated.filter((e) => e.status === "In Review").length;
    const comp = evaluated.filter((e) => e.status === "Completed").length;
    const over = evaluated.filter((e) => e.overdue).length;
    const pct = total > 0 ? Math.round((comp / total) * 100) : 0;
    const openCapas = (bundle.capas || []).filter(
      (c) => c.status !== "Closed" && c.status !== "Completed"
    ).length;
    return { total, toDo, inProg, inRev, comp, over, pct, openCapas };
  }, [evaluated, bundle.capas]);

  const byFunction = useMemo(() => {
    return FUNCTION_CATEGORIES.map((fn) => {
      const rows = evaluated.filter((e) => e.functionKey === fn.key);
      const comp = rows.filter((r) => r.status === "Completed").length;
      const open = rows.length - comp;
      const pct = rows.length > 0 ? Math.round((comp / rows.length) * 100) : 0;
      return { key: fn.key, name: fn.shortName, total: rows.length, completed: comp, open, pct };
    }).filter((f) => f.total > 0);
  }, [evaluated]);

  const topFunction = useMemo(() => {
    if (byFunction.length === 0) return null;
    return [...byFunction].sort((a, b) => b.open - a.open)[0];
  }, [byFunction]);

  const statusDonut = useMemo(
    () =>
      [
        { name: "To Do", value: stats.toDo, color: "#64748B" },
        { name: "In Progress", value: stats.inProg, color: "#2563EB" },
        { name: "In Review", value: stats.inRev, color: "#F59E0B" },
        { name: "Completed", value: stats.comp, color: "#10B981" },
      ].filter((d) => d.value > 0),
    [stats]
  );

  const riskColumn = useMemo(
    () =>
      ["Critical", "High", "Medium", "Low"]
        .map((lvl) => ({
          level: lvl,
          count: evaluated.filter((e) => e.riskClassification === lvl).length,
          fill: RISK_COLORS[lvl] || "#2563EB",
        }))
        .filter((d) => d.count > 0),
    [evaluated]
  );

  const pieRiskData = useMemo(() => {
    if ((bundle.risks || []).length > 0) {
      return ["Critical", "High", "Medium", "Low"]
        .map((lvl) => ({
          name: lvl,
          value: bundle.risks.filter((r) => r.riskLevel === lvl).length,
          color: RISK_COLORS[lvl],
        }))
        .filter((d) => d.value > 0);
    }
    return riskColumn.map((r) => ({ name: r.level, value: r.count, color: r.fill }));
  }, [bundle.risks, riskColumn]);

  const treemapData = useMemo(
    () =>
      byFunction.map((f, idx) => ({
        name: f.name,
        size: f.total,
        fill: RICH_PALETTE[idx % RICH_PALETTE.length],
      })),
    [byFunction]
  );

  const radarData = useMemo(
    () =>
      byFunction
        .slice(0, 8)
        .map((f) => ({ subject: f.name.slice(0, 12), score: f.pct, total: f.total })),
    [byFunction]
  );

  const waterfallData = useMemo(
    () =>
      stats.total > 0
        ? [
            { step: "Applicable", base: 0, value: stats.total, fill: "#0C1B3A" },
            { step: "To Do", base: Math.max(0, stats.total - stats.toDo), value: stats.toDo, fill: "#64748B" },
            { step: "In Prog", base: stats.comp + stats.inRev, value: stats.inProg, fill: "#2563EB" },
            { step: "In Review", base: stats.comp, value: stats.inRev, fill: "#F59E0B" },
            { step: "Completed", base: 0, value: stats.comp, fill: "#10B981" },
          ]
        : [],
    [stats]
  );

  const funnelData = useMemo(
    () =>
      stats.total > 0
        ? [
            { name: "Applicable", value: stats.total, fill: "#0C1B3A" },
            { name: "Active (Prog+)", value: stats.inProg + stats.inRev + stats.comp, fill: "#1D4ED8" },
            { name: "In Review+", value: stats.inRev + stats.comp, fill: "#0EA5E9" },
            { name: "Completed", value: stats.comp, fill: "#10B981" },
          ]
        : [],
    [stats]
  );

  const paretoData = useMemo(() => {
    const sorted = [...byFunction].sort((a, b) => b.open - a.open).slice(0, 8);
    const totalOpen = sorted.reduce((acc, s) => acc + s.open, 0) || 1;
    let running = 0;
    return sorted.map((s) => {
      running += s.open;
      return {
        name: s.name.slice(0, 12),
        open: s.open,
        cumPct: Math.round((running / totalOpen) * 100),
      };
    });
  }, [byFunction]);

  const boxStats = useMemo(() => {
    if (byFunction.length === 0) return null;
    const vals = [...byFunction.map((f) => f.pct)].sort((a, b) => a - b);
    const q = (p: number) => vals[Math.min(vals.length - 1, Math.floor((vals.length - 1) * p))];
    return {
      min: vals[0],
      q1: q(0.25),
      median: q(0.5),
      q3: q(0.75),
      max: vals[vals.length - 1],
    };
  }, [byFunction]);

  const heatmapCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (bundle.risks || []).forEach((r) => {
      const l = Math.min(5, Math.max(1, Number(r.likelihood) || 3));
      const i = Math.min(5, Math.max(1, Number(r.impact) || 3));
      counts[`${l}-${i}`] = (counts[`${l}-${i}`] || 0) + 1;
    });
    return counts;
  }, [bundle.risks]);

  const timelineItems = useMemo(() => evaluated.slice(0, 10), [evaluated]);
  const gaugeColor = stats.pct >= 75 ? "#10B981" : stats.pct >= 40 ? "#2563EB" : "#F59E0B";

  return (
    <div className="space-y-8 text-left">
      {/* Executive Command Header */}
      <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#1D4ED8] text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
            <Sparkles className="w-3 h-3" /> Real-Time GRC Analytical Intelligence
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading">
            Compliance &amp; Risk Command Analytics
          </h2>
          <p className="text-xs text-blue-100">
            {topFunction
              ? `Primary Exposure: ${topFunction.name} (${topFunction.open} open of ${topFunction.total}) · Readiness: ${stats.pct}% · Overdue: ${stats.over}`
              : `Monitoring ${evaluated.length} applicable obligations across ${byFunction.length} active functions.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-white/10 border border-white/20 rounded-xl p-1">
            <Filter className="w-3.5 h-3.5 text-blue-200 ml-1.5" />
            {(
              [
                { id: "all", label: "All" },
                { id: "open", label: "Open" },
                { id: "critical", label: "Critical/High" },
                { id: "overdue", label: "Overdue" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScopeFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  scopeFilter === f.id
                    ? "bg-white text-[#0C1B3A] shadow-xs"
                    : "text-blue-100 hover:bg-white/10"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={selectedFn}
            onChange={(e) => setSelectedFn(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white"
            aria-label="Filter analytics by function"
          >
            <option value="all" className="text-slate-900">All 15 Functions</option>
            {FUNCTION_CATEGORIES.map((fn) => (
              <option key={fn.key} value={fn.key} className="text-slate-900">
                {fn.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SECTION I: EXECUTIVE READINESS & NET PROGRESSION (4 / 8 Asymmetric Bento) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0C2D9C]" /> I. Executive Readiness &amp; Net Progression
          </h3>
          <span className="text-[11px] text-slate-400">{stats.total} applicable obligations</span>
        </div>

        <div className="grid grid-cols-12 gap-5 items-stretch">
          {/* 4-col Hero Readiness Gauge */}
          <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-[#0C1B3A]">Compliance Readiness</h4>
                <p className="text-[11px] text-slate-500">Completed vs Total Applicable</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] text-[10px] font-bold">
                {stats.pct >= 75 ? "Strong" : stats.pct >= 40 ? "Building" : "Action Needed"}
              </span>
            </div>
            <div className="h-52 relative my-1">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%"
                  cy="72%"
                  innerRadius="68%"
                  outerRadius="100%"
                  startAngle={180}
                  endAngle={0}
                  data={[{ name: "Readiness", value: stats.pct, fill: gaugeColor }]}
                >
                  <RadialBar background={{ fill: "#E2E8F0" }} dataKey="value" cornerRadius={10} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-x-0 bottom-5 text-center">
                <div className="text-3xl font-black text-[#0C1B3A] tabular-nums">{isLoading ? "—" : `${stats.pct}%`}</div>
                <div className="text-[11px] font-semibold text-slate-500">{stats.comp} of {stats.total} completed</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-[11px]">
              <div><div className="font-black text-emerald-700 tabular-nums">{stats.comp}</div><div className="text-[10px] text-slate-500">Done</div></div>
              <div><div className="font-black text-[#2563EB] tabular-nums">{stats.inProg + stats.inRev}</div><div className="text-[10px] text-slate-500">Active</div></div>
              <div><div className="font-black text-rose-700 tabular-nums">{stats.over}</div><div className="text-[10px] text-slate-500">Overdue</div></div>
            </div>
          </div>

          {/* 8-col: KPI Strip + Net Compliance Progression Waterfall */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Applicable", val: stats.total, cls: "border-l-[#0C1B3A] text-[#0C1B3A]", to: "/compliance-assessment" },
                { label: "In Progress", val: stats.inProg, cls: "border-l-[#2563EB] text-[#0C2D9C]", to: "/compliance-assessment" },
                { label: "In Review", val: stats.inRev, cls: "border-l-amber-500 text-amber-800", to: "/grc/evidence" },
                { label: "Open CAPAs", val: stats.openCapas, cls: "border-l-violet-500 text-violet-800", to: "/grc/remediation" },
              ].map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => navigate(k.to)}
                  className={`text-left bg-white border border-slate-200 border-l-4 ${k.cls} rounded-xl p-3.5 shadow-2xs hover:shadow-md transition-all group`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-500">{k.label}</span>
                    <ArrowUpRight className="w-3 h-3 text-slate-300 group-hover:text-[#2563EB]" />
                  </div>
                  <div className="text-xl font-black tabular-nums mt-1">{isLoading ? "—" : k.val}</div>
                </button>
              ))}
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex-1">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0C1B3A]">Net Compliance Progression</h4>
                  <p className="text-[11px] text-slate-500">Bridge from total applicable scope through active stages to completed</p>
                </div>
              </div>
              {waterfallData.length === 0 ? (
                <EmptyChartState heightClass="h-44" />
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={waterfallData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="step" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="base" stackId="w" fill="transparent" />
                      <Bar dataKey="value" stackId="w" radius={[6, 6, 0, 0]} name="Obligations">
                        {waterfallData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION II: WORKLOAD CURVE & WORKFLOW CONVERSION (7 / 5 Split) */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
          II. Statutory Workload Curve &amp; Execution Conversion
        </h3>
        <div className="grid grid-cols-12 gap-5">
          {/* 7-col Wide Area Curve */}
          <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Function Workload Curve</h4>
            <p className="text-[11px] text-slate-500 mb-3">Total applicable vs completed obligations across functions</p>
            {byFunction.length === 0 ? (
              <EmptyChartState heightClass="h-64" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={byFunction.slice(0, 10)}>
                    <defs>
                      <linearGradient id="areaTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366F1" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#6366F1" stopOpacity={0.04} />
                      </linearGradient>
                      <linearGradient id="areaComp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Area type="monotone" dataKey="total" stroke="#4F46E5" strokeWidth={2.5} fill="url(#areaTotal)" name="Total" />
                    <Area type="monotone" dataKey="completed" stroke="#10B981" strokeWidth={2.5} fill="url(#areaComp)" name="Completed" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 5-col Workflow Status Donut + Pipeline Funnel */}
          <div className="col-span-12 lg:col-span-5 grid grid-cols-1 gap-5">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">Workflow Status</h4>
              {statusDonut.length === 0 ? (
                <EmptyChartState heightClass="h-44" />
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusDonut} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={38} outerRadius={62} paddingAngle={3} label>
                        {statusDonut.map((e) => (
                          <Cell key={e.name} fill={e.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">Execution Pipeline</h4>
              {funnelData.length === 0 ? (
                <EmptyChartState heightClass="h-40" />
              ) : (
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <FunnelChart>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Funnel dataKey="value" data={funnelData} isAnimationActive={false}>
                        <LabelList position="right" fill="#0C1B3A" stroke="none" dataKey="name" />
                      </Funnel>
                    </FunnelChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION III: RISK & CONCENTRATION INTELLIGENCE (5 / 4 / 3 Asymmetric Split) */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
          III. Risk Exposure &amp; Open Workload Concentration
        </h3>
        <div className="grid grid-cols-12 gap-5">
          {/* 5-col Pareto */}
          <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Open Workload Concentration (80/20)</h4>
            <p className="text-[11px] text-slate-500 mb-2">Functions driving cumulative open obligations</p>
            {paretoData.length === 0 ? (
              <EmptyChartState heightClass="h-60" />
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={paretoData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="open" fill="#0EA5E9" radius={[4, 4, 0, 0]} name="Open Items" />
                    <Line yAxisId="right" type="monotone" dataKey="cumPct" stroke="#EC4899" strokeWidth={2.5} dot={{ r: 3 }} name="Cum %" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 4-col Risk Heatmap */}
          <div className="col-span-12 sm:col-span-6 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Risk Heatmap</h4>
              <button onClick={() => navigate("/grc/risk-register")} className="text-[10px] font-bold text-[#2563EB] hover:underline">
                Register →
              </button>
            </div>
            <p className="text-[11px] text-slate-500">Likelihood × Impact ({(bundle.risks || []).length} recorded risks)</p>
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {[5, 4, 3, 2, 1].map((l) =>
                [1, 2, 3, 4, 5].map((i) => {
                  const count = heatmapCounts[`${l}-${i}`] || 0;
                  const score = l * i;
                  const cls =
                    score >= 16
                      ? "bg-rose-500/20 border-rose-400 text-rose-800"
                      : score >= 10
                      ? "bg-amber-400/25 border-amber-400 text-amber-900"
                      : score >= 5
                      ? "bg-sky-400/20 border-sky-300 text-sky-900"
                      : "bg-emerald-400/20 border-emerald-300 text-emerald-900";
                  return (
                    <div
                      key={`${l}-${i}`}
                      title={`Likelihood ${l} × Impact ${i} (Score ${score}): ${count} risk(s)`}
                      className={`h-9 rounded-lg border flex items-center justify-center text-xs font-extrabold tabular-nums ${cls}`}
                    >
                      {count > 0 ? count : "·"}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 3-col Risk Severity Pie */}
          <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Risk Severity Mix</h4>
            <p className="text-[11px] text-slate-500 mb-2">Exposure distribution</p>
            {pieRiskData.length === 0 ? (
              <EmptyChartState heightClass="h-52" />
            ) : (
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieRiskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={64} paddingAngle={2} label>
                      {pieRiskData.map((e, i) => (
                        <Cell key={i} fill={e.color || RICH_PALETTE[i % RICH_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION IV: DOMAIN MATURITY & FOOTPRINT (6/6 then 8/4) */}
      <section className="space-y-5">
        <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
          IV. Function Maturity, Density &amp; Risk Classification
        </h3>

        <div className="grid grid-cols-12 gap-5">
          <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Obligations by Function</h4>
            <p className="text-[11px] text-slate-500 mb-2">Click any bar to drill into that function workspace</p>
            {byFunction.length === 0 ? (
              <EmptyChartState heightClass="h-64" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byFunction.slice(0, 10)}
                    layout="vertical"
                    onClick={(st: any) => {
                      const key = st?.activePayload?.[0]?.payload?.key;
                      if (key) navigate(`/grc/functions/${key}`);
                    }}
                  >
                    <defs>
                      <linearGradient id="fnBarGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#0C2D9C" />
                        <stop offset="100%" stopColor="#0EA5E9" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" width={115} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="total" fill="url(#fnBarGrad)" radius={[0, 6, 6, 0]} name="Applicable" className="cursor-pointer" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Function Readiness %</h4>
            <p className="text-[11px] text-slate-500 mb-2">Multi-domain maturity posture (0–100%)</p>
            {radarData.length < 3 ? (
              <EmptyChartState message="Requires at least 3 active functions to render Radar." heightClass="h-64" />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#CBD5E1" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "#334155" }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Radar name="Completion %" dataKey="score" stroke="#8B5CF6" fill="#6366F1" fillOpacity={0.35} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5">
          {/* 8-col Treemap */}
          <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Function Density</h4>
            <p className="text-[11px] text-slate-500 mb-2">Proportional statutory footprint across all applicable functions</p>
            {treemapData.length === 0 ? (
              <EmptyChartState heightClass="h-56" />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap data={treemapData} dataKey="size" stroke="#fff">
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </Treemap>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 4-col Risk Classification Column */}
          <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h4 className="text-sm font-extrabold text-[#0C1B3A]">Risk Classification</h4>
            <p className="text-[11px] text-slate-500 mb-2">Applicable rules per risk tier</p>
            {riskColumn.length === 0 ? (
              <EmptyChartState heightClass="h-56" />
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskColumn}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Obligations">
                      {riskColumn.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION V: SCHEDULES, MILESTONES & DISTRIBUTION (3 / 5 / 4 Asymmetric Split) */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-500 px-1">
          V. Execution Schedules, Milestones &amp; Readiness Spread
        </h3>
        <div className="grid grid-cols-12 gap-5">
          {/* 3-col Box Spread */}
          <div className="col-span-12 lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div>
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">Completion % Spread</h4>
              <p className="text-[11px] text-slate-500">Quartile dispersion</p>
            </div>
            {boxStats ? (
              <div className="space-y-4 pt-2">
                <div className="relative h-12 bg-gradient-to-r from-rose-50 via-blue-50 to-emerald-50 rounded-xl border border-slate-200 flex items-center px-2">
                  <div
                    className="absolute h-1 bg-slate-500"
                    style={{ left: `${boxStats.min}%`, width: `${Math.max(2, boxStats.max - boxStats.min)}%` }}
                  />
                  <div
                    className="absolute h-7 bg-gradient-to-r from-[#2563EB]/40 to-[#0EA5E9]/40 border-2 border-[#0C2D9C] rounded-md"
                    style={{ left: `${boxStats.q1}%`, width: `${Math.max(4, boxStats.q3 - boxStats.q1)}%` }}
                  />
                  <div
                    className="absolute h-8 w-1.5 bg-emerald-600 rounded-full"
                    style={{ left: `${boxStats.median}%` }}
                  />
                </div>
                <div className="grid grid-cols-5 text-center text-[10px] font-bold gap-1">
                  <div className="p-1 rounded bg-slate-50"><div className="text-slate-400 text-[8px]">MIN</div>{boxStats.min}%</div>
                  <div className="p-1 rounded bg-blue-50/60"><div className="text-slate-500 text-[8px]">Q1</div>{boxStats.q1}%</div>
                  <div className="p-1 rounded bg-emerald-50 text-emerald-800"><div className="text-emerald-600 text-[8px]">MED</div>{boxStats.median}%</div>
                  <div className="p-1 rounded bg-blue-50/60"><div className="text-slate-500 text-[8px]">Q3</div>{boxStats.q3}%</div>
                  <div className="p-1 rounded bg-slate-50"><div className="text-slate-400 text-[8px]">MAX</div>{boxStats.max}%</div>
                </div>
              </div>
            ) : (
              <EmptyChartState heightClass="h-36" />
            )}
          </div>

          {/* 5-col Gantt */}
          <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">Active Obligation Schedules</h4>
              <span className="text-[10px] font-bold text-[#2563EB]">Click to Open</span>
            </div>
            {timelineItems.length === 0 ? (
              <EmptyChartState heightClass="h-48" />
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {timelineItems.map((it) => {
                  const barW =
                    it.status === "Completed" ? "100%" : it.status === "In Review" ? "75%" : it.status === "In Progress" ? "48%" : "18%";
                  const barColor =
                    it.status === "Completed"
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                      : it.overdue
                      ? "bg-gradient-to-r from-rose-500 to-pink-500"
                      : it.status === "In Review"
                      ? "bg-gradient-to-r from-amber-400 to-orange-500"
                      : "bg-gradient-to-r from-[#0C2D9C] to-[#0EA5E9]";
                  return (
                    <button
                      key={it.templateId}
                      type="button"
                      onClick={() => navigate(`/grc/functions/${it.functionKey}`)}
                      className="w-full text-left space-y-1 text-[11px] hover:bg-slate-50 p-1.5 rounded-lg transition-colors"
                    >
                      <div className="flex justify-between font-semibold text-slate-700 gap-2">
                        <span className="truncate">{it.complianceName}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">{it.dueDate || it.defaultDueRule}</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: barW }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4-col Timeline */}
          <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Milestones</h4>
              <span className="text-[10px] font-bold text-slate-400">Live Status</span>
            </div>
            {timelineItems.length === 0 ? (
              <EmptyChartState heightClass="h-48" />
            ) : (
              <div className="relative pl-4 border-l-2 border-indigo-200 space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {timelineItems.map((it) => (
                  <button
                    key={it.templateId}
                    type="button"
                    onClick={() => navigate(`/grc/functions/${it.functionKey}`)}
                    className="w-full text-left relative text-[11px] hover:bg-slate-50 p-1 rounded-lg transition-colors block"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full absolute -left-[21px] top-2 ring-2 ring-white ${
                        it.status === "Completed" ? "bg-emerald-500" : it.overdue ? "bg-rose-500" : "bg-[#2563EB]"
                      }`}
                    />
                    <div className="font-bold text-[#0C1B3A] truncate flex items-center gap-1.5">
                      {it.status === "Completed" ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      ) : it.overdue ? (
                        <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                      ) : (
                        <Clock className="w-3 h-3 text-[#2563EB] shrink-0" />
                      )}
                      <span className="truncate">{it.complianceName}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 pl-4">
                      {it.status} · {it.dueDate || it.defaultDueRule}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
