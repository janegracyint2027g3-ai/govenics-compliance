// src/components/dashboard/AiComplianceIntelligencePanel.tsx
import React, { useState, useMemo } from "react";
import { Sparkles, Send, ShieldCheck, AlertTriangle, FileWarning, Lightbulb } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { DashboardDataBundle } from "./types";

interface AiComplianceIntelligencePanelProps {
  data: DashboardDataBundle;
}

export const AiComplianceIntelligencePanel: React.FC<AiComplianceIntelligencePanelProps> = ({ data }) => {
  const { user, company } = useAuth();
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState<{
    verifiedFacts: string[];
    recommendations: string[];
  } | null>(null);

  const items = data.checklistItems;
  const overdueItems = useMemo(() => items.filter((i) => i.status === "Overdue"), [items]);
  const missingEvidence = useMemo(
    () => items.filter((i) => i.status !== "Not Applicable" && (!i.uploadedDocuments || i.uploadedDocuments.length === 0)),
    [items]
  );
  const highRiskOpen = useMemo(
    () =>
      items.filter(
        (i) =>
          (i.priority === "Critical" || i.priority === "High") &&
          i.status !== "Completed" &&
          i.status !== "Not Applicable"
      ),
    [items]
  );
  const upcomingMonthly = useMemo(
    () => items.filter((i) => /monthly|7th|11th|15th|20th|30 days/i.test(String(i.deadline || i.frequency || ""))),
    [items]
  );

  const affectedByUpdates = useMemo(() => {
    if (data.regUpdates.length === 0 || items.length === 0) return [];
    const keywords = data.regUpdates
      .map((u) => `${u.title || ""} ${u.summary || ""} ${u.authority || ""}`.toLowerCase())
      .join(" ");
    return items.filter((i) => {
      const catWord = (i.category || "").split(" ")[0].toLowerCase();
      return catWord.length > 3 && keywords.includes(catWord);
    });
  }, [data.regUpdates, items]);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;

    const verifiedFacts: string[] = [];
    const recommendations: string[] = [];

    if (items.length === 0) {
      verifiedFacts.push("Verified Data: No compliance checklist has been generated for this organization yet.");
      recommendations.push("AI Recommendation: Generate your personalized ICP checklist from the Compliance Checklist module to begin tracking obligations.");
      setAnswer({ verifiedFacts, recommendations });
      return;
    }

    if (q.includes("overdue") || q.includes("late") || q.includes("penalty")) {
      verifiedFacts.push(
        `Verified Data: ${overdueItems.length} obligation(s) are currently marked Overdue${
          overdueItems.length > 0 ? ` (${overdueItems.map((i) => i.title).slice(0, 3).join("; ")})` : ""
        }.`
      );
      recommendations.push(
        overdueItems.length > 0
          ? "AI Recommendation: Prioritize overdue items immediately and initiate CAPA actions with supporting evidence."
          : "AI Recommendation: Maintain monthly calendar checks on upcoming statutory deadlines to prevent overdue exposure."
      );
    } else if (q.includes("evidence") || q.includes("document")) {
      verifiedFacts.push(
        `Verified Data: ${missingEvidence.length} of ${items.length} obligations currently have no uploaded evidence artifacts, and ${data.evidence.length} total evidence record(s) exist in the repository.`
      );
      recommendations.push("AI Recommendation: Upload statutory receipts, licences, and registers for Critical and High priority obligations first.");
    } else if (q.includes("risk") || q.includes("critical") || q.includes("high")) {
      verifiedFacts.push(
        `Verified Data: ${highRiskOpen.length} Critical/High priority obligations remain open, and ${data.risks.filter((r) => r.riskLevel === "Critical").length} Critical risk(s) are logged in the Risk Register.`
      );
      recommendations.push("AI Recommendation: Assign owners and target completion dates to all open Critical obligations.");
    } else {
      const completed = items.filter((i) => i.status === "Completed").length;
      const inProg = items.filter((i) => i.status === "In Progress").length;
      verifiedFacts.push(
        `Verified Data for ${company?.companyName || "your organization"}${user?.designation ? ` (${user.designation})` : ""}: ${items.length} applicable obligations (${completed} Completed, ${inProg} In Progress, ${overdueItems.length} Overdue).`
      );
      recommendations.push(
        `AI Recommendation: Focus next on the ${highRiskOpen.length} open Critical/High priority items and attach evidence for ${missingEvidence.length} unverified obligations.`
      );
    }

    setAnswer({ verifiedFacts, recommendations });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-[#0C2D9C] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-[#0C1B3A] font-heading tracking-tight">
              GOVENICS AI COMPLIANCE INTELLIGENCE
            </h2>
            <p className="text-xs text-slate-500">
              Insights grounded strictly in your live compliance records and verified regulatory data
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-[10px] font-bold text-[#0C2D9C] self-start sm:self-auto">
          Read-Only Advisory · No Unverified Claims
        </span>
      </div>

      {/* Live Intelligence Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-1.5">
          <div className="text-[11px] font-bold text-[#0C1B3A] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            <span>Verified: Overdue &amp; Deadlines</span>
          </div>
          <p className="text-xs text-slate-600">
            <strong>{overdueItems.length}</strong> overdue obligation(s) and <strong>{upcomingMonthly.length}</strong> recurring monthly/30-day statutory filings detected.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-1.5">
          <div className="text-[11px] font-bold text-[#0C1B3A] flex items-center gap-1.5">
            <FileWarning className="w-3.5 h-3.5 text-amber-600" />
            <span>Verified: Missing Evidence &amp; Risk</span>
          </div>
          <p className="text-xs text-slate-600">
            <strong>{missingEvidence.length}</strong> obligations have no attached evidence; <strong>{highRiskOpen.length}</strong> Critical/High priority items remain open.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-1.5">
          <div className="text-[11px] font-bold text-[#0C2D9C] flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>AI Recommendation &amp; Amendments</span>
          </div>
          <p className="text-xs text-slate-700">
            {affectedByUpdates.length > 0
              ? `${affectedByUpdates.length} obligation(s) may align with recent regulatory updates. Run an Impact Assessment to confirm.`
              : items.length > 0
              ? "Prioritize Critical open items and upload supporting evidence before initiating management audit sign-off."
              : "Generate your ICP compliance checklist to activate tailored AI compliance intelligence."}
          </p>
        </div>
      </div>

      {/* Interactive Query Interface */}
      <form onSubmit={handleAsk} className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about your organization's overdue items, evidence gaps, risks, or compliance summary..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-[#2563EB]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0C2D9C] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Query Intelligence</span>
          </button>
        </div>

        {answer && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            {answer.verifiedFacts.map((fact, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-900 font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#0C2D9C] shrink-0 mt-0.5" />
                <span>{fact}</span>
              </div>
            ))}
            {answer.recommendations.map((rec, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-blue-900">
                <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>{rec}</span>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
