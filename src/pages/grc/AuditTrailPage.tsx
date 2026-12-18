// src/pages/grc/AuditTrailPage.tsx
// Interrelated Compliance Audit Trail — merges live backend audit events with statutory obligation activity.

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { Search, Clock, ShieldAlert, FolderLock, RefreshCw } from "lucide-react";

export default function AuditTrailPage() {
  const { obligations, summary, industryMode } = useInterrelatedCompliance();
  const [liveLogs, setLiveLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.title = "Audit Trail | GOVENICS GRC";
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/audit-trail", { credentials: "include" }).catch(() => null);
      if (res?.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success) setLiveLogs(json.logs || json.events || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Build unified audit trail entries combining live logs + interrelated statutory obligation states
  const unifiedEvents = useMemo(() => {
    const derived = obligations.map((o) => ({
      id: `EVT-${o.id}`,
      obligationId: o.id,
      timestamp: o.dueDate,
      actor: o.owner,
      module: o.overdue ? "Penalty & CAPA Escalation" : o.status === "Completed" ? "Certifications Vault" : "Compliance Calendar",
      action:
        o.status === "Completed"
          ? `Verified statutory filing & archived evidence (${o.isoStandard})`
          : o.overdue
            ? `Escalated overdue statutory obligation (${Math.abs(o.daysUntilDue)}d past due)`
            : `Tracked ${o.status} obligation under ${o.actAndRule}`,
      title: o.complianceName,
      isoStandard: o.isoStandard,
      criticality: o.criticality,
    }));

    const mappedLive = liveLogs.map((l, idx) => ({
      id: l.id || `LIVE-${idx}`,
      obligationId: l.obligationId || "",
      timestamp: (l.createdAt || l.timestamp || new Date().toISOString()).slice(0, 10),
      actor: l.actor || l.userName || "System",
      module: l.module || "GRC Platform",
      action: l.action || l.message || "Recorded compliance event",
      title: l.target || l.entity || "Compliance Record",
      isoStandard: "ISO 37301:2021",
      criticality: "Medium",
    }));

    const q = searchQuery.trim().toLowerCase();
    return [...mappedLive, ...derived].filter(
      (e) =>
        !q ||
        `${e.id} ${e.title} ${e.action} ${e.actor} ${e.module} ${e.isoStandard}`.toLowerCase().includes(q)
    );
  }, [liveLogs, obligations, searchQuery]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="intelligence"
          title="Enterprise Compliance Audit Trail"
          subtitle="Immutable traceability log of statutory filings, evidence verifications, escalations, and governance actions across all GOVENICS modules."
          badgeText={industryMode === "healthcare" ? "Healthcare Audit Log" : "Enterprise Audit Log"}
          summary={summary}
          actions={
            <button
              type="button"
              onClick={fetchLogs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#2457D6] ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Log</span>
            </button>
          }
        />

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Traceable Audit Events ({unifiedEvents.length})
              </h2>
              <p className="text-[11px] text-slate-500">Every event links directly back to its Calendar, Risk &amp; Evidence record</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search audit event, actor, module..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-[#2457D6]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-3">Module</th>
                  <th className="py-3 px-3">Obligation &amp; Action</th>
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-4 text-right">Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unifiedEvents.slice(0, 30).map((e) => (
                  <tr key={e.id} className="hover:bg-blue-50/40">
                    <td className="py-3 px-4 font-mono font-bold text-[#0C1B3A] whitespace-nowrap">{e.timestamp}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                        {e.module}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-extrabold text-[#0C1B3A]">{e.title}</div>
                      <div className="text-[11px] text-slate-500">{e.action}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-semibold text-slate-700">{e.actor}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {e.obligationId && (
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/grc/schedules?obligation=${e.obligationId}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <Clock className="w-3 h-3" /> Calendar
                          </Link>
                          <Link
                            to={`/grc/risk-register?obligation=${e.obligationId}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <ShieldAlert className="w-3 h-3" /> Risk
                          </Link>
                          <Link
                            to={`/grc/evidence?obligation=${e.obligationId}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                          >
                            <FolderLock className="w-3 h-3" /> Vault
                          </Link>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
