// src/pages/grc/HealthcareLandingPage.tsx
// Healthcare Industry Compliance Landing Page
// Displays Healthcare overview, 4 independent Facility Classification cards, live KPIs & facility-wise analytics.

import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Stethoscope,
  Microscope,
  Building,
  Building2,
  Hospital,
  ArrowRight,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ShieldAlert,
  Activity,
  Layers,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import {
  HEALTHCARE_FACILITY_CLASSIFICATIONS,
  getFunctionsForFacility,
  getObligationsForFacility,
  normalizeFacilityKey,
  type HealthcareFacilityKey,
} from "@/data/healthcareComplianceCatalogue";

const FACILITY_ICONS: Record<HealthcareFacilityKey, React.ElementType> = {
  "diagnostic-labs": Microscope,
  "small-hospitals": Building,
  "private-hospitals": Building2,
  "large-hospitals": Hospital,
};

export default function HealthcareLandingPage() {
  const { company } = useAuth();
  const navigate = useNavigate();
  const activeFacility = normalizeFacilityKey(company);

  const [summaryByFacility, setSummaryByFacility] = useState<Record<string, Record<string, any>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Healthcare Compliance Hub | GOVENICS";
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/compliance/healthcare-implementation", {
          credentials: "include",
        });
        if (res.ok) {
          const j = await res.json();
          if (mounted && j?.success && j.summary) {
            setSummaryByFacility(j.summary);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const facilityStats = useMemo(() => {
    const now = Date.now();
    const in30Days = now + 30 * 86400000;

    return HEALTHCARE_FACILITY_CLASSIFICATIONS.map((fac) => {
      const fns = getFunctionsForFacility(fac.key);
      const obligations = getObligationsForFacility(fac.key);
      const records = Object.values(summaryByFacility[fac.key] || {});

      const activatedCount = records.length;
      const completedCount = records.filter((r: any) => r.status === "Completed").length;
      const overdueCount = records.filter(
        (r: any) => r.status === "Overdue" || r.overdue_alert === true
      ).length;
      const pendingTasks = records.reduce((acc: number, r: any) => {
        const subs = Array.isArray(r.subtasks_json) ? r.subtasks_json : [];
        return acc + subs.filter((s: any) => !s.completed).length;
      }, 0);
      const highRiskOpen = records.filter(
        (r: any) =>
          r.status !== "Completed" &&
          (r.risk_classification === "Critical" || r.risk_classification === "High")
      ).length;
      const upcomingCount = records.filter((r: any) => {
        if (r.status === "Completed" || !r.next_due_date) return false;
        const ms = new Date(r.next_due_date).getTime();
        return !Number.isNaN(ms) && ms >= now && ms <= in30Days;
      }).length;

      const performancePct =
        activatedCount > 0 ? Math.round((completedCount / activatedCount) * 100) : null;

      return {
        ...fac,
        functionsCount: fns.length,
        obligationsCount: obligations.length,
        activatedCount,
        completedCount,
        overdueCount,
        pendingTasks,
        highRiskOpen,
        upcomingCount,
        performancePct,
      };
    });
  }, [summaryByFacility]);

  const totals = useMemo(() => {
    const applicableCount = facilityStats.reduce((s, f) => s + f.obligationsCount, 0);
    const activatedCount = facilityStats.reduce((s, f) => s + f.activatedCount, 0);
    const completedCount = facilityStats.reduce((s, f) => s + f.completedCount, 0);
    const overdueCount = facilityStats.reduce((s, f) => s + f.overdueCount, 0);
    const pendingTasks = facilityStats.reduce((s, f) => s + f.pendingTasks, 0);
    const highRiskOpen = facilityStats.reduce((s, f) => s + f.highRiskOpen, 0);
    const upcomingCount = facilityStats.reduce((s, f) => s + f.upcomingCount, 0);
    const performancePct =
      activatedCount > 0 ? Math.round((completedCount / activatedCount) * 100) : null;

    return {
      applicableCount,
      activatedCount,
      completedCount,
      overdueCount,
      pendingTasks,
      highRiskOpen,
      upcomingCount,
      performancePct,
    };
  }, [facilityStats]);

  const chartData = useMemo(
    () =>
      facilityStats.map((f) => ({
        name: f.name.replace(" Laboratories", " Labs").replace(" Hospitals", " Hosp."),
        Catalogue: f.obligationsCount,
        Activated: f.activatedCount,
        Completed: f.completedCount,
        Overdue: f.overdueCount,
      })),
    [facilityStats]
  );

  return (
    <Layout>
      <div className="min-h-screen bg-[#F5F7FB] py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#102D78] to-[#2457D6] text-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>GOVENICS Healthcare Industry Compliance Hub</span>
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                Healthcare Compliance Management
              </h1>
              <p className="text-xs text-blue-100 mt-1 max-w-2xl">
                Four independent healthcare compliance libraries for Diagnostic Laboratories, Small Hospitals, Private Hospitals, and Large Hospitals — each with isolated functions, 19-field implementation workflows, RACI, CAPA, and Jira sync.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/grc/healthcare/${activeFacility}`)}
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#102D78] text-xs font-extrabold hover:bg-blue-50 transition-colors"
            >
              <span>Open Active Facility Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Real-Data KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              {
                label: "Applicable Rules",
                value: totals.applicableCount,
                sub: `${totals.activatedCount} activated`,
                Icon: Layers,
                tone: "text-[#102D78]",
              },
              {
                label: "Overdue Obligations",
                value: totals.overdueCount,
                sub: "Live overdue alerts",
                Icon: AlertTriangle,
                tone: totals.overdueCount > 0 ? "text-rose-600" : "text-slate-700",
              },
              {
                label: "Pending Impl. Tasks",
                value: totals.pendingTasks,
                sub: "Open subtasks",
                Icon: Clock,
                tone: "text-amber-600",
              },
              {
                label: "Open High-Risk",
                value: totals.highRiskOpen,
                sub: "Critical & High open",
                Icon: ShieldAlert,
                tone: totals.highRiskOpen > 0 ? "text-rose-600" : "text-slate-700",
              },
              {
                label: "Upcoming (30d)",
                value: totals.upcomingCount,
                sub: "Configured deadlines",
                Icon: Activity,
                tone: "text-[#2457D6]",
              },
              {
                label: "Overall Performance",
                value: totals.performancePct !== null ? `${totals.performancePct}%` : "0%",
                sub: totals.activatedCount > 0 ? `${totals.completedCount} completed` : "No activations yet",
                Icon: CheckCircle2,
                tone: "text-emerald-600",
              },
            ].map((kpi) => {
              const Icon = kpi.Icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">{kpi.label}</span>
                    <Icon className={`w-4 h-4 ${kpi.tone}`} />
                  </div>
                  <div className={`text-2xl font-black mt-1.5 ${kpi.tone}`}>
                    {loading ? "—" : kpi.value}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{kpi.sub}</div>
                </div>
              );
            })}
          </div>

          {/* Four Independent Facility Classification Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-black text-[#0C1B3A]">
                  Select Healthcare Facility Classification
                </h2>
                <p className="text-xs text-slate-500">
                  Each facility classification maintains its own independent Compliance Set, Register, Tracker, CAPA, and Jira sync.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {facilityStats.map((fac) => {
                const Icon = FACILITY_ICONS[fac.key];
                const isActive = fac.key === activeFacility;
                return (
                  <div
                    key={fac.key}
                    className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col justify-between gap-4 transition-all ${
                      isActive
                        ? "border-[#2457D6] ring-2 ring-[#2457D6]/15"
                        : "border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#EAF1FF] text-[#102D78] flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-black text-[#0C1B3A]">{fac.name}</h3>
                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-[#2457D6] text-white text-[9px] font-bold uppercase">
                                  Org Profile
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-[#2457D6]">
                              {fac.bedCapacityOrScope}
                            </div>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#102D78] text-[11px] font-extrabold shrink-0">
                          {fac.functionsCount} Functions
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{fac.description}</p>

                      <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
                        <div className="bg-slate-50 rounded-xl p-2">
                          <div className="text-xs font-black text-[#0C1B3A]">{fac.obligationsCount}</div>
                          <div className="text-[10px] text-slate-500">Rules</div>
                        </div>
                        <div className="bg-blue-50/70 rounded-xl p-2">
                          <div className="text-xs font-black text-[#2457D6]">{fac.activatedCount}</div>
                          <div className="text-[10px] text-slate-500">Activated</div>
                        </div>
                        <div className="bg-emerald-50/70 rounded-xl p-2">
                          <div className="text-xs font-black text-emerald-700">{fac.completedCount}</div>
                          <div className="text-[10px] text-slate-500">Completed</div>
                        </div>
                        <div className="bg-rose-50/70 rounded-xl p-2">
                          <div className="text-xs font-black text-rose-700">{fac.overdueCount}</div>
                          <div className="text-[10px] text-slate-500">Overdue</div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/grc/healthcare/${fac.key}`)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#102D78] hover:bg-[#2457D6] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Open {fac.name} Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Facility-Wise Compliance Analytics */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-black text-[#0C1B3A]">
                  Facility-Wise Compliance Distribution (Live Records)
                </h2>
                <p className="text-xs text-slate-500">
                  Actual catalogue scope, activated implementations, completions, and overdue items across all four Healthcare facility tiers.
                </p>
              </div>
              {totals.activatedCount === 0 && (
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-blue-50 text-[#2457D6]">
                  Activate obligations inside any facility workspace to track live completions
                </span>
              )}
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#334155" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#334155" }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Catalogue" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Activated" fill="#2457D6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Completed" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Overdue" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
