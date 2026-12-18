// src/components/setup/ComplianceDiscoveryStep.tsx
// Module 8: Compliance Discovery — Rule-driven applicability evaluation & one-click activation.

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { DiscoveredObligationItem } from "@/hooks/useOrganizationSetup";
import { Sparkles, CheckCircle2, Search, Award, Calendar, BookMarked, LayoutDashboard } from "lucide-react";

interface Props {
  discovered: DiscoveredObligationItem[];
  activatedAt?: string;
  saving: boolean;
  onActivate: (obligations: DiscoveredObligationItem[]) => Promise<boolean>;
}

export function ComplianceDiscoveryStep({ discovered, activatedAt, saving, onActivate }: Props) {
  const [overrides, setOverrides] = useState<
    Record<string, DiscoveredObligationItem["applicabilityStatus"]>
  >({});
  const [filterStatus, setFilterStatus] = useState<"all" | "Applicable" | "Conditional" | "Not Applicable">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const merged = useMemo(
    () =>
      discovered.map((o) => ({
        ...o,
        applicabilityStatus: overrides[o.templateId] || o.applicabilityStatus,
      })),
    [discovered, overrides]
  );

  const counts = useMemo(
    () => ({
      total: merged.length,
      applicable: merged.filter((o) => o.applicabilityStatus === "Applicable").length,
      conditional: merged.filter((o) => o.applicabilityStatus === "Conditional").length,
      na: merged.filter((o) => o.applicabilityStatus === "Not Applicable").length,
    }),
    [merged]
  );

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return merged.filter((o) => {
      if (filterStatus !== "all" && o.applicabilityStatus !== filterStatus) return false;
      if (q) {
        const hay = `${o.templateId} ${o.complianceName} ${o.actAndRule} ${o.functionName} ${o.isoStandard}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [merged, filterStatus, searchQuery]);

  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[#0C1B3A]">8. Automated Compliance Discovery</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluated against your Organization Configuration, Facilities, and Business Process triggers. Override any item if needed, then activate into GOVENICS.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => onActivate(merged)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold shadow-sm hover:opacity-95 disabled:opacity-50 shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>{saving ? "Activating..." : `Activate ${counts.applicable} Applicable Compliances`}</span>
        </button>
      </div>

      {/* Activation Confirmation Strip */}
      {activatedAt && (
        <div className="p-3.5 rounded-2xl bg-[#EAF1FF] border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#102D78] font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2457D6]" />
            <span>
              Discovery Activated on {new Date(activatedAt).toLocaleString("en-IN")} · {counts.applicable} obligations live.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/dashboard" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50">
              <LayoutDashboard className="w-3 h-3" /> Dashboard
            </Link>
            <Link to="/grc/master-compliance" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50">
              <BookMarked className="w-3 h-3" /> Master Compliance
            </Link>
            <Link to="/grc/schedules" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#102D78] font-bold border border-blue-200 hover:bg-blue-50">
              <Calendar className="w-3 h-3" /> Calendar
            </Link>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {[
            { id: "all" as const, label: `All Evaluated (${counts.total})` },
            { id: "Applicable" as const, label: `Applicable (${counts.applicable})` },
            { id: "Conditional" as const, label: `Conditional (${counts.conditional})` },
            { id: "Not Applicable" as const, label: `Not Applicable (${counts.na})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterStatus(f.id)}
              className={`px-3 py-1.5 rounded-xl font-bold border transition-all ${
                filterStatus === f.id
                  ? "bg-[#102D78] text-white border-[#102D78]"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2457D6]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search obligation, Act, ISO..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:border-[#2457D6]"
          />
        </div>
      </div>

      {/* Discovered Obligations Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
              <tr>
                <th className="py-3 px-4">Obligation &amp; Act</th>
                <th className="py-3 px-3">Function</th>
                <th className="py-3 px-3">Frequency &amp; ISO</th>
                <th className="py-3 px-3">Criticality</th>
                <th className="py-3 px-3">Applicability Rationale</th>
                <th className="py-3 px-4 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.slice(0, 50).map((o) => (
                <tr key={o.templateId} className="hover:bg-blue-50/30">
                  <td className="py-2.5 px-4 max-w-[260px]">
                    <span className="font-mono text-[10px] font-extrabold text-[#2457D6]">{o.templateId}</span>
                    <div className="font-extrabold text-[#0C1B3A]">{o.complianceName}</div>
                    <div className="text-[10px] text-slate-500 line-clamp-1">{o.actAndRule}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-bold text-[#102D78]">{o.functionName}</td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-bold text-slate-700">{o.frequency}</div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2457D6]">
                      <Award className="w-2.5 h-2.5" /> {o.isoStandard}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-full bg-[#0C1B3A] text-white text-[10px] font-extrabold">
                      {o.criticality}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 max-w-[240px] text-[11px] text-slate-600">{o.applicabilityReason}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <select
                      value={o.applicabilityStatus}
                      onChange={(e) =>
                        setOverrides((prev) => ({
                          ...prev,
                          [o.templateId]: e.target.value as DiscoveredObligationItem["applicabilityStatus"],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold focus:outline-none ${
                        o.applicabilityStatus === "Applicable"
                          ? "bg-[#EAF1FF] border-blue-200 text-[#102D78]"
                          : o.applicabilityStatus === "Conditional"
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-slate-100 border-slate-200 text-slate-500"
                      }`}
                    >
                      <option value="Applicable">Applicable</option>
                      <option value="Conditional">Conditional</option>
                      <option value="Not Applicable">Not Applicable</option>
                    </select>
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
