// src/pages/grc/DepartmentScorecardsPage.tsx
// Department-wise Compliance Scorecards — Module 6
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { ComplianceBarChart } from "@/components/grc/ComplianceBarChart";
import { ComplianceRadarChart } from "@/components/grc/ComplianceRadarChart";
import { EmptyState } from "@/components/grc/EmptyState";
import { Building2, RefreshCw } from "lucide-react";

interface DeptScore {
  department: string;
  complianceRate: number;
  total: number;
  compliant: number;
}

export default function DepartmentScorecardsPage() {
  const { company } = useAuth();
  const [scores, setScores] = useState<DeptScore[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = "Department Scorecards | GOVENICS GRC"; }, []);

  const fetchScores = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/dashboard-stats", { credentials: "include" });
      const json = await res.json();
      if (json.success && json.stats) setScores(json.stats.departmentScores || []);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchScores(); }, []);

  const barData = scores.map(s => ({ name: s.department, score: s.complianceRate }));
  const radarData = scores.map(s => ({ subject: s.department, score: s.complianceRate }));

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Department Scorecards</h1>
              <p className="text-gray-500 text-sm mt-1">Department-wise compliance posture for {company?.companyName}</p>
            </div>
            <button onClick={fetchScores} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm">
              <RefreshCw size={14} />Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" /></div>
          ) : scores.length === 0 ? (
            <EmptyState icon={Building2} title="No Department Data Yet" description="Create and submit department-level compliance assessments to view department scorecards." action={{ label: "Go to Assessments", onClick: () => window.location.href = "/grc/assessments" }} />
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ComplianceBarChart data={barData} title="Department Compliance Rate (%)" />
                <ComplianceRadarChart data={radarData} title="Department Comparison Radar" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {scores.map(d => (
                  <div key={d.department} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-semibold text-gray-800">{d.department}</h3>
                      <span className={`text-lg font-bold ${d.complianceRate >= 80 ? "text-emerald-600" : d.complianceRate >= 60 ? "text-amber-600" : "text-red-600"}`}>
                        {d.complianceRate}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 mb-3">
                      <div className={`h-2.5 rounded-full ${d.complianceRate >= 80 ? "bg-emerald-500" : d.complianceRate >= 60 ? "bg-amber-400" : "bg-red-500"}`} style={{ width: `${d.complianceRate}%` }} />
                    </div>
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Compliant: {d.compliant}</span>
                      <span>Total Assessed: {d.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}

