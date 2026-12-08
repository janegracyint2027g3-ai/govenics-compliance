// api/_handlers/compliance/generate.js
// POST /api/compliance/generate — Generate compliance checklist for authenticated user's company

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { matchRules } from "../../_lib/regulatoryRules.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

export function buildChecklistSummary(items = [], generatedAt = new Date().toISOString()) {
  const totalItems = items.length;
  const getStatus = (i) => i.status || i.completionStatus || "Not Started";
  const completedItems = items.filter((i) => getStatus(i) === "Completed").length;
  const inProgressItems = items.filter((i) => getStatus(i) === "In Progress").length;
  const notStartedItems = items.filter((i) => getStatus(i) === "Not Started").length;
  const highPriorityItems = items.filter((i) => i.priority === "High" || i.priority === "Critical");
  const highPriorityTotal = highPriorityItems.length;
  const highPriorityCompleted = highPriorityItems.filter((i) => getStatus(i) === "Completed").length;
  const applicableCount = items.filter((i) => getStatus(i) !== "Not Applicable").length;
  const weightedScore = completedItems + inProgressItems * 0.5;
  const completionPercentage =
    applicableCount > 0 ? Math.round((weightedScore / applicableCount) * 100) : 0;

  return {
    totalItems,
    completedItems,
    inProgressItems,
    notStartedItems,
    highPriorityTotal,
    highPriorityCompleted,
    completionPercentage,
    generatedAt,
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  if (req.method !== "POST") {
    return errorResponse(res, 405, "Method Not Allowed");
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");

    const effectiveCompanyId = user.companyId || user.userId;
    const body = req.body || {};

    // Fetch or auto-bootstrap company profile so stateless/incomplete sessions can still generate
    let company = null;
    const companyRaw = await redis.get(KEYS.company(effectiveCompanyId));
    if (companyRaw) {
      company = typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw;
    } else {
      const now = new Date().toISOString();
      company = {
        companyId: effectiveCompanyId,
        ownerId: user.userId,
        companyName: body.companyName || user.companyName || `${user.fullName || "Enterprise"} Organisation`,
        officialWebsite: body.officialWebsite || "",
        country: body.country || "India",
        state: body.state || "",
        city: body.city || "",
        industrySector: body.industrySector || user.industry || "Enterprise",
        subIndustry: body.subIndustry || "",
        companySize: body.companySize || "50-249",
        businessOperations: Array.isArray(body.businessOperations) ? body.businessOperations : [],
        businessRegistrationType: body.businessRegistrationType || "",
        createdAt: now,
        updatedAt: now,
      };
      await redis.set(KEYS.company(effectiveCompanyId), JSON.stringify(company));

      // Link companyId back to user record if present
      const userRaw = await redis.get(KEYS.user(user.userId));
      if (userRaw) {
        const storedUser = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;
        if (!storedUser.companyId) {
          storedUser.companyId = effectiveCompanyId;
          await redis.set(KEYS.user(user.userId), JSON.stringify(storedUser));
        }
      }
    }

    // Validate company ownership when ownerId is explicitly set
    if (company.ownerId && company.ownerId !== user.userId) {
      return errorResponse(res, 403, "Not authorised to generate checklist for this company.");
    }

    // ─── Run Matching Engine ──────────────────────────────────────────────
    const matchedRules = matchRules({
      country: company.country || "India",
      state: company.state || null,
      industry: company.industrySector || "",
      subIndustry: company.subIndustry || "",
      companySize: company.companySize || "",
      businessOperations: company.businessOperations || [],
    });

    // ─── Check for existing checklist ─────────────────────────────────────
    const existingRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
    let existingChecklist = null;
    if (existingRaw) {
      existingChecklist = typeof existingRaw === "string" ? JSON.parse(existingRaw) : existingRaw;
    }

    // Merge existing statuses into newly generated items (keep both status & completionStatus in sync)
    const checklistItems = matchedRules.map((rule) => {
      const existing = existingChecklist?.items?.find((i) => i.ruleId === rule.ruleId);
      const currentStatus = existing?.status || existing?.completionStatus || "Not Started";
      return {
        ...rule,
        status: currentStatus,
        completionStatus: currentStatus,
        notes: existing?.notes || "",
        internalDeadline: existing?.internalDeadline || null,
        uploadedDocuments: existing?.uploadedDocuments || [],
      };
    });

    const generatedAt = new Date().toISOString();
    const summary = buildChecklistSummary(checklistItems, generatedAt);

    // ─── Build Checklist Object ───────────────────────────────────────────
    const checklist = {
      companyId: effectiveCompanyId,
      generatedAt,
      generatedBy: user.userId,
      profileSnapshot: {
        country: company.country || "India",
        state: company.state || "",
        industrySector: company.industrySector || "",
        subIndustry: company.subIndustry || "",
        companySize: company.companySize || "",
        businessOperations: company.businessOperations || [],
      },
      items: checklistItems,
      totalItems: checklistItems.length,
      summary,
      disclaimer:
        "This checklist is generated by a rules-based matching engine for informational purposes only. It is not a legal opinion or guarantee of compliance. Always consult qualified legal and compliance professionals for advice specific to your jurisdiction and circumstances.",
    };

    // ─── Persist Checklist ────────────────────────────────────────────────
    await redis.set(KEYS.checklist(effectiveCompanyId), JSON.stringify(checklist));

    // Sync into GRC Assessments store so /grc/assessments, /grc/overview, scorecards & reports reflect it
    const syncAssessmentId = "checklist-sync";
    const statusToGrc = (st) => {
      if (st === "Completed") return "Compliant";
      if (st === "In Progress") return "In Progress";
      if (st === "Not Applicable") return "Not Applicable";
      return "Not Assessed";
    };
    const syncedAssessment = {
      assessmentId: syncAssessmentId,
      companyId: effectiveCompanyId,
      company: company.companyName || "",
      businessUnit: "Enterprise",
      department: "Compliance & Legal",
      complianceCategory: "Statutory Compliance Checklist",
      regulation: company.country || "India",
      assessmentPeriod: `${new Date().getFullYear()}`,
      status: checklistItems.filter((i) => i.status === "Completed").length === checklistItems.length && checklistItems.length > 0 ? "Approved" : "In Progress",
      items: checklistItems.map((it) => ({
        ruleId: it.ruleId,
        requirement: it.title,
        department: it.category || "Compliance & Legal",
        regulation: it.legislation || "Applicable Regulation",
        complianceStatus: statusToGrc(it.status),
        assessmentDate: generatedAt,
        responsiblePerson: user.fullName || user.email || "",
        assessorName: user.fullName || "",
        evidenceRefs: it.uploadedDocuments || [],
        riskRating: it.priority || "Medium",
        comments: it.notes || "",
        correctiveActionRequired: false,
        targetCompletionDate: it.internalDeadline || it.deadline || "",
      })),
      createdBy: user.userId,
      createdByName: user.fullName || user.email || "",
      createdAt: existingChecklist?.generatedAt || generatedAt,
      updatedAt: generatedAt,
      auditTrail: [{ action: "CHECKLIST_SYNCED", by: user.userId, at: generatedAt }],
    };
    await redis.set(`grc:assessment:${effectiveCompanyId}:${syncAssessmentId}`, JSON.stringify(syncedAssessment));
    if (redis.sadd) {
      await redis.sadd(`grc:assessment:list:${effectiveCompanyId}`, syncAssessmentId);
    }

    await auditLog(user.userId, "CHECKLIST_GENERATED", {
      companyId: effectiveCompanyId,
      totalItems: checklistItems.length,
    });

    return successResponse(res, { checklist });
  } catch (err) {
    console.error("[compliance/generate] Error:", err);
    return errorResponse(res, 500, "Error generating compliance checklist.");
  }
}
