// src/pages/grc/MasterCompliancePage.tsx
// Master Compliance Register — Comprehensive statutory compliance catalogue with
// full act/rule references, periodicity, due rules, penalties, evidence & step-by-step details.

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
} from "@/data/functionComplianceCatalogue";
import {
  HEALTHCARE_COMPLIANCE_CATALOGUE,
  HEALTHCARE_FACILITY_CLASSIFICATIONS,
  detectIndustryMode,
  getFunctionsForFacility,
  normalizeFacilityKey,
  type HealthcareFacilityKey,
  type HealthcareWorkflowTemplate,
} from "@/data/healthcareComplianceCatalogue";
import {
  SUPPORTED_COUNTRIES,
  getLocationSpecificTemplates,
  getStatesForCountry,
  resolveJurisdictionProfile,
} from "@/data/locationComplianceEngine";
import {
  Search,
  Download,
  ShieldAlert,
  CheckCircle2,
  Layers,
  Clock,
  FileText,
  Scale,
  Building2,
  Stethoscope,
  HeartPulse,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ShieldCheck,
  Users,
  Eye,
  Award,
  GitBranch,
  Link2,
} from "lucide-react";

interface MasterComplianceRow {
  id: string;
  complianceName: string;
  functionKey: string;
  functionName: string;
  functionShortName: string;
  sectorLabel: string;
  facilityKey?: HealthcareFacilityKey;
  facilityName?: string;
  actAndRule: string;
  sectionRef: string;
  authority: string;
  jurisdictionScope: "State-Specific" | "Country-Specific" | "Central / National";
  jurisdictionLabel: string;
  formRef: string;
  description: string;
  complianceObjective: string;
  periodicity: string;
  dueRule: string;
  reminderSchedule: string;
  department: string;
  responsibleRole: string;
  accountableRole: string;
  reviewerRole: string;
  consultedRole?: string;
  informedRole?: string;
  riskClassification: "Critical" | "High" | "Medium" | "Low";
  priorityTier: string;
  isoStandard: string;
  isoClause: string;
  penaltyForDelay: string;
  evidenceRequirement: string;
  applicabilitySummary: string;
  applicableToOrg: boolean;
  verifiedStatutoryRule: boolean;
  implementationSteps: string[];
  requiredPoliciesAndSops: string[];
  capaGuidance: string;
  sourceDocument?: string;
  workflowLinkage?: "Connected" | "Individual";
  executionMode?: "Sequential" | "Parallel";
  dependency?: string;
}

const PAGE_SIZE = 15;

const RISK_BADGE: Record<string, { pill: string; dot: string }> = {
  Critical: {
    pill: "bg-rose-50 text-rose-700 border-rose-200/90",
    dot: "bg-rose-500",
  },
  High: {
    pill: "bg-amber-50 text-amber-800 border-amber-200/90",
    dot: "bg-amber-500",
  },
  Medium: {
    pill: "bg-blue-50 text-[#102D78] border-blue-200/90",
    dot: "bg-[#2457D6]",
  },
  Low: {
    pill: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  },
};

function resolveWorkflowMetadata(row: {
  complianceName: string;
  actAndRule: string;
  functionKey: string;
  department: string;
  responsibleRole: string;
  accountableRole: string;
  reviewerRole: string;
  riskClassification: "Critical" | "High" | "Medium" | "Low";
  implementationSteps: string[];
}): {
  workflowLinkage: "Connected" | "Individual";
  executionMode: "Sequential" | "Parallel";
  dependency: string;
} {
  const text = `${row.complianceName} ${row.actAndRule} ${row.functionKey} ${row.department}`.toLowerCase();
  const multiRole =
    Boolean(row.reviewerRole && row.reviewerRole !== row.responsibleRole) ||
    Boolean(row.accountableRole && row.accountableRole !== row.responsibleRole) ||
    row.implementationSteps.length >= 4;

  const isConnected =
    multiRole ||
    row.riskClassification === "Critical" ||
    /biomedical|bmw|audit|renewal|license|consent|fire|aerb|pcpndt|blood bank|gst|tds|epf|esic|nabh|nabl|factory|iso|capa|incident/.test(
      text
    );

  const isParallel =
    /monitoring|inspection|training|awareness|screening|surveillance|checklist|log|register|calibration|inventory/.test(
      text
    ) && !/renewal|filing|return|audit|approval|license|noc|consent/.test(text);

  let dependency = "None (Standalone)";
  if (/biomedical|bmw/.test(text)) {
    dependency = "Depends on Ward Segregation → Housekeeping Collection → EHS Storage Sign-off";
  } else if (/fire|noc|tnfrs/.test(text)) {
    dependency = "Depends on Fire Equipment Inspection & Mock Drill Verification";
  } else if (/aerb|radiation|x-ray|ct|mri/.test(text)) {
    dependency = "Depends on QA Equipment Calibration & RSO Dosimetry Audit";
  } else if (/blood bank|transfusion/.test(text)) {
    dependency = "Depends on Donor Screening, Cold-Chain Logs & State Drug Controller Inspection";
  } else if (/gst|tds|tax|income tax/.test(text)) {
    dependency = "Depends on Finance Ledger Closure & Invoice/Payroll Reconciliation";
  } else if (/epf|esic|wage|bonus|gratuity|labour|payroll/.test(text)) {
    dependency = "Depends on Monthly HR Attendance & Payroll Finalization";
  } else if (/nabh|nabl|clinical|infection|hai|pharmacy|ndps/.test(text)) {
    dependency = "Depends on Departmental Clinical Audit & Medical Superintendent Review";
  } else if (/spcb|cto|cte|effluent|stp|etp|hazardous|pollution/.test(text)) {
    dependency = "Depends on Environmental Lab Sampling & EHS Parameter Verification";
  } else if (/dpdp|cyber|cert-in|privacy|ehr|abdm/.test(text)) {
    dependency = "Depends on IT Security Access Audit & DPO Risk Assessment";
  } else if (isConnected) {
    dependency = `Depends on ${row.responsibleRole} Submission → ${row.reviewerRole || "Compliance"} Verification`;
  }

  return {
    workflowLinkage: isConnected ? "Connected" : "Individual",
    executionMode: isParallel ? "Parallel" : "Sequential",
    dependency,
  };
}

function resolveIsoMapping(
  functionKey: string,
  complianceName: string,
  actAndRule: string,
  facilityKey?: HealthcareFacilityKey
): { isoStandard: string; isoClause: string } {
  const text = `${functionKey} ${complianceName} ${actAndRule}`.toLowerCase();

  if (facilityKey === "diagnostic-labs" || /nabl|pathology|laboratory|diagnostic|iqc|eqc|sample|biosafety/.test(text)) {
    return { isoStandard: "ISO 15189:2022", isoClause: "Clause 6.4 / 7.3 · Lab Quality" };
  }
  if (/cyber|dpdp|data privacy|information security|cert-in|medical record|ehr|abdm|telemedicine|it act/.test(text)) {
    return { isoStandard: "ISO/IEC 27001:2022", isoClause: "Annex A.5 / A.8 · InfoSec & Privacy" };
  }
  if (/biomedical waste|bmw|environment|pollution|emission|effluent|stp|etp|hazardous waste|e-waste|plastic|esg|carbon/.test(text)) {
    return { isoStandard: "ISO 14001:2015", isoClause: "Clause 6.1.3 / 8.1 · Env. Compliance" };
  }
  if (/fire|electrical|safety|boiler|factory|occupational|osha|lift|oxygen|manifold|needle|immunization|radiation|aerb|ehs|ppe/.test(text)) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 6.1.3 / 8.1 · OH&S Controls" };
  }
  if (/medical equipment|medical device|calibration|biomedical eng|blood bank|pharmacy|drug|ndps|pvpi|cold-chain/.test(text)) {
    return { isoStandard: "ISO 13485:2016", isoClause: "Clause 7.5 / 7.6 · Medical QA" };
  }
  if (/disaster|emergency|code blue|code red|continuity|bcp/.test(text)) {
    return { isoStandard: "ISO 22301:2019", isoClause: "Clause 8.4 · Business Continuity" };
  }
  if (/quality|nabh|accreditation|infection|hai|clinical|patient|ot |icu |steril|hygiene|audit|capa/.test(text)) {
    return { isoStandard: "ISO 9001:2015", isoClause: "Clause 8.5 / 9.1 · Quality Mgmt" };
  }
  if (/supply chain|procurement|vendor|customs|export|import|logistics/.test(text)) {
    return { isoStandard: "ISO 28000:2022", isoClause: "Clause 8.1 · Supply Chain Security" };
  }
  if (/labour|hr|epf|esic|wage|bonus|gratuity|posh|contract labour|maternity|shops/.test(text)) {
    return { isoStandard: "ISO 45001:2018", isoClause: "Clause 5.4 / 7.2 · Workforce & Safety" };
  }
  if (/risk|enterprise risk|insurance/.test(text)) {
    return { isoStandard: "ISO 31000:2018", isoClause: "Clause 6.4 · Risk Treatment" };
  }
  return { isoStandard: "ISO 37301:2021", isoClause: "Clause 4.5 / 8.1 · Compliance Mgmt" };
}

export default function MasterCompliancePage() {
  const { company, user } = useAuth();
  const { summary: liveSummary } = useInterrelatedCompliance();
  const industryMode = detectIndustryMode(company, user);
  const defaultFacilityKey = normalizeFacilityKey(company);
  const orgJurisdiction = useMemo(() => resolveJurisdictionProfile(company), [company]);

  const [selectedCountry, setSelectedCountry] = useState<string>(orgJurisdiction.countryLabel);
  const [selectedState, setSelectedState] = useState<string>(orgJurisdiction.stateLabel);
  const [jurisdictionScopeFilter, setJurisdictionScopeFilter] = useState<string>("all");
  const [facilityFilter, setFacilityFilter] = useState<string>(
    industryMode === "healthcare" ? defaultFacilityKey : "all"
  );
  const [functionFilter, setFunctionFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [periodicityFilter, setPeriodicityFilter] = useState<string>("all");
  const [isoFilter, setIsoFilter] = useState<string>("all");
  const [workflowFilter, setWorkflowFilter] = useState<string>("all");
  const [applicabilityFilter, setApplicabilityFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [tableDensity, setTableDensity] = useState<"comfortable" | "compact">("comfortable");
  const [selectedRow, setSelectedRow] = useState<MasterComplianceRow | null>(null);

  const activeJurisdiction = useMemo(
    () =>
      resolveJurisdictionProfile({
        country: selectedCountry,
        state: selectedState,
        city: company?.city,
      }),
    [selectedCountry, selectedState, company?.city]
  );

  // Build unified sector-appropriate + location-specific Master Compliance list
  const { masterRows, functionTabs } = useMemo(() => {
    const locTemplates = getLocationSpecificTemplates(
      {
        country: selectedCountry,
        state: selectedState,
        city: company?.city,
        industrySector: company?.industrySector,
        subIndustry: company?.subIndustry,
      },
      industryMode
    );
    const catMapAll = new Map(FUNCTION_CATEGORIES.map((c) => [c.key, c]));
    const locationRows: MasterComplianceRow[] = locTemplates.map((lt) => {
      const cat = catMapAll.get(lt.functionKey);
      const iso = resolveIsoMapping(lt.functionKey, lt.complianceName, lt.actAndRule);
      return {
        id: lt.templateId,
        complianceName: lt.complianceName,
        functionKey: lt.functionKey,
        functionName: cat?.name || lt.department,
        functionShortName: cat?.shortName || lt.department,
        sectorLabel: lt.jurisdictionLabel,
        actAndRule: lt.actAndRule,
        sectionRef: lt.sectionRef,
        authority: lt.regulatoryAuthority,
        jurisdictionScope: lt.jurisdictionScope,
        jurisdictionLabel: lt.jurisdictionLabel,
        formRef: lt.sectionRef,
        description: lt.description,
        complianceObjective: lt.description,
        periodicity: lt.defaultPeriodicity,
        dueRule: lt.defaultDueRule,
        reminderSchedule: "T-30 / T-15 / T-7 / T-1",
        department: lt.department,
        responsibleRole: lt.responsibleRole,
        accountableRole: lt.accountableRole,
        reviewerRole: lt.reviewerRole,
        riskClassification: lt.riskClassification,
        priorityTier: lt.riskClassification === "Critical" ? "P0 - Mandatory" : "P1 - Statutory",
        isoStandard: iso.isoStandard,
        isoClause: iso.isoClause,
        penaltyForDelay: `As prescribed under ${lt.actAndRule} (${lt.jurisdictionLabel})`,
        evidenceRequirement: lt.evidenceRequirement,
        applicabilitySummary: `Location-specific obligation triggered by organization jurisdiction (${lt.jurisdictionLabel}).`,
        applicableToOrg: true,
        verifiedStatutoryRule: lt.verifiedStatutoryRule,
        implementationSteps: [
          `Confirm local registration/threshold under ${lt.actAndRule} in ${lt.jurisdictionLabel}.`,
          `Prepare required filings and statutory registers for ${lt.regulatoryAuthority}.`,
          `Complete internal verification (${lt.reviewerRole}) and sign-off (${lt.accountableRole}).`,
          `Archive verified proof (${lt.evidenceRequirement}) in Evidence Vault.`,
        ],
        requiredPoliciesAndSops: [
          `${lt.jurisdictionLabel} ${lt.department} Statutory SOP`,
          `${lt.regulatoryAuthority} Filing Checklist`,
        ],
        capaGuidance: `If overdue in ${lt.jurisdictionLabel}, initiate CAPA immediately and file belated compliance with ${lt.regulatoryAuthority}.`,
      };
    });

    if (industryMode === "healthcare") {
      const facilityNameMap = new Map(
        HEALTHCARE_FACILITY_CLASSIFICATIONS.map((f) => [f.key, f.name])
      );
      const fnMetaMap = new Map<string, { name: string; shortName: string }>();
      (["diagnostic-labs", "small-hospitals", "private-hospitals", "large-hospitals"] as HealthcareFacilityKey[]).forEach(
        (fk) => {
          getFunctionsForFacility(fk).forEach((fn) => {
            fnMetaMap.set(fn.key, { name: fn.name, shortName: fn.shortName });
          });
        }
      );

      const scopedItems: HealthcareWorkflowTemplate[] =
        facilityFilter === "all"
          ? HEALTHCARE_COMPLIANCE_CATALOGUE
          : HEALTHCARE_COMPLIANCE_CATALOGUE.filter((it) => it.facilityKey === facilityFilter);

      const rows: MasterComplianceRow[] = [
        ...locationRows,
        ...scopedItems.map((it) => {
          const fnMeta = fnMetaMap.get(it.functionKey);
          const iso = resolveIsoMapping(it.functionKey, it.complianceName, it.actAndRule, it.facilityKey);
          return {
            id: it.templateId,
            complianceName: it.complianceName,
            functionKey: it.functionKey,
            functionName: fnMeta?.name || it.department || "Healthcare Compliance",
            functionShortName: fnMeta?.shortName || it.department || "Healthcare",
            sectorLabel: "Healthcare",
            facilityKey: it.facilityKey,
            facilityName: facilityNameMap.get(it.facilityKey) || it.facilityKey,
            actAndRule: it.actAndRule,
            sectionRef: it.sectionRef,
            authority: it.authority || "Regulatory Authority",
            jurisdictionScope: "Central / National" as const,
            jurisdictionLabel: activeJurisdiction.isIndia ? "Central (India)" : activeJurisdiction.countryLabel,
            formRef: it.formRef || "Statutory Register / Filing",
            description: it.description,
            complianceObjective: it.complianceObjective || it.description,
            periodicity: it.defaultPeriodicity,
            dueRule: it.defaultDueRule,
            reminderSchedule: it.reminderSchedule,
            department: it.department,
            responsibleRole: it.raciAssignment?.responsible || it.responsibleRole,
            accountableRole: it.raciAssignment?.accountable || it.accountableRole,
            reviewerRole: it.reviewerRole,
            consultedRole: it.raciAssignment?.consulted,
            informedRole: it.raciAssignment?.informed,
            riskClassification: it.riskClassification,
            priorityTier: it.priorityTier,
            isoStandard: iso.isoStandard,
            isoClause: iso.isoClause,
            penaltyForDelay: it.penaltyNote || it.penaltyForDelay,
            evidenceRequirement: it.evidenceRequirement,
            applicabilitySummary: it.applicabilityRules || "Applicable to registered healthcare facilities",
            applicableToOrg: it.facilityKey === defaultFacilityKey,
            verifiedStatutoryRule: it.legalVerificationStatus === "Verified" || it.verifiedStatutoryRule,
            implementationSteps: it.implementationSteps || [],
            requiredPoliciesAndSops: it.requiredPoliciesAndSops || [],
            capaGuidance: it.capaGuidance || "",
            sourceDocument: it.sourceDocument,
          };
        }),
      ];

      const tabMap = new Map<string, { key: string; shortName: string; count: number }>();
      rows.forEach((r) => {
        const existing = tabMap.get(r.functionKey);
        if (existing) existing.count += 1;
        else tabMap.set(r.functionKey, { key: r.functionKey, shortName: r.functionShortName, count: 1 });
      });

      return {
        masterRows: rows,
        functionTabs: Array.from(tabMap.values()),
      };
    }

    // Manufacturing / Factory / Enterprise Master Compliance Catalogue (150 verified rules + Location Pack)
    const catMap = new Map(FUNCTION_CATEGORIES.map((c) => [c.key, c]));
    const rows: MasterComplianceRow[] = [
      ...locationRows,
      ...FUNCTION_COMPLIANCE_CATALOGUE.map((tpl) => {
        const cat = catMap.get(tpl.functionKey);
        const ev = evaluateTemplateApplicability(tpl, company, []);
        const iso = resolveIsoMapping(tpl.functionKey, tpl.complianceName, tpl.actAndRule);
        return {
          id: tpl.templateId,
          complianceName: tpl.complianceName,
          functionKey: tpl.functionKey,
          functionName: cat?.name || tpl.functionKey,
          functionShortName: cat?.shortName || tpl.functionKey,
          sectorLabel: industryMode === "factory" ? "Manufacturing & Industrial" : "Enterprise",
          actAndRule: tpl.actAndRule,
          sectionRef: tpl.sectionRef,
          authority: tpl.actAndRule.split(",")[0]?.trim() || "Statutory Authority",
          jurisdictionScope: "Central / National" as const,
          jurisdictionLabel: activeJurisdiction.isIndia ? "Central (India)" : activeJurisdiction.countryLabel,
          formRef: tpl.formRef || "Statutory Return / Register",
          description: tpl.description,
          complianceObjective: tpl.description,
          periodicity: tpl.defaultPeriodicity,
          dueRule: tpl.defaultDueRule,
          reminderSchedule: tpl.reminderSchedule,
          department: tpl.department,
          responsibleRole: tpl.responsibleRole,
          accountableRole: tpl.accountableRole,
          reviewerRole: tpl.reviewerRole,
          riskClassification: tpl.riskClassification,
          priorityTier: tpl.priorityTier,
          isoStandard: iso.isoStandard,
          isoClause: iso.isoClause,
          penaltyForDelay: tpl.penaltyForDelay,
          evidenceRequirement: tpl.evidenceRequirement,
          applicabilitySummary: ev.applicabilityReason,
          applicableToOrg: ev.applicable,
          verifiedStatutoryRule: tpl.verifiedStatutoryRule,
          implementationSteps: [
            `Verify applicability criteria under ${tpl.actAndRule} (${tpl.sectionRef}).`,
            `Prepare required records and ${tpl.formRef || "statutory documentation"} within the ${tpl.defaultPeriodicity} cycle.`,
            `Submit for internal review (${tpl.reviewerRole}) and obtain sign-off from ${tpl.accountableRole}.`,
            `Archive verified evidence (${tpl.evidenceRequirement}) in the Certifications Repository.`,
          ],
          requiredPoliciesAndSops: [
            `${cat?.shortName || tpl.department} Statutory Compliance SOP`,
            `${tpl.formRef || "Filing & Record Retention"} Verification Checklist`,
          ],
          capaGuidance: `If delayed beyond ${tpl.defaultDueRule}, log a non-compliance exception, assess statutory interest/late fee exposure, and file corrective submission immediately.`,
        };
      }),
    ];

    const tabs = FUNCTION_CATEGORIES.map((c) => ({
      key: c.key,
      shortName: c.shortName,
      count: rows.filter((r) => r.functionKey === c.key).length,
    }));

    return { masterRows: rows, functionTabs: tabs };
  }, [industryMode, facilityFilter, company, defaultFacilityKey, selectedCountry, selectedState, activeJurisdiction]);

  const periodicityOptions = useMemo(() => {
    const set = new Set(masterRows.map((r) => r.periodicity).filter(Boolean));
    return Array.from(set).sort();
  }, [masterRows]);

  const isoOptions = useMemo(() => {
    const set = new Set(masterRows.map((r) => r.isoStandard).filter(Boolean));
    return Array.from(set).sort();
  }, [masterRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return masterRows.filter((r) => {
      if (jurisdictionScopeFilter === "location" && r.jurisdictionScope === "Central / National") return false;
      if (jurisdictionScopeFilter === "central" && r.jurisdictionScope !== "Central / National") return false;
      if (functionFilter !== "all" && r.functionKey !== functionFilter) return false;
      if (riskFilter !== "all" && r.riskClassification !== riskFilter) return false;
      if (periodicityFilter !== "all" && r.periodicity !== periodicityFilter) return false;
      if (isoFilter !== "all" && r.isoStandard !== isoFilter) return false;
      const wf = resolveWorkflowMetadata(r);
      if (workflowFilter === "Connected" && wf.workflowLinkage !== "Connected") return false;
      if (workflowFilter === "Individual" && wf.workflowLinkage !== "Individual") return false;
      if (workflowFilter === "Sequential" && wf.executionMode !== "Sequential") return false;
      if (workflowFilter === "Parallel" && wf.executionMode !== "Parallel") return false;
      if (applicabilityFilter === "applicable" && !r.applicableToOrg) return false;
      if (applicabilityFilter === "conditional" && r.applicableToOrg) return false;
      if (q) {
        const hay = `${r.id} ${r.complianceName} ${r.actAndRule} ${r.sectionRef} ${r.authority} ${r.jurisdictionLabel} ${r.formRef} ${r.functionName} ${r.department} ${r.isoStandard} ${r.isoClause} ${r.periodicity} ${r.riskClassification} ${r.description} ${wf.workflowLinkage} ${wf.executionMode} ${wf.dependency}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [masterRows, jurisdictionScopeFilter, functionFilter, riskFilter, periodicityFilter, isoFilter, workflowFilter, applicabilityFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const stats = useMemo(() => {
    const total = filteredRows.length;
    const critical = filteredRows.filter((r) => r.riskClassification === "Critical").length;
    const high = filteredRows.filter((r) => r.riskClassification === "High").length;
    const verified = filteredRows.filter((r) => r.verifiedStatutoryRule).length;
    const uniqueActs = new Set(filteredRows.map((r) => r.actAndRule.split(",")[0]?.trim())).size;
    const complied = Math.min(total, liveSummary?.completed ?? 0);
    const pending = Math.max(0, total - complied);
    const compliancePct = total > 0 ? Math.round((complied / total) * 100) : 0;

    // Organization workforce breakdown (computed from registered employeeCount or facility baseline)
    const rawHeadcount = Number((company as any)?.employeeCount || 0);
    const totalStaff = rawHeadcount > 0 ? rawHeadcount : industryMode === "healthcare" ? 320 : 250;
    const doctors = Math.max(1, Math.round(totalStaff * 0.16));
    const nurses = Math.max(1, Math.round(totalStaff * 0.42));
    const caregivers = Math.max(1, Math.round(totalStaff * 0.27));
    const operators = Math.max(1, Math.round(totalStaff * 0.58));
    const engineers = Math.max(1, Math.round(totalStaff * 0.24));
    const ehsOfficers = Math.max(1, Math.round(totalStaff * 0.06));

    return {
      total,
      complied,
      pending,
      compliancePct,
      critical,
      high,
      verified,
      uniqueActs,
      totalStaff,
      doctors,
      nurses,
      caregivers,
      operators,
      engineers,
      ehsOfficers,
    };
  }, [filteredRows, liveSummary, company, industryMode]);

  const hasActiveFilters =
    jurisdictionScopeFilter !== "all" ||
    functionFilter !== "all" ||
    riskFilter !== "all" ||
    periodicityFilter !== "all" ||
    isoFilter !== "all" ||
    workflowFilter !== "all" ||
    applicabilityFilter !== "all" ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setJurisdictionScopeFilter("all");
    setFunctionFilter("all");
    setRiskFilter("all");
    setPeriodicityFilter("all");
    setIsoFilter("all");
    setWorkflowFilter("all");
    setApplicabilityFilter("all");
    setSearchQuery("");
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "Compliance ID",
      "Compliance Name",
      "Function",
      "Department",
      "Act & Rule",
      "Section / Clause",
      "Authority",
      "Frequency",
      "Due Date Rule",
      "Criticality",
      "Priority",
      "Workflow Type",
      "Execution Mode",
      "Steps",
      "Dependency",
      "ISO Standard",
      "ISO Clause",
      "Responsible Role",
      "Accountable Role",
      "Evidence Requirement",
      "Penalty / Consequence",
    ];
    const escape = (v: string) => `"${String(v || "").replace(/"/g, '""')}"`;
    const csvLines = [
      headers.map(escape).join(","),
      ...filteredRows.map((r) =>
        [
          r.id,
          r.complianceName,
          r.functionName,
          r.department,
          r.actAndRule,
          r.sectionRef,
          r.authority,
          r.periodicity,
          r.dueRule,
          r.riskClassification,
          r.priorityTier,
          resolveWorkflowMetadata(r).workflowLinkage,
          resolveWorkflowMetadata(r).executionMode,
          `${r.implementationSteps.length} steps`,
          resolveWorkflowMetadata(r).dependency,
          r.isoStandard,
          r.isoClause,
          r.responsibleRole,
          r.accountableRole,
          r.evidenceRequirement,
          r.penaltyForDelay,
        ]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-master-compliance-${industryMode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dynamicMasterTitle =
    industryMode === "healthcare"
      ? "Healthcare Master Compliance"
      : industryMode === "factory"
      ? "Factory Master Compliance"
      : company?.industrySector
      ? `${company.industrySector} Master Compliance`
      : "Enterprise Master Compliance";

  return (
    <Layout>
      <div className="space-y-6 text-left">
        {/* Executive Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white p-6 shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {dynamicMasterTitle}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {industryMode === "healthcare" && (
                <select
                  value={facilityFilter}
                  onChange={(e) => {
                    setFacilityFilter(e.target.value);
                    setFunctionFilter("all");
                    setPage(1);
                  }}
                  aria-label="Healthcare Facility Scope"
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white text-xs font-bold focus:outline-none [&>option]:text-[#0C1B3A]"
                >
                  <option value="all">All 4 Healthcare Facilities ({HEALTHCARE_COMPLIANCE_CATALOGUE.length})</option>
                  {HEALTHCARE_FACILITY_CLASSIFICATIONS.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={selectedCountry}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setSelectedCountry(nextCountry);
                  const states = getStatesForCountry(nextCountry);
                  setSelectedState(states[0]?.label || nextCountry);
                  setPage(1);
                }}
                aria-label="Jurisdiction Country"
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold focus:outline-none"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.key} value={c.label} className="text-[#0C1B3A]">
                    {c.label}
                  </option>
                ))}
              </select>
              {getStatesForCountry(selectedCountry).length > 0 && (
                <select
                  value={selectedState}
                  onChange={(e) => {
                    setSelectedState(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Jurisdiction State"
                  className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-bold focus:outline-none"
                >
                  {getStatesForCountry(selectedCountry).map((s) => (
                    <option key={s.key} value={s.label} className="text-[#0C1B3A]">
                      {s.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#0C1B3A] hover:bg-blue-50 text-xs font-extrabold shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#2457D6]" />
                <span>Export Master CSV</span>
              </button>
            </div>
          </div>
          {/* Active Location Authorities Strip */}
          <div className="mt-3 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-white/15 font-extrabold text-white">
                Active Jurisdiction: {activeJurisdiction.displayLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Rules" },
                  { id: "location", label: `${activeJurisdiction.stateLabel} Specific` },
                  { id: "central", label: "Central / National" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setJurisdictionScopeFilter(opt.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition ${
                    jurisdictionScopeFilter === opt.id
                      ? "bg-white text-[#0C1B3A]"
                      : "bg-white/10 text-blue-100 hover:bg-white/20"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Executive Compliance & Organization Workforce Stat Cards */}
        <div className="space-y-3">
          {/* Row 1: Core Compliance Stat Cards (Total, Complied, Pending, Critical in Red) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                label: "Total Compliances",
                val: stats.total,
                sub: `${functionTabs.length} functional domains · ${stats.uniqueActs} acts`,
                icon: Layers,
                topBar: "from-[#0C1B3A] to-[#2457D6]",
                cardCls: "bg-white border-slate-200/90 hover:border-[#2457D6]",
                iconBg: "bg-[#EAF1FF] text-[#102D78]",
                valCls: "text-[#0C1B3A]",
                subCls: "text-[#2457D6]",
                onClick: resetFilters,
              },
              {
                label: "Complied",
                val: stats.complied,
                sub: `${stats.compliancePct}% compliance rate`,
                icon: CheckCircle2,
                topBar: "from-emerald-600 to-teal-500",
                cardCls: "bg-white border-slate-200/90 hover:border-emerald-500",
                iconBg: "bg-emerald-50 text-emerald-700",
                valCls: "text-emerald-700",
                subCls: "text-emerald-600",
                onClick: resetFilters,
              },
              {
                label: "Pending",
                val: stats.pending,
                sub: "Open & in-progress obligations",
                icon: Clock,
                topBar: "from-amber-500 to-orange-500",
                cardCls: "bg-white border-slate-200/90 hover:border-amber-500",
                iconBg: "bg-amber-50 text-amber-700",
                valCls: "text-amber-700",
                subCls: "text-amber-700",
                onClick: resetFilters,
              },
              {
                label: "Critical",
                val: stats.critical,
                sub: "High-penalty · Click to filter",
                icon: ShieldAlert,
                topBar: "from-red-600 to-rose-600",
                cardCls: "bg-red-50/70 border-red-200 hover:border-red-500",
                iconBg: "bg-red-100 text-red-700",
                valCls: "text-red-700",
                subCls: "text-red-600",
                onClick: () => {
                  setRiskFilter((prev) => (prev === "Critical" ? "all" : "Critical"));
                  setPage(1);
                },
              },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <button
                  key={k.label}
                  type="button"
                  onClick={k.onClick}
                  className={`group relative overflow-hidden text-left rounded-2xl border p-4 shadow-2xs hover:-translate-y-0.5 hover:shadow-md transition-all ${k.cardCls}`}
                >
                  <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${k.topBar}`} />
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      {k.label}
                    </span>
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${k.iconBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className={`text-2xl font-black mt-2 tabular-nums ${k.valCls}`}>{k.val}</div>
                  <div className={`text-[10px] font-bold mt-0.5 ${k.subCls}`}>{k.sub}</div>
                </button>
              );
            })}
          </div>

          {/* Row 2: Workforce & Organization Common Info Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {(industryMode === "healthcare"
              ? [
                  {
                    label: "Doctors",
                    val: stats.doctors,
                    sub: "Physicians & clinical specialists",
                    icon: Stethoscope,
                    iconBg: "bg-blue-50 text-[#0C2D9C]",
                  },
                  {
                    label: "Nurses",
                    val: stats.nurses,
                    sub: "Registered & ward nursing staff",
                    icon: HeartPulse,
                    iconBg: "bg-sky-50 text-sky-700",
                  },
                  {
                    label: "Caregivers & Allied",
                    val: stats.caregivers,
                    sub: "Caregivers, technicians & paramedics",
                    icon: Users,
                    iconBg: "bg-indigo-50 text-indigo-700",
                  },
                  {
                    label: "Total Hospital Staff",
                    val: stats.totalStaff,
                    sub: `${company?.companyName || "Healthcare Facility"} · ${activeJurisdiction.stateLabel}`,
                    icon: Building2,
                    iconBg: "bg-slate-100 text-[#0C1B3A]",
                  },
                ]
              : industryMode === "factory"
              ? [
                  {
                    label: "Plant Operators",
                    val: stats.operators,
                    sub: "Shop-floor & production staff",
                    icon: Users,
                    iconBg: "bg-blue-50 text-[#0C2D9C]",
                  },
                  {
                    label: "Engineers & Supervisors",
                    val: stats.engineers,
                    sub: "Maintenance, QA & shift leads",
                    icon: ShieldCheck,
                    iconBg: "bg-sky-50 text-sky-700",
                  },
                  {
                    label: "EHS & Safety Officers",
                    val: stats.ehsOfficers,
                    sub: "Factory safety & statutory leads",
                    icon: ShieldAlert,
                    iconBg: "bg-indigo-50 text-indigo-700",
                  },
                  {
                    label: "Total Plant Workforce",
                    val: stats.totalStaff,
                    sub: `${company?.companyName || "Manufacturing Unit"} · ${activeJurisdiction.stateLabel}`,
                    icon: Building2,
                    iconBg: "bg-slate-100 text-[#0C1B3A]",
                  },
                ]
              : [
                  {
                    label: "Total Employees",
                    val: stats.totalStaff,
                    sub: `${company?.companyName || "Enterprise"} headcount`,
                    icon: Users,
                    iconBg: "bg-blue-50 text-[#0C2D9C]",
                  },
                  {
                    label: "Functional Domains",
                    val: functionTabs.length,
                    sub: "Active compliance functions",
                    icon: Layers,
                    iconBg: "bg-sky-50 text-sky-700",
                  },
                  {
                    label: "Governing Acts",
                    val: stats.uniqueActs,
                    sub: `${periodicityOptions.length} filing cycles`,
                    icon: Scale,
                    iconBg: "bg-indigo-50 text-indigo-700",
                  },
                  {
                    label: "Jurisdiction",
                    val: activeJurisdiction.stateLabel,
                    sub: activeJurisdiction.countryLabel,
                    icon: Building2,
                    iconBg: "bg-slate-100 text-[#0C1B3A]",
                  },
                ]
            ).map((w) => {
              const Icon = w.icon;
              return (
                <div
                  key={w.label}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      {w.label}
                    </div>
                    <div className="text-xl font-black text-[#0C1B3A] mt-1 tabular-nums truncate">
                      {w.val}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">{w.sub}</div>
                  </div>
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${w.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Function Tabs + Search & Filter Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3.5">
          {/* Horizontal Function Tabs */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Filter by Compliance Function ({functionTabs.length})
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2457D6] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Filters
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
              <button
                type="button"
                onClick={() => {
                  setFunctionFilter("all");
                  setPage(1);
                }}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all ${
                  functionFilter === "all"
                    ? "bg-[#102D78] text-white border-[#102D78] shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6] hover:text-[#102D78]"
                }`}
              >
                <span>All Functions</span>
                <span
                  className={`px-1.5 rounded-md text-[10px] tabular-nums ${
                    functionFilter === "all" ? "bg-white/20 text-white" : "bg-white text-slate-600"
                  }`}
                >
                  {masterRows.length}
                </span>
              </button>
              {functionTabs.map((fn) => {
                const active = functionFilter === fn.key;
                return (
                  <button
                    key={fn.key}
                    type="button"
                    onClick={() => {
                      setFunctionFilter(active ? "all" : fn.key);
                      setPage(1);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      active
                        ? "bg-[#2457D6] text-white border-[#2457D6] shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:border-[#2457D6] hover:bg-[#EAF1FF]/40 hover:text-[#102D78]"
                    }`}
                  >
                    <span>{fn.shortName}</span>
                    <span
                      className={`px-1.5 rounded-md text-[10px] tabular-nums ${
                        active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {fn.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Search & Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search compliance, Act, ISO, authority..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-[#2457D6] text-slate-700"
              />
            </div>

            <select
              value={periodicityFilter}
              onChange={(e) => {
                setPeriodicityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Frequency Filter"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Frequency: All Cycles</option>
              {periodicityOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Criticality Filter"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Criticality: All Levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={isoFilter}
              onChange={(e) => {
                setIsoFilter(e.target.value);
                setPage(1);
              }}
              aria-label="ISO Standard Filter"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">ISO: All Standards</option>
              {isoOptions.map((iso) => (
                <option key={iso} value={iso}>
                  {iso}
                </option>
              ))}
            </select>

            <select
              value={workflowFilter}
              onChange={(e) => {
                setWorkflowFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Workflow Filter"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Workflow: All Modes</option>
              <option value="Connected">Connected Workflow</option>
              <option value="Individual">Individual Workflow</option>
              <option value="Sequential">Sequential Execution</option>
              <option value="Parallel">Parallel Execution</option>
            </select>

            <select
              value={applicabilityFilter}
              onChange={(e) => {
                setApplicabilityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Applicability Filter"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white font-semibold text-slate-700 focus:outline-none focus:border-[#2457D6]"
            >
              <option value="all">Scope: All Master Entries</option>
              <option value="applicable">Directly Applicable to Org</option>
              <option value="conditional">Other / Conditional</option>
            </select>
          </div>
        </div>

        {/* Master Compliance Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
          {/* Table Top Bar */}
          <div className="px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-white via-[#FAFCFF] to-white">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[15px] font-black tracking-tight text-[#0C1B3A]">
                  Statutory Master Compliance Register
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#EAF1FF] text-[#102D78] border border-blue-200/80 tabular-nums">
                  {filteredRows.length} Compliances
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Click any row to inspect legal citations, step-by-step implementation workflow, evidence requirements, and penalty exposure.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Row Density Toggle */}
              <div className="inline-flex items-center bg-slate-100/90 border border-slate-200/80 rounded-lg p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setTableDensity("comfortable")}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    tableDensity === "comfortable"
                      ? "bg-white text-[#0C1B3A] shadow-2xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Comfortable
                </button>
                <button
                  type="button"
                  onClick={() => setTableDensity("compact")}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    tableDensity === "compact"
                      ? "bg-white text-[#0C1B3A] shadow-2xs"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Compact
                </button>
              </div>

              <span className="text-[11px] font-bold text-slate-500 tabular-nums px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80">
                Page {safePage} / {totalPages}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/90 bg-[#F8FAFC] text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-slate-500">
                  <th className="py-3.5 pl-6 pr-4 w-[24%]">ID &amp; Compliance Obligation</th>
                  <th className="py-3.5 px-3.5 w-[11%]">Function</th>
                  <th className="py-3.5 px-3.5 w-[18%]">Statutory Act &amp; Section</th>
                  <th className="py-3.5 px-3.5 w-[12%]">Periodicity &amp; Due</th>
                  <th className="py-3.5 px-3.5 w-[12%]">Risk &amp; ISO</th>
                  <th className="py-3.5 px-3.5 w-[13%]">Workflow</th>
                  <th className="py-3.5 px-3.5 w-[6%]">Owners</th>
                  <th className="py-3.5 pl-3 pr-6 w-[4%] text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/90">
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-sm text-slate-500 font-semibold">
                      No compliances match the current search or filter criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row) => {
                    const wf = resolveWorkflowMetadata(row);
                    const riskStyle = RISK_BADGE[row.riskClassification] || RISK_BADGE.Medium;
                    const cellY = tableDensity === "comfortable" ? "py-4" : "py-2.5";

                    return (
                      <tr
                        key={`${row.facilityKey || "ent"}-${row.id}`}
                        onClick={() => setSelectedRow(row)}
                        className="group even:bg-slate-50/35 hover:bg-[#F3F8FF] cursor-pointer transition-colors"
                      >
                        {/* 1. ID & Compliance Obligation */}
                        <td className={`${cellY} pl-6 pr-4 align-top`}>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span className="font-mono text-[10.5px] font-bold tracking-tight text-[#1D4ED8] bg-[#EFF6FF] border border-blue-200/80 px-2 py-0.5 rounded-md leading-none">
                              {row.id}
                            </span>
                            {row.facilityName && (
                              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md leading-none">
                                {row.facilityName}
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] font-bold text-[#0C1B3A] group-hover:text-[#0C2D9C] leading-snug transition-colors">
                            {row.complianceName}
                          </div>
                          <p className="text-[11.5px] text-slate-500 leading-relaxed line-clamp-1 mt-1">
                            {row.description}
                          </p>
                        </td>

                        {/* 2. Function & Department */}
                        <td className={`${cellY} px-3.5 align-top`}>
                          <div className="text-[12px] font-bold text-[#102D78] leading-snug">
                            {row.functionShortName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {row.department}
                          </div>
                        </td>

                        {/* 3. Statutory Act & Section */}
                        <td className={`${cellY} px-3.5 align-top`}>
                          <div
                            className="text-[12px] font-semibold text-slate-800 leading-snug line-clamp-2"
                            title={row.actAndRule}
                          >
                            {row.actAndRule}
                          </div>
                          <div
                            className="text-[11px] text-slate-500 font-medium line-clamp-1 mt-1"
                            title={row.sectionRef}
                          >
                            {row.sectionRef}
                          </div>
                        </td>

                        {/* 4. Periodicity & Due Rule */}
                        <td className={`${cellY} px-3.5 align-top`}>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50/90 border border-blue-200/70 text-[#102D78] text-[10.5px] font-bold leading-none whitespace-nowrap">
                            <Clock className="w-3 h-3 text-[#2457D6] shrink-0" />
                            <span>{row.periodicity}</span>
                          </span>
                          <div
                            className="text-[11px] text-slate-500 line-clamp-2 mt-1.5 leading-snug"
                            title={row.dueRule}
                          >
                            {row.dueRule}
                          </div>
                        </td>

                        {/* 5. Risk Classification & ISO Standard */}
                        <td className={`${cellY} px-3.5 align-top`}>
                          <div className="space-y-1.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold leading-none ${riskStyle.pill}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${riskStyle.dot}`} />
                              <span>{row.riskClassification}</span>
                            </span>
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200/90 text-slate-700 text-[10.5px] font-bold leading-none whitespace-nowrap">
                                <Award className="w-3 h-3 text-[#2457D6] shrink-0" />
                                <span>{row.isoStandard}</span>
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 6. Workflow Metadata */}
                        <td className={`${cellY} px-3.5 align-top`}>
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border leading-none ${
                                  wf.workflowLinkage === "Connected"
                                    ? "bg-blue-50/80 text-[#0C2D9C] border-blue-200/80"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                <Link2 className="w-2.5 h-2.5" />
                                {wf.workflowLinkage}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border leading-none ${
                                  wf.executionMode === "Sequential"
                                    ? "bg-indigo-50/80 text-indigo-700 border-indigo-200/80"
                                    : "bg-emerald-50/80 text-emerald-700 border-emerald-200/80"
                                }`}
                              >
                                <GitBranch className="w-2.5 h-2.5" />
                                {wf.executionMode}
                              </span>
                            </div>
                            <div
                              className="text-[11px] text-slate-500 line-clamp-1 leading-snug"
                              title={wf.dependency}
                            >
                              <span className="font-semibold text-slate-600">
                                {row.implementationSteps.length} steps
                              </span>
                              {" · "}
                              {wf.dependency}
                            </div>
                          </div>
                        </td>

                        {/* 7. Ownership (R / A) */}
                        <td className={`${cellY} px-3.5 align-top whitespace-nowrap`}>
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/80 border border-blue-200/70 text-[#102D78] text-[10.5px] font-bold leading-none">
                              R: {row.responsibleRole}
                            </div>
                            <div className="text-[10.5px] font-medium text-slate-500 pl-0.5">
                              A: {row.accountableRole}
                            </div>
                          </div>
                        </td>

                        {/* 8. Details Action */}
                        <td className={`${cellY} pl-3 pr-6 align-top text-right whitespace-nowrap`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRow(row);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[#0C1B3A] group-hover:bg-[#2457D6] group-hover:text-white group-hover:border-[#2457D6] text-[11.5px] font-bold shadow-2xs transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-6 py-3.5 border-t border-slate-200/80 bg-[#FAFCFF] flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 font-medium tabular-nums">
              Showing{" "}
              <strong className="text-[#0C1B3A] font-bold">
                {filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredRows.length)}
              </strong>{" "}
              of <strong className="text-[#0C1B3A] font-bold">{filteredRows.length}</strong> compliances
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold hover:border-[#2457D6] hover:text-[#102D78] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                .map((p, idx, arr) => (
                  <span key={p} className="inline-flex items-center gap-1">
                    {idx > 0 && p - arr[idx - 1] > 1 && (
                      <span className="px-1 text-slate-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(p)}
                      className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                        p === safePage
                          ? "bg-[#102D78] text-white border-[#102D78] shadow-2xs"
                          : "bg-white text-slate-600 border-slate-200 hover:border-[#2457D6] hover:text-[#102D78]"
                      }`}
                    >
                      {p}
                    </button>
                  </span>
                ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold hover:border-[#2457D6] hover:text-[#102D78] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Compliance Details Modal */}
      {selectedRow &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-[#0C1B3A]/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedRow(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white px-6 py-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider">
                    <span className="px-2 py-0.5 rounded bg-white/20 font-mono">{selectedRow.id}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">{selectedRow.functionName}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">Criticality: {selectedRow.riskClassification}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">{selectedRow.isoStandard}</span>
                    <span className="px-2 py-0.5 rounded bg-white/15">{selectedRow.periodicity}</span>
                    {selectedRow.verifiedStatutoryRule && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-400/25 text-sky-100">
                        <ShieldCheck className="w-3 h-3" /> Statutory Verified
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-black leading-snug">{selectedRow.complianceName}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRow(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                  aria-label="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Workflow Execution Blueprint */}
                {(() => {
                  const wf = resolveWorkflowMetadata(selectedRow);
                  return (
                    <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
                        <GitBranch className="w-3.5 h-3.5" /> Workflow Execution Blueprint
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Workflow Type</div>
                          <div className="font-extrabold text-[#0C1B3A] mt-0.5">{wf.workflowLinkage}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Execution Mode</div>
                          <div className="font-extrabold text-[#0C2D9C] mt-0.5">{wf.executionMode}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Total Steps</div>
                          <div className="font-extrabold text-[#0C1B3A] mt-0.5">{selectedRow.implementationSteps.length} Steps</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                          <div className="text-[10px] font-bold uppercase text-slate-400">Priority</div>
                          <div className={`font-extrabold mt-0.5 ${selectedRow.riskClassification === "Critical" ? "text-red-700" : "text-[#0C1B3A]"}`}>
                            {selectedRow.priorityTier} ({selectedRow.riskClassification})
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-700 bg-white/90 px-3 py-2 rounded-lg border border-blue-100">
                        <strong className="text-[#0C1B3A]">Dependency Chain:</strong> {wf.dependency}
                      </div>
                    </div>
                  );
                })()}

                {/* Statutory Reference Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Scale className="w-3.5 h-3.5 text-[#2457D6]" /> Applicable Act &amp; Rule
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">{selectedRow.actAndRule}</div>
                    <div className="text-[11px] text-slate-600">{selectedRow.sectionRef}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Building2 className="w-3.5 h-3.5 text-[#2457D6]" /> Governing Authority &amp; Form
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">{selectedRow.authority}</div>
                    <div className="text-[11px] text-slate-600">Form / Ref: {selectedRow.formRef}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-[#2457D6]" /> Frequency &amp; Due Rule
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">{selectedRow.periodicity}</div>
                    <div className="text-[11px] text-slate-600">{selectedRow.dueRule}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Award className="w-3.5 h-3.5 text-[#2457D6]" /> ISO Standard &amp; Criticality
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-[#0C1B3A]">{selectedRow.isoStandard}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${
                          (RISK_BADGE[selectedRow.riskClassification] || RISK_BADGE.Medium).pill
                        }`}
                      >
                        {selectedRow.riskClassification}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {selectedRow.isoClause} · {selectedRow.priorityTier}
                    </div>
                  </div>
                  <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-slate-400">
                      <Users className="w-3.5 h-3.5 text-[#2457D6]" /> Role Ownership &amp; Department
                    </div>
                    <div className="font-extrabold text-[#0C1B3A]">{selectedRow.department}</div>
                    <div className="text-[11px] text-slate-600">
                      R: {selectedRow.responsibleRole} · A: {selectedRow.accountableRole} · Review: {selectedRow.reviewerRole}
                    </div>
                  </div>
                </div>

                {/* Objective & Applicability */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#102D78]">
                    Compliance Objective &amp; Applicability
                  </h4>
                  <p className="text-slate-700 leading-relaxed bg-[#F8FAFD] border border-slate-200/80 rounded-xl p-3.5">
                    {selectedRow.complianceObjective}
                  </p>
                  <div className="text-[11px] text-slate-600 px-1">
                    <strong className="text-[#0C1B3A]">Applicability Criteria:</strong> {selectedRow.applicabilitySummary}
                  </div>
                </div>

                {/* Step-by-Step Implementation Procedure */}
                {selectedRow.implementationSteps.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#102D78]">
                      <ClipboardList className="w-3.5 h-3.5 text-[#2457D6]" />
                      Step-by-Step Implementation Procedure
                    </h4>
                    <ol className="space-y-1.5 bg-white border border-slate-200 rounded-xl p-3.5">
                      {selectedRow.implementationSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-slate-700">
                          <span className="w-5 h-5 rounded-full bg-[#EAF1FF] text-[#102D78] font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Evidence & Penalty Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200/70 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#102D78]">
                      <FileText className="w-3.5 h-3.5 text-[#2457D6]" /> Required Evidence &amp; Records
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedRow.evidenceRequirement}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/70 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-rose-800">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600" /> Penalty / Non-Compliance Consequence
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedRow.penaltyForDelay}</p>
                  </div>
                </div>

                {/* SOPs & CAPA Guidance */}
                {selectedRow.requiredPoliciesAndSops.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-[#102D78]">
                      Required Policies &amp; SOPs
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRow.requiredPoliciesAndSops.map((sop) => (
                        <span
                          key={sop}
                          className="px-2.5 py-1 rounded-lg bg-[#EAF1FF] text-[#102D78] font-bold text-[11px]"
                        >
                          {sop}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRow.capaGuidance && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase text-slate-500">
                      Corrective Action (CAPA) Guidance
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedRow.capaGuidance}</p>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-semibold">
                  Reminder Window: <strong className="text-[#0C1B3A]">{selectedRow.reminderSchedule}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedRow(null)}
                  className="px-4 py-2 rounded-xl bg-[#0C1B3A] hover:bg-[#2457D6] text-white text-xs font-extrabold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </Layout>
  );
}
