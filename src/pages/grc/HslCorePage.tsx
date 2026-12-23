// src/pages/grc/HslCorePage.tsx
// HLS Core — Central ISO Harmonized Structure Management System Overview (Clauses 04–10)
import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Cpu,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  PlusCircle,
  Filter,
  RotateCcw,
  AlertTriangle,
  FileText,
  ShieldCheck,
  Clock,
} from "lucide-react";

const CERT_OPTIONS = [
  "Internal Implementation Only (Not Externally Certified)",
  "Pre-Audit / Readiness Stage",
  "Stage 1 Audit Completed",
  "Externally Certified (Active)",
  "Surveillance Audit Due",
];

export default function HslCorePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    standard: "ALL",
    clause: "ALL",
    department: "ALL",
    owner: "ALL",
    status: "ALL",
    period: "ALL",
  });
  const [newMap, setNewMap] = useState({
    clauseNumber: "06",
    standardCode: "ISO 9001",
    requirementRef: "",
    controlName: "",
    regulatoryObligation: "",
    responsibleOfficer: "Chief Compliance Officer",
  });

  useEffect(() => {
    document.title = "HLS Core — ISO Harmonized Structure Overview | GOVENICS";
  }, []);

  const loadHls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/hsl-core", { credentials: "include" });
      if (res.ok) {
        const j = await res.json();
        if (j.success) setData(j);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHls();
  }, [loadHls]);

  const postAction = async (action: string, payload: any) => {
    const res = await fetch("/api/grc/hsl-core", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (res.ok) await loadHls();
  };

  const standards: any[] = data?.standardsRegistry || [];
  const activeStandards: string[] = data?.hlsState?.activeStandards || [];
  const catalog: Record<string, any[]> = data?.standardRequirementsCatalog || {};
  const implMap: Record<string, any> = data?.hlsState?.implementationRecords || {};
  const documents: any[] = data?.hlsState?.documents || [];
  const auditFindings: any[] = data?.hlsState?.auditFindings || [];
  const improvements: any[] = data?.hlsState?.improvements || [];
  const mappings: any[] = data?.hlsState?.mappings || [];
  const company = data?.crossLinks?.company || {};
  const k = data?.kpis || {};

  // Flatten all active standard requirements joined with org implementation records
  const allJoinedRequirements = useMemo(() => {
    const rows: any[] = [];
    for (const code of activeStandards) {
      const reqs = catalog[code] || [];
      for (const r of reqs) {
        const rec = implMap[r.requirementId] || {};
        const status = rec.status || "Not Started";
        const linkedDocs = documents.filter(
          (d) => d.requirementId === r.requirementId || (d.standardCode === r.standardCode && d.clauseNumber === r.clauseNumber)
        );
        const isOverdue = Boolean(rec.targetDate && status !== "Implemented" && status !== "Not Applicable" && new Date(rec.targetDate) < new Date());
        rows.push({
          ...r,
          status,
          department: rec.department || "Unassigned",
          responsiblePerson: rec.responsiblePerson || "Unassigned",
          targetDate: rec.targetDate || "",
          naApprovalStatus: rec.naApprovalStatus || "Not Required",
          evidenceCount: (rec.evidenceIds?.length || 0) + linkedDocs.length,
          isOverdue,
        });
      }
    }
    return rows;
  }, [activeStandards, catalog, implMap, documents]);

  // Filter options derived from live records
  const departmentOptions = useMemo(
    () => Array.from(new Set([...(data?.crossLinks?.setupDepartments || []), ...allJoinedRequirements.map((r) => r.department)])).filter(Boolean).sort(),
    [allJoinedRequirements, data]
  );
  const ownerOptions = useMemo(
    () => Array.from(new Set(allJoinedRequirements.map((r) => r.responsiblePerson))).filter(Boolean).sort(),
    [allJoinedRequirements]
  );

  // Apply interactive dashboard filters
  const filteredReqs = useMemo(() => {
    const now = new Date();
    return allJoinedRequirements.filter((r) => {
      if (filters.standard !== "ALL" && r.standardCode !== filters.standard) return false;
      if (filters.clause !== "ALL" && r.clauseNumber !== filters.clause) return false;
      if (filters.department !== "ALL" && r.department !== filters.department) return false;
      if (filters.owner !== "ALL" && r.responsiblePerson !== filters.owner) return false;
      if (filters.status !== "ALL" && r.status !== filters.status) return false;
      if (filters.period !== "ALL") {
        if (filters.period === "OVERDUE" && !r.isOverdue) return false;
        if (filters.period === "DUE_30") {
          if (!r.targetDate || r.status === "Implemented") return false;
          const diff = (new Date(r.targetDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
          if (diff < 0 || diff > 30) return false;
        }
        if (filters.period === "CURRENT_YEAR") {
          if (!r.targetDate || !r.targetDate.startsWith(String(now.getFullYear()))) return false;
        }
      }
      return true;
    });
  }, [allJoinedRequirements, filters]);

  // Live filtered KPIs
  const filteredStats = useMemo(() => {
    const applicable = filteredReqs.filter((r) => !(r.status === "Not Applicable" && r.naApprovalStatus === "Approved"));
    const implemented = applicable.filter((r) => r.status === "Implemented").length;
    const partial = applicable.filter((r) => r.status === "In Progress" || r.status === "Under Review").length;
    const pending = applicable.filter((r) => r.status === "Not Started").length;
    const nonconforming = applicable.filter((r) => r.status === "Nonconforming").length;
    const overdue = applicable.filter((r) => r.isOverdue).length;
    const withEvidence = applicable.filter((r) => r.evidenceCount > 0).length;
    const evPct = applicable.length > 0 ? Math.round((withEvidence / applicable.length) * 100) : 0;
    const implPct = applicable.length > 0 ? Math.round((implemented / applicable.length) * 100) : 0;
    const readiness = applicable.length > 0 ? Math.max(0, Math.round(implPct * 0.7 + evPct * 0.3 - Math.min(30, nonconforming * 5))) : 0;
    return {
      totalApplicable: applicable.length,
      implemented,
      partial,
      pending,
      nonconforming: nonconforming + improvements.filter((i) => i.stage !== "Closed").length,
      overdue,
      evPct,
      readiness,
    };
  }, [filteredReqs, improvements]);

  const clauseProgress = useMemo(() => {
    const clauses = data?.clauses || [
      { clauseNumber: "04", title: "Context of the Organization" },
      { clauseNumber: "05", title: "Leadership" },
      { clauseNumber: "06", title: "Planning" },
      { clauseNumber: "07", title: "Support" },
      { clauseNumber: "08", title: "Operation" },
      { clauseNumber: "09", title: "Performance Evaluation" },
      { clauseNumber: "10", title: "Improvement" },
    ];
    return clauses.map((c: any) => {
      const cReqs = filteredReqs.filter((r) => r.clauseNumber === c.clauseNumber && !(r.status === "Not Applicable" && r.naApprovalStatus === "Approved"));
      const impl = cReqs.filter((r) => r.status === "Implemented").length;
      const inProg = cReqs.filter((r) => r.status === "In Progress" || r.status === "Under Review").length;
      const nc = cReqs.filter((r) => r.status === "Nonconforming").length;
      const progress = cReqs.length > 0 ? Math.round(((impl + inProg * 0.4) / cReqs.length) * 100) : 0;
      const status = cReqs.length === 0 ? "No Matching Reqs" : impl === cReqs.length ? "Implemented" : nc > 0 ? "Nonconforming" : impl > 0 || inProg > 0 ? "In Progress" : "Not Started";
      return { clause: c.clauseNumber, title: c.title, total: cReqs.length, implemented: impl, progress, status };
    });
  }, [filteredReqs, data]);

  const standardProgress: any[] = data?.standardProgress || [];
  const departmentProgress: any[] = data?.departmentProgress || [];
  const hasActiveFilter = Object.values(filters).some((v) => v !== "ALL");

  const pendingActions = filteredReqs.filter((r) => r.status !== "Implemented" && r.status !== "Not Applicable").slice(0, 6);
  const overdueActivities = filteredReqs.filter((r) => r.isOverdue).slice(0, 6);
  const openFindings = auditFindings.filter((f) => f.status !== "Closed").slice(0, 6);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>ISO Harmonized Structure Management System (Clauses 04–10) · {company.companyName || "Organization Workspace"}</span>
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                GOVENICS HLS Core — Overview
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                Multi-standard ISO implementation tracker (ISO 9001, 14001, 45001, 27001, 22301, 22000, 37301, 31000) backed by live organizational records.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Link
                to="/grc/hsl-core/reports"
                className="px-3.5 py-2 rounded-xl bg-white text-[#0C2D9C] text-xs font-bold hover:bg-blue-50"
              >
                HLS Reports
              </Link>
              <button
                onClick={loadHls}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Global Filters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#0C1B3A]">
                <Filter className="w-3.5 h-3.5 text-[#0C2D9C]" />
                <span>HLS Overview Filters</span>
              </div>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => setFilters({ standard: "ALL", clause: "ALL", department: "ALL", owner: "ALL", status: "ALL", period: "ALL" })}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0C2D9C] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <select
                value={filters.standard}
                onChange={(e) => setFilters({ ...filters, standard: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All ISO Standards ({activeStandards.length})</option>
                {activeStandards.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select
                value={filters.clause}
                onChange={(e) => setFilters({ ...filters, clause: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All Clauses (04–10)</option>
                {["04", "05", "06", "07", "08", "09", "10"].map((c) => <option key={c} value={c}>Clause {c}</option>)}
              </select>
              <select
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All Departments</option>
                {departmentOptions.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select
                value={filters.owner}
                onChange={(e) => setFilters({ ...filters, owner: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All Responsible Owners</option>
                {ownerOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All Statuses</option>
                {(data?.implementationStatuses || ["Not Started", "In Progress", "Implemented", "Under Review", "Nonconforming", "Not Applicable"]).map((st: string) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <select
                value={filters.period}
                onChange={(e) => setFilters({ ...filters, period: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                <option value="ALL">All Periods</option>
                <option value="OVERDUE">Overdue Target Dates</option>
                <option value="DUE_30">Due Within 30 Days</option>
                <option value="CURRENT_YEAR">Current Year Targets</option>
              </select>
            </div>
          </div>

          {/* 8 Executive KPIs (Strictly Derived from Real Application Data) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Selected ISO Standards", val: loading ? "—" : activeStandards.length, sub: "Active in scope", accent: "text-[#0C2D9C]" },
              { label: "Total Applicable Requirements", val: loading ? "—" : filteredStats.totalApplicable, sub: "Excl. approved N/A", accent: "text-[#0C1B3A]" },
              { label: "Implemented Requirements", val: loading ? "—" : filteredStats.implemented, sub: `${filteredStats.totalApplicable ? Math.round((filteredStats.implemented / filteredStats.totalApplicable) * 100) : 0}% complete`, accent: "text-emerald-700" },
              { label: "Partially Implemented", val: loading ? "—" : filteredStats.partial, sub: "In Progress & Under Review", accent: "text-blue-700" },
              { label: "Pending Requirements", val: loading ? "—" : filteredStats.pending, sub: "Not yet started", accent: "text-slate-700" },
              { label: "Nonconformities", val: loading ? "—" : filteredStats.nonconforming, sub: "Requirement + Audit NCs", accent: "text-rose-700" },
              { label: "Open Corrective Actions", val: loading ? "—" : k.openCorrectiveActions ?? 0, sub: `${k.capaCompletionPct ?? 0}% CAPAs closed`, accent: "text-amber-700" },
              { label: "Internal Audit Readiness", val: loading ? "—" : `${filteredStats.readiness}%`, sub: `Evidence coverage: ${filteredStats.evPct}%`, accent: "text-[#0C2D9C]" },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.label}</div>
                <div className={`text-2xl font-black mt-1 ${item.accent}`}>{item.val}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>

          {/* 7-Clause Progress Cards */}
          <div className="space-y-3">
            <h2 className="text-sm font-black text-[#0C1B3A] font-heading">
              Harmonized Structure Clauses (04–10) — Click Any Clause to Manage Requirements &amp; Registers
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {clauseProgress.map((cp: any) => (
                <Link
                  key={cp.clause}
                  to={`/grc/hsl-core/clause-${cp.clause}`}
                  className="bg-white border border-slate-200 hover:border-[#0C2D9C] rounded-2xl p-4 shadow-xs transition-all space-y-2.5 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-black text-[11px]">
                      Clause {cp.clause}
                    </span>
                    <span className="text-xs font-black text-[#0C2D9C]">{cp.progress}%</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-[#0C2D9C]">
                    {cp.title}
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0C2D9C] rounded-full transition-all" style={{ width: `${cp.progress}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{cp.implemented}/{cp.total} impl · {cp.status}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#0C2D9C]" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Analytics Row: Clause-wise, ISO Standard-wise & Department-wise */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-black uppercase text-slate-600 mb-3">
                Clause-Wise Implementation Progress (%)
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={clauseProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="clause" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="progress" fill="#0C2D9C" radius={[6, 6, 0, 0]} name="Progress %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-black uppercase text-slate-600 mb-3">
                ISO Standard-Wise Progress (%)
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={standardProgress}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="code" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="progress" fill="#2563EB" radius={[6, 6, 0, 0]} name="Implemented %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2.5">
              <h3 className="text-xs font-black uppercase text-slate-600">
                Department-Wise Implementation Status
              </h3>
              {departmentProgress.length === 0 ? (
                <p className="text-xs text-slate-500 pt-4">Assign departments inside any Clause 04–10 requirement to track departmental progress.</p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {departmentProgress.map((d: any) => (
                    <div key={d.department} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-800">{d.department}</span>
                        <span className="text-slate-600 font-semibold">{d.implemented}/{d.applicable} ({d.progress}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0C2D9C] rounded-full" style={{ width: `${d.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Operational Queues: Pending Actions, Overdue, Audit Findings, Evidence Availability */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0C2D9C]" />
                  <span>Pending Actions</span>
                </h3>
                <span className="text-[11px] font-bold text-slate-500">{filteredStats.pending + filteredStats.partial}</span>
              </div>
              {pendingActions.length === 0 ? (
                <p className="text-xs text-slate-500">No pending requirements in current filter.</p>
              ) : (
                <div className="space-y-1.5">
                  {pendingActions.map((r) => (
                    <Link key={r.requirementId} to={`/grc/hsl-core/clause-${r.clauseNumber}`} className="block p-2 rounded-lg bg-slate-50 hover:bg-blue-50/70 text-[11px]">
                      <div className="font-bold text-slate-800 truncate">{r.standardCode} {r.subclause} · {r.title}</div>
                      <div className="text-slate-500">{r.status} · {r.responsiblePerson}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Overdue Activities</span>
                </h3>
                <span className="text-[11px] font-bold text-rose-600">{filteredStats.overdue}</span>
              </div>
              {overdueActivities.length === 0 ? (
                <p className="text-xs text-slate-500">No overdue requirement target dates.</p>
              ) : (
                <div className="space-y-1.5">
                  {overdueActivities.map((r) => (
                    <Link key={r.requirementId} to={`/grc/hsl-core/clause-${r.clauseNumber}`} className="block p-2 rounded-lg bg-rose-50/60 hover:bg-rose-50 text-[11px]">
                      <div className="font-bold text-rose-900 truncate">{r.standardCode} {r.subclause} · {r.title}</div>
                      <div className="text-rose-700">Due: {r.targetDate} · {r.responsiblePerson}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Open Audit Findings</span>
                </h3>
                <Link to="/grc/hsl-core/audits" className="text-[11px] font-bold text-[#0C2D9C] hover:underline">Manage →</Link>
              </div>
              {openFindings.length === 0 ? (
                <p className="text-xs text-slate-500">No open audit findings logged yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {openFindings.map((f: any) => (
                    <div key={f.id} className="p-2 rounded-lg bg-amber-50/60 text-[11px]">
                      <div className="font-bold text-amber-950 truncate">{f.classification}: {f.observation}</div>
                      <div className="text-amber-800">{f.standardCode} · Clause {f.clauseNumber}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#0C1B3A] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0C2D9C]" />
                  <span>Evidence Availability</span>
                </h3>
                <Link to="/grc/hsl-core/documents" className="text-[11px] font-bold text-[#0C2D9C] hover:underline">Repository →</Link>
              </div>
              <div className="text-2xl font-black text-[#0C2D9C]">{filteredStats.evPct}%</div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#0C2D9C] rounded-full" style={{ width: `${filteredStats.evPct}%` }} />
              </div>
              <p className="text-[11px] text-slate-500">
                {documents.length} HLS controlled documents · {data?.crossLinks?.evidenceCount || 0} vault artifacts. Uploading evidence alone does not mark a requirement Implemented.
              </p>
            </div>
          </div>

          {/* ISO Management System Standards Registry (Multi-Standard + Edition + External Certification Distinction) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-[#0C1B3A] font-heading">
                  ISO Management System Standards Registry (Edition &amp; Certification Distinction)
                </h2>
                <p className="text-xs text-slate-500">
                  Enable multiple ISO standards simultaneously. Requirements are tracked separately per standard and edition without mixing clauses.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {standards.map((std) => {
                const active = activeStandards.includes(std.code);
                const sp = standardProgress.find((s) => s.code === std.code);
                const certStatus = data?.hlsState?.certificationStatus?.[std.code] || CERT_OPTIONS[0];
                return (
                  <div
                    key={std.code}
                    className={`p-4 rounded-xl border transition-colors space-y-2.5 ${
                      active ? "bg-blue-50/40 border-blue-300" : "bg-slate-50/40 border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-[#0C1B3A]">{std.code} · {std.version}</div>
                        <div className="text-[11px] font-bold text-slate-800 mt-0.5">{std.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => postAction("toggleStandard", { code: std.code })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                          active ? "bg-[#0C2D9C] text-white" : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        {active ? "Active" : "Enable"}
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-500">{std.certificationType}</div>
                    {active && (
                      <div className="space-y-1.5 pt-1 border-t border-blue-200/70">
                        <div className="flex justify-between text-[11px] font-bold text-[#0C2D9C]">
                          <span>Internal Progress</span>
                          <span>{sp?.progress ?? 0}% ({sp?.implemented ?? 0}/{sp?.applicable ?? 0})</span>
                        </div>
                        <select
                          value={certStatus}
                          onChange={(e) => postAction("setCertificationStatus", { code: std.code, status: e.target.value })}
                          className="w-full px-2 py-1 text-[10px] border border-slate-200 rounded-lg bg-white text-slate-700"
                          title="External Certification Status (separate from internal implementation progress)"
                        >
                          {CERT_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clause-Based Compliance Mapping Engine */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-[#0C1B3A] font-heading flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#2563EB]" />
              <span>Clause-to-Standard-to-Control-to-Obligation Mapping</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <select
                value={newMap.clauseNumber}
                onChange={(e) => setNewMap({ ...newMap, clauseNumber: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                {["04", "05", "06", "07", "08", "09", "10"].map((c) => (
                  <option key={c} value={c}>Clause {c}</option>
                ))}
              </select>
              <select
                value={newMap.standardCode}
                onChange={(e) => setNewMap({ ...newMap, standardCode: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-white"
              >
                {standards.map((s) => (
                  <option key={s.code} value={s.code}>{s.code}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="ISO Requirement ref..."
                value={newMap.requirementRef}
                onChange={(e) => setNewMap({ ...newMap, requirementRef: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Control name..."
                value={newMap.controlName}
                onChange={(e) => setNewMap({ ...newMap, controlName: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Regulatory obligation..."
                value={newMap.regulatoryObligation}
                onChange={(e) => setNewMap({ ...newMap, regulatoryObligation: e.target.value })}
                className="px-2.5 py-2 text-xs border border-slate-200 rounded-xl"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newMap.controlName) return;
                  postAction("addMapping", {
                    ...newMap,
                    evidenceRef: "Linked in HLS Repository",
                    auditFindingRef: "Linked",
                    capaRef: "Linked",
                  });
                  setNewMap({ ...newMap, requirementRef: "", controlName: "", regulatoryObligation: "" });
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="p-3">Clause</th>
                    <th className="p-3">ISO Standard &amp; Req</th>
                    <th className="p-3">Control</th>
                    <th className="p-3">Regulatory Obligation</th>
                    <th className="p-3">Officer &amp; Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mappings.map((m: any) => (
                    <tr key={m.mappingId} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-[#0C2D9C]">Clause {m.clauseNumber}</td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{m.standardCode}</div>
                        <div className="text-[11px] text-slate-500">{m.requirementRef}</div>
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{m.controlName}</td>
                      <td className="p-3 text-slate-700">{m.regulatoryObligation}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>{m.responsibleOfficer}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{m.evidenceRef}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
