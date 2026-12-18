// src/pages/grc/ComplianceAssessmentsPage.tsx
// Company-wise Compliance Assessment — Module 2
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { EmptyState } from "@/components/grc/EmptyState";
import { FileText, Plus, ChevronDown, ChevronUp, Send, CheckCircle2, XCircle, RefreshCw, Trash2 } from "lucide-react";

interface AssessmentItem {
  ruleId: string;
  requirement: string;
  complianceStatus: string;
  assessmentDate: string;
  responsiblePerson: string;
  assessorName: string;
  evidenceRefs: string[];
  riskRating: string;
  comments: string;
  correctiveActionRequired: boolean;
  targetCompletionDate: string;
  naJustification: string;
}

interface Assessment {
  assessmentId: string;
  company: string;
  businessUnit: string;
  department: string;
  complianceCategory: string;
  regulation: string;
  assessmentPeriod: string;
  status: string;
  items: AssessmentItem[];
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  approvedBy?: string;
  auditTrail: Array<{ action: string; by: string; at: string; note?: string }>;
}

const DEPARTMENTS = ["Finance", "HR", "Operations", "IT", "Legal", "Compliance", "Manufacturing", "Sales", "Marketing"];
const REGULATIONS = ["Companies Act 2013", "SEBI (LODR) 2015", "Income Tax Act 1961", "GST Act 2017", "PF Act", "ESI Act", "Labour Laws", "DPDPA 2023", "FEMA", "Environmental Laws"];
const CATEGORIES = ["Statutory", "Regulatory", "Internal Policy", "Financial", "Environmental", "Data Privacy", "Labour", "Tax"];
const PERIODS = ["Q1 2025", "Q2 2025", "Q3 2025", "Q4 2025", "Annual 2025", "H1 2025", "H2 2025"];
const COMPLIANCE_STATUSES = ["Compliant", "Partially Compliant", "Non-Compliant", "Not Applicable", "Not Assessed"];
const RISK_RATINGS = ["Critical", "High", "Medium", "Low"];

const DEFAULT_REQUIREMENTS = [
  "Annual General Meeting (AGM) held within prescribed timelines",
  "Financial statements prepared and filed with Registrar",
  "Board meeting minutes documented and signed",
  "Statutory registers maintained and updated",
  "Compliance certificate obtained from Company Secretary",
];

export default function ComplianceAssessmentsPage() {
  const { company, user } = useAuth();
  const { obligations: interrelatedObligations, summary: interrelatedSummary, industryMode } = useInterrelatedCompliance();
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [form, setForm] = useState({
    businessUnit: "", department: "", complianceCategory: "", regulation: "", assessmentPeriod: "",
  });
  const [items, setItems] = useState<Partial<AssessmentItem>[]>(
    DEFAULT_REQUIREMENTS.map(req => ({
      requirement: req, complianceStatus: "Not Assessed", riskRating: "Medium",
      assessorName: user?.fullName || "", responsiblePerson: "", comments: "",
      correctiveActionRequired: false, targetCompletionDate: "", naJustification: "", evidenceRefs: []
    }))
  );

  useEffect(() => { document.title = "Compliance Assessments | GOVENICS GRC"; }, []);

  const fetchAssessments = async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/grc/assessments", { credentials: "include" });
      const json = await res.json();
      if (json.success) setAssessments(json.assessments || []);
      else setError(json.error || "Failed to load assessments");
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAssessments(); }, []);

  const handleCreate = async () => {
    if (!form.department || !form.regulation) {
      setError("Department and Regulation are required"); return;
    }
    setSubmitting(true); setError(null);
    try {
      const res = await fetch("/api/grc/assessments", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, company: company?.companyName, items })
      });
      const json = await res.json();
      if (json.success) {
        setAssessments(prev => [json.assessment, ...prev]);
        setShowForm(false);
        setForm({ businessUnit: "", department: "", complianceCategory: "", regulation: "", assessmentPeriod: "" });
      } else setError(json.error || "Failed to create");
    } catch (e: any) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  const handleStatusChange = async (assessment: Assessment, newStatus: string) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/grc/assessments/${assessment.assessmentId}`, {
        method: "PUT", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      const json = await res.json();
      if (json.success) {
        setAssessments(prev => prev.map(a => a.assessmentId === assessment.assessmentId ? json.assessment : a));
        // Auto-generate gaps if submitted
        if (newStatus === "Submitted") {
          await fetch("/api/grc/gaps/from-assessment", {
            method: "POST", credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assessment: json.assessment })
          });
        }
      }
    } catch {}
    finally { setSubmitting(false); }
  };

  const handleDelete = async (assessmentId: string) => {
    if (!confirm("Delete this assessment?")) return;
    await fetch(`/api/grc/assessments/${assessmentId}`, { method: "DELETE", credentials: "include" });
    setAssessments(prev => prev.filter(a => a.assessmentId !== assessmentId));
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <InterrelatedGrcHeader
            group="risk-vault"
            title="Audit & Assurance Assessments"
            subtitle="Statutory & ISO audit readiness assessments synchronized with Compliance Calendar, Gap Analysis, Risk Register, and Certifications Vault."
            badgeText={industryMode === "healthcare" ? "Healthcare Audit & Assurance" : "Enterprise Audit & Assurance"}
            summary={interrelatedSummary}
          />

          {/* Interrelated ISO Audit Scope Matrix */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3 text-left">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#0C1B3A]">ISO &amp; Statutory Audit Scope ({interrelatedSummary.isoScores.length} Standards)</h2>
                <p className="text-[11px] text-slate-500">Live audit readiness derived from your active compliance obligations</p>
              </div>
              <Link to="/grc/schedules" className="text-xs font-bold text-[#2457D6] hover:underline">
                View Audit Calendar →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {interrelatedSummary.isoScores.map((iso) => (
                <div key={iso.standard} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[11px] font-extrabold text-[#102D78] truncate">{iso.standard}</div>
                  <div className="text-lg font-black text-[#0C1B3A] tabular-nums">{iso.score}%</div>
                  <div className="text-[10px] text-slate-500">{iso.completed}/{iso.total} verified · {iso.overdue} overdue</div>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 pt-1">
              Active statutory obligations under audit scope: <strong className="text-[#0C1B3A]">{interrelatedObligations.length}</strong>
            </div>
          </div>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Compliance Assessments</h1>
              <p className="text-gray-500 text-sm mt-1">Create, submit and track compliance assessments for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchAssessments} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors">
                <Plus size={15} />New Assessment
              </button>
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex justify-between"><span>{error}</span><button onClick={() => setError(null)}>✕</button></div>}

          {/* Create Form */}
          {showForm && (
            <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
              <h2 className="text-base font-semibold text-gray-800 mb-5">New Compliance Assessment</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
                {[
                  { label: "Business Unit", key: "businessUnit", placeholder: "e.g. Corporate" },
                  { label: "Department *", key: "department", options: DEPARTMENTS },
                  { label: "Category", key: "complianceCategory", options: CATEGORIES },
                  { label: "Regulation *", key: "regulation", options: REGULATIONS },
                  { label: "Assessment Period", key: "assessmentPeriod", options: PERIODS },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{f.label}</label>
                    {f.options ? (
                      <select value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                        <option value="">Select…</option>
                        {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.placeholder} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                    )}
                  </div>
                ))}
              </div>

              {/* Requirements / Items */}
              <div className="border border-gray-100 rounded-xl overflow-hidden mb-5">
                <div className="bg-gray-50 px-4 py-2.5 flex justify-between items-center">
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Compliance Requirements ({items.length})</span>
                  <button onClick={() => setItems(p => [...p, { requirement: "", complianceStatus: "Not Assessed", riskRating: "Medium", assessorName: user?.fullName || "", comments: "", correctiveActionRequired: false, evidenceRefs: [] }])} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">+ Add Row</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-56">Requirement</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Risk</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Responsible</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Comments</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">CAPA?</th>
                        <th className="px-3 py-2 w-8"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50">
                          <td className="px-3 py-2">
                            <input value={item.requirement || ""} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, requirement: e.target.value } : x))} className="w-full text-xs border border-gray-100 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-400 focus:border-transparent" placeholder="Requirement…" />
                          </td>
                          <td className="px-3 py-2">
                            <select value={item.complianceStatus || "Not Assessed"} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, complianceStatus: e.target.value } : x))} className="text-xs border border-gray-100 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-400">
                              {COMPLIANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <select value={item.riskRating || "Medium"} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, riskRating: e.target.value } : x))} className="text-xs border border-gray-100 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-400">
                              {RISK_RATINGS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input value={item.responsiblePerson || ""} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, responsiblePerson: e.target.value } : x))} className="w-24 text-xs border border-gray-100 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-400" placeholder="Person…" />
                          </td>
                          <td className="px-3 py-2">
                            <input value={item.comments || ""} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, comments: e.target.value } : x))} className="w-32 text-xs border border-gray-100 rounded px-2 py-1 focus:ring-1 focus:ring-indigo-400" placeholder="Notes…" />
                          </td>
                          <td className="px-3 py-2 text-center">
                            <input type="checkbox" checked={!!item.correctiveActionRequired} onChange={e => setItems(p => p.map((x, i) => i === idx ? { ...x, correctiveActionRequired: e.target.checked } : x))} className="w-3.5 h-3.5 text-indigo-600" />
                          </td>
                          <td className="px-3 py-2">
                            <button onClick={() => setItems(p => p.filter((_, i) => i !== idx))} className="text-gray-300 hover:text-red-500"><Trash2 size={12} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={handleCreate} disabled={submitting} className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                  {submitting ? "Saving…" : "Save as Draft"}
                </button>
              </div>
            </div>
          )}

          {/* Assessments List */}
          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" /></div>
          ) : assessments.length === 0 ? (
            <EmptyState icon={FileText} title="No Assessments Yet" description="Create your first compliance assessment to track your regulatory obligations." action={{ label: "Create Assessment", onClick: () => setShowForm(true) }} />
          ) : (
            <div className="space-y-4">
              {assessments.map(a => (
                <div key={a.assessmentId} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StatusBadge status={a.status} />
                        <span className="text-sm font-semibold text-gray-800">{a.regulation || "Regulation"}</span>
                        {a.department && <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{a.department}</span>}
                        {a.assessmentPeriod && <span className="text-xs text-gray-400">{a.assessmentPeriod}</span>}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        By {a.createdByName} · {new Date(a.createdAt).toLocaleDateString()} · {a.items?.length || 0} requirements
                        {a.items && a.items.length > 0 && (
                          <span className="ml-2 text-emerald-600 font-medium">
                            {Math.round((a.items.filter(i => i.complianceStatus === "Compliant").length / a.items.length) * 100)}% compliant
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {a.status === "Draft" && (
                        <button onClick={() => handleStatusChange(a, "Submitted")} disabled={submitting} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700">
                          <Send size={12} />Submit
                        </button>
                      )}
                      {a.status === "Submitted" && (
                        <button onClick={() => handleStatusChange(a, "Under Review")} disabled={submitting} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-xs font-medium rounded-lg hover:bg-purple-700">
                          Start Review
                        </button>
                      )}
                      {a.status === "Under Review" && (
                        <>
                          <button onClick={() => handleStatusChange(a, "Approved")} disabled={submitting} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700"><CheckCircle2 size={12} />Approve</button>
                          <button onClick={() => handleStatusChange(a, "Rejected")} disabled={submitting} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700"><XCircle size={12} />Reject</button>
                        </>
                      )}
                      <button onClick={() => setExpandedId(expandedId === a.assessmentId ? null : a.assessmentId)} className="p-2 text-gray-400 hover:text-gray-600 border border-gray-100 rounded-lg">
                        {expandedId === a.assessmentId ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
                      <button onClick={() => handleDelete(a.assessmentId)} className="p-2 text-gray-300 hover:text-red-500 border border-gray-100 rounded-lg"><Trash2 size={15} /></button>
                    </div>
                  </div>

                  {expandedId === a.assessmentId && (
                    <div className="border-t border-gray-100 px-5 py-4">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">Requirement</th>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">Status</th>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">Risk</th>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">Responsible</th>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">CAPA</th>
                              <th className="px-3 py-2 text-left text-gray-500 font-medium">Comments</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {a.items?.map((item, i) => (
                              <tr key={i} className="hover:bg-gray-50/50">
                                <td className="px-3 py-2 text-gray-700 max-w-xs">{item.requirement}</td>
                                <td className="px-3 py-2"><StatusBadge status={item.complianceStatus} /></td>
                                <td className="px-3 py-2"><StatusBadge status={item.riskRating} /></td>
                                <td className="px-3 py-2 text-gray-500">{item.responsiblePerson || "—"}</td>
                                <td className="px-3 py-2 text-center">{item.correctiveActionRequired ? <span className="text-orange-500 font-bold">✓</span> : "—"}</td>
                                <td className="px-3 py-2 text-gray-500 max-w-xs truncate">{item.comments || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {/* Audit trail */}
                      {a.auditTrail?.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Audit Trail</p>
                          <div className="space-y-1">
                            {a.auditTrail.map((t, i) => (
                              <div key={i} className="text-xs text-gray-500 flex gap-2">
                                <span className="text-gray-400">{new Date(t.at).toLocaleString()}</span>
                                <span className="font-medium text-gray-600">{t.by}</span>
                                <span>{t.action.replace(/_/g, " ")}</span>
                                {t.note && <span className="text-gray-400 italic">{t.note}</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

