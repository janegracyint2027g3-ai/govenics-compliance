// api/_lib/autoComplianceProvisioner.js
// Automatic Compliance Checklist, Workflow Worklist & Jira GV Provisioner
// Runs automatically upon:
//   1. New User Registration (POST /api/auth/register)
//   2. Organization Setup Centre Completion (POST /api/setup/activate-discovery)
// Ensures every registered user immediately receives industry + location + role-scoped
// compliance lists, categorized workflows, and Jira Project GV tasks with zero manual clicks.

import { redis, KEYS } from "./redis.js";
import { evaluateIcpObligations, COMPLIANCE_DOMAINS } from "./icpComplianceEngine.js";
import { buildRoleMappingLookup, resolveRoleMappingForCategory } from "./setupRoleJiraMapper.js";

const FN_WORKLIST_KEY = (companyId) => `gov:compliance:fn-worklist:${companyId}`;
const SETUP_KEY = (companyId) => `govenics:setup:${companyId}`;

function computeDueDate(offsetDays = 15) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function inferEmployeeCountFromSize(companySize = "") {
  const s = String(companySize || "").toLowerCase();
  const num = parseInt(s.replace(/[^0-9]/g, ""), 10);
  if (Number.isFinite(num) && num > 0) return num;
  if (s.includes("500") || s.includes("large") || s.includes("enterprise")) return 500;
  if (s.includes("250") || s.includes("medium")) return 150;
  if (s.includes("50") || s.includes("small")) return 50;
  return 25;
}

/**
 * Automatically generates and persists:
 *   - Statutory Compliance Checklist (`KEYS.checklist(companyId)`)
 *   - Categorized Compliance Workflows (`gov:compliance:fn-worklist:${companyId}`)
 *   - Background Jira Project GV task sync (non-blocking, deduplicated)
 */
export async function autoProvisionComplianceAndWorkflows({
  companyId,
  user = {},
  company = {},
  triggerSource = "registration",
  discoveredObligations = null,
}) {
  if (!companyId) return { ok: false, reason: "Missing companyId" };

  const now = new Date().toISOString();
  const employeeCount = company.employeeCount ?? inferEmployeeCountFromSize(company.companySize);

  // 1. Load Organization Setup Centre state (for custom RACI roles & key persons if present)
  let setupState = null;
  try {
    const rawSetup = await redis.get(SETUP_KEY(companyId));
    if (rawSetup) setupState = typeof rawSetup === "string" ? JSON.parse(rawSetup) : rawSetup;
  } catch {
    // non-fatal
  }

  const roleLookup = buildRoleMappingLookup(setupState || {});

  // 2. Evaluate Industry + State/Country + Threshold Statutory Obligations
  const icpResult = evaluateIcpObligations({
    profileInput: {
      designation: user.designation || "Chief Compliance Officer",
      companyName: company.companyName || user.companyName || "Organization",
      country: company.country || "India",
      state: company.state || "",
      city: company.city || "",
      industrySector: company.industrySector || "",
      subIndustry: company.subIndustry || "",
      employeeCount,
      companySize: company.companySize || "",
      businessRegistrationType: company.businessRegistrationType || "",
      businessOperations: Array.isArray(company.businessOperations) ? company.businessOperations : [],
    },
    selectedCategories: COMPLIANCE_DOMAINS,
    assessmentScope: "Complete Compliance Assessment",
  });

  const evaluatedObligations = Array.isArray(icpResult?.obligations) ? icpResult.obligations : [];

  // Merge any Setup Discovery obligations if provided
  const extraDiscovery = Array.isArray(discoveredObligations)
    ? discoveredObligations
        .filter((o) => !o.applicabilityStatus || o.applicabilityStatus === "Applicable")
        .map((o, idx) => ({
          ruleId: o.templateId || `DISC-${idx + 1}`,
          title: o.complianceName || o.title || "Applicable Compliance",
          category: o.functionKey || o.category || "Regulatory Compliance",
          legislation: o.actAndRule || "Applicable Statutory Requirement",
          authority: o.authority || "Statutory Authority",
          deadline: o.dueDate || computeDueDate(15 + (idx % 20)),
          frequency: o.frequency || "Quarterly",
          priority: o.riskClassification || "High",
          status: "Pending",
          jurisdiction: company.state ? `${company.state}, ${company.country || "India"}` : company.country || "India",
        }))
    : [];

  const seenIds = new Set();
  const mergedObligations = [...evaluatedObligations, ...extraDiscovery].filter((o) => {
    const key = o.ruleId || o.title;
    if (seenIds.has(key)) return false;
    seenIds.add(key);
    return true;
  });

  // 3. Persist Statutory Compliance Checklist (preserving existing completion statuses if any)
  let existingChecklist = null;
  try {
    const rawChk = await redis.get(KEYS.checklist(companyId));
    if (rawChk) existingChecklist = typeof rawChk === "string" ? JSON.parse(rawChk) : rawChk;
  } catch {
    // non-fatal
  }

  const existingStatusById = new Map(
    (existingChecklist?.items || []).map((i) => [i.ruleId, i.status])
  );

  const checklistItems = mergedObligations.map((o, idx) => {
    const cat = o.category || o.domain || "Regulatory Compliance";
    const roleMap = resolveRoleMappingForCategory(roleLookup, cat, o.title);
    return {
      ...o,
      status: existingStatusById.get(o.ruleId) || o.status || "Pending",
      deadline: o.deadline || computeDueDate(14 + (idx % 25)),
      responsibleRole: roleMap.responsibleRole || "CO",
      accountableRole: roleMap.accountableRole || "CCO",
      assigneeEmail: roleMap.assigneeEmail || user.email || "",
      autoProvisionedBy: triggerSource,
    };
  });

  await redis.set(
    KEYS.checklist(companyId),
    JSON.stringify({
      companyId,
      companyName: company.companyName || user.companyName || "",
      industrySector: company.industrySector || "",
      subIndustry: company.subIndustry || "",
      country: company.country || "India",
      state: company.state || "",
      city: company.city || "",
      generatedAt: now,
      triggerSource,
      items: checklistItems,
    })
  );

  // 4. Persist Categorized Compliance Workflows (gov:compliance:fn-worklist:${companyId})
  let existingWorklist = {};
  try {
    const rawWl = await redis.get(FN_WORKLIST_KEY(companyId));
    if (rawWl) existingWorklist = typeof rawWl === "string" ? JSON.parse(rawWl) : rawWl;
  } catch {
    existingWorklist = {};
  }

  const newForJira = [];
  for (let idx = 0; idx < checklistItems.length; idx++) {
    const item = checklistItems[idx];
    const tplId = item.ruleId || `AUTO-${idx + 1}`;
    const prev = existingWorklist[tplId] || {};
    const cat = item.category || "Regulatory Compliance";
    const roleMap = resolveRoleMappingForCategory(roleLookup, cat, item.title);
    const dueDate = prev.dueDate || (String(item.deadline || "").match(/^\d{4}-\d{2}-\d{2}$/) ? item.deadline : computeDueDate(10 + (idx % 28)));

    existingWorklist[tplId] = {
      ...prev,
      templateId: tplId,
      functionKey: cat,
      complianceName: item.title,
      category: cat,
      actAndRule: item.legislation || "",
      authority: item.authority || "Statutory Authority",
      jurisdiction: item.jurisdiction || (company.state ? `${company.state}, ${company.country || "India"}` : company.country || "India"),
      frequency: item.frequency || "Quarterly",
      priority: item.priority || "High",
      status: prev.status || "To Do",
      dueDate,
      responsibleRole: roleMap.responsibleRole || "CO",
      accountableRole: roleMap.accountableRole || "CCO",
      reviewerRole: roleMap.reviewerRole || "CCO",
      assigneeName: roleMap.assigneeName || user.fullName || "Compliance Officer",
      assigneeEmail: roleMap.assigneeEmail || user.email || "",
      source: triggerSource === "setup_completion" ? "auto-setup-agent" : "auto-registration-agent",
      jiraIssueKey: prev.jiraIssueKey || null,
      updatedAt: now,
      createdAt: prev.createdAt || now,
    };

    if (!prev.jiraIssueKey) {
      newForJira.push(existingWorklist[tplId]);
    }
  }

  await redis.set(FN_WORKLIST_KEY(companyId), JSON.stringify(existingWorklist));

  // 5. Background Jira Project GV Push (non-blocking, deduplicated, valid assignee fallback)
  let jiraSyncedCount = 0;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const defaultJiraEmail =
    process.env.JIRA_DEFAULT_ASSIGNEE_EMAIL ||
    process.env.JIRA_EMAIL ||
    "janegracy.int2027g3@gmail.com";

  if (supabaseUrl && supabaseServiceKey && newForJira.length > 0) {
    try {
      const payloadItems = newForJira.slice(0, 25).map((w) => ({
        templateId: w.templateId,
        complianceName: `[R: ${w.responsibleRole} · A: ${w.accountableRole}] ${w.complianceName}`,
        category: `[R: ${w.responsibleRole} · A: ${w.accountableRole}] ${w.category}`,
        dueDate: w.dueDate,
        priority: w.priority === "Critical" ? "High" : w.priority || "Medium",
        assigneeEmail: w.assigneeEmail || defaultJiraEmail,
        fallbackAssigneeEmail: defaultJiraEmail,
        description: `Auto-provisioned on ${triggerSource} for ${company.companyName || "Organization"} (${company.industrySector || "Enterprise"} · ${w.jurisdiction}). Act: ${w.actAndRule || "Statutory Requirement"}.`,
      }));

      const jiraRes = await fetch(`${supabaseUrl}/functions/v1/jira-compliance-engine`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseServiceKey}`,
        },
        body: JSON.stringify({
          action: "sync_compliance_schedule",
          companyId,
          companyName: company.companyName || user.companyName || "Organization",
          industry: company.industrySector || "Enterprise",
          jurisdiction: company.state ? `${company.state}, ${company.country || "India"}` : company.country || "India",
          defaultAssigneeEmail: defaultJiraEmail,
          obligations: payloadItems,
        }),
      });

      if (jiraRes.ok) {
        const jData = await jiraRes.json().catch(() => ({}));
        const created = Array.isArray(jData?.created) ? jData.created : [];
        for (const c of created) {
          if (c.templateId && existingWorklist[c.templateId] && c.jiraIssueKey) {
            existingWorklist[c.templateId].jiraIssueKey = c.jiraIssueKey;
            jiraSyncedCount += 1;
          }
        }
        if (jiraSyncedCount > 0) {
          await redis.set(FN_WORKLIST_KEY(companyId), JSON.stringify(existingWorklist));
        }
      }
    } catch (jiraErr) {
      console.warn("[autoComplianceProvisioner] Jira background sync warning:", jiraErr?.message);
    }
  }

  return {
    ok: true,
    triggerSource,
    checklistCount: checklistItems.length,
    workflowCount: Object.keys(existingWorklist).length,
    jiraSyncedCount,
  };
}
