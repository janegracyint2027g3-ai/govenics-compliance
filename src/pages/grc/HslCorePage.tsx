// src/pages/grc/HslCorePage.tsx
// HLS Core — Executive Overview Dashboard, ISO Standards Registry & Clause-to-Control Mapping
import { useState, useEffect, useCallback } from "react";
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
} from "lucide-react";

export default function HslCorePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newMap, setNewMap] = useState({
    clauseNumber: "06",
    standardCode: "ISO 37301",
    requirementRef: "",
    controlName: "",
    regulatoryObligation: "",
    responsibleOfficer: "Chief Compliance Officer",
  });

  useEffect(() => {
    document.title = "HLS Core — Harmonized Structure | GOVENICS";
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

  const k = data?.kpis || {};
  const clauseProgress: any[] = data?.clauseProgress || [];
  const standards: any[] = data?.standardsRegistry || [];
  const activeStandards: string[] = data?.hlsState?.activeStandards || [];
  const mappings: any[] = data?.hlsState?.mappings || [];

  const riskDist = [
    {
      level: "Critical",
      count: (data?.crossLinks?.obligations || []).filter((o: any) => o.priority === "Critical").length,
    },
    {
      level: "High",
      count: (data?.crossLinks?.obligations || []).filter((o: any) => o.priority === "High").length,
    },
    {
      level: "Medium",
      count: (data?.crossLinks?.obligations || []).filter((o: any) => o.priority === "Medium").length,
    },
    {
      level: "Low",
      count: (data?.crossLinks?.obligations || []).filter((o: any) => o.priority === "Low").length,
    },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>Integrated Harmonized Structure Management System (Clauses 04–10)</span>
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                GOVENICS HLS Core — Overview
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                Central ISO Harmonized Structure framework connecting CCO, FCO, MCA/NIC Classification, Risk, Audits, Documents &amp; CAPA
              </p>
            </div>
            <button
              onClick={loadHls}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync HLS Core</span>
            </button>
          </div>

          {/* 9 Executive KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: "HLS Implementation Progress", val: loading ? "—" : `${k.hlsProgress ?? 0}%` },
              { label: "Management System Health", val: loading ? "—" : `${k.systemHealth ?? 0}/100` },
              { label: "Applicable ISO Standards", val: loading ? "—" : k.applicableStandardsCount ?? 0 },
              { label: "Open Compliance Gaps", val: loading ? "—" : k.openGaps ?? 0 },
              { label: "High-Risk Findings", val: loading ? "—" : k.highRiskFindings ?? 0 },
              { label: "Pending Clause Requirements", val: loading ? "—" : k.pendingClauseReqs ?? 0 },
              { label: "Internal Audit Status", val: loading ? "—" : k.internalAuditStatus || "Scheduled" },
              { label: "CAPA Completion", val: loading ? "—" : `${k.capaCompletionPct ?? 0}%` },
              { label: "Management Review", val: loading ? "—" : k.managementReviewStatus || "Planned" },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.label}</div>
                <div className="text-xl font-black text-[#0C1B3A] mt-1">{item.val}</div>
              </div>
            ))}
          </div>

          {/* 7-Clause Progress Cards */}
          <div className="space-y-3">
            <h2 className="text-sm font-black text-[#0C1B3A] font-heading">
              Harmonized Structure Clauses (04–10)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {clauseProgress.map((cp) => (
                <Link
                  key={cp.clause}
                  to={`/grc/hsl-core/clause-${cp.clause}`}
                  className="bg-white border border-slate-200 hover:border-[#2563EB] rounded-2xl p-4 shadow-xs transition-all space-y-2.5 group"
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
                    <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${cp.progress}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{cp.status}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Visualizations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-black uppercase text-slate-600 mb-3">
                Seven-Clause Implementation Progress (%)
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
                Risk Distribution Across Integrated Obligations
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskDist}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} name="Obligations" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ISO Management System Standards Registry */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-black text-[#0C1B3A] font-heading">
              ISO Management System Standards Registry
            </h2>
            <p className="text-xs text-slate-500">
              Activate applicable standards while preserving standard-specific controls, versions, and certification distinctions.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {standards.map((std) => {
                const active = activeStandards.includes(std.code);
                return (
                  <div
                    key={std.code}
                    className={`p-4 rounded-xl border transition-colors ${
                      active ? "bg-blue-50/50 border-blue-300" : "bg-slate-50/40 border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-[#0C1B3A]">{std.code} · {std.version}</div>
                        <div className="text-xs font-bold text-slate-800 mt-0.5">{std.title}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => postAction("toggleStandard", { code: std.code })}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                          active ? "bg-[#0C2D9C] text-white" : "bg-white border border-slate-200 text-slate-600"
                        }`}
                      >
                        {active ? "Active" : "Enable"}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-2">{std.certificationType}</div>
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
                    evidenceRef: "Pending",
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
