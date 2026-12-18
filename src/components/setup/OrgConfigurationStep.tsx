// src/components/setup/OrgConfigurationStep.tsx
// Module 1: Organization Configuration — Legal identity, jurisdiction, statutory IDs & financial year.

import type { OrgConfigData } from "@/hooks/useOrganizationSetup";
import { HEALTHCARE_FACILITY_CLASSIFICATIONS, type HealthcareFacilityKey } from "@/data/healthcareComplianceCatalogue";
import { Building2, Globe, Calendar, Landmark } from "lucide-react";

interface Props {
  data: OrgConfigData;
  onChange: (next: OrgConfigData) => void;
}

const ENTITY_TYPES = [
  "Private Limited Company (Pvt Ltd)",
  "Public Limited Company (Ltd)",
  "Limited Liability Partnership (LLP)",
  "Partnership Firm",
  "Trust / Society / Section 8 Company",
  "Sole Proprietorship",
  "Government / Statutory Body",
];

const TURNOVER_BANDS = [
  "Under ₹5 Cr",
  "₹5 Cr – ₹25 Cr",
  "₹25 Cr – ₹100 Cr",
  "₹100 Cr – ₹500 Cr",
  "Above ₹500 Cr",
];

export function OrgConfigurationStep({ data, onChange }: Props) {
  const update = <K extends keyof OrgConfigData>(key: K, val: OrgConfigData[K]) => {
    onChange({ ...data, [key]: val });
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h2 className="text-lg font-black text-[#0C1B3A]">1. Organization Configuration</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure your legal entity identity, statutory tax/corporate identifiers, jurisdiction, and financial year baseline.
        </p>
      </div>

      {/* Legal Identity & Identifiers */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <Building2 className="w-4 h-4 text-[#2457D6]" />
          <span>Legal Entity &amp; Statutory Identifiers</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Legal Organization Name *</span>
            <input
              type="text"
              value={data.legalName}
              onChange={(e) => update("legalName", e.target.value)}
              placeholder="e.g., CMC Hospitals Pvt Ltd"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Trade / Brand Name</span>
            <input
              type="text"
              value={data.tradeName}
              onChange={(e) => update("tradeName", e.target.value)}
              placeholder="Public operating name"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Legal Entity Structure *</span>
            <select
              value={data.registrationType}
              onChange={(e) => update("registrationType", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#2457D6]"
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">CIN / Trust / LLPIN Registration No.</span>
            <input
              type="text"
              value={data.cinOrRegNo}
              onChange={(e) => update("cinOrRegNo", e.target.value.toUpperCase())}
              placeholder="e.g., U85110TN2020PTC123456"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Corporate PAN</span>
            <input
              type="text"
              value={data.panNumber}
              onChange={(e) => update("panNumber", e.target.value.toUpperCase())}
              placeholder="e.g., AAACC1234F"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Primary GSTIN</span>
            <input
              type="text"
              value={data.gstinPrimary}
              onChange={(e) => update("gstinPrimary", e.target.value.toUpperCase())}
              placeholder="e.g., 33AAACC1234F1Z5"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono focus:outline-none focus:border-[#2457D6]"
            />
          </label>
        </div>
      </div>

      {/* Jurisdiction & Sector Classification */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <Globe className="w-4 h-4 text-[#2457D6]" />
          <span>Jurisdiction, Sector &amp; Scale</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Country</span>
            <input
              type="text"
              value={data.country}
              onChange={(e) => update("country", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Registered State / Jurisdiction *</span>
            <input
              type="text"
              value={data.state}
              onChange={(e) => update("state", e.target.value)}
              placeholder="e.g., Tamil Nadu"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">City</span>
            <input
              type="text"
              value={data.city}
              onChange={(e) => update("city", e.target.value)}
              placeholder="e.g., Vellore"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Active Industry Sector</span>
            <input
              type="text"
              value={data.industrySector}
              readOnly
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 font-bold cursor-not-allowed"
            />
          </label>

          {data.industryMode === "healthcare" ? (
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Healthcare Facility Classification</span>
              <select
                value={data.facilityClassification}
                onChange={(e) => update("facilityClassification", e.target.value as HealthcareFacilityKey)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#2457D6]"
              >
                {HEALTHCARE_FACILITY_CLASSIFICATIONS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.name} ({f.bedCapacityOrScope})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="space-y-1">
              <span className="font-bold text-slate-700">Sub-Industry / Specialization</span>
              <input
                type="text"
                value={data.subIndustry}
                onChange={(e) => update("subIndustry", e.target.value)}
                placeholder="e.g., Automotive Components, Fireworks, Textiles"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
              />
            </label>
          )}

          <label className="space-y-1">
            <span className="font-bold text-slate-700">Official Website</span>
            <input
              type="text"
              value={data.officialWebsite}
              onChange={(e) => update("officialWebsite", e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#2457D6]"
            />
          </label>
        </div>
      </div>

      {/* Financial Year & Workforce Thresholds */}
      <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#102D78]">
          <Calendar className="w-4 h-4 text-[#2457D6]" />
          <span>Workforce Thresholds &amp; Financial Year</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Total Workforce / Employees</span>
            <input
              type="number"
              min={1}
              value={data.employeeCount}
              onChange={(e) => update("employeeCount", Number(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold focus:outline-none focus:border-[#2457D6]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700">Annual Turnover Band</span>
            <select
              value={data.annualTurnoverBand}
              onChange={(e) => update("annualTurnoverBand", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#2457D6]"
            >
              {TURNOVER_BANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Landmark className="w-3.5 h-3.5 text-[#2457D6]" /> Financial Year Start Month
            </span>
            <select
              value={data.fyStartMonth}
              onChange={(e) => update("fyStartMonth", Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold focus:outline-none focus:border-[#2457D6]"
            >
              <option value={4}>April (Indian Statutory FY: Apr–Mar)</option>
              <option value={1}>January (Calendar Year: Jan–Dec)</option>
              <option value={7}>July (Jul–Jun)</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
