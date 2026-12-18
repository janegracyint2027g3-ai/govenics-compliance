// src/pages/grc/CompliancePeriodicityPage.tsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  CalendarClock,
  RefreshCw,
  PlusCircle,
  Building2,
  Filter,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock,
  History,
  BellRing,
  Zap,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  ListChecks,
} from "lucide-react";

export type PeriodicityTab = "overview" | "register" | "calendar" | "upcoming" | "overdue" | "history";
type CalendarViewMode = "monthly" | "weekly" | "daily" | "annual";

const PERIODICITY_TYPES = [
  "Daily",
  "Weekly",
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Annually",
  "Biennially",
  "Event-Based",
  "One-Time",
  "Renewal-Based",
  "Custom Periodicity",
];

const COMPLIANCE_CATEGORIES = [
  "Corporate & Business Compliance",
  "Tax & Financial Compliance",
  "Labour & Employment Compliance",
  "Factory & Industrial Compliance",
  "Environmental Compliance",
  "Health & Safety Compliance (EHS)",
  "Fire & Emergency Safety Compliance",
  "Licensing, Registration & Certifications",
  "Industry-Specific Regulatory Compliance",
  "Cybersecurity & Data Privacy Compliance",
  "ESG & Sustainability Compliance",
  "Corporate Governance & Board Compliance",
];

const REMINDER_OFFSET_OPTIONS = [
  { label: "30 days before", value: 30 },
  { label: "15 days before", value: 15 },
  { label: "7 days before", value: 7 },
  { label: "3 days before", value: 3 },
  { label: "On due date", value: 0 },
  { label: "After deadline", value: -1 },
];

function getCalendarBadgeColor(status: string) {
  if (status === "Completed") return "bg-emerald-500 text-white border-emerald-600";
  if (status === "Overdue") return "bg-rose-500 text-white border-rose-600";
  if (status === "Due Soon") return "bg-amber-500 text-white border-amber-600";
  if (status === "Not Applicable") return "bg-slate-400 text-white border-slate-500";
  return "bg-blue-600 text-white border-blue-700"; // Upcoming / In Progress
}

interface CompliancePeriodicityPageProps {
  initialTab?: PeriodicityTab;
}

export default function CompliancePeriodicityPage({ initialTab = "overview" }: CompliancePeriodicityPageProps) {
  const { summary: interrelatedSummary, industryMode } = useInterrelatedCompliance();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<PeriodicityTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [entities, setEntities] = useState<any[]>([]);
  const [selectedEntityId, setSelectedEntityId] = useState<string>("");
  const [rules, setRules] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    cards: [],
    distribution: [],
    trends: [],
    entitySummaries: [],
  });

  // Register Filters
  const [filterPeriodicity, setFilterPeriodicity] = useState<string>(searchParams.get("periodicity") || "All");
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [filterIndustry, setFilterIndustry] = useState<string>("All");
  const [filterJurisdiction, setFilterJurisdiction] = useState<string>("All");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [filterOverdueOnly, setFilterOverdueOnly] = useState<boolean>(false);
  const [filterOwner, setFilterOwner] = useState<string>("All");
  const [filterDueDate, setFilterDueDate] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortField, setSortField] = useState<"dueDate" | "complianceName" | "periodicityType">("dueDate");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const PAGE_SIZE = 10;

  // Calendar state
  const [calMode, setCalMode] = useState<CalendarViewMode>("monthly");
  const [calDate, setCalDate] = useState<Date>(() => new Date());
  const [selectedCycle, setSelectedCycle] = useState<any | null>(null);
  const [cycleNotes, setCycleNotes] = useState<string>("");

  // Modals
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [showEntityModal, setShowEntityModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState<any | null>(null);
  const [eventTriggerForm, setEventTriggerForm] = useState({
    eventName: "",
    eventDate: new Date().toISOString().slice(0, 10),
    statutoryWindowDays: 30,
  });

  // Rule form
  const [ruleForm, setRuleForm] = useState<any>({
    complianceName: "",
    complianceCategory: COMPLIANCE_CATEGORIES[0],
    industry: "",
    jurisdictionCountry: "India",
    jurisdictionState: "",
    entityId: "",
    businessUnit: "Corporate & Operations",
    description: "",
    periodicityType: "Monthly",
    effectiveDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date().toISOString().slice(0, 10),
    gracePeriodDays: 0,
    responsiblePerson: "",
    reviewerApprover: "Compliance Officer",
    evidenceRequirements: "",
    yearType: "Financial Year",
    statutoryDayOfMonth: 20,
    reportingMonthOffset: -1,
    triggerEvent: "Board Resolution / Change in Directorship",
    statutoryWindowDays: 30,
    renewalIntervalMonths: 12,
    customInterval: 45,
    customUnit: "days",
    reminderOffsets: [30, 15, 7, 3, 0],
  });

  // Entity form
  const [entityForm, setEntityForm] = useState({
    entityName: "",
    entityCode: "",
    entityType: "Subsidiary",
    industry: "Manufacturing",
    jurisdictionCountry: "India",
    jurisdictionState: "",
    responsiblePerson: "",
  });

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const p = searchParams.get("periodicity");
    if (p) {
      setFilterPeriodicity(p);
      setActiveTab("register");
    }
  }, [searchParams]);

  useEffect(() => {
    document.title = "Compliance Periodicity Management | GOVENICS GRC";
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = selectedEntityId ? `?entityId=${encodeURIComponent(selectedEntityId)}` : "";
      const res = await fetch(`/api/compliance/periodicity${qs}`, { credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success) {
        setEntities(json.entities || []);
        setRules(json.rules || []);
        setCycles(json.cycles || []);
        setReminders(json.reminders || []);
        setEscalations(json.escalations || []);
        setHistory(json.history || []);
        setAnalytics(json.analytics || { cards: [], distribution: [], trends: [], entitySummaries: [] });
        if (!ruleForm.entityId && json.entities?.[0]?.id) {
          setRuleForm((f: any) => ({
            ...f,
            entityId: json.entities[0].id,
            industry: json.entities[0].industry || f.industry,
            jurisdictionState: json.entities[0].jurisdictionState || f.jurisdictionState,
            responsiblePerson: json.entities[0].responsiblePerson || f.responsiblePerson,
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedEntityId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        action: editingRuleId ? "update_rule" : "create_rule",
        id: editingRuleId || undefined,
        complianceName: ruleForm.complianceName,
        complianceCategory: ruleForm.complianceCategory,
        industry: ruleForm.industry,
        jurisdictionCountry: ruleForm.jurisdictionCountry,
        jurisdictionState: ruleForm.jurisdictionState,
        entityId: ruleForm.entityId,
        businessUnit: ruleForm.businessUnit,
        description: ruleForm.description,
        periodicityType: ruleForm.periodicityType,
        effectiveDate: ruleForm.effectiveDate,
        dueDate: ruleForm.dueDate,
        gracePeriodDays: Number(ruleForm.gracePeriodDays || 0),
        responsiblePerson: ruleForm.responsiblePerson,
        reviewerApprover: ruleForm.reviewerApprover,
        evidenceRequirements: ruleForm.evidenceRequirements,
        periodicityConfig: {
          yearType: ruleForm.yearType,
          statutoryDayOfMonth: Number(ruleForm.statutoryDayOfMonth || 20),
          reportingMonthOffset: Number(ruleForm.reportingMonthOffset ?? -1),
          triggerEvent: ruleForm.triggerEvent,
          statutoryWindowDays: Number(ruleForm.statutoryWindowDays || 30),
          renewalIntervalMonths: Number(ruleForm.renewalIntervalMonths || 12),
          customInterval: Number(ruleForm.customInterval || 30),
          customUnit: ruleForm.customUnit,
        },
        reminderConfig: {
          offsets: ruleForm.reminderOffsets,
          escalations: ["Responsible Person", "Compliance Officer", "Department Head", "Compliance Head / Management"],
        },
      };
      const res = await fetch("/api/compliance/periodicity", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setShowRuleModal(false);
        setEditingRuleId(null);
        showNotice(`Saved "${ruleForm.complianceName}" (${ruleForm.periodicityType}) and generated cycles.`);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/compliance/periodicity", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_entity", ...entityForm }),
      });
      if (res.ok) {
        setShowEntityModal(false);
        setEntityForm({
          entityName: "",
          entityCode: "",
          entityType: "Subsidiary",
          industry: "Manufacturing",
          jurisdictionCountry: "India",
          jurisdictionState: "",
          responsiblePerson: "",
        });
        showNotice("Entity / Subsidiary added to Multi-Entity Periodicity Registry.");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCycleStatus = async (cycleId: string, status: string, notes?: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/compliance/periodicity", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_cycle_status", cycleId, status, evidenceNotes: notes }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSelectedCycle(null);
        const nextMsg = json.nextCycles?.length
          ? ` Next statutory cycle (${json.nextCycles[0].periodLabel}) auto-generated.`
          : "";
        showNotice(`Cycle updated to ${status}.${nextMsg}`);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTriggerEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEventModal) return;
    setSaving(true);
    try {
      const res = await fetch("/api/compliance/periodicity", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "trigger_event",
          ruleId: showEventModal.id,
          ...eventTriggerForm,
        }),
      });
      if (res.ok) {
        setShowEventModal(null);
        showNotice("Event-based compliance cycle generated.");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateCycles = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/compliance/periodicity", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate_cycles" }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showNotice(`Cycle sweep complete: ${json.generatedCount} new cycles, ${json.newRemindersCount} reminders evaluated.`);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  // Unique filter options
  const uniqueIndustries = useMemo(() => ["All", ...Array.from(new Set(cycles.map((c) => c.industry).filter(Boolean)))], [cycles]);
  const uniqueJurisdictions = useMemo(
    () => ["All", ...Array.from(new Set(cycles.map((c) => c.jurisdictionState || c.jurisdictionCountry).filter(Boolean)))],
    [cycles]
  );
  const uniqueOwners = useMemo(() => ["All", ...Array.from(new Set(cycles.map((c) => c.responsiblePerson).filter(Boolean)))], [cycles]);

  // Filtered & sorted cycles for Register
  const filteredCycles = useMemo(() => {
    let list = [...cycles];
    if (filterPeriodicity !== "All") list = list.filter((c) => c.periodicityType === filterPeriodicity);
    if (filterCategory !== "All") list = list.filter((c) => c.complianceCategory === filterCategory);
    if (filterIndustry !== "All") list = list.filter((c) => c.industry === filterIndustry);
    if (filterJurisdiction !== "All") {
      list = list.filter((c) => (c.jurisdictionState || c.jurisdictionCountry) === filterJurisdiction);
    }
    if (filterStatus !== "All") list = list.filter((c) => c.status === filterStatus);
    if (filterOverdueOnly) list = list.filter((c) => c.status === "Overdue");
    if (filterOwner !== "All") list = list.filter((c) => c.responsiblePerson === filterOwner);
    if (filterDueDate) list = list.filter((c) => c.dueDate === filterDueDate);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.complianceName?.toLowerCase().includes(q) ||
          c.periodLabel?.toLowerCase().includes(q) ||
          c.entityName?.toLowerCase().includes(q) ||
          c.complianceCategory?.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const va = String(a[sortField] || "");
      const vb = String(b[sortField] || "");
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return list;
  }, [
    cycles,
    filterPeriodicity,
    filterCategory,
    filterIndustry,
    filterJurisdiction,
    filterStatus,
    filterOverdueOnly,
    filterOwner,
    filterDueDate,
    searchQuery,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCycles.length / PAGE_SIZE));
  const pagedCycles = filteredCycles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const upcomingCycles = useMemo(
    () =>
      cycles
        .filter((c) => c.status === "Upcoming" || c.status === "Due Soon" || c.status === "In Progress")
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [cycles]
  );

  const overdueCycles = useMemo(
    () => cycles.filter((c) => c.status === "Overdue").sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [cycles]
  );

  const exportCsv = () => {
    const headers = ["Compliance Name", "Period", "Periodicity", "Entity", "Category", "Jurisdiction", "Due Date", "Responsible Person", "Status"];
    const rows = filteredCycles.map((c) => [
      `"${(c.complianceName || "").replace(/"/g, '""')}"`,
      `"${c.periodLabel || ""}"`,
      `"${c.periodicityType || ""}"`,
      `"${c.entityName || ""}"`,
      `"${c.complianceCategory || ""}"`,
      `"${c.jurisdictionState || c.jurisdictionCountry || ""}"`,
      c.dueDate,
      `"${c.responsiblePerson || ""}"`,
      c.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-compliance-periodicity-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Calendar Grid Helpers
  const calendarDays = useMemo(() => {
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
    for (let i = 0; i < startOffset; i++) {
      const d = new Date(year, month, i - startOffset + 1);
      cells.push({ iso: d.toISOString().slice(0, 10), day: d.getDate(), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(Date.UTC(year, month, d));
      cells.push({ iso: dt.toISOString().slice(0, 10), day: d, inMonth: true });
    }
    return cells;
  }, [calDate]);

  const TABS: Array<{ id: PeriodicityTab; label: string; icon: any; count?: number }> = [
    { id: "overview", label: "Periodicity Overview", icon: CalendarClock },
    { id: "register", label: "Compliance Register", icon: ListChecks, count: cycles.length },
    { id: "calendar", label: "Compliance Calendar", icon: CalendarClock },
    { id: "upcoming", label: "Upcoming Deadlines", icon: Clock, count: upcomingCycles.length },
    { id: "overdue", label: "Overdue Compliance", icon: AlertTriangle, count: overdueCycles.length },
    { id: "history", label: "Compliance History", icon: History, count: history.length },
  ];

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="monitoring"
          title="Periodicity & Recurrence Engine"
          subtitle="Manage Daily, Weekly, Monthly, Quarterly, Half-Yearly, Annual, and Event-Based statutory recurrence cycles synchronized with Compliance Calendar."
          badgeText={industryMode === "healthcare" ? "Healthcare Periodicity" : "Enterprise Periodicity"}
          summary={interrelatedSummary}
        />

        {/* Hero Header */}
        <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
              GOVENICS Statutory Scheduling Engine · Multi-Entity Periodicity
            </div>
            <h1 className="text-2xl font-black font-heading mt-1">
              Compliance Periodicity &amp; Cycle Management
            </h1>
            <p className="text-xs text-blue-100 mt-1 max-w-2xl">
              Configure statutory frequencies, auto-generate recurring compliance cycles, track multi-entity deadlines, and enforce 4-tier escalation reminders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEntityId}
              onChange={(e) => setSelectedEntityId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white focus:outline-none"
            >
              <option value="" className="text-slate-900">All Group Entities ({entities.length})</option>
              {entities.map((ent) => (
                <option key={ent.id} value={ent.id} className="text-slate-900">
                  {ent.entityName} ({ent.entityType})
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowEntityModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold transition-colors"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Add Entity</span>
            </button>
            <button
              onClick={handleGenerateCycles}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${saving ? "animate-spin" : ""}`} />
              <span>Generate Cycles</span>
            </button>
            <button
              onClick={() => {
                setEditingRuleId(null);
                setShowRuleModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0C2D9C] text-xs font-extrabold hover:bg-blue-50 shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Configure Compliance</span>
            </button>
          </div>
        </div>

        {toast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {toast}
            </span>
            <button onClick={() => setToast(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white shadow-sm"
                    : "text-slate-600 hover:text-[#0C2D9C] hover:bg-blue-50/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {typeof t.count === "number" && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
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

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center text-xs text-slate-500">
            Loading compliance periodicity engine...
          </div>
        ) : (
          <>
            {/* TAB 1: PERIODICITY OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                {/* 8 Periodicity Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(analytics.cards || []).map((card: any) => (
                    <button
                      key={card.periodicity}
                      type="button"
                      onClick={() => {
                        setFilterPeriodicity(card.periodicity);
                        setPage(1);
                        setActiveTab("register");
                      }}
                      className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-blue-300 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0C1B3A] group-hover:text-[#0C2D9C]">
                          {card.periodicity} Compliance
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0C2D9C] tabular-nums">
                          {card.completionPct}%
                        </span>
                      </div>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-black text-[#0C1B3A] tabular-nums">{card.total}</span>
                        <span className="text-[11px] text-slate-500">cycles ({card.ruleCount} rules)</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3">
                        <div
                          className="h-full bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] rounded-full"
                          style={{ width: `${card.completionPct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 text-[11px] tabular-nums">
                        <div>
                          <div className="text-slate-400">Completed</div>
                          <div className="font-bold text-emerald-700">{card.completed}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Upcoming</div>
                          <div className="font-bold text-blue-700">{card.upcoming}</div>
                        </div>
                        <div>
                          <div className="text-slate-400">Overdue</div>
                          <div className="font-bold text-rose-700">{card.overdue}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Analytics Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-1">
                      Periodicity Distribution &amp; Overdue Breakdown
                    </h3>
                    <p className="text-xs text-slate-500 mb-4">
                      Active cycles, completed submissions, and overdue items by frequency
                    </p>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.distribution || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="cycles" name="Total Cycles" fill="#2563EB" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="overdue" name="Overdue" fill="#EF4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <h3 className="text-sm font-extrabold text-[#0C1B3A] mb-1">
                      Monthly &amp; Quarterly Compliance Trends
                    </h3>
                    <p className="text-xs text-slate-500 mb-4">
                      Scheduled vs completed vs overdue obligations by due month
                    </p>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.trends || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="completed" name="Completed" stackId="a" fill="#10B981" />
                          <Bar dataKey="upcoming" name="Upcoming" stackId="a" fill="#2563EB" />
                          <Bar dataKey="overdue" name="Overdue" stackId="a" fill="#EF4444" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Multi-Entity Periodicity Management */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0C1B3A]">
                        Multi-Entity Periodicity &amp; Subsidiary Tracking
                      </h3>
                      <p className="text-xs text-slate-500">
                        Separate statutory schedules, industries, jurisdictions, and completion metrics per legal entity
                      </p>
                    </div>
                    <button
                      onClick={() => setShowEntityModal(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-[#0C2D9C] border border-blue-200 text-xs font-bold hover:bg-blue-100"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Add Subsidiary / Unit</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr>
                          <th className="p-3.5">Entity / Subsidiary</th>
                          <th className="p-3.5">Type &amp; Industry</th>
                          <th className="p-3.5">Jurisdiction</th>
                          <th className="p-3.5">Responsible Officer</th>
                          <th className="p-3.5 text-center">Rules</th>
                          <th className="p-3.5 text-center">Completed / Total</th>
                          <th className="p-3.5 text-center">Overdue</th>
                          <th className="p-3.5 text-right">Completion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(analytics.entitySummaries || []).map((ent: any) => (
                          <tr key={ent.id}>
                            <td className="p-3.5 font-bold text-[#0C1B3A]">{ent.entityName}</td>
                            <td className="p-3.5">
                              <div className="font-semibold text-slate-700">{ent.entityType}</div>
                              <div className="text-[11px] text-slate-500">{ent.industry}</div>
                            </td>
                            <td className="p-3.5 text-slate-600">
                              {[ent.jurisdictionState, ent.jurisdictionCountry].filter(Boolean).join(", ")}
                            </td>
                            <td className="p-3.5 text-slate-700">{ent.responsiblePerson}</td>
                            <td className="p-3.5 text-center font-bold">{ent.ruleCount}</td>
                            <td className="p-3.5 text-center font-semibold">
                              {ent.completed} / {ent.totalCycles}
                            </td>
                            <td className="p-3.5 text-center font-bold text-rose-600">{ent.overdue}</td>
                            <td className="p-3.5 text-right font-extrabold text-[#0C2D9C]">{ent.completionPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: COMPLIANCE REGISTER & FILTERS */}
            {activeTab === "register" && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-[#0C1B3A]">
                      <Filter className="w-4 h-4 text-[#2563EB]" />
                      <span>Compliance Register Filters</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={exportCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                      <button
                        onClick={() => {
                          setFilterPeriodicity("All");
                          setFilterCategory("All");
                          setFilterIndustry("All");
                          setFilterJurisdiction("All");
                          setFilterStatus("All");
                          setFilterOwner("All");
                          setFilterDueDate("");
                          setFilterOverdueOnly(false);
                          setSearchQuery("");
                        }}
                        className="text-xs font-bold text-[#2563EB] hover:underline"
                      >
                        Reset Filters
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search compliance or period..."
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                        className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs"
                      />
                    </div>
                    <select
                      value={filterPeriodicity}
                      onChange={(e) => { setFilterPeriodicity(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      <option value="All">All Periodicities</option>
                      {PERIODICITY_TYPES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <select
                      value={filterCategory}
                      onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      <option value="All">All Categories</option>
                      {COMPLIANCE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select
                      value={filterStatus}
                      onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      <option value="All">All Statuses</option>
                      {["Upcoming", "Due Soon", "In Progress", "Completed", "Overdue", "Not Applicable"].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <select
                      value={filterIndustry}
                      onChange={(e) => { setFilterIndustry(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      {uniqueIndustries.map((ind) => (
                        <option key={ind} value={ind}>{ind === "All" ? "All Industries" : ind}</option>
                      ))}
                    </select>
                    <select
                      value={filterJurisdiction}
                      onChange={(e) => { setFilterJurisdiction(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      {uniqueJurisdictions.map((j) => (
                        <option key={j} value={j}>{j === "All" ? "All Jurisdictions" : j}</option>
                      ))}
                    </select>
                    <select
                      value={filterOwner}
                      onChange={(e) => { setFilterOwner(e.target.value); setPage(1); }}
                      className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                    >
                      {uniqueOwners.map((o) => (
                        <option key={o} value={o}>{o === "All" ? "All Responsible Persons" : o}</option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        value={filterDueDate}
                        onChange={(e) => { setFilterDueDate(e.target.value); setPage(1); }}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 whitespace-nowrap cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filterOverdueOnly}
                          onChange={(e) => { setFilterOverdueOnly(e.target.checked); setPage(1); }}
                        />
                        Overdue
                      </label>
                    </div>
                  </div>
                </div>

                {/* Event-Based Quick Trigger Panel (if any Event-Based rules exist) */}
                {rules.some((r) => r.periodicityType === "Event-Based") && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#0C2D9C] font-bold">
                      <Zap className="w-4 h-4" />
                      <span>Event-Based Obligations Configured ({rules.filter((r) => r.periodicityType === "Event-Based").length})</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {rules
                        .filter((r) => r.periodicityType === "Event-Based")
                        .map((r) => (
                          <button
                            key={r.id}
                            onClick={() => {
                              setEventTriggerForm({
                                eventName: r.periodicityConfig?.triggerEvent || r.complianceName,
                                eventDate: new Date().toISOString().slice(0, 10),
                                statutoryWindowDays: r.periodicityConfig?.statutoryWindowDays || 30,
                              });
                              setShowEventModal(r);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-xs font-bold text-[#0C2D9C] hover:bg-blue-100"
                          >
                            + Trigger Event: {r.complianceName}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Register Table */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr>
                          <th
                            className="p-3.5 cursor-pointer"
                            onClick={() => {
                              setSortField("complianceName");
                              setSortAsc(sortField === "complianceName" ? !sortAsc : true);
                            }}
                          >
                            Compliance Obligation
                          </th>
                          <th className="p-3.5">Period / Cycle</th>
                          <th
                            className="p-3.5 cursor-pointer"
                            onClick={() => {
                              setSortField("periodicityType");
                              setSortAsc(sortField === "periodicityType" ? !sortAsc : true);
                            }}
                          >
                            Periodicity
                          </th>
                          <th className="p-3.5">Entity &amp; Jurisdiction</th>
                          <th
                            className="p-3.5 cursor-pointer"
                            onClick={() => {
                              setSortField("dueDate");
                              setSortAsc(sortField === "dueDate" ? !sortAsc : true);
                            }}
                          >
                            Due Date
                          </th>
                          <th className="p-3.5">Responsible</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedCycles.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-10 text-center text-slate-500">
                              No compliance cycles match your current filters. Click <strong>Configure Compliance</strong> to add obligations.
                            </td>
                          </tr>
                        ) : (
                          pagedCycles.map((c) => (
                            <tr key={c.id}>
                              <td className="p-3.5">
                                <div className="flex items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200 shrink-0">
                                    {getComplianceGovtCode({ title: c.complianceName, category: c.complianceCategory, ruleId: c.ruleId })}
                                  </span>
                                  <span className="font-bold text-[#0C1B3A]">{c.complianceName}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">{c.complianceCategory}</div>
                              </td>
                              <td className="p-3.5 font-semibold text-[#0C2D9C]">{c.periodLabel}</td>
                              <td className="p-3.5">
                                <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0C2D9C] font-bold text-[11px]">
                                  {c.periodicityType}
                                </span>
                              </td>
                              <td className="p-3.5">
                                <div className="font-medium text-slate-700">{c.entityName}</div>
                                <div className="text-[11px] text-slate-500">
                                  {[c.jurisdictionState, c.jurisdictionCountry].filter(Boolean).join(", ")}
                                </div>
                              </td>
                              <td className="p-3.5 font-bold text-slate-800">{c.dueDate}</td>
                              <td className="p-3.5 text-slate-600">{c.responsiblePerson || "—"}</td>
                              <td className="p-3.5">
                                <StatusBadge status={c.status} />
                              </td>
                              <td className="p-3.5 text-right">
                                <button
                                  onClick={() => {
                                    setSelectedCycle(c);
                                    setCycleNotes(c.evidenceNotes || "");
                                  }}
                                  className="px-3 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 text-[#0C2D9C] border border-slate-200 font-bold text-[11px]"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {/* Pagination */}
                  <div className="p-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Showing {pagedCycles.length} of {filteredCycles.length} cycles
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="font-bold text-slate-700">
                        Page {page} / {totalPages}
                      </span>
                      <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: COMPLIANCE CALENDAR */}
            {activeTab === "calendar" && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1))}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <h3 className="text-base font-extrabold text-[#0C1B3A] min-w-[160px] text-center">
                      {calMode === "annual"
                        ? calDate.getFullYear()
                        : calDate.toLocaleString("en-US", { month: "long", year: "numeric" })}
                    </h3>
                    <button
                      onClick={() => setCalDate(new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1))}
                      className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(["daily", "weekly", "monthly", "annual"] as CalendarViewMode[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => setCalMode(m)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
                          calMode === m ? "bg-[#0C2D9C] text-white" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-bold">
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Upcoming</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Due Soon</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Overdue</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Not Applicable</span>
                </div>

                {calMode === "monthly" && (
                  <div className="grid grid-cols-7 gap-2">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div key={d} className="text-center text-[11px] font-bold uppercase text-slate-400 py-1">
                        {d}
                      </div>
                    ))}
                    {calendarDays.map((cell, idx) => {
                      const dayCycles = cycles.filter((c) => c.dueDate === cell.iso);
                      return (
                        <div
                          key={`${cell.iso}-${idx}`}
                          className={`min-h-[96px] rounded-xl border p-2 flex flex-col gap-1 ${
                            cell.inMonth ? "bg-white border-slate-200" : "bg-slate-50/50 border-slate-100 opacity-50"
                          }`}
                        >
                          <div className="text-[11px] font-bold text-slate-500">{cell.day}</div>
                          <div className="space-y-1 overflow-y-auto max-h-20">
                            {dayCycles.map((c) => (
                              <button
                                key={c.id}
                                onClick={() => {
                                  setSelectedCycle(c);
                                  setCycleNotes(c.evidenceNotes || "");
                                }}
                                className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-bold truncate border ${getCalendarBadgeColor(
                                  c.status
                                )}`}
                                title={`${c.complianceName} (${c.periodLabel}) - ${c.status}`}
                              >
                                {c.complianceName}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {(calMode === "daily" || calMode === "weekly" || calMode === "annual") && (
                  <div className="space-y-2">
                    {cycles
                      .filter((c) => {
                        if (calMode === "annual") return c.dueDate.startsWith(String(calDate.getFullYear()));
                        if (calMode === "daily") return c.dueDate === calDate.toISOString().slice(0, 10);
                        // weekly
                        const start = new Date(calDate);
                        start.setDate(start.getDate() - start.getDay());
                        const end = new Date(start);
                        end.setDate(end.getDate() + 6);
                        return c.dueDate >= start.toISOString().slice(0, 10) && c.dueDate <= end.toISOString().slice(0, 10);
                      })
                      .map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setSelectedCycle(c);
                            setCycleNotes(c.evidenceNotes || "");
                          }}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0C1B3A]">{c.complianceName}</div>
                            <div className="text-[11px] text-slate-500">
                              {c.periodLabel} · {c.entityName} · Due {c.dueDate}
                            </div>
                          </div>
                          <StatusBadge status={c.status} />
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4 & 5: UPCOMING DEADLINES / OVERDUE COMPLIANCE */}
            {(activeTab === "upcoming" || activeTab === "overdue") && (
              <div className="space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0C1B3A]">
                        {activeTab === "overdue" ? "Overdue Compliance Obligations" : "Upcoming Statutory Deadlines"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {activeTab === "overdue"
                          ? "Obligations past statutory due date & grace period requiring immediate escalation"
                          : "Scheduled obligations sorted chronologically by statutory due date"}
                      </p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr>
                          <th className="p-3.5">Obligation &amp; Period</th>
                          <th className="p-3.5">Periodicity</th>
                          <th className="p-3.5">Entity</th>
                          <th className="p-3.5">Due Date</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Quick Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(activeTab === "overdue" ? overdueCycles : upcomingCycles).map((c) => (
                          <tr key={c.id}>
                            <td className="p-3.5">
                              <div className="font-bold text-[#0C1B3A]">{c.complianceName}</div>
                              <div className="text-[11px] text-slate-500">{c.periodLabel}</div>
                            </td>
                            <td className="p-3.5 font-semibold text-[#0C2D9C]">{c.periodicityType}</td>
                            <td className="p-3.5 text-slate-600">{c.entityName}</td>
                            <td className="p-3.5 font-bold">{c.dueDate}</td>
                            <td className="p-3.5"><StatusBadge status={c.status} /></td>
                            <td className="p-3.5 text-right space-x-2">
                              <button
                                onClick={() => handleUpdateCycleStatus(c.id, "Completed")}
                                className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100"
                              >
                                Mark Completed
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedCycle(c);
                                  setCycleNotes(c.evidenceNotes || "");
                                }}
                                className="px-3 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-bold text-[11px]"
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                        {(activeTab === "overdue" ? overdueCycles : upcomingCycles).length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-10 text-center text-slate-500">
                              No {activeTab === "overdue" ? "overdue" : "upcoming"} cycles found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Reminder & 4-Tier Escalation Log */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <h4 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-2 mb-3">
                      <BellRing className="w-4 h-4 text-[#2563EB]" />
                      <span>Active Reminder Schedule (Deduplicated)</span>
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {reminders.slice(0, 20).map((r) => (
                        <div key={r.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs flex justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#0C1B3A]">{r.complianceName} ({r.periodLabel})</div>
                            <div className="text-[11px] text-slate-500">
                              {r.offsetDays === 0 ? "On due date" : r.offsetDays < 0 ? "After deadline" : `${r.offsetDays} days before`} · {r.recipientRole} ({r.recipientName})
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-[#0C2D9C] whitespace-nowrap">{r.scheduledFor}</span>
                        </div>
                      ))}
                      {reminders.length === 0 && <div className="text-xs text-slate-400">No reminders queued yet.</div>}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <h4 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-2 mb-3">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>4-Tier Escalation Workflow Log</span>
                    </h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {escalations.slice(0, 20).map((e) => (
                        <div key={e.id} className="p-2.5 rounded-xl bg-rose-50/50 border border-rose-100 text-xs flex justify-between gap-2">
                          <div>
                            <div className="font-bold text-rose-900">Tier {e.tier}: {e.tierLabel} → {e.escalatedTo}</div>
                            <div className="text-[11px] text-rose-700">{e.reason}</div>
                          </div>
                          <StatusBadge status={e.status} />
                        </div>
                      ))}
                      {escalations.length === 0 && <div className="text-xs text-slate-400">No active escalations.</div>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: COMPLIANCE HISTORY */}
            {activeTab === "history" && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h3 className="text-sm font-extrabold text-[#0C1B3A]">Immutable Periodicity Audit History</h3>
                  <p className="text-xs text-slate-500">
                    Historical record of completed cycles, auto-generated recurring cycles, and configuration updates
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {history.map((h) => (
                    <div key={h.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-[#0C1B3A]">{h.action}</div>
                        <div className="text-slate-600 mt-0.5">{h.notes}</div>
                      </div>
                      <div className="text-right text-[11px] text-slate-400 whitespace-nowrap">
                        <div className="font-semibold text-slate-600">{h.actor}</div>
                        <div>{new Date(h.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <div className="p-10 text-center text-xs text-slate-400">No periodicity audit events recorded yet.</div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* MODAL: CYCLE DETAIL & COMPLETION */}
        {selectedCycle && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                    {selectedCycle.periodicityType} · {selectedCycle.periodLabel}
                  </span>
                  <h3 className="text-lg font-extrabold text-[#0C1B3A] mt-0.5">{selectedCycle.complianceName}</h3>
                </div>
                <button onClick={() => setSelectedCycle(null)} className="p-1 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div><span className="text-slate-400">Entity:</span> <strong className="text-[#0C1B3A]">{selectedCycle.entityName}</strong></div>
                <div><span className="text-slate-400">Due Date:</span> <strong className="text-[#0C1B3A]">{selectedCycle.dueDate}</strong></div>
                <div><span className="text-slate-400">Owner:</span> <strong className="text-[#0C1B3A]">{selectedCycle.responsiblePerson || "—"}</strong></div>
                <div><span className="text-slate-400">Status:</span> <StatusBadge status={selectedCycle.status} /></div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Evidence / Submission Notes</label>
                <textarea
                  rows={3}
                  value={cycleNotes}
                  onChange={(e) => setCycleNotes(e.target.value)}
                  placeholder="Enter filing acknowledgement number, SRN, or evidence notes..."
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-2 justify-end pt-2">
                {["In Progress", "Not Applicable", "Completed"].map((st) => (
                  <button
                    key={st}
                    disabled={saving}
                    onClick={() => handleUpdateCycleStatus(selectedCycle.id, st, cycleNotes)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold ${
                      st === "Completed"
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : st === "In Progress"
                        ? "bg-[#0C2D9C] text-white hover:bg-blue-700"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL: CONFIGURE COMPLIANCE & PERIODICITY */}
        {showRuleModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveRule}
              className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-extrabold text-[#0C1B3A]">
                  {editingRuleId ? "Edit Compliance Periodicity" : "Configure Compliance & Periodicity"}
                </h3>
                <button type="button" onClick={() => setShowRuleModal(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Compliance Name *</label>
                  <input
                    required
                    value={ruleForm.complianceName}
                    onChange={(e) => setRuleForm({ ...ruleForm, complianceName: e.target.value })}
                    placeholder="e.g., GSTR-3B Monthly Return, Annual Factory Return Form 22"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Compliance Category</label>
                  <select
                    value={ruleForm.complianceCategory}
                    onChange={(e) => setRuleForm({ ...ruleForm, complianceCategory: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  >
                    {COMPLIANCE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Applicable Entity / Subsidiary</label>
                  <select
                    value={ruleForm.entityId}
                    onChange={(e) => setRuleForm({ ...ruleForm, entityId: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  >
                    {entities.map((ent) => (
                      <option key={ent.id} value={ent.id}>{ent.entityName} ({ent.entityType})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Industry</label>
                  <input
                    value={ruleForm.industry}
                    onChange={(e) => setRuleForm({ ...ruleForm, industry: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Business Unit</label>
                  <input
                    value={ruleForm.businessUnit}
                    onChange={(e) => setRuleForm({ ...ruleForm, businessUnit: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Jurisdiction (Country)</label>
                  <input
                    value={ruleForm.jurisdictionCountry}
                    onChange={(e) => setRuleForm({ ...ruleForm, jurisdictionCountry: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Jurisdiction (State)</label>
                  <input
                    value={ruleForm.jurisdictionState}
                    onChange={(e) => setRuleForm({ ...ruleForm, jurisdictionState: e.target.value })}
                    placeholder="e.g., Tamil Nadu, Maharashtra"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodicity *</label>
                  <select
                    value={ruleForm.periodicityType}
                    onChange={(e) => setRuleForm({ ...ruleForm, periodicityType: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 font-bold text-[#0C2D9C]"
                  >
                    {PERIODICITY_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Effective Date</label>
                  <input
                    type="date"
                    value={ruleForm.effectiveDate}
                    onChange={(e) => setRuleForm({ ...ruleForm, effectiveDate: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Due Date / Statutory Deadline</label>
                  <input
                    type="date"
                    value={ruleForm.dueDate}
                    onChange={(e) => setRuleForm({ ...ruleForm, dueDate: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Grace Period (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={ruleForm.gracePeriodDays}
                    onChange={(e) => setRuleForm({ ...ruleForm, gracePeriodDays: Number(e.target.value) })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsible Person</label>
                  <input
                    value={ruleForm.responsiblePerson}
                    onChange={(e) => setRuleForm({ ...ruleForm, responsiblePerson: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Reviewer / Approver</label>
                  <input
                    value={ruleForm.reviewerApprover}
                    onChange={(e) => setRuleForm({ ...ruleForm, reviewerApprover: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                {/* Dynamic Periodicity-Specific Configuration */}
                {ruleForm.periodicityType === "Monthly" && (
                  <div className="sm:col-span-2 bg-blue-50/60 border border-blue-200 rounded-xl p-3 grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Statutory Day of Month</label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={ruleForm.statutoryDayOfMonth}
                        onChange={(e) => setRuleForm({ ...ruleForm, statutoryDayOfMonth: Number(e.target.value) })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Reporting Month Relation</label>
                      <select
                        value={ruleForm.reportingMonthOffset}
                        onChange={(e) => setRuleForm({ ...ruleForm, reportingMonthOffset: Number(e.target.value) })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      >
                        <option value={-1}>Previous Month (e.g., GSTR-3B)</option>
                        <option value={0}>Same Month</option>
                      </select>
                    </div>
                  </div>
                )}

                {(ruleForm.periodicityType === "Quarterly" || ruleForm.periodicityType === "Annually") && (
                  <div className="sm:col-span-2 bg-blue-50/60 border border-blue-200 rounded-xl p-3">
                    <label className="font-bold text-[#0C2D9C] block mb-1">Year Basis</label>
                    <select
                      value={ruleForm.yearType}
                      onChange={(e) => setRuleForm({ ...ruleForm, yearType: e.target.value })}
                      className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                    >
                      <option value="Financial Year">Financial Year (Apr – Mar)</option>
                      <option value="Calendar Year">Calendar Year (Jan – Dec)</option>
                    </select>
                  </div>
                )}

                {ruleForm.periodicityType === "Event-Based" && (
                  <div className="sm:col-span-2 bg-blue-50/60 border border-blue-200 rounded-xl p-3 grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Triggering Event</label>
                      <input
                        value={ruleForm.triggerEvent}
                        onChange={(e) => setRuleForm({ ...ruleForm, triggerEvent: e.target.value })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Statutory Window (Days after Event)</label>
                      <input
                        type="number"
                        min={1}
                        value={ruleForm.statutoryWindowDays}
                        onChange={(e) => setRuleForm({ ...ruleForm, statutoryWindowDays: Number(e.target.value) })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      />
                    </div>
                  </div>
                )}

                {ruleForm.periodicityType === "Custom Periodicity" && (
                  <div className="sm:col-span-2 bg-blue-50/60 border border-blue-200 rounded-xl p-3 grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Repeat Every (Interval)</label>
                      <input
                        type="number"
                        min={1}
                        value={ruleForm.customInterval}
                        onChange={(e) => setRuleForm({ ...ruleForm, customInterval: Number(e.target.value) })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#0C2D9C] block mb-1">Unit</label>
                      <select
                        value={ruleForm.customUnit}
                        onChange={(e) => setRuleForm({ ...ruleForm, customUnit: e.target.value })}
                        className="w-full border border-blue-200 rounded-lg px-2.5 py-1.5 bg-white"
                      >
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Reminder &amp; Escalation Schedule</label>
                  <div className="flex flex-wrap gap-3">
                    {REMINDER_OFFSET_OPTIONS.map((opt) => {
                      const checked = ruleForm.reminderOffsets.includes(opt.value);
                      return (
                        <label key={opt.value} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setRuleForm((f: any) => ({
                                ...f,
                                reminderOffsets: checked
                                  ? f.reminderOffsets.filter((v: number) => v !== opt.value)
                                  : [...f.reminderOffsets, opt.value],
                              }));
                            }}
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Evidence Requirements</label>
                  <input
                    value={ruleForm.evidenceRequirements}
                    onChange={(e) => setRuleForm({ ...ruleForm, evidenceRequirements: e.target.value })}
                    placeholder="e.g., Filed return PDF, Challan receipt, Board Resolution"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowRuleModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white text-xs font-bold"
                >
                  {saving ? "Saving..." : "Save & Generate Cycles"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL: ADD ENTITY / SUBSIDIARY */}
        {showEntityModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form onSubmit={handleCreateEntity} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 shadow-2xl text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-extrabold text-[#0C1B3A]">Add Subsidiary / Entity</h3>
                <button type="button" onClick={() => setShowEntityModal(false)}><X className="w-4 h-4" /></button>
              </div>
              <input
                required
                placeholder="Entity / Subsidiary Name *"
                value={entityForm.entityName}
                onChange={(e) => setEntityForm({ ...entityForm, entityName: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <select
                value={entityForm.entityType}
                onChange={(e) => setEntityForm({ ...entityForm, entityType: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              >
                <option value="Subsidiary">Subsidiary</option>
                <option value="Business Unit">Business Unit</option>
                <option value="Branch / Facility">Branch / Facility</option>
              </select>
              <input
                placeholder="Industry (e.g., Chemicals, IT Services)"
                value={entityForm.industry}
                onChange={(e) => setEntityForm({ ...entityForm, industry: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <input
                placeholder="Jurisdiction State (e.g., Tamil Nadu, Karnataka)"
                value={entityForm.jurisdictionState}
                onChange={(e) => setEntityForm({ ...entityForm, jurisdictionState: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <input
                placeholder="Responsible Person"
                value={entityForm.responsiblePerson}
                onChange={(e) => setEntityForm({ ...entityForm, responsiblePerson: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEntityModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white font-bold">Add Entity</button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL: TRIGGER EVENT-BASED COMPLIANCE */}
        {showEventModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form onSubmit={handleTriggerEvent} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 shadow-2xl text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-base font-extrabold text-[#0C1B3A]">Trigger Event-Based Cycle</h3>
                <button type="button" onClick={() => setShowEventModal(null)}><X className="w-4 h-4" /></button>
              </div>
              <p className="text-slate-500">Obligation: <strong className="text-[#0C1B3A]">{showEventModal.complianceName}</strong></p>
              <input
                required
                placeholder="Triggering Event Name"
                value={eventTriggerForm.eventName}
                onChange={(e) => setEventTriggerForm({ ...eventTriggerForm, eventName: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3 py-2"
              />
              <div>
                <label className="font-bold text-slate-700 block mb-1">Event Date</label>
                <input
                  type="date"
                  required
                  value={eventTriggerForm.eventDate}
                  onChange={(e) => setEventTriggerForm({ ...eventTriggerForm, eventDate: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Statutory Deadline Window (Days)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={eventTriggerForm.statutoryWindowDays}
                  onChange={(e) => setEventTriggerForm({ ...eventTriggerForm, statutoryWindowDays: Number(e.target.value) })}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEventModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white font-bold">Generate Statutory Cycle</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </Layout>
  );
}
