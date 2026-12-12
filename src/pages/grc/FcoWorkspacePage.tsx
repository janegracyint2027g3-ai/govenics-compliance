// src/pages/grc/FcoWorkspacePage.tsx
// Phase 4 — Financial Compliance Officer (FCO) Independent Workspace
import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  Landmark,
  Receipt,
  Calculator,
  Building2,
  FileSearch,
  ClipboardCheck,
  ShieldCheck,
  FileSpreadsheet,
  PlusCircle,
  Download,
  RefreshCw,
  Send,
} from "lucide-react";

type FcoTab = "overview" | "gst" | "tax" | "mca" | "statutory" | "internal" | "controls" | "reports";

const GST_SUBTABS = [
  "GST Overview",
  "GST Registration",
  "GSTR-1",
  "GSTR-3B",
  "GSTR-2B Reconciliation",
  "Input Tax Credit",
  "GSTR-9",
  "GSTR-9C",
  "E-Invoicing",
  "E-Way Bills",
  "GST Notices",
  "GST Reports",
] as const;

const FCO_REPORTS = [
  "Monthly Financial Compliance Report",
  "GST Reconciliation Report",
  "Tax Compliance Report",
  "Statutory Audit Report",
  "Internal Audit Report",
  "Financial Risk Report",
  "Outstanding Filing Report",
];

export default function FcoWorkspacePage() {
  const { company, user } = useAuth();
  const [activeTab, setActiveTab] = useState<FcoTab>("overview");
  const [gstSubTab, setGstSubTab] = useState<(typeof GST_SUBTABS)[number]>("GST Overview");
  const [loading, setLoading] = useState(true);
  const [jiraSyncing, setJiraSyncing] = useState(false);
  const [jiraMsg, setJiraMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fcoData, setFcoData] = useState<any>({
    kpis: {
      totalFinancialObligations: 0,
      gstCompliancePct: 0,
      taxFilingStatus: "No filings logged",
      pendingFilings: 0,
      overdueReturns: 0,
      auditFindings: 0,
      openControlIssues: 0,
      financialRiskScore: 0,
    },
    applicability: { mcaApplicability: [], gstApplicability: [] },
    gstRegistrations: [],
    gstReturns: [],
    gstReconciliations: [],
    gstNotices: [],
    taxRecords: [],
    mcaFilings: [],
    statutoryAudits: [],
    internalAudits: [],
    financialControls: [],
  });

  // Forms
  const [newGstin, setNewGstin] = useState({ gstin: "", stateName: "", registrationType: "Regular" });
  const [newGstReturn, setNewGstReturn] = useState({ gstin: "", returnType: "GSTR-3B", taxPeriod: "", taxLiability: "", itcClaimed: "" });
  const [newRecon, setNewRecon] = useState({ gstin: "", taxPeriod: "", reconciliationType: "GSTR-2B vs Purchase Register", reportedAmount: "", matchedAmount: "" });
  const [newTax, setNewTax] = useState({ taxType: "TDS (Form 26Q)", financialYear: "2026-27", dueDate: "", amountPaid: "" });
  const [newMca, setNewMca] = useState({ formName: "AOC-4", financialYear: "2025-26", srn: "", status: "Pending" });
  const [newStatAudit, setNewStatAudit] = useState({ financialYear: "2025-26", auditorName: "", firmRegNo: "", findingsCount: "0" });
  const [newIntAudit, setNewIntAudit] = useState({ auditArea: "", department: "Finance", scheduleQuarter: "Q3 FY26-27", riskRating: "Medium" });
  const [newControl, setNewControl] = useState({ controlDomain: "Payment Approval Control", controlName: "", makerRole: "Accounts Executive", checkerRole: "CFO" });

  useEffect(() => {
    document.title = "Financial Compliance Officer Workspace | GOVENICS";
  }, []);

  const loadFcoData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/fco", { credentials: "include" });
      if (res.ok) {
        const j = await res.json();
        if (j.success) setFcoData(j);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFcoData();
  }, [loadFcoData]);

  const addRecord = async (entityType: string, record: any, reset: () => void) => {
    const res = await fetch("/api/grc/fco", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, record }),
    });
    if (res.ok) {
      reset();
      await loadFcoData();
    }
  };

  const updateStatus = async (collection: string, id: string, status: string) => {
    const res = await fetch("/api/grc/fco", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collection, id, updates: { status } }),
    });
    if (res.ok) {
      await loadFcoData();
    }
  };

  const exportReport = (title: string) => {
    const rows = [
      ...fcoData.gstReturns.map((r: any) => `"${title}","GST","${r.returnType}","${r.gstin}","${r.taxPeriod}","${r.status}"`),
      ...fcoData.taxRecords.map((t: any) => `"${title}","Income Tax","${t.taxType}","${t.financialYear}","${t.dueDate}","${t.status}"`),
      ...fcoData.mcaFilings.map((m: any) => `"${title}","MCA","${m.formName}","${m.financialYear}","${m.srn || ""}","${m.status}"`),
    ];
    const csv = ["Report,Domain,Form/Type,Identifier,Period/Date,Status", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const k = fcoData.kpis;
  const tabs: { id: FcoTab; label: string; icon: any }[] = [
    { id: "overview", label: "FCO Overview", icon: Landmark },
    { id: "gst", label: "A. GST Compliance", icon: Receipt },
    { id: "tax", label: "B. Income Tax", icon: Calculator },
    { id: "mca", label: "C. MCA & ROC", icon: Building2 },
    { id: "statutory", label: "D. Statutory Audit", icon: FileSearch },
    { id: "internal", label: "E. Internal Audit", icon: ClipboardCheck },
    { id: "controls", label: "F. Financial Controls", icon: ShieldCheck },
    { id: "reports", label: "G. Financial Reporting", icon: FileSpreadsheet },
  ];

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                Dedicated Financial Governance · {company?.companyName || "Enterprise"}
              </div>
              <h1 className="text-2xl font-black font-heading mt-1">
                Financial Compliance Officer (FCO) Workspace
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                Multi-GSTIN management, GST reconciliations, Income Tax, MCA/ROC filings, Statutory &amp; Internal Audits, and Internal Controls
              </p>
            </div>
            <div className="flex flex-wrap gap-2 self-start sm:self-auto">
              <button
                onClick={async () => {
                  setJiraSyncing(true);
                  setJiraMsg(null);
                  try {
                    const period = new Date().toISOString().slice(0, 7);
                    const obligations = [
                      ...(fcoData.gstReturns || []).map((r: any, idx: number) => ({
                        obligationId: r.id || `FCO-GST-${idx + 1}`,
                        complianceName: `${r.returnType || "GST Return"} (${r.period || period})`,
                        statutoryReference: "CGST Act, 2017",
                        compliancePeriod: r.period || period,
                        periodicity: "Monthly",
                        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(r.dueDate || "") ? r.dueDate : undefined,
                        jurisdiction: company?.state ? `${company.state}, India` : "India",
                        authority: "CBIC / GSTN",
                        priority: "High",
                        riskLevel: "High",
                      })),
                      ...(fcoData.taxRecords || []).map((t: any, idx: number) => ({
                        obligationId: t.id || `FCO-TAX-${idx + 1}`,
                        complianceName: t.title || t.formName || `Income Tax / TDS (${t.section || "IT Act"})`,
                        statutoryReference: t.section || "Income Tax Act, 1961",
                        compliancePeriod: t.period || period,
                        periodicity: t.frequency || "Quarterly",
                        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate || "") ? t.dueDate : undefined,
                        jurisdiction: "Central (India)",
                        authority: "Income Tax Department",
                        priority: "High",
                        riskLevel: "High",
                      })),
                    ];
                    if (obligations.length === 0) {
                      obligations.push({
                        obligationId: "FCO-GSTR3B-CORE",
                        complianceName: "GSTR-3B Monthly Return & Tax Payment",
                        statutoryReference: "Section 39(1) CGST Act, 2017",
                        compliancePeriod: period,
                        periodicity: "Monthly",
                        jurisdiction: company?.state ? `${company.state}, India` : "India",
                        authority: "CBIC / GST Council",
                        requiredDocuments: "GSTR-3B Working Sheet, Electronic Cash/Credit Ledger, GSTR-2B Reconciliation",
                        priority: "Critical",
                        riskLevel: "High",
                      });
                    }
                    const res = await fetch("/api/compliance/jira-automation", {
                      method: "POST",
                      credentials: "include",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "activate_category",
                        companyId: company?.companyId || "ORG-DEFAULT",
                        companyName: company?.companyName || "Enterprise",
                        category: "Finance",
                        assigneeEmail: user?.email,
                        obligations,
                      }),
                    });
                    const json = await res.json();
                    if (res.ok && json.success) {
                      setJiraMsg({
                        ok: true,
                        text: `Finance synced to Jira GV: Parent ${json.parentJiraKey}, ${json.createdCount} subtasks created (${json.skippedDuplicatesCount} duplicates skipped).`,
                      });
                    } else {
                      setJiraMsg({ ok: false, text: json.error || "Jira sync failed." });
                    }
                  } catch (e: any) {
                    setJiraMsg({ ok: false, text: e?.message || "Jira sync failed." });
                  } finally {
                    setJiraSyncing(false);
                  }
                }}
                disabled={jiraSyncing || loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{jiraSyncing ? "Syncing Jira..." : "Activate Finance in Jira (GV)"}</span>
              </button>
              <button
                onClick={loadFcoData}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Sync FCO Data</span>
              </button>
            </div>
          </div>
          {jiraMsg && (
            <div className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${jiraMsg.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
              {jiraMsg.text}
            </div>
          )}

          {/* Primary FCO Navigation */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex flex-wrap gap-1 shadow-xs">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-[#0C2D9C] text-white"
                      : "text-slate-600 hover:bg-blue-50 hover:text-[#0C2D9C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Financial Obligations", val: k.totalFinancialObligations },
                { label: "GST Compliance %", val: `${k.gstCompliancePct}%` },
                { label: "Tax Filing Status", val: k.taxFilingStatus },
                { label: "Pending Financial Filings", val: k.pendingFilings },
                { label: "Overdue Returns", val: k.overdueReturns },
                { label: "Audit Findings", val: k.auditFindings },
                { label: "Open Control Issues", val: k.openControlIssues },
                { label: "Financial Risk Score", val: k.financialRiskScore },
              ].map((item) => (
                <div key={item.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.label}</div>
                  <div className="text-2xl font-black text-[#0C1B3A] mt-1">{loading ? "—" : item.val}</div>
                </div>
              ))}
            </div>
          )}

          {/* A. GST COMPLIANCE MODULE (12 Sub-Tabs) */}
          {activeTab === "gst" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-1 shadow-xs">
                {GST_SUBTABS.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setGstSubTab(sub)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                      gstSubTab === sub ? "bg-[#2563EB] text-white" : "text-slate-600 hover:bg-blue-50"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>

              {gstSubTab === "GST Overview" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h2 className="text-sm font-black text-[#0C1B3A]">GST Return Applicability Assessment</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {fcoData.applicability.gstApplicability.map((g: any) => (
                      <div key={g.returnType} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex justify-between items-start gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900">{g.returnType}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{g.basis}</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          g.applicable ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"
                        }`}>
                          {g.applicable ? "Applicable" : "Exempt / Verify"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {gstSubTab === "GST Registration" && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <h2 className="text-sm font-black text-[#0C1B3A]">Multi-GSTIN &amp; State-wise Registration</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="15-digit GSTIN..."
                      value={newGstin.gstin}
                      onChange={(e) => setNewGstin({ ...newGstin, gstin: e.target.value })}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      placeholder="State (e.g., Tamil Nadu)"
                      value={newGstin.stateName}
                      onChange={(e) => setNewGstin({ ...newGstin, stateName: e.target.value })}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <button
                      onClick={() =>
                        newGstin.gstin &&
                        addRecord("gstRegistration", newGstin, () => setNewGstin({ gstin: "", stateName: "", registrationType: "Regular" }))
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Add GSTIN</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {fcoData.gstRegistrations.map((g: any) => (
                      <div key={g.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                        <span className="font-mono font-bold text-[#0C1B3A]">{g.gstin}</span>
                        <span className="text-slate-600">{g.stateName} ({g.registrationType})</span>
                        <span className="text-emerald-700 font-bold">{g.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(gstSubTab === "GSTR-2B Reconciliation" || gstSubTab === "Input Tax Credit") && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <h2 className="text-sm font-black text-[#0C1B3A]">GSTR-1 vs 3B &amp; GSTR-2B Purchase Reconciliation</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      placeholder="Tax Period (e.g., Nov 2026)"
                      value={newRecon.taxPeriod}
                      onChange={(e) => setNewRecon({ ...newRecon, taxPeriod: e.target.value })}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <input
                      type="number"
                      placeholder="Reported Amount (₹)"
                      value={newRecon.reportedAmount}
                      onChange={(e) => setNewRecon({ ...newRecon, reportedAmount: e.target.value })}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <input
                      type="number"
                      placeholder="Matched Amount (₹)"
                      value={newRecon.matchedAmount}
                      onChange={(e) => setNewRecon({ ...newRecon, matchedAmount: e.target.value })}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                    />
                    <button
                      onClick={() =>
                        newRecon.taxPeriod &&
                        addRecord("gstReconciliation", newRecon, () =>
                          setNewRecon({ gstin: "", taxPeriod: "", reconciliationType: "GSTR-2B vs Purchase Register", reportedAmount: "", matchedAmount: "" })
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                    >
                      Run Reconciliation
                    </button>
                  </div>
                  {fcoData.gstReconciliations.map((rc: any) => (
                    <div key={rc.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                      <span className="font-bold">{rc.taxPeriod} · {rc.reconciliationType}</span>
                      <span>Mismatch: ₹{rc.mismatchAmount}</span>
                      <span className={`font-bold ${rc.mismatchAmount === 0 ? "text-emerald-700" : "text-rose-700"}`}>
                        {rc.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {gstSubTab !== "GST Overview" &&
                gstSubTab !== "GST Registration" &&
                gstSubTab !== "GSTR-2B Reconciliation" &&
                gstSubTab !== "Input Tax Credit" && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                    <h2 className="text-sm font-black text-[#0C1B3A]">{gstSubTab} Tracking</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        placeholder="GSTIN..."
                        value={newGstReturn.gstin}
                        onChange={(e) => setNewGstReturn({ ...newGstReturn, gstin: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        placeholder="Period (e.g., Nov 2026)"
                        value={newGstReturn.taxPeriod}
                        onChange={(e) => setNewGstReturn({ ...newGstReturn, taxPeriod: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                      />
                      <input
                        type="number"
                        placeholder="Tax Liability (₹)"
                        value={newGstReturn.taxLiability}
                        onChange={(e) => setNewGstReturn({ ...newGstReturn, taxLiability: e.target.value })}
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                      />
                      <button
                        onClick={() =>
                          newGstReturn.taxPeriod &&
                          addRecord("gstReturn", { ...newGstReturn, returnType: gstSubTab }, () =>
                            setNewGstReturn({ gstin: "", returnType: gstSubTab, taxPeriod: "", taxLiability: "", itcClaimed: "" })
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                      >
                        Log {gstSubTab}
                      </button>
                    </div>
                    {fcoData.gstReturns.map((r: any) => (
                      <div key={r.id} className="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{r.returnType} · {r.taxPeriod}</div>
                          <div className="text-[11px] text-slate-500">
                            {r.legislation || "CGST Act"} · Due: {r.dueDate || "Monthly"} · GSTIN: {r.gstin || "Primary"}
                          </div>
                        </div>
                        <select
                          value={r.status}
                          onChange={(e) => updateStatus("gstReturns", r.id, e.target.value)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-[#0C2D9C] bg-blue-50 self-start sm:self-auto"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Filed">Filed</option>
                          <option value="Overdue">Overdue</option>
                          <option value="Not Applicable">Not Applicable</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* B. INCOME TAX */}
          {activeTab === "tax" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Income Tax, Advance Tax, TDS &amp; TCS Compliance</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={newTax.taxType}
                  onChange={(e) => setNewTax({ ...newTax, taxType: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                >
                  <option value="TDS (Form 26Q)">TDS (Form 26Q)</option>
                  <option value="TDS Salary (Form 24Q)">TDS Salary (Form 24Q)</option>
                  <option value="TCS (Form 27EQ)">TCS (Form 27EQ)</option>
                  <option value="Advance Tax">Advance Tax</option>
                  <option value="Income Tax Return (ITR-6)">Income Tax Return (ITR-6)</option>
                  <option value="Tax Audit (Form 3CD)">Tax Audit (Form 3CD)</option>
                </select>
                <input
                  type="text"
                  placeholder="FY (e.g., 2026-27)"
                  value={newTax.financialYear}
                  onChange={(e) => setNewTax({ ...newTax, financialYear: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="date"
                  value={newTax.dueDate}
                  onChange={(e) => setNewTax({ ...newTax, dueDate: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <button
                  onClick={() => addRecord("taxRecord", newTax, () => setNewTax({ ...newTax, dueDate: "", amountPaid: "" }))}
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Add Tax Filing
                </button>
              </div>
              {fcoData.taxRecords.map((t: any) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{t.taxType} (FY {t.financialYear})</div>
                    <div className="text-[11px] text-slate-500">
                      {t.legislation || "Income-tax Act, 1961"} · Due: {t.dueDate || "Statutory"}
                    </div>
                  </div>
                  <select
                    value={t.status}
                    onChange={(e) => updateStatus("taxRecords", t.id, e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-[#0C2D9C] bg-blue-50 self-start sm:self-auto"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Filed">Filed</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Not Applicable">Not Applicable</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* C. MCA & ROC */}
          {activeTab === "mca" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-black text-[#0C1B3A]">MCA &amp; ROC Form Applicability (Based on Entity Constitution &amp; Size)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {fcoData.applicability.mcaApplicability.map((m: any) => (
                    <div key={m.form} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex justify-between items-start gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{m.form}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{m.basis}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        m.applicable ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500"
                      }`}>
                        {m.applicable ? "Applicable" : "Not Applicable"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-black text-[#0C1B3A]">ROC Filing &amp; SRN Tracker</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={newMca.formName}
                    onChange={(e) => setNewMca({ ...newMca, formName: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="AOC-4">AOC-4</option>
                    <option value="AOC-4 XBRL">AOC-4 XBRL</option>
                    <option value="MGT-7">MGT-7</option>
                    <option value="MGT-7A">MGT-7A</option>
                    <option value="ADT-1">ADT-1</option>
                  </select>
                  <input
                    type="text"
                    placeholder="FY (e.g., 2025-26)"
                    value={newMca.financialYear}
                    onChange={(e) => setNewMca({ ...newMca, financialYear: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="MCA SRN (if filed)"
                    value={newMca.srn}
                    onChange={(e) => setNewMca({ ...newMca, srn: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                  />
                  <button
                    onClick={() => addRecord("mcaFiling", newMca, () => setNewMca({ ...newMca, srn: "" }))}
                    className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                  >
                    Record ROC Filing
                  </button>
                </div>
                {fcoData.mcaFilings.map((m: any) => (
                  <div key={m.id} className="p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                          {getComplianceGovtCode({ title: m.formName, legislation: m.legislation || "Companies Act, 2013" })}
                        </span>
                        <span className="font-bold text-slate-900">{m.formName} (FY {m.financialYear})</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {m.legislation || "Companies Act, 2013"} · Due: {m.dueDate || "Statutory"} · SRN: {m.srn || "Pending"}
                      </div>
                    </div>
                    <select
                      value={m.status}
                      onChange={(e) => updateStatus("mcaFilings", m.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-[#0C2D9C] bg-blue-50 self-start sm:self-auto"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Filed">Filed</option>
                      <option value="Overdue">Overdue</option>
                      <option value="Not Applicable">Not Applicable</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* D. STATUTORY AUDIT */}
          {activeTab === "statutory" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Statutory Audit Management</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Auditor / Firm Name..."
                  value={newStatAudit.auditorName}
                  onChange={(e) => setNewStatAudit({ ...newStatAudit, auditorName: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="ICAI FRN..."
                  value={newStatAudit.firmRegNo}
                  onChange={(e) => setNewStatAudit({ ...newStatAudit, firmRegNo: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="FY (e.g., 2025-26)"
                  value={newStatAudit.financialYear}
                  onChange={(e) => setNewStatAudit({ ...newStatAudit, financialYear: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <button
                  onClick={() =>
                    newStatAudit.auditorName &&
                    addRecord("statutoryAudit", newStatAudit, () => setNewStatAudit({ financialYear: "2025-26", auditorName: "", firmRegNo: "", findingsCount: "0" }))
                  }
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Appoint / Plan Audit
                </button>
              </div>
              {fcoData.statutoryAudits.map((a: any) => (
                <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <span className="font-bold">{a.auditorName} (FRN: {a.firmRegNo || "N/A"})</span>
                  <span>FY {a.financialYear}</span>
                  <span className="font-bold text-[#0C2D9C]">{a.status}</span>
                </div>
              ))}
            </div>
          )}

          {/* E. INTERNAL AUDIT */}
          {activeTab === "internal" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Internal Audit Universe &amp; Risk-Based Schedule</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Process / Audit Area..."
                  value={newIntAudit.auditArea}
                  onChange={(e) => setNewIntAudit({ ...newIntAudit, auditArea: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Department..."
                  value={newIntAudit.department}
                  onChange={(e) => setNewIntAudit({ ...newIntAudit, department: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Quarter (e.g., Q3 FY26-27)"
                  value={newIntAudit.scheduleQuarter}
                  onChange={(e) => setNewIntAudit({ ...newIntAudit, scheduleQuarter: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <button
                  onClick={() =>
                    newIntAudit.auditArea &&
                    addRecord("internalAudit", newIntAudit, () => setNewIntAudit({ auditArea: "", department: "Finance", scheduleQuarter: "Q3 FY26-27", riskRating: "Medium" }))
                  }
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Schedule Internal Audit
                </button>
              </div>
              {fcoData.internalAudits.map((a: any) => (
                <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <span className="font-bold">{a.auditArea} ({a.department})</span>
                  <span>{a.scheduleQuarter}</span>
                  <span className="font-bold text-[#0C2D9C]">{a.status}</span>
                </div>
              ))}
            </div>
          )}

          {/* F. FINANCIAL INTERNAL CONTROLS */}
          {activeTab === "controls" && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-black text-[#0C1B3A]">Financial Internal Controls (Maker-Checker &amp; SoD)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select
                  value={newControl.controlDomain}
                  onChange={(e) => setNewControl({ ...newControl, controlDomain: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Payment Approval Control">Payment Approval Control</option>
                  <option value="Expense Control">Expense Control</option>
                  <option value="Vendor Master Control">Vendor Master Control</option>
                  <option value="Purchase Control">Purchase Control</option>
                  <option value="Revenue Recognition Control">Revenue Recognition Control</option>
                  <option value="Journal Entry Control">Journal Entry Control</option>
                </select>
                <input
                  type="text"
                  placeholder="Control name..."
                  value={newControl.controlName}
                  onChange={(e) => setNewControl({ ...newControl, controlName: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Checker role (e.g., CFO)"
                  value={newControl.checkerRole}
                  onChange={(e) => setNewControl({ ...newControl, checkerRole: e.target.value })}
                  className="px-3 py-2 text-xs border border-slate-200 rounded-xl"
                />
                <button
                  onClick={() =>
                    newControl.controlName &&
                    addRecord("financialControl", newControl, () => setNewControl({ ...newControl, controlName: "" }))
                  }
                  className="px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold"
                >
                  Add Control
                </button>
              </div>
              {fcoData.financialControls.map((c: any) => (
                <div key={c.id} className="p-3 rounded-xl border border-slate-200 flex justify-between text-xs">
                  <span className="font-bold">{c.controlName} ({c.controlDomain})</span>
                  <span>Maker: {c.makerRole} → Checker: {c.checkerRole}</span>
                  <span className="font-bold text-emerald-700">{c.effectiveness}</span>
                </div>
              ))}
            </div>
          )}

          {/* G. FINANCIAL REPORTING */}
          {activeTab === "reports" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FCO_REPORTS.map((rep) => (
                <div key={rep} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-black text-[#0C1B3A]">{rep}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Export live GST, Income Tax, MCA, Audit, and Control records.
                    </p>
                  </div>
                  <button
                    onClick={() => exportReport(rep)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
