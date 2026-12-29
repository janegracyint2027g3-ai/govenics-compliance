// src/pages/grc/RemediationCapaPage.tsx
// Interrelated Remediation & CAPA Tracker — directly linked to Compliance Calendar, Gap Analysis, Risk Register & Vault.

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  Clock,
  ShieldAlert,
  FolderLock,
  Search,
  Award,
  CheckCircle2,
  GitCompare,
} from "lucide-react";

export default function RemediationCapaPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode, updateObligationStatus } = useInterrelatedCompliance();

  const [capaFilter, setCapaFilter] = useState<"all" | "Open" | "In Progress" | "Closed">("all");
  const [searchQuery, setSearchQuery] = useState(focusObligationId);

  useEffect(() => {
    document.title = "Remediation & CAPA | GOVENICS GRC";
  }, []);

  const capaRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations
      .filter((o) => {
        if (o.capaStatus === "Not Required" && focusObligationId !== o.id) return false;
        if (capaFilter !== "all" && o.capaStatus !== capaFilter) return false;
        if (q) {
          const hay = `${o.id} ${o.complianceName} ${o.actAndRule} ${o.capaGuidance} ${o.isoStandard} ${o.owner}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.riskScore - a.riskScore);
  }, [obligations, capaFilter, searchQuery, focusObligationId]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="risk-vault"
          title="Remediation & CAPA Management"
          subtitle="Corrective and Preventive Actions automatically linked to overdue statutory obligations, control gaps, risk register items, and Certifications Vault evidence."
          badgeText={industryMode === "healthcare" ? "Healthcare CAPA Tracker" : "Enterprise CAPA Tracker"}
          summary={summary}
        />

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(["all", "Open", "In Progress", "Closed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCapaFilter(st)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                  capaFilter === st
                    ? "bg-[#102D78] text-white border-[#102D78]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6]"
                }`}
              >
                {st === "all" ? "All CAPAs" : st}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search CAPA, obligation, Act, ISO..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#2457D6]"
            />
          </div>
        </div>

        {/* CAPA Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Obligation &amp; Root Cause</th>
                  <th className="py-3 px-3">Corrective / Preventive Action</th>
                  <th className="py-3 px-3">ISO &amp; Owner</th>
                  <th className="py-3 px-3">CAPA Status</th>
                  <th className="py-3 px-4 text-right">Actions &amp; Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {capaRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500 font-semibold">
                      No CAPA actions match the current filter.
                    </td>
                  </tr>
                ) : (
                  capaRows.map((o) => (
                    <tr
                      key={o.id}
                      className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                    >
                      <td className="py-3 px-4 max-w-[260px]">
                        <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                          {o.statutoryCode}
                        </span>
                        <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                        <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                      </td>
                      <td className="py-3 px-3 max-w-[290px] text-slate-700 leading-relaxed">
                        {o.capaGuidance}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                          <Award className="w-2.5 h-2.5" /> {o.isoStandard}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1">{o.owner} · Due {o.dueDate}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${
                            o.capaStatus === "Open"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : o.capaStatus === "In Progress"
                                ? "bg-sky-50 text-sky-800 border-sky-200"
                                : "bg-blue-50 text-[#102D78] border-blue-200"
                          }`}
                        >
                          {o.capaStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {o.status !== "Completed" && (
                            <button
                              type="button"
                              onClick={() => updateObligationStatus(o.id, "Completed")}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#102D78] hover:bg-[#2457D6] text-white text-[10px] font-extrabold"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Verify &amp; Close
                            </button>
                          )}
                          <Link
                            to={`/grc/schedules?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <Clock className="w-3 h-3" /> Calendar
                          </Link>
                          <Link
                            to={`/grc/gap-analysis?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <GitCompare className="w-3 h-3" /> Gap
                          </Link>
                          <Link
                            to={`/grc/risk-register?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <ShieldAlert className="w-3 h-3" /> Risk
                          </Link>
                          <Link
                            to={`/grc/evidence?obligation=${o.id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <FolderLock className="w-3 h-3" /> Vault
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
