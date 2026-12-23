// src/pages/grc/HslClausePage.tsx
// Dedicated interactive views for existing HLS Core routes:
// Clauses 04–10, HLS Document Repository, HLS Audit Management & HLS Compliance Reports
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { ArrowLeft, CheckCircle2, RefreshCw } from "lucide-react";
import { HlsSharedClausePanel } from "@/components/hls/HlsSharedClausePanel";
import { HlsClauseRegisters } from "@/components/hls/HlsClauseRegisters";
import { HlsDocumentAuditReports } from "@/components/hls/HlsDocumentAuditReports";

interface HslClausePageProps {
  section:
    | "clause-04"
    | "clause-05"
    | "clause-06"
    | "clause-07"
    | "clause-08"
    | "clause-09"
    | "clause-10"
    | "documents"
    | "audits"
    | "reports";
}

const SECTION_META: Record<HslClausePageProps["section"], { title: string; subtitle: string; clauseNumber?: string }> = {
  "clause-04": { clauseNumber: "04", title: "Clause 04 – Context of the Organization", subtitle: "Internal/external issues, interested parties, management system scope & process register" },
  "clause-05": { clauseNumber: "05", title: "Clause 05 – Leadership", subtitle: "Leadership commitment, ISO policy management, roles & authority matrix, and leadership reviews" },
  "clause-06": { clauseNumber: "06", title: "Clause 06 – Planning", subtitle: "Standard-specific risk & opportunity assessment integrated with Risk Register, plus ISO objectives & action plans" },
  "clause-07": { clauseNumber: "07", title: "Clause 07 – Support", subtitle: "Resources, competency matrix, training programmes, awareness, communications & documented information" },
  "clause-08": { clauseNumber: "08", title: "Clause 08 – Operation", subtitle: "Operational controls, SOPs, work instructions, inspections, supplier controls, emergency preparedness & statutory execution" },
  "clause-09": { clauseNumber: "09", title: "Clause 09 – Performance Evaluation", subtitle: "KPI register, monitoring & measurement, internal audit linkage & management review" },
  "clause-10": { clauseNumber: "10", title: "Clause 10 – Improvement", subtitle: "Nonconformity register, root cause analysis, CAPA integration, effectiveness verification & continual improvement" },
  documents: { title: "HLS Document Repository", subtitle: "Controlled ISO policies, SOPs & evidence with version history, approvals, expiry alerts & clause/requirement links" },
  audits: { title: "HLS Audit Management", subtitle: "Annual ISO audit programme, scope & criteria, auditor assignment, observations & nonconformity classification" },
  reports: { title: "HLS Compliance Reports", subtitle: "10 live-data ISO management system reports distinguishing internal implementation progress from external certification" },
};

export default function HslClausePage({ section }: HslClausePageProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedStandard, setSelectedStandard] = useState<string>("ISO 9001");

  const meta = SECTION_META[section];

  useEffect(() => {
    document.title = `${meta.title} | GOVENICS HLS Core`;
  }, [meta.title]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/hsl-core", { credentials: "include" });
      if (res.ok) {
        const j = await res.json();
        if (j.success) {
          setData(j);
          const active: string[] = j.hlsState?.activeStandards || [];
          if (active.length > 0 && !active.includes(selectedStandard)) {
            setSelectedStandard(active[0]);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedStandard]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const submitAction = async (action: string, payload: any, msg: string) => {
    const res = await fetch("/api/grc/hsl-core", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (res.ok) {
      setToast(msg);
      setTimeout(() => setToast(null), 3500);
      await loadData();
    } else {
      const err = await res.json().catch(() => ({}));
      setToast(err.error || "Unable to save record.");
      setTimeout(() => setToast(null), 4000);
    }
  };

  const isClause = Boolean(meta.clauseNumber);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link to="/grc/hsl-core" className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-200 hover:text-white mb-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to HLS Overview</span>
              </Link>
              <h1 className="text-2xl font-black font-heading">{meta.title}</h1>
              <p className="text-xs text-blue-100 mt-0.5">{meta.subtitle}</p>
            </div>
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold self-start sm:self-auto"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>

          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* Clauses 04–10: Common ISO Requirement Panel + Clause-Specific Structured Registers */}
          {isClause && meta.clauseNumber && (
            <>
              <HlsSharedClausePanel
                clauseNumber={meta.clauseNumber}
                selectedStandard={selectedStandard}
                onSelectStandard={setSelectedStandard}
                data={data}
                submitAction={submitAction}
              />
              <HlsClauseRegisters
                section={section as any}
                selectedStandard={selectedStandard}
                data={data}
                submitAction={submitAction}
              />
            </>
          )}

          {/* Document Repository, Audit Management & 10 Compliance Reports */}
          {!isClause && (
            <HlsDocumentAuditReports
              section={section as "documents" | "audits" | "reports"}
              data={data}
              submitAction={submitAction}
            />
          )}
        </div>
      </div>
    </Layout>
  );
}
