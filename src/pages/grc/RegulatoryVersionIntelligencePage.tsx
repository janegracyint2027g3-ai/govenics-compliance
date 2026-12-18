// src/pages/grc/RegulatoryVersionIntelligencePage.tsx
// Regulatory Version Intelligence Dashboard — Phase 7
import { useState, useEffect, useMemo } from "react";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { StatusBadge } from "@/components/grc/StatusBadge";
import {
  GitCompare,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Filter,
  History,
  ShieldCheck,
} from "lucide-react";

interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: string;
  official_amendment_number?: string;
  publication_date?: string;
  effective_date?: string;
  detection_date?: string;
  change_type: string;
  change_summary?: string;
  approval_status: string;
  is_current: number | boolean;
  comparison_json?: string | Record<string, any>;
  created_at: string;
}

interface SemanticChange {
  id: string;
  section_reference: string;
  change_category: string;
  old_content: string;
  new_content: string;
  impact_description: string;
  confidence_score: number;
  source_evidence: string;
}

interface VersionedDocument {
  id: string;
  document_code: string;
  document_name: string;
  issuing_authority: string;
  jurisdiction: string;
  state?: string;
  document_type: string;
  source_url?: string;
  lifecycle_status: string;
  metadata?: { offering?: string; industry?: string; government_level?: string };
  current_version?: DocumentVersion | null;
  previous_version?: DocumentVersion | null;
  versions: DocumentVersion[];
  changes: SemanticChange[];
}

export default function RegulatoryVersionIntelligencePage() {
  const { summary: interrelatedSummary, industryMode } = useInterrelatedCompliance();
  const [documents, setDocuments] = useState<VersionedDocument[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Filters
  const [govLevel, setGovLevel] = useState("all");
  const [authorityFilter, setAuthorityFilter] = useState("all");
  const [industryFilter, setIndustryFilter] = useState("all");
  const [docTypeFilter, setDocTypeFilter] = useState("all");
  const [changeTypeFilter, setChangeTypeFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [pubDateFilter, setPubDateFilter] = useState("");

  useEffect(() => {
    document.title = "Regulatory Version Intelligence | GOVENICS GRC";
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [docsRes, sumRes] = await Promise.all([
        fetch("/api/versioning/documents", { credentials: "include" }),
        fetch("/api/versioning/summary", { credentials: "include" }),
      ]);
      const docsJson = await docsRes.json();
      const sumJson = await sumRes.json();
      if (docsJson.success && Array.isArray(docsJson.documents)) {
        setDocuments(docsJson.documents);
        if (docsJson.documents.length > 0 && !selectedDocId) {
          const first = docsJson.documents[0];
          setSelectedDocId(first.id);
          setSelectedVersionId(first.current_version?.id || first.versions?.[0]?.id || null);
        }
      }
      if (sumJson.success && sumJson.kpis) {
        setLastSync(sumJson.kpis.last_successful_synchronization || null);
      }
    } catch (e) {
      console.error("Failed to load versioning intelligence:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const authorities = useMemo(
    () => Array.from(new Set(documents.map((d) => d.issuing_authority).filter(Boolean))),
    [documents]
  );
  const industries = useMemo(
    () => Array.from(new Set(documents.map((d) => d.metadata?.industry).filter(Boolean) as string[])),
    [documents]
  );
  const docTypes = useMemo(
    () => Array.from(new Set(documents.map((d) => d.document_type).filter(Boolean))),
    [documents]
  );

  const filteredDocs = useMemo(() => {
    return documents.filter((d) => {
      const level = d.metadata?.government_level || (d.state ? "State" : "Central");
      if (govLevel !== "all" && level.toLowerCase() !== govLevel) return false;
      if (authorityFilter !== "all" && d.issuing_authority !== authorityFilter) return false;
      if (industryFilter !== "all" && d.metadata?.industry !== industryFilter) return false;
      if (docTypeFilter !== "all" && d.document_type !== docTypeFilter) return false;
      if (changeTypeFilter !== "all" && d.current_version?.change_type !== changeTypeFilter) return false;
      if (approvalFilter !== "all" && d.current_version?.approval_status !== approvalFilter) return false;
      if (pubDateFilter && !(d.current_version?.publication_date || "").startsWith(pubDateFilter)) return false;
      return true;
    });
  }, [documents, govLevel, authorityFilter, industryFilter, docTypeFilter, changeTypeFilter, approvalFilter, pubDateFilter]);

  const kpis = useMemo(() => {
    const allVersions = documents.flatMap((d) => d.versions || []);
    return {
      totalDocs: documents.length,
      totalVersions: allVersions.length,
      newAmendments: allVersions.filter((v) =>
        ["MINOR_AMENDMENT", "MAJOR_REVISION", "CONSOLIDATED"].includes(v.change_type)
      ).length,
      docsWithChanges: documents.filter((d) => (d.versions || []).some((v) => v.change_type !== "INITIAL")).length,
      pendingApprovals: allVersions.filter((v) => v.approval_status === "PENDING_APPROVAL").length,
      repealedSuperseded: documents.filter((d) => ["REPEALED", "SUPERSEDED"].includes(d.lifecycle_status)).length,
    };
  }, [documents]);

  const selectedDoc = useMemo(
    () => documents.find((d) => d.id === selectedDocId) || filteredDocs[0] || null,
    [documents, filteredDocs, selectedDocId]
  );

  const selectedVersion = useMemo(() => {
    if (!selectedDoc) return null;
    return (
      selectedDoc.versions.find((v) => v.id === selectedVersionId) ||
      selectedDoc.current_version ||
      selectedDoc.versions[selectedDoc.versions.length - 1] ||
      null
    );
  }, [selectedDoc, selectedVersionId]);

  const comparisonReport = useMemo(() => {
    if (!selectedVersion?.comparison_json) return null;
    try {
      return typeof selectedVersion.comparison_json === "string"
        ? JSON.parse(selectedVersion.comparison_json)
        : selectedVersion.comparison_json;
    } catch {
      return null;
    }
  }, [selectedVersion]);

  const handleReviewAction = async (action: "APPROVED" | "REJECTED" | "CORRECTION_REQUESTED") => {
    if (!selectedVersion) return;
    setActionMessage(null);
    try {
      const res = await fetch("/api/versioning/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          versionId: selectedVersion.id,
          action,
          comments: reviewComment,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setActionMessage(json.message || `Updated to ${action}`);
        setReviewComment("");
        fetchData();
      } else {
        setActionMessage(json.error || "Action failed");
      }
    } catch (e: any) {
      setActionMessage(e?.message || "Network error");
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <InterrelatedGrcHeader
            group="intelligence"
            title="Regulatory Version Intelligence"
            subtitle="Track statutory rule revisions, amendment diffs, and impact assessments synchronized with your Master Compliance and Compliance Calendar."
            badgeText={industryMode === "healthcare" ? "Healthcare Version Intelligence" : "Enterprise Version Intelligence"}
            summary={interrelatedSummary}
          />
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full mb-2">
                <ShieldCheck size={14} /> Regulatory Version Intelligence
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Regulatory Version Intelligence</h1>
              <p className="text-gray-500 text-sm mt-1">
                Automated version detection, structural comparison, amendment timelines &amp; approval governance
              </p>
            </div>
            <button
              onClick={fetchData}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* 7 KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Total Regulatory Documents", value: kpis.totalDocs, cls: "bg-white border-gray-200 text-gray-900" },
              { label: "Total Versions", value: kpis.totalVersions, cls: "bg-white border-gray-200 text-indigo-700" },
              { label: "New Amendments Detected", value: kpis.newAmendments, cls: "bg-amber-50 border-amber-200 text-amber-800" },
              { label: "Documents With Changes", value: kpis.docsWithChanges, cls: "bg-blue-50 border-blue-200 text-blue-800" },
              { label: "Pending Approvals", value: kpis.pendingApprovals, cls: "bg-orange-50 border-orange-200 text-orange-800" },
              { label: "Repealed / Superseded", value: kpis.repealedSuperseded, cls: "bg-red-50 border-red-200 text-red-800" },
              {
                label: "Last Successful Sync",
                value: lastSync ? new Date(lastSync).toLocaleDateString() : "—",
                cls: "bg-emerald-50 border-emerald-200 text-emerald-800",
              },
            ].map((card) => (
              <div key={card.label} className={`rounded-xl border p-3.5 shadow-sm ${card.cls}`}>
                <div className="text-xl font-bold">{card.value}</div>
                <div className="text-[11px] font-medium opacity-80 mt-1 leading-tight">{card.label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 uppercase tracking-wider">
              <Filter size={14} /> Filters
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              <select value={govLevel} onChange={(e) => setGovLevel(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">Central &amp; State Gov</option>
                <option value="central">Central Government</option>
                <option value="state">State Government</option>
              </select>
              <select value={authorityFilter} onChange={(e) => setAuthorityFilter(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">All Authorities</option>
                {authorities.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <select value={industryFilter} onChange={(e) => setIndustryFilter(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">All Industries</option>
                {industries.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
              <select value={docTypeFilter} onChange={(e) => setDocTypeFilter(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">All Document Types</option>
                {docTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={changeTypeFilter} onChange={(e) => setChangeTypeFilter(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">All Change Types</option>
                {["INITIAL", "MINOR_AMENDMENT", "MAJOR_REVISION", "CONSOLIDATED", "REPEALED", "SUPERSEDED"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={approvalFilter} onChange={(e) => setApprovalFilter(e.target.value)} className="text-xs border rounded-lg px-2.5 py-2 bg-white">
                <option value="all">All Approval Statuses</option>
                {["PENDING_APPROVAL", "APPROVED", "REJECTED", "CORRECTION_REQUESTED"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="date"
                value={pubDateFilter}
                onChange={(e) => setPubDateFilter(e.target.value)}
                className="text-xs border rounded-lg px-2.5 py-2 bg-white"
                aria-label="Publication Date"
              />
            </div>
          </div>

          {/* Version History Explorer */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <FileText size={16} className="text-indigo-600" /> Version History Explorer
              </h2>
              <span className="text-xs text-gray-500">{filteredDocs.length} documents</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-xs">
                <thead className="bg-gray-50 text-gray-600 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Document Name</th>
                    <th className="px-4 py-3 text-left">Authority</th>
                    <th className="px-4 py-3 text-left">Jurisdiction</th>
                    <th className="px-4 py-3 text-left">Current</th>
                    <th className="px-4 py-3 text-left">Previous</th>
                    <th className="px-4 py-3 text-left">Publication Date</th>
                    <th className="px-4 py-3 text-left">Effective Date</th>
                    <th className="px-4 py-3 text-left">Change Type</th>
                    <th className="px-4 py-3 text-left">Approval Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {loading ? (
                    <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Loading regulatory version history...</td></tr>
                  ) : filteredDocs.length === 0 ? (
                    <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">No versioned regulatory documents match the active filters.</td></tr>
                  ) : (
                    filteredDocs.map((doc) => {
                      const isSelected = selectedDoc?.id === doc.id;
                      return (
                        <tr
                          key={doc.id}
                          onClick={() => {
                            setSelectedDocId(doc.id);
                            setSelectedVersionId(doc.current_version?.id || doc.versions[doc.versions.length - 1]?.id || null);
                          }}
                          className={`cursor-pointer hover:bg-indigo-50/40 ${isSelected ? "bg-indigo-50/70" : ""}`}
                        >
                          <td className="px-4 py-3 font-medium text-gray-900">{doc.document_name}</td>
                          <td className="px-4 py-3 text-gray-600">{doc.issuing_authority}</td>
                          <td className="px-4 py-3 text-gray-600">{doc.jurisdiction}</td>
                          <td className="px-4 py-3 font-semibold text-indigo-700">{doc.current_version?.version_number || "—"}</td>
                          <td className="px-4 py-3 text-gray-500">{doc.previous_version?.version_number || "—"}</td>
                          <td className="px-4 py-3 text-gray-600">{doc.current_version?.publication_date || "—"}</td>
                          <td className="px-4 py-3 text-gray-600">{doc.current_version?.effective_date || "—"}</td>
                          <td className="px-4 py-3">{doc.current_version?.change_type || "—"}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={doc.current_version?.approval_status || "PENDING_APPROVAL"} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedDoc && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Document Comparison Viewer (2 cols) */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <GitCompare size={16} className="text-indigo-600" /> Document Comparison Viewer
                    </h2>
                    <p className="text-xs text-gray-500">
                      {selectedDoc.document_name} — {selectedVersion?.version_number}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Added</span>
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-800">Deleted</span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Modified</span>
                  </div>
                </div>

                {/* Side-by-side line diff */}
                <div className="border rounded-lg overflow-hidden max-h-96 overflow-y-auto text-xs font-mono">
                  {comparisonReport?.line_diff && comparisonReport.line_diff.length > 0 ? (
                    comparisonReport.line_diff.map((row: any, idx: number) => {
                      const cls =
                        row.type === "added"
                          ? "bg-emerald-50 text-emerald-900"
                          : row.type === "deleted"
                          ? "bg-red-50 text-red-900"
                          : row.type === "modified"
                          ? "bg-amber-50 text-amber-900"
                          : "bg-white text-gray-700";
                      return (
                        <div key={idx} className={`grid grid-cols-2 border-b border-gray-100 ${cls}`}>
                          <div className="p-2 border-r border-gray-100 whitespace-pre-wrap break-words">
                            {row.old_line || <span className="opacity-30">—</span>}
                          </div>
                          <div className="p-2 whitespace-pre-wrap break-words">
                            {row.new_line || <span className="opacity-30">—</span>}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-center text-gray-400">
                      Select a version with recorded diffs to inspect side-by-side changes.
                    </div>
                  )}
                </div>

                {/* Section-level semantic differences */}
                {selectedDoc.changes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Section-Level Semantic Differences</h3>
                    <div className="space-y-2">
                      {selectedDoc.changes.slice(0, 8).map((c) => (
                        <div key={c.id} className="p-3 rounded-lg border border-gray-200 bg-slate-50 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-gray-900">{c.section_reference}</span>
                            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-medium">{c.change_category}</span>
                          </div>
                          <p className="text-gray-700">{c.impact_description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Amendment Timeline + Approval Management */}
              <div className="space-y-6">
                {/* Amendment Timeline */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
                  <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                    <History size={16} className="text-indigo-600" /> Amendment Timeline
                  </h2>
                  <div className="space-y-3">
                    {selectedDoc.versions.map((v) => (
                      <div
                        key={v.id}
                        onClick={() => setSelectedVersionId(v.id)}
                        className={`p-3 rounded-lg border cursor-pointer text-xs ${
                          selectedVersion?.id === v.id ? "border-indigo-400 bg-indigo-50/50" : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900">{v.version_number}</span>
                          <StatusBadge status={v.approval_status} />
                        </div>
                        <div className="text-gray-600 mt-1">{v.change_type}</div>
                        <div className="text-gray-400 mt-0.5 flex items-center gap-1">
                          <Clock size={11} /> {v.publication_date || v.created_at.slice(0, 10)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Approval Management */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
                  <h2 className="text-base font-semibold text-gray-900">Approval Management</h2>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Add reviewer comments or legal verification notes..."
                    rows={3}
                    className="w-full text-xs border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleReviewAction("APPROVED")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg"
                    >
                      <CheckCircle2 size={14} /> Approve Version
                    </button>
                    <button
                      onClick={() => handleReviewAction("CORRECTION_REQUESTED")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-lg"
                    >
                      <AlertCircle size={14} /> Request Correction
                    </button>
                    <button
                      onClick={() => handleReviewAction("REJECTED")}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                  {actionMessage && (
                    <div className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
                      {actionMessage}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
