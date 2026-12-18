// src/components/setup/MasterDataStep.tsx
// Module 2: Master Data Collection — Facilities/Campuses, Departments & Statutory Registrations.

import { useState } from "react";
import type {
  FacilityItem,
  DepartmentItem,
  StatutoryRegItem,
} from "@/hooks/useOrganizationSetup";
import type { FunctionCategoryMeta } from "@/data/functionComplianceCatalogue";
import { Building, Layers, FileBadge, Plus, Trash2 } from "lucide-react";

interface Props {
  industryMode: "healthcare" | "factory" | "other";
  activeFunctions: FunctionCategoryMeta[];
  facilities: FacilityItem[];
  departments: DepartmentItem[];
  registrations: StatutoryRegItem[];
  onChangeFacilities: (next: FacilityItem[]) => void;
  onChangeDepartments: (next: DepartmentItem[]) => void;
  onChangeRegistrations: (next: StatutoryRegItem[]) => void;
}

export function MasterDataStep({
  industryMode,
  activeFunctions,
  facilities,
  departments,
  registrations,
  onChangeFacilities,
  onChangeDepartments,
  onChangeRegistrations,
}: Props) {
  const [subTab, setSubTab] = useState<"facilities" | "departments" | "registrations">("facilities");
  const isHc = industryMode === "healthcare";

  const addFacility = () => {
    onChangeFacilities([
      ...facilities,
      {
        id: `fac-${Date.now()}`,
        facilityName: "",
        facilityCode: isHc ? `HOSP-0${facilities.length + 1}` : `PLT-0${facilities.length + 1}`,
        facilityType: isHc ? "Specialty Unit / Branch" : "Branch / Warehouse",
        state: facilities[0]?.state || "Tamil Nadu",
        city: "",
        headcount: 50,
        bedCapacity: isHc ? 50 : 0,
        isPrimary: false,
      },
    ]);
  };

  const addDepartment = () => {
    onChangeDepartments([
      ...departments,
      {
        id: `dept-${Date.now()}`,
        departmentName: "",
        functionKey: activeFunctions[0]?.key || "",
        headName: "",
        headEmail: "",
      },
    ]);
  };

  const addRegistration = () => {
    onChangeRegistrations([
      ...registrations,
      {
        id: `reg-${Date.now()}`,
        registrationType: isHc ? "AERB / PCPNDT / Drug License" : "SPCB Consent to Operate (CTO)",
        registrationNumber: "",
        issuingAuthority: "",
        validFrom: "",
        validUntil: "",
        status: "Active",
      },
    ]);
  };

  return (
    <div className="space-y-5 text-left">
      <div>
        <h2 className="text-lg font-black text-[#0C1B3A]">2. Master Data Collection</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Register your operating {isHc ? "hospitals/campuses" : "plants/facilities"}, internal departments, and active statutory licenses/registrations.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs">
        {[
          { id: "facilities" as const, label: `${isHc ? "Hospital Campuses" : "Facilities / Plants"} (${facilities.length})`, icon: Building },
          { id: "departments" as const, label: `Departments (${departments.length})`, icon: Layers },
          { id: "registrations" as const, label: `Statutory Registrations (${registrations.length})`, icon: FileBadge },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-extrabold transition-all ${
                active
                  ? "bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white shadow-xs"
                  : "text-slate-600 hover:bg-white hover:text-[#102D78]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Facilities */}
      {subTab === "facilities" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addFacility}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add {isHc ? "Campus / Unit" : "Facility"}
            </button>
          </div>
          {facilities.map((fac, idx) => (
            <div key={fac.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#102D78]">
                  {fac.isPrimary ? "Primary Facility" : `Unit #${idx + 1}`} · {fac.facilityCode}
                </span>
                {!fac.isPrimary && (
                  <button
                    type="button"
                    onClick={() => onChangeFacilities(facilities.filter((f) => f.id !== fac.id))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Facility Name"
                  value={fac.facilityName}
                  onChange={(e) =>
                    onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, facilityName: e.target.value } : f)))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="State"
                  value={fac.state}
                  onChange={(e) =>
                    onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, state: e.target.value } : f)))
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={fac.city}
                  onChange={(e) =>
                    onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, city: e.target.value } : f)))
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="Facility Type"
                  value={fac.facilityType}
                  onChange={(e) =>
                    onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, facilityType: e.target.value } : f)))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <label className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-500">Staff:</span>
                  <input
                    type="number"
                    min={0}
                    value={fac.headcount}
                    onChange={(e) =>
                      onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, headcount: Number(e.target.value) || 0 } : f)))
                    }
                    className="w-full font-bold text-[#0C1B3A] focus:outline-none"
                  />
                </label>
                {isHc && (
                  <label className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500">Beds:</span>
                    <input
                      type="number"
                      min={0}
                      value={fac.bedCapacity}
                      onChange={(e) =>
                        onChangeFacilities(facilities.map((f) => (f.id === fac.id ? { ...f, bedCapacity: Number(e.target.value) || 0 } : f)))
                      }
                      className="w-full font-bold text-[#0C1B3A] focus:outline-none"
                    />
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Departments */}
      {subTab === "departments" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addDepartment}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Department
            </button>
          </div>
          <div className="space-y-2.5">
            {departments.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs">
                <input
                  type="text"
                  placeholder="Department Name"
                  value={d.departmentName}
                  onChange={(e) =>
                    onChangeDepartments(departments.map((x) => (x.id === d.id ? { ...x, departmentName: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
                <select
                  value={d.functionKey}
                  onChange={(e) =>
                    onChangeDepartments(departments.map((x) => (x.id === d.id ? { ...x, functionKey: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  {activeFunctions.map((fn) => (
                    <option key={fn.key} value={fn.key}>{fn.shortName}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Department Head Name"
                  value={d.headName}
                  onChange={(e) =>
                    onChangeDepartments(departments.map((x) => (x.id === d.id ? { ...x, headName: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="email"
                  placeholder="Head Email"
                  value={d.headEmail}
                  onChange={(e) =>
                    onChangeDepartments(departments.map((x) => (x.id === d.id ? { ...x, headEmail: e.target.value } : x)))
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onChangeDepartments(departments.filter((x) => x.id !== d.id))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Statutory Registrations */}
      {subTab === "registrations" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addRegistration}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Registration / License
            </button>
          </div>
          <div className="space-y-2.5">
            {registrations.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center text-xs">
                <input
                  type="text"
                  placeholder="License / Registration Type"
                  value={r.registrationType}
                  onChange={(e) =>
                    onChangeRegistrations(registrations.map((x) => (x.id === r.id ? { ...x, registrationType: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                />
                <input
                  type="text"
                  placeholder="Registration / License No."
                  value={r.registrationNumber}
                  onChange={(e) =>
                    onChangeRegistrations(registrations.map((x) => (x.id === r.id ? { ...x, registrationNumber: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
                />
                <input
                  type="text"
                  placeholder="Issuing Authority"
                  value={r.issuingAuthority}
                  onChange={(e) =>
                    onChangeRegistrations(registrations.map((x) => (x.id === r.id ? { ...x, issuingAuthority: e.target.value } : x)))
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="date"
                  value={r.validUntil}
                  onChange={(e) =>
                    onChangeRegistrations(registrations.map((x) => (x.id === r.id ? { ...x, validUntil: e.target.value } : x)))
                  }
                  title="Valid Until"
                  className="sm:col-span-2 px-2.5 py-2 rounded-xl border border-slate-200 bg-white"
                />
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onChangeRegistrations(registrations.filter((x) => x.id !== r.id))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
