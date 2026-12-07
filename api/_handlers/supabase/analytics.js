// api/_handlers/supabase/analytics.js
// Handles both telemetry ingestion (POST /api/supabase/track) and
// paginated dashboard analytics retrieval (GET /api/supabase/analytics).

import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { writeDualRecord } from "../../_lib/dualStorageService.js";

function sanitize(val, max = 500) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s.slice(0, max) : null;
}

export default async function handleSupabaseAnalytics(req, res) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ success: false, error: "Supabase not configured" });
  }

  const ip =
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers["x-real-ip"] ||
    "unknown";

  // POST: Track page view or behavioral metric
  if (req.method === "POST") {
    const body = req.body || {};
    const target = body.sheetName || body.table || "Traffic_Analytics";
    const now = new Date().toISOString();

    try {
      if (target === "Traffic_Analytics") {
        const row = {
          source_system: "supabase",
          source_timestamp: body.timestamp || now,
          session_id: sanitize(body.sessionId || body["Session ID"], 120),
          visitor_id: sanitize(body.visitorId || body["Visitor ID"], 120),
          page_path: sanitize(body.pagePath || body["Page Path"], 300),
          page_title: sanitize(body.pageTitle || body["Page Title"], 300),
          referrer: sanitize(body.referrer || body["Referrer"], 400),
          traffic_source: sanitize(body.trafficSource || body["Traffic Source"], 150),
          utm_source: sanitize(body.utmSource || body["UTM Source"], 120),
          utm_medium: sanitize(body.utmMedium || body["UTM Medium"], 120),
          utm_campaign: sanitize(body.utmCampaign || body["UTM Campaign"], 120),
          organization: sanitize(body.organization || body["Organization"], 200),
          ip_location: sanitize(body.ipLocation || body["IP Location"], 200),
          ip_address: ip,
          variant: sanitize(body.variant || body["Variant"], 80) || "Default",
          raw_payload: body,
        };
        const result = await writeDualRecord({
          target: "Traffic_Analytics",
          supabaseRow: row,
          rawBody: body,
          batchToSheets: true,
        });
        if (!result.success) {
          return res.status(result.statusCode || 500).json({ success: false, error: result.error });
        }
        return res.status(201).json({
          success: true,
          id: result.id,
          table: "traffic_analytics",
          syncStatus: result.syncStatus,
        });
      }

      // Behavioral / Engagement / User_Behaviour
      const row = {
        source_system: "supabase",
        source_timestamp: body.timestamp || now,
        session_id: sanitize(body.sessionId || body["Session ID"], 120),
        visitor_id: sanitize(body.visitorId || body["Visitor ID"], 120),
        page_url: sanitize(body.pageUrl || body["Page URL"], 400),
        page_path: sanitize(body.pagePath || body["Page Path"], 300),
        category: sanitize(body.category || body["Category"], 120),
        action: sanitize(body.action || body["Action"], 120),
        metric_name: sanitize(body.metricName || body["Metric Name"], 150),
        metric_value: sanitize(body.value || body["Value"], 150),
        element_info: sanitize(body.elementInfo || body["Element Info"], 300),
        ip_location: sanitize(body.ipLocation || body["IP Location"], 200),
        ip_address: ip,
        variant: sanitize(body.variant || body["Variant"], 80) || "Default",
        metadata: typeof body.details === "object" && body.details ? body.details : {},
        raw_payload: body,
      };
      const result = await writeDualRecord({
        target: target === "User_Behavior" ? "User_Behavior" : "Behavior_Metrics",
        supabaseRow: row,
        rawBody: body,
        batchToSheets: true,
      });
      if (!result.success) {
        return res.status(result.statusCode || 500).json({ success: false, error: result.error });
      }
      return res.status(201).json({
        success: true,
        id: result.id,
        table: "behavioral_metrics",
        syncStatus: result.syncStatus,
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // GET: Aggregated analytics & paginated recent records (never dumps entire tables)
  if (req.method === "GET") {
    try {
      const parsed = new URL(req.url || "/", "https://localhost");
      const page = Math.max(1, parseInt(parsed.searchParams.get("page") || "1", 10));
      const limit = Math.min(100, Math.max(10, parseInt(parsed.searchParams.get("limit") || "25", 10)));
      const fromIdx = (page - 1) * limit;
      const toIdx = fromIdx + limit - 1;
      const startDate = parsed.searchParams.get("startDate");
      const endDate = parsed.searchParams.get("endDate");

      const countTable = async (table) => {
        let q = supabase.from(table).select("id", { count: "exact", head: true });
        if (startDate) q = q.gte("created_at", startDate);
        if (endDate) q = q.lte("created_at", endDate);
        const { count } = await q;
        return count || 0;
      };

      const [
        trafficCount,
        behaviorCount,
        leadsCount,
        consultCount,
        strategyCount,
        regCount,
        chatbotCount,
        careerCount,
        partnerCount,
        courseCount,
      ] = await Promise.all([
        countTable("traffic_analytics"),
        countTable("behavioral_metrics"),
        countTable("leads"),
        countTable("consultation_requests"),
        countTable("strategy_sessions"),
        countTable("registrations"),
        countTable("chatbot_leads"),
        countTable("career_applications"),
        countTable("partner_applications"),
        countTable("course_enquiries"),
      ]);

      // Fetch paginated recent traffic & leads
      const [{ data: recentTraffic }, { data: recentLeads }, { data: recentConsultations }] = await Promise.all([
        supabase
          .from("traffic_analytics")
          .select("id, session_id, visitor_id, page_path, traffic_source, utm_source, ip_location, source_timestamp, created_at")
          .order("created_at", { ascending: false })
          .range(fromIdx, toIdx),
        supabase
          .from("leads")
          .select("id, lead_number, full_name, email, company, industry, requirement, lead_source, status, ip_location, source_timestamp, created_at")
          .order("created_at", { ascending: false })
          .range(0, 49),
        supabase
          .from("consultation_requests")
          .select("id, full_name, email, company, industry, offerings, audit_scope, status, source_timestamp, created_at")
          .order("created_at", { ascending: false })
          .range(0, 49),
      ]);

      const totalConversions = leadsCount + consultCount + strategyCount + regCount + chatbotCount;
      const conversionRate = trafficCount > 0 ? Number(((totalConversions / trafficCount) * 100).toFixed(2)) : 0;

      return res.json({
        success: true,
        summary: {
          totalVisitors: trafficCount,
          behavioralEvents: behaviorCount,
          totalLeads: leadsCount,
          consultationRequests: consultCount,
          strategySessions: strategyCount,
          registrations: regCount,
          chatbotLeads: chatbotCount,
          careerApplications: careerCount,
          partnerApplications: partnerCount,
          courseEnquiries: courseCount,
          totalConversions,
          conversionRate,
        },
        pagination: { page, limit },
        recentTraffic: recentTraffic || [],
        recentLeads: recentLeads || [],
        recentConsultations: recentConsultations || [],
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  return res.status(405).json({ success: false, error: "Method not allowed" });
}

