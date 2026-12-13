// src/pages/grc/DomainCompliancePage.tsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { KpiCard } from "@/components/grc/KpiCard";
import { getComplianceGovtCode } from "@/utils/complianceCodes";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  Upload,
  Send,
} from "lucide-react";

interface DomainMeta {
  title: string;
  subtitle: string;
  matchCategories: string[];
  keywords: RegExp;
}

const DOMAIN_META: Record<string, DomainMeta> = {
  labour: {
    title: "Labour & Employment Compliance",
    subtitle: "EPF, ESIC, Minimum Wages, Bonus, Gratuity, POSH Act, Contract Labour & Shops/Establishments",
    matchCategories: ["Labour & Employment Compliance"],
    keywords: /labour|employment|epf|esic|posh|wage|bonus|gratuity|shop|contract/i,
  },
  factory: {
    title: "Factory & Industrial Compliance",
    subtitle: "Factories Act Licensing, Boilers & Pressure Vessels, Fire Safety & Explosives/Hazardous Materials",
    matchCategories: [
      "Factory & Industrial Compliance",
      "Fire & Emergency Safety Compliance",
      "Explosives & Hazardous Materials Compliance",
    ],
    keywords: /factory|factories|industrial|fire|explosive|peso|boiler|machinery|pressure/i,
  },
  environmental: {
    title: "Environmental, Health & Safety (EHS) Compliance",
    subtitle: "CPCB / SPCB CTE & CTO Consents, Hazardous & E-Waste, Occupational Health & ESG Disclosures",
    matchCategories: [
      "Environmental Compliance",
      "Health & Safety Compliance (EHS)",
      "ESG & Sustainability Compliance",
    ],
    keywords: /environment|pollution|cpcb|spcb|ehs|health|safety|waste|esg|brsr/i,
  },
  tax: {
    title: "Tax, GST & Financial Compliance",
    subtitle: "GST Returns (GSTR-1/3B/9), Income Tax, TDS/TCS, Advance Tax & Statutory Financial Audits",
    matchCategories: ["Tax & Financial Compliance"],
    keywords: /gst|tax|tds|tcs|income|audit|financial|pan|tan/i,
  },
  corporate: {
    title: "Corporate Governance & MCA Compliance",
    subtitle: "Companies Act 2013, MCA/ROC Filings (AOC-4, MGT-7, DIR-12), Board Governance & Internal Controls",
    matchCategories: [
      "Corporate & Business Compliance",
      "Corporate Governance & Board Compliance",
      "Risk Management & Internal Controls",
    ],
    keywords: /corporate|mca|roc|company|companies|board|director|governance|aoc|mgt/i,
  },
  cyber: {
    title: "Cybersecurity, Data Privacy & IP Compliance",
    subtitle: "DPDP Act 2023, CERT-In 6-Hour Incident Reporting, IT Act 2000, ISO 27001 & Intellectual Property",
    matchCategories: [
      "Cybersecurity & Data Privacy Compliance",
      "Intellectual Property Compliance",
    ],
    keywords: /cyber|dpdp|privacy|data|cert-in|it act|iso 27001|intellectual|trademark|patent/i,
  },
  licensing: {
    title: "Licensing, Regulatory & Trade Compliance",
    subtitle: "FSSAI, BIS Quality Standards, Municipal Permits, Import/Export (DGFT/IEC) & Sectoral Reporting",
    matchCategories: [
      "Licensing, Registration & Certifications",
      "Industry-Specific Regulatory Compliance",
      "Product Quality & Standards Compliance",
      "Import, Export & International Trade Compliance",
      "Supply Chain Compliance",
      "Local Authority & Municipal Compliance",
      "Sector-Specific Regulatory Reporting",
    ],
    keywords: /licen|fssai|bis|municipal|trade|import|export|iec|dgft|sector|regulatory|rbi|sebi/i,
  },
  trade: {
    title: "Trade, Customs & Supply Chain Compliance",
    subtitle: "DGFT / IEC Import-Export Regulations, Customs Act, Cross-Border Trade & Supply Chain Due Diligence",
    matchCategories: [
      "Import, Export & International Trade Compliance",
      "Supply Chain Compliance",
    ],
    keywords: /trade|import|export|customs|dgft|iec|supply chain|fema|shipping|port/i,
  },
  quality: {
    title: "Product Quality, Standards & IP Compliance",
    subtitle: "BIS / ISI Standards, ISO Quality Management, Legal Metrology, Trademarks, Patents & Copyrights",
    matchCategories: [
      "Product Quality & Standards Compliance",
      "Intellectual Property Compliance",
    ],
    keywords: /quality|bis|isi|iso 9001|metrology|standard|intellectual|patent|trademark|copyright|ipr/i,
  },
};

export default function DomainCompliancePage() {
  const { domainKey = "labour" } = useParams<{ domainKey: string }>();
  const { company, user } = useAuth();
  const meta = DOMAIN_META[domainKey] || DOMAIN_META.labour;

  const [items, setItems] = useState<any[]>([]);
  const [hasSavedChecklist, setHasSavedChecklist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [jiraSyncing, setJiraSyncing] = useState(false);
  const [jiraFeedback, setJiraFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    document.title = `${meta.title} | GOVENICS GRC`;
  }, [meta.title]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const chkRes = await fetch("/api/compliance/checklist", { credentials: "include" });
      const chkJson = await chkRes.json();
      if (chkRes.ok && chkJson.success && chkJson.checklist?.items?.length) {
        setItems(chkJson.checklist.items);
        setHasSavedChecklist(true);
      } else {
        setHasSavedChecklist(false);
        const ccoRes = await fetch("/api/grc/cco", { credentials: "include" });
        const ccoJson = await ccoRes.json();
        if (ccoRes.ok && ccoJson.success && Array.isArray(ccoJson.obligations)) {
          setItems(ccoJson.obligations);
        } else {
          setItems([]);
        }
      }
      } finally {
      setLoading(false);
    }
  }, []);

  const handleActivateJira = async () => {
    if (!domainItems.length) {
      setJiraFeedback({ ok: false, text: "No applicable obligations in this domain to sync to Jira." });
      return;
    }
    setJiraSyncing(true);
    setJiraFeedback(null);
    try {
      const period = new Date().toISOString().slice(0, 7);
      const res = await fetch("/api/compliance/jira-automation", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate_category",
          companyId: company?.companyId || "ORG-DEFAULT",
          companyName: company?.companyName || "Organisation",
          category: domainKey === "tax" ? "Finance" : meta.title,
          assigneeEmail: user?.email,
          obligations: domainItems.map((it) => ({
            obligationId: it.ruleId || it.id || it.title,
            complianceName: it.title,
            statutoryReference: it.legislation || it.act || meta.title,
            compliancePeriod: it.frequency?.toLowerCase().includes("annual") ? String(new Date().getFullYear()) : period,
            periodicity: it.frequency || "Monthly",
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(it.deadline || "") ? it.deadline : undefined,
            jurisdiction: company?.state ? `${company.state}, India` : "India",
            authority: it.authority || "Regulatory Authority",
            requiredDocuments: Array.isArray(it.evidenceRequired) ? it.evidenceRequired.join(", ") : it.evidenceRequired || "",
            penaltyDetails: it.penaltyExposure || "",
            priority: it.priority || "Medium",
            riskLevel: it.priority === "Critical" ? "Critical" : it.priority === "High" ? "High" : "Medium",
          })),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setJiraFeedback({
          ok: true,
          text: `Jira Project GV synced: Parent ${json.parentJiraKey}, ${json.createdCount} subtasks created, ${json.skippedDuplicatesCount} duplicates skipped.`,
        });
      } else {
        setJiraFeedback({ ok: false, text: json.error || "Jira sync failed." });
      }
    } catch (err: any) {
      setJiraFeedback({ ok: false, text: err?.message || "Jira sync failed." });
    } finally {
      setJiraSyncing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const domainItems = useMemo(() => {
    return items.filter(
      (it) =>
        meta.matchCategories.includes(it.category) ||
        meta.keywords.test(`${it.category || ""} ${it.title || ""} ${it.legislation || ""}`)
    );
  }, [items, meta]);

  const stats = useMemo(() => {
    const total = domainItems.length;
    const completed = domainItems.filter((i) => i.status === "Completed").length;
    const inProgress = domainItems.filter((i) => i.status === "In Progress" || i.status === "Under Review").length;
    const highRisk = domainItems.filter(
      (i) => (i.priority === "Critical" || i.priority === "High") && i.status !== "Completed"
    ).length;
    return { total, completed, inProgress, highRisk };
  }, [domainItems]);

  const handleStatusChange = async (ruleId: string, status: string) => {
    if (!hasSavedChecklist) return;
    setSavingId(ruleId);
    try {
      const res = await fetch("/api/compliance/checklist", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: [{ ruleId, status }] }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((it) => (it.ruleId === ruleId ? { ...it, status } : it)));
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-6 text-left">
        <OrganizationProfileBanner onProfileUpdated={loadData} />

        {/* Domain Hero */}
        <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#1D4ED8] text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
              Domain Compliance Workspace
            </div>
            <h1 className="text-2xl font-extrabold font-heading mt-1">{meta.title}</h1>
            <p className="text-xs text-blue-100 mt-1 max-w-2xl">{meta.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            <button
              onClick={handleActivateJira}
              disabled={jiraSyncing || loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{jiraSyncing ? "Syncing Jira..." : "Activate & Sync to Jira (GV)"}</span>
            </button>
            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
            <Link
              to="/grc/evidence"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0C2D9C] text-xs font-extrabold hover:bg-blue-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Certificates</span>
            </Link>
          </div>
        </div>
        {jiraFeedback && (
          <div className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${jiraFeedback.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
            {jiraFeedback.text}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="Domain Obligations" value={loading ? "—" : stats.total} icon={ShieldCheck} color="blue" />
          <KpiCard title="Completed" value={loading ? "—" : stats.completed} icon={CheckCircle2} color="green" />
          <KpiCard title="In Progress" value={loading ? "—" : stats.inProgress} icon={Clock} color="orange" />
          <KpiCard title="Critical / High Open" value={loading ? "—" : stats.highRisk} icon={AlertTriangle} color="red" />
        </div>

        {/* Obligations Table */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
            Loading {meta.title} obligations...
          </div>
        ) : domainItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm font-bold text-[#0C1B3A]">No obligations found for {meta.title}</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Generate or update your personalized ICP compliance checklist to include this compliance domain.
            </p>
            <Link
              to="/compliance-assessment"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0C2D9C] text-white rounded-xl text-xs font-bold hover:bg-blue-700"
            >
              <span>Configure Compliance Checklist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-[#0C1B3A]">
                  Applicable Statutory Obligations ({domainItems.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  {hasSavedChecklist
                    ? "Synced with your saved ICP Compliance Checklist"
                    : "Calibrated from your Organization ICP Profile — generate your checklist to save status updates"}
                </p>
              </div>
              {!hasSavedChecklist && (
                <Link to="/compliance-assessment" className="text-xs font-bold text-[#0C2D9C] hover:underline">
                  Save Checklist →
                </Link>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr>
                    <th className="p-3.5">Act / Govt Code</th>
                    <th className="p-3.5">Compliance Requirement &amp; Legislation</th>
                    <th className="p-3.5">Authority &amp; Jurisdiction</th>
                    <th className="p-3.5">Frequency &amp; Deadline</th>
                    <th className="p-3.5">Priority</th>
                    <th className="p-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {domainItems.map((ob) => (
                    <tr key={ob.ruleId}>
                      <td className="p-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                          {getComplianceGovtCode(ob)}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-[#0C1B3A]">{ob.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{ob.legislation}</div>
                        {(ob.sourceUrl || ob.officialUrl) && (
                          <a
                            href={ob.sourceUrl || ob.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2563EB] hover:underline mt-1"
                          >
                            <span>Official Source</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-700">{ob.authority}</div>
                        <div className="text-[11px] text-slate-500">{ob.jurisdiction}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{ob.frequency}</div>
                        <div className="text-[11px] text-slate-500">{ob.deadline}</div>
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={ob.priority || "Medium"} />
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        {hasSavedChecklist ? (
                          <select
                            value={ob.status || "Not Started"}
                            disabled={savingId === ob.ruleId}
                            onChange={(e) => handleStatusChange(ob.ruleId, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-[#0C2D9C] bg-blue-50/70"
                          >
                            {["Not Started", "In Progress", "Completed", "Overdue", "Under Review", "Not Applicable"].map(
                              (s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              )
                            )}
                          </select>
                        ) : (
                          <StatusBadge status={ob.status || "Not Started"} />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
