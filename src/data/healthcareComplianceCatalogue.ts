// src/data/healthcareComplianceCatalogue.ts
// Healthcare Compliance Engine:
// 4 Facility Classifications x 12 Healthcare Compliance Functions x Structured 19-Field Implementation Workflows

import type { FunctionCategoryMeta, FunctionComplianceTemplate } from "./functionComplianceCatalogue";

export type HealthcareFacilityKey =
  | "diagnostic-labs"
  | "small-hospitals"
  | "private-hospitals"
  | "large-hospitals";

export interface HealthcareFacilityMeta {
  key: HealthcareFacilityKey;
  name: string;
  bedCapacityOrScope: string;
  description: string;
}

export const HEALTHCARE_FACILITY_CLASSIFICATIONS: HealthcareFacilityMeta[] = [
  {
    key: "diagnostic-labs",
    name: "Diagnostic Laboratories",
    bedCapacityOrScope: "Pathology, Radiology, Imaging & Collection Centres",
    description: "NABL/PCPNDT/AERB imaging, biomedical waste daily logs, DPDP diagnostic reports & lab quality QA.",
  },
  {
    key: "small-hospitals",
    name: "Small Hospitals",
    bedCapacityOrScope: "Up to 50 Beds · Clinics & Nursing Homes",
    description: "Clinical Establishment registration, state Fire NOC, BMW authorization, drug licence & core labour/tax.",
  },
  {
    key: "private-hospitals",
    name: "Private Hospitals",
    bedCapacityOrScope: "51–200 Beds · Multi-Specialty Hospitals",
    description: "NABH entry/full accreditation, blood storage/bank, pharmacy & OT safety, POSH IC, EPF/ESIC & DPDP.",
  },
  {
    key: "large-hospitals",
    name: "Large Hospitals",
    bedCapacityOrScope: "200+ Beds · Tertiary Care & Teaching Hospitals",
    description: "Full NABH/JCI governance, blood bank Form 12-B, AERB radiation safety, pharmacovigilance, transplant/ICU & ESG.",
  },
];

export const HEALTHCARE_FUNCTIONS: FunctionCategoryMeta[] = [
  {
    key: "hc-regulatory",
    name: "Healthcare Regulatory Requirements",
    shortName: "HC Regulatory",
    description: "Clinical Establishment Act, PCPNDT, ABDM HFR/HIP, Telemedicine & Medical Device Rules",
    defaultDepartment: "Medical Administration",
    responsibleRole: "CO",
    accountableRole: "CCO",
    reviewerRole: "LEG",
  },
  {
    key: "hc-licensing",
    name: "Licensing and Registrations",
    shortName: "HC Licensing",
    description: "Drug Licence (Form 20/21/21-B), AERB Radiology, Blood Bank Form 12-B & CDSCO",
    defaultDepartment: "Regulatory Affairs",
    responsibleRole: "CO",
    accountableRole: "CCO",
    reviewerRole: "CM",
  },
  {
    key: "hc-clinical-safety",
    name: "Clinical and Patient Safety",
    shortName: "Clinical Safety",
    description: "NABH patient safety, sentinel event reporting, antibiotic stewardship & clinician NMC/nursing verification",
    defaultDepartment: "Clinical Governance",
    responsibleRole: "DH",
    accountableRole: "CEO",
    reviewerRole: "IA",
  },
  {
    key: "hc-infection-control",
    name: "Infection Prevention and Control",
    shortName: "Infection Control",
    description: "Hospital Infection Control Committee (HICC), CSSD sterilization, OT air/surface culture & HAI surveillance",
    defaultDepartment: "Infection Control (HICC)",
    responsibleRole: "FO (EHS)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "hc-biomedical-waste",
    name: "Biomedical Waste Management",
    shortName: "Biomedical Waste",
    description: "CPCB/SPCB BMW Authorization, barcode segregation, daily Form 3/4 logs & annual Form IV return",
    defaultDepartment: "EHS & Biomedical Waste",
    responsibleRole: "FO (EHS)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "hc-medical-equipment",
    name: "Medical Equipment and Maintenance",
    shortName: "Medical Equipment",
    description: "Biomedical preventive maintenance, NABL calibration, AERB QA tests & TLD radiation badge monitoring",
    defaultDepartment: "Biomedical Engineering",
    responsibleRole: "DH",
    accountableRole: "CEO",
    reviewerRole: "IA",
  },
  {
    key: "hc-medical-records",
    name: "Medical Records and Data Privacy",
    shortName: "Medical Records",
    description: "DPDP Act 2023 patient consent, EHR retention, MLC record custody & breach notification",
    defaultDepartment: "Health Info & IT",
    responsibleRole: "IT",
    accountableRole: "CCO",
    reviewerRole: "LEG",
  },
  {
    key: "hc-governance",
    name: "Healthcare Governance",
    shortName: "HC Governance",
    description: "Ethics committee, patient grievance redressal, DPCO/NPPA pricing & board clinical quality review",
    defaultDepartment: "Hospital Governance",
    responsibleRole: "CCO",
    accountableRole: "BOD",
    reviewerRole: "IA",
  },
  {
    key: "hc-ehs",
    name: "Environment, Health and Safety",
    shortName: "HC EHS",
    description: "SPCB CTO/CTE consents, ETP/STP effluent testing, hazardous chemicals & staff immunization",
    defaultDepartment: "EHS & Safety",
    responsibleRole: "FO (EHS)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "hc-labour-hr",
    name: "Labour and Human Resources",
    shortName: "HC Labour & HR",
    description: "EPF, ESIC, POSH Act IC & annual return, shift/night-duty compliance & CLRA housekeeping contractors",
    defaultDepartment: "Human Resources",
    responsibleRole: "FO (HR)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "hc-finance-tax",
    name: "Finance and Taxation",
    shortName: "HC Finance & Tax",
    description: "Healthcare GST exemptions vs taxable services, TDS 194J/194C on doctors/vendors, ITR & statutory audit",
    defaultDepartment: "Finance & Accounts",
    responsibleRole: "FO (Finance)",
    accountableRole: "CEO",
    reviewerRole: "IA",
  },
  {
    key: "hc-facility-safety",
    name: "Facility and Infrastructure Safety",
    shortName: "Facility Safety",
    description: "Hospital Fire NOC & evacuation drills, MGPS medical gas pipeline safety, lift licence & DG acoustic norms",
    defaultDepartment: "Facilities & Engineering",
    responsibleRole: "CO",
    accountableRole: "DH",
    reviewerRole: "CM",
  },
];

export interface HealthcareWorkflowTemplate extends FunctionComplianceTemplate {
  authority: string;
  complianceObjective: string;
  implementationRequirements: string;
  implementationSteps: string[];
  raciAssignment: { R: string; A: string; C: string; I: string };
  facilityApplicability: HealthcareFacilityKey[];
  capaGuidance: string;
}

type HcTuple = [
  string, // functionKey
  string, // complianceName
  string, // authority
  string, // actAndRule
  string, // sectionRef
  string, // objective
  string, // requirements
  string[], // stepByStep
  string, // periodicity
  string, // dueRule
  "Critical" | "High" | "Medium" | "Low", // risk
  string, // evidence
  string, // penalty
  HealthcareFacilityKey[], // facilityApplicability
  boolean // verifiedStatutoryRule
];

const ALL_FACILITIES: HealthcareFacilityKey[] = [
  "diagnostic-labs",
  "small-hospitals",
  "private-hospitals",
  "large-hospitals",
];
const HOSPITALS_ONLY: HealthcareFacilityKey[] = [
  "small-hospitals",
  "private-hospitals",
  "large-hospitals",
];
const MID_LARGE_HOSPITALS: HealthcareFacilityKey[] = ["private-hospitals", "large-hospitals"];

const RAW_HEALTHCARE_WORKFLOWS: HcTuple[] = [
  [
    "hc-regulatory",
    "Clinical Establishment Registration & Renewal",
    "State / District Registering Authority (CEA)",
    "Clinical Establishments (Registration & Regulation) Act, 2010",
    "Sec 11 & State CEA Rules",
    "Ensure lawful registration and adherence to minimum standards of facilities and services.",
    "Valid provisional/permanent CEA certificate displayed at reception with minimum infrastructure & staffing norms.",
    [
      "Verify state applicability of Clinical Establishments Act or equivalent State Nursing Home Act.",
      "Compile facility floor plan, bed strength, specialty list, and qualified medical staff credentials.",
      "Submit application/renewal on state health portal at least 60 days before expiry.",
      "Display granted registration certificate prominently at reception and archive digital copy.",
    ],
    "Annual / Renewal",
    "60 days prior to certificate expiry",
    "Critical",
    "CEA / State Nursing Home Registration Certificate",
    "Monetary penalty & closure risk u/s 41 CEA",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-regulatory",
    "PCPNDT Registration, Form F/3 Monthly & Form 11 Annual Return",
    "District Appropriate Authority (PCPNDT)",
    "Pre-Conception & Pre-Natal Diagnostic Techniques Act, 1994",
    "Sec 18, Rule 9 & Form F/3/11",
    "Prevent misuse of diagnostic imaging and maintain strict ultrasound machine & patient log traceability.",
    "Active PCPNDT certificate for every USG machine, Form F/3 entries, and mandatory signage.",
    [
      "Verify USG machine serial numbers and qualified radiologist/sonologist endorsements on PCPNDT certificate.",
      "Maintain Form F / Form 3 patient records contemporaneously for every obstetric scan.",
      "Submit monthly Form F / Form 3 summary to District Appropriate Authority by 5th of next month.",
      "File annual Form 11 return and display 'Sex Selection is Prohibited' signage in English and local language.",
    ],
    "Monthly / Annual",
    "5th of following month (Form 3/F)",
    "Critical",
    "PCPNDT Certificate, Monthly Form F/3 Receipts & Signage Photo",
    "Imprisonment up to 3–5 years + machine sealing u/s 23",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-regulatory",
    "ABDM HFR / HIP Registration & Telemedicine Compliance",
    "National Health Authority (NHA) / NMC",
    "ABDM Health Facility Registry & Telemedicine Practice Guidelines",
    "NMC Telemedicine Regs",
    "Enable compliant digital health facility identity and lawful teleconsultation practices.",
    "Active HFR ID, Telemedicine consent/prescription format, and verified clinician RMP credentials.",
    [
      "Register facility in Ayushman Bharat Digital Mission Health Facility Registry (HFR).",
      "Configure teleconsultation SOPs ensuring explicit patient consent and RMP registration number on prescriptions.",
      "Verify prohibited Schedule X / restricted drug rules in teleconsultations.",
    ],
    "Periodic",
    "Continuous / Annual Profile Audit",
    "Medium",
    "ABDM HFR Certificate & Telemedicine SOP",
    "NMC disciplinary action for non-compliant tele-prescribing",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-licensing",
    "Retail & Hospital Pharmacy Drug Licence (Form 20 / 21 / 21-B)",
    "State Drugs Control Department / CDSCO",
    "Drugs and Cosmetics Act, 1940 & Rules, 1945",
    "Rule 61 & Forms 20/21/21-B",
    "Ensure lawful stocking, cold-chain storage, and dispensing of Schedule H/H1/X drugs.",
    "Valid Drug Licence, full-time Registered Pharmacist, Schedule H1 register, and temperature logs.",
    [
      "Verify Form 20/21/21-B validity and Registered Pharmacist availability on duty.",
      "Maintain daily refrigerator cold-chain temperature log (2°C–8°C) and narcotics/Schedule H1 register.",
      "Apply for licence renewal/retention fee prior to due date and archive fee challan.",
    ],
    "Annual / Renewal",
    "Prior to 5-year retention due date",
    "Critical",
    "Valid Drug Licence, Pharmacist Reg & Schedule H1 Register",
    "Licence suspension / prosecution u/s 27 Drugs & Cosmetics Act",
    HOSPITALS_ONLY,
    true,
  ],
  [
    "hc-licensing",
    "AERB Radiology Licensing & TLD Badge Monitoring",
    "Atomic Energy Regulatory Board (AERB)",
    "Atomic Energy (Radiation Protection) Rules, 2004",
    "eLORA Licensing & Rule 3",
    "Ensure radiation safety for X-ray, CT, Cath Lab, and C-Arm installations.",
    "Active AERB eLORA licence per equipment, designated RSO, quarterly TLD dosimetry, and QA tests.",
    [
      "Log in to AERB eLORA portal and verify active licence for all X-ray/CT/O-arm/Cath-lab units.",
      "Dispatch staff TLD badges quarterly for dose measurement and review ALARA exposure limits.",
      "Conduct periodic radiation QA tests via AERB-authorized agency and upload reports.",
    ],
    "Quarterly / Periodic",
    "Quarterly TLD dispatch / Licence expiry",
    "Critical",
    "AERB eLORA Licence, TLD Dose Reports & QA Certificates",
    "Equipment sealing & revocation u/s 24 Atomic Energy Act",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-licensing",
    "Blood Bank / Storage Centre Licence (Form 12-B / 27-C)",
    "CDSCO / State FDA / NBTC",
    "Drugs & Cosmetics Rules, 1945 (Part X-B)",
    "Rule 122G & Form 27-C / 12-B",
    "Maintain safe blood collection, screening, cross-matching, and hemovigilance.",
    "Valid CDSCO/State Blood Bank licence, mandatory TTI testing logs, and NBTC monthly reporting.",
    [
      "Verify Blood Bank / Blood Storage Centre licence validity and Medical Officer qualifications.",
      "Audit TTI screening logs (HIV, HBV, HCV, Malaria, Syphilis) and cold-chain alarm records.",
      "Submit monthly/annual NBTC & CDSCO haemovigilance returns.",
    ],
    "Monthly / Annual",
    "Monthly NBTC / Jan 31 Annual",
    "Critical",
    "Blood Bank Licence (Form 27-C/28-C) & TTI Screening Logs",
    "Immediate licence cancellation & criminal liability",
    MID_LARGE_HOSPITALS,
    true,
  ],
  [
    "hc-clinical-safety",
    "Clinician Registration Verification (NMC / State Nursing Council)",
    "NMC / State Medical & Nursing Councils",
    "National Medical Commission Act, 2019 & INC Act",
    "Credentialing & Privileging Standards",
    "Ensure only actively registered doctors, nurses, and allied technicians treat patients.",
    "Primary-source verification of NMC/State Medical/Nursing registration at onboarding and annually.",
    [
      "Collect current NMC / State Medical Council / Nursing Council registration certificates for all clinical staff.",
      "Verify registration status and expiry on official council registries.",
      "Update clinical privileging matrix and flag expiring renewals 30 days in advance.",
    ],
    "Annual / Onboarding",
    "Prior to registration expiry",
    "Critical",
    "Verified NMC / Nursing Council Certificates & Privilege Matrix",
    "Negligence & vicarious liability for unverified practice",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-clinical-safety",
    "NABH Patient Safety, Sentinel Events & Antibiotic Stewardship",
    "NABH / Quality Council of India",
    "NABH Accreditation Standards (5th Ed.)",
    "PSQ & COP Chapters",
    "Prevent adverse clinical events, medication errors, and antimicrobial resistance.",
    "Sentinel event root-cause analysis within 48h, antibiotic stewardship audit, and patient grievance register.",
    [
      "Review incident/near-miss and sentinel event logs weekly and initiate CAPA within 48 hours.",
      "Conduct monthly restricted-antibiotic prescription audit via Antimicrobial Stewardship Committee.",
      "Track patient grievance resolution SLA and report quarterly indicators to Clinical Governance Committee.",
    ],
    "Monthly / Periodic",
    "Monthly audit / 48h sentinel RCA",
    "High",
    "Sentinel Event RCA, Antibiotic Audit & Grievance Log",
    "Accreditation suspension & medico-legal exposure",
    HOSPITALS_ONLY,
    false,
  ],
  [
    "hc-infection-control",
    "Hospital Infection Control Committee (HICC) & HAI Surveillance",
    "HICC / NABH / NCDC",
    "NABH HIC Standards & BMW Infection Rules",
    "HIC Chapter",
    "Monitor and prevent Hospital-Acquired Infections (CAUTI, CLABSI, VAP, SSI) and needle-stick injuries.",
    "Monthly HICC meeting minutes, OT/ICU air & surface culture reports, and CSSD biological indicator logs.",
    [
      "Conduct daily CSSD autoclave spore/biological indicator verification and record pass/fail.",
      "Collect monthly HAI surveillance rates (CLABSI, CAUTI, VAP, SSI) and OT/ICU swab cultures.",
      "Convene monthly HICC meeting to review HAI trends, hand-hygiene compliance, and needle-stick PEP.",
    ],
    "Monthly",
    "5th of following month",
    "High",
    "HICC Minutes, HAI Dashboard & CSSD Sterilization Logs",
    "Regulatory inspection adverse findings & accreditation risk",
    HOSPITALS_ONLY,
    false,
  ],
  [
    "hc-biomedical-waste",
    "Biomedical Waste Authorization, Daily Form 3/4 & Annual Form IV",
    "CPCB / State Pollution Control Board (SPCB)",
    "Bio-Medical Waste Management Rules, 2016",
    "Rule 4, Rule 10, Form III & Form IV",
    "Ensure 100% barcoded segregation, CBWTF handover, and zero environmental contamination.",
    "Active SPCB BMW Authorization, CBWTF agreement, daily barcode waste register, and Form IV annual return.",
    [
      "Segregate waste into Yellow, Red, White (puncture-proof), and Blue containers with CPCB barcode labels.",
      "Record daily category-wise waste weights (Form III) and hand over to authorized CBWTF within 48 hours.",
      "File Annual Biomedical Waste Return (Form IV) on SPCB portal by 30th June each year.",
    ],
    "Daily / Annual",
    "30th June each year (Form IV)",
    "Critical",
    "SPCB BMW Authorization, Daily Barcode Logs & Form IV Receipt",
    "Environmental compensation + prosecution u/s 15 EP Act",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-medical-equipment",
    "Biomedical Equipment Preventive Maintenance & NABL Calibration",
    "NABL / CDSCO / ISO 13485",
    "Medical Devices Rules, 2017 & ISO 15189 / NABH",
    "Calibration & PM Governance",
    "Ensure diagnostic analyzers, ventilators, defibrillators, and OT equipment perform within calibrated tolerances.",
    "Asset register, scheduled PM stickers, NABL-traceable calibration certificates, and Materiovigilance (MvPI) reporting.",
    [
      "Maintain complete biomedical asset inventory with PM and calibration due dates.",
      "Execute scheduled preventive maintenance and NABL-traceable calibration prior to sticker expiry.",
      "Report any medical device adverse event under MvPI guidelines and archive service reports.",
    ],
    "Half-Yearly / Annual",
    "Prior to calibration due date",
    "High",
    "Biomedical Asset Log, PM Reports & NABL Calibration Certs",
    "Inaccurate diagnostics / clinical liability / NABL non-conformity",
    ALL_FACILITIES,
    false,
  ],
  [
    "hc-medical-records",
    "Patient Consent, Medical Record Retention & DPDP Data Breach",
    "Data Protection Board of India / NMC",
    "DPDP Act, 2023 & IMC (Professional Conduct) Regs",
    "Sec 5, 6, 8(6) DPDP / Reg 1.3.1 IMC",
    "Protect sensitive health personal data, enforce statutory retention (3 yrs IPD / lifelong MLC), and report breaches.",
    "Verifiable patient privacy consent, RBAC EHR access logs, and immediate breach notification playbook.",
    [
      "Obtain itemized patient consent notice for clinical care, diagnostics, and digital health sharing.",
      "Enforce role-based EHR access, 180-day audit logs, and secure MLC record custody.",
      "Trigger immediate DPDP breach & CERT-In 6-hour incident notification if unauthorized health data exposure occurs.",
    ],
    "Ongoing / Event-Based",
    "Immediate on breach / Continuous",
    "Critical",
    "Patient Consent Forms, EHR Access Audit & Breach Playbook",
    "Penalty up to Rs. 250 Cr u/s 33 DPDP Act, 2023",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-governance",
    "DPCO / NPPA Pricing Compliance & Ethics Committee Governance",
    "NPPA / CDSCO / Hospital Board",
    "Drugs (Prices Control) Order, 2013 & ICMR Ethics Guidelines",
    "DPCO Ceiling Price & Form V",
    "Ensure scheduled drugs, stents, and implants are billed strictly within NPPA ceiling prices.",
    "Updated NPPA price master in billing HIS, Form V submissions, and Ethics Committee charter (for large/research units).",
    [
      "Sync latest NPPA ceiling price notifications for scheduled formulations, coronary stents, and knee implants.",
      "Audit billing master monthly to verify zero overcharging above NPPA MRP.",
      "Present quarterly clinical governance & ethics compliance scorecard to Board.",
    ],
    "Monthly / Quarterly",
    "Upon NPPA price revision",
    "High",
    "HIS Billing Price Audit & Ethics Committee Minutes",
    "Recovery of overcharged amount + 15% interest + penalty",
    MID_LARGE_HOSPITALS,
    true,
  ],
  [
    "hc-ehs",
    "Hospital SPCB Consent (CTO/CTE) & ETP/STP Effluent Monitoring",
    "State Pollution Control Board (SPCB)",
    "Water Act, 1974 & Air Act, 1981",
    "Sec 25 Water Act / Sec 21 Air Act",
    "Ensure hospital sewage/effluent treatment plant meets SPCB discharge norms before municipal discharge.",
    "Valid SPCB CTO, monthly ETP/STP NABL water test reports, and DG set stack emission checks.",
    [
      "Verify SPCB Consent to Operate (CTO) covers current bed capacity and DG sets.",
      "Collect monthly ETP/STP treated water samples for BOD/COD/TSS/pH testing via NABL lab.",
      "Submit periodic SPCB returns and renew CTO 60 days before expiry.",
    ],
    "Monthly / Renewal",
    "60 days prior to CTO expiry",
    "High",
    "Valid SPCB CTO & Monthly ETP Lab Reports",
    "Closure directions u/s 33A Water Act",
    HOSPITALS_ONLY,
    true,
  ],
  [
    "hc-labour-hr",
    "Healthcare EPF, ESIC, POSH Act & Contract Housekeeping Compliance",
    "EPFO / ESIC / District Officer (POSH)",
    "EPF Act 1952, ESIC Act 1948 & POSH Act 2013",
    "Para 38 EPF / Reg 31 ESIC / Sec 21 POSH",
    "Ensure timely social security remittance for clinical/support staff and safe workplace POSH governance.",
    "Monthly EPF/ESIC challans by 15th, POSH IC constitution & Jan 31 annual report, and contractor wage audits.",
    [
      "Reconcile payroll muster roll including nursing shifts and remit EPF & ESIC by 15th of next month.",
      "Verify housekeeping, security, and dietary contractors' EPF/ESIC challans before invoice release.",
      "Conduct annual POSH awareness for doctors/nurses/staff and file annual POSH report by 31st January.",
    ],
    "Monthly / Annual",
    "15th monthly (PF/ESI) · Jan 31 (POSH)",
    "Critical",
    "EPF ECR, ESIC Challans & POSH Annual Filing Receipt",
    "Damages up to 25% p.a. (EPF) / Rs. 50,000 fine (POSH)",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-finance-tax",
    "Healthcare GST Exemption vs Taxable Supply & TDS (194J / 194C)",
    "CBIC / Income Tax Department",
    "CGST Act, 2017 (Notif. 12/2017-CT Rate) & Income Tax Act, 1961",
    "Entry 74 Notif. 12/2017 & Sec 194J",
    "Accurately segregate exempt clinical healthcare services from taxable room/cosmetic/pharmacy supplies and deduct TDS.",
    "Monthly GSTR-1/3B filings, consultant doctor TDS u/s 194J, and quarterly 26Q returns.",
    [
      "Classify billing heads: exempt healthcare vs taxable room rent (>Rs. 5,000 non-ICU), cosmetic procedures, and pharmacy.",
      "Deduct TDS u/s 194J on consultant doctor payouts and u/s 194C on AMC/vendor contracts; deposit by 7th.",
      "File monthly GSTR-1 (11th) & GSTR-3B (20th) and quarterly TDS 24Q/26Q returns.",
    ],
    "Monthly / Quarterly",
    "7th (TDS) · 11th/20th (GST)",
    "Critical",
    "GSTR-1/3B ARNs, Challan 281 & 26Q Acknowledgements",
    "Late fee u/s 47 CGST + 18% interest / Sec 234E TDS fee",
    ALL_FACILITIES,
    true,
  ],
  [
    "hc-facility-safety",
    "Hospital Fire NOC, ICU/OT Evacuation Drill & MGPS Gas Safety",
    "State Fire & Rescue Services / PESO",
    "State Fire Prevention Acts & NBC 2016 (Group C Institutional)",
    "NBC Part 4 Fire & Life Safety",
    "Protect immobile ICU/ward patients through certified fire detection, smoke compartmentalization & oxygen pipeline safety.",
    "Valid Fire NOC, half-yearly evacuation drill logs, MGPS manifold pressure test, and lift licence.",
    [
      "Inspect smoke detectors, sprinklers, fire exits, and ICU oxygen shut-off valves monthly.",
      "Conduct half-yearly hospital fire & horizontal evacuation mock drills with nursing/security staff.",
      "Renew State Fire NOC and passenger/stretcher lift licences prior to expiry.",
    ],
    "Half-Yearly / Annual",
    "Prior to Fire NOC expiry",
    "Critical",
    "Valid Fire NOC, Mock Drill Logs & MGPS Inspection Report",
    "Building sealing & criminal negligence under BNS/Fire Act",
    ALL_FACILITIES,
    true,
  ],
];

export const HEALTHCARE_COMPLIANCE_CATALOGUE: HealthcareWorkflowTemplate[] =
  RAW_HEALTHCARE_WORKFLOWS.map((t, idx) => {
    const fn = HEALTHCARE_FUNCTIONS.find((f) => f.key === t[0]) || HEALTHCARE_FUNCTIONS[0];
    return {
      templateId: `HC-${String(idx + 1).padStart(2, "0")}`,
      functionKey: t[0],
      complianceName: t[1],
      authority: t[2],
      actAndRule: t[3],
      sectionRef: t[4],
      complianceObjective: t[5],
      description: t[5],
      implementationRequirements: t[6],
      implementationSteps: t[7],
      defaultPeriodicity: t[8],
      defaultDueRule: t[9],
      riskClassification: t[10],
      evidenceRequirement: t[11],
      penaltyForDelay: t[12],
      facilityApplicability: t[13],
      verifiedStatutoryRule: t[14],
      department: fn.defaultDepartment,
      responsibleRole: fn.responsibleRole,
      accountableRole: fn.accountableRole,
      reviewerRole: fn.reviewerRole,
      raciAssignment: {
        R: fn.responsibleRole,
        A: fn.accountableRole,
        C: "LEG / Quality",
        I: "BOD / CEO",
      },
      priorityTier:
        t[10] === "Critical"
          ? /pcpndt|aerb|biomedical|blood bank|posh/i.test(t[1])
            ? "Priority 2"
            : "Priority 1"
          : "Priority 3",
      formRef: t[4].split("/")[0].trim().slice(0, 22),
      reminderSchedule: "T-30 · T-7 · T-1",
      capaGuidance:
        "If non-compliant or overdue: log root-cause in CAPA Management, assign department owner, upload corrective evidence, and verify closure.",
      applicabilityCriteria: { universal: true },
    };
  });

export function detectIndustryMode(company: any): "healthcare" | "factory" | "other" {
  const mode = String(company?.industryMode || "").toLowerCase();
  if (mode === "healthcare" || mode === "factory" || mode === "other") {
    return mode as "healthcare" | "factory" | "other";
  }
  const ind = `${company?.industrySector || ""} ${company?.subIndustry || ""}`.toLowerCase();
  if (/health|hospital|clinic|diagnostic|lab|medical|pharma/i.test(ind)) return "healthcare";
  if (/factory|manufactur|industrial|plant|firework|auto|textile|steel|cement/i.test(ind)) return "factory";
  return "other";
}

export function normalizeFacilityKey(company: any): HealthcareFacilityKey {
  const raw = String(
    company?.facilityClassification || company?.subIndustry || ""
  ).toLowerCase();
  if (/diagnostic|lab|pathology|imaging/i.test(raw)) return "diagnostic-labs";
  if (/small/i.test(raw)) return "small-hospitals";
  if (/large|tertiary|200/i.test(raw)) return "large-hospitals";
  if (/private|multi/i.test(raw)) return "private-hospitals";
  return "private-hospitals";
}
