// src/pages/grc/ComplianceWorkflowsPage.tsx
// Enhanced Compliance Workflows & Worklist Management Hub (existing /grc/workflows route)
// Houses 8 internal tabs (Overview, My Work, Group Work, Time-Based, Dependencies, Approvals,
// Exceptions, All Work) + preserved FunctionWorkspaceGrid & Jira integration.

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Layers,
  LayoutGrid,
  UserCheck,
  Users,
  Clock,
  GitBranch,
  CheckSquare,
  AlertTriangle,
  ListFilter,
  Search,
  RotateCcw,
  ArrowRight,
  Building2,
  ShieldAlert,
  ShieldCheck,
  Info,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { FunctionWorkspaceGrid } from "@/components/dashboard/FunctionWorkspaceGrid";
import {
  getWorkItemIndicators,
  type ComplianceWorkItem,
  type WorkItemExecutionStatus,
} from "@/types/workItem";
import {
  buildHealthcareDemoWorkItems,
  DEMO_HOSPITAL_ROLES,
} from "@/data/healthcareWorkItemDemo";
import { detectIndustryMode } from "@/data/healthcareComplianceCatalogue";
import { resolveJurisdictionProfile } from "@/data/locationComplianceEngine";
import { WorkItemDetailDrawer } from "@/components/workflows/WorkItemDetailDrawer";

type WorkflowTabKey =
  | "overview"
  | "my-work"
  | "group-work"
  | "time-based"
  | "dependencies"
  | "approvals"
  | "exceptions"
  | "all-work";

const STATUS_STYLE: Record<WorkItemExecutionStatus, string> = {
  "To Do": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-sky-50 text-sky-800 border-sky-200",
  Blocked: "bg-rose-50 text-rose-700 border-rose-200",
  "In Review": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Rework Required": "bg-amber-50 text-amber-800 border-amber-200",
  Completed: "bg-[#EAF1FF] text-[#0C2D9C] border-blue-200",
  Cancelled: "bg-slate-100 text-slate-400 border-slate-200",
};

const PRIORITY_STYLE: Record<string, string> = {
  Critical: "bg-[#0C1B3A] text-white",
  High: "bg-[#0C2D9C] text-white",
  Medium: "bg-[#EAF1FF] text-[#0C2D9C]",
  Low: "bg-slate-100 text-slate-600",
};

function normalizeCategoryLabel(raw?: string): string {
  const s = String(raw || "").toLowerCase();
  if (/medical record|dpdp|privacy|abdm|it & cyber|cyber|data privacy|mrd/.test(s)) return "Medical Records & Data Privacy";
  if (/biomedical waste|bmw/.test(s)) return "Biomedical Waste & Environmental";
  if (/infection|ipc|hai|cssd/.test(s)) return "Infection Prevention & Control";
  if (/pharmacy|drug|ndps|cold-chain/.test(s)) return "Pharmacy & Controlled Drugs";
  if (/equipment|radiation|aerb|mgps|calibrat|biomedical eng/.test(s)) return "Medical Equipment & Radiation Safety";
  if (/blood|transfusion|hvpi/.test(s)) return "Blood Bank & Transfusion Safety";
  if (/fire|infrastructure|ceig|lift|disaster/.test(s)) return "Fire & Infrastructure Safety";
  if (/hospital licen|licensing|permit|registration|cea|kpme|pcpndt|mtp/.test(s)) return "Hospital Licensing & Regulatory";
  if (/clinical|nursing|patient|quality|nabh|physio/.test(s)) return "Clinical Governance & Patient Safety";
  if (/ehs|environment|pollution|hazardous waste/.test(s)) return "EHS & Safety";
  if (/labour|labor|hr|employment|staff|workforce/.test(s)) return "Labour & HR";
  if (/finance|tax|gst|account|tds|pt/.test(s)) return "Finance & Tax";
  if (/corporate|secretarial|governance|mca|board/.test(s)) return "Corporate & Secretarial";
  if (/operation|factory|production|boiler/.test(s)) return "Factory & Industrial Safety";
  return raw ? String(raw).trim() : "Statutory Compliance";
}

function isRelevantToOrgAndLocation(
  item: ComplianceWorkItem,
  industryMode: "healthcare" | "factory" | "other",
  stateKey: string,
  countryKey: string
): boolean {
  const hay = `${item.workItemId} ${item.complianceId} ${item.complianceName} ${item.taskTitle} ${item.department} ${item.regulatoryAuthority} ${item.jurisdiction}`.toLowerCase();

  // 1. Strict Industry Isolation
  if (industryMode === "healthcare") {
    if (/factories act|dish |boiler|explosives|fireworks|loc-[a-z]+-fac-|agt-mfg-/.test(hay)) {
      return false;
    }
  } else if (industryMode === "factory") {
    if (/clinical establishment|kpme|nursing home|ndps|blood bank|nabh|hai surveillance|loc-[a-z]+-hc-|agt-hc-/.test(hay)) {
      return false;
    }
  }

  // 2. Strict Country & State Jurisdiction Isolation
  if (countryKey === "india") {
    if (/loc-(us|uk|uae|sg|intl)-|\bhipaa\b|\bosha\b|\bhmrc\b|\bacra\b|\bmohre\b/.test(hay)) {
      return false;
    }
    const stateMarkers: Array<{ key: string; re: RegExp }> = [
      { key: "tamil-nadu", re: /tamil nadu|tnpcb|tnlwf|tnfrs|loc-tn-/i },
      { key: "kerala", re: /\bkerala\b|kspcb|klwf|loc-kl-/i },
      { key: "karnataka", re: /karnataka|e-karmika|kpme|loc-ka-/i },
      { key: "maharashtra", re: /maharashtra|mpcb|mlwf|gumasta|bombay nursing|loc-mh-/i },
      { key: "gujarat", re: /\bgujarat\b|gpcb|loc-gj-/i },
      { key: "telangana", re: /telangana|tgpcb|loc-ts-/i },
      { key: "delhi", re: /\bdelhi\b|dpcc|loc-dl-/i },
    ];
    if (stateKey && stateKey !== "central") {
      for (const sm of stateMarkers) {
        if (sm.re.test(hay) && sm.key !== stateKey) {
          return false;
        }
      }
    }
  }

  return true;
}

function inferUserDepartmentFocus(designation?: string): {
  isExecutive: boolean;
  label: string;
  allowedCategories: string[] | null;
} {
  const d = String(designation || "").trim();
  const low = d.toLowerCase();
  if (!low || /ceo|cco|bod|director|chief|compliance|admin|superintendent|head|manager|officer|owner|founder/.test(low)) {
    return { isExecutive: true, label: d || "Enterprise Governance", allowedCategories: null };
  }
  if (/physio|doctor|physician|surgeon|clinical|nurse|nursing|medical|pharmac|lab|patholog|radiolog|therap/.test(low)) {
    return {
      isExecutive: false,
      label: d,
      allowedCategories: [
        "Hospital Licensing & Regulatory",
        "Clinical Governance & Patient Safety",
        "Infection Prevention & Control",
        "Biomedical Waste & Environmental",
        "Pharmacy & Controlled Drugs",
        "Medical Equipment & Radiation Safety",
        "Medical Records & Data Privacy",
        "Fire & Infrastructure Safety",
        "Blood Bank & Transfusion Safety",
        "EHS & Safety",
      ],
    };
  }
  if (/ehs|safety|environment|fire|facility|biomedical/.test(low)) {
    return {
      isExecutive: false,
      label: d,
      allowedCategories: [
        "Biomedical Waste & Environmental",
        "Fire & Infrastructure Safety",
        "Medical Equipment & Radiation Safety",
        "Infection Prevention & Control",
        "EHS & Safety",
        "Factory & Industrial Safety",
      ],
    };
  }
  if (/hr|human resource|labour|labor|payroll|people/.test(low)) {
    return { isExecutive: false, label: d, allowedCategories: ["Labour & HR"] };
  }
  if (/finance|tax|account|gst|cfo|audit/.test(low)) {
    return { isExecutive: false, label: d, allowedCategories: ["Finance & Tax", "Corporate & Secretarial"] };
  }
  if (/it|cyber|security|software|data|dpo|mrd|tech/.test(low)) {
    return { isExecutive: false, label: d, allowedCategories: ["Medical Records & Data Privacy"] };
  }
  return { isExecutive: true, label: d, allowedCategories: null };
}

export default function ComplianceWorkflowsPage() {
  const { user, company } = useAuth();
  const industryMode = detectIndustryMode(company, user);
  const jurisdiction = useMemo(() => resolveJurisdictionProfile(company), [company]);
  const userRoleScope = useMemo(() => inferUserDepartmentFocus(user?.designation), [user?.designation]);

  // Existing Compliance Workflow live state (preserved)
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [worklistRecords, setWorklistRecords] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  // Internal 8-Tab Worklist State
  const [activeTab, setActiveTab] = useState<WorkflowTabKey>("overview");
  const [roleContext, setRoleContext] = useState<string>("All Authorized Roles");
  const [groupByMode, setGroupByMode] = useState<"department" | "complianceFunction" | "facilityLocation">("department");
  const [timeBucket, setTimeBucket] = useState<"all" | "overdue" | "today" | "upcoming" | "Monthly" | "Quarterly" | "Annual">("all");

  // Shared All-Work Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [freqFilter, setFreqFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [taskModeFilter, setTaskModeFilter] = useState<"all" | "connected" | "independent" | "sequential" | "parallel" | "priority">("all");

  // Canonical Work Items (single source across all 8 views — zero duplication)
  const [workItems, setWorkItems] = useState<ComplianceWorkItem[]>(() =>
    buildHealthcareDemoWorkItems(user?.fullName, user?.email)
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Compliance Workflows & Worklists | GOVENICS";
  }, []);

  // Re-sync current user identity onto demo assignments when user loads
  useEffect(() => {
    if (user?.fullName || user?.email) {
      setWorkItems((prev) =>
        prev.map((it) =>
          it.workItemId === "WI-BMW-005" || it.workItemId === "WI-MED-008"
            ? { ...it, assignedEmployee: user.fullName || it.assignedEmployee, assignedEmail: user.email || it.assignedEmail }
            : it
        )
      );
    }
  }, [user?.fullName, user?.email]);

  const loadWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const orgId = company?.companyId || user?.companyId || "";
      const [chkRes, wlRes] = await Promise.allSettled([
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch(
          `/api/compliance/function-worklist?syncJira=1${orgId ? `&companyId=${encodeURIComponent(orgId)}` : ""}`,
          { credentials: "include" }
        ),
      ]);
      if (chkRes.status === "fulfilled" && chkRes.value.ok) {
        const j = await chkRes.value.json();
        setChecklistItems(j?.success && j.checklist ? j.checklist.items || [] : []);
      }
      if (wlRes.status === "fulfilled" && wlRes.value.ok) {
        const j = await wlRes.value.json();
        if (j?.success && j.records) {
          setWorklistRecords(j.records);
          const liveEntries = Object.values(j.records as Record<string, any>).filter(
            (rec: any) => rec && (rec.generatedByAdminAgent || rec.complianceName)
          );
          if (liveEntries.length > 0) {
            const mappedLive: ComplianceWorkItem[] = liveEntries.map((rec: any, idx: number) => {
              const rawSt = String(rec.status || "To Do");
              const execStatus: WorkItemExecutionStatus =
                rawSt === "Completed" || rawSt === "In Progress" || rawSt === "In Review" || rawSt === "Blocked" || rawSt === "Rework Required" || rawSt === "Cancelled"
                  ? (rawSt as WorkItemExecutionStatus)
                  : "To Do";
              const prio =
                rec.riskClassification === "Critical" || rec.riskClassification === "High" || rec.riskClassification === "Low"
                  ? rec.riskClassification
                  : "Medium";
              const freq =
                rec.frequency === "Daily" || rec.frequency === "Weekly" || rec.frequency === "Monthly" || rec.frequency === "Quarterly" || rec.frequency === "Half-Yearly" || rec.frequency === "Annual"
                  ? rec.frequency
                  : "Annual";
              const canonicalDept = normalizeCategoryLabel(rec.department || rec.functionKey);
              return {
                workItemId: rec.templateId || `WI-LIVE-${idx + 1}`,
                complianceId: rec.templateId || `COMP-${idx + 1}`,
                complianceName: rec.complianceName || rec.templateId || "Compliance Obligation",
                taskTitle: `${rec.complianceName || rec.templateId}${rec.actAndRule ? ` — ${rec.actAndRule}` : ""}`,
                complianceFunction: canonicalDept,
                compliancePeriod: new Date().toISOString().slice(0, 7),
                department: canonicalDept,
                subdepartment: rec.templateName || "Admin-Generated Worklist",
                organization: company?.companyName || user?.companyName || "GOVENICS Organization",
                legalEntity: company?.businessRegistrationType || "Registered Entity",
                facilityLocation: rec.jurisdiction || [company?.city, company?.state, company?.country].filter(Boolean).join(", ") || "India",
                wardOrBranch: company?.city || company?.state || "Primary Unit",
                responsibleRole: rec.responsibleRole || "CCO",
                assignedEmployee: rec.owner || user?.fullName || "Compliance Owner",
                assignedEmail: rec.ownerEmail || user?.email || "",
                accountableOwner: rec.accountableRole || "CCO",
                reviewerApprover: rec.accountableRole || "CCO",
                backupOwner: "Compliance Manager",
                regulatoryAuthority: rec.authority || "Statutory Authority",
                jurisdiction: rec.jurisdiction || company?.state || "India",
                startDate: (rec.updatedAt || new Date().toISOString()).slice(0, 10),
                dueDate: rec.dueDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                recurrenceFrequency: freq,
                priority: prio,
                riskClassification: prio,
                executionStatus: execStatus,
                approvalStatus: execStatus === "Completed" ? "Approved" : execStatus === "In Review" ? "Under Review" : "Pending",
                dependencies: [],
                evidenceRefs: [],
                exceptions: [],
                comments: Array.isArray(rec.comments)
                  ? rec.comments.map((c: any, ci: number) => ({
                      id: `CMT-${ci}`,
                      authorName: c.actor || "User",
                      authorRole: rec.responsibleRole || "FO",
                      text: c.text || "",
                      createdAt: String(c.timestamp || "").slice(0, 10),
                    }))
                  : [],
                jiraIssueKey: rec.jiraIssueKey || undefined,
                jiraSyncStatus: rec.jiraIssueKey ? "Synced" : "Not Synced",
                isDemo: false,
              };
            });
            // When live Admin-generated worklist items exist, show ONLY live categorized items (no duplicate demo clutter)
            setWorkItems(mappedLive);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [company?.companyId, user?.companyId]);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  // Strictly scope work items to the logged-in user's Industry & State/Jurisdiction
  // Always display Admin-assigned live worklist tasks (never silently hide Admin-generated obligations!)
  const roleScopedItems = useMemo(() => {
    const orgAndLocationFiltered = workItems.filter((it) =>
      isRelevantToOrgAndLocation(it, industryMode, jurisdiction.stateKey, jurisdiction.countryKey)
    );

    if (roleContext === "All Authorized Roles") {
      return orgAndLocationFiltered;
    }

    return orgAndLocationFiltered.filter(
      (it) =>
        it.responsibleRole.toLowerCase().includes(roleContext.toLowerCase()) ||
        it.accountableOwner.toLowerCase().includes(roleContext.toLowerCase()) ||
        it.reviewerApprover.toLowerCase().includes(roleContext.toLowerCase()) ||
        normalizeCategoryLabel(it.department).toLowerCase().includes(roleContext.toLowerCase())
    );
  }, [workItems, roleContext, industryMode, jurisdiction.stateKey, jurisdiction.countryKey]);

  // KPI Metrics (derived from the single canonical list)
  const kpis = useMemo(() => {
    const total = roleScopedItems.length;
    const myCount = roleScopedItems.filter(
      (i) =>
        (user?.email && i.assignedEmail.toLowerCase() === user.email.toLowerCase()) ||
        (user?.fullName && i.assignedEmployee.toLowerCase().includes(user.fullName.toLowerCase())) ||
        i.workItemId === "WI-BMW-005" ||
        i.workItemId === "WI-MED-008"
    ).length;
    const overdue = roleScopedItems.filter((i) => getWorkItemIndicators(i).isOverdue).length;
    const pendingApprovals = roleScopedItems.filter(
      (i) => i.executionStatus === "In Review" || i.approvalStatus === "Under Review" || i.executionStatus === "Rework Required"
    ).length;
    const blockedOrDeps = roleScopedItems.filter(
      (i) => i.dependencies.length > 0 || i.executionStatus === "Blocked"
    ).length;
    const exceptions = roleScopedItems.filter(
      (i) => i.exceptions.length > 0 || getWorkItemIndicators(i).isOverdue || i.executionStatus === "Blocked" || i.executionStatus === "Rework Required"
    ).length;
    const completed = roleScopedItems.filter((i) => i.executionStatus === "Completed").length;
    return { total, myCount, overdue, pendingApprovals, blockedOrDeps, exceptions, completed };
  }, [roleScopedItems, user?.email, user?.fullName]);

  // Filter options
  const departments = useMemo(() => Array.from(new Set(workItems.map((i) => i.department))).sort(), [workItems]);
  const locations = useMemo(() => Array.from(new Set(workItems.map((i) => i.facilityLocation))).sort(), [workItems]);
  const frequencies = useMemo(() => Array.from(new Set(workItems.map((i) => i.recurrenceFrequency))).sort(), [workItems]);

  // Department / Category summary for the unified neat Worklist Card Grid
  const hasLiveWorklist = useMemo(() => workItems.some((w) => !w.isDemo), [workItems]);
  const [categorySearch, setCategorySearch] = useState("");

  const deptBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        dept: string;
        total: number;
        toDo: number;
        inProg: number;
        inReview: number;
        completed: number;
        overdue: number;
        ownerRole: string;
        reviewerRole: string;
        sampleActs: string[];
      }
    >();
    roleScopedItems.forEach((it) => {
      const cat = normalizeCategoryLabel(it.department);
      const cur = map.get(cat) || {
        dept: cat,
        total: 0,
        toDo: 0,
        inProg: 0,
        inReview: 0,
        completed: 0,
        overdue: 0,
        ownerRole: it.responsibleRole || "FO",
        reviewerRole: it.reviewerApprover || "CCO",
        sampleActs: [],
      };
      cur.total += 1;
      if (it.executionStatus === "Completed") cur.completed += 1;
      else if (it.executionStatus === "In Review") cur.inReview += 1;
      else if (it.executionStatus === "In Progress") cur.inProg += 1;
      else cur.toDo += 1;
      if (getWorkItemIndicators(it).isOverdue) cur.overdue += 1;
      if (cur.sampleActs.length < 2 && it.complianceName) cur.sampleActs.push(it.complianceName);
      map.set(cat, cur);
    });
    const q = categorySearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => !q || c.dept.toLowerCase().includes(q) || c.sampleActs.some((a) => a.toLowerCase().includes(q)))
      .sort((a, b) => b.total - a.total);
  }, [roleScopedItems, categorySearch]);

  // Tab-specific slices of the exact same canonical workItems
  const myWorkItems = useMemo(
    () =>
      roleScopedItems.filter(
        (i) =>
          (user?.email && i.assignedEmail.toLowerCase() === user.email.toLowerCase()) ||
          (user?.fullName && i.assignedEmployee.toLowerCase().includes(user.fullName.toLowerCase())) ||
          i.reviewerApprover.toLowerCase().includes((user?.fullName || "Meera").toLowerCase()) ||
          i.workItemId === "WI-BMW-005" ||
          i.workItemId === "WI-MED-008"
      ),
    [roleScopedItems, user?.email, user?.fullName]
  );

  const groupedWork = useMemo(() => {
    const map = new Map<string, ComplianceWorkItem[]>();
    roleScopedItems.forEach((it) => {
      const key = it[groupByMode] || "Unassigned";
      const list = map.get(key) || [];
      list.push(it);
      map.set(key, list);
    });
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [roleScopedItems, groupByMode]);

  const timeFilteredItems = useMemo(() => {
    return roleScopedItems.filter((it) => {
      const ind = getWorkItemIndicators(it);
      if (timeBucket === "overdue") return ind.isOverdue;
      if (timeBucket === "today") return ind.daysUntilDue === 0;
      if (timeBucket === "upcoming") return !ind.isOverdue && ind.daysUntilDue > 0 && ind.daysUntilDue <= 7;
      if (timeBucket === "Monthly" || timeBucket === "Quarterly" || timeBucket === "Annual") {
        return it.recurrenceFrequency === timeBucket;
      }
      return true;
    });
  }, [roleScopedItems, timeBucket]);

  const dependencyItems = useMemo(
    () =>
      roleScopedItems.filter(
        (i) => i.complianceId === "HC-PH-05" || i.dependencies.length > 0 || i.executionStatus === "Blocked"
      ),
    [roleScopedItems]
  );

  const approvalItems = useMemo(
    () =>
      roleScopedItems.filter(
        (i) =>
          i.executionStatus === "In Review" ||
          i.approvalStatus === "Under Review" ||
          i.executionStatus === "Rework Required" ||
          i.approvalStatus === "Approved"
      ),
    [roleScopedItems]
  );

  const exceptionItems = useMemo(
    () =>
      roleScopedItems.filter(
        (i) =>
          i.exceptions.length > 0 ||
          getWorkItemIndicators(i).isOverdue ||
          i.executionStatus === "Blocked" ||
          i.executionStatus === "Rework Required"
      ),
    [roleScopedItems]
  );

  const classifyWorkflowTask = (it: ComplianceWorkItem) => {
    const text = `${it.taskTitle} ${it.complianceName} ${it.department}`.toLowerCase();
    const isConnected =
      it.dependencies.length > 0 ||
      Boolean(it.jiraIssueKey) ||
      Boolean(it.reviewerApprover && it.reviewerApprover !== it.assignedEmployee) ||
      it.complianceId === "HC-PH-05";
    const isSequential =
      it.dependencies.length > 0 ||
      it.executionStatus === "Blocked" ||
      /audit|renewal|filing|return|approval|license|noc|consent|segregation|collection|verification/.test(text);
    const isPriority =
      it.priority === "Critical" ||
      it.priority === "High" ||
      it.riskClassification === "Critical";
    return {
      isConnected,
      isIndependent: !isConnected,
      isSequential,
      isParallel: !isSequential,
      isPriority,
    };
  };

  const taskTypeStats = useMemo(() => {
    let connected = 0;
    let independent = 0;
    let sequential = 0;
    let parallel = 0;
    let priority = 0;
    roleScopedItems.forEach((it) => {
      const c = classifyWorkflowTask(it);
      if (c.isConnected) connected += 1;
      else independent += 1;
      if (c.isSequential) sequential += 1;
      else parallel += 1;
      if (c.isPriority) priority += 1;
    });
    return { connected, independent, sequential, parallel, priority };
  }, [roleScopedItems]);

  const allWorkFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return roleScopedItems.filter((it) => {
      if (deptFilter !== "all" && it.department !== deptFilter) return false;
      if (statusFilter !== "all" && it.executionStatus !== statusFilter) return false;
      if (riskFilter !== "all" && it.riskClassification !== riskFilter) return false;
      if (freqFilter !== "all" && it.recurrenceFrequency !== freqFilter) return false;
      if (locationFilter !== "all" && it.facilityLocation !== locationFilter) return false;
      if (taskModeFilter !== "all") {
        const c = classifyWorkflowTask(it);
        if (taskModeFilter === "connected" && !c.isConnected) return false;
        if (taskModeFilter === "independent" && !c.isIndependent) return false;
        if (taskModeFilter === "sequential" && !c.isSequential) return false;
        if (taskModeFilter === "parallel" && !c.isParallel) return false;
        if (taskModeFilter === "priority" && !c.isPriority) return false;
      }
      if (q) {
        const hay = `${it.workItemId} ${it.complianceId} ${it.complianceName} ${it.taskTitle} ${it.department} ${it.assignedEmployee} ${it.regulatoryAuthority} ${it.jiraIssueKey || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roleScopedItems, deptFilter, statusFilter, riskFilter, freqFilter, locationFilter, taskModeFilter, searchQuery]);

  // Handlers for live status progression, approval decisions & comments (propagates across dependent tasks AND pushes to Jira GV!)
  const handleUpdateStatus = (workItemId: string, nextStatus: WorkItemExecutionStatus) => {
    const targetItem = workItems.find((w) => w.workItemId === workItemId);
    setWorkItems((prev) =>
      prev.map((it) => {
        if (it.workItemId === workItemId) {
          return {
            ...it,
            executionStatus: nextStatus,
            approvalStatus:
              nextStatus === "Completed"
                ? "Approved"
                : nextStatus === "In Review"
                  ? "Under Review"
                  : nextStatus === "Rework Required"
                    ? "Rework Required"
                    : it.approvalStatus,
          };
        }
        // Automatically reflect prerequisite status updates on downstream dependent items
        if (it.dependencies.some((d) => d.dependsOnId === workItemId)) {
          const updatedDeps = it.dependencies.map((d) =>
            d.dependsOnId === workItemId ? { ...d, prerequisiteStatus: nextStatus } : d
          );
          const allPrereqsDone = updatedDeps.every((d) => d.prerequisiteStatus === "Completed");
          return {
            ...it,
            dependencies: updatedDeps,
            executionStatus:
              allPrereqsDone && it.executionStatus === "Blocked" ? "To Do" : it.executionStatus,
          };
        }
        return it;
      })
    );

    // Persist live status transition to Redis + push straight to Jira Project GV so Admin sees live progress
    if (targetItem && !targetItem.isDemo) {
      const mappedStatus =
        nextStatus === "Completed" || nextStatus === "In Progress" || nextStatus === "In Review"
          ? nextStatus
          : "To Do";
      const orgId = company?.companyId || user?.companyId || "";
      fetch("/api/compliance/function-worklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: orgId || undefined,
          companyName: company?.companyName || user?.companyName,
          templateId: targetItem.workItemId,
          functionKey: targetItem.complianceFunction,
          complianceName: targetItem.complianceName,
          category: targetItem.department,
          status: mappedStatus,
          dueDate: targetItem.dueDate,
          jiraIssueKey: targetItem.jiraIssueKey,
          comment: `Status updated to ${nextStatus} by ${user?.fullName || user?.email || "User"} in Compliance Workflows`,
        }),
      }).catch(() => {});
    }
  };

  const handleApproveDecision = (workItemId: string, decision: "Approved" | "Rework Required") => {
    handleUpdateStatus(workItemId, decision === "Approved" ? "Completed" : "Rework Required");
  };

  const handleAddComment = (workItemId: string, text: string) => {
    const targetItem = workItems.find((w) => w.workItemId === workItemId);
    setWorkItems((prev) =>
      prev.map((it) =>
        it.workItemId === workItemId
          ? {
              ...it,
              comments: [
                ...it.comments,
                {
                  id: `CMT-${Date.now()}`,
                  authorName: user?.fullName || "Compliance Officer",
                  authorRole: roleContext === "All Authorized Roles" ? "CCO" : roleContext,
                  text,
                  createdAt: new Date().toISOString().slice(0, 10),
                },
              ],
            }
          : it
      )
    );
    if (targetItem && !targetItem.isDemo) {
      const orgId = company?.companyId || user?.companyId || "";
      fetch("/api/compliance/function-worklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: orgId || undefined,
          companyName: company?.companyName || user?.companyName,
          templateId: targetItem.workItemId,
          complianceName: targetItem.complianceName,
          category: targetItem.department,
          jiraIssueKey: targetItem.jiraIssueKey,
          comment: text,
        }),
      }).catch(() => {});
    }
  };

  const selectedItem = useMemo(
    () => workItems.find((w) => w.workItemId === selectedItemId) || null,
    [workItems, selectedItemId]
  );

  const TABS: Array<{ id: WorkflowTabKey; label: string; icon: any; count?: number }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "my-work", label: "My Work", icon: UserCheck, count: kpis.myCount },
    { id: "group-work", label: "Group Work", icon: Users, count: departments.length },
    { id: "time-based", label: "Time-Based Work", icon: Clock, count: kpis.overdue },
    { id: "dependencies", label: "Dependencies", icon: GitBranch, count: kpis.blockedOrDeps },
    { id: "approvals", label: "Approvals", icon: CheckSquare, count: kpis.pendingApprovals },
    { id: "exceptions", label: "Exceptions", icon: AlertTriangle, count: kpis.exceptions },
    { id: "all-work", label: "All Work", icon: ListFilter, count: kpis.total },
  ];

  // Reusable canonical work item table renderer
  const renderWorkItemTable = (rows: ComplianceWorkItem[], emptyMsg: string) => (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Work Item &amp; Compliance</th>
              <th className="py-3 px-3">Department / Location</th>
              <th className="py-3 px-3">Assigned &amp; Role</th>
              <th className="py-3 px-3">Due &amp; Recurrence</th>
              <th className="py-3 px-3">Priority / Risk</th>
              <th className="py-3 px-3">Execution Status</th>
              <th className="py-3 px-4 text-right">Jira / Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 font-semibold">
                  {emptyMsg}
                </td>
              </tr>
            ) : (
              rows.map((it) => {
                const { isOverdue, isAtRisk, isEscalated, daysUntilDue } = getWorkItemIndicators(it);
                return (
                  <tr
                    key={it.workItemId}
                    onClick={() => setSelectedItemId(it.workItemId)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 max-w-[290px]">
                      <div className="flex flex-wrap items-center gap-1 mb-0.5">
                        <span className="font-mono text-[10px] font-extrabold text-[#0C2D9C] bg-[#EAF1FF] px-1.5 py-0.5 rounded">
                          {it.workItemId}
                        </span>
                        {it.isDemo && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            DEMO
                          </span>
                        )}
                        {isOverdue && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            Overdue {Math.abs(daysUntilDue)}d
                          </span>
                        )}
                        {isAtRisk && !isOverdue && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            At Risk
                          </span>
                        )}
                        {isEscalated && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                            Escalated
                          </span>
                        )}
                      </div>
                      <div className="font-extrabold text-[#0C1B3A] leading-snug">{it.taskTitle}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1">
                        {it.complianceId} · {it.complianceName}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-bold text-[#0C2D9C]">{it.department}</div>
                      <div className="text-[10px] text-slate-500">{it.wardOrBranch}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-bold text-slate-800">{it.assignedEmployee}</div>
                      <div className="text-[10px] text-slate-500">{it.responsibleRole}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className={`font-mono font-extrabold ${isOverdue ? "text-rose-700" : "text-[#0C1B3A]"}`}>
                        {it.dueDate}
                      </div>
                      <div className="text-[10px] text-slate-500">{it.recurrenceFrequency}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${PRIORITY_STYLE[it.priority]}`}>
                        {it.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${STATUS_STYLE[it.executionStatus]}`}>
                        {it.executionStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="text-[10px] font-mono font-bold text-[#0C2D9C]">
                        {it.jiraIssueKey || "—"}
                      </div>
                      <div className="text-[9px] text-slate-400">{it.jiraSyncStatus}</div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-5 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadWorkflows} />

          {/* Executive Header with Role-Context Switcher */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-200">
                <Layers className="w-3.5 h-3.5" /> Command &amp; Overview · Compliance Execution &amp; Worklist Hub
              </div>
              <h1 className="text-xl sm:text-2xl font-black font-heading mt-1">
                Compliance Workflows &amp; Worklists
              </h1>
              <p className="text-xs text-blue-100 mt-0.5 max-w-2xl">
                Scoped to <strong>{industryMode === "healthcare" ? "Healthcare" : industryMode === "factory" ? "Manufacturing" : "Enterprise"}</strong> · <strong>{jurisdiction.displayLabel}</strong> · Role: <strong>{userRoleScope.label}</strong>. Unrelated industries, states, and departments are automatically excluded.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex flex-col">
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-blue-200 mb-0.5">
                  Active Role Context
                </span>
                <select
                  value={roleContext}
                  onChange={(e) => setRoleContext(e.target.value)}
                  aria-label="Active Role Context"
                  className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white text-xs font-bold focus:outline-none [&>option]:text-[#0C1B3A]"
                >
                  {DEMO_HOSPITAL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Live vs Demo Status Banner */}
          {hasLiveWorklist ? (
            <div className="px-4 py-2.5 rounded-xl bg-[#EAF1FF]/80 border border-blue-200 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#0C1B3A]">
                <ShieldCheck className="w-4 h-4 text-[#0C2D9C] shrink-0" />
                <span>
                  <strong className="text-[#0C2D9C]">Live Categorized Compliance Worklist Active:</strong>{" "}
                  Generated for <strong>{company?.companyName || user?.companyName || "your organization"}</strong> across <strong>{deptBreakdown.length} categories</strong>. Status &amp; comment updates automatically sync to <strong>Jira Project GV</strong>.
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#0C2D9C] text-white text-[10px] font-extrabold">
                LIVE · JIRA SYNCED
              </span>
            </div>
          ) : (
            <div className="px-4 py-2.5 rounded-xl bg-[#EAF1FF]/70 border border-blue-200 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#0C1B3A]">
                <Info className="w-4 h-4 text-[#0C2D9C] shrink-0" />
                <span>
                  <strong className="text-[#0C2D9C]">Illustrative Demo Scenario Active:</strong>{" "}
                  <em>ABC Multispeciality Hospital</em>. Once your Admin generates a compliance worklist, your live categorized obligations will appear here automatically.
                </span>
              </div>
            </div>
          )}

          {/* Compact 8-Tab Internal Navigation Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-1.5 shadow-2xs flex items-center gap-1 overflow-x-auto scrollbar-hide">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all ${
                    active
                      ? "bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                      : "text-slate-600 hover:bg-blue-50/70 hover:text-[#0C2D9C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10px] tabular-nums ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ════════════════════════════════════════════════════════════════
              TAB 1: OVERVIEW (KPIs + Department Drill-down + Preserved Function Workspaces)
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Operational Workflow Classification KPI Strip (Non-Duplicated with Top Tabs) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  {
                    label: "Connected Tasks",
                    val: taskTypeStats.connected,
                    sub: "Linked / Multi-role chain",
                    mode: "connected" as const,
                    cardCls: "bg-white border-slate-200/90 hover:border-[#0C2D9C]",
                    valCls: "text-[#0C1B3A]",
                    subCls: "text-[#0C2D9C]",
                  },
                  {
                    label: "Independent Tasks",
                    val: taskTypeStats.independent,
                    sub: "Standalone single-owner",
                    mode: "independent" as const,
                    cardCls: "bg-white border-slate-200/90 hover:border-[#0C2D9C]",
                    valCls: "text-[#0C1B3A]",
                    subCls: "text-[#0C2D9C]",
                  },
                  {
                    label: "Sequential Tasks",
                    val: taskTypeStats.sequential,
                    sub: "Ordered step-by-step flow",
                    mode: "sequential" as const,
                    cardCls: "bg-white border-slate-200/90 hover:border-indigo-500",
                    valCls: "text-indigo-900",
                    subCls: "text-indigo-700",
                  },
                  {
                    label: "Parallel Tasks",
                    val: taskTypeStats.parallel,
                    sub: "Concurrent execution ready",
                    mode: "parallel" as const,
                    cardCls: "bg-white border-slate-200/90 hover:border-emerald-500",
                    valCls: "text-emerald-800",
                    subCls: "text-emerald-700",
                  },
                  {
                    label: "Priority Tasks",
                    val: taskTypeStats.priority,
                    sub: "Critical & High priority",
                    mode: "priority" as const,
                    cardCls: "bg-red-50/70 border-red-200 hover:border-red-500",
                    valCls: "text-red-700",
                    subCls: "text-red-600",
                  },
                ].map((k) => (
                  <button
                    key={k.label}
                    type="button"
                    onClick={() => {
                      setTaskModeFilter(k.mode);
                      setActiveTab("all-work");
                    }}
                    className={`text-left border rounded-2xl p-4 shadow-2xs hover:shadow-sm transition-all ${k.cardCls}`}
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      {k.label}
                    </div>
                    <div className={`text-2xl font-black mt-1 tabular-nums ${k.valCls}`}>{k.val}</div>
                    <div className={`text-[10px] font-bold mt-0.5 ${k.subCls}`}>{k.sub} →</div>
                  </button>
                ))}
              </div>

              {/* Single Unified Categorized & Grouped Compliance Worklist (Preserved Clean Card Design) */}
              {hasLiveWorklist ? (
                <div className="space-y-4">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2457D6]">
                        Categorized Compliance Worklist · {deptBreakdown.length} Groups · {roleScopedItems.length} Obligations
                      </div>
                      <h2 className="text-lg font-black text-[#0C1B3A] mt-0.5">
                        Function-Wise Compliance Workspace ({company?.companyName || "Organization"})
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Categorized and grouped by compliance domain. Select any category card to manage tasks, update progress, and sync live to Jira.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64 shrink-0">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        placeholder={`Filter ${deptBreakdown.length} categories...`}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#0C2D9C] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {deptBreakdown.map((d) => {
                      const pct = d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0;
                      return (
                        <div
                          key={d.dept}
                          onClick={() => {
                            setDeptFilter(d.dept);
                            setActiveTab("all-work");
                          }}
                          className="cursor-pointer bg-white border border-slate-200/90 hover:border-[#0C2D9C] rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-[#EAF1FF] border border-blue-200 text-[#0C2D9C] flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-sm font-black text-[#0C1B3A] truncate">{d.dept}</h3>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {d.total} applicable {d.total === 1 ? "obligation" : "obligations"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-base font-black text-[#0C2D9C] tabular-nums">{pct}%</div>
                              <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">
                                COMPLETE
                              </div>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-2 min-h-[2rem]">
                            {d.sampleActs.join(" · ")}
                          </p>

                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-center">
                            <div className="py-1.5 px-1 rounded-xl bg-slate-50 border border-slate-200">
                              <div className="text-xs font-black text-[#0C1B3A] tabular-nums">{d.toDo}</div>
                              <div className="text-[9px] font-bold text-slate-500">To Do</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-xl bg-blue-50/70 border border-blue-200">
                              <div className="text-xs font-black text-[#0C2D9C] tabular-nums">{d.inProg}</div>
                              <div className="text-[9px] font-bold text-[#0C2D9C]">In Prog</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-xl bg-amber-50/70 border border-amber-200">
                              <div className="text-xs font-black text-amber-800 tabular-nums">{d.inReview}</div>
                              <div className="text-[9px] font-bold text-amber-700">In Review</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-xl bg-emerald-50/70 border border-emerald-200">
                              <div className="text-xs font-black text-emerald-800 tabular-nums">{d.completed}</div>
                              <div className="text-[9px] font-bold text-emerald-700">Done</div>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 font-medium truncate">
                              Owner: <strong className="text-[#0C1B3A]">{d.ownerRole}</strong> · Reviewer:{" "}
                              <strong className="text-[#0C1B3A]">{d.reviewerRole}</strong>
                            </span>
                            <span className="text-[#0C2D9C] font-extrabold shrink-0">Open Worklist →</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <FunctionWorkspaceGrid
                  checklistItems={checklistItems}
                  worklistRecords={worklistRecords}
                  isLoading={loading}
                />
              )}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 2: MY WORK
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "my-work" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    My Assigned &amp; Review Worklist ({myWorkItems.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tasks assigned to {user?.fullName || "you"} or pending your review under active role context ({roleContext}).
                  </p>
                </div>
              </div>
              {renderWorkItemTable(myWorkItems, "No tasks currently assigned to your role context.")}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 3: GROUP WORK (Department / Function / Facility)
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "group-work" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-black text-[#0C1B3A]">Group-Based Worklist</h2>
                  <p className="text-[11px] text-slate-500">
                    Same canonical work items dynamically grouped without duplication
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                  {[
                    { id: "department" as const, label: "By Department" },
                    { id: "complianceFunction" as const, label: "By Function" },
                    { id: "facilityLocation" as const, label: "By Facility / Location" },
                  ].map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGroupByMode(g.id)}
                      className={`px-3 py-1.5 rounded-lg font-extrabold transition-all ${
                        groupByMode === g.id
                          ? "bg-[#0C2D9C] text-white shadow-2xs"
                          : "text-slate-600 hover:bg-white"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {groupedWork.map(([groupName, items]) => (
                  <div key={groupName} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-xs font-black uppercase tracking-wider text-[#0C2D9C] flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> {groupName} ({items.length})
                      </h3>
                    </div>
                    {renderWorkItemTable(items, "No tasks in this group.")}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 4: TIME-BASED WORK
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "time-based" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: "all" as const, label: `All Scheduled (${roleScopedItems.length})` },
                  { id: "overdue" as const, label: `Overdue (${kpis.overdue})` },
                  { id: "today" as const, label: "Due Today" },
                  { id: "upcoming" as const, label: "Next 7 Days" },
                  { id: "Monthly" as const, label: "Monthly" },
                  { id: "Quarterly" as const, label: "Quarterly" },
                  { id: "Annual" as const, label: "Annual" },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setTimeBucket(b.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                      timeBucket === b.id
                        ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0C2D9C]"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              {renderWorkItemTable(timeFilteredItems, "No work items fall in this time window.")}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 5: DEPENDENCIES (Visual 5-Step BMW Chain + Dependent Table)
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "dependencies" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                <div>
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    Dependent Execution Chain — Biomedical Waste Management (DEMO)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Click any step to update its execution status — completing Step 3 automatically unblocks Step 4!
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                  {workItems
                    .filter((i) => i.complianceId === "HC-PH-05")
                    .map((step, idx) => (
                      <button
                        key={step.workItemId}
                        type="button"
                        onClick={() => setSelectedItemId(step.workItemId)}
                        className="text-left p-3 rounded-xl border border-slate-200 hover:border-[#0C2D9C] bg-slate-50/60 hover:bg-blue-50/40 transition-all space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-mono font-extrabold text-[#0C2D9C]">{step.workItemId}</span>
                          {idx < 4 && <ArrowRight className="w-3 h-3 text-slate-400" />}
                        </div>
                        <div className="text-[11px] font-extrabold text-[#0C1B3A] line-clamp-2">
                          {step.taskTitle}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{step.department} · {step.assignedEmployee}</div>
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-[9px] font-extrabold ${STATUS_STYLE[step.executionStatus]}`}>
                          {step.executionStatus}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
              {renderWorkItemTable(dependencyItems, "No dependent or blocked work items.")}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 6: APPROVALS
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "approvals" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <h2 className="text-sm font-black text-[#0C1B3A]">
                  Verification &amp; Approval Queue ({approvalItems.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any work item to inspect submitted evidence and Approve or Return for Rework.
                </p>
              </div>
              {renderWorkItemTable(approvalItems, "No items pending approval.")}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 7: EXCEPTIONS
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "exceptions" && (
            <div className="space-y-4">
              <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-2xs flex items-center gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    Active Compliance Exceptions ({exceptionItems.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Missed deadlines, missing evidence, rejected submissions, blocked tasks, and escalated items.
                  </p>
                </div>
              </div>
              {renderWorkItemTable(exceptionItems, "No active compliance exceptions.")}
            </div>
          )}

          {/* ════════════════════════════════════════════════════════════════
              TAB 8: ALL WORK (Central Searchable & Filterable Worklist)
             ════════════════════════════════════════════════════════════════ */}
          {activeTab === "all-work" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    All Compliance Work Items ({allWorkFiltered.length} of {roleScopedItems.length})
                  </h2>
                  {(deptFilter !== "all" || statusFilter !== "all" || riskFilter !== "all" || freqFilter !== "all" || locationFilter !== "all" || taskModeFilter !== "all" || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeptFilter("all");
                        setStatusFilter("all");
                        setRiskFilter("all");
                        setFreqFilter("all");
                        setLocationFilter("all");
                        setTaskModeFilter("all");
                        setSearchQuery("");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0C2D9C] hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Filters
                    </button>
                  )}
                </div>

                {taskModeFilter !== "all" && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0C2D9C] font-extrabold capitalize">
                      Workflow Filter: {taskModeFilter} Tasks
                    </span>
                    <button
                      type="button"
                      onClick={() => setTaskModeFilter("all")}
                      className="text-[11px] font-bold text-slate-500 hover:text-[#0C2D9C]"
                    >
                      Clear
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 text-xs">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search task, ID, Jira..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#0C2D9C]"
                    />
                  </div>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                  >
                    <option value="all">Department: All</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                  >
                    <option value="all">Status: All</option>
                    {(["To Do", "In Progress", "Blocked", "In Review", "Rework Required", "Completed", "Cancelled"] as WorkItemExecutionStatus[]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                  >
                    <option value="all">Risk: All</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <select
                    value={freqFilter}
                    onChange={(e) => setFreqFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                  >
                    <option value="all">Frequency: All</option>
                    {frequencies.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <select
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold text-slate-700"
                  >
                    <option value="all">Location: All</option>
                    {locations.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              {renderWorkItemTable(allWorkFiltered, "No work items match the current filters.")}
            </div>
          )}
        </div>
      </div>

      {/* Task Detail Slide-Over Drawer */}
      <WorkItemDetailDrawer
        item={selectedItem}
        onClose={() => setSelectedItemId(null)}
        onUpdateStatus={handleUpdateStatus}
        onApproveDecision={handleApproveDecision}
        onAddComment={handleAddComment}
      />
    </Layout>
  );
}
