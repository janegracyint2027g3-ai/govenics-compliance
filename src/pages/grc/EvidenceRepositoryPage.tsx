// src/pages/grc/EvidenceRepositoryPage.tsx
// Evidence Repository — Module 2 & 12
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { EmptyState } from "@/components/grc/EmptyState";
import { FolderCheck, Plus, RefreshCw, CheckCircle2, XCircle, Trash2, FileText } from "lucide-react";

interface EvidenceItem {
  evidenceId: string;
  title: string;
  fileName: string;
  fileType: string;
  regulation: string;
  department: string;
  expiryDate: string;
  status: string;
  notes: string;
  uploadedBy: string;
  uploadedAt: string;
}

const DEPARTMENTS = ["Finance", "HR", "Operations", "IT", "Legal", "Compliance", "Manufacturing"];
const REGULATIONS = ["Companies Act 2013", "SEBI (LODR) 2015", "Income Tax Act 1961", "GST Act 2017", "PF Act", "ESI Act", "DPDPA 2023"];

export default function EvidenceRepositoryPage() {
  const { company } = useAuth();
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", fileName: "", fileType: "PDF", regulation: "", department: "", expiryDate: "", notes: ""
  });

  useEffect(() => { document.title = "Evidence Repository | GOVENICS GRC"; }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/evidence-repo", { credentials: "include" });
      const json = await res.json();
      if (json.success) setItems(json.evidence || []);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchItems(); }, []);

  const handleCreate = async () => {
    if (!form.title) { setError("Title is required"); return; }
    setSubmitting(true); setError(null);
    try {
      const res = await fetch("/api/grc/evidence-repo", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (json.success) {
        setItems(prev => [json.evidence, ...prev]);
        setShowForm(false);
        setForm({ title: "", fileName: "", fileType: "PDF", regulation: "", department: "", expiryDate: "", notes: "" });
      } else setError(json.error || "Failed to upload evidence");
    } catch (e: any) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  const handleStatusUpdate = async (evidenceId: string, status: string) => {
    const res = await fetch(`/api/grc/evidence-repo/${evidenceId}`, {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const json = await res.json();
    if (json.success) setItems(prev => prev.map(i => i.evidenceId === evidenceId ? json.evidence : i));
  };

  const handleDelete = async (evidenceId: string) => {
    if (!confirm("Delete this evidence record?")) return;
    await fetch(`/api/grc/evidence-repo/${evidenceId}`, { method: "DELETE", credentials: "include" });
    setItems(prev => prev.filter(i => i.evidenceId !== evidenceId));
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-emerald-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Evidence Repository</h1>
              <p className="text-gray-500 text-sm mt-1">Compliance certificates, filings, and proof documents for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchItems} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
                <Plus size={15} />Add Evidence
              </button>
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex justify-between"><span>{error}</span><button onClick={() => setError(null)}>✕</button></div>}

          {showForm && (
            <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-800 mb-4">Register Compliance Evidence</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Evidence Title *</label>
                  <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. Form MGT-7 Filing Receipt" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">File Name</label>
                  <input value={form.fileName} onChange={e => setForm(p => ({ ...p, fileName: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="e.g. mgt7_fy25.pdf" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">File Type</label>
                  <select value={form.fileType} onChange={e => setForm(p => ({ ...p, fileType: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    {["PDF", "DOCX", "XLSX", "IMAGE", "CERTIFICATE", "URL"].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Regulation</label>
                  <select value={form.regulation} onChange={e => setForm(p => ({ ...p, regulation: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select…</option>
                    {REGULATIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
                  <select value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                    <option value="">Select…</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Expiry Date (if certificate/license)</label>
                  <input type="date" value={form.expiryDate} onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                  <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Additional details…" />
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleCreate} disabled={submitting} className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">{submitting ? "Saving…" : "Save Evidence"}</button>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-emerald-100 border-t-emerald-500 rounded-full" /></div>
          ) : items.length === 0 ? (
            <EmptyState icon={FolderCheck} title="No Evidence Uploaded" description="Register compliance certificates, statutory filings, and supporting documents for audit verification." action={{ label: "Add Evidence", onClick: () => setShowForm(true) }} />
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Evidence</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Regulation</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Department</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Expiry</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {items.map(item => {
                      const isExpired = item.expiryDate && new Date(item.expiryDate) < new Date();
                      return (
                        <tr key={item.evidenceId} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <FileText size={16} className="text-indigo-500 flex-shrink-0" />
                              <div>
                                <div className="font-medium text-gray-800">{item.title}</div>
                                <div className="text-xs text-gray-400">{item.fileName} · {item.fileType} · By {item.uploadedBy}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">{item.regulation || "—"}</td>
                          <td className="px-4 py-3 text-xs text-gray-600">{item.department || "—"}</td>
                          <td className="px-4 py-3 text-xs">
                            {item.expiryDate ? (
                              <span className={isExpired ? "text-red-600 font-semibold" : "text-gray-600"}>
                                {new Date(item.expiryDate).toLocaleDateString()} {isExpired && "(Expired)"}
                              </span>
                            ) : "—"}
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {item.status !== "Approved" && (
                                <button onClick={() => handleStatusUpdate(item.evidenceId, "Approved")} title="Approve" className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"><CheckCircle2 size={14} /></button>
                              )}
                              {item.status !== "Rejected" && (
                                <button onClick={() => handleStatusUpdate(item.evidenceId, "Rejected")} title="Reject" className="p-1.5 text-orange-600 hover:bg-orange-50 rounded"><XCircle size={14} /></button>
                              )}
                              <button onClick={() => handleDelete(item.evidenceId)} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 rounded"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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

