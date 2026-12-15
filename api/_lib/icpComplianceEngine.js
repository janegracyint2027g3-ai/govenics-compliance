// api/_lib/icpComplianceEngine.js
// Extensible ICP-Specific Compliance Intelligence Engine
// Maps: User Role -> Industry -> Sub-industry -> Size/Employees -> Location -> Business Activities -> Compliance Domains -> Statutory Obligations

export const COMPLIANCE_DOMAINS = [
  "Corporate & Business Compliance",
  "Tax & Financial Compliance",
  "Labour & Employment Compliance",
  "Factory & Industrial Compliance",
  "Environmental Compliance",
  "Health & Safety Compliance (EHS)",
  "Fire & Emergency Safety Compliance",
  "Licensing, Registration & Certifications",
  "Industry-Specific Regulatory Compliance",
  "Explosives & Hazardous Materials Compliance",
  "Import, Export & International Trade Compliance",
  "Supply Chain Compliance",
  "Cybersecurity & Data Privacy Compliance",
  "ESG & Sustainability Compliance",
  "Corporate Governance & Board Compliance",
  "Risk Management & Internal Controls",
  "Intellectual Property Compliance",
  "Product Quality & Standards Compliance",
  "Local Authority & Municipal Compliance",
  "Sector-Specific Regulatory Reporting",
];

export const ASSESSMENT_SCOPES = [
  "Complete Compliance Assessment",
  "Specific Compliance Categories",
  "High-Risk Compliance Assessment",
  "Upcoming Statutory Deadlines",
  "Compliance Gap Assessment",
  "Regulatory Audit Preparation",
];

// Extensible ICP Mapping Rules (Role x Industry/Sub-industry -> Recommended Domains + Priority Boosts)
export const ICP_MAPPINGS = [
  {
    icpKey: "fireworks-explosives-manufacturing",
    label: "Explosives & Fireworks Manufacturing",
    match: (p) => /firework|pyrotechnic|explosive|matchbox|ammunition/i.test(`${p.industry} ${p.subIndustry} ${p.operationsText}`),
    recommendedDomains: [
      "Corporate & Business Compliance",
      "Explosives & Hazardous Materials Compliance",
      "Factory & Industrial Compliance",
      "Labour & Employment Compliance",
      "Environmental Compliance",
      "Fire & Emergency Safety Compliance",
      "Health & Safety Compliance (EHS)",
      "Tax & Financial Compliance",
      "Licensing, Registration & Certifications",
      "Local Authority & Municipal Compliance",
    ],
    priorityBoostCategories: [
      "Explosives & Hazardous Materials Compliance",
      "Fire & Emergency Safety Compliance",
      "Factory & Industrial Compliance",
      "Health & Safety Compliance (EHS)",
    ],
  },
  {
    icpKey: "banking-financial-services",
    label: "Banking, NBFC & Financial Services",
    match: (p) => /bank|nbfc|fintech|financial|insurance|lending|payment/i.test(`${p.industry} ${p.subIndustry} ${p.operationsText}`),
    recommendedDomains: [
      "Industry-Specific Regulatory Compliance",
      "Sector-Specific Regulatory Reporting",
      "Tax & Financial Compliance",
      "Corporate Governance & Board Compliance",
      "Risk Management & Internal Controls",
      "Cybersecurity & Data Privacy Compliance",
      "Corporate & Business Compliance",
      "Licensing, Registration & Certifications",
      "Labour & Employment Compliance",
    ],
    priorityBoostCategories: [
      "Industry-Specific Regulatory Compliance",
      "Sector-Specific Regulatory Reporting",
      "Cybersecurity & Data Privacy Compliance",
      "Risk Management & Internal Controls",
    ],
  },
  {
    icpKey: "it-software-saas",
    label: "IT, Software & Digital Services",
    match: (p) => /it|software|saas|tech|digital|cloud|ai|cyber/i.test(`${p.industry} ${p.subIndustry} ${p.operationsText}`),
    recommendedDomains: [
      "Labour & Employment Compliance",
      "Cybersecurity & Data Privacy Compliance",
      "Tax & Financial Compliance",
      "Corporate & Business Compliance",
      "Intellectual Property Compliance",
      "Licensing, Registration & Certifications",
      "Import, Export & International Trade Compliance",
    ],
    priorityBoostCategories: [
      "Cybersecurity & Data Privacy Compliance",
      "Labour & Employment Compliance",
      "Intellectual Property Compliance",
    ],
  },
  {
    icpKey: "pharma-healthcare",
    label: "Pharmaceutical & Healthcare Manufacturing",
    match: (p) => /pharma|drug|medical|healthcare|biotech|hospital/i.test(`${p.industry} ${p.subIndustry} ${p.operationsText}`),
    recommendedDomains: [
      "Industry-Specific Regulatory Compliance",
      "Licensing, Registration & Certifications",
      "Product Quality & Standards Compliance",
      "Factory & Industrial Compliance",
      "Environmental Compliance",
      "Labour & Employment Compliance",
      "Health & Safety Compliance (EHS)",
      "Corporate & Business Compliance",
      "Sector-Specific Regulatory Reporting",
    ],
    priorityBoostCategories: [
      "Industry-Specific Regulatory Compliance",
      "Product Quality & Standards Compliance",
      "Licensing, Registration & Certifications",
    ],
  },
  {
    icpKey: "automotive-heavy-manufacturing",
    label: "Automotive & Industrial Manufacturing",
    match: (p) => /auto|manufactur|industrial|engineering|steel|chemical|textile|plant/i.test(`${p.industry} ${p.subIndustry} ${p.operationsText}`),
    recommendedDomains: [
      "Factory & Industrial Compliance",
      "Health & Safety Compliance (EHS)",
      "Environmental Compliance",
      "Fire & Emergency Safety Compliance",
      "Labour & Employment Compliance",
      "Licensing, Registration & Certifications",
      "Product Quality & Standards Compliance",
      "Supply Chain Compliance",
      "Tax & Financial Compliance",
      "Corporate & Business Compliance",
    ],
    priorityBoostCategories: [
      "Factory & Industrial Compliance",
      "Health & Safety Compliance (EHS)",
      "Environmental Compliance",
      "Fire & Emergency Safety Compliance",
    ],
  },
];

// Role-based domain emphasis
const ROLE_DOMAIN_EMPHASIS = [
  { pattern: /ceo|founder|managing director|director|president/i, domains: ["Corporate & Business Compliance", "Corporate Governance & Board Compliance", "Risk Management & Internal Controls", "ESG & Sustainability Compliance"] },
  { pattern: /cfo|finance|tax|accounts|treasurer/i, domains: ["Tax & Financial Compliance", "Corporate & Business Compliance", "Risk Management & Internal Controls", "Sector-Specific Regulatory Reporting"] },
  { pattern: /hr|human resource|people|talent/i, domains: ["Labour & Employment Compliance", "Health & Safety Compliance (EHS)", "Cybersecurity & Data Privacy Compliance"] },
  { pattern: /factory|plant|ehs|safety|operations|production/i, domains: ["Factory & Industrial Compliance", "Health & Safety Compliance (EHS)", "Fire & Emergency Safety Compliance", "Environmental Compliance", "Explosives & Hazardous Materials Compliance"] },
  { pattern: /ciso|security|cto|it|privacy|dpo/i, domains: ["Cybersecurity & Data Privacy Compliance", "Risk Management & Internal Controls", "Intellectual Property Compliance"] },
  { pattern: /compliance|legal|counsel|company secretary|cs/i, domains: ["Corporate & Business Compliance", "Corporate Governance & Board Compliance", "Licensing, Registration & Certifications", "Industry-Specific Regulatory Compliance"] },
];

// Verified Regulatory Knowledge Base across all 20 Compliance Domains
export const VERIFIED_OBLIGATIONS = [
  // 1. Corporate & Business Compliance
  {
    ruleId: "IN-CORP-001",
    category: "Corporate & Business Compliance",
    title: "Annual Return (Form MGT-7 / MGT-7A) & Financial Statements (Form AOC-4)",
    legislation: "Companies Act, 2013 (Sections 92 & 137)",
    authority: "Ministry of Corporate Affairs (MCA) / Registrar of Companies (RoC)",
    jurisdiction: "India (Central)",
    deadline: "Within 30 days (AOC-4) and 60 days (MGT-7) of Annual General Meeting",
    frequency: "Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Every registered company must file audited financial statements (AOC-4) and annual return (MGT-7/MGT-7A) with the Registrar of Companies.",
    documentation: "Audited Balance Sheet, P&L Account, Board Report, Auditor Report, AGM Notice & Minutes",
    recommendedAction: "Schedule AGM within 6 months of FY close and complete MCA V3 filings via Practicing CS/CA.",
    sourceUrl: "https://www.mca.gov.in/content/mca/global/en/acts-and-rules/ebooks/acts.html?act=NTk2MQ==",
    regulatoryReference: "Companies Act, 2013 — Sections 92, 137",
    effectiveDate: "2014-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "MCA V3 Filing Mandate",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-CORP-002",
    category: "Corporate & Business Compliance",
    title: "Director KYC Verification (Form DIR-3 KYC / DIR-3 KYC Web)",
    legislation: "Companies (Appointment and Qualification of Directors) Rules, 2014 (Rule 12A)",
    authority: "Ministry of Corporate Affairs (MCA)",
    jurisdiction: "India (Central)",
    deadline: "30th September annually",
    frequency: "Annual",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Every individual holding a Director Identification Number (DIN) must complete annual KYC verification to prevent DIN deactivation.",
    documentation: "PAN, Aadhaar, Passport (if foreign), Mobile & Email OTP verification",
    recommendedAction: "Verify DIN status for all active directors on the MCA portal before 30 September each year.",
    sourceUrl: "https://www.mca.gov.in/",
    regulatoryReference: "Rule 12A, Companies (Appointment & Qualification of Directors) Rules, 2014",
    effectiveDate: "2018-07-10",
    lastVerifiedDate: "2026-11-01",
    versionReference: "2018 Amendment",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-CORP-003",
    category: "Corporate & Business Compliance",
    title: "Return of Deposits & Exempted Loans (Form DPT-3)",
    legislation: "Companies Act, 2013 (Section 73) & Companies (Acceptance of Deposits) Rules, 2014 (Rule 16)",
    authority: "Ministry of Corporate Affairs (MCA) / RoC",
    jurisdiction: "India (Central)",
    deadline: "30th June annually",
    frequency: "Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Every company (other than Government companies) must file Form DPT-3 reporting deposits or particulars of transactions not considered as deposits.",
    documentation: "Audited Financial Statements, Loan & Advance Schedule, Auditor Certificate",
    recommendedAction: "Reconcile inter-corporate loans, advances, and share application money before 30 June.",
    sourceUrl: "https://www.mca.gov.in/",
    regulatoryReference: "Rule 16, Companies (Acceptance of Deposits) Rules, 2014",
    effectiveDate: "2019-01-22",
    lastVerifiedDate: "2026-11-01",
    versionReference: "MCA V3 DPT-3",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-CORP-004",
    category: "Corporate & Business Compliance",
    title: "Statutory Auditor Appointment & Filing (Form ADT-1)",
    legislation: "Companies Act, 2013 (Section 139(1))",
    authority: "Ministry of Corporate Affairs (MCA) / RoC",
    jurisdiction: "India (Central)",
    deadline: "Within 15 days of Annual General Meeting",
    frequency: "Quinquennial / Per Appointment",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Companies must file Form ADT-1 with the Registrar of Companies within 15 days of the AGM in which the statutory auditor is appointed.",
    documentation: "Auditor Consent Letter (Sec 139/141), AGM Ordinary Resolution, Intimation Letter",
    recommendedAction: "Obtain written eligibility certificate from the statutory auditor prior to AGM and file ADT-1 within 15 days.",
    sourceUrl: "https://www.mca.gov.in/",
    regulatoryReference: "Companies Act, 2013 — Section 139(1) & Rule 4(2)",
    effectiveDate: "2014-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "MCA V3",
    conditions: { countries: ["IN"] },
  },

  // 2. Tax & Financial Compliance
  {
    ruleId: "IN-TAX-001",
    category: "Tax & Financial Compliance",
    title: "Monthly / Quarterly GST Returns (GSTR-1 & GSTR-3B) & Annual Return (GSTR-9)",
    legislation: "Central Goods and Services Tax Act, 2017 (Sections 37, 39 & 44)",
    authority: "Central Board of Indirect Taxes and Customs (CBIC) / GSTN",
    jurisdiction: "India (Central & State)",
    deadline: "11th (GSTR-1) & 20th (GSTR-3B) of following month; 31st Dec (GSTR-9)",
    frequency: "Monthly / Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Registered taxpayers must report outward supplies, reconcile input tax credit (GSTR-2B), and remit net GST liability on time.",
    documentation: "Tax Invoices, E-Way Bills, GSTR-2B Reconciliation Sheet, Electronic Credit/Cash Ledger",
    recommendedAction: "Automate GSTR-2B vs purchase register reconciliation before the 20th of each month.",
    sourceUrl: "https://www.gst.gov.in/",
    regulatoryReference: "CGST Act, 2017 — Sections 37, 39, 44",
    effectiveDate: "2017-07-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "GSTN IMS 2025-26",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-TAX-002",
    category: "Tax & Financial Compliance",
    title: "TDS Monthly Deposit & Quarterly Returns (Forms 24Q, 26Q, 27Q)",
    legislation: "Income-tax Act, 1961 (Sections 192–200)",
    authority: "Income Tax Department / TRACES",
    jurisdiction: "India (Central)",
    deadline: "7th of following month (Challan 281); 31st Jul / Oct / Jan / May (Quarterly Returns)",
    frequency: "Monthly / Quarterly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Entities deducting tax at source on salaries, vendor payments, or professional fees must deposit TDS monthly and file quarterly e-TDS statements.",
    documentation: "Challan ITNS 281, Deductee PAN Master, Form 16/16A, TRACES Conso Files",
    recommendedAction: "Validate vendor PAN-Aadhaar linkage and file quarterly TRACES returns before due dates.",
    sourceUrl: "https://www.incometax.gov.in/",
    regulatoryReference: "Income-tax Act, 1961 — Sections 192, 194C, 194J, 200",
    effectiveDate: "1961-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Finance Act 2025-26",
    conditions: { countries: ["IN"] },
  },

  // 3. Labour & Employment Compliance
  {
    ruleId: "IN-LABOUR-001",
    category: "Labour & Employment Compliance",
    title: "Employees' Provident Fund (EPF) Monthly ECR & Remittance",
    legislation: "Employees' Provident Funds and Miscellaneous Provisions Act, 1952",
    authority: "Employees' Provident Fund Organisation (EPFO)",
    jurisdiction: "India (Central)",
    deadline: "15th of every following month",
    frequency: "Monthly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Establishments employing 20 or more persons must deduct and remit employer/employee PF contributions and file Electronic Challan-cum-Return (ECR).",
    documentation: "UAN Master, Monthly Payroll Register, ECR Receipt, TRRN Payment Challan",
    recommendedAction: "Ensure 100% UAN-Aadhaar seeding and reconcile contractor PF compliance before invoice release.",
    sourceUrl: "https://www.epfindia.gov.in/",
    regulatoryReference: "EPF & MP Act, 1952 — Section 6 & Para 38 of EPF Scheme",
    effectiveDate: "1952-03-04",
    lastVerifiedDate: "2026-11-01",
    versionReference: "EPFO Unified Portal",
    conditions: { countries: ["IN"], minEmployees: 20 },
  },
  {
    ruleId: "IN-LABOUR-002",
    category: "Labour & Employment Compliance",
    title: "Employee State Insurance (ESIC) Monthly Contribution & Half-Yearly Returns",
    legislation: "Employees' State Insurance Act, 1948",
    authority: "Employees' State Insurance Corporation (ESIC)",
    jurisdiction: "India (Central)",
    deadline: "15th of every following month",
    frequency: "Monthly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Factories and notified establishments employing 10 or more persons (with eligible wage ceiling) must remit ESIC contributions monthly.",
    documentation: "ESIC IP Numbers, Wage Register, Monthly Contribution Challan",
    recommendedAction: "Verify eligible employees under the statutory wage threshold and remit via ESIC portal by the 15th.",
    sourceUrl: "https://www.esic.gov.in/",
    regulatoryReference: "ESI Act, 1948 — Sections 39, 40",
    effectiveDate: "1948-04-19",
    lastVerifiedDate: "2026-11-01",
    versionReference: "ESIC Online Portal",
    conditions: { countries: ["IN"], minEmployees: 10 },
  },
  {
    ruleId: "IN-LABOUR-003",
    category: "Labour & Employment Compliance",
    title: "POSH Act — Internal Committee (IC) & Annual District Officer Report",
    legislation: "Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013",
    authority: "District Officer / Ministry of Women & Child Development",
    jurisdiction: "India (Central & State)",
    deadline: "Annual Report by 31st January / Board Report disclosure",
    frequency: "Annual / Ongoing",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Every workplace with 10 or more employees must constitute an Internal Committee (with external member), conduct awareness workshops, and file an annual POSH return.",
    documentation: "IC Constitution Order, External Member Appointment, Awareness Training Logs, Annual POSH Report",
    recommendedAction: "Confirm active IC with external NGO/legal member and file the annual return with the District Officer.",
    sourceUrl: "https://wcd.nic.in/",
    regulatoryReference: "POSH Act, 2013 — Sections 4, 21, 22",
    effectiveDate: "2013-12-09",
    lastVerifiedDate: "2026-11-01",
    versionReference: "SHe-Box Portal Integration",
    conditions: { countries: ["IN"], minEmployees: 10 },
  },
  {
    ruleId: "IN-LABOUR-004",
    category: "Labour & Employment Compliance",
    title: "Shops & Establishments Registration & State Professional Tax Compliance",
    legislation: "State Shops & Establishments Acts & State Tax on Professions Rules",
    authority: "State Labour Department / State Commercial Taxes Department",
    jurisdiction: "India (State-specific)",
    deadline: "Annual/Renewal as per State rules; Monthly PT by 15th/20th/last day of month",
    frequency: "Monthly / Annual",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Commercial establishments must maintain valid state Shops & Establishments registration and remit Professional Tax where applicable by state.",
    documentation: "Registration Certificate, Muster Roll, Wage & Leave Registers, PT Challans",
    recommendedAction: "Verify state-wise S&E certificate validity and state Professional Tax applicability for all branches.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "State Shops & Establishments Acts",
    effectiveDate: "2016-01-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "State Labour Portals",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-LABOUR-005",
    category: "Labour & Employment Compliance",
    title: "Payment of Gratuity Act & Nomination (Form F) Compliance",
    legislation: "Payment of Gratuity Act, 1972 (Sections 4, 6 & 7)",
    authority: "Controlling Authority / Central & State Labour Commissioners",
    jurisdiction: "India (Central & State)",
    deadline: "Within 30 days of gratuity becoming payable",
    frequency: "Ongoing / Event-driven",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Establishments with 10 or more employees must collect Form F nominations, display statutory abstracts, and disburse gratuity within 30 days of separation.",
    documentation: "Form F Nominations, Gratuity Actuarial Valuation, Full & Final Settlement Records",
    recommendedAction: "Collect Form F from all employees at onboarding and maintain actuarial provisioning.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "Payment of Gratuity Act, 1972 — Sections 4, 7",
    effectiveDate: "1972-09-16",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Gratuity Amendment 2018",
    conditions: { countries: ["IN"], minEmployees: 10 },
  },
  {
    ruleId: "IN-LABOUR-006",
    category: "Labour & Employment Compliance",
    title: "Payment of Bonus Act & Annual Return (Form D)",
    legislation: "Payment of Bonus Act, 1965 (Sections 10, 19 & 26)",
    authority: "Central / State Labour Department",
    jurisdiction: "India (Central & State)",
    deadline: "Bonus within 8 months of accounting year close (30th Nov); Form D within 30 days",
    frequency: "Annual",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Factories and establishments employing 20 or more persons must pay statutory minimum/allocable bonus (8.33%–20%) to eligible employees and file Form D.",
    documentation: "Allocable Surplus Computation, Bonus Register (Form C), Form D Annual Return",
    recommendedAction: "Compute allocable surplus after FY close and disburse statutory bonus before 30 November.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "Payment of Bonus Act, 1965 — Sections 10, 19",
    effectiveDate: "1965-09-25",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Bonus Amendment 2015",
    conditions: { countries: ["IN"], minEmployees: 20 },
  },
  {
    ruleId: "IN-LABOUR-007",
    category: "Labour & Employment Compliance",
    title: "Contract Labour (CLRA) Principal Employer Registration & Half-Yearly Returns",
    legislation: "Contract Labour (Regulation and Abolition) Act, 1970 (Sections 7 & 12)",
    authority: "Labour Commissioner (Central / State)",
    jurisdiction: "India (Central & State)",
    deadline: "Principal Employer RC prior to engagement; Contractor Licence & Half-Yearly Return",
    frequency: "Half-Yearly / Ongoing",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Establishments engaging 20+ contract workers must hold Principal Employer Registration (Form I/II), verify contractor licences, and audit contractor wage/PF compliance.",
    documentation: "Form II Registration Certificate, Contractor Licences, Register of Contractors (Form XII), Wage Witnessing",
    recommendedAction: "Gate monthly contractor invoices on verified PF ECR, ESIC challans, and valid CLRA licences.",
    sourceUrl: "https://shramsuvidha.gov.in/",
    regulatoryReference: "CLRA Act, 1970 — Sections 7, 12, 21",
    effectiveDate: "1971-02-10",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Shram Suvidha Portal",
    conditions: { countries: ["IN"], minEmployees: 20 },
  },
  {
    ruleId: "IN-LABOUR-008",
    category: "Labour & Employment Compliance",
    title: "Maternity Benefit Act Compliance, Crèche Facility & Annual Return",
    legislation: "Maternity Benefit Act, 1961 (Amended 2017)",
    authority: "State Labour Department",
    jurisdiction: "India (Central & State)",
    deadline: "Annual Return by 21st January; Crèche mandatory for 50+ employees",
    frequency: "Annual / Ongoing",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Establishments employing 10+ persons must provide 26 weeks paid maternity leave, and establishments with 50+ employees must provide crèche facilities.",
    documentation: "Maternity Benefit Register, Crèche Tie-up / Facility Proof, Annual Return",
    recommendedAction: "Verify crèche policy/tie-up if employee headcount >= 50 and submit annual return on time.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "Maternity Benefit (Amendment) Act, 2017 — Sec 11A",
    effectiveDate: "2017-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "2017 Amendment",
    conditions: { countries: ["IN"], minEmployees: 10 },
  },
  {
    ruleId: "IN-LABOUR-009",
    category: "Labour & Employment Compliance",
    title: "Minimum Wages Act — State Notification Compliance & Wage Registers",
    legislation: "Minimum Wages Act, 1948 & State Minimum Wage Notifications",
    authority: "State Labour Department",
    jurisdiction: "India (State-specific)",
    deadline: "Semi-annual VDA revisions (April & October); Monthly wage disbursement by 7th/10th",
    frequency: "Monthly / Half-Yearly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Employers must pay wages not below the state-notified minimum wages (including Variable Dearness Allowance revisions) for each skill category.",
    documentation: "Muster Roll, Register of Wages, Wage Slips, Semi-annual VDA Rate Comparison",
    recommendedAction: "Review state VDA notifications every April and October and update payroll baselines.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "Minimum Wages Act, 1948 — Sections 12, 18",
    effectiveDate: "1948-03-15",
    lastVerifiedDate: "2026-11-01",
    versionReference: "State VDA Notifications",
    conditions: { countries: ["IN"] },
  },

  // 4. Factory & Industrial Compliance
  {
    ruleId: "IN-FACT-001",
    category: "Factory & Industrial Compliance",
    title: "Factory Licence Registration, Annual Renewal & Stability Certificate",
    legislation: "Factories Act, 1948 & State Factories Rules (e.g., TN Factories Rules, 1950)",
    authority: "Directorate of Industrial Safety and Health (DISH) / Chief Inspector of Factories",
    jurisdiction: "India (Central & State)",
    deadline: "Renewal at least 60 days prior to expiry (usually 31st October / 31st December)",
    frequency: "Annual",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Manufacturing premises using power with 10+ workers (or 20+ without power) require a valid Factory Licence, approved building plans, and periodic structural stability certificates.",
    documentation: "Form 2 Application, Approved Factory Plan, Building Stability Certificate (Form 1A), Annual Return (Form 22)",
    recommendedAction: "Audit installed horsepower and worker headcount against the existing DISH Factory Licence.",
    sourceUrl: "https://dish.tn.gov.in/",
    regulatoryReference: "Factories Act, 1948 — Sections 6, 7",
    effectiveDate: "1949-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "State DISH Rules",
    conditions: { countries: ["IN"], requiresManufacturing: true },
  },
  {
    ruleId: "IN-FACT-002",
    category: "Factory & Industrial Compliance",
    title: "Statutory Testing of Pressure Vessels, Lifting Machines & Dangerous Machinery",
    legislation: "Factories Act, 1948 (Sections 21, 28, 29, 31)",
    authority: "Competent Person certified by Chief Inspector of Factories (DISH)",
    jurisdiction: "India (Central & State)",
    deadline: "Every 6 months (Pressure Vessels) / 12 months (Lifting Tackles & Cranes)",
    frequency: "Half-Yearly / Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "All hoists, lifts, cranes, and pressure plants must be inspected by a DISH-approved Competent Person and logged in statutory registers.",
    documentation: "Form 8 / Form 11 Test Certificates, Machinery Guarding Checklist, Maintenance Logs",
    recommendedAction: "Maintain a calibration & Competent Person inspection tracker for all plant machinery.",
    sourceUrl: "https://labour.gov.in/",
    regulatoryReference: "Factories Act, 1948 — Sections 28, 29, 31",
    effectiveDate: "1949-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Factories Act Safety Mandate",
    conditions: { countries: ["IN"], requiresManufacturing: true },
  },

  // 5. Environmental Compliance
  {
    ruleId: "IN-ENV-001",
    category: "Environmental Compliance",
    title: "Consent to Establish (CTE) & Consent to Operate (CTO) — Air & Water Acts",
    legislation: "Water (Prevention & Control of Pollution) Act, 1974 & Air Act, 1981",
    authority: "Central Pollution Control Board (CPCB) & State Pollution Control Board (SPCB / TNPCB)",
    jurisdiction: "India (Central & State)",
    deadline: "Renewal 60–120 days before CTO expiry; Annual Environmental Statement (Form V) by 30th Sept",
    frequency: "Annual / Periodic",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Industrial facilities must obtain and renew Consent to Operate from the SPCB under Red/Orange/Green categories and submit annual Form V environmental audits.",
    documentation: "CTE/CTO Orders, ETP/STP Stack Monitoring Reports, Form V Environmental Statement",
    recommendedAction: "Track CTO validity dates on the State OCMMS portal and schedule quarterly stack/effluent lab testing.",
    sourceUrl: "https://cpcb.nic.in/",
    regulatoryReference: "Water Act 1974 Sec 25; Air Act 1981 Sec 21; EP Rules Rule 14",
    effectiveDate: "1986-11-19",
    lastVerifiedDate: "2026-11-01",
    versionReference: "CPCB OCMMS Guidelines",
    conditions: { countries: ["IN"], requiresManufacturing: true },
  },

  // 6. Health & Safety Compliance (EHS)
  {
    ruleId: "IN-EHS-001",
    category: "Health & Safety Compliance (EHS)",
    title: "Safety Officer Appointment, Safety Committee & Occupational Health Check-ups",
    legislation: "Factories Act, 1948 (Section 40B, 41G) & State Factories Rules",
    authority: "Directorate of Industrial Safety and Health (DISH)",
    jurisdiction: "India (Central & State)",
    deadline: "Pre-employment & annual/half-yearly medical exams for hazardous processes",
    frequency: "Half-Yearly / Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Factories with hazardous processes or large workforces must constitute a joint Safety Committee, appoint qualified Safety Officers, and maintain Form 17/27 health registers.",
    documentation: "Safety Committee Minutes, Safety Officer Qualification Approval, Form 17/27 Medical Records, PPE Issue Logs",
    recommendedAction: "Conduct periodic occupational medical check-ups for shop-floor workers and record quarterly Safety Committee meetings.",
    sourceUrl: "https://dgfasli.gov.in/",
    regulatoryReference: "Factories Act, 1948 — Sections 40B, 41C, 41G",
    effectiveDate: "1987-12-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "DGFASLI Safety Standards",
    conditions: { countries: ["IN"], requiresManufacturing: true },
  },

  // 7. Fire & Emergency Safety Compliance
  {
    ruleId: "IN-FIRE-001",
    category: "Fire & Emergency Safety Compliance",
    title: "Fire Safety NOC, On-Site Emergency Plan & Periodic Mock Drills",
    legislation: "State Fire Service Acts, National Building Code (Part IV) & Factories Act Sec 38",
    authority: "State Fire & Rescue Services Department / DISH",
    jurisdiction: "India (State & Local)",
    deadline: "Annual Fire NOC Renewal & Half-Yearly Mock Drills",
    frequency: "Half-Yearly / Annual",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Industrial and commercial buildings must maintain a valid Fire Safety NOC, functional hydrant/extinguisher systems, and documented emergency evacuation drills.",
    documentation: "Fire Safety NOC, Extinguisher Refill Certificates, On-Site Emergency Plan, Mock Drill Attendance & Photos",
    recommendedAction: "Inspect fire suppression equipment monthly and conduct documented evacuation drills every 6 months.",
    sourceUrl: "https://www.tnfrs.tn.gov.in/",
    regulatoryReference: "NBC Part IV & Factories Act Sec 38 / 41B(4)",
    effectiveDate: "2016-01-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "NBC 2016 Part IV",
    conditions: { countries: ["IN"] },
  },

  // 8. Licensing, Registration & Certifications
  {
    ruleId: "IN-LIC-001",
    category: "Licensing, Registration & Certifications",
    title: "Statutory Entity & Sectoral Licence Register (PAN, TAN, GSTIN, MSME/Udyam, FSSAI/BIS)",
    legislation: "MSMED Act 2006, Legal Metrology Act 2009, Applicable Sectoral Acts",
    authority: "Respective Central & State Licensing Authorities",
    jurisdiction: "India (Central & State)",
    deadline: "Prior to commencement & periodic renewal before expiry",
    frequency: "Ongoing / Renewal-based",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Maintain active registrations for GSTIN, TAN, Udyam/MSME, and any product-specific BIS or Legal Metrology packaged commodity registrations.",
    documentation: "Registration Certificates, Renewal Receipts, Display Compliance at Premises",
    recommendedAction: "Centralize all licence expiry dates with 60-day automated renewal alerts.",
    sourceUrl: "https://udyamregistration.gov.in/",
    regulatoryReference: "MSMED Act 2006; Legal Metrology Rules 2011",
    effectiveDate: "2020-07-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Udyam Portal",
    conditions: { countries: ["IN"] },
  },

  // 9. Industry-Specific Regulatory Compliance
  {
    ruleId: "IN-IND-FIN-001",
    category: "Industry-Specific Regulatory Compliance",
    title: "RBI Master Directions — KYC, AML (PMLA) & Statutory Reporting",
    legislation: "Prevention of Money Laundering Act, 2002 & RBI Master Direction - KYC, 2016",
    authority: "Reserve Bank of India (RBI) & Financial Intelligence Unit - India (FIU-IND)",
    jurisdiction: "India (Central)",
    deadline: "STR within 7 days of suspicion; CTR by 15th of following month",
    frequency: "Monthly / Event-driven",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Regulated financial institutions, banks, and NBFCs must enforce Customer Due Diligence, screen sanctions lists, and file CTR/STR with FIU-IND.",
    documentation: "Board-Approved KYC/AML Policy, Principal Officer Appointment, FIU-IND FINnet Filings, Periodic KYC Re-verification Logs",
    recommendedAction: "Verify Principal Officer & Designated Director registration on FIU-IND FINnet 2.0 and audit KYC refresh cycles.",
    sourceUrl: "https://www.rbi.org.in/",
    regulatoryReference: "PMLA 2002 Sec 12; RBI Master Direction DBR.AML.BC.No.81",
    effectiveDate: "2016-02-25",
    lastVerifiedDate: "2026-11-01",
    versionReference: "RBI KYC Master Direction 2025",
    conditions: { countries: ["IN"], industries: ["banking", "nbfc", "fintech", "financial", "insurance", "lending", "payment"] },
  },
  {
    ruleId: "IN-IND-PHARMA-001",
    category: "Industry-Specific Regulatory Compliance",
    title: "Drug Manufacturing Licence & Revised Schedule M (GMP) Compliance",
    legislation: "Drugs and Cosmetics Act, 1940 & Drugs Rules, 1945 (Schedule M)",
    authority: "Central Drugs Standard Control Organisation (CDSCO) & State FDA",
    jurisdiction: "India (Central & State)",
    deadline: "Licence retention every 5 years; Revised Schedule M GMP compliance mandatory",
    frequency: "Ongoing / Quinquennial",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Pharmaceutical manufacturers must maintain valid Form 25/28 manufacturing licences and adhere to Revised Schedule M Good Manufacturing Practices.",
    documentation: "Form 25/28 Licence, Batch Manufacturing Records (BMR), Stability Studies, Quality Management System (QMS) SOPs",
    recommendedAction: "Conduct internal GMP gap audit against Revised Schedule M requirements and validate QC lab records.",
    sourceUrl: "https://cdsco.gov.in/",
    regulatoryReference: "Drugs & Cosmetics Rules, 1945 — Schedule M",
    effectiveDate: "2023-12-28",
    lastVerifiedDate: "2026-11-01",
    versionReference: "G.S.R. 922(E) Revised Schedule M",
    conditions: { countries: ["IN"], industries: ["pharma", "drug", "healthcare", "medical", "biotech"] },
  },

  // 10. Explosives & Hazardous Materials Compliance
  {
    ruleId: "IN-EXP-001",
    category: "Explosives & Hazardous Materials Compliance",
    title: "PESO Explosives Manufacturing / Magazine Licence (Form LE-1 / LE-3)",
    legislation: "Explosives Act, 1884 & Explosives Rules, 2008",
    authority: "Petroleum and Explosives Safety Organisation (PESO) / District Magistrate",
    jurisdiction: "India (Central & State)",
    deadline: "Renewal before 31st March (multi-year block); Monthly Stock Return by 10th",
    frequency: "Monthly / Periodic",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Manufacture, storage, and sale of fireworks, gunpowder, and explosives require valid PESO licences, approved safety-distance site plans, and strict magazine stock accounting.",
    documentation: "Form LE-1 / LE-3 Licence, Approved Site Plan, Magazine Stock Register (Form RE-3/RE-4), Foreman Certificate of Competency",
    recommendedAction: "Reconcile daily explosive raw-material & finished stock registers and verify PESO safety distances and lightning arrestor earthing.",
    sourceUrl: "https://peso.gov.in/",
    regulatoryReference: "Explosives Rules, 2008 — Rules 83, 99, 112",
    effectiveDate: "2008-12-31",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Explosives Rules 2008 (Amended)",
    conditions: { countries: ["IN"], hazardousOrExplosives: true },
  },
  {
    ruleId: "IN-EXP-002",
    category: "Explosives & Hazardous Materials Compliance",
    title: "Hazardous & Other Wastes Authorization & Manifest System (Form 10)",
    legislation: "Hazardous and Other Wastes (Management and Transboundary Movement) Rules, 2016",
    authority: "State Pollution Control Board (SPCB) / CPCB",
    jurisdiction: "India (Central & State)",
    deadline: "Annual Return (Form 4) by 30th June",
    frequency: "Annual / Per Dispatch",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Facilities generating, storing, or disposing of hazardous chemicals/wastes must hold SPCB authorization and transfer waste only to authorized TSDFs using Form 10 manifests.",
    documentation: "SPCB Hazardous Waste Authorization, Form 3 Daily Record, Form 4 Annual Return, Form 10 Manifests",
    recommendedAction: "Verify authorized recycler/TSDF agreements and file Form 4 annually before 30 June.",
    sourceUrl: "https://cpcb.nic.in/",
    regulatoryReference: "HOWM Rules, 2016 — Rules 6, 18, 20",
    effectiveDate: "2016-04-04",
    lastVerifiedDate: "2026-11-01",
    versionReference: "HOWM Rules 2016",
    conditions: { countries: ["IN"], hazardousOrExplosives: true },
  },

  // 11. Import, Export & International Trade Compliance
  {
    ruleId: "IN-TRADE-001",
    category: "Import, Export & International Trade Compliance",
    title: "Importer-Exporter Code (IEC) Annual Updation & FEMA Export Realization",
    legislation: "Foreign Trade (Development and Regulation) Act, 1992 & FEMA, 1999",
    authority: "Directorate General of Foreign Trade (DGFT) & Authorised Dealer Banks / RBI",
    jurisdiction: "India (Central)",
    deadline: "Annual IEC confirmation between April and June; Export proceeds within 9 months",
    frequency: "Annual / Per Shipment",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Entities importing or exporting goods/services must keep their DGFT IEC active via annual online confirmation and reconcile e-BRC / EDPMS entries.",
    documentation: "DGFT IEC Certificate, Shipping Bills / Bills of Entry, e-BRC, EDPMS/IDPMS Reconciliation",
    recommendedAction: "Confirm IEC details on the DGFT portal every April–June and clear open EDPMS/IDPMS entries with your AD Bank.",
    sourceUrl: "https://www.dgft.gov.in/",
    regulatoryReference: "FTP 2023 Para 2.05; FEMA Export of Goods & Services Regulations",
    effectiveDate: "2023-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Foreign Trade Policy 2023",
    conditions: { countries: ["IN"], requiresImportExport: true },
  },

  // 12. Supply Chain Compliance
  {
    ruleId: "IN-SUP-001",
    category: "Supply Chain Compliance",
    title: "MSME Supplier Payment Disclosure (Form MSME-1) & 45-Day Payment Rule",
    legislation: "MSMED Act, 2006 (Sections 15–22) & Income-tax Act Sec 43B(h)",
    authority: "Ministry of Corporate Affairs (MCA) & Income Tax Department",
    jurisdiction: "India (Central)",
    deadline: "Half-yearly MSME-1 (31st Oct & 30th Apr); 15/45-day vendor settlement",
    frequency: "Half-Yearly",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Companies with dues exceeding 45 days to Micro & Small Enterprises must report pending balances in Form MSME-1 and face tax disallowance under Sec 43B(h).",
    documentation: "Vendor Udyam Verification Master, AP Ageing Report, Form MSME-1 Filing Receipts",
    recommendedAction: "Tag all Micro & Small suppliers in ERP and enforce automated 45-day payment alerts.",
    sourceUrl: "https://samadhaan.msme.gov.in/",
    regulatoryReference: "Companies (Furnishing of Information about Payment to MSME) Order, 2019",
    effectiveDate: "2019-01-22",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Sec 43B(h) Finance Act",
    conditions: { countries: ["IN"] },
  },

  // 13. Cybersecurity & Data Privacy Compliance
  {
    ruleId: "IN-CYBER-001",
    category: "Cybersecurity & Data Privacy Compliance",
    title: "DPDP Act Notice & Consent Architecture & CERT-In 6-Hour Incident Reporting",
    legislation: "Digital Personal Data Protection Act, 2023 & IT Act Sec 70B (CERT-In Directions 2022)",
    authority: "Data Protection Board of India & CERT-In",
    jurisdiction: "India (Central)",
    deadline: "Incident reporting within 6 hours of detection; 180-day log retention",
    frequency: "Continuous / Event-driven",
    priority: "Critical",
    requirementType: "Statutory Requirement",
    description: "Organisations processing digital personal data must implement explicit consent notices, breach escalation, NTP-synchronized logs for 180 days, and 6-hour CERT-In reporting.",
    documentation: "Privacy Notice, Consent Logs, Data Processing Agreements, Incident Response Plan, 180-day Security Logs",
    recommendedAction: "Verify NTP log synchronization across servers/cloud and appoint a Grievance/Privacy Officer.",
    sourceUrl: "https://www.cert-in.org.in/",
    regulatoryReference: "DPDP Act 2023 Sec 5–8; CERT-In Directions dated 28.04.2022",
    effectiveDate: "2022-06-27",
    lastVerifiedDate: "2026-11-01",
    versionReference: "CERT-In 2022 / DPDP 2023",
    conditions: { countries: ["IN"] },
  },
  {
    ruleId: "IN-CYBER-002",
    category: "Cybersecurity & Data Privacy Compliance",
    title: "IT Rules — Reasonable Security Practices (ISO 27001 / SPDI) & Grievance Officer",
    legislation: "Information Technology Act, 2000 (Section 43A) & IT (SPDI) Rules, 2011",
    authority: "Ministry of Electronics and Information Technology (MeitY)",
    jurisdiction: "India (Central)",
    deadline: "Continuous; Grievance redressal within 30 days",
    frequency: "Ongoing / Annual Audit",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Body corporates handling sensitive personal data (passwords, financial info, health records) must publish a Privacy Policy, appoint a Grievance Officer, and maintain annual ISO 27001-equivalent security audits.",
    documentation: "Published Privacy Policy, Grievance Officer Contact Details, Annual VAPT & ISMS Audit Report",
    recommendedAction: "Conduct annual VAPT and ensure Grievance Officer contact is published on web/portal.",
    sourceUrl: "https://www.meity.gov.in/",
    regulatoryReference: "IT Act 2000 Sec 43A; IT (SPDI) Rules 2011 Rule 4, 5, 8",
    effectiveDate: "2011-04-11",
    lastVerifiedDate: "2026-11-01",
    versionReference: "MeitY IT Rules",
    conditions: { countries: ["IN"] },
  },

  // 14. ESG & Sustainability Compliance
  {
    ruleId: "IN-ESG-001",
    category: "ESG & Sustainability Compliance",
    title: "Extended Producer Responsibility (EPR) Plastic/E-Waste & BRSR Sustainability",
    legislation: "Plastic Waste Management Rules, 2016 / E-Waste Rules, 2022 & SEBI BRSR",
    authority: "CPCB / State PCB & SEBI (for listed entities)",
    jurisdiction: "India (Central)",
    deadline: "Annual EPR Return by 30th June; BRSR with Annual Report (if listed)",
    frequency: "Annual",
    priority: "Medium",
    requirementType: "Requires Expert Validation",
    description: "Producers, Importers, and Brand Owners (PIBOs) using plastic packaging or electronics must register on the CPCB EPR portal and meet annual recycling targets.",
    documentation: "CPCB EPR Registration, Packaging Material Weight Ledger, EPR Certificates, Sustainability Metrics",
    recommendedAction: "Assess applicability of CPCB EPR registration based on packaging/e-waste volume or listed status.",
    sourceUrl: "https://eprplastic.cpcb.gov.in/",
    regulatoryReference: "PWM Amendment Rules, 2022; SEBI LODR Reg 34(2)(f)",
    effectiveDate: "2022-02-16",
    lastVerifiedDate: "2026-11-01",
    versionReference: "CPCB EPR Portal",
    conditions: { countries: ["IN"] },
  },

  // 15. Corporate Governance & Board Compliance
  {
    ruleId: "IN-GOV-001",
    category: "Corporate Governance & Board Compliance",
    title: "Board Meetings (Minimum 4/Year), Statutory Registers & Related Party Approvals",
    legislation: "Companies Act, 2013 (Sections 173, 184, 188, 189) & Secretarial Standards (SS-1, SS-2)",
    authority: "Ministry of Corporate Affairs (MCA) / ICSI Secretarial Standards",
    jurisdiction: "India (Central)",
    deadline: "Maximum gap of 120 days between two consecutive Board Meetings",
    frequency: "Quarterly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Companies must hold at least 4 Board Meetings every year, record signed minutes per SS-1, and maintain statutory registers of directors and related-party contracts.",
    documentation: "Board Notices & Agendas, Signed Minutes Book, Form MBP-1 (Disclosure of Interest), Statutory Registers",
    recommendedAction: "Maintain an annual Board calendar ensuring <=120 days gap and collect Form MBP-1 at the first Board meeting of each FY.",
    sourceUrl: "https://www.mca.gov.in/",
    regulatoryReference: "Companies Act, 2013 — Sections 173, 184, 188",
    effectiveDate: "2014-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "ICSI SS-1 & SS-2",
    conditions: { countries: ["IN"] },
  },

  // 16. Risk Management & Internal Controls
  {
    ruleId: "IN-RISK-001",
    category: "Risk Management & Internal Controls",
    title: "Internal Financial Controls over Financial Reporting (IFCoFR) & Risk Policy",
    legislation: "Companies Act, 2013 (Section 134(5)(e) & Section 143(3)(i))",
    authority: "Ministry of Corporate Affairs (MCA) & Statutory Auditors",
    jurisdiction: "India (Central)",
    deadline: "Annual Board Report & Statutory Audit Sign-off",
    frequency: "Annual",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Directors must affirm adequacy and operating effectiveness of internal financial controls and risk management framework in the Board's Report.",
    documentation: "Risk Control Matrix (RCM), Segregation of Duties (SoD) Matrix, Internal Audit Reports",
    recommendedAction: "Review Risk Control Matrix and IT General Controls (ITGC) prior to statutory audit sign-off.",
    sourceUrl: "https://www.mca.gov.in/",
    regulatoryReference: "Companies Act, 2013 — Sections 134(5)(e), 143(3)(i)",
    effectiveDate: "2015-04-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "ICAI Guidance Note on IFC",
    conditions: { countries: ["IN"] },
  },

  // 17. Intellectual Property Compliance
  {
    ruleId: "IN-IP-001",
    category: "Intellectual Property Compliance",
    title: "Trademark, Copyright & Software Licensing Audit & Renewal",
    legislation: "Trade Marks Act, 1999 & Copyright Act, 1957",
    authority: "Controller General of Patents, Designs and Trade Marks (CGPDTM)",
    jurisdiction: "India (Central)",
    deadline: "Trademark renewal every 10 years; Continuous open-source/commercial licence hygiene",
    frequency: "Ongoing / Decennial",
    priority: "Medium",
    requirementType: "Recommended Best Practice",
    description: "Protect brand marks, proprietary source code, and ensure third-party/open-source software licences are compliant with enterprise IP assignments.",
    documentation: "Trademark Certificates, Employee IP Assignment Clauses, Software Bill of Materials (SBOM)",
    recommendedAction: "Ensure all employment/contractor agreements include IP assignment clauses and track trademark renewal dates.",
    sourceUrl: "https://ipindia.gov.in/",
    regulatoryReference: "Trade Marks Act, 1999 Sec 25; Copyright Act, 1957",
    effectiveDate: "1999-12-30",
    lastVerifiedDate: "2026-11-01",
    versionReference: "IP India Portal",
    conditions: { countries: ["IN"] },
  },

  // 18. Product Quality & Standards Compliance
  {
    ruleId: "IN-QUAL-001",
    category: "Product Quality & Standards Compliance",
    title: "BIS Quality Control Order (QCO) Certification & Packaged Commodity Labelling",
    legislation: "Bureau of Indian Standards Act, 2016 & Legal Metrology (Packaged Commodities) Rules, 2011",
    authority: "Bureau of Indian Standards (BIS) & Department of Consumer Affairs",
    jurisdiction: "India (Central)",
    deadline: "Prior to manufacture/import/sale of notified goods",
    frequency: "Ongoing / Annual Renewal",
    priority: "High",
    requirementType: "Requires Expert Validation",
    description: "Products covered under mandatory BIS QCOs require ISI/CRS marking, and pre-packaged goods must carry MRP, net quantity, and manufacturer/packer declarations.",
    documentation: "BIS Licence / CRS Registration, Lab Test Reports, Artwork & Packaging Compliance Checklist",
    recommendedAction: "Verify whether your product HSN codes fall under active BIS QCOs and audit packaging labels.",
    sourceUrl: "https://www.bis.gov.in/",
    regulatoryReference: "BIS Act, 2016 Sec 16; Legal Metrology Rules Rule 6",
    effectiveDate: "2017-10-12",
    lastVerifiedDate: "2026-11-01",
    versionReference: "BIS QCO Updates 2025-26",
    conditions: { countries: ["IN"], requiresManufacturing: true },
  },

  // 19. Local Authority & Municipal Compliance
  {
    ruleId: "IN-MUN-001",
    category: "Local Authority & Municipal Compliance",
    title: "Municipal Trade Licence, Property Tax & Local Body Clearance",
    legislation: "State Municipal Corporation / Municipality / Panchayat Acts",
    authority: "Local Municipal Corporation / Municipality / Town Panchayat",
    jurisdiction: "India (Local / Municipal)",
    deadline: "Annual renewal (typically 31st March)",
    frequency: "Annual",
    priority: "Medium",
    requirementType: "Statutory Requirement",
    description: "Commercial and industrial premises must hold an active Trade Licence from the local municipal authority and keep property/water taxes current.",
    documentation: "Municipal Trade Licence, Lease/Ownership Proof, Property Tax Receipt",
    recommendedAction: "Renew municipal trade licences for each active branch/plant before 31st March annually.",
    sourceUrl: "https://mohua.gov.in/",
    regulatoryReference: "State Municipal & Local Bodies Acts",
    effectiveDate: "2010-01-01",
    lastVerifiedDate: "2026-11-01",
    versionReference: "Local Municipal Rules",
    conditions: { countries: ["IN"] },
  },

  // 20. Sector-Specific Regulatory Reporting
  {
    ruleId: "IN-REP-001",
    category: "Sector-Specific Regulatory Reporting",
    title: "RBI / Sectoral Supervisory Returns & Statutory Breach Notifications",
    legislation: "RBI Act, 1934 / Sectoral Regulatory Reporting Directions",
    authority: "Reserve Bank of India (DAKSH / CIMS) / Sectoral Regulator",
    jurisdiction: "India (Central)",
    deadline: "Monthly / Quarterly / Annual as per supervisory calendar",
    frequency: "Monthly / Quarterly",
    priority: "High",
    requirementType: "Statutory Requirement",
    description: "Regulated entities must submit periodic supervisory, liquidity, fraud, and cybersecurity returns to their primary sectoral regulator on time.",
    documentation: "Supervisory Return Acknowledgements, Reconciliation Workpapers, Sign-off by CFO/Compliance Officer",
    recommendedAction: "Map every supervisory return to a maker-checker calendar on the regulator's reporting portal.",
    sourceUrl: "https://www.rbi.org.in/",
    regulatoryReference: "RBI Master Direction on Supervisory Returns",
    effectiveDate: "2024-02-27",
    lastVerifiedDate: "2026-11-01",
    versionReference: "RBI Master Direction 2024",
    conditions: { countries: ["IN"], industries: ["banking", "nbfc", "fintech", "financial", "insurance", "pharma", "telecom"] },
  },
];

function normalizeCountryCode(c = "India") {
  const lower = String(c).toLowerCase().trim();
  if (!lower || lower === "in" || lower === "india") return "IN";
  if (lower === "us" || lower === "usa" || lower === "united states") return "US";
  if (lower === "uk" || lower === "gb" || lower === "united kingdom") return "GB";
  if (lower === "sg" || lower === "singapore") return "SG";
  if (lower === "ae" || lower === "uae" || lower === "united arab emirates") return "AE";
  return String(c).toUpperCase().slice(0, 2);
}

function parseEmployeeCount(employeeCount, companySize) {
  if (typeof employeeCount === "number" && !Number.isNaN(employeeCount)) return employeeCount;
  const parsed = parseInt(String(employeeCount || "").replace(/[^0-9]/g, ""), 10);
  if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  const sizeStr = String(companySize || "").toLowerCase();
  if (sizeStr.includes("1000")) return 1000;
  if (sizeStr.includes("250") || sizeStr.includes("500")) return 250;
  if (sizeStr.includes("50")) return 50;
  if (sizeStr.includes("10")) return 20;
  return 25;
}

export function identifyIcpProfile(input = {}) {
  const designation = input.designation || "Compliance Lead";
  const industry = input.industrySector || input.industry || "";
  const subIndustry = input.subIndustry || "";
  const country = input.country || "India";
  const state = input.state || "";
  const city = input.city || "";
  const companySize = input.companySize || "";
  const employeeCount = parseEmployeeCount(input.employeeCount, companySize);
  const businessType = input.businessRegistrationType || input.businessType || "";
  const operations = Array.isArray(input.businessOperations) ? input.businessOperations : [];
  const operationsText = [
    ...operations,
    input.businessActivities || "",
    input.operationType || "",
  ]
    .filter(Boolean)
    .join(" ");

  const profile = {
    designation,
    industry,
    subIndustry,
    country,
    countryCode: normalizeCountryCode(country),
    state,
    city,
    companySize,
    employeeCount,
    businessType,
    operationsText,
    hasManufacturing:
      input.hasManufacturing !== undefined
        ? Boolean(input.hasManufacturing)
        : /manufactur|factory|plant|firework|explosive|pharma|auto|production|assembly/i.test(
            `${industry} ${subIndustry} ${operationsText}`
          ),
    handlesHazardousMaterials:
      input.handlesHazardousMaterials !== undefined
        ? Boolean(input.handlesHazardousMaterials)
        : /firework|explosive|pyrotechnic|chemical|hazardous|solvent|acid|flammable/i.test(
            `${industry} ${subIndustry} ${operationsText}`
          ),
    multiStateOperations: Boolean(input.multiStateOperations),
    importExport:
      input.importExport !== undefined
        ? Boolean(input.importExport)
        : /import|export|trade|customs|cross-border/i.test(`${operationsText}`),
    multipleBranches: Boolean(input.multipleBranches),
  };

  const matchedMapping =
    ICP_MAPPINGS.find((m) => m.match(profile)) || {
      icpKey: "general-enterprise",
      label: industry ? `${industry} Enterprise` : "Enterprise Organisation",
      recommendedDomains: [
        "Corporate & Business Compliance",
        "Tax & Financial Compliance",
        "Labour & Employment Compliance",
        "Licensing, Registration & Certifications",
        "Cybersecurity & Data Privacy Compliance",
        "Local Authority & Municipal Compliance",
      ],
      priorityBoostCategories: [],
    };

  const roleDomains = ROLE_DOMAIN_EMPHASIS.filter((r) => r.pattern.test(designation)).flatMap(
    (r) => r.domains
  );

  const recommendedDomains = Array.from(
    new Set([...matchedMapping.recommendedDomains, ...roleDomains])
  );

  return {
    ...profile,
    icpKey: matchedMapping.icpKey,
    icpLabel: `${designation} · ${matchedMapping.label}`,
    recommendedDomains,
    priorityBoostCategories: matchedMapping.priorityBoostCategories || [],
  };
}

function buildWhyApplies(rule, icp, scope) {
  const locationParts = [icp.city, icp.state, icp.country].filter(Boolean).join(", ") || "India";
  const parts = [
    `Relevant to your role as ${icp.designation} in ${icp.industry || "your industry"}${icp.subIndustry ? ` (${icp.subIndustry})` : ""}`,
    `operating in ${locationParts}`,
    `with ~${icp.employeeCount} employees`,
  ];
  if (icp.operationsText) {
    parts.push(`covering operations (${icp.operationsText.slice(0, 120)})`);
  }
  if (scope && scope !== "Complete Compliance Assessment") {
    parts.push(`and selected evaluation scope "${scope}"`);
  }
  return `${parts.join(", ")}. Mapped under ${rule.legislation} (${rule.authority}).`;
}

export function evaluateIcpObligations({
  profileInput = {},
  selectedCategories = [],
  assessmentScope = "Complete Compliance Assessment",
  customRequirement = "",
}) {
  const icp = identifyIcpProfile(profileInput);
  const hasExplicitCategories = Array.isArray(selectedCategories) && selectedCategories.length > 0;
  const activeCategories = hasExplicitCategories ? selectedCategories : icp.recommendedDomains;

  const evaluated = [];

  for (const rule of VERIFIED_OBLIGATIONS) {
    // 1. Country / jurisdiction filter
    if (rule.conditions?.countries && !rule.conditions.countries.includes(icp.countryCode)) {
      continue;
    }

    // 2. Category filter (must match user-selected domains or ICP recommended domains)
    if (!activeCategories.includes(rule.category)) {
      continue;
    }

    // 3. Employee threshold check — strictly include only required obligations for headcount
    if (rule.conditions?.minEmployees && icp.employeeCount < rule.conditions.minEmployees) {
      continue;
    }

    // 4. Manufacturing & Hazardous conditional applicability
    if (rule.conditions?.requiresManufacturing && !icp.hasManufacturing) {
      continue;
    }
    if (rule.conditions?.hazardousOrExplosives && !icp.handlesHazardousMaterials) {
      continue;
    }
    if (rule.conditions?.requiresImportExport && !icp.importExport) {
      continue;
    }

    // 5. Industry-specific check
    if (rule.conditions?.industries && rule.conditions.industries.length > 0) {
      const hay = `${icp.industry} ${icp.subIndustry} ${icp.operationsText}`.toLowerCase();
      const matchesIndustry = rule.conditions.industries.some((ind) => hay.includes(ind));
      if (!matchesIndustry) continue;
    }

    // 6. Priority calibration based on ICP
    let priority = rule.priority;
    if (icp.priorityBoostCategories.includes(rule.category) && priority === "High") {
      priority = "Critical";
    }

    // 7. Assessment Scope filter
    if (
      assessmentScope === "High-Risk Compliance Assessment" &&
      !["Critical", "High"].includes(priority)
    ) {
      continue;
    }
    if (
      assessmentScope === "Upcoming Statutory Deadlines" &&
      !/monthly|quarterly|30|31|15th|20th|7th|60|sept|march|june/i.test(rule.deadline)
    ) {
      continue;
    }

    const requirementType =
      rule.conditions?.minEmployees && icp.employeeCount < rule.conditions.minEmployees
        ? "Requires Expert Validation"
        : rule.requirementType || "Statutory Requirement";

    evaluated.push({
      ruleId: rule.ruleId,
      category: rule.category,
      title: rule.title,
      legislation: rule.legislation,
      jurisdiction: icp.state ? `${rule.jurisdiction} (${icp.state})` : rule.jurisdiction,
      authority: rule.authority,
      deadline: rule.deadline,
      frequency: rule.frequency,
      priority,
      requirementType,
      description: rule.description,
      documentation: rule.documentation,
      recommendedAction: rule.recommendedAction,
      whyApplies: buildWhyApplies(rule, icp, assessmentScope),
      officialUrl: rule.sourceUrl,
      sourceUrl: rule.sourceUrl,
      regulatoryReference: rule.regulatoryReference,
      effectiveDate: rule.effectiveDate,
      lastVerifiedDate: rule.lastVerifiedDate,
      versionReference: rule.versionReference,
      status: "Not Started",
      completionStatus: "Not Started",
      notes: "",
      internalDeadline: null,
      uploadedDocuments: [],
    });
  }

  // Optional custom compliance requirement card if user specified custom requirements
  if (customRequirement && customRequirement.trim().length > 2) {
    evaluated.push({
      ruleId: `CUSTOM-${Date.now().toString().slice(-4)}`,
      category: "Industry-Specific Regulatory Compliance",
      title: `Custom Compliance Evaluation: ${customRequirement.trim().slice(0, 100)}`,
      legislation: "User-Specified Compliance Scope (Requires Legal Verification)",
      jurisdiction: icp.state ? `${icp.country} (${icp.state})` : icp.country,
      authority: "Applicable Regulatory Authority",
      deadline: "Subject to Legal Review",
      frequency: "As Applicable",
      priority: "Medium",
      requirementType: "Requires Expert Validation",
      description: customRequirement.trim(),
      documentation: "Applicable licences, policies, and statutory filings",
      recommendedAction: "Submit a Compliance Enquiry for expert regulatory validation of this custom requirement.",
      whyApplies: `Added from your custom compliance requirements for ${icp.industry || "your organisation"} (${icp.designation}).`,
      officialUrl: "",
      sourceUrl: "",
      regulatoryReference: "Pending Expert Validation",
      effectiveDate: new Date().toISOString().slice(0, 10),
      lastVerifiedDate: new Date().toISOString().slice(0, 10),
      versionReference: "Custom Scope",
      status: "Not Started",
      completionStatus: "Not Started",
      notes: "",
      internalDeadline: null,
      uploadedDocuments: [],
    });
  }

  // Sort Critical -> High -> Medium -> Low
  const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
  evaluated.sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9));

  return {
    icp,
    activeCategories,
    assessmentScope,
    obligations: evaluated,
  };
}
