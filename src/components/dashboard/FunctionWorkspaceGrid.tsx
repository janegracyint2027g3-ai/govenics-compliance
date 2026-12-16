// src/components/dashboard/FunctionWorkspaceGrid.tsx
// Enterprise Function-Wise Compliance Workspace (15 Functions) — 100% live records

import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Leaf,
  Users,
  Landmark,
  Receipt,
  Building2,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Factory,
  Globe,
  Award,
  Sprout,
  BadgeCheck,
  Wrench,
  Lock,
  ArrowRight,
  Search,
  AlertTriangle,
  Stethoscope,
  HeartPulse,
  Syringe,
  Trash2,
  Cpu,
  FileText,
  HardHat,
  ClipboardCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
  type WorklistStatus,
} from "@/data/functionComplianceCatalogue";
import {
  HEALTHCARE_FACILITY_CLASSIFICATIONS,
  getFunctionsForFacility,
  getObligationsForFacility,
  detectIndustryMode,
  normalizeFacilityKey,
} from "@/data/healthcareComplianceCatalogue";

const FUNCTION_ICONS: Record<string, any> = {
  ehs: Leaf,
  "labour-hr": Users,
  "finance-accounting": Landmark,
  "taxation-gst": Receipt,
  "corporate-governance": Building2,
  "legal-regulatory": Scale,
  "it-cybersecurity": ShieldCheck,
  "procurement-vendor": ShoppingBag,
  "operations-production": Factory,
  "supply-chain-trade": Globe,
  "licensing-permits": Award,
  "esg-sustainability": Sprout,
  "quality-management": BadgeCheck,
  "general-admin": Wrench,
  "data-privacy": Lock,
  "hc-regulatory": Scale,
  "hc-licensing": ClipboardCheck,
  "hc-clinical-safety": HeartPulse,
  "hc-infection-control": Syringe,
  "hc-biomedical-waste": Trash2,
  "hc-medical-equipment": Cpu,
  "hc-medical-records": FileText,
  "hc-governance": Building2,
  "hc-ehs": Leaf,
  "hc-labour-hr": Users,
  "hc-finance-tax": Landmark,
  "hc-facility-safety": HardHat,
};

interface FunctionWorkspaceGridProps {
  checklistItems: any[];
  worklistRecords: Record<string, any>;
  isLoading?: boolean;
}

function mapRawStatusToWorklist(rawStatus?: string): WorklistStatus {
  const s = (rawStatus || "").toLowerCase();
  if (s === "completed") return "Completed";
  if (s === "in review" || s === "under review") return "In Review";
  if (s === "in progress") return "In Progress";
  return "To Do";
}

function isOverdueDate(dueDate?: string | null, status?: WorklistStatus): boolean {
  if (status === "Completed" || !dueDate || !/^\d{4}-\d{2}-\d{2}/.test(dueDate)) return false;
  const ms = new Date(dueDate.slice(0, 10)).getTime();
  return !Number.isNaN(ms) && ms < Date.now();
}

export const FunctionWorkspaceGrid: React.FC<FunctionWorkspaceGridProps> = ({
  checklistItems,
  worklistRecords,
  isLoading = false,
}) => {
  const { company, user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const industryMode = detectIndustryMode(company, user);
  const facilityKey = normalizeFacilityKey(company);
  const facilityMeta = HEALTHCARE_FACILITY_CLASSIFICATIONS.find((f) => f.key === facilityKey);

  const functionCards = useMemo(() => {
    const activeFunctions =
      industryMode === "healthcare"
        ? getFunctionsForFacility(facilityKey)
        : FUNCTION_CATEGORIES;
    const hcObligations =
      industryMode === "healthcare" ? getObligationsForFacility(facilityKey) : [];

    return activeFunctions.map((fn) => {
      const templates =
        industryMode === "healthcare"
          ? hcObligations.filter((t) => t.functionKey === fn.key)
          : FUNCTION_COMPLIANCE_CATALOGUE.filter((t) => t.functionKey === fn.key);

      const evaluated = templates.map((t) => evaluateTemplateApplicability(t, company, checklistItems));
      const applicable =
        industryMode === "healthcare"
          ? evaluated
          : evaluated.filter((e) => e.applicable);

      let toDo = 0;
      let inProgress = 0;
      let inReview = 0;
      let completed = 0;
      let overdue = 0;

      applicable.forEach((item) => {
        const saved = worklistRecords[item.templateId];
        const status: WorklistStatus = saved?.status
          ? saved.status
          : mapRawStatusToWorklist(item.matchedChecklistItem?.status);
        const due = saved?.dueDate || item.matchedChecklistItem?.deadline;

        if (status === "To Do") toDo += 1;
        else if (status === "In Progress") inProgress += 1;
        else if (status === "In Review") inReview += 1;
        else if (status === "Completed") completed += 1;

        if (item.matchedChecklistItem?.status === "Overdue" || isOverdueDate(due, status)) {
          overdue += 1;
        }
      });

      const completionPct =
        applicable.length > 0 ? Math.round((completed / applicable.length) * 100) : null;

      return {
        ...fn,
        totalTemplates: templates.length,
        applicableCount: applicable.length,
        toDo,
        inProgress,
        inReview,
        completed,
        overdue,
        completionPct,
      };
    });
  }, [company, checklistItems, worklistRecords, industryMode, facilityKey]);

  const filtered = useMemo(() => {
    if (!search.trim()) return functionCards;
    const q = search.toLowerCase();
    return functionCards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.defaultDepartment.toLowerCase().includes(q)
    );
  }, [functionCards, search]);

  return (
    <div className="space-y-4 text-left">
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2563EB] flex items-center gap-1.5">
            {industryMode === "healthcare" && <Stethoscope className="w-3.5 h-3.5" />}
            <span>
              {industryMode === "healthcare"
                ? `Healthcare Compliance Management · ${functionCards.length} Functions · ${facilityMeta?.name || "Hospital"}`
                : "Function-Wise Compliance Management · 15 Statutory Domains"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-[#0C1B3A] font-heading mt-0.5">
            {industryMode === "healthcare"
              ? `Healthcare Function-Wise Compliance Workspace (${facilityMeta?.name || "Facility"})`
              : "Function-Wise Compliance Workspace"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Applicability calibrated for {company?.companyName || "your organization"} (
            {industryMode === "healthcare"
              ? `Healthcare · ${facilityMeta?.name || "Facility"}`
              : `${company?.industrySector || "General Industry"}`}
            {" · "}
            {company?.state || company?.country || "India"}). Select any function to open its Register, Worklist, Timeline, Analytics &amp; Jira Sync.
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Filter ${functionCards.length} functions...`}
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((fn) => {
          const Icon = FUNCTION_ICONS[fn.key] || ShieldCheck;
          return (
            <button
              key={fn.key}
              type="button"
              onClick={() => navigate(`/grc/functions/${fn.key}`)}
              className="text-left bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all group flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#0C2D9C] flex items-center justify-center shrink-0 group-hover:bg-[#0C2D9C] group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0C1B3A] group-hover:text-[#0C2D9C]">
                        {fn.name}
                      </h3>
                      <span className="text-[10px] font-semibold text-slate-500">
                        {fn.applicableCount} applicable of {fn.totalTemplates} master rules
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-black text-[#0C2D9C] tabular-nums">
                      {isLoading ? "—" : fn.completionPct !== null ? `${fn.completionPct}%` : "—"}
                    </div>
                    <div className="text-[9px] font-semibold text-slate-400 uppercase">Complete</div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {fn.description}
                </p>

                {/* Progress bar */}
                <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] transition-all duration-500"
                    style={{ width: `${fn.completionPct ?? 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-1.5 px-1">
                    <div className="text-xs font-extrabold text-slate-800 tabular-nums">{isLoading ? "—" : fn.toDo}</div>
                    <div className="text-[9px] font-semibold text-slate-500">To Do</div>
                  </div>
                  <div className="rounded-lg bg-blue-50/70 border border-blue-100 py-1.5 px-1">
                    <div className="text-xs font-extrabold text-[#0C2D9C] tabular-nums">{isLoading ? "—" : fn.inProgress}</div>
                    <div className="text-[9px] font-semibold text-[#2563EB]">In Prog</div>
                  </div>
                  <div className="rounded-lg bg-amber-50/70 border border-amber-100 py-1.5 px-1">
                    <div className="text-xs font-extrabold text-amber-800 tabular-nums">{isLoading ? "—" : fn.inReview}</div>
                    <div className="text-[9px] font-semibold text-amber-700">In Review</div>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 py-1.5 px-1">
                    <div className="text-xs font-extrabold text-emerald-800 tabular-nums">{isLoading ? "—" : fn.completed}</div>
                    <div className="text-[9px] font-semibold text-emerald-700">Done</div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  {fn.overdue > 0 ? (
                    <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                      <AlertTriangle className="w-3 h-3" /> {fn.overdue} Overdue
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium">
                      Owner: {fn.responsibleRole} · Reviewer: {fn.reviewerRole}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-bold text-[#2563EB] group-hover:translate-x-0.5 transition-transform">
                    Open Workspace <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
