// src/data/multiSectorWorkflowEngine.ts
// GOVENICS Enterprise Multi-Sector Compliance Workflow Management Engine
// Configurable Taxonomy (19+ Sectors) -> 12 Compliance Functions -> Applicability Engine
// -> 20-Field Reusable Workflow Templates -> 6 Worklist Views (Role, Group, Dependency, Approval, Exception, Time)

export type WorkflowStatus =
  | "Draft"
  | "Scheduled"
  | "Ready"
  | "To Do"
  | "In Progress"
  | "Blocked"
  | "Submitted"
  | "In Review"
  | "Revision Required"
  | "Approved"
  | "Completed"
  | "Cancelled";

export type ApplicabilityDecision =
  | "Applicable"
  | "Not Applicable"
  | "Conditional"
  | "Pending Assessment"
  | "Awaiting Legal Verification";

export type TemplateState = "Draft" | "Review" | "Approved" | "Published" | "Retired";

export interface IndustryTaxonomyItem {
  code: string;
  name: string;
  subIndustries: string[];
  defaultFunctions: string[];
}

export interface CentralComplianceFunction {
  key: string;
  name: string;
  shortName: string;
  description: string;
  defaultDepartment: string;
}

export interface WorkflowActivityDef {
  activityId: string;
  title: string;
  stage: string;
  responsibleRole: string;
  assignedGroup: string;
  predecessorActivityIds: string[];
  approvalRequired: boolean;
  approverRole?: string;
  evidenceRequirement: string;
  slaDays: number;
}

export interface SectorWorkflowTemplate {
  templateCode: string;
  version: number;
  state: TemplateState;
  workflowName: string;
  obligationId: string;
  obligationTitle: string;
  industryCode: string;
  subIndustry: string;
  functionKey: string;
  jurisdiction: string;
  regulatoryAuthority: string;
  actAndRule: string;
  sectionRef: string;
  effectiveDate: string;
  amendmentVersion: string;
  applicabilityConditions: {
    industries: string[];
    subIndustries?: string[];
    minEmployees?: number;
    requiresOperations?: string[];
    entityTypes?: string[];
    universal?: boolean;
  };
  frequency:
    | "Daily"
    | "Weekly"
    | "Monthly"
    | "Quarterly"
    | "Half-Yearly"
    | "Annually"
    | "Event-Based"
    | "Renewal-Based"
    | "Inspection-Based";
  statutoryDueRule: string;
  riskClassification: "Critical" | "High" | "Medium" | "Low";
  sourceReference: string;
  verificationStatus: "Verified" | "Awaiting Legal Verification";
  stages: string[];
  activities: WorkflowActivityDef[];
  approvalMatrix: Array<{ level: number; role: string; type: "Sequential" | "Parallel" }>;
  escalationMatrix: Array<{ level: number; afterDays: number; ownerRole: string }>;
  capaRequiredOnException: boolean;
  closureConditions: string;
}

export interface WorklistInstance {
  instanceKey: string;
  organizationId: string;
  legalEntityId: string;
  facilityId: string;
  industryCode: string;
  subIndustry: string;
  functionKey: string;
  functionName: string;
  obligationId: string;
  obligationTitle: string;
  templateCode: string;
  templateVersion: number;
  activityId: string;
  activityTitle: string;
  workflowStage: string;
  status: WorkflowStatus;
  isOverdue: boolean;
  hasException: boolean;
  isCritical: boolean;
  isEscalated: boolean;
  riskClassification: "Critical" | "High" | "Medium" | "Low";
  priority: "Critical" | "High" | "Medium" | "Low";
  frequency: string;
  reportingPeriod: string;
  department: string;
  assignedGroup: string;
  groupLead: string;
  responsibleRole: string;
  responsibleUser: string;
  accountableRole: string;
  reviewerRole: string;
  approverRole: string;
  escalationOwner: string;
  escalationLevel: number;
  predecessorKeys: string[];
  dueDate: string;
  slaTarget: string;
  evidenceRequirement: string;
  evidenceRefs: Array<{ id: string; name: string; version: number; status: string; uploadedAt: string }>;
  approvalHistory: Array<{ decision: string; actor: string; role: string; comment: string; timestamp: string }>;
  exceptionDetails?: {
    severity: string;
    reason: string;
    rootCause: string;
    correctiveAction: string;
    preventiveAction: string;
    targetDate: string;
    capaLinked: boolean;
    verifiedClosed: boolean;
  } | null;
  jiraParentKey?: string | null;
  jiraIssueKey?: string | null;
  actAndRule: string;
  regulatoryAuthority: string;
  verificationStatus: "Verified" | "Awaiting Legal Verification";
  auditTrail: Array<{ action: string; actor: string; timestamp: string; details: string }>;
}

// ============================================================================
// 1. CONFIGURABLE MULTI-SECTOR INDUSTRY TAXONOMY (19+ SECTORS)
// ============================================================================
export const MULTI_SECTOR_TAXONOMY: IndustryTaxonomyItem[] = [
  {
    code: "manufacturing",
    name: "Manufacturing",
    subIndustries: ["Automotive", "Electronics", "Machinery", "Industrial Equipment", "Heavy Engineering", "Fireworks & Explosives"],
    defaultFunctions: ["regulatory", "labour", "ehs", "licensing", "taxation", "supply-chain", "esg"],
  },
  {
    code: "textile",
    name: "Textile & Apparel",
    subIndustries: ["Spinning", "Weaving", "Knitting", "Dyeing", "Processing", "Garment Manufacturing"],
    defaultFunctions: ["ehs", "labour", "regulatory", "licensing", "taxation", "export-trade", "supply-chain"],
  },
  {
    code: "healthcare",
    name: "Healthcare",
    subIndustries: ["General Healthcare", "Diagnostic Laboratories", "Small Hospitals", "Private Hospitals", "Large Hospitals"],
    defaultFunctions: ["regulatory", "licensing", "ehs", "labour", "taxation", "governance", "risk", "cyber-privacy"],
  },
  {
    code: "pharmaceuticals",
    name: "Pharmaceuticals",
    subIndustries: ["API", "Formulations", "Medical Devices", "Biotechnology"],
    defaultFunctions: ["regulatory", "licensing", "ehs", "labour", "supply-chain", "esg", "risk"],
  },
  {
    code: "chemicals",
    name: "Chemicals",
    subIndustries: ["Specialty Chemicals", "Petrochemicals", "Industrial Chemicals"],
    defaultFunctions: ["ehs", "licensing", "regulatory", "labour", "taxation", "esg", "risk"],
  },
  {
    code: "bfsi",
    name: "BFSI",
    subIndustries: ["Banking", "NBFC", "Insurance", "Financial Services"],
    defaultFunctions: ["regulatory", "governance", "risk", "cyber-privacy", "taxation", "escrow", "labour"],
  },
  {
    code: "it-tech",
    name: "IT & Technology",
    subIndustries: ["Software Development", "SaaS", "IT Services", "Data Centres"],
    defaultFunctions: ["cyber-privacy", "labour", "governance", "risk", "taxation", "export-trade"],
  },
  {
    code: "gcc",
    name: "GCC (Global Capability Centres)",
    subIndustries: ["IT Operations", "Finance Shared Services", "Engineering", "Business Operations"],
    defaultFunctions: ["cyber-privacy", "labour", "governance", "taxation", "export-trade", "risk"],
  },
  {
    code: "food-processing",
    name: "Food Processing",
    subIndustries: ["Packaged Foods", "Dairy", "Beverages", "Cold Storage", "Agro Processing"],
    defaultFunctions: ["regulatory", "ehs", "licensing", "labour", "supply-chain", "taxation"],
  },
  {
    code: "construction",
    name: "Construction & Infrastructure",
    subIndustries: ["Commercial Real Estate", "Roads & Highways", "Industrial EPC", "Urban Infrastructure"],
    defaultFunctions: ["ehs", "labour", "licensing", "regulatory", "supply-chain", "taxation"],
  },
  {
    code: "logistics",
    name: "Logistics & Warehousing",
    subIndustries: ["3PL Warehousing", "Cold Chain Logistics", "Freight & Transport", "Port & Customs"],
    defaultFunctions: ["ehs", "labour", "licensing", "supply-chain", "taxation", "export-trade"],
  },
  {
    code: "energy",
    name: "Energy & Utilities",
    subIndustries: ["Renewable Power", "Thermal Power", "Transmission & Distribution", "Oil & Gas"],
    defaultFunctions: ["ehs", "regulatory", "licensing", "esg", "risk", "labour"],
  },
  {
    code: "retail",
    name: "Retail & E-Commerce",
    subIndustries: ["Omnichannel Retail", "E-Commerce Marketplace", "FMCG Distribution"],
    defaultFunctions: ["taxation", "labour", "licensing", "cyber-privacy", "supply-chain"],
  },
  {
    code: "mining",
    name: "Mining & Metals",
    subIndustries: ["Mineral Extraction", "Quarrying", "Smelting & Refining"],
    defaultFunctions: ["ehs", "licensing", "regulatory", "labour", "esg", "risk"],
  },
  {
    code: "education",
    name: "Education & EdTech",
    subIndustries: ["Universities", "Schools", "EdTech Platforms"],
    defaultFunctions: ["regulatory", "labour", "cyber-privacy", "governance", "licensing"],
  },
  {
    code: "hospitality",
    name: "Hospitality & Tourism",
    subIndustries: ["Hotels & Resorts", "Restaurants & Catering", "Travel Services"],
    defaultFunctions: ["licensing", "ehs", "labour", "taxation", "cyber-privacy"],
  },
  {
    code: "agriculture",
    name: "Agriculture & Agri-Tech",
    subIndustries: ["Commercial Farming", "Seeds & Fertilizers", "Agri-Tech Platforms"],
    defaultFunctions: ["regulatory", "licensing", "supply-chain", "labour", "esg"],
  },
  {
    code: "other",
    name: "Other Industries",
    subIndustries: ["Diversified Enterprise", "Professional Services", "Media & Telecom"],
    defaultFunctions: ["regulatory", "labour", "taxation", "governance", "risk", "cyber-privacy"],
  },
];

// ============================================================================
// 2. CENTRALIZED 12 COMPLIANCE FUNCTIONS
// ============================================================================
export const CENTRAL_COMPLIANCE_FUNCTIONS: CentralComplianceFunction[] = [
  { key: "regulatory", name: "Regulatory Compliance", shortName: "Regulatory", description: "Sector-specific statutory filings, regulatory circulars & authority inspections", defaultDepartment: "Compliance & Legal" },
  { key: "labour", name: "Labour & Employment", shortName: "Labour", description: "EPF, ESIC, wages, factory/S&E registers, CLRA contractors & POSH", defaultDepartment: "Human Resources" },
  { key: "ehs", name: "EHS", shortName: "EHS", description: "Workplace safety, environmental consents, emissions, wastewater & hazardous waste", defaultDepartment: "EHS & Safety" },
  { key: "licensing", name: "Licensing & Permits", shortName: "Licensing", description: "Factory, FSSAI, CDSCO, CEA, PESO, Fire NOC & municipal statutory renewals", defaultDepartment: "Operations & Admin" },
  { key: "taxation", name: "Taxation & Trade", shortName: "Tax & Trade", description: "GST returns, ITC reconciliation, TDS, Income Tax & statutory audits", defaultDepartment: "Finance & Tax" },
  { key: "export-trade", name: "Export & International Trade Services", shortName: "Export & Trade", description: "IEC, LUT, customs documentation, FEMA/EDPMS & export incentives", defaultDepartment: "EXIM & Trade" },
  { key: "supply-chain", name: "Supply Chain Compliance", shortName: "Supply Chain", description: "Vendor compliance audits, contractor verification, traceability & logistics", defaultDepartment: "Procurement" },
  { key: "escrow", name: "Escrow Services", shortName: "Escrow", description: "Escrow account governance, tripartite agreements & disbursement controls", defaultDepartment: "Treasury & Legal" },
  { key: "governance", name: "Enterprise Governance", shortName: "Governance", description: "MCA/ROC filings, board resolutions, statutory registers & policy approvals", defaultDepartment: "Company Secretary" },
  { key: "risk", name: "Enterprise Risk Management", shortName: "ERM", description: "Risk register reviews, internal control testing, FMEA & audit remediation", defaultDepartment: "Risk & Audit" },
  { key: "esg", name: "ESG & Sustainability", shortName: "ESG", description: "BRSR/ESG disclosures, energy/water audits, carbon & EPR waste compliance", defaultDepartment: "Sustainability" },
  { key: "cyber-privacy", name: "Cybersecurity & Data Privacy", shortName: "Cyber & Privacy", description: "DPDP Act 2023 safeguards, CERT-In 6-hour incident response, VAPT & access reviews", defaultDepartment: "InfoSec & IT" },
];

// ============================================================================
// 3. STANDARD 13-STAGE COMPLIANCE LIFECYCLE
// ============================================================================
export const STANDARD_WORKFLOW_STAGES = [
  "Applicability Assessment",
  "Obligation Activation",
  "Workflow Generation",
  "Role & Group Assignment",
  "Dependency Planning",
  "Scheduling",
  "Task Execution",
  "Evidence Submission",
  "Departmental Verification",
  "Compliance Review",
  "Approval",
  "Closure",
  "Audit & Reporting",
];

// ============================================================================
// 4. REUSABLE MULTI-SECTOR WORKFLOW TEMPLATE LIBRARY (9+ SECTORS, MULTI-ACTIVITY)
// ============================================================================
export const SECTOR_WORKFLOW_TEMPLATES: SectorWorkflowTemplate[] = [
  // ── TEXTILE & APPAREL ──
  {
    templateCode: "WF-TEX-EHS-01",
    version: 1,
    state: "Published",
    workflowName: "Textile Effluent (ETP/ZLD) & Chemical Handling Compliance",
    obligationId: "OBL-TEX-01",
    obligationTitle: "SPCB Water/Air Consent (CTO), ETP/ZLD Monitoring & Chemical Safety",
    industryCode: "textile",
    subIndustry: "Dyeing / Processing",
    functionKey: "ehs",
    jurisdiction: "India (Central & State SPCB)",
    regulatoryAuthority: "State Pollution Control Board (SPCB)",
    actAndRule: "Water (Prevention & Control of Pollution) Act, 1974 & MSIHC Rules, 1989",
    sectionRef: "Sec 25/26 Water Act & CTO Discharge Conditions",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["textile"], requiresOperations: ["dyeing", "processing", "wet", "manufacturing"] },
    frequency: "Monthly",
    statutoryDueRule: "Monthly ETP outlet NABL testing & CTO renewal 60 days prior to expiry",
    riskClassification: "Critical",
    sourceReference: "SPCB Consent to Operate (CTO) & CPCB Textile Sector Standards",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Departmental Verification", "Compliance Review", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Inspect dye/chemical storage MSDS & secondary containment", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "EHS Operations Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Chemical Storage Inspection Checklist & Photos", slaDays: 5 },
      { activityId: "ACT-2", title: "Collect ETP/ZLD treated water sample & obtain NABL lab report", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "ETP & Utility Team", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "NABL BOD/COD/TDS/pH Lab Report", slaDays: 10 },
      { activityId: "ACT-3", title: "Verify discharge compliance against SPCB CTO limits & approve", stage: "Approval", responsibleRole: "CO", assignedGroup: "Compliance Committee", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Signed SPCB Compliance Sign-Off", slaDays: 15 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 3, ownerRole: "DH" }, { level: 2, afterDays: 7, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "NABL report within CTO limits and CCO approval recorded.",
  },
  {
    templateCode: "WF-TEX-LAB-02",
    version: 1,
    state: "Published",
    workflowName: "Textile Factory Labour Registers, Wages & Working Hours Compliance",
    obligationId: "OBL-TEX-02",
    obligationTitle: "Factories Act Registers, Minimum Wages, EPF/ESIC & Shift Hours Audit",
    industryCode: "textile",
    subIndustry: "Garment Manufacturing / Spinning",
    functionKey: "labour",
    jurisdiction: "India (Central & State Labour)",
    regulatoryAuthority: "Chief Inspector of Factories / EPFO / ESIC",
    actAndRule: "Factories Act, 1948; EPF Act, 1952; ESIC Act, 1948",
    sectionRef: "Sec 51–62 (Working Hours), Monthly ECR (15th)",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["textile"], minEmployees: 10 },
    frequency: "Monthly",
    statutoryDueRule: "EPF & ESIC remittance by 15th of following month",
    riskClassification: "High",
    sourceReference: "EPFO / ESIC Portals & State Factory Rules",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Compliance Review", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Reconcile shift attendance, overtime register & minimum wage muster roll", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "HR & Payroll Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Monthly Wage & Overtime Register", slaDays: 7 },
      { activityId: "ACT-2", title: "File EPF ECR & ESIC monthly challans and upload payment receipts", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "HR & Payroll Team", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "DH", evidenceRequirement: "EPF TRRN & ESIC Challan Receipts", slaDays: 14 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 2, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Both EPF & ESIC challans verified before 15th.",
  },

  // ── MANUFACTURING & AUTOMOTIVE ──
  {
    templateCode: "WF-MFG-EHS-01",
    version: 1,
    state: "Published",
    workflowName: "Manufacturing Machine Safety, Pressure Vessels & Hazardous Waste",
    obligationId: "OBL-MFG-01",
    obligationTitle: "Statutory Testing of Lifting/Pressure Equipment & Hazardous Waste Manifest",
    industryCode: "manufacturing",
    subIndustry: "Automotive / Machinery / Heavy Engineering",
    functionKey: "ehs",
    jurisdiction: "India (DISH & SPCB)",
    regulatoryAuthority: "Directorate of Industrial Safety & Health (DISH) / SPCB",
    actAndRule: "Factories Act, 1948 (Sec 28–31) & Hazardous Waste Management Rules, 2016",
    sectionRef: "Form 8/9/11 Competent Person Testing & Form-10 HW Manifest",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["manufacturing", "chemicals"] },
    frequency: "Half-Yearly",
    statutoryDueRule: "Pressure vessels every 6 months; lifting tackles annually; HW Form-4 by 30th June",
    riskClassification: "Critical",
    sourceReference: "State Factory Rules & MoEFCC Hazardous Waste Rules 2016",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Departmental Verification", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Execute machine guarding & preventive maintenance safety inspection", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Plant Maintenance & EHS", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Machine Safety Audit Sheet", slaDays: 7 },
      { activityId: "ACT-2", title: "Obtain Competent Person Form 8/9/11 certificates & HW Form-10 manifests", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "Plant Maintenance & EHS", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "Signed Competent Person Certificates & Form-10", slaDays: 14 },
      { activityId: "ACT-3", title: "Plant Head & EHS Officer compliance verification sign-off", stage: "Approval", responsibleRole: "CO", assignedGroup: "Safety Committee", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Approved Plant Safety Sign-Off", slaDays: 20 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 3, ownerRole: "DH" }, { level: 2, afterDays: 5, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Zero uncertified pressure/lifting assets and valid TSDF handover manifest.",
  },

  // ── IT & TECHNOLOGY / GCC ──
  {
    templateCode: "WF-IT-CYB-01",
    version: 1,
    state: "Published",
    workflowName: "IT Cybersecurity, CERT-In Log Retention, VAPT & User Access Review",
    obligationId: "OBL-IT-01",
    obligationTitle: "DPDP Act 2023 Safeguards, CERT-In 180-Day Logging & Quarterly Access Review",
    industryCode: "it-tech",
    subIndustry: "Software Development / SaaS / IT Services",
    functionKey: "cyber-privacy",
    jurisdiction: "India (MeitY / CERT-In)",
    regulatoryAuthority: "CERT-In & Data Protection Board of India",
    actAndRule: "Digital Personal Data Protection Act, 2023 & CERT-In Directions, 2022",
    sectionRef: "Sec 8 DPDP Safeguards & 6-Hour Cyber Incident / 180-Day Log Retention",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.2",
    applicabilityConditions: { industries: ["it-tech", "gcc", "bfsi", "retail"] },
    frequency: "Quarterly",
    statutoryDueRule: "Quarterly user access & backup verification; semi-annual VAPT; 6-hour incident reporting",
    riskClassification: "Critical",
    sourceReference: "CERT-In Directions (28 Apr 2022) & DPDP Act 2023",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Compliance Review", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Audit privileged/production user access & revoke exited employee accounts", stage: "Task Execution", responsibleRole: "IT", assignedGroup: "InfoSec & IT Ops", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "IAM Access Review Export & Revocation Tickets", slaDays: 7 },
      { activityId: "ACT-2", title: "Verify 180-day NTP-synced SIEM logs, encrypted backup restore & VAPT status", stage: "Evidence Submission", responsibleRole: "IT", assignedGroup: "InfoSec & IT Ops", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "SIEM Retention Proof & DR Restore Test Report", slaDays: 12 },
      { activityId: "ACT-3", title: "CISO / CCO Privacy & Security Governance Approval", stage: "Approval", responsibleRole: "CO", assignedGroup: "Security Governance Board", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Signed Quarterly InfoSec Attestation", slaDays: 15 },
    ],
    approvalMatrix: [{ level: 1, role: "IT", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 2, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Zero orphaned admin accounts and verified 180-day log retention.",
  },

  // ── PHARMACEUTICALS ──
  {
    templateCode: "WF-PHA-REG-01",
    version: 1,
    state: "Published",
    workflowName: "Pharmaceutical Schedule-M GMP, Batch Records & Equipment Calibration",
    obligationId: "OBL-PHA-01",
    obligationTitle: "Revised Schedule-M GMP Compliance, Quality Deviation & Calibration Control",
    industryCode: "pharmaceuticals",
    subIndustry: "Formulations / API / Medical Devices",
    functionKey: "regulatory",
    jurisdiction: "India (CDSCO / SLA)",
    regulatoryAuthority: "CDSCO & State Drug Licensing Authority",
    actAndRule: "Drugs & Cosmetics Rules, 1945 (Revised Schedule M, 2023 Notification)",
    sectionRef: "Part I GMP, Batch Manufacturing Records (BMR) & Calibration",
    effectiveDate: "2024-01-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["pharmaceuticals"] },
    frequency: "Monthly",
    statutoryDueRule: "Continuous batch verification; monthly QA deviation & calibration review",
    riskClassification: "Critical",
    sourceReference: "MoHFW G.S.R. 922(E) Revised Schedule M",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Departmental Verification", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Verify production/QC equipment calibration & cleanroom environmental logs", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "QA & Validation Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Calibration Certificates & HVAC/Cleanroom Logs", slaDays: 5 },
      { activityId: "ACT-2", title: "Review Batch Manufacturing Records (BMR) & close open quality deviations", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "QA & Validation Team", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "Signed BMR & Deviation/CAPA Log", slaDays: 10 },
      { activityId: "ACT-3", title: "Head QA / Technical Director GMP Release Approval", stage: "Approval", responsibleRole: "DH", assignedGroup: "Quality Council", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "GMP Monthly Compliance Certificate", slaDays: 15 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 2, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "100% batch deviations closed with verified CAPA.",
  },

  // ── BFSI ──
  {
    templateCode: "WF-BFSI-REG-01",
    version: 1,
    state: "Published",
    workflowName: "BFSI KYC/AML Control Testing & Regulatory Filing Governance",
    obligationId: "OBL-BFSI-01",
    obligationTitle: "PMLA KYC/AML Periodic Review, STR/CTR Readiness & Internal Control Audit",
    industryCode: "bfsi",
    subIndustry: "Banking / NBFC / Insurance / Financial Services",
    functionKey: "regulatory",
    jurisdiction: "India (RBI / SEBI / IRDAI / FIU-IND)",
    regulatoryAuthority: "RBI / FIU-IND / Sector Regulator",
    actAndRule: "Prevention of Money Laundering Act (PMLA), 2002 & RBI Master Direction – KYC",
    sectionRef: "Sec 12 PMLA Record Maintenance, CTR (15th Monthly) & Periodic KYC",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["bfsi"] },
    frequency: "Monthly",
    statutoryDueRule: "CTR by 15th of succeeding month; STR within 7 days of suspicion confirmation",
    riskClassification: "Critical",
    sourceReference: "FIU-IND Reporting Guidelines & RBI KYC Master Direction",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Compliance Review", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Run transaction monitoring & high-risk KYC exception screening", stage: "Task Execution", responsibleRole: "CO", assignedGroup: "AML & Risk Monitoring Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "AML Screening Summary & Alert Disposition Log", slaDays: 7 },
      { activityId: "ACT-2", title: "Prepare FIU-IND CTR/STR package & internal control test sheet", stage: "Evidence Submission", responsibleRole: "CO", assignedGroup: "AML & Risk Monitoring Team", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "FIU-IND Filing Acknowledgement & Control Test Sheet", slaDays: 12 },
      { activityId: "ACT-3", title: "Principal Officer / CCO statutory sign-off", stage: "Approval", responsibleRole: "CCO", assignedGroup: "Compliance Committee", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Signed Principal Officer Attestation", slaDays: 15 },
    ],
    approvalMatrix: [{ level: 1, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 1, ownerRole: "CEO" }],
    capaRequiredOnException: true,
    closureConditions: "FIU-IND receipts archived and Principal Officer approval logged.",
  },

  // ── FOOD PROCESSING ──
  {
    templateCode: "WF-FOOD-REG-01",
    version: 1,
    state: "Published",
    workflowName: "Food Processing FSSAI Licensing, Hygiene, Water & Traceability Audit",
    obligationId: "OBL-FOOD-01",
    obligationTitle: "FSSAI Schedule-4 Hygiene, NABL Potable Water Test & Batch Traceability",
    industryCode: "food-processing",
    subIndustry: "Packaged Foods / Dairy / Beverages",
    functionKey: "regulatory",
    jurisdiction: "India (FSSAI)",
    regulatoryAuthority: "Food Safety and Standards Authority of India (FSSAI)",
    actAndRule: "Food Safety and Standards Act, 2006 & FSS (Licensing) Regulations, 2011",
    sectionRef: "Schedule 4 Sanitary/Hygienic Requirements & Annual Return (Form D-1)",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["food-processing", "hospitality"] },
    frequency: "Quarterly",
    statutoryDueRule: "Half-yearly water/product testing; Annual Return Form D-1 by 31st May",
    riskClassification: "Critical",
    sourceReference: "FSSAI FoSCoS Portal & Schedule 4 Checklist",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Departmental Verification", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Execute plant pest-control, Schedule-4 hygiene & food-handler medical check", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Food Quality & Hygiene Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Schedule-4 Inspection Sheet & Pest Control Log", slaDays: 7 },
      { activityId: "ACT-2", title: "Upload NABL potable water/product lab test & lot traceability drill", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "Food Quality & Hygiene Team", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "NABL Water/Microbiology Reports & Mock Recall Log", slaDays: 15 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 3, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Passing NABL water/microbiology test and signed Schedule-4 audit.",
  },

  // ── HEALTHCARE (PRIVATE / LARGE HOSPITALS & DIAGNOSTIC LABS) ──
  {
    templateCode: "WF-HC-BMW-01",
    version: 1,
    state: "Published",
    workflowName: "Healthcare Biomedical Waste (BMW) Segregation, Barcoding & Form-IV",
    obligationId: "OBL-HC-01",
    obligationTitle: "Bio-Medical Waste Management Rules 2016 — Segregation, CBMWTF & Form-IV",
    industryCode: "healthcare",
    subIndustry: "Private Hospitals / Large Hospitals / Diagnostic Laboratories",
    functionKey: "ehs",
    jurisdiction: "India (SPCB / CPCB)",
    regulatoryAuthority: "State Pollution Control Board (SPCB)",
    actAndRule: "Bio-Medical Waste Management Rules, 2016 (amended 2018/2019)",
    sectionRef: "Rule 4, Rule 8, Rule 10 & Form-IV Annual Return",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["healthcare"] },
    frequency: "Monthly",
    statutoryDueRule: "Daily barcode manifest; Form-IV Annual Return by 30th June",
    riskClassification: "Critical",
    sourceReference: "MoEFCC BMW Rules 2016",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Compliance Review", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Audit ward/lab colour-coded segregation bins & barcode scanning logs", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Hospital EHS & IPC Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Ward Segregation Audit & Barcode Manifest", slaDays: 5 },
      { activityId: "ACT-2", title: "Reconcile CBMWTF handover weights & submit SPCB monthly/annual compliance", stage: "Approval", responsibleRole: "CO", assignedGroup: "Hospital Compliance Committee", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "CBMWTF Receipts & SPCB Form-IV Acknowledgement", slaDays: 12 },
    ],
    approvalMatrix: [{ level: 1, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 2, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "100% barcoded CBMWTF handover reconciled and approved.",
  },
  {
    templateCode: "WF-HC-LAB-02",
    version: 1,
    state: "Published",
    workflowName: "Diagnostic Laboratory IQC/EQAS, Calibration & PCPNDT Form-F Workflow",
    obligationId: "OBL-HC-02",
    obligationTitle: "ISO 15189 IQC/EQAS Quality Control & PCPNDT Monthly Form-F Compliance",
    industryCode: "healthcare",
    subIndustry: "Diagnostic Laboratories",
    functionKey: "regulatory",
    jurisdiction: "India (District Appropriate Authority / NABL)",
    regulatoryAuthority: "District Appropriate Authority (PCPNDT) / NABL",
    actAndRule: "PCPNDT Act, 1994 (Rule 9 Form-F) & ISO 15189:2022",
    sectionRef: "Form-F (5th Monthly) & Clause 7.3.7 IQC/EQAS",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["healthcare"], subIndustries: ["diagnostic", "lab"] },
    frequency: "Monthly",
    statutoryDueRule: "Form-F by 5th of following month; monthly EQAS review",
    riskClassification: "Critical",
    sourceReference: "PCPNDT Rules 1996 & NABL 112",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Compile daily Levey-Jennings IQC charts & EQAS Z-score reports", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Lab Quality Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "IQC / EQAS Summary Report", slaDays: 4 },
      { activityId: "ACT-2", title: "Audit 100% Form-F records & submit monthly PCPNDT filing by 5th", stage: "Approval", responsibleRole: "CO", assignedGroup: "Lab Compliance Lead", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Form-F Filing Receipt", slaDays: 5 },
    ],
    approvalMatrix: [{ level: 1, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 1, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Zero Westgard unresolved errors and Form-F filed before 5th.",
  },

  // ── CONSTRUCTION & INFRASTRUCTURE ──
  {
    templateCode: "WF-CON-EHS-01",
    version: 1,
    state: "Published",
    workflowName: "Construction Site Safety, BOCW Cess & Contractor PPE Verification",
    obligationId: "OBL-CON-01",
    obligationTitle: "BOCW Act Registration, Site Safety Audit & Contractor Compliance",
    industryCode: "construction",
    subIndustry: "Commercial / Industrial EPC",
    functionKey: "ehs",
    jurisdiction: "India (State Labour / BOCW Board)",
    regulatoryAuthority: "State BOCW Welfare Board & Labour Dept",
    actAndRule: "Building and Other Construction Workers (RECS) Act, 1996 & Cess Act, 1996",
    sectionRef: "Sec 7 Registration, Sec 38 Safety Committee & 1% BOCW Cess",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["construction"] },
    frequency: "Monthly",
    statutoryDueRule: "Monthly site safety inspection & contractor CLRA/EPF verification",
    riskClassification: "Critical",
    sourceReference: "BOCW Act 1996 & State BOCW Rules",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Inspect working-at-height harnesses, scaffolding & site PPE compliance", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Site Safety Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Site Safety Inspection Checklist", slaDays: 5 },
      { activityId: "ACT-2", title: "Verify contractor BOCW worker cards, CLRA licence & EPF/ESIC challans", stage: "Approval", responsibleRole: "CO", assignedGroup: "Project Compliance Team", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "DH", evidenceRequirement: "Contractor Statutory Clearance Pack", slaDays: 12 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 2, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "Zero unresolved critical site safety hazards and verified contractor challans.",
  },

  // ── LOGISTICS & WAREHOUSING ──
  {
    templateCode: "WF-LOG-EHS-01",
    version: 1,
    state: "Published",
    workflowName: "Warehouse Fire Safety, Fleet Compliance & E-Way Bill Reconciliation",
    obligationId: "OBL-LOG-01",
    obligationTitle: "Warehouse Fire NOC Inspection, Fleet Fitness & GST E-Way Bill Audit",
    industryCode: "logistics",
    subIndustry: "3PL Warehousing / Freight & Transport",
    functionKey: "supply-chain",
    jurisdiction: "India (RTO / Fire Dept / CBIC)",
    regulatoryAuthority: "State Fire Services / RTO / CBIC",
    actAndRule: "Motor Vehicles Act, 1988; NBC Part IV; CGST Rule 138 (E-Way Bill)",
    sectionRef: "Vehicle Fitness/PUC/DL Validity & E-Way Bill Reconciliation",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["logistics"] },
    frequency: "Monthly",
    statutoryDueRule: "Monthly fleet credential & warehouse fire-hydrant inspection",
    riskClassification: "High",
    sourceReference: "Parivahan / CGST Rule 138 / NBC Part IV",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Audit fleet driver licences, insurance, fitness & warehouse fire equipment", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Warehouse & Fleet Ops", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "Fleet Compliance Sheet & Fire Drill Log", slaDays: 7 },
      { activityId: "ACT-2", title: "Reconcile E-Way Bills with GSTR-1 dispatches & approve", stage: "Approval", responsibleRole: "CO", assignedGroup: "Logistics Finance & Compliance", predecessorActivityIds: ["ACT-1"], approvalRequired: true, approverRole: "DH", evidenceRequirement: "E-Way Bill Reconciliation Report", slaDays: 12 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 3, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "100% active fleet documents valid and E-Way Bill variances resolved.",
  },

  // ── UNIVERSAL CROSS-SECTOR TAX & GOVERNANCE (APPLIES ACROSS ALL SECTORS) ──
  {
    templateCode: "WF-ALL-TAX-01",
    version: 1,
    state: "Published",
    workflowName: "Monthly GST (GSTR-1 / 2B / 3B) & TDS Remittance Workflow",
    obligationId: "OBL-ALL-TAX-01",
    obligationTitle: "Monthly GSTR-1, GSTR-2B ITC Reconciliation, GSTR-3B & TDS Deposit",
    industryCode: "all",
    subIndustry: "All Registered Entities",
    functionKey: "taxation",
    jurisdiction: "India (CBIC & CBDT)",
    regulatoryAuthority: "CBIC (GSTN) & Income Tax Department",
    actAndRule: "CGST Act, 2017 (Sec 37/39) & Income Tax Act, 1961 (Sec 192/194C/194J)",
    sectionRef: "TDS Deposit (7th), GSTR-1 (11th) & GSTR-3B (20th)",
    effectiveDate: "2024-04-01",
    amendmentVersion: "2024.1",
    applicabilityConditions: { industries: ["all"], universal: true },
    frequency: "Monthly",
    statutoryDueRule: "TDS by 7th; GSTR-1 by 11th; GSTR-3B by 20th of following month",
    riskClassification: "Critical",
    sourceReference: "GSTN & TRACES Statutory Calendar",
    verificationStatus: "Verified",
    stages: ["Task Execution", "Evidence Submission", "Departmental Verification", "Approval", "Closure"],
    activities: [
      { activityId: "ACT-1", title: "Compute monthly TDS & reconcile purchase register with GSTR-2B", stage: "Task Execution", responsibleRole: "FO", assignedGroup: "Finance & Tax Team", predecessorActivityIds: [], approvalRequired: false, evidenceRequirement: "TDS Working & GSTR-2B Reconciliation Sheet", slaDays: 6 },
      { activityId: "ACT-2", title: "Deposit TDS challans (7th) & file GSTR-1 (11th) / GSTR-3B (20th)", stage: "Evidence Submission", responsibleRole: "FO", assignedGroup: "Finance & Tax Team", predecessorActivityIds: ["ACT-1"], approvalRequired: false, evidenceRequirement: "CIN Challans & GSTR-1/3B ARN Receipts", slaDays: 18 },
      { activityId: "ACT-3", title: "Financial Compliance Officer / CFO Monthly Tax Sign-Off", stage: "Approval", responsibleRole: "CCO", assignedGroup: "Finance Governance", predecessorActivityIds: ["ACT-2"], approvalRequired: true, approverRole: "CCO", evidenceRequirement: "Signed Monthly Tax Closure Certificate", slaDays: 20 },
    ],
    approvalMatrix: [{ level: 1, role: "DH", type: "Sequential" }, { level: 2, role: "CCO", type: "Sequential" }],
    escalationMatrix: [{ level: 1, afterDays: 1, ownerRole: "CCO" }],
    capaRequiredOnException: true,
    closureConditions: "All TDS/GST ARNs verified with zero late-fee exposure.",
  },
];

// ============================================================================
// 5. APPLICABILITY EVALUATION ENGINE
// ============================================================================
export function resolveIndustryCode(
  company: { industryMode?: string; industrySector?: string; subIndustry?: string; companyName?: string } | null | undefined
): string {
  const combined = `${company?.industryMode || ""} ${company?.industrySector || ""} ${company?.subIndustry || ""} ${company?.companyName || ""}`.toLowerCase();
  if (/textile|apparel|garment|spinning|weaving|dyeing/.test(combined)) return "textile";
  if (/pharma|biotech|api|formulation/.test(combined)) return "pharmaceuticals";
  if (/health|hospital|diagnostic|clinic|medical/.test(combined)) return "healthcare";
  if (/bfsi|bank|nbfc|insurance|financial/.test(combined)) return "bfsi";
  if (/gcc|capability centre|shared services/.test(combined)) return "gcc";
  if (/software|saas|it services|technology|data centre/.test(combined)) return "it-tech";
  if (/food|dairy|beverage|agro/.test(combined)) return "food-processing";
  if (/construction|infrastructure|real estate|epc/.test(combined)) return "construction";
  if (/logistics|warehouse|freight|transport|3pl/.test(combined)) return "logistics";
  if (/chemical|petrochemical/.test(combined)) return "chemicals";
  if (/energy|power|renewable|oil/.test(combined)) return "energy";
  if (/retail|e-commerce|fmcg/.test(combined)) return "retail";
  if (/mining|metal|quarry/.test(combined)) return "mining";
  if (/education|school|university|edtech/.test(combined)) return "education";
  if (/hospitality|hotel|restaurant/.test(combined)) return "hospitality";
  if (/agri|farm|seed/.test(combined)) return "agriculture";
  if (/manufactur|factory|automotive|firework|explosive|machinery|industrial|cement|steel/.test(combined)) return "manufacturing";
  return "other";
}

export function evaluateTemplateForOrg(
  tpl: SectorWorkflowTemplate,
  orgContext: {
    industryCode: string;
    subIndustry?: string;
    employeeCount?: number;
    operations?: string[];
  }
): { decision: ApplicabilityDecision; reason: string } {
  if (tpl.verificationStatus === "Awaiting Legal Verification") {
    return {
      decision: "Awaiting Legal Verification",
      reason: "Regulatory mapping requires authorized compliance review before activation.",
    };
  }
  const c = tpl.applicabilityConditions;
  if (c.universal || c.industries.includes("all")) {
    return { decision: "Applicable", reason: "Universal statutory obligation applicable across registered entities." };
  }
  if (!c.industries.includes(orgContext.industryCode)) {
    return { decision: "Not Applicable", reason: `Scoped to ${c.industries.join(", ")} sector(s), not ${orgContext.industryCode}.` };
  }
  if (c.minEmployees && orgContext.employeeCount && orgContext.employeeCount < c.minEmployees) {
    return {
      decision: "Not Applicable",
      reason: `Below statutory threshold (${orgContext.employeeCount} < ${c.minEmployees} employees).`,
    };
  }
  if (c.subIndustries?.length && orgContext.subIndustry) {
    const subLower = orgContext.subIndustry.toLowerCase();
    const matchedSub = c.subIndustries.some((s) => subLower.includes(s.toLowerCase()));
    if (!matchedSub) {
      return {
        decision: "Conditional",
        reason: `Applicable to sub-industries (${c.subIndustries.join(", ")}); verify applicability for ${orgContext.subIndustry}.`,
      };
    }
  }
  return {
    decision: "Applicable",
    reason: `Matched sector (${orgContext.industryCode})${orgContext.subIndustry ? ` · ${orgContext.subIndustry}` : ""}.`,
  };
}

// ============================================================================
// 6. IDEMPOTENT WORKLIST INSTANCE GENERATOR (6-WORKLIST COMMON MODEL)
// ============================================================================
export function generateWorklistInstancesFromTemplates(params: {
  organizationId: string;
  legalEntityId?: string;
  facilityId?: string;
  industryCode: string;
  subIndustry?: string;
  employeeCount?: number;
  operations?: string[];
  reportingPeriod: string;
  defaultOwner: string;
  templates?: SectorWorkflowTemplate[];
  existingInstances?: WorklistInstance[];
}): { created: WorklistInstance[]; skippedDuplicates: number; total: WorklistInstance[] } {
  const templates = params.templates || SECTOR_WORKFLOW_TEMPLATES;
  const existing = params.existingInstances || [];
  const existingKeys = new Set(existing.map((e) => e.instanceKey));
  const fnMap = new Map(CENTRAL_COMPLIANCE_FUNCTIONS.map((f) => [f.key, f]));

  const created: WorklistInstance[] = [];
  let skippedDuplicates = 0;
  const now = new Date();

  for (const tpl of templates) {
    if (tpl.state !== "Published") continue;
    const evalRes = evaluateTemplateForOrg(tpl, {
      industryCode: params.industryCode,
      subIndustry: params.subIndustry,
      employeeCount: params.employeeCount,
      operations: params.operations,
    });
    if (evalRes.decision !== "Applicable") continue;

    const fnMeta = fnMap.get(tpl.functionKey);
    const legalEntityId = params.legalEntityId || "PRIMARY-ENTITY";
    const facilityId = params.facilityId || "PRIMARY-FACILITY";

    for (const act of tpl.activities) {
      const instanceKey = `${params.organizationId}::${legalEntityId}::${tpl.obligationId}::${act.activityId}::${params.reportingPeriod}`;
      if (existingKeys.has(instanceKey)) {
        skippedDuplicates += 1;
        continue;
      }

      const predecessorKeys = act.predecessorActivityIds.map(
        (pid) => `${params.organizationId}::${legalEntityId}::${tpl.obligationId}::${pid}::${params.reportingPeriod}`
      );
      const due = new Date(now.getTime() + act.slaDays * 86400000).toISOString().slice(0, 10);
      const hasPredecessors = predecessorKeys.length > 0;

      const inst: WorklistInstance = {
        instanceKey,
        organizationId: params.organizationId,
        legalEntityId,
        facilityId,
        industryCode: params.industryCode,
        subIndustry: params.subIndustry || tpl.subIndustry,
        functionKey: tpl.functionKey,
        functionName: fnMeta?.name || tpl.functionKey,
        obligationId: tpl.obligationId,
        obligationTitle: tpl.obligationTitle,
        templateCode: tpl.templateCode,
        templateVersion: tpl.version,
        activityId: act.activityId,
        activityTitle: act.title,
        workflowStage: act.stage,
        status: hasPredecessors ? "Blocked" : "Ready",
        isOverdue: false,
        hasException: false,
        isCritical: tpl.riskClassification === "Critical",
        isEscalated: false,
        riskClassification: tpl.riskClassification,
        priority: tpl.riskClassification,
        frequency: tpl.frequency,
        reportingPeriod: params.reportingPeriod,
        department: fnMeta?.defaultDepartment || "Compliance",
        assignedGroup: act.assignedGroup,
        groupLead: tpl.approvalMatrix[0]?.role || "DH",
        responsibleRole: act.responsibleRole,
        responsibleUser: params.defaultOwner,
        accountableRole: tpl.approvalMatrix[tpl.approvalMatrix.length - 1]?.role || "CCO",
        reviewerRole: "IA",
        approverRole: act.approverRole || tpl.approvalMatrix[0]?.role || "CCO",
        escalationOwner: tpl.escalationMatrix[0]?.ownerRole || "CCO",
        escalationLevel: 0,
        predecessorKeys,
        dueDate: due,
        slaTarget: due,
        evidenceRequirement: act.evidenceRequirement,
        evidenceRefs: [],
        approvalHistory: [],
        exceptionDetails: null,
        jiraParentKey: null,
        jiraIssueKey: null,
        actAndRule: `${tpl.actAndRule} (${tpl.sectionRef})`,
        regulatoryAuthority: tpl.regulatoryAuthority,
        verificationStatus: tpl.verificationStatus,
        auditTrail: [
          {
            action: "INSTANCE_GENERATED",
            actor: params.defaultOwner,
            timestamp: now.toISOString(),
            details: `Generated from ${tpl.templateCode} v${tpl.version} (${evalRes.reason})`,
          },
        ],
      };

      existingKeys.add(instanceKey);
      created.push(inst);
    }
  }

  return {
    created,
    skippedDuplicates,
    total: [...existing, ...created],
  };
}
