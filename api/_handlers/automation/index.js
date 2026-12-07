// api/_handlers/automation/index.js
// Automation & Edge Function Monitoring API Handler
// Connects the Automation Monitoring Dashboard to Supabase automation tables & Edge Functions.

import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";
import { getSupabaseAdmin, getSupabaseConfig } from "../../_lib/supabase.js";
import { checkRateLimit, extractTokenFromRequest, verifyJwt } from "../../_lib/auth.js";
import { getSyncStatusSummary, retryPendingSyncJobs } from "../../_lib/dualStorageService.js";

const EDGE_FUNCTIONS = [
  "govenics-sheets-sync",
  "govenics-lead-processor",
  "govenics-analytics-processor",
  "govenics-sync-monitor",
  "govenics-daily-automation",
  "govenics-weekly-automation",
  "govenics-monthly-automation",
  "govenics-automation-dispatcher",
];

function resolveOperator(req) {
  const token = extractTokenFromRequest(req);
  if (!token) return { authenticated: false, role: "viewer", actor: "anonymous" };
  const decoded = verifyJwt(token);
  if (!decoded) return { authenticated: false, role: "viewer", actor: "anonymous" };
  return {
    authenticated: true,
    role: (decoded.role || "admin").toLowerCase(),
    actor: decoded.email || decoded.fullName || decoded.userId || "admin",
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const clientIp = req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "anonymous";
    const allowed = await checkRateLimit(`reg:auto:${clientIp}`, 60, 60);
    if (!allowed) return errorResponse(res, 429, "Rate limit exceeded.");

    const parsed = new URL(req.url || "/", `https://${req.headers?.host || "localhost"}`);
    const pathname = parsed.pathname.replace(/\/$/, "");
    const supabase = getSupabaseAdmin();

    if (req.method === "GET") {
      const syncSummary = await getSyncStatusSummary();

      let jobs = [
        { job_name: "GOVENICS_DAILY_AUTOMATION", automation_type: "daily", cron_expression: "30 19 * * *", timezone: "Asia/Kolkata", is_enabled: true, last_run_at: null, next_run_at: null },
        { job_name: "GOVENICS_WEEKLY_AUTOMATION", automation_type: "weekly", cron_expression: "0 20 * * 0", timezone: "Asia/Kolkata", is_enabled: true, last_run_at: null, next_run_at: null },
        { job_name: "GOVENICS_MONTHLY_AUTOMATION", automation_type: "monthly", cron_expression: "30 20 * * *", timezone: "Asia/Kolkata", is_enabled: true, last_run_at: null, next_run_at: null },
      ];
      let executionLogs = [];
      let retryQueue = [];
      let reportLogs = [];

      if (supabase) {
        try {
          const [jobsRes, execRes, retryRes, repRes] = await Promise.all([
            supabase.from("automation_jobs").select("id, job_name, automation_type, cron_expression, timezone, is_enabled, last_run_at, next_run_at").order("job_name"),
            supabase.from("automation_execution_logs").select("execution_id, job_name, automation_type, execution_status, started_at, completed_at, duration_ms, records_processed, records_failed, error_message").order("started_at", { ascending: false }).limit(30),
            supabase.from("automation_retry_queue").select("id, execution_id, job_name, retry_count, retry_status, next_retry_at, last_error").order("created_at", { ascending: false }).limit(20),
            supabase.from("report_generation_logs").select("report_id, report_type, reporting_period, generation_status, generated_at, delivery_status").order("generated_at", { ascending: false }).limit(20),
          ]);
          if (!jobsRes.error && jobsRes.data?.length) jobs = jobsRes.data;
          if (!execRes.error && execRes.data) executionLogs = execRes.data;
          if (!retryRes.error && retryRes.data) retryQueue = retryRes.data;
          if (!repRes.error && repRes.data) reportLogs = repRes.data;
        } catch {
          // Tables may not be migrated yet; return clean defaults
        }
      }

      const successfulExecs = executionLogs.filter((e) => e.execution_status === "SUCCESS").length;
      const failedExecs = executionLogs.filter((e) => e.execution_status === "FAILED").length;
      const lastSuccessExec = executionLogs.find((e) => e.execution_status === "SUCCESS")?.completed_at || null;

      return successResponse(res, {
        overview: {
          totalEdgeFunctions: EDGE_FUNCTIONS.length,
          edgeFunctions: EDGE_FUNCTIONS,
          activeCronJobs: jobs.filter((j) => j.is_enabled).length,
          lastSuccessfulExecution: lastSuccessExec,
          nextScheduledExecution: jobs.find((j) => j.is_enabled)?.next_run_at || "01:00 AM IST (Daily)",
          totalExecutions: executionLogs.length,
          successfulExecutions: successfulExecs,
          failedExecutions: failedExecs,
        },
        jobs,
        executionLogs,
        retryQueue,
        reportLogs,
        syncMonitoring: syncSummary,
      });
    }

    if (req.method === "POST") {
      const operator = resolveOperator(req);
      if (!operator.authenticated || !["admin", "reviewer"].includes(operator.role)) {
        return errorResponse(res, 403, "Authenticated administrator or reviewer access required.");
      }

      let body = req.body;
      if (typeof body === "string") {
        try { body = JSON.parse(body); } catch { return errorResponse(res, 400, "Invalid JSON payload."); }
      }

      if (pathname === "/api/automation/toggle") {
        const { jobName, isEnabled } = body || {};
        if (!jobName || typeof isEnabled !== "boolean") {
          return errorResponse(res, 400, "jobName and boolean isEnabled are required.");
        }
        if (!supabase) return errorResponse(res, 503, "Supabase not configured.");
        const { data, error } = await supabase
          .from("automation_jobs")
          .update({ is_enabled: isEnabled, updated_at: new Date().toISOString() })
          .eq("job_name", jobName)
          .select()
          .single();
        if (error) return errorResponse(res, 500, error.message);
        return successResponse(res, { job: data, message: `Job ${jobName} ${isEnabled ? "enabled" : "disabled"}.` });
      }

      if (pathname === "/api/automation/trigger") {
        const { automationType } = body || {};
        if (!["daily", "weekly", "monthly"].includes(automationType)) {
          return errorResponse(res, 400, "automationType must be daily, weekly, or monthly.");
        }
        const { url, secretKey } = getSupabaseConfig();
        if (!url || !secretKey) return errorResponse(res, 503, "Supabase Edge Function credentials not configured.");
        const resp = await fetch(`${url}/functions/v1/govenics-automation-dispatcher`, {
          method: "POST",
          headers: { apikey: secretKey, "Content-Type": "application/json" },
          body: JSON.stringify({ automation_type: automationType, force: true, triggeredBy: operator.actor }),
        });
        const result = await resp.json().catch(() => ({}));
        return successResponse(res, { triggered: resp.ok, status: resp.status, result });
      }

      if (pathname === "/api/automation/retry") {
        const retryResult = await retryPendingSyncJobs({ limit: 30, force: true });
        return successResponse(res, { action: "retry", retryResult });
      }

      return errorResponse(res, 404, "Unknown automation action.");
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[automation/index] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
