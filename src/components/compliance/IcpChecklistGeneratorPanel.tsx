// src/components/compliance/IcpChecklistGeneratorPanel.tsx
import React, { useState, useEffect, useMemo } from "react";
import { Sparkles, Search, CheckSquare, Square, RefreshCw, AlertCircle, SlidersHorizontal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { COMPLIANCE_DOMAIN_OPTIONS } from "./ComplianceEnquirySection";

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
  compactHeader?: boolean;
}

export const IcpChecklistGeneratorPanel: React.FC<IcpChecklistGeneratorPanelProps> = ({
  onGenerated,
}) => {
  const { user, company } = useAuth();

  // A. Pre-populated organization information
  const [industrySector, setIndustrySector] = useState("");
  const [subIndustry, setSubIndustry] = useState("");
  const [designation, setDesignation] = useState("");
  const [country, setCountry] = useState("India");
  const [stateName, setStateName] = useState("");
  const [city, setCity] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [businessType, setBusinessType] = useState("");

  // B. 20 Selectable Compliance Domains
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [domainSearch, setDomainSearch] = useState("");
  const [customRequirement, setCustomRequirement] = useState("");

  // C. Additional Business Information (8 questions)
  const [businessActivities, setBusinessActivities] = useState("");
  const [operationType, setOperationType] = useState("Production & Corporate Operations");
  const [hasManufacturing, setHasManufacturing] = useState(false);
  const [handlesHazardousMaterials, setHandlesHazardousMaterials] = useState(false);
  const [multiStateOperations, setMultiStateOperations] = useState(false);
  const [importExport, setImportExport] = useState(false);
  const [multipleBranches, setMultipleBranches] = useState(false);
  const [assessmentScope, setAssessmentScope] = useState(ASSESSMENT_SCOPES[0]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const ind = company?.industrySector || user?.industry || "";
    const sub = company?.subIndustry || "";
    const ops = (company?.businessOperations || []).join(", ");
    setIndustrySector(ind);
    setSubIndustry(sub);
    setDesignation(user?.designation || "");
    setCountry(company?.country || "India");
    setStateName(company?.state || "");
    setCity(company?.city || "");
    setEmployeeCount(company?.employeeCount != null ? String(company.employeeCount) : "");
    setCompanySize(company?.companySize || "");
    setBusinessType(company?.businessRegistrationType || "");
    if (ops) setBusinessActivities(ops);

    const combined = `${ind} ${sub} ${ops}`.toLowerCase();
    const isMfg = /manufactur|factory|plant|firework|explosive|pharma|auto/.test(combined);
    const isHaz = /firework|explosive|pyrotechnic|chemical|hazardous/.test(combined);
    setHasManufacturing(isMfg);
    setHandlesHazardousMaterials(isHaz);
    if (/import|export|trade/.test(combined)) setImportExport(true);

    // Pre-select ICP-relevant defaults on first load if none chosen yet
    if (selectedCategories.length === 0) {
      const defaults = [
        "Corporate & Business Compliance",
        "Tax & Financial Compliance",
        "Labour & Employment Compliance",
        "Licensing, Registration & Certifications",
        "Cybersecurity & Data Privacy Compliance",
      ];
      if (isMfg) {
        defaults.push(
          "Factory & Industrial Compliance",
          "Environmental Compliance",
          "Health & Safety Compliance (EHS)",
          "Fire & Emergency Safety Compliance"
        );
      }
      if (isHaz) {
        defaults.push("Explosives & Hazardous Materials Compliance");
      }
      if (/bank|nbfc|fintech|financial|pharma/.test(combined)) {
        defaults.push("Industry-Specific Regulatory Compliance", "Sector-Specific Regulatory Reporting");
      }
      setSelectedCategories(defaults);
    }
  }, [user, company]);

  const showHazardousConditional = useMemo(() => {
    const text = `${industrySector} ${subIndustry} ${businessActivities}`.toLowerCase();
    return (
      hasManufacturing ||
      handlesHazardousMaterials ||
      /manufactur|firework|explosive|chemical|pharma|industrial|factory/.test(text) ||
      selectedCategories.includes("Explosives & Hazardous Materials Compliance")
    );
  }, [industrySector, subIndustry, businessActivities, hasManufacturing, handlesHazardousMaterials, selectedCategories]);

  const filteredDomains = useMemo(() => {
    if (!domainSearch.trim()) return COMPLIANCE_DOMAIN_OPTIONS;
    const q = domainSearch.toLowerCase();
    return COMPLIANCE_DOMAIN_OPTIONS.filter((d) => d.toLowerCase().includes(q));
  }, [domainSearch]);

  const toggleDomain = (domain: string) => {
    setSelectedCategories((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedCategories.length === 0 && !customRequirement.trim()) {
      setErrorMsg("Please select at least one compliance domain or enter custom requirements.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await fetch("/api/compliance/generate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: company?.companyName || user?.companyName,
          industrySector,
          subIndustry,
          designation,
          country,
          state: stateName,
          city,
          employeeCount: employeeCount ? Number(employeeCount) : null,
          companySize,
          businessRegistrationType: businessType,
          businessActivities,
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
        onGenerated(json.checklist);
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
      <div className="border-b border-slate-100 pb-4">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#0C2D9C] text-[10px] font-extrabold uppercase tracking-wider mb-2">
          <SlidersHorizontal className="w-3 h-3" />
          <span>ICP Compliance Configuration Engine</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
          Generate Your Personalized Compliance Checklist
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
          Tell us what compliance requirements you want to evaluate. Our intelligent compliance engine will identify relevant statutory obligations based on your organization profile, industry, location and operations.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* A. Pre-populated Organization Information */}
      <div className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-[#0C2D9C]">
          A. Verify Organization &amp; Role Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Designation / Role</label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g., CEO, CFO, HR Manager"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Industry</label>
            <input
              type="text"
              value={industrySector}
              onChange={(e) => setIndustrySector(e.target.value)}
              placeholder="e.g., Manufacturing, Banking, IT"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Sub-industry</label>
            <input
              type="text"
              value={subIndustry}
              onChange={(e) => setSubIndustry(e.target.value)}
              placeholder="e.g., Fireworks Manufacturing, SaaS"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Business Type</label>
            <input
              type="text"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              placeholder="e.g., Private Limited, LLP"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Country</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">State</label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="e.g., Tamil Nadu, Maharashtra"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Sivakasi, Chennai"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Employee Count</label>
            <input
              type="number"
              min={1}
              value={employeeCount}
              onChange={(e) => setEmployeeCount(e.target.value)}
              placeholder="e.g., 250"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* B. What type of compliance are you looking for? */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-[#0C2D9C]">
              B. What type of compliance are you looking for?
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Select the compliance domains to evaluate ({selectedCategories.length} of {COMPLIANCE_DOMAIN_OPTIONS.length} selected)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={domainSearch}
                onChange={(e) => setDomainSearch(e.target.value)}
                placeholder="Search domains..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategories([...COMPLIANCE_DOMAIN_OPTIONS])}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#0C2D9C] hover:bg-blue-100 text-[11px] font-bold"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategories([])}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-[11px] font-bold"
            >
              Clear All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {filteredDomains.map((domain) => {
            const checked = selectedCategories.includes(domain);
            return (
              <button
                key={domain}
                type="button"
                onClick={() => toggleDomain(domain)}
                className={`flex items-start gap-2 p-2.5 rounded-xl border text-left text-xs transition-all ${
                  checked
                    ? "bg-blue-50/80 border-blue-300 text-[#0C2D9C] font-bold"
                    : "bg-white border-slate-200 text-slate-700 hover:border-blue-200"
                }`}
              >
                {checked ? (
                  <CheckSquare className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                )}
                <span className="leading-snug">{domain}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Other / Custom Compliance Requirements (Optional)
          </label>
          <input
            type="text"
            value={customRequirement}
            onChange={(e) => setCustomRequirement(e.target.value)}
            placeholder="Specify any additional industry-specific or custom compliance requirement..."
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
          />
        </div>
      </div>

      {/* C. Additional Business Information */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <h3 className="text-xs font-black uppercase tracking-wider text-[#0C2D9C]">
          C. Additional Business &amp; Operational Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              1. What are your major business activities?
            </label>
            <input
              type="text"
              value={businessActivities}
              onChange={(e) => setBusinessActivities(e.target.value)}
              placeholder="e.g., Manufacturing, Packaging, Distribution"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              2. What type of operations does your company conduct?
            </label>
            <input
              type="text"
              value={operationType}
              onChange={(e) => setOperationType(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              8. Preferred compliance assessment scope
            </label>
            <select
              value={assessmentScope}
              onChange={(e) => setAssessmentScope(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:border-blue-500 bg-white"
            >
              {ASSESSMENT_SCOPES.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hasManufacturing}
              onChange={(e) => setHasManufacturing(e.target.checked)}
            />
            <span>3. Operates manufacturing facilities</span>
          </label>

          {showHazardousConditional && (
            <label className="flex items-center gap-2 p-2.5 rounded-xl border border-amber-200 bg-amber-50/60 text-xs font-semibold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={handlesHazardousMaterials}
                onChange={(e) => setHandlesHazardousMaterials(e.target.checked)}
              />
              <span>4. Handles explosives or hazardous materials</span>
            </label>
          )}

          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={multiStateOperations}
              onChange={(e) => setMultiStateOperations(e.target.checked)}
            />
            <span>5. Operates across multiple states</span>
          </label>

          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={importExport}
              onChange={(e) => setImportExport(e.target.checked)}
            />
            <span>6. Imports or exports products / services</span>
          </label>

          <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={multipleBranches}
              onChange={(e) => setMultipleBranches(e.target.checked)}
            />
            <span>7. Has multiple branches or facilities</span>
          </label>
        </div>
      </div>

      {/* D. Generate Button */}
      <div className="pt-2 border-t border-slate-100 flex justify-end">
        <button
          type="submit"
          disabled={isGenerating}
          className="px-6 py-3.5 bg-[#0C2D9C] hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-xs font-bold tracking-wide shadow-md shadow-blue-600/20 transition-all flex items-center gap-2"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Evaluating ICP &amp; Statutory Obligations...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate My Personalized Compliance Checklist</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
