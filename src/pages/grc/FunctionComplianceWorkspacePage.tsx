// src/pages/grc/FunctionComplianceWorkspacePage.tsx
// Dedicated Function-Wise Compliance Workspace: Register, Worklist (Table & Kanban), Timeline, Calendar, Analytics & Jira Sync

import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  RefreshCw,
  Send,
  Search,
  LayoutGrid,
  List,
  Calendar as CalendarIcon,
  BarChart3,
  Clock,
  AlertTriangle,
  MessageSquare,
  X,
  ExternalLink,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import {
  HEALTHCARE_FUNCTIONS,
  HEALTHCARE_FACILITY_CLASSIFICATIONS,
  getFunctionsForFacility,
  getObligationsForFacility,
  detectIndustryMode,
  normalizeFacilityKey,
  type HealthcareWorkflowTemplate,
} from "@/data/healthcareComplianceCatalogue";
import { STANDARD_COMPLIANCE_CYCLE, PRIORITY_TIER_META } from "@/data/indiaGrcCalendarData";

type WorkspaceTab = "worklist" | "timeline" | "calendar" | "analytics";
type WorklistViewMode = "table" | "kanban";
type TimelineScale = "week" | "month" | "quarter" | "year";

const STATUSES: WorklistStatus[] = ["To Do", "In Progress", "In Review", "Completed"];
const STATUS_COLORS: Record<WorklistStatus, string> = {
  "To Do": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-blue-50 text-[#0C2D9C] border-blue-200",
  "In Review": "bg-amber-50 text-amber-800 border-amber-200",
  Completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
};
const PIE_COLORS = ["#93C5FD", "#3B82F6", "#2457D6", "#102D78"];

function parseDays(dateStr?: string | null): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr.trim())) return null;
  const ms = new Date(dateStr.trim().slice(0, 10)).getTime();
  return Number.isNaN(ms) ? null : Math.ceil((ms - Date.now()) / 86400000);
}

export default function FunctionComplianceWorkspacePage() {
  const { functionKey = "ehs" } = useParams<{ functionKey: string }>();
  const navigate = useNavigate();
  const { user, company } = useAuth();

  const industryMode = detectIndustryMode(company, user);
  const facilityKey = normalizeFacilityKey(company);
  const isHealthcareFn =
    /^(hc-|dl-|sh-|ph-|lh-)/.test(functionKey) || industryMode === "healthcare";

  const fnMeta =
    (isHealthcareFn
      ? HEALTHCARE_FUNCTIONS.find((f) => f.key === functionKey)
      : undefined) ||
    FUNCTION_CATEGORIES.find((f) => f.key === functionKey) ||
    (industryMode === "healthcare" ? getFunctionsForFacility(facilityKey)[0] : FUNCTION_CATEGORIES[0]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("worklist");
  const [viewMode, setViewMode] = useState<WorklistViewMode>("table");
  const [timelineScale, setTimelineScale] = useState<TimelineScale>("month");

  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [worklistRecords, setWorklistRecords] = useState<Record<string, any>>({});
  const [jiraTasks, setJiraTasks] = useState<any[]>([]);
  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [jiraSyncing, setJiraSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [priorityFilter, setPriorityFilter] = useState<string>("All");
  const [tierFilter, setTierFilter] = useState<string>("All");
  const [onlyApplicable, setOnlyApplicable] = useState<boolean>(true);
  const [onlyOverdue, setOnlyOverdue] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<"name" | "risk" | "status">("risk");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Detail Drawer / Modal
  const [selectedRow, setSelectedRow] = useState<any | null>(null);
  const [commentText, setCommentText] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editOwner, setEditOwner] = useState("");
  const [editEvidenceRef, setEditEvidenceRef] = useState("");
  const [savingItem, setSavingItem] = useState(false);

  useEffect(() => {
    document.title = `${fnMeta.name} Compliance | GOVENICS`;
    setPage(1);
  }, [fnMeta.name]);

  const loadData = useCallback(async (syncJira = true) => {
    setLoading(true);
    try {
      const orgId = company?.companyId || user?.companyId || "";
      const wlQs = new URLSearchParams();
      if (orgId) wlQs.set("companyId", orgId);
      if (syncJira) wlQs.set("syncJira", "1");
      const [chkRes, wlRes, jiraRes, evRes] = await Promise.allSettled([
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch(`/api/compliance/function-worklist?${wlQs.toString()}`, {
          credentials: "include",
        }),
        fetch(`/api/compliance/jira-automation${orgId ? `?companyId=${encodeURIComponent(orgId)}` : ""}`, {
          credentials: "include",
        }),
        fetch("/api/grc/evidence-repo", { credentials: "include" }),
      ]);

      if (chkRes.status === "fulfilled" && chkRes.value.ok) {
        const j = await chkRes.value.json();
        setChecklistItems(j?.success && j.checklist ? j.checklist.items || [] : []);
      }
      if (wlRes.status === "fulfilled" && wlRes.value.ok) {
        const j = await wlRes.value.json();
        if (j?.success && j.records) setWorklistRecords(j.records);
      }
      if (jiraRes.status === "fulfilled" && jiraRes.value.ok) {
        const j = await jiraRes.value.json();
        if (j?.success) setJiraTasks(j.tasks || []);
      }
      if (evRes.status === "fulfilled" && evRes.value.ok) {
        const j = await evRes.value.json();
        if (j?.success) setEvidenceList(j.evidence || []);
      }
    } finally {
      setLoading(false);
    }
  }, [company?.companyId, user?.companyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Merge Master Templates for this Function with live Worklist + Checklist + Jira data
  const mergedRows = useMemo(() => {
    const isHc = /^(hc-|dl-|sh-|ph-|lh-)/.test(fnMeta.key);
    const templates = isHc
      ? getObligationsForFacility(facilityKey).filter((t) => t.functionKey === fnMeta.key)
      : FUNCTION_COMPLIANCE_CATALOGUE.filter((t) => t.functionKey === fnMeta.key);

    return templates.map((tpl) => {
      const evalItem = evaluateTemplateApplicability(tpl, company, checklistItems);
      const hcTpl = isHc ? (tpl as HealthcareWorkflowTemplate) : null;
      const facilityLabel =
        HEALTHCARE_FACILITY_CLASSIFICATIONS.find((f) => f.key === facilityKey)?.name ||
        facilityKey;
      const saved = worklistRecords[tpl.templateId] || {};
      const matched = evalItem.matchedChecklistItem;

      let status: WorklistStatus = saved.status || "To Do";
      if (!saved.status && matched?.status) {
        const s = matched.status.toLowerCase();
        if (s === "completed") status = "Completed";
        else if (s === "in review" || s === "under review") status = "In Review";
        else if (s === "in progress") status = "In Progress";
      }

      const dueDate = saved.dueDate || matched?.deadline || "";
      const startDate = saved.startDate || (saved.updatedAt ? saved.updatedAt.slice(0, 10) : "");
      const daysLeft = parseDays(dueDate);
      const isOverdue = status !== "Completed" && (matched?.status === "Overdue" || (daysLeft !== null && daysLeft < 0));

      const matchedJira = jiraTasks.find(
        (jt) =>
          jt.obligation_id === tpl.templateId ||
          (jt.compliance_name || "").toLowerCase() === tpl.complianceName.toLowerCase()
      );

      return {
        ...evalItem,
        applicable: isHc ? true : evalItem.applicable,
        applicabilityReason: isHc
          ? `Applicable to ${facilityLabel} (${evalItem.applicabilityReason})`
          : evalItem.applicabilityReason,
        authority: hcTpl?.authority,
        complianceObjective: hcTpl?.complianceObjective,
        implementationRequirements: hcTpl?.implementationRequirements,
        implementationSteps: hcTpl?.implementationSteps,
        raciAssignment: hcTpl?.raciAssignment,
        capaGuidance: hcTpl?.capaGuidance,
        status,
        dueDate,
        startDate,
        daysLeft,
        isOverdue,
        responsibleEmployee: saved.responsibleEmployee || user?.fullName || tpl.responsibleRole,
        accountableEmployee: saved.accountableEmployee || tpl.accountableRole,
        jiraIssueKey: saved.jiraIssueKey || matchedJira?.jira_issue_key || null,
        evidenceRef: saved.evidenceRef || "",
        completedAt: saved.completedAt || null,
        approvedBy: saved.approvedBy || null,
        history: saved.history || [],
        comments: saved.comments || [],
      };
    });
  }, [fnMeta.key, facilityKey, company, checklistItems, worklistRecords, jiraTasks, user?.fullName]);

  const filteredRows = useMemo(() => {
    let list = mergedRows;
    if (onlyApplicable) list = list.filter((r) => r.applicable);
    if (statusFilter !== "All") list = list.filter((r) => r.status === statusFilter);
    if (priorityFilter !== "All") list = list.filter((r) => r.riskClassification === priorityFilter);
    if (tierFilter !== "All") list = list.filter((r) => r.priorityTier === tierFilter);
    if (onlyOverdue) list = list.filter((r) => r.isOverdue);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.complianceName.toLowerCase().includes(q) ||
          r.actAndRule.toLowerCase().includes(q) ||
          r.sectionRef.toLowerCase().includes(q) ||
          r.responsibleEmployee.toLowerCase().includes(q)
      );
    }

    const riskRank: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
    return [...list].sort((a, b) => {
      if (sortBy === "risk") return (riskRank[b.riskClassification] || 0) - (riskRank[a.riskClassification] || 0);
      if (sortBy === "status") return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status);
      return a.complianceName.localeCompare(b.complianceName);
    });
  }, [mergedRows, onlyApplicable, statusFilter, priorityFilter, onlyOverdue, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const pagedRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleTransitionStatus = async (row: any, nextStatus: WorklistStatus, extra?: Record<string, any>) => {
    setSavingItem(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/compliance/function-worklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: row.templateId,
          functionKey: fnMeta.key,
          companyId: company?.companyId || user?.companyId,
          companyName: company?.companyName,
          category: fnMeta.name,
          complianceName: row.complianceName,
          statutoryReference: `${row.actAndRule} (${row.sectionRef})`,
          periodicity: row.defaultPeriodicity,
          jiraIssueKey: row.jiraIssueKey,
          status: nextStatus,
          ...extra,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setWorklistRecords(json.records);
        if (selectedRow?.templateId === row.templateId) {
          setSelectedRow((prev: any) => (prev ? { ...prev, ...json.record, status: json.record.status } : null));
        }
        const jiraNote = json.jiraPush?.jiraIssueKey
          ? ` (Synced with Jira ${json.jiraPush.jiraIssueKey})`
          : "";
        setFeedback({ ok: true, text: `${row.complianceName} updated to ${nextStatus}.${jiraNote}` });
      } else {
        setFeedback({ ok: false, text: json.error || "Failed to update workflow status." });
      }
    } finally {
      setSavingItem(false);
    }
  };

  const handleSyncJira = async () => {
    const applicable = mergedRows.filter((r) => r.applicable);
    if (applicable.length === 0) {
      setFeedback({ ok: false, text: "No applicable obligations in this function to sync to Jira." });
      return;
    }
    setJiraSyncing(true);
    setFeedback(null);
    try {
      const period = new Date().toISOString().slice(0, 7);
      const res = await fetch("/api/compliance/jira-automation", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate_category",
          companyId: company?.companyId || "ORG-DEFAULT",
          companyName: company?.companyName || "Organisation",
          category: fnMeta.name,
          industry: fnMeta.key.startsWith("hc-") ? "Healthcare" : company?.industrySector,
          facilityClassification: fnMeta.key.startsWith("hc-") ? facilityKey : undefined,
          assigneeEmail: user?.email,
          obligations: applicable.map((r) => ({
            obligationId: r.templateId,
            complianceName: r.complianceName,
            statutoryReference: `${r.actAndRule} (${r.sectionRef})`,
            compliancePeriod: r.defaultPeriodicity.toLowerCase().includes("annual")
              ? String(new Date().getFullYear())
              : period,
            periodicity: r.defaultPeriodicity,
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(r.dueDate || "") ? r.dueDate : undefined,
            jurisdiction: company?.state ? `${company.state}, India` : "India",
            authority: (r as any).authority || r.department,
            requiredDocuments: r.evidenceRequirement,
            priority: r.riskClassification,
            riskLevel: r.riskClassification,
          })),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        // Persist returned Jira issue keys in function worklist
        for (const cr of json.created || []) {
          await fetch("/api/compliance/function-worklist", {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              templateId: cr.obligation_id,
              functionKey: fnMeta.key,
              companyId: company?.companyId,
              jiraIssueKey: cr.jira_issue_key,
            }),
          });
        }
        await loadData();
        setFeedback({
          ok: true,
          text: `Jira Project GV synced: Parent ${json.parentJiraKey}, ${json.createdCount} subtasks created, ${json.skippedDuplicatesCount} duplicates skipped.`,
        });
      } else {
        setFeedback({ ok: false, text: json.error || "Jira sync failed." });
      }
    } finally {
      setJiraSyncing(false);
    }
  };

  const openModal = (row: any) => {
    setSelectedRow(row);
    setEditDueDate(row.dueDate || "");
    setEditStartDate(row.startDate || "");
    setEditOwner(row.responsibleEmployee || "");
    setEditEvidenceRef(row.evidenceRef || "");
    setCommentText("");
  };

  // Analytics derivations (100% real data)
  const analytics = useMemo(() => {
    const app = mergedRows.filter((r) => r.applicable);
    const toDo = app.filter((r) => r.status === "To Do").length;
    const inProg = app.filter((r) => r.status === "In Progress").length;
    const inRev = app.filter((r) => r.status === "In Review").length;
    const comp = app.filter((r) => r.status === "Completed").length;
    const over = app.filter((r) => r.isOverdue).length;
    const upcoming30 = app.filter((r) => r.status !== "Completed" && r.daysLeft !== null && r.daysLeft >= 0 && r.daysLeft <= 30).length;
    const rate = app.length > 0 ? Math.round((comp / app.length) * 100) : null;
    const evidPending = evidenceList.filter((e) => e.status === "Pending" || e.status === "Submitted").length;

    const statusPie = [
      { name: "To Do", value: toDo },
      { name: "In Progress", value: inProg },
      { name: "In Review", value: inRev },
      { name: "Completed", value: comp },
    ].filter((d) => d.value > 0);

    const riskBar = ["Critical", "High", "Medium", "Low"]
      .map((lvl) => ({
        risk: lvl,
        completed: app.filter((r) => r.riskClassification === lvl && r.status === "Completed").length,
        open: app.filter((r) => r.riskClassification === lvl && r.status !== "Completed").length,
      }))
      .filter((d) => d.completed + d.open > 0);

    return {
      totalApplicable: app.length,
      toDo,
      inProg,
      inRev,
      comp,
      over,
      upcoming30,
      rate,
      evidPending,
      statusPie,
      riskBar,
    };
  }, [mergedRows, evidenceList]);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-5 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadData} />

          {/* Function Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <Link
                to="/grc/workflows"
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-200 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Compliance Workflows</span>
              </Link>
              <h1 className="text-xl sm:text-2xl font-black font-heading">{fnMeta.name} Compliance Workspace</h1>
              <p className="text-xs text-blue-100 max-w-2xl">{fnMeta.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={fnMeta.key}
                onChange={(e) => navigate(`/grc/functions/${e.target.value}`)}
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white"
                aria-label="Switch Compliance Function"
              >
                {FUNCTION_CATEGORIES.map((f) => (
                  <option key={f.key} value={f.key} className="text-slate-900">
                    {f.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleSyncJira}
                disabled={jiraSyncing || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{jiraSyncing ? "Syncing Jira..." : "Sync to Jira (GV)"}</span>
              </button>
              <button
                onClick={() => loadData(true)}
                disabled={loading}
                title="Sync statuses from Jira GV"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* 6-Stage Standard Compliance Cycle Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Standard GRC Execution Cycle
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {STANDARD_COMPLIANCE_CYCLE.map((c) => (
                <div key={c.step} className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#0C2D9C] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    {c.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#0C1B3A] truncate">{c.label}</div>
                    <div className="text-[9px] text-slate-500 line-clamp-1">{c.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                feedback.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Primary Workspace Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex flex-wrap gap-1 shadow-2xs">
            {[
              { id: "worklist" as const, label: "Register & Worklist", icon: List },
              { id: "timeline" as const, label: "Timeline View", icon: Clock },
              { id: "calendar" as const, label: "Calendar", icon: CalendarIcon },
              { id: "analytics" as const, label: "Function Analytics", icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? "bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#0C2D9C] hover:bg-blue-50/70"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: WORKLIST & REGISTER */}
          {activeTab === "worklist" && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                      placeholder="Search Act, rule, owner..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="All">All Statuses</option>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={priorityFilter}
                    onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="All">All Risk Levels</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <select
                    value={tierFilter}
                    onChange={(e) => { setTierFilter(e.target.value); setPage(1); }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="All">All Exposure Tiers</option>
                    <option value="Priority 1">Priority 1 (Highest Penalty)</option>
                    <option value="Priority 2">Priority 2 (Criminal/Cancel)</option>
                    <option value="Priority 3">Priority 3 (Governance)</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="risk">Sort: Risk</option>
                    <option value="status">Sort: Status</option>
                    <option value="name">Sort: Name</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 px-2">
                    <input
                      type="checkbox"
                      checked={onlyApplicable}
                      onChange={(e) => { setOnlyApplicable(e.target.checked); setPage(1); }}
                    />
                    Applicable Only
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 px-2">
                    <input
                      type="checkbox"
                      checked={onlyOverdue}
                      onChange={(e) => { setOnlyOverdue(e.target.checked); setPage(1); }}
                    />
                    Overdue
                  </label>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold ${
                      viewMode === "table" ? "bg-white text-[#0C2D9C] shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> Table
                  </button>
                  <button
                    onClick={() => setViewMode("kanban")}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold ${
                      viewMode === "kanban" ? "bg-white text-[#0C2D9C] shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" /> Kanban
                  </button>
                </div>
              </div>

              {viewMode === "table" ? (
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="p-3 font-bold">Obligation &amp; Priority Tier</th>
                          <th className="p-3 font-bold">Law &amp; Form</th>
                          <th className="p-3 font-bold">Frequency, Due &amp; Reminders</th>
                          <th className="p-3 font-bold">Owner &amp; Reviewer</th>
                          <th className="p-3 font-bold">Penalty for Delay</th>
                          <th className="p-3 font-bold">Jira</th>
                          <th className="p-3 font-bold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedRows.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center text-slate-500">
                              No compliance obligations match your current filter. Toggle off "Applicable Only" to inspect all 10 master templates for {fnMeta.name}.
                            </td>
                          </tr>
                        ) : (
                          pagedRows.map((row) => (
                            <tr
                              key={row.templateId}
                              onClick={() => openModal(row)}
                              className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                            >
                              <td className="p-3">
                                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                  <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${PRIORITY_TIER_META[row.priorityTier as keyof typeof PRIORITY_TIER_META]?.badgeCls || "bg-slate-100 text-slate-700"}`}>
                                    {row.priorityTier}
                                  </span>
                                  <span className="font-mono text-[9px] text-slate-400">{row.templateId}</span>
                                </div>
                                <div className="font-bold text-[#0C1B3A]">{row.complianceName}</div>
                                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{row.description}</div>
                                {row.needsRegulatoryValidation && (
                                  <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9px] font-bold">
                                    Regulatory Validation Required
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                <div className="font-semibold text-slate-800">{row.actAndRule}</div>
                                <div className="text-[10px] font-bold text-[#2563EB]">Form: {row.formRef}</div>
                                <div className="text-[10px] text-slate-400">{row.sectionRef}</div>
                              </td>
                              <td className="p-3">
                                <div className="font-semibold text-slate-800">{row.defaultPeriodicity}</div>
                                <div className={`text-[10px] ${row.isOverdue ? "text-rose-700 font-bold" : "text-slate-500"}`}>
                                  {row.dueDate || row.defaultDueRule}
                                </div>
                                <div className="text-[9px] text-slate-400 font-mono mt-0.5">Alerts: {row.reminderSchedule}</div>
                              </td>
                              <td className="p-3">
                                <div className="font-semibold text-slate-800">{row.responsibleEmployee}</div>
                                <div className="text-[10px] text-slate-500">Reviewer: {row.reviewerRole}</div>
                              </td>
                              <td className="p-3">
                                <div className="text-[10px] text-rose-700 font-semibold max-w-[170px] line-clamp-2">
                                  {row.penaltyForDelay}
                                </div>
                              </td>
                              <td className="p-3 font-mono text-[11px] font-bold text-[#2563EB]">
                                {row.jiraIssueKey || "—"}
                              </td>
                              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                <select
                                  value={row.status}
                                  disabled={savingItem}
                                  onChange={(e) => handleTransitionStatus(row, e.target.value as WorklistStatus)}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${STATUS_COLORS[row.status as WorklistStatus]}`}
                                >
                                  {STATUSES.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {totalPages > 1 && (
                    <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                      <span>Page {page} of {totalPages} ({filteredRows.length} items)</span>
                      <div className="flex gap-2">
                        <button
                          disabled={page <= 1}
                          onClick={() => setPage((p) => p - 1)}
                          className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <button
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                          className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Kanban View */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {STATUSES.map((col) => {
                    const colItems = filteredRows.filter((r) => r.status === col);
                    return (
                      <div key={col} className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-extrabold text-[#0C1B3A]">{col}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">
                            {colItems.length}
                          </span>
                        </div>
                        <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
                          {colItems.length === 0 ? (
                            <div className="p-4 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-xl">
                              No items in {col}
                            </div>
                          ) : (
                            colItems.map((row) => (
                              <div
                                key={row.templateId}
                                onClick={() => openModal(row)}
                                className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/50 cursor-pointer space-y-2"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono text-[10px] font-bold text-[#2563EB]">{row.templateId}</span>
                                  <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-bold">
                                    {row.riskClassification}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-[#0C1B3A] leading-snug">{row.complianceName}</div>
                                <div className="text-[10px] text-slate-500">Due: {row.dueDate || row.defaultDueRule}</div>
                                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-200/60">
                                  <span className="text-slate-600">{row.responsibleEmployee}</span>
                                  {row.jiraIssueKey && <span className="font-mono font-bold text-[#0C2D9C]">{row.jiraIssueKey}</span>}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TIMELINE VIEW */}
          {activeTab === "timeline" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#0C1B3A]">{fnMeta.name} Statutory Timeline</h2>
                  <p className="text-xs text-slate-500">
                    Start dates, configured due dates, review milestones, completion dates &amp; Jira sync tracking.
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(["week", "month", "quarter", "year"] as TimelineScale[]).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setTimelineScale(sc)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${
                        timelineScale === sc ? "bg-[#0C2D9C] text-white" : "text-slate-600"
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredRows.map((row) => (
                  <div
                    key={row.templateId}
                    onClick={() => openModal(row)}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_COLORS[row.status as WorklistStatus]}`}>
                          {row.status}
                        </span>
                        <span className="text-xs font-extrabold text-[#0C1B3A]">{row.complianceName}</span>
                        {row.isOverdue && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" /> Overdue
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Owner: <strong>{row.responsibleEmployee}</strong> · Reviewer: <strong>{fnMeta.reviewerRole}</strong> · Window: <strong className="uppercase">{timelineScale}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px]">
                      <div>
                        <div className="text-slate-400 text-[10px]">Start Date</div>
                        <div className="font-semibold text-slate-700">{row.startDate || "Not set"}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[10px]">Due Date</div>
                        <div className="font-bold text-[#0C2D9C]">{row.dueDate || row.defaultDueRule}</div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-[10px]">Completed</div>
                        <div className="font-semibold text-emerald-700">
                          {row.completedAt ? row.completedAt.slice(0, 10) : "Pending"}
                        </div>
                      </div>
                      {row.jiraIssueKey && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-mono font-bold">
                          {row.jiraIssueKey}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: CALENDAR VIEW */}
          {activeTab === "calendar" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
              <h2 className="text-base font-extrabold text-[#0C1B3A]">{fnMeta.name} Statutory Deadline Calendar</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredRows.map((row) => (
                  <div
                    key={row.templateId}
                    onClick={() => openModal(row)}
                    className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#2563EB]">{row.defaultPeriodicity}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_COLORS[row.status as WorklistStatus]}`}>
                        {row.status}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-[#0C1B3A]">{row.complianceName}</div>
                    <div className="text-[11px] text-slate-600">Due: {row.dueDate || row.defaultDueRule}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: FUNCTION ANALYTICS */}
          {activeTab === "analytics" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  { label: "Applicable Obligations", value: analytics.totalApplicable },
                  { label: "Completed", value: analytics.comp },
                  { label: "To Do (Pending)", value: analytics.toDo },
                  { label: "In Progress", value: analytics.inProg },
                  { label: "In Review", value: analytics.inRev },
                  { label: "Overdue", value: analytics.over },
                  { label: "Upcoming (30d)", value: analytics.upcoming30 },
                  { label: "Evidence Awaiting Review", value: analytics.evidPending },
                  { label: "Completion Rate", value: analytics.rate !== null ? `${analytics.rate}%` : "Insufficient data" },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
                    <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                    <div className="text-xl font-black text-[#0C1B3A] tabular-nums mt-1">{k.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-3">Workflow Status Distribution</h3>
                  {analytics.statusPie.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-slate-400">No applicable obligations.</div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={analytics.statusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80} label>
                            {analytics.statusPie.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-3">Risk Exposure (Completed vs Open)</h3>
                  {analytics.riskBar.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-xs text-slate-400">No risk records available.</div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.riskBar}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="risk" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="completed" stackId="a" fill="#102D78" name="Completed" />
                          <Bar dataKey="open" stackId="a" fill="#60A5FA" name="Open" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DETAIL & WORKFLOW TRANSITION MODAL */}
          {selectedRow && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#2563EB]">{selectedRow.templateId}</span>
                    <h3 className="text-base font-black text-[#0C1B3A] mt-0.5">{selectedRow.complianceName}</h3>
                    <p className="text-xs text-slate-500">{selectedRow.actAndRule} · {selectedRow.sectionRef}</p>
                  </div>
                  <button onClick={() => setSelectedRow(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                    <X className="w-4 h-4 text-slate-500" />
                  </button>
                </div>

                <div className="text-xs text-slate-700 space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  {selectedRow.authority && (
                    <div><strong>Regulatory Authority:</strong> {selectedRow.authority}</div>
                  )}
                  <div><strong>Applicability:</strong> {selectedRow.applicabilityReason}</div>
                  {selectedRow.complianceObjective && (
                    <div><strong>Compliance Objective:</strong> {selectedRow.complianceObjective}</div>
                  )}
                  {selectedRow.implementationRequirements && (
                    <div><strong>Implementation Requirements:</strong> {selectedRow.implementationRequirements}</div>
                  )}
                  <div><strong>Evidence Requirement:</strong> {selectedRow.evidenceRequirement}</div>
                  <div><strong>Statutory Due Rule:</strong> {selectedRow.defaultDueRule}</div>
                  {selectedRow.penaltyNote && (
                    <div><strong>Penalty / Consequence:</strong> {selectedRow.penaltyNote}</div>
                  )}
                  {selectedRow.capaGuidance && (
                    <div><strong>CAPA / Corrective Action:</strong> {selectedRow.capaGuidance}</div>
                  )}
                </div>

                {selectedRow.implementationSteps?.length > 0 && (
                  <div className="bg-blue-50/40 border border-blue-200/80 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="font-black text-[#0C1B3A]">Step-by-Step Implementation Procedure</div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-700">
                      {selectedRow.implementationSteps.map((step: string, idx: number) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                    {selectedRow.raciAssignment && (
                      <div className="pt-2 border-t border-blue-200/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        <div><span className="font-bold text-[#0C2D9C]">R:</span> {selectedRow.raciAssignment.responsible}</div>
                        <div><span className="font-bold text-[#0C2D9C]">A:</span> {selectedRow.raciAssignment.accountable}</div>
                        <div><span className="font-bold text-[#0C2D9C]">C:</span> {selectedRow.raciAssignment.consulted}</div>
                        <div><span className="font-bold text-[#0C2D9C]">I:</span> {selectedRow.raciAssignment.informed}</div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Configured Due Date</label>
                    <input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Responsible Employee</label>
                    <input
                      type="text"
                      value={editOwner}
                      onChange={(e) => setEditOwner(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Evidence Reference / URL</label>
                    <input
                      type="text"
                      value={editEvidenceRef}
                      onChange={(e) => setEditEvidenceRef(e.target.value)}
                      placeholder="Link to uploaded certificate"
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block font-bold text-slate-600 mb-1">Review Comment / Transition Note</label>
                  <textarea
                    rows={2}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add review notes or evidence verification remarks..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1.5">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        disabled={savingItem}
                        onClick={() =>
                          handleTransitionStatus(selectedRow, s, {
                            dueDate: editDueDate,
                            startDate: editStartDate,
                            responsibleEmployee: editOwner,
                            evidenceRef: editEvidenceRef,
                            comment: commentText,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                          selectedRow.status === s
                            ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50"
                        }`}
                      >
                        Set {s}
                      </button>
                    ))}
                  </div>
                  <Link
                    to="/grc/evidence"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    <span>Upload Certificate</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {(selectedRow.history?.length > 0 || selectedRow.comments?.length > 0) && (
                  <div className="border-t border-slate-100 pt-3 space-y-2 text-[11px]">
                    <div className="font-bold text-slate-700 flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5 text-[#2563EB]" /> Audit History &amp; Comments
                    </div>
                    {(selectedRow.history || []).map((h: any, idx: number) => (
                      <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200/70">
                        <span className="font-bold">{h.from} → {h.to}</span> by {h.actor} ·{" "}
                        <span className="text-slate-400">{new Date(h.timestamp).toLocaleString()}</span>
                        {h.comment && <div className="text-slate-600 mt-0.5">{h.comment}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
