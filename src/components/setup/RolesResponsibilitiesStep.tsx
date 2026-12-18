// src/components/setup/RolesResponsibilitiesStep.tsx
// Module 4: Roles & Responsibilities — Function-wise RACI & Approval Gate configuration.

import type { RoleRaciItem } from "@/hooks/useOrganizationSetup";

interface Props {
  rolesRaci: RoleRaciItem[];
  onChange: (next: RoleRaciItem[]) => void;
}

const GRC_ROLE_OPTIONS = [
  "BOD",
  "CEO",
  "CCO",
  "CM",
  "CO",
  "LEG",
  "DH",
  "FO",
  "FO (Clinical)",
  "FO (EHS)",
  "FO (HR)",
  "FO (Finance)",
  "FO (IT)",
  "IA",
  "EC",
  "IT",
];

export function RolesResponsibilitiesStep({ rolesRaci, onChange }: Props) {
  const updateRow = (fnKey: string, patch: Partial<RoleRaciItem>) => {
    onChange(rolesRaci.map((r) => (r.functionKey === fnKey ? { ...r, ...patch } : r)));
  };

  return (
    <div className="space-y-5 text-left">
      <div>
        <h2 className="text-lg font-black text-[#0C1B3A]">4. Roles &amp; Responsibilities (RACI)</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Assign Responsible (executes), Accountable (final sign-off), Consulted, and Informed governance roles per compliance function.
        </p>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500">
                <th className="py-3 px-4">Compliance Function</th>
                <th className="py-3 px-2.5">Responsible (R)</th>
                <th className="py-3 px-2.5">Accountable (A)</th>
                <th className="py-3 px-2.5">Consulted (C)</th>
                <th className="py-3 px-2.5">Informed (I)</th>
                <th className="py-3 px-4 text-center">Approval Gate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rolesRaci.map((row) => (
                <tr key={row.functionKey} className="hover:bg-blue-50/30">
                  <td className="py-2.5 px-4 font-extrabold text-[#0C1B3A] whitespace-nowrap">
                    {row.functionName}
                  </td>
                  {(["responsibleRole", "accountableRole", "consultedRole", "informedRole"] as const).map((field) => (
                    <td key={field} className="py-2.5 px-2.5">
                      <select
                        value={row[field]}
                        onChange={(e) => updateRow(row.functionKey, { [field]: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 font-bold text-[#102D78] focus:outline-none focus:border-[#2457D6]"
                      >
                        {!GRC_ROLE_OPTIONS.includes(row[field]) && row[field] && (
                          <option value={row[field]}>{row[field]}</option>
                        )}
                        {GRC_ROLE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </td>
                  ))}
                  <td className="py-2.5 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={row.approvalRequired}
                      onChange={(e) => updateRow(row.functionKey, { approvalRequired: e.target.checked })}
                      className="w-4 h-4 accent-[#2457D6] cursor-pointer"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
