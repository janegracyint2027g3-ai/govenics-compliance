// src/components/dashboard/RegulatoryAndRiskSection.tsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Radar,
  ExternalLink,
  GitBranch,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import type { DashboardDataBundle } from "./types";

interface RegulatoryAndRiskSectionProps {
  data: DashboardDataBundle;
  mode: "regulatory" | "risk";
}

export const RegulatoryAndRiskSection: React.FC<RegulatoryAndRiskSectionProps> = ({ data, mode }) => {
  const [impactResult, setImpactResult] = useState<{
    updateTitle: string;
    affectedObligations: any[];
  } | null>(null);
  const [selectedRuleId, setSelectedRuleId] = useState<string>(
    data.checklistItems[0]?.ruleId || ""
  );

  const selectedObligation =
    data.checklistItems.find((i) => i.ruleId === selectedRuleId) || data.checklistItems[0] || null;

  const runImpactAssessment = (upd: any) => {
    const text = `${upd.title || ""} ${upd.summary || ""} ${upd.authority || ""} ${upd.jurisdiction || ""}`.toLowerCase();
    const affected = data.checklistItems.filter((it) => {
      const words = `${it.category || ""} ${it.legislation || ""} ${it.authority || ""}`
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 4);
      return words.some((w) => text.includes(w));
    });
    setImpactResult({
      updateTitle: upd.title || upd.summary || "Regulatory Update",
      affectedObligations: affected,
    });
  };

  if (mode === "regulatory") {
    return (
      <div className="space-y-6 text-left">
        {/* Section 8: Regulatory Intelligence */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-black text-[#0C1B3A] font-heading flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#2563EB]" />
                <span>Regulatory Intelligence &amp; Impact Assessment</span>
              </h2>
              <p className="text-xs text-slate-500">
                Authoritative central, state, and industry regulatory updates with source traceability
              </p>
            </div>
            <Link
              to="/grc/regulatory-monitoring"
              className="text-xs font-bold text-[#0C2D9C] hover:underline inline-flex items-center gap-1"
            >
              <span>Full Regulatory Monitor</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data.regUpdates.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
              No pending regulatory notifications retrieved from monitoring sources.
            </div>
          ) : (
            <div className="space-y-3">
              {data.regUpdates.slice(0, 6).map((upd: any, idx: number) => (
                <div
                  key={upd.updateId || idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] border border-blue-100 text-[10px] font-bold">
                        {upd.sourceName || upd.authority || "Regulatory Source"}
                      </span>
                      {upd.jurisdiction && (
                        <span className="text-[11px] font-semibold text-slate-500">{upd.jurisdiction}</span>
                      )}
                      {upd.effectiveDate && (
                        <span className="text-[11px] text-slate-500">Effective: {upd.effectiveDate}</span>
                      )}
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      {upd.title || upd.summary}
                    </div>
                    {upd.summary && upd.title && (
                      <p className="text-xs text-slate-600">{upd.summary}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => runImpactAssessment(upd)}
                      className="px-3 py-1.5 rounded-xl bg-[#0C2D9C] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                    >
                      Impact Assessment
                    </button>
                    {upd.sourceUrl && (
                      <a
                        href={upd.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-xl border border-slate-200 bg-white text-[#0C2D9C] hover:bg-blue-50"
                        title="Open Verified Source"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {impactResult && (
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
              <div className="text-xs font-black text-[#0C1B3A]">
                Impact Assessment Result — {impactResult.updateTitle}
              </div>
              {impactResult.affectedObligations.length === 0 ? (
                <p className="text-xs text-slate-700">
                  No direct obligation matches found in your current checklist. Review in Regulatory Monitoring for broader applicability.
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-slate-800">
                  {impactResult.affectedObligations.map((ob) => (
                    <li key={ob.ruleId} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span>
                        <strong>{ob.title}</strong> ({ob.category} · {ob.status})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Section 10: Regulatory Traceability */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-black text-[#0C1B3A] font-heading flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#2563EB]" />
                <span>Regulatory Traceability Chain</span>
              </h2>
              <p className="text-xs text-slate-500">
                Act → Rules → Regulations → Obligations → Controls → Risks → Evidence
              </p>
            </div>
            {data.checklistItems.length > 0 && (
              <select
                value={selectedObligation?.ruleId || ""}
                onChange={(e) => setSelectedRuleId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 max-w-xs"
              >
                {data.checklistItems.map((it) => (
                  <option key={it.ruleId} value={it.ruleId}>
                    {it.ruleId}: {it.title.slice(0, 48)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!selectedObligation ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
              Generate your compliance checklist to trace Acts, Rules, Controls, Risks, and Evidence.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">1. Act / Rules / Regulation</div>
                <div className="text-xs font-bold text-slate-900 mt-1">{selectedObligation.legislation}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{selectedObligation.regulatoryReference || selectedObligation.authority}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">2. Statutory Obligation</div>
                <div className="text-xs font-bold text-slate-900 mt-1">{selectedObligation.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Status: {selectedObligation.status}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">3. Controls &amp; Risks</div>
                <div className="text-xs font-bold text-slate-900 mt-1">
                  {selectedObligation.recommendedAction || "Standard statutory control"}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Priority: {selectedObligation.priority} · Register Risks: {data.risks.length}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-bold uppercase text-[#2563EB]">4. Linked Evidence</div>
                <div className="text-xs font-bold text-slate-900 mt-1">
                  {selectedObligation.uploadedDocuments?.length > 0
                    ? `${selectedObligation.uploadedDocuments.length} Verified File(s)`
                    : "Pending Upload"}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{selectedObligation.documentation}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Section 9: Risk & Audit Intelligence
  const criticalRisks = data.risks.filter((r) => r.riskLevel === "Critical");
  const highRisks = data.risks.filter((r) => r.riskLevel === "High");
  const mediumRisks = data.risks.filter((r) => r.riskLevel === "Medium");
  const lowRisks = data.risks.filter((r) => r.riskLevel === "Low");

  const topCritical = criticalRisks.length > 0
    ? criticalRisks.slice(0, 5)
    : data.checklistItems
        .filter((i) => i.priority === "Critical" && i.status !== "Completed")
        .slice(0, 5);

  const closedCapas = data.capas.filter((c) => c.stage === "Closed" || c.stage === "Verified" || c.status === "Closed").length;
  const capaClosureRate = data.capas.length > 0 ? Math.round((closedCapas / data.capas.length) * 100) : 0;
  const completedAudits = data.audits.filter((a) => (a.step || a.status || "").toLowerCase().includes("publish") || a.status === "Completed").length;
  const overdueExposure = data.checklistItems.filter((i) => i.status === "Overdue").length;
  const verifiedEvidenceCount = data.checklistItems.filter((i) => i.uploadedDocuments?.length > 0).length;
  const evidenceReadiness =
    data.checklistItems.length > 0
      ? Math.round((verifiedEvidenceCount / data.checklistItems.length) * 100)
      : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-black text-[#0C1B3A] font-heading flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#2563EB]" />
            <span>Risk &amp; Audit Intelligence</span>
          </h2>
          <p className="text-xs text-slate-500">
            Enterprise risk heatmap, audit readiness, CAPA closure, and penalty exposure
          </p>
        </div>
        <Link to="/grc/risk-register" className="text-xs font-bold text-[#0C2D9C] hover:underline">
          Open Risk Register →
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Link to="/grc/risk-register" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#2563EB]">
          <div className="text-[10px] font-bold uppercase text-slate-500">Risk Heatmap</div>
          <div className="text-xs font-bold text-slate-900 mt-1">
            C:{criticalRisks.length} · H:{highRisks.length} · M:{mediumRisks.length} · L:{lowRisks.length}
          </div>
        </Link>

        <Link to="/grc/assessments" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#2563EB]">
          <div className="text-[10px] font-bold uppercase text-slate-500">Audit Progress</div>
          <div className="text-lg font-black text-[#0C1B3A] mt-1">
            {completedAudits}/{data.audits.length}
          </div>
          <div className="text-[10px] text-slate-500">Completed / Total Audits</div>
        </Link>

        <Link to="/grc/remediation" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#2563EB]">
          <div className="text-[10px] font-bold uppercase text-slate-500">CAPA Closure Rate</div>
          <div className="text-lg font-black text-[#0C2D9C] mt-1">{capaClosureRate}%</div>
          <div className="text-[10px] text-slate-500">{closedCapas} of {data.capas.length} closed</div>
        </Link>

        <Link to="/grc/penalties" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#2563EB]">
          <div className="text-[10px] font-bold uppercase text-slate-500">Penalty Exposure</div>
          <div className="text-lg font-black text-rose-700 mt-1">{overdueExposure}</div>
          <div className="text-[10px] text-slate-500">Overdue statutory rules</div>
        </Link>

        <Link to="/grc/evidence" className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-[#2563EB]">
          <div className="text-[10px] font-bold uppercase text-slate-500">Evidence Readiness</div>
          <div className="text-lg font-black text-[#2563EB] mt-1">{evidenceReadiness}%</div>
          <div className="text-[10px] text-slate-500">{verifiedEvidenceCount} obligations evidenced</div>
        </Link>
      </div>

      {/* Top 5 Critical Risks / Exposure */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
          Top 5 Critical Risks &amp; Statutory Exposures
        </h3>
        {topCritical.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
            No critical risks currently flagged.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {topCritical.map((item: any, idx: number) => (
              <div key={item.riskId || item.ruleId || idx} className="p-3 flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold text-slate-900">{item.title || item.riskTitle}</div>
                  <div className="text-[11px] text-slate-500">
                    Owner: {item.owner || item.category || "Compliance Lead"}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                  Critical
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
