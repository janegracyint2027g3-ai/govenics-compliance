// api/_handlers/supabase/sync-status.js
// Synchronization monitoring and manual retry/flush endpoint: /api/supabase/sync-status

import {
  getSyncStatusSummary,
  retryPendingSyncJobs,
  flushAnalyticsBatch,
} from "../../_lib/dualStorageService.js";

export default async function handleSyncStatus(req, res) {
  if (req.method === "GET") {
    const summary = await getSyncStatusSummary();
    return res.status(summary.ok ? 200 : 503).json(summary);
  }

  if (req.method === "POST") {
    const parsed = new URL(req.url || "/", "https://localhost");
    const action = parsed.searchParams.get("action") || req.body?.action || "retry";

    if (action === "flush") {
      const flushResult = await flushAnalyticsBatch(null, 50);
      const summary = await getSyncStatusSummary();
      return res.json({ success: true, action: "flush", flushResult, summary });
    }

    const force = req.body?.force === true || parsed.searchParams.get("force") === "true";
    const retryResult = await retryPendingSyncJobs({ limit: 30, force });
    const summary = await getSyncStatusSummary();
    return res.json({ success: true, action: "retry", retryResult, summary });
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

