// src/pages/grc/ReportsAnalyticsPage.tsx
// Compliance Reporting Center — Module 7
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { Download, RefreshCw, CheckCircle2 } from "lucide-react";

interface DashboardStats {
  complianceRate: number;
  totalAssessments: number;
  totalRequirements: number;
  compliantRequirements: number;
  openGaps: number;
  totalGaps: number;
  criticalRisks: number;
  totalRisks: number;
  openCapas: number;
  overdueCapas: number;
  departmentScores: Array<{ department: string; complianceRate: number; total: number; compliant: number }>;
  regulationScores: Array<{ regulation: string; complianceRate: number }>;
  riskSummary: Record<string, number>;
  generatedAt: string;
}

const REPORT_TYPES = [
  { id: "executive-summary", name: "Executive Summary Report", description: "High-level compliance posture for board/C-suite", icon: "📋" },
  { id: "gap-analysis-report", name: "Gap Analysis Report", description: "Detailed list of all compliance gaps with risk levels", icon: "🔍" },
  { id: "risk-register-report", name: "Risk Register Report", description: "All risks with likelihood, impact, and treatment", icon: "⚠️" },
  { id: "capa-status-report", name: "CAPA Status Report", description: "Open, overdue, and closed corrective actions", icon: "✅" },
  { id: "department-scorecard", name: "Department Scorecard", description: "Compliance scores by department", icon: "🏢" },
  { id: "regulation-compliance", name: "Regulation Compliance Report", description: "Compliance rate per regulation/act", icon: "📜" },
  { id: "audit-trail-report", name: "Audit Trail Report", description: "Full activity log for audit purposes", icon: "📅" },
  { id: "assessment-history", name: "Assessment History Report", description: "All assessments with status and approvals", icon: "📊" },
  { id: "regulatory-change-impact", name: "Regulatory Change Impact", description: "Impact of recent regulatory changes on operations", icon: "⚡" },
];

export default function ReportsAnalyticsPage() {
  const { company } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [generated, setGenerated] = useState<string[]>([]);

  useEffect(() => { document.title = "Reports & Analytics | GOVENICS GRC"; }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/dashboard-stats", { credentials: "include" });
      const json = await res.json();
      if (json.success) setStats(json.stats);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); }, []);

  const generateReport = async (reportType: string) => {
    if (!stats) return;
    setGenerating(reportType);
    try {
      // Dynamically import jsPDF
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      const companyName = company?.companyName || "Company";
      const generatedAt = new Date().toLocaleString();

      doc.setFontSize(18);
      doc.setTextColor(30, 48, 80);
      doc.text("GOVENICS GRC — Compliance Report", 14, 20);

      doc.setFontSize(13);
      doc.text(REPORT_TYPES.find(r => r.id === reportType)?.name || reportType, 14, 32);

      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Company: ${companyName}`, 14, 42);
      doc.text(`Generated: ${generatedAt}`, 14, 50);

      doc.setDrawColor(200, 200, 200);
      doc.line(14, 55, 196, 55);

      let y = 65;
      doc.setFontSize(11);
      doc.setTextColor(30, 48, 80);

      if (reportType === "executive-summary" || reportType === "gap-analysis-report" || reportType === "risk-register-report") {
        const lines = [
          `Compliance Rate: ${stats.complianceRate}%`,
          `Total Assessments: ${stats.totalAssessments}`,
          `Total Requirements Assessed: ${stats.totalRequirements}`,
          `Compliant Requirements: ${stats.compliantRequirements}`,
          `Open Gaps: ${stats.openGaps} (of ${stats.totalGaps} total)`,
          `Critical Risks: ${stats.criticalRisks} (of ${stats.totalRisks} total)`,
          `Open CAPAs: ${stats.openCapas}`,
          `Overdue CAPAs: ${stats.overdueCapas}`,
        ];
        lines.forEach(line => { doc.text(line, 14, y); y += 10; });
      }

      if (reportType === "department-scorecard" && stats.departmentScores?.length > 0) {
        doc.text("Department Scores:", 14, y); y += 10;
        stats.departmentScores.forEach(d => {
          doc.text(`  ${d.department}: ${d.complianceRate}% (${d.compliant}/${d.total})`, 14, y); y += 8;
        });
      }

      if (reportType === "regulation-compliance" && stats.regulationScores?.length > 0) {
        doc.text("Regulation Compliance:", 14, y); y += 10;
        stats.regulationScores.forEach(r => {
          doc.text(`  ${r.regulation}: ${r.complianceRate}%`, 14, y); y += 8;
        });
      }

      if (reportType === "risk-register-report" && stats.riskSummary) {
        doc.text("Risk Summary by Level:", 14, y); y += 10;
        Object.entries(stats.riskSummary).forEach(([level, count]) => {
          doc.text(`  ${level}: ${count} risk(s)`, 14, y); y += 8;
        });
      }

      y += 10;
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text("This report was generated by GOVENICS GRC Compliance Management System.", 14, y);
      doc.text("For internal use only. Confidential.", 14, y + 7);

      const filename = `GOVENICS_${reportType}_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(filename);
      setGenerated(prev => [...prev, reportType]);
    } catch (e) {
      console.error("PDF generation failed", e);
      alert("Could not generate PDF. Please try again.");
    } finally {
      setGenerating(null);
    }
  };

  const exportExcel = async () => {
    if (!stats) return;
    try {
      const { utils, writeFile } = await import("xlsx");
      const wb = utils.book_new();

      // Sheet 1: Summary
      const summaryData = [
        ["Metric", "Value"],
        ["Compliance Rate", `${stats.complianceRate}%`],
        ["Total Assessments", stats.totalAssessments],
        ["Total Requirements", stats.totalRequirements],
        ["Compliant", stats.compliantRequirements],
        ["Open Gaps", stats.openGaps],
        ["Total Gaps", stats.totalGaps],
        ["Critical Risks", stats.criticalRisks],
        ["Total Risks", stats.totalRisks],
        ["Open CAPAs", stats.openCapas],
        ["Overdue CAPAs", stats.overdueCapas],
      ];
      utils.book_append_sheet(wb, utils.aoa_to_sheet(summaryData), "Executive Summary");

      // Sheet 2: Departments
      if (stats.departmentScores?.length > 0) {
        const deptData = [["Department", "Compliance Rate", "Compliant", "Total"], ...stats.departmentScores.map(d => [d.department, `${d.complianceRate}%`, d.compliant, d.total])];
        utils.book_append_sheet(wb, utils.aoa_to_sheet(deptData), "Departments");
      }

      // Sheet 3: Regulations
      if (stats.regulationScores?.length > 0) {
        const regData = [["Regulation", "Compliance Rate"], ...stats.regulationScores.map(r => [r.regulation, `${r.complianceRate}%`])];
        utils.book_append_sheet(wb, utils.aoa_to_sheet(regData), "Regulations");
      }

      writeFile(wb, `GOVENICS_GRC_Report_${new Date().toISOString().split("T")[0]}.xlsx`);
    } catch (e) {
      console.error("Excel generation failed", e);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/30 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
              <p className="text-gray-500 text-sm mt-1">Compliance reports for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchStats} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={exportExcel} disabled={!stats} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 shadow-sm">
                <Download size={14} />Export Excel
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Compliance Rate", value: `${stats.complianceRate}%`, color: "text-emerald-700" },
                { label: "Open Gaps", value: stats.openGaps, color: "text-orange-700" },
                { label: "Critical Risks", value: stats.criticalRisks, color: "text-red-700" },
                { label: "Overdue CAPAs", value: stats.overdueCapas, color: "text-red-700" },
              ].map(s => (
                <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm text-center">
                  <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Report Cards */}
          <div>
            <h2 className="text-base font-semibold text-gray-700 mb-4">Available Reports ({REPORT_TYPES.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {REPORT_TYPES.map(report => {
                const isGenerating = generating === report.id;
                const isDone = generated.includes(report.id);
                return (
                  <div key={report.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4 hover:border-indigo-300 hover:shadow-md transition-all">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">{report.icon}</span>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-800">{report.name}</h3>
                        <p className="text-xs text-gray-500 mt-1">{report.description}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-auto">
                      <button
                        onClick={() => generateReport(report.id)}
                        disabled={isGenerating || !stats}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                      >
                        {isGenerating ? (
                          <><div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />Generating…</>
                        ) : isDone ? (
                          <><CheckCircle2 size={12} />Downloaded</>
                        ) : (
                          <><Download size={12} />PDF Report</>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {loading && (
            <div className="text-center py-8 text-gray-400 text-sm">Loading dashboard data to populate reports…</div>
          )}

          {!loading && !stats && (
            <div className="text-center py-8 text-gray-400 text-sm">Create compliance assessments to generate meaningful reports.</div>
          )}
        </div>
      </div>
    </Layout>
  );
}

