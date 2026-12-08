// src/components/dashboard/ComplianceAnalyticsSection.tsx
import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { BarChart3 } from "lucide-react";
import type { DashboardDataBundle } from "./types";

type TimeRange = "7d" | "30d" | "3m" | "6m" | "12m";

const TIME_RANGES: { id: TimeRange; label: string; days: number }[] = [
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "3m", label: "Last 3 months", days: 90 },
  { id: "6m", label: "Last 6 months", days: 180 },
  { id: "12m", label: "Last 12 months", days: 365 },
];

const STATUS_COLORS: Record<string, string> = {
  Completed: "#059669",
  "In Progress": "#2563EB",
  "Under Review": "#0C2D9C",
  Overdue: "#DC2626",
  "Not Started": "#94A3B8",
  "Not Applicable": "#CBD5E1",
};

interface ComplianceAnalyticsSectionProps {
  data: DashboardDataBundle;
}

export const ComplianceAnalyticsSection: React.FC<ComplianceAnalyticsSectionProps> = ({ data }) => {
  const [range, setRange] = useState<TimeRange>("30d");

  const items = data.checklistItems;
  const stats = data.stats;

  const filteredByRange = useMemo(() => {
    const selected = TIME_RANGES.find((r) => r.id === range) || TIME_RANGES[1];
    const cutoff = Date.now() - selected.days * 24 * 60 * 60 * 1000;
    return items.filter((it) => {
      const ts = it.updatedAt || data.checklistSummary?.generatedAt;
      if (!ts) return true;
      const ms = new Date(ts).getTime();
      return Number.isNaN(ms) || ms >= cutoff;
    });
  }, [items, range, data.checklistSummary?.generatedAt]);

  // 1. Status Distribution
  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredByRange.forEach((it) => {
      const st = it.status || "Not Started";
      counts[st] = (counts[st] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredByRange]);

  // 2. Domain-wise Performance
  const domainData = useMemo(() => {
    const map: Record<string, { total: number; score: number }> = {};
    filteredByRange.forEach((it) => {
      if (it.status === "Not Applicable") return;
      const cat = it.category || "General";
      if (!map[cat]) map[cat] = { total: 0, score: 0 };
      map[cat].total++;
      if (it.status === "Completed") map[cat].score += 1;
      else if (it.status === "In Progress") map[cat].score += 0.5;
      else if (it.status === "Under Review") map[cat].score += 0.75;
    });
    return Object.entries(map).map(([name, v]) => ({
      name: name.length > 20 ? name.slice(0, 18) + "…" : name,
      score: v.total > 0 ? Math.round((v.score / v.total) * 100) : 0,
    }));
  }, [filteredByRange]);

  // 3. Department-wise Performance (from stats or categories)
  const deptData = useMemo(() => {
    if (stats?.departmentScores?.length > 0) {
      return stats.departmentScores.map((d: any) => ({
        name: d.department.length > 18 ? d.department.slice(0, 16) + "…" : d.department,
        score: d.complianceRate,
      }));
    }
    return domainData;
  }, [stats, domainData]);

  // 4. Compliance Performance Trend & Monthly Completion (grounded in updatedAt/generatedAt)
  const trendData = useMemo(() => {
    if (filteredByRange.length === 0) return [];
    const byMonth: Record<string, { label: string; completed: number; active: number }> = {};
    filteredByRange.forEach((it) => {
      const dt = new Date(it.updatedAt || data.checklistSummary?.generatedAt || Date.now());
      const label = dt.toLocaleString("en-US", { month: "short", year: "2-digit" });
      if (!byMonth[label]) byMonth[label] = { label, completed: 0, active: 0 };
      byMonth[label].active++;
      if (it.status === "Completed") byMonth[label].completed++;
    });
    return Object.values(byMonth).map((m) => ({
      month: m.label,
      completionRate: m.active > 0 ? Math.round((m.completed / m.active) * 100) : 0,
      completedCount: m.completed,
    }));
  }, [filteredByRange, data.checklistSummary?.generatedAt]);

  // 5. Risk Exposure Breakdown
  const riskData = useMemo(() => {
    if (data.risks.length > 0) {
      const counts: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
      data.risks.forEach((r) => {
        const lvl = r.riskLevel || "Medium";
        counts[lvl] = (counts[lvl] || 0) + 1;
      });
      return Object.entries(counts).map(([level, count]) => ({ level, count }));
    }
    if (filteredByRange.length === 0) return [];
    const counts: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    filteredByRange.forEach((i) => {
      if (i.status === "Completed" || i.status === "Not Applicable") return;
      const p = i.priority || "Medium";
      counts[p] = (counts[p] || 0) + 1;
    });
    return Object.entries(counts).map(([level, count]) => ({ level, count }));
  }, [data.risks, filteredByRange]);

  // 6. Upcoming Deadline Distribution
  const deadlineDist = useMemo(() => {
    if (filteredByRange.length === 0) return [];
    const buckets: Record<string, number> = {
      Monthly: 0,
      Quarterly: 0,
      "Half-Yearly": 0,
      Annual: 0,
      "Ongoing / Event": 0,
    };
    filteredByRange.forEach((i) => {
      const f = (i.frequency || "").toLowerCase();
      if (f.includes("month")) buckets["Monthly"]++;
      else if (f.includes("quarter")) buckets["Quarterly"]++;
      else if (f.includes("half")) buckets["Half-Yearly"]++;
      else if (f.includes("annual")) buckets["Annual"]++;
      else buckets["Ongoing / Event"]++;
    });
    return Object.entries(buckets).map(([cadence, count]) => ({ cadence, count }));
  }, [filteredByRange]);

  // 7. Audit Findings Analysis
  const auditFindingsData = useMemo(() => {
    if (data.audits.length === 0) return [];
    return data.audits.map((a) => ({
      name: (a.auditTitle || a.title || a.auditId || "Audit").slice(0, 18),
      findings: Number(a.findingsCount) || 0,
    }));
  }, [data.audits]);

  const EmptyChart = ({ msg }: { msg: string }) => (
    <div className="h-48 flex items-center justify-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-xs text-slate-500 px-4 text-center">
      {msg}
    </div>
  );

  return (
    <div className="space-y-4 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-[#0C1B3A] font-heading flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
            <span>Compliance Analytics</span>
          </h2>
          <p className="text-xs text-slate-500">
            Interactive compliance performance, domain maturity, risk, and deadline distributions
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {TIME_RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                range === r.id
                  ? "bg-[#0C2D9C] text-white"
                  : "text-slate-600 hover:bg-blue-50 hover:text-[#0C2D9C]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Compliance Performance Trend */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Compliance Performance Trend
          </h3>
          {trendData.length === 0 ? (
            <EmptyChart msg="No compliance activity recorded in this timeframe." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="completionRate" stroke="#2563EB" fill="#DBEAFE" name="Completion %" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Compliance Status Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Compliance Status Distribution
          </h3>
          {statusData.length === 0 ? (
            <EmptyChart msg="Generate your compliance checklist to view status distribution." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "#2563EB"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3. Domain-wise Compliance Performance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Domain-wise Compliance Performance (%)
          </h3>
          {domainData.length === 0 ? (
            <EmptyChart msg="No domain performance records available yet." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={domainData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#0C2D9C" radius={[6, 6, 0, 0]} name="Maturity %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4. Monthly Compliance Completion */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Monthly Compliance Completion
          </h3>
          {trendData.length === 0 ? (
            <EmptyChart msg="No monthly completion records yet." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="completedCount" fill="#2563EB" radius={[6, 6, 0, 0]} name="Completed Items" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 5. Risk Exposure Trend */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Risk Exposure Breakdown
          </h3>
          {riskData.length === 0 ? (
            <EmptyChart msg="No open risk exposure records available." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0C1B3A" radius={[6, 6, 0, 0]} name="Open Items" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 6. Department-wise Compliance Performance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Department-wise Compliance Performance (%)
          </h3>
          {deptData.length === 0 ? (
            <EmptyChart msg="No department scorecards available yet." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#1D4ED8" radius={[6, 6, 0, 0]} name="Compliance %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 7. Upcoming Deadline Distribution */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Upcoming Deadline Distribution
          </h3>
          {deadlineDist.length === 0 ? (
            <EmptyChart msg="Generate obligations to view statutory deadline cadence." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deadlineDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="cadence" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} name="Obligations" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 8. Audit Findings Analysis */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 mb-3">
            Audit Findings Analysis
          </h3>
          {auditFindingsData.length === 0 ? (
            <EmptyChart msg="No audit programmes recorded yet." />
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={auditFindingsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="findings" fill="#DC2626" radius={[6, 6, 0, 0]} name="Findings" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
