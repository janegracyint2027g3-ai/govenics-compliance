// src/components/setup/BusinessProcessStep.tsx
// Module 3: Business Process Setup — Operational applicability triggers driving Compliance Discovery.

import type { BusinessProcessItem } from "@/hooks/useOrganizationSetup";
import { CheckCircle2, Circle, Sliders } from "lucide-react";

interface Props {
  processes: BusinessProcessItem[];
  onChange: (next: BusinessProcessItem[]) => void;
}

export function BusinessProcessStep({ processes, onChange }: Props) {
  const toggleProcess = (code: string) => {
    onChange(
      processes.map((p) => (p.processCode === code ? { ...p, isActive: !p.isActive } : p))
    );
  };

  const activeCount = processes.filter((p) => p.isActive).length;

  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">3. Business Process Setup</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select the operational activities performed at your facilities. These triggers dynamically determine statutory obligation applicability in Compliance Discovery.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF1FF] text-[#102D78] text-xs font-extrabold shrink-0">
          <Sliders className="w-3.5 h-3.5 text-[#2457D6]" />
          {activeCount} of {processes.length} Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {processes.map((proc) => (
          <button
            key={proc.processCode}
            type="button"
            onClick={() => toggleProcess(proc.processCode)}
            className={`text-left p-4 rounded-2xl border transition-all space-y-2 ${
              proc.isActive
                ? "bg-[#EAF1FF]/45 border-[#2457D6] shadow-xs"
                : "bg-white border-slate-200 hover:border-slate-300"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-extrabold text-[#2457D6] bg-white px-1.5 py-0.5 rounded border border-blue-200">
                    {proc.processCode}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-slate-500">{proc.category}</span>
                </div>
                <div className="text-xs font-black text-[#0C1B3A] pt-0.5">{proc.processName}</div>
              </div>
              {proc.isActive ? (
                <CheckCircle2 className="w-5 h-5 text-[#2457D6] shrink-0" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 shrink-0" />
              )}
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">{proc.description}</p>

            <div className="flex flex-wrap gap-1 pt-1">
              {proc.triggersComplianceAreas.map((area) => (
                <span
                  key={area}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-[#102D78]"
                >
                  {area}
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
