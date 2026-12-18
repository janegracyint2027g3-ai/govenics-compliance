// src/pages/grc/CompanyScorecardsPage.tsx
// Executive Company, Function & ISO Standard Scorecards — powered by the unified Interrelated Compliance Engine.

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Award, ArrowUpRight } from "lucide-react";

const TOOLTIP_STYLE = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #CBD5E1",
  borderRadius: "10px",
  color: "#0C1B3A",
  fontSize: "12px",
  boxShadow: "0 8px 24px rgba(12, 27, 58, 0.12)",
};

export default function CompanyScorecardsPage() {
  const { company, summary, industryMode } = useInterrelatedCompliance();

  useEffect(() => {
    document.title = "Company Scorecards | GOVENICS GRC";
  }, []);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="intelligence"
          title="Company & ISO Compliance Scorecards"
          subtitle={`Executive compliance performance scorecard for ${company?.companyName || "your organization"} across all active functions and ISO standards.`}
          badgeText={industryMode === "healthcare" ? "Healthcare Executive Scorecard" : "Enterprise Executive Scorecard"}
          summary={summary}
        />

        {/* 2-Column Analytical Charts: Function Readiness + ISO Standard Readiness */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-[#0C1B3A]">Function-Wise Compliance Readiness (%)</h2>
            <p className="text-[11px] text-slate-500 mb-3">Verified completion rate across active functional domains</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.functionScores} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="score" fill="#2457D6" radius={[0, 6, 6, 0]} name="Readiness %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-extrabold text-[#0C1B3A]">ISO Standard Readiness (%)</h2>
            <p className="text-[11px] text-slate-500 mb-3">Alignment against applicable ISO management standards</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.isoScores} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="standard" type="category" width={115} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="score" fill="#102D78" radius={[0, 6, 6, 0]} name="ISO Readiness %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Function Scorecard Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">Function Scorecard Breakdown</h2>
              <p className="text-[11px] text-slate-500">Directly synchronized with Master Compliance, Calendar &amp; Risk Register</p>
            </div>
            <Link to="/grc/reports" className="inline-flex items-center gap-1 text-xs font-bold text-[#2457D6] hover:underline">
              Export Executive Report <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Compliance Function</th>
                  <th className="py-3 px-3">Applicable</th>
                  <th className="py-3 px-3">Completed</th>
                  <th className="py-3 px-3">Overdue</th>
                  <th className="py-3 px-3">Critical</th>
                  <th className="py-3 px-4">Readiness Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.functionScores.map((fn) => (
                  <tr key={fn.key} className="hover:bg-blue-50/40">
                    <td className="py-3 px-4 font-extrabold text-[#0C1B3A]">{fn.name}</td>
                    <td className="py-3 px-3 font-bold tabular-nums">{fn.total}</td>
                    <td className="py-3 px-3 font-bold text-[#102D78] tabular-nums">{fn.completed}</td>
                    <td className={`py-3 px-3 font-bold tabular-nums ${fn.overdue > 0 ? "text-rose-600" : "text-slate-500"}`}>
                      {fn.overdue}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#0C1B3A] tabular-nums">{fn.critical}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-28 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-[#2457D6]" style={{ width: `${fn.score}%` }} />
                        </div>
                        <span className="font-black text-[#0C1B3A] tabular-nums">{fn.score}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ISO Standard Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {summary.isoScores.map((iso) => (
            <div key={iso.standard} className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-1.5">
              <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#2457D6]">
                <Award className="w-3.5 h-3.5" /> {iso.standard}
              </div>
              <div className="text-2xl font-black text-[#0C1B3A] tabular-nums">{iso.score}%</div>
              <div className="text-[10px] text-slate-500 font-semibold">
                {iso.completed}/{iso.total} verified · {iso.overdue} overdue
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
