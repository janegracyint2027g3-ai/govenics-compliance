import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { IcpChecklistGeneratorPanel } from "@/components/compliance/IcpChecklistGeneratorPanel";
import { ComplianceEnquirySection } from "@/components/compliance/ComplianceEnquirySection";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  Sparkles,
  Search,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Printer,
  ArrowLeft,
  ShieldAlert,
  MessageSquarePlus,
  Send,
} from "lucide-react";

interface ChecklistItem {
  ruleId: string;
  category: string;
  title: string;
  legislation: string;
  jurisdiction: string;
  authority: string;
  whyApplies: string;
  description: string;
  documentation: string;
  recommendedAction?: string;
  frequency: string;
  deadline: string;
  officialUrl?: string;
  sourceUrl?: string;
  regulatoryReference?: string;
  requirementType?: string;
  priority: "Critical" | "High" | "Medium" | "Low";
  status: "Not Started" | "In Progress" | "Completed" | "Overdue" | "Not Applicable" | "Under Review";
  notes?: string;
  internalDeadline?: string;
  jiraIssueKey?: string | null;
  updatedAt?: string;
}

interface ChecklistSummary {
  totalItems: number;
  completedItems: number;
  inProgressItems: number;
  overdueItems?: number;
  underReviewItems?: number;
  notStartedItems: number;
  criticalPriorityTotal?: number;
  highPriorityTotal: number;
  highPriorityCompleted: number;
  completionPercentage: number;
  generatedAt: string;
}

export default function ComplianceAssessmentPage() {
  const { company } = useAuth();

  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [summary, setSummary] = useState<ChecklistSummary | null>(null);
  const [icpLabel, setIcpLabel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [jiraSyncing, setJiraSyncing] = useState<boolean>(false);
  const [showGeneratorPanel, setShowGeneratorPanel] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedPriority, setSelectedPriority] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Expanded items state (for viewing notes, docs & "Why this applies")
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [whyExpanded, setWhyExpanded] = useState<Record<string, boolean>>({});

  // Track pending unsaved edits { ruleId: { notes, internalDeadline } }
  const [pendingEdits, setPendingEdits] = useState<Record<string, Partial<ChecklistItem>>>({});

  useEffect(() => {
    document.title = "Intelligent Statutory Compliance Checklist | GOVENICS";
  }, []);

  const fetchChecklist = useCallback(async (syncJira = true) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/compliance/checklist${syncJira ? "?syncJira=1" : ""}`, {
        credentials: "include",
      });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        setItems(json.checklist.items || []);
        setSummary(json.checklist.summary || null);
        setIcpLabel(json.checklist.icpProfile?.icpLabel || null);
      } else {
        setItems([]);
        setSummary(null);
        setIcpLabel(null);
      }
    } catch (err) {
      console.error("Failed to load checklist", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChecklist();
  }, [fetchChecklist]);

  const handleGenerated = (checklist: any) => {
    setItems(checklist.items || []);
    setSummary(checklist.summary || null);
    setIcpLabel(checklist.icpProfile?.icpLabel || null);
    setPendingEdits({});
    setShowGeneratorPanel(false);
    setSaveToast("Personalized ICP compliance checklist generated and synced across all GRC modules.");
    setTimeout(() => setSaveToast(null), 4000);
  };

  const toggleExpanded = (ruleId: string) => {
    setExpandedItems((prev) => ({ ...prev, [ruleId]: !prev[ruleId] }));
  };

  const toggleWhyExpanded = (ruleId: string) => {
    setWhyExpanded((prev) => ({ ...prev, [ruleId]: !prev[ruleId] }));
  };

  // Handle status change (auto-saves immediately so dashboard & GRC pages stay in sync)
  const handleStatusChange = async (ruleId: string, newStatus: ChecklistItem["status"]) => {
    setItems((prev) =>
      prev.map((it) => (it.ruleId === ruleId ? { ...it, status: newStatus } : it))
    );
    setPendingEdits((prev) => {
      const next = { ...prev };
      if (next[ruleId]) {
        const { status: _removed, ...rest } = next[ruleId];
        if (Object.keys(rest).length === 0) delete next[ruleId];
        else next[ruleId] = rest;
      }
      return next;
    });

    try {
      const res = await fetch("/api/compliance/checklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemUpdates: [{ ruleId, status: newStatus }] }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        setItems(json.checklist.items || []);
        setSummary(json.checklist.summary || null);
        const jiraNote =
          Array.isArray(json.jiraPushes) && json.jiraPushes.length > 0
            ? ` & Jira (${json.jiraPushes.join(", ")})`
            : "";
        setSaveToast(`Status updated to "${newStatus}" and synced across GRC pages${jiraNote}.`);
        setTimeout(() => setSaveToast(null), 3000);
      }
    } catch (err) {
      console.error("Failed to auto-save status change", err);
    }
  };

  const handleNotesChange = (ruleId: string, notes: string) => {
    setItems((prev) =>
      prev.map((it) => (it.ruleId === ruleId ? { ...it, notes } : it))
    );
    setPendingEdits((prev) => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], notes },
    }));
  };

  const handleDeadlineChange = (ruleId: string, internalDeadline: string) => {
    setItems((prev) =>
      prev.map((it) => (it.ruleId === ruleId ? { ...it, internalDeadline } : it))
    );
    setPendingEdits((prev) => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], internalDeadline },
    }));
  };

  const handleSaveChanges = async () => {
    const updates = Object.entries(pendingEdits).map(([ruleId, edit]) => ({
      ruleId,
      ...edit,
    }));
    if (updates.length === 0) return;

    setIsSaving(true);
    try {
      const res = await fetch("/api/compliance/checklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemUpdates: updates }),
      });
      const json = await res.json();
      if (json.success && json.checklist) {
        setItems(json.checklist.items || []);
        setSummary(json.checklist.summary || null);
        setPendingEdits({});
        setSaveToast("Notes & target deadlines saved.");
        setTimeout(() => setSaveToast(null), 3000);
      }
    } catch (err) {
      console.error("Failed to save changes", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncJiraChecklist = async () => {
    setJiraSyncing(true);
    try {
      const res = await fetch("/api/compliance/checklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syncAllToJira: true }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        setItems(json.checklist.items || []);
        setSummary(json.checklist.summary || null);
        await fetchChecklist(true);
        setSaveToast(json.message || "Checklist synced with Jira Project GV.");
        setTimeout(() => setSaveToast(null), 4000);
      }
    } catch (err) {
      console.error("Failed to sync checklist to Jira", err);
    } finally {
      setJiraSyncing(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => set.add(it.category));
    return ["All", ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (selectedPriority !== "All" && item.priority !== selectedPriority) return false;
      if (selectedStatus !== "All" && item.status !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchLegislation = item.legislation.toLowerCase().includes(q);
        const matchAuthority = item.authority.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        if (!matchTitle && !matchLegislation && !matchAuthority && !matchDesc) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedPriority, selectedStatus, searchQuery]);

  const hasPendingChanges = Object.keys(pendingEdits).length > 0;
  const criticalCount = summary?.criticalPriorityTotal ?? items.filter((i) => i.priority === "Critical").length;
  const overdueCount = summary?.overdueItems ?? items.filter((i) => i.status === "Overdue").length;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 pt-6 pb-16 print:bg-white print:pt-4 print:pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

          {/* ─── Organization & Compliance Profile Section ─── */}
          <div className="print:hidden">
            <OrganizationProfileBanner onProfileUpdated={fetchChecklist} />
          </div>

          {/* ─── Breadcrumb & Header ─── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-left border-b border-slate-200 pb-5 print:border-none">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Link to="/dashboard" className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>
                <span className="text-slate-300">/</span>
                <span className="text-xs font-bold text-blue-600">ICP Compliance Checklist</span>
                {icpLabel && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-bold text-[#0C2D9C]">
                    ICP: {icpLabel}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-heading text-slate-900">
                Statutory Compliance Assessment &amp; Checklist
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Personalized obligations calibrated for{" "}
                <span className="text-slate-800 font-bold">{company?.companyName || "Your Organisation"}</span>.
              </p>
            </div>

            {/* Header Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              {hasPendingChanges && (
                <button
                  onClick={handleSaveChanges}
                  disabled={isSaving}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSaving ? "Saving..." : `Save Notes (${Object.keys(pendingEdits).length})`}</span>
                </button>
              )}

              {items.length > 0 && (
                <>
                  <button
                    onClick={handleSyncJiraChecklist}
                    disabled={jiraSyncing}
                    className="px-4 py-2.5 bg-[#0C2D9C] hover:bg-[#1D4ED8] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{jiraSyncing ? "Syncing Jira..." : "Sync Checklist with Jira (GV)"}</span>
                  </button>
                  <button
                    onClick={() => setShowGeneratorPanel((prev) => !prev)}
                    className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-blue-50 text-[#0C2D9C] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{showGeneratorPanel ? "Hide Configuration" : "Configure & Regenerate"}</span>
                  </button>
                </>
              )}

              <a
                href="#compliance-enquiry"
                className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#0C2D9C] border border-blue-200 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Need Expert Assistance?</span>
              </a>

              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Export / Print</span>
              </button>
            </div>
          </div>

          {/* Toast Notification */}
          {saveToast && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveToast}</span>
            </div>
          )}

          {/* ─── Intelligent Compliance Requirement Configuration Panel ─── */}
          {!isLoading && (items.length === 0 || showGeneratorPanel) && (
            <div className="print:hidden">
              <IcpChecklistGeneratorPanel onGenerated={handleGenerated} />
            </div>
          )}

          {/* ─── ICP-Specific Dashboard Metrics ─── */}
          {summary && items.length > 0 && (
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4 text-left">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Applicable</span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5">{summary.totalItems}</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Completed</span>
                  <div className="text-2xl font-black text-emerald-700 mt-0.5">{summary.completedItems}</div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">In Progress</span>
                  <div className="text-2xl font-black text-blue-700 mt-0.5">{summary.inProgressItems}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Overdue</span>
                  <div className="text-2xl font-black text-amber-800 mt-0.5">{overdueCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Critical Priority</span>
                  <div className="text-2xl font-black text-rose-700 mt-0.5">{criticalCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0C2D9C]">Compliance Maturity</span>
                  <div className="text-2xl font-black text-[#0C2D9C] mt-0.5">{summary.completionPercentage}%</div>
                </div>
              </div>

              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-[#2563EB] h-full rounded-full transition-all duration-500"
                  style={{ width: `${summary.completionPercentage}%` }}
                />
              </div>
            </div>
          )}

          {/* ─── Filter Bar ─── */}
          {items.length > 0 && (
            <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3 print:hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by act, authority or keyword..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition-all"
                  />
                </div>

                <div>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c === "All" ? "All Compliance Categories" : c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    value={selectedPriority}
                    onChange={(e) => setSelectedPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option value="All">All Priorities</option>
                    <option value="Critical">Critical Priority</option>
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>

                <div>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Not Applicable">Not Applicable</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-500 pt-1">
                <span>Showing {filteredItems.length} of {items.length} applicable obligations</span>
                {(selectedCategory !== "All" || selectedPriority !== "All" || selectedStatus !== "All" || searchQuery) && (
                  <button
                    onClick={() => {
                      setSelectedCategory("All");
                      setSelectedPriority("All");
                      setSelectedStatus("All");
                      setSearchQuery("");
                    }}
                    className="text-blue-600 font-bold hover:underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ─── Checklist Items List ─── */}
          {filteredItems.length > 0 && (
            <div className="space-y-4 text-left">
              {filteredItems.map((item) => {
                const isExpanded = expandedItems[item.ruleId];
                const isWhyOpen = whyExpanded[item.ruleId] ?? false;
                const refUrl = item.sourceUrl || item.officialUrl;
                return (
                  <div
                    key={item.ruleId}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all space-y-4 hover:border-blue-200"
                  >
                    {/* Header Row */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                            {getComplianceGovtCode(item)}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            item.priority === "Critical"
                              ? "bg-rose-100 text-rose-800 border border-rose-300"
                              : item.priority === "High"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : item.priority === "Medium"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}>
                            {item.priority} Priority
                          </span>

                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-[#0C2D9C] border border-blue-100">
                            {item.category}
                          </span>

                          {item.requirementType && (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.requirementType === "Requires Expert Validation"
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : "bg-slate-100 text-slate-700"
                            }`}>
                              {item.requirementType}
                            </span>
                          )}

                          <span className="text-[11px] font-bold text-slate-400">
                            {item.legislation}
                          </span>
                          {item.jiraIssueKey && (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] border border-blue-200 font-mono text-[10px] font-bold">
                              Jira: {item.jiraIssueKey}
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold text-slate-900 font-heading">
                          {item.title}
                        </h3>
                      </div>

                      {/* Status Selector & Expand */}
                      <div className="flex items-center gap-2.5 shrink-0 print:hidden">
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.ruleId, e.target.value as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold outline-none border transition-colors cursor-pointer ${
                            item.status === "Completed"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : item.status === "In Progress"
                              ? "bg-blue-50 text-blue-800 border-blue-300"
                              : item.status === "Overdue"
                              ? "bg-rose-50 text-rose-800 border-rose-300"
                              : item.status === "Under Review"
                              ? "bg-amber-50 text-amber-800 border-amber-300"
                              : item.status === "Not Applicable"
                              ? "bg-slate-100 text-slate-500 border-slate-200"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Overdue">Overdue</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Not Applicable">Not Applicable</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.ruleId)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
                          title="View required documents, recommended action & notes"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Metadata Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      <div>
                        <span className="text-slate-400 font-medium block">Regulatory Authority</span>
                        <span className="font-bold text-slate-800">{item.authority}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block">Statutory Deadline</span>
                        <span className="font-bold text-slate-800">{item.deadline}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block">Reporting Frequency</span>
                        <span className="font-bold text-slate-800">{item.frequency}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium block">Jurisdiction</span>
                        <span className="font-bold text-slate-800">{item.jurisdiction}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>

                    {/* Collapsible "Why this applies to your organization" */}
                    <div className="border border-blue-100 rounded-xl bg-blue-50/50 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleWhyExpanded(item.ruleId)}
                        className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-[#0C2D9C] hover:bg-blue-50 transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                          <span>Why this applies to your organization</span>
                        </span>
                        {isWhyOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      {isWhyOpen && (
                        <div className="px-3 pb-2.5 text-xs text-blue-900 leading-relaxed">
                          {item.whyApplies}
                        </div>
                      )}
                    </div>

                    {/* Expandable Details */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                              Required Documents / Evidence
                            </span>
                            <p className="text-xs text-slate-700 font-medium">{item.documentation}</p>
                          </div>

                          {item.recommendedAction && (
                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                Recommended Action
                              </span>
                              <p className="text-xs text-slate-700 font-medium">{item.recommendedAction}</p>
                            </div>
                          )}
                        </div>

                        {(item.regulatoryReference || refUrl) && (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            {item.regulatoryReference && (
                              <span className="text-slate-500 font-medium">
                                Reference: <span className="text-slate-800 font-semibold">{item.regulatoryReference}</span>
                              </span>
                            )}
                            {refUrl && (
                              <a
                                href={refUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1"
                              >
                                <span>Verified Regulatory Source</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Internal Compliance Notes
                            </label>
                            <textarea
                              rows={2}
                              value={item.notes || ""}
                              onChange={(e) => handleNotesChange(item.ruleId, e.target.value)}
                              placeholder="Add compliance owner notes or filing reference..."
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500 font-medium"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Internal Target Date
                            </label>
                            <input
                              type="date"
                              value={item.internalDeadline || ""}
                              onChange={(e) => handleDeadlineChange(item.ruleId, e.target.value)}
                              className="w-full p-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500 font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Disclaimer */}
          {items.length > 0 && (
            <div className="p-4 bg-slate-100/80 border border-slate-200 rounded-2xl text-[11px] text-slate-600 flex items-start gap-2.5 text-left">
              <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p>
                <strong>Regulatory Accuracy Notice:</strong> Obligations are calibrated from verified statutory frameworks. Items marked <em>Requires Expert Validation</em> should be confirmed with qualified legal counsel for your specific facility licences and thresholds.
              </p>
            </div>
          )}

          {/* ─── Dedicated Compliance Enquiry Section ─── */}
          <div className="print:hidden">
            <ComplianceEnquirySection />
          </div>

        </div>
      </div>
    </Layout>
  );
}
