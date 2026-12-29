// src/utils/officialStatutoryCodes.ts
// Maps every Indian compliance, rule, regulation, and standard obligation to its
// verified official statutory citation (India Code Act No., eGazette G.S.R./S.O.,
// BIS/NBC, ISO, NABH, or NABL code) — zero invented internal placeholder codes.

export interface StatutoryCodeInput {
  templateId?: string;
  actAndRule?: string;
  sectionRef?: string;
  complianceName?: string;
  isoStandard?: string;
}

/**
 * Verified official statutory / Gazette / ISO / accreditation codes for
 * Healthcare obligations (cross-checked against India Code, eGazette, CPCB,
 * MoHFW, CDSCO, AERB, BIS, NABH & NABL).
 */
const VERIFIED_TEMPLATE_CODES: Record<string, string> = {
  // Diagnostic Laboratory (NABL / ISO 15189 / CEA / PC-PNDT / BMW / DPDP)
  "HC-DL-01": "Act 23/2010 (CEA §11)",
  "HC-DL-02": "Act 57/1994 (PC-PNDT §4 · Form F)",
  "HC-DL-03": "ISO 15189:2022 · NABL 112",
  "HC-DL-04": "ISO 15189:2022 §7.3",
  "HC-DL-05": "ISO 15189:2022 §7.2",
  "HC-DL-06": "ISO 15189:2022 §6.4 · G.S.R. 303",
  "HC-DL-07": "ISO 15189:2022 §7.3.7",
  "HC-DL-08": "WHO LBM 4th Ed. · ICMR",
  "HC-DL-09": "G.S.R. 343(E) (BMW 2016 · Form IV)",
  "HC-DL-10": "S.O. 966(E) (MSIHC 1989)",
  "HC-DL-11": "Act 23/2010 · ISO 15189:2022 §6.2",
  "HC-DL-12": "Act 22/2023 (DPDP §8, §33)",
  "HC-DL-13": "SP 7:2016 (NBC Pt IV) · ISO 15189 §8.7",

  // Small Hospital / SHCO
  "HC-SH-01": "Act 23/2010 (CEA §11)",
  "HC-SH-02": "Act 18/1969 (RBD) · BNSS §174",
  "HC-SH-03": "NMC Reg. 2023 · IMC 2002",
  "HC-SH-04": "NABH SHCO · HIC",
  "HC-SH-05": "G.S.R. 343(E) (BMW Rules 2016)",
  "HC-SH-06": "Act 23/1940 (D&C §18 · Form 20/21)",
  "HC-SH-07": "G.S.R. 78(E) (MDR 2017)",
  "HC-SH-08": "SP 7:2016 (NBC Part IV)",
  "HC-SH-09": "Act 19/1952 · Act 34/1948 · Act 14/2013",
  "HC-SH-10": "Act 23/2010 (CEA §12(2))",
  "HC-SH-11": "Act 34/2006 (FSSAI §31) · IS 10500",
  "HC-SH-12": "Act 12/2017 (Notif. 12/2017) · Act 43/1961",

  // Multi-Specialty / Private Hospital
  "HC-PH-01": "Act 23/2010 · G.S.R. 303 · Act 57/1994",
  "HC-PH-02": "NABH 5th Ed. (AAC / COP / FMS)",
  "HC-PH-03": "Act 35/2019 (CPA) · MoHFW Charter",
  "HC-PH-04": "NABH 5th Ed. (HIC) · ICMR HAI",
  "HC-PH-05": "G.S.R. 343(E) · Act 6/1974 · Act 14/1981",
  "HC-PH-06": "Act 23/1940 (D&C §18) · Act 61/1985 (NDPS)",
  "HC-PH-07": "NABH 5th Ed. (COP / HIC)",
  "HC-PH-08": "G.S.R. 78(E) (MDR 2017) · NABH FMS",
  "HC-PH-09": "Act 22/2023 (DPDP §8) · IMC §1.3",
  "HC-PH-10": "D&C Rules 1945 · Part XII-B (Sch. F)",
  "HC-PH-11": "SP 7:2016 (NBC Pt IV) · PESO Gas Rules",
  "HC-PH-12": "Act 37/1970 · Act 19/1952 · Act 14/2013",
  "HC-PH-13": "Act 18/2013 · Act 12/2017 · Act 43/1961",
  "HC-PH-14": "NABH 5th Ed. (Hospital Standards)",
};

/**
 * Pattern-based official India Code Act / Gazette Rule / Standard resolver
 * for all Enterprise, Function, and State/UT location obligations.
 */
const STATUTE_PATTERNS: Array<{ pattern: RegExp; code: string }> = [
  { pattern: /drugs?\s*&?\s*cosmetics.*ndps|ndps.*drugs/i, code: "Act 23/1940 (D&C) · Act 61/1985 (NDPS)" },
  { pattern: /ndps|narcotic/i, code: "Act 61/1985 (NDPS)" },
  { pattern: /drugs?\s*&?\s*cosmetics.*part\s*xii-?b|blood\s*(?:bank|centre)/i, code: "D&C Rules 1945 · Part XII-B" },
  { pattern: /drugs?\s*&?\s*cosmetics/i, code: "Act 23/1940 (D&C §18)" },
  { pattern: /medical\s*devices?\s*rules/i, code: "G.S.R. 78(E) (MDR 2017)" },
  { pattern: /pc-?pndt|pre-?conception|pre-?natal/i, code: "Act 57/1994 (PC-PNDT)" },
  { pattern: /mtp\s*act|medical\s*termination/i, code: "Act 34/1971 (MTP)" },
  { pattern: /clinical\s*establishments?|cea\s*2010/i, code: "Act 23/2010 (CEA)" },
  { pattern: /bio-?medical\s*waste|bmw\s*rules/i, code: "G.S.R. 343(E) (BMW 2016)" },
  { pattern: /radiation\s*protection|aerb|atomic\s*energy/i, code: "G.S.R. 303 (RPR 2004)" },
  { pattern: /dpdp|digital\s*personal\s*data/i, code: "Act 22/2023 (DPDP)" },
  { pattern: /information\s*technology\s*act|\bit\s*act\b|cert-?in/i, code: "Act 21/2000 (IT Act)" },
  { pattern: /cgst|igst|gst\s*act|gstr-?/i, code: "Act 12/2017 (CGST)" },
  { pattern: /income[- ]?tax|tds|24q|26q|234e/i, code: "Act 43/1961 (IT Act)" },
  { pattern: /companies\s*act|mca|roc|aoc-?4|mgt-?7/i, code: "Act 18/2013 (Companies Act)" },
  { pattern: /epf|provident\s*fund|epfo/i, code: "Act 19/1952 (EPF & MP)" },
  { pattern: /esic|esi\s*act|employees['’]?\s*state\s*insurance/i, code: "Act 34/1948 (ESI Act)" },
  { pattern: /posh|sexual\s*harassment/i, code: "Act 14/2013 (POSH)" },
  { pattern: /clra|contract\s*labour/i, code: "Act 37/1970 (CLRA)" },
  { pattern: /factories\s*act/i, code: "Act 63/1948 (Factories Act)" },
  { pattern: /payment\s*of\s*gratuity/i, code: "Act 39/1972 (Gratuity)" },
  { pattern: /minimum\s*wages/i, code: "Act 11/1948 (Min. Wages)" },
  { pattern: /payment\s*of\s*wages/i, code: "Act 4/1936 (Payment of Wages)" },
  { pattern: /payment\s*of\s*bonus/i, code: "Act 21/1965 (Bonus Act)" },
  { pattern: /maternity\s*benefit/i, code: "Act 53/1961 (Maternity Benefit)" },
  { pattern: /environment\s*\(?protection\)?\s*act|epa\s*1986/i, code: "Act 29/1986 (EPA)" },
  { pattern: /water\s*\(?prevention|water\s*act\s*1974/i, code: "Act 6/1974 (Water Act)" },
  { pattern: /air\s*\(?prevention|air\s*act\s*1981/i, code: "Act 14/1981 (Air Act)" },
  { pattern: /hazardous\s*chemical|msihc/i, code: "S.O. 966(E) (MSIHC 1989)" },
  { pattern: /hazardous.*waste|howm/i, code: "G.S.R. 395(E) (HOWM 2016)" },
  { pattern: /e-?waste/i, code: "G.S.R. 801(E) (E-Waste 2022)" },
  { pattern: /plastic\s*waste|epr/i, code: "G.S.R. 320(E) (PWM 2016)" },
  { pattern: /food\s*safety|fssai/i, code: "Act 34/2006 (FSSAI)" },
  { pattern: /consumer\s*protection/i, code: "Act 35/2019 (CPA)" },
  { pattern: /fema|foreign\s*exchange/i, code: "Act 42/1999 (FEMA)" },
  { pattern: /sebi|lodr/i, code: "SEBI (LODR) Reg. 2015" },
  { pattern: /competition\s*act/i, code: "Act 12/2003 (Competition Act)" },
  { pattern: /pmla|money\s*laundering/i, code: "Act 15/2003 (PMLA)" },
  { pattern: /insolvency|ibc\s*2016/i, code: "Act 31/2016 (IBC)" },
  { pattern: /customs\s*act/i, code: "Act 52/1962 (Customs Act)" },
  { pattern: /trade\s*marks|trademark/i, code: "Act 47/1999 (Trade Marks)" },
  { pattern: /patents?\s*act/i, code: "Act 39/1970 (Patents Act)" },
  { pattern: /copyright\s*act/i, code: "Act 14/1957 (Copyright Act)" },
  { pattern: /births?\s*&?\s*deaths?|rbd\s*act/i, code: "Act 18/1969 (RBD Act)" },
  { pattern: /national\s*building\s*code|nbc\s*part\s*iv|fire\s*safety/i, code: "SP 7:2016 (NBC Part IV)" },
  { pattern: /shops?\s*&?\s*establishments?/i, code: "State S&E Act" },
  { pattern: /professional\s*tax/i, code: "State PT Act" },
  { pattern: /labour\s*welfare\s*fund|lwf/i, code: "State LWF Act" },
  { pattern: /iso\s*15189/i, code: "ISO 15189:2022" },
  { pattern: /iso\s*27001/i, code: "ISO/IEC 27001:2022" },
  { pattern: /iso\s*9001/i, code: "ISO 9001:2015" },
  { pattern: /iso\s*14001/i, code: "ISO 14001:2015" },
  { pattern: /iso\s*45001/i, code: "ISO 45001:2018" },
  { pattern: /iso\s*37301/i, code: "ISO 37301:2021" },
  { pattern: /iso\s*31000/i, code: "ISO 31000:2018" },
  { pattern: /nabh/i, code: "NABH 5th Ed." },
  { pattern: /nabl/i, code: "NABL 112" },
];

export function resolveOfficialStatutoryCode(input: StatutoryCodeInput): string {
  // 1. Exact verified mapping for Healthcare templates
  if (input.templateId && VERIFIED_TEMPLATE_CODES[input.templateId]) {
    return VERIFIED_TEMPLATE_CODES[input.templateId];
  }

  const actText = `${input.actAndRule || ""} ${input.complianceName || ""}`.trim();
  const secText = (input.sectionRef || "").trim();

  // Extract a concise section/rule/form reference if present
  const shortSec = secText
    ? secText
        .replace(/Section\s*/gi, "§")
        .replace(/Sections\s*/gi, "§")
        .replace(/Sec\.?\s*/gi, "§")
        .replace(/Clause\s*/gi, "Cl. ")
        .split(/[;,]/)[0]
        .trim()
        .slice(0, 22)
    : "";

  // 2. Match verified India Code / Gazette / ISO statutory pattern
  for (const { pattern, code } of STATUTE_PATTERNS) {
    if (pattern.test(actText)) {
      if (shortSec && !code.toLowerCase().includes(shortSec.toLowerCase())) {
        return `${code} · ${shortSec}`;
      }
      return code;
    }
  }

  // 3. Fallback to official ISO standard or exact section reference (never an internal ID)
  if (shortSec) return shortSec;
  if (input.isoStandard) return input.isoStandard;
  return (input.actAndRule || "Statutory Provision").slice(0, 32);
}
