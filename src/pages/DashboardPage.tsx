// src/pages/DashboardPage.tsx
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BarChart3,
  Sparkles,
  Layers,
  Radar,
  ShieldAlert,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { useAuth, getStoredToken } from "@/context/AuthContext";
import { Layout } from "@/components/layout/Layout";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { FunctionWorkspaceGrid } from "@/components/dashboard/FunctionWorkspaceGrid";
import { EnterpriseAnalyticsSuite } from "@/components/dashboard/EnterpriseAnalyticsSuite";
import { RoleIntelligenceDashboard } from "@/components/dashboard/RoleIntelligenceDashboard";
import { ComplianceAnalyticsSection } from "@/components/dashboard/ComplianceAnalyticsSection";
import { AiComplianceIntelligencePanel } from "@/components/dashboard/AiComplianceIntelligencePanel";
import { ComplianceOperationsCentre } from "@/components/dashboard/ComplianceOperationsCentre";
import { RegulatoryAndRiskSection } from "@/components/dashboard/RegulatoryAndRiskSection";
import { QuickActionsAndReports } from "@/components/dashboard/QuickActionsAndReports";
import { PeriodicityOverviewSection } from "@/components/dashboard/PeriodicityOverviewSection";
import type {
  DashboardDataBundle,
  DashboardSection,
  OperationsSubTab,
} from "@/components/dashboard/types";

const EMPTY_BUNDLE: DashboardDataBundle = {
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
};

export default function DashboardPage() {
  const { user, company, refreshUser } = useAuth();
  const navigate = useNavigate();

  const orgId = company?.companyId || user?.companyId || user?.userId || "";

  const [bundle, setBundle] = useState<DashboardDataBundle>(EMPTY_BUNDLE);
  const [jiraMonitoring, setJiraMonitoring] = useState<any>(null);
  const [functionWorklist, setFunctionWorklist] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeSection, setActiveSection] = useState<DashboardSection>("overview");
  const [opsSubTab, setOpsSubTab] = useState<OperationsSubTab>("register");
  const [opsStatusFilter, setOpsStatusFilter] = useState<string>("All");

  // Checklist generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Company Edit Modal State (preserved)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editCompanyName, setEditCompanyName] = useState("");
  const [editWebsite, setEditWebsite] = useState("");
  const [editState, setEditState] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCompanySize, setEditCompanySize] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${company?.companyName || "Enterprise"} | Compliance Intelligence Dashboard — GOVENICS`;
  }, [company]);

  useEffect(() => {
    if (company) {
      setEditCompanyName(company.companyName || "");
      setEditWebsite(company.officialWebsite || "");
      setEditState(company.state || "");
      setEditCity(company.city || "");
      setEditCompanySize(company.companySize || "");
    }
  }, [company]);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const safeOrg = encodeURIComponent(orgId);
      const [
        chkRes,
        statsRes,
        assessRes,
        gapsRes,
        risksRes,
        capaRes,
        evidRes,
        auditsRes,
        tasksRes,
        escRes,
        regRes,
        jiraRes,
        fnWorklistRes,
      ] = await Promise.allSettled([
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch("/api/grc/dashboard-stats", { credentials: "include" }),
        fetch("/api/grc/assessments", { credentials: "include" }),
        fetch("/api/grc/gaps", { credentials: "include" }),
        fetch("/api/grc/risk-items", { credentials: "include" }),
        fetch("/api/grc/remediation", { credentials: "include" }),
        fetch("/api/grc/evidence-repo", { credentials: "include" }),
        orgId ? fetch(`/api/compliance/audits?orgId=${safeOrg}`, { credentials: "include" }) : Promise.resolve(null),
        orgId ? fetch(`/api/compliance/tasks?orgId=${safeOrg}`, { credentials: "include" }) : Promise.resolve(null),
        orgId ? fetch(`/api/compliance/escalations?orgId=${safeOrg}`, { credentials: "include" }) : Promise.resolve(null),
        fetch("/api/regulatory/monitoring", { credentials: "include" }),
        fetch(`/api/compliance/jira-automation${orgId ? `?companyId=${safeOrg}` : ""}`, { credentials: "include" }),
        fetch(`/api/compliance/function-worklist${orgId ? `?companyId=${safeOrg}` : ""}`, { credentials: "include" }),
      ]);

      const readJson = async (r: PromiseSettledResult<Response | null>) => {
        if (r.status === "fulfilled" && r.value && r.value.ok) {
          return r.value.json().catch(() => null);
        }
        return null;
      };

      const [
        chkJson,
        statsJson,
        assessJson,
        gapsJson,
        risksJson,
        capaJson,
        evidJson,
        auditsJson,
        tasksJson,
        escJson,
        regJson,
        jiraJson,
        fnWorklistJson,
      ] = await Promise.all([
        readJson(chkRes),
        readJson(statsRes),
        readJson(assessRes),
        readJson(gapsRes),
        readJson(risksRes),
        readJson(capaRes),
        readJson(evidRes),
        readJson(auditsRes),
        readJson(tasksRes),
        readJson(escRes),
        readJson(regRes),
        readJson(jiraRes),
        readJson(fnWorklistRes),
      ]);

      if (jiraJson?.success) {
        setJiraMonitoring(jiraJson);
      }
      if (fnWorklistJson?.success && fnWorklistJson.records) {
        setFunctionWorklist(fnWorklistJson.records);
      }

      setBundle({
        checklistItems: chkJson?.success && chkJson.checklist ? chkJson.checklist.items || [] : [],
        checklistSummary: chkJson?.success && chkJson.checklist ? chkJson.checklist.summary || null : null,
        hasChecklist: Boolean(chkJson?.success && chkJson.checklist),
        stats: statsJson?.success ? statsJson.stats : null,
        assessments: assessJson?.success ? assessJson.assessments || [] : [],
        gaps: gapsJson?.success ? gapsJson.gaps || [] : [],
        risks: risksJson?.success ? risksJson.risks || [] : [],
        capas: capaJson?.success ? capaJson.capas || [] : [],
        evidence: evidJson?.success ? evidJson.evidence || [] : [],
        audits: auditsJson?.success ? auditsJson.data || [] : [],
        tasks: tasksJson?.success ? tasksJson.data || [] : [],
        escalations: escJson?.success ? escJson.data || [] : [],
        regUpdates: regJson?.success ? regJson.updates || [] : [],
      });
    } catch (err) {
      console.error("Failed to load Compliance Dashboard data", err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleGenerateChecklist = async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/compliance/generate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: company?.companyName,
          country: company?.country || "India",
          state: company?.state,
          industrySector: company?.industrySector,
          subIndustry: company?.subIndustry,
          companySize: company?.companySize,
          businessOperations: company?.businessOperations,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchDashboardData();
        navigate("/compliance-assessment");
      } else {
        setGenerateError(data.error || "Unable to generate compliance checklist. Please try again.");
      }
    } catch (err: any) {
      setGenerateError(err?.message || "Network error while generating compliance checklist.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setSaveSuccessMsg(null);
    try {
      const token = getStoredToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/company/profile", {
        method: "PUT",
        credentials: "include",
        headers,
        body: JSON.stringify({
          companyName: editCompanyName,
          officialWebsite: editWebsite,
          state: editState,
          city: editCity,
          companySize: editCompanySize,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await refreshUser();
        setSaveSuccessMsg("Company profile updated successfully.");
        setTimeout(() => {
          setIsEditModalOpen(false);
          setSaveSuccessMsg(null);
        }, 1200);
      }
    } catch (err) {
      console.error("Failed to update profile", err);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSelectOperationsView = (
    section: DashboardSection,
    subTab?: OperationsSubTab,
    statusFilter?: string
  ) => {
    setActiveSection(section);
    if (subTab) setOpsSubTab(subTab);
    if (statusFilter) setOpsStatusFilter(statusFilter);
  };

  const sections: { id: DashboardSection; label: string; icon: any }[] = [
    { id: "overview", label: "Function Workspace", icon: LayoutDashboard },
    { id: "roles", label: "Role Intelligence", icon: UserCheck },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "intelligence", label: "AI Intelligence", icon: Sparkles },
    { id: "operations", label: "Operations Centre", icon: Layers },
    { id: "regulatory", label: "Regulatory & Traceability", icon: Radar },
    { id: "risk-reports", label: "Risk, Audit & Reports", icon: ShieldAlert },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* 1. Redesigned Compliance Dashboard Header */}
          <DashboardHeader
            data={bundle}
            onEditProfile={() => setIsEditModalOpen(true)}
            onJumpToSection={(section, subTab) => handleSelectOperationsView(section, subTab)}
          />

          {/* 2. Prompt to Generate Checklist if Empty */}
          {!isLoading && !bundle.hasChecklist && (
            <div className="p-6 bg-white border border-blue-200 rounded-2xl text-left flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-blue-50 text-[#0C2D9C] border border-blue-100 rounded-full text-[10px] font-black uppercase tracking-wider">
                  Checklist Required
                </span>
                <h2 className="text-lg font-black text-[#0C1B3A] font-heading">
                  Generate Your Personalized ICP Compliance Checklist
                </h2>
                <p className="text-xs text-slate-600 max-w-2xl">
                  Calibrated for {company?.industrySector || "your industry"} ({company?.country || "India"}). Generate your statutory checklist to populate live KPIs, analytics, schedules, and traceability.
                </p>
                {generateError && (
                  <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5 mt-1">
                    {generateError}
                  </p>
                )}
              </div>
              <button
                onClick={handleGenerateChecklist}
                disabled={isGenerating}
                className="px-5 py-3 bg-[#0C2D9C] hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Analyzing Regulations...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Checklist Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 3. Single Primary Dashboard Navigation Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {sections.map((sec) => {
                const Icon = sec.icon;
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? "bg-gradient-to-r from-[#0C2D9C] to-[#2563EB] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#0C2D9C] hover:bg-blue-50/70"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-[#0C2D9C] hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          </div>

          {/* 4. Active Section Content */}
          {activeSection === "overview" && (
            <div className="space-y-6">
              <FunctionWorkspaceGrid
                checklistItems={bundle.checklistItems}
                worklistRecords={functionWorklist}
                isLoading={isLoading}
              />
              <EnterpriseAnalyticsSuite
                bundle={bundle}
                worklistRecords={functionWorklist}
                isLoading={isLoading}
              />
              <PeriodicityOverviewSection />
              <AiComplianceIntelligencePanel data={bundle} />
              <QuickActionsAndReports data={bundle} />
            </div>
          )}

          {activeSection === "roles" && (
            <RoleIntelligenceDashboard
              bundle={bundle}
              jira={jiraMonitoring}
              loading={isLoading}
            />
          )}

          {activeSection === "analytics" && (
            <div className="space-y-6">
              <ComplianceAnalyticsSection data={bundle} />
              <EnterpriseAnalyticsSuite
                bundle={bundle}
                worklistRecords={functionWorklist}
                isLoading={isLoading}
              />
            </div>
          )}

          {activeSection === "intelligence" && <AiComplianceIntelligencePanel data={bundle} />}

          {activeSection === "operations" && (
            <ComplianceOperationsCentre
              data={bundle}
              activeSubTab={opsSubTab}
              onSubTabChange={setOpsSubTab}
              statusFilter={opsStatusFilter}
              onStatusFilterChange={setOpsStatusFilter}
            />
          )}

          {activeSection === "regulatory" && (
            <RegulatoryAndRiskSection data={bundle} mode="regulatory" />
          )}

          {activeSection === "risk-reports" && (
            <div className="space-y-6">
              <RegulatoryAndRiskSection data={bundle} mode="risk" />
              <QuickActionsAndReports data={bundle} />
            </div>
          )}
        </div>
      </div>

      {/* Edit Company Profile Modal (Preserved) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-left">
            <h3 className="text-base font-black text-[#0C1B3A] font-heading">Edit Organization Profile</h3>
            {saveSuccessMsg && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {saveSuccessMsg}
              </div>
            )}
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={editCompanyName}
                  onChange={(e) => setEditCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Official Website</label>
                <input
                  type="text"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">State</label>
                  <input
                    type="text"
                    value={editState}
                    onChange={(e) => setEditState(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">City</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Company Size</label>
                <input
                  type="text"
                  value={editCompanySize}
                  onChange={(e) => setEditCompanySize(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  {isSavingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
