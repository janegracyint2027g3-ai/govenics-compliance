// src/pages/grc/RiskAssessmentPage.tsx
// Risk Register with 5×5 heatmap — Module 4
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { RiskMatrix } from "@/components/grc/RiskMatrix";
import { EmptyState } from "@/components/grc/EmptyState";
import { TrendingUp, Plus, RefreshCw, Trash2 } from "lucide-react";

interface RiskItem {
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

const CATEGORIES = ["Compliance", "Financial", "Operational", "Reputational", "Strategic", "Legal", "Environmental", "IT/Cyber", "HR"];
const DEPARTMENTS = ["Finance", "HR", "Operations", "IT", "Legal", "Compliance", "Manufacturing"];
const TREATMENT_STRATEGIES = ["Accept", "Mitigate", "Transfer", "Avoid"];

export default function RiskAssessmentPage() {
  const { company } = useAuth();
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [heatmap, setHeatmap] = useState<any[][]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", category: "Compliance", department: "", regulation: "",
    likelihood: 3, impact: 3, owner: "", status: "Open", treatmentStrategy: "Mitigate", treatmentNotes: ""
  });

  useEffect(() => { document.title = "Risk Register | GOVENICS GRC"; }, []);

  const fetchRisks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/risk-items", { credentials: "include" });
      const json = await res.json();
      if (json.success) { setRisks(json.risks || []); setHeatmap(json.heatmap || []); }
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRisks(); }, []);

  const handleCreate = async () => {
    if (!form.title) { setError("Title is required"); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/grc/risk-items", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) {
        setRisks(prev => [json.risk, ...prev]);
        setShowForm(false);
        setForm({ title: "", description: "", category: "Compliance", department: "", regulation: "", likelihood: 3, impact: 3, owner: "", status: "Open", treatmentStrategy: "Mitigate", treatmentNotes: "" });
        fetchRisks(); // refresh heatmap
      } else setError(json.error || "Failed");
    } catch (e: any) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (riskId: string) => {
    if (!confirm("Delete this risk?")) return;
    await fetch(`/api/grc/risk-items/${riskId}`, { method: "DELETE", credentials: "include" });
    setRisks(prev => prev.filter(r => r.riskId !== riskId));
  };

  const riskScore = form.likelihood * form.impact;
  const riskLevel = riskScore <= 4 ? "Low" : riskScore <= 9 ? "Medium" : riskScore <= 16 ? "High" : "Critical";

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-red-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Risk Register</h1>
              <p className="text-gray-500 text-sm mt-1">5×5 Risk matrix for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchRisks} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
                <Plus size={15} />Add Risk
              </button>
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex justify-between"><span>{error}</span><button onClick={() => setError(null)}>✕</button></div>}

          {/* Risk Matrix */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-6">Risk Heat Map</h3>
            <RiskMatrix heatmap={heatmap} />
          </div>

          {/* Add form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-800 mb-5">New Risk Item</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Risk Title *</label>
                  <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="Describe the risk…" />
                </div>
                {[
                  { label: "Category", key: "category", options: CATEGORIES },
                  { label: "Department", key: "department", options: DEPARTMENTS },
                  { label: "Treatment Strategy", key: "treatmentStrategy", options: TREATMENT_STRATEGIES },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{f.label}</label>
                    <select value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
                      {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Risk Owner</label>
                  <input value={form.owner} onChange={e => setForm(p => ({ ...p, owner: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="Name…" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Likelihood (1–5): <strong>{form.likelihood}</strong></label>
                  <input type="range" min={1} max={5} value={form.likelihood} onChange={e => setForm(p => ({ ...p, likelihood: parseInt(e.target.value) }))} className="w-full accent-indigo-600" />
                  <div className="flex justify-between text-xs text-gray-400 mt-1"><span>Rare</span><span>Almost Certain</span></div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Impact (1–5): <strong>{form.impact}</strong></label>
                  <input type="range" min={1} max={5} value={form.impact} onChange={e => setForm(p => ({ ...p, impact: parseInt(e.target.value) }))} className="w-full accent-indigo-600" />
                  <div className="flex justify-between text-xs text-gray-400 mt-1"><span>Negligible</span><span>Catastrophic</span></div>
                </div>
              </div>
              <div className="flex items-center gap-4 mb-5">
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-2">
                  <span className="text-xs text-gray-500">Computed Risk Score: </span>
                  <strong className="text-gray-800">{riskScore}</strong>
                  <span className="ml-2"><StatusBadge status={riskLevel} /></span>
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleCreate} disabled={submitting} className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">{submitting ? "Saving…" : "Add Risk"}</button>
              </div>
            </div>
          )}

          {/* Risk list */}
          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-red-100 border-t-red-500 rounded-full" /></div>
          ) : risks.length === 0 ? (
            <EmptyState icon={TrendingUp} title="No Risks Registered" description="Add risks manually or they'll appear automatically when high-risk gaps are identified." action={{ label: "Add Risk", onClick: () => setShowForm(true) }} />
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-5 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700">Risk Register ({risks.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Risk Title</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Level</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Score</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">L×I</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Owner</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Strategy</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Status</th>
                      <th className="px-4 py-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {risks.map(r => (
                      <tr key={r.riskId} className="hover:bg-gray-50/50">
                        <td className="px-4 py-3 font-medium text-gray-800 max-w-xs truncate">{r.title}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.riskLevel} /></td>
                        <td className="px-4 py-3 font-bold text-gray-700">{r.riskScore}</td>
                        <td className="px-4 py-3 text-gray-500">{r.likelihood}×{r.impact}</td>
                        <td className="px-4 py-3 text-gray-600">{r.category}</td>
                        <td className="px-4 py-3 text-gray-600">{r.owner || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{r.treatmentStrategy}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                        <td className="px-4 py-3"><button onClick={() => handleDelete(r.riskId)} className="text-gray-300 hover:text-red-500"><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

