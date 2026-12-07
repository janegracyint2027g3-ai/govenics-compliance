// api/_handlers/supabase/submit.js
// Unified, validated server-side ingestion endpoint for all GOVENICS public forms & telemetry.
// Replaces direct browser-to-Google-Sheets no-cors writes with validated Supabase PostgreSQL writes.

import { writeDualRecord } from "../../_lib/dualStorageService.js";
import { redis } from "../../_lib/redis.js";

function sanitizeStr(val, maxLen = 2000) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined") return null;
  return s.slice(0, maxLen);
}

function getClientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers["x-real-ip"] ||
    req.socket?.remoteAddress ||
    "unknown"
  );
}

async function checkRateLimit(ip, action) {
  try {
    const key = `rl:sb:${action}:${ip}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 60);
    return count <= 30;
  } catch {
    return true;
  }
}

function mapFormPayload(formType, body, ip) {
  const now = new Date().toISOString();
  const baseProv = {
    source_system: "supabase",
    source_timestamp: now,
    raw_payload: body,
  };

  switch (formType) {
    case "consultation_requests":
    case "Consultation_Requests":
      return {
        table: "consultation_requests",
        row: {
          ...baseProv,
          full_name: sanitizeStr(body["Full Name"] || body.fullName || body.name, 200) || "Unknown",
          email: sanitizeStr(body["Email"] || body.email, 200) || "",
          phone: sanitizeStr(body["Phone"] || body.phone, 50),
          company: sanitizeStr(body["Company"] || body.company || body.org || body.organization, 200),
          industry: sanitizeStr(body["Industry"] || body.industry, 120),
          company_size: sanitizeStr(body["Company Size"] || body.companySize, 80),
          offerings: sanitizeStr(body["Offerings"] || body.offering, 200),
          functional_areas: sanitizeStr(body["Functional Areas"] || body.functionalAreas, 300),
          audit_scope: sanitizeStr(body["Audit Scope"] || body.auditScope || body.scope, 300),
          timeline: sanitizeStr(body["Timeline"] || body.timeline || body.slotTime, 120),
          message: sanitizeStr(body["Message"] || body.message || body.requirement, 4000),
          lead_source: sanitizeStr(body["Lead Source"] || body.leadSource, 120) || "Schedule GRC Audit Form",
          source_page: sanitizeStr(body.sourcePage || body["Source Page"], 300),
          ip_location: sanitizeStr(body.ipLocation || body["IP Location"], 200),
          ip_address: ip,
          status: "New",
        },
      };

    case "strategy_sessions":
    case "Strategy_Session_Bookings":
    case "Strategy Session Bookings":
      return {
        table: "strategy_sessions",
        row: {
          ...baseProv,
          booking_reference: sanitizeStr(body["Booking Reference"] || body.bookingRef, 80),
          full_name: sanitizeStr(body["Full Name"] || body.fullName, 200) || "Unknown",
          business_email: sanitizeStr(body["Business Email"] || body.businessEmail || body.email, 200) || "",
          company: sanitizeStr(body["Company"] || body.company, 200),
          job_title: sanitizeStr(body["Job Title"] || body.jobTitle, 150),
          phone: sanitizeStr(body["Phone"] || body.phone, 50),
          industry: sanitizeStr(body["Industry"] || body.industry, 120),
          area_of_interest: sanitizeStr(body["Area of Interest"] || body.areaOfInterest, 200),
          business_objective: sanitizeStr(body["Business Objective"] || body.businessObjective, 4000),
          preferred_date: sanitizeStr(body["Preferred Date"] || body.preferredDate, 80),
          time_slot: sanitizeStr(body["Time Slot"] || body.timeSlot, 80),
          time_zone: sanitizeStr(body["Time Zone"] || body.timeZone, 80) || "IST (UTC+5:30)",
          duration_minutes: parseInt(body["Duration (min)"] || body.duration || "30", 10) || 30,
          meeting_format: sanitizeStr(body["Meeting Format"] || body.meetingFormat, 80),
          video_call_link: sanitizeStr(body["Video Call Link"] || body.videoCallLink, 300),
          booking_status: sanitizeStr(body["Booking Status"], 50) || "Confirmed",
          lead_source: sanitizeStr(body["Source"] || body.leadSource, 120) || "Book a Strategy Session",
          ip_address: ip,
        },
      };

    case "career_applications":
    case "Career_Applications":
      return {
        table: "career_applications",
        row: {
          ...baseProv,
          role: sanitizeStr(body.position || body.role || body.Role, 150) || "Applicant",
          full_name: sanitizeStr(body.name || body.fullName, 200) || "Unknown",
          email: sanitizeStr(body.email, 200) || "",
          phone: sanitizeStr(body.phone, 50),
          experience: sanitizeStr(body.experience, 100),
          portfolio_url: sanitizeStr(body.linkedinUrl || body.portfolioUrl, 400),
          resume_filename: sanitizeStr(body.resumeFilename, 250),
          cover_note: sanitizeStr(body.message || body.coverNote, 4000),
          status: "Received",
        },
      };

    case "partner_applications":
    case "Partner_Applications":
      return {
        table: "partner_applications",
        row: {
          ...baseProv,
          full_name: sanitizeStr(body["Full Name"] || body.name || body.fullName, 200) || "Unknown",
          email: sanitizeStr(body["Email"] || body.email, 200) || "",
          company: sanitizeStr(body["Company"] || body.company, 200),
          partnership_type: sanitizeStr(body["Partnership Type"] || body.partnerType || body.partnershipType, 150),
          phone: sanitizeStr(body["Phone"] || body.phone, 50),
          country_or_location: sanitizeStr(body["Location"] || body.country || body.location, 150),
          coverage_scope: sanitizeStr(body["Coverage Scope"] || body.coverageScope, 300),
          message: sanitizeStr(body["Message"] || body.message, 4000),
          ip_address: ip,
          status: "New",
        },
      };

    case "course_enquiries":
    case "Course_Enquiries":
      return {
        table: "course_enquiries",
        row: {
          ...baseProv,
          full_name: sanitizeStr(body["Full Name"] || body.name, 200) || "Unknown",
          email: sanitizeStr(body["Email"] || body.email, 200) || "",
          phone: sanitizeStr(body["Phone"] || body.phone, 50),
          organization: sanitizeStr(body["Organization"] || body.organization, 200),
          role: sanitizeStr(body["Role"] || body.role, 120),
          course_name: sanitizeStr(body["Program / Course"] || body.courseName, 200),
          experience_level: sanitizeStr(body["Experience Level"] || body.experience, 100),
          learning_goal: sanitizeStr(body["Learning Goal"] || body.learningGoal, 500),
          message: sanitizeStr(body["Message"] || body.message, 4000),
          ip_address: ip,
          status: "New",
        },
      };

    case "chatbot_leads":
    case "Chatbot_Leads":
      return {
        table: "chatbot_leads",
        row: {
          ...baseProv,
          full_name: sanitizeStr(body.name || body.Name, 200) || "Unknown",
          email: sanitizeStr(body.email || body.Email, 200),
          phone: sanitizeStr(body.phone || body.Phone, 50),
          topic: sanitizeStr(body.topic || body.Topic, 200),
          discussion_summary: sanitizeStr(body.discussionSummary || body.message || body.Discussion_Summary, 4000),
          lead_source: "GRC Chatbot",
          ip_address: ip,
          status: "New",
        },
      };

    case "exit_intent_feedback":
    case "Exit_Intent_Feedback":
      return {
        table: "exit_intent_feedback",
        row: {
          ...baseProv,
          feedback_type: sanitizeStr(body.feedbackType || body.Feedback_Type || body.feedback, 150),
          offer_requested: sanitizeStr(body.offerRequested || body.Offer_Requested, 200),
          comments: sanitizeStr(body.comments || body.Comments, 2000),
          page_url: sanitizeStr(body.pageUrl || body["Page URL"], 400),
          ip_address: ip,
        },
      };

    case "estimator_calculations":
    case "Estimator_Calculations":
      return {
        table: "estimator_calculations",
        row: {
          ...baseProv,
          employee_range: sanitizeStr(body.employeeRange || body["Company Size"], 100),
          state_coverage: sanitizeStr(body.stateCoverage || body["Cloud Scope"], 200),
          selected_modules: sanitizeStr(body.selectedModules || body["Frameworks Selected"], 500),
          ai_slabs: sanitizeStr(body.aiSlabs, 200),
          est_monthly_liability: sanitizeStr(body.estMonthlyLiability || body["Estimated Cost (INR)"], 100),
          user_email: sanitizeStr(body.email || body["User Email"], 200),
          phone: sanitizeStr(body.phone || body["Phone"], 50),
        },
      };

    case "inbound_leads":
    case "Inbound_Leads":
    case "contact_form":
    case "Contact_Form":
    case "ContactForm":
    default:
      return {
        table: "leads",
        row: {
          ...baseProv,
          full_name: sanitizeStr(body["Full Name"] || body.fullName || body.name || body.Name, 200) || "Unknown",
          email: sanitizeStr(body["Email"] || body.email, 200) || "",
          phone: sanitizeStr(body["Phone"] || body.phone, 50),
          company: sanitizeStr(body["Company"] || body.company || body.companyName, 200),
          industry: sanitizeStr(body["Industry"] || body.industry, 120),
          company_size: sanitizeStr(body["Company Size"] || body.companySize, 80),
          requirement: sanitizeStr(body["Requirement"] || body.requirement || body.complianceChallenge || body.message, 4000),
          advisory_scope: sanitizeStr(body["Advisory Scope"] || body.advisoryScope, 200),
          preferred_date: sanitizeStr(body["Preferred Date"] || body.preferredDate, 80),
          lead_source: sanitizeStr(body["Lead Source"] || body.leadSource, 120) || "Website Assessment Form",
          source_page: sanitizeStr(body["Source Page"] || body.sourcePage, 300),
          utm_source: sanitizeStr(body["UTM Source"] || body.utmSource, 120),
          utm_medium: sanitizeStr(body["UTM Medium"] || body.utmMedium, 120),
          utm_campaign: sanitizeStr(body["UTM Campaign"] || body.utmCampaign, 120),
          ip_location: sanitizeStr(body["IP Location"] || body.ipLocation, 200),
          ip_address: ip,
          status: "New",
        },
      };
  }
}

export default async function handleSupabaseSubmit(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  const allowed = await checkRateLimit(ip, "form_submit");
  if (!allowed) {
    return res.status(429).json({ success: false, error: "Too many submissions. Please try again shortly." });
  }

  const body = req.body || {};
  // Simple honeypot check for spam protection
  if (body._honeypot) {
    return res.status(200).json({ success: true, ignored: true });
  }

  const formType = body.table || body.sheetName || body.formType || "Inbound_Leads";

  try {
    const { table, row } = mapFormPayload(formType, body, ip);
    const result = await writeDualRecord({
      target: formType,
      supabaseRow: row,
      rawBody: body,
      operation: "insert",
      recordId: body.recordId || body.id || null,
    });

    if (!result.success) {
      return res.status(result.statusCode || 500).json({
        success: false,
        error: result.error || `Failed to store record in ${table}`,
      });
    }

    return res.status(201).json({
      success: true,
      table: result.table,
      worksheet: result.worksheet,
      id: result.id,
      createdAt: result.createdAt,
      syncStatus: result.syncStatus,
      ...(result.syncWarning ? { syncWarning: result.syncWarning } : {}),
    });
  } catch (err) {
    console.error("[supabase/submit] Error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}

