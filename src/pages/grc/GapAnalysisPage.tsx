// src/pages/grc/GapAnalysisPage.tsx
// Interrelated Compliance Gap Analysis — identifies overdue, pending & evidence-missing statutory gaps
// with direct links to Compliance Calendar, Risk Register, CAPA & Certifications Vault.

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  Clock,
  ShieldAlert,
  Wrench,
  FolderLock,
  Search,
  Award,
  CheckCircle2,
} from "lucide-react";

export default function GapAnalysisPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode, updateObligationStatus } = useInterrelatedCompliance();

  const [gapFilter, setGapFilter] = useState<"all" | "overdue" | "evidence" | "closed">("all");
  const [searchQuery, setSearchQuery] = useState(focusObligationId);

  useEffect(() => {
    document.title = "Gap Analysis | GOVENICS GRC";
  }, []);

  const gapRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations
      .filter((o) => {
        if (gapFilter === "overdue" && !o.overdue) return false;
        if (gapFilter === "evidence" && o.evidenceStatus === "Verified") return false;
        if (gapFilter === "closed" && o.status !== "Completed") return false;
        if (gapFilter === "all" && o.status === "Completed") return false;
        if (q) {
          const hay = `${o.id} ${o.complianceName} ${o.actAndRule} ${o.isoStandard} ${o.owner} ${o.department}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.riskScore - a.riskScore);
  }, [obligations, gapFilter, searchQuery]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="risk-vault"
          title="Statutory Compliance Gap Analysis"
          subtitle="Pinpoints overdue filings, unverified evidence mandates, and control gaps — linked directly to Compliance Calendar, Risk Register, CAPA, and Certifications Vault."
          badgeText={industryMode === "healthcare" ? "Healthcare Gap Analysis" : "Enterprise Gap Analysis"}
          summary={summary}
        />

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "all" as const, label: `Open Control Gaps (${obligations.filter((o) => o.status !== "Completed").length})` },
              { id: "overdue" as const, label: `Overdue Breaches (${summary.overdue})` },
              { id: "evidence" as const, label: `Missing Evidence (${obligations.filter((o) => o.evidenceStatus !== "Verified").length})` },
              { id: "closed" as const, label: `Closed / Verified (${summary.completed})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setGapFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                  gapFilter === t.id
                    ? "bg-[#102D78] text-white border-[#102D78]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gap, Act, ISO standard..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#2457D6]"
            />
          </div>
        </div>

        {/* Gap Register Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Obligation &amp; Gap Type</th>
                  <th className="py-3 px-3">ISO &amp; Criticality</th>
                  <th className="py-3 px-3">Evidence Status</th>
                  <th className="py-3 px-3">Target Due</th>
                  <th className="py-3 px-4 text-right">Remediation &amp; Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gapRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500 font-semibold">
                      No gaps found in this view.
                    </td>
                  </tr>
                ) : (
                  gapRows.map((o) => (
                    <tr
                      key={o.id}
                      className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                    >
                      <td className="py-3 px-4 max-w-[290px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                            {o.statutoryCode}
                          </span>
                          <span className={`text-[10px] font-extrabold ${o.overdue ? "text-rose-600" : "text-slate-500"}`}>
                            {o.overdue ? "Statutory Deadline Breach" : o.status === "Completed" ? "Closed" : "Pending Execution / Evidence"}
                          </span>
                        </div>
                        <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#0C1B3A] text-white text-[10px] font-extrabold mr-1">
                          {o.criticality}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                          <Award className="w-2.5 h-2.5" /> {o.isoStandard}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-[210px]">
                        <div className="font-bold text-[#102D78]">{o.evidenceStatus}</div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">{o.evidenceRequirement}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-[#0C1B3A]">
                        {o.dueDate}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {o.status !== "Completed" && (
                            <button
                              type="button"
                              onClick={() => updateObligationStatus(o.id, "Completed")}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#102D78] hover:bg-[#2457D6] text-white text-[10px] font-extrabold"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Close Gap
                            </button>
                          )}
                          <Link
                            to={`/grc/schedules?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <Clock className="w-3 h-3" /> Calendar
                          </Link>
                          <Link
                            to={`/grc/remediation?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <Wrench className="w-3 h-3" /> CAPA
                          </Link>
                          <Link
                            to={`/grc/evidence?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <FolderLock className="w-3 h-3" /> Vault
                          </Link>
                          <Link
                            to={`/grc/risk-register?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <ShieldAlert className="w-3 h-3" /> Risk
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
