// src/pages/grc/RegulatoryMonitoringPage.tsx
// Regulatory change monitoring and knowledge library — Module 10
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { InterrelatedGrcHeader } from "@/components/grc/InterrelatedGrcHeader";
import { useInterrelatedCompliance } from "@/hooks/useInterrelatedCompliance";
import { EmptyState } from "@/components/grc/EmptyState";
import { StatusBadge } from "@/components/grc/StatusBadge";
import { Book, RefreshCw, ExternalLink, AlertTriangle, Info } from "lucide-react";

interface RegulatorySource {
  id: string;
  name: string;
  jurisdiction: string;
  category: string;
  lastUpdated: string;
  status: string;
  description: string;
  officialUrl?: string;
  criticalityLevel?: string;
  penaltyInfo?: string;
}

export default function RegulatoryMonitoringPage() {
  const { summary: interrelatedSummary, industryMode } = useInterrelatedCompliance();
  const [sources, setSources] = useState<RegulatorySource[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => { document.title = "Regulatory Monitoring | GOVENICS GRC"; }, []);

  const fetchSources = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/regulatory/sources", { credentials: "include" });
      const json = await res.json();
      if (json.success && json.sources) {
        const normalized: RegulatorySource[] = (json.sources as any[]).map((s: any, idx: number) => ({
          id: s.id || s.sourceId || `src-${idx}`,
          name: s.name || s.portalTitle || s.authorityName || "Official Regulatory Portal",
          jurisdiction: s.jurisdiction || (s.stateOrUt ? `${s.jurisdictionLevel || "State"} — ${s.stateOrUt}` : s.jurisdictionLevel || "India"),
          category: s.category || s.ministryOrDepartment || s.trustRating || "Official Source",
          lastUpdated: s.lastUpdated || s.lastAuditDate || new Date().toISOString(),
          status: s.status || s.verificationStatus || "Active",
          description:
            s.description ||
            [
              s.authorityName,
              s.trustRating,
              Array.isArray(s.monitoredOfferings) && s.monitoredOfferings.length
                ? `Offerings: ${s.monitoredOfferings.join(", ")}`
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
          officialUrl: s.officialUrl || "",
          criticalityLevel: s.criticalityLevel,
          penaltyInfo: s.penaltyInfo || "",
        }));
        setSources(normalized);
      } else {
        // Load from knowledge graph criticality data as fallback
        const kgRes = await fetch("/api/knowledge-graph/criticality", { credentials: "include" });
        const kgJson = await kgRes.json();
        if (kgJson.success && kgJson.classifications) {
          const mapped: RegulatorySource[] = Object.entries(kgJson.classifications).flatMap(([level, provisions]: [string, any]) =>
            (provisions as any[]).map((p: any, i: number) => ({
              id: p.provisionId || `${level}-${i}`,
              name: p.name || p.provisionId || "Unknown Provision",
              jurisdiction: p.jurisdiction || "India",
              category: p.category || "Statutory",
              lastUpdated: p.lastUpdated || new Date().toISOString(),
              status: "Active",
              description: p.description || p.overview || "",
              criticalityLevel: level,
              penaltyInfo: p.financialPenalties || p.penalties || "",
              officialUrl: p.officialUrl || "",
            }))
          );
          setSources(mapped);
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSources(); }, []);

  const criticalities = ["all", "Extremely Critical", "Critical", "Medium Critical", "Informational"];

  const filtered = sources.filter(s => {
    if (filterCategory !== "all" && s.category !== filterCategory && s.criticalityLevel !== filterCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return s.name.toLowerCase().includes(q) || (s.description || "").toLowerCase().includes(q) || (s.jurisdiction || "").toLowerCase().includes(q);
    }
    return true;
  });

  const stats = {
    total: sources.length,
    extremelyCritical: sources.filter(s => s.criticalityLevel === "Extremely Critical").length,
    critical: sources.filter(s => s.criticalityLevel === "Critical").length,
    medium: sources.filter(s => s.criticalityLevel === "Medium Critical").length,
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <InterrelatedGrcHeader
            group="intelligence"
            title="Regulatory Intelligence & Horizon Scan"
            subtitle="Live monitoring of statutory authorities, amendments, and official notifications mapped to your Compliance Calendar and Master Compliance register."
            badgeText={industryMode === "healthcare" ? "Healthcare Regulatory Intelligence" : "Enterprise Regulatory Intelligence"}
            summary={interrelatedSummary}
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Regulatory Monitoring</h1>
              <p className="text-gray-500 text-sm mt-1">Knowledge Library & Regulatory Change Tracker</p>
            </div>
            <button onClick={fetchSources} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm">
              <RefreshCw size={14} />Refresh
            </button>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Total Provisions", value: stats.total, cls: "bg-gray-100 text-gray-700" },
              { label: "Extremely Critical", value: stats.extremelyCritical, cls: "bg-red-100 text-red-700" },
              { label: "Critical", value: stats.critical, cls: "bg-orange-100 text-orange-700" },
              { label: "Medium Critical", value: stats.medium, cls: "bg-yellow-100 text-yellow-700" },
            ].map(s => (
              <div key={s.label} className={`${s.cls} rounded-xl px-5 py-4`}>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs mt-1 opacity-80">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Criticality legend */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800">
                <strong>GOVENICS Criticality Classification</strong> — Based on Knowledge Graph analysis of 44 Indian regulatory provisions.
                Extremely Critical items carry potential criminal proceedings, company stoppages, or severe financial penalties.
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-3 items-center flex-wrap">
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500">
              {criticalities.map(c => <option key={c} value={c}>{c === "all" ? "All Criticalities" : c}</option>)}
            </select>
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search provisions…" className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 w-72" />
            <span className="text-xs text-gray-400">{filtered.length} provisions</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-blue-100 border-t-blue-500 rounded-full" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Book} title="No Regulatory Data" description="Regulatory provisions from the GOVENICS Knowledge Graph will appear here. Connect the Knowledge Graph API to see your classified provisions." />
          ) : (
            <div className="space-y-3">
              {filtered.map(source => (
                <div key={source.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {source.criticalityLevel && (
                          <StatusBadge
                            status={source.criticalityLevel === "Extremely Critical" ? "Critical" : source.criticalityLevel === "Medium Critical" ? "Medium" : source.criticalityLevel === "Informational" ? "Low" : "High"}
                          />
                        )}
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">{source.jurisdiction}</span>
                        <span className="text-xs bg-gray-50 text-gray-600 px-2 py-0.5 rounded-full border border-gray-100">{source.category}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-gray-800">{source.name}</h3>
                      {source.description && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{source.description}</p>
                      )}
                      {source.penaltyInfo && (
                        <div className="mt-2 flex items-start gap-1.5">
                          <Info size={12} className="text-red-400 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-red-600">{source.penaltyInfo}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {source.officialUrl && (
                        <a href={source.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-medium rounded-lg hover:bg-blue-100 border border-blue-200">
                          <ExternalLink size={11} />Official Source
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

