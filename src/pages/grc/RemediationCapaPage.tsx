// src/pages/grc/RemediationCapaPage.tsx
// CAPA / Remediation workflow management — Module 5
import React, { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { EmptyState } from "@/components/grc/EmptyState";
import { ClipboardCheck, Plus, RefreshCw, ChevronRight, AlertTriangle } from "lucide-react";

interface Capa {
  capaId: string;
  title: string;
  description: string;
  gapId?: string;
  regulation: string;
  department: string;
  stage: string;
  priority: string;
  owner: string;
  targetCompletionDate: string;
  actualCompletionDate?: string;
  rootCause: string;
  isOverdue?: boolean;
  daysUntilDue?: number;
  createdAt: string;
  auditTrail: any[];
}

const STAGES = ["Gap Identified", "CAPA Initiated", "In Progress", "Under Review", "Verified", "Closed"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const DEPARTMENTS = ["Finance", "HR", "Operations", "IT", "Legal", "Compliance", "Manufacturing"];

export default function RemediationCapaPage() {
  const { company } = useAuth();
  const [capas, setCapas] = useState<Capa[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", regulation: "", department: "", priority: "High",
    owner: "", targetCompletionDate: "", rootCause: ""
  });

  useEffect(() => { document.title = "CAPA & Remediation | GOVENICS GRC"; }, []);

  const fetchCapas = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/remediation", { credentials: "include" });
      const json = await res.json();
      if (json.success) setCapas(json.capas || []);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCapas(); }, []);

  const handleCreate = async () => {
    if (!form.title) { setError("Title required"); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/grc/remediation", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) {
        setCapas(prev => [json.capa, ...prev]);
        setShowForm(false);
        setForm({ title: "", description: "", regulation: "", department: "", priority: "High", owner: "", targetCompletionDate: "", rootCause: "" });
      } else setError(json.error || "Failed");
    } catch (e: any) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  const handleAdvanceStage = async (capaId: string, currentStage: string) => {
    const idx = STAGES.indexOf(currentStage);
    if (idx >= STAGES.length - 1) return;
    const nextStage = STAGES[idx + 1];
    const res = await fetch(`/api/grc/remediation/${capaId}`, {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: nextStage, skipVerification: nextStage === "Closed" && currentStage === "Verified" })
    });
    const json = await res.json();
    if (json.success) setCapas(prev => prev.map(c => c.capaId === capaId ? json.capa : c));
  };

  const summary = {
    total: capas.length,
    open: capas.filter(c => !["Closed", "Verified"].includes(c.stage)).length,
    overdue: capas.filter(c => c.isOverdue).length,
    closed: capas.filter(c => c.stage === "Closed" || c.stage === "Verified").length,
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-purple-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">CAPA & Remediation</h1>
              <p className="text-gray-500 text-sm mt-1">Corrective and Preventive Actions for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchCapas} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
                <Plus size={15} />New CAPA
              </button>
            </div>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Total", value: summary.total, cls: "bg-gray-100 text-gray-700" },
              { label: "Open", value: summary.open, cls: "bg-orange-100 text-orange-700" },
              { label: "Overdue", value: summary.overdue, cls: "bg-red-100 text-red-700" },
              { label: "Closed", value: summary.closed, cls: "bg-emerald-100 text-emerald-700" },
            ].map(s => (
              <div key={s.label} className={`${s.cls} rounded-xl px-5 py-4`}>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs mt-1 opacity-80">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Stage Pipeline Visualization */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">CAPA Workflow Stages</h3>
            <div className="flex items-center gap-1 overflow-x-auto pb-2">
              {STAGES.map((stage, i) => {
                const count = capas.filter(c => c.stage === stage).length;
                return (
                  <React.Fragment key={stage}>
                    <div className={`flex flex-col items-center px-4 py-2 rounded-lg min-w-fit ${count > 0 ? "bg-indigo-50 border border-indigo-200" : "bg-gray-50 border border-gray-100"}`}>
                      <span className={`text-lg font-bold ${count > 0 ? "text-indigo-700" : "text-gray-400"}`}>{count}</span>
                      <span className="text-xs text-gray-500 whitespace-nowrap mt-0.5">{stage}</span>
                    </div>
                    {i < STAGES.length - 1 && <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex justify-between"><span>{error}</span><button onClick={() => setError(null)}>✕</button></div>}

          {/* Create Form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-800 mb-5">New CAPA Record</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">CAPA Title *</label>
                  <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="CAPA title…" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
                  <select value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
                    <option value="">Select…</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Owner</label>
                  <input value={form.owner} onChange={e => setForm(p => ({ ...p, owner: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="Responsible person…" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Target Completion</label>
                  <input type="date" value={form.targetCompletionDate} onChange={e => setForm(p => ({ ...p, targetCompletionDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Root Cause</label>
                  <textarea value={form.rootCause} onChange={e => setForm(p => ({ ...p, rootCause: e.target.value }))} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 resize-none" placeholder="Root cause analysis…" />
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleCreate} disabled={submitting} className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">{submitting ? "Saving…" : "Create CAPA"}</button>
              </div>
            </div>
          )}

          {/* CAPA list */}
          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-purple-100 border-t-purple-500 rounded-full" /></div>
          ) : capas.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="No CAPA Records" description="Create CAPA records to track corrective and preventive actions. CAPAs are also auto-created from high-risk gaps." action={{ label: "Create CAPA", onClick: () => setShowForm(true) }} />
          ) : (
            <div className="space-y-3">
              {capas.map(capa => (
                <div key={capa.capaId} className={`bg-white rounded-xl border shadow-sm p-5 ${capa.isOverdue ? "border-red-300" : "border-gray-200"}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <StatusBadge status={capa.stage} />
                        <StatusBadge status={capa.priority} />
                        {capa.isOverdue && <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded-full border border-red-200"><AlertTriangle size={10} />Overdue</span>}
                      </div>
                      <h3 className="text-sm font-semibold text-gray-800">{capa.title}</h3>
                      <div className="text-xs text-gray-400 mt-1 flex gap-3 flex-wrap">
                        {capa.department && <span>🏢 {capa.department}</span>}
                        {capa.owner && <span>👤 {capa.owner}</span>}
                        {capa.targetCompletionDate && (
                          <span className={capa.isOverdue ? "text-red-500 font-medium" : ""}>
                            📅 {new Date(capa.targetCompletionDate).toLocaleDateString()}
                            {capa.daysUntilDue !== undefined && !capa.isOverdue && capa.daysUntilDue <= 7 && ` (${capa.daysUntilDue}d left)`}
                          </span>
                        )}
                      </div>
                      {capa.rootCause && <p className="text-xs text-gray-500 mt-2 italic">Root cause: {capa.rootCause}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!["Closed"].includes(capa.stage) && (
                        <button
                          onClick={() => handleAdvanceStage(capa.capaId, capa.stage)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700"
                        >
                          Advance <ChevronRight size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                  {/* Stage progress bar */}
                  <div className="mt-3">
                    <div className="flex gap-1">
                      {STAGES.map((stage, i) => {
                        const stageIdx = STAGES.indexOf(capa.stage);
                        return (
                          <div key={stage} className={`flex-1 h-1 rounded-full ${i <= stageIdx ? "bg-indigo-500" : "bg-gray-200"}`} />
                        );
                      })}
                    </div>
                    <div className="text-xs text-gray-400 mt-1 text-right">{STAGES.indexOf(capa.stage) + 1}/{STAGES.length} stages</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

