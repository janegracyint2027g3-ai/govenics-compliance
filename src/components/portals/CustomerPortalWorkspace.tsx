// src/components/portals/CustomerPortalWorkspace.tsx
// Phase 6, 7 & 8 — GOVENICS Unified Customer Workspace
// Real-time tenant workspace backed by live GRC & Compliance APIs

import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Calendar,
  Layers,
  FileCheck,
  RotateCcw,
  Upload,
  Link2,
  CreditCard,
  Users,
  Search,
  RefreshCw,
  ShieldAlert,
  ArrowRight
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SecurityControllerConsole } from "@/components/security/SecurityControllerConsole";

interface ObligationItem {
  id: string;
  title: string;
  act: string;
  section: string;
  department: string;
  dueDate: string;
  status: string;
  risk: string;
}

interface AuditItem {
  id: string;
  title: string;
  scope: string;
  auditor: string;
  step: string;
}

interface CapaItem {
  id: string;
  finding: string;
  rootCause: string;
  action: string;
  owner: string;
  status: string;
  dueDate?: string;
}

interface IntegrationItem {
  integrationId: string;
  provider: string;
  category: string;
  connectionStatus: string;
  syncSchedule: string;
  supportedFeatures: string[];
}

interface EvidenceItem {
  evidenceId?: string;
  id?: string;
  title?: string;
  fileName?: string;
  category?: string;
  uploadedAt?: string;
}

export const CustomerPortalWorkspace: React.FC = () => {
  const { user, company } = useAuth();
  const orgId = company?.companyId || user?.companyId || user?.userId || "";
  const tenantName = company?.companyName || user?.companyName || user?.fullName || "Your Organisation";

  const [activeTab, setActiveTab] = useState<
    "overview" | "register" | "calendar" | "audits" | "capa" | "evidence" | "integrations" | "billing" | "team" | "security"
  >("overview");

  const [registerFilter, setRegisterFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [complianceIndex, setComplianceIndex] = useState<number>(0);
  const [activeObligationsCount, setActiveObligationsCount] = useState<number>(0);
  const [completedObligationsCount, setCompletedObligationsCount] = useState<number>(0);
  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [audits, setAudits] = useState<AuditItem[]>([]);
  const [capas, setCapas] = useState<CapaItem[]>([]);
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);

  const loadWorkspaceData = useCallback(async () => {
    if (!orgId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    try {
      const [statsRes, checklistRes, auditsRes, capaRes, evidenceRes, integRes] = await Promise.allSettled([
        fetch("/api/grc/dashboard-stats", { credentials: "include" }),
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch(`/api/compliance/audits?orgId=${encodeURIComponent(orgId)}`, { credentials: "include" }),
        fetch("/api/grc/remediation", { credentials: "include" }),
        fetch("/api/grc/evidence-repo", { credentials: "include" }),
        fetch(`/api/integrations/registry?orgId=${encodeURIComponent(orgId)}`, { credentials: "include" })
      ]);

      let statsData: any = null;
      if (statsRes.status === "fulfilled" && statsRes.value.ok) {
        const json = await statsRes.value.json();
        if (json.success) statsData = json.stats;
      }

      let checklistItems: any[] = [];
      let checklistSummary: any = null;
      if (checklistRes.status === "fulfilled" && checklistRes.value.ok) {
        const json = await checklistRes.value.json();
        if (json.success && json.checklist) {
          checklistItems = json.checklist.items || [];
          checklistSummary = json.checklist.summary || null;
        }
      }

      const mappedObligations: ObligationItem[] = checklistItems.map((item: any, idx: number) => ({
        id: item.id || item.obligationId || `OBL-${idx + 1}`,
        title: item.title || item.requirementTitle || item.obligation || "Statutory Obligation",
        act: item.act || item.actName || item.law || "Applicable Regulation",
        section: item.section || item.rule || "General",
        department: item.department || item.category || "Compliance",
        dueDate: item.dueDate || item.deadline || "Ongoing",
        status: item.status === "Completed" || item.status === "Compliant" ? "Compliant" : item.status || "Not Started",
        risk: item.priority || item.riskLevel || "Medium"
      }));
      setObligations(mappedObligations);

      if (statsData && statsData.totalRequirements > 0) {
        setComplianceIndex(statsData.complianceRate ?? 0);
        setActiveObligationsCount(statsData.totalRequirements);
        setCompletedObligationsCount(statsData.compliantRequirements ?? 0);
      } else if (checklistItems.length > 0) {
        setComplianceIndex(checklistSummary?.completionPercentage ?? 0);
        setActiveObligationsCount(checklistItems.length);
        setCompletedObligationsCount(checklistSummary?.completedItems ?? 0);
      } else {
        setComplianceIndex(0);
        setActiveObligationsCount(0);
        setCompletedObligationsCount(0);
      }

      if (auditsRes.status === "fulfilled" && auditsRes.value.ok) {
        const json = await auditsRes.value.json();
        const rawAudits = Array.isArray(json.data) ? json.data : [];
        setAudits(
          rawAudits.map((a: any) => ({
            id: a.auditId || a.id,
            title: a.auditTitle || a.title,
            scope: a.scope || "Organization Scope",
            auditor: a.leadAuditor || a.auditor || "Assigned Auditor",
            step: a.currentStage || a.status || "In Progress"
          }))
        );
      } else {
        setAudits([]);
      }

      if (capaRes.status === "fulfilled" && capaRes.value.ok) {
        const json = await capaRes.value.json();
        const rawCapas = Array.isArray(json.capas) ? json.capas : [];
        setCapas(
          rawCapas.map((c: any) => ({
            id: c.capaId || c.id,
            finding: c.title || c.gapTitle || c.description || "Remediation Action",
            rootCause: c.rootCause || "Root cause analysis pending",
            action: c.correctiveAction || c.actionPlan || "Action plan in progress",
            owner: c.assignedTo || c.owner || user?.email || "Unassigned",
            status: c.stage || c.status || "Initiated",
            dueDate: c.targetCompletionDate
          }))
        );
      } else {
        setCapas([]);
      }

      if (evidenceRes.status === "fulfilled" && evidenceRes.value.ok) {
        const json = await evidenceRes.value.json();
        setEvidenceItems(Array.isArray(json.evidence) ? json.evidence : []);
      } else {
        setEvidenceItems([]);
      }

      if (integRes.status === "fulfilled" && integRes.value.ok) {
        const json = await integRes.value.json();
        setIntegrations(Array.isArray(json.data) ? json.data : []);
      } else {
        setIntegrations([]);
      }
    } catch (err) {
      console.error("Failed to load workspace data", err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId, user?.email]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const connectedIntegrations = integrations.filter(i => i.connectionStatus === "Connected");
  const openCapas = capas.filter(c => c.status !== "Closed" && c.status !== "Verified");
  const publishedAuditsCount = audits.filter(a => a.step.toLowerCase().includes("publish")).length;
  const reviewAuditsCount = audits.length - publishedAuditsCount;

  const calendarEvents = obligations
    .filter(o => o.dueDate && o.dueDate !== "Ongoing")
    .map(o => ({
      title: o.title,
      date: o.dueDate,
      type: o.act,
      status: o.status,
      dept: o.department
    }));

  const filteredObligations = obligations.filter(o => {
    if (registerFilter !== "All" && o.status !== registerFilter) return false;
    if (
      searchQuery &&
      !o.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !o.act.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs text-left">
      {/* Workspace Navigation Bar */}
      <div className="bg-slate-900 p-4 sm:p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              Enterprise Customer Workspace
            </span>
            <span className="text-xs text-slate-400">Tenant: {tenantName}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-heading tracking-tight">
            Comprehensive GRC Operations &amp; Intelligence Hub
          </h2>
        </div>
        <button
          onClick={loadWorkspaceData}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 border border-slate-700 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>{isLoading ? "Syncing..." : "Refresh Live Data"}</span>
        </button>
      </div>

      {/* Tabs Bar */}
      <div className="flex border-b border-slate-200 bg-slate-50/50 px-4 overflow-x-auto">
        {[
          { id: "overview", label: "Overview", icon: ShieldCheck },
          { id: "register", label: "Compliance Register", icon: Layers },
          { id: "calendar", label: "Calendar & Deadlines", icon: Calendar },
          { id: "audits", label: "Audits & Findings", icon: FileCheck },
          { id: "capa", label: "CAPA Management", icon: RotateCcw },
          { id: "evidence", label: "Evidence Vault", icon: Upload },
          { id: "integrations", label: "Integrations & APIs", icon: Link2 },
          { id: "billing", label: "Subscription & Billing", icon: CreditCard },
          { id: "team", label: "Team & RBAC", icon: Users },
          { id: "security", label: "Security Controller", icon: ShieldAlert }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3.5 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600 bg-white"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Compliance Index</span>
                <div className="text-2xl font-black text-emerald-600 mt-1">
                  {isLoading ? "—" : `${complianceIndex}%`}
                </div>
                <span className="text-[11px] text-slate-500">
                  {activeObligationsCount > 0
                    ? `${completedObligationsCount} of ${activeObligationsCount} statutory obligations verified`
                    : "No statutory obligations generated yet"}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Audits</span>
                <div className="text-2xl font-black text-blue-600 mt-1">
                  {isLoading ? "—" : `${audits.length} ${audits.length === 1 ? "Audit" : "Audits"}`}
                </div>
                <span className="text-[11px] text-slate-500">
                  {audits.length > 0
                    ? `${reviewAuditsCount} Active, ${publishedAuditsCount} Published`
                    : "No active audit programmes"}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CAPA Actions</span>
                <div className="text-2xl font-black text-amber-600 mt-1">
                  {isLoading ? "—" : `${openCapas.length} ${openCapas.length === 1 ? "Action" : "Actions"}`}
                </div>
                <span className="text-[11px] text-slate-500">
                  {openCapas.length > 0 ? "Under execution with evidence" : "No open remediation actions"}
                </span>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Connected Connectors</span>
                <div className="text-2xl font-black text-indigo-600 mt-1">
                  {isLoading ? "—" : `${connectedIntegrations.length} Active`}
                </div>
                <span className="text-[11px] text-slate-500">
                  {connectedIntegrations.length > 0
                    ? connectedIntegrations.map(i => i.provider).join(", ")
                    : "No connectors configured"}
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-5 bg-gradient-to-r from-blue-50/50 via-indigo-50/30 to-white">
              <h3 className="font-bold text-slate-900 text-sm">Regulatory Health &amp; Trust Gate Status</h3>
              <p className="text-xs text-slate-600 mt-1">
                {activeObligationsCount > 0
                  ? "Applicable obligations are mapped to primary source records in the GOVENICS Regulatory Intelligence Engine."
                  : "Generate your intelligent compliance checklist or create an assessment to begin tracking live regulatory obligations for your organisation."}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: COMPLIANCE REGISTER */}
        {activeTab === "register" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex gap-2">
                {["All", "Compliant", "In Progress", "Not Started"].map(st => (
                  <button
                    key={st}
                    onClick={() => setRegisterFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                      registerFilter === st ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search obligations or Acts..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-500"
                />
              </div>
            </div>

            {filteredObligations.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50/50">
                <p className="text-sm font-bold text-slate-800">No statutory obligations found</p>
                <p className="text-xs text-slate-500 mt-1">
                  Generate your compliance checklist to populate your live Compliance Register.
                </p>
                <Link
                  to="/compliance-assessment"
                  className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-500"
                >
                  <span>Go to Compliance Checklist</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Obligation ID</th>
                      <th className="p-3">Title &amp; Act Reference</th>
                      <th className="p-3">Department</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Risk</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredObligations.map(ob => (
                      <tr key={ob.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono font-bold text-slate-500">{ob.id}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{ob.title}</div>
                          <div className="text-[11px] text-slate-500">{ob.act} · {ob.section}</div>
                        </td>
                        <td className="p-3 text-slate-600">{ob.department}</td>
                        <td className="p-3 font-medium text-slate-800">{ob.dueDate}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ob.risk === "Critical" || ob.risk === "High"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            {ob.risk}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ob.status === "Compliant" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                          }`}>
                            {ob.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CALENDAR */}
        {activeTab === "calendar" && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Upcoming Statutory Deadlines &amp; Filings</h3>
            {calendarEvents.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50/50 text-xs text-slate-500">
                No dated statutory filings scheduled yet. Deadlines appear automatically once your checklist or assessments have due dates.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {calendarEvents.map((evt, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-xl p-4 bg-white flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">{evt.type}</span>
                      <h4 className="font-bold text-slate-900 text-sm mt-0.5">{evt.title}</h4>
                      <p className="text-xs text-slate-500 mt-1">Department: {evt.dept} · Due: {evt.date}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {evt.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: AUDITS */}
        {activeTab === "audits" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Active &amp; Completed Audit Programmes</h3>
              <Link
                to="/grc/assessments"
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-blue-500"
              >
                <span>Open Assessments</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {audits.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50/50 text-xs text-slate-500">
                No active audit programmes for {tenantName} yet.
              </div>
            ) : (
              <div className="space-y-3">
                {audits.map(aud => (
                  <div key={aud.id} className="border border-slate-200 rounded-xl p-4 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400">{aud.id}</span>
                      <h4 className="font-bold text-slate-900 text-sm">{aud.title}</h4>
                      <p className="text-xs text-slate-500">{aud.scope} · Lead: {aud.auditor}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {aud.step}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: CAPA */}
        {activeTab === "capa" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Corrective &amp; Preventive Actions (CAPA)</h3>
              <Link
                to="/grc/remediation"
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-blue-500"
              >
                <span>Manage CAPA</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {capas.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50/50 text-xs text-slate-500">
                No CAPA remediation actions recorded for {tenantName}.
              </div>
            ) : (
              <div className="space-y-3">
                {capas.map(c => (
                  <div key={c.id} className="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-slate-400">{c.id}</span>
                        <h4 className="font-bold text-slate-900 text-sm">{c.finding}</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        {c.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {c.rootCause}
                    </p>
                    <div className="flex justify-between items-center text-xs text-slate-500 pt-1">
                      <span>Action: {c.action}</span>
                      <span>Owner: {c.owner}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: EVIDENCE */}
        {activeTab === "evidence" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Evidence Document Vault (KRM Integrated)</h3>
              <Link
                to="/grc/evidence"
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 hover:bg-blue-500"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Open Evidence Repository</span>
              </Link>
            </div>
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 text-xs text-slate-600">
              {evidenceItems.length === 0
                ? "No evidence files uploaded yet. Upload compliance evidence in the Evidence Repository to link records to statutory obligations."
                : `${evidenceItems.length} evidence ${evidenceItems.length === 1 ? "record" : "records"} stored in your Evidence Repository.`}
            </div>
          </div>
        )}

        {/* TAB 7: INTEGRATIONS */}
        {activeTab === "integrations" && (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Enterprise Integrations &amp; Connectors</h3>
            {integrations.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50/50 text-xs text-slate-500">
                No integrations configured for {tenantName}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {integrations.map(integ => (
                  <div key={integ.integrationId} className="border border-slate-200 rounded-xl p-4 bg-white flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{integ.category}</span>
                      <h4 className="font-bold text-slate-900 text-sm mt-0.5">{integ.provider}</h4>
                      <p className="text-xs text-slate-500 mt-1">{integ.supportedFeatures.join(", ")}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Sync: {integ.syncSchedule}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      integ.connectionStatus === "Connected"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                    }`}>
                      {integ.connectionStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 8: BILLING */}
        {activeTab === "billing" && (
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Subscription &amp; Billing</h3>
              <p className="text-xs text-slate-500">
                Organisation: {tenantName} · Active Workspace Session
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/50 text-xs text-slate-500">
              No billing invoices have been issued for this workspace yet.
            </div>
          </div>
        )}

        {/* TAB 9: TEAM */}
        {activeTab === "team" && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Organization Users &amp; Access Control</h3>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Assigned Role</th>
                    <th className="p-3">Organisation</th>
                    <th className="p-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {user ? (
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-slate-900">{user.fullName}</td>
                      <td className="p-3 text-slate-600">{user.email}</td>
                      <td className="p-3 font-medium text-blue-700">{user.designation || "Enterprise Lead"}</td>
                      <td className="p-3 text-slate-600">{tenantName}</td>
                      <td className="p-3 text-right">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {user.accountStatus || "Active"}
                        </span>
                      </td>
                    </tr>
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        No active user session found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 10: SECURITY CONTROLLER */}
        {activeTab === "security" && (
          <SecurityControllerConsole />
        )}
      </div>
    </div>
  );
};
