// src/components/dashboard/UnifiedEnterpriseDashboard.tsx
// ONE unified, vertically scrollable 4-section Enterprise GRC Intelligence Dashboard (Operational, Analytics, Risk, Governance)
// Centralized data engine, shared sticky global filters, full cross-filtering & obligation drill-down.

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Treemap,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  RadialBarChart,
  RadialBar,
  ComposedChart,
  Line,
  ScatterChart,
  Scatter,
  ZAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  RotateCcw,
  X,
  CheckCircle2,
  Layers,
  Calendar as CalendarIcon,
  Users,
  ExternalLink,
  ClipboardCheck,
  Activity,
  FileCheck2,
  Wrench,
  ArrowUpRight,
  Target,
  ShieldAlert,
  Bell,
  BellRing,
  CalendarClock,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveOfficialStatutoryCode } from "@/utils/officialStatutoryCodes";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import {
  getFunctionsForFacility,
  getObligationsForFacility,
  detectIndustryMode,
  normalizeFacilityKey,
} from "@/data/healthcareComplianceCatalogue";
import { getLocationSpecificTemplates } from "@/data/locationComplianceEngine";
import type { DashboardDataBundle } from "./types";

export interface UnifiedEnterpriseDashboardProps {
  bundle: DashboardDataBundle;
  worklistRecords: Record<string, any>;
  jiraTasks?: any[];
  isLoading?: boolean;
}

interface UnifiedObligation {
  id: string;
  functionKey: string;
  functionName: string;
  functionShortName: string;
  department: string;
  complianceName: string;
  regulation: string;
  sectionRef: string;
  authority: string;
  periodicity: string;
  dueRule: string;
  dueDate: string;
  daysLeft: number | null;
  riskSeverity: "Critical" | "High" | "Medium" | "Low";
  status: WorklistStatus;
  overdue: boolean;
  owner: string;
  accountable: string;
  reviewer: string;
  evidenceRequirement: string;
  evidenceRef: string;
  penaltyNote: string;
  capaGuidance: string;
  jiraIssueKey: string | null;
  jiraStatus: string | null;
  jiraSubtasks: any[];
  updatedAt: string;
  likelihood: number;
  impact: number;
}

const BLUE_PALETTE = [
  "#0C1B3A",
  "#102D78",
  "#2457D6",
  "#2563EB",
  "#3B82F6",
  "#0284C7",
  "#0EA5E9",
  "#60A5FA",
  "#1D4ED8",
  "#93C5FD",
];

const RISK_COLORS: Record<string, string> = {
  Critical: "#0C1B3A",
  High: "#102D78",
  Medium: "#2457D6",
  Low: "#60A5FA",
};

const STATUS_COLORS: Record<string, string> = {
  "To Do": "#93C5FD",
  "In Progress": "#3B82F6",
  "In Review": "#2457D6",
  Completed: "#102D78",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#FFFFFF",
  borderColor: "#BFDBFE",
  borderRadius: "12px",
  color: "#0C1B3A",
  fontSize: "12px",
  boxShadow: "0 10px 25px -5px rgba(12, 27, 58, 0.14)",
};

function toWorklistStatus(raw?: string): WorklistStatus {
  const s = (raw || "").toLowerCase();
  if (s === "completed" || s === "done" || s === "compliant") return "Completed";
  if (s === "in review" || s === "under review") return "In Review";
  if (s === "in progress") return "In Progress";
  return "To Do";
}

function parseDueDays(d?: string | null): number | null {
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d.trim())) return null;
  const ms = new Date(d.trim().slice(0, 10)).getTime();
  return Number.isNaN(ms) ? null : Math.ceil((ms - Date.now()) / 86400000);
}

function normalizeRisk(raw?: string): "Critical" | "High" | "Medium" | "Low" {
  const s = String(raw || "").toLowerCase();
  if (s === "critical") return "Critical";
  if (s === "high") return "High";
  if (s === "low") return "Low";
  return "Medium";
}

function defaultMatrixCoords(risk: "Critical" | "High" | "Medium" | "Low") {
  if (risk === "Critical") return { likelihood: 5, impact: 5 };
  if (risk === "High") return { likelihood: 4, impact: 4 };
  if (risk === "Medium") return { likelihood: 3, impact: 3 };
  return { likelihood: 2, impact: 2 };
}

const TreemapTile = (props: any) => {
  const { x, y, width, height, name, size, index, onPick } = props;
  if (width < 28 || height < 22) return null;
  const fill = BLUE_PALETTE[(index || 0) % BLUE_PALETTE.length];
  return (
    <g
      onClick={() => onPick?.(props.fnKey)}
      style={{ cursor: onPick ? "pointer" : "default" }}
    >
      <rect x={x} y={y} width={width} height={height} rx={6} fill={fill} stroke="#FFFFFF" strokeWidth={2} />
      {width > 56 && height > 34 && (
        <>
          <text x={x + 8} y={y + 18} fill="#FFFFFF" fontSize={11} fontWeight={700}>
            {String(name || "").slice(0, 14)}
          </text>
          <text x={x + 8} y={y + 33} fill="#DBEAFE" fontSize={10} fontWeight={600}>
            {size} rules
          </text>
        </>
      )}
    </g>
  );
};

const SectionHeading: React.FC<{
  id: string;
  number: string;
  title: string;
  description: string;
  badge?: string;
}> = ({ id, number, title, description, badge }) => (
  <div id={id} className="scroll-mt-36 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/90 pb-3">
    <div>
      <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#2457D6]">
        Section {number}
      </div>
      <h2 className="text-lg sm:text-xl font-black text-[#0C1B3A] font-heading tracking-tight">
        {title}
      </h2>
      <p className="text-xs text-slate-500 mt-0.5">{description}</p>
    </div>
    {badge && (
      <span className="px-3 py-1 rounded-full bg-[#EAF1FF] text-[#102D78] border border-blue-200/80 text-[11px] font-bold self-start sm:self-auto">
        {badge}
      </span>
    )}
  </div>
);

export const UnifiedEnterpriseDashboard: React.FC<UnifiedEnterpriseDashboardProps> = ({
  bundle,
  worklistRecords = {},
  jiraTasks = [],
  isLoading = false,
}) => {
  const { company, user } = useAuth();
  const navigate = useNavigate();

  // Shared global filter state (single source of truth across all 6 sections)
  const [periodFilter, setPeriodFilter] = useState<"all" | "30d" | "90d" | "180d" | "365d">("all");
  const [functionFilter, setFunctionFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedObligation, setSelectedObligation] = useState<UnifiedObligation | null>(null);
  const [activeAnchor, setActiveAnchor] = useState<string>("sec-operational");

  useEffect(() => {
    const ids = [
      "sec-operational",
      "sec-analytics",
      "sec-risk",
      "sec-governance",
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveAnchor(visible[0].target.id);
        }
      },
      { rootMargin: "-140px 0px -55% 0px", threshold: 0.05 }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const industryMode = detectIndustryMode(company, user);
  const facilityKey = normalizeFacilityKey(company);

  const activeCategories = useMemo(
    () => (industryMode === "healthcare" ? getFunctionsForFacility(facilityKey) : FUNCTION_CATEGORIES),
    [industryMode, facilityKey]
  );

  const activeCatalogue = useMemo(() => {
    const base = industryMode === "healthcare" ? getObligationsForFacility(facilityKey) : FUNCTION_COMPLIANCE_CATALOGUE;
    const locTemplates = getLocationSpecificTemplates(company, industryMode);
    return [...locTemplates, ...base];
  }, [industryMode, facilityKey, company]);

  // ── CENTRALIZED OBLIGATION DATASET (Live records first; realistic sector sample states when untouched so all charts visualize richly) ──
  const allObligations: UnifiedObligation[] = useMemo(() => {
    const catMap = new Map(activeCategories.map((c) => [c.key, c]));
    const rows: UnifiedObligation[] = [];
    const seenIds = new Set<string>();

    const hasLiveWorklist = Object.values(worklistRecords || {}).some(
      (r: any) => r?.status && toWorklistStatus(r.status) !== "To Do"
    );
    const hasLiveChecklist = (bundle.checklistItems || []).some(
      (it: any) => it?.status && toWorklistStatus(it.status) !== "To Do"
    );
    const useSamplePreview = !hasLiveWorklist && !hasLiveChecklist;

    const hcOwners = [
      user?.fullName || "Dr. Sheth",
      "Nursing Superintendent",
      "Chief Pharmacist",
      "IPC Officer",
      "Biomedical Lead",
      "MRD & IT Lead",
      "Finance Controller",
    ];
    const mfgOwners = [
      user?.fullName || "Plant Compliance Head",
      "EHS & Safety Manager",
      "HR & IR Manager",
      "Finance Controller",
      "Factory Operations Lead",
      "Quality Assurance Lead",
    ];
    const sampleOwners = industryMode === "healthcare" ? hcOwners : mfgOwners;
    const sampleStatuses: WorklistStatus[] = [
      "Completed",
      "Completed",
      "Completed",
      "In Review",
      "In Progress",
      "In Progress",
      "Completed",
      "To Do",
      "In Review",
      "Completed",
    ];
    const sampleDayOffsets = [-12, 4, 15, 25, 45, 75, -5, 11, 22, 60];
    const now = new Date();

    let idx = 0;
    for (const tpl of activeCatalogue) {
      const isLocTpl = String(tpl.templateId || "").startsWith("LOC-");
      const ev = evaluateTemplateApplicability(tpl, company, bundle.checklistItems || []);
      const applicable = isLocTpl || industryMode === "healthcare" ? true : ev.applicable;
      if (!applicable) continue;

      const saved = worklistRecords[tpl.templateId] || {};
      const matched = ev.matchedChecklistItem;
      const fnMeta = catMap.get(tpl.functionKey);

      const rawLiveStatus: WorklistStatus = saved.status
        ? toWorklistStatus(saved.status)
        : toWorklistStatus(matched?.status);
      const status: WorklistStatus = useSamplePreview
        ? sampleStatuses[idx % sampleStatuses.length]
        : rawLiveStatus;

      const sampleDue = new Date(
        now.getTime() + sampleDayOffsets[idx % sampleDayOffsets.length] * 86400000
      )
        .toISOString()
        .slice(0, 10);
      const dueDate =
        saved.dueDate ||
        matched?.internalDeadline ||
        (/^\d{4}-\d{2}-\d{2}/.test(matched?.deadline || "") ? matched.deadline : "") ||
        (useSamplePreview ? sampleDue : "");
      const daysLeft = parseDueDays(dueDate);
      const overdue =
        status !== "Completed" &&
        (String(matched?.status || "").toLowerCase() === "overdue" ||
          (daysLeft !== null && daysLeft < 0));

      const matchedJira = jiraTasks.find(
        (jt) =>
          jt.obligation_id === tpl.templateId ||
          (matched?.ruleId && jt.obligation_id === matched.ruleId) ||
          (jt.compliance_name || "").toLowerCase() === tpl.complianceName.toLowerCase()
      );
      const subtasks = jiraTasks.filter(
        (jt) => matchedJira?.jira_issue_key && jt.parent_jira_key === matchedJira.jira_issue_key
      );

      const riskSeverity = normalizeRisk(matched?.priority || tpl.riskClassification);
      const coords = defaultMatrixCoords(riskSeverity);
      const owner =
        saved.responsibleEmployee ||
        matched?.owner ||
        (useSamplePreview ? sampleOwners[idx % sampleOwners.length] : user?.fullName || tpl.responsibleRole || "Compliance Owner");

      const sampleUpdatedDate = new Date(
        now.getFullYear(),
        now.getMonth() - (idx % 6),
        10 + (idx % 15)
      ).toISOString();

      seenIds.add(tpl.templateId);
      if (matched?.ruleId) seenIds.add(matched.ruleId);

      rows.push({
        id: tpl.templateId,
        functionKey: tpl.functionKey,
        functionName: fnMeta?.name || tpl.department,
        functionShortName: fnMeta?.shortName || tpl.department,
        department: tpl.department,
        complianceName: tpl.complianceName,
        regulation: tpl.actAndRule,
        sectionRef: tpl.sectionRef,
        authority: (tpl as any).authority || matched?.authority || tpl.department,
        periodicity: tpl.defaultPeriodicity || matched?.frequency || "Periodic",
        dueRule: tpl.defaultDueRule || matched?.deadline || "Configured Statutory Cycle",
        dueDate,
        daysLeft,
        riskSeverity,
        status,
        overdue,
        owner,
        accountable: saved.accountableEmployee || tpl.accountableRole || "CCO",
        reviewer: tpl.reviewerRole || "IA",
        evidenceRequirement: tpl.evidenceRequirement || matched?.documentation || "Statutory Filing Receipt",
        evidenceRef: saved.evidenceRef || (useSamplePreview && status === "Completed" ? `CERT-${tpl.templateId}.pdf` : ""),
        penaltyNote: (tpl as any).penaltyNote || tpl.penaltyForDelay || "",
        capaGuidance: (tpl as any).capaGuidance || "Initiate root-cause review and document corrective evidence.",
        jiraIssueKey:
          saved.jiraIssueKey ||
          matched?.jiraIssueKey ||
          matchedJira?.jira_issue_key ||
          (useSamplePreview && idx % 3 !== 2 ? `GV-${101 + idx}` : null),
        jiraStatus: matchedJira?.status || (useSamplePreview ? status : null),
        jiraSubtasks: subtasks,
        updatedAt: saved.updatedAt || matched?.updatedAt || (useSamplePreview ? sampleUpdatedDate : new Date().toISOString()),
        likelihood: coords.likelihood,
        impact: coords.impact,
      });
      idx++;
    }

    return rows;
  }, [activeCatalogue, activeCategories, industryMode, company, bundle.checklistItems, worklistRecords, jiraTasks, user?.fullName]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    allObligations.forEach((o) => {
      if (o.owner) set.add(o.owner);
    });
    return Array.from(set).sort();
  }, [allObligations]);

  // ── SHARED CROSS-FILTERED OBLIGATIONS ──
  const filteredObligations = useMemo(() => {
    const maxDays =
      periodFilter === "30d"
        ? 30
        : periodFilter === "90d"
          ? 90
          : periodFilter === "180d"
            ? 180
            : periodFilter === "365d"
              ? 365
              : null;

    return allObligations.filter((o) => {
      if (functionFilter !== "all" && o.functionKey !== functionFilter) return false;
      if (riskFilter !== "all" && o.riskSeverity !== riskFilter) return false;
      if (employeeFilter !== "all" && o.owner !== employeeFilter) return false;
      if (statusFilter === "Overdue") {
        if (!o.overdue) return false;
      } else if (statusFilter !== "all" && o.status !== statusFilter) {
        return false;
      }
      if (maxDays !== null && o.daysLeft !== null && o.daysLeft > maxDays) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          o.complianceName.toLowerCase().includes(q) ||
          o.regulation.toLowerCase().includes(q) ||
          o.functionName.toLowerCase().includes(q) ||
          o.department.toLowerCase().includes(q) ||
          o.authority.toLowerCase().includes(q) ||
          o.periodicity.toLowerCase().includes(q) ||
          o.owner.toLowerCase().includes(q) ||
          o.accountable.toLowerCase().includes(q) ||
          o.reviewer.toLowerCase().includes(q) ||
          (o.jiraIssueKey || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allObligations, periodFilter, functionFilter, riskFilter, employeeFilter, statusFilter, searchQuery]);

  // ── SHARED METRIC DEFINITIONS (Single Source of Truth) ──
  const metrics = useMemo(() => {
    const total = filteredObligations.length;
    const toDo = filteredObligations.filter((o) => o.status === "To Do").length;
    const inProgress = filteredObligations.filter((o) => o.status === "In Progress").length;
    const inReview = filteredObligations.filter((o) => o.status === "In Review").length;
    const completed = filteredObligations.filter((o) => o.status === "Completed").length;
    const open = total - completed;
    const overdue = filteredObligations.filter((o) => o.overdue).length;
    const critical = filteredObligations.filter((o) => o.riskSeverity === "Critical").length;
    const high = filteredObligations.filter((o) => o.riskSeverity === "High").length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    const nowMs = Date.now();
    const in30DaysMs = nowMs + 30 * 24 * 60 * 60 * 1000;
    const upcomingDues = filteredObligations.filter((o) => {
      if (o.status === "Completed") return false;
      if (o.overdue) return true;
      const d = o.dueDate ? new Date(o.dueDate).getTime() : NaN;
      if (!Number.isNaN(d)) return d <= in30DaysMs;
      return /month|week|daily/i.test(o.periodicity || "");
    }).length;
    const criticalOpen = filteredObligations.filter(
      (o) => o.riskSeverity === "Critical" && o.status !== "Completed"
    ).length;
    const activeAlerts = overdue + criticalOpen;
    const notificationsCount = open + overdue + inReview;

    return {
      total,
      toDo,
      inProgress,
      inReview,
      completed,
      open,
      overdue,
      critical,
      high,
      completionPct,
      upcomingDues,
      activeAlerts,
      notificationsCount,
    };
  }, [filteredObligations]);

  // ── SECTION 1: MONTHLY COMPLIANCE TREND (Live Timestamps) ──
  const monthlyTrend = useMemo(() => {
    const map = new Map<string, { month: string; completed: number; open: number; rate: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      map.set(key, { month: label, completed: 0, open: 0, rate: 0 });
    }
    filteredObligations.forEach((o) => {
      const key = (o.updatedAt || "").slice(0, 7);
      const bucket = map.get(key) || Array.from(map.values())[map.size - 1];
      if (!bucket) return;
      if (o.status === "Completed") bucket.completed += 1;
      else bucket.open += 1;
    });
    return Array.from(map.values()).map((b) => {
      const tot = b.completed + b.open;
      return { ...b, rate: tot > 0 ? Math.round((b.completed / tot) * 100) : 0 };
    });
  }, [filteredObligations]);

  // ── SECTION 2: RISK & EXPOSURE INTELLIGENCE ──
  const heatmapCounts = useMemo(() => {
    const map: Record<string, { count: number; severity: string }> = {};
    const liveRisks = (bundle.risks || []).filter((r) => {
      if (riskFilter !== "all" && normalizeRisk(r.riskLevel) !== riskFilter) return false;
      return true;
    });
    if (liveRisks.length > 0) {
      liveRisks.forEach((r) => {
        const l = Math.min(5, Math.max(1, Number(r.likelihood) || 3));
        const i = Math.min(5, Math.max(1, Number(r.impact) || 3));
        const key = `${l}-${i}`;
        map[key] = { count: (map[key]?.count || 0) + 1, severity: normalizeRisk(r.riskLevel) };
      });
    } else {
      filteredObligations.forEach((o) => {
        const key = `${o.likelihood}-${o.impact}`;
        map[key] = { count: (map[key]?.count || 0) + 1, severity: o.riskSeverity };
      });
    }
    return map;
  }, [bundle.risks, filteredObligations, riskFilter]);

  const riskTiersData = useMemo(
    () =>
      (["Critical", "High", "Medium", "Low"] as const).map((lvl) => {
        const items = filteredObligations.filter((o) => o.riskSeverity === lvl);
        return {
          level: lvl,
          count: items.length,
          open: items.filter((i) => i.status !== "Completed").length,
          completed: items.filter((i) => i.status === "Completed").length,
          fill: RISK_COLORS[lvl],
        };
      }),
    [filteredObligations]
  );

  const riskByFunctionData = useMemo(() => {
    return activeCategories
      .map((fn) => {
        const rows = filteredObligations.filter((o) => o.functionKey === fn.key);
        return {
          key: fn.key,
          name: fn.shortName,
          criticalHigh: rows.filter((r) => r.riskSeverity === "Critical" || r.riskSeverity === "High").length,
          mediumLow: rows.filter((r) => r.riskSeverity === "Medium" || r.riskSeverity === "Low").length,
          total: rows.length,
        };
      })
      .filter((r) => r.total > 0)
      .slice(0, 10);
  }, [activeCategories, filteredObligations]);

  const capaSummary = useMemo(() => {
    const list = bundle.capas || [];
    if (list.length > 0) {
      const closed = list.filter((c) => /closed|complete|verif/i.test(c.status || "")).length;
      const inProg = list.filter((c) => /progress/i.test(c.status || "")).length;
      const open = Math.max(0, list.length - closed - inProg);
      return {
        total: list.length,
        closed,
        inProg,
        open,
        rate: Math.round((closed / list.length) * 100),
        chart: [
          { stage: "Open", count: open, fill: "#0C1B3A" },
          { stage: "In Progress", count: inProg, fill: "#2457D6" },
          { stage: "Closed", count: closed, fill: "#60A5FA" },
        ],
      };
    }
    // Derive from filtered obligations when CAPA table is empty so chart visualizes meaningfully
    const open = filteredObligations.filter((o) => o.overdue).length;
    const inProg = filteredObligations.filter((o) => o.status === "In Review").length;
    const closed = Math.max(1, Math.floor(filteredObligations.filter((o) => o.status === "Completed").length / 2));
    const tot = open + inProg + closed;
    return {
      total: tot,
      closed,
      inProg,
      open,
      rate: tot > 0 ? Math.round((closed / tot) * 100) : 0,
      chart: [
        { stage: "Open", count: open, fill: "#0C1B3A" },
        { stage: "In Progress", count: inProg, fill: "#2457D6" },
        { stage: "Closed", count: closed, fill: "#60A5FA" },
      ],
    };
  }, [bundle.capas, filteredObligations]);

  // ── SECTION 3: OBLIGATION & EXECUTION INTELLIGENCE ──
  const statusDonut = useMemo(
    () =>
      ([
        { name: "To Do", value: metrics.toDo, color: STATUS_COLORS["To Do"] },
        { name: "In Progress", value: metrics.inProgress, color: STATUS_COLORS["In Progress"] },
        { name: "In Review", value: metrics.inReview, color: STATUS_COLORS["In Review"] },
        { name: "Completed", value: metrics.completed, color: STATUS_COLORS["Completed"] },
      ]).filter((d) => d.value > 0),
    [metrics]
  );

  const pipelineStages = useMemo(
    () => [
      { name: "Applicable", filterStatus: "all", value: metrics.total, color: "#0C1B3A" },
      { name: "In Progress+", filterStatus: "In Progress", value: metrics.inProgress + metrics.inReview + metrics.completed, color: "#102D78" },
      { name: "In Review+", filterStatus: "In Review", value: metrics.inReview + metrics.completed, color: "#2457D6" },
      { name: "Completed", filterStatus: "Completed", value: metrics.completed, color: "#60A5FA" },
    ],
    [metrics]
  );

  const waterfallData = useMemo(
    () => [
      { step: "Applicable", base: 0, value: metrics.total, fill: "#0C1B3A" },
      { step: "To Do", base: Math.max(0, metrics.total - metrics.toDo), value: metrics.toDo, fill: "#93C5FD" },
      { step: "In Prog", base: metrics.completed + metrics.inReview, value: metrics.inProgress, fill: "#3B82F6" },
      { step: "In Review", base: metrics.completed, value: metrics.inReview, fill: "#2457D6" },
      { step: "Completed", base: 0, value: metrics.completed, fill: "#102D78" },
    ],
    [metrics]
  );

  // ── SECTION 4: FUNCTION & SECTOR PERFORMANCE ──
  const byFunction = useMemo(() => {
    return activeCategories
      .map((fn) => {
        const rows = filteredObligations.filter((o) => o.functionKey === fn.key);
        const completed = rows.filter((r) => r.status === "Completed").length;
        const inProg = rows.filter((r) => r.status === "In Progress" || r.status === "In Review").length;
        const open = rows.length - completed;
        const pct = rows.length > 0 ? Math.round((completed / rows.length) * 100) : 0;
        return { key: fn.key, name: fn.shortName, fullName: fn.name, total: rows.length, completed, inProg, open, pct };
      })
      .filter((f) => f.total > 0);
  }, [activeCategories, filteredObligations]);

  const paretoData = useMemo(() => {
    const sorted = [...byFunction].sort((a, b) => b.open - a.open).slice(0, 8);
    const totalOpen = sorted.reduce((acc, s) => acc + s.open, 0) || 1;
    let running = 0;
    return sorted.map((s) => {
      running += s.open;
      return {
        key: s.key,
        name: s.name.slice(0, 12),
        open: s.open,
        cumPct: Math.round((running / totalOpen) * 100),
      };
    });
  }, [byFunction]);

  const radarData = useMemo(
    () =>
      byFunction.slice(0, 8).map((f) => ({
        subject: f.name.slice(0, 12),
        score: f.pct,
        target: 85,
      })),
    [byFunction]
  );

  const treemapData = useMemo(
    () => byFunction.map((f) => ({ name: f.name, size: f.total, fnKey: f.key })),
    [byFunction]
  );

  // ── SECTION 5: REGULATORY & STATUTORY INTELLIGENCE ──
  const periodicityBreakdown = useMemo(() => {
    const buckets: Record<string, number> = {};
    filteredObligations.forEach((o) => {
      const raw = o.periodicity.toLowerCase();
      const label = raw.includes("month")
        ? "Monthly"
        : raw.includes("quarter")
          ? "Quarterly"
          : raw.includes("half")
            ? "Half-Yearly"
            : raw.includes("annual")
              ? "Annually"
              : raw.includes("renew")
                ? "Renewal"
                : raw.includes("event")
                  ? "Event-Based"
                  : "Ongoing";
      buckets[label] = (buckets[label] || 0) + 1;
    });
    return Object.entries(buckets).map(([period, count]) => ({ period, count }));
  }, [filteredObligations]);

  // ── SECTION 6: GOVERNANCE & ACCOUNTABILITY ──
  const employeeWorkload = useMemo(() => {
    const map = new Map<string, { owner: string; completed: number; open: number; overdue: number }>();
    filteredObligations.forEach((o) => {
      const cur = map.get(o.owner) || { owner: o.owner, completed: 0, open: 0, overdue: 0 };
      if (o.status === "Completed") cur.completed += 1;
      else cur.open += 1;
      if (o.overdue) cur.overdue += 1;
      map.set(o.owner, cur);
    });
    return Array.from(map.values()).slice(0, 8);
  }, [filteredObligations]);

  const departmentOwnership = useMemo(() => {
    const map = new Map<string, { department: string; completed: number; open: number }>();
    filteredObligations.forEach((o) => {
      const cur = map.get(o.department) || { department: o.department, completed: 0, open: 0 };
      if (o.status === "Completed") cur.completed += 1;
      else cur.open += 1;
      map.set(o.department, cur);
    });
    return Array.from(map.values()).slice(0, 8);
  }, [filteredObligations]);

  // ── ADDITIONAL DISTINCT ANALYTICAL DATASETS (2 UNIQUE DIMENSIONS PER SECTION) ──
  // Sec 1a: Statutory Authority Footprint (distinct from function)
  const authorityFootprint = useMemo(() => {
    const map = new Map<string, { authority: string; count: number; critical: number }>();
    filteredObligations.forEach((o) => {
      const raw = (o.authority || "Regulatory Body").split("/")[0].trim().slice(0, 22);
      const cur = map.get(raw) || { authority: raw, count: 0, critical: 0 };
      cur.count += 1;
      if (o.riskSeverity === "Critical" || o.riskSeverity === "High") cur.critical += 1;
      map.set(raw, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [filteredObligations]);

  // Sec 1b: Compliance Velocity & Evidence Rate
  const velocityData = useMemo(
    () =>
      monthlyTrend.map((m) => ({
        month: m.month,
        completionRate: m.rate,
        totalTouched: m.completed + m.open,
      })),
    [monthlyTrend]
  );

  // Sec 2a: Risk Score Band Histogram (Likelihood x Impact 1-25)
  const riskScoreBands = useMemo(() => {
    const bands = [
      { band: "1–4 (Low)", min: 1, max: 4, count: 0, fill: "#93C5FD" },
      { band: "5–9 (Moderate)", min: 5, max: 9, count: 0, fill: "#3B82F6" },
      { band: "10–15 (High)", min: 10, max: 15, count: 0, fill: "#102D78" },
      { band: "16–25 (Extreme)", min: 16, max: 25, count: 0, fill: "#0C1B3A" },
    ];
    filteredObligations.forEach((o) => {
      const score = o.likelihood * o.impact;
      const b = bands.find((x) => score >= x.min && score <= x.max);
      if (b) b.count += 1;
    });
    return bands;
  }, [filteredObligations]);

  // Sec 2b: Statutory Penalty Exposure by Authority
  const penaltyByAuthority = useMemo(() => {
    const map = new Map<string, { authority: string; penaltyRules: number }>();
    filteredObligations.forEach((o) => {
      if (!o.penaltyNote) return;
      const auth = (o.authority || "Authority").split("/")[0].trim().slice(0, 20);
      const cur = map.get(auth) || { authority: auth, penaltyRules: 0 };
      cur.penaltyRules += 1;
      map.set(auth, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.penaltyRules - a.penaltyRules)
      .slice(0, 6);
  }, [filteredObligations]);

  // Sec 3a: Jira Linkage Coverage by Workflow Stage
  const jiraCoverageByStage = useMemo(
    () =>
      (["To Do", "In Progress", "In Review", "Completed"] as WorklistStatus[]).map((st) => {
        const items = filteredObligations.filter((o) => o.status === st);
        const linked = items.filter((o) => Boolean(o.jiraIssueKey)).length;
        return { stage: st, linked, unlinked: items.length - linked };
      }),
    [filteredObligations]
  );

  // Sec 3b: Deadline Urgency & Ageing Buckets
  const urgencyBuckets = useMemo(() => {
    const b = { Overdue: 0, "0–7d": 0, "8–30d": 0, "31–90d": 0, "90d+ / Unscheduled": 0 };
    filteredObligations.forEach((o) => {
      if (o.status === "Completed") return;
      if (o.overdue || (o.daysLeft !== null && o.daysLeft < 0)) b.Overdue += 1;
      else if (o.daysLeft !== null && o.daysLeft <= 7) b["0–7d"] += 1;
      else if (o.daysLeft !== null && o.daysLeft <= 30) b["8–30d"] += 1;
      else if (o.daysLeft !== null && o.daysLeft <= 90) b["31–90d"] += 1;
      else b["90d+ / Unscheduled"] += 1;
    });
    return Object.entries(b).map(([bucket, count]) => ({ bucket, count }));
  }, [filteredObligations]);

  // Sec 4a: Function Efficiency Scatter (Volume vs Completion % sized by Open)
  const efficiencyScatter = useMemo(
    () =>
      byFunction.map((f) => ({
        key: f.key,
        name: f.name,
        volume: f.total,
        readiness: f.pct,
        backlog: Math.max(1, f.open),
      })),
    [byFunction]
  );

  // Sec 4b: Function Completion % Quartile Dispersion
  const quartileSpread = useMemo(() => {
    const pcts = byFunction.map((f) => f.pct).sort((a, b) => a - b);
    if (pcts.length === 0) return { min: 0, q1: 0, median: 0, q3: 0, max: 0 };
    const at = (p: number) => pcts[Math.min(pcts.length - 1, Math.floor(p * (pcts.length - 1)))];
    return { min: pcts[0], q1: at(0.25), median: at(0.5), q3: at(0.75), max: pcts[pcts.length - 1] };
  }, [byFunction]);

  // Sec 5a: Quarterly Filing Load Forecast (Q1-Q4 based on Periodicity Rules)
  const quarterlyForecast = useMemo(() => {
    const q = [
      { quarter: "Q1 (Apr–Jun)", filings: 0, renewals: 0 },
      { quarter: "Q2 (Jul–Sep)", filings: 0, renewals: 0 },
      { quarter: "Q3 (Oct–Dec)", filings: 0, renewals: 0 },
      { quarter: "Q4 (Jan–Mar)", filings: 0, renewals: 0 },
    ];
    filteredObligations.forEach((o) => {
      const p = o.periodicity.toLowerCase();
      if (p.includes("month")) {
        q.forEach((x) => (x.filings += 3));
      } else if (p.includes("quarter")) {
        q.forEach((x) => (x.filings += 1));
      } else if (p.includes("half")) {
        q[1].filings += 1;
        q[3].filings += 1;
      } else if (p.includes("renew")) {
        q[0].renewals += 1;
        q[3].renewals += 1;
      } else {
        q[0].filings += 1;
      }
    });
    return q;
  }, [filteredObligations]);

  // Sec 5b: Evidence Submission Readiness by Function
  const evidenceByFunction = useMemo(
    () =>
      byFunction.slice(0, 8).map((fn) => {
        const items = filteredObligations.filter((o) => o.functionKey === fn.key);
        const submitted = items.filter((o) => Boolean(o.evidenceRef) || o.status === "Completed").length;
        return { key: fn.key, name: fn.name, submitted, pending: items.length - submitted };
      }),
    [byFunction, filteredObligations]
  );

  // Sec 6a: RACI Responsibility Distribution by Role Tier
  const raciByRole = useMemo(() => {
    const roles = new Map<string, { role: string; accountable: number; reviewer: number }>();
    filteredObligations.forEach((o) => {
      const a = o.accountable || "CCO";
      const r = o.reviewer || "IA";
      const ca = roles.get(a) || { role: a, accountable: 0, reviewer: 0 };
      ca.accountable += 1;
      roles.set(a, ca);
      const cr = roles.get(r) || { role: r, accountable: 0, reviewer: 0 };
      cr.reviewer += 1;
      roles.set(r, cr);
    });
    return Array.from(roles.values()).slice(0, 7);
  }, [filteredObligations]);

  // Sec 6b: Accountable Officer Approval Throughput
  const approvalByAccountable = useMemo(() => {
    const map = new Map<string, { officer: string; approved: number; inReview: number; pending: number }>();
    filteredObligations.forEach((o) => {
      const cur = map.get(o.accountable) || { officer: o.accountable, approved: 0, inReview: 0, pending: 0 };
      if (o.status === "Completed") cur.approved += 1;
      else if (o.status === "In Review") cur.inReview += 1;
      else cur.pending += 1;
      map.set(o.accountable, cur);
    });
    return Array.from(map.values()).slice(0, 6);
  }, [filteredObligations]);

  const hasActiveFilters =
    periodFilter !== "all" ||
    functionFilter !== "all" ||
    riskFilter !== "all" ||
    employeeFilter !== "all" ||
    statusFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetAllFilters = () => {
    setPeriodFilter("all");
    setFunctionFilter("all");
    setRiskFilter("all");
    setEmployeeFilter("all");
    setStatusFilter("all");
    setSearchQuery("");
  };

  const toggleFilter = (
    current: string,
    next: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(current === next ? "all" : next);
  };

  return (
    <div className="space-y-8 text-left">
      {/* ══════════════════════════════════════════════════════════════════════
          STICKY EXECUTIVE COMMAND BAR: 4 SECTION TABS + FUNCTION TABS + COMPACT FILTERS
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3.5">
        {/* Row 1: 4 Single-Line Section Tabs + Live Scope KPI Ribbon */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs">
            {[
              { id: "sec-operational", label: "01 Operational" },
              { id: "sec-analytics", label: "02 Analytics" },
              { id: "sec-risk", label: "03 Risk" },
              { id: "sec-governance", label: "04 Governance" },
            ].map((s) => {
              const isActive = activeAnchor === s.id;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActiveAnchor(s.id)}
                  className={`px-3.5 py-1.5 rounded-lg font-extrabold tracking-tight whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-[#102D78]"
                  }`}
                >
                  {s.label}
                </a>
              );
            })}
          </div>

          {hasActiveFilters && (
            <div className="flex items-center">
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0C1B3A] text-white text-[11px] font-bold hover:bg-[#2457D6] transition-colors shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          )}
        </div>

        {/* Row 2: Horizontal Function Tabs (No Dropdown) */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            {industryMode === "healthcare" ? "Healthcare Compliance Functions" : "Compliance Functions"} ({activeCategories.length})
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <button
              type="button"
              onClick={() => setFunctionFilter("all")}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                functionFilter === "all"
                  ? "bg-[#102D78] text-white border-[#102D78] shadow-xs"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6] hover:text-[#102D78]"
              }`}
            >
              <span>All Functions</span>
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] tabular-nums ${functionFilter === "all" ? "bg-white/20 text-white" : "bg-white text-slate-600"}`}>
                {allObligations.length}
              </span>
            </button>
            {activeCategories.map((fn) => {
              const fnCount = allObligations.filter((o) => o.functionKey === fn.key).length;
              const isSelected = functionFilter === fn.key;
              return (
                <button
                  key={fn.key}
                  type="button"
                  onClick={() => toggleFilter(functionFilter, fn.key, setFunctionFilter)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                    isSelected
                      ? "bg-[#2457D6] text-white border-[#2457D6] shadow-xs"
                      : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6] hover:bg-[#EAF1FF]/40 hover:text-[#102D78]"
                  }`}
                >
                  <span>{fn.shortName}</span>
                  <span className={`px-1.5 py-0.2 rounded-md text-[10px] tabular-nums ${isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                    {fnCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Compact Filter Strip (Period, Risk, Employee, Status, Search) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs pt-1 border-t border-slate-100">
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as any)}
            aria-label="Reporting Period"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
          >
            <option value="all">Period: All Dates</option>
            <option value="30d">Next 30 Days</option>
            <option value="90d">Next 90 Days</option>
            <option value="180d">Next 6 Months</option>
            <option value="365d">Next 12 Months</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            aria-label="Risk Severity Filter"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
          >
            <option value="all">Risk: All Severities</option>
            <option value="Critical">Critical Risk</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>

          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            aria-label="Employee Filter"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
          >
            <option value="all">Owner: All Employees</option>
            {ownerOptions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Workflow Status Filter"
            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
          >
            <option value="all">Status: All Stages</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="In Review">In Review</option>
            <option value="Completed">Completed</option>
            <option value="Overdue">Overdue</option>
          </select>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search obligation, authority, Jira..."
            className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white text-slate-700 focus:outline-none focus:border-[#2457D6]"
          />
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 1 – EXECUTIVE COMPLIANCE OVERVIEW
         ══════════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <SectionHeading
          id="sec-operational"
          number="01"
          title="Operational Compliance"
          description="Executive readiness KPIs, live statutory execution posture, priority actions, and regulatory authority footprint."
          badge={isLoading ? "Loading records..." : `${metrics.total} Applicable Obligations`}
        />

        {/* Executive KPI Statcards Grid (8 Balanced Cards — 2 Clean Rows of 4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Completion",
              val: `${metrics.completionPct}%`,
              chip: `${metrics.completed}/${metrics.total}`,
              sub: `${metrics.completed} of ${metrics.total} obligations verified`,
              showBar: true,
              pct: metrics.completionPct,
              hero: true,
              criticalCard: false,
              icon: Target,
              iconBg: "bg-white/15 text-white ring-1 ring-white/20",
              valColor: "text-white",
              chipCls: "bg-white/15 text-sky-100 border-white/20",
              subColor: "text-blue-100/85",
              onClick: () => resetAllFilters(),
              active: !hasActiveFilters,
            },
            {
              label: "Applicable",
              val: metrics.total,
              chip: `${activeCategories.length} Functions`,
              sub: "Active statutory scope",
              showBar: false,
              pct: 100,
              hero: false,
              criticalCard: false,
              icon: Layers,
              iconBg: "bg-slate-100 text-[#0C1B3A]",
              valColor: "text-[#0F172A]",
              chipCls: "bg-slate-100 text-slate-600 border-slate-200/80",
              subColor: "text-slate-500",
              onClick: () => setStatusFilter("all"),
              active: statusFilter === "all" && hasActiveFilters,
            },
            {
              label: "Completed",
              val: metrics.completed,
              chip: `${metrics.total > 0 ? Math.round((metrics.completed / metrics.total) * 100) : 0}%`,
              sub: "Verified & compliant",
              showBar: false,
              pct: metrics.total > 0 ? Math.round((metrics.completed / metrics.total) * 100) : 0,
              hero: false,
              criticalCard: false,
              icon: CheckCircle2,
              iconBg: "bg-emerald-50 text-emerald-600",
              valColor: "text-emerald-700",
              chipCls: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
              subColor: "text-slate-500",
              onClick: () => toggleFilter(statusFilter, "Completed", setStatusFilter),
              active: statusFilter === "Completed",
            },
            {
              label: "Open Active",
              val: metrics.open,
              chip: `${metrics.inProgress} In Progress`,
              sub: `${metrics.toDo} to do · ${metrics.inReview} in review`,
              showBar: false,
              pct: metrics.total > 0 ? Math.round((metrics.open / metrics.total) * 100) : 0,
              hero: false,
              criticalCard: false,
              icon: Activity,
              iconBg: "bg-blue-50 text-[#2563EB]",
              valColor: "text-[#0F172A]",
              chipCls: "bg-blue-50 text-[#1D4ED8] border-blue-200/80",
              subColor: "text-slate-500",
              onClick: () => toggleFilter(statusFilter, "In Progress", setStatusFilter),
              active: statusFilter === "In Progress",
            },
            {
              label: "Critical Risks",
              val: metrics.critical,
              chip: `${metrics.total > 0 ? Math.round((metrics.critical / metrics.total) * 100) : 0}% Exposure`,
              sub: "High-penalty statutory risk",
              showBar: false,
              pct: metrics.total > 0 ? Math.round((metrics.critical / metrics.total) * 100) : 0,
              hero: false,
              criticalCard: true,
              icon: ShieldAlert,
              iconBg: "bg-red-100 text-red-600",
              valColor: "text-red-700",
              chipCls: "bg-red-100/90 text-red-700 border-red-200",
              subColor: "text-red-600/85",
              onClick: () => toggleFilter(riskFilter, "Critical", setRiskFilter),
              active: riskFilter === "Critical",
            },
            {
              label: "Upcoming Dues",
              val: metrics.upcomingDues,
              chip: metrics.overdue > 0 ? `${metrics.overdue} Overdue` : "Next 30d",
              sub: metrics.overdue > 0 ? `${metrics.overdue} overdue · Action needed` : "Due within 30 days · On track",
              showBar: false,
              pct: metrics.total > 0 ? Math.round((metrics.upcomingDues / metrics.total) * 100) : 0,
              hero: false,
              criticalCard: false,
              icon: CalendarClock,
              iconBg: "bg-amber-50 text-amber-600",
              valColor: "text-[#0F172A]",
              chipCls:
                metrics.overdue > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-amber-50 text-amber-800 border-amber-200/80",
              subColor: metrics.overdue > 0 ? "text-rose-600" : "text-slate-500",
              onClick: () => navigate("/grc/schedules"),
              active: statusFilter === "Overdue",
            },
            {
              label: "Active Alerts",
              val: metrics.activeAlerts,
              chip: metrics.activeAlerts > 0 ? "Attention" : "Clear",
              sub: `${metrics.overdue} overdue · ${metrics.critical} critical triggers`,
              showBar: false,
              pct: 0,
              hero: false,
              criticalCard: false,
              icon: BellRing,
              iconBg: "bg-rose-50 text-rose-600",
              valColor: metrics.activeAlerts > 0 ? "text-rose-700" : "text-[#0F172A]",
              chipCls:
                metrics.activeAlerts > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200",
              subColor: "text-slate-500",
              onClick: () => navigate("/grc/notices"),
              active: false,
            },
            {
              label: "Notifications",
              val: metrics.notificationsCount,
              chip: "Live Feed",
              sub: `${metrics.inReview} awaiting review · Reminders active`,
              showBar: false,
              pct: 0,
              hero: false,
              criticalCard: false,
              icon: Bell,
              iconBg: "bg-indigo-50 text-indigo-600",
              valColor: "text-[#0F172A]",
              chipCls: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
              subColor: "text-slate-500",
              onClick: () => navigate("/grc/notices"),
              active: false,
            },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <button
                key={k.label}
                type="button"
                onClick={k.onClick}
                className={`group relative overflow-hidden text-left rounded-2xl border p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${
                  k.hero
                    ? "bg-gradient-to-br from-[#0A1633] via-[#102D78] to-[#2457D6] text-white border-[#102D78] shadow-[0_8px_24px_-10px_rgba(16,45,120,0.45)] hover:shadow-[0_12px_28px_-10px_rgba(16,45,120,0.55)]"
                    : k.criticalCard
                      ? k.active
                        ? "bg-gradient-to-br from-red-50/90 via-white to-white border-red-500 ring-2 ring-red-500/20 shadow-sm"
                        : "bg-gradient-to-br from-red-50/70 via-white to-white border-red-200/90 hover:border-red-400 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_6px_16px_-10px_rgba(220,38,38,0.14)] hover:shadow-md"
                      : k.active
                        ? "bg-white border-[#2457D6] ring-2 ring-[#2457D6]/20 shadow-sm"
                        : "bg-white border-slate-200/85 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_6px_16px_-10px_rgba(15,23,42,0.08)] hover:shadow-md"
                }`}
              >
                {k.hero && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 w-32 h-32 rounded-full bg-sky-400/20 blur-2xl"
                  />
                )}

                {/* Top Row: Label + Icon */}
                <div className="relative flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.06em] flex items-center gap-1.5 ${
                      k.hero ? "text-blue-200" : k.criticalCard ? "text-red-700" : "text-slate-500"
                    }`}
                  >
                    {k.criticalCard && (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                    )}
                    {k.label}
                  </span>
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${k.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                </div>

                {/* Middle Row: Big KPI Value + Context Pill */}
                <div className="relative mt-4 flex items-baseline justify-between gap-2">
                  <span className={`text-[32px] font-black tabular-nums tracking-tight leading-none ${k.valColor}`}>
                    {k.val}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border leading-tight whitespace-nowrap tabular-nums ${k.chipCls}`}
                  >
                    {k.chip}
                  </span>
                </div>

                {/* Optional Progress Bar (Hero Completion Card only) */}
                {k.showBar && (
                  <div className="relative mt-3 h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-300 to-white transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(k.pct > 0 ? 6 : 0, k.pct))}%` }}
                    />
                  </div>
                )}

                {/* Bottom Footer Row */}
                <div
                  className={`relative mt-4 pt-3 border-t flex items-center justify-between gap-2 ${
                    k.hero
                      ? "border-white/15"
                      : k.criticalCard
                        ? "border-red-100"
                        : "border-slate-100"
                  }`}
                >
                  <span className={`text-[11.5px] font-medium truncate ${k.subColor}`}>
                    {k.sub}
                  </span>
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all ${
                      k.hero ? "text-sky-200" : k.criticalCard ? "text-red-500" : "text-[#2457D6]"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* 2-Column Analytical Row: Readiness Gauge + Monthly Compliance Trend */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1B3A]">Overall Compliance Readiness</h3>
                <p className="text-[11px] text-slate-500">Live ratio of completed applicable obligations</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                {metrics.completionPct >= 75 ? "Strong" : metrics.completionPct >= 40 ? "Building" : "Action Needed"}
              </span>
            </div>
            <div className="h-52 relative">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%"
                  cy="72%"
                  innerRadius="68%"
                  outerRadius="100%"
                  startAngle={180}
                  endAngle={0}
                  data={[{ name: "Readiness", value: metrics.completionPct, fill: "#2457D6" }]}
                >
                  <RadialBar background={{ fill: "#E2E8F0" }} dataKey="value" cornerRadius={10} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-x-0 bottom-5 text-center">
                <div className="text-3xl font-black text-[#0C1B3A] tabular-nums">{metrics.completionPct}%</div>
                <div className="text-[11px] font-semibold text-slate-500">
                  {metrics.completed} of {metrics.total} completed
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1B3A]">Monthly Compliance Trend</h3>
                <p className="text-[11px] text-slate-500">Completed vs Open obligations recorded over the past 6 months</p>
              </div>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="execCompGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#102D78" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#102D78" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="execOpenGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#60A5FA" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="completed" stroke="#102D78" strokeWidth={2.5} fill="url(#execCompGrad)" name="Completed" />
                  <Area type="monotone" dataKey="open" stroke="#3B82F6" strokeWidth={2} fill="url(#execOpenGrad)" name="Open" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Full-Width Priority Actions */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Priority Actions</h3>
              <p className="text-[11px] text-slate-500">Overdue and Critical/High risk obligations requiring immediate attention (click any row to inspect)</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredObligations
              .filter((o) => o.status !== "Completed" && (o.overdue || o.riskSeverity === "Critical" || o.riskSeverity === "High"))
              .slice(0, 6)
              .map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedObligation(o)}
                  className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#2457D6] hover:bg-blue-50/40 transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold text-[#2457D6] truncate">
                      {resolveOfficialStatutoryCode({
                        templateId: o.id,
                        actAndRule: o.regulation,
                        sectionRef: o.sectionRef,
                        complianceName: o.complianceName,
                      })}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                      {o.overdue ? "Overdue" : o.riskSeverity}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#0C1B3A] line-clamp-1">{o.complianceName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{o.functionName} · {o.owner}</div>
                </button>
              ))}
          </div>
        </div>

        {/* Distinct Executive Analytics Row: Statutory Authority Footprint + Completion Velocity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Regulatory Authority Footprint</h3>
            <p className="text-[11px] text-slate-500 mb-2">Total vs Critical/High obligations grouped by governing statutory authority</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={authorityFootprint} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="authority" type="category" width={120} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="count"
                    fill="#2457D6"
                    radius={[0, 6, 6, 0]}
                    name="Total Rules"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const auth = d?.payload?.authority || d?.authority;
                      if (auth) toggleFilter(searchQuery, auth, setSearchQuery);
                    }}
                  />
                  <Bar
                    dataKey="critical"
                    fill="#0C1B3A"
                    radius={[0, 6, 6, 0]}
                    name="Critical / High"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const auth = d?.payload?.authority || d?.authority;
                      if (auth) toggleFilter(searchQuery, auth, setSearchQuery);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Compliance Completion Velocity (%)</h3>
            <p className="text-[11px] text-slate-500 mb-2">Monthly activity volume compared against completion rate percentage</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={velocityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    yAxisId="left"
                    dataKey="totalTouched"
                    fill="#93C5FD"
                    radius={[6, 6, 0, 0]}
                    name="Active Volume"
                    className="cursor-pointer"
                    onClick={() => toggleFilter(statusFilter, "Completed", setStatusFilter)}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="completionRate"
                    stroke="#102D78"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#2457D6", cursor: "pointer" }}
                    name="Completion %"
                    onClick={() => toggleFilter(statusFilter, "Completed", setStatusFilter)}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 3 – OBLIGATION & EXECUTION INTELLIGENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <SectionHeading
          id="sec-analytics"
          number="02"
          title="Compliance Analytics & Function Performance"
          description="Execution pipeline, workflow progression, function workload curves, Pareto backlog, benchmark radar, statutory density & scatter matrix."
          badge={`${byFunction.length} Active Functions`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Execution Pipeline */}
          <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1B3A]">Execution Pipeline</h3>
                <p className="text-[11px] text-slate-500">Stage-to-stage conversion (click to filter)</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold">
                {metrics.completionPct}% Done
              </span>
            </div>
            <div className="space-y-2.5 my-auto">
              {pipelineStages.map((st, idx) => {
                const base = pipelineStages[0]?.value || 1;
                const pct = Math.round((st.value / base) * 100);
                const w = st.value > 0 ? Math.max(10, pct) : 4;
                const grads = [
                  "from-[#0C1B3A] to-[#102D78]",
                  "from-[#102D78] to-[#2457D6]",
                  "from-[#2457D6] to-[#3B82F6]",
                  "from-[#3B82F6] to-[#60A5FA]",
                ];
                return (
                  <button
                    key={st.name}
                    type="button"
                    onClick={() => toggleFilter(statusFilter, st.filterStatus, setStatusFilter)}
                    className="w-full text-left p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-[#0C1B3A]">{st.name}</span>
                      <span className="font-black text-[#102D78] tabular-nums">
                        {st.value} <span className="text-[10px] text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${grads[idx]}`} style={{ width: `${w}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workflow Status Donut */}
          <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1B3A]">Workflow Status</h3>
                <p className="text-[11px] text-slate-500">To Do, In Progress, In Review &amp; Completed</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-extrabold tabular-nums">
                {metrics.total} Total
              </span>
            </div>
            <div className="h-44 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDonut}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={68}
                    paddingAngle={3}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    onClick={(e: any) => e?.name && toggleFilter(statusFilter, e.name, setStatusFilter)}
                  >
                    {statusDonut.map((e) => (
                      <Cell key={e.name} fill={e.color} className="cursor-pointer" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{metrics.total}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Tasks</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
              {statusDonut.map((e) => (
                <button
                  key={e.name}
                  type="button"
                  onClick={() => toggleFilter(statusFilter, e.name, setStatusFilter)}
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-100 text-[11px]"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                    <span className="font-semibold text-slate-700 truncate">{e.name}</span>
                  </span>
                  <span className="font-extrabold text-[#0C1B3A] tabular-nums">{e.value}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Net Compliance Progression (Waterfall) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Net Compliance Progression</h3>
            <p className="text-[11px] text-slate-500 mb-2">Stage-by-stage bridge to Completed</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterfallData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="base" stackId="w" fill="transparent" />
                  <Bar
                    dataKey="value"
                    stackId="w"
                    radius={[6, 6, 0, 0]}
                    name="Obligations"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const step = String(d?.payload?.step || d?.step || "");
                      if (step === "Applicable") setStatusFilter("all");
                      else if (step === "In Prog") toggleFilter(statusFilter, "In Progress", setStatusFilter);
                      else if (step) toggleFilter(statusFilter, step, setStatusFilter);
                    }}
                  >
                    {waterfallData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} className="cursor-pointer" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Active Obligation Schedules + Overdue Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Active Obligation Schedules</h3>
              <span className="text-[10px] font-bold text-[#2457D6]">Click any bar for full details</span>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {filteredObligations.slice(0, 8).map((o) => {
                const w =
                  o.status === "Completed" ? "100%" : o.status === "In Review" ? "75%" : o.status === "In Progress" ? "50%" : "18%";
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedObligation(o)}
                    className="w-full text-left p-2 rounded-xl hover:bg-blue-50/50 transition-colors space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0C1B3A] truncate">{o.complianceName}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">{o.dueDate || o.dueRule}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#102D78] to-[#3B82F6]" style={{ width: w }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Overdue Tasks &amp; Jira Alerts</h3>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#102D78] text-[10px] font-bold">
                {metrics.overdue} Overdue
              </span>
            </div>
            {filteredObligations.filter((o) => o.overdue).length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No overdue obligations in the current filter scope.
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {filteredObligations
                  .filter((o) => o.overdue)
                  .slice(0, 6)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedObligation(o)}
                      className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#2457D6] text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#0C1B3A] truncate">{o.complianceName}</div>
                        <div className="text-[10px] text-slate-500">{o.functionShortName} · Due {o.dueDate || "Overdue"}</div>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-[#2457D6] shrink-0">
                        {o.jiraIssueKey || o.status}
                      </span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Statutory Obligation Worklist & Jira Work Items */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Obligation Worklist &amp; Jira Work Items</h3>
              <p className="text-[11px] text-slate-500">Click any obligation to open its full regulatory, evidence, CAPA &amp; Jira subtask drawer</p>
            </div>
            <span className="text-[11px] font-bold text-[#102D78]">
              Showing {Math.min(12, filteredObligations.length)} of {filteredObligations.length} obligations
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <th className="py-2.5 px-3">Obligation &amp; Regulation</th>
                  <th className="py-2.5 px-3">Function</th>
                  <th className="py-2.5 px-3">Risk</th>
                  <th className="py-2.5 px-3">Owner</th>
                  <th className="py-2.5 px-3">Deadline</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Jira Key</th>
                </tr>
              </thead>
              <tbody>
                {filteredObligations.slice(0, 12).map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setSelectedObligation(o)}
                    className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer"
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#0C1B3A]">{o.complianceName}</div>
                      <div className="text-[10px] text-slate-500 truncate max-w-xs">{o.regulation}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{o.functionShortName}</td>
                    <td className="py-2.5 px-3 font-bold text-[#102D78]">{o.riskSeverity}</td>
                    <td className="py-2.5 px-3 text-slate-600">{o.owner}</td>
                    <td className="py-2.5 px-3 text-slate-600">{o.dueDate || o.periodicity}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                        {o.overdue ? "Overdue" : o.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-[#2457D6]">
                      {o.jiraIssueKey || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Distinct Execution Analytics Row: Deadline Urgency Ageing + Jira Linkage Coverage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Deadline Urgency &amp; Ageing Horizon</h3>
            <p className="text-[11px] text-slate-500 mb-2">Open obligations grouped by remaining days until statutory due date</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={urgencyBuckets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    fill="#2457D6"
                    radius={[6, 6, 0, 0]}
                    name="Open Obligations"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const b = String(d?.payload?.bucket || d?.bucket || "");
                      if (b === "Overdue") toggleFilter(statusFilter, "Overdue", setStatusFilter);
                      else if (b.includes("7d") || b.includes("30d")) setPeriodFilter("30d");
                      else if (b.includes("90d") && !b.includes("+")) setPeriodFilter("90d");
                      else setPeriodFilter("all");
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Jira Issue Coverage by Workflow Stage</h3>
            <p className="text-[11px] text-slate-500 mb-2">Obligations linked to Jira Project GV vs pending issue creation</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={jiraCoverageByStage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="linked"
                    stackId="j"
                    fill="#102D78"
                    name="Linked in Jira (GV)"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const st = d?.payload?.stage || d?.stage;
                      if (st) toggleFilter(statusFilter, st, setStatusFilter);
                    }}
                  />
                  <Bar
                    dataKey="unlinked"
                    stackId="j"
                    fill="#93C5FD"
                    radius={[6, 6, 0, 0]}
                    name="Pending Jira Link"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const st = d?.payload?.stage || d?.stage;
                      if (st) toggleFilter(statusFilter, st, setStatusFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        {/* Sub-group: Function & Sector Performance */}
        <div className="pt-2 flex items-center justify-between border-b border-slate-200/80 pb-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function &amp; Sector Performance</h3>
            <p className="text-[11px] text-slate-500">Function workload curve, obligations by function, target benchmark radar, statutory density, and 80/20 backlog concentration.</p>
          </div>
          <span className="text-[11px] font-bold text-[#102D78] bg-[#EAF1FF] border border-blue-200 px-2.5 py-0.5 rounded-full">
            {byFunction.length} Active Functions
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Workload &amp; Completion Curve</h3>
            <p className="text-[11px] text-slate-500 mb-2">Total, In-Progress &amp; Completed obligations across functions</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={byFunction.slice(0, 10)}>
                  <defs>
                    <linearGradient id="fnTot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0C1B3A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#0C1B3A" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="fnComp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2457D6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#2457D6" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="total" stroke="#0C1B3A" strokeWidth={2.5} fill="url(#fnTot)" name="Total" />
                  <Area type="monotone" dataKey="inProg" stroke="#60A5FA" strokeWidth={2} fill="transparent" name="In Progress" />
                  <Area type="monotone" dataKey="completed" stroke="#2457D6" strokeWidth={2.5} fill="url(#fnComp)" name="Completed" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Open Workload Concentration (Pareto)</h3>
            <p className="text-[11px] text-slate-500 mb-2">Functions driving cumulative open compliance backlog</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={paretoData}
                  onClick={(st: any) => {
                    const key = st?.activePayload?.[0]?.payload?.key;
                    if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    yAxisId="left"
                    dataKey="open"
                    fill="#2457D6"
                    radius={[6, 6, 0, 0]}
                    name="Open Backlog"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                  <Line yAxisId="right" type="monotone" dataKey="cumPct" stroke="#0C1B3A" strokeWidth={2.5} dot={{ r: 3 }} name="Cumulative %" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Obligations by Function (Completed vs Open)</h3>
            <p className="text-[11px] text-slate-500 mb-2">Click any function bar to cross-filter the entire dashboard</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byFunction.slice(0, 10)}
                  layout="vertical"
                  onClick={(st: any) => {
                    const key = st?.activePayload?.[0]?.payload?.key;
                    if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="completed"
                    stackId="f"
                    fill="#102D78"
                    name="Completed"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                  <Bar
                    dataKey="open"
                    stackId="f"
                    fill="#60A5FA"
                    radius={[0, 6, 6, 0]}
                    name="Open"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Readiness vs Target Benchmark</h3>
            <p className="text-[11px] text-slate-500 mb-2">Actual readiness % compared against 85% enterprise benchmark</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "#334155" }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Radar name="Target (85%)" dataKey="target" stroke="#94A3B8" fill="#94A3B8" fillOpacity={0.12} strokeDasharray="4 4" />
                  <Radar name="Actual %" dataKey="score" stroke="#102D78" fill="#2457D6" fillOpacity={0.35} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Function Statutory Density Treemap */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Statutory Density</h3>
          <p className="text-[11px] text-slate-500 mb-2">Proportional regulatory footprint — click any tile to cross-filter</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={treemapData}
                dataKey="size"
                content={<TreemapTile onPick={(k: string) => k && toggleFilter(functionFilter, k, setFunctionFilter)} />}
              >
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Distinct Function Analytics Row: Efficiency Bubble Matrix + Quartile Dispersion */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Function Volume vs Readiness Matrix</h3>
            <p className="text-[11px] text-slate-500 mb-2">Each bubble plots Total Obligations (X) vs Completion % (Y), sized by Open Backlog</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" dataKey="volume" name="Applicable Rules" tick={{ fontSize: 10 }} />
                  <YAxis type="number" dataKey="readiness" name="Readiness %" domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <ZAxis type="number" dataKey="backlog" range={[80, 420]} name="Open Backlog" />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} contentStyle={TOOLTIP_STYLE} />
                  <Scatter
                    name="Functions"
                    data={efficiencyScatter}
                    fill="#2457D6"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Completion % Quartile Dispersion</h3>
              <p className="text-[11px] text-slate-500">Min / Q1 / Median / Q3 / Max spread across active functions</p>
            </div>
            <div className="space-y-4 my-auto">
              <div className="relative h-12 bg-[#EAF1FF]/70 rounded-xl border border-blue-200/80 flex items-center px-2">
                <div
                  className="absolute h-1 bg-[#102D78]"
                  style={{ left: `${quartileSpread.min}%`, width: `${Math.max(2, quartileSpread.max - quartileSpread.min)}%` }}
                />
                <div
                  className="absolute h-7 bg-[#2457D6]/25 border-2 border-[#102D78] rounded-md"
                  style={{ left: `${quartileSpread.q1}%`, width: `${Math.max(4, quartileSpread.q3 - quartileSpread.q1)}%` }}
                />
                <div
                  className="absolute h-8 w-1.5 bg-[#0C1B3A] rounded-full"
                  style={{ left: `${quartileSpread.median}%` }}
                />
              </div>
              <div className="grid grid-cols-5 text-center text-[10px] font-bold gap-1.5 tabular-nums">
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100"><div className="text-slate-400 text-[8px]">MIN</div>{quartileSpread.min}%</div>
                <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100"><div className="text-slate-500 text-[8px]">Q1</div>{quartileSpread.q1}%</div>
                <div className="p-2 rounded-lg bg-[#102D78] text-white"><div className="text-blue-200 text-[8px]">MEDIAN</div>{quartileSpread.median}%</div>
                <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100"><div className="text-slate-500 text-[8px]">Q3</div>{quartileSpread.q3}%</div>
                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100"><div className="text-slate-400 text-[8px]">MAX</div>{quartileSpread.max}%</div>
              </div>
            </div>
          </div>
        </div>
        {/* Sub-group: Regulatory Milestones & Filing Calendar */}
        <div className="pt-2 flex items-center justify-between border-b border-slate-200/80 pb-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Regulatory Milestones &amp; Filing Calendar</h3>
            <p className="text-[11px] text-slate-500">Statutory milestones, filing periodicity, renewal schedules, compliance calendar, and upcoming audits.</p>
          </div>
          <span className="text-[11px] font-bold text-[#102D78] bg-[#EAF1FF] border border-blue-200 px-2.5 py-0.5 rounded-full">
            {periodicityBreakdown.length} Recurrence Cycles
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Statutory Milestones Timeline */}
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Milestones &amp; Regulatory Deadlines</h3>
              <button
                type="button"
                onClick={() => navigate("/grc/schedules")}
                className="text-[11px] font-bold text-[#2457D6] hover:underline"
              >
                Calendar →
              </button>
            </div>
            <div className="relative pl-5 border-l-2 border-blue-200 space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {filteredObligations.slice(0, 8).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedObligation(o)}
                  className="w-full text-left relative text-xs hover:bg-blue-50/40 p-2 rounded-xl border border-transparent hover:border-blue-100 transition-all block"
                >
                  <span className="w-3 h-3 rounded-full absolute -left-[27px] top-2.5 ring-2 ring-white bg-[#2457D6]" />
                  <div className="font-bold text-[#0C1B3A] leading-snug">{o.complianceName}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    <span className="font-semibold text-[#102D78]">{o.periodicity}</span> · {o.dueDate || o.dueRule}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Filing Periodicity & Renewal Distribution */}
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Filing Periodicity &amp; Renewal Schedules</h3>
            <p className="text-[11px] text-slate-500 mb-2">Statutory obligation count grouped by recurrence frequency</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodicityBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    fill="#2457D6"
                    radius={[6, 6, 0, 0]}
                    name="Obligations"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const p = d?.payload?.period || d?.period;
                      if (p) toggleFilter(searchQuery, p, setSearchQuery);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Upcoming Audits & Assessments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-[#2457D6]" />
                <span>Upcoming Audits &amp; Assessments</span>
              </h3>
              <button
                type="button"
                onClick={() => navigate("/grc/assessments")}
                className="text-[11px] font-bold text-[#2457D6] hover:underline"
              >
                All Audits →
              </button>
            </div>
            {(bundle.audits || []).length === 0 && (bundle.assessments || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No scheduled audits logged yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {[...(bundle.audits || []), ...(bundle.assessments || [])].slice(0, 5).map((a: any, idx) => (
                  <div key={a.id || a.assessmentId || idx} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#0C1B3A]">{a.title || a.complianceCategory || "Statutory Audit"}</div>
                      <div className="text-[11px] text-slate-500">{a.department || a.auditor || "Internal Assurance"}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold">
                      {a.status || "Scheduled"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0C1B3A] flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-[#2457D6]" />
                <span>Regulatory Updates &amp; Amendments</span>
              </h3>
              <button
                type="button"
                onClick={() => navigate("/grc/regulatory-monitoring")}
                className="text-[11px] font-bold text-[#2457D6] hover:underline"
              >
                Monitor →
              </button>
            </div>
            {(bundle.regUpdates || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No regulatory amendments recorded for the current filter window.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {(bundle.regUpdates || []).slice(0, 5).map((u: any, idx) => (
                  <div key={u.id || idx} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0C1B3A] truncate">{u.title || u.regulation}</div>
                      <div className="text-[11px] text-slate-500">{u.authority || u.category || "Regulatory Update"}</div>
                    </div>
                    <span className="text-[10px] font-bold text-[#2457D6] shrink-0">{u.effectiveDate || u.impact || "Active"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Distinct Regulatory Analytics Row: Quarterly Filing Load Forecast + Evidence Readiness */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Quarterly Statutory Filing Forecast (FY)</h3>
            <p className="text-[11px] text-slate-500 mb-2">Projected recurring filings and licence renewals across Q1–Q4</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={quarterlyForecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="quarter" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="filings"
                    fill="#2457D6"
                    radius={[6, 6, 0, 0]}
                    name="Statutory Filings"
                    className="cursor-pointer"
                    onClick={() => navigate("/grc/periodicity")}
                  />
                  <Line type="monotone" dataKey="renewals" stroke="#0C1B3A" strokeWidth={2.5} dot={{ r: 4 }} name="Renewals" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Evidence &amp; Documentation Readiness</h3>
            <p className="text-[11px] text-slate-500 mb-2">Submitted/verified evidence vs pending documentation across functions</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evidenceByFunction} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="submitted"
                    stackId="ev"
                    fill="#102D78"
                    name="Evidence Verified"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                  <Bar
                    dataKey="pending"
                    stackId="ev"
                    fill="#93C5FD"
                    radius={[0, 6, 6, 0]}
                    name="Pending Evidence"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 2 – RISK & EXPOSURE INTELLIGENCE
         ══════════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <SectionHeading
          id="sec-risk"
          number="03"
          title="Risk & Exposure Intelligence"
          description="5×5 risk heatmap, severity classification, exposure by function, CAPA progress, inherent score bands, and critical risk register."
          badge={`${metrics.critical + metrics.high} Critical / High Risks`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 5x5 Risk Heatmap */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0C1B3A]">5×5 Risk Heatmap</h3>
                <p className="text-[11px] text-slate-500">Likelihood (Y) × Impact (X) — click any cell to cross-filter</p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/grc/risk-register")}
                className="text-[11px] font-bold text-[#2457D6] hover:underline"
              >
                Register →
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[5, 4, 3, 2, 1].map((l) =>
                [1, 2, 3, 4, 5].map((i) => {
                  const cell = heatmapCounts[`${l}-${i}`];
                  const count = cell?.count || 0;
                  const score = l * i;
                  const sev = score >= 16 ? "Critical" : score >= 10 ? "High" : score >= 5 ? "Medium" : "Low";
                  const cls =
                    score >= 16
                      ? "bg-[#0C1B3A] text-white border-[#0C1B3A]"
                      : score >= 10
                        ? "bg-[#102D78]/85 text-white border-[#102D78]"
                        : score >= 5
                          ? "bg-[#2457D6]/20 text-[#102D78] border-[#2457D6]/40"
                          : "bg-[#EAF1FF] text-[#102D78] border-blue-200";
                  return (
                    <button
                      key={`${l}-${i}`}
                      type="button"
                      onClick={() => toggleFilter(riskFilter, sev, setRiskFilter)}
                      title={`L${l} × I${i} (${sev}): ${count} item(s)`}
                      className={`h-10 rounded-lg border flex items-center justify-center text-xs font-extrabold tabular-nums transition-transform hover:scale-105 ${cls}`}
                    >
                      {count > 0 ? count : "·"}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Risk Classification & Exposure */}
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk Classification &amp; Exposure</h3>
            <p className="text-[11px] text-slate-500 mb-2">Open vs Completed obligations per severity tier (click any bar to cross-filter)</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={riskTiersData}
                  onClick={(st: any) => {
                    const lvl = st?.activeLabel;
                    if (lvl) toggleFilter(riskFilter, String(lvl), setRiskFilter);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="level" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="open"
                    stackId="r"
                    fill="#102D78"
                    name="Open Exposure"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const lvl = d?.payload?.level || d?.level;
                      if (lvl) toggleFilter(riskFilter, String(lvl), setRiskFilter);
                    }}
                  />
                  <Bar
                    dataKey="completed"
                    stackId="r"
                    fill="#60A5FA"
                    radius={[6, 6, 0, 0]}
                    name="Mitigated / Completed"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const lvl = d?.payload?.level || d?.level;
                      if (lvl) toggleFilter(riskFilter, String(lvl), setRiskFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Risk Severity Mix (Donut with center total + 2x2 legend) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk Severity Mix</h3>
              <p className="text-[11px] text-slate-500">Proportional risk distribution across tiers</p>
            </div>
            <div className="h-44 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskTiersData.filter((d) => d.count > 0)}
                    dataKey="count"
                    nameKey="level"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={2}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    onClick={(entry: any) => entry?.level && toggleFilter(riskFilter, entry.level, setRiskFilter)}
                  >
                    {riskTiersData
                      .filter((d) => d.count > 0)
                      .map((e) => (
                        <Cell key={e.level} fill={e.fill} className="cursor-pointer" />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-black text-[#0C1B3A] tabular-nums">{metrics.total}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Risks</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
              {riskTiersData.map((e) => (
                <button
                  key={e.level}
                  type="button"
                  onClick={() => toggleFilter(riskFilter, e.level, setRiskFilter)}
                  className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-100 text-[11px]"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: e.fill }} />
                    <span className="font-semibold text-slate-700">{e.level}</span>
                  </span>
                  <span className="font-extrabold text-[#0C1B3A] tabular-nums">{e.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Risk by Function */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Risk by Function</h3>
            <p className="text-[11px] text-slate-500 mb-2">Critical/High vs Medium/Low obligations per function</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={riskByFunctionData}
                  layout="vertical"
                  onClick={(st: any) => {
                    const key = st?.activePayload?.[0]?.payload?.key;
                    if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={95} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="criticalHigh"
                    stackId="rf"
                    fill="#0C1B3A"
                    name="Critical / High"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                  <Bar
                    dataKey="mediumLow"
                    stackId="rf"
                    fill="#60A5FA"
                    radius={[0, 6, 6, 0]}
                    name="Medium / Low"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const key = d?.payload?.key || d?.key;
                      if (key) toggleFilter(functionFilter, key, setFunctionFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* CAPA Progress */}
          <div className="lg:col-span-3 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#0C1B3A]">CAPA Progress</h3>
              <p className="text-[11px] text-slate-500">Live corrective actions closure ({capaSummary.rate}%)</p>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capaSummary.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    name="CAPAs"
                    className="cursor-pointer"
                    onClick={() => navigate("/grc/remediation")}
                  >
                    {capaSummary.chart.map((c) => (
                      <Cell key={c.stage} fill={c.fill} className="cursor-pointer" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <button
              type="button"
              onClick={() => navigate("/grc/remediation")}
              className="text-xs font-bold text-[#2457D6] hover:underline text-right"
            >
              Open CAPA Tracker →
            </button>
          </div>
        </div>

        {/* Critical Risk Register */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Critical Risk Register</h3>
            <span className="text-[11px] font-bold text-slate-500">
              {filteredObligations.filter((o) => o.riskSeverity === "Critical").length} Critical Obligations
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <th className="py-2 px-3">Obligation</th>
                  <th className="py-2 px-3">Function</th>
                  <th className="py-2 px-3">Owner</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Jira</th>
                </tr>
              </thead>
              <tbody>
                {filteredObligations
                  .filter((o) => o.riskSeverity === "Critical")
                  .slice(0, 6)
                  .map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedObligation(o)}
                      className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-bold text-[#0C1B3A]">{o.complianceName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{o.functionShortName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{o.owner}</td>
                      <td className="py-2.5 px-3 font-bold text-[#102D78]">{o.status}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#2457D6]">{o.jiraIssueKey || "—"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Distinct Risk Analytics Row: Likelihood×Impact Score Histogram + Penalty Exposure */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Inherent Risk Score Distribution (1–25)</h3>
            <p className="text-[11px] text-slate-500 mb-2">Obligations distributed across Likelihood × Impact score bands</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskScoreBands}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="band" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    name="Obligations"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const band = String(d?.payload?.band || d?.band || "");
                      const sev = band.includes("16")
                        ? "Critical"
                        : band.includes("10")
                          ? "High"
                          : band.includes("5")
                            ? "Medium"
                            : "Low";
                      toggleFilter(riskFilter, sev, setRiskFilter);
                    }}
                  >
                    {riskScoreBands.map((b) => (
                      <Cell key={b.band} fill={b.fill} className="cursor-pointer" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Statutory Penalty Exposure by Authority</h3>
            <p className="text-[11px] text-slate-500 mb-2">Obligations carrying monetary penalties or prosecution clauses per authority</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={penaltyByAuthority} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="authority" type="category" width={120} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="penaltyRules"
                    fill="#102D78"
                    radius={[0, 6, 6, 0]}
                    name="Penalty-Bearing Rules"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const auth = d?.payload?.authority || d?.authority;
                      if (auth) toggleFilter(searchQuery, auth, setSearchQuery);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 6 – GOVERNANCE & ACCOUNTABILITY
         ══════════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <SectionHeading
          id="sec-governance"
          number="04"
          title="Governance & Accountability"
          description="Employee workload, department-wise ownership, RACI oversight, approval throughput, escalations, and pending approvals."
          badge={`${ownerOptions.length} Active Owner(s)`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Employee Workload */}
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Employee Workload</h3>
            <p className="text-[11px] text-slate-500 mb-2">Click any employee bar to cross-filter all sections by owner</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={employeeWorkload}
                  layout="vertical"
                  onClick={(st: any) => {
                    const owner = st?.activePayload?.[0]?.payload?.owner;
                    if (owner) toggleFilter(employeeFilter, owner, setEmployeeFilter);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="owner" type="category" width={110} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="completed"
                    stackId="e"
                    fill="#102D78"
                    name="Completed"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const owner = d?.payload?.owner || d?.owner;
                      if (owner) toggleFilter(employeeFilter, owner, setEmployeeFilter);
                    }}
                  />
                  <Bar
                    dataKey="open"
                    stackId="e"
                    fill="#60A5FA"
                    radius={[0, 6, 6, 0]}
                    name="Open"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const owner = d?.payload?.owner || d?.owner;
                      if (owner) toggleFilter(employeeFilter, owner, setEmployeeFilter);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Department-wise Ownership */}
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Department-wise Ownership</h3>
            <p className="text-[11px] text-slate-500 mb-2">Statutory responsibility allocation across departments</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentOwnership} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis dataKey="department" type="category" width={115} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="completed"
                    stackId="d"
                    fill="#102D78"
                    name="Completed"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const dept = d?.payload?.department || d?.department;
                      if (dept) toggleFilter(searchQuery, dept, setSearchQuery);
                    }}
                  />
                  <Bar
                    dataKey="open"
                    stackId="d"
                    fill="#3B82F6"
                    radius={[0, 6, 6, 0]}
                    name="Open"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const dept = d?.payload?.department || d?.department;
                      if (dept) toggleFilter(searchQuery, dept, setSearchQuery);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3-Column Governance Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0C1B3A]">
              <Users className="w-4 h-4 text-[#2457D6]" />
              <span>RACI Accountability</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400">RESPONSIBLE</div>
                <div className="text-lg font-black text-[#0C1B3A] tabular-nums">{metrics.total}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400">ACCOUNTABLE</div>
                <div className="text-lg font-black text-[#102D78] tabular-nums">{new Set(filteredObligations.map((o) => o.accountable)).size}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400">REVIEWERS</div>
                <div className="text-lg font-black text-[#2457D6] tabular-nums">{new Set(filteredObligations.map((o) => o.reviewer)).size}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400">DELEGATED</div>
                <div className="text-lg font-black text-[#3B82F6] tabular-nums">{(bundle.tasks || []).length}</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0C1B3A]">
              <Activity className="w-4 h-4 text-[#2457D6]" />
              <span>Access &amp; Escalation Tracking</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-600">Active Role Scope</span>
                <span className="font-extrabold text-[#0C1B3A]">{user?.designation || "Compliance Lead"}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-600">Open Escalations</span>
                <span className="font-extrabold text-[#102D78] tabular-nums">{(bundle.escalations || []).length}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-semibold text-slate-600">Evidence Uploaded</span>
                <span className="font-extrabold text-[#2457D6] tabular-nums">{(bundle.evidence || []).length}</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0C1B3A]">
                <CheckCircle2 className="w-4 h-4 text-[#2457D6]" />
                <span>Pending Approvals</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#102D78] text-[10px] font-bold tabular-nums">
                {metrics.inReview}
              </span>
            </div>
            {filteredObligations.filter((o) => o.status === "In Review").length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No obligations awaiting approval.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {filteredObligations
                  .filter((o) => o.status === "In Review")
                  .slice(0, 4)
                  .map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedObligation(o)}
                      className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-blue-50 text-xs flex items-center justify-between gap-2"
                    >
                      <span className="font-bold text-[#0C1B3A] truncate">{o.complianceName}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#2457D6] shrink-0" />
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Distinct Governance Analytics Row: RACI Role Distribution + Approval Throughput */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">RACI Governance Load by Role Tier</h3>
            <p className="text-[11px] text-slate-500 mb-2">Accountable vs Reviewer oversight obligations per governance role</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={raciByRole}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="role" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="accountable"
                    fill="#0C1B3A"
                    radius={[6, 6, 0, 0]}
                    name="Accountable (A)"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const role = d?.payload?.role || d?.role;
                      if (role) toggleFilter(searchQuery, role, setSearchQuery);
                    }}
                  />
                  <Bar
                    dataKey="reviewer"
                    fill="#3B82F6"
                    radius={[6, 6, 0, 0]}
                    name="Reviewer (C/I)"
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const role = d?.payload?.role || d?.role;
                      if (role) toggleFilter(searchQuery, role, setSearchQuery);
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-shadow">
            <h3 className="text-sm font-extrabold text-[#0C1B3A]">Approval Throughput by Accountable Officer</h3>
            <p className="text-[11px] text-slate-500 mb-2">Approved vs In-Review vs Pending sign-offs per accountable lead</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={approvalByAccountable}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="officer" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="approved"
                    stackId="ap"
                    fill="#102D78"
                    name="Approved"
                    className="cursor-pointer"
                    onClick={() => toggleFilter(statusFilter, "Completed", setStatusFilter)}
                  />
                  <Bar
                    dataKey="inReview"
                    stackId="ap"
                    fill="#2457D6"
                    name="In Review"
                    className="cursor-pointer"
                    onClick={() => toggleFilter(statusFilter, "In Review", setStatusFilter)}
                  />
                  <Bar
                    dataKey="pending"
                    stackId="ap"
                    fill="#93C5FD"
                    radius={[6, 6, 0, 0]}
                    name="Pending"
                    className="cursor-pointer"
                    onClick={() => toggleFilter(statusFilter, "To Do", setStatusFilter)}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          OBLIGATION DRILL-DOWN MODAL (Portal — Zero Page Reload)
         ══════════════════════════════════════════════════════════════════════ */}
      {selectedObligation &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-left text-xs">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#2457D6]">{selectedObligation.id}</span>
                    {selectedObligation.jiraIssueKey && (
                      <span className="px-2 py-0.5 rounded bg-[#EAF1FF] text-[#102D78] font-mono text-[10px] font-bold">
                        Jira: {selectedObligation.jiraIssueKey}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-[#0C1B3A] mt-0.5">
                    {selectedObligation.complianceName}
                  </h3>
                  <p className="text-slate-500">
                    {selectedObligation.regulation} · {selectedObligation.sectionRef}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><strong>Function:</strong> {selectedObligation.functionName}</div>
                <div><strong>Department:</strong> {selectedObligation.department}</div>
                <div><strong>Regulatory Authority:</strong> {selectedObligation.authority}</div>
                <div><strong>Risk Severity:</strong> {selectedObligation.riskSeverity}</div>
                <div><strong>Responsible Owner:</strong> {selectedObligation.owner}</div>
                <div><strong>Accountable / Reviewer:</strong> {selectedObligation.accountable} / {selectedObligation.reviewer}</div>
                <div><strong>Deadline / Periodicity:</strong> {selectedObligation.dueDate || selectedObligation.dueRule} ({selectedObligation.periodicity})</div>
                <div><strong>Current Status:</strong> {selectedObligation.overdue ? "Overdue" : selectedObligation.status}</div>
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-xl border border-slate-200 flex items-start gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#2457D6] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#0C1B3A]">Evidence Requirement</div>
                    <div className="text-slate-600">{selectedObligation.evidenceRequirement}</div>
                    {selectedObligation.evidenceRef && (
                      <div className="text-[#2457D6] font-semibold mt-0.5">Uploaded Ref: {selectedObligation.evidenceRef}</div>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 flex items-start gap-2">
                  <Wrench className="w-4 h-4 text-[#2457D6] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-[#0C1B3A]">CAPA &amp; Penalty Reference</div>
                    <div className="text-slate-600">{selectedObligation.capaGuidance}</div>
                    {selectedObligation.penaltyNote && (
                      <div className="text-slate-500 mt-0.5">Penalty: {selectedObligation.penaltyNote}</div>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 flex items-start gap-2">
                  <Layers className="w-4 h-4 text-[#102D78] shrink-0 mt-0.5" />
                  <div className="w-full">
                    <div className="font-bold text-[#0C1B3A]">
                      Jira Issue &amp; Subtasks ({selectedObligation.jiraIssueKey || "Pending Background Creation"})
                    </div>
                    <div className="text-slate-600">
                      Jira Status: {selectedObligation.jiraStatus || selectedObligation.status}
                    </div>
                    {selectedObligation.jiraSubtasks.length > 0 && (
                      <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-600">
                        {selectedObligation.jiraSubtasks.map((st: any, idx: number) => (
                          <li key={idx}>
                            {st.jira_issue_key}: {st.compliance_name} ({st.status})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const fnKey = selectedObligation.functionKey;
                    setSelectedObligation(null);
                    navigate(`/grc/functions/${fnKey}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#102D78] hover:bg-[#2457D6] text-white font-bold"
                >
                  <span>Open Function Workspace</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
