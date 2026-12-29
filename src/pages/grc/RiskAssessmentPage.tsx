// src/pages/grc/RiskAssessmentPage.tsx
// Interrelated Risk Register with 5×5 Heatmap — connected to Compliance Calendar, Gap Analysis, CAPA & Penalties.

import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  Plus,
  RefreshCw,
  Trash2,
  Clock,
  Wrench,
  GitCompare,
  AlertOctagon,
  Award,
  Search,
  X,
} from "lucide-react";

interface LiveRiskItem {
  riskId: string;
  title: string;
  description: string;
  category: string;
  department: string;
  regulation: string;
  likelihood: number;
  impact: number;
  riskScore: number;
  riskLevel: string;
  owner: string;
  status: string;
  treatmentStrategy: string;
  createdAt: string;
}

const CATEGORIES = ["Compliance", "Clinical / Patient Safety", "Financial", "Operational", "Legal", "Environmental", "IT/Cyber", "HR"];
const TREATMENT_STRATEGIES = ["Mitigate", "Transfer", "Avoid", "Accept"];

export default function RiskAssessmentPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations, summary, industryMode } = useInterrelatedCompliance();

  const [liveRisks, setLiveRisks] = useState<LiveRiskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState(focusObligationId);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Compliance",
    department: "",
    regulation: "",
    likelihood: 4,
    impact: 4,
    owner: "",
    status: "Open",
    treatmentStrategy: "Mitigate",
  });

  useEffect(() => {
    document.title = "Risk Register | GOVENICS GRC";
  }, []);

  const fetchRisks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/risk-items", { credentials: "include" }).catch(() => null);
      if (res?.ok) {
        const json = await res.json().catch(() => null);
        if (json?.success) setLiveRisks(json.risks || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRisks();
  }, []);

  const handleCreate = async () => {
    if (!form.title.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/grc/risk-items", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success && json.risk) {
        setLiveRisks((prev) => [json.risk, ...prev]);
        setShowForm(false);
        setForm({
          title: "",
          description: "",
          category: "Compliance",
          department: "",
          regulation: "",
          likelihood: 4,
          impact: 4,
          owner: "",
          status: "Open",
          treatmentStrategy: "Mitigate",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (riskId: string) => {
    await fetch(`/api/grc/risk-items/${riskId}`, { method: "DELETE", credentials: "include" }).catch(() => null);
    setLiveRisks((prev) => prev.filter((r) => r.riskId !== riskId));
  };

  // Unified statutory risk items derived from active obligations
  const statutoryRisks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return obligations
      .filter((o) => {
        if (severityFilter !== "all" && o.criticality !== severityFilter) return false;
        if (q) {
          const hay = `${o.id} ${o.complianceName} ${o.actAndRule} ${o.isoStandard} ${o.department} ${o.owner}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.riskScore - a.riskScore);
  }, [obligations, severityFilter, searchQuery]);

  // 5×5 heatmap counts from active obligations
  const heatmapMap = useMemo(() => {
    const map: Record<string, number> = {};
    obligations.forEach((o) => {
      const key = `${o.likelihood}-${o.impact}`;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [obligations]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="risk-vault"
          title="Enterprise Risk Register & 5×5 Heatmap"
          subtitle="Statutory compliance risk exposure scored by Likelihood × Impact and synchronized directly with Compliance Calendar, Gap Analysis, CAPA, and Penalty Monitor."
          badgeText={industryMode === "healthcare" ? "Healthcare Risk Register" : "Industrial Risk Register"}
          summary={summary}
          actions={
            <>
              <button
                type="button"
                onClick={fetchRisks}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-[#2457D6]" />
                <span>Log Custom Risk</span>
              </button>
            </>
          }
        />

        {/* Custom Risk Creation Form */}
        {showForm && (
          <div className="bg-white border border-blue-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#0C1B3A]">Log New Enterprise Risk</h3>
              <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Risk Title *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#2457D6]"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={form.treatmentStrategy}
                onChange={(e) => setForm({ ...form, treatmentStrategy: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {TREATMENT_STRATEGIES.map((t) => (
                  <option key={t} value={t}>Strategy: {t}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Applicable Act / Regulation"
                value={form.regulation}
                onChange={(e) => setForm({ ...form, regulation: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Risk Owner"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200"
              />
              <select
                value={form.likelihood}
                onChange={(e) => setForm({ ...form, likelihood: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>Likelihood: {n}</option>
                ))}
              </select>
              <select
                value={form.impact}
                onChange={(e) => setForm({ ...form, impact: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>Impact: {n}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#102D78] hover:bg-[#2457D6] text-white text-xs font-extrabold"
              >
                {submitting ? "Saving..." : "Save Risk"}
              </button>
            </div>
          </div>
        )}

        {/* Interactive 5x5 Heatmap + Severity Filter Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Statutory Risk Heatmap</h2>
                <p className="text-[11px] text-slate-500">Click any cell to filter the register by severity</p>
              </div>
              {severityFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setSeverityFilter("all")}
                  className="text-[11px] font-bold text-[#2457D6] hover:underline"
                >
                  Clear Filter
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[5, 4, 3, 2, 1].map((l) =>
                [1, 2, 3, 4, 5].map((i) => {
                  const cnt = heatmapMap[`${l}-${i}`] || 0;
                  const score = l * i;
                  const sev = score >= 16 ? "Critical" : score >= 10 ? "High" : score >= 5 ? "Medium" : "Low";
                  const cls =
                    score >= 16
                      ? "bg-[#0C1B3A] text-white border-[#0C1B3A]"
                      : score >= 10
                        ? "bg-[#102D78]/85 text-white border-[#102D78]"
                        : score >= 5
                          ? "bg-[#2457D6]/20 text-[#102D78] border-[#2457D6]/40"
                          : "bg-[#EAF1FF] text-[#102D78] border-blue-200";
                  return (
                    <button
                      key={`${l}-${i}`}
                      type="button"
                      onClick={() => setSeverityFilter((prev) => (prev === sev ? "all" : sev))}
                      title={`L${l} × I${i} (${sev}): ${cnt} obligations`}
                      className={`h-11 rounded-lg border flex items-center justify-center text-xs font-extrabold tabular-nums transition-transform hover:scale-105 ${cls}`}
                    >
                      {cnt > 0 ? cnt : "·"}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">Risk Distribution &amp; Filter</h2>
              <p className="text-[11px] text-slate-500">Filter statutory risks by criticality or search by ID, Act, or ISO standard</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(["Critical", "High", "Medium", "Low"] as const).map((lvl) => {
                const cnt = obligations.filter((o) => o.criticality === lvl).length;
                const active = severityFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSeverityFilter(active ? "all" : lvl)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? "bg-[#102D78] text-white border-[#102D78]"
                        : "bg-slate-50 text-[#0C1B3A] border-slate-200 hover:border-[#2457D6]"
                    }`}
                  >
                    <div className={`text-[10px] font-extrabold uppercase ${active ? "text-blue-200" : "text-slate-500"}`}>
                      {lvl}
                    </div>
                    <div className="text-2xl font-black mt-1 tabular-nums">{cnt}</div>
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search risk by obligation ID, Act, ISO standard, owner..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#2457D6]"
              />
            </div>
          </div>
        </div>

        {/* Custom Logged Risks (if any) */}
        {liveRisks.length > 0 && (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Custom Organization Risks ({liveRisks.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {liveRisks.map((r) => (
                <div key={r.riskId} className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="font-extrabold text-[#0C1B3A]">{r.title}</div>
                    <div className="text-[11px] text-slate-500">{r.regulation || r.category} · Owner: {r.owner || "Assigned"}</div>
                    <div className="text-[10px] font-bold text-[#102D78]">
                      Score: {r.riskScore} ({r.riskLevel}) · Strategy: {r.treatmentStrategy}
                    </div>
                  </div>
                  <button type="button" onClick={() => handleDelete(r.riskId)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interrelated Statutory Risk Register Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Statutory Compliance Risk Register ({statutoryRisks.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Every risk item links directly to its Calendar schedule, Gap Analysis, CAPA &amp; Penalty clause
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                  <th className="py-3 px-4">Obligation &amp; Regulation</th>
                  <th className="py-3 px-3">L × I Score</th>
                  <th className="py-3 px-3">Criticality &amp; ISO</th>
                  <th className="py-3 px-3">Due &amp; Status</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-4 text-right">Interrelated Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statutoryRisks.map((o) => (
                  <tr
                    key={o.id}
                    className={`hover:bg-blue-50/40 ${focusObligationId === o.id ? "bg-[#EAF1FF]/70" : ""}`}
                  >
                    <td className="py-3 px-4 max-w-[280px]">
                      <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                        {o.statutoryCode}
                      </span>
                      <div className="font-extrabold text-[#0C1B3A] mt-0.5">{o.complianceName}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-black text-[#0C1B3A] tabular-nums text-sm">{o.riskScore}</span>
                      <span className="text-[10px] text-slate-400 ml-1">({o.likelihood}×{o.impact})</span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-[#0C1B3A] text-white text-[10px] font-extrabold mr-1">
                        {o.criticality}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                        <Award className="w-2.5 h-2.5" /> {o.isoStandard}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className={`font-mono font-bold ${o.overdue ? "text-rose-700" : "text-[#0C1B3A]"}`}>{o.dueDate}</div>
                      <div className="text-[10px] text-slate-500">{o.overdue ? "Overdue" : o.status}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-700 font-semibold">{o.owner}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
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
                          to={`/grc/remediation?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold"
                        >
                          <Wrench className="w-3 h-3" /> CAPA
                        </Link>
                        <Link
                          to={`/grc/penalties?obligation=${o.id}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-rose-700 text-[10px] font-bold"
                        >
                          <AlertOctagon className="w-3 h-3" /> Penalty
                        </Link>
                      </div>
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
