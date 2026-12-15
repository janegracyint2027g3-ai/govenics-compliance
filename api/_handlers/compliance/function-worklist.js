// api/_handlers/compliance/function-worklist.js
// GET & PUT /api/compliance/function-worklist — Persists Function-Wise Worklist statuses, history, comments & Jira keys

import { redis } from "../../_lib/redis.js";
import { getAuthenticatedUser } from "../../_lib/auth.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

const VALID_STATUSES = ["To Do", "In Progress", "In Review", "Completed"];
const REVIEWER_ROLE_PATTERN = /cco|compliance|manager|audit|head|director|ceo|bod|admin|chief|legal|counsel/i;

function worklistKey(companyId) {
  return `gov:compliance:fn-worklist:${companyId}`;
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user || !user.userId) {
      return errorResponse(res, 401, "Authentication required.");
    }

    const companyId = req.query?.companyId || req.body?.companyId || user.companyId || user.userId;
    const key = worklistKey(companyId);

    const raw = await redis.get(key).catch(() => null);
    const records = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};

    if (req.method === "GET") {
      return successResponse(res, {
        companyId,
        records,
        updatedAt: new Date().toISOString(),
      });
    }

    if (req.method === "PUT" || req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const {
        templateId,
        functionKey,
        status,
        dueDate,
        startDate,
        responsibleEmployee,
        accountableEmployee,
        comment,
        jiraIssueKey,
        evidenceRef,
        reviewerRoleOverride,
      } = body;

      if (!templateId) {
        return errorResponse(res, 400, "templateId is required.");
      }

      const existing = records[templateId] || {
        templateId,
        functionKey: functionKey || "",
        status: "To Do",
        history: [],
        comments: [],
      };

      if (status && !VALID_STATUSES.includes(status)) {
        return errorResponse(res, 400, `Invalid status. Allowed: ${VALID_STATUSES.join(", ")}`);
      }

      // Controlled workflow transition: approving In Review -> Completed requires reviewer authority
      if (status === "Completed" && existing.status !== "Completed") {
        const userRoleStr = `${user.designation || ""} ${reviewerRoleOverride || ""}`;
        const canApprove = !user.designation || REVIEWER_ROLE_PATTERN.test(userRoleStr);
        if (!canApprove) {
          return errorResponse(
            res,
            403,
            "Only authorised reviewers (CCO, CM, IA, DH, LEG, CEO, BOD) can approve evidence and mark Completed."
          );
        }
      }

      const nowIso = new Date().toISOString();
      const actor = user.fullName || user.email || user.userId;
      const next = { ...existing, functionKey: functionKey || existing.functionKey };

      if (status && status !== existing.status) {
        next.history = [
          {
            from: existing.status,
            to: status,
            actor,
            timestamp: nowIso,
            comment: comment || "",
          },
          ...(existing.history || []),
        ].slice(0, 25);
        next.status = status;
        if (status === "Completed") {
          next.completedAt = nowIso;
          next.approvedBy = actor;
        }
      }

      if (comment && (!status || status === existing.status)) {
        next.comments = [
          { actor, text: comment, timestamp: nowIso },
          ...(existing.comments || []),
        ].slice(0, 25);
      }

      if (dueDate !== undefined) next.dueDate = dueDate;
      if (startDate !== undefined) next.startDate = startDate;
      if (responsibleEmployee !== undefined) next.responsibleEmployee = responsibleEmployee;
      if (accountableEmployee !== undefined) next.accountableEmployee = accountableEmployee;
      if (jiraIssueKey !== undefined) next.jiraIssueKey = jiraIssueKey;
      if (evidenceRef !== undefined) next.evidenceRef = evidenceRef;
      next.updatedAt = nowIso;

      records[templateId] = next;
      await redis.set(key, JSON.stringify(records));

      return successResponse(res, { record: next, records });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[compliance/function-worklist] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
