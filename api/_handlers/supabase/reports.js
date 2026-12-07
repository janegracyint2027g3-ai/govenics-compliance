// api/_handlers/supabase/reports.js
// Automated Daily / Weekly / Monthly reporting engine backed by Supabase PostgreSQL.

import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { writeDualRecord } from "../../_lib/dualStorageService.js";

export default async function handleSupabaseReports(req, res) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({ success: false, error: "Supabase not configured" });
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const parsed = new URL(req.url || "/", "https://localhost");
    const period = parsed.searchParams.get("period") || req.body?.period || "daily";

    const now = new Date();
    const daysBack = period === "monthly" ? 30 : period === "weekly" ? 7 : 1;
    const since = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000).toISOString();

    const countSince = async (table) => {
      const { count } = await supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .gte("created_at", since);
      return count || 0;
    };

    const [
      strategySessions,
      inboundLeads,
      courseEnquiries,
      auditConsultations,
      partnerApps,
      careerApps,
      estimators,
      registrations,
      trafficViews,
      behavioralEvents,
    ] = await Promise.all([
      countSince("strategy_sessions"),
      countSince("leads"),
      countSince("course_enquiries"),
      countSince("consultation_requests"),
      countSince("partner_applications"),
      countSince("career_applications"),
      countSince("estimator_calculations"),
      countSince("registrations"),
      countSince("traffic_analytics"),
      countSince("behavioral_metrics"),
    ]);

    const totalSubmissions =
      strategySessions + inboundLeads + courseEnquiries + auditConsultations + partnerApps + careerApps + estimators + registrations;

    let syncResult = null;
    if (req.method === "POST") {
      const targetWorksheet =
        period === "monthly" ? "Monthly_Reports" : period === "weekly" ? "Weekly_Reports" : "Daily_Reports";
      const reportRow =
        period === "monthly"
          ? {
              month_label: now.toISOString().slice(0, 7),
              strategy_sessions: strategySessions,
              inbound_leads: inboundLeads,
              course_enquiries: courseEnquiries,
              audit_consultations: auditConsultations,
              partner_apps: partnerApps,
              career_apps: careerApps,
              estimators,
              registrations,
              total_form_submissions: totalSubmissions,
            }
          : period === "weekly"
          ? {
              week_period: `${since.slice(0, 10)} to ${now.toISOString().slice(0, 10)}`,
              strategy_sessions: strategySessions,
              inbound_leads: inboundLeads,
              course_enquiries: courseEnquiries,
              audit_consultations: auditConsultations,
              partner_apps: partnerApps,
              career_apps: careerApps,
              estimators,
              registrations,
              total_form_submissions: totalSubmissions,
            }
          : {
              report_date: now.toISOString().slice(0, 10),
              strategy_sessions: strategySessions,
              inbound_leads: inboundLeads,
              course_enquiries: courseEnquiries,
              audit_consultations: auditConsultations,
              partner_apps: partnerApps,
              career_apps: careerApps,
              estimators,
              registrations,
              total_actions: totalSubmissions,
            };

      syncResult = await writeDualRecord({
        target: targetWorksheet,
        supabaseRow: reportRow,
        rawBody: { period, ...reportRow },
      });
    }

    const report = {
      period,
      since,
      generatedAt: now.toISOString(),
      metrics: {
        strategySessions,
        inboundLeads,
        courseEnquiries,
        auditConsultations,
        partnerApps,
        careerApps,
        estimators,
        registrations,
        totalSubmissions,
        trafficViews,
        behavioralEvents,
      },
    };

    // Fetch historical report tables for comparison
    const [{ data: dailyHistory }, { data: weeklyHistory }, { data: monthlyHistory }, { data: dbSummary }] = await Promise.all([
      supabase.from("daily_reports").select("*").order("created_at", { ascending: false }).limit(10),
      supabase.from("weekly_reports").select("*").order("created_at", { ascending: false }).limit(10),
      supabase.from("monthly_reports").select("*").order("created_at", { ascending: false }).limit(10),
      supabase.from("database_summary").select("*").order("created_at", { ascending: false }).limit(20),
    ]);

    return res.json({
      success: true,
      report,
      ...(syncResult ? { dualSync: syncResult } : {}),
      history: {
        daily: dailyHistory || [],
        weekly: weeklyHistory || [],
        monthly: monthlyHistory || [],
        databaseSummary: dbSummary || [],
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

