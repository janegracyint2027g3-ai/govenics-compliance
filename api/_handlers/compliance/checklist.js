// api/_handlers/compliance/checklist.js
// GET & PUT /api/compliance/checklist — Retrieve and update compliance checklist

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";
import { buildChecklistSummary } from "./generate.js";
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

function mapChecklistStatusToJira(status) {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "Completed";
  if (s === "in progress") return "In Progress";
  if (s === "under review" || s === "needs review" || s === "in review") return "In Review";
  return "To Do";
}

function mapJiraStatusToChecklist(jiraStatus) {
  const s = String(jiraStatus || "").toLowerCase();
  if (s.includes("done") || s.includes("complete") || s.includes("closed") || s.includes("resolved")) {
    return "Completed";
  }
  if (s.includes("review")) return "Under Review";
  if (s.includes("progress") || s.includes("doing")) return "In Progress";
  return "Not Started";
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

function normalizeChecklist(checklist) {
  const items = (checklist.items || []).map((item) => {
    const normalizedStatus = item.status || item.completionStatus || "Not Started";
    return {
      ...item,
      status: normalizedStatus,
      completionStatus: normalizedStatus,
    };
  });
  return {
    ...checklist,
    items,
    totalItems: items.length,
    summary: buildChecklistSummary(items, checklist.generatedAt || new Date().toISOString()),
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (!["GET", "PUT"].includes(req.method)) {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const effectiveCompanyId = user.companyId || user.userId;

    // Verify company ownership if company record exists
    const companyRaw = await redis.get(KEYS.company(effectiveCompanyId));
    if (companyRaw) {
      const company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
      if (company.ownerId && company.ownerId !== user.userId) {
        return errorResponse(res, 403, "Not authorised to access this checklist.");
      }
    }

    if (req.method === "GET") {
      let checklistRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
      if (!checklistRaw && effectiveCompanyId !== user.userId) {
        checklistRaw = await redis.get(KEYS.checklist(user.userId));
      }
      if (!checklistRaw) {
        return res.status(404).json({
          success: false,
          error: "No checklist found. Please generate your compliance checklist first.",
          notGenerated: true,
        });
      }
      const parsed =
        typeof checklistRaw === "string" ? JSON.parse(checklistRaw) : checklistRaw;

      // Bi-directional pull from Jira Project GV when ?syncJira=1
      let jiraSyncedCount = 0;
      if (req.query?.syncJira === "1" || req.query?.syncJira === "true") {
        const syncRes = await callJiraEngine({
          action: "sync_status",
          companyId: effectiveCompanyId,
          actor: user.email || user.fullName || "compliance-portal",
        });
        if (syncRes?.success && Array.isArray(syncRes.tasks) && syncRes.tasks.length > 0) {
          let changed = false;
          parsed.items = (parsed.items || []).map((item) => {
            const jt = syncRes.tasks.find(
              (t) =>
                (item.jiraIssueKey && t.jira_issue_key === item.jiraIssueKey) ||
                t.obligation_id === item.ruleId ||
                (t.compliance_name || "").toLowerCase() === (item.title || "").toLowerCase()
            );
            if (!jt) return item;
            const mappedStatus = mapJiraStatusToChecklist(jt.status);
            const nextKey = jt.jira_issue_key || item.jiraIssueKey;
            const nextTitle =
              (jt.compliance_name || jt.summary || "").trim() || item.title;
            const nextAct =
              (jt.statutory_reference || "").trim() || item.legislation;
            const nextDue =
              (jt.due_date || "").trim() || item.internalDeadline;

            const statusChanged =
              item.status !== "Not Applicable" && mappedStatus !== item.status;
            const titleChanged = nextTitle !== item.title;
            const actChanged = nextAct !== item.legislation;
            const keyChanged = nextKey !== item.jiraIssueKey;
            const dueChanged = nextDue && nextDue !== item.internalDeadline;

            if (keyChanged || statusChanged || titleChanged || actChanged || dueChanged) {
              changed = true;
              jiraSyncedCount++;
              return {
                ...item,
                jiraIssueKey: nextKey,
                title: nextTitle,
                legislation: nextAct,
                internalDeadline: nextDue,
                status: item.status === "Not Applicable" ? item.status : mappedStatus,
                completionStatus:
                  item.status === "Not Applicable" ? item.status : mappedStatus,
                updatedAt: new Date().toISOString(),
              };
            }
            return item;
          });
          if (changed) {
            await redis.set(KEYS.checklist(effectiveCompanyId), JSON.stringify(normalizeChecklist(parsed)));
          }
        }
      }

      const checklist = normalizeChecklist(parsed);
      return successResponse(res, { checklist, jiraSyncedCount });
    }

    if (req.method === "PUT") {
      // Update individual item statuses / notes / deadlines OR bulk-sync checklist to Jira
      const { itemUpdates, syncAllToJira } = req.body || {};

      const checklistRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
      if (!checklistRaw) {
        return errorResponse(res, 404, "No checklist found. Generate one first.");
      }
      const checklist =
        typeof checklistRaw === "string" ? JSON.parse(checklistRaw) : checklistRaw;

      if (syncAllToJira) {
        const setupState = await loadOrganizationSetupState(effectiveCompanyId);
        const applicableItems = (checklist.items || []).filter(
          (it) => it.status !== "Not Applicable"
        );
        const period = new Date().toISOString().slice(0, 7);

        // Group by function/department so each Jira Parent Task & Subtask shows its exact Setup Centre RACI roles
        const byFn = new Map();
        for (const it of applicableItems) {
          const roleMap = resolveRoleJiraMappingForObligation(setupState, it, user);
          const fnName = String(it.department || roleMap.department || it.category || "Statutory Compliance").trim();
          if (!byFn.has(fnName)) byFn.set(fnName, []);
          byFn.get(fnName).push({ it, roleMap });
        }

        const keyMap = {};
        let totalCreated = 0;
        let totalSkipped = 0;
        let anySuccess = false;

        const defaultJiraAssignee = (
          process.env.JIRA_DEFAULT_ASSIGNEE_EMAIL ||
          process.env.JIRA_EMAIL ||
          "janegracy.int2027g3@gmail.com"
        ).trim();

        for (const [fnName, entries] of Array.from(byFn.entries()).slice(0, 8)) {
          const first = entries[0];
          const fnR = first.it.responsibleRole || first.roleMap.raciAssignment.responsibleRole || "FO";
          const fnA = first.it.accountableRole || first.roleMap.raciAssignment.accountableRole || "CCO";
          const roleAnnotatedCategory = `[R: ${fnR} · A: ${fnA}] ${fnName}`;
          const resolvedEmail =
            (first.roleMap.mappedFromSetupCentre && first.roleMap.jiraMapping.assigneeEmail) ||
            defaultJiraAssignee;

          const jiraRes = await callJiraEngine({
            action: "activate_category",
            companyId: effectiveCompanyId,
            companyName: user.companyName || checklist.profileSnapshot?.companyName || "GOVENICS Organization",
            category: roleAnnotatedCategory,
            assigneeEmail: resolvedEmail,
            assigneeUserId: user.userId,
            jiraAccountId: first.it.jiraMapping?.jiraAccountId || first.roleMap.jiraMapping.jiraAccountId || undefined,
            responsibleRole: fnR,
            accountableRole: fnA,
            obligations: entries.map(({ it, roleMap }) => {
              const obR = it.responsibleRole || roleMap.raciAssignment.responsibleRole || fnR;
              const obA = it.accountableRole || roleMap.raciAssignment.accountableRole || fnA;
              const cleanTitle = String(it.title || "").replace(/^\[R:[^\]]+\]\s*/i, "");
              return {
                obligationId: it.ruleId,
                complianceName: `[R: ${obR} · A: ${obA}] ${cleanTitle}`,
                statutoryReference: it.legislation || "Applicable Regulation",
                compliancePeriod: String(it.frequency || "").toLowerCase().includes("annual")
                  ? String(new Date().getFullYear())
                  : period,
                periodicity: it.frequency || "Monthly",
                dueDate: /^\d{4}-\d{2}-\d{2}$/.test(it.internalDeadline || it.deadline || "")
                  ? it.internalDeadline || it.deadline
                  : undefined,
                jurisdiction: it.jurisdiction || checklist.profileSnapshot?.state || "India",
                authority: it.authority || it.category || "Compliance & Legal",
                requiredDocuments: Array.isArray(it.requiredDocuments)
                  ? it.requiredDocuments.join(", ")
                  : it.requiredDocuments || it.documentation || "",
                priority: it.priority || "Medium",
                riskLevel: it.priority || "Medium",
                responsibleRole: obR,
                accountableRole: obA,
                assigneeEmail: it.jiraMapping?.assigneeEmail || roleMap.jiraMapping.assigneeEmail || user.email,
                jiraAccountId: it.jiraMapping?.jiraAccountId || roleMap.jiraMapping.jiraAccountId || undefined,
              };
            }),
          });

          if (jiraRes?.success) anySuccess = true;
          totalCreated += jiraRes?.created?.length || 0;
          totalSkipped += jiraRes?.skipped?.length || 0;
          for (const cr of jiraRes?.created || []) {
            if (cr.obligation_id && cr.jira_issue_key) keyMap[cr.obligation_id] = cr.jira_issue_key;
          }
          for (const sk of jiraRes?.skipped || []) {
            if (sk.obligation_id && sk.jira_issue_key) keyMap[sk.obligation_id] = sk.jira_issue_key;
          }
        }

        checklist.items = (checklist.items || []).map((it) =>
          keyMap[it.ruleId] ? { ...it, jiraIssueKey: keyMap[it.ruleId] } : it
        );
        const normalizedBulk = normalizeChecklist(checklist);
        await redis.set(KEYS.checklist(effectiveCompanyId), JSON.stringify(normalizedBulk));

        return successResponse(res, {
          checklist: normalizedBulk,
          jiraSync: { success: anySuccess, createdCount: totalCreated, skippedCount: totalSkipped },
          message: anySuccess
            ? `Checklist synced with Jira (${totalCreated} created, ${totalSkipped} linked).`
            : "Checklist Jira sync attempted.",
        });
      }

      if (!Array.isArray(itemUpdates) || itemUpdates.length === 0) {
        return errorResponse(res, 400, "itemUpdates array is required.");
      }

      const VALID_STATUSES = [
        "Not Started",
        "In Progress",
        "Completed",
        "Overdue",
        "Not Applicable",
        "Under Review",
        "Needs Review",
      ];

      // Apply updates
      let updatedCount = 0;
      checklist.items = (checklist.items || []).map((item) => {
        const update = itemUpdates.find((u) => u.ruleId === item.ruleId);
        if (!update) return item;

        const updated = { ...item };
        const incomingStatus = update.status || update.completionStatus;

        if (incomingStatus && VALID_STATUSES.includes(incomingStatus)) {
          updated.status = incomingStatus;
          updated.completionStatus = incomingStatus;
        }
        if (typeof update.title === "string" && update.title.trim()) {
          updated.title = update.title.trim().slice(0, 300);
        }
        if (typeof update.legislation === "string" && update.legislation.trim()) {
          updated.legislation = update.legislation.trim().slice(0, 300);
        }
        if (typeof update.notes === "string") {
          updated.notes = update.notes.slice(0, 2000); // Sanitise length
        }
        if (update.internalDeadline !== undefined) {
          updated.internalDeadline = update.internalDeadline;
        }
        updated.updatedAt = new Date().toISOString();

        updatedCount++;
        return updated;
      });

      // Push updated checklist items to Jira Project GV (workflow + status sync)
      const jiraPushes = [];
      const actor = user.fullName || user.email || user.userId;
      for (const upd of itemUpdates) {
        const matchedItem = checklist.items.find((it) => it.ruleId === upd.ruleId);
        if (!matchedItem || matchedItem.status === "Not Applicable") continue;
        const pushRes = await callJiraEngine({
          action: "push_worklist_update",
          companyId: effectiveCompanyId,
          companyName: user.companyName || "GOVENICS Organization",
          category: matchedItem.category || "Statutory Compliance Checklist",
          obligationId: matchedItem.ruleId,
          complianceName: matchedItem.title,
          statutoryReference: matchedItem.legislation || "",
          compliancePeriod: new Date().toISOString().slice(0, 7),
          periodicity: matchedItem.frequency || "Monthly",
          status: mapChecklistStatusToJira(matchedItem.status),
          dueDate: matchedItem.internalDeadline || matchedItem.deadline || undefined,
          comment: matchedItem.notes || "",
          jiraIssueKey: matchedItem.jiraIssueKey || undefined,
          assigneeEmail: user.email,
          assigneeUserId: user.userId,
          actor,
        });
        if (pushRes?.success && pushRes.jiraIssueKey) {
          matchedItem.jiraIssueKey = pushRes.jiraIssueKey;
          jiraPushes.push(pushRes.jiraIssueKey);
        }
      }

      checklist.lastUpdated = new Date().toISOString();
      checklist.lastUpdatedBy = user.userId;

      const normalized = normalizeChecklist(checklist);

      await redis.set(KEYS.checklist(effectiveCompanyId), JSON.stringify(normalized));

      // Keep synced GRC assessment in sync so /grc/overview, /grc/assessments & scorecards update immediately
      const syncAssessmentId = "checklist-sync";
      const statusToGrc = (st) => {
        if (st === "Completed") return "Compliant";
        if (st === "In Progress") return "In Progress";
        if (st === "Not Applicable") return "Not Applicable";
        return "Not Assessed";
      };
      const existingSyncRaw = await redis.get(`grc:assessment:${effectiveCompanyId}:${syncAssessmentId}`);
      const existingSync = existingSyncRaw
        ? typeof existingSyncRaw === "string"
          ? JSON.parse(existingSyncRaw)
          : existingSyncRaw
        : null;
      const syncedAssessment = {
        ...(existingSync || {
          assessmentId: syncAssessmentId,
          companyId: effectiveCompanyId,
          company: user.companyName || "",
          businessUnit: "Enterprise",
          department: "Compliance & Legal",
          complianceCategory: "Statutory Compliance Checklist",
          regulation: "India",
          assessmentPeriod: `${new Date().getFullYear()}`,
          createdBy: user.userId,
          createdByName: user.fullName || user.email || "",
          createdAt: normalized.generatedAt || checklist.lastUpdated,
        }),
        status:
          normalized.summary.completedItems === normalized.items.length && normalized.items.length > 0
            ? "Approved"
            : "In Progress",
        updatedAt: checklist.lastUpdated,
        items: normalized.items.map((it) => ({
          ruleId: it.ruleId,
          requirement: it.title,
          department: it.category || "Compliance & Legal",
          regulation: it.legislation || "Applicable Regulation",
          complianceStatus: statusToGrc(it.status),
          assessmentDate: it.updatedAt || checklist.lastUpdated,
          responsiblePerson: user.fullName || user.email || "",
          assessorName: user.fullName || "",
          evidenceRefs: it.uploadedDocuments || [],
          riskRating: it.priority || "Medium",
          comments: it.notes || "",
          correctiveActionRequired: false,
          targetCompletionDate: it.internalDeadline || it.deadline || "",
        })),
      };
      await redis.set(`grc:assessment:${effectiveCompanyId}:${syncAssessmentId}`, JSON.stringify(syncedAssessment));
      if (redis.sadd) {
        await redis.sadd(`grc:assessment:list:${effectiveCompanyId}`, syncAssessmentId);
      }

      await auditLog(user.userId, "CHECKLIST_UPDATED", {
        companyId: effectiveCompanyId,
        updatedCount,
      });

      return successResponse(res, {
        checklist: normalized,
        jiraPushes,
        message: `${updatedCount} checklist item(s) updated${jiraPushes.length ? ` and synced with Jira (${jiraPushes.join(", ")})` : " successfully"}.`,
      });
    }
  } catch (err) {
    console.error("[compliance/checklist] Error:", err);
    return errorResponse(res, 500, "Error processing checklist request.");
  }
}
