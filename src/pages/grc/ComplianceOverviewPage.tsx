// src/pages/grc/ComplianceOverviewPage.tsx
// Executive Dashboard - Module 6
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { KpiCard } from "@/components/grc/KpiCard";
import { ComplianceRadarChart } from "@/components/grc/ComplianceRadarChart";
import { ComplianceBarChart } from "@/components/grc/ComplianceBarChart";
import { RiskMatrix } from "@/components/grc/RiskMatrix";
import { EmptyState } from "@/components/grc/EmptyState";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { RoleIntelligenceDashboard } from "@/components/dashboard/RoleIntelligenceDashboard";
import type { DashboardDataBundle } from "@/components/dashboard/types";
import {
  ShieldCheck, AlertTriangle, TrendingUp, FileText, ClipboardCheck,
  CheckCircle2, XCircle, Clock, BarChart3, ArrowRight, RefreshCw, MessageSquarePlus
} from "lucide-react";

interface DashboardStats {
  complianceRate: number;
  totalAssessments: number;
  totalRequirements: number;
  compliantRequirements: number;
  openGaps: number;
  totalGaps: number;
  highRiskGaps: number;
  criticalRisks: number;
  totalRisks: number;
  openCapas: number;
  overdueCapas: number;
  totalCapas: number;
  assessmentStatusBreakdown: Record<string, number>;
  departmentScores: Array<{ department: string; complianceRate: number; total: number; compliant: number }>;
  regulationScores: Array<{ regulation: string; complianceRate: number; total: number; compliant: number }>;
  riskSummary: Record<string, number>;
  generatedAt: string;
}

export default function ComplianceOverviewPage() {
  const { user, company } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [bundle, setBundle] = useState<DashboardDataBundle>({
    checklistItems: [],
    checklistSummary: null,
    hasChecklist: false,
    stats: null,
    assessments: [],
    gaps: [],
    risks: [],
    capas: [],
    evidence: [],
    audits: [],
    tasks: [],
    escalations: [],
    regUpdates: [],
  });
  const [jiraMonitoring, setJiraMonitoring] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = "Compliance Overview | GOVENICS GRC"; }, []);

  const fetchStats = async () => {
    setLoading(true); setError(null);
    try {
      const orgId = company?.companyId || user?.companyId || "";
      const safeOrg = encodeURIComponent(orgId);
      const [statsRes, chkRes, assessRes, gapsRes, risksRes, capaRes, evidRes, regRes, jiraRes] =
        await Promise.allSettled([
          fetch("/api/grc/dashboard-stats", { credentials: "include" }),
          fetch("/api/compliance/checklist", { credentials: "include" }),
          fetch("/api/grc/assessments", { credentials: "include" }),
          fetch("/api/grc/gaps", { credentials: "include" }),
          fetch("/api/grc/risk-items", { credentials: "include" }),
          fetch("/api/grc/remediation", { credentials: "include" }),
          fetch("/api/grc/evidence-repo", { credentials: "include" }),
          fetch("/api/regulatory/monitoring", { credentials: "include" }),
          fetch(`/api/compliance/jira-automation${orgId ? `?companyId=${safeOrg}` : ""}`, { credentials: "include" }),
        ]);

      const readJson = async (r: PromiseSettledResult<Response>) =>
        r.status === "fulfilled" && r.value.ok ? r.value.json().catch(() => null) : null;

      const [json, chkJson, assessJson, gapsJson, risksJson, capaJson, evidJson, regJson, jiraJson] =
        await Promise.all([
          readJson(statsRes),
          readJson(chkRes),
          readJson(assessRes),
          readJson(gapsRes),
          readJson(risksRes),
          readJson(capaRes),
          readJson(evidRes),
          readJson(regRes),
          readJson(jiraRes),
        ]);

      if (json?.success) setStats(json.stats);
      else if (json?.error) setError(json.error);

      if (jiraJson?.success) setJiraMonitoring(jiraJson);

      setBundle({
        checklistItems: chkJson?.success && chkJson.checklist ? chkJson.checklist.items || [] : [],
        checklistSummary: chkJson?.success && chkJson.checklist ? chkJson.checklist.summary || null : null,
        hasChecklist: Boolean(chkJson?.success && chkJson.checklist),
        stats: json?.success ? json.stats : null,
        assessments: assessJson?.success ? assessJson.assessments || [] : [],
        gaps: gapsJson?.success ? gapsJson.gaps || [] : [],
        risks: risksJson?.success ? risksJson.risks || [] : [],
        capas: capaJson?.success ? capaJson.capas || [] : [],
        evidence: evidJson?.success ? evidJson.evidence || [] : [],
        audits: [],
        tasks: [],
        escalations: [],
        regUpdates: regJson?.success ? regJson.updates || [] : [],
      });
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); }, []);

  const radarData = stats?.departmentScores?.map(d => ({ subject: d.department, score: d.complianceRate })) || [];
  const barData = stats?.regulationScores?.map(r => ({ name: r.regulation.length > 20 ? r.regulation.slice(0, 18) + "…" : r.regulation, score: r.complianceRate })) || [];

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/30 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <OrganizationProfileBanner onProfileUpdated={fetchStats} />
          {/* Header */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
                Executive Governance Hub
              </div>
              <h1 className="text-2xl font-extrabold text-[#0C1B3A] mt-0.5">Compliance Overview</h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">
                {company?.companyName || "Enterprise Workspace"} — Real-time Regulatory &amp; Risk Posture
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={fetchStats} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-2xs">
                <RefreshCw size={14} />Refresh
              </button>
              <Link to="/grc/enquiries" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50/70 border border-blue-200 text-[#0C2D9C] text-xs font-bold rounded-xl hover:bg-blue-100/70 transition-colors">
                <MessageSquarePlus size={14} />Expert Assistance
              </Link>
              <Link to="/grc/reports" className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white text-xs font-bold rounded-xl hover:shadow-md hover:shadow-blue-600/20 transition-all">
                <BarChart3 size={14} />Reports
              </Link>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-[#0C2D9C] rounded-full" />
            </div>
          )}

          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

          {!loading && (
            <RoleIntelligenceDashboard
              bundle={bundle}
              jira={jiraMonitoring}
              loading={loading}
            />
          )}

          {!loading && !stats && !bundle.hasChecklist && (
            <EmptyState
              icon={ShieldCheck}
              title="No GRC Data Available"
              description="Create a compliance assessment to start tracking your compliance posture."
              action={{ label: "Create Assessment", onClick: () => window.location.href = "/grc/assessments" }}
            />
          )}

          {stats && (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <KpiCard title="Compliance Rate" value={`${stats.complianceRate}%`} icon={ShieldCheck} color={stats.complianceRate >= 80 ? "green" : stats.complianceRate >= 60 ? "yellow" : "red"} subtitle={`${stats.compliantRequirements}/${stats.totalRequirements} requirements`} />
                <KpiCard title="Open Gaps" value={stats.openGaps} icon={AlertTriangle} color={stats.openGaps === 0 ? "green" : stats.openGaps <= 5 ? "yellow" : "red"} subtitle={`${stats.totalGaps} total gaps`} />
                <KpiCard title="Critical Risks" value={stats.criticalRisks} icon={XCircle} color={stats.criticalRisks === 0 ? "green" : "red"} subtitle={`${stats.totalRisks} total risks`} />
                <KpiCard title="Open CAPAs" value={stats.openCapas} icon={ClipboardCheck} color={stats.openCapas === 0 ? "green" : "orange"} subtitle={`${stats.overdueCapas} overdue`} />
                <KpiCard title="Assessments" value={stats.totalAssessments} icon={FileText} color="blue" subtitle={`${stats.assessmentStatusBreakdown?.Approved || 0} approved`} />
              </div>

              {/* Risk Summary row */}
              <div className="grid grid-cols-4 gap-3">
                {Object.entries(stats.riskSummary || {}).map(([level, count]) => {
                  const colorMap: Record<string, string> = { Critical: "red", High: "orange", Medium: "yellow", Low: "green" };
                  const iconMap: Record<string, any> = { Critical: XCircle, High: AlertTriangle, Medium: Clock, Low: CheckCircle2 };
                  const Icon = iconMap[level] || AlertTriangle;
                  return <KpiCard key={level} title={`${level} Risks`} value={count} icon={Icon} color={(colorMap[level] || "gray") as any} />;
                })}
              </div>

              {/* Charts row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ComplianceRadarChart data={radarData} title="Department Compliance Scores (%)" />
                <ComplianceBarChart data={barData} title="Compliance by Regulation (%)" />
              </div>

              {/* Risk Matrix */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-700 mb-6">Risk Heat Map (Likelihood × Impact)</h3>
                <RiskMatrix />
              </div>

              {/* Assessment Status + Department Scorecards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                  <h3 className="text-sm font-semibold text-gray-700 mb-4">Assessment Status Breakdown</h3>
                  <div className="space-y-3">
                    {Object.entries(stats.assessmentStatusBreakdown || {}).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">{status}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-32 bg-gray-100 rounded-full h-2">
                            <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${stats.totalAssessments > 0 ? (count / stats.totalAssessments) * 100 : 0}%` }} />
                          </div>
                          <span className="text-sm font-semibold text-gray-700 w-6">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                  <h3 className="text-sm font-semibold text-gray-700 mb-4">Department Scorecards</h3>
                  {stats.departmentScores.length === 0 ? (
                    <p className="text-gray-400 text-sm">No department data yet</p>
                  ) : (
                    <div className="space-y-3">
                      {stats.departmentScores.map(d => (
                        <div key={d.department} className="flex items-center gap-3">
                          <span className="text-sm text-gray-600 w-28 truncate">{d.department}</span>
                          <div className="flex-1 bg-gray-100 rounded-full h-2.5">
                            <div className={`h-2.5 rounded-full ${d.complianceRate >= 80 ? "bg-emerald-500" : d.complianceRate >= 60 ? "bg-yellow-400" : "bg-red-500"}`} style={{ width: `${d.complianceRate}%` }} />
                          </div>
                          <span className="text-sm font-semibold text-gray-700 w-10 text-right">{d.complianceRate}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick navigation */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { to: "/grc/assessments", label: "Assessments", icon: FileText },
                  { to: "/grc/gap-analysis", label: "Gap Analysis", icon: AlertTriangle },
                  { to: "/grc/risk-register", label: "Risk Register", icon: TrendingUp },
                  { to: "/grc/remediation", label: "CAPA", icon: ClipboardCheck },
                  { to: "/grc/audit-trail", label: "Audit Trail", icon: Clock },
                  { to: "/grc/reports", label: "Reports", icon: BarChart3 },
                ].map(({ to, label, icon: Icon }) => (
                  <Link key={to} to={to} className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo-300 hover:shadow-sm transition-all group">
                    <Icon size={20} className="text-indigo-500 group-hover:text-indigo-700" />
                    <span className="text-xs font-medium text-gray-600">{label}</span>
                    <ArrowRight size={12} className="text-gray-400 group-hover:text-indigo-500" />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}

