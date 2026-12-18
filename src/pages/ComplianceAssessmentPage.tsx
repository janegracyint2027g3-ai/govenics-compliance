// src/pages/ComplianceAssessmentPage.tsx
// Enterprise Statutory Compliance Assessment & Checklist — Profile Consistency Guard,
// Clickable KPIs, Multi-View Organization, Structured Applicability Explanations,
// 6-State Lifecycle & Seamless Connection to Compliance Workflows & Jira.

import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Layout } from "@/components/layout/Layout";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { IcpChecklistGeneratorPanel } from "@/components/compliance/IcpChecklistGeneratorPanel";
import { ComplianceEnquirySection } from "@/components/compliance/ComplianceEnquirySection";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  Search,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Printer,
  ArrowLeft,
  MessageSquarePlus,
  AlertTriangle,
  Layers,
  Clock,
  Scale,
  Users,
  FileText,
  RotateCcw,
  CheckSquare,
  Building2,
} from "lucide-react";

type ExecutionLifecycleStatus =
  | "Not Started"
  | "In Progress"
  | "In Review"
  | "Completed"
  | "Blocked"
  | "Rework Required";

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
  status: string;
  owner?: string;
  reviewer?: string;
  notes?: string;
  internalDeadline?: string;
  jiraIssueKey?: string | null;
  updatedAt?: string;
}

interface IcpProfileSnapshot {
  icpLabel?: string;
  companyName?: string;
  industrySector?: string;
  subIndustry?: string;
  businessType?: string;
  country?: string;
  state?: string;
  city?: string;
  employeeCount?: number | null;
  selectedCategories?: string[];
  assessmentScope?: string;
  generatedAt?: string;
}

type GroupViewMode =
  | "all"
  | "category"
  | "authority"
  | "jurisdiction"
  | "priority"
  | "status"
  | "due";

function normalizeLifecycleStatus(raw?: string): ExecutionLifecycleStatus {
  const s = String(raw || "").toLowerCase().trim();
  if (s === "completed" || s === "compliant" || s === "done") return "Completed";
  if (s === "in review" || s === "under review" || s === "review") return "In Review";
  if (s === "in progress" || s === "in_progress") return "In Progress";
  if (s === "blocked") return "Blocked";
  if (s === "rework required" || s === "rework") return "Rework Required";
  return "Not Started";
}

function getDeadlineIndicators(item: ChecklistItem): { isOverdue: boolean; isDueSoon: boolean; daysLeft: number | null } {
  const normStatus = normalizeLifecycleStatus(item.status);
  if (normStatus === "Completed") return { isOverdue: false, isDueSoon: false, daysLeft: null };
  if (String(item.status || "").toLowerCase() === "overdue") {
    return { isOverdue: true, isDueSoon: false, daysLeft: -1 };
  }
  const dateStr = item.internalDeadline || (/^\d{4}-\d{2}-\d{2}/.test(item.deadline || "") ? item.deadline.slice(0, 10) : "");
  if (!dateStr) return { isOverdue: false, isDueSoon: false, daysLeft: null };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return { isOverdue: false, isDueSoon: false, daysLeft: null };
  const daysLeft = Math.round((dt.getTime() - today.getTime()) / 86400000);
  return { isOverdue: daysLeft < 0, isDueSoon: daysLeft >= 0 && daysLeft <= 15, daysLeft };
}

function computeMaturityTier(completionPct: number): { label: string; basis: string } {
  if (completionPct >= 90) return { label: "Optimized", basis: "≥90% completed" };
  if (completionPct >= 75) return { label: "Managed", basis: "75–89% completed" };
  if (completionPct >= 50) return { label: "Defined", basis: "50–74% completed" };
  if (completionPct >= 25) return { label: "Developing", basis: "25–49% completed" };
  return { label: "Foundational", basis: "<25% completed" };
}

const PRIORITY_STYLE: Record<string, string> = {
  Critical: "bg-[#0C1B3A] text-white",
  High: "bg-[#0C2D9C] text-white",
  Medium: "bg-[#EAF1FF] text-[#0C2D9C]",
  Low: "bg-slate-100 text-slate-600",
};

const LIFECYCLE_STYLE: Record<ExecutionLifecycleStatus, string> = {
  "Not Started": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-sky-50 text-sky-800 border-sky-200",
  "In Review": "bg-indigo-50 text-indigo-800 border-indigo-200",
  Completed: "bg-[#EAF1FF] text-[#0C2D9C] border-blue-200",
  Blocked: "bg-rose-50 text-rose-700 border-rose-200",
  "Rework Required": "bg-amber-50 text-amber-800 border-amber-200",
};

export default function ComplianceAssessmentPage() {
  const { company } = useAuth();

  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [icpProfile, setIcpProfile] = useState<IcpProfileSnapshot | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showGeneratorPanel, setShowGeneratorPanel] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Filters, Grouping & Search
  const [viewMode, setViewMode] = useState<GroupViewMode>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedPriority, setSelectedPriority] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [indicatorFilter, setIndicatorFilter] = useState<"all" | "overdue" | "due-soon" | "critical-high">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Expandable Details & Applicability Explanations
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [whyExpanded, setWhyExpanded] = useState<Record<string, boolean>>({});
  const [pendingEdits, setPendingEdits] = useState<Record<string, Partial<ChecklistItem>>>({});

  useEffect(() => {
    document.title = "Statutory Compliance Assessment & Checklist | GOVENICS";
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
        setIcpProfile(json.checklist.icpProfile || null);
        setGeneratedAt(json.checklist.summary?.generatedAt || json.checklist.icpProfile?.generatedAt || null);
      } else {
        setItems([]);
        setIcpProfile(null);
        setGeneratedAt(null);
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
    setIcpProfile(checklist.icpProfile || null);
    setGeneratedAt(checklist.summary?.generatedAt || checklist.icpProfile?.generatedAt || new Date().toISOString());
    setPendingEdits({});
    setShowGeneratorPanel(false);
    setSaveToast("Personalized statutory compliance checklist generated for your verified organization profile.");
    setTimeout(() => setSaveToast(null), 4000);

    // Background synchronization preserving existing Jira references
    fetch("/api/compliance/checklist", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ syncAllToJira: true }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.success && j.checklist) {
          setItems(j.checklist.items || []);
        }
      })
      .catch(() => {});
  };

  // Detect Profile & Assessment Drift (Section 6)
  const profileDriftReasons = useMemo(() => {
    if (!icpProfile || items.length === 0) return [];
    const reasons: string[] = [];
    const savedOrg = (icpProfile.companyName || "").trim().toLowerCase();
    const activeOrg = (company?.companyName || "").trim().toLowerCase();
    if (savedOrg && activeOrg && savedOrg !== activeOrg) {
      reasons.push(`Organization changed (${icpProfile.companyName} → ${company?.companyName})`);
    }
    const savedInd = (icpProfile.industrySector || "").trim().toLowerCase();
    const activeInd = (company?.industrySector || "").trim().toLowerCase();
    if (savedInd && activeInd && !activeInd.includes(savedInd.split(" ")[0]) && !savedInd.includes(activeInd.split(" ")[0])) {
      reasons.push(`Industry changed (${icpProfile.industrySector} → ${company?.industrySector})`);
    }
    const savedState = (icpProfile.state || "").trim().toLowerCase();
    const activeState = (company?.state || "").trim().toLowerCase();
    if (savedState && activeState && savedState !== activeState) {
      reasons.push(`Jurisdiction changed (${icpProfile.state} → ${company?.state})`);
    }
    return reasons;
  }, [icpProfile, company, items.length]);

  // Real, transparent KPI calculations (Zero fabricated scores)
  const metrics = useMemo(() => {
    const total = items.length;
    const completed = items.filter((i) => normalizeLifecycleStatus(i.status) === "Completed").length;
    const inProgress = items.filter((i) => normalizeLifecycleStatus(i.status) === "In Progress").length;
    const inReview = items.filter((i) => normalizeLifecycleStatus(i.status) === "In Review").length;
    const notStarted = items.filter((i) => normalizeLifecycleStatus(i.status) === "Not Started").length;
    const overdue = items.filter((i) => getDeadlineIndicators(i).isOverdue).length;
    const dueSoon = items.filter((i) => getDeadlineIndicators(i).isDueSoon).length;
    const criticalHigh = items.filter((i) => i.priority === "Critical" || i.priority === "High").length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const maturity = computeMaturityTier(completionPct);
    return { total, completed, inProgress, inReview, notStarted, overdue, dueSoon, criticalHigh, completionPct, maturity };
  }, [items]);

  const handleStatusChange = async (ruleId: string, newStatus: ExecutionLifecycleStatus) => {
    setItems((prev) => prev.map((it) => (it.ruleId === ruleId ? { ...it, status: newStatus } : it)));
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
        setSaveToast(`Obligation status updated to "${newStatus}" and saved.`);
        setTimeout(() => setSaveToast(null), 3000);
      }
    } catch (err) {
      console.error("Failed to save status change", err);
    }
  };

  const handleFieldEdit = (ruleId: string, patch: Partial<ChecklistItem>) => {
    setItems((prev) => prev.map((it) => (it.ruleId === ruleId ? { ...it, ...patch } : it)));
    setPendingEdits((prev) => ({ ...prev, [ruleId]: { ...prev[ruleId], ...patch } }));
  };

  const handleSaveChanges = async () => {
    const updates = Object.entries(pendingEdits).map(([ruleId, edit]) => ({ ruleId, ...edit }));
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
        setPendingEdits({});
        setSaveToast("Ownership, target deadlines, and compliance notes saved.");
        setTimeout(() => setSaveToast(null), 3000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((it) => it.category).filter(Boolean))).sort()],
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const normStatus = normalizeLifecycleStatus(item.status);
      const ind = getDeadlineIndicators(item);

      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (selectedPriority !== "All" && item.priority !== selectedPriority) return false;
      if (selectedStatus !== "All" && normStatus !== selectedStatus) return false;
      if (indicatorFilter === "overdue" && !ind.isOverdue) return false;
      if (indicatorFilter === "due-soon" && !ind.isDueSoon) return false;
      if (indicatorFilter === "critical-high" && item.priority !== "Critical" && item.priority !== "High") return false;

      if (q) {
        const hay = `${item.ruleId} ${item.title} ${item.legislation} ${item.authority} ${item.category} ${item.jurisdiction} ${item.description} ${item.jiraIssueKey || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedPriority, selectedStatus, indicatorFilter, searchQuery]);

  // Grouped view engine
  const groupedItems = useMemo(() => {
    if (viewMode === "all") return [["All Statutory Obligations", filteredItems] as const];
    const map = new Map<string, ChecklistItem[]>();
    filteredItems.forEach((it) => {
      let key = "General";
      if (viewMode === "category") key = it.category || "Uncategorized";
      else if (viewMode === "authority") key = it.authority || "Statutory Authority";
      else if (viewMode === "jurisdiction") key = it.jurisdiction || "India";
      else if (viewMode === "priority") key = `${it.priority} Priority`;
      else if (viewMode === "status") key = normalizeLifecycleStatus(it.status);
      else if (viewMode === "due") {
        const ind = getDeadlineIndicators(it);
        key = ind.isOverdue ? "Overdue" : ind.isDueSoon ? "Due Within 15 Days" : it.frequency || "Scheduled";
      }
      const list = map.get(key) || [];
      list.push(it);
      map.set(key, list);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [filteredItems, viewMode]);

  const hasActiveFilters =
    selectedCategory !== "All" ||
    selectedPriority !== "All" ||
    selectedStatus !== "All" ||
    indicatorFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedPriority("All");
    setSelectedStatus("All");
    setIndicatorFilter("all");
    setSearchQuery("");
  };

  const hasPendingChanges = Object.keys(pendingEdits).length > 0;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 pt-6 pb-16 print:bg-white print:pt-4 print:pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-left">
          <div className="print:hidden">
            <OrganizationProfileBanner onProfileUpdated={fetchChecklist} />
          </div>

          {/* Breadcrumb & Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4 print:border-none">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/dashboard" className="text-xs font-bold text-slate-500 hover:text-[#0C2D9C] flex items-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Link>
                <span className="text-slate-300">/</span>
                <span className="text-xs font-bold text-[#0C2D9C]">Statutory Compliance Checklist</span>
                {generatedAt && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] border border-blue-200 text-[10px] font-bold text-[#0C2D9C]">
                    Assessed: {new Date(generatedAt).toLocaleDateString("en-IN")}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-heading text-[#0C1B3A]">
                Statutory Compliance Assessment &amp; Checklist
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Verified applicability register for{" "}
                <span className="text-[#0C1B3A] font-extrabold">
                  {icpProfile?.companyName || company?.companyName || "Your Organization"}
                </span>{" "}
                · {icpProfile?.industrySector || company?.industrySector || "Enterprise"}{" "}
                {icpProfile?.state || company?.state ? `· ${icpProfile?.state || company?.state}` : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {hasPendingChanges && (
                <button
                  onClick={handleSaveChanges}
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#0C2D9C] hover:bg-[#2563EB] disabled:opacity-50 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSaving ? "Saving..." : `Save Updates (${Object.keys(pendingEdits).length})`}</span>
                </button>
              )}

              {items.length > 0 && (
                <button
                  onClick={() => setShowGeneratorPanel((prev) => !prev)}
                  className="px-3.5 py-2 bg-white border border-slate-200 hover:border-[#0C2D9C] text-[#0C2D9C] rounded-xl text-xs font-extrabold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{showGeneratorPanel ? "Hide Configuration" : "Configure & Regenerate"}</span>
                </button>
              )}

              <Link
                to="/grc/workflows"
                className="px-3.5 py-2 bg-[#EAF1FF] hover:bg-blue-100 text-[#0C2D9C] border border-blue-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Compliance Workflows</span>
              </Link>

              <a
                href="#compliance-enquiry"
                className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#0C2D9C]" />
                <span>Expert Help</span>
              </a>

              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-[#0C1B3A] hover:bg-[#0C2D9C] text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Profile Drift Warning (Section 6: Never show stale results silently) */}
          {profileDriftReasons.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-black">Organization Profile Updated — Checklist Regeneration Recommended</div>
                  <p className="text-[11px] mt-0.5">
                    This checklist was generated under an earlier profile ({profileDriftReasons.join("; ")}). Review your configuration to align statutory applicability with your current organization profile.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGeneratorPanel(true)}
                className="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold shrink-0"
              >
                Review &amp; Regenerate
              </button>
            </div>
          )}

          {/* Toast */}
          {saveToast && (
            <div className="p-3.5 bg-[#EAF1FF] border border-blue-200 text-[#0C2D9C] rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveToast}</span>
            </div>
          )}

          {/* ICP Configuration Engine */}
          {!isLoading && (items.length === 0 || showGeneratorPanel) && (
            <div className="print:hidden">
              <IcpChecklistGeneratorPanel onGenerated={handleGenerated} existingProfile={icpProfile} />
            </div>
          )}

          {/* Assessment Profile Summary Bar (Section 6) */}
          {items.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#0C1B3A]">
                  <Building2 className="w-3.5 h-3.5 text-[#0C2D9C]" />
                  {icpProfile?.companyName || company?.companyName}
                </span>
                <span className="text-slate-500">
                  Industry: <strong className="text-slate-800">{icpProfile?.industrySector || company?.industrySector || "—"}</strong>
                </span>
                {(icpProfile?.subIndustry || company?.subIndustry) && (
                  <span className="text-slate-500">
                    Classification: <strong className="text-slate-800">{icpProfile?.subIndustry || company?.subIndustry}</strong>
                  </span>
                )}
                <span className="text-slate-500">
                  Jurisdiction: <strong className="text-slate-800">{[icpProfile?.state || company?.state, icpProfile?.country || company?.country || "India"].filter(Boolean).join(", ")}</strong>
                </span>
                {(icpProfile?.employeeCount || company?.employeeCount) && (
                  <span className="text-slate-500">
                    Workforce: <strong className="text-slate-800">{icpProfile?.employeeCount || company?.employeeCount}</strong>
                  </span>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[10px] font-extrabold text-[#0C2D9C]">
                Scope: {icpProfile?.assessmentScope || "Complete Compliance Assessment"}
              </span>
            </div>
          )}

          {/* Executive Summary KPI Strip (Clickable Cross-Filters + Transparent Maturity) */}
          {items.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                {[
                  { label: "Total Applicable", val: metrics.total, onClick: resetFilters, active: !hasActiveFilters },
                  { label: "Completed", val: metrics.completed, onClick: () => { resetFilters(); setSelectedStatus("Completed"); }, active: selectedStatus === "Completed" },
                  { label: "In Progress", val: metrics.inProgress, onClick: () => { resetFilters(); setSelectedStatus("In Progress"); }, active: selectedStatus === "In Progress" },
                  { label: "In Review", val: metrics.inReview, onClick: () => { resetFilters(); setSelectedStatus("In Review"); }, active: selectedStatus === "In Review" },
                  { label: "Not Started", val: metrics.notStarted, onClick: () => { resetFilters(); setSelectedStatus("Not Started"); }, active: selectedStatus === "Not Started" },
                  { label: "Overdue", val: metrics.overdue, onClick: () => { resetFilters(); setIndicatorFilter("overdue"); }, active: indicatorFilter === "overdue", danger: metrics.overdue > 0 },
                  { label: "Due Soon (15d)", val: metrics.dueSoon, onClick: () => { resetFilters(); setIndicatorFilter("due-soon"); }, active: indicatorFilter === "due-soon" },
                  { label: "Critical / High", val: metrics.criticalHigh, onClick: () => { resetFilters(); setIndicatorFilter("critical-high"); }, active: indicatorFilter === "critical-high" },
                ].map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    onClick={k.onClick}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      k.active
                        ? "bg-[#EAF1FF]/70 border-[#0C2D9C] ring-2 ring-[#0C2D9C]/15"
                        : k.danger
                          ? "bg-rose-50/50 border-rose-200 hover:border-rose-400"
                          : "bg-slate-50/70 border-slate-200 hover:border-[#0C2D9C]"
                    }`}
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 truncate">
                      {k.label}
                    </div>
                    <div className={`text-xl font-black mt-0.5 tabular-nums ${k.danger ? "text-rose-700" : "text-[#0C1B3A]"}`}>
                      {k.val}
                    </div>
                  </button>
                ))}
              </div>

              {/* Completion Progress Bar & Transparent Maturity Tier */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-600">
                      Completion Rate ({metrics.completed} of {metrics.total} obligations verified)
                    </span>
                    <span className="font-black text-[#0C2D9C] tabular-nums">{metrics.completionPct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] transition-all duration-500"
                      style={{ width: `${metrics.completionPct}%` }}
                    />
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFD] border border-blue-200 shrink-0 text-right">
                  <div className="text-[10px] font-extrabold uppercase text-slate-400">Compliance Maturity</div>
                  <div className="text-xs font-black text-[#0C2D9C]">
                    {metrics.maturity.label} <span className="font-semibold text-slate-500">({metrics.maturity.basis})</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Multi-View Switcher + Search & Filter Bar */}
          {items.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px]">
                  {[
                    { id: "all" as const, label: "All Obligations" },
                    { id: "category" as const, label: "By Function" },
                    { id: "authority" as const, label: "By Authority" },
                    { id: "jurisdiction" as const, label: "By Jurisdiction" },
                    { id: "priority" as const, label: "By Priority" },
                    { id: "status" as const, label: "By Status" },
                    { id: "due" as const, label: "By Due Date" },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setViewMode(v.id)}
                      className={`px-3 py-1.5 rounded-lg font-extrabold transition-all ${
                        viewMode === v.id
                          ? "bg-[#0C2D9C] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-white hover:text-[#0C2D9C]"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0C2D9C] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Filters ({filteredItems.length}/{items.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search obligation, Act, authority, Jira..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#0C2D9C]"
                  />
                </div>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c === "All" ? "Function / Category: All" : c}</option>
                  ))}
                </select>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                >
                  <option value="All">Priority: All</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                >
                  <option value="All">Execution Status: All</option>
                  {(["Not Started", "In Progress", "In Review", "Completed", "Blocked", "Rework Required"] as ExecutionLifecycleStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>{st}</option>
                    )
                  )}
                </select>
              </div>
            </div>
          )}

          {/* Grouped Obligation List */}
          {!isLoading && items.length > 0 && (
            <div className="space-y-5">
              {filteredItems.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500 font-semibold">
                  No statutory obligations match your current filter selection.
                </div>
              ) : (
                groupedItems.map(([groupTitle, groupRows]) => (
                  <div key={groupTitle} className="space-y-2.5">
                    {viewMode !== "all" && (
                      <div className="flex items-center justify-between px-1">
                        <h2 className="text-xs font-black uppercase tracking-wider text-[#0C2D9C]">
                          {groupTitle} ({groupRows.length})
                        </h2>
                      </div>
                    )}

                    {groupRows.map((item) => {
                      const normStatus = normalizeLifecycleStatus(item.status);
                      const { isOverdue, isDueSoon } = getDeadlineIndicators(item);
                      const isExpanded = !!expandedItems[item.ruleId];
                      const isWhyOpen = !!whyExpanded[item.ruleId];
                      const govtCode = getComplianceGovtCode(item);

                      return (
                        <div
                          key={item.ruleId}
                          className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-4 shadow-2xs transition-all space-y-3"
                        >
                          {/* Main Row */}
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="font-mono font-extrabold text-[#0C2D9C] bg-[#EAF1FF] px-2 py-0.5 rounded">
                                  {govtCode || item.ruleId}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                                  {item.category}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full font-extrabold ${PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.Medium}`}>
                                  {item.priority}
                                </span>
                                {isOverdue && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-extrabold">
                                    Overdue
                                  </span>
                                )}
                                {isDueSoon && !isOverdue && (
                                  <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-extrabold">
                                    Due Soon
                                  </span>
                                )}
                                {item.jiraIssueKey && (
                                  <span className="font-mono px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#0C2D9C] font-bold">
                                    Jira: {item.jiraIssueKey}
                                  </span>
                                )}
                              </div>

                              <h3 className="text-sm font-black text-[#0C1B3A] leading-snug">{item.title}</h3>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                                <span className="inline-flex items-center gap-1">
                                  <Scale className="w-3 h-3 text-[#0C2D9C]" /> {item.authority}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#0C2D9C]" /> {item.frequency} · Due: <strong className="text-[#0C1B3A]">{item.deadline}</strong>
                                </span>
                                <span>Jurisdiction: {item.jurisdiction}</span>
                                {item.owner && (
                                  <span className="inline-flex items-center gap-1">
                                    <Users className="w-3 h-3 text-[#0C2D9C]" /> {item.owner}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Execution Lifecycle Selector & Action Toggles */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                              <select
                                value={normStatus}
                                onChange={(e) => handleStatusChange(item.ruleId, e.target.value as ExecutionLifecycleStatus)}
                                aria-label={`Status for ${item.title}`}
                                className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold focus:outline-none ${LIFECYCLE_STYLE[normStatus]}`}
                              >
                                {(["Not Started", "In Progress", "In Review", "Completed", "Blocked", "Rework Required"] as ExecutionLifecycleStatus[]).map(
                                  (st) => (
                                    <option key={st} value={st}>{st}</option>
                                  )
                                )}
                              </select>

                              <button
                                type="button"
                                onClick={() => setWhyExpanded((prev) => ({ ...prev, [item.ruleId]: !isWhyOpen }))}
                                className="px-2.5 py-1.5 rounded-xl bg-[#EAF1FF] text-[#0C2D9C] hover:bg-blue-100 text-[11px] font-extrabold"
                              >
                                Why it applies {isWhyOpen ? "▲" : "▼"}
                              </button>

                              <button
                                type="button"
                                onClick={() => setExpandedItems((prev) => ({ ...prev, [item.ruleId]: !isExpanded }))}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-[#0C2D9C] text-[11px] font-bold text-slate-700"
                              >
                                <span>Details</span>
                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>

                          {/* Structured "Why This Applies" Explanation Panel (Section 3D) */}
                          {isWhyOpen && (
                            <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-blue-200/80 space-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
                                  Structured Applicability Rationale
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-[9px] font-bold text-slate-600">
                                  Profile-Matched · Confirm operational thresholds with Legal/CCO
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                                <div>
                                  <strong className="text-[#0C1B3A]">1. Applicable Legislation:</strong>{" "}
                                  <span className="text-slate-700">{item.legislation}</span>
                                </div>
                                <div>
                                  <strong className="text-[#0C1B3A]">2. Jurisdiction &amp; Authority:</strong>{" "}
                                  <span className="text-slate-700">{item.jurisdiction} · {item.authority}</span>
                                </div>
                                <div className="md:col-span-2">
                                  <strong className="text-[#0C1B3A]">3. Organization Match &amp; Trigger:</strong>{" "}
                                  <span className="text-slate-700">{item.whyApplies || item.description}</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Expandable Operational, Evidence, Approval & Workflow Connection Drawer */}
                          {isExpanded && (
                            <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                              <p className="text-slate-700 leading-relaxed">{item.description}</p>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-500">
                                    <FileText className="w-3.5 h-3.5 text-[#0C2D9C]" /> Required Documentation &amp; Evidence
                                  </div>
                                  <p className="text-[11px] text-slate-700">{item.documentation}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                                    Operational Ownership &amp; Target Date
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <input
                                      type="text"
                                      placeholder="Assigned Owner"
                                      value={item.owner || ""}
                                      onChange={(e) => handleFieldEdit(item.ruleId, { owner: e.target.value })}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px]"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Reviewer"
                                      value={item.reviewer || ""}
                                      onChange={(e) => handleFieldEdit(item.ruleId, { reviewer: e.target.value })}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px]"
                                    />
                                    <input
                                      type="date"
                                      value={item.internalDeadline || ""}
                                      onChange={(e) => handleFieldEdit(item.ruleId, { internalDeadline: e.target.value })}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px]"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <input
                                  type="text"
                                  placeholder="Add compliance notes, filing reference (ARN/SRN), or verification remarks..."
                                  value={item.notes || ""}
                                  onChange={(e) => handleFieldEdit(item.ruleId, { notes: e.target.value })}
                                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-[11px] focus:outline-none focus:border-[#0C2D9C]"
                                />

                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  {normStatus !== "In Review" && normStatus !== "Completed" && (
                                    <button
                                      type="button"
                                      onClick={() => handleStatusChange(item.ruleId, "In Review")}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold"
                                    >
                                      <CheckSquare className="w-3 h-3" /> Submit for Review
                                    </button>
                                  )}
                                  {normStatus === "In Review" && (
                                    <button
                                      type="button"
                                      onClick={() => handleStatusChange(item.ruleId, "Completed")}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0C2D9C] hover:bg-[#2563EB] text-white text-[11px] font-extrabold"
                                    >
                                      <CheckCircle2 className="w-3 h-3" /> Approve &amp; Complete
                                    </button>
                                  )}
                                  <Link
                                    to="/grc/workflows"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF1FF] hover:bg-blue-100 text-[#0C2D9C] text-[11px] font-extrabold"
                                  >
                                    <Layers className="w-3 h-3" /> Track in Workflows
                                  </Link>
                                  <Link
                                    to="/grc/evidence"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                                  >
                                    Upload Evidence
                                  </Link>
                                  {(item.officialUrl || item.sourceUrl) && (
                                    <a
                                      href={item.officialUrl || item.sourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[#0C2D9C] hover:bg-blue-50 text-[11px] font-bold"
                                    >
                                      Source <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          )}

          {isLoading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs font-bold text-slate-500">
              Loading your statutory compliance assessment...
            </div>
          )}

          {/* Expert Enquiry Section (Preserved) */}
          <div id="compliance-enquiry" className="print:hidden pt-4">
            <ComplianceEnquirySection />
          </div>
        </div>
      </div>
    </Layout>
  );
}
