// src/pages/grc/ComplianceSchedulesPage.tsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceMainTabs } from "@/components/compliance/ComplianceMainTabs";
import { CalendarClock, RefreshCw, ArrowRight, Clock, BellRing } from "lucide-react";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  INDIA_FY2627_MONTHLY,
  INDIA_FY2627_QUARTERLY,
  INDIA_FY2627_ANNUAL,
  INDIA_EVENT_BASED,
  PRIORITY_TIER_META,
} from "@/data/indiaGrcCalendarData";

export default function ComplianceSchedulesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [frequencyFilter, setFrequencyFilter] = useState("All");
  const [calendarTab, setCalendarTab] = useState<"icp" | "monthly" | "quarterly" | "annual" | "event">("icp");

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

          {/* Automated Reminder & Quarterly Horizon Scan Banner (Part C) */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <BellRing className="w-4 h-4 text-[#0C2D9C] mt-0.5 shrink-0" />
              <div>
                <span className="font-extrabold text-[#0C1B3A]">
                  Automated Reminder Cadence: T-30 · T-7 · T-1 Days
                </span>
                <p className="text-slate-600 mt-0.5">
                  Escalates to Functional Head on overdue. Reconciled against quarterly regulatory horizon scan (DPDP rules, EPR targets, state labour codes).
                </p>
              </div>
            </div>
            <Link
              to="/grc/regulatory-monitoring"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-[11px] font-bold text-[#0C2D9C] hover:bg-blue-100/60 shrink-0"
            >
              <span>Horizon Scan</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Part B India FY 2026-27 Compliance Calendar Switcher */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex flex-wrap gap-1 shadow-2xs">
            {[
              { id: "icp" as const, label: "My ICP Schedules" },
              { id: "monthly" as const, label: "FY 2026-27 Monthly" },
              { id: "quarterly" as const, label: "FY 2026-27 Quarterly (Q1–Q4)" },
              { id: "annual" as const, label: "FY 2026-27 Annual" },
              { id: "event" as const, label: "Event-Based Triggers" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setCalendarTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  calendarTab === t.id
                    ? "bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#0C2D9C] hover:bg-blue-50/70"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {calendarTab === "monthly" && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3 font-bold">Compliance</th>
                    <th className="p-3 font-bold">Form / Activity</th>
                    <th className="p-3 font-bold">Due Date</th>
                    <th className="p-3 font-bold">Typical Owner</th>
                    <th className="p-3 font-bold">Priority Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INDIA_FY2627_MONTHLY.map((r) => (
                    <tr key={r.compliance} className="hover:bg-slate-50/60">
                      <td className="p-3 font-bold text-[#0C1B3A]">{r.compliance}</td>
                      <td className="p-3 text-slate-700">{r.formActivity}</td>
                      <td className="p-3 font-semibold text-[#0C2D9C]">{r.dueDate}</td>
                      <td className="p-3 text-slate-600">{r.owner}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${PRIORITY_TIER_META[r.priorityTier].badgeCls}`}>
                          {r.priorityTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {calendarTab === "quarterly" && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 font-bold">Compliance</th>
                      <th className="p-3 font-bold">Form / Activity</th>
                      <th className="p-3 font-bold">Q1</th>
                      <th className="p-3 font-bold">Q2</th>
                      <th className="p-3 font-bold">Q3</th>
                      <th className="p-3 font-bold">Q4</th>
                      <th className="p-3 font-bold">Tier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {INDIA_FY2627_QUARTERLY.map((r) => (
                      <tr key={r.compliance} className="hover:bg-slate-50/60">
                        <td className="p-3 font-bold text-[#0C1B3A]">{r.compliance}</td>
                        <td className="p-3 text-slate-700">{r.formActivity}</td>
                        <td className="p-3 font-semibold text-[#0C2D9C]">{r.q1}</td>
                        <td className="p-3 font-semibold text-[#0C2D9C]">{r.q2}</td>
                        <td className="p-3 font-semibold text-[#0C2D9C]">{r.q3}</td>
                        <td className="p-3 font-semibold text-[#0C2D9C]">{r.q4}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${PRIORITY_TIER_META[r.priorityTier].badgeCls}`}>
                            {r.priorityTier}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {calendarTab === "annual" && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3 font-bold">Compliance</th>
                    <th className="p-3 font-bold">Form / Activity</th>
                    <th className="p-3 font-bold">Due Date</th>
                    <th className="p-3 font-bold">Owner</th>
                    <th className="p-3 font-bold">Priority Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INDIA_FY2627_ANNUAL.map((r) => (
                    <tr key={r.compliance} className="hover:bg-slate-50/60">
                      <td className="p-3 font-bold text-[#0C1B3A]">{r.compliance}</td>
                      <td className="p-3 text-slate-700">{r.formActivity}</td>
                      <td className="p-3 font-semibold text-[#0C2D9C]">{r.dueDate}</td>
                      <td className="p-3 text-slate-600">{r.owner}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${PRIORITY_TIER_META[r.priorityTier].badgeCls}`}>
                          {r.priorityTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {calendarTab === "event" && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3 font-bold">Compliance</th>
                    <th className="p-3 font-bold">Trigger Event</th>
                    <th className="p-3 font-bold">Statutory Window</th>
                    <th className="p-3 font-bold">Priority Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {INDIA_EVENT_BASED.map((r) => (
                    <tr key={r.compliance} className="hover:bg-slate-50/60">
                      <td className="p-3 font-bold text-[#0C1B3A]">{r.compliance}</td>
                      <td className="p-3 text-slate-700">{r.trigger}</td>
                      <td className="p-3 font-bold text-rose-700">{r.statutoryWindow}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${PRIORITY_TIER_META[r.priorityTier].badgeCls}`}>
                          {r.priorityTier}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {calendarTab === "icp" && (loading ? (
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
          ))}
        </div>
      </div>
    </Layout>
  );
}
