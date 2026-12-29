// src/pages/grc/ComplianceNoticesPage.tsx
// Interrelated Compliance Notices & Regulatory Circulars — linked to Calendar, Penalty Monitor, Risk & CAPA.

import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  ExternalLink,
  RefreshCw,
  Clock,
  ShieldAlert,
  Wrench,
  AlertOctagon,
  Search,
  Award,
  CheckCircle2,
} from "lucide-react";

export default function ComplianceNoticesPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode, refresh } = useInterrelatedCompliance();

  const [updates, setUpdates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(focusObligationId);
  const [filterMode, setFilterMode] = useState<"all" | "overdue" | "upcoming" | "critical">("all");

  useEffect(() => {
    document.title = "Compliance Notices | GOVENICS GRC";
  }, []);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/regulatory/monitoring", { credentials: "include" }).catch(() => null);
      if (res?.ok) {
        const j = await res.json().catch(() => null);
        if (j?.success) setUpdates(j.updates || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  // Interrelated notice & escalation alerts derived from active sector obligations
  const noticeObligations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations
      .filter((o) => {
        if (filterMode === "overdue" && !o.overdue) return false;
        if (filterMode === "upcoming" && (o.status === "Completed" || o.daysUntilDue < 0 || o.daysUntilDue > 30)) return false;
        if (filterMode === "critical" && o.criticality !== "Critical") return false;
        if (q) {
          const hay = `${o.id} ${o.complianceName} ${o.actAndRule} ${o.authority} ${o.isoStandard} ${o.owner}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.daysUntilDue - b.daysUntilDue);
  }, [obligations, filterMode, searchQuery]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="monitoring"
          title="Compliance Notices & Escalations"
          subtitle="Statutory notifications, regulatory circulars, and overdue escalation notices directly linked to your Compliance Calendar, Penalty Monitor, and CAPA workflow."
          badgeText={industryMode === "healthcare" ? "Healthcare Regulatory Notices" : "Enterprise Regulatory Notices"}
          summary={summary}
          actions={
            <button
              type="button"
              onClick={() => {
                loadNotices();
                refresh();
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#2457D6] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Notices</span>
            </button>
          }
        />

        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "all" as const, label: `All Notices (${obligations.length})` },
              { id: "overdue" as const, label: `Overdue Escalations (${summary.overdue})` },
              { id: "upcoming" as const, label: `T-30 Filing Alerts (${summary.upcoming30d})` },
              { id: "critical" as const, label: `Critical Authority (${summary.criticalRisks})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterMode(t.id)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                  filterMode === t.id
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
              placeholder="Search notice, Act, authority, ISO..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#2457D6]"
            />
          </div>
        </div>

        {/* Interrelated Statutory Notice & Escalation Register */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Active Statutory Notices &amp; Filing Alerts ({noticeObligations.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Synchronized with your Compliance Calendar due dates and statutory escalation triggers
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Obligation &amp; Authority</th>
                  <th className="py-3 px-3">Frequency &amp; Due</th>
                  <th className="py-3 px-3">Criticality &amp; ISO</th>
                  <th className="py-3 px-3">Notice Status</th>
                  <th className="py-3 px-4 text-right">Interrelated Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {noticeObligations.slice(0, 20).map((o) => (
                  <tr
                    key={o.id}
                    className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                  >
                    <td className="py-3 px-4 max-w-[300px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                          {o.statutoryCode}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">{o.authority}</span>
                      </div>
                      <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-extrabold text-[#0C1B3A]">{o.dueDate}</div>
                      <div className="text-[10px] text-slate-500">{o.frequency} · {o.reminderSchedule}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-[#102D78] text-white text-[10px] font-extrabold mr-1.5">
                        {o.criticality}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                        <Award className="w-2.5 h-2.5" />
                        {o.isoStandard}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {o.overdue ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold">
                          Escalated ({Math.abs(o.daysUntilDue)}d overdue)
                        </span>
                      ) : o.status === "Completed" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[#102D78] text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" /> Filed
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] border border-blue-200 text-[#102D78] text-[10px] font-extrabold">
                          Alert Active (T-{Math.max(0, o.daysUntilDue)}d)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/grc/schedules?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          title="Open in Compliance Calendar"
                        >
                          <Clock className="w-3 h-3" /> Calendar
                        </Link>
                        <Link
                          to={`/grc/penalties?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-rose-700 text-[10px] font-bold"
                          title="Check Penalty Exposure"
                        >
                          <AlertOctagon className="w-3 h-3" /> Penalty
                        </Link>
                        <Link
                          to={`/grc/remediation?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          title="Open CAPA"
                        >
                          <Wrench className="w-3 h-3" /> CAPA
                        </Link>
                        <Link
                          to={`/grc/risk-register?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          title="Open Risk Register"
                        >
                          <ShieldAlert className="w-3 h-3" /> Risk
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Official Gazette / Regulatory Circulars if fetched */}
        {updates.length > 0 && (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">
              Live Official Regulatory Circulars ({updates.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {updates.slice(0, 6).map((u, idx) => (
                <div key={idx} className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#2457D6]">
                    <span>{u.authority || u.source || "Official Gazette"}</span>
                    <span className="text-slate-400">{u.publishedAt || u.date || ""}</span>
                  </div>
                  <div className="text-xs font-extrabold text-[#0C1B3A]">{u.title}</div>
                  {u.url && (
                    <a
                      href={u.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2457D6] hover:underline"
                    >
                      Source Document <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
