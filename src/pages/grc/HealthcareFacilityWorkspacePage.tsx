// src/pages/grc/HealthcareFacilityWorkspacePage.tsx
// Dedicated Facility Compliance Workspace (/grc/healthcare/:facilityKey)
// Implements the 12 common navigation tabs for Diagnostic Labs, Small Hospitals, Private Hospitals, and Large Hospitals.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ShieldAlert,
  PlayCircle,
  Search,
  ExternalLink,
  Calendar as CalendarIcon,
  FileCheck2,
  ClipboardList,
  BarChart3,
  BriefcaseMedical,
  Wrench,
  X,
  RefreshCw,
} from "lucide-react";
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
import { resolveOfficialStatutoryCode } from "@/utils/officialStatutoryCodes";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import {
  HEALTHCARE_FACILITY_CLASSIFICATIONS,
  getFunctionsForFacility,
  getObligationsForFacility,
  type HealthcareFacilityKey,
  type HealthcareWorkflowTemplate,
} from "@/data/healthcareComplianceCatalogue";

type FacilityTab =
  | "overview"
  | "functions"
  | "register"
  | "tracker"
  | "calendar"
  | "worklist"
  | "risk"
  | "capa"
  | "audit"
  | "evidence"
  | "analytics"
  | "jira";

const TABS: { id: FacilityTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "functions", label: "Compliance Functions" },
  { id: "register", label: "Compliance Register" },
  { id: "tracker", label: "Implementation Tracker" },
  { id: "calendar", label: "Compliance Calendar" },
  { id: "worklist", label: "Worklist" },
  { id: "risk", label: "Risk Management" },
  { id: "capa", label: "CAPA" },
  { id: "audit", label: "Audit Management" },
  { id: "evidence", label: "Evidence Vault" },
  { id: "analytics", label: "Analytics & Reports" },
  { id: "jira", label: "Jira Integration" },
];

const STATUS_COLORS = ["#93C5FD", "#60A5FA", "#2457D6", "#102D78", "#0C1B3A"];

export default function HealthcareFacilityWorkspacePage() {
  const { facilityKey = "private-hospitals" } = useParams<{ facilityKey: string }>();
  const navigate = useNavigate();
  const { user, company } = useAuth();

  const validKey: HealthcareFacilityKey = HEALTHCARE_FACILITY_CLASSIFICATIONS.some(
    (f) => f.key === facilityKey
  )
    ? (facilityKey as HealthcareFacilityKey)
    : "private-hospitals";

  const facilityMeta = HEALTHCARE_FACILITY_CLASSIFICATIONS.find((f) => f.key === validKey)!;
  const functionsList = useMemo(() => getFunctionsForFacility(validKey), [validKey]);
  const obligationsList = useMemo(() => getObligationsForFacility(validKey), [validKey]);

  const [activeTab, setActiveTab] = useState<FacilityTab>("overview");
  const [implRecords, setImplRecords] = useState<Record<string, any>>({});
  const [jiraTasks, setJiraTasks] = useState<any[]>([]);
  const [evidenceDocs, setEvidenceDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [fnFilter, setFnFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [selectedObligation, setSelectedObligation] = useState<
    (HealthcareWorkflowTemplate & { impl?: any; jiraKey?: string | null }) | null
  >(null);

  useEffect(() => {
    document.title = `${facilityMeta.name} | Healthcare Compliance`;
    setFnFilter("all");
  }, [facilityMeta.name]);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const orgId = company?.companyId || user?.companyId || "";
      const [implRes, jiraRes, evRes] = await Promise.allSettled([
        fetch(`/api/compliance/healthcare-implementation?classificationId=${validKey}`, {
          credentials: "include",
        }),
        fetch(
          `/api/compliance/jira-automation${orgId ? `?companyId=${encodeURIComponent(orgId)}` : ""}`,
          { credentials: "include" }
        ),
        fetch("/api/grc/evidence-repo", { credentials: "include" }),
      ]);

      if (implRes.status === "fulfilled" && implRes.value.ok) {
        const j = await implRes.value.json();
        if (j?.success && j.records) setImplRecords(j.records);
      }
      if (jiraRes.status === "fulfilled" && jiraRes.value.ok) {
        const j = await jiraRes.value.json();
        if (j?.success) setJiraTasks(j.tasks || []);
      }
      if (evRes.status === "fulfilled" && evRes.value.ok) {
        const j = await evRes.value.json();
        if (j?.success) setEvidenceDocs(j.evidence || []);
      }
    } finally {
      setLoading(false);
    }
  }, [validKey, company?.companyId, user?.companyId]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Merge facility obligations with live activation/implementation + Jira records
  const mergedObligations = useMemo(() => {
    return obligationsList.map((obl) => {
      const impl = implRecords[obl.templateId] || null;
      const matchedJira = jiraTasks.find(
        (jt) =>
          jt.obligation_id === obl.templateId ||
          (jt.compliance_name || "").toLowerCase() === obl.complianceName.toLowerCase()
      );
      const status: string = impl?.status || "Not Started";
      const dueDate: string = impl?.next_due_date || "";
      const subtasks: any[] = Array.isArray(impl?.subtasks_json) ? impl.subtasks_json : [];
      const completedSubs = subtasks.filter((s) => s.completed).length;
      const isOverdue =
        status === "Overdue" ||
        (status !== "Completed" &&
          Boolean(dueDate) &&
          new Date(dueDate).getTime() < Date.now());

      return {
        ...obl,
        impl,
        activated: Boolean(impl),
        status,
        dueDate,
        subtasks,
        completedSubs,
        isOverdue,
        capaTriggered: Boolean(impl?.capa_triggered),
        capaNotes: impl?.capa_notes || "",
        jiraKey: impl?.jira_issue_key || matchedJira?.jira_issue_key || null,
      };
    });
  }, [obligationsList, implRecords, jiraTasks]);

  const filteredObligations = useMemo(() => {
    return mergedObligations.filter((o) => {
      if (fnFilter !== "all" && o.functionKey !== fnFilter) return false;
      if (riskFilter !== "all" && o.riskClassification !== riskFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          o.complianceName.toLowerCase().includes(q) ||
          o.templateId.toLowerCase().includes(q) ||
          o.actAndRule.toLowerCase().includes(q) ||
          o.authority.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [mergedObligations, fnFilter, riskFilter, search]);

  const kpis = useMemo(() => {
    const total = mergedObligations.length;
    const activated = mergedObligations.filter((o) => o.activated).length;
    const completed = mergedObligations.filter((o) => o.status === "Completed").length;
    const overdue = mergedObligations.filter((o) => o.isOverdue).length;
    const highRiskOpen = mergedObligations.filter(
      (o) =>
        o.status !== "Completed" &&
        (o.riskClassification === "Critical" || o.riskClassification === "High")
    ).length;
    const pendingSubtasks = mergedObligations.reduce(
      (acc, o) => acc + Math.max(0, o.subtasks.length - o.completedSubs),
      0
    );
    const capaOpen = mergedObligations.filter((o) => o.capaTriggered && o.status !== "Completed").length;
    const pct = activated > 0 ? Math.round((completed / activated) * 100) : 0;
    return { total, activated, completed, overdue, highRiskOpen, pendingSubtasks, capaOpen, pct };
  }, [mergedObligations]);

  const handleActivate = async (obl: (typeof mergedObligations)[number]) => {
    setBusyId(obl.templateId);
    setBannerMsg(null);
    try {
      const res = await fetch("/api/compliance/healthcare-implementation", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classificationId: validKey,
          complianceId: obl.templateId,
          functionKey: obl.functionKey,
          complianceName: obl.complianceName,
          authority: obl.authority,
          actAndRule: obl.actAndRule,
          periodicity: obl.defaultPeriodicity,
          riskClassification: obl.riskClassification,
          department: obl.department,
          responsiblePerson: user?.fullName || obl.responsibleRole,
          responsibleRole: obl.responsibleRole,
          accountableRole: obl.accountableRole,
          raciAssignment: obl.raciAssignment,
          implementationSteps: obl.implementationSteps,
          legalVerificationStatus: obl.legalVerificationStatus,
          jiraIssueKey: obl.jiraKey,
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setImplRecords(j.records || {});
        setBannerMsg({ ok: true, text: j.message || `${obl.complianceName} activated.` });
        // Automatically create/link Jira issue in background
        const period = new Date().toISOString().slice(0, 7);
        fetch("/api/compliance/jira-automation", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "activate_category",
            companyId: company?.companyId || user?.companyId || "ORG-DEFAULT",
            companyName: company?.companyName || "Healthcare Organisation",
            category: `Healthcare · ${facilityMeta.name}`,
            industry: "Healthcare",
            facilityClassification: validKey,
            assigneeEmail: user?.email,
            obligations: [
              {
                obligationId: obl.templateId,
                complianceName: obl.complianceName,
                statutoryReference: `${obl.actAndRule} (${obl.sectionRef})`,
                compliancePeriod: obl.defaultPeriodicity.toLowerCase().includes("annual")
                  ? String(new Date().getFullYear())
                  : period,
                periodicity: obl.defaultPeriodicity,
                dueDate: /^\d{4}-\d{2}-\d{2}$/.test(obl.dueDate || "") ? obl.dueDate : undefined,
                jurisdiction: company?.state ? `${company.state}, India` : "India",
                authority: obl.authority,
                requiredDocuments: obl.evidenceRequirement,
                priority: obl.riskClassification,
                riskLevel: obl.riskClassification,
              },
            ],
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((jr) => {
            if (jr?.success) loadWorkspaceData();
          })
          .catch(() => {});
      } else {
        setBannerMsg({ ok: false, text: j.error || "Failed to activate obligation." });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateImpl = async (
    complianceId: string,
    patch: {
      status?: string;
      nextDueDate?: string;
      subtasks?: any[];
      capaTriggered?: boolean;
      capaNotes?: string;
    }
  ) => {
    setBusyId(complianceId);
    setBannerMsg(null);
    try {
      const res = await fetch("/api/compliance/healthcare-implementation", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classificationId: validKey,
          complianceId,
          ...patch,
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setImplRecords(j.records || {});
        const obl = mergedObligations.find((o) => o.templateId === complianceId);
        if (obl) {
          fetch("/api/compliance/jira-automation", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "push_worklist_update",
              companyId: company?.companyId || user?.companyId || "ORG-DEFAULT",
              companyName: company?.companyName || "Healthcare Organisation",
              category: `Healthcare · ${facilityMeta.name}`,
              obligationId: obl.templateId,
              complianceName: obl.complianceName,
              status: patch.status || obl.status,
              dueDate: patch.nextDueDate || obl.dueDate || undefined,
              jiraIssueKey: obl.jiraKey || undefined,
              assigneeEmail: user?.email,
            }),
          }).catch(() => {});
        }
      } else {
        setBannerMsg({ ok: false, text: j.error || "Update failed." });
      }
    } finally {
      setBusyId(null);
    }
  };

  // Analytics datasets from live records
  const statusPieData = useMemo(() => {
    const counts = { "Not Started": 0, "To Do": 0, "In Progress": 0, "In Review": 0, Completed: 0, Overdue: 0 };
    mergedObligations.forEach((o) => {
      if (o.isOverdue) counts.Overdue += 1;
      else if (o.status in counts) counts[o.status as keyof typeof counts] += 1;
      else counts["Not Started"] += 1;
    });
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [mergedObligations]);

  const functionPerfData = useMemo(
    () =>
      functionsList.map((fn) => {
        const items = mergedObligations.filter((o) => o.functionKey === fn.key);
        return {
          name: fn.shortName,
          Total: items.length,
          Activated: items.filter((i) => i.activated).length,
          Completed: items.filter((i) => i.status === "Completed").length,
        };
      }),
    [functionsList, mergedObligations]
  );

  const riskMatrixData = useMemo(
    () =>
      ["Critical", "High", "Medium", "Low"].map((lvl) => {
        const items = mergedObligations.filter((o) => o.riskClassification === lvl);
        return {
          risk: lvl,
          Completed: items.filter((i) => i.status === "Completed").length,
          Open: items.filter((i) => i.status !== "Completed").length,
        };
      }),
    [mergedObligations]
  );

  return (
    <Layout>
      <div className="min-h-screen bg-[#F5F7FB] py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Facility Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-blue-200">
                <button
                  type="button"
                  onClick={() => navigate("/grc/healthcare")}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Healthcare Hub</span>
                </button>
                <span>/</span>
                <span>{facilityMeta.name}</span>
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">{facilityMeta.name} Workspace</h1>
              <p className="text-xs text-blue-100 mt-0.5">
                {facilityMeta.bedCapacityOrScope} · {functionsList.length} Independent Functions ·{" "}
                {obligationsList.length} Verified Obligations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {bannerMsg && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                bannerMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              <span>{bannerMsg.text}</span>
              <button type="button" onClick={() => setBannerMsg(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 12-Tab Common Facility Navigation */}
          <div className="bg-white border border-slate-200 rounded-2xl p-2 shadow-2xs overflow-x-auto">
            <div className="flex items-center gap-1 min-w-max">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#102D78] text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#102D78]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {[
                  { label: "Total Rules", val: kpis.total, Icon: Layers, cls: "text-[#102D78]" },
                  { label: "Activated", val: kpis.activated, Icon: PlayCircle, cls: "text-[#2457D6]" },
                  { label: "Completed", val: kpis.completed, Icon: CheckCircle2, cls: "text-emerald-600" },
                  { label: "Overdue", val: kpis.overdue, Icon: AlertTriangle, cls: "text-rose-600" },
                  { label: "Pending Subtasks", val: kpis.pendingSubtasks, Icon: Clock, cls: "text-amber-600" },
                  { label: "Open High-Risk", val: kpis.highRiskOpen, Icon: ShieldAlert, cls: "text-rose-700" },
                ].map((c) => {
                  const Icon = c.Icon;
                  return (
                    <div key={c.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500">{c.label}</span>
                        <Icon className={`w-4 h-4 ${c.cls}`} />
                      </div>
                      <div className={`text-2xl font-black mt-1.5 ${c.cls}`}>{c.val}</div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    Facility Scope &amp; Implementation Readiness
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {facilityMeta.description}
                  </p>
                  <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/70 text-xs text-slate-700 space-y-1">
                    <div>
                      <strong>Activated Performance:</strong> {kpis.pct}% ({kpis.completed} of {kpis.activated} activated obligations completed)
                    </div>
                    <div>
                      <strong>Open CAPAs:</strong> {kpis.capaOpen} active corrective action items
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("functions")}
                      className="px-3.5 py-2 rounded-xl bg-[#102D78] text-white text-xs font-bold"
                    >
                      Explore {functionsList.length} Functions
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("tracker")}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-[#102D78] text-xs font-bold hover:bg-slate-50"
                    >
                      Open Implementation Tracker
                    </button>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
                  <h2 className="text-sm font-black text-[#0C1B3A] mb-3">
                    Live Compliance Status Distribution
                  </h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusPieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                          {statusPieData.map((_, i) => (
                            <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COMPLIANCE FUNCTIONS */}
          {activeTab === "functions" && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {functionsList.map((fn) => {
                const items = mergedObligations.filter((o) => o.functionKey === fn.key);
                const act = items.filter((i) => i.activated).length;
                const comp = items.filter((i) => i.status === "Completed").length;
                return (
                  <div
                    key={fn.key}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-blue-300 transition-all"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-[#EAF1FF] text-[#102D78] flex items-center justify-center shrink-0">
                            <BriefcaseMedical className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-[#0C1B3A]">{fn.name}</h3>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {fn.defaultDepartment} · {items.length} Rules
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-2.5">{fn.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <span className="font-bold text-slate-600">
                        {act} activated · {comp} completed
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFnFilter(fn.key);
                          setActiveTab("register");
                        }}
                        className="font-extrabold text-[#2457D6] hover:underline"
                      >
                        View Register →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: COMPLIANCE REGISTER (19 FIELDS) */}
          {activeTab === "register" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search obligation ID, Act, authority..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={fnFilter}
                    onChange={(e) => setFnFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="all">All {functionsList.length} Functions</option>
                    {functionsList.map((f) => (
                      <option key={f.key} value={f.key}>{f.name}</option>
                    ))}
                  </select>
                  <select
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="all">All Risk Levels</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
                      <th className="py-2.5 px-3">Ref ID &amp; Obligation</th>
                      <th className="py-2.5 px-3">Authority &amp; Act</th>
                      <th className="py-2.5 px-3">Periodicity</th>
                      <th className="py-2.5 px-3">Risk</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Jira</th>
                      <th className="py-2.5 px-3 text-right">Workflow</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredObligations.map((o) => (
                      <tr key={o.templateId} className="border-b border-slate-100 hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <div className="font-mono text-[10px] font-bold text-[#2457D6]">
                            {resolveOfficialStatutoryCode({
                              templateId: o.templateId,
                              actAndRule: o.actAndRule,
                              sectionRef: o.sectionRef,
                              complianceName: o.complianceName,
                            })}
                          </div>
                          <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                          {o.legalVerificationStatus === "Needs Expert Review" && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                              Needs Expert Review
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          <div className="font-semibold text-slate-800">{o.authority}</div>
                          <div className="text-[11px]">{o.actAndRule}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{o.defaultPeriodicity}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              o.riskClassification === "Critical"
                                ? "bg-rose-100 text-rose-800"
                                : o.riskClassification === "High"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {o.riskClassification}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-700">{o.status}</td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#102D78] font-bold">
                          {o.jiraKey || "—"}
                        </td>
                        <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedObligation(o)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 font-bold text-[#102D78] hover:bg-blue-50"
                          >
                            19-Field View
                          </button>
                          {!o.activated && (
                            <button
                              type="button"
                              disabled={busyId === o.templateId}
                              onClick={() => handleActivate(o)}
                              className="px-2.5 py-1 rounded-lg bg-[#2457D6] text-white font-bold hover:bg-[#102D78]"
                            >
                              {busyId === o.templateId ? "..." : "Activate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: IMPLEMENTATION TRACKER */}
          {activeTab === "tracker" && (
            <div className="space-y-4">
              {mergedObligations.map((o) => (
                <div key={o.templateId} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#2457D6]">
                          {resolveOfficialStatutoryCode({
                            templateId: o.templateId,
                            actAndRule: o.actAndRule,
                            sectionRef: o.sectionRef,
                            complianceName: o.complianceName,
                          })}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">{o.department}</span>
                        {o.isOverdue && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                            Overdue Alert
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-black text-[#0C1B3A] mt-0.5">{o.complianceName}</h3>
                      <p className="text-xs text-slate-500">{o.complianceObjective}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!o.activated ? (
                        <button
                          type="button"
                          disabled={busyId === o.templateId}
                          onClick={() => handleActivate(o)}
                          className="px-4 py-2 rounded-xl bg-[#2457D6] text-white text-xs font-extrabold hover:bg-[#102D78]"
                        >
                          {busyId === o.templateId ? "Activating..." : "Activate & Generate Subtasks"}
                        </button>
                      ) : (
                        <select
                          value={o.status}
                          onChange={(e) => handleUpdateImpl(o.templateId, { status: e.target.value })}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="In Review">In Review</option>
                          <option value="Completed">Completed</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {o.activated && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                      <div className="lg:col-span-2 space-y-1.5">
                        <div className="font-bold text-slate-700">
                          Implementation Subtasks ({o.completedSubs}/{o.subtasks.length})
                        </div>
                        {o.subtasks.map((st: any, idx: number) => (
                          <label key={st.id || idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(st.completed)}
                              onChange={() => {
                                const nextSubs = o.subtasks.map((item: any, i: number) =>
                                  i === idx ? { ...item, completed: !item.completed } : item
                                );
                                handleUpdateImpl(o.templateId, { subtasks: nextSubs });
                              }}
                              className="mt-0.5"
                            />
                            <span className={st.completed ? "line-through text-slate-400" : "text-slate-700"}>
                              {st.title}
                            </span>
                          </label>
                        ))}
                      </div>
                      <div className="space-y-2 bg-blue-50/40 p-3 rounded-xl border border-blue-100">
                        <div>
                          <label className="block font-bold text-slate-600 mb-1">Next Due Date</label>
                          <input
                            type="date"
                            value={o.dueDate}
                            onChange={(e) => handleUpdateImpl(o.templateId, { nextDueDate: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                        <div><strong>RACI:</strong> R: {o.raciAssignment.responsible} · A: {o.raciAssignment.accountable}</div>
                        <div><strong>SOPs:</strong> {o.requiredPoliciesAndSops.join(", ")}</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: COMPLIANCE CALENDAR */}
          {activeTab === "calendar" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#2457D6]" />
                <h2 className="text-sm font-black text-[#0C1B3A]">Facility Statutory &amp; Implementation Calendar</h2>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {mergedObligations.map((o) => (
                  <div key={o.templateId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                      <div className="text-slate-500">{o.defaultDueRule} · Periodicity: {o.defaultPeriodicity}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-slate-700">
                        {o.dueDate || "Date Not Configured"}
                      </span>
                      <span className={`px-2.5 py-1 rounded-lg font-bold ${o.isOverdue ? "bg-rose-100 text-rose-700" : "bg-blue-50 text-[#2457D6]"}`}>
                        {o.isOverdue ? "Overdue" : o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: WORKLIST */}
          {activeTab === "worklist" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {["To Do", "In Progress", "In Review", "Completed"].map((col) => {
                const items = mergedObligations.filter((o) => o.activated && o.status === col);
                return (
                  <div key={col} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-black text-[#0C1B3A]">{col}</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold">{items.length}</span>
                    </div>
                    {items.length === 0 ? (
                      <div className="text-[11px] text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl">
                        No activated tasks in {col}
                      </div>
                    ) : (
                      items.map((item) => (
                        <div
                          key={item.templateId}
                          onClick={() => setSelectedObligation(item)}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-blue-300 cursor-pointer space-y-1.5 text-xs"
                        >
                          <div className="font-mono text-[10px] font-bold text-[#2457D6]">
                            {resolveOfficialStatutoryCode({
                              templateId: item.templateId,
                              actAndRule: item.actAndRule,
                              sectionRef: item.sectionRef,
                              complianceName: item.complianceName,
                            })}
                          </div>
                          <div className="font-bold text-[#0C1B3A]">{item.complianceName}</div>
                          <div className="text-[10px] text-slate-500">
                            Subtasks: {item.completedSubs}/{item.subtasks.length} {item.jiraKey ? `· ${item.jiraKey}` : ""}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 7: RISK MANAGEMENT */}
          {activeTab === "risk" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
                <h2 className="text-sm font-black text-[#0C1B3A] mb-3">Facility Risk Exposure Matrix</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={riskMatrixData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="risk" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Completed" stackId="a" fill="#102D78" />
                      <Bar dataKey="Open" stackId="a" fill="#60A5FA" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2.5">
                <h2 className="text-sm font-black text-[#0C1B3A]">Critical &amp; High-Risk Obligations</h2>
                {mergedObligations
                  .filter((o) => o.riskClassification === "Critical" || o.riskClassification === "High")
                  .map((o) => (
                    <div key={o.templateId} className="p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                        <div className="text-[11px] text-slate-500">{o.penaltyNote}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold shrink-0">
                        {o.riskClassification}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 8: CAPA */}
          {activeTab === "capa" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#0C1B3A] flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#2457D6]" />
                  <span>Corrective &amp; Preventive Actions (CAPA)</span>
                </h2>
                <Link to="/grc/remediation" className="text-xs font-bold text-[#2457D6] hover:underline">
                  Open Global CAPA Module →
                </Link>
              </div>
              {mergedObligations.filter((o) => o.activated).length === 0 ? (
                <div className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                  No activated obligations yet. Activate obligations in Implementation Tracker to trigger or track CAPAs.
                </div>
              ) : (
                mergedObligations
                  .filter((o) => o.activated)
                  .map((o) => (
                    <div key={o.templateId} className="p-3.5 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                        <div className="text-slate-500 mt-0.5">Guidance: {o.capaGuidance}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateImpl(o.templateId, {
                            capaTriggered: !o.capaTriggered,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg font-bold shrink-0 ${
                          o.capaTriggered
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                        }`}
                      >
                        {o.capaTriggered ? "CAPA Active" : "Trigger CAPA"}
                      </button>
                    </div>
                  ))
              )}
            </div>
          )}

          {/* TAB 9: AUDIT MANAGEMENT */}
          {activeTab === "audit" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#0C1B3A] flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[#2457D6]" />
                  <span>Facility Audit Readiness &amp; Legal Review Flags</span>
                </h2>
                <Link to="/grc/assessments" className="text-xs font-bold text-[#2457D6] hover:underline">
                  Open Audit Assessments →
                </Link>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {mergedObligations.map((o) => (
                  <div key={o.templateId} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                      <div className="text-slate-500">Reviewer/Approver: {o.reviewerRole} / {o.accountableRole}</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg font-bold ${
                      o.legalVerificationStatus === "Needs Expert Review"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-50 text-emerald-700"
                    }`}>
                      {o.legalVerificationStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 10: EVIDENCE VAULT */}
          {activeTab === "evidence" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#0C1B3A] flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#2457D6]" />
                  <span>Facility Evidence &amp; Certifications Repository ({evidenceDocs.length} Uploaded)</span>
                </h2>
                <Link to="/grc/evidence" className="inline-flex items-center gap-1 text-xs font-bold text-[#2457D6] hover:underline">
                  <span>Upload Certificate</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {mergedObligations.map((o) => (
                  <div key={o.templateId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                      <div className="text-slate-500">Required: {o.evidenceRequirement}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold shrink-0">
                      SOPs: {o.requiredPoliciesAndSops.join(", ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 11: ANALYTICS & REPORTS */}
          {activeTab === "analytics" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs lg:col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-black text-[#0C1B3A] flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#2457D6]" />
                    <span>Function-Wise Compliance Performance ({facilityMeta.name})</span>
                  </h2>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={functionPerfData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Total" fill="#93C5FD" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Activated" fill="#2457D6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Completed" fill="#102D78" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 12: JIRA INTEGRATION */}
          {activeTab === "jira" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-black text-[#0C1B3A]">
                    Jira Cloud Project (GV) — {facilityMeta.name} Automated Tracking
                  </h2>
                  <p className="text-xs text-slate-500">
                    Activated obligations automatically update in the background. Duplicates are prevented using Organization ID + Facility Classification + Obligation ID + Compliance Period.
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {mergedObligations.filter((o) => o.activated).length === 0 ? (
                  <div className="py-8 text-center text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    Activate obligations in Implementation Tracker first so only applicable rules create Jira tasks.
                  </div>
                ) : (
                  mergedObligations
                    .filter((o) => o.activated)
                    .map((o) => (
                      <div key={o.templateId} className="py-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                          <div className="text-slate-500">{o.templateId} · Status: {o.status}</div>
                        </div>
                        <span className="font-mono font-bold text-[#102D78]">
                          {o.jiraKey || "Pending Sync"}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {/* 19-FIELD OBLIGATION DETAIL MODAL */}
          {selectedObligation && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl text-xs">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#2457D6]">
                      {selectedObligation.templateId}
                    </span>
                    <h3 className="text-base font-black text-[#0C1B3A] mt-0.5">
                      {selectedObligation.complianceName}
                    </h3>
                    <p className="text-slate-500">
                      {selectedObligation.actAndRule} · {selectedObligation.sectionRef}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedObligation(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100"
                  >
                    <X className="w-4 h-4 text-slate-500" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div><strong>Regulatory Authority:</strong> {selectedObligation.authority}</div>
                  <div><strong>Source Document:</strong> {selectedObligation.sourceDocument}</div>
                  <div><strong>Periodicity:</strong> {selectedObligation.defaultPeriodicity}</div>
                  <div><strong>Next Due Rule:</strong> {selectedObligation.defaultDueRule}</div>
                  <div><strong>Risk Classification:</strong> {selectedObligation.riskClassification}</div>
                  <div><strong>Legal Review:</strong> {selectedObligation.legalVerificationStatus}</div>
                  <div className="sm:col-span-2"><strong>Applicability Criteria:</strong> {selectedObligation.applicabilityRules}</div>
                  <div className="sm:col-span-2"><strong>Compliance Objective:</strong> {selectedObligation.complianceObjective}</div>
                  <div className="sm:col-span-2"><strong>Required Policies &amp; SOPs:</strong> {selectedObligation.requiredPoliciesAndSops.join(", ")}</div>
                  <div className="sm:col-span-2"><strong>Required Evidence:</strong> {selectedObligation.evidenceRequirement}</div>
                  <div className="sm:col-span-2"><strong>Penalty / Consequence:</strong> {selectedObligation.penaltyNote}</div>
                  <div className="sm:col-span-2"><strong>CAPA Guidance:</strong> {selectedObligation.capaGuidance}</div>
                </div>

                <div className="bg-blue-50/40 border border-blue-200/70 rounded-xl p-3.5 space-y-2">
                  <div className="font-black text-[#0C1B3A]">Implementation Steps</div>
                  <ol className="list-decimal list-inside space-y-1 text-slate-700">
                    {selectedObligation.implementationSteps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                  <div className="pt-2 border-t border-blue-200/60 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div><strong>R:</strong> {selectedObligation.raciAssignment.responsible}</div>
                    <div><strong>A:</strong> {selectedObligation.raciAssignment.accountable}</div>
                    <div><strong>C:</strong> {selectedObligation.raciAssignment.consulted}</div>
                    <div><strong>I:</strong> {selectedObligation.raciAssignment.informed}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
