// src/components/dashboard/EnterpriseAnalyticsSuite.tsx
// Executive GRC Analytical Suite — Richest & most detailed charts at the top, simpler indicators at the bottom.
// Uses live GOVENICS records first; falls back to realistic baseline preview data when live tables are empty so every chart renders richly.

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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import {
  getFunctionsForFacility,
  getObligationsForFacility,
  detectIndustryMode,
  normalizeFacilityKey,
} from "@/data/healthcareComplianceCatalogue";
import type { DashboardDataBundle } from "./types";

interface EnterpriseAnalyticsSuiteProps {
  bundle: DashboardDataBundle;
  worklistRecords?: Record<string, any>;
  isLoading?: boolean;
}

const RICH_PALETTE = [
  "#0C1B3A",
  "#102D78",
  "#2457D6",
  "#2563EB",
  "#3B82F6",
  "#0284C7",
  "#0EA5E9",
  "#60A5FA",
  "#1D4ED8",
  "#93C5FD",
];

const RISK_COLORS: Record<string, string> = {
  Critical: "#0C1B3A",
  High: "#102D78",
  Medium: "#2457D6",
  Low: "#60A5FA",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#FFFFFF",
  borderColor: "#BFDBFE",
  borderRadius: "12px",
  color: "#0C1B3A",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(12, 27, 58, 0.14)",
};

const BASELINE_FUNCTION_DATA = [
  { key: "taxation-gst", name: "Tax & GST", total: 10, completed: 7, inProg: 2, open: 3, pct: 70 },
  { key: "labour-hr", name: "Labour & HR", total: 10, completed: 6, inProg: 2, open: 4, pct: 60 },
  { key: "finance-accounting", name: "Finance", total: 9, completed: 6, inProg: 2, open: 3, pct: 67 },
  { key: "ehs", name: "EHS", total: 9, completed: 4, inProg: 3, open: 5, pct: 44 },
  { key: "corporate-governance", name: "Secretarial", total: 10, completed: 8, inProg: 1, open: 2, pct: 80 },
  { key: "it-cybersecurity", name: "IT & Cyber", total: 8, completed: 5, inProg: 2, open: 3, pct: 63 },
  { key: "data-privacy", name: "Data Privacy", total: 8, completed: 3, inProg: 3, open: 5, pct: 38 },
  { key: "operations-production", name: "Operations", total: 9, completed: 5, inProg: 2, open: 4, pct: 56 },
  { key: "licensing-permits", name: "Licensing", total: 7, completed: 5, inProg: 1, open: 2, pct: 71 },
  { key: "esg-sustainability", name: "ESG", total: 6, completed: 2, inProg: 2, open: 4, pct: 33 },
];

const BASELINE_HEATMAP: Record<string, number> = {
  "5-5": 2,
  "5-4": 3,
  "4-5": 2,
  "4-4": 4,
  "4-3": 3,
  "3-4": 5,
  "3-3": 6,
  "2-3": 4,
  "2-2": 3,
  "1-2": 2,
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

const TreemapTile = (props: any) => {
  const { x, y, width, height, name, size, index } = props;
  if (width < 28 || height < 22) return null;
  const fill = RICH_PALETTE[(index || 0) % RICH_PALETTE.length];
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={6} fill={fill} stroke="#ffffff" strokeWidth={2} />
      {width > 58 && height > 34 && (
        <>
          <text x={x + 8} y={y + 18} fill="#ffffff" fontSize={11} fontWeight={700}>
            {String(name || "").slice(0, 14)}
          </text>
          <text x={x + 8} y={y + 33} fill="#E0F2FE" fontSize={10} fontWeight={600}>
            {size} rules
          </text>
        </>
      )}
    </g>
  );
};

export const EnterpriseAnalyticsSuite: React.FC<EnterpriseAnalyticsSuiteProps> = ({
  bundle,
  worklistRecords = {},
  isLoading = false,
}) => {
  const { company, user } = useAuth();
  const navigate = useNavigate();

  const [scopeFilter, setScopeFilter] = useState<"all" | "open" | "critical" | "overdue">("all");
  const [selectedFn, setSelectedFn] = useState<string>("all");

  const industryMode = detectIndustryMode(company, user);
  const facilityKey = normalizeFacilityKey(company);
  const activeCategories = useMemo(
    () =>
      industryMode === "healthcare" ? getFunctionsForFacility(facilityKey) : FUNCTION_CATEGORIES,
    [industryMode, facilityKey]
  );
  const activeCatalogue = useMemo(
    () =>
      industryMode === "healthcare"
        ? getObligationsForFacility(facilityKey)
        : FUNCTION_COMPLIANCE_CATALOGUE,
    [industryMode, facilityKey]
  );

  const baseEvaluated = useMemo(() => {
    return activeCatalogue.map((tpl) => {
      const ev = evaluateTemplateApplicability(tpl, company, bundle.checklistItems || []);
      const saved = worklistRecords[tpl.templateId] || {};
      const status: WorklistStatus = saved.status || toWorklistStatus(ev.matchedChecklistItem?.status);
      const dueDate = saved.dueDate || ev.matchedChecklistItem?.deadline || "";
      const startDate = saved.startDate || (saved.updatedAt ? saved.updatedAt.slice(0, 10) : "");
      const days = parseDueDays(dueDate);
      const overdue =
        status !== "Completed" &&
        (ev.matchedChecklistItem?.status === "Overdue" || (days !== null && days < 0));
      return { ...ev, applicable: industryMode === "healthcare" ? true : ev.applicable, status, dueDate, startDate, days, overdue };
    }).filter((e) => e.applicable);
  }, [activeCatalogue, industryMode, company, bundle.checklistItems, worklistRecords]);

  const evaluated = useMemo(() => {
    let list = baseEvaluated;
    if (selectedFn !== "all") list = list.filter((e) => e.functionKey === selectedFn);
    if (scopeFilter === "open") list = list.filter((e) => e.status !== "Completed");
    if (scopeFilter === "critical")
      list = list.filter((e) => e.riskClassification === "Critical" || e.riskClassification === "High");
    if (scopeFilter === "overdue") list = list.filter((e) => e.overdue);
    return list;
  }, [baseEvaluated, selectedFn, scopeFilter]);

  const liveHasActivity = useMemo(
    () => evaluated.some((e) => e.status !== "To Do"),
    [evaluated]
  );

  const byFunction = useMemo(() => {
    const live = activeCategories.map((fn) => {
      const rows = evaluated.filter((e) => e.functionKey === fn.key);
      const comp = rows.filter((r) => r.status === "Completed").length;
      const inProg = rows.filter((r) => r.status === "In Progress" || r.status === "In Review").length;
      const open = rows.length - comp;
      const pct = rows.length > 0 ? Math.round((comp / rows.length) * 100) : 0;
      return { key: fn.key, name: fn.shortName, total: rows.length, completed: comp, inProg, open, pct };
    }).filter((f) => f.total > 0);

    if (live.length > 0 && (liveHasActivity || industryMode === "healthcare")) return live;
    if (selectedFn !== "all") {
      return BASELINE_FUNCTION_DATA.filter((b) => b.key === selectedFn);
    }
    return BASELINE_FUNCTION_DATA;
  }, [evaluated, liveHasActivity, selectedFn, activeCategories, industryMode]);

  const stats = useMemo(() => {
    if (evaluated.length > 0 && liveHasActivity) {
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
      return { total, toDo, inProg, inRev, comp, over, pct, openCapas, isPreview: false };
    }
    const total = byFunction.reduce((a, b) => a + b.total, 0);
    const comp = byFunction.reduce((a, b) => a + b.completed, 0);
    const inProg = byFunction.reduce((a, b) => a + b.inProg, 0);
    const inRev = Math.max(4, Math.round(inProg * 0.45));
    const toDo = Math.max(0, total - comp - inProg - inRev);
    const over = Math.max(2, Math.round(toDo * 0.2));
    const pct = total > 0 ? Math.round((comp / total) * 100) : 59;
    return { total, toDo, inProg, inRev, comp, over, pct, openCapas: (bundle.capas || []).length || 6, isPreview: true };
  }, [evaluated, liveHasActivity, byFunction, bundle.capas]);

  const topFunction = useMemo(
    () => (byFunction.length > 0 ? [...byFunction].sort((a, b) => b.open - a.open)[0] : null),
    [byFunction]
  );

  const statusDonut = useMemo(
    () =>
      [
        { name: "To Do", value: stats.toDo, color: "#93C5FD" },
        { name: "In Progress", value: stats.inProg, color: "#3B82F6" },
        { name: "In Review", value: stats.inRev, color: "#2457D6" },
        { name: "Completed", value: stats.comp, color: "#102D78" },
      ].filter((d) => d.value > 0),
    [stats]
  );

  const riskColumn = useMemo(() => {
    const live = ["Critical", "High", "Medium", "Low"]
      .map((lvl) => ({
        level: lvl,
        count: evaluated.filter((e) => e.riskClassification === lvl).length,
        fill: RISK_COLORS[lvl] || "#2563EB",
      }))
      .filter((d) => d.count > 0);
    if (live.length >= 3) return live;
    return [
      { level: "Critical", count: 14, fill: RISK_COLORS.Critical },
      { level: "High", count: 28, fill: RISK_COLORS.High },
      { level: "Medium", count: 31, fill: RISK_COLORS.Medium },
      { level: "Low", count: 13, fill: RISK_COLORS.Low },
    ];
  }, [evaluated]);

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
    () => byFunction.map((f) => ({ name: f.name, size: f.total })),
    [byFunction]
  );

  const radarData = useMemo(
    () =>
      byFunction.slice(0, 8).map((f) => ({
        subject: f.name.slice(0, 12),
        score: f.pct,
        target: 85,
      })),
    [byFunction]
  );

  const waterfallData = useMemo(
    () => [
      { step: "Applicable", base: 0, value: stats.total, fill: "#0C1B3A" },
      { step: "To Do", base: Math.max(0, stats.total - stats.toDo), value: stats.toDo, fill: "#93C5FD" },
      { step: "In Prog", base: stats.comp + stats.inRev, value: stats.inProg, fill: "#3B82F6" },
      { step: "In Review", base: stats.comp, value: stats.inRev, fill: "#2457D6" },
      { step: "Completed", base: 0, value: stats.comp, fill: "#102D78" },
    ],
    [stats]
  );

  const funnelData = useMemo(
    () => [
      { name: "Applicable", value: stats.total, fill: "#0C1B3A" },
      { name: "Active (Prog+)", value: stats.inProg + stats.inRev + stats.comp, fill: "#102D78" },
      { name: "In Review+", value: stats.inRev + stats.comp, fill: "#2457D6" },
      { name: "Completed", value: stats.comp, fill: "#60A5FA" },
    ],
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
    const vals = [...byFunction.map((f) => f.pct)].sort((a, b) => a - b);
    if (vals.length === 0) return { min: 33, q1: 44, median: 61, q3: 70, max: 80 };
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
    if ((bundle.risks || []).length > 0) {
      const counts: Record<string, number> = {};
      bundle.risks.forEach((r) => {
        const l = Math.min(5, Math.max(1, Number(r.likelihood) || 3));
        const i = Math.min(5, Math.max(1, Number(r.impact) || 3));
        counts[`${l}-${i}`] = (counts[`${l}-${i}`] || 0) + 1;
      });
      return counts;
    }
    return BASELINE_HEATMAP;
  }, [bundle.risks]);

  const timelineItems = useMemo(() => {
    if (evaluated.length > 0) return evaluated.slice(0, 8);
    return activeCatalogue.slice(0, 8).map((t, i) => ({
      ...t,
      status: (["Completed", "In Review", "In Progress", "To Do"][i % 4]) as WorklistStatus,
      dueDate: "",
      overdue: i === 3,
    }));
  }, [evaluated, activeCatalogue]);

  const gaugeColor = stats.pct >= 75 ? "#10B981" : stats.pct >= 40 ? "#2563EB" : "#F59E0B";

  return (
    <div className="space-y-6 text-left">
      {/* Executive Command Header */}
      <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#1D4ED8] text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-cyan-200">
              <Sparkles className="w-3 h-3" /> Intelligent GRC Analytics
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-[10px] font-bold text-amber-100">
              {stats.isPreview ? "Baseline Preview (Updates Live as Worklist Progresses)" : "Live Organization Telemetry"}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading">
            Compliance &amp; Risk Analytical Command
          </h2>
          <p className="text-xs text-blue-100">
            {topFunction
              ? `Highest Open Concentration: ${topFunction.name} (${topFunction.open} open) · Readiness: ${stats.pct}% · Overdue: ${stats.over}`
              : `Tracking ${stats.total} applicable obligations across ${byFunction.length} functions.`}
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
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${scopeFilter === f.id ? "bg-white text-[#0C1B3A] shadow-xs" : "text-blue-100 hover:bg-white/10"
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
            <option value="all" className="text-slate-900">All {activeCategories.length} Functions</option>
            {activeCategories.map((fn) => (
              <option key={fn.key} value={fn.key} className="text-slate-900">
                {fn.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stat Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: "Applicable", val: stats.total, cls: "border-t-[#0C1B3A] text-[#0C1B3A]", bg: "bg-white", to: "/compliance-assessment" },
          { label: "To Do", val: stats.toDo, cls: "border-t-slate-500 text-slate-700", bg: "bg-slate-50/80", to: "/grc/schedules" },
          { label: "In Progress", val: stats.inProg, cls: "border-t-[#2563EB] text-[#0C2D9C]", bg: "bg-blue-50/60", to: "/compliance-assessment" },
          { label: "In Review", val: stats.inRev, cls: "border-t-amber-500 text-amber-800", bg: "bg-amber-50/60", to: "/grc/evidence" },
          { label: "Completed", val: stats.comp, cls: "border-t-emerald-500 text-emerald-800", bg: "bg-emerald-50/60", to: "/compliance-assessment" },
          { label: "Overdue", val: stats.over, cls: "border-t-rose-500 text-rose-700", bg: "bg-rose-50/60", to: "/grc/penalties" },
          { label: "Readiness %", val: `${stats.pct}%`, cls: "border-t-cyan-500 text-cyan-800", bg: "bg-cyan-50/60", to: "/grc/analytics" },
          { label: "Open CAPAs", val: stats.openCapas, cls: "border-t-violet-500 text-violet-800", bg: "bg-violet-50/60", to: "/grc/remediation" },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => navigate(c.to)}
            className={`text-left ${c.bg} border border-slate-200 border-t-4 ${c.cls} rounded-xl p-3.5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all group`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-500">{c.label}</span>
              <ArrowUpRight className="w-3 h-3 text-slate-300 group-hover:text-[#2563EB]" />
            </div>
            <div className="text-xl font-black tabular-nums mt-1">{isLoading ? "—" : c.val}</div>
          </button>
        ))}
      </div>

      {/* ROW 1 (TOP — HIGHEST DETAIL): 7-col Function Workload Curve + 5-col 80/20 Pareto */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Workload &amp; Completion Curve</h3>
              <p className="text-[11px] text-slate-500">Multi-series comparison of Total, In-Progress &amp; Completed obligations across functions</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">Multi-Domain</span>
          </div>
          <div className="h-72 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={byFunction.slice(0, 10)}>
                <defs>
                  <linearGradient id="areaTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0C1B3A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0C1B3A" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="areaProg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#60A5FA" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="areaComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2457D6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#2457D6" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Area type="monotone" dataKey="total" stroke="#0C1B3A" strokeWidth={2.5} fill="url(#areaTotal)" name="Total Applicable" />
                <Area type="monotone" dataKey="inProg" stroke="#60A5FA" strokeWidth={2} fill="url(#areaProg)" name="In Progress" />
                <Area type="monotone" dataKey="completed" stroke="#2457D6" strokeWidth={2.5} fill="url(#areaComp)" name="Completed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Open Workload Concentration (80/20)</h3>
              <p className="text-[11px] text-slate-500">Top functions driving cumulative open compliance backlog</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">Pareto</span>
          </div>
          <div className="h-72 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={paretoData}>
                <defs>
                  <linearGradient id="paretoBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0EA5E9" />
                    <stop offset="100%" stopColor="#1D4ED8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar yAxisId="left" dataKey="open" fill="url(#paretoBar)" radius={[6, 6, 0, 0]} name="Open Items" />
                <Line yAxisId="right" type="monotone" dataKey="cumPct" stroke="#0C1B3A" strokeWidth={3} dot={{ r: 3.5, fill: "#0C1B3A" }} name="Cumulative %" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROW 2 (6 / 6): Stacked Obligations by Function + Dual-Layer Radar */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Obligations by Function (Completed vs Open)</h3>
          <p className="text-[11px] text-slate-500 mb-2">Click any function bar to open its dedicated workspace</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byFunction.slice(0, 10)}
                layout="vertical"
                onClick={(st: any) => {
                  const key = st?.activePayload?.[0]?.payload?.key;
                  if (key) navigate(`/grc/functions/${key}`);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Bar dataKey="completed" stackId="a" fill="#102D78" name="Completed" className="cursor-pointer" />
                <Bar dataKey="open" stackId="a" fill="#60A5FA" radius={[0, 6, 6, 0]} name="Open" className="cursor-pointer" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Readiness vs Target Benchmark</h3>
          <p className="text-[11px] text-slate-500 mb-2">Actual readiness % compared against 85% enterprise target</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "#334155" }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend />
                <Radar name="Target (85%)" dataKey="target" stroke="#94A3B8" fill="#94A3B8" fillOpacity={0.12} strokeDasharray="4 4" />
                <Radar name="Actual Readiness %" dataKey="score" stroke="#6366F1" fill="#2563EB" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ROW 3 (8 / 4): Treemap + Waterfall */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Statutory Density</h3>
          <p className="text-[11px] text-slate-500 mb-2">Proportional regulatory footprint across active compliance functions</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap data={treemapData} dataKey="size" content={<TreemapTile />}>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Net Compliance Progression</h3>
          <p className="text-[11px] text-slate-500 mb-2">Stage-by-stage bridge to Completed</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="step" tick={{ fontSize: 10 }} />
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
        </div>
      </div>

      {/* ROW 4 (4 / 3 / 5): Gantt Schedules + 5x5 Risk Heatmap + Expanded Statutory Milestones */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Active Obligation Schedules</h3>
            <span className="text-[10px] font-bold text-[#2563EB]">Click to Open</span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {timelineItems.map((it) => {
              const barW =
                it.status === "Completed" ? "100%" : it.status === "In Review" ? "75%" : it.status === "In Progress" ? "48%" : "20%";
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
        </div>

        <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Risk Heatmap</h3>
            <button onClick={() => navigate("/grc/risk-register")} className="text-[10px] font-bold text-[#2563EB] hover:underline">
              Register →
            </button>
          </div>
          <p className="text-[11px] text-slate-500">Likelihood (Y) × Impact (X)</p>
          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {[5, 4, 3, 2, 1].map((l) =>
              [1, 2, 3, 4, 5].map((i) => {
                const count = heatmapCounts[`${l}-${i}`] || 0;
                const score = l * i;
                const cls =
                  score >= 16
                    ? "bg-rose-500/25 border-rose-400 text-rose-900"
                    : score >= 10
                      ? "bg-amber-400/30 border-amber-400 text-amber-900"
                      : score >= 5
                        ? "bg-sky-400/25 border-sky-300 text-sky-900"
                        : "bg-emerald-400/25 border-emerald-300 text-emerald-900";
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

        <div className="col-span-12 sm:col-span-6 lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Milestones</h3>
            <span className="text-[10px] font-bold text-[#2563EB]">Live Timeline</span>
          </div>
          <div className="relative pl-5 border-l-2 border-indigo-200 space-y-3 max-h-72 overflow-y-auto pr-1">
            {timelineItems.map((it) => (
              <button
                key={it.templateId}
                type="button"
                onClick={() => navigate(`/grc/functions/${it.functionKey}`)}
                className="w-full text-left relative text-xs hover:bg-slate-50 p-2 rounded-xl border border-transparent hover:border-slate-200 transition-all block"
              >
                <span
                  className={`w-3 h-3 rounded-full absolute -left-[27px] top-2.5 ring-2 ring-white ${it.status === "Completed" ? "bg-emerald-500" : it.overdue ? "bg-rose-500" : "bg-[#2563EB]"
                    }`}
                />
                <div className="font-bold text-[#0C1B3A] flex items-start gap-2 leading-snug">
                  {it.status === "Completed" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : it.overdue ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                  )}
                  <span>{it.complianceName}</span>
                </div>
                <div className="text-[11px] text-slate-500 pl-5 mt-0.5">
                  <span className="font-semibold text-slate-700">{it.status}</span> · {it.dueDate || it.defaultDueRule}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ROW 5 (4 / 4 / 4): Execution Pipeline + Risk Classification + Workflow Status */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Execution Pipeline</h3>
              <p className="text-[11px] text-slate-500">Stage-to-stage completion conversion</p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#102D78] text-[10px] font-extrabold tabular-nums">
              {stats.total > 0 ? Math.round((stats.comp / stats.total) * 100) : 0}% Done
            </span>
          </div>
          <div className="space-y-3 my-auto">
            {funnelData.map((stage, idx) => {
              const base = funnelData[0]?.value || 1;
              const pct = Math.round((stage.value / base) * 100);
              const barPct = stage.value > 0 ? Math.max(10, pct) : 4;
              const gradients = [
                "from-[#0C1B3A] to-[#102D78]",
                "from-[#102D78] to-[#2457D6]",
                "from-[#2457D6] to-[#3B82F6]",
                "from-[#3B82F6] to-[#60A5FA]",
              ];
              return (
                <div
                  key={stage.name}
                  className="group p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: stage.fill }}
                      />
                      <span className="font-bold text-[#0C1B3A]">{stage.name}</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-black text-[#102D78]">{stage.value}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {pct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${gradients[idx % gradients.length]} transition-all duration-500`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk Classification</h3>
          <p className="text-[11px] text-slate-500 mb-2">Obligation count per statutory risk tier</p>
          <div className="h-52">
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
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Workflow Status</h3>
              <p className="text-[11px] text-slate-500">To Do, In Progress, In Review &amp; Completed</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#102D78] text-[10px] font-extrabold tabular-nums">
              {stats.total} Total
            </span>
          </div>
          <div className="h-44 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDonut}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={68}
                  paddingAngle={3}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {statusDonut.map((e) => (
                    <Cell key={e.name} fill={e.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{stats.total}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Tasks</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            {statusDonut.map((e) => {
              const pct = stats.total > 0 ? Math.round((e.value / stats.total) * 100) : 0;
              return (
                <div
                  key={e.name}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50/80 border border-slate-100 text-[11px]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                    <span className="font-semibold text-slate-700 truncate">{e.name}</span>
                  </div>
                  <span className="font-extrabold text-[#0C1B3A] tabular-nums ml-1">
                    {e.value} <span className="text-[10px] font-semibold text-slate-400">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ROW 6 (BOTTOM — SIMPLER SUMMARY INDICATORS): Gauge + Risk Severity Mix + Completion % Spread */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Compliance Readiness</h3>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] text-[10px] font-bold">
              {stats.pct >= 75 ? "Strong" : stats.pct >= 40 ? "Building" : "Action Needed"}
            </span>
          </div>
          <div className="h-48 relative">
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
            <div className="absolute inset-x-0 bottom-4 text-center">
              <div className="text-2xl font-black text-[#0C1B3A] tabular-nums">{stats.pct}%</div>
              <div className="text-[10px] font-semibold text-slate-500">{stats.comp} of {stats.total} completed</div>
            </div>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk Severity Mix</h3>
            <p className="text-[11px] text-slate-500 mb-1">Exposure distribution across tiers</p>
          </div>
          <div className="h-40 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieRiskData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={64}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {pieRiskData.map((e, i) => (
                    <Cell key={i} fill={e.color || RICH_PALETTE[i % RICH_PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-black text-[#0C1B3A] tabular-nums">
                {pieRiskData.reduce((s, d) => s + d.value, 0)}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Risks</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
            {pieRiskData.map((e, i) => (
              <div
                key={e.name}
                className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-50/80 border border-slate-100 text-[11px]"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: e.color || RICH_PALETTE[i % RICH_PALETTE.length] }}
                  />
                  <span className="font-semibold text-slate-700 truncate">{e.name}</span>
                </div>
                <span className="font-extrabold text-[#0C1B3A] tabular-nums">{e.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Completion % Spread</h3>
            <p className="text-[11px] text-slate-500">Min / Q1 / Median / Q3 / Max across functions</p>
          </div>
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
                className="absolute h-8 w-1.5 bg-emerald-600 rounded-full shadow-xs"
                style={{ left: `${boxStats.median}%` }}
              />
            </div>
            <div className="grid grid-cols-5 text-center text-[10px] font-bold gap-1">
              <div className="p-1.5 rounded-lg bg-slate-50"><div className="text-slate-400 text-[8px]">MIN</div>{boxStats.min}%</div>
              <div className="p-1.5 rounded-lg bg-blue-50/60"><div className="text-slate-500 text-[8px]">Q1</div>{boxStats.q1}%</div>
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-800"><div className="text-emerald-600 text-[8px]">MEDIAN</div>{boxStats.median}%</div>
              <div className="p-1.5 rounded-lg bg-blue-50/60"><div className="text-slate-500 text-[8px]">Q3</div>{boxStats.q3}%</div>
              <div className="p-1.5 rounded-lg bg-slate-50"><div className="text-slate-400 text-[8px]">MAX</div>{boxStats.max}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
