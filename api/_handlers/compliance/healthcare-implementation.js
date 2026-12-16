// api/_handlers/compliance/healthcare-implementation.js
// Facility-scoped Healthcare Compliance Implementation Engine
// Scopes records to (user_id, organization_id, industry_profile_id, classification_id, compliance_id)
// Prevents duplicate activations & duplicate Jira issues.

import { redis } from "../../_lib/redis.js";
import { getAuthenticatedUser } from "../../_lib/auth.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

const VALID_CLASSIFICATIONS = [
  "diagnostic-labs",
  "small-hospitals",
  "private-hospitals",
  "large-hospitals",
];

function redisImplKey(orgId, classificationId) {
  return `gov:compliance:hc-impl:${orgId}:${classificationId}`;
}

async function readFacilityMap(orgId, classificationId) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("healthcare_facility_implementations")
        .select("*")
        .eq("organization_id", orgId)
        .eq("classification_id", classificationId);
      if (!error && Array.isArray(data)) {
        const map = {};
        for (const row of data) {
          map[row.compliance_id] = row;
        }
        return { map, source: "supabase" };
      }
    } catch {
      // Fall back to Redis if table not yet migrated
    }
  }
  const raw = await redis.get(redisImplKey(orgId, classificationId)).catch(() => null);
  const parsed = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
  return { map: parsed || {}, source: "redis" };
}

async function persistRecord(orgId, classificationId, record) {
  const raw = await redis.get(redisImplKey(orgId, classificationId)).catch(() => null);
  const existing = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};
  existing[record.compliance_id] = record;
  await redis.set(redisImplKey(orgId, classificationId), JSON.stringify(existing));

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase
        .from("healthcare_facility_implementations")
        .upsert(record, { onConflict: "organization_id,classification_id,compliance_id" });
    } catch {
      // Redis already persisted; ignore if remote table not yet migrated
    }
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user || !user.userId) {
      return errorResponse(res, 401, "Authentication required.");
    }

    // Enforce organization-level isolation from authenticated session
    const organizationId = user.companyId || user.userId;
    const industryProfileId = `${organizationId}:healthcare`;

    if (req.method === "GET") {
      const classificationId = req.query?.classificationId;
      if (classificationId) {
        if (!VALID_CLASSIFICATIONS.includes(classificationId)) {
          return errorResponse(res, 400, "Invalid Healthcare facility classification.");
        }
        const { map, source } = await readFacilityMap(organizationId, classificationId);
        return successResponse(res, {
          organizationId,
          classificationId,
          source,
          records: map,
        });
      }

      // Return summary across all 4 facility classifications for this organization
      const summary = {};
      for (const cls of VALID_CLASSIFICATIONS) {
        const { map } = await readFacilityMap(organizationId, cls);
        summary[cls] = map;
      }
      return successResponse(res, {
        organizationId,
        summary,
      });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const { classificationId, complianceId } = body;
      if (!VALID_CLASSIFICATIONS.includes(classificationId) || !complianceId) {
        return errorResponse(res, 400, "Valid classificationId and complianceId are required.");
      }

      const { map } = await readFacilityMap(organizationId, classificationId);
      if (map[complianceId]) {
        return successResponse(res, {
          alreadyActivated: true,
          record: map[complianceId],
          records: map,
          message: "Compliance obligation is already activated for this facility.",
        });
      }

      const now = new Date().toISOString();
      const steps = Array.isArray(body.implementationSteps) ? body.implementationSteps : [];
      const subtasks = steps.map((title, idx) => ({
        id: `${complianceId}-ST-${idx + 1}`,
        title,
        completed: false,
        assignee: body.responsiblePerson || user.fullName || body.responsibleRole || "Assigned Owner",
      }));

      const nextDueDate =
        body.nextDueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.nextDueDate) ? body.nextDueDate : null;
      const isOverdue = nextDueDate ? new Date(nextDueDate).getTime() < Date.now() : false;

      const record = {
        user_id: user.userId,
        organization_id: organizationId,
        industry_profile_id: industryProfileId,
        classification_id: classificationId,
        compliance_id: complianceId,
        function_key: body.functionKey || "",
        compliance_name: body.complianceName || complianceId,
        authority: body.authority || "",
        act_and_rule: body.actAndRule || "",
        periodicity: body.periodicity || "",
        next_due_date: nextDueDate,
        risk_classification: body.riskClassification || "Medium",
        status: isOverdue ? "Overdue" : "To Do",
        responsible_department: body.department || "",
        responsible_person: body.responsiblePerson || user.fullName || body.responsibleRole || "",
        reviewer_approver: body.reviewerApprover || body.accountableRole || "CCO",
        raci_json: body.raciAssignment || {},
        subtasks_json: subtasks,
        evidence_refs_json: [],
        capa_triggered: false,
        capa_notes: "",
        overdue_alert: isOverdue,
        jira_issue_key: body.jiraIssueKey || null,
        legal_verification_status: body.legalVerificationStatus || "Verified",
        activated_at: now,
        updated_at: now,
      };

      await persistRecord(organizationId, classificationId, record);
      const updated = { ...map, [complianceId]: record };
      return successResponse(res, {
        alreadyActivated: false,
        record,
        records: updated,
        message: "Healthcare compliance obligation activated with implementation subtasks.",
      });
    }

    if (req.method === "PUT") {
      const body = req.body || {};
      const { classificationId, complianceId } = body;
      if (!VALID_CLASSIFICATIONS.includes(classificationId) || !complianceId) {
        return errorResponse(res, 400, "Valid classificationId and complianceId are required.");
      }

      const { map } = await readFacilityMap(organizationId, classificationId);
      const existing = map[complianceId];
      if (!existing) {
        return errorResponse(res, 404, "Activation record not found. Activate the obligation first.");
      }

      const nextStatus = body.status || existing.status;
      const nextDueDate =
        body.nextDueDate && /^\d{4}-\d{2}-\d{2}$/.test(body.nextDueDate)
          ? body.nextDueDate
          : existing.next_due_date;
      const overdueAlert =
        nextStatus !== "Completed" &&
        (nextStatus === "Overdue" || (nextDueDate ? new Date(nextDueDate).getTime() < Date.now() : false));

      const updatedRecord = {
        ...existing,
        status: nextStatus,
        next_due_date: nextDueDate,
        responsible_person: body.responsiblePerson ?? existing.responsible_person,
        subtasks_json: Array.isArray(body.subtasks) ? body.subtasks : existing.subtasks_json,
        evidence_refs_json: Array.isArray(body.evidenceRefs)
          ? body.evidenceRefs
          : existing.evidence_refs_json,
        capa_triggered:
          typeof body.capaTriggered === "boolean"
            ? body.capaTriggered
            : nextStatus === "Overdue" || existing.capa_triggered,
        capa_notes: body.capaNotes ?? existing.capa_notes,
        overdue_alert: overdueAlert,
        jira_issue_key: body.jiraIssueKey ?? existing.jira_issue_key,
        updated_at: new Date().toISOString(),
      };

      await persistRecord(organizationId, classificationId, updatedRecord);
      return successResponse(res, {
        record: updatedRecord,
        records: { ...map, [complianceId]: updatedRecord },
      });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[compliance/healthcare-implementation] Error:", err);
    return errorResponse(res, 500, "Error processing healthcare implementation.");
  }
}
