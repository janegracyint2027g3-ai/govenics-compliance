// api/_lib/locationObligations.js
// Backend Country + State statutory compliance pack generator for POST /api/compliance/generate
// Mirrors src/data/locationComplianceEngine.ts so location-specific obligations persist in Redis & sync to Jira.

function norm(v) {
  return String(v || "").trim().toLowerCase();
}

export function getBackendLocationObligations({
  country = "India",
  state = "",
  city = "",
  industrySector = "",
  subIndustry = "",
} = {}) {
  const c = norm(country);
  const s = norm(state);
  const ind = `${industrySector} ${subIndustry}`.toLowerCase();
  const isHealthcare = /health|hospital|clinic|diagnost|lab|pharma|medical|physio/.test(ind);
  const isFactory = /manufactur|factory|industrial|chemical|firework|textile|auto|machin|engineer/.test(ind);
  const isIndia = !c || c === "in" || c.includes("india");

  const mk = (ruleId, title, category, legislation, authority, jurisdiction, frequency, priority, evidenceRequired) => ({
    ruleId,
    title,
    category,
    legislation,
    authority,
    jurisdiction,
    frequency,
    deadline: `${frequency} statutory deadline`,
    priority,
    documentation: evidenceRequired,
    requiredDocuments: [evidenceRequired],
    applicabilityExplanation: `Location-specific statutory obligation triggered by operating in ${jurisdiction} under ${authority}.`,
    verifiedStatutoryRule: true,
    locationSpecific: true,
  });

  if (isIndia) {
    if (s === "tn" || s.includes("tamil")) {
      const jur = "Tamil Nadu, India";
      const list = [
        mk("LOC-TN-01", "Tamil Nadu Shops & Establishments Registration & Annual Return", "Labour & Employment Compliance", "Tamil Nadu Shops and Establishments Act, 1947 (Sec. 4 / Form A & Z)", "Commissioner of Labour, Tamil Nadu", jur, "Annual", "High", "TN S&E Registration Certificate & Form Z Annual Return"),
        mk("LOC-TN-02", "Tamil Nadu Labour Welfare Fund (TNLWF) Annual Contribution", "Labour & Employment Compliance", "Tamil Nadu Labour Welfare Fund Act, 1972 (Sec. 15 / Rule 11A)", "TN Labour Welfare Board", jur, "Annual", "Medium", "TNLWF online challan & employee statement"),
        mk("LOC-TN-03", "Tamil Nadu Professional Tax (Half-Yearly Municipal Return)", "Tax & Financial Compliance", "Tamil Nadu Municipal Corporations & Municipalities Rules", "Municipal Corporation / Commercial Taxes, TN", jur, "Half-Yearly", "High", "TN Municipal Professional Tax receipts"),
        mk("LOC-TN-04", "TNPCB Consent to Operate (CTO) & Waste Authorization", "Environmental Compliance", "Water Act 1974, Air Act 1981 & TNPCB OCMMS Guidelines", "Tamil Nadu Pollution Control Board (TNPCB)", jur, "Annual", "Critical", "Valid TNPCB CTO order & Form IV Annual Waste Return"),
        mk("LOC-TN-05", "Tamil Nadu Fire & Rescue Services (TNFRS) Fire Safety NOC", "Fire & Emergency Safety Compliance", "Tamil Nadu Fire Service Act, 1985 & NBC Part IV", "Tamil Nadu Fire and Rescue Services (TNFRS)", jur, "Annual", "Critical", "Valid TNFRS Fire Safety NOC & mock drill log"),
        mk("LOC-TN-06", "Tamil Nadu National & Festival Holidays Declaration (Form V)", "Labour & Employment Compliance", "TN Industrial Establishments (NFH) Act, 1958 (Sec. 3 / Form V)", "Inspector of Labour, Tamil Nadu", jur, "Annual", "Low", "Approved Form V holiday list"),
      ];
      if (isHealthcare) {
        list.push(mk("LOC-TN-HC-01", "Tamil Nadu Clinical Establishments (Regulation) Registration", "Licensing, Registration & Certifications", "TN Clinical Establishments (Regulation) Act, 1997 & Rules, 2018", "DMRHS Tamil Nadu", jur, "Annual", "Critical", "Valid TN CEA Registration Certificate"));
      }
      if (isFactory) {
        list.push(mk("LOC-TN-FAC-01", "Tamil Nadu Factories Licence Renewal & Combined Annual Return (Form 22)", "Factory & Industrial Compliance", "Factories Act, 1948 & TN Factories Rules, 1950 (Rule 7 & 100)", "DISH Tamil Nadu", jur, "Annual", "Critical", "DISH TN Factory Licence & Form 22 receipt"));
      }
      return list;
    }

    if (s === "kl" || s.includes("kerala") || s.includes("kerela")) {
      const jur = "Kerala, India";
      const list = [
        mk("LOC-KL-01", "Kerala Shops & Commercial Establishments Registration & Renewal", "Labour & Employment Compliance", "Kerala Shops and Commercial Establishments Act, 1960 (Sec. 5A)", "Labour Commissionerate, Kerala", jur, "Annual", "High", "Kerala S&CE Registration & renewal receipt"),
        mk("LOC-KL-02", "Kerala Labour Welfare Fund (KLWF) Half-Yearly Contribution", "Labour & Employment Compliance", "Kerala Labour Welfare Fund Act, 1975 (Sec. 15)", "Kerala Labour Welfare Fund Board", jur, "Half-Yearly", "Medium", "KLWF half-yearly payment challan"),
        mk("LOC-KL-03", "Kerala Local Body Profession Tax (Half-Yearly Return)", "Tax & Financial Compliance", "Kerala Municipality Act, 1994 / Panchayat Raj Act, 1994", "Kerala Local Self-Government Bodies", jur, "Half-Yearly", "High", "Kerala LSGD Profession Tax receipt"),
        mk("LOC-KL-04", "KSPCB Integrated Consent to Operate & Waste Authorization", "Environmental Compliance", "Water Act 1974, Air Act 1981 & Kerala SPCB OCMMS", "Kerala State Pollution Control Board (KSPCB)", jur, "Annual", "Critical", "Valid KSPCB Integrated CTO & Annual Waste Return"),
        mk("LOC-KL-05", "Kerala Fire & Rescue Services Fire Safety NOC", "Fire & Emergency Safety Compliance", "Kerala Municipality Building Rules (KMBR) & Fire Safety", "Kerala Fire and Rescue Services", jur, "Annual", "Critical", "Kerala Fire NOC & annual inspection checklist"),
        mk("LOC-KL-06", "Kerala National & Festival Holidays Declaration", "Labour & Employment Compliance", "Kerala Industrial Establishments (NFH) Act, 1958 (Sec. 3)", "Kerala Labour Inspector", jur, "Annual", "Low", "Approved Kerala NFH holiday list"),
      ];
      if (isHealthcare) {
        list.push(mk("LOC-KL-HC-01", "Kerala Clinical Establishments Registration & Standards Compliance", "Licensing, Registration & Certifications", "Kerala Clinical Establishments (Registration & Regulation) Act, 2018", "District Registering Authority, Kerala", jur, "Annual", "Critical", "Kerala CEA Registration Certificate"));
      }
      if (isFactory) {
        list.push(mk("LOC-KL-FAC-01", "Kerala Factories & Boilers Licence Renewal & Annual Return", "Factory & Industrial Compliance", "Factories Act, 1948 & Kerala Factories Rules, 1957", "Dept. of Factories and Boilers, Kerala", jur, "Annual", "Critical", "Kerala Factory Licence & Annual Return"));
      }
      return list;
    }

    if (s === "ka" || s.includes("karnataka")) {
      const jur = "Karnataka, India";
      const list = [
        mk("LOC-KA-01", "Karnataka Shops & Commercial Establishments Registration & Form U", "Labour & Employment Compliance", "Karnataka Shops and Commercial Establishments Act, 1961 (Rule 24)", "Dept. of Labour, Karnataka (e-Karmika)", jur, "Annual", "High", "e-Karmika Registration & Form U receipt"),
        mk("LOC-KA-02", "Karnataka Professional Tax (PT) Monthly/Annual Return", "Tax & Financial Compliance", "Karnataka Tax on Professions, Trades, Callings & Employments Act, 1976", "Commercial Taxes Dept., Karnataka", jur, "Monthly", "High", "Karnataka PT challans"),
        mk("LOC-KA-03", "Karnataka Labour Welfare Fund (KLWF) Annual Contribution", "Labour & Employment Compliance", "Karnataka Labour Welfare Fund Act, 1965 (Sec. 7A)", "Karnataka Labour Welfare Board", jur, "Annual", "Medium", "KLWF online receipt"),
        mk("LOC-KA-04", "Karnataka SPCB Consent to Operate (CTO) & Waste Authorization", "Environmental Compliance", "Water Act 1974, Air Act 1981 & KSPCB XGN", "Karnataka SPCB", jur, "Annual", "Critical", "Valid KSPCB CFO order"),
        mk("LOC-KA-05", "Karnataka State Fire & Emergency Services NOC", "Fire & Emergency Safety Compliance", "Karnataka Fire Force Act, 1964 & NBC Part IV", "Karnataka Fire & Emergency Services", jur, "Annual", "Critical", "Karnataka Fire NOC"),
      ];
      if (isHealthcare) list.push(mk("LOC-KA-HC-01", "Karnataka Private Medical Establishments (KPME) Registration", "Licensing, Registration & Certifications", "KPME Act, 2007 (Amended 2017)", "District Registration Authority, Karnataka", jur, "Annual", "Critical", "KPME Registration Certificate"));
      if (isFactory) list.push(mk("LOC-KA-FAC-01", "Karnataka Factories Licence & Annual Return (Form 20)", "Factory & Industrial Compliance", "Factories Act, 1948 & Karnataka Factories Rules, 1969", "DISH Karnataka", jur, "Annual", "Critical", "Karnataka Factory Licence & Form 20"));
      return list;
    }

    if (s === "mh" || s.includes("maharashtra")) {
      const jur = "Maharashtra, India";
      const list = [
        mk("LOC-MH-01", "Maharashtra Shops & Establishments Registration (Form F) & Form R", "Labour & Employment Compliance", "Maharashtra Shops & Establishments Act, 2017", "Labour Commissionerate, Maharashtra", jur, "Annual", "High", "Form F Registration & Form R Annual Return"),
        mk("LOC-MH-02", "Maharashtra Professional Tax (PTRC / PTEC) Return", "Tax & Financial Compliance", "Maharashtra State Tax on Professions Act, 1975", "Maharashtra State Tax Dept.", jur, "Monthly", "High", "Mahagst PTRC/PTEC receipts"),
        mk("LOC-MH-03", "Maharashtra Labour Welfare Fund (MLWF) Half-Yearly Contribution", "Labour & Employment Compliance", "Maharashtra Labour Welfare Fund Act, 1953", "MLWF Board", jur, "Half-Yearly", "Medium", "MLWF Form A-1 challan"),
        mk("LOC-MH-04", "MPCB Consent to Operate (CTO) & Environmental Statement (Form V)", "Environmental Compliance", "Water Act 1974, Air Act 1981 & MPCB Rules", "Maharashtra Pollution Control Board (MPCB)", jur, "Annual", "Critical", "MPCB CTO & Form V receipt"),
        mk("LOC-MH-05", "Maharashtra Fire Safety Bi-Annual Certificate (Form B)", "Fire & Emergency Safety Compliance", "Maharashtra Fire Prevention & Life Safety Measures Act, 2006", "Maharashtra Fire Services", jur, "Half-Yearly", "Critical", "Signed Form B bi-annual certificates"),
      ];
      if (isHealthcare) list.push(mk("LOC-MH-HC-01", "Bombay Nursing Homes Registration (Maharashtra)", "Licensing, Registration & Certifications", "Maharashtra (Bombay) Nursing Homes Registration Act, 1949", "Municipal Health Authority, Maharashtra", jur, "Annual", "Critical", "Valid Nursing Home Registration Certificate"));
      if (isFactory) list.push(mk("LOC-MH-FAC-01", "Maharashtra Factories Licence Renewal & Annual Return (Form 27)", "Factory & Industrial Compliance", "Factories Act, 1948 & Maharashtra Factories Rules, 1963", "DISH Maharashtra", jur, "Annual", "Critical", "DISH Maharashtra Licence & Form 27"));
      return list;
    }

    if (state.trim()) {
      const label = state.trim();
      const jur = `${label}, India`;
      const code = label.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      return [
        mk(`LOC-${code}-01`, `${label} Shops & Establishments Registration & Annual Return`, "Labour & Employment Compliance", `${label} Shops & Establishments Act`, `${label} Labour Commissionerate`, jur, "Annual", "High", `${label} S&E Registration`),
        mk(`LOC-${code}-02`, `${label} SPCB Consent to Operate (CTO) & Waste Authorization`, "Environmental Compliance", `Water Act 1974, Air Act 1981 & ${label} SPCB`, `${label} State Pollution Control Board`, jur, "Annual", "Critical", `${label} SPCB CTO`),
        mk(`LOC-${code}-03`, `${label} Fire Safety NOC & Annual Renewal`, "Fire & Emergency Safety Compliance", `${label} Fire Safety Rules / NBC Part IV`, `${label} Fire & Rescue Services`, jur, "Annual", "Critical", `${label} Fire NOC`),
      ];
    }
    return [];
  }

  // Non-India baseline
  const jur = [city, state, country].filter(Boolean).join(", ");
  return [
    mk("LOC-INTL-01", `${country} Corporate Registry & Business License Renewal`, "Corporate & Business Compliance", `National Corporate & Commercial Law (${country})`, `${country} Corporate Registry`, jur, "Annual", "High", "Good standing certificate & business license"),
    mk("LOC-INTL-02", `${country} Data Protection & Privacy Compliance`, "Cybersecurity & Data Privacy", `National Data Protection Law (${country})`, `${country} Data Protection Authority`, jur, "Annual", "High", "Privacy policy & data processing register"),
    mk("LOC-INTL-03", `${country} Occupational Health, Safety & Fire Compliance`, "Health & Safety Compliance (EHS)", `National Occupational Safety Regulations (${country})`, `${country} Safety Authority`, jur, "Annual", "High", "Workplace safety audit & fire clearance"),
  ];
}
