// src/hooks/useOrganizationSetup.ts
// Centralized state, sector-aware defaults, readiness validation engine, and API persistence
// for all 8 modules of the GOVENICS Organization Setup Centre.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth, getStoredToken } from "@/context/AuthContext";
import {
  FUNCTION_CATEGORIES,
  FUNCTION_COMPLIANCE_CATALOGUE,
  evaluateTemplateApplicability,
} from "@/data/functionComplianceCatalogue";
import {
  detectIndustryMode,
  getFunctionsForFacility,
  getObligationsForFacility,
  normalizeFacilityKey,
  type HealthcareFacilityKey,
} from "@/data/healthcareComplianceCatalogue";
import { resolveIsoStandard } from "@/hooks/useInterrelatedCompliance";

export type SetupStepKey =
  | "organization"
  | "master-data"
  | "processes"
  | "roles"
  | "key-persons"
  | "notifications"
  | "readiness"
  | "discovery";

export interface OrgConfigData {
  legalName: string;
  tradeName: string;
  registrationType: string;
  cinOrRegNo: string;
  panNumber: string;
  gstinPrimary: string;
  officialWebsite: string;
  country: string;
  state: string;
  city: string;
  industryMode: "healthcare" | "factory" | "other";
  industrySector: string;
  subIndustry: string;
  facilityClassification: HealthcareFacilityKey | "";
  employeeCount: number;
  annualTurnoverBand: string;
  fyStartMonth: number;
  currency: string;
}

export interface FacilityItem {
  id: string;
  facilityName: string;
  facilityCode: string;
  facilityType: string;
  state: string;
  city: string;
  headcount: number;
  bedCapacity: number;
  isPrimary: boolean;
}

export interface DepartmentItem {
  id: string;
  departmentName: string;
  functionKey: string;
  headName: string;
  headEmail: string;
}

export interface StatutoryRegItem {
  id: string;
  registrationType: string;
  registrationNumber: string;
  issuingAuthority: string;
  validFrom: string;
  validUntil: string;
  status: "Active" | "Renewal Due" | "Pending";
}

export interface BusinessProcessItem {
  processCode: string;
  processName: string;
  category: string;
  description: string;
  isActive: boolean;
  triggersComplianceAreas: string[];
}

export interface RoleRaciItem {
  functionKey: string;
  functionName: string;
  responsibleRole: string;
  accountableRole: string;
  consultedRole: string;
  informedRole: string;
  approvalRequired: boolean;
}

export interface KeyPersonItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  statutoryRole: string;
  departmentName: string;
  functionKeys: string[];
  jiraAccountId: string;
  isPrimary: boolean;
}

export interface NotificationRulesData {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  webhookEnabled: boolean;
  webhookUrl: string;
  reminderDays: number[];
  escalationL1Role: string;
  escalationL2Role: string;
  escalationL3Role: string;
  escalationAfterDaysL2: number;
  escalationAfterDaysL3: number;
  digestFrequency: "Daily" | "Weekly" | "Fortnightly" | "Monthly";
}

export interface DiscoveredObligationItem {
  templateId: string;
  complianceName: string;
  functionKey: string;
  functionName: string;
  actAndRule: string;
  frequency: string;
  criticality: "Critical" | "High" | "Medium" | "Low";
  isoStandard: string;
  applicabilityStatus: "Applicable" | "Conditional" | "Not Applicable";
  applicabilityReason: string;
  ownerEmail: string;
}

export interface OrganizationSetupState {
  orgConfig: OrgConfigData;
  facilities: FacilityItem[];
  departments: DepartmentItem[];
  registrations: StatutoryRegItem[];
  processes: BusinessProcessItem[];
  rolesRaci: RoleRaciItem[];
  keyPersons: KeyPersonItem[];
  notifications: NotificationRulesData;
  discoveredObligations: DiscoveredObligationItem[];
  signedOffAt?: string;
  signedOffBy?: string;
  discoveryActivatedAt?: string;
  updatedAt?: string;
}

export interface ReadinessCheckItem {
  stepKey: SetupStepKey;
  stepTitle: string;
  passed: boolean;
  score: number;
  maxScore: number;
  summary: string;
  missingItems: string[];
}

const HEALTHCARE_PROCESS_CATALOGUE: BusinessProcessItem[] = [
  { processCode: "HC-IPD", processName: "In-Patient Wards & Clinical Care (IPD)", category: "Clinical", description: "Overnight patient admissions, nursing care & clinical establishments registration.", isActive: true, triggersComplianceAreas: ["Licensing", "Clinical Governance", "Patient Safety"] },
  { processCode: "HC-OT-ICU", processName: "Operation Theatre (OT) & ICU Critical Care", category: "Clinical", description: "Surgical procedures, sterile air quality, medical gas manifold & critical care protocols.", isActive: true, triggersComplianceAreas: ["OT & ICU Safety", "Infection Control", "PESO Medical Gas"] },
  { processCode: "HC-BMW", processName: "Biomedical Waste Generation & Segregation", category: "Environment", description: "Bio-Medical Waste Management Rules 2016 authorization, barcoded disposal & Form IV.", isActive: true, triggersComplianceAreas: ["Biomedical Waste", "SPCB Consent"] },
  { processCode: "HC-PHARM", processName: "In-House Pharmacy & Narcotic/Schedule H1 Drugs", category: "Pharmacy", description: "Retail/wholesale drug license, NDPS Schedule X/H1 register & PvPI ADR reporting.", isActive: true, triggersComplianceAreas: ["Pharmacy & Controlled Drugs"] },
  { processCode: "HC-DIAG", processName: "Diagnostic Pathology & Imaging (X-Ray / CT / USG)", category: "Diagnostics", description: "NABL/ISO 15189 lab QA, AERB radiation safety (eLORA) & PCPNDT Form F.", isActive: true, triggersComplianceAreas: ["Medical Equipment", "AERB", "PCPNDT"] },
  { processCode: "HC-BLOOD", processName: "Blood Bank / Blood Storage Centre", category: "Clinical", description: "CDSCO/SBTC blood storage license, NBTC norms & hemovigilance.", isActive: false, triggersComplianceAreas: ["Blood Bank / Blood Storage"] },
  { processCode: "HC-EHR", processName: "Digital EHR, Telemedicine & ABDM Integration", category: "Data & IT", description: "DPDP Act 2023 consent, CERT-In 180-day logs, ABDM HFR/HPR & Telemedicine guidelines.", isActive: true, triggersComplianceAreas: ["Medical Records & Data Privacy"] },
  { processCode: "HC-FIRE", processName: "Multi-Storey Facility, Lifts & DG Backup Power", category: "Infrastructure", description: "State Fire NOC, electrical safety audit, lift license & noise/emission compliance.", isActive: true, triggersComplianceAreas: ["Fire, Building & Infrastructure"] },
];

const MANUFACTURING_PROCESS_CATALOGUE: BusinessProcessItem[] = [
  { processCode: "MFG-FACTORY", processName: "Industrial Manufacturing & Plant Operations", category: "Operations", description: "Factories Act 1948 license, shift registers, machinery guarding & safety committee.", isActive: true, triggersComplianceAreas: ["Operations & Production", "EHS", "Licensing"] },
  { processCode: "MFG-ENV", processName: "Air Emissions, Wastewater (ETP/STP) & Hazardous Waste", category: "EHS", description: "SPCB Consent to Operate (CTO), Hazardous Waste Authorization & Form V Environmental Statement.", isActive: true, triggersComplianceAreas: ["EHS", "ESG & Sustainability"] },
  { processCode: "MFG-CONTRACT", processName: "Contract Labour & Multi-Shift Workforce (>20 Workers)", category: "Labour & HR", description: "CLRA registration, EPF/ESIC remittances, minimum wages, POSH IC & statutory registers.", isActive: true, triggersComplianceAreas: ["Labour & HR"] },
  { processCode: "MFG-GST-TAX", processName: "B2B Invoicing, E-Invoicing & Multi-State GST", category: "Finance & Tax", description: "GSTR-1/3B/9/9C reconciliations, TDS/TCS filings & statutory financial audit.", isActive: true, triggersComplianceAreas: ["Taxation & GST", "Finance & Accounting"] },
  { processCode: "MFG-EXPORT", processName: "Export / Import & Customs Clearance", category: "Trade", description: "IEC compliance, LUT/bond, shipping bills, RoDTEP & FEMA export realization.", isActive: false, triggersComplianceAreas: ["Supply Chain & Export/Import"] },
  { processCode: "MFG-CHEM", processName: "Hazardous Chemicals, Boilers or Explosives Storage", category: "Safety", description: "MSIHC Rules, PESO storage license, IBR boiler certificate & onsite emergency plan.", isActive: false, triggersComplianceAreas: ["EHS", "Licensing & Permits"] },
  { processCode: "MFG-IT", processName: "ERP, Customer/Employee Personal Data & Cloud Systems", category: "IT & Privacy", description: "DPDP Act 2023 notices, CERT-In incident reporting & ISO 27001 access controls.", isActive: true, triggersComplianceAreas: ["IT & Cybersecurity", "Data Privacy"] },
  { processCode: "MFG-QA", processName: "ISO Quality Management & Calibration Controls", category: "Quality", description: "ISO 9001 QMS audits, BIS/product standards & measuring equipment calibration.", isActive: true, triggersComplianceAreas: ["Quality Management"] },
];

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getStoredToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

export function useOrganizationSetup() {
  const { company, user, refreshUser } = useAuth();
  const industryMode = detectIndustryMode(company, user);
  const defaultFacilityKey = normalizeFacilityKey(company);

  const activeFunctions = useMemo(
    () => (industryMode === "healthcare" ? getFunctionsForFacility(defaultFacilityKey) : FUNCTION_CATEGORIES),
    [industryMode, defaultFacilityKey]
  );

  const buildDefaultState = useCallback((): OrganizationSetupState => {
    const isHc = industryMode === "healthcare";
    const orgName = company?.companyName || user?.companyName || "";
    const stateName = company?.state || "Tamil Nadu";
    const cityName = company?.city || "";

    const defaultFacilities: FacilityItem[] = [
      {
        id: "fac-primary",
        facilityName: orgName ? `${orgName} — Main ${isHc ? "Hospital Campus" : "Facility"}` : `Main ${isHc ? "Hospital" : "Plant"}`,
        facilityCode: isHc ? "HOSP-01" : "PLT-01",
        facilityType: isHc ? "Private Multi-Specialty Hospital" : "Manufacturing Plant",
        state: stateName,
        city: cityName,
        headcount: Number(company?.employeeCount) || (isHc ? 250 : 120),
        bedCapacity: isHc ? 150 : 0,
        isPrimary: true,
      },
    ];

    const defaultDepts: DepartmentItem[] = activeFunctions.slice(0, 6).map((fn, idx) => ({
      id: `dept-${idx + 1}`,
      departmentName: fn.defaultDepartment || fn.shortName,
      functionKey: fn.key,
      headName: idx === 0 ? user?.fullName || "" : "",
      headEmail: idx === 0 ? user?.email || "" : "",
    }));

    const defaultRegs: StatutoryRegItem[] = isHc
      ? [
          { id: "reg-1", registrationType: "Clinical Establishment Registration (CEA)", registrationNumber: "", issuingAuthority: "State Directorate of Medical Services", validFrom: "", validUntil: "", status: "Pending" },
          { id: "reg-2", registrationType: "Bio-Medical Waste (BMW) Authorization", registrationNumber: "", issuingAuthority: "State Pollution Control Board (SPCB)", validFrom: "", validUntil: "", status: "Pending" },
          { id: "reg-3", registrationType: "Fire Safety NOC", registrationNumber: "", issuingAuthority: "State Fire & Rescue Services", validFrom: "", validUntil: "", status: "Pending" },
        ]
      : [
          { id: "reg-1", registrationType: "GST Registration (GSTIN)", registrationNumber: "", issuingAuthority: "CBIC / State GST", validFrom: "", validUntil: "", status: "Pending" },
          { id: "reg-2", registrationType: "Factory License / Shops & Establishment", registrationNumber: "", issuingAuthority: "Directorate of Industrial Safety / Labour Dept", validFrom: "", validUntil: "", status: "Pending" },
          { id: "reg-3", registrationType: "EPF & ESIC Establishment Code", registrationNumber: "", issuingAuthority: "EPFO / ESIC", validFrom: "", validUntil: "", status: "Pending" },
        ];

    const defaultRaci: RoleRaciItem[] = activeFunctions.map((fn) => ({
      functionKey: fn.key,
      functionName: fn.shortName,
      responsibleRole: fn.responsibleRole || "FO",
      accountableRole: fn.accountableRole || "DH",
      consultedRole: "LEG",
      informedRole: fn.reviewerRole || "CCO",
      approvalRequired: true,
    }));

    const defaultKeyPersons: KeyPersonItem[] = [
      {
        id: "kp-1",
        fullName: user?.fullName || "Primary Compliance Lead",
        email: user?.email || "",
        phone: user?.mobileNumber || "",
        statutoryRole: isHc ? "Medical Superintendent / CCO" : "Chief Compliance Officer / Occupier",
        departmentName: isHc ? "Clinical Governance" : "Compliance & Legal",
        functionKeys: activeFunctions.slice(0, 4).map((f) => f.key),
        jiraAccountId: "",
        isPrimary: true,
      },
    ];

    return {
      orgConfig: {
        legalName: orgName,
        tradeName: orgName,
        registrationType: company?.businessRegistrationType || "Private Limited Company (Pvt Ltd)",
        cinOrRegNo: "",
        panNumber: "",
        gstinPrimary: "",
        officialWebsite: company?.officialWebsite || "",
        country: company?.country || "India",
        state: stateName,
        city: cityName,
        industryMode,
        industrySector: company?.industrySector || (isHc ? "Healthcare & Pharmaceuticals" : "Manufacturing & Industrial"),
        subIndustry: company?.subIndustry || "",
        facilityClassification: isHc ? defaultFacilityKey : "",
        employeeCount: Number(company?.employeeCount) || 100,
        annualTurnoverBand: "₹25 Cr – ₹100 Cr",
        fyStartMonth: 4,
        currency: "INR",
      },
      facilities: defaultFacilities,
      departments: defaultDepts,
      registrations: defaultRegs,
      processes: isHc ? HEALTHCARE_PROCESS_CATALOGUE : MANUFACTURING_PROCESS_CATALOGUE,
      rolesRaci: defaultRaci,
      keyPersons: defaultKeyPersons,
      notifications: {
        emailEnabled: true,
        inAppEnabled: true,
        webhookEnabled: false,
        webhookUrl: "",
        reminderDays: [30, 15, 7, 1],
        escalationL1Role: "Responsible Owner",
        escalationL2Role: "Department Head",
        escalationL3Role: isHc ? "Medical Superintendent / CCO" : "Chief Compliance Officer / CEO",
        escalationAfterDaysL2: 3,
        escalationAfterDaysL3: 7,
        digestFrequency: "Weekly",
      },
      discoveredObligations: [],
    };
  }, [industryMode, company, user, activeFunctions, defaultFacilityKey]);

  const [state, setState] = useState<OrganizationSetupState>(() => buildDefaultState());
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Load persisted setup state on mount
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/setup/state", {
          credentials: "include",
          headers: authHeaders(),
        }).catch(() => null);
        if (res?.ok) {
          const json = await res.json().catch(() => null);
          if (active && json?.success && json.setupState) {
            const defaults = buildDefaultState();
            setState({
              ...defaults,
              ...json.setupState,
              orgConfig: { ...defaults.orgConfig, ...(json.setupState.orgConfig || {}) },
              notifications: { ...defaults.notifications, ...(json.setupState.notifications || {}) },
            });
            setLoading(false);
            return;
          }
        }
        if (active) setState(buildDefaultState());
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [buildDefaultState]);

  // Compute real-time Setup Readiness across Modules 1–6
  const readinessChecks: ReadinessCheckItem[] = useMemo(() => {
    const c = state.orgConfig;
    const m1Missing: string[] = [];
    if (!c.legalName.trim()) m1Missing.push("Legal Organization Name");
    if (!c.state.trim()) m1Missing.push("Registered State / Jurisdiction");
    if (!c.registrationType.trim()) m1Missing.push("Legal Entity Type");
    const m1Score = Math.round(((3 - m1Missing.length) / 3) * 20);

    const m2Missing: string[] = [];
    if (state.facilities.length === 0) m2Missing.push("At least 1 Facility / Location");
    if (state.departments.length === 0) m2Missing.push("At least 1 Department");
    const filledRegs = state.registrations.filter((r) => r.registrationNumber.trim().length >= 3).length;
    if (filledRegs === 0) m2Missing.push("At least 1 Statutory Registration Number");
    const m2Score = Math.round(((3 - m2Missing.length) / 3) * 20);

    const activeProcs = state.processes.filter((p) => p.isActive).length;
    const m3Missing = activeProcs === 0 ? ["Activate at least 1 applicable business process"] : [];
    const m3Score = activeProcs > 0 ? 15 : 0;

    const assignedRaci = state.rolesRaci.filter((r) => r.responsibleRole && r.accountableRole).length;
    const m4Missing = assignedRaci === 0 ? ["Configure RACI ownership for compliance functions"] : [];
    const m4Score = assignedRaci > 0 ? 15 : 0;

    const validPersons = state.keyPersons.filter((p) => p.fullName.trim() && p.email.trim()).length;
    const m5Missing = validPersons === 0 ? ["Add at least 1 Key Statutory Person with email"] : [];
    const m5Score = validPersons > 0 ? 15 : 0;

    const n = state.notifications;
    const m6Missing: string[] = [];
    if (!n.emailEnabled && !n.inAppEnabled && !n.webhookEnabled) m6Missing.push("Enable at least 1 alert channel");
    if (!n.reminderDays || n.reminderDays.length === 0) m6Missing.push("Configure reminder cadence");
    const m6Score = m6Missing.length === 0 ? 15 : 5;

    return [
      { stepKey: "organization", stepTitle: "Organization Configuration", passed: m1Missing.length === 0, score: m1Score, maxScore: 20, summary: `${c.legalName || "Unnamed"} · ${c.state || "India"} · FY starts M${c.fyStartMonth}`, missingItems: m1Missing },
      { stepKey: "master-data", stepTitle: "Master Data Collection", passed: m2Missing.length === 0, score: m2Score, maxScore: 20, summary: `${state.facilities.length} facilities · ${state.departments.length} depts · ${filledRegs}/${state.registrations.length} registrations`, missingItems: m2Missing },
      { stepKey: "processes", stepTitle: "Business Process Setup", passed: m3Missing.length === 0, score: m3Score, maxScore: 15, summary: `${activeProcs} of ${state.processes.length} operational triggers active`, missingItems: m3Missing },
      { stepKey: "roles", stepTitle: "Roles & Responsibilities", passed: m4Missing.length === 0, score: m4Score, maxScore: 15, summary: `${assignedRaci} functions mapped with RACI & approval gates`, missingItems: m4Missing },
      { stepKey: "key-persons", stepTitle: "Key Persons & Ownership", passed: m5Missing.length === 0, score: m5Score, maxScore: 15, summary: `${validPersons} statutory key person(s) configured`, missingItems: m5Missing },
      { stepKey: "notifications", stepTitle: "Notifications & Alerts", passed: m6Missing.length === 0, score: m6Score, maxScore: 15, summary: `T-${n.reminderDays.join(" / T-")}d cadence · ${n.digestFrequency} digest`, missingItems: m6Missing },
    ];
  }, [state]);

  const readinessScore = useMemo(
    () => readinessChecks.reduce((acc, c) => acc + c.score, 0),
    [readinessChecks]
  );

  // Rule-driven Compliance Discovery Engine (Module 8)
  const discoveredPreview: DiscoveredObligationItem[] = useMemo(() => {
    const savedOverrideMap = new Map(
      (state.discoveredObligations || []).map((o) => [o.templateId, o])
    );
    const activeProcCodes = new Set(
      state.processes.filter((p) => p.isActive).map((p) => p.processCode)
    );
    const primaryOwnerEmail = state.keyPersons[0]?.email || user?.email || "";

    if (industryMode === "healthcare") {
      const facKey = (state.orgConfig.facilityClassification || defaultFacilityKey) as HealthcareFacilityKey;
      const fnMap = new Map(getFunctionsForFacility(facKey).map((f) => [f.key, f.shortName]));
      return getObligationsForFacility(facKey).map((tpl) => {
        const override = savedOverrideMap.get(tpl.templateId);
        const nameLower = `${tpl.complianceName} ${tpl.functionKey}`.toLowerCase();
        let autoStatus: DiscoveredObligationItem["applicabilityStatus"] = "Applicable";
        let reason = `Applicable to ${facKey.replace(/-/g, " ")} based on active clinical profile.`;

        if (nameLower.includes("blood") && !activeProcCodes.has("HC-BLOOD")) {
          autoStatus = "Conditional";
          reason = "Blood Bank / Storage process is toggled OFF in Business Process Setup.";
        } else if (nameLower.includes("pharmacy") && !activeProcCodes.has("HC-PHARM")) {
          autoStatus = "Conditional";
          reason = "In-House Pharmacy process is toggled OFF in Business Process Setup.";
        } else if ((nameLower.includes("ot") || nameLower.includes("icu")) && !activeProcCodes.has("HC-OT-ICU")) {
          autoStatus = "Conditional";
          reason = "OT & ICU Critical Care process is toggled OFF in Business Process Setup.";
        }

        const iso = resolveIsoStandard(tpl.functionKey, tpl.complianceName, tpl.actAndRule, facKey);
        return {
          templateId: tpl.templateId,
          complianceName: tpl.complianceName,
          functionKey: tpl.functionKey,
          functionName: fnMap.get(tpl.functionKey) || tpl.department,
          actAndRule: tpl.actAndRule,
          frequency: tpl.defaultPeriodicity,
          criticality: tpl.riskClassification,
          isoStandard: iso.isoStandard,
          applicabilityStatus: override?.applicabilityStatus || autoStatus,
          applicabilityReason: override?.applicabilityReason || reason,
          ownerEmail: override?.ownerEmail || primaryOwnerEmail,
        };
      });
    }

    const fnMap = new Map(FUNCTION_CATEGORIES.map((f) => [f.key, f.shortName]));
    return FUNCTION_COMPLIANCE_CATALOGUE.map((tpl) => {
      const override = savedOverrideMap.get(tpl.templateId);
      const ev = evaluateTemplateApplicability(tpl, company, []);
      let autoStatus: DiscoveredObligationItem["applicabilityStatus"] = ev.applicable
        ? "Applicable"
        : "Not Applicable";
      let reason = ev.applicabilityReason;

      if (tpl.functionKey === "supply-chain-exim" && !activeProcCodes.has("MFG-EXPORT")) {
        autoStatus = "Conditional";
        reason = "Export/Import process is currently OFF in Business Process Setup.";
      }

      const iso = resolveIsoStandard(tpl.functionKey, tpl.complianceName, tpl.actAndRule);
      return {
        templateId: tpl.templateId,
        complianceName: tpl.complianceName,
        functionKey: tpl.functionKey,
        functionName: fnMap.get(tpl.functionKey) || tpl.department,
        actAndRule: tpl.actAndRule,
        frequency: tpl.defaultPeriodicity,
        criticality: tpl.riskClassification,
        isoStandard: iso.isoStandard,
        applicabilityStatus: override?.applicabilityStatus || autoStatus,
        applicabilityReason: override?.applicabilityReason || reason,
        ownerEmail: override?.ownerEmail || primaryOwnerEmail,
      };
    });
  }, [state.discoveredObligations, state.processes, state.keyPersons, state.orgConfig.facilityClassification, industryMode, defaultFacilityKey, company, user]);

  const saveSetupState = useCallback(
    async (nextState: OrganizationSetupState, message = "Setup changes saved") => {
      setState(nextState);
      setSaving(true);
      setLastSavedMsg(null);
      try {
        const res = await fetch("/api/setup/state", {
          method: "PUT",
          credentials: "include",
          headers: authHeaders(),
          body: JSON.stringify({
            ...nextState,
            readinessScore,
          }),
        });
        if (res.ok) {
          setLastSavedMsg(message);
          refreshUser().catch(() => null);
        }
      } finally {
        setSaving(false);
      }
    },
    [readinessScore, refreshUser]
  );

  const activateDiscovery = useCallback(
    async (obligationsToActivate: DiscoveredObligationItem[]) => {
      setSaving(true);
      setLastSavedMsg(null);
      try {
        const res = await fetch("/api/setup/activate-discovery", {
          method: "POST",
          credentials: "include",
          headers: authHeaders(),
          body: JSON.stringify({ obligations: obligationsToActivate }),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          setState((prev) => ({
            ...prev,
            discoveredObligations: obligationsToActivate,
            discoveryActivatedAt: json.activatedAt,
          }));
          setLastSavedMsg(
            `Activated ${obligationsToActivate.filter((o) => o.applicabilityStatus === "Applicable").length} applicable obligations across GOVENICS.`
          );
          return true;
        }
        return false;
      } finally {
        setSaving(false);
      }
    },
    []
  );

  return {
    state,
    setState,
    industryMode,
    activeFunctions,
    readinessChecks,
    readinessScore,
    discoveredPreview,
    loading,
    saving,
    lastSavedMsg,
    saveSetupState,
    activateDiscovery,
    user,
  };
}
