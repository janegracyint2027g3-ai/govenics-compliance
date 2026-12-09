// api/_lib/mcaNicClassificationEngine.js
// Phase 5 & 6 — MCA Company Industrial Classification + NIC 2025 / NIC 2008 Mapping Engine
// Maintains separate MCA and NIC fields with explicit cross-mapping.

import { evaluateIcpObligations } from "./icpComplianceEngine.js";

export const INDUSTRY_CATALOG = [
  { industry: "Agriculture and Allied Activities", mcaCode: "MCA-01", mcaName: "Agriculture & Allied Activities", nicSection: "A", nic2025: "01110", nic2008: "0111", subIndustries: ["Crop Production", "Agri-Inputs & Seeds", "Dairy & Livestock"] },
  { industry: "Mining and Quarrying", mcaCode: "MCA-02", mcaName: "Mining & Quarrying", nicSection: "B", nic2025: "08100", nic2008: "0810", subIndustries: ["Mineral Extraction", "Stone & Quarry Operations"] },
  { industry: "Manufacturing", mcaCode: "MCA-03", mcaName: "Manufacturing (Metals, Chemicals, Machinery & Goods)", nicSection: "C", nic2025: "25999", nic2008: "2599", subIndustries: ["Fireworks & Explosives Manufacturing", "Heavy Engineering", "Consumer Goods"] },
  { industry: "Construction", mcaCode: "MCA-04", mcaName: "Construction & Infrastructure", nicSection: "F", nic2025: "41001", nic2008: "4100", subIndustries: ["Civil Infrastructure", "Commercial Construction"] },
  { industry: "Electricity, Gas and Water", mcaCode: "MCA-05", mcaName: "Electricity, Gas & Water Supply", nicSection: "D", nic2025: "35102", nic2008: "3510", subIndustries: ["Power Generation", "Water Treatment & Distribution"] },
  { industry: "Trading", mcaCode: "MCA-06", mcaName: "Trading (Wholesale & Retail)", nicSection: "G", nic2025: "46909", nic2008: "4690", subIndustries: ["Wholesale Distribution", "Retail Trade"] },
  { industry: "Transportation and Logistics", mcaCode: "MCA-07", mcaName: "Transport, Storage & Communications", nicSection: "H", nic2025: "49231", nic2008: "4923", subIndustries: ["Freight & Warehousing", "Cold Chain Logistics"] },
  { industry: "Banking and Financial Services", mcaCode: "MCA-08", mcaName: "Finance (Banking, NBFC & Financial Services)", nicSection: "K", nic2025: "64191", nic2008: "6419", subIndustries: ["Commercial Banking", "NBFC & Lending", "FinTech & Payments"] },
  { industry: "Insurance", mcaCode: "MCA-09", mcaName: "Insurance & Pension Funding", nicSection: "K", nic2025: "65110", nic2008: "6511", subIndustries: ["Life Insurance", "General & Health Insurance", "Insurance Broking"] },
  { industry: "Healthcare and Pharmaceuticals", mcaCode: "MCA-10", mcaName: "Healthcare, Pharmaceuticals & Biotech", nicSection: "C/Q", nic2025: "21002", nic2008: "2100", subIndustries: ["Pharmaceutical Manufacturing", "Hospitals & Clinics", "Medical Devices"] },
  { industry: "Information Technology", mcaCode: "MCA-11", mcaName: "Computer & Related Activities (IT/ITES)", nicSection: "J", nic2025: "62011", nic2008: "6201", subIndustries: ["Enterprise SaaS", "IT Consulting & Managed Services", "AI & Data Analytics"] },
  { industry: "Telecommunications", mcaCode: "MCA-12", mcaName: "Telecommunication Services", nicSection: "J", nic2025: "61101", nic2008: "6110", subIndustries: ["ISP & Broadband", "Telecom Infrastructure"] },
  { industry: "Real Estate", mcaCode: "MCA-13", mcaName: "Real Estate & Renting Activities", nicSection: "L", nic2025: "68100", nic2008: "6810", subIndustries: ["Residential & Commercial Development", "Property Management"] },
  { industry: "Professional Services", mcaCode: "MCA-14", mcaName: "Business & Professional Advisory Services", nicSection: "M", nic2025: "70200", nic2008: "7020", subIndustries: ["Management Consulting", "Legal & Accounting Services"] },
  { industry: "Education", mcaCode: "MCA-15", mcaName: "Education & Skill Development", nicSection: "P", nic2025: "85301", nic2008: "8530", subIndustries: ["Higher Education", "EdTech & Training"] },
  { industry: "Hospitality and Tourism", mcaCode: "MCA-16", mcaName: "Hotels, Restaurants & Tourism", nicSection: "I", nic2025: "55101", nic2008: "5510", subIndustries: ["Hotels & Resorts", "Food & Beverage Hospitality"] },
  { industry: "Food Processing", mcaCode: "MCA-17", mcaName: "Manufacturing (Food Products & Beverages)", nicSection: "C", nic2025: "10799", nic2008: "1079", subIndustries: ["Packaged Foods", "Beverage Processing"] },
  { industry: "Chemicals", mcaCode: "MCA-18", mcaName: "Manufacturing (Chemicals & Chemical Products)", nicSection: "C", nic2025: "20299", nic2008: "2029", subIndustries: ["Industrial Chemicals", "Pyrotechnics & Explosives", "Specialty Chemicals"] },
  { industry: "Automotive", mcaCode: "MCA-19", mcaName: "Manufacturing (Motor Vehicles & Auto Components)", nicSection: "C", nic2025: "29101", nic2008: "2910", subIndustries: ["OEM Vehicle Assembly", "EV & Auto Components"] },
  { industry: "Textiles", mcaCode: "MCA-20", mcaName: "Manufacturing (Textiles & Apparel)", nicSection: "C", nic2025: "13111", nic2008: "1311", subIndustries: ["Spinning & Weaving", "Garment Export"] },
  { industry: "Electronics and Semiconductors", mcaCode: "MCA-21", mcaName: "Manufacturing (Electronics & Semiconductors)", nicSection: "C", nic2025: "26101", nic2008: "2610", subIndustries: ["Semiconductor Design & Fab", "Consumer Electronics"] },
  { industry: "Renewable Energy", mcaCode: "MCA-22", mcaName: "Renewable Energy & Clean Tech", nicSection: "D", nic2025: "35105", nic2008: "3510", subIndustries: ["Solar & Wind Power", "Battery Storage"] },
  { industry: "E-commerce", mcaCode: "MCA-23", mcaName: "E-Commerce & Digital Marketplaces", nicSection: "G", nic2025: "47912", nic2008: "4791", subIndustries: ["D2C Online Retail", "Marketplace Aggregator"] },
  { industry: "Media and Entertainment", mcaCode: "MCA-24", mcaName: "Media, Publishing & Broadcasting", nicSection: "J/R", nic2025: "59111", nic2008: "5911", subIndustries: ["Digital Streaming", "Film & Publishing"] },
  { industry: "Other Services", mcaCode: "MCA-25", mcaName: "Other Community, Social & Personal Services", nicSection: "S", nic2025: "96098", nic2008: "9609", subIndustries: ["Facility Management", "General Enterprise Services"] },
];

export function mapMcaAndNic(primaryIndustry = "", subIndustry = "", customNic = "", customMca = "") {
  const found =
    INDUSTRY_CATALOG.find((c) => c.industry.toLowerCase() === String(primaryIndustry).toLowerCase()) ||
    INDUSTRY_CATALOG.find((c) =>
      String(primaryIndustry).toLowerCase().includes(c.industry.toLowerCase().split(" ")[0])
    ) ||
    INDUSTRY_CATALOG[INDUSTRY_CATALOG.length - 1];

  const nic2025 = customNic?.trim() || found.nic2025;
  const division = nic2025.slice(0, 2);
  const group = nic2025.slice(0, 3);
  const cls = nic2025.slice(0, 4);

  return {
    industry: found.industry,
    subIndustry: subIndustry || found.subIndustries[0] || "",
    mcaCategoryCode: customMca?.trim() || found.mcaCode,
    mcaCategoryName: found.mcaName,
    nic2025Code: nic2025,
    nic2008LegacyCode: found.nic2008,
    hierarchy: {
      industry: found.industry,
      subIndustry: subIndustry || found.subIndustries[0] || "",
      nicSection: found.nicSection,
      division,
      group,
      class: cls,
      subclass: nic2025,
    },
  };
}

export function evaluateMcaAndGstApplicability(input = {}) {
  const entityType = String(input.entityType || "Private Limited").toLowerCase();
  const turnoverStr = String(input.turnoverRange || "").toLowerCase();
  const hasGst = Boolean(input.gstRegistrations?.length) || input.hasGstRegistration !== false;
  const highTurnover = /100 cr|250 cr|500 cr|50 cr|10 cr|5 cr/i.test(turnoverStr);
  const above5Cr = highTurnover || /5 cr|10 cr|25 cr|50 cr|100 cr/i.test(turnoverStr);

  const mcaApplicability = [
    {
      form: "AOC-4",
      applicable: !entityType.includes("llp") && !entityType.includes("proprietor") && !entityType.includes("partnership"),
      basis: entityType.includes("llp")
        ? "Not applicable to LLPs (LLPs file Form 8 instead)."
        : "Mandatory under Section 137 of Companies Act, 2013 for companies.",
    },
    {
      form: "AOC-4 XBRL",
      applicable: entityType.includes("public") || entityType.includes("listed") || /100 cr/i.test(turnoverStr),
      basis: "Applicable to listed companies and companies meeting paid-up capital >= Rs. 5 Cr or turnover >= Rs. 100 Cr.",
    },
    {
      form: "MGT-7",
      applicable: !entityType.includes("opc") && !entityType.includes("small") && !entityType.includes("llp"),
      basis: "Annual Return under Section 92 for companies other than OPC/Small Companies.",
    },
    {
      form: "MGT-7A",
      applicable: entityType.includes("opc") || entityType.includes("small"),
      basis: "Abridged Annual Return applicable exclusively to One Person Companies (OPC) and Small Companies.",
    },
    {
      form: "ADT-1",
      applicable: !entityType.includes("llp") && !entityType.includes("proprietor"),
      basis: "Mandatory within 15 days of AGM when statutory auditor is appointed/re-appointed (Sec 139).",
    },
  ];

  const gstApplicability = [
    { returnType: "GSTR-1", applicable: hasGst, basis: hasGst ? "Mandatory outward supply statement for active GSTINs." : "Not applicable without GST registration." },
    { returnType: "GSTR-3B", applicable: hasGst, basis: hasGst ? "Mandatory monthly/QRMP summary tax payment return." : "Not applicable without GST registration." },
    { returnType: "GSTR-2B Reconciliation", applicable: hasGst, basis: hasGst ? "Required under Rule 36(4) for eligible Input Tax Credit matching." : "Not applicable." },
    { returnType: "GSTR-9", applicable: hasGst && above5Cr, basis: above5Cr ? "Annual GST return mandatory when aggregate turnover exceeds Rs. 2 Cr." : "Exempt for aggregate turnover up to Rs. 2 Cr (verify exact turnover)." },
    { returnType: "GSTR-9C", applicable: hasGst && /5 cr|10 cr|25 cr|50 cr|100 cr/i.test(turnoverStr), basis: "Self-certified reconciliation statement mandatory when aggregate turnover exceeds Rs. 5 Cr." },
    { returnType: "E-Invoicing", applicable: hasGst && /5 cr|10 cr|25 cr|50 cr|100 cr/i.test(turnoverStr), basis: "Mandatory IRN generation for B2B supplies when AATO exceeds Rs. 5 Cr." },
  ];

  return { mcaApplicability, gstApplicability };
}

export function classifyOrganizationAndGenerateObligations(input = {}) {
  const primaryMapping = mapMcaAndNic(
    input.primaryIndustry,
    input.subIndustry,
    input.nicCode,
    input.mcaClassification
  );

  const secondaryMappings = (Array.isArray(input.secondaryIndustries) ? input.secondaryIndustries : [])
    .filter(Boolean)
    .map((sec) => mapMcaAndNic(sec, "", "", ""));

  const combinedIndustries = [
    primaryMapping.industry,
    ...secondaryMappings.map((s) => s.industry),
  ].join(" ");

  const { icp, obligations } = evaluateIcpObligations({
    profileInput: {
      designation: input.designation || "Chief Compliance Officer",
      companyName: input.companyName,
      country: input.country || "India",
      state: Array.isArray(input.operatingStates) ? input.operatingStates[0] : input.registeredLocation,
      industrySector: combinedIndustries,
      subIndustry: primaryMapping.subIndustry,
      employeeCount: input.employeeCount,
      businessRegistrationType: input.entityType,
      businessActivities: Array.isArray(input.businessActivities)
        ? input.businessActivities.join(", ")
        : input.businessActivities || "",
      hasManufacturing: input.isManufacturing,
      handlesHazardousMaterials: /firework|explosive|chemical/i.test(
        `${combinedIndustries} ${primaryMapping.subIndustry} ${input.licencesAndPermits || ""}`
      ),
      importExport: /export|import/i.test(`${input.businessActivities || ""}`),
    },
    selectedCategories: [],
    assessmentScope: "Complete Compliance Assessment",
  });

  const { mcaApplicability, gstApplicability } = evaluateMcaAndGstApplicability(input);

  return {
    classification: {
      companyName: input.companyName || "",
      cinOrLlpin: input.cinOrLlpin || "",
      entityType: input.entityType || "",
      registeredLocation: input.registeredLocation || "",
      operatingStates: Array.isArray(input.operatingStates) ? input.operatingStates : [],
      primaryMapping,
      secondaryMappings,
      businessActivities: input.businessActivities || [],
      employeeCount: input.employeeCount || null,
      turnoverRange: input.turnoverRange || "",
      operatingLocationsCount: input.operatingLocationsCount || 1,
      gstRegistrations: input.gstRegistrations || [],
      licencesAndPermits: input.licencesAndPermits || "",
      isManufacturing: Boolean(input.isManufacturing),
      classifiedAt: new Date().toISOString(),
    },
    icp,
    obligations,
    mcaApplicability,
    gstApplicability,
  };
}
