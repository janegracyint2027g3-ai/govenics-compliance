// src/pages/grc/ComplianceNoticesPage.tsx
import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout/Layout";
import { useAuth } from "@/context/AuthContext";
import { OrganizationProfileBanner } from "@/components/compliance/OrganizationProfileBanner";
import { ComplianceMainTabs } from "@/components/compliance/ComplianceMainTabs";
import { BellRing, ExternalLink, RefreshCw, ShieldCheck, Send } from "lucide-react";
import { getComplianceGovtCode } from "@/utils/complianceCodes";

export default function ComplianceNoticesPage() {
  const { company, user } = useAuth();
  const [updates, setUpdates] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingIdx, setCreatingIdx] = useState<number | null>(null);
  const [jiraNoticeMsg, setJiraNoticeMsg] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Compliance Related Notices | GOVENICS";
  }, []);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const [monRes, chkRes] = await Promise.allSettled([
        fetch("/api/regulatory/monitoring", { credentials: "include" }),
        fetch("/api/compliance/checklist", { credentials: "include" }),
      ]);
      if (monRes.status === "fulfilled" && monRes.value.ok) {
        const j = await monRes.value.json();
        if (j.success) {
          setUpdates(j.updates || []);
          setSources(j.sources || []);
        }
      }
      if (chkRes.status === "fulfilled" && chkRes.value.ok) {
        const j = await chkRes.value.json();
        if (j.success && j.checklist) {
          setChecklistItems(j.checklist.items || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50/70 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6 text-left">
          <OrganizationProfileBanner onProfileUpdated={loadNotices} />
          <ComplianceMainTabs />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2">
                <BellRing className="w-6 h-6 text-[#0C2D9C]" />
                <span>Compliance Related Notices</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Official regulatory notifications, statutory amendments, and primary-source notices linked to your obligations.
              </p>
            </div>
            <button
              onClick={loadNotices}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh Notices</span>
            </button>
          </div>
          {jiraNoticeMsg && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-[#0C2D9C]">
              {jiraNoticeMsg}
            </div>
          )}

          {/* Regulatory Gazette & Authority Updates */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-black text-slate-900 font-heading">
              Regulatory Gazettes &amp; Statutory Notifications ({updates.length})
            </h2>
            {loading ? (
              <p className="text-xs text-slate-500">Loading regulatory notices...</p>
            ) : updates.length === 0 ? (
              <p className="text-xs text-slate-500">No active regulatory notices at this time.</p>
            ) : (
              <div className="space-y-3">
                {updates.map((upd: any, idx: number) => (
                  <div
                    key={upd.updateId || idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0C2D9C] border border-blue-100 text-[10px] font-bold">
                          {upd.sourceName || upd.authority || "Regulatory Authority"}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {upd.publishedDate || upd.detectedAt || ""}
                        </span>
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900">{upd.title || upd.summary}</h3>
                      {upd.summary && upd.title && (
                        <p className="text-xs text-slate-600">{upd.summary}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          setCreatingIdx(idx);
                          setJiraNoticeMsg(null);
                          try {
                            const res = await fetch("/api/compliance/jira-automation", {
                              method: "POST",
                              credentials: "include",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "create_notice_or_due",
                                companyId: company?.companyId || "ORG-DEFAULT",
                                companyName: company?.companyName || "Organisation",
                                issueKind: "Notice",
                                title: upd.title || upd.summary || "Regulatory Notice",
                                authority: upd.sourceName || upd.authority || "Regulatory Authority",
                                referenceNumber: upd.updateId || `NOTICE-${idx + 1}`,
                                deadline: /^\d{4}-\d{2}-\d{2}$/.test(upd.effectiveDate || "") ? upd.effectiveDate : undefined,
                                category: "Regulatory Notice",
                                evidenceNotes: upd.summary || "",
                                assigneeEmail: user?.email,
                              }),
                            });
                            const json = await res.json();
                            setJiraNoticeMsg(
                              res.ok && json.success
                                ? `Jira Notice ${json.jiraIssueKey} ${json.duplicate ? "already exists" : "created"} in Project GV.`
                                : json.error || "Failed to create Jira Notice."
                            );
                          } finally {
                            setCreatingIdx(null);
                          }
                        }}
                        disabled={creatingIdx === idx}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0C2D9C] text-white text-xs font-bold hover:bg-[#0A247E] disabled:opacity-60"
                      >
                        <Send className="w-3 h-3" />
                        <span>{creatingIdx === idx ? "Creating..." : "Create Jira Notice (GV)"}</span>
                      </button>
                      {upd.sourceUrl && (
                        <a
                          href={upd.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#0C2D9C] hover:bg-blue-50"
                        >
                          <span>View Notice</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Applicable Obligation Notices & Source References */}
          {checklistItems.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-black text-slate-900 font-heading flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0C2D9C]" />
                <span>Verified Statutory References in Your Checklist ({checklistItems.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {checklistItems.map((it) => (
                  <div key={it.ruleId} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#EAF1FF] text-[#0C2D9C] border border-blue-200">
                        {getComplianceGovtCode(it)}
                      </span>
                      <span className="text-[10px] font-bold uppercase text-blue-600">{it.authority}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{it.title}</div>
                    <div className="text-[11px] text-slate-500">{it.regulatoryReference || it.legislation}</div>
                    {(it.sourceUrl || it.officialUrl) && (
                      <a
                        href={it.sourceUrl || it.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline pt-1"
                      >
                        <span>Primary Source Portal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {sources.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-black text-slate-900 font-heading">
                Monitored Official Sources ({sources.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {sources.map((src: any, i: number) => (
                  <span
                    key={src.id || i}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    {src.name || src.authority}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
