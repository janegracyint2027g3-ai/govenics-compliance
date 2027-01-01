// api/_handlers/compliance/jira-hierarchy-sync.js
// POST /api/compliance/jira-hierarchy-sync
// Creates/syncs the 3-level Jira hierarchy for a user's compliances:
//   Epic (Compliance Function) -> Task (Role-based Compliance Obligation) -> Sub-tasks (Frequency periods: Jan, Feb / Q1-Q4 / H1-H2 / FY)

import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";
import { getAuthenticatedUser, checkRateLimit } from "../../_lib/auth.js";
import {
  loadOrganizationSetupState,
  resolveRoleJiraMappingForObligation,
} from "../../_lib/setupRoleJiraMapper.js";
import { syncComplianceHierarchyToJira } from "../../_lib/jiraHierarchyService.js";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST") {
    return errorResponse(res, 405, "Method Not Allowed. Use POST.");
  }

  try {
    const clientIp = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anonymous";
    const allowed = await checkRateLimit(`compliance:jira-hierarchy:${clientIp}`, 15, 60);
    if (!allowed) {
      return errorResponse(res, 429, "Rate limit exceeded. Please try again in a minute.");
    }

    const auth = await getAuthenticatedUser(req).catch(() => null);
    const body = req.body || {};
    const effectiveCompanyId = body.companyId || auth?.companyId || auth?.userId || "govenics-org";
    const companyName = body.companyName || auth?.companyName || "GOVENICS Organization";
    const industryMode = body.industryMode || "other";
    const rawObligations = Array.isArray(body.obligations) ? body.obligations : [];

    if (rawObligations.length === 0) {
      return errorResponse(res, 400, "No compliance obligations provided to sync.");
    }

    // Batch safely (max 15 obligations per request so serverless timeout is never hit)
    const batch = rawObligations.slice(0, 15);
    const maxPeriodsPerTask = Math.min(12, Math.max(1, Number(body.maxPeriodsPerTask) || 12));
    const year = Number(body.year) || new Date().getFullYear();

    // Enrich each obligation with Organization Setup Centre RACI roles & Jira Account IDs
    const setupState = await loadOrganizationSetupState(effectiveCompanyId);
    const defaultJiraAssignee = (
      process.env.JIRA_DEFAULT_ASSIGNEE_EMAIL ||
      process.env.JIRA_EMAIL ||
      ""
    ).trim();

    const enriched = batch.map((ob) => {
      const mapped = resolveRoleJiraMappingForObligation(setupState, ob, auth);
      return {
        ...ob,
        responsibleRole: ob.responsibleRole || mapped.jiraMapping.responsibleRole,
        accountableRole: ob.accountableRole || mapped.jiraMapping.accountableRole,
        reviewerRole: ob.reviewerRole || mapped.raciAssignment?.reviewerRole,
        assigneeName: ob.assigneeName || mapped.jiraMapping.assigneeName,
        assigneeEmail:
          ob.assigneeEmail ||
          (mapped.mappedFromSetupCentre ? mapped.jiraMapping.assigneeEmail : "") ||
          defaultJiraAssignee,
        jiraAccountId: ob.jiraAccountId || mapped.jiraMapping.jiraAccountId || undefined,
      };
    });

    const result = await syncComplianceHierarchyToJira({
      companyId: effectiveCompanyId,
      companyName,
      industryMode,
      obligations: enriched,
      year,
      maxPeriodsPerTask,
    });

    if (!result.success) {
      return errorResponse(res, 502, result.error || "Jira hierarchy sync failed.");
    }

    return successResponse(res, result);
  } catch (err) {
    console.error("[compliance/jira-hierarchy-sync] Error:", err);
    return errorResponse(res, 500, `Jira hierarchy sync error: ${err.message}`);
  }
}
