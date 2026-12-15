// api/_handlers/compliance/function-worklist.js
// GET & PUT /api/compliance/function-worklist
// Persists Function-Wise Worklist statuses, history, comments & bi-directional Jira (GV) sync

import { redis } from "../../_lib/redis.js";
import { getAuthenticatedUser } from "../../_lib/auth.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

const VALID_STATUSES = ["To Do", "In Progress", "In Review", "Completed"];
const REVIEWER_ROLE_PATTERN = /cco|compliance|manager|audit|head|director|ceo|bod|admin|chief|legal|counsel/i;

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

function worklistKey(companyId) {
  return `gov:compliance:fn-worklist:${companyId}`;
}

function mapJiraStatusToWorklist(jiraStatus) {
  const s = String(jiraStatus || "").toLowerCase();
  if (s.includes("done") || s.includes("complete") || s.includes("closed") || s.includes("resolved")) {
    return "Completed";
  }
  if (s.includes("review")) return "In Review";
  if (s.includes("progress") || s.includes("doing")) return "In Progress";
  return "To Do";
}

async function callJiraEngine(payload) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/jira-compliance-engine`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        apikey: SUPABASE_SERVICE_KEY,
      },
      body: JSON.stringify(payload),
    });
    return await res.json().catch(() => null);
  } catch {
    return null;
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

    const companyId = req.query?.companyId || req.body?.companyId || user.companyId || user.userId;
    const key = worklistKey(companyId);

    const raw = await redis.get(key).catch(() => null);
    const records = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : {};

    if (req.method === "GET") {
      let jiraSynced = null;
      if (req.query?.syncJira === "1" || req.query?.syncJira === "true") {
        const syncRes = await callJiraEngine({
          action: "sync_status",
          companyId,
          actor: user.email || user.fullName || "compliance-portal",
        });
        if (syncRes?.success && Array.isArray(syncRes.tasks)) {
          let changed = false;
          for (const jt of syncRes.tasks) {
            const tplId = jt.obligation_id;
            if (!tplId) continue;
            const mappedStatus = mapJiraStatusToWorklist(jt.status);
            const existing = records[tplId] || {
              templateId: tplId,
              functionKey: "",
              status: mappedStatus,
              history: [],
              comments: [],
            };
            const prevStatus = existing.status;
            const nextDue = jt.due_date || existing.dueDate;
            if (
              prevStatus !== mappedStatus ||
              existing.jiraIssueKey !== jt.jira_issue_key ||
              (jt.due_date && existing.dueDate !== jt.due_date)
            ) {
              records[tplId] = {
                ...existing,
                status: mappedStatus,
                dueDate: nextDue,
                jiraIssueKey: jt.jira_issue_key,
                updatedAt: jt.updated_at || new Date().toISOString(),
                history:
                  prevStatus && prevStatus !== mappedStatus
                    ? [
                        {
                          from: prevStatus,
                          to: mappedStatus,
                          actor: "Jira Sync (GV)",
                          timestamp: new Date().toISOString(),
                          comment: `Synced from Jira issue ${jt.jira_issue_key}`,
                        },
                        ...(existing.history || []),
                      ].slice(0, 25)
                    : existing.history || [],
              };
              changed = true;
            }
          }
          if (changed) {
            await redis.set(key, JSON.stringify(records));
          }
          jiraSynced = {
            issuesScanned: syncRes.issuesScanned ?? 0,
            updatedCount: syncRes.updatedCount ?? 0,
            syncedAt: syncRes.syncedAt || new Date().toISOString(),
          };
        }
      }

      return successResponse(res, {
        companyId,
        records,
        jiraSynced,
        updatedAt: new Date().toISOString(),
      });
    }

    if (req.method === "PUT" || req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const {
        templateId,
        functionKey,
        companyName,
        category,
        complianceName,
        statutoryReference,
        periodicity,
        status,
        dueDate,
        startDate,
        responsibleEmployee,
        accountableEmployee,
        comment,
        jiraIssueKey,
        evidenceRef,
        reviewerRoleOverride,
        skipJiraPush,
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

      // Push update to Jira Project GV (bi-directional sync)
      let jiraPush = null;
      if (!skipJiraPush && (next.jiraIssueKey || complianceName)) {
        jiraPush = await callJiraEngine({
          action: "push_worklist_update",
          companyId,
          companyName: companyName || user.companyName || "GOVENICS Organization",
          category: category || functionKey || "Compliance",
          obligationId: templateId,
          complianceName: complianceName || templateId,
          statutoryReference: statutoryReference || "",
          compliancePeriod: new Date().toISOString().slice(0, 7),
          periodicity: periodicity || "Monthly",
          status: next.status,
          dueDate: next.dueDate,
          comment: comment || "",
          evidenceRef: next.evidenceRef || "",
          jiraIssueKey: next.jiraIssueKey || undefined,
          assigneeEmail: user.email,
          assigneeUserId: user.userId,
          actor,
        });
        if (jiraPush?.success && jiraPush.jiraIssueKey) {
          next.jiraIssueKey = jiraPush.jiraIssueKey;
        }
      }

      records[templateId] = next;
      await redis.set(key, JSON.stringify(records));

      return successResponse(res, { record: next, records, jiraPush });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[compliance/function-worklist] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
