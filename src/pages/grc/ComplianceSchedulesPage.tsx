// src/pages/grc/ComplianceSchedulesPage.tsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceMainTabs } from "@/components/compliance/ComplianceMainTabs";
import { CalendarClock, RefreshCw, ArrowRight, Clock } from "lucide-react";
import { getComplianceGovtCode } from "@/utils/complianceCodes";

export default function ComplianceSchedulesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [frequencyFilter, setFrequencyFilter] = useState("All");

  useEffect(() => {
    document.title = "Compliance Schedules | GOVENICS";
  }, []);

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/compliance/checklist", { credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        setItems(json.checklist.items || []);
      } else {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  const frequencies = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      if (it.frequency) set.add(it.frequency);
    });
    return ["All", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    if (frequencyFilter === "All") return items;
    return items.filter((it) => it.frequency === frequencyFilter);
  }, [items, frequencyFilter]);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadSchedules} />
          <ComplianceMainTabs />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2">
                <CalendarClock className="w-6 h-6 text-[#0C2D9C]" />
                <span>Compliance Schedules</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Statutory filing calendar, reporting frequencies, and internal target deadlines from your ICP checklist.
              </p>
            </div>
            <button
              onClick={loadSchedules}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Schedules</span>
            </button>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {frequencies.map((freq) => (
                <button
                  key={freq}
                  onClick={() => setFrequencyFilter(freq)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    frequencyFilter === freq
                      ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              Loading statutory schedules...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">No compliance schedules available yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate your personalized ICP compliance checklist to populate your statutory filing and renewal schedules.
              </p>
              <Link
                to="/compliance-assessment"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0C2D9C] text-white rounded-xl text-xs font-bold hover:bg-blue-700"
              >
                <span>Go to Compliance Checklist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="p-3.5">Compliance Obligation</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Frequency</th>
                      <th className="p-3.5">Statutory Deadline</th>
                      <th className="p-3.5">Internal Target</th>
                      <th className="p-3.5 text-center w-36">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((item) => (
                      <tr key={item.ruleId} className="hover:bg-slate-50/60">
                        <td className="p-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200 shrink-0">
                              {getComplianceGovtCode(item)}
                            </span>
                            <span className="font-bold text-slate-900">{item.title}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.authority}</div>
                        </td>
                        <td className="p-3.5 text-slate-700 font-medium">{item.category}</td>
                        <td className="p-3.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-[#0C2D9C] font-bold text-[11px]">
                            <Clock className="w-3 h-3" />
                            {item.frequency}
                          </span>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-800">{item.deadline}</td>
                        <td className="p-3.5 text-slate-600">{item.internalDeadline || "—"}</td>
                        <td className="p-3.5 text-center align-middle whitespace-nowrap">
                          <span className={`inline-flex items-center justify-center min-w-[104px] px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${
                            item.status === "Completed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : item.status === "Overdue"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : item.status === "In Progress"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
