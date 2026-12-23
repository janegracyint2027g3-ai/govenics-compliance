// api/_handlers/compliance/jira-automation.js
// Proxies Compliance Schedule & Jira Task Creation Engine calls through Supabase Edge Function

import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";
import { getAuthenticatedUser, checkRateLimit } from "../../_lib/auth.js";
import { loadOrganizationSetupState, resolveRoleJiraMappingForObligation } from "../../_lib/setupRoleJiraMapper.js";

const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  process.env.Project_URL ||
  ""
).replace(/\/$/, "");

const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.Secret_key ||
  "";

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST" && req.method !== "GET") {
    return errorResponse(res, 405, "Method Not Allowed. Use GET or POST.");
  }

  try {
    const clientIp = req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "anonymous";
    const allowed = await checkRateLimit(`compliance:jira:${clientIp}`, 30, 60);
    if (!allowed) {
      return errorResponse(res, 429, "Rate limit exceeded.");
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return errorResponse(res, 500, "Supabase Edge Function configuration is missing on server.");
    }

    const auth = await getAuthenticatedUser(req).catch(() => null);
    const actor = auth?.email || auth?.userId || "compliance-portal";
    const effectiveCompanyId = req.body?.companyId || req.query?.companyId || auth?.companyId || auth?.userId;

    let payload;
    if (req.method === "GET") {
      payload = {
        action: "get_monitoring",
        companyId: effectiveCompanyId || undefined,
      };
    } else {
      const body = req.body || {};
      // Resolve Organization Setup Centre Roles & Key Persons -> Jira Assignee / Labels / RACI
      const setupState = await loadOrganizationSetupState(effectiveCompanyId);
      const roleMap = resolveRoleJiraMappingForObligation(setupState, body, auth);

      const defaultJiraAssignee = (
        process.env.JIRA_DEFAULT_ASSIGNEE_EMAIL ||
        process.env.JIRA_EMAIL ||
        "janegracy.int2027g3@gmail.com"
      ).trim();

      const formatRoleCategory = (cat, r, a) => {
        const clean = String(cat || "Compliance").trim();
        if (!r || /R:\s*/i.test(clean)) return clean;
        return `[R: ${r}${a ? ` · A: ${a}` : ""}] ${clean}`;
      };
      const formatRoleName = (name, r, a) => {
        const clean = String(name || "").trim();
        if (!clean || !r || /\[R:/i.test(clean)) return clean;
        return `[R: ${r}${a ? ` · A: ${a}` : ""}] ${clean}`;
      };

      const enrichItem = (item) => {
        const m = resolveRoleJiraMappingForObligation(setupState, item, auth);
        const r = item.responsibleRole || m.jiraMapping.responsibleRole;
        const a = item.accountableRole || m.jiraMapping.accountableRole;
        return {
          ...item,
          complianceName: formatRoleName(item.complianceName || item.title, r, a) || item.complianceName,
          assigneeName: item.assigneeName || m.jiraMapping.assigneeName,
          assigneeEmail: item.assigneeEmail || m.jiraMapping.assigneeEmail || auth?.email,
          jiraAccountId: item.jiraAccountId || m.jiraMapping.jiraAccountId,
          reporterName: item.reporterName || m.jiraMapping.reporterName,
          reporterEmail: item.reporterEmail || m.jiraMapping.reporterEmail || auth?.email,
          responsibleRole: r,
          accountableRole: a,
          consultedRole: item.consultedRole || m.jiraMapping.consultedRole,
          informedRole: item.informedRole || m.jiraMapping.informedRole,
          approvalRequired: item.approvalRequired ?? m.jiraMapping.approvalRequired,
          labels: Array.isArray(item.labels) && item.labels.length > 0 ? item.labels : m.jiraMapping.labels,
          raciSummary: item.raciSummary || m.jiraMapping.raciSummary,
        };
      };

      const topR = body.responsibleRole || roleMap.jiraMapping.responsibleRole;
      const topA = body.accountableRole || roleMap.jiraMapping.accountableRole;

      payload = {
        ...body,
        companyId: effectiveCompanyId,
        ...(body.category ? { category: formatRoleCategory(body.category, topR, topA) } : {}),
        ...(body.complianceName ? { complianceName: formatRoleName(body.complianceName, topR, topA) } : {}),
        assigneeName: body.assigneeName || roleMap.jiraMapping.assigneeName,
        assigneeEmail:
          body.assigneeEmail ||
          (roleMap.mappedFromSetupCentre ? roleMap.jiraMapping.assigneeEmail : "") ||
          defaultJiraAssignee,
        jiraAccountId: body.jiraAccountId || roleMap.jiraMapping.jiraAccountId,
        reporterName: body.reporterName || roleMap.jiraMapping.reporterName,
        reporterEmail: body.reporterEmail || roleMap.jiraMapping.reporterEmail || auth?.email,
        responsibleRole: topR,
        accountableRole: topA,
        consultedRole: body.consultedRole || roleMap.jiraMapping.consultedRole,
        informedRole: body.informedRole || roleMap.jiraMapping.informedRole,
        approvalRequired: body.approvalRequired ?? roleMap.jiraMapping.approvalRequired,
        labels: Array.isArray(body.labels) && body.labels.length > 0 ? body.labels : roleMap.jiraMapping.labels,
        raciSummary: body.raciSummary || roleMap.jiraMapping.raciSummary,
        assigneeUserId: body.assigneeUserId || auth?.userId,
        actor: body.actor || actor,
        ...(Array.isArray(body.obligations) ? { obligations: body.obligations.map(enrichItem) } : {}),
        ...(Array.isArray(body.tasks) ? { tasks: body.tasks.map(enrichItem) } : {}),
      };
    }

    const fnRes = await fetch(`${SUPABASE_URL}/functions/v1/jira-compliance-engine`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        apikey: SUPABASE_SERVICE_KEY,
      },
      body: JSON.stringify(payload),
    });

    const data = await fnRes.json().catch(() => ({}));
    if (!fnRes.ok) {
      return errorResponse(res, fnRes.status || 502, data.error || "Jira Compliance Engine error", data);
    }

    return successResponse(res, data);
  } catch (err) {
    console.error("[compliance/jira-automation] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
