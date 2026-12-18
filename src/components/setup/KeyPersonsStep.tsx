// src/components/setup/KeyPersonsStep.tsx
// Module 5: Key Persons & Ownership — Statutory officers, functional leads & Jira account linkage.

import type { KeyPersonItem } from "@/hooks/useOrganizationSetup";
import { Plus, Trash2, UserCheck } from "lucide-react";

interface Props {
  industryMode: "healthcare" | "factory" | "other";
  keyPersons: KeyPersonItem[];
  onChange: (next: KeyPersonItem[]) => void;
}

export function KeyPersonsStep({ industryMode, keyPersons, onChange }: Props) {
  const isHc = industryMode === "healthcare";

  const STATUTORY_ROLES = isHc
    ? [
        "Medical Superintendent / CCO",
        "Hospital Director / Occupier",
        "Nursing Superintendent",
        "Infection Prevention & Control (IPC) Officer",
        "Chief Pharmacist / NDPS Custodian",
        "Radiation Safety Officer (RSO / AERB)",
        "Biomedical Engineering Lead",
        "MRD & Data Protection Officer (DPO)",
        "Finance & GST Controller",
      ]
    : [
        "Chief Compliance Officer (CCO)",
        "Factory Occupier / Director",
        "Factory Manager (Sec 7)",
        "EHS & Industrial Safety Officer",
        "HR & Industrial Relations Head",
        "Finance & Tax Controller (FCO)",
        "Data Protection Officer (DPO)",
        "Internal Auditor",
      ];

  const addPerson = () => {
    onChange([
      ...keyPersons,
      {
        id: `kp-${Date.now()}`,
        fullName: "",
        email: "",
        phone: "",
        statutoryRole: STATUTORY_ROLES[1] || "Compliance Officer",
        departmentName: "",
        functionKeys: [],
        jiraAccountId: "",
        isPrimary: false,
      },
    ]);
  };

  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">5. Key Persons &amp; Ownership</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Register statutory office bearers, department owners, and optional Jira Account IDs for automated task assignment.
          </p>
        </div>
        <button
          type="button"
          onClick={addPerson}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF1FF] text-[#102D78] hover:bg-[#2457D6] hover:text-white text-xs font-extrabold transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Add Key Person
        </button>
      </div>

      <div className="space-y-3">
        {keyPersons.map((kp, idx) => (
          <div key={kp.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#102D78]">
                <UserCheck className="w-4 h-4 text-[#2457D6]" />
                {kp.isPrimary ? "Primary Statutory Owner" : `Key Person #${idx + 1}`}
              </span>
              {!kp.isPrimary && (
                <button
                  type="button"
                  onClick={() => onChange(keyPersons.filter((x) => x.id !== kp.id))}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Full Name *"
                value={kp.fullName}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, fullName: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
              />
              <input
                type="email"
                placeholder="Official Email *"
                value={kp.email}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, email: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
              <input
                type="text"
                placeholder="Mobile / Phone"
                value={kp.phone}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, phone: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
              <select
                value={kp.statutoryRole}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, statutoryRole: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                {!STATUTORY_ROLES.includes(kp.statutoryRole) && kp.statutoryRole && (
                  <option value={kp.statutoryRole}>{kp.statutoryRole}</option>
                )}
                {STATUTORY_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Department / Unit"
                value={kp.departmentName}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, departmentName: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
              <input
                type="text"
                placeholder="Jira Account ID (Optional)"
                value={kp.jiraAccountId}
                onChange={(e) =>
                  onChange(keyPersons.map((x) => (x.id === kp.id ? { ...x, jiraAccountId: e.target.value } : x)))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
