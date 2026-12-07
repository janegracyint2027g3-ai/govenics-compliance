// src/pages/grc/AutomationMonitoringPage.tsx
// Supabase Edge Functions, Cron Scheduler & Reporting Automation Monitoring Dashboard
import { useState, useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { StatusBadge } from "@/components/grc/StatusBadge";
import {
  Activity,
  Clock,
  Play,
  RefreshCw,
  RotateCcw,
  Power,
  FileSpreadsheet,
  Server,
} from "lucide-react";

interface AutomationJob {
  job_name: string;
  automation_type: "daily" | "weekly" | "monthly";
  cron_expression: string;
  timezone: string;
  is_enabled: boolean;
  last_run_at: string | null;
  next_run_at: string | null;
}

interface ExecutionLog {
  execution_id: string;
  job_name: string;
  automation_type: string;
  execution_status: string;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
}

interface ReportLog {
  report_id: string;
  report_type: string;
  reporting_period: string;
  generation_status: string;
  generated_at: string;
  delivery_status: string;
}

export default function AutomationMonitoringPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Automation Monitoring | GOVENICS GRC";
  }, []);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/automation/overview", { credentials: "include" });
      const json = await res.json();
      if (json.success) setData(json);
    } catch (e) {
      console.error("Failed to fetch automation overview:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const postAction = async (endpoint: string, payload: Record<string, unknown>, label: string) => {
    setBusyAction(label);
    setFeedback(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      setFeedback(json.message || json.error || `${label} completed.`);
      await loadOverview();
    } catch (e: any) {
      setFeedback(e?.message || "Request failed");
    } finally {
      setBusyAction(null);
    }
  };

  const overview = data?.overview || {};
  const jobs: AutomationJob[] = data?.jobs || [];
  const execLogs: ExecutionLog[] = data?.executionLogs || [];
  const reportLogs: ReportLog[] = data?.reportLogs || [];
  const syncMon = data?.syncMonitoring || {};

  const getJob = (type: "daily" | "weekly" | "monthly") =>
    jobs.find((j) => j.automation_type === type);

  const getLatestReport = (type: "daily" | "weekly" | "monthly") =>
    reportLogs.find((r) => r.report_type === type);

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/20 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full mb-2">
                <Server size={14} /> Supabase Edge Functions &amp; Cron Scheduler
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Automation &amp; Reporting Monitor</h1>
              <p className="text-gray-500 text-sm mt-1">
                Daily, Weekly &amp; Monthly IST schedules, Google Sheets sync health, and execution logs
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => postAction("/api/automation/retry", {}, "Retry Failed Syncs")}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-lg shadow-sm disabled:opacity-50"
              >
                <RotateCcw size={14} /> Retry Failed Syncs
              </button>
              <button
                onClick={loadOverview}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-50 shadow-sm"
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          {feedback && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-800">
              {feedback}
            </div>
          )}

          {/* System Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: "Total Edge Functions", value: overview.totalEdgeFunctions ?? 8, cls: "bg-white border-gray-200 text-gray-900" },
              { label: "Active Cron Jobs", value: overview.activeCronJobs ?? 0, cls: "bg-white border-gray-200 text-indigo-700" },
              { label: "Total Executions", value: overview.totalExecutions ?? 0, cls: "bg-white border-gray-200 text-gray-900" },
              { label: "Successful Executions", value: overview.successfulExecutions ?? 0, cls: "bg-emerald-50 border-emerald-200 text-emerald-800" },
              { label: "Failed Executions", value: overview.failedExecutions ?? 0, cls: "bg-red-50 border-red-200 text-red-800" },
              {
                label: "Last Successful Run",
                value: overview.lastSuccessfulExecution ? new Date(overview.lastSuccessfulExecution).toLocaleDateString() : "—",
                cls: "bg-blue-50 border-blue-200 text-blue-800",
              },
              {
                label: "Next Scheduled Run",
                value: typeof overview.nextScheduledExecution === "string" ? overview.nextScheduledExecution : "01:00 AM IST",
                cls: "bg-slate-50 border-slate-200 text-slate-800",
              },
            ].map((c) => (
              <div key={c.label} className={`rounded-xl border p-3.5 shadow-sm ${c.cls}`}>
                <div className="text-lg font-bold truncate">{c.value}</div>
                <div className="text-[11px] font-medium opacity-80 mt-1">{c.label}</div>
              </div>
            ))}
          </div>

          {/* Daily / Weekly / Monthly Automation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {(["daily", "weekly", "monthly"] as const).map((type) => {
              const job = getJob(type);
              const latestRep = getLatestReport(type);
              const title = `${type.charAt(0).toUpperCase() + type.slice(1)} Automation`;
              return (
                <div key={type} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                      <Clock size={15} className="text-indigo-600" /> {title}
                    </h2>
                    <StatusBadge status={job?.is_enabled ? "ACTIVE" : "DISABLED"} />
                  </div>
                  <div className="text-xs text-gray-600 space-y-1">
                    <div>Cron (UTC): <code className="bg-gray-100 px-1.5 py-0.5 rounded">{job?.cron_expression || "—"}</code> ({job?.timezone || "Asia/Kolkata"})</div>
                    <div>Last Execution: {job?.last_run_at ? new Date(job.last_run_at).toLocaleString() : "Not yet run"}</div>
                    <div>Report Status: <strong>{latestRep?.generation_status || "Pending"}</strong> ({latestRep?.reporting_period || "—"})</div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => postAction("/api/automation/trigger", { automationType: type }, `Trigger ${type}`)}
                      disabled={busyAction !== null}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs rounded-lg disabled:opacity-50"
                    >
                      <Play size={12} /> Run Now
                    </button>
                    {job && (
                      <button
                        onClick={() => postAction("/api/automation/toggle", { jobName: job.job_name, isEnabled: !job.is_enabled }, `Toggle ${type}`)}
                        disabled={busyAction !== null}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs rounded-lg disabled:opacity-50"
                      >
                        <Power size={12} /> {job.is_enabled ? "Disable" : "Enable"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Synchronization Monitoring */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2 mb-3">
              <FileSpreadsheet size={16} className="text-emerald-600" /> Google Sheets Synchronization Monitoring
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border">
                <div className="text-gray-500">Status</div>
                <div className="font-bold text-gray-900 mt-0.5">{syncMon.ok ? "Connected" : "Degraded / Unconfigured"}</div>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-700">Synced Jobs</div>
                <div className="font-bold text-emerald-900 mt-0.5">{syncMon.counts?.synced ?? 0}</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <div className="text-amber-700">Pending Jobs</div>
                <div className="font-bold text-amber-900 mt-0.5">{syncMon.counts?.pending ?? 0}</div>
              </div>
              <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                <div className="text-red-700">Failed / Exhausted</div>
                <div className="font-bold text-red-900 mt-0.5">{(syncMon.counts?.failed ?? 0) + (syncMon.counts?.exhausted ?? 0)}</div>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="text-blue-700">Queued Retries</div>
                <div className="font-bold text-blue-900 mt-0.5">{(data?.retryQueue || []).length}</div>
              </div>
            </div>
          </div>

          {/* Execution Logs & Generated Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <Activity size={15} className="text-indigo-600" /> Recent Execution Logs
                </h2>
                <span className="text-xs text-gray-400">{execLogs.length} entries</span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-3 py-2 text-left">Job</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-left">Records</th>
                      <th className="px-3 py-2 text-left">Started</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">Loading execution logs...</td></tr>
                    ) : execLogs.length === 0 ? (
                      <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">No execution logs recorded yet.</td></tr>
                    ) : (
                      execLogs.map((log) => (
                        <tr key={log.execution_id}>
                          <td className="px-3 py-2 font-medium text-gray-900">{log.automation_type}</td>
                          <td className="px-3 py-2"><StatusBadge status={log.execution_status} /></td>
                          <td className="px-3 py-2 text-gray-600">{log.records_processed}</td>
                          <td className="px-3 py-2 text-gray-500">{new Date(log.started_at).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900">Generated Reports</h2>
                <span className="text-xs text-gray-400">{reportLogs.length} reports</span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-xs">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="px-3 py-2 text-left">Report ID</th>
                      <th className="px-3 py-2 text-left">Period</th>
                      <th className="px-3 py-2 text-left">Generation</th>
                      <th className="px-3 py-2 text-left">Email Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reportLogs.length === 0 ? (
                      <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">No generated reports logged yet.</td></tr>
                    ) : (
                      reportLogs.map((r) => (
                        <tr key={r.report_id}>
                          <td className="px-3 py-2 font-mono text-gray-900">{r.report_id}</td>
                          <td className="px-3 py-2 text-gray-600">{r.reporting_period}</td>
                          <td className="px-3 py-2"><StatusBadge status={r.generation_status} /></td>
                          <td className="px-3 py-2 text-gray-600">{r.delivery_status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
