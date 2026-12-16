// src/pages/grc/ComplianceWorkflowsPage.tsx
// Dedicated Compliance Workflows Tab under Command & Overview — houses all 15 Jira-like Function Workspaces

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, Layers } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { FunctionWorkspaceGrid } from "@/components/dashboard/FunctionWorkspaceGrid";
import { STANDARD_COMPLIANCE_CYCLE } from "@/data/indiaGrcCalendarData";

export default function ComplianceWorkflowsPage() {
  const { user, company } = useAuth();
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [worklistRecords, setWorklistRecords] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Compliance Workflows | GOVENICS";
  }, []);

  const loadWorkflows = useCallback(async () => {
    setLoading(true);
    try {
      const orgId = company?.companyId || user?.companyId || "";
      const [chkRes, wlRes] = await Promise.allSettled([
        fetch("/api/compliance/checklist", { credentials: "include" }),
        fetch(
          `/api/compliance/function-worklist?syncJira=1${orgId ? `&companyId=${encodeURIComponent(orgId)}` : ""}`,
          { credentials: "include" }
        ),
      ]);
      if (chkRes.status === "fulfilled" && chkRes.value.ok) {
        const j = await chkRes.value.json();
        setChecklistItems(j?.success && j.checklist ? j.checklist.items || [] : []);
      }
      if (wlRes.status === "fulfilled" && wlRes.value.ok) {
        const j = await wlRes.value.json();
        if (j?.success && j.records) setWorklistRecords(j.records);
      }
    } finally {
      setLoading(false);
    }
  }, [company?.companyId, user?.companyId]);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadWorkflows} />

          <div className="bg-gradient-to-r from-[#0C1B3A] via-[#0C2D9C] to-[#2563EB] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-200">
                <Layers className="w-3.5 h-3.5" /> Command &amp; Overview · Jira-Synced Workflows
              </div>
              <h1 className="text-xl sm:text-2xl font-black font-heading mt-1">
                Compliance Workflows
              </h1>
              <p className="text-xs text-blue-100 mt-0.5">
                15 Function-Wise Compliance Workspaces with To Do, In Progress, In Review &amp; Completed Kanban, Timeline &amp; Bi-Directional Jira (GV) Sync.
              </p>
            </div>
            <button
              onClick={loadWorkflows}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync Jira &amp; Workflows</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Standard GRC Execution Cycle
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {STANDARD_COMPLIANCE_CYCLE.map((c) => (
                <div key={c.step} className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#0C2D9C] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    {c.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#0C1B3A] truncate">{c.label}</div>
                    <div className="text-[9px] text-slate-500 line-clamp-1">{c.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <FunctionWorkspaceGrid
            checklistItems={checklistItems}
            worklistRecords={worklistRecords}
            isLoading={loading}
          />
        </div>
      </div>
    </Layout>
  );
}
