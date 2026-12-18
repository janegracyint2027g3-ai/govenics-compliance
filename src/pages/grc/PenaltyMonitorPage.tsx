// src/pages/grc/PenaltyMonitorPage.tsx
// Interrelated Statutory Penalty Monitor — tracks overdue & critical penalty-bearing obligations
// directly linked to Compliance Calendar, Notices, Risk Register & CAPA.

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  AlertOctagon,
  Clock,
  ShieldAlert,
  Wrench,
  Search,
  Award,
  CheckCircle2,
  BellRing,
} from "lucide-react";

export default function PenaltyMonitorPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode } = useInterrelatedCompliance();

  const [tab, setTab] = useState<"overdue" | "exposure" | "mitigated">("overdue");
  const [searchQuery, setSearchQuery] = useState(focusObligationId);

  useEffect(() => {
    document.title = "Penalty Monitor | GOVENICS GRC";
  }, []);

  const { overdueList, exposureList, mitigatedList } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const match = (o: (typeof obligations)[number]) =>
      !q ||
      `${o.id} ${o.complianceName} ${o.actAndRule} ${o.authority} ${o.penaltyForDelay} ${o.isoStandard}`
        .toLowerCase()
        .includes(q);

    return {
      overdueList: obligations.filter((o) => o.overdue && match(o)),
      exposureList: obligations.filter(
        (o) => !o.overdue && o.status !== "Completed" && (o.criticality === "Critical" || o.criticality === "High") && match(o)
      ),
      mitigatedList: obligations.filter((o) => o.status === "Completed" && match(o)),
    };
  }, [obligations, searchQuery]);

  const activeList = tab === "overdue" ? overdueList : tab === "exposure" ? exposureList : mitigatedList;

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="monitoring"
          title="Statutory Penalty & Non-Compliance Monitor"
          subtitle="Real-time statutory penalty clauses, interest/prosecution exposure, and overdue escalations synchronized with Compliance Calendar and CAPA."
          badgeText={industryMode === "healthcare" ? "Healthcare Penalty Watch" : "Industrial Penalty Watch"}
          summary={summary}
        />

        {/* Exposure Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setTab("overdue")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all ${
              tab === "overdue" ? "border-rose-500 ring-2 ring-rose-500/15" : "border-slate-200 hover:border-rose-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-rose-600">Immediate Penalty Exposure</span>
              <AlertOctagon className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-3xl font-black text-[#0C1B3A] mt-1 tabular-nums">{overdueList.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Overdue obligations past statutory due date</div>
          </button>

          <button
            type="button"
            onClick={() => setTab("exposure")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all ${
              tab === "exposure" ? "border-[#2457D6] ring-2 ring-[#2457D6]/15" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#102D78]">High / Critical Watchlist</span>
              <ShieldAlert className="w-4 h-4 text-[#2457D6]" />
            </div>
            <div className="text-3xl font-black text-[#0C1B3A] mt-1 tabular-nums">{exposureList.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Open high-penalty obligations approaching deadline</div>
          </button>

          <button
            type="button"
            onClick={() => setTab("mitigated")}
            className={`text-left p-4 rounded-2xl border bg-white shadow-2xs transition-all ${
              tab === "mitigated" ? "border-[#102D78] ring-2 ring-[#102D78]/15" : "border-slate-200 hover:border-[#2457D6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-[#2457D6]">Penalty Risk Mitigated</span>
              <CheckCircle2 className="w-4 h-4 text-[#102D78]" />
            </div>
            <div className="text-3xl font-black text-[#0C1B3A] mt-1 tabular-nums">{mitigatedList.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Completed filings with verified compliance status</div>
          </button>
        </div>

        {/* Search & Penalty Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Statutory Penalty Register ({activeList.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Verified statutory penalty/prosecution provisions mapped to each obligation
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search obligation, Act, penalty..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-[#2457D6]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Obligation &amp; Governing Act</th>
                  <th className="py-3 px-3">Due Date &amp; Frequency</th>
                  <th className="py-3 px-3">Criticality &amp; ISO</th>
                  <th className="py-3 px-3">Statutory Penalty / Consequence</th>
                  <th className="py-3 px-4 text-right">Interrelated Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500 font-semibold">
                      No obligations in this penalty view.
                    </td>
                  </tr>
                ) : (
                  activeList.map((o) => (
                    <tr
                      key={o.id}
                      className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                    >
                      <td className="py-3 px-4 max-w-[260px]">
                        <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                          {o.id}
                        </span>
                        <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className={`font-mono font-extrabold ${o.overdue ? "text-rose-700" : "text-[#0C1B3A]"}`}>
                          {o.dueDate}
                        </div>
                        <div className="text-[10px] text-slate-500">{o.frequency}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#0C1B3A] text-white text-[10px] font-extrabold mr-1">
                          {o.criticality}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                          <Award className="w-2.5 h-2.5" /> {o.isoStandard}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-[300px] text-slate-700 leading-relaxed">
                        {o.penaltyForDelay}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
