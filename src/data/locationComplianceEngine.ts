// src/data/locationComplianceEngine.ts
// GOVENICS Multi-Jurisdiction (Country + State) Statutory Compliance Engine
// Dynamically resolves verified Country-level and State-specific statutory obligations
// (e.g., Tamil Nadu, Kerala, Karnataka, Maharashtra, Delhi, Telangana, Gujarat, US, UK, UAE, Singapore)
// based on the organization's registered/operating location + industry context.

import type { FunctionComplianceTemplate } from "@/data/functionComplianceCatalogue";

export interface JurisdictionProfile {
  countryKey: string;
  countryLabel: string;
  stateKey: string;
  stateLabel: string;
  city: string;
  isIndia: boolean;
  spcbAuthority: string;
  labourAuthority: string;
  fireAuthority: string;
  healthAuthority: string;
  factoryAuthority: string;
  taxAuthority: string;
  displayLabel: string;
  verifiedStatePack: boolean;
}

export const SUPPORTED_COUNTRIES: Array<{ key: string; label: string }> = [
  { key: "india", label: "India" },
  { key: "united-states", label: "United States" },
  { key: "united-kingdom", label: "United Kingdom" },
  { key: "uae", label: "United Arab Emirates" },
  { key: "singapore", label: "Singapore" },
  { key: "other", label: "Other International Jurisdiction" },
];

export const INDIA_STATES: Array<{ key: string; label: string }> = [
  { key: "tamil-nadu", label: "Tamil Nadu" },
  { key: "kerala", label: "Kerala" },
  { key: "karnataka", label: "Karnataka" },
  { key: "maharashtra", label: "Maharashtra" },
  { key: "telangana", label: "Telangana" },
  { key: "andhra-pradesh", label: "Andhra Pradesh" },
  { key: "gujarat", label: "Gujarat" },
  { key: "delhi", label: "Delhi / NCR" },
  { key: "west-bengal", label: "West Bengal" },
  { key: "uttar-pradesh", label: "Uttar Pradesh" },
  { key: "rajasthan", label: "Rajasthan" },
  { key: "punjab", label: "Punjab" },
  { key: "haryana", label: "Haryana" },
  { key: "madhya-pradesh", label: "Madhya Pradesh" },
  { key: "odisha", label: "Odisha" },
];

export const US_STATES: Array<{ key: string; label: string }> = [
  { key: "california", label: "California" },
  { key: "new-york", label: "New York" },
  { key: "texas", label: "Texas" },
  { key: "delaware", label: "Delaware" },
  { key: "florida", label: "Florida" },
  { key: "massachusetts", label: "Massachusetts" },
];

export function getStatesForCountry(countryInput?: string): Array<{ key: string; label: string }> {
  const c = normalizeCountryKey(countryInput);
  if (c === "india") return INDIA_STATES;
  if (c === "united-states") return US_STATES;
  if (c === "uae") {
    return [
      { key: "dubai", label: "Dubai" },
      { key: "abu-dhabi", label: "Abu Dhabi" },
      { key: "sharjah", label: "Sharjah" },
    ];
  }
  if (c === "united-kingdom") {
    return [
      { key: "england", label: "England" },
      { key: "scotland", label: "Scotland" },
      { key: "wales", label: "Wales" },
      { key: "northern-ireland", label: "Northern Ireland" },
    ];
  }
  if (c === "singapore") return [{ key: "singapore", label: "Singapore" }];
  return [];
}

export function normalizeCountryKey(input?: string | null): string {
  const raw = String(input || "").trim().toLowerCase();
  if (!raw || raw === "in" || raw.includes("india")) return "india";
  if (raw === "us" || raw === "usa" || raw.includes("united states") || raw.includes("america")) return "united-states";
  if (raw === "uk" || raw === "gb" || raw.includes("united kingdom") || raw.includes("britain") || raw.includes("england")) return "united-kingdom";
  if (raw === "ae" || raw === "uae" || raw.includes("emirates") || raw.includes("dubai") || raw.includes("abu dhabi")) return "uae";
  if (raw === "sg" || raw.includes("singapore")) return "singapore";
  return "other";
}

export function normalizeStateKey(input?: string | null): string {
  const raw = String(input || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "tn" || raw.includes("tamil")) return "tamil-nadu";
  if (raw === "kl" || raw.includes("kerala") || raw.includes("kerela")) return "kerala";
  if (raw === "ka" || raw.includes("karnataka") || raw.includes("bengaluru") || raw.includes("bangalore")) return "karnataka";
  if (raw === "mh" || raw.includes("maharashtra") || raw.includes("mumbai") || raw.includes("pune")) return "maharashtra";
  if (raw === "ts" || raw === "tg" || raw.includes("telangana") || raw.includes("hyderabad")) return "telangana";
  if (raw === "ap" || raw.includes("andhra")) return "andhra-pradesh";
  if (raw === "gj" || raw.includes("gujarat") || raw.includes("ahmedabad") || raw.includes("surat")) return "gujarat";
  if (raw === "dl" || raw.includes("delhi") || raw.includes("ncr")) return "delhi";
  if (raw === "wb" || raw.includes("west bengal") || raw.includes("kolkata")) return "west-bengal";
  if (raw === "up" || raw.includes("uttar pradesh") || raw.includes("noida")) return "uttar-pradesh";
  if (raw === "rj" || raw.includes("rajasthan") || raw.includes("jaipur")) return "rajasthan";
  if (raw === "pb" || raw.includes("punjab")) return "punjab";
  if (raw === "hr" || raw.includes("haryana") || raw.includes("gurugram")) return "haryana";
  if (raw === "mp" || raw.includes("madhya pradesh")) return "madhya-pradesh";
  if (raw === "od" || raw === "or" || raw.includes("odisha") || raw.includes("orissa")) return "odisha";
  return raw.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const INDIA_STATE_AUTHORITIES: Record<
  string,
  {
    label: string;
    spcb: string;
    labour: string;
    fire: string;
    health: string;
    factory: string;
    tax: string;
    verified: boolean;
  }
> = {
  "tamil-nadu": {
    label: "Tamil Nadu",
    spcb: "Tamil Nadu Pollution Control Board (TNPCB)",
    labour: "Commissioner of Labour, Tamil Nadu / TN Labour Welfare Board",
    fire: "Tamil Nadu Fire and Rescue Services (TNFRS)",
    health: "Directorate of Medical & Rural Health Services (DMRHS), Tamil Nadu",
    factory: "Directorate of Industrial Safety & Health (DISH), Tamil Nadu",
    tax: "Commercial Taxes Dept. & Municipal Corporations, Tamil Nadu",
    verified: true,
  },
  kerala: {
    label: "Kerala",
    spcb: "Kerala State Pollution Control Board (KSPCB)",
    labour: "Labour Commissionerate, Kerala / Kerala Labour Welfare Fund Board",
    fire: "Kerala Fire and Rescue Services",
    health: "District Registering Authority (Kerala Clinical Establishments Council)",
    factory: "Department of Factories and Boilers, Kerala",
    tax: "Kerala State GST Dept. & Local Self-Government Bodies",
    verified: true,
  },
  karnataka: {
    label: "Karnataka",
    spcb: "Karnataka State Pollution Control Board (KSPCB)",
    labour: "Department of Labour, Karnataka (e-Karmika) / KLWF Board",
    fire: "Karnataka State Fire and Emergency Services",
    health: "District Registration Authority (KPME Act), Karnataka",
    factory: "Dept. of Factories, Boilers, Industrial Safety & Health, Karnataka",
    tax: "Department of Commercial Taxes, Karnataka (Professional Tax)",
    verified: true,
  },
  maharashtra: {
    label: "Maharashtra",
    spcb: "Maharashtra Pollution Control Board (MPCB)",
    labour: "Labour Commissionerate, Maharashtra / MLWF Board",
    fire: "Maharashtra Fire Services (Directorate of Fire Services)",
    health: "Municipal / Local Health Authority (Bombay Nursing Homes Act)",
    factory: "Directorate of Industrial Safety & Health (DISH), Maharashtra",
    tax: "Maharashtra State Tax Dept. (PTRC / PTEC)",
    verified: true,
  },
  telangana: {
    label: "Telangana",
    spcb: "Telangana Pollution Control Board (TGPCB)",
    labour: "Commissionerate of Labour, Telangana / Telangana LWF Board",
    fire: "Telangana State Disaster Response & Fire Services",
    health: "District Registering Authority (Telangana Clinical Establishments)",
    factory: "Department of Factories, Telangana",
    tax: "Commercial Taxes Department, Telangana (Professional Tax)",
    verified: true,
  },
  gujarat: {
    label: "Gujarat",
    spcb: "Gujarat Pollution Control Board (GPCB)",
    labour: "Labour & Employment Department, Gujarat / GLWF Board",
    fire: "Gujarat State Fire Prevention Services",
    health: "Gujarat Clinical Establishments Registering Authority",
    factory: "Directorate of Industrial Safety & Health (DISH), Gujarat",
    tax: "Municipal Corporations / Commercial Tax Dept., Gujarat",
    verified: true,
  },
  delhi: {
    label: "Delhi / NCR",
    spcb: "Delhi Pollution Control Committee (DPCC)",
    labour: "Labour Department, Govt. of NCT of Delhi / DLWF Board",
    fire: "Delhi Fire Service (DFS)",
    health: "Directorate General of Health Services (DGHS), NCT of Delhi",
    factory: "Chief Inspector of Factories, NCT of Delhi",
    tax: "Department of Trade & Taxes, NCT of Delhi",
    verified: true,
  },
};

export function resolveJurisdictionProfile(company?: {
  country?: string;
  state?: string;
  city?: string;
} | null): JurisdictionProfile {
  const countryKey = normalizeCountryKey(company?.country);
  const countryLabel =
    SUPPORTED_COUNTRIES.find((c) => c.key === countryKey)?.label ||
    (company?.country ? String(company.country).trim() : "India");
  const stateKey = normalizeStateKey(company?.state);
  const city = String(company?.city || "").trim();

  if (countryKey === "india") {
    const st = INDIA_STATE_AUTHORITIES[stateKey];
    const stateLabel =
      st?.label ||
      INDIA_STATES.find((s) => s.key === stateKey)?.label ||
      (company?.state ? String(company.state).trim() : "Central (All-India)");
    return {
      countryKey,
      countryLabel: "India",
      stateKey: stateKey || "central",
      stateLabel,
      city,
      isIndia: true,
      spcbAuthority: st?.spcb || `State Pollution Control Board (${stateLabel})`,
      labourAuthority: st?.labour || `State Labour Commissionerate (${stateLabel})`,
      fireAuthority: st?.fire || `State Fire & Rescue Services (${stateLabel})`,
      healthAuthority: st?.health || `State Clinical Establishments Authority (${stateLabel})`,
      factoryAuthority: st?.factory || `Chief Inspector of Factories / DISH (${stateLabel})`,
      taxAuthority: st?.tax || `State Commercial Taxes / Municipal Authority (${stateLabel})`,
      displayLabel: [city, stateLabel, "India"].filter(Boolean).join(", "),
      verifiedStatePack: Boolean(st?.verified),
    };
  }

  const stateLabel = company?.state ? String(company.state).trim() : countryLabel;
  if (countryKey === "united-states") {
    return {
      countryKey,
      countryLabel,
      stateKey: stateKey || "federal",
      stateLabel,
      city,
      isIndia: false,
      spcbAuthority: "U.S. Environmental Protection Agency (EPA) / State DEQ",
      labourAuthority: "U.S. Department of Labor (DOL) / State Labor Dept.",
      fireAuthority: "Local Fire Marshal / NFPA Authority",
      healthAuthority: "HHS OCR (HIPAA) / CMS / State Dept. of Health",
      factoryAuthority: "Occupational Safety and Health Administration (OSHA)",
      taxAuthority: "Internal Revenue Service (IRS) & State Dept. of Revenue",
      displayLabel: [city, stateLabel, "United States"].filter(Boolean).join(", "),
      verifiedStatePack: true,
    };
  }
  if (countryKey === "united-kingdom") {
    return {
      countryKey,
      countryLabel,
      stateKey: stateKey || "england",
      stateLabel,
      city,
      isIndia: false,
      spcbAuthority: "Environment Agency (UK) / SEPA",
      labourAuthority: "HM Revenue & Customs (HMRC) / ACAS",
      fireAuthority: "Local Fire & Rescue Authority (RRO 2005)",
      healthAuthority: "Care Quality Commission (CQC)",
      factoryAuthority: "Health and Safety Executive (HSE)",
      taxAuthority: "HM Revenue & Customs (HMRC) & Companies House",
      displayLabel: [city, stateLabel, "United Kingdom"].filter(Boolean).join(", "),
      verifiedStatePack: true,
    };
  }
  if (countryKey === "uae") {
    return {
      countryKey,
      countryLabel,
      stateKey: stateKey || "dubai",
      stateLabel,
      city,
      isIndia: false,
      spcbAuthority: "UAE Ministry of Climate Change & Environment (MOCCAE) / Municipality",
      labourAuthority: "Ministry of Human Resources & Emiratisation (MOHRE)",
      fireAuthority: "UAE Civil Defence",
      healthAuthority: "DHA (Dubai) / DOH (Abu Dhabi) / MOHAP",
      factoryAuthority: "MOHRE / Emirate Industrial Safety Authority",
      taxAuthority: "Federal Tax Authority (FTA)",
      displayLabel: [city, stateLabel, "UAE"].filter(Boolean).join(", "),
      verifiedStatePack: true,
    };
  }
  if (countryKey === "singapore") {
    return {
      countryKey,
      countryLabel,
      stateKey: "singapore",
      stateLabel: "Singapore",
      city: city || "Singapore",
      isIndia: false,
      spcbAuthority: "National Environment Agency (NEA)",
      labourAuthority: "Ministry of Manpower (MOM) / CPF Board",
      fireAuthority: "Singapore Civil Defence Force (SCDF)",
      healthAuthority: "Ministry of Health (MOH — HCSA)",
      factoryAuthority: "Ministry of Manpower (MOM — WSH Act)",
      taxAuthority: "Inland Revenue Authority of Singapore (IRAS) & ACRA",
      displayLabel: "Singapore",
      verifiedStatePack: true,
    };
  }

  return {
    countryKey,
    countryLabel,
    stateKey: stateKey || "national",
    stateLabel,
    city,
    isIndia: false,
    spcbAuthority: `National / Regional Environmental Authority (${countryLabel})`,
    labourAuthority: `National Labour Authority (${countryLabel})`,
    fireAuthority: `Local Fire Safety Authority (${countryLabel})`,
    healthAuthority: `National Health Regulator (${countryLabel})`,
    factoryAuthority: `Occupational Health & Safety Regulator (${countryLabel})`,
    taxAuthority: `National Tax & Corporate Registry (${countryLabel})`,
    displayLabel: [city, stateLabel, countryLabel].filter(Boolean).join(", "),
    verifiedStatePack: false,
  };
}

export interface LocationComplianceTemplate extends FunctionComplianceTemplate {
  jurisdictionScope: "State-Specific" | "Country-Specific";
  jurisdictionLabel: string;
  regulatoryAuthority: string;
}

function makeLocTpl(
  templateId: string,
  functionKey: string,
  complianceName: string,
  actAndRule: string,
  sectionRef: string,
  description: string,
  defaultPeriodicity: string,
  department: string,
  responsibleRole: string,
  accountableRole: string,
  reviewerRole: string,
  riskClassification: FunctionComplianceTemplate["riskClassification"],
  evidenceRequirement: string,
  jurisdictionScope: "State-Specific" | "Country-Specific",
  jurisdictionLabel: string,
  regulatoryAuthority: string,
  verifiedStatutoryRule = true,
  applicabilityCriteria: FunctionComplianceTemplate["applicabilityCriteria"] = { universal: true }
): LocationComplianceTemplate {
  return {
    templateId,
    functionKey,
    complianceName,
    actAndRule,
    sectionRef,
    description,
    defaultPeriodicity,
    defaultDueRule: `${defaultPeriodicity} statutory cycle (${jurisdictionLabel})`,
    department,
    responsibleRole,
    accountableRole,
    reviewerRole,
    riskClassification,
    priorityTier: riskClassification === "Critical" ? "Priority 1" : riskClassification === "High" ? "Priority 2" : "Priority 3",
    formRef: sectionRef,
    penaltyForDelay: `As prescribed under ${actAndRule} (${jurisdictionLabel})`,
    reminderSchedule: "T-30 / T-15 / T-7 / T-1",
    evidenceRequirement,
    applicabilityCriteria,
    verifiedStatutoryRule,
    jurisdictionScope,
    jurisdictionLabel,
    regulatoryAuthority,
  };
}

/**
 * Return verified location-specific (State + Country) statutory compliance obligations
 * tailored to the organization's registered/operating jurisdiction and industry mode.
 */
export function getLocationSpecificTemplates(
  company?: {
    country?: string;
    state?: string;
    city?: string;
    industrySector?: string;
    subIndustry?: string;
  } | null,
  industryMode: "healthcare" | "factory" | "other" = "other"
): LocationComplianceTemplate[] {
  const jp = resolveJurisdictionProfile(company);
  const isHealthcare = industryMode === "healthcare";
  const isFactory = industryMode === "factory";

  // ── 1. INDIA — STATE-SPECIFIC STATUTES ────────────────────────────────────
  if (jp.isIndia) {
    if (jp.stateKey === "tamil-nadu") {
      const list: LocationComplianceTemplate[] = [
        makeLocTpl(
          "LOC-TN-01",
          "labour-hr",
          "Tamil Nadu Shops & Establishments Registration & Annual Return",
          "Tamil Nadu Shops and Establishments Act, 1947 & Rules, 1948",
          "Sec. 4 / Form A & Form Z",
          "Maintain valid TN S&E registration certificate, display statutory notices/working hours, and file annual returns with Commissioner of Labour, Tamil Nadu.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "High",
          "TN S&E Registration Certificate, Form Z Annual Return receipt, statutory display boards",
          "State-Specific",
          "Tamil Nadu, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-TN-02",
          "labour-hr",
          "Tamil Nadu Labour Welfare Fund (TNLWF) Annual Contribution",
          "Tamil Nadu Labour Welfare Fund Act, 1972",
          "Sec. 15 / Rule 11A (Due Jan 31)",
          "Remit annual employer & employee TNLWF contributions for all covered employees in Tamil Nadu establishments to the TN Labour Welfare Board.",
          "Annual",
          "HR & Payroll",
          "FO",
          "DH",
          "CM",
          "Medium",
          "TNLWF online payment challan, employee contribution statement",
          "State-Specific",
          "Tamil Nadu, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-TN-03",
          "taxation-gst",
          "Tamil Nadu Professional Tax (Half-Yearly Municipal Return)",
          "Tamil Nadu Town Panchayats, Municipalities & Municipal Corporations Rules",
          "Half-Yearly (Sep 30 & Mar 31)",
          "Deduct slab-wise Professional Tax from Tamil Nadu payroll and remit half-yearly to Greater Chennai Corporation / respective local municipality.",
          "Half-Yearly",
          "Finance & Payroll",
          "FO",
          "DH",
          "CCO",
          "High",
          "TN Municipal Professional Tax payment receipts & employee slab schedule",
          "State-Specific",
          "Tamil Nadu, India",
          jp.taxAuthority
        ),
        makeLocTpl(
          "LOC-TN-04",
          "ehs",
          "TNPCB Consent to Operate (CTO) & Waste Authorization",
          "Water Act 1974, Air Act 1981 & TNPCB Consent Guidelines",
          "Sec. 25 Water Act / Sec. 21 Air Act (OCMMS TN)",
          "Maintain valid Tamil Nadu Pollution Control Board (TNPCB) CTE/CTO and applicable BMW/Hazardous Waste authorization via OCMMS Tamil Nadu portal.",
          "Annual",
          "EHS & Facilities",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Valid TNPCB CTO order, Form IV Annual Waste Return, OCMMS renewal acknowledgement",
          "State-Specific",
          "Tamil Nadu, India",
          jp.spcbAuthority
        ),
        makeLocTpl(
          "LOC-TN-05",
          "licensing-permits",
          "Tamil Nadu Fire & Rescue Services (TNFRS) Fire Safety NOC",
          "Tamil Nadu Fire Service Act, 1985 & NBC Part IV",
          "TNFRS Fire License / Annual Renewal",
          "Obtain and renew Fire & Rescue Services NOC for premises in Tamil Nadu with verified hydrant, sprinkler, extinguisher, and evacuation drill records.",
          "Annual",
          "Facilities & EHS",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Valid TNFRS Fire Safety NOC certificate, fire equipment AMC & mock drill log",
          "State-Specific",
          "Tamil Nadu, India",
          jp.fireAuthority
        ),
        makeLocTpl(
          "LOC-TN-06",
          "labour-hr",
          "Tamil Nadu National & Festival Holidays Declaration (Form V)",
          "Tamil Nadu Industrial Establishments (National, Festival and Special Holidays) Act, 1958",
          "Sec. 3 & Rule 5 (Form V)",
          "Submit annual list of National & Festival Holidays in Form V to the Inspector of Labour, Tamil Nadu and display on notice board.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "Low",
          "Approved Form V holiday list & acknowledgement from Inspector of Labour, TN",
          "State-Specific",
          "Tamil Nadu, India",
          jp.labourAuthority
        ),
      ];
      if (isHealthcare) {
        list.push(
          makeLocTpl(
            "LOC-TN-HC-01",
            "licensing-permits",
            "Tamil Nadu Clinical Establishments (Regulation) Registration",
            "Tamil Nadu Clinical Establishments (Regulation) Act, 1997 & Rules, 2018",
            "Sec. 3 & 5 (DMRHS Tamil Nadu)",
            "Maintain active state clinical establishment registration with Directorate of Medical & Rural Health Services (DMRHS), Tamil Nadu, including bed capacity, biomedical waste linkage, and display of tariff/charter.",
            "Annual",
            "Medical Administration & Compliance",
            "FO",
            "CCO",
            "CM",
            "Critical",
            "Valid TN CEA Registration Certificate, DMRHS inspection compliance report",
            "State-Specific",
            "Tamil Nadu, India",
            jp.healthAuthority
          )
        );
      }
      if (isFactory) {
        list.push(
          makeLocTpl(
            "LOC-TN-FAC-01",
            "operations-production",
            "Tamil Nadu Factories Licence Renewal & Combined Annual Return (DISH TN)",
            "Factories Act, 1948 & Tamil Nadu Factories Rules, 1950",
            "Rule 7 & Rule 100 (Form 22 — DISH TN Portal)",
            "Renew Factory Licence via DISH Tamil Nadu portal, maintain stability & pressure vessel certificates, and submit Combined Annual Return (Form 22) by Jan 31.",
            "Annual",
            "Operations & EHS",
            "FO",
            "DH",
            "CM",
            "Critical",
            "DISH TN Factory Licence certificate, Form 22 filing receipt, structural stability certificate",
            "State-Specific",
            "Tamil Nadu, India",
            jp.factoryAuthority
          )
        );
      }
      return list;
    }

    if (jp.stateKey === "kerala") {
      const list: LocationComplianceTemplate[] = [
        makeLocTpl(
          "LOC-KL-01",
          "labour-hr",
          "Kerala Shops & Commercial Establishments Registration & Renewal",
          "Kerala Shops and Commercial Establishments Act, 1960 & Rules, 1961",
          "Sec. 5A (LC Kerala Online Portal)",
          "Maintain valid Kerala Shops & Commercial Establishments registration certificate, statutory registers, and annual renewal via Labour Commissionerate Kerala.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "High",
          "Kerala S&CE Registration Certificate, annual renewal receipt & muster roll",
          "State-Specific",
          "Kerala, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-KL-02",
          "labour-hr",
          "Kerala Labour Welfare Fund (KLWF) Half-Yearly Contribution",
          "Kerala Labour Welfare Fund Act, 1975",
          "Sec. 15 (Due July 15 & Jan 15)",
          "Remit half-yearly employer and employee contributions to the Kerala Labour Welfare Fund Board for all covered Kerala establishments.",
          "Half-Yearly",
          "HR & Payroll",
          "FO",
          "DH",
          "CM",
          "Medium",
          "KLWF half-yearly payment challan & employee contribution return",
          "State-Specific",
          "Kerala, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-KL-03",
          "taxation-gst",
          "Kerala Local Body Profession Tax (Half-Yearly Return)",
          "Kerala Municipality Act, 1994 / Kerala Panchayat Raj Act, 1994",
          "Half-Yearly (Aug 31 & Feb 28)",
          "Deduct half-yearly Profession Tax for Kerala employees and file returns with the respective Municipal Corporation / Municipality / Grama Panchayat.",
          "Half-Yearly",
          "Finance & Payroll",
          "FO",
          "DH",
          "CCO",
          "High",
          "Kerala LSGD Profession Tax receipt & employee deduction statement",
          "State-Specific",
          "Kerala, India",
          jp.taxAuthority
        ),
        makeLocTpl(
          "LOC-KL-04",
          "ehs",
          "KSPCB Integrated Consent to Operate & Waste Authorization",
          "Water Act 1974, Air Act 1981 & Kerala SPCB OCMMS",
          "Integrated CTO & BMW/Hazardous Waste Authorization",
          "Maintain valid Kerala State Pollution Control Board (KSPCB) Integrated Consent to Operate and applicable waste authorizations via KSPCB OCMMS.",
          "Annual",
          "EHS & Facilities",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Valid KSPCB Integrated CTO certificate, Annual Waste Return & effluent test report",
          "State-Specific",
          "Kerala, India",
          jp.spcbAuthority
        ),
        makeLocTpl(
          "LOC-KL-05",
          "licensing-permits",
          "Kerala Fire & Rescue Services Fire Safety NOC",
          "Kerala Municipality Building Rules (KMBR) & Kerala Fire & Rescue Services",
          "Annual Fire Safety Certificate Renewal",
          "Obtain and annually renew Fire Safety NOC from Kerala Fire & Rescue Services with inspected fire protection equipment and evacuation logs.",
          "Annual",
          "Facilities & EHS",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Kerala Fire & Rescue Services NOC certificate & annual inspection checklist",
          "State-Specific",
          "Kerala, India",
          jp.fireAuthority
        ),
        makeLocTpl(
          "LOC-KL-06",
          "labour-hr",
          "Kerala National & Festival Holidays Declaration",
          "Kerala Industrial Establishments (National and Festival Holidays) Act, 1958",
          "Sec. 3 & Rule 4",
          "File and display the approved annual list of National & Festival Holidays (including state-notified holidays) with the Kerala Labour Inspector.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "Low",
          "Approved Kerala NFH holiday list & Inspector acknowledgement",
          "State-Specific",
          "Kerala, India",
          jp.labourAuthority
        ),
      ];
      if (isHealthcare) {
        list.push(
          makeLocTpl(
            "LOC-KL-HC-01",
            "licensing-permits",
            "Kerala Clinical Establishments Registration & Standards Compliance",
            "Kerala Clinical Establishments (Registration and Regulation) Act, 2018",
            "Sec. 14 & 16 (District Registering Authority)",
            "Maintain valid registration under the Kerala Clinical Establishments Act 2018, publish rates/services charter, and comply with minimum clinical standards.",
            "Annual",
            "Medical Administration & Compliance",
            "FO",
            "CCO",
            "CM",
            "Critical",
            "Kerala CEA Registration Certificate, displayed service tariff & minimum standards checklist",
            "State-Specific",
            "Kerala, India",
            jp.healthAuthority
          )
        );
      }
      if (isFactory) {
        list.push(
          makeLocTpl(
            "LOC-KL-FAC-01",
            "operations-production",
            "Kerala Factories & Boilers Licence Renewal & Annual Return",
            "Factories Act, 1948 & Kerala Factories Rules, 1957",
            "Rule 7 & Rule 122 (Dept. of Factories & Boilers, Kerala)",
            "Renew Factory Licence through the Department of Factories and Boilers, Kerala, and submit annual factory safety & employment returns.",
            "Annual",
            "Operations & EHS",
            "FO",
            "DH",
            "CM",
            "Critical",
            "Kerala Factory Licence, Boiler inspection certificate & Annual Return receipt",
            "State-Specific",
            "Kerala, India",
            jp.factoryAuthority
          )
        );
      }
      return list;
    }

    if (jp.stateKey === "karnataka") {
      const list: LocationComplianceTemplate[] = [
        makeLocTpl(
          "LOC-KA-01",
          "labour-hr",
          "Karnataka Shops & Commercial Establishments Registration & Form U Return",
          "Karnataka Shops and Commercial Establishments Act, 1961",
          "Sec. 4 & Rule 24 (e-Karmika Form U)",
          "Maintain Karnataka S&CE registration certificate and file Combined Annual Return (Form U) via e-Karmika portal by Jan 31.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "High",
          "e-Karmika Registration Certificate & Form U filing receipt",
          "State-Specific",
          "Karnataka, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-KA-02",
          "taxation-gst",
          "Karnataka Professional Tax (PT) Monthly/Annual Return",
          "Karnataka Tax on Professions, Trades, Callings and Employments Act, 1976",
          "Sec. 6 (PT Registration & Return — 20th of month)",
          "Deduct Karnataka Professional Tax from employee salaries and file monthly/annual PT returns on the Karnataka Commercial Taxes portal.",
          "Monthly",
          "Finance & Payroll",
          "FO",
          "DH",
          "CCO",
          "High",
          "Karnataka PT Enrolment/Registration certificates & monthly PT payment challans",
          "State-Specific",
          "Karnataka, India",
          jp.taxAuthority
        ),
        makeLocTpl(
          "LOC-KA-03",
          "labour-hr",
          "Karnataka Labour Welfare Fund (KLWF) Annual Contribution",
          "Karnataka Labour Welfare Fund Act, 1965",
          "Sec. 7A (Due Jan 15)",
          "Remit annual employer & employee KLWF contributions online to the Karnataka Labour Welfare Board.",
          "Annual",
          "HR & Payroll",
          "FO",
          "DH",
          "CM",
          "Medium",
          "KLWF online receipt & employee contribution schedule",
          "State-Specific",
          "Karnataka, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-KA-04",
          "ehs",
          "Karnataka SPCB Consent to Operate (CTO) & Waste Authorization",
          "Water Act 1974, Air Act 1981 & KSPCB XGN Portal",
          "KSPCB Consent & BMW/Hazardous Waste Rules",
          "Maintain active KSPCB Consent for Operation (CFO) and annual environmental/waste returns on the KSPCB XGN portal.",
          "Annual",
          "EHS & Facilities",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Valid KSPCB CFO order & annual Form IV / Form V returns",
          "State-Specific",
          "Karnataka, India",
          jp.spcbAuthority
        ),
        makeLocTpl(
          "LOC-KA-05",
          "licensing-permits",
          "Karnataka State Fire & Emergency Services NOC",
          "Karnataka Fire Force Act, 1964 & NBC Part IV",
          "Fire Safety Compliance Certificate",
          "Maintain valid Karnataka Fire & Emergency Services NOC and bi-annual fire safety inspection compliance.",
          "Annual",
          "Facilities & EHS",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Karnataka Fire NOC & annual fire audit compliance certificate",
          "State-Specific",
          "Karnataka, India",
          jp.fireAuthority
        ),
      ];
      if (isHealthcare) {
        list.push(
          makeLocTpl(
            "LOC-KA-HC-01",
            "licensing-permits",
            "Karnataka Private Medical Establishments (KPME) Registration",
            "Karnataka Private Medical Establishments Act, 2007 (Amended 2017)",
            "Sec. 3 & 5 (KPME Online Portal)",
            "Maintain valid KPME registration certificate, display patient charter & rate schedule, and comply with district health authority audits.",
            "Annual",
            "Medical Administration & Compliance",
            "FO",
            "CCO",
            "CM",
            "Critical",
            "KPME Registration Certificate, displayed patient charter & grievance redressal register",
            "State-Specific",
            "Karnataka, India",
            jp.healthAuthority
          )
        );
      }
      if (isFactory) {
        list.push(
          makeLocTpl(
            "LOC-KA-FAC-01",
            "operations-production",
            "Karnataka Factories Licence & Annual Return (Form 20)",
            "Factories Act, 1948 & Karnataka Factories Rules, 1969",
            "Rule 7 & Rule 134 (DISH Karnataka)",
            "Maintain valid Karnataka Factory Licence and submit Annual Return under Karnataka Factories Rules.",
            "Annual",
            "Operations & EHS",
            "FO",
            "DH",
            "CM",
            "Critical",
            "Karnataka Factory Licence & annual return acknowledgement",
            "State-Specific",
            "Karnataka, India",
            jp.factoryAuthority
          )
        );
      }
      return list;
    }

    if (jp.stateKey === "maharashtra") {
      const list: LocationComplianceTemplate[] = [
        makeLocTpl(
          "LOC-MH-01",
          "labour-hr",
          "Maharashtra Shops & Establishments Registration (Form F) & Annual Return (Form R)",
          "Maharashtra Shops and Establishments (Regulation of Employment and Conditions of Service) Act, 2017",
          "Sec. 6 / Form F & Form R",
          "Maintain Form F / Intimation Receipt (Gumasta) and submit Annual Return in Form R to the Maharashtra Labour Department.",
          "Annual",
          "HR & Administration",
          "FO",
          "DH",
          "CM",
          "High",
          "Form F Registration Certificate / Intimation Receipt & Form R Annual Return",
          "State-Specific",
          "Maharashtra, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-MH-02",
          "taxation-gst",
          "Maharashtra Professional Tax (PTRC / PTEC) Return",
          "Maharashtra State Tax on Professions, Trades, Callings and Employments Act, 1975",
          "Sec. 5 & 6 (PTRC Monthly/Annual, PTEC Annual)",
          "File PTRC returns on Mahagst portal and pay annual PTEC before March 31 for Maharashtra establishments.",
          "Monthly",
          "Finance & Payroll",
          "FO",
          "DH",
          "CCO",
          "High",
          "Mahagst PTRC/PTEC return acknowledgements & payment challans",
          "State-Specific",
          "Maharashtra, India",
          jp.taxAuthority
        ),
        makeLocTpl(
          "LOC-MH-03",
          "labour-hr",
          "Maharashtra Labour Welfare Fund (MLWF) Half-Yearly Contribution",
          "Maharashtra Labour Welfare Fund Act, 1953",
          "Sec. 6BB (Due July 15 & Jan 15)",
          "Remit half-yearly MLWF contributions (June & December cycles) via MLWF online portal.",
          "Half-Yearly",
          "HR & Payroll",
          "FO",
          "DH",
          "CM",
          "Medium",
          "MLWF half-yearly challan & Form A-1 return",
          "State-Specific",
          "Maharashtra, India",
          jp.labourAuthority
        ),
        makeLocTpl(
          "LOC-MH-04",
          "ehs",
          "MPCB Consent to Operate (CTO) & Environmental Statement (Form V)",
          "Water Act 1974, Air Act 1981 & MPCB Consent Rules",
          "MPCB CTO & Annual Form V (Due Sep 30)",
          "Maintain valid Maharashtra Pollution Control Board (MPCB) CTO and submit annual Environmental Statement (Form V) & waste returns.",
          "Annual",
          "EHS & Facilities",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Valid MPCB CTO order, Form V filing receipt & BMW/Hazardous waste returns",
          "State-Specific",
          "Maharashtra, India",
          jp.spcbAuthority
        ),
        makeLocTpl(
          "LOC-MH-05",
          "licensing-permits",
          "Maharashtra Fire Safety Bi-Annual Certificate (Form B)",
          "Maharashtra Fire Prevention and Life Safety Measures Act, 2006",
          "Sec. 3(3) & Form B (Jan & July)",
          "Submit bi-annual Form B Fire Safety Certificate issued by a licensed agency to the Chief Fire Officer, Maharashtra.",
          "Half-Yearly",
          "Facilities & EHS",
          "FO",
          "DH",
          "CM",
          "Critical",
          "Signed Form B bi-annual certificates (Jan & Jul) & CFO acknowledgement",
          "State-Specific",
          "Maharashtra, India",
          jp.fireAuthority
        ),
      ];
      if (isHealthcare) {
        list.push(
          makeLocTpl(
            "LOC-MH-HC-01",
            "licensing-permits",
            "Bombay Nursing Homes Registration (Maharashtra)",
            "Maharashtra (Bombay) Nursing Homes Registration Act, 1949",
            "Sec. 3 & 5 (Municipal / Local Health Authority)",
            "Maintain active registration and periodic renewal under the Maharashtra Nursing Homes Registration Act with local municipal health authority.",
            "Annual",
            "Medical Administration & Compliance",
            "FO",
            "CCO",
            "CM",
            "Critical",
            "Valid Nursing Home Registration Certificate & municipal inspection report",
            "State-Specific",
            "Maharashtra, India",
            jp.healthAuthority
          )
        );
      }
      if (isFactory) {
        list.push(
          makeLocTpl(
            "LOC-MH-FAC-01",
            "operations-production",
            "Maharashtra Factories Licence Renewal & Annual Return (Form 27)",
            "Factories Act, 1948 & Maharashtra Factories Rules, 1963",
            "Rule 8 & Rule 119 (DISH Maharashtra)",
            "Renew Factory Licence via DISH Maharashtra portal and file Annual Return (Form 27) by Feb 1.",
            "Annual",
            "Operations & EHS",
            "FO",
            "DH",
            "CM",
            "Critical",
            "DISH Maharashtra Factory Licence & Form 27 acknowledgement",
            "State-Specific",
            "Maharashtra, India",
            jp.factoryAuthority
          )
        );
      }
      return list;
    }

    // Other Indian States (Telangana, Gujarat, Delhi, AP, WB, UP, Rajasthan, etc.)
    const stCode = (jp.stateKey || "IN").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const list: LocationComplianceTemplate[] = [
      makeLocTpl(
        `LOC-${stCode}-01`,
        "labour-hr",
        `${jp.stateLabel} Shops & Establishments Registration & Annual Return`,
        `${jp.stateLabel} Shops and Commercial Establishments Act & Rules`,
        "State S&E Registration & Annual Return",
        `Maintain valid establishment registration, statutory working-hour/wage notices, and annual return filings with ${jp.labourAuthority}.`,
        "Annual",
        "HR & Administration",
        "FO",
        "DH",
        "CM",
        "High",
        `${jp.stateLabel} S&E Registration Certificate & annual return receipt`,
        "State-Specific",
        `${jp.stateLabel}, India`,
        jp.labourAuthority,
        jp.verifiedStatePack
      ),
      makeLocTpl(
        `LOC-${stCode}-02`,
        "ehs",
        `${jp.spcbAuthority} Consent to Operate (CTO) & Waste Authorization`,
        `Water Act 1974, Air Act 1981 & ${jp.stateLabel} SPCB Rules`,
        "State PCB CTE / CTO & Annual Waste Return",
        `Maintain valid environmental consent (CTE/CTO) and applicable waste authorizations with ${jp.spcbAuthority}.`,
        "Annual",
        "EHS & Facilities",
        "FO",
        "DH",
        "CM",
        "Critical",
        `${jp.spcbAuthority} CTO order & annual environmental/waste return`,
        "State-Specific",
        `${jp.stateLabel}, India`,
        jp.spcbAuthority,
        jp.verifiedStatePack
      ),
      makeLocTpl(
        `LOC-${stCode}-03`,
        "licensing-permits",
        `${jp.stateLabel} Fire Safety NOC & Annual Renewal`,
        `${jp.stateLabel} Fire Prevention & Life Safety Rules / NBC Part IV`,
        "State Fire NOC Renewal",
        `Maintain active Fire Safety NOC from ${jp.fireAuthority} with annual fire equipment testing and evacuation drills.`,
        "Annual",
        "Facilities & EHS",
        "FO",
        "DH",
        "CM",
        "Critical",
        `${jp.fireAuthority} Fire Safety NOC & annual inspection report`,
        "State-Specific",
        `${jp.stateLabel}, India`,
        jp.fireAuthority,
        jp.verifiedStatePack
      ),
      makeLocTpl(
        `LOC-${stCode}-04`,
        "taxation-gst",
        `${jp.stateLabel} State Professional Tax & Labour Welfare Fund Compliance`,
        `${jp.stateLabel} Professional Tax / Labour Welfare Fund Rules (where notified)`,
        "State PT & LWF Periodic Remittance",
        `Verify applicability and remit state Professional Tax & Labour Welfare Fund contributions in ${jp.stateLabel} (${jp.taxAuthority}).`,
        "Half-Yearly",
        "Finance & Payroll",
        "FO",
        "DH",
        "CCO",
        "Medium",
        `${jp.stateLabel} PT/LWF payment challans & applicability memo`,
        "State-Specific",
        `${jp.stateLabel}, India`,
        jp.taxAuthority,
        jp.verifiedStatePack
      ),
    ];
    if (isHealthcare) {
      list.push(
        makeLocTpl(
          `LOC-${stCode}-HC-01`,
          "licensing-permits",
          `${jp.stateLabel} Clinical Establishment Registration`,
          `Clinical Establishments Act / ${jp.stateLabel} State Clinical Establishment Rules`,
          "State Clinical Registration & Standards",
          `Maintain valid clinical establishment registration and periodic compliance filings with ${jp.healthAuthority}.`,
          "Annual",
          "Medical Administration & Compliance",
          "FO",
          "CCO",
          "CM",
          "Critical",
          `${jp.stateLabel} Clinical Establishment Registration Certificate`,
          "State-Specific",
          `${jp.stateLabel}, India`,
          jp.healthAuthority,
          jp.verifiedStatePack
        )
      );
    }
    if (isFactory) {
      list.push(
        makeLocTpl(
          `LOC-${stCode}-FAC-01`,
          "operations-production",
          `${jp.stateLabel} Factories Licence Renewal & Annual Return`,
          `Factories Act, 1948 & ${jp.stateLabel} Factories Rules`,
          "State DISH Factory Licence & Annual Return",
          `Renew Factory Licence and file annual factory safety/employment returns with ${jp.factoryAuthority}.`,
          "Annual",
          "Operations & EHS",
          "FO",
          "DH",
          "CM",
          "Critical",
          `${jp.factoryAuthority} Factory Licence & Annual Return receipt`,
          "State-Specific",
          `${jp.stateLabel}, India`,
          jp.factoryAuthority,
          jp.verifiedStatePack
        )
      );
    }
    return list;
  }

  // ── 2. UNITED STATES ──────────────────────────────────────────────────────
  if (jp.countryKey === "united-states") {
    const list: LocationComplianceTemplate[] = [
      makeLocTpl(
        "LOC-US-01",
        "ehs",
        "OSHA Workplace Safety & Injury/Illness Log (Form 300/300A)",
        "Occupational Safety and Health Act of 1970 (29 CFR 1904)",
        "29 CFR 1904 (Post Form 300A Feb 1 – Apr 30)",
        "Maintain OSHA 300 injury/illness logs, post annual Form 300A summary, and submit electronic ITA filings where applicable.",
        "Annual",
        "EHS & Operations",
        "FO",
        "DH",
        "CM",
        "Critical",
        "OSHA Form 300/300A signed summary & ITA submission confirmation",
        "Country-Specific",
        jp.displayLabel,
        jp.factoryAuthority
      ),
      makeLocTpl(
        "LOC-US-02",
        "taxation-gst",
        `IRS Federal & ${jp.stateLabel} State Corporate/Payroll Tax Filings`,
        "Internal Revenue Code (Form 941 / 1120) & State Revenue Statutes",
        "Quarterly Form 941 & Annual Corporate Return",
        `File quarterly federal payroll tax returns (IRS Form 941), W-2/1099 statements, and ${jp.stateLabel} state tax filings.`,
        "Quarterly",
        "Finance & Tax",
        "FO",
        "DH",
        "CCO",
        "Critical",
        "IRS Form 941/1120 e-file receipts & state tax acknowledgements",
        "Country-Specific",
        jp.displayLabel,
        jp.taxAuthority
      ),
      makeLocTpl(
        "LOC-US-03",
        "labour-hr",
        `FLSA & ${jp.stateLabel} Wage, Hour & Employment Compliance`,
        "Fair Labor Standards Act (FLSA) & State Labor Code",
        "29 U.S.C. § 201 et seq. & State Posters",
        `Maintain compliant overtime classification, I-9 employment verification, and mandatory federal/${jp.stateLabel} workplace posters.`,
        "Annual",
        "HR & Legal",
        "FO",
        "DH",
        "CM",
        "High",
        "I-9 audit log, FLSA classification review & state labour poster verification",
        "Country-Specific",
        jp.displayLabel,
        jp.labourAuthority
      ),
      makeLocTpl(
        "LOC-US-04",
        "data-privacy",
        `${jp.stateKey === "california" ? "CCPA / CPRA" : `${jp.stateLabel} & US`} Consumer Data Privacy & Breach Compliance`,
        jp.stateKey === "california" ? "California Consumer Privacy Act (CCPA / CPRA)" : "Applicable US State Data Privacy & Breach Notification Laws",
        "Privacy Notice, DSAR & Breach Notification",
        "Maintain privacy notices, consumer rights (DSAR) workflows, vendor DPAs, and state breach notification readiness.",
        "Annual",
        "IT & Legal",
        "IT",
        "CCO",
        "LEG",
        "High",
        "Updated Privacy Policy, DSAR log & incident response tabletop record",
        "Country-Specific",
        jp.displayLabel,
        `${jp.stateLabel} Attorney General / CPPA`
      ),
    ];
    if (isHealthcare) {
      list.push(
        makeLocTpl(
          "LOC-US-HC-01",
          "data-privacy",
          "HIPAA Privacy, Security & Breach Notification Compliance",
          "Health Insurance Portability and Accountability Act (45 CFR Parts 160 & 164)",
          "45 CFR § 164.308 (Annual Security Risk Analysis)",
          "Conduct annual HIPAA Security Risk Analysis, maintain Business Associate Agreements (BAAs), workforce HIPAA training, and PHI safeguards.",
          "Annual",
          "Clinical IT & Compliance",
          "IT",
          "CCO",
          "LEG",
          "Critical",
          "Annual HIPAA Risk Analysis report, signed BAAs & workforce training certificates",
          "Country-Specific",
          jp.displayLabel,
          jp.healthAuthority
        )
      );
    }
    return list;
  }

  // ── 3. UNITED KINGDOM ─────────────────────────────────────────────────────
  if (jp.countryKey === "united-kingdom") {
    const list: LocationComplianceTemplate[] = [
      makeLocTpl(
        "LOC-UK-01",
        "data-privacy",
        "UK GDPR & Data Protection Act 2018 (ICO Registration)",
        "UK GDPR & Data Protection Act 2018",
        "ICO Data Protection Fee & ROPA (Art. 30)",
        "Maintain active ICO registration, Record of Processing Activities (ROPA), DPIAs, and 72-hour personal data breach reporting readiness.",
        "Annual",
        "IT & Legal",
        "IT",
        "CCO",
        "LEG",
        "Critical",
        "ICO Registration Certificate, ROPA register & DPIA logs",
        "Country-Specific",
        jp.displayLabel,
        "Information Commissioner's Office (ICO)"
      ),
      makeLocTpl(
        "LOC-UK-02",
        "corporate-governance",
        "Companies House Confirmation Statement & Annual Accounts",
        "Companies Act 2006 (UK)",
        "Sec. 853A (CS01) & Sec. 441 (Annual Accounts)",
        "File annual Confirmation Statement (CS01), PSC register updates, and statutory annual accounts with Companies House.",
        "Annual",
        "Company Secretarial & Finance",
        "CO",
        "CCO",
        "LEG",
        "Critical",
        "Companies House CS01 & Annual Accounts filing receipts",
        "Country-Specific",
        jp.displayLabel,
        "Companies House (UK)"
      ),
      makeLocTpl(
        "LOC-UK-03",
        "ehs",
        "HSE Health & Safety at Work Act & RIDDOR Compliance",
        "Health and Safety at Work etc. Act 1974 & RIDDOR 2013",
        "Sec. 2 Written H&S Policy & Risk Assessments",
        "Maintain written Health & Safety policy, workplace risk assessments, fire risk assessment (RRO 2005), and RIDDOR incident reporting.",
        "Annual",
        "EHS & Facilities",
        "FO",
        "DH",
        "CM",
        "High",
        "Signed H&S Policy, Fire Risk Assessment & RIDDOR log",
        "Country-Specific",
        jp.displayLabel,
        jp.factoryAuthority
      ),
      makeLocTpl(
        "LOC-UK-04",
        "taxation-gst",
        "HMRC VAT (MTD), PAYE RTI & Corporation Tax Compliance",
        "Taxes Management Act 1970 & Making Tax Digital (MTD)",
        "Quarterly VAT & Monthly PAYE RTI",
        "Submit Making Tax Digital (MTD) VAT returns, monthly PAYE RTI payroll submissions, and annual CT600 Corporation Tax return to HMRC.",
        "Quarterly",
        "Finance & Tax",
        "FO",
        "DH",
        "CCO",
        "Critical",
        "HMRC MTD VAT receipts, PAYE RTI confirmations & CT600 filing",
        "Country-Specific",
        jp.displayLabel,
        jp.taxAuthority
      ),
    ];
    if (isHealthcare) {
      list.push(
        makeLocTpl(
          "LOC-UK-HC-01",
          "licensing-permits",
          "CQC Healthcare Provider Registration & Fundamental Standards",
          "Health and Social Care Act 2008 (Regulated Activities) Regulations 2014",
          "CQC Registration & Quality Statements",
          "Maintain Care Quality Commission (CQC) registration for regulated healthcare activities and comply with CQC inspection standards.",
          "Annual",
          "Clinical Governance & Compliance",
          "FO",
          "CCO",
          "CM",
          "Critical",
          "CQC Registration Certificate & Fundamental Standards audit file",
          "Country-Specific",
          jp.displayLabel,
          jp.healthAuthority
        )
      );
    }
    return list;
  }

  // ── 4. UNITED ARAB EMIRATES ───────────────────────────────────────────────
  if (jp.countryKey === "uae") {
    const list: LocationComplianceTemplate[] = [
      makeLocTpl(
        "LOC-UAE-01",
        "taxation-gst",
        "UAE FTA Corporate Tax & VAT Return Compliance",
        "UAE Federal Decree-Law No. 47 (Corporate Tax) & Decree-Law No. 8 (VAT)",
        "FTA EmaraTax Quarterly VAT & Annual CT Return",
        "Maintain FTA Tax Registration (TRN), file periodic VAT returns, and submit annual UAE Corporate Tax returns via EmaraTax.",
        "Quarterly",
        "Finance & Tax",
        "FO",
        "DH",
        "CCO",
        "Critical",
        "FTA TRN Certificate, EmaraTax VAT & Corporate Tax filing receipts",
        "Country-Specific",
        jp.displayLabel,
        jp.taxAuthority
      ),
      makeLocTpl(
        "LOC-UAE-02",
        "labour-hr",
        "MOHRE UAE Labour Law & Wage Protection System (WPS)",
        "UAE Federal Decree-Law No. 33 of 2021 (Employment Relationships)",
        "Monthly WPS Salary Transfer & Emiratisation (where applicable)",
        "Process monthly employee salaries through UAE Wage Protection System (WPS) and maintain compliant MOHRE employment contracts.",
        "Monthly",
        "HR & Payroll",
        "FO",
        "DH",
        "CM",
        "High",
        "Monthly WPS SIF confirmation & MOHRE establishment compliance report",
        "Country-Specific",
        jp.displayLabel,
        jp.labourAuthority
      ),
      makeLocTpl(
        "LOC-UAE-03",
        "data-privacy",
        "UAE Personal Data Protection Law (PDPL) Compliance",
        "UAE Federal Decree-Law No. 45 of 2021 (PDPL)",
        "Consent, Cross-Border Transfer & Breach Controls",
        "Maintain personal data processing register, lawful basis/consent records, and cross-border data transfer safeguards under UAE PDPL.",
        "Annual",
        "IT & Legal",
        "IT",
        "CCO",
        "LEG",
        "High",
        "UAE PDPL data inventory, privacy policy & security controls audit",
        "Country-Specific",
        jp.displayLabel,
        "UAE Data Office"
      ),
      makeLocTpl(
        "LOC-UAE-04",
        "licensing-permits",
        "UAE Trade License & Civil Defence Fire Safety Certificate",
        "DED / Free Zone Trade License & UAE Fire and Life Safety Code",
        "Annual Trade License & Civil Defence Certificate Renewal",
        "Renew Emirate Trade License (DED / Free Zone) and UAE Civil Defence Fire Safety Certificate annually.",
        "Annual",
        "Admin & Facilities",
        "FO",
        "DH",
        "CM",
        "Critical",
        "Valid Trade License & UAE Civil Defence Certificate",
        "Country-Specific",
        jp.displayLabel,
        jp.fireAuthority
      ),
    ];
    if (isHealthcare) {
      list.push(
        makeLocTpl(
          "LOC-UAE-HC-01",
          "licensing-permits",
          "UAE Healthcare Facility & Clinician Licensing (DHA / DOH / MOHAP)",
          "UAE Federal Law No. 4 of 2015 (Private Health Facilities)",
          "Annual Facility & Professional License Renewal",
          "Maintain valid DHA (Dubai), DOH (Abu Dhabi), or MOHAP healthcare facility license and active clinician credentials.",
          "Annual",
          "Medical Administration & Compliance",
          "FO",
          "CCO",
          "CM",
          "Critical",
          "DHA / DOH / MOHAP Facility License & clinician licensing roster",
          "Country-Specific",
          jp.displayLabel,
          jp.healthAuthority
        )
      );
    }
    return list;
  }

  // ── 5. SINGAPORE ──────────────────────────────────────────────────────────
  if (jp.countryKey === "singapore") {
    const list: LocationComplianceTemplate[] = [
      makeLocTpl(
        "LOC-SG-01",
        "data-privacy",
        "Singapore PDPA Compliance & DPO Appointment",
        "Personal Data Protection Act 2012 (Singapore)",
        "Sec. 11(3) DPO & Mandatory Data Breach Notification",
        "Appoint and publish Data Protection Officer (DPO) contact via ACRA BizFile+, maintain PDPA policies, and enforce 3-day breach assessment/notification.",
        "Annual",
        "IT & Legal",
        "IT",
        "CCO",
        "LEG",
        "Critical",
        "ACRA DPO registration proof, PDPA policy & breach response SOP",
        "Country-Specific",
        "Singapore",
        "Personal Data Protection Commission (PDPC)"
      ),
      makeLocTpl(
        "LOC-SG-02",
        "corporate-governance",
        "ACRA Annual Return & IRAS Corporate Tax / GST Filing",
        "Companies Act 1967 & Income Tax Act 1947 (Singapore)",
        "ACRA BizFile+ Annual Return & IRAS Form C-S/C / GST F5",
        "File ACRA Annual Return after AGM, quarterly IRAS GST F5 returns (if GST-registered), and annual Corporate Income Tax return.",
        "Quarterly",
        "Finance & Secretarial",
        "CO",
        "CCO",
        "LEG",
        "Critical",
        "ACRA BizFile+ Annual Return receipt & IRAS filing acknowledgements",
        "Country-Specific",
        "Singapore",
        jp.taxAuthority
      ),
      makeLocTpl(
        "LOC-SG-03",
        "labour-hr",
        "MOM Employment Act & Monthly CPF Contributions",
        "Employment Act 1968 & Central Provident Fund Act 1953",
        "Monthly CPF Remittance (Due 14th of next month)",
        "Remit monthly CPF contributions for Singapore Citizens/PRs and maintain MOM-compliant itemized payslips and Key Employment Terms (KETs).",
        "Monthly",
        "HR & Payroll",
        "FO",
        "DH",
        "CM",
        "High",
        "CPF EzPay monthly payment advice & KET compliance checklist",
        "Country-Specific",
        "Singapore",
        jp.labourAuthority
      ),
    ];
    if (isHealthcare) {
      list.push(
        makeLocTpl(
          "LOC-SG-HC-01",
          "licensing-permits",
          "MOH Healthcare Services Act (HCSA) Facility Licence",
          "Healthcare Services Act 2020 (Singapore)",
          "MOH HCSA Licence & Clinical Governance Officer",
          "Maintain valid MOH HCSA licence for healthcare services and ensure designated Principal Officer and Clinical Governance Officer compliance.",
          "Annual",
          "Medical Administration & Compliance",
          "FO",
          "CCO",
          "CM",
          "Critical",
          "MOH HCSA Licence certificate & CGO appointment record",
          "Country-Specific",
          "Singapore",
          jp.healthAuthority
        )
      );
    }
    return list;
  }

  // ── 6. OTHER INTERNATIONAL JURISDICTIONS ──────────────────────────────────
  return [
    makeLocTpl(
      "LOC-INTL-01",
      "corporate-governance",
      `${jp.countryLabel} Corporate Registry & Business License Renewal`,
      `National Corporate & Commercial Law (${jp.countryLabel})`,
      "Annual Corporate Filing & Local Trade Permit",
      `Maintain active corporate standing, statutory filings, and local business licenses in ${jp.displayLabel} (verify local jurisdiction rules).`,
      "Annual",
      "Legal & Secretarial",
      "CO",
      "CCO",
      "LEG",
      "High",
      "Corporate good standing certificate & local business license",
      "Country-Specific",
      jp.displayLabel,
      jp.taxAuthority,
      false
    ),
    makeLocTpl(
      "LOC-INTL-02",
      "data-privacy",
      `${jp.countryLabel} Data Protection & Privacy Compliance`,
      `National Data Protection Law / GDPR Equivalent (${jp.countryLabel})`,
      "Privacy Notice, Data Security & Breach Notification",
      `Ensure lawful personal data processing, security safeguards, and regulatory breach notification compliance in ${jp.countryLabel}.`,
      "Annual",
      "IT & Legal",
      "IT",
      "CCO",
      "LEG",
      "High",
      "Privacy policy, data processing inventory & local legal validation memo",
      "Country-Specific",
      jp.displayLabel,
      `National Data Protection Authority (${jp.countryLabel})`,
      false
    ),
    makeLocTpl(
      "LOC-INTL-03",
      "ehs",
      `${jp.countryLabel} Occupational Health, Safety & Fire Compliance`,
      `National Occupational Safety & Fire Regulations (${jp.countryLabel})`,
      "Workplace Safety & Fire Clearance",
      `Maintain workplace safety risk assessments, fire safety clearance, and incident logs as mandated in ${jp.displayLabel}.`,
      "Annual",
      "EHS & Facilities",
      "FO",
      "DH",
      "CM",
      "High",
      "Workplace safety audit report & local fire safety clearance",
      "Country-Specific",
      jp.displayLabel,
      jp.factoryAuthority,
      false
    ),
  ];
}
