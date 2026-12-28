// api/_handlers/compliance/generate.js
// POST /api/compliance/generate — ICP-Specific Intelligent Compliance Checklist Generator

import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { evaluateIcpObligations } from "../../_lib/icpComplianceEngine.js";
import { loadOrganizationSetupState, resolveRoleJiraMappingForObligation } from "../../_lib/setupRoleJiraMapper.js";
import { getBackendLocationObligations } from "../../_lib/locationObligations.js";
import { runExecutiveWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";

export function buildChecklistSummary(items = [], generatedAt = new Date().toISOString()) {
  const totalItems = items.length;
  const getStatus = (i) => i.status || i.completionStatus || "Not Started";
  const completedItems = items.filter((i) => getStatus(i) === "Completed").length;
  const inProgressItems = items.filter((i) => getStatus(i) === "In Progress").length;
  const overdueItems = items.filter((i) => getStatus(i) === "Overdue").length;
  const underReviewItems = items.filter((i) => getStatus(i) === "Under Review").length;
  const notStartedItems = items.filter((i) => getStatus(i) === "Not Started").length;

  const criticalPriorityItems = items.filter((i) => i.priority === "Critical");
  const criticalPriorityTotal = criticalPriorityItems.length;
  const highPriorityItems = items.filter((i) => i.priority === "High" || i.priority === "Critical");
  const highPriorityTotal = highPriorityItems.length;
  const highPriorityCompleted = highPriorityItems.filter((i) => getStatus(i) === "Completed").length;

  const applicableCount = items.filter((i) => getStatus(i) !== "Not Applicable").length;
  const weightedScore = completedItems + inProgressItems * 0.5 + underReviewItems * 0.75;
  const completionPercentage =
    applicableCount > 0 ? Math.round((weightedScore / applicableCount) * 100) : 0;

  return {
    totalItems,
    completedItems,
    inProgressItems,
    overdueItems,
    underReviewItems,
    notStartedItems,
    criticalPriorityTotal,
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

    // Fetch or auto-bootstrap company profile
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
        industrySector: body.industrySector || user.industry || "",
        subIndustry: body.subIndustry || "",
        employeeCount: body.employeeCount || null,
        companySize: body.companySize || "",
        businessOperations: Array.isArray(body.businessOperations) ? body.businessOperations : [],
        businessRegistrationType: body.businessRegistrationType || "",
        createdAt: now,
        updatedAt: now,
      };
      await redis.set(KEYS.company(effectiveCompanyId), JSON.stringify(company));

      const userRaw = await redis.get(KEYS.user(user.userId));
      if (userRaw) {
        const storedUser = typeof userRaw === "string" ? JSON.parse(userRaw) : userRaw;
        if (!storedUser.companyId) {
          storedUser.companyId = effectiveCompanyId;
          await redis.set(KEYS.user(user.userId), JSON.stringify(storedUser));
        }
      }
    }

    if (company.ownerId && company.ownerId !== user.userId) {
      return errorResponse(res, 403, "Not authorised to generate checklist for this company.");
    }

    // Merge any verified/edited profile fields sent from the generator panel
    const effectiveProfile = {
      designation: body.designation || user.designation || user.role || "Compliance Lead",
      companyName: body.companyName || company.companyName,
      country: body.country || company.country || "India",
      state: body.state ?? company.state ?? "",
      city: body.city ?? company.city ?? "",
      industrySector: body.industrySector || company.industrySector || "",
      subIndustry: body.subIndustry ?? company.subIndustry ?? "",
      employeeCount: body.employeeCount ?? company.employeeCount ?? null,
      companySize: body.companySize || company.companySize || "",
      businessRegistrationType: body.businessRegistrationType || company.businessRegistrationType || "",
      businessOperations: Array.isArray(body.businessOperations)
        ? body.businessOperations
        : company.businessOperations || [],
      businessActivities: body.businessActivities || "",
      operationType: body.operationType || "",
      hasManufacturing: body.hasManufacturing,
      handlesHazardousMaterials: body.handlesHazardousMaterials,
      multiStateOperations: body.multiStateOperations,
      importExport: body.importExport,
      multipleBranches: body.multipleBranches,
    };

    // ─── Run ICP-Specific Compliance Intelligence Engine ──────────────────
    const { icp, activeCategories, assessmentScope, obligations: baseObligations } = evaluateIcpObligations({
      profileInput: effectiveProfile,
      selectedCategories: Array.isArray(body.selectedCategories) ? body.selectedCategories : [],
      assessmentScope: body.assessmentScope || "Complete Compliance Assessment",
      customRequirement: body.customRequirement || "",
    });

    // ─── Merge Country + State Location-Specific Statutory Obligations ────
    const locationObligations = getBackendLocationObligations({
      country: effectiveProfile.country,
      state: effectiveProfile.state,
      city: effectiveProfile.city,
      industrySector: effectiveProfile.industrySector,
      subIndustry: effectiveProfile.subIndustry,
    });
    const seenBaseTitles = new Set(baseObligations.map((o) => String(o.title || "").toLowerCase()));
    const dedupedLoc = locationObligations.filter((o) => !seenBaseTitles.has(String(o.title || "").toLowerCase()));
    const obligations = [...dedupedLoc, ...baseObligations];

    // ─── Load Organization Setup Centre Roles & Key Persons for Jira Mapping ──
    const setupState = await loadOrganizationSetupState(effectiveCompanyId);

    // ─── Preserve existing item statuses & notes on regeneration ──────────
    const existingRaw = await redis.get(KEYS.checklist(effectiveCompanyId));
    let existingChecklist = null;
    if (existingRaw) {
      existingChecklist = typeof existingRaw === "string" ? JSON.parse(existingRaw) : existingRaw;
    }

    const checklistItems = obligations.map((rule) => {
      const existing = existingChecklist?.items?.find((i) => i.ruleId === rule.ruleId);
      const currentStatus = existing?.status || existing?.completionStatus || "Not Started";
      const roleMap = resolveRoleJiraMappingForObligation(setupState, rule, user);
      return {
        ...rule,
        functionKey: roleMap.functionKey,
        department: roleMap.department,
        owner: roleMap.jiraMapping.assigneeName,
        ownerEmail: roleMap.jiraMapping.assigneeEmail,
        responsibleRole: roleMap.raciAssignment.responsibleRole,
        accountableRole: roleMap.raciAssignment.accountableRole,
        raciAssignment: roleMap.raciAssignment,
        jiraMapping: roleMap.jiraMapping,
        mappedFromSetupCentre: roleMap.mappedFromSetupCentre,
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
      icpProfile: {
        icpKey: icp.icpKey,
        icpLabel: icp.icpLabel,
        designation: icp.designation,
        industrySector: icp.industry,
        subIndustry: icp.subIndustry,
        employeeCount: icp.employeeCount,
        location: [icp.city, icp.state, icp.country].filter(Boolean).join(", "),
        recommendedDomains: icp.recommendedDomains,
      },
      selectedCategories: activeCategories,
      assessmentScope,
      profileSnapshot: {
        country: effectiveProfile.country,
        state: effectiveProfile.state,
        city: effectiveProfile.city,
        industrySector: effectiveProfile.industrySector,
        subIndustry: effectiveProfile.subIndustry,
        companySize: effectiveProfile.companySize,
        employeeCount: icp.employeeCount,
        designation: icp.designation,
        businessRegistrationType: effectiveProfile.businessRegistrationType,
        businessOperations: effectiveProfile.businessOperations,
      },
      items: checklistItems,
      totalItems: checklistItems.length,
      summary,
      disclaimer:
        "This checklist is calibrated by the GOVENICS ICP Compliance Intelligence Engine from verified regulatory references. Items marked 'Requires Expert Validation' should be reviewed with qualified legal counsel for final applicability.",
    };

    // ─── Persist Checklist & Sync Across GRC Modules ──────────────────────
    await redis.set(KEYS.checklist(effectiveCompanyId), JSON.stringify(checklist));

    const syncAssessmentId = "checklist-sync";
    const statusToGrc = (st) => {
      if (st === "Completed") return "Compliant";
      if (st === "In Progress") return "In Progress";
      if (st === "Under Review") return "Under Review";
      if (st === "Overdue") return "Non-Compliant";
      if (st === "Not Applicable") return "Not Applicable";
      return "Not Assessed";
    };
    const syncedAssessment = {
      assessmentId: syncAssessmentId,
      companyId: effectiveCompanyId,
      company: effectiveProfile.companyName || "",
      businessUnit: "Enterprise",
      department: "Compliance & Legal",
      complianceCategory: `ICP Checklist (${icp.icpLabel})`,
      regulation: effectiveProfile.country || "India",
      assessmentPeriod: `${new Date().getFullYear()}`,
      status:
        summary.completedItems === checklistItems.length && checklistItems.length > 0
          ? "Approved"
          : "In Progress",
      items: checklistItems.map((it) => ({
        ruleId: it.ruleId,
        requirement: it.title,
        department: it.department || it.category || "Compliance & Legal",
        regulation: it.legislation || "Applicable Regulation",
        complianceStatus: statusToGrc(it.status),
        assessmentDate: generatedAt,
        responsiblePerson: it.owner || user.fullName || user.email || "",
        responsibleRole: it.responsibleRole || "FO",
        accountableRole: it.accountableRole || "CCO",
        jiraMapping: it.jiraMapping || null,
        assessorName: user.fullName || "",
        evidenceRefs: it.uploadedDocuments || [],
        riskRating: it.priority || "Medium",
        comments: it.notes || "",
        correctiveActionRequired: it.status === "Overdue",
        targetCompletionDate: it.internalDeadline || it.deadline || "",
      })),
      createdBy: user.userId,
      createdByName: user.fullName || user.email || "",
      createdAt: existingChecklist?.generatedAt || generatedAt,
      updatedAt: generatedAt,
      auditTrail: [{ action: "ICP_CHECKLIST_SYNCED", by: user.userId, at: generatedAt }],
    };
    await redis.set(
      `grc:assessment:${effectiveCompanyId}:${syncAssessmentId}`,
      JSON.stringify(syncedAssessment)
    );
    if (redis.sadd) {
      await redis.sadd(`grc:assessment:list:${effectiveCompanyId}`, syncAssessmentId);
    }

    // ─── Auto-Map Setup Centre Roles to Jira on Compliance Generation (Non-blocking) ──
    let jiraSyncSummary = { triggered: false, mappedCount: 0, mappedFromSetupCentre: Boolean(setupState) };
    try {
      const supabaseUrl = (
        process.env.SUPABASE_URL ||
        process.env.VITE_SUPABASE_URL ||
        process.env.Project_URL ||
        ""
      ).replace(/\/$/, "");
      const supabaseServiceKey =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_SERVICE_KEY ||
        process.env.Secret_key ||
        "";

      const applicableForJira = checklistItems.filter((it) => it.status !== "Not Applicable");
      jiraSyncSummary.mappedCount = applicableForJira.length;

      if (supabaseUrl && supabaseServiceKey && applicableForJira.length > 0) {
        // Group by function/department and invoke live `activate_category` so Jira List View
        // displays `[Function · R: <Role> | A: <Role>]` right in the Work column immediately
        const byFn = new Map();
        for (const it of applicableForJira.slice(0, 30)) {
          const fnName = String(it.department || it.category || "Compliance").trim();
          if (!byFn.has(fnName)) byFn.set(fnName, []);
          byFn.get(fnName).push(it);
        }

        const period = new Date().toISOString().slice(0, 7);
        const results = await Promise.allSettled(
          Array.from(byFn.entries())
            .slice(0, 6)
            .map(([fnName, items]) => {
              const first = items[0];
              const fnR = first.jiraMapping?.responsibleRole || first.responsibleRole || "FO";
              const fnA = first.jiraMapping?.accountableRole || first.accountableRole || "CCO";
              const roleAnnotatedCategory = `[R: ${fnR} · A: ${fnA}] ${fnName}`;
              const defaultJiraAssignee = (
                process.env.JIRA_DEFAULT_ASSIGNEE_EMAIL ||
                process.env.JIRA_EMAIL ||
                "janegracy.int2027g3@gmail.com"
              ).trim();
              const resolvedEmail =
                (first.mappedFromSetupCentre && first.jiraMapping?.assigneeEmail) ||
                defaultJiraAssignee;
              return fetch(`${supabaseUrl}/functions/v1/jira-compliance-engine`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${supabaseServiceKey}`,
                  apikey: supabaseServiceKey,
                },
                body: JSON.stringify({
                  action: "activate_category",
                  companyId: effectiveCompanyId,
                  companyName: effectiveProfile.companyName || "",
                  category: roleAnnotatedCategory,
                  assigneeEmail: resolvedEmail,
                  assigneeUserId: user.userId,
                  jiraAccountId: first.jiraMapping?.jiraAccountId || undefined,
                  responsibleRole: fnR,
                  accountableRole: fnA,
                  consultedRole: first.jiraMapping?.consultedRole,
                  informedRole: first.jiraMapping?.informedRole,
                  raciSummary: first.jiraMapping?.raciSummary || "",
                  labels: first.jiraMapping?.labels || [],
                  actor: user.email || user.userId,
                  obligations: items.map((it) => {
                    const obR = it.jiraMapping?.responsibleRole || fnR;
                    const obA = it.jiraMapping?.accountableRole || fnA;
                    const baseTitle = String(it.title || "").replace(/^\[R:[^\]]+\]\s*/i, "");
                    return {
                      obligationId: it.ruleId,
                      complianceName: `[R: ${obR} · A: ${obA}] ${baseTitle}`,
                      statutoryReference: it.legislation,
                      compliancePeriod: period,
                      periodicity: it.frequency || "Monthly",
                      dueDate: it.internalDeadline || it.deadline || null,
                      jurisdiction: it.jurisdiction || effectiveProfile.state || effectiveProfile.country || "India",
                      authority: it.authority || "",
                      requiredDocuments: it.evidenceRequired || "",
                      priority: it.priority || "Medium",
                      riskLevel: it.priority || "Medium",
                      responsibleRole: obR,
                      accountableRole: obA,
                      assigneeName: it.jiraMapping?.assigneeName || it.owner,
                      assigneeEmail: it.jiraMapping?.assigneeEmail || it.ownerEmail || user.email,
                      jiraAccountId: it.jiraMapping?.jiraAccountId || undefined,
                      raciSummary: it.jiraMapping?.raciSummary || "",
                    };
                  }),
                }),
                signal: AbortSignal.timeout(8000),
              });
            })
        );
        jiraSyncSummary.triggered = results.some((r) => r.status === "fulfilled" && r.value.ok);
      }
    } catch {
      // Best-effort non-blocking background Jira sync
    }

    // Automatically invoke Executive Prioritization, Synthesis & Notification Agents
    const agentExecutiveIntelligence = await runExecutiveWorkflow(
      {
        companyName: company.companyName,
        items: checklistItems,
        summary: checklist.summary,
      },
      { companyId: effectiveCompanyId, userId: user.userId }
    ).catch(() => null);

    await auditLog(user.userId, "ICP_CHECKLIST_GENERATED", {
      companyId: effectiveCompanyId,
      icpKey: icp.icpKey,
      totalItems: checklistItems.length,
      rolesMappedFromSetupCentre: Boolean(setupState?.rolesRaci?.length),
      jiraSyncTriggered: jiraSyncSummary.triggered,
      agentsInvoked: agentExecutiveIntelligence?.agentsInvoked || [],
    });

    return successResponse(res, { checklist, jiraSyncSummary, agentExecutiveIntelligence });
  } catch (err) {
    console.error("[compliance/generate] Error:", err);
    return errorResponse(res, 500, "Error generating compliance checklist.");
  }
}
