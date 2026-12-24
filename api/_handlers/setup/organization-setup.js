// api/_handlers/setup/organization-setup.js
// Consolidated Organization Setup Centre API (GET/PUT /api/setup/state, POST /api/setup/activate-discovery)
// Persists to Upstash Redis (guaranteed immediate availability) + best-effort relational mirror to Supabase.

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

const SETUP_KEY = (companyId) => `gov:setup:centre:${companyId}`;

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (!["GET", "PUT", "POST"].includes(req.method)) {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const effectiveCompanyId = user.companyId || user.userId;
    const urlPath = (req.url || "").split("?")[0];

    // ── GET /api/setup/state ────────────────────────────────────────────────
    if (req.method === "GET") {
      const raw = await redis.get(SETUP_KEY(effectiveCompanyId));
      const setupState = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : null;
      return successResponse(res, {
        companyId: effectiveCompanyId,
        setupState,
      });
    }

    // ── POST /api/setup/activate-discovery ──────────────────────────────────
    if (req.method === "POST" && urlPath.includes("activate-discovery")) {
      const { obligations = [] } = req.body || {};
      const nowIso = new Date().toISOString();

      const raw = await redis.get(SETUP_KEY(effectiveCompanyId));
      const existing = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
      const updated = {
        ...existing,
        discoveredObligations: obligations,
        discoveryActivatedAt: nowIso,
        updatedAt: nowIso,
      };
      await redis.set(SETUP_KEY(effectiveCompanyId), JSON.stringify(updated));

      // Best-effort mirror to Supabase org_discovered_obligations
      try {
        const sb = getSupabaseAdmin();
        if (sb && Array.isArray(obligations) && obligations.length > 0) {
          const rows = obligations.map((o) => ({
            company_id: effectiveCompanyId,
            template_id: o.templateId,
            compliance_name: o.complianceName,
            function_key: o.functionKey,
            applicability_status: o.applicabilityStatus || "Applicable",
            applicability_reason: o.applicabilityReason || "",
            owner_email: o.ownerEmail || "",
            activated_at: o.applicabilityStatus === "Applicable" ? nowIso : null,
            updated_at: nowIso,
          }));
          await sb
            .from("org_discovered_obligations")
            .upsert(rows, { onConflict: "company_id,template_id" });
        }
      } catch {
        // Non-blocking mirror
      }

      await auditLog({
        action: "SETUP_DISCOVERY_ACTIVATED",
        userId: user.userId,
        companyId: effectiveCompanyId,
        details: {
          applicableCount: obligations.filter((o) => o.applicabilityStatus === "Applicable").length,
        },
      });

      // Auto-provision Compliance Checklist, Categorized Workflows & Jira Tasks with Setup Centre Roles
      let autoProvisionResult = null;
      try {
        const companyRaw = await redis.get(KEYS.company(effectiveCompanyId));
        const companyRec = companyRaw ? (typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw) : {};
        const { autoProvisionComplianceAndWorkflows } = await import("../../_lib/autoComplianceProvisioner.js");
        autoProvisionResult = await autoProvisionComplianceAndWorkflows({
          companyId: effectiveCompanyId,
          user,
          company: {
            ...companyRec,
            companyName: updated?.orgConfig?.companyName || companyRec.companyName || user.companyName,
            industrySector: updated?.orgConfig?.industrySector || companyRec.industrySector,
            subIndustry: updated?.orgConfig?.subIndustry || companyRec.subIndustry,
            country: updated?.orgConfig?.country || companyRec.country || "India",
            state: updated?.orgConfig?.state || companyRec.state || "",
            city: updated?.orgConfig?.city || companyRec.city || "",
            employeeCount: updated?.orgConfig?.employeeCount ?? companyRec.employeeCount,
          },
          triggerSource: "setup_completion",
          discoveredObligations: obligations,
        });
      } catch (provErr) {
        console.warn("[organization-setup] Auto provision warning (non-fatal):", provErr?.message);
      }

      return successResponse(res, {
        activated: true,
        activatedAt: nowIso,
        setupState: updated,
        autoProvision: autoProvisionResult,
      });
    }

    // ── PUT /api/setup/state ────────────────────────────────────────────────
    if (req.method === "PUT") {
      const payload = req.body || {};
      const nowIso = new Date().toISOString();

      const raw = await redis.get(SETUP_KEY(effectiveCompanyId));
      const existing = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};

      const merged = {
        ...existing,
        ...payload,
        companyId: effectiveCompanyId,
        updatedAt: nowIso,
        updatedBy: user.fullName || user.email || user.userId,
      };

      await redis.set(SETUP_KEY(effectiveCompanyId), JSON.stringify(merged));

      // Sync core organization configuration back to KEYS.company so DashboardHeader & AuthContext stay unified
      if (payload.orgConfig) {
        try {
          const compRaw = await redis.get(KEYS.company(effectiveCompanyId));
          const existingComp = compRaw
            ? typeof compRaw === "string"
              ? JSON.parse(compRaw)
              : compRaw
            : { companyId: effectiveCompanyId, ownerId: user.userId };

          const cfg = payload.orgConfig;
          const syncedComp = {
            ...existingComp,
            companyName: cfg.legalName || existingComp.companyName,
            officialWebsite: cfg.officialWebsite ?? existingComp.officialWebsite,
            country: cfg.country || existingComp.country || "India",
            state: cfg.state ?? existingComp.state,
            city: cfg.city ?? existingComp.city,
            industrySector: cfg.industrySector || existingComp.industrySector,
            subIndustry: cfg.subIndustry || cfg.facilityClassification || existingComp.subIndustry,
            facilityClassification: cfg.facilityClassification ?? existingComp.facilityClassification,
            employeeCount: cfg.employeeCount ?? existingComp.employeeCount,
            businessRegistrationType: cfg.registrationType || existingComp.businessRegistrationType,
            updatedAt: nowIso,
          };
          await redis.set(KEYS.company(effectiveCompanyId), JSON.stringify(syncedComp));
        } catch {
          // Non-blocking sync
        }
      }

      // Best-effort relational mirror to Supabase org_setup_profiles & org_notification_rules
      try {
        const sb = getSupabaseAdmin();
        if (sb && merged.orgConfig) {
          await sb.from("org_setup_profiles").upsert(
            {
              company_id: effectiveCompanyId,
              legal_name: merged.orgConfig.legalName || "",
              trade_name: merged.orgConfig.tradeName || "",
              registration_type: merged.orgConfig.registrationType || "",
              cin_or_reg_no: merged.orgConfig.cinOrRegNo || "",
              pan_number: merged.orgConfig.panNumber || "",
              gstin_primary: merged.orgConfig.gstinPrimary || "",
              official_website: merged.orgConfig.officialWebsite || "",
              country: merged.orgConfig.country || "India",
              state: merged.orgConfig.state || "",
              city: merged.orgConfig.city || "",
              industry_mode: merged.orgConfig.industryMode || "other",
              industry_sector: merged.orgConfig.industrySector || "",
              sub_industry: merged.orgConfig.subIndustry || "",
              facility_classification: merged.orgConfig.facilityClassification || "",
              employee_count: Number(merged.orgConfig.employeeCount) || 0,
              annual_turnover_band: merged.orgConfig.annualTurnoverBand || "",
              financial_year_start_month: Number(merged.orgConfig.fyStartMonth) || 4,
              currency: merged.orgConfig.currency || "INR",
              step_statuses: merged.stepStatuses || {},
              readiness_score: Number(merged.readinessScore) || 0,
              signed_off_at: merged.signedOffAt || null,
              signed_off_by: merged.signedOffBy || null,
              updated_at: nowIso,
            },
            { onConflict: "company_id" }
          );
        }
        if (sb && merged.notifications) {
          await sb.from("org_notification_rules").upsert(
            {
              company_id: effectiveCompanyId,
              email_enabled: !!merged.notifications.emailEnabled,
              in_app_enabled: !!merged.notifications.inAppEnabled,
              webhook_enabled: !!merged.notifications.webhookEnabled,
              webhook_url: merged.notifications.webhookUrl || "",
              reminder_days: merged.notifications.reminderDays || [30, 15, 7, 1],
              escalation_l1_role: merged.notifications.escalationL1Role || "Responsible Owner",
              escalation_l2_role: merged.notifications.escalationL2Role || "Department Head",
              escalation_l3_role: merged.notifications.escalationL3Role || "CCO / Medical Superintendent",
              escalation_after_days_l2: Number(merged.notifications.escalationAfterDaysL2) || 3,
              escalation_after_days_l3: Number(merged.notifications.escalationAfterDaysL3) || 7,
              digest_frequency: merged.notifications.digestFrequency || "Weekly",
              updated_at: nowIso,
            },
            { onConflict: "company_id" }
          );
        }
      } catch {
        // Non-blocking mirror (tables may not be pushed to remote yet)
      }

      await auditLog({
        action: "ORGANIZATION_SETUP_UPDATED",
        userId: user.userId,
        companyId: effectiveCompanyId,
        details: { readinessScore: merged.readinessScore || 0 },
      });

      return successResponse(res, { setupState: merged });
    }

    return errorResponse(res, 400, "Unsupported setup route.");
  } catch (err) {
    console.error("[setup/organization-setup] Error:", err);
    return errorResponse(res, 500, `Setup API error: ${err.message}`);
  }
}
