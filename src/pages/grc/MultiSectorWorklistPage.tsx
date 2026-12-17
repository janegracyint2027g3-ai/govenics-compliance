// src/pages/grc/MultiSectorWorklistPage.tsx
// GOVENICS Enterprise Multi-Sector Compliance Workflow & Six-Worklist Platform
// Views: Role-Based | Group-Based | Dependency-Based | Approval | Exception | Time-Based | Admin Config

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Layers,
  Users,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Search,
  Download,
  Plus,
  X,
  Settings2,
  Play,
  Lock,
  FileCheck2,
  Wrench,
  Sparkles,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import {
  MULTI_SECTOR_TAXONOMY,
  CENTRAL_COMPLIANCE_FUNCTIONS,
  SECTOR_WORKFLOW_TEMPLATES,
  resolveIndustryCode,
  generateWorklistInstancesFromTemplates,
  type WorklistInstance,
  type WorkflowStatus,
  type IndustryTaxonomyItem,
  type SectorWorkflowTemplate,
} from "@/data/multiSectorWorkflowEngine";

type WorklistView =
  | "role"
  | "group"
  | "dependency"
  | "approval"
  | "exception"
  | "time"
  | "admin";

type GroupByField =
  | "none"
  | "industryCode"
  | "functionName"
  | "department"
  | "responsibleUser"
  | "responsibleRole"
  | "assignedGroup"
  | "obligationTitle"
  | "riskClassification"
  | "frequency"
  | "workflowStage"
  | "status";

const ALL_STATUSES: WorkflowStatus[] = [
  "Draft",
  "Scheduled",
  "Ready",
  "To Do",
  "In Progress",
  "Blocked",
  "Submitted",
  "In Review",
  "Revision Required",
  "Approved",
  "Completed",
  "Cancelled",
];

export default function MultiSectorWorklistPage() {
  const { company, user } = useAuth();
  const orgId = company?.companyId || user?.companyId || user?.userId || "ORG-DEFAULT";
  const detectedIndustry = resolveIndustryCode(company);

  const [activeView, setActiveView] = useState<WorklistView>("role");
  const [roleSubFilter, setRoleSubFilter] = useState<"all" | "my" | "pending" | "overdue" | "approvals" | "escalations" | "completed">("all");
  const [groupBy, setGroupBy] = useState<GroupByField>("none");
  const [search, setSearch] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState<string>(detectedIndustry);
  const [reportingPeriod, setReportingPeriod] = useState<string>(new Date().toISOString().slice(0, 7));

  const [instances, setInstances] = useState<WorklistInstance[]>([]);
  const [customIndustries, setCustomIndustries] = useState<IndustryTaxonomyItem[]>([]);
  const [customTemplates, setCustomTemplates] = useState<SectorWorkflowTemplate[]>([]);
  const [automationRules, setAutomationRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Drill-down modal
  const [selectedItem, setSelectedItem] = useState<WorklistInstance | null>(null);
  const [evidenceName, setEvidenceName] = useState("");
  const [approvalComment, setApprovalComment] = useState("");
  const [exceptionReason, setExceptionReason] = useState("");
  const [exceptionRootCause, setExceptionRootCause] = useState("");
  const [exceptionCapa, setExceptionCapa] = useState("");

  // Admin Config form
  const [newIndCode, setNewIndCode] = useState("");
  const [newIndName, setNewIndName] = useState("");
  const [newIndSubs, setNewIndSubs] = useState("");

  useEffect(() => {
    document.title = "Enterprise Multi-Sector Worklists | GOVENICS";
  }, []);

  useEffect(() => {
    setSelectedIndustry(detectedIndustry);
  }, [detectedIndustry]);

  const allIndustries = useMemo(
    () => [...MULTI_SECTOR_TAXONOMY, ...customIndustries],
    [customIndustries]
  );

  const allTemplates = useMemo(
    () => [...SECTOR_WORKFLOW_TEMPLATES, ...customTemplates],
    [customTemplates]
  );

  const loadEngineData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/compliance/workflow-engine", { credentials: "include" });
      if (res.ok) {
        const j = await res.json();
        if (j?.success) {
          setInstances(j.instances || []);
          setCustomIndustries(j.customIndustries || []);
          setCustomTemplates(j.customTemplates || []);
          setAutomationRules(j.automationRules || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEngineData();
  }, [loadEngineData]);

  const handleGenerateWorkflows = async () => {
    setBusy(true);
    setToast(null);
    try {
      const gen = generateWorklistInstancesFromTemplates({
        organizationId: orgId,
        legalEntityId: company?.businessRegistrationType || "PRIMARY-ENTITY",
        facilityId: company?.city || "PRIMARY-FACILITY",
        industryCode: selectedIndustry,
        subIndustry: company?.subIndustry || "",
        employeeCount: Number(company?.employeeCount) || 50,
        operations: company?.businessOperations || [],
        reportingPeriod,
        defaultOwner: user?.fullName || user?.email || "Compliance Lead",
        templates: allTemplates,
        existingInstances: instances,
      });

      if (gen.created.length === 0) {
        setToast({
          ok: true,
          text: `All applicable ${selectedIndustry} workflows for ${reportingPeriod} are already active (${gen.skippedDuplicates} duplicates prevented).`,
        });
        return;
      }

      const res = await fetch("/api/compliance/workflow-engine", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_workflows",
          instances: gen.created,
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setInstances(j.instances || []);
        setToast({ ok: true, text: j.message || "Workflows generated." });
      } else {
        setToast({ ok: false, text: j.error || "Failed to generate workflows." });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateInstance = async (instanceKey: string, payload: Record<string, any>) => {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/compliance/workflow-engine", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instanceKey, ...payload }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setInstances(j.instances || []);
        const updated = (j.instances || []).find((i: WorklistInstance) => i.instanceKey === instanceKey);
        if (updated) setSelectedItem(updated);
        const unlockNote = j.unlockedCount > 0 ? ` (${j.unlockedCount} dependent task(s) unlocked to Ready)` : "";
        setToast({ ok: true, text: `Updated successfully.${unlockNote}` });
      } else {
        setToast({ ok: false, text: j.error || "Update failed." });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddIndustry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIndCode.trim() || !newIndName.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/compliance/workflow-engine", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_industry",
          code: newIndCode,
          name: newIndName,
          subIndustries: newIndSubs,
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setCustomIndustries(j.customIndustries || []);
        setNewIndCode("");
        setNewIndName("");
        setNewIndSubs("");
        setToast({ ok: true, text: `Industry "${j.industry.name}" added dynamically.` });
      } else {
        setToast({ ok: false, text: j.error || "Failed to add industry." });
      }
    } finally {
      setBusy(false);
    }
  };

  // Top 8 Summary Cards (Single Source of Truth)
  const kpis = useMemo(() => {
    const me = (user?.fullName || user?.email || "").toLowerCase();
    const total = instances.length;
    const myTasks = instances.filter((i) => !me || i.responsibleUser.toLowerCase().includes(me)).length;
    const groupTasks = instances.filter((i) => Boolean(i.assignedGroup)).length;
    const pendingApprovals = instances.filter((i) => i.status === "In Review" || i.status === "Submitted").length;
    const blocked = instances.filter((i) => i.status === "Blocked").length;
    const exceptions = instances.filter((i) => i.hasException).length;
    const overdue = instances.filter((i) => i.isOverdue).length;
    const completed = instances.filter((i) => i.status === "Completed" || i.status === "Approved").length;
    return { total, myTasks, groupTasks, pendingApprovals, blocked, exceptions, overdue, completed };
  }, [instances, user?.fullName, user?.email]);

  // View-filtered worklist items
  const filteredInstances = useMemo(() => {
    let list = instances;
    if (activeView === "role") {
      if (roleSubFilter === "pending") list = list.filter((i) => !["Completed", "Approved", "Cancelled"].includes(i.status));
      if (roleSubFilter === "overdue") list = list.filter((i) => i.isOverdue);
      if (roleSubFilter === "approvals") list = list.filter((i) => i.status === "In Review" || i.status === "Submitted");
      if (roleSubFilter === "escalations") list = list.filter((i) => i.isEscalated);
      if (roleSubFilter === "completed") list = list.filter((i) => i.status === "Completed" || i.status === "Approved");
    } else if (activeView === "dependency") {
      list = list.filter((i) => i.predecessorKeys.length > 0 || i.status === "Blocked" || instances.some((x) => x.predecessorKeys.includes(i.instanceKey)));
    } else if (activeView === "approval") {
      list = list.filter((i) => i.status === "In Review" || i.status === "Submitted" || i.approvalHistory.length > 0 || i.workflowStage === "Approval");
    } else if (activeView === "exception") {
      list = list.filter((i) => i.hasException || i.isOverdue || i.status === "Blocked" || i.status === "Revision Required");
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.obligationTitle.toLowerCase().includes(q) ||
          i.activityTitle.toLowerCase().includes(q) ||
          i.functionName.toLowerCase().includes(q) ||
          i.assignedGroup.toLowerCase().includes(q) ||
          i.responsibleUser.toLowerCase().includes(q) ||
          i.industryCode.toLowerCase().includes(q)
      );
    }
    return list;
  }, [instances, activeView, roleSubFilter, search]);

  // Group By Engine (zero duplicate instances)
  const groupedData = useMemo(() => {
    if (groupBy === "none") return [{ group: "All Worklist Items", items: filteredInstances }];
    const map = new Map<string, WorklistInstance[]>();
    filteredInstances.forEach((it) => {
      const val = String((it as any)[groupBy] || "Unassigned");
      map.set(val, [...(map.get(val) || []), it]);
    });
    return Array.from(map.entries()).map(([group, items]) => ({ group, items }));
  }, [filteredInstances, groupBy]);

  const exportCsv = () => {
    const header = "InstanceKey,Industry,Function,Obligation,Activity,Stage,Status,Risk,Frequency,Group,Owner,DueDate,JiraKey\n";
    const rows = filteredInstances
      .map((i) =>
        [
          i.instanceKey,
          i.industryCode,
          i.functionName,
          i.obligationTitle,
          i.activityTitle,
          i.workflowStage,
          i.status,
          i.riskClassification,
          i.frequency,
          i.assignedGroup,
          i.responsibleUser,
          i.dueDate,
          i.jiraIssueKey || "",
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-worklist-${reportingPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-[#F5F7FB] py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Multi-Sector Compliance Workflow Management Engine · 19+ Sectors · 12 Functions</span>
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                Enterprise Multi-Sector Worklists
              </h1>
              <p className="text-xs text-blue-100 mt-0.5 max-w-2xl">
                Role-Based, Group-Based, Dependency-Controlled, Approval-Routed, Exception-Tracked &amp; Time-Scheduled compliance execution connected automatically to Jira &amp; Dashboards.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                aria-label="Sector for workflow generation"
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white"
              >
                {allIndustries.map((ind) => (
                  <option key={ind.code} value={ind.code} className="text-slate-900">
                    {ind.name}
                  </option>
                ))}
              </select>
              <input
                type="month"
                value={reportingPeriod}
                onChange={(e) => setReportingPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerateWorkflows}
                className="px-4 py-2 rounded-xl bg-white text-[#102D78] hover:bg-blue-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{busy ? "Generating..." : "Activate Sector Workflows"}</span>
              </button>
            </div>
          </div>

          {toast && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                toast.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Top 8 Executive Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {[
              { label: "Total Items", val: kpis.total, view: "role" as WorklistView },
              { label: "My Tasks", val: kpis.myTasks, view: "role" as WorklistView },
              { label: "Group Tasks", val: kpis.groupTasks, view: "group" as WorklistView },
              { label: "Approvals", val: kpis.pendingApprovals, view: "approval" as WorklistView },
              { label: "Blocked", val: kpis.blocked, view: "dependency" as WorklistView },
              { label: "Exceptions", val: kpis.exceptions, view: "exception" as WorklistView },
              { label: "Overdue", val: kpis.overdue, view: "time" as WorklistView },
              { label: "Completed", val: kpis.completed, view: "role" as WorklistView },
            ].map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => setActiveView(c.view)}
                className="text-left bg-white border border-slate-200/90 hover:border-[#2457D6] rounded-2xl p-3.5 shadow-2xs transition-all"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{c.label}</div>
                <div className="text-xl font-black text-[#0C1B3A] mt-1 tabular-nums">{c.val}</div>
              </button>
            ))}
          </div>

          {/* 6 Worklist Views + Admin Config Tab Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-2 shadow-2xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: "role" as const, label: "1. Role-Based", Icon: Users },
                { id: "group" as const, label: "2. Group-Based", Icon: Layers },
                { id: "dependency" as const, label: "3. Dependency", Icon: GitBranch },
                { id: "approval" as const, label: "4. Approval", Icon: CheckCircle2 },
                { id: "exception" as const, label: "5. Exception & CAPA", Icon: ShieldAlert },
                { id: "time" as const, label: "6. Time-Based", Icon: Clock },
                { id: "admin" as const, label: "Admin Config", Icon: Settings2 },
              ].map((t) => {
                const Icon = t.Icon;
                const active = activeView === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveView(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all ${
                      active
                        ? "bg-gradient-to-r from-[#0C1B3A] to-[#2457D6] text-white shadow-xs"
                        : "text-slate-600 hover:bg-blue-50 hover:text-[#102D78]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {activeView !== "admin" && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search worklists..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value as GroupByField)}
                  aria-label="Group worklist by"
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
                >
                  <option value="none">Group By: None</option>
                  <option value="industryCode">Industry</option>
                  <option value="functionName">Compliance Function</option>
                  <option value="department">Department</option>
                  <option value="responsibleUser">Employee</option>
                  <option value="responsibleRole">Role</option>
                  <option value="assignedGroup">Group / Team</option>
                  <option value="obligationTitle">Obligation</option>
                  <option value="riskClassification">Risk</option>
                  <option value="frequency">Frequency</option>
                  <option value="workflowStage">Workflow Stage</option>
                  <option value="status">Status</option>
                </select>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#102D78]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
              </div>
            )}
          </div>

          {/* Role Sub-filters */}
          {activeView === "role" && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { id: "all" as const, label: "All Responsibilities" },
                { id: "pending" as const, label: "My Pending" },
                { id: "overdue" as const, label: "My Overdue" },
                { id: "approvals" as const, label: "My Approvals" },
                { id: "escalations" as const, label: "My Escalations" },
                { id: "completed" as const, label: "My Completed" },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setRoleSubFilter(sub.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold border transition-colors ${
                    roleSubFilter === sub.id
                      ? "bg-[#102D78] text-white border-[#102D78]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          {/* MAIN WORKLIST VIEWS (1–6) */}
          {activeView !== "admin" ? (
            loading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                Loading organization workflow instances...
              </div>
            ) : filteredInstances.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-3">
                <div className="text-sm font-black text-[#0C1B3A]">
                  No workflow instances generated for this view yet
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Select your industry sector above and click <strong>Activate Sector Workflows</strong> to generate multi-activity, dependency-controlled worklist items automatically.
                </p>
                <button
                  type="button"
                  onClick={handleGenerateWorkflows}
                  className="px-4 py-2 rounded-xl bg-[#102D78] text-white text-xs font-extrabold hover:bg-[#2457D6]"
                >
                  Activate {allIndustries.find((i) => i.code === selectedIndustry)?.name || selectedIndustry} Workflows
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {groupedData.map((grp) => (
                  <div key={grp.group} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h2 className="text-sm font-black text-[#0C1B3A]">{grp.group}</h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[11px] font-extrabold">
                        {grp.items.length} item(s)
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                            <th className="py-2 px-3">Activity &amp; Obligation</th>
                            <th className="py-2 px-3">Function / Group</th>
                            <th className="py-2 px-3">Stage &amp; Dependencies</th>
                            <th className="py-2 px-3">Role / Owner</th>
                            <th className="py-2 px-3">Frequency / Due</th>
                            <th className="py-2 px-3">Status &amp; Flags</th>
                          </tr>
                        </thead>
                        <tbody>
                          {grp.items.map((it) => (
                            <tr
                              key={it.instanceKey}
                              onClick={() => setSelectedItem(it)}
                              className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer"
                            >
                              <td className="py-2.5 px-3">
                                <div className="font-mono text-[10px] font-bold text-[#2457D6]">
                                  {it.obligationId} · {it.activityId} (v{it.templateVersion})
                                </div>
                                <div className="font-bold text-[#0C1B3A]">{it.activityTitle}</div>
                                <div className="text-[10px] text-slate-500">{it.obligationTitle}</div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-[#102D78]">{it.functionName}</div>
                                <div className="text-[10px] text-slate-500">{it.assignedGroup} (Lead: {it.groupLead})</div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-slate-700">{it.workflowStage}</div>
                                {it.predecessorKeys.length > 0 ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                                    <Lock className="w-3 h-3" /> {it.predecessorKeys.length} prerequisite(s)
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-emerald-700 font-semibold">No blockers</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-800">{it.responsibleUser}</div>
                                <div className="text-[10px] text-slate-500">
                                  R: {it.responsibleRole} · A: {it.accountableRole}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">
                                <div className="font-semibold">{it.frequency}</div>
                                <div className="text-[10px]">{it.dueDate}</div>
                              </td>
                              <td className="py-2.5 px-3 space-y-1">
                                <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                                  {it.status}
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {it.isOverdue && <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-bold">OVERDUE</span>}
                                  {it.hasException && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">EXCEPTION</span>}
                                  {it.isEscalated && <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 text-[9px] font-bold">ESCALATED</span>}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* ADMIN CONFIGURATION ENGINE */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form onSubmit={handleAddIndustry} className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
                <h2 className="text-sm font-black text-[#0C1B3A] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#2457D6]" />
                  <span>Add Custom Industry &amp; Sub-Industries (Zero Code)</span>
                </h2>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Industry Code</label>
                  <input
                    type="text"
                    value={newIndCode}
                    onChange={(e) => setNewIndCode(e.target.value)}
                    placeholder="e.g., aviation-mro"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Industry Name</label>
                  <input
                    type="text"
                    value={newIndName}
                    onChange={(e) => setNewIndName(e.target.value)}
                    placeholder="e.g., Aviation & MRO"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Sub-Industries (comma-separated)</label>
                  <input
                    type="text"
                    value={newIndSubs}
                    onChange={(e) => setNewIndSubs(e.target.value)}
                    placeholder="Airlines, Ground Handling, Maintenance"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-[#102D78] hover:bg-[#2457D6] text-white font-extrabold"
                >
                  Save Industry to Taxonomy
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
                <h2 className="text-sm font-black text-[#0C1B3A]">
                  Event-Driven Automation Rules ({automationRules.length}) &amp; Published Templates ({allTemplates.length})
                </h2>
                <div className="divide-y divide-slate-100">
                  {automationRules.map((r: any) => (
                    <div key={r.ruleCode} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0C1B3A]">{r.ruleCode}: {r.triggerEvent}</div>
                        <div className="text-slate-500">{r.action}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                        Active
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <div className="font-bold text-[#0C1B3A] mb-1.5">Central Compliance Functions ({CENTRAL_COMPLIANCE_FUNCTIONS.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {CENTRAL_COMPLIANCE_FUNCTIONS.map((f) => (
                      <span key={f.key} className="px-2.5 py-1 rounded-lg bg-[#EAF1FF] text-[#102D78] font-bold text-[11px]">
                        {f.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WORKLIST DRILL-DOWN DRAWER / MODAL (PORTAL) */}
          {selectedItem &&
            typeof document !== "undefined" &&
            createPortal(
              <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-left text-xs">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-[#2457D6]">
                        {selectedItem.templateCode} v{selectedItem.templateVersion} · {selectedItem.activityId}
                      </span>
                      <h3 className="text-base font-black text-[#0C1B3A] mt-0.5">{selectedItem.activityTitle}</h3>
                      <p className="text-slate-500">{selectedItem.obligationTitle} ({selectedItem.actAndRule})</p>
                    </div>
                    <button type="button" onClick={() => setSelectedItem(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                      <X className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>

                  {/* Status Transition Controls */}
                  <div className="space-y-1.5">
                    <div className="font-bold text-slate-700">Workflow Status (12-State Lifecycle)</div>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() => handleUpdateInstance(selectedItem.instanceKey, { status: st })}
                          className={`px-2.5 py-1 rounded-lg font-bold border ${
                            selectedItem.status === st
                              ? "bg-[#102D78] text-white border-[#102D78]"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Evidence Upload & Versioning */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="font-bold text-[#0C1B3A] flex items-center gap-1.5">
                      <FileCheck2 className="w-4 h-4 text-[#2457D6]" />
                      <span>Evidence Submission (Required: {selectedItem.evidenceRequirement})</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={evidenceName}
                        onChange={(e) => setEvidenceName(e.target.value)}
                        placeholder="Document name / ARN / Certificate ref..."
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                      />
                      <button
                        type="button"
                        disabled={busy || !evidenceName.trim()}
                        onClick={() => {
                          handleUpdateInstance(selectedItem.instanceKey, {
                            evidenceItem: { name: evidenceName.trim() },
                          });
                          setEvidenceName("");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#2457D6] text-white font-bold"
                      >
                        Submit Evidence
                      </button>
                    </div>
                    {selectedItem.evidenceRefs.length > 0 && (
                      <div className="text-[11px] text-slate-600 space-y-1">
                        {selectedItem.evidenceRefs.map((ev) => (
                          <div key={ev.id}>• {ev.name} (v{ev.version} · {ev.status})</div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Approval Routing */}
                  <div className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-200 space-y-2">
                    <div className="font-bold text-[#0C1B3A]">Approval Decision (Approver: {selectedItem.approverRole})</div>
                    <input
                      type="text"
                      value={approvalComment}
                      onChange={(e) => setApprovalComment(e.target.value)}
                      placeholder="Review remarks..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          handleUpdateInstance(selectedItem.instanceKey, {
                            approvalDecision: "Approved",
                            approvalComment,
                          });
                          setApprovalComment("");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#102D78] text-white font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          handleUpdateInstance(selectedItem.instanceKey, {
                            approvalDecision: "Revision Required",
                            approvalComment,
                          });
                          setApprovalComment("");
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold"
                      >
                        Request Revision
                      </button>
                    </div>
                  </div>

                  {/* Exception & CAPA Branch */}
                  <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2">
                    <div className="font-bold text-[#0C1B3A] flex items-center gap-1.5">
                      <Wrench className="w-4 h-4 text-amber-700" />
                      <span>Exception &amp; CAPA Branch</span>
                    </div>
                    {selectedItem.exceptionDetails && !selectedItem.exceptionDetails.verifiedClosed ? (
                      <div className="space-y-1.5">
                        <div><strong>Reason:</strong> {selectedItem.exceptionDetails.reason}</div>
                        <div><strong>Root Cause:</strong> {selectedItem.exceptionDetails.rootCause}</div>
                        <div><strong>CAPA:</strong> {selectedItem.exceptionDetails.correctiveAction}</div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUpdateInstance(selectedItem.instanceKey, {
                              exceptionDetails: { ...selectedItem.exceptionDetails, verifiedClosed: true },
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold"
                        >
                          Verify &amp; Close Exception
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={exceptionReason}
                          onChange={(e) => setExceptionReason(e.target.value)}
                          placeholder="Deviation / Failed inspection reason..."
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={exceptionRootCause}
                            onChange={(e) => setExceptionRootCause(e.target.value)}
                            placeholder="Root cause..."
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                          />
                          <input
                            type="text"
                            value={exceptionCapa}
                            onChange={(e) => setExceptionCapa(e.target.value)}
                            placeholder="Corrective action (CAPA)..."
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={busy || !exceptionReason.trim()}
                          onClick={() => {
                            handleUpdateInstance(selectedItem.instanceKey, {
                              exceptionDetails: {
                                severity: selectedItem.riskClassification,
                                reason: exceptionReason.trim(),
                                rootCause: exceptionRootCause.trim() || "Under investigation",
                                correctiveAction: exceptionCapa.trim() || "Remediation assigned",
                                preventiveAction: "Process control update",
                                targetDate: selectedItem.dueDate,
                                capaLinked: true,
                                verifiedClosed: false,
                              },
                            });
                            setExceptionReason("");
                            setExceptionRootCause("");
                            setExceptionCapa("");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold inline-flex items-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Raise Exception &amp; Link CAPA</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Audit Trail */}
                  {selectedItem.auditTrail.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 space-y-1.5">
                      <div className="font-bold text-slate-700">Immutable Workflow Audit Trail</div>
                      {selectedItem.auditTrail.slice(0, 6).map((a, i) => (
                        <div key={i} className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]">
                          <strong>{a.action}</strong> by {a.actor} · {a.details} ·{" "}
                          <span className="text-slate-400">{new Date(a.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>,
              document.body
            )}
        </div>
      </div>
    </Layout>
  );
}
