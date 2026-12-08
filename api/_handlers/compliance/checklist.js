// api/_handlers/compliance/checklist.js
// GET & PUT /api/compliance/checklist — Retrieve and update compliance checklist

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";
import { buildChecklistSummary } from "./generate.js";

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
      const checklist = normalizeChecklist(parsed);
      return successResponse(res, { checklist });
    }

    if (req.method === "PUT") {
      // Update individual item statuses / notes / deadlines
      const { itemUpdates } = req.body || {};

      if (!Array.isArray(itemUpdates) || itemUpdates.length === 0) {
        return errorResponse(res, 400, "itemUpdates array is required.");
      }

      const checklistRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
      if (!checklistRaw) {
        return errorResponse(res, 404, "No checklist found. Generate one first.");
      }
      const checklist =
        typeof checklistRaw === "string" ? JSON.parse(checklistRaw) : checklistRaw;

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
        message: `${updatedCount} checklist item(s) updated successfully.`,
      });
    }
  } catch (err) {
    console.error("[compliance/checklist] Error:", err);
    return errorResponse(res, 500, "Error processing checklist request.");
  }
}
