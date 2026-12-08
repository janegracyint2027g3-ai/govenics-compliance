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
      const checklistRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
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

      const VALID_STATUSES = ["Not Started", "In Progress", "Completed", "Needs Review", "Not Applicable"];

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
