// src/components/dashboard/EnterpriseAnalyticsSuite.tsx
// Comprehensive Enterprise GRC Analytics Suite:
// StatCards, Gauge, Bar, Column, Area, Pie, Donut, Treemap, Risk Heatmap, Radar,
// Waterfall, Gantt, Funnel, Timeline, Box Distribution, and Pareto Charts — 100% real data.

import React, { useMemo } from "react";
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

const COLORS = ["#0C1B3A", "#0C2D9C", "#2563EB", "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#64748B"];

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

export const EnterpriseAnalyticsSuite: React.FC<EnterpriseAnalyticsSuiteProps> = ({
  bundle,
  worklistRecords = {},
  isLoading = false,
}) => {
  const { company } = useAuth();

  const evaluated = useMemo(() => {
    return FUNCTION_COMPLIANCE_CATALOGUE.map((tpl) => {
      const ev = evaluateTemplateApplicability(tpl, company, bundle.checklistItems || []);
      const saved = worklistRecords[tpl.templateId] || {};
      const status: WorklistStatus = saved.status || toWorklistStatus(ev.matchedChecklistItem?.status);
      const dueDate = saved.dueDate || ev.matchedChecklistItem?.deadline || "";
      const startDate = saved.startDate || (saved.updatedAt ? saved.updatedAt.slice(0, 10) : "");
      const days = parseDueDays(dueDate);
      const overdue = status !== "Completed" && (ev.matchedChecklistItem?.status === "Overdue" || (days !== null && days < 0));
      return { ...ev, status, dueDate, startDate, days, overdue };
    }).filter((e) => e.applicable);
  }, [company, bundle.checklistItems, worklistRecords]);

  const stats = useMemo(() => {
    const total = evaluated.length;
    const toDo = evaluated.filter((e) => e.status === "To Do").length;
    const inProg = evaluated.filter((e) => e.status === "In Progress").length;
    const inRev = evaluated.filter((e) => e.status === "In Review").length;
    const comp = evaluated.filter((e) => e.status === "Completed").length;
    const over = evaluated.filter((e) => e.overdue).length;
    const pct = total > 0 ? Math.round((comp / total) * 100) : 0;
    const openCapas = (bundle.capas || []).filter((c) => c.status !== "Closed" && c.status !== "Completed").length;
    return { total, toDo, inProg, inRev, comp, over, pct, openCapas };
  }, [evaluated, bundle.capas]);

  // Function aggregation
  const byFunction = useMemo(() => {
    return FUNCTION_CATEGORIES.map((fn) => {
      const rows = evaluated.filter((e) => e.functionKey === fn.key);
      const comp = rows.filter((r) => r.status === "Completed").length;
      const open = rows.length - comp;
      const pct = rows.length > 0 ? Math.round((comp / rows.length) * 100) : 0;
      return {
        key: fn.key,
        name: fn.shortName,
        total: rows.length,
        completed: comp,
        open,
        pct,
      };
    }).filter((f) => f.total > 0);
  }, [evaluated]);

  // Donut: Status
  const statusDonut = useMemo(
    () =>
      [
        { name: "To Do", value: stats.toDo, color: "#94A3B8" },
        { name: "In Progress", value: stats.inProg, color: "#2563EB" },
        { name: "In Review", value: stats.inRev, color: "#F59E0B" },
        { name: "Completed", value: stats.comp, color: "#10B981" },
      ].filter((d) => d.value > 0),
    [stats]
  );

  // Column & Pie: Risk / Priority
  const riskColumn = useMemo(
    () =>
      ["Critical", "High", "Medium", "Low"]
        .map((lvl) => ({
          level: lvl,
          count: evaluated.filter((e) => e.riskClassification === lvl).length,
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
        }))
        .filter((d) => d.value > 0);
    }
    return riskColumn.map((r) => ({ name: r.level, value: r.count }));
  }, [bundle.risks, riskColumn]);

  // Treemap
  const treemapData = useMemo(
    () => byFunction.map((f, idx) => ({ name: f.name, size: f.total, fill: COLORS[idx % COLORS.length] })),
    [byFunction]
  );

  // Radar
  const radarData = useMemo(
    () => byFunction.slice(0, 8).map((f) => ({ subject: f.name.slice(0, 12), score: f.pct, total: f.total })),
    [byFunction]
  );

  // Waterfall
  const waterfallData = useMemo(
    () => [
      { step: "Applicable", base: 0, value: stats.total },
      { step: "To Do", base: stats.total - stats.toDo, value: stats.toDo },
      { step: "In Prog", base: stats.comp + stats.inRev, value: stats.inProg },
      { step: "In Review", base: stats.comp, value: stats.inRev },
      { step: "Completed", base: 0, value: stats.comp },
    ],
    [stats]
  );

  // Funnel
  const funnelData = useMemo(
    () => [
      { name: "Applicable", value: stats.total, fill: "#0C1B3A" },
      { name: "Active (Prog+)", value: stats.inProg + stats.inRev + stats.comp, fill: "#0C2D9C" },
      { name: "Reviewed+", value: stats.inRev + stats.comp, fill: "#2563EB" },
      { name: "Completed", value: stats.comp, fill: "#10B981" },
    ],
    [stats]
  );

  // Pareto (Top Functions by Open Obligations + Cumulative %)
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

  // Box Plot Stats (Distribution of Completion % across Functions)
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

  // 5x5 Risk Heatmap
  const heatmapCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (bundle.risks || []).forEach((r) => {
      const l = Math.min(5, Math.max(1, Number(r.likelihood) || 3));
      const i = Math.min(5, Math.max(1, Number(r.impact) || 3));
      counts[`${l}-${i}`] = (counts[`${l}-${i}`] || 0) + 1;
    });
    return counts;
  }, [bundle.risks]);

  // Gantt & Timeline items
  const timelineItems = useMemo(() => evaluated.slice(0, 8), [evaluated]);

  return (
    <div className="space-y-6 text-left">
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2563EB]">
            Enterprise GRC Analytics Suite · 100% Live Records
          </div>
          <h2 className="text-lg font-black text-[#0C1B3A] font-heading">
            Comprehensive Compliance &amp; Risk Visualisations
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          Evaluated across {evaluated.length} applicable obligations
        </span>
      </div>

      {/* StatCards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: "Applicable", val: stats.total, cls: "text-[#0C1B3A]" },
          { label: "To Do", val: stats.toDo, cls: "text-slate-700" },
          { label: "In Progress", val: stats.inProg, cls: "text-[#2563EB]" },
          { label: "In Review", val: stats.inRev, cls: "text-amber-700" },
          { label: "Completed", val: stats.comp, cls: "text-emerald-700" },
          { label: "Overdue", val: stats.over, cls: "text-rose-700" },
          { label: "Readiness %", val: `${stats.pct}%`, cls: "text-[#0C2D9C]" },
          { label: "Open CAPAs", val: stats.openCapas, cls: "text-indigo-700" },
        ].map((c) => (
          <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
            <div className="text-[10px] font-bold uppercase text-slate-500">{c.label}</div>
            <div className={`text-xl font-black tabular-nums mt-1 ${c.cls}`}>
              {isLoading ? "—" : c.val}
            </div>
          </div>
        ))}
      </div>

      {/* Row 1: Gauge + Donut + Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Gauge Chart · Compliance Readiness</h3>
          <div className="h-52 relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="70%"
                innerRadius="65%"
                outerRadius="100%"
                startAngle={180}
                endAngle={0}
                data={[{ name: "Readiness", value: stats.pct, fill: "#2563EB" }]}
              >
                <RadialBar background dataKey="value" cornerRadius={8} />
                <Tooltip />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-x-0 bottom-6 text-center">
              <div className="text-2xl font-black text-[#0C1B3A]">{stats.pct}%</div>
              <div className="text-[11px] text-slate-500">{stats.comp} of {stats.total} completed</div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Donut Chart · Workflow Status</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusDonut} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} label>
                  {statusDonut.map((e) => (
                    <Cell key={e.name} fill={e.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Pie Chart · Risk Severity Mix</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieRiskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label>
                  {pieRiskData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Bar + Column + Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Bar Chart · Obligations by Function</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byFunction.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 9 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#0C2D9C" radius={[0, 4, 4, 0]} name="Applicable" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Column Chart · Risk Classification</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskColumn}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} name="Obligations" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Area Chart · Function Workload Curve</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={byFunction.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="total" stroke="#0C1B3A" fill="#0C2D9C" fillOpacity={0.18} name="Total" />
                <Area type="monotone" dataKey="completed" stroke="#10B981" fill="#10B981" fillOpacity={0.25} name="Completed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Treemap + Radar + Risk Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Treemap · Function Density</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap data={treemapData} dataKey="size" stroke="#fff" fill="#2563EB">
                <Tooltip />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Radar Chart · Function Readiness %</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#CBD5E1" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 9 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 8 }} />
                <Tooltip />
                <Radar name="Completion %" dataKey="score" stroke="#0C2D9C" fill="#2563EB" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Risk Heatmap Matrix</h3>
          <p className="text-[11px] text-slate-500">Likelihood × Impact ({(bundle.risks || []).length} recorded risks)</p>
          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {[5, 4, 3, 2, 1].map((l) =>
              [1, 2, 3, 4, 5].map((i) => {
                const count = heatmapCounts[`${l}-${i}`] || 0;
                const score = l * i;
                const cls =
                  score >= 16
                    ? "bg-rose-100 border-rose-300 text-rose-800"
                    : score >= 10
                    ? "bg-amber-100 border-amber-300 text-amber-800"
                    : score >= 5
                    ? "bg-blue-50 border-blue-200 text-[#0C2D9C]"
                    : "bg-emerald-50 border-emerald-200 text-emerald-800";
                return (
                  <div key={`${l}-${i}`} className={`h-8 rounded-lg border flex items-center justify-center text-xs font-bold ${cls}`}>
                    {count > 0 ? count : "·"}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Waterfall + Funnel + Pareto */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Waterfall Chart · Net Progression</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="base" stackId="w" fill="transparent" />
                <Bar dataKey="value" stackId="w" fill="#2563EB" radius={[4, 4, 0, 0]} name="Obligations" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Funnel Chart · Execution Pipeline</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip />
                <Funnel dataKey="value" data={funnelData} isAnimationActive={false}>
                  <LabelList position="right" fill="#0C1B3A" stroke="none" dataKey="name" />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-2">Pareto Chart · Open Workload (80/20)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={paretoData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="open" fill="#0C2D9C" radius={[4, 4, 0, 0]} name="Open Items" />
                <Line yAxisId="right" type="monotone" dataKey="cumPct" stroke="#EF4444" strokeWidth={2} name="Cum %" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 5: Box Distribution + Gantt Chart + Statutory Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Box Plot Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Box Plot · Completion % Spread</h3>
          {boxStats ? (
            <div className="space-y-4 pt-2">
              <div className="relative h-10 bg-slate-100 rounded-lg border border-slate-200 flex items-center px-2">
                <div
                  className="absolute h-1 bg-slate-400"
                  style={{ left: `${boxStats.min}%`, width: `${Math.max(2, boxStats.max - boxStats.min)}%` }}
                />
                <div
                  className="absolute h-6 bg-[#2563EB]/30 border-2 border-[#0C2D9C] rounded"
                  style={{ left: `${boxStats.q1}%`, width: `${Math.max(4, boxStats.q3 - boxStats.q1)}%` }}
                />
                <div
                  className="absolute h-7 w-1 bg-emerald-600 rounded"
                  style={{ left: `${boxStats.median}%` }}
                />
              </div>
              <div className="grid grid-cols-5 text-center text-[11px] font-bold">
                <div><div className="text-slate-400 text-[9px]">MIN</div>{boxStats.min}%</div>
                <div><div className="text-slate-400 text-[9px]">Q1</div>{boxStats.q1}%</div>
                <div><div className="text-emerald-700 text-[9px]">MEDIAN</div>{boxStats.median}%</div>
                <div><div className="text-slate-400 text-[9px]">Q3</div>{boxStats.q3}%</div>
                <div><div className="text-slate-400 text-[9px]">MAX</div>{boxStats.max}%</div>
              </div>
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-xs text-slate-400">No distribution data.</div>
          )}
        </div>

        {/* Gantt Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Gantt Chart · Active Schedules</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {timelineItems.map((it) => {
              const barW = it.status === "Completed" ? "100%" : it.status === "In Review" ? "75%" : it.status === "In Progress" ? "45%" : "18%";
              const barColor = it.status === "Completed" ? "bg-emerald-500" : it.overdue ? "bg-rose-500" : it.status === "In Review" ? "bg-amber-500" : "bg-[#2563EB]";
              return (
                <div key={it.templateId} className="space-y-0.5 text-[11px]">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span className="truncate max-w-[170px]">{it.complianceName}</span>
                    <span className="text-[10px] text-slate-400">{it.dueDate || it.defaultDueRule}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: barW }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Timeline · Statutory Milestones</h3>
          <div className="relative pl-4 border-l-2 border-blue-200 space-y-2.5 max-h-48 overflow-y-auto">
            {timelineItems.map((it) => (
              <div key={it.templateId} className="relative text-[11px]">
                <span className={`w-2.5 h-2.5 rounded-full absolute -left-[21px] top-1 ${it.status === "Completed" ? "bg-emerald-500" : it.overdue ? "bg-rose-500" : "bg-[#2563EB]"}`} />
                <div className="font-bold text-[#0C1B3A] truncate">{it.complianceName}</div>
                <div className="text-[10px] text-slate-500">{it.status} · {it.dueDate || it.defaultDueRule}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
