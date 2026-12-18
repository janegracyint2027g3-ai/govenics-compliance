// src/pages/grc/ReportsAnalyticsPage.tsx
// Executive Compliance Reporting Center — generates live PDF & CSV board packs directly from the unified GRC engine.

import { useEffect, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { Download, CheckCircle2, FileText, FileSpreadsheet } from "lucide-react";

const REPORT_TYPES = [
  { id: "executive-summary", name: "Executive Compliance Summary", description: "Board-level readiness posture, overdue summary, ISO alignment, and function breakdown." },
  { id: "compliance-calendar", name: "Statutory Compliance Calendar Report", description: "Chronological filing schedule with due dates, frequencies, owners, and escalation status." },
  { id: "master-compliance", name: "Master Compliance Register", description: "Complete statutory register with Acts, sections, Frequency, Criticality, and ISO standards." },
  { id: "gap-analysis", name: "Gap Analysis & Control Deficiencies", description: "All open control gaps, overdue breaches, and missing statutory evidence mandates." },
  { id: "risk-register", name: "Enterprise Risk Register Report", description: "Likelihood × Impact risk scores, criticality distribution, and mitigation status." },
  { id: "capa-status", name: "CAPA & Remediation Tracker", description: "Open, in-progress, and verified corrective actions linked to statutory obligations." },
  { id: "penalty-exposure", name: "Statutory Penalty Exposure Report", description: "Overdue & high-criticality obligations with statutory penalty and prosecution clauses." },
  { id: "iso-readiness", name: "ISO Management System Readiness", description: "Compliance performance grouped by ISO 9001, 14001, 45001, 15189, 27001, 37301 & HLS clauses." },
  { id: "audit-evidence", name: "Audit & Certifications Vault Index", description: "Verification status of statutory certificates, licenses, and evidence artifacts." },
];

export default function ReportsAnalyticsPage() {
  const { company, obligations, summary, industryMode } = useInterrelatedCompliance();
  const [generating, setGenerating] = useState<string | null>(null);
  const [generated, setGenerated] = useState<string[]>([]);

  useEffect(() => {
    document.title = "Compliance Reports | GOVENICS GRC";
  }, []);

  const generatePdf = async (reportId: string, reportName: string) => {
    setGenerating(reportId);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      const companyName = company?.companyName || "GOVENICS Organization";
      const nowStr = new Date().toLocaleString("en-IN");

      doc.setFillColor(12, 27, 58);
      doc.rect(0, 0, 210, 30, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16);
      doc.text("GOVENICS GRC — " + reportName, 14, 15);
      doc.setFontSize(9);
      doc.text(`Organization: ${companyName} | Sector: ${industryMode.toUpperCase()} | Generated: ${nowStr}`, 14, 23);

      doc.setTextColor(12, 27, 58);
      doc.setFontSize(11);
      doc.text(
        `Readiness: ${summary.readinessPct}%  |  Applicable: ${summary.total}  |  Completed: ${summary.completed}  |  Overdue: ${summary.overdue}  |  Critical Risks: ${summary.criticalRisks}  |  Open CAPAs: ${summary.openCapas}`,
        14,
        40
      );

      let y = 52;
      doc.setFontSize(9);
      const rows = obligations.slice(0, 28);
      rows.forEach((o, idx) => {
        if (y > 272) {
          doc.addPage();
          y = 20;
        }
        doc.setFont("helvetica", "bold");
        doc.text(`${idx + 1}. [${o.id}] ${o.complianceName.slice(0, 70)}`, 14, y);
        y += 5;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Act: ${o.actAndRule.slice(0, 52)} | Freq: ${o.frequency} | Crit: ${o.criticality} | ISO: ${o.isoStandard} | Due: ${o.dueDate} | Status: ${o.overdue ? "Overdue" : o.status}`,
          14,
          y
        );
        doc.setTextColor(12, 27, 58);
        y += 7;
      });

      doc.save(`govenics-${reportId}-${new Date().toISOString().slice(0, 10)}.pdf`);
      setGenerated((prev) => (prev.includes(reportId) ? prev : [...prev, reportId]));
    } finally {
      setGenerating(null);
    }
  };

  const exportCsv = (reportId: string) => {
    const headers = [
      "ID",
      "Compliance Name",
      "Function",
      "Act & Rule",
      "Frequency",
      "Criticality",
      "ISO Standard",
      "Due Date",
      "Status",
      "Owner",
      "Risk Score",
      "CAPA Status",
      "Evidence Status",
    ];
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      headers.map(esc).join(","),
      ...obligations.map((o) =>
        [
          o.id,
          o.complianceName,
          o.functionName,
          o.actAndRule,
          o.frequency,
          o.criticality,
          o.isoStandard,
          o.dueDate,
          o.overdue ? "Overdue" : o.status,
          o.owner,
          o.riskScore,
          o.capaStatus,
          o.evidenceStatus,
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-${reportId}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <InterrelatedGrcHeader
          group="intelligence"
          title="Enterprise Compliance Reporting Center"
          subtitle="Generate audit-ready PDF & CSV compliance packs synchronized in real time with Master Compliance, Compliance Calendar, Risk Register, CAPA, and ISO Scorecards."
          badgeText={industryMode === "healthcare" ? "Healthcare Executive Reports" : "Enterprise Executive Reports"}
          summary={summary}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPORT_TYPES.map((rep) => {
            const isBusy = generating === rep.id;
            const isDone = generated.includes(rep.id);
            return (
              <div
                key={rep.id}
                className="bg-white border border-slate-200/90 hover:border-[#2457D6] rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#EAF1FF] text-[#102D78] flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </span>
                    {isDone && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#2457D6] bg-blue-50 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Generated
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-[#0C1B3A] pt-1">{rep.name}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{rep.description}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => generatePdf(rep.id, rep.name)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white text-xs font-extrabold hover:opacity-95 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isBusy ? "Generating..." : "Export PDF"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCsv(rep.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EAF1FF] text-[#102D78] text-xs font-bold"
                    title="Export CSV"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
