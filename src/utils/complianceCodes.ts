// src/utils/complianceCodes.ts
// Standardized Government / Statutory Codes & GOVENICS Compliance Codes

export interface CertificateSubType {
  label: string;
  govtCode: string;
  issuingAuthority: string;
}

export interface CertificationCategoryDef {
  id: string;
  title: string;
  shortTitle: string;
  govtCode: string;
  description: string;
  subTypes: CertificateSubType[];
}

export const CERTIFICATION_CATEGORIES: CertificationCategoryDef[] = [
  {
    id: "pan-gst-udyam",
    title: "PAN, GST and Udyam Registration",
    shortTitle: "PAN, GST & Udyam",
    govtCode: "GOV-TAX-REG",
    description: "Core tax & MSME identity registrations required for Indian enterprises",
    subTypes: [
      { label: "Company PAN Card", govtCode: "ITD-PAN-49A", issuingAuthority: "Income Tax Department (NSDL/UTIITSL)" },
      { label: "GST Registration Certificate (Form GST REG-06)", govtCode: "CBIC-GST-REG06", issuingAuthority: "Goods & Services Tax Network (CBIC)" },
      { label: "Udyam MSME Registration Certificate", govtCode: "MSME-UDYAM", issuingAuthority: "Ministry of MSME, Govt. of India" },
      { label: "TAN Allotment Letter", govtCode: "ITD-TAN-49B", issuingAuthority: "Income Tax Department" },
    ],
  },
  {
    id: "company-mca",
    title: "Company/MCA-related records",
    shortTitle: "Company / MCA Records",
    govtCode: "MCA-CORP-REC",
    description: "Ministry of Corporate Affairs incorporation, statutory registers, and ROC filings",
    subTypes: [
      { label: "Certificate of Incorporation (CIN / LLPIN)", govtCode: "MCA-COI-CIN", issuingAuthority: "Ministry of Corporate Affairs (ROC)" },
      { label: "Memorandum & Articles of Association (MOA / AOA)", govtCode: "MCA-MOA-AOA", issuingAuthority: "Ministry of Corporate Affairs" },
      { label: "Annual Return & Financial Statements (AOC-4 / MGT-7)", govtCode: "MCA-AOC4-MGT7", issuingAuthority: "Registrar of Companies (MCA)" },
      { label: "Director Appointment / Board Resolution (DIR-12 / MGT-14)", govtCode: "MCA-DIR12-MGT14", issuingAuthority: "Registrar of Companies (MCA)" },
    ],
  },
  {
    id: "fssai",
    title: "FSSAI licences and registrations",
    shortTitle: "FSSAI Licences",
    govtCode: "FSSAI-LIC-REG",
    description: "Food Safety and Standards Authority of India registrations, state & central licences",
    subTypes: [
      { label: "FSSAI Basic Registration Certificate (Form A)", govtCode: "FSSAI-REG-FORMA", issuingAuthority: "FSSAI (FoSCoS)" },
      { label: "FSSAI State Licence (Form C)", govtCode: "FSSAI-STATE-FORMC", issuingAuthority: "State Food Safety Commissionerate" },
      { label: "FSSAI Central Licence (Form C)", govtCode: "FSSAI-CENTRAL-FORMC", issuingAuthority: "Food Safety & Standards Authority of India" },
      { label: "FSSAI Annual Return (Form D1 / D2)", govtCode: "FSSAI-FORM-D1", issuingAuthority: "FSSAI (FoSCoS)" },
    ],
  },
  {
    id: "central-state-govt",
    title: "Central & State Government registrations, licences and certificates",
    shortTitle: "Central & State Licences",
    govtCode: "GOV-CS-LIC",
    description: "Labour, factory, environmental, fire safety, municipal, and trade statutory licences",
    subTypes: [
      { label: "Shops & Establishments Registration", govtCode: "STATE-SHOPS-EST", issuingAuthority: "State Labour Department" },
      { label: "Factories Act Licence & Renewal (Form 2 / Form 4)", govtCode: "LABOUR-FACTORY-LIC", issuingAuthority: "Directorate of Industrial Safety & Health" },
      { label: "EPFO & ESIC Establishment Registration", govtCode: "EPFO-ESIC-CODE", issuingAuthority: "EPFO / ESIC" },
      { label: "Professional Tax Registration (PTRC / PTEC)", govtCode: "STATE-PT-REG", issuingAuthority: "State Commercial Taxes Department" },
      { label: "SPCB / CPCB Consent to Establish & Operate (CTE / CTO)", govtCode: "SPCB-CPCB-CTO", issuingAuthority: "State / Central Pollution Control Board" },
      { label: "Fire Safety NOC", govtCode: "STATE-FIRE-NOC", issuingAuthority: "State Fire & Rescue Services" },
      { label: "PESO Explosives / Petroleum Licence", govtCode: "PESO-EXP-LIC", issuingAuthority: "Petroleum & Explosives Safety Organisation" },
      { label: "Import Export Code (IEC)", govtCode: "DGFT-IEC", issuingAuthority: "Directorate General of Foreign Trade" },
    ],
  },
  {
    id: "financial-insurance-org",
    title: "Financial, insurance and other organizational documents",
    shortTitle: "Financial & Insurance",
    govtCode: "FIN-INS-ORG",
    description: "Audited financials, tax audits, statutory insurance policies, and corporate declarations",
    subTypes: [
      { label: "Audited Financial Statements & Auditor Report", govtCode: "FIN-AUDITED-FS", issuingAuthority: "Statutory Auditor / ICAI" },
      { label: "Income Tax Return & Tax Audit Report (Form 3CD)", govtCode: "ITD-ITR-3CD", issuingAuthority: "Income Tax Department" },
      { label: "Public Liability / Fire / Industrial Insurance Policy", govtCode: "INS-STAT-POLICY", issuingAuthority: "IRDAI-Regulated Insurer" },
      { label: "Workmen Compensation / Group Health Insurance", govtCode: "INS-EMP-WC", issuingAuthority: "IRDAI-Regulated Insurer" },
    ],
  },
  {
    id: "participating-issuers",
    title: "Other documents made available by participating issuers",
    shortTitle: "Participating Issuers",
    govtCode: "ISSUER-EXT-DOC",
    description: "ISO, BIS, DigiLocker / API Setu issuer credentials, and accredited third-party certificates",
    subTypes: [
      { label: "ISO Management System Certificate (9001 / 27001 / 14001 / 45001)", govtCode: "ISO-CERT-STD", issuingAuthority: "Accredited Certification Body (NABCB/IAF)" },
      { label: "BIS / ISI Product Standard Licence", govtCode: "BIS-ISI-LIC", issuingAuthority: "Bureau of Indian Standards" },
      { label: "DigiLocker / API Setu Verified Issuer Record", govtCode: "DIGILOCKER-ISSUER", issuingAuthority: "MeitY / Participating Issuer" },
      { label: "Chamber of Commerce / Export Promotion Certificate", govtCode: "CHAMBER-RCMC", issuingAuthority: "FIEO / Chamber of Commerce" },
    ],
  },
];

/**
 * Derives a standardized Govt / Statutory Code for any compliance obligation
 * based on its ruleId, legislation, category, and title.
 */
export function getComplianceGovtCode(item: {
  govtCode?: string;
  ruleId?: string;
  legislation?: string;
  category?: string;
  title?: string;
}): string {
  if (item.govtCode) return item.govtCode;
  const text = `${item.title || ""} ${item.legislation || ""} ${item.category || ""}`.toLowerCase();

  if (text.includes("gst")) return "CBIC-GST-2017";
  if (text.includes("pan")) return "ITD-PAN-1961";
  if (text.includes("udyam") || text.includes("msme")) return "MSME-UDYAM-2006";
  if (text.includes("tds") || text.includes("income tax") || text.includes("advance tax")) return "ITD-ITA-1961";
  if (text.includes("aoc-4") || text.includes("mgt-7") || text.includes("companies act") || text.includes("mca") || text.includes("roc")) return "MCA-CA-2013";
  if (text.includes("fssai") || text.includes("food safety")) return "FSSAI-ACT-2006";
  if (text.includes("epf") || text.includes("provident fund")) return "EPFO-ACT-1952";
  if (text.includes("esic") || text.includes("state insurance")) return "ESIC-ACT-1948";
  if (text.includes("posh") || text.includes("sexual harassment")) return "MWCD-POSH-2013";
  if (text.includes("factories act") || text.includes("factory")) return "LABOUR-FA-1948";
  if (text.includes("explosive") || text.includes("peso") || text.includes("firework")) return "PESO-EXP-1884";
  if (text.includes("pollution") || text.includes("environment") || text.includes("cpcb") || text.includes("spcb") || text.includes("cto")) return "MOEF-EPA-1986";
  if (text.includes("fire") || text.includes("noc")) return "STATE-FIRE-NOC";
  if (text.includes("dpdp") || text.includes("data") || text.includes("cyber") || text.includes("cert-in")) return "MEITY-DPDP-2023";
  if (text.includes("import") || text.includes("export") || text.includes("iec") || text.includes("dgft")) return "DGFT-FTDR-1992";
  if (text.includes("bis") || text.includes("quality") || text.includes("metrology")) return "BIS-ACT-2016";
  if (text.includes("shop") || text.includes("municipal") || text.includes("trade licence")) return "STATE-MUNI-SHOPS";

  const prefix = (item.category || "GRC")
    .replace(/[^A-Za-z ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.slice(0, 3).toUpperCase())
    .join("-");
  const suffix = String(item.ruleId || "001")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(-4)
    .toUpperCase();
  return `GOV-${prefix || "CMP"}-${suffix || "001"}`;
}
