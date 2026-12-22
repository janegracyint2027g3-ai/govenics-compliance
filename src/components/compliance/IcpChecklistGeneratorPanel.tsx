// src/components/compliance/IcpChecklistGeneratorPanel.tsx
// Enterprise ICP Compliance Configuration Engine — Organization Profile Verification,
// Collapsible Domain Selection (no silent pre-selection), Conditional Operational Questions,
// and Pre-Generation Configuration Summary.

import React, { useState, useEffect, useMemo } from "react";
import {
  Sparkles,
  Search,
  CheckSquare,
  Square,
  RefreshCw,
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Edit3,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  SUPPORTED_COUNTRIES,
  getLocationSpecificTemplates,
  getStatesForCountry,
  resolveJurisdictionProfile,
} from "@/data/locationComplianceEngine";

interface ComplianceDomainGroup {
  groupId: string;
  groupTitle: string;
  groupSubtitle: string;
  domains: Array<{
    name: string;
    description: string;
    subDomains: string[];
  }>;
}

const INDUSTRY_SUBINDUSTRY_MAP: Record<string, string[]> = {
  "Healthcare & Pharmaceuticals": [
    "Private Multi-Specialty Hospitals (51–200 Beds)",
    "Large Tertiary & Teaching Hospitals (200+ Beds)",
    "Small Hospitals & Nursing Homes (Up to 50 Beds)",
    "Diagnostic Laboratories & Imaging Centres",
    "Pharmaceuticals (API / Formulations)",
    "Medical Devices & Biotechnology",
  ],
  "Manufacturing & Industrial": [
    "Automotive & Auto Components",
    "Fireworks, Pyrotechnics & Explosives",
    "Chemicals & Petrochemicals",
    "Textiles, Spinning & Garment Manufacturing",
    "Machinery & Heavy Engineering",
    "Electronics & Electrical Equipment",
    "Food Processing & Beverages",
    "Cement, Steel & Building Materials",
  ],
  "IT, Software & Digital Services": [
    "Software Development & SaaS",
    "IT Services & Consulting",
    "Global Capability Centres (GCC)",
    "Data Centres & Cloud Infrastructure",
    "E-Commerce & Digital Platforms",
  ],
  "Banking, Financial Services & Insurance (BFSI)": [
    "Scheduled Commercial Banking",
    "NBFC & Microfinance",
    "Insurance & Broking",
    "FinTech & Payment Aggregators",
  ],
  "Construction, Real Estate & Infrastructure": [
    "Civil Construction & EPC",
    "Commercial & Residential Real Estate",
    "Industrial Parks & Warehousing",
  ],
  "Logistics, Retail & Hospitality": [
    "Freight, Logistics & Cold-Chain",
    "Retail & Consumer Distribution",
    "Hotels, Hospitals Catering & Hospitality",
    "Education & Institutions",
  ],
};

const BUSINESS_TYPES = [
  "Private Limited Company (Pvt Ltd)",
  "Public Limited Company (Ltd)",
  "Limited Liability Partnership (LLP)",
  "Partnership Firm",
  "Trust / Society / Section 8 Company",
  "Sole Proprietorship",
  "Government / Statutory Body",
];

const COMPLIANCE_DOMAIN_GROUPS: ComplianceDomainGroup[] = [
  {
    groupId: "corporate-financial",
    groupTitle: "1. Corporate, Governance & Financial Compliance",
    groupSubtitle: "Entity secretarial, board governance, taxation, and internal financial controls",
    domains: [
      {
        name: "Corporate & Business Compliance",
        description: "MCA annual returns, statutory registers, entity incorporation & secretarial filings.",
        subDomains: ["MCA & ROC Filings (AOC-4, MGT-7)", "Statutory Registers & Minutes", "Entity Secretarial"],
      },
      {
        name: "Corporate Governance & Board Compliance",
        description: "Board/committee meetings, director disclosures & related party approvals.",
        subDomains: ["Board & Committee Meetings", "Director Disclosures (MBP-1 / DIR-8)", "Related Party Transactions"],
      },
      {
        name: "Tax & Financial Compliance",
        description: "GST returns, e-invoicing, TDS/TCS deposits, advance tax & statutory audit.",
        subDomains: ["GST (GSTR-1 / 3B / 2B / 9)", "Income Tax & Advance Tax", "TDS / TCS & Statutory Audit"],
      },
      {
        name: "Risk Management & Internal Controls",
        description: "Enterprise risk register, internal financial controls & maker-checker governance.",
        subDomains: ["Enterprise Risk Register", "Internal Financial Controls (IFC)", "Segregation of Duties"],
      },
    ],
  },
  {
    groupId: "workforce-factory-ehs",
    groupTitle: "2. Workforce, Factory & EHS Compliance",
    groupSubtitle: "Employment statutes, industrial operations, environmental permissions, and safety",
    domains: [
      {
        name: "Labour & Employment Compliance",
        description: "EPF, ESIC, minimum wages, bonus, gratuity, POSH Act & Shops/Establishments.",
        subDomains: ["EPF & ESIC Contributions", "Minimum Wages, Bonus & Gratuity", "POSH Act & Shops Act"],
      },
      {
        name: "Factory & Industrial Compliance",
        description: "Factories Act license, boiler/machinery inspections & shift/overtime registers.",
        subDomains: ["Factories Act Licence & Renewals", "Boiler & Machinery Inspection", "Shift & Worker Registers"],
      },
      {
        name: "Environmental Compliance",
        description: "SPCB CTE/CTO consents, BMW/hazardous/e-waste authorizations & pollution monitoring.",
        subDomains: ["CPCB / SPCB CTE & CTO Consents", "Biomedical, Hazardous & E-Waste", "Water & Air Monitoring"],
      },
      {
        name: "Health & Safety Compliance (EHS)",
        description: "Occupational health exams, PPE audits, needle-stick/injury & near-miss reporting.",
        subDomains: ["Occupational Health Checkups", "PPE & Workplace Ergonomics", "Incident Reporting"],
      },
      {
        name: "Fire & Emergency Safety Compliance",
        description: "State Fire NOC, hydrant testing, electrical safety audits & mock evacuation drills.",
        subDomains: ["Fire NOC & Hydrant Inspection", "Emergency Evacuation Drills", "Electrical Safety Audit"],
      },
    ],
  },
  {
    groupId: "licensing-certifications",
    groupTitle: "3. Licensing, Registration & Certifications",
    groupSubtitle: "Establishment licenses, quality certifications, trade registrations & renewals",
    domains: [
      {
        name: "Licensing, Registration & Certifications",
        description: "CEA hospital registration, FSSAI, Drug License, Trade License, Udyam & ISO/NABH/NABL.",
        subDomains: ["Clinical / Trade / FSSAI / Drug Licences", "ISO / NABH / NABL Certifications", "MSME Udyam & Shop Act"],
      },
      {
        name: "Product Quality & Standards Compliance",
        description: "BIS/ISI standards, Legal Metrology packaging, calibration & recall procedures.",
        subDomains: ["BIS / ISI Product Standards", "Legal Metrology & Packaging", "Calibration & QA Audits"],
      },
    ],
  },
  {
    groupId: "industry-regulatory",
    groupTitle: "4. Industry-Specific Regulatory Compliance",
    groupSubtitle: "Sector regulators, healthcare/pharma authorities, hazardous materials & statutory returns",
    domains: [
      {
        name: "Industry-Specific Regulatory Compliance",
        description: "CEA/AERB/PCPNDT/CDSCO (Healthcare & Pharma), RBI/SEBI/IRDAI (BFSI), PESO/DoT.",
        subDomains: ["CDSCO / CEA / AERB / PCPNDT", "RBI / SEBI / IRDAI (BFSI)", "PESO / Sector Regulators"],
      },
      {
        name: "Explosives & Hazardous Materials Compliance",
        description: "Explosives Act 1884, PESO medical oxygen/magazine storage, MSDS & chemical safety.",
        subDomains: ["Explosives Act & PESO Rules", "Medical Gas / Magazine Storage", "MSDS & Chemical Handling"],
      },
      {
        name: "Sector-Specific Regulatory Reporting",
        description: "Periodic regulatory returns, statutory inspection disclosures & compliance certificates.",
        subDomains: ["Periodic Regulator Returns", "Inspection Disclosures", "Compliance Certificates"],
      },
    ],
  },
  {
    groupId: "digital-ip-esg",
    groupTitle: "5. Digital, IP & Sustainability Compliance",
    groupSubtitle: "Data protection, cybersecurity, ESG disclosures, and intellectual property",
    domains: [
      {
        name: "Cybersecurity & Data Privacy Compliance",
        description: "DPDP Act 2023 consent/breach, CERT-In 6-hour & 180-day logs, IT Act & ISO 27001.",
        subDomains: ["DPDP Act 2023 Consent & Privacy", "CERT-In 6-Hour & 180-Day Logs", "IT Act & ISO 27001"],
      },
      {
        name: "ESG & Sustainability Compliance",
        description: "BRSR sustainability reporting, carbon/energy disclosures & EPR plastic/battery waste.",
        subDomains: ["BRSR Sustainability Reporting", "Carbon & Energy Disclosures", "EPR Plastic & Battery Waste"],
      },
      {
        name: "Intellectual Property Compliance",
        description: "Trademarks, copyrights, patents, industrial designs & software licensing compliance.",
        subDomains: ["Trademarks & Copyrights", "Patents & Designs", "Software & IP Licensing"],
      },
    ],
  },
  {
    groupId: "trade-supply-local",
    groupTitle: "6. Trade, Supply Chain & Local Authority Compliance",
    groupSubtitle: "Cross-border customs/DGFT, vendor governance, and municipal permits",
    domains: [
      {
        name: "Import, Export & International Trade Compliance",
        description: "IEC, Customs, DGFT filings, FEMA export realization & SCOMET controls.",
        subDomains: ["IEC, Customs & DGFT Filings", "FEMA & Export Proceeds", "SCOMET & Sanctions"],
      },
      {
        name: "Supply Chain Compliance",
        description: "Vendor due diligence, E-Way bills, transport permits & ethical sourcing SLAs.",
        subDomains: ["Vendor Due Diligence & KYC", "E-Way Bills & Transport Permits", "Vendor Compliance SLAs"],
      },
      {
        name: "Local Authority & Municipal Compliance",
        description: "Municipal trade license, property & profession tax, signage & local permits.",
        subDomains: ["Municipal Trade Licence", "Property & Profession Tax", "Signage & Local Permits"],
      },
    ],
  },
];

const ASSESSMENT_SCOPES = [
  "Complete Compliance Assessment",
  "Specific Compliance Categories",
  "High-Risk Compliance Assessment",
  "Upcoming Statutory Deadlines",
  "Compliance Gap Assessment",
  "Regulatory Audit Preparation",
];

interface IcpChecklistGeneratorPanelProps {
  onGenerated: (checklist: any) => void;
  existingProfile?: any;
  compactHeader?: boolean;
}

export const IcpChecklistGeneratorPanel: React.FC<IcpChecklistGeneratorPanelProps> = ({
  onGenerated,
  existingProfile,
}) => {
  const { user, company } = useAuth();

  // A. Operational Assessment Profile (distinct from registered org record — never silently overwrites DB)
  const [industrySector, setIndustrySector] = useState("");
  const [subIndustry, setSubIndustry] = useState("");
  const [designation, setDesignation] = useState("");
  const [country, setCountry] = useState("India");
  const [stateName, setStateName] = useState("");
  const [city, setCity] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [businessType, setBusinessType] = useState("");

  // B. Compliance Domains (No silent auto-selection — user explicitly selects or clicks Suggest)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [domainSearch, setDomainSearch] = useState("");
  const [customRequirement, setCustomRequirement] = useState("");

  // C. Additional Business & Conditional Operational Information
  const [businessActivities, setBusinessActivities] = useState("");
  const [operationType, setOperationType] = useState("Clinical & Institutional Operations");
  const [hasManufacturing, setHasManufacturing] = useState(false);
  const [mfgFacilityType, setMfgFacilityType] = useState("");
  const [handlesHazardousMaterials, setHandlesHazardousMaterials] = useState(false);
  const [hazardousMaterialDetails, setHazardousMaterialDetails] = useState("");
  const [multiStateOperations, setMultiStateOperations] = useState(false);
  const [operatingStates, setOperatingStates] = useState("");
  const [importExport, setImportExport] = useState(false);
  const [tradeActivities, setTradeActivities] = useState("");
  const [multipleBranches, setMultipleBranches] = useState(false);
  const [healthcareFacilityClass, setHealthcareFacilityClass] = useState("Private Multi-Specialty Hospitals (51–200 Beds)");
  const [healthcareOps, setHealthcareOps] = useState<string[]>(["IPD & Clinical Care", "Biomedical Waste", "Pharmacy"]);
  const [assessmentScope, setAssessmentScope] = useState(ASSESSMENT_SCOPES[0]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "corporate-financial": true,
    "workforce-factory-ehs": true,
    "licensing-certifications": false,
    "industry-regulatory": true,
    "digital-ip-esg": false,
    "trade-supply-local": false,
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync strictly from the logged-in organization's actual profile (resolves profile drift)
  useEffect(() => {
    const rawInd = company?.industrySector || user?.industry || "";
    const matchedInd =
      Object.keys(INDUSTRY_SUBINDUSTRY_MAP).find((k) =>
        k.toLowerCase().includes(rawInd.toLowerCase().split(" ")[0] || "___")
      ) ||
      rawInd ||
      "Healthcare & Pharmaceuticals";

    const sub = company?.subIndustry || INDUSTRY_SUBINDUSTRY_MAP[matchedInd]?.[0] || "";
    const ops = (company?.businessOperations || []).join(", ");

    setIndustrySector(matchedInd);
    setSubIndustry(sub);
    setDesignation(user?.designation || "");
    setCountry(company?.country || "India");
    setStateName(company?.state || "");
    setCity(company?.city || "");
    setEmployeeCount(company?.employeeCount != null ? String(company.employeeCount) : "");
    setCompanySize(company?.companySize || "");
    setBusinessType(company?.businessRegistrationType || BUSINESS_TYPES[0]);
    if (ops) setBusinessActivities(ops);

    const isHc = /health|hospital|pharma|clinic|diagnostic/i.test(`${matchedInd} ${company?.companyName || ""}`);
    setOperationType(isHc ? "Clinical & Hospital Operations" : "Production & Corporate Operations");

    // Restore previously saved domain selections if regenerating an existing checklist
    if (existingProfile?.selectedCategories?.length && selectedCategories.length === 0) {
      setSelectedCategories(existingProfile.selectedCategories);
    }
  }, [user, company, existingProfile]);

  const isHealthcareSelected = useMemo(
    () => /health|hospital|diagnostic|clinic|pharma/i.test(`${industrySector} ${subIndustry}`),
    [industrySector, subIndustry]
  );

  const subIndustryOptions = useMemo(() => {
    const list = INDUSTRY_SUBINDUSTRY_MAP[industrySector] || [];
    if (subIndustry && !list.includes(subIndustry)) return [subIndustry, ...list];
    return list;
  }, [industrySector, subIndustry]);

  const applyRecommendedDomains = () => {
    const base = [
      "Corporate & Business Compliance",
      "Tax & Financial Compliance",
      "Labour & Employment Compliance",
      "Licensing, Registration & Certifications",
      "Cybersecurity & Data Privacy Compliance",
    ];
    if (isHealthcareSelected) {
      base.push(
        "Environmental Compliance",
        "Fire & Emergency Safety Compliance",
        "Industry-Specific Regulatory Compliance",
        "Health & Safety Compliance (EHS)"
      );
    } else {
      base.push(
        "Factory & Industrial Compliance",
        "Environmental Compliance",
        "Health & Safety Compliance (EHS)",
        "Fire & Emergency Safety Compliance"
      );
    }
    if (handlesHazardousMaterials) base.push("Explosives & Hazardous Materials Compliance");
    if (importExport) base.push("Import, Export & International Trade Compliance");
    setSelectedCategories(Array.from(new Set(base)));
  };

  const filteredGroups = useMemo(() => {
    const q = domainSearch.trim().toLowerCase();
    if (!q) return COMPLIANCE_DOMAIN_GROUPS;
    return COMPLIANCE_DOMAIN_GROUPS.map((grp) => ({
      ...grp,
      domains: grp.domains.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          grp.groupTitle.toLowerCase().includes(q) ||
          d.subDomains.some((s) => s.toLowerCase().includes(q))
      ),
    })).filter((grp) => grp.domains.length > 0);
  }, [domainSearch]);

  const toggleGroupSelection = (group: ComplianceDomainGroup, selectAll: boolean) => {
    const names = group.domains.map((d) => d.name);
    setSelectedCategories((prev) =>
      selectAll ? Array.from(new Set([...prev, ...names])) : prev.filter((item) => !names.includes(item))
    );
  };

  const toggleDomain = (domain: string) => {
    setSelectedCategories((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const toggleHealthcareOp = (op: string) => {
    setHealthcareOps((prev) => (prev.includes(op) ? prev.filter((x) => x !== op) : [...prev, op]));
  };

  const employeeThresholdHints = useMemo(() => {
    const n = Number(employeeCount) || 0;
    const hints: string[] = [];
    if (n >= 10) hints.push("POSH Internal Committee (≥10 employees) & ESIC (≥10 in notified states)");
    if (n >= 20) hints.push("EPF Act 1952 & Payment of Bonus Act (≥20 employees)");
    if (n >= 50) hints.push("Factories / Establishment Welfare & Safety Committee thresholds");
    return hints;
  }, [employeeCount]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!industrySector.trim()) {
      setErrorMsg("Please verify your Industry Sector before generating the checklist.");
      return;
    }
    if (!stateName.trim()) {
      setErrorMsg("Please enter your Registered State / Jurisdiction for state-specific statutory rules.");
      return;
    }
    if (selectedCategories.length === 0 && !customRequirement.trim()) {
      setErrorMsg("Please explicitly select at least one compliance domain (or click 'Suggest Domains for Industry') before generating.");
      return;
    }

    const enrichedActivities = [
      businessActivities,
      isHealthcareSelected ? `Healthcare: ${healthcareFacilityClass} (${healthcareOps.join(", ")})` : "",
      hasManufacturing && mfgFacilityType ? `Manufacturing: ${mfgFacilityType}` : "",
      handlesHazardousMaterials && hazardousMaterialDetails ? `Hazardous: ${hazardousMaterialDetails}` : "",
      multiStateOperations && operatingStates ? `Multi-State: ${operatingStates}` : "",
      importExport && tradeActivities ? `Trade: ${tradeActivities}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    setIsGenerating(true);
    try {
      const res = await fetch("/api/compliance/generate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: company?.companyName || user?.companyName,
          industrySector,
          subIndustry: isHealthcareSelected ? healthcareFacilityClass : subIndustry,
          designation,
          country,
          state: stateName,
          city,
          employeeCount: employeeCount ? Number(employeeCount) : null,
          companySize,
          businessRegistrationType: businessType,
          businessActivities: enrichedActivities,
          operationType,
          hasManufacturing,
          handlesHazardousMaterials,
          multiStateOperations,
          importExport,
          multipleBranches,
          selectedCategories,
          customRequirement,
          assessmentScope,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.checklist) {
        const mode: "healthcare" | "factory" | "other" = isHealthcareSelected
          ? "healthcare"
          : /manufactur|factory|industrial|chemical|firework|textile|auto/i.test(industrySector)
            ? "factory"
            : "other";

        // Collect primary location + any additional multi-state locations
        const targetStates = [stateName.trim()];
        if (multiStateOperations && operatingStates.trim()) {
          operatingStates
            .split(/[,;\n]+/)
            .map((s) => s.trim())
            .filter((s) => s && !targetStates.some((t) => t.toLowerCase() === s.toLowerCase()))
            .forEach((s) => targetStates.push(s));
        }

        const existingItems: any[] = Array.isArray(json.checklist.items) ? json.checklist.items : [];
        const existingTitles = new Set(existingItems.map((it) => String(it.title || "").toLowerCase()));
        const locationChecklistItems: any[] = [];

        targetStates.forEach((st) => {
          const locTemplates = getLocationSpecificTemplates(
            { country, state: st, city, industrySector, subIndustry },
            mode
          );
          locTemplates.forEach((lt) => {
            if (existingTitles.has(lt.complianceName.toLowerCase())) return;
            existingTitles.add(lt.complianceName.toLowerCase());
            locationChecklistItems.push({
              ruleId: lt.templateId,
              title: lt.complianceName,
              category: `${lt.jurisdictionLabel} · ${lt.department}`,
              legislation: `${lt.actAndRule} (${lt.sectionRef})`,
              authority: lt.regulatoryAuthority,
              jurisdiction: lt.jurisdictionLabel,
              frequency: lt.defaultPeriodicity,
              deadline: lt.defaultDueRule,
              priority: lt.riskClassification,
              status: "Pending",
              owner: lt.responsibleRole,
              evidenceRequired: lt.evidenceRequirement,
              applicabilityExplanation: `Location-specific statutory obligation triggered by operating in ${lt.jurisdictionLabel} under ${lt.regulatoryAuthority}.`,
              verifiedStatutoryRule: lt.verifiedStatutoryRule,
            });
          });
        });

        onGenerated({
          ...json.checklist,
          items: [...locationChecklistItems, ...existingItems],
          icpProfile: {
            ...(json.checklist.icpProfile || {}),
            companyName: company?.companyName || user?.companyName,
            industrySector,
            subIndustry: isHealthcareSelected ? healthcareFacilityClass : subIndustry,
            businessType,
            country,
            state: stateName,
            city,
            employeeCount: employeeCount ? Number(employeeCount) : null,
            selectedCategories,
            assessmentScope,
            generatedAt: new Date().toISOString(),
          },
        });
      } else {
        setErrorMsg(json.error || "Failed to generate personalized compliance checklist.");
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Network error generating compliance checklist.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <form
      onSubmit={handleGenerate}
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-left space-y-6"
    >
      {/* Header */}
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF1FF] border border-blue-200 text-[#0C2D9C] text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
            <SlidersHorizontal className="w-3 h-3" />
            <span>ICP Compliance Configuration Engine</span>
          </div>
          <h2 className="text-xl font-black text-[#0C1B3A] font-heading">
            Configure &amp; Generate Statutory Compliance Checklist
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 max-w-3xl">
            Verify your organization baseline, explicitly choose applicable compliance domains, answer conditional operational triggers, and review the configuration summary before generating.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ─── SECTION A: VERIFY ORGANIZATION & ROLE PROFILE ─── */}
      <section id="icp-sec-profile" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#0C2D9C] text-white text-xs font-black flex items-center justify-center">A</span>
            <h3 className="text-sm font-black text-[#0C1B3A]">Verify Organization &amp; Role Profile</h3>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700">
            <Building2 className="w-3.5 h-3.5 text-[#0C2D9C]" />
            Registered Org: <strong className="text-[#0C1B3A]">{company?.companyName || "Active Account"}</strong> (Read-Only Identity)
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/90 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Designation / Role</span>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g., Chief Compliance Officer"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Industry Sector *</span>
              <select
                value={industrySector}
                onChange={(e) => {
                  const next = e.target.value;
                  setIndustrySector(next);
                  const subs = INDUSTRY_SUBINDUSTRY_MAP[next] || [];
                  setSubIndustry(subs[0] || "");
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#0C1B3A] focus:outline-none focus:border-[#0C2D9C]"
              >
                {!Object.keys(INDUSTRY_SUBINDUSTRY_MAP).includes(industrySector) && industrySector && (
                  <option value={industrySector}>{industrySector}</option>
                )}
                {Object.keys(INDUSTRY_SUBINDUSTRY_MAP).map((ind) => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Sub-Industry / Classification</span>
              <select
                value={subIndustry}
                onChange={(e) => setSubIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#0C2D9C]"
              >
                {subIndustryOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Business Type</span>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#0C2D9C]"
              >
                {!BUSINESS_TYPES.includes(businessType) && businessType && (
                  <option value={businessType}>{businessType}</option>
                )}
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Country *</span>
              <select
                value={country}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  setCountry(nextCountry);
                  const states = getStatesForCountry(nextCountry);
                  if (states.length > 0) setStateName(states[0].label);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#0C2D9C]"
              >
                {!SUPPORTED_COUNTRIES.some((c) => c.label.toLowerCase() === country.toLowerCase()) && country && (
                  <option value={country}>{country}</option>
                )}
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.key} value={c.label}>{c.label}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">State / Jurisdiction *</span>
              {getStatesForCountry(country).length > 0 ? (
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#0C2D9C]"
                >
                  {!getStatesForCountry(country).some((s) => s.label.toLowerCase() === stateName.toLowerCase()) && stateName && (
                    <option value={stateName}>{stateName}</option>
                  )}
                  {getStatesForCountry(country).map((s) => (
                    <option key={s.key} value={s.label}>{s.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g., Tamil Nadu / Kerala"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
                />
              )}
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Vellore"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Employee Count</span>
              <input
                type="number"
                min={1}
                value={employeeCount}
                onChange={(e) => setEmployeeCount(e.target.value)}
                placeholder="e.g., 250"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold focus:outline-none focus:border-[#0C2D9C]"
              />
            </label>
          </div>

          {(() => {
            const jp = resolveJurisdictionProfile({ country, state: stateName, city });
            const mode: "healthcare" | "factory" | "other" = isHealthcareSelected
              ? "healthcare"
              : /manufactur|factory|industrial|chemical|firework|textile|auto/i.test(industrySector)
                ? "factory"
                : "other";
            const locCount = getLocationSpecificTemplates({ country, state: stateName, city, industrySector, subIndustry }, mode).length;
            return (
              <div className="px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-200 text-[11px] text-[#0C1B3A] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold text-[#0C2D9C]">Location-Specific Statutory Pack ({jp.displayLabel}):</span>{" "}
                  <span>{locCount} jurisdiction-specific obligations mapped to <strong>{jp.labourAuthority}</strong> &amp; <strong>{jp.spcbAuthority}</strong>.</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-[#0C2D9C] font-extrabold text-[10px]">
                  {jp.verifiedStatePack ? "Verified Jurisdiction Pack" : "Local Validation Flagged"}
                </span>
              </div>
            );
          })()}

          {employeeThresholdHints.length > 0 && (
            <div className="px-3 py-2 rounded-xl bg-[#EAF1FF]/70 border border-blue-200 text-[11px] text-[#0C2D9C] font-semibold">
              <strong>Threshold Applicability Detected ({employeeCount} employees):</strong> {employeeThresholdHints.join(" · ")}
            </div>
          )}
        </div>
      </section>

      {/* ─── SECTION B: COMPLIANCE DOMAIN SELECTION ─── */}
      <section id="icp-sec-domains" className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#0C2D9C] text-white text-xs font-black flex items-center justify-center">B</span>
            <div>
              <h3 className="text-sm font-black text-[#0C1B3A]">
                Compliance Domain Selection ({selectedCategories.length} selected)
              </h3>
              <p className="text-[11px] text-slate-500">
                Explicitly select applicable compliance domains below — nothing is silently forced.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={applyRecommendedDomains}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#0C2D9C] hover:bg-[#0C2D9C] hover:text-white text-xs font-extrabold transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Suggest Domains for Industry</span>
            </button>
            {selectedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Search across domains */}
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={domainSearch}
            onChange={(e) => setDomainSearch(e.target.value)}
            placeholder="Search domains, statutes, or example obligations..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#0C2D9C]"
          />
        </div>

        {/* Selected Domain Summary Pills */}
        {selectedCategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-[#F8FAFD] border border-blue-200/70">
            {selectedCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => toggleDomain(cat)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0C2D9C] text-white text-[10px] font-bold hover:bg-rose-600 transition-colors"
                title="Click to remove"
              >
                <span>{cat}</span>
                <span className="opacity-75">×</span>
              </button>
            ))}
          </div>
        )}

        {/* Collapsible Domain Groups */}
        <div className="space-y-2.5">
          {filteredGroups.map((grp) => {
            const isOpen = !!expandedGroups[grp.groupId];
            const selectedInGroup = grp.domains.filter((d) => selectedCategories.includes(d.name)).length;
            const allSelected = selectedInGroup === grp.domains.length && grp.domains.length > 0;

            return (
              <div key={grp.groupId} className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                <div className="px-4 py-3 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedGroups((prev) => ({ ...prev, [grp.groupId]: !isOpen }))}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#0C2D9C] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#0C1B3A]">{grp.groupTitle}</div>
                      <div className="text-[10px] text-slate-500 truncate">{grp.groupSubtitle}</div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#0C2D9C] text-[10px] font-extrabold tabular-nums">
                      {selectedInGroup}/{grp.domains.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleGroupSelection(grp, !allSelected)}
                      className="text-[11px] font-bold text-[#0C2D9C] hover:underline"
                    >
                      {allSelected ? "Clear Group" : "Select All"}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="p-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {grp.domains.map((dom) => {
                      const active = selectedCategories.includes(dom.name);
                      return (
                        <button
                          key={dom.name}
                          type="button"
                          onClick={() => toggleDomain(dom.name)}
                          className={`text-left p-3.5 rounded-xl border transition-all space-y-1.5 ${
                            active
                              ? "bg-[#EAF1FF]/55 border-[#0C2D9C] shadow-2xs"
                              : "bg-white border-slate-200 hover:border-blue-300"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#0C1B3A]">{dom.name}</span>
                            {active ? (
                              <CheckSquare className="w-4 h-4 text-[#0C2D9C] shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug">{dom.description}</p>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {dom.subDomains.map((sub) => (
                              <span
                                key={sub}
                                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[9px] font-bold text-slate-600"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── SECTION C: ADDITIONAL BUSINESS & CONDITIONAL OPERATIONAL QUESTIONS ─── */}
      <section id="icp-sec-ops" className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-[#0C2D9C] text-white text-xs font-black flex items-center justify-center">C</span>
          <h3 className="text-sm font-black text-[#0C1B3A]">Additional Business &amp; Operational Characteristics</h3>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/90 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Major Business Activities</span>
              <input
                type="text"
                value={businessActivities}
                onChange={(e) => setBusinessActivities(e.target.value)}
                placeholder="e.g., Multi-Specialty Hospital Care, Diagnostics"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Type of Operations</span>
              <input
                type="text"
                value={operationType}
                onChange={(e) => setOperationType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Assessment Scope</span>
              <select
                value={assessmentScope}
                onChange={(e) => setAssessmentScope(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#0C2D9C]"
              >
                {ASSESSMENT_SCOPES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Conditional Healthcare Establishment Questions */}
          {isHealthcareSelected && (
            <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-3">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#0C2D9C]">
                Healthcare Establishment Configuration
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Healthcare Classification</span>
                  <select
                    value={healthcareFacilityClass}
                    onChange={(e) => setHealthcareFacilityClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 font-semibold"
                  >
                    {INDUSTRY_SUBINDUSTRY_MAP["Healthcare & Pharmaceuticals"].slice(0, 4).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="font-bold text-slate-700">Active Clinical &amp; Support Operations</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["IPD & Clinical Care", "OT & ICU", "Biomedical Waste", "Pharmacy / NDPS", "Radiology / AERB", "Blood Bank", "Telemedicine / ABDM"].map(
                      (op) => {
                        const on = healthcareOps.includes(op);
                        return (
                          <button
                            key={op}
                            type="button"
                            onClick={() => toggleHealthcareOp(op)}
                            className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-colors ${
                              on
                                ? "bg-[#0C2D9C] text-white border-[#0C2D9C]"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0C2D9C]"
                            }`}
                          >
                            {op}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Operational Toggles + Conditional Follow-Ups */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              { label: "Manufacturing / Plant Facilities", checked: hasManufacturing, set: setHasManufacturing },
              { label: "Hazardous Materials / Medical Gas / Explosives", checked: handlesHazardousMaterials, set: setHandlesHazardousMaterials },
              { label: "Multiple State Operations", checked: multiStateOperations, set: setMultiStateOperations },
              { label: "Import / Export Trade Activities", checked: importExport, set: setImportExport },
              { label: "Multiple Branches / Campuses", checked: multipleBranches, set: setMultipleBranches },
            ].map((flag) => (
              <label
                key={flag.label}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                  flag.checked ? "bg-[#EAF1FF]/60 border-[#0C2D9C]" : "bg-white border-slate-200"
                }`}
              >
                <span className="font-bold text-[#0C1B3A]">{flag.label}</span>
                <input
                  type="checkbox"
                  checked={flag.checked}
                  onChange={(e) => flag.set(e.target.checked)}
                  className="w-4 h-4 accent-[#0C2D9C]"
                />
              </label>
            ))}
          </div>

          {/* Conditional Follow-up Inputs */}
          {(hasManufacturing || handlesHazardousMaterials || multiStateOperations || importExport) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200/70">
              {hasManufacturing && (
                <label className="space-y-1">
                  <span className="font-bold text-[#0C2D9C]">Manufacturing Facility Type &amp; Operations</span>
                  <input
                    type="text"
                    value={mfgFacilityType}
                    onChange={(e) => setMfgFacilityType(e.target.value)}
                    placeholder="e.g., Assembly Plant, Boiler, ETP/STP, Shift Operations"
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white"
                  />
                </label>
              )}
              {handlesHazardousMaterials && (
                <label className="space-y-1">
                  <span className="font-bold text-[#0C2D9C]">Hazardous / Controlled Materials &amp; Storage</span>
                  <input
                    type="text"
                    value={hazardousMaterialDetails}
                    onChange={(e) => setHazardousMaterialDetails(e.target.value)}
                    placeholder="e.g., Medical Oxygen Manifold, Chemical Storage, PESO"
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white"
                  />
                </label>
              )}
              {multiStateOperations && (
                <label className="space-y-1">
                  <span className="font-bold text-[#0C2D9C]">Operating States / Locations</span>
                  <input
                    type="text"
                    value={operatingStates}
                    onChange={(e) => setOperatingStates(e.target.value)}
                    placeholder="e.g., Tamil Nadu, Karnataka, Maharashtra"
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white"
                  />
                </label>
              )}
              {importExport && (
                <label className="space-y-1">
                  <span className="font-bold text-[#0C2D9C]">Import / Export Trade Activities</span>
                  <input
                    type="text"
                    value={tradeActivities}
                    onChange={(e) => setTradeActivities(e.target.value)}
                    placeholder="e.g., Medical Device Imports, IEC, Customs, FEMA"
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white"
                  />
                </label>
              )}
            </div>
          )}

          <label className="block space-y-1">
            <span className="font-bold text-slate-700">Custom Statutory Requirement or Notes (Optional)</span>
            <input
              type="text"
              value={customRequirement}
              onChange={(e) => setCustomRequirement(e.target.value)}
              placeholder="Any additional statute, state rule, or audit focus area..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#0C2D9C]"
            />
          </label>
        </div>
      </section>

      {/* ─── SECTION D: PRE-GENERATION CONFIGURATION SUMMARY ─── */}
      <section className="p-4 rounded-2xl bg-[#F8FAFD] border border-blue-200 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0C2D9C]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-[#0C1B3A]">
              D. Pre-Generation Configuration Summary
            </h3>
          </div>
          <span className="text-[10px] font-bold text-[#0C2D9C]">Verify before generating</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Organization</span>
              <a href="#icp-sec-profile" className="text-[#0C2D9C] inline-flex items-center gap-0.5 hover:underline">
                <Edit3 className="w-2.5 h-2.5" /> Edit
              </a>
            </div>
            <div className="font-extrabold text-[#0C1B3A] truncate">{company?.companyName || "Active Org"}</div>
            <div className="text-[10px] text-slate-500 truncate">{industrySector} · {isHealthcareSelected ? healthcareFacilityClass : subIndustry}</div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Location &amp; Scale</span>
              <a href="#icp-sec-profile" className="text-[#0C2D9C] inline-flex items-center gap-0.5 hover:underline">
                <Edit3 className="w-2.5 h-2.5" /> Edit
              </a>
            </div>
            <div className="font-extrabold text-[#0C1B3A] truncate">
              {[city, stateName, country].filter(Boolean).join(", ") || "India"}
            </div>
            <div className="text-[10px] text-slate-500">
              {employeeCount ? `${employeeCount} Employees` : "Headcount not set"} · {businessType}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Selected Domains</span>
              <a href="#icp-sec-domains" className="text-[#0C2D9C] inline-flex items-center gap-0.5 hover:underline">
                <Edit3 className="w-2.5 h-2.5" /> Edit
              </a>
            </div>
            <div className="font-extrabold text-[#0C1B3A]">{selectedCategories.length} Domains Selected</div>
            <div className="text-[10px] text-slate-500 truncate">
              {selectedCategories.slice(0, 2).join(", ") || "None selected yet"}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Scope &amp; Triggers</span>
              <a href="#icp-sec-ops" className="text-[#0C2D9C] inline-flex items-center gap-0.5 hover:underline">
                <Edit3 className="w-2.5 h-2.5" /> Edit
              </a>
            </div>
            <div className="font-extrabold text-[#0C1B3A] truncate">{assessmentScope}</div>
            <div className="text-[10px] text-slate-500 truncate">
              {[
                hasManufacturing && "Manufacturing",
                handlesHazardousMaterials && "Hazardous",
                multiStateOperations && "Multi-State",
                importExport && "Exim",
                multipleBranches && "Multi-Branch",
              ]
                .filter(Boolean)
                .join(" · ") || "Standard Single-Site Operations"}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0C2D9C]" />
            <span>Preserves existing completed statuses, notes, and Jira issue references.</span>
          </div>
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white text-xs font-extrabold shadow-sm hover:opacity-95 disabled:opacity-50 transition-all"
          >
            {isGenerating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{isGenerating ? "Generating Checklist..." : "Generate Statutory Compliance Checklist"}</span>
          </button>
        </div>
      </section>
    </form>
  );
};
