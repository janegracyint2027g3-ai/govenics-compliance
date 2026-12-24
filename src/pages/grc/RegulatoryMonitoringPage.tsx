// src/pages/grc/RegulatoryMonitoringPage.tsx
// Enterprise Regulatory Intelligence, Horizon Scan & Statutory Impact Engine
import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { EmptyState } from "@/components/grc/EmptyState";
import { StatusBadge } from "@/components/grc/StatusBadge";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  Book,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Info,
  Radar,
  Building2,
  Globe,
  ShieldAlert,
  CheckCircle2,
  Download,
  Search,
  Calendar,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  BellRing,
  Scale,
} from "lucide-react";

interface RegulatorySource {
  id: string;
  name: string;
  jurisdiction: string;
  jurisdictionLevel: string;
  category: string;
  lastUpdated: string;
  status: string;
  description: string;
  officialUrl?: string;
  trustRating?: string;
  monitoredOfferings?: string[];
}

interface KnowledgeProvision {
  id: string;
  name: string;
  jurisdiction: string;
  category: string;
  criticalityLevel: string;
  description: string;
  penaltyInfo: string;
  officialUrl?: string;
  lastUpdated: string;
}

interface RegulatoryUpdate {
  updateId: string;
  id?: string;
  title?: string;
  sourceName?: string;
  authority?: string;
  jurisdiction?: string;
  category?: string;
  summary?: string;
  impactLevel?: string;
  effectiveDate?: string;
  detectedAt?: string;
  status?: string;
  officialUrl?: string;
}

type IntelTab = "horizon" | "org-impact" | "provisions" | "authorities";

const CRIT_COLORS: Record<string, string> = {
  "Extremely Critical": "#DC2626",
  Critical: "#EA580C",
  "Medium Critical": "#D97706",
  Informational: "#2563EB",
};

export default function RegulatoryMonitoringPage() {
  const {
    obligations,
    summary: interrelatedSummary,
    industryMode,
    jurisdictionProfile,
    company,
  } = useInterrelatedCompliance();
  const companyName = company?.companyName || "";

  const [activeTab, setActiveTab] = useState<IntelTab>("horizon");
  const [sources, setSources] = useState<RegulatorySource[]>([]);
  const [provisions, setProvisions] = useState<KnowledgeProvision[]>([]);
  const [updates, setUpdates] = useState<RegulatoryUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [criticalityFilter, setCriticalityFilter] = useState("all");
  const [jurisdictionFilter, setJurisdictionFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Regulatory Intelligence & Horizon Scan | GOVENICS GRC";
  }, []);

  const fetchAllIntelligence = useCallback(async () => {
    setLoading(true);
    try {
      const [srcRes, monRes, kgRes] = await Promise.allSettled([
        fetch("/api/regulatory/sources", { credentials: "include" }).then((r) => r.json()),
        fetch("/api/regulatory/monitoring", { credentials: "include" }).then((r) => r.json()),
        fetch("/api/knowledge-graph/criticality", { credentials: "include" }).then((r) => r.json()),
      ]);

      // 1. Official Authority Portals
      const rawSources: any[] = [];
      if (srcRes.status === "fulfilled" && srcRes.value?.success && Array.isArray(srcRes.value.sources)) {
        rawSources.push(...srcRes.value.sources);
      } else if (monRes.status === "fulfilled" && monRes.value?.success && Array.isArray(monRes.value.sources)) {
        rawSources.push(...monRes.value.sources);
      }

      const normalizedSources: RegulatorySource[] = rawSources.map((s: any, idx: number) => ({
        id: s.id || s.sourceId || `src-${idx}`,
        name: s.name || s.portalTitle || s.authorityName || "Official Regulatory Portal",
        jurisdiction:
          s.jurisdiction ||
          (s.stateOrUt ? `${s.jurisdictionLevel || "State"} — ${s.stateOrUt}` : s.jurisdictionLevel || "India"),
        jurisdictionLevel: s.jurisdictionLevel || (s.stateOrUt ? "State / UT" : "Central"),
        category: s.category || s.ministryOrDepartment || "Statutory Authority",
        lastUpdated: s.lastUpdated || s.lastAuditDate || new Date().toISOString(),
        status: s.status || s.verificationStatus || "Active",
        description:
          s.description ||
          [
            s.authorityName,
            s.ministryOrDepartment,
            Array.isArray(s.monitoredOfferings) && s.monitoredOfferings.length
              ? `Monitored: ${s.monitoredOfferings.join(", ")}`
              : "",
          ]
            .filter(Boolean)
            .join(" · "),
        officialUrl: s.officialUrl || s.url || "",
        trustRating: s.trustRating || "Official Gazette / Portal",
        monitoredOfferings: Array.isArray(s.monitoredOfferings) ? s.monitoredOfferings : [],
      }));
      setSources(normalizedSources);

      // 2. Live Regulatory Updates / Horizon Alerts
      if (monRes.status === "fulfilled" && monRes.value?.success && Array.isArray(monRes.value.updates)) {
        setUpdates(monRes.value.updates);
      } else {
        setUpdates([]);
      }

      // 3. Knowledge Graph Classified Statutory Provisions
      if (kgRes.status === "fulfilled" && kgRes.value?.success && kgRes.value.classifications) {
        const mapped: KnowledgeProvision[] = Object.entries(kgRes.value.classifications).flatMap(
          ([level, items]: [string, any]) =>
            (Array.isArray(items) ? items : []).map((p: any, i: number) => ({
              id: p.provisionId || `${level}-${i}`,
              name: p.name || p.title || p.provisionId || "Statutory Provision",
              jurisdiction: p.jurisdiction || "India",
              category: p.category || p.domain || "Statutory",
              criticalityLevel: level,
              description: p.description || p.overview || p.summary || "",
              penaltyInfo: p.financialPenalties || p.penalties || p.penalty || "",
              officialUrl: p.officialUrl || "",
              lastUpdated: p.lastUpdated || new Date().toISOString(),
            }))
        );
        setProvisions(mapped);
      } else {
        setProvisions([]);
      }
    } catch (e) {
      console.error("[RegulatoryMonitoringPage] load error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllIntelligence();
  }, [fetchAllIntelligence]);

  const handleApproveUpdate = async (updateId: string) => {
    setApprovingId(updateId);
    try {
      const res = await fetch("/api/regulatory/monitoring", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updateId, reviewer: "Compliance Officer" }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setToast(j.message || `Regulatory update ${updateId} approved.`);
        setTimeout(() => setToast(null), 3500);
        await fetchAllIntelligence();
      }
    } finally {
      setApprovingId(null);
    }
  };

  // Derived analytics
  const criticalityChartData = useMemo(() => {
    const tiers = ["Extremely Critical", "Critical", "Medium Critical", "Informational"];
    return tiers.map((tier) => ({
      tier,
      short: tier === "Extremely Critical" ? "Ext. Critical" : tier === "Medium Critical" ? "Medium" : tier,
      count: provisions.filter((p) => p.criticalityLevel === tier).length,
      color: CRIT_COLORS[tier] || "#0C2D9C",
    }));
  }, [provisions]);

  const authorityExposureData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of obligations) {
      const auth = (o.authority || "Statutory Authority").split("/")[0].trim();
      counts[auth] = (counts[auth] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([authority, count]) => ({
        authority: authority.length > 26 ? `${authority.slice(0, 24)}…` : authority,
        fullAuthority: authority,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [obligations]);

  const stats = useMemo(() => {
    const extremelyCritical = provisions.filter((p) => p.criticalityLevel === "Extremely Critical").length;
    const critical = provisions.filter((p) => p.criticalityLevel === "Critical").length;
    const pendingUpdates = updates.filter((u) => (u.status || "").toLowerCase() !== "approved").length;
    const due30 = obligations.filter((o) => o.status !== "Completed" && o.daysUntilDue >= 0 && o.daysUntilDue <= 30).length;
    return {
      authoritiesCount: sources.length,
      updatesCount: updates.length,
      pendingUpdates,
      provisionsCount: provisions.length,
      highExposureCount: extremelyCritical + critical,
      orgObligationsCount: obligations.length,
      due30,
    };
  }, [sources, updates, provisions, obligations]);

  const q = searchQuery.trim().toLowerCase();

  const filteredUpdates = useMemo(
    () =>
      updates.filter((u) => {
        if (q) {
          const hay = `${u.title || ""} ${u.summary || ""} ${u.sourceName || ""} ${u.authority || ""} ${u.jurisdiction || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [updates, q]
  );

  const filteredOrgObligations = useMemo(
    () =>
      obligations.filter((o) => {
        if (criticalityFilter !== "all") {
          const mapped = criticalityFilter === "Extremely Critical" ? "Critical" : criticalityFilter === "Medium Critical" ? "Medium" : criticalityFilter;
          if (o.criticality !== mapped) return false;
        }
        if (jurisdictionFilter !== "all" && o.jurisdictionScope !== jurisdictionFilter) return false;
        if (q) {
          const hay = `${o.complianceName} ${o.actAndRule} ${o.authority} ${o.jurisdictionLabel} ${o.functionName} ${o.isoStandard}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [obligations, criticalityFilter, jurisdictionFilter, q]
  );

  const filteredProvisions = useMemo(
    () =>
      provisions.filter((p) => {
        if (criticalityFilter !== "all" && p.criticalityLevel !== criticalityFilter) return false;
        if (q) {
          const hay = `${p.name} ${p.description} ${p.jurisdiction} ${p.category} ${p.penaltyInfo}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [provisions, criticalityFilter, q]
  );

  const filteredSources = useMemo(
    () =>
      sources.filter((s) => {
        if (jurisdictionFilter !== "all" && !s.jurisdictionLevel.toLowerCase().includes(jurisdictionFilter.toLowerCase())) {
          return false;
        }
        if (q) {
          const hay = `${s.name} ${s.description} ${s.jurisdiction} ${s.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [sources, jurisdictionFilter, q]
  );

  const exportCsv = () => {
    let headers: string[] = [];
    let rows: string[][] = [];
    if (activeTab === "org-impact") {
      headers = ["Compliance", "Act / Rule", "Authority", "Jurisdiction", "Criticality", "Due Date", "ISO Standard", "Penalty Exposure"];
      rows = filteredOrgObligations.map((o) => [
        o.complianceName, o.actAndRule, o.authority, o.jurisdictionLabel, o.criticality, o.dueDate, `${o.isoStandard} (${o.isoClause})`, o.penaltyForDelay,
      ]);
    } else if (activeTab === "provisions") {
      headers = ["Provision", "Criticality", "Jurisdiction", "Category", "Penalty Info", "Official URL"];
      rows = filteredProvisions.map((p) => [p.name, p.criticalityLevel, p.jurisdiction, p.category, p.penaltyInfo, p.officialUrl || ""]);
    } else if (activeTab === "authorities") {
      headers = ["Authority / Portal", "Jurisdiction", "Category", "Trust Rating", "Status", "Official URL"];
      rows = filteredSources.map((s) => [s.name, s.jurisdiction, s.category, s.trustRating || "", s.status, s.officialUrl || ""]);
    } else {
      headers = ["Update ID", "Title", "Authority", "Jurisdiction", "Impact", "Effective Date", "Status"];
      rows = filteredUpdates.map((u) => [
        u.updateId || u.id || "", u.title || "", u.authority || u.sourceName || "", u.jurisdiction || "", u.impactLevel || "", u.effectiveDate || "", u.status || "",
      ]);
    }
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `govenics-regulatory-intelligence-${activeTab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Unified Interrelated Header */}
          <InterrelatedGrcHeader
            group="intelligence"
            title="Regulatory Intelligence & Horizon Scan"
            subtitle={`Live regulatory change monitoring, statutory criticality intelligence, and authority mapping calibrated for ${companyName || "your organization"} (${jurisdictionProfile.stateLabel || jurisdictionProfile.countryLabel || "India"}).`}
            badgeText={industryMode === "healthcare" ? "Healthcare Regulatory Intelligence" : "Enterprise Regulatory Intelligence"}
            summary={interrelatedSummary}
          />

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-[#0C1B3A]">
                <Globe className="w-3.5 h-3.5 text-[#0C2D9C]" />
                {jurisdictionProfile.stateLabel ? `${jurisdictionProfile.stateLabel}, ${jurisdictionProfile.countryLabel}` : jurisdictionProfile.countryLabel || "India"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 font-bold text-[#0C2D9C]">
                <Building2 className="w-3.5 h-3.5" />
                {industryMode === "healthcare" ? "Healthcare Sector" : "Enterprise / Multi-Sector"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/grc/version-intelligence"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-[#0C2D9C] hover:text-[#0C2D9C]"
              >
                <Scale className="w-3.5 h-3.5" />
                Version Intelligence
              </Link>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={fetchAllIntelligence}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0C2D9C] text-white text-xs font-bold hover:bg-blue-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh Feeds
              </button>
            </div>
          </div>

          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* 6 Clickable Executive KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                label: "Horizon Alerts",
                val: stats.updatesCount,
                sub: `${stats.pendingUpdates} pending review`,
                accent: "text-[#0C2D9C]",
                onClick: () => setActiveTab("horizon"),
              },
              {
                label: "Org Mapped Acts",
                val: stats.orgObligationsCount,
                sub: `${jurisdictionProfile.stateLabel || "National"} scope`,
                accent: "text-[#0C1B3A]",
                onClick: () => setActiveTab("org-impact"),
              },
              {
                label: "Classified Provisions",
                val: stats.provisionsCount,
                sub: "Knowledge Graph",
                accent: "text-blue-700",
                onClick: () => { setCriticalityFilter("all"); setActiveTab("provisions"); },
              },
              {
                label: "High / Ext. Critical",
                val: stats.highExposureCount,
                sub: "Severe penalty risk",
                accent: "text-rose-700",
                onClick: () => { setCriticalityFilter("Extremely Critical"); setActiveTab("provisions"); },
              },
              {
                label: "Verified Authorities",
                val: stats.authoritiesCount,
                sub: "Official portals",
                accent: "text-emerald-700",
                onClick: () => setActiveTab("authorities"),
              },
              {
                label: "Due Within 30 Days",
                val: stats.due30,
                sub: "Active statutory filings",
                accent: "text-amber-700",
                onClick: () => setActiveTab("org-impact"),
              },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={card.onClick}
                className="text-left bg-white border border-slate-200 hover:border-[#0C2D9C] rounded-2xl p-4 shadow-xs transition-all"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{card.label}</div>
                <div className={`text-2xl font-black mt-1 ${card.accent}`}>{loading ? "—" : card.val}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{card.sub}</div>
              </button>
            ))}
          </div>

          {/* Analytics Row: Criticality Distribution + Top Governing Authorities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-black uppercase text-slate-600">
                  Statutory Provisions by Criticality Tier (Click Bar to Filter)
                </h3>
                <span className="text-[11px] text-slate-400">{provisions.length} provisions</span>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={criticalityChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="short" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      name="Provisions"
                      className="cursor-pointer"
                      onClick={(entry: any) => {
                        if (entry?.tier) {
                          setCriticalityFilter(entry.tier);
                          setActiveTab("provisions");
                        }
                      }}
                    >
                      {criticalityChartData.map((c) => (
                        <Cell key={c.tier} fill={c.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-black uppercase text-slate-600">
                  Your Organization&apos;s Exposure by Regulatory Authority
                </h3>
                <Link to="/grc/schedules" className="text-[11px] font-bold text-[#0C2D9C] hover:underline inline-flex items-center gap-1">
                  Compliance Calendar <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={authorityExposureData} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="authority" width={145} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#0C2D9C"
                      radius={[0, 6, 6, 0]}
                      name="Obligations"
                      className="cursor-pointer"
                      onClick={(entry: any) => {
                        if (entry?.fullAuthority) {
                          setSearchQuery(entry.fullAuthority);
                          setActiveTab("org-impact");
                        }
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Navigation Tabs + Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "horizon" as IntelTab, label: `Horizon & Change Alerts (${updates.length})`, icon: BellRing },
                  { id: "org-impact" as IntelTab, label: `Impact on My Org (${obligations.length})`, icon: Building2 },
                  { id: "provisions" as IntelTab, label: `Classified Provisions (${provisions.length})`, icon: ShieldAlert },
                  { id: "authorities" as IntelTab, label: `Verified Authorities (${sources.length})`, icon: Radar },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                        active ? "bg-[#0C2D9C] text-white" : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search acts, authorities, penalties..."
                    className="pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl w-60 focus:outline-none focus:border-[#0C2D9C]"
                  />
                </div>
                {(activeTab === "provisions" || activeTab === "org-impact") && (
                  <select
                    value={criticalityFilter}
                    onChange={(e) => setCriticalityFilter(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="all">All Criticalities</option>
                    <option value="Extremely Critical">Extremely Critical</option>
                    <option value="Critical">Critical</option>
                    <option value="Medium Critical">Medium Critical</option>
                    <option value="Informational">Informational</option>
                  </select>
                )}
                {(activeTab === "org-impact" || activeTab === "authorities") && (
                  <select
                    value={jurisdictionFilter}
                    onChange={(e) => setJurisdictionFilter(e.target.value)}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="all">All Jurisdictions</option>
                    {activeTab === "org-impact" ? (
                      <>
                        <option value="State-Specific">State-Specific ({jurisdictionProfile.stateLabel || "State"})</option>
                        <option value="Central / National">Central / National</option>
                        <option value="Country-Specific">Country-Specific</option>
                      </>
                    ) : (
                      <>
                        <option value="Central">Central</option>
                        <option value="State">State / UT</option>
                      </>
                    )}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* TAB CONTENT */}
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="animate-spin w-8 h-8 border-4 border-blue-100 border-t-[#0C2D9C] rounded-full" />
            </div>
          ) : (
            <>
              {/* TAB 1: HORIZON SCAN & REGULATORY CHANGE ALERTS */}
              {activeTab === "horizon" && (
                <div className="space-y-3">
                  {filteredUpdates.length === 0 ? (
                    <EmptyState
                      icon={BellRing}
                      title="No Active Regulatory Alerts Matching Filter"
                      description="Official gazette and statutory updates monitored by GOVENICS will appear here. Explore 'Impact on My Org' or 'Verified Authorities' for live statutory coverage."
                    />
                  ) : (
                    filteredUpdates.map((u, idx) => {
                      const uid = u.updateId || u.id || `upd-${idx}`;
                      const isApproved = (u.status || "").toLowerCase() === "approved";
                      return (
                        <div key={uid} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] font-black text-[10px]">{uid}</span>
                              {u.impactLevel && <StatusBadge status={u.impactLevel} />}
                              <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                                {u.jurisdiction || "India"}
                              </span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isApproved ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                                {u.status || "Pending Review"}
                              </span>
                            </div>
                            <h3 className="text-sm font-black text-[#0C1B3A]">{u.title || u.sourceName || "Regulatory Change Notification"}</h3>
                            {u.summary && <p className="text-xs text-slate-600 leading-relaxed">{u.summary}</p>}
                            <div className="text-[11px] text-slate-500 flex flex-wrap gap-3 pt-1">
                              <span>Authority: <strong>{u.authority || u.sourceName || "Statutory Gazette"}</strong></span>
                              {u.effectiveDate && <span>Effective: <strong>{u.effectiveDate}</strong></span>}
                              {u.category && <span>Domain: <strong>{u.category}</strong></span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {!isApproved && (
                              <button
                                type="button"
                                disabled={approvingId === uid}
                                onClick={() => handleApproveUpdate(uid)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {approvingId === uid ? "Approving..." : "Approve & Stage"}
                              </button>
                            )}
                            {u.officialUrl && (
                              <a
                                href={u.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-[#0C2D9C] border border-blue-200 text-xs font-bold hover:bg-blue-100"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Gazette
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 2: IMPACT ON MY ORGANIZATION */}
              {activeTab === "org-impact" && (
                <div className="space-y-3">
                  {filteredOrgObligations.length === 0 ? (
                    <EmptyState icon={Building2} title="No Matching Statutory Obligations" description="Adjust your search or jurisdiction filter to view mapped statutory requirements." />
                  ) : (
                    filteredOrgObligations.map((o) => {
                      const isOpen = expandedId === o.id;
                      return (
                        <div key={o.id} className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                          <div
                            onClick={() => setExpandedId(isOpen ? null : o.id)}
                            className="p-4 hover:bg-slate-50/70 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={o.criticality} />
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0C2D9C] border border-blue-200">
                                  {o.jurisdictionScope} · {o.jurisdictionLabel}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                                  {o.isoStandard} ({o.isoClause})
                                </span>
                              </div>
                              <h3 className="text-sm font-black text-[#0C1B3A]">{o.complianceName}</h3>
                              <div className="text-[11px] text-slate-500">
                                <strong>{o.actAndRule}</strong> · Authority: <strong>{o.authority}</strong> · Function: {o.functionName}
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right text-xs">
                                <div className="font-bold text-slate-800 flex items-center gap-1 justify-end">
                                  <Calendar className="w-3.5 h-3.5 text-[#0C2D9C]" /> {o.dueDate}
                                </div>
                                <div className="text-[11px] text-slate-500">{o.frequency} · {o.status}</div>
                              </div>
                              {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                            </div>
                          </div>

                          {isOpen && (
                            <div className="p-4 bg-slate-50/80 border-t border-slate-200 space-y-2.5 text-xs">
                              <p className="text-slate-700">{o.description}</p>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-rose-900">
                                  <div className="text-[10px] font-bold uppercase text-rose-700 mb-0.5">Non-Compliance Penalty Exposure</div>
                                  {o.penaltyForDelay}
                                </div>
                                <div className="p-3 rounded-xl bg-white border border-slate-200 text-slate-700">
                                  <div className="text-[10px] font-bold uppercase text-[#0C2D9C] mb-0.5">Ownership &amp; Evidence Required</div>
                                  Owner: <strong>{o.owner}</strong> ({o.department}) · Evidence: {o.evidenceRequirement}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2 pt-1">
                                <Link to="/grc/schedules" className="px-3 py-1.5 rounded-lg bg-[#0C2D9C] text-white text-[11px] font-bold">
                                  View in Compliance Calendar →
                                </Link>
                                <Link to="/workflows" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[#0C2D9C] text-[11px] font-bold">
                                  Open in Compliance Workflow →
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 3: CLASSIFIED PROVISIONS LIBRARY (KNOWLEDGE GRAPH) */}
              {activeTab === "provisions" && (
                <div className="space-y-3">
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2 text-xs text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>GOVENICS Statutory Criticality Classification:</strong> Extremely Critical provisions carry potential criminal proceedings, operational stoppages, license revocations, or severe financial penalties.
                    </span>
                  </div>
                  {filteredProvisions.length === 0 ? (
                    <EmptyState icon={Book} title="No Classified Provisions Matching Filter" description="Clear your search or criticality filter to view all classified statutory provisions." />
                  ) : (
                    filteredProvisions.map((p) => (
                      <div key={p.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <StatusBadge
                              status={
                                p.criticalityLevel === "Extremely Critical"
                                  ? "Critical"
                                  : p.criticalityLevel === "Medium Critical"
                                  ? "Medium"
                                  : p.criticalityLevel === "Informational"
                                  ? "Low"
                                  : "High"
                              }
                            />
                            <span className="text-[11px] bg-blue-50 text-[#0C2D9C] px-2 py-0.5 rounded-full border border-blue-100 font-semibold">{p.jurisdiction}</span>
                            <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{p.category}</span>
                          </div>
                          <h3 className="text-sm font-black text-[#0C1B3A]">{p.name}</h3>
                          {p.description && <p className="text-xs text-slate-600">{p.description}</p>}
                          {p.penaltyInfo && (
                            <div className="mt-2 p-2.5 rounded-xl bg-rose-50/70 border border-rose-200 flex items-start gap-1.5 text-xs text-rose-800">
                              <Info className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                              <span><strong>Penalty:</strong> {p.penaltyInfo}</span>
                            </div>
                          )}
                        </div>
                        {p.officialUrl && (
                          <a
                            href={p.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-[#0C2D9C] text-xs font-bold rounded-xl hover:bg-blue-100 border border-blue-200 shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Official Source
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: VERIFIED REGULATORY AUTHORITIES & PORTALS */}
              {activeTab === "authorities" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredSources.length === 0 ? (
                    <div className="md:col-span-2">
                      <EmptyState icon={Radar} title="No Regulatory Authorities Found" description="Try clearing the search or jurisdiction filter." />
                    </div>
                  ) : (
                    filteredSources.map((s) => (
                      <div key={s.id} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0C2D9C] border border-blue-200 text-[10px] font-bold">{s.jurisdiction}</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">{s.status}</span>
                          </div>
                          <h3 className="text-sm font-black text-[#0C1B3A]">{s.name}</h3>
                          <p className="text-xs text-slate-600">{s.description || s.category}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[11px] text-slate-500">{s.trustRating}</span>
                          {s.officialUrl && (
                            <a
                              href={s.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-[#0C2D9C] text-xs font-bold hover:bg-blue-100"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Visit Portal
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
