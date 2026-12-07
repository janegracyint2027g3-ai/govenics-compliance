// src/pages/grc/CompanyScorecardsPage.tsx
// Company-wide Compliance Scorecards — Module 6
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { KpiCard } from "@/components/grc/KpiCard";
import { ComplianceBarChart } from "@/components/grc/ComplianceBarChart";
import { EmptyState } from "@/components/grc/EmptyState";
import { Building, ShieldCheck, AlertTriangle, ClipboardCheck, RefreshCw } from "lucide-react";

export default function CompanyScorecardsPage() {
  const { company } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = "Company Scorecards | GOVENICS GRC"; }, []);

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

  const regData = stats?.regulationScores?.map((r: any) => ({ name: r.regulation, score: r.complianceRate })) || [];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Company Compliance Scorecard</h1>
              <p className="text-gray-500 text-sm mt-1">Enterprise posture for {company?.companyName} ({company?.industrySector || "General"} · {company?.state || "India"})</p>
            </div>
            <button onClick={fetchStats} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm">
              <RefreshCw size={14} />Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" /></div>
          ) : !stats ? (
            <EmptyState icon={Building} title="No Scorecard Data" description="Submit compliance assessments to generate your company-wide scorecard." />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="Overall Score" value={`${stats.complianceRate}%`} icon={ShieldCheck} color={stats.complianceRate >= 80 ? "green" : stats.complianceRate >= 60 ? "yellow" : "red"} subtitle={`${stats.compliantRequirements}/${stats.totalRequirements} compliant`} />
                <KpiCard title="Open Gaps" value={stats.openGaps} icon={AlertTriangle} color={stats.openGaps === 0 ? "green" : "orange"} subtitle={`${stats.highRiskGaps} high risk`} />
                <KpiCard title="Critical Risks" value={stats.criticalRisks} icon={AlertTriangle} color={stats.criticalRisks === 0 ? "green" : "red"} subtitle={`${stats.totalRisks} total risks`} />
                <KpiCard title="Open CAPAs" value={stats.openCapas} icon={ClipboardCheck} color={stats.openCapas === 0 ? "green" : "purple"} subtitle={`${stats.overdueCapas} overdue`} />
              </div>

              <ComplianceBarChart data={regData} title="Compliance by Regulation (%)" />
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}

