// src/data/functionComplianceCatalogue.ts
// Master Catalogue: 15 Functional Compliance Categories × 10 Entries = 150 Compliance Templates
// Templates are evaluated for applicability against the organisation's actual industry, location, entity type & operations.

export type WorklistStatus = "To Do" | "In Progress" | "In Review" | "Completed";

export interface FunctionCategoryMeta {
  key: string;
  name: string;
  shortName: string;
  description: string;
  defaultDepartment: string;
  responsibleRole: string;
  accountableRole: string;
  reviewerRole: string;
}

export interface FunctionComplianceTemplate {
  templateId: string;
  functionKey: string;
  complianceName: string;
  actAndRule: string;
  sectionRef: string;
  description: string;
  defaultPeriodicity: string;
  defaultDueRule: string;
  department: string;
  responsibleRole: string;
  accountableRole: string;
  reviewerRole: string;
  riskClassification: "Critical" | "High" | "Medium" | "Low";
  priorityTier: "Priority 1" | "Priority 2" | "Priority 3";
  formRef: string;
  penaltyForDelay: string;
  reminderSchedule: string;
  evidenceRequirement: string;
  applicabilityCriteria: {
    industries?: RegExp;
    operations?: RegExp;
    minEmployees?: number;
    entityTypes?: RegExp;
    universal?: boolean;
  };
  verifiedStatutoryRule: boolean;
}

export const FUNCTION_CATEGORIES: FunctionCategoryMeta[] = [
  {
    key: "ehs",
    name: "EHS",
    shortName: "EHS",
    description: "Environment, occupational health, industrial safety consents, hazardous waste & emergency preparedness",
    defaultDepartment: "EHS & Safety",
    responsibleRole: "FO (EHS)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "labour-hr",
    name: "Labour & HR",
    shortName: "Labour & HR",
    description: "EPF, ESIC, wages, bonus, gratuity, POSH Act, contract labour & state shops/establishments",
    defaultDepartment: "Human Resources",
    responsibleRole: "FO (HR)",
    accountableRole: "DH",
    reviewerRole: "CCO",
  },
  {
    key: "finance-accounting",
    name: "Finance & Accounting",
    shortName: "Finance & Accounting",
    description: "Statutory audit, financial statements, IND AS, MSME disclosures, FEMA & internal financial controls",
    defaultDepartment: "Finance & Accounts",
    responsibleRole: "FO (Finance)",
    accountableRole: "CEO",
    reviewerRole: "IA",
  },
  {
    key: "taxation-gst",
    name: "Taxation & GST",
    shortName: "Taxation & GST",
    description: "GST returns (GSTR-1/3B/9/9C), e-invoicing, TDS/TCS, advance tax & corporate income tax",
    defaultDepartment: "Taxation",
    responsibleRole: "FO (Finance)",
    accountableRole: "CEO",
    reviewerRole: "CM",
  },
  {
    key: "corporate-governance",
    name: "Corporate Governance & Secretarial",
    shortName: "Corporate & Secretarial",
    description: "MCA/ROC annual filings (AOC-4, MGT-7), board/AGM minutes, DIR-3 KYC & related-party governance",
    defaultDepartment: "Company Secretarial",
    responsibleRole: "LEG",
    accountableRole: "BOD",
    reviewerRole: "CCO",
  },
  {
    key: "legal-regulatory",
    name: "Legal & Regulatory",
    shortName: "Legal & Regulatory",
    description: "Contractual compliance, statutory notices, competition law, IP protection & dispute governance",
    defaultDepartment: "Legal",
    responsibleRole: "LEG",
    accountableRole: "CCO",
    reviewerRole: "BOD",
  },
  {
    key: "it-cybersecurity",
    name: "IT & Cybersecurity",
    shortName: "IT & Cybersecurity",
    description: "CERT-In 6-hour incident reporting, IT Act 2000, ISO 27001 controls, VAPT & access governance",
    defaultDepartment: "Information Technology",
    responsibleRole: "IT",
    accountableRole: "CCO",
    reviewerRole: "IA",
  },
  {
    key: "procurement-vendor",
    name: "Procurement & Vendor Management",
    shortName: "Procurement & Vendor",
    description: "Vendor KYC, MSME 45-day payment rule, ESG supplier code, anti-bribery & SLA compliance",
    defaultDepartment: "Procurement",
    responsibleRole: "FO (Procurement)",
    accountableRole: "DH",
    reviewerRole: "CM",
  },
  {
    key: "operations-production",
    name: "Operations & Production",
    shortName: "Operations & Production",
    description: "Factories Act licensing, boilers & pressure vessels, lifting tackles, PESO & shift registers",
    defaultDepartment: "Operations",
    responsibleRole: "DH",
    accountableRole: "CEO",
    reviewerRole: "CCO",
  },
  {
    key: "supply-chain-trade",
    name: "Supply Chain & Export/Import",
    shortName: "Supply Chain & Trade",
    description: "IEC renewal, Customs Act, DGFT/RoDTEP, SCOMET, e-Way bills & cross-border FEMA realization",
    defaultDepartment: "Supply Chain & EXIM",
    responsibleRole: "FO (Procurement)",
    accountableRole: "DH",
    reviewerRole: "CM",
  },
  {
    key: "licensing-permits",
    name: "Licensing & Permits",
    shortName: "Licensing & Permits",
    description: "Udyam, FSSAI, BIS/ISI marks, Trade License, Fire NOC, Legal Metrology & sector permits",
    defaultDepartment: "Regulatory Affairs",
    responsibleRole: "CO",
    accountableRole: "CCO",
    reviewerRole: "CM",
  },
  {
    key: "esg-sustainability",
    name: "ESG & Sustainability",
    shortName: "ESG & Sustainability",
    description: "BRSR disclosures, EPR plastic/e-waste targets, GHG inventory, water/energy audits & CSR",
    defaultDepartment: "Sustainability & ESG",
    responsibleRole: "FO (EHS)",
    accountableRole: "BOD",
    reviewerRole: "CCO",
  },
  {
    key: "quality-management",
    name: "Quality Management",
    shortName: "Quality Management",
    description: "ISO 9001 QMS, GMP/GLP, product calibration, batch traceability, CAPA & recall readiness",
    defaultDepartment: "Quality Assurance",
    responsibleRole: "DH",
    accountableRole: "CEO",
    reviewerRole: "IA",
  },
  {
    key: "general-admin",
    name: "General Administration & Facilities",
    shortName: "Admin & Facilities",
    description: "Building safety, lift/DG set approvals, fire drills, physical security & asset insurance",
    defaultDepartment: "Administration",
    responsibleRole: "CO",
    accountableRole: "DH",
    reviewerRole: "CM",
  },
  {
    key: "data-privacy",
    name: "Data Privacy & Information Governance",
    shortName: "Data Privacy",
    description: "DPDP Act 2023 consent, data principal rights, breach notification, retention & DPIA",
    defaultDepartment: "Data Governance",
    responsibleRole: "IT",
    accountableRole: "CCO",
    reviewerRole: "LEG",
  },
];

type RawTemplateTuple = [
  string, // complianceName
  string, // actAndRule
  string, // sectionRef
  string, // description
  string, // periodicity
  string, // dueRule
  "Critical" | "High" | "Medium" | "Low", // risk
  string, // evidenceRequirement
  "universal" | "manufacturing" | "trade" | "it" | "corporate" | "food" | "hazmat", // scope
  boolean // verifiedStatutoryRule
];

const RAW_CATALOGUE: Record<string, RawTemplateTuple[]> = {
  ehs: [
    ["Consent to Establish (CTE) & Operate (CTO)", "Air Act 1981 & Water Act 1974", "Sec 21 Air Act / Sec 25 Water Act", "Obtain and renew SPCB Consent to Establish and Consent to Operate prior to commissioning/expiry.", "Annual / Renewal", "60 days prior to consent expiry", "Critical", "Valid SPCB CTE/CTO Certificate", "manufacturing", true],
    ["Hazardous Waste Annual Return (Form 4)", "Hazardous & Other Wastes Rules, 2016", "Rule 20(2) & Form 4", "Submit annual hazardous waste generation, storage and disposal return to SPCB.", "Annual", "30th June each year", "High", "Form 4 Filing Receipt & Manifests (Form 10)", "hazmat", true],
    ["Environmental Statement (Form V)", "Environment (Protection) Rules, 1986", "Rule 14 & Form V", "Submit annual environmental audit statement for the preceding financial year.", "Annual", "30th September each year", "High", "Form V Acknowledgement", "manufacturing", true],
    ["E-Waste Extended Producer Responsibility (EPR)", "E-Waste (Management) Rules, 2022", "Rule 13 & CPCB Portal", "Register on CPCB EPR portal and file quarterly/annual e-waste recycling returns.", "Quarterly / Annual", "End of quarter / 30th June", "High", "CPCB EPR Registration & Certificates", "it", true],
    ["Biomedical / Industrial Effluent Monitoring", "Water (Prevention & Control of Pollution) Act", "Rule 25 / Consent Conditions", "Conduct periodic stack emission, ambient air and ETP outlet water quality testing.", "Quarterly", "Within 15 days of quarter end", "High", "NABL Lab Test Reports", "manufacturing", true],
    ["Workplace Noise & Illumination Survey", "Factories Act, 1948 & State Rules", "Sec 17 & State Safety Rules", "Measure shop-floor noise decibels and lux levels across work zones.", "Half-Yearly", "Every 6 months", "Medium", "Industrial Hygiene Survey Report", "manufacturing", true],
    ["Occupational Health Check-up (Form 32/33)", "Factories Act, 1948", "Sec 41C & State Factory Rules", "Conduct pre-employment and annual medical examination for workers in hazardous processes.", "Annual", "Every 12 months", "High", "Certifying Surgeon Health Register", "manufacturing", true],
    ["Emergency Response & On-Site Mock Drill", "MSIHC Rules, 1989 / Factories Act", "Rule 13 MSIHC / Sec 41B", "Update On-Site Emergency Plan and conduct mandatory evacuation & fire mock drills.", "Half-Yearly", "Every 6 months", "High", "Mock Drill Report & Attendance Log", "manufacturing", true],
    ["Safety Committee & Monthly Inspection", "Factories Act, 1948", "Sec 41G", "Constitute bipartite Safety Committee and record monthly workplace safety walkthroughs.", "Monthly / Quarterly", "Quarterly meeting minutes", "Medium", "Signed Safety Committee Minutes", "manufacturing", true],
    ["Plastic Waste EPR Annual Return", "Plastic Waste Management Rules, 2016", "Rule 9 & CPCB Portal", "Report plastic packaging put on market and fulfill EPR recycling obligations.", "Annual", "30th June each year", "Medium", "CPCB Plastic EPR Filing", "trade", true],
  ],
  "labour-hr": [
    ["Monthly EPF Contribution & ECR Filing", "EPF & MP Act, 1952", "Para 38 EPF Scheme", "Calculate 12% employer/employee PF contribution and file Electronic Challan-cum-Return.", "Monthly", "15th of following month", "Critical", "EPFO ECR Receipt & TRRN Challan", "universal", true],
    ["Monthly ESIC Contribution & Return", "Employees' State Insurance Act, 1948", "Reg 31 ESIC General Regs", "Remit ESI contributions for eligible employees drawing <= Rs. 21,000/month.", "Monthly", "15th of following month", "Critical", "ESIC Payment Receipt & Challan", "universal", true],
    ["POSH Act Internal Committee & Annual Report", "Sexual Harassment of Women at Workplace Act, 2013", "Sec 4, Sec 21 & Rule 14", "Maintain Internal Committee (>=10 employees) and file annual report with District Officer.", "Annual", "31st January each year", "Critical", "IC Constitution Order & Annual Filing", "universal", true],
    ["State Professional Tax (PT) Deduction & Return", "State Tax on Professions Acts", "Respective State PT Rules", "Deduct Professional Tax from salaries and file monthly/annual state PT returns.", "Monthly", "State-prescribed monthly due date", "High", "PT Return & Payment Challan", "universal", true],
    ["Labour Welfare Fund (LWF) Contribution", "State Labour Welfare Fund Acts", "Respective State LWF Rules", "Remit employer/employee LWF contributions half-yearly or annually per state rules.", "Half-Yearly", "30th June / 31st December (varies by state)", "Medium", "LWF Payment Receipt", "universal", false],
    ["Payment of Bonus & Annual Return (Form D)", "Payment of Bonus Act, 1965 / Code on Wages", "Sec 19 & Rule 5", "Disburse statutory bonus within 8 months of FY close and file unified annual return.", "Annual", "Within 8 months of FY close", "High", "Bonus Register & Form D Receipt", "universal", true],
    ["Payment of Gratuity & Nomination Registers", "Payment of Gratuity Act, 1972", "Sec 4, Sec 6 & Form F", "Maintain Form F nominations and settle gratuity within 30 days of separation.", "Event-Based", "Within 30 days of eligibility", "High", "Form F Register & Settlement Proof", "universal", true],
    ["Contract Labour Licence & Half-Yearly Return", "CLRA Act, 1970", "Sec 7, Sec 12 & Form XXIV", "Maintain Principal Employer Registration (Form I) and verify contractor licences/returns.", "Half-Yearly", "30th July / 30th January", "High", "CLRA RC & Contractor Compliance File", "manufacturing", true],
    ["Minimum Wages & Muster Roll Register", "Minimum Wages Act, 1948 / Code on Wages", "Rule 25 / Rule 26", "Ensure wages meet state minimum notifications and maintain attendance/wage registers.", "Monthly", "Monthly payroll cycle", "High", "Signed Wage & Muster Roll", "universal", true],
    ["Shops & Establishments Registration & Renewal", "State Shops & Establishments Acts", "Respective State Sec 7", "Obtain/renew state S&E registration and display statutory abstracts at premises.", "Annual / Renewal", "Prior to certificate expiry", "Medium", "Valid S&E Certificate", "universal", false],
  ],
  "finance-accounting": [
    ["Statutory Financial Audit & CARO Reporting", "Companies Act, 2013", "Sec 139, Sec 143 & CARO 2020", "Complete annual statutory audit of financial statements with Independent Auditor Report.", "Annual", "Prior to AGM (by 30th September)", "Critical", "Signed Audited Financials & Audit Report", "corporate", true],
    ["Internal Financial Controls (IFC) Testing", "Companies Act, 2013", "Sec 134(5)(e) & Sec 143(3)(i)", "Design, test and certify effectiveness of Internal Financial Controls over Financial Reporting.", "Annual", "Annual Board Approval", "High", "IFC Control Matrix & Test Results", "corporate", true],
    ["MSME Half-Yearly Return (Form MSME-1)", "Companies Act, 2013 / MSMED Act, 2006", "Order 2019 / Sec 15", "Report outstanding dues to Micro & Small Enterprises exceeding 45 days.", "Half-Yearly", "30th April & 31st October", "High", "MCA MSME-1 SRN & Ageing Schedule", "corporate", true],
    ["FLA Return (Foreign Liabilities & Assets)", "FEMA, 1999 (RBI Master Direction)", "RBI/2019-20/11", "File annual FLA return with RBI if entity has FDI or Overseas Direct Investment.", "Annual", "15th July each year", "High", "RBI FLAIR Acknowledgement", "trade", true],
    ["Fixed Assets Register & Physical Verification", "Companies Act, 2013 & CARO 2020", "Clause 3(i) CARO", "Maintain quantitative Fixed Assets Register and conduct annual physical verification.", "Annual", "Financial Year Close", "Medium", "FAR & Reconciliation Sign-off", "universal", true],
    ["Books of Account Audit Trail (Edit Log)", "Companies (Accounts) Rules, 2014", "Proviso to Rule 3(1)", "Ensure accounting software preserves immutable daily edit log of every transaction.", "Ongoing", "Continuous / FY Audit", "Critical", "ERP Audit Trail Configuration Proof", "corporate", true],
    ["Related Party Transactions Reconciliation", "Companies Act, 2013 & AS 18 / Ind AS 24", "Sec 188", "Identify, approve and reconcile all related-party balances and arm's-length pricing.", "Quarterly", "Quarterly Audit Committee", "High", "RPT Register & Board Approvals", "corporate", true],
    ["Inventory Valuation & Physical Verification", "Accounting Standards (AS 2 / Ind AS 2)", "CARO Clause 3(ii)", "Verify physical inventory at year-end and document NRV / obsolete stock provisions.", "Annual", "31st March / FY Close", "Medium", "Stock Count & Valuation Memo", "manufacturing", true],
    ["Bank & Inter-Company Reconciliations", "Internal Control Standards", "SOP-FIN-01", "Complete monthly BRS and inter-company balance confirmations before book closure.", "Monthly", "10th of following month", "Medium", "Signed BRS Statements", "universal", false],
    ["Cost Audit & Cost Records Maintenance", "Companies (Cost Records & Audit) Rules, 2014", "Sec 148 & CRA-4", "Maintain cost records and file CRA-4 where turnover thresholds apply.", "Annual", "Within 30 days of Cost Audit Report", "Medium", "CRA-4 SRN & Cost Audit Report", "manufacturing", true],
  ],
  "taxation-gst": [
    ["GSTR-1 Outward Supplies Return", "CGST Act, 2017", "Sec 37 & Rule 59", "Upload B2B, B2C, export and credit/debit note details on GSTN portal.", "Monthly", "11th of following month", "Critical", "GSTR-1 Filed ARN & Summary", "universal", true],
    ["GSTR-3B Summary Return & Tax Payment", "CGST Act, 2017", "Sec 39(1) & Rule 61", "Declare net tax liability, claim eligible ITC, and offset tax via cash/credit ledger.", "Monthly", "20th of following month", "Critical", "GSTR-3B ARN & PMT-06 Challan", "universal", true],
    ["GSTR-2B vs Purchase Register Reconciliation", "CGST Rules, 2017", "Rule 36(4) & Sec 16(2)(aa)", "Reconcile vendor invoices against auto-drafted GSTR-2B before availing Input Tax Credit.", "Monthly", "Prior to GSTR-3B filing (18th)", "High", "2B Reconciliation Working Sheet", "universal", true],
    ["GSTR-9 Annual Return & GSTR-9C Reconciliation", "CGST Act, 2017", "Sec 44 & Rule 80", "File annual GST return and self-certified reconciliation statement (turnover > Rs. 5 Cr).", "Annual", "31st December following FY", "High", "GSTR-9 / 9C ARN", "universal", true],
    ["E-Invoicing (IRN) & QR Code Generation", "CGST Rules, 2017", "Rule 48(4)", "Generate IRN and signed QR code for all B2B & export supplies where AATO exceeds threshold.", "Ongoing", "Prior to invoice issuance", "Critical", "IRP IRN Logs & Sample Invoices", "universal", true],
    ["Monthly TDS / TCS Payment (Challan 281)", "Income Tax Act, 1961", "Sec 200 & Rule 30", "Deposit deducted TDS/TCS to Central Government credit.", "Monthly", "7th of following month (30th Apr for Mar)", "Critical", "Challan 281 CIN Receipts", "universal", true],
    ["Quarterly TDS Returns (Forms 24Q, 26Q, 27Q)", "Income Tax Act, 1961", "Sec 200(3) & Rule 31A", "File quarterly salary and non-salary TDS statements on TRACES.", "Quarterly", "31 Jul, 31 Oct, 31 Jan, 31 May", "Critical", "TRACES Form 27A & FVU Receipt", "universal", true],
    ["Quarterly Advance Tax Instalments", "Income Tax Act, 1961", "Sec 208 & Sec 211", "Compute estimated taxable income and remit 15%/45%/75%/100% advance tax.", "Quarterly", "15 Jun, 15 Sep, 15 Dec, 15 Mar", "High", "Challan 280 Receipts", "universal", true],
    ["Tax Audit Report (Form 3CA/3CB-3CD)", "Income Tax Act, 1961", "Sec 44AB", "Obtain and e-file Chartered Accountant Tax Audit Report where turnover limits apply.", "Annual", "30th September following FY", "Critical", "IT Portal Form 3CD Acknowledgement", "universal", true],
    ["Corporate Income Tax Return (ITR-6 / ITR-5)", "Income Tax Act, 1961", "Sec 139(1)", "File annual Income Tax Return after tax audit and MAT/AMT computations.", "Annual", "31st October following FY", "Critical", "ITR-V / Verification Receipt", "universal", true],
  ],
  "corporate-governance": [
    ["Board Meetings & Statutory Minutes", "Companies Act, 2013", "Sec 173 & SS-1", "Hold >=4 Board meetings per year (max 120-day gap) and record signed minutes.", "Quarterly", "Within 30 days of meeting", "Critical", "Signed Notice, Attendance & Minutes", "corporate", true],
    ["Annual General Meeting (AGM) Convening", "Companies Act, 2013", "Sec 96 & SS-2", "Hold AGM within 6 months of financial year close (max 15 months between AGMs).", "Annual", "30th September each year", "Critical", "AGM Notice & Signed Minutes", "corporate", true],
    ["Filing of Financial Statements (Form AOC-4)", "Companies Act, 2013", "Sec 137", "File adopted audited financial statements and Board Report with ROC.", "Annual", "Within 30 days of AGM", "Critical", "MCA AOC-4 SRN & Challan", "corporate", true],
    ["Annual Return Filing (Form MGT-7 / MGT-7A)", "Companies Act, 2013", "Sec 92", "File annual return detailing shareholding, directors and meetings with ROC.", "Annual", "Within 60 days of AGM", "Critical", "MCA MGT-7 SRN & Challan", "corporate", true],
    ["Auditor Appointment / Ratification (ADT-1)", "Companies Act, 2013", "Sec 139(1)", "File Form ADT-1 with ROC upon appointment of statutory auditor.", "Event-Based", "Within 15 days of AGM", "High", "MCA ADT-1 SRN", "corporate", true],
    ["Director KYC Verification (Form DIR-3 KYC)", "Companies (Appointment of Directors) Rules", "Rule 12A", "Complete annual DIN KYC for all active directors on MCA V3 portal.", "Annual", "30th September each year", "High", "DIR-3 KYC / Web SRN", "corporate", true],
    ["Return of Deposits / Exempted Borrowings (DPT-3)", "Companies (Acceptance of Deposits) Rules", "Rule 16", "File annual return of deposits and non-deposit receipts with ROC.", "Annual", "30th June each year", "High", "MCA DPT-3 SRN", "corporate", true],
    ["Disclosure of Director Interest (Form MBP-1)", "Companies Act, 2013", "Sec 184(1)", "Collect annual MBP-1 declarations at the first Board meeting of each FY.", "Annual", "First Board Meeting of FY", "Medium", "Signed MBP-1 Forms", "corporate", true],
    ["Statutory Registers Maintenance (MGT-1/2, MBP-4)", "Companies Act, 2013", "Sec 88, Sec 170, Sec 189", "Maintain updated registers of members, directors, KMP, charges and contracts.", "Ongoing", "Continuous updates", "Medium", "Updated Statutory Registers", "corporate", true],
    ["Reconciliation of Share Capital Audit (PAS-6)", "Companies (Prospectus & Allotment) Rules", "Rule 9A(8)", "File half-yearly PAS-6 for unlisted public companies with dematerialised shares.", "Half-Yearly", "60 days from half-year end", "Medium", "MCA PAS-6 SRN", "corporate", true],
  ],
  "legal-regulatory": [
    ["Statutory & Legal Notice Tracking Register", "CPC / Statutory Adjudication Rules", "Respective Act Show Cause Rules", "Log all regulatory show-cause notices, track reply deadlines and maintain legal submissions.", "Event-Based", "Per notice statutory deadline", "Critical", "Notice Copy & Filed Legal Reply", "universal", true],
    ["Material Commercial Contracts Review", "Indian Contract Act, 1872", "SOP-LEG-01", "Verify indemnity, limitation of liability, governing law and renewal clauses.", "Ongoing", "Prior to execution / renewal", "High", "Executed Contract & Legal Sign-off", "universal", false],
    ["Trademark & IP Portfolio Renewal", "Trade Marks Act, 1999 / Patents Act, 1970", "Sec 25 Trade Marks Act", "Monitor IP registration status and file TM-R renewals prior to 10-year expiry.", "Renewal", "6 months prior to IP expiry", "Medium", "IPIndia Registration / Renewal Receipt", "universal", true],
    ["Anti-Bribery & Whistleblower Policy Review", "Companies Act, 2013 / Prevention of Corruption", "Sec 177(9) Vigil Mechanism", "Review Whistleblower/Vigil Mechanism and record Ethics Committee escalations.", "Annual", "Annual Board Review", "High", "Board-Approved Policy & Log", "corporate", true],
    ["Litigation & Contingent Liability Assessment", "Ind AS 37 / AS 29", "SOP-LEG-02", "Evaluate pending legal cases quarterly for financial disclosure and provisioning.", "Quarterly", "Quarterly book closure", "High", "Legal Counsel Case Status Memo", "universal", false],
    ["Digital Signing & Stamp Duty Compliance", "Indian Stamp Act, 1899 / IT Act, 2000", "Sec 3 / State Stamp Acts", "Ensure proper stamp duty payment on agreements, share certificates and leases.", "Event-Based", "At or before execution", "Medium", "E-Stamp / Franking Receipts", "universal", true],
    ["Competition & Fair Trade Compliance", "Competition Act, 2002", "Sec 3 & Sec 4", "Audit pricing, distribution exclusivity and tender practices against anti-competitive rules.", "Annual", "Annual Legal Audit", "Medium", "Competition Compliance Checklist", "universal", true],
    ["Board & Executive Indemnity / D&O Policy", "Companies Act, 2013", "Sec 197(13)", "Review Directors & Officers liability insurance coverage and exclusions annually.", "Annual", "Prior to policy renewal", "Medium", "D&O Insurance Policy Schedule", "corporate", false],
    ["Regulatory Change Impact Assessment", "Internal GRC Governance", "SOP-GRC-03", "Assess gazette notifications and circulars for applicability within 15 days.", "Monthly", "15 days from notification", "High", "Signed Impact Assessment Note", "universal", false],
    ["Authorized Signatory & Power of Attorney Matrix", "Companies Act, 2013", "Board Resolution Registry", "Maintain active PoA and bank/statutory signatory delegation register.", "Half-Yearly", "Every 6 months", "Medium", "Board Resolution & PoA Register", "corporate", false],
  ],
  "it-cybersecurity": [
    ["CERT-In 6-Hour Cyber Incident Reporting", "IT Act, 2000 & CERT-In Directions, 2022", "Sec 70B & Direction dated 28.04.2022", "Report specified cyber security incidents to CERT-In within 6 hours of noticing.", "Event-Based", "Within 6 hours of detection", "Critical", "Incident Response Log & CERT-In Ticket", "universal", true],
    ["180-Day ICT System Log Retention", "CERT-In Directions, 2022", "Para (iv) CERT-In Directions", "Maintain synchronized NTP-aligned security logs securely in India for 180 rolling days.", "Ongoing", "Continuous 180-day retention", "Critical", "SIEM Retention & NTP Proof", "universal", true],
    ["Annual Vulnerability Assessment & Pen Test (VAPT)", "IT (Reasonable Security Practices) Rules, 2011", "Rule 8 / ISO 27001 A.8.8", "Conduct external/internal VAPT via CERT-In empanelled auditor and remediate critical findings.", "Annual", "Annual / Post major release", "High", "VAPT Report & Closure Sign-off", "universal", true],
    ["Information Security Policy & ISO 27001 Review", "ISO/IEC 27001:2022 / IT Rules, 2011", "Clause 5.2 & Rule 8", "Review, approve and communicate Information Security Policy to all personnel.", "Annual", "Annual Management Review", "High", "Approved ISMS Policy & Acknowledgement", "universal", true],
    ["User Access & Privileged Account Review", "ISO/IEC 27001:2022", "Control A.5.18 & A.8.2", "Conduct quarterly review of admin/root access, MFA enforcement and offboarded accounts.", "Quarterly", "End of each quarter", "High", "Access Review Sign-off Sheet", "universal", false],
    ["Disaster Recovery & Backup Restoration Drill", "ISO/IEC 27001:2022 / RBI IT Framework", "Control A.8.13 & A.5.30", "Execute backup restoration and BCP failover test and record RTO/RPO metrics.", "Half-Yearly", "Every 6 months", "High", "DR Drill Report & RPO/RTO Log", "universal", false],
    ["Endpoint Security & Patch Management SLA", "CERT-In / Internal Cyber Standards", "SOP-IT-04", "Apply critical OS/application security patches within defined SLA windows.", "Monthly", "Monthly patch cycle", "Medium", "Patch Compliance Dashboard Export", "universal", false],
    ["Software Asset & Licence Compliance Audit", "Copyright Act, 1957 & IT Governance", "Sec 51 / ISO 27001 A.5.9", "Reconcile active software installations against valid commercial/open-source licences.", "Half-Yearly", "Every 6 months", "Medium", "SAM Licence Reconciliation Report", "universal", false],
    ["Third-Party SaaS & Cloud Security Assessment", "IT Rules, 2011 & DPDP Act, 2023", "ISO 27001 A.5.19", "Assess SOC 2 / ISO 27001 posture of critical cloud and SaaS sub-processors.", "Annual", "Prior to onboarding / Annual", "High", "Vendor Security Questionnaire & SOC2", "it", false],
    ["Employee Phishing & Cyber Awareness Training", "ISO/IEC 27001:2022", "Control A.6.3", "Conduct mandatory annual cybersecurity awareness training and phishing simulation.", "Annual", "Annual / On joining", "Medium", "Training Completion Logs", "universal", false],
  ],
  "procurement-vendor": [
    ["Vendor Statutory KYC & GSTIN Verification", "CGST Act, 2017 & Internal Controls", "Sec 16(2) Vendor Compliance", "Verify vendor PAN, active GSTIN, bank account and MSME Udyam status before onboarding.", "Event-Based", "Prior to PO / Vendor creation", "High", "Vendor KYC Dossier & GSTN Check", "universal", false],
    ["MSME 45-Day Payment Compliance Monitor", "MSMED Act, 2006 & IT Act Sec 43B(h)", "Sec 15 MSMED / Sec 43B(h) IT Act", "Settle verified Micro & Small vendor invoices within 45 days (15 days if no agreement).", "Monthly", "45 days from acceptance", "Critical", "MSME Payment Ageing Report", "universal", true],
    ["Supplier Code of Conduct & Anti-Bribery Sign-off", "Companies Act / ESG Governance", "SOP-PROC-02", "Obtain signed Supplier Code covering labour, EHS, ethics and anti-corruption.", "Annual", "Onboarding & Annual Renewal", "Medium", "Signed Supplier Code", "universal", false],
    ["Vendor GSTR-1 Filing Compliance Check", "CGST Rules, 2017", "Rule 36(4)", "Flag non-compliant vendors failing to file GSTR-1 and hold GST portion where needed.", "Monthly", "Prior to monthly payment run", "High", "Vendor GST Compliance Report", "universal", true],
    ["Contractor Labour & Statutory Indemnity Audit", "CLRA Act, 1970 & EPF/ESI Acts", "Principal Employer Liability", "Verify manpower contractors submit monthly EPF/ESIC/wage proofs prior to bill clearance.", "Monthly", "Monthly contractor billing", "Critical", "Contractor EPF/ESI Challan Copies", "universal", true],
    ["Single-Source & High-Value Tender Governance", "Internal Procurement Policy", "SOP-PROC-03", "Enforce 3-quote comparison or documented single-source approval matrix.", "Ongoing", "Prior to PO release", "Medium", "Comparative Quote Sheet & Approval", "universal", false],
    ["Conflict of Interest Declaration (Procurement)", "Corporate Governance Standards", "SOP-PROC-04", "Collect annual conflict-of-interest declarations from procurement buyers.", "Annual", "April each year", "Medium", "Signed COI Declarations", "universal", false],
    ["Critical Vendor SLA & Continuity Review", "ISO 9001 / ISO 27001", "Clause 8.4", "Evaluate tier-1 supplier delivery, quality defects and business continuity.", "Half-Yearly", "Every 6 months", "Medium", "Vendor Scorecard & Review Minutes", "manufacturing", false],
    ["Hazardous Material Carrier & Disposal Vendor Audit", "Hazardous Wastes Rules, 2016", "Rule 18", "Verify SPCB authorization of hazardous waste recyclers/TSDFs before dispatch.", "Annual", "Prior to contract / Annual", "High", "Authorized TSDF/Recycler Copy", "hazmat", true],
    ["Purchase Order & GRN Three-Way Match Control", "IFC / Internal Audit Controls", "SOP-PROC-05", "Enforce automated 3-way match (PO, GRN, Invoice) before AP posting.", "Ongoing", "Continuous AP control", "High", "3-Way Match Exception Log", "universal", false],
  ],
  "operations-production": [
    ["Factory Licence Registration & Annual Renewal", "Factories Act, 1948", "Sec 6 & State Factory Rules", "Obtain factory plan approval and renew Factory Licence annually via DISH portal.", "Annual", "60 days prior to expiry (Oct/Dec)", "Critical", "Valid Factory Licence Certificate", "manufacturing", true],
    ["Factory Stability Certificate", "Factories Act, 1948", "State Factory Rules (e.g. Rule 3A)", "Obtain structural stability certificate from Competent Person for factory buildings.", "Quinquennial / Renewal", "Every 5 years / structural change", "High", "Competent Person Stability Certificate", "manufacturing", true],
    ["Pressure Vessels & Boilers Testing (Form 8/IBR)", "Factories Act, 1948 & Boilers Act, 1923", "Sec 31 Factories Act / IBR", "Conduct hydraulic/ultrasonic testing of air receivers, pressure vessels and boilers.", "Half-Yearly / Annual", "Every 6 / 12 months", "Critical", "Form 8 / IBR Inspection Certificate", "manufacturing", true],
    ["Hoists, Lifts & Lifting Tackles Examination (Form 7)", "Factories Act, 1948", "Sec 28 & Sec 29", "Thorough annual examination of cranes, hoists, chains and slings by Competent Person.", "Annual", "Every 12 months", "High", "Form 7 Test Certificate", "manufacturing", true],
    ["Explosives / Petroleum Storage Licence (PESO)", "Explosives Act, 1884 / Petroleum Act, 1934", "Explosives Rules, 2008", "Maintain valid PESO licence for storage/handling of explosives, LPG or Class A/B solvents.", "Annual / Renewal", "30 days prior to expiry", "Critical", "Valid PESO Licence & Stock Register", "hazmat", true],
    ["Factories Unified Annual Return (Form 22/25)", "Factories Act, 1948 & State Rules", "Rule 100 / Unified Portal", "File annual factory return covering employment, accidents, leave and canteen.", "Annual", "31st January / 1st February", "High", "DISH Annual Return Receipt", "manufacturing", true],
    ["Electrical Installation & Earthing Inspection (CEIG)", "Central Electricity Authority Regs, 2023", "Reg 30 / Reg 43", "Obtain annual CEIG safety approval for HT/LT installations, transformers and DG sets.", "Annual", "Every 12 months", "High", "CEIG Inspection Certificate & Megger Log", "manufacturing", true],
    ["Machine Guarding & Lockout/Tagout (LOTO) Audit", "Factories Act, 1948", "Sec 21 & Sec 22", "Inspect rotating machinery guards, emergency stops and LOTO compliance.", "Monthly", "Monthly shop-floor audit", "High", "Machine Safety Checklist", "manufacturing", false],
    ["Accident & Dangerous Occurrence Reporting (Form 18)", "Factories Act, 1948", "Sec 88 & Sec 88A", "Notify Inspector of Factories within prescribed hours of fatal/serious accidents.", "Event-Based", "Within 12-48 hours of incident", "Critical", "Form 18 / 18A Submission Proof", "manufacturing", true],
    ["Shifts, Overtime & Adult Worker Register (Form 12)", "Factories Act, 1948", "Sec 62 & Sec 59", "Display notice of periods of work and maintain adult worker & overtime register.", "Monthly", "Continuous / Monthly", "Medium", "Form 12 & Overtime Register", "manufacturing", true],
  ],
  "supply-chain-trade": [
    ["Importer-Exporter Code (IEC) Annual Update", "Foreign Trade (D&R) Act, 1992", "DGFT Public Notice 58/2015-20", "Confirm/update DGFT IEC details electronically between April and June every year.", "Annual", "30th June each year", "Critical", "DGFT IEC Updated Profile Receipt", "trade", true],
    ["Export Proceeds Realisation & e-BRC / EDPMS", "FEMA, 1999 (Export of Goods & Services Regs)", "Reg 9 FEMA / RBI EDPMS", "Realise export proceeds within 9 months and reconcile shipping bills in EDPMS/e-BRC.", "Quarterly", "Within 9 months of export", "Critical", "Bank e-BRC & EDPMS Closure Report", "trade", true],
    ["Import Bill of Entry & IDPMS Reconciliation", "Customs Act, 1962 & FEMA, 1999", "RBI IDPMS Master Direction", "Submit Bills of Entry to AD Bank and close import remittances in IDPMS within 6 months.", "Monthly", "Within 6 months of remittance", "High", "BoE Copies & IDPMS Closure", "trade", true],
    ["E-Way Bill Generation & Validity Monitoring", "CGST Rules, 2017", "Rule 138", "Generate e-Way Bill for consignment movement > Rs. 50,000 and monitor transit validity.", "Ongoing", "Prior to goods movement", "High", "E-Way Bill Portal Logs", "universal", true],
    ["Advance Authorisation / EPCG Export Obligation", "Foreign Trade Policy (FTP 2023)", "Chapter 4 & 5 FTP", "Track duty-free import obligations and apply for EODC on completion.", "Half-Yearly", "Per licence validity window", "High", "DGFT EODC & Bond Cancellation", "trade", true],
    ["Certificate of Origin & RoDTEP / Duty Drawback", "Customs Act & FTP 2023", "DGFT Common Digital Platform", "Obtain CoO and reconcile RoDTEP scrip claims against shipping bills.", "Monthly", "Per export shipment", "Medium", "CoO & RoDTEP Credit Ledger", "trade", true],
    ["SCOMET / Dual-Use Export Licensing", "Foreign Trade (D&R) Act, 1992", "Appendix 3 SCOMET List", "Screen exported items/chemicals/tech against SCOMET list and obtain DGFT licence.", "Event-Based", "Prior to export shipment", "Critical", "SCOMET Screening / Licence", "trade", true],
    ["Customs Valuation & Related-Party SVB Renewal", "Customs Valuation Rules, 2007", "CBIC Circular 05/2016", "File annual SVB declarations if importing from foreign related/parent entities.", "Annual", "Annual / Per SVB Order", "High", "SVB Renewal Acknowledgement", "trade", true],
    ["Hazardous Goods Transport (TREM Card & Driver)", "Central Motor Vehicles Rules, 1989", "Rule 131 - 134 CMVR", "Ensure hazardous cargo vehicles carry TREM card, ADR labels and trained drivers.", "Ongoing", "Every hazmat dispatch", "Critical", "TREM Card & Vehicle Check Log", "hazmat", true],
    ["AEO (Authorised Economic Operator) Audit", "CBIC AEO Programme", "CBIC Circular 33/2016", "Maintain supply chain security SOPs and annual self-assessment for AEO tier.", "Annual", "Annual self-review", "Medium", "AEO Certificate & Self-Assessment", "trade", false],
  ],
  "licensing-permits": [
    ["Udyam MSME Registration & Classification Update", "MSMED Act, 2006", "Notification S.O. 2119(E)", "Maintain Udyam Registration and update investment/turnover classification post ITR.", "Annual", "After annual ITR/GST filing", "Medium", "Udyam Registration Certificate", "universal", true],
    ["FSSAI Licence Registration & Annual Return (D-1)", "Food Safety & Standards Act, 2006", "Reg 2.1.13 FSSAI Licensing", "Maintain Central/State FSSAI Licence and file Form D-1 annual return.", "Annual", "31st May each year", "Critical", "FSSAI Licence & Form D-1 Receipt", "food", true],
    ["BIS / ISI Mandatory Certification & Marking", "Bureau of Indian Standards Act, 2016", "Sec 16 & Quality Control Orders", "Maintain valid BIS licence, routine sample testing and ISI marking on notified goods.", "Annual / Renewal", "Prior to BIS licence expiry", "Critical", "BIS Licence & Test Reports", "manufacturing", true],
    ["Legal Metrology Packaged Commodities Registration", "Legal Metrology Act, 2009", "Rule 27 PC Rules, 2011", "Obtain Manufacturer/Packer/Importer registration and verify MRP/net-qty declarations.", "Event-Based", "Prior to sale of packaged goods", "High", "LMPC Certificate & Label Artwork", "trade", true],
    ["Weighing & Measuring Instruments Stamping", "Legal Metrology Act, 2009", "Sec 24", "Get weighing scales, tanks and flow meters verified and stamped annually.", "Annual", "Every 12 months", "Medium", "Inspector Stamping Certificate", "manufacturing", true],
    ["Municipal Trade Licence & Signboard Permit", "State Municipal Corporation Acts", "Respective Municipal By-laws", "Obtain and renew annual Municipal Trade Licence for each office/plant.", "Annual", "31st March / Local Due Date", "Medium", "Valid Municipal Trade Licence", "universal", false],
    ["Fire Safety NOC & Fire Extinguisher Audit", "State Fire Services Acts & NBC 2016", "State Fire Prevention Rules", "Obtain Fire NOC renewal and inspect hydrants, sprinklers and extinguishers.", "Annual / Renewal", "Prior to Fire NOC expiry", "Critical", "Valid Fire NOC & Refilling Log", "universal", true],
    ["GSTIN Principal & Additional Place Registration", "CGST Act, 2017", "Sec 22 & Sec 25", "Ensure every warehouse, branch and factory state has active GSTIN/amendment.", "Event-Based", "Within 15 days of change", "High", "GST REG-06 Certificate", "universal", true],
    ["TAN & PAN Entity Master Compliance", "Income Tax Act, 1961", "Sec 203A & Sec 139A", "Maintain active PAN and state/branch TANs with updated address and signatory.", "Event-Based", "Upon corporate change", "Medium", "PAN & TAN Allotment Letters", "universal", true],
    ["Sectoral / Industry-Specific Permit Tracker", "Applicable Central/State Sector Acts", "Regulatory Validation Required", "Track RBI/SEBI/CDSCO/TRAI/Mining or state-specific sectoral licences.", "Annual / Renewal", "Regulatory Validation Required", "High", "Active Sectoral Licence", "universal", false],
  ],
  "esg-sustainability": [
    ["BRSR / Sustainability Disclosures Readiness", "SEBI (LODR) Regulations, 2015", "Reg 34(2)(f)", "Compile 9 NGRBC principle metrics covering ESG, energy, emissions and workforce.", "Annual", "With Annual Report (if listed/supply-chain)", "High", "BRSR Data Workbook", "corporate", true],
    ["Corporate Social Responsibility (CSR-2 & Spend)", "Companies Act, 2013", "Sec 135 & Form CSR-2", "Spend >=2% average net profits (where thresholds apply) and file Form CSR-2.", "Annual", "31st March / Post AOC-4", "High", "CSR Committee Report & CSR-2 SRN", "corporate", true],
    ["Scope 1 & Scope 2 GHG Emissions Inventory", "GHG Protocol / ISO 14064-1", "ESG Governance Standard", "Measure fuel combustion (Scope 1) and purchased electricity (Scope 2) emissions.", "Annual", "Financial Year Close", "Medium", "GHG Calculation Workbook", "universal", false],
    ["Energy Conservation & PAT / Audit Compliance", "Energy Conservation Act, 2001", "Sec 14", "Conduct energy audit and track kWh reduction targets for designated consumers.", "Annual", "Per BEE Schedule", "Medium", "Certified Energy Audit Report", "manufacturing", true],
    ["Water Conservation & Zero Liquid Discharge", "CGWA / SPCB Guidelines", "CGWA NOC Conditions", "Report groundwater extraction meter readings and water recycling ratio.", "Quarterly", "Per CGWA NOC schedule", "High", "Digital Flow Meter Log & NOC", "manufacturing", true],
    ["Diversity, Equity & Inclusion Metrics Review", "BRSR Principle 3 & 5 / Companies Act", "SOP-ESG-01", "Track gender pay equity, differently-abled accessibility and parental leave metrics.", "Annual", "Financial Year Close", "Low", "HR DEI Analytics Report", "universal", false],
    ["Battery Waste EPR Compliance", "Battery Waste Management Rules, 2022", "Rule 4 & CPCB Portal", "Register and file annual battery EPR returns where batteries are placed on market.", "Annual", "30th June each year", "Medium", "CPCB Battery EPR Receipt", "trade", true],
    ["Sustainable Supply Chain & Human Rights Screening", "NGRBC Principle 5 & 9", "SOP-ESG-02", "Assess key suppliers for child/forced labour prohibition and safe working conditions.", "Annual", "Annual Supplier Review", "Medium", "Supplier ESG Assessment Records", "universal", false],
    ["ESG Governance & Board Oversight Charter", "ISO 37301 / Board Charter", "SOP-ESG-03", "Present annual ESG KPIs, climate risks and decarbonisation targets to Board.", "Annual", "Q4 Board Meeting", "Medium", "Board ESG Review Minutes", "corporate", false],
    ["Waste-to-Landfill Diversion & Circularity Log", "Solid Waste Management Rules, 2016", "Rule 4", "Segregate organic, recyclable and inert waste and log authorized recycler handovers.", "Monthly", "Monthly facility log", "Low", "Waste Manifest & Recycler Receipts", "universal", false],
  ],
  "quality-management": [
    ["ISO 9001 Quality Management System Audit", "ISO 9001:2015", "Clause 9.2 Internal Audit", "Conduct planned QMS internal audits across production and service processes.", "Half-Yearly", "Every 6 months", "High", "QMS Internal Audit Report", "universal", false],
    ["Management Review Meeting (MRM)", "ISO 9001:2015", "Clause 9.3", "Review quality objectives, customer complaints, audit results and CAPA effectiveness.", "Half-Yearly", "Every 6 months", "High", "Signed MRM Minutes & Action Plan", "universal", false],
    ["Measuring & Test Equipment Calibration", "ISO 9001:2015", "Clause 7.1.5.2", "Calibrate critical gauges, scales and lab instruments against NABL-traceable standards.", "Annual", "Prior to calibration sticker due date", "High", "NABL Calibration Certificates", "manufacturing", false],
    ["Non-Conforming Product & CAPA Closure", "ISO 9001:2015", "Clause 8.7 & 10.2", "Segregate non-conforming output, perform root-cause analysis and verify CAPA.", "Ongoing", "Within 30 days of NCR", "High", "NCR & Closed CAPA Record", "manufacturing", false],
    ["Standard Operating Procedures (SOP) Control", "ISO 9001:2015", "Clause 7.5 Documented Info", "Ensure all active work instructions carry version control, owner and annual review.", "Annual", "Every 12 months", "Medium", "Master Document Control List", "universal", false],
    ["Incoming Raw Material Inspection (IQC)", "ISO 9001:2015 / GMP", "Clause 8.6", "Verify Certificates of Analysis (CoA) and inspection results prior to production release.", "Ongoing", "Every incoming lot", "High", "IQC Inspection & CoA Archive", "manufacturing", false],
    ["Customer Complaint & SLA Turnaround Tracker", "ISO 9001:2015", "Clause 9.1.2", "Acknowledge and resolve customer quality complaints within defined SLA.", "Monthly", "Monthly Quality Review", "Medium", "Customer Complaint Log & RCA", "universal", false],
    ["Product Recall & Mock Traceability Drill", "FSSAI / BIS / ISO 9001", "Clause 8.5.2 Traceability", "Execute mock forward/backward batch traceability drill from raw material to customer.", "Annual", "Every 12 months", "High", "Mock Recall Time & Yield Report", "manufacturing", false],
    ["Employee Quality & GMP Competency Training", "ISO 9001:2015", "Clause 7.2", "Train shop-floor and QA operators on SOPs, hygiene and defect prevention.", "Half-Yearly", "Every 6 months", "Medium", "Training Matrix & Assessment", "manufacturing", false],
    ["Annual Surveillance / Recertification Readiness", "ISO / BIS / Sectoral Body", "Certification Cycle", "Close all open minor/major audit non-conformities prior to external surveillance audit.", "Annual", "30 days before external audit", "High", "External Audit Closure Report", "universal", false],
  ],
  "general-admin": [
    ["Office / Plant Lease & Leave-Licence Compliance", "Registration Act, 1908 & State Rent Control", "Sec 17 Registration Act", "Ensure leases >11 months are registered, stamped and tracked for renewal/notice.", "Annual / Renewal", "90 days prior to lease expiry", "Medium", "Registered Lease Agreement", "universal", true],
    ["Passenger & Goods Lift Licence Renewal", "State Lifts & Escalators Acts", "Respective State Lift Rules", "Obtain annual Electrical/Lift Inspector inspection and valid operating licence.", "Annual", "30 days prior to licence expiry", "High", "Valid Lift Operating Licence", "universal", true],
    ["DG Set Acoustic & Emission Compliance", "Environment (Protection) Rules, 1986", "G.S.R. 371(E) DG Norms", "Maintain CPCB-compliant acoustic enclosure, stack height and periodic emission check.", "Annual", "Every 12 months", "Medium", "DG Stack Emission & AMC Report", "universal", true],
    ["Fire Extinguisher, Hydrant & Alarm AMC", "NBC 2016 Part 4 & State Fire Rules", "SOP-ADM-01", "Inspect fire extinguishers monthly and conduct pressure/refilling AMC annually.", "Monthly / Annual", "Monthly check / Annual refill", "Critical", "Fire AMC & Hydro-Test Certificate", "universal", true],
    ["First-Aid Box & Ambulance / OHC Readiness", "Factories Act, 1948 / S&E Rules", "Sec 45 Factories Act", "Maintain stocked first-aid boxes (1 per 150 workers) with trained first-aider.", "Monthly", "Monthly replenishment audit", "High", "First-Aid Stock & Cert Log", "universal", true],
    ["Commercial Vehicle Fitness, Insurance & PUC", "Motor Vehicles Act, 1988", "Sec 56 & Sec 146", "Ensure company-owned vehicles carry valid RC, Fitness, Insurance and PUC.", "Annual", "Prior to expiry", "Medium", "Vehicle Compliance Register", "universal", true],
    ["Comprehensive Property & Public Liability Insurance", "Public Liability Insurance Act, 1991", "Sec 4 PLI Act (where applicable)", "Maintain active PLI / Fire / Burglary policies for plant, inventory and offices.", "Annual", "Prior to policy renewal date", "High", "Active Insurance Policy Schedules", "universal", true],
    ["Drinking Water Quality & Pest Control Log", "Factories Act / FSSAI / S&E", "Sec 18 Factories Act", "Conduct potable water testing and scheduled facility pest control.", "Quarterly", "Every quarter", "Medium", "Water Potability Report & Pest Log", "universal", false],
    ["CCTV & Physical Visitor Access Log", "Internal Security Policy / ISO 27001 A.7", "SOP-ADM-02", "Maintain visitor entry registers, ID verification and 30-90 day CCTV retention.", "Ongoing", "Continuous facility control", "Medium", "Visitor Register & CCTV Health Check", "universal", false],
    ["Statutory Display Boards & Notice Compliance", "Factories / S&E / Minimum Wages / POSH", "Statutory Display Rules", "Display abstracts of Acts, emergency contacts, holiday list and POSH IC details.", "Annual", "January each year", "Medium", "Photo Verification of Notice Board", "universal", false],
  ],
  "data-privacy": [
    ["DPDP Act Consent Notice & Mechanism", "Digital Personal Data Protection Act, 2023", "Sec 5 & Sec 6 DPDP Act", "Provide clear itemized privacy notice and obtain verifiable free, specific consent.", "Ongoing", "Prior to data collection", "Critical", "Published Privacy Notice & Consent Logs", "universal", true],
    ["Data Principal Rights (Access/Erasure) Workflow", "DPDP Act, 2023", "Sec 11, Sec 12 & Sec 13", "Enable mechanisms for data principals to access, correct or erase personal data.", "Ongoing", "Within prescribed grievance SLA", "High", "DSAR / Grievance Tracker Log", "universal", true],
    ["Personal Data Breach Notification Protocol", "DPDP Act, 2023 & CERT-In 2022", "Sec 8(6) DPDP Act", "Notify Data Protection Board and affected data principals promptly upon breach.", "Event-Based", "Without delay upon breach", "Critical", "Breach Playbook & Notification Template", "universal", true],
    ["Data Processing Agreements (DPA) with Vendors", "DPDP Act, 2023", "Sec 8(2) DPDP Act", "Execute valid DPAs binding all data processors handling customer/employee PII.", "Annual", "Prior to processor onboarding", "High", "Executed DPAs Register", "universal", true],
    ["Record of Processing Activities (RoPA)", "DPDP Act / ISO 27701", "SOP-PRIV-01", "Maintain inventory of personal data categories, purpose, storage location and retention.", "Half-Yearly", "Every 6 months", "High", "Updated RoPA Register", "universal", false],
    ["Data Retention & Secure Erasure Enforcement", "DPDP Act, 2023", "Sec 8(7) DPDP Act", "Erase personal data once specified purpose is no longer served and retention expires.", "Quarterly", "Quarterly purge cycle", "High", "Data Purge & Destruction Logs", "universal", true],
    ["Data Protection Impact Assessment (DPIA)", "DPDP Act, 2023 (SDF Readiness)", "Sec 10(2)(c)", "Conduct DPIA for high-risk processing, profiling or large-scale sensitive data.", "Event-Based", "Prior to high-risk project launch", "High", "Signed DPIA Report", "it", false],
    ["Children's Data & Verifiable Parental Consent", "DPDP Act, 2023", "Sec 9 DPDP Act", "Enforce verifiable parental consent & prohibit tracking/profiling if processing minors' data.", "Ongoing", "Continuous if applicable", "Critical", "Age Gate & Parental Consent Proof", "it", true],
    ["Cross-Border Personal Data Transfer Check", "DPDP Act, 2023", "Sec 16 DPDP Act", "Verify foreign data transfers comply with Central Government restricted-country notifications.", "Half-Yearly", "Every 6 months", "Medium", "Cross-Border Transfer Inventory", "it", true],
    ["Grievance Officer Appointment & Contact Publication", "DPDP Act, 2023 & IT Rules", "Sec 8(10) / Sec 10", "Publish Grievance Officer / DPO name and contact details on website and privacy portal.", "Annual", "Continuous / Annual review", "High", "Published Grievance Officer Details", "universal", true],
  ],
};

export const FUNCTION_COMPLIANCE_CATALOGUE: FunctionComplianceTemplate[] = FUNCTION_CATEGORIES.flatMap(
  (cat) => {
    const entries = RAW_CATALOGUE[cat.key] || [];
    return entries.map((tuple, idx) => {
      const name = tuple[0];
      const act = tuple[1];
      const sec = tuple[2];
      const risk = tuple[6];
      const formMatch = `${name} ${sec}`.match(
        /(GSTR-[0-9A-Z]+|Form\s*[0-9A-Z/-]+|ITR-[0-9]+|ITNS-281|AOC-4|MGT-[0-9A-Z]+|DPT-3|DIR-[0-9]+|ADT-1|CHG-[0-9]+|PAS-6|MBP-[0-9]+|MSME-1|FC-GPR|FC-TRS|FLA|ECB-2|CRA-4|CSR-2|24Q|26Q|27Q|3CA\/3CB-3CD|RFD-01|D-1|DPIA|RoPA|CTE\/CTO|PESO|FSSAI|Udyam|BIS|VAPT|BRSR|LWF|ESIC|ECR)/i
      );
      const formRef = formMatch ? formMatch[1] : sec.split("/")[0].trim().slice(0, 22);

      const priorityTier: "Priority 1" | "Priority 2" | "Priority 3" =
        /gst|tds|tcs|epf|ecr|esic|advance tax|cto|factory licence|drug|fire noc|peso/i.test(
          `${name} ${act}`
        )
          ? "Priority 1"
          : /posh|hazardous|biomedical|pcpndt|aerb|str|pmla|cert-in|breach|accident|msme 45/i.test(
              `${name} ${act}`
            )
          ? "Priority 2"
          : "Priority 3";

      const penaltyForDelay =
        /gstr/i.test(name)
          ? "Late fee u/s 47 CGST Act + 18% p.a. interest u/s 50"
          : /tds|24q|26q/i.test(name)
          ? "Rs. 200/day u/s 234E + 1%/1.5% p.m. interest u/s 201(1A)"
          : /epf|esic/i.test(name)
          ? "12% p.a. interest + damages (5%–25% p.a.)"
          : /aoc-4|mgt-7|dpt-3|dir-3|adt-1/i.test(name)
          ? "Additional fee Rs. 100/day + officer penalty u/s 454"
          : risk === "Critical"
          ? "Statutory penalty / licence suspension risk per Act"
          : "Per governing Act / Regulatory review";

      return {
        templateId: `${cat.key.toUpperCase()}-${String(idx + 1).padStart(2, "0")}`,
        functionKey: cat.key,
        complianceName: name,
        actAndRule: act,
        sectionRef: sec,
        description: tuple[3],
        defaultPeriodicity: tuple[4],
        defaultDueRule: tuple[5],
        department: cat.defaultDepartment,
        responsibleRole: cat.responsibleRole,
        accountableRole: cat.accountableRole,
        reviewerRole: cat.reviewerRole,
        riskClassification: risk,
        priorityTier,
        formRef,
        penaltyForDelay,
        reminderSchedule: "T-30 · T-7 · T-1",
        evidenceRequirement: tuple[7],
        applicabilityCriteria: {
          universal: tuple[8] === "universal",
          industries:
            tuple[8] === "manufacturing"
              ? /manufactur|factory|industrial|auto|textile|pharma|chemical|steel|cement|engineering|food/i
              : tuple[8] === "food"
              ? /food|beverage|hospitality|restaurant|catering|fmcg|dairy/i
              : tuple[8] === "it"
              ? /it|software|tech|saas|telecom|digital|fintech|e-commerce|media/i
              : tuple[8] === "trade"
              ? /trade|export|import|retail|e-commerce|logistics|manufactur|distribut/i
              : tuple[8] === "hazmat"
              ? /chemical|firework|explosive|pharma|oil|gas|petrol|paint|manufactur|mining/i
              : undefined,
          operations:
            tuple[8] === "manufacturing"
              ? /manufactur|factory|plant|production/i
              : tuple[8] === "trade"
              ? /import|export|international|supply chain|distribution/i
              : tuple[8] === "hazmat"
              ? /hazardous|chemical|explosive|manufacturing/i
              : tuple[8] === "it"
              ? /cloud|data processing|software|consumer data/i
              : undefined,
          entityTypes:
            tuple[8] === "corporate"
              ? /private|public|company|opc|llp|limited|pvt|ltd|section 8/i
              : undefined,
        },
        verifiedStatutoryRule: tuple[9],
      };
    });
  }
);

export interface EvaluatedTemplate extends FunctionComplianceTemplate {
  applicable: boolean;
  applicabilityReason: string;
  needsRegulatoryValidation: boolean;
  matchedChecklistItem?: any;
}

export function evaluateTemplateApplicability(
  tpl: FunctionComplianceTemplate,
  company: any,
  checklistItems: any[] = []
): EvaluatedTemplate {
  const industry = `${company?.industrySector || ""} ${company?.subIndustry || ""} ${company?.companyName || ""}`.toLowerCase();
  const entityType = `${company?.businessRegistrationType || ""} ${company?.companyName || ""}`.toLowerCase();
  const ops = `${Array.isArray(company?.businessOperations) ? company.businessOperations.join(" ") : ""} ${company?.companyName || ""}`.toLowerCase();

  // Check if already matched in saved checklist
  const matched = checklistItems.find((it) => {
    const t = (it.title || "").toLowerCase();
    const leg = (it.legislation || "").toLowerCase();
    const firstWord = tpl.complianceName.toLowerCase().split(" ")[0];
    return (
      (firstWord.length > 3 && t.includes(firstWord) && t.includes(tpl.complianceName.toLowerCase().split(" ")[1] || "")) ||
      (tpl.sectionRef && leg.includes(tpl.sectionRef.toLowerCase()))
    );
  });

  if (matched) {
    return {
      ...tpl,
      applicable: matched.status !== "Not Applicable",
      applicabilityReason: matched.applicabilityExplanation || "Matched with organization's active ICP checklist.",
      needsRegulatoryValidation: !tpl.verifiedStatutoryRule,
      matchedChecklistItem: matched,
    };
  }

  const c = tpl.applicabilityCriteria;
  if (c.universal) {
    return {
      ...tpl,
      applicable: true,
      applicabilityReason: `Applicable across organizations in ${company?.state ? `${company.state}, ` : ""}${company?.country || "India"}.`,
      needsRegulatoryValidation: !tpl.verifiedStatutoryRule,
    };
  }

  const indMatch = c.industries ? c.industries.test(industry) : false;
  const opMatch = c.operations ? c.operations.test(ops) : false;
  const entMatch = c.entityTypes ? c.entityTypes.test(entityType) : false;

  if (c.entityTypes && entMatch) {
    return {
      ...tpl,
      applicable: true,
      applicabilityReason: `Applicable based on entity type (${company?.businessRegistrationType || "Corporate Entity"}).`,
      needsRegulatoryValidation: !tpl.verifiedStatutoryRule,
    };
  }

  if (indMatch || opMatch) {
    return {
      ...tpl,
      applicable: true,
      applicabilityReason: `Applicable based on ${indMatch ? `industry (${company?.industrySector || "sector"})` : "business operations"}.`,
      needsRegulatoryValidation: !tpl.verifiedStatutoryRule,
    };
  }

  // If company profile is incomplete (no industry/entity set), flag for regulatory validation instead of silently hiding
  if (!industry.trim() && !entityType.trim()) {
    return {
      ...tpl,
      applicable: false,
      applicabilityReason: "Not mapped yet — complete industry & entity profile to validate applicability.",
      needsRegulatoryValidation: true,
    };
  }

  return {
    ...tpl,
    applicable: false,
    applicabilityReason: `Not triggered by current industry (${company?.industrySector || "General"}) or operations.`,
    needsRegulatoryValidation: !tpl.verifiedStatutoryRule,
  };
}
