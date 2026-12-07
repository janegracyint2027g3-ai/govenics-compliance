// src/pages/grc/AuditTrailPage.tsx
// Complete audit trail viewer — Module 12
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { EmptyState } from "@/components/grc/EmptyState";
import { Clock, RefreshCw, Download, Filter } from "lucide-react";

interface AuditEvent {
  module: string;
  entityId: string;
  entityName: string;
  action: string;
  by: string;
  at: string;
  note?: string;
  previousStatus?: string;
  newStatus?: string;
  previousStage?: string;
  newStage?: string;
}

const MODULE_COLORS: Record<string, string> = {
  Assessment: "bg-blue-100 text-blue-700",
  "Gap Analysis": "bg-orange-100 text-orange-700",
  "Risk Register": "bg-red-100 text-red-700",
  CAPA: "bg-purple-100 text-purple-700",
  Manual: "bg-gray-100 text-gray-600",
};

export default function AuditTrailPage() {
  const { company } = useAuth();
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterModule, setFilterModule] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => { document.title = "Audit Trail | GOVENICS GRC"; }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/grc/audit-trail", { credentials: "include" });
      const json = await res.json();
      if (json.success) setEvents(json.events || []);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchEvents(); }, []);

  const filtered = events.filter(e => {
    if (filterModule !== "all" && e.module !== filterModule) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return e.action.toLowerCase().includes(q) || e.by.toLowerCase().includes(q) || e.entityName.toLowerCase().includes(q) || e.module.toLowerCase().includes(q);
    }
    return true;
  });

  const modules = ["all", ...Array.from(new Set(events.map(e => e.module)))];

  const exportCsv = () => {
    const header = "Module,Entity,Action,By,At,Note\n";
    const rows = filtered.map(e => `"${e.module}","${e.entityName}","${e.action}","${e.by}","${e.at}","${e.note || ""}"`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "audit-trail.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Audit Trail</h1>
              <p className="text-gray-500 text-sm mt-1">Complete activity log for {company?.companyName}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchEvents} className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600"><RefreshCw size={15} /></button>
              <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-50 shadow-sm">
                <Download size={14} />Export CSV
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-3 items-center flex-wrap">
            <Filter size={15} className="text-gray-400" />
            <select value={filterModule} onChange={e => setFilterModule(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500">
              {modules.map(m => <option key={m} value={m}>{m === "all" ? "All Modules" : m}</option>)}
            </select>
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by action, user, entity…" className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 w-72" />
            <span className="text-xs text-gray-400">{filtered.length} events</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="animate-spin w-8 h-8 border-4 border-gray-200 border-t-gray-500 rounded-full" /></div>
          ) : filtered.length === 0 ? (
            <EmptyState icon={Clock} title="No Audit Events" description="Audit events are recorded automatically when assessments, gaps, risks, and CAPAs are created or modified." />
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="divide-y divide-gray-50">
                {filtered.map((event, i) => (
                  <div key={i} className="flex items-start gap-4 px-5 py-3.5 hover:bg-gray-50/50 transition-colors">
                    <div className="flex-shrink-0 mt-0.5">
                      <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                        <Clock size={14} className="text-indigo-400" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${MODULE_COLORS[event.module] || "bg-gray-100 text-gray-600 border-gray-200"}`}>{event.module}</span>
                        <span className="text-sm font-medium text-gray-700">{event.action.replace(/_/g, " ")}</span>
                        {(event.previousStatus || event.previousStage) && (event.newStatus || event.newStage) && (
                          <span className="text-xs text-gray-400">{event.previousStatus || event.previousStage} → {event.newStatus || event.newStage}</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        <span className="font-medium text-gray-600">{event.by}</span>
                        <span className="mx-1">·</span>
                        <span className="font-mono">{event.entityName}</span>
                        {event.note && <span className="ml-2 italic text-gray-400">— {event.note}</span>}
                      </div>
                    </div>
                    <div className="flex-shrink-0 text-xs text-gray-400 whitespace-nowrap">
                      {new Date(event.at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

