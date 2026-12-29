// src/pages/grc/EvidenceRepositoryPage.tsx
// Statutory Certifications & Evidence Repository — Module 2 & 12
import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { useAuth, getStoredToken } from "@/context/AuthContext";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { EmptyState } from "@/components/grc/EmptyState";
import { CERTIFICATION_CATEGORIES } from "@/utils/complianceCodes";
import {
  FolderCheck,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Trash2,
  FileText,
  Upload,
  Download,
  Award,
  ShieldCheck,
} from "lucide-react";

interface EvidenceItem {
  evidenceId: string;
  title: string;
  certificationCategory?: string;
  govtCode?: string;
  registrationNumber?: string;
  issuingAuthority?: string;
  fileName: string;
  fileType: string;
  fileSize?: string;
  fileDataUrl?: string;
  regulation: string;
  department: string;
  expiryDate: string;
  status: string;
  notes: string;
  uploadedBy: string;
  uploadedAt: string;
}

const DEPARTMENTS = ["Finance", "HR", "Operations", "IT", "Legal", "Compliance", "Manufacturing", "Food Safety / QA"];
const REGULATIONS = [
  "Income Tax Act 1961",
  "GST Act 2017",
  "MSMED Act 2006 (Udyam)",
  "Companies Act 2013 (MCA)",
  "Food Safety and Standards Act 2006 (FSSAI)",
  "Factories Act 1948",
  "EPF & MP Act 1952 / ESIC Act 1948",
  "Environment Protection Act 1986",
  "Explosives Act 1884 (PESO)",
  "DPDPA 2023",
  "SEBI (LODR) 2015",
];

function authHeaders(json = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  const token = getStoredToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

export default function EvidenceRepositoryPage() {
  const [searchParams] = useSearchParams();
  const focusObligationId = searchParams.get("obligation") || "";
  const { obligations: interrelatedObligations, summary: interrelatedSummary, industryMode } = useInterrelatedCompliance();
  const { company } = useAuth();
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [form, setForm] = useState({
    certificationCategory: CERTIFICATION_CATEGORIES[0].title,
    title: CERTIFICATION_CATEGORIES[0].subTypes[0].label,
    govtCode: CERTIFICATION_CATEGORIES[0].subTypes[0].govtCode,
    registrationNumber: "",
    issuingAuthority: CERTIFICATION_CATEGORIES[0].subTypes[0].issuingAuthority,
    fileName: "",
    fileType: "PDF",
    fileSize: "",
    fileDataUrl: "",
    regulation: "",
    department: "Compliance",
    expiryDate: "",
    notes: "",
  });

  useEffect(() => {
    document.title = "Certifications Repository | GOVENICS GRC";
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/evidence-repo", {
        credentials: "include",
        headers: authHeaders(false),
      });
      const json = await res.json();
      if (json.success) setItems(json.evidence || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const selectedCategoryDef = useMemo(
    () => CERTIFICATION_CATEGORIES.find((c) => c.title === form.certificationCategory) || CERTIFICATION_CATEGORIES[0],
    [form.certificationCategory]
  );

  const handleCategoryChange = (catTitle: string) => {
    const def = CERTIFICATION_CATEGORIES.find((c) => c.title === catTitle) || CERTIFICATION_CATEGORIES[0];
    const firstSub = def.subTypes[0];
    setForm((p) => ({
      ...p,
      certificationCategory: def.title,
      title: firstSub?.label || "",
      govtCode: firstSub?.govtCode || def.govtCode,
      issuingAuthority: firstSub?.issuingAuthority || "",
    }));
  };

  const handleSubTypeSelect = (subLabel: string) => {
    const sub = selectedCategoryDef.subTypes.find((s) => s.label === subLabel);
    setForm((p) => ({
      ...p,
      title: subLabel,
      govtCode: sub?.govtCode || selectedCategoryDef.govtCode,
      issuingAuthority: sub?.issuingAuthority || p.issuingAuthority,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setError("File size must be under 1.5 MB for inline vault storage.");
      return;
    }
    const ext = file.name.split(".").pop()?.toUpperCase() || "PDF";
    const sizeKb = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((p) => ({
        ...p,
        fileName: file.name,
        fileType: ["PDF", "DOCX", "XLSX", "PNG", "JPG", "JPEG"].includes(ext) ? (ext === "PNG" || ext === "JPG" || ext === "JPEG" ? "IMAGE" : ext) : "CERTIFICATE",
        fileSize: sizeKb,
        fileDataUrl: typeof reader.result === "string" ? reader.result : "",
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = async () => {
    if (!form.title.trim()) {
      setError("Certificate / Evidence title is required.");
      return;
    }
    if (!form.govtCode.trim()) {
      setError("Govt / Compliance Code is required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/grc/evidence-repo", {
        method: "POST",
        credentials: "include",
        headers: authHeaders(true),
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        setItems((prev) => [json.evidence, ...prev]);
        setShowForm(false);
        setForm((p) => ({
          ...p,
          registrationNumber: "",
          fileName: "",
          fileSize: "",
          fileDataUrl: "",
          expiryDate: "",
          notes: "",
        }));
      } else {
        setError(json.error || "Failed to upload evidence");
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (evidenceId: string, status: string) => {
    const res = await fetch(`/api/grc/evidence-repo/${evidenceId}`, {
      method: "PUT",
      credentials: "include",
      headers: authHeaders(true),
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (json.success) {
      setItems((prev) => prev.map((i) => (i.evidenceId === evidenceId ? json.evidence : i)));
    }
  };

  const handleDelete = async (evidenceId: string) => {
    if (!confirm("Delete this certification / evidence record?")) return;
    await fetch(`/api/grc/evidence-repo/${evidenceId}`, {
      method: "DELETE",
      credentials: "include",
      headers: authHeaders(false),
    });
    setItems((prev) => prev.filter((i) => i.evidenceId !== evidenceId));
  };

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const catOk = categoryFilter === "All" || it.certificationCategory === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        it.title?.toLowerCase().includes(q) ||
        it.govtCode?.toLowerCase().includes(q) ||
        it.registrationNumber?.toLowerCase().includes(q) ||
        it.issuingAuthority?.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [items, categoryFilter, searchQuery]);

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="risk-vault"
          title="Certifications & Evidence Vault"
          subtitle="Centralized statutory certificates, licenses, and audit proofs synchronized with Compliance Calendar, Gap Analysis, and Master Compliance."
          badgeText={industryMode === "healthcare" ? "Healthcare Certifications Vault" : "Enterprise Certifications Vault"}
          summary={interrelatedSummary}
        />

        {/* Interrelated Obligation Evidence Checklist */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                Required Statutory Evidence Mandates ({interrelatedObligations.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Directly mapped from your active Compliance Calendar &amp; Master Compliance requirements
              </p>
            </div>
            <Link to="/grc/schedules" className="text-xs font-bold text-[#2457D6] hover:underline">
              Open Compliance Calendar →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(focusObligationId
              ? interrelatedObligations.filter((o) => o.id === focusObligationId)
              : interrelatedObligations.slice(0, 6)
            ).map((o) => (
              <div
                key={o.id}
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  focusObligationId === o.id ? "border-[#2457D6] bg-[#EAF1FF]/50" : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-extrabold text-[#2457D6]">{o.statutoryCode}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-[#102D78]">
                    {o.evidenceStatus}
                  </span>
                </div>
                <div className="font-extrabold text-[#0C1B3A] line-clamp-1">{o.complianceName}</div>
                <div className="text-[10px] text-slate-600 line-clamp-2">{o.evidenceRequirement}</div>
                <div className="pt-1 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{o.isoStandard}</span>
                  <Link to={`/grc/schedules?obligation=${o.id}`} className="font-bold text-[#2457D6] hover:underline">
                    Due {o.dueDate} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Header */}
        <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>Statutory Certification &amp; Govt Code Vault · {company?.companyName || "Enterprise"}</span>
            </div>
            <h1 className="text-2xl font-extrabold font-heading mt-1">
              Certifications Repository
            </h1>
            <p className="text-xs text-blue-100 mt-1 max-w-2xl">
              Upload, code (Govt Code / Compliance Code), and verify PAN, GST, Udyam, MCA, FSSAI, Central/State licences, Financial, Insurance, and Participating Issuer documents.
            </p>
          </div>
          <div className="flex gap-2 self-start sm:self-auto">
            <button
              onClick={fetchItems}
              className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white"
              title="Refresh"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#0C2D9C] text-xs font-extrabold rounded-xl hover:bg-blue-50 shadow-sm"
            >
              <Plus size={15} /> Upload Certification / Evidence
            </button>
          </div>
        </div>

        {/* 6 Mandatory Certification Category Readiness Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CERTIFICATION_CATEGORIES.map((cat) => {
            const catItems = items.filter((i) => i.certificationCategory === cat.title);
            const approvedCount = catItems.filter((i) => i.status === "Approved").length;
            const active = categoryFilter === cat.title;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(active ? "All" : cat.title)}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  active
                    ? "bg-blue-50/90 border-[#2563EB] shadow-sm"
                    : "bg-white border-slate-200 hover:border-blue-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                    {cat.govtCode}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600 tabular-nums">
                    {catItems.length} uploaded · {approvedCount} verified
                  </span>
                </div>
                <div className="text-xs font-extrabold text-[#0C1B3A] mt-2">{cat.title}</div>
                <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">{cat.description}</div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-semibold flex justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* Upload Form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-blue-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0C1B3A]">
                  Upload Statutory Certification / Compliance Document
                </h2>
                <p className="text-xs text-slate-500">
                  Every document is tagged with a standardized Govt / Compliance Code for audit traceability
                </p>
              </div>
              <button
                onClick={() => {
                  setShowForm(false);
                }}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="sm:col-span-2 lg:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Certification Category *</label>
                <select
                  value={form.certificationCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                >
                  {CERTIFICATION_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.title}>
                      [{c.govtCode}] {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Govt / Compliance Code *</label>
                <input
                  value={form.govtCode}
                  onChange={(e) => setForm((p) => ({ ...p, govtCode: e.target.value.toUpperCase() }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold text-[#0C2D9C]"
                  placeholder="e.g. CBIC-GST-REG06"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Standard Document Preset</label>
                <select
                  value={form.title}
                  onChange={(e) => handleSubTypeSelect(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                >
                  {selectedCategoryDef.subTypes.map((st) => (
                    <option key={st.govtCode} value={st.label}>
                      {st.label} ({st.govtCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Document / Certificate Title *</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  placeholder="e.g. GST Registration Certificate"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Registration / Certificate No.</label>
                <input
                  value={form.registrationNumber}
                  onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono"
                  placeholder="e.g. 33AABCU9603R1ZM"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Issuing Authority</label>
                <input
                  value={form.issuingAuthority}
                  onChange={(e) => setForm((p) => ({ ...p, issuingAuthority: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  placeholder="e.g. CBIC / FSSAI / MCA"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Applicable Regulation</label>
                <select
                  value={form.regulation}
                  onChange={(e) => setForm((p) => ({ ...p, regulation: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="">Select regulation…</option>
                  {REGULATIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Department</label>
                <select
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Expiry / Renewal Date</label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Upload Certificate File (PDF, Image, DOCX, XLSX — max 1.5 MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0C2D9C] border border-blue-200 font-bold cursor-pointer">
                    <Upload size={14} />
                    <span>{form.fileName ? `Selected: ${form.fileName}` : "Choose File"}</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <input
                    value={form.fileName}
                    onChange={(e) => setForm((p) => ({ ...p, fileName: e.target.value }))}
                    placeholder="Or enter file reference name (e.g. udyam_cert.pdf)"
                    className="flex-1 min-w-[200px] border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Notes</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  placeholder="Additional verification details or issuer reference..."
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={submitting}
                className="px-5 py-2 bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white text-xs font-bold rounded-xl disabled:opacity-50"
              >
                {submitting ? "Uploading…" : "Save to Compliance Vault"}
              </button>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white"
            >
              <option value="All">All Certification Categories ({items.length})</option>
              {CERTIFICATION_CATEGORIES.map((c) => (
                <option key={c.id} value={c.title}>
                  [{c.govtCode}] {c.shortTitle}
                </option>
              ))}
            </select>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Govt Code, Reg No., or Title..."
              className="text-xs border border-slate-200 rounded-xl px-3 py-2 w-64"
            />
          </div>
          <span className="text-xs text-slate-500 font-semibold">
            Showing {filteredItems.length} of {items.length} documents
          </span>
        </div>

        {/* Repository Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-[#0C2D9C] rounded-full" />
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={FolderCheck}
            title="No Statutory Certifications Uploaded"
            description="Upload PAN, GST, Udyam, MCA, FSSAI, Central/State licences, Financial, Insurance, and Participating Issuer certificates with Govt Codes."
            action={{ label: "Upload First Certificate", onClick: () => setShowForm(true) }}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr>
                    <th className="px-4 py-3">Govt Code</th>
                    <th className="px-4 py-3">Certificate / Document</th>
                    <th className="px-4 py-3">Category &amp; Authority</th>
                    <th className="px-4 py-3">Reg / Cert No.</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const isExpired = item.expiryDate && new Date(item.expiryDate) < new Date();
                    return (
                      <tr key={item.evidenceId}>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                            {item.govtCode || "GOV-CMP-001"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FileText size={15} className="text-[#2563EB] shrink-0" />
                            <div>
                              <div className="font-bold text-[#0C1B3A]">{item.title}</div>
                              <div className="text-[11px] text-slate-400">
                                {item.fileName} · {item.fileType} {item.fileSize ? `(${item.fileSize})` : ""} · By {item.uploadedBy}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-700">{item.certificationCategory || item.regulation || "—"}</div>
                          <div className="text-[11px] text-slate-400">{item.issuingAuthority || item.department || "—"}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">{item.registrationNumber || "—"}</td>
                        <td className="px-4 py-3">
                          {item.expiryDate ? (
                            <span className={isExpired ? "text-rose-600 font-bold" : "text-slate-600"}>
                              {new Date(item.expiryDate).toLocaleDateString()} {isExpired && "(Expired)"}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.fileDataUrl && (
                              <a
                                href={item.fileDataUrl}
                                download={item.fileName || "certificate"}
                                title="Download File"
                                className="p-1.5 text-[#0C2D9C] hover:bg-blue-50 rounded-lg"
                              >
                                <Download size={14} />
                              </a>
                            )}
                            {item.status !== "Approved" && (
                              <button
                                onClick={() => handleStatusUpdate(item.evidenceId, "Approved")}
                                title="Verify & Approve"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                              >
                                <CheckCircle2 size={14} />
                              </button>
                            )}
                            {item.status !== "Rejected" && (
                              <button
                                onClick={() => handleStatusUpdate(item.evidenceId, "Rejected")}
                                title="Reject"
                                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"
                              >
                                <XCircle size={14} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(item.evidenceId)}
                              title="Delete"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                            >
                              <Trash2 size={14} />
                            </button>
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

        {/* Quick Compliance Notice */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-[#0C2D9C]">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span>
            Every compliance obligation and uploaded certification carries a standardized <strong>Govt / Statutory Code</strong> for MCA, GST, PAN, Udyam, FSSAI, Central/State, and Participating Issuer verification.
          </span>
        </div>
      </div>
    </Layout>
  );
}
