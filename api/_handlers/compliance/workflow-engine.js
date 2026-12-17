// api/_handlers/compliance/workflow-engine.js
// GOVENICS Enterprise Multi-Sector Compliance Workflow Management Engine API
// Supports: Idempotent generation, 12-status lifecycle, dependency gating/unlocking,
// approval routing, exception/CAPA creation, versioned admin templates, custom industries,
// strict org isolation, and automatic background Jira (GV) sync.

import { redis } from "../../_lib/redis.js";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { setCorsHeaders, handleOptions, errorResponse, successResponse } from "../../_lib/cors.js";

const VALID_STATUSES = [
  "Draft",
  "Scheduled",
  "Ready",
  "To Do",
  "In Progress",
  "Blocked",
  "Submitted",
  "In Review",
  "Revision Required",
  "Approved",
  "Completed",
  "Cancelled",
];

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

function orgInstancesKey(orgId) {
  return `gov:compliance:ms-worklists:${orgId}`;
}
function orgConfigKey(orgId) {
  return `gov:compliance:ms-config:${orgId}`;
}

async function callJiraBackground(payload) {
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

async function readInstances(orgId) {
  const raw = await redis.get(orgInstancesKey(orgId)).catch(() => null);
  const list = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : [];
  return Array.isArray(list) ? list : [];
}

async function writeInstances(orgId, list) {
  await redis.set(orgInstancesKey(orgId), JSON.stringify(list));
  const sb = getSupabaseAdmin();
  if (sb && list.length > 0) {
    try {
      const rows = list.slice(0, 100).map((it) => ({
        instance_key: it.instanceKey,
        organization_id: orgId,
        legal_entity_id: it.legalEntityId || "PRIMARY-ENTITY",
        facility_id: it.facilityId || "PRIMARY-FACILITY",
        user_id: it.userId || orgId,
        industry_code: it.industryCode,
        sub_industry: it.subIndustry || "",
        function_key: it.functionKey,
        obligation_id: it.obligationId,
        obligation_title: it.obligationTitle,
        template_code: it.templateCode,
        template_version: it.templateVersion || 1,
        activity_id: it.activityId,
        activity_title: it.activityTitle,
        workflow_stage: it.workflowStage,
        status: it.status,
        is_overdue: Boolean(it.isOverdue),
        has_exception: Boolean(it.hasException),
        is_critical: Boolean(it.isCritical),
        is_escalated: Boolean(it.isEscalated),
        risk_classification: it.riskClassification,
        priority: it.priority,
        frequency: it.frequency,
        reporting_period: it.reportingPeriod,
        department: it.department,
        assigned_group: it.assignedGroup,
        group_lead: it.groupLead,
        responsible_role: it.responsibleRole,
        responsible_user: it.responsibleUser,
        accountable_role: it.accountableRole,
        reviewer_role: it.reviewerRole,
        approver_role: it.approverRole,
        escalation_owner: it.escalationOwner,
        escalation_level: it.escalationLevel || 0,
        predecessor_keys: it.predecessorKeys || [],
        due_date: /^\d{4}-\d{2}-\d{2}$/.test(it.dueDate || "") ? it.dueDate : null,
        evidence_requirements: it.evidenceRequirement || "",
        evidence_json: it.evidenceRefs || [],
        approval_history_json: it.approvalHistory || [],
        exception_json: it.exceptionDetails || null,
        jira_parent_key: it.jiraParentKey || null,
        jira_issue_key: it.jiraIssueKey || null,
        audit_trail_json: it.auditTrail || [],
        updated_at: new Date().toISOString(),
      }));
      await sb.from("worklist_instances").upsert(rows, { onConflict: "instance_key" });
    } catch {
      // Non-blocking until migration applied remotely
    }
  }
}

async function readConfig(orgId) {
  const raw = await redis.get(orgConfigKey(orgId)).catch(() => null);
  const parsed = raw ? (typeof raw === "string" ? JSON.parse(raw) : raw) : null;
  return (
    parsed || {
      customIndustries: [],
      customTemplates: [],
      automationRules: [
        { ruleCode: "AUTO-01", triggerEvent: "Obligation Activation", action: "Generate multi-activity workflow & assign roles/groups", isEnabled: true, executionCount: 0 },
        { ruleCode: "AUTO-02", triggerEvent: "Dependency Completion", action: "Unlock Blocked successor tasks to Ready", isEnabled: true, executionCount: 0 },
        { ruleCode: "AUTO-03", triggerEvent: "Evidence Submission", action: "Route activity to configured Approver & log audit trail", isEnabled: true, executionCount: 0 },
        { ruleCode: "AUTO-04", triggerEvent: "Deadline Breach / Inspection Failure", action: "Raise Exception, link CAPA & escalate to CCO/DH", isEnabled: true, executionCount: 0 },
        { ruleCode: "AUTO-05", triggerEvent: "Status Transition", action: "Push workflow update to Jira Project GV in background", isEnabled: true, executionCount: 0 },
      ],
    }
  );
}

function evaluateOverdueFlags(list) {
  const nowMs = Date.now();
  return list.map((it) => {
    if (it.status === "Completed" || it.status === "Cancelled") {
      return { ...it, isOverdue: false };
    }
    const dueMs = it.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(it.dueDate) ? new Date(it.dueDate).getTime() : null;
    const isOverdue = dueMs !== null && dueMs < nowMs;
    const isEscalated = isOverdue ? true : Boolean(it.isEscalated);
    const escalationLevel = isOverdue ? Math.max(1, it.escalationLevel || 0) : it.escalationLevel || 0;
    return { ...it, isOverdue, isEscalated, escalationLevel };
  });
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers?.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user || !user.userId) {
      return errorResponse(res, 401, "Authentication required.");
    }

    // Strict org isolation from authenticated session
    const organizationId = user.companyId || user.userId;
    const actor = user.fullName || user.email || user.userId;

    if (req.method === "GET") {
      const [rawList, config] = await Promise.all([
        readInstances(organizationId),
        readConfig(organizationId),
      ]);
      const instances = evaluateOverdueFlags(rawList);
      return successResponse(res, {
        organizationId,
        instances,
        customIndustries: config.customIndustries || [],
        customTemplates: config.customTemplates || [],
        automationRules: config.automationRules || [],
      });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const action = body.action || "generate_workflows";
      const config = await readConfig(organizationId);

      if (action === "add_industry") {
        const { code, name, subIndustries } = body;
        if (!code || !name) return errorResponse(res, 400, "Industry code and name are required.");
        const cleanCode = String(code).toLowerCase().replace(/[^a-z0-9-]/g, "-");
        const exists = (config.customIndustries || []).some((i) => i.code === cleanCode);
        if (exists) return errorResponse(res, 409, "Industry code already exists.");
        const nextIndustry = {
          code: cleanCode,
          name: String(name).trim(),
          subIndustries: Array.isArray(subIndustries)
            ? subIndustries.map((s) => String(s).trim()).filter(Boolean)
            : String(subIndustries || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
          defaultFunctions: ["regulatory", "labour", "ehs", "licensing", "taxation"],
        };
        config.customIndustries = [...(config.customIndustries || []), nextIndustry];
        await redis.set(orgConfigKey(organizationId), JSON.stringify(config));
        return successResponse(res, { industry: nextIndustry, customIndustries: config.customIndustries });
      }

      if (action === "publish_template") {
        const tpl = body.template;
        if (!tpl?.templateCode || !tpl?.workflowName || !tpl?.industryCode) {
          return errorResponse(res, 400, "templateCode, workflowName, and industryCode are required.");
        }
        const existingVersions = (config.customTemplates || []).filter(
          (t) => t.templateCode === tpl.templateCode
        );
        const nextVersion = existingVersions.length > 0
          ? Math.max(...existingVersions.map((v) => v.version || 1)) + 1
          : 1;
        const versioned = {
          ...tpl,
          version: nextVersion,
          state: tpl.state || "Published",
          updatedAt: new Date().toISOString(),
          updatedBy: actor,
        };
        config.customTemplates = [...(config.customTemplates || []), versioned];
        await redis.set(orgConfigKey(organizationId), JSON.stringify(config));
        return successResponse(res, {
          template: versioned,
          customTemplates: config.customTemplates,
          message: `Template ${versioned.templateCode} v${nextVersion} saved (${versioned.state}). Historical instances preserved.`,
        });
      }

      if (action === "generate_workflows") {
        const incoming = Array.isArray(body.instances) ? body.instances : [];
        if (incoming.length === 0) {
          return errorResponse(res, 400, "No applicable workflow instances provided.");
        }
        const existing = await readInstances(organizationId);
        const existingKeys = new Set(existing.map((e) => e.instanceKey));
        const created = [];
        let skippedDuplicates = 0;

        for (const inst of incoming) {
          if (!inst?.instanceKey) continue;
          // Enforce org prefix isolation & idempotency
          const scopedKey = inst.instanceKey.startsWith(`${organizationId}::`)
            ? inst.instanceKey
            : `${organizationId}::${inst.instanceKey}`;
          if (existingKeys.has(scopedKey)) {
            skippedDuplicates++;
            continue;
          }
          existingKeys.add(scopedKey);
          created.push({
            ...inst,
            instanceKey: scopedKey,
            organizationId,
            userId: user.userId,
          });
        }

        const merged = evaluateOverdueFlags([...existing, ...created]);
        await writeInstances(organizationId, merged);

        // Background Jira creation for newly activated obligations (non-blocking)
        if (created.length > 0) {
          const uniqueObligations = [];
          const seenObl = new Set();
          for (const c of created) {
            if (seenObl.has(c.obligationId)) continue;
            seenObl.add(c.obligationId);
            uniqueObligations.push({
              obligationId: c.obligationId,
              complianceName: c.obligationTitle,
              statutoryReference: c.actAndRule || "",
              compliancePeriod: c.reportingPeriod,
              periodicity: c.frequency,
              dueDate: c.dueDate,
              jurisdiction: "India",
              authority: c.regulatoryAuthority || c.department,
              requiredDocuments: c.evidenceRequirement,
              priority: c.priority,
              riskLevel: c.riskClassification,
            });
          }
          callJiraBackground({
            action: "activate_category",
            companyId: organizationId,
            companyName: user.companyName || "GOVENICS Organization",
            category: `Multi-Sector · ${created[0]?.industryCode || "Enterprise"}`,
            assigneeEmail: user.email,
            assigneeUserId: user.userId,
            obligations: uniqueObligations,
          }).catch(() => {});
        }

        await auditLog(user.userId, "WORKFLOW_INSTANCES_GENERATED", {
          organizationId,
          createdCount: created.length,
          skippedDuplicates,
        });

        return successResponse(res, {
          createdCount: created.length,
          skippedDuplicates,
          instances: merged,
          message: `Generated ${created.length} workflow activity item(s) (${skippedDuplicates} duplicate(s) prevented).`,
        });
      }

      return errorResponse(res, 400, "Unsupported action.");
    }

    if (req.method === "PUT") {
      const body = req.body || {};
      const { instanceKey, status, approvalDecision, approvalComment, evidenceItem, exceptionDetails, responsibleUser, dueDate } = body;
      if (!instanceKey) return errorResponse(res, 400, "instanceKey is required.");

      const existing = await readInstances(organizationId);
      const idx = existing.findIndex((it) => it.instanceKey === instanceKey);
      if (idx === -1) return errorResponse(res, 404, "Worklist instance not found for this organization.");

      const current = existing[idx];
      const nowIso = new Date().toISOString();
      const next = { ...current };

      // Dependency gating check: prevent starting/completing if mandatory predecessors are incomplete
      if (status && ["Ready", "To Do", "In Progress", "Submitted", "Approved", "Completed"].includes(status)) {
        const unmet = (current.predecessorKeys || []).filter((pk) => {
          const pred = existing.find((e) => e.instanceKey === pk);
          return pred && !["Completed", "Approved"].includes(pred.status);
        });
        if (unmet.length > 0) {
          return errorResponse(
            res,
            409,
            `Blocked by ${unmet.length} incomplete prerequisite task(s). Complete predecessor activities first.`
          );
        }
      }

      if (status && VALID_STATUSES.includes(status)) {
        next.status = status;
        if (status === "Completed") next.actualCompletion = nowIso;
        if (status === "In Progress" && !next.actualStart) next.actualStart = nowIso;
        next.auditTrail = [
          { action: "STATUS_CHANGED", actor, timestamp: nowIso, details: `${current.status} → ${status}` },
          ...(current.auditTrail || []),
        ].slice(0, 30);
      }

      if (approvalDecision) {
        next.approvalHistory = [
          {
            decision: approvalDecision,
            actor,
            role: user.designation || current.approverRole || "Approver",
            comment: approvalComment || "",
            timestamp: nowIso,
          },
          ...(current.approvalHistory || []),
        ];
        if (approvalDecision === "Approved") next.status = "Approved";
        if (approvalDecision === "Revision Required" || approvalDecision === "Rejected") {
          next.status = "Revision Required";
        }
        next.auditTrail = [
          { action: "APPROVAL_DECISION", actor, timestamp: nowIso, details: `${approvalDecision}: ${approvalComment || ""}` },
          ...(next.auditTrail || []),
        ].slice(0, 30);
      }

      if (evidenceItem?.name) {
        const nextVer = (current.evidenceRefs || []).length + 1;
        next.evidenceRefs = [
          {
            id: `EV-${Date.now()}`,
            name: String(evidenceItem.name).trim(),
            version: nextVer,
            status: "Submitted",
            uploadedAt: nowIso,
          },
          ...(current.evidenceRefs || []),
        ];
        if (next.status === "In Progress" || next.status === "Ready" || next.status === "To Do") {
          next.status = "In Review";
        }
        next.auditTrail = [
          { action: "EVIDENCE_UPLOADED", actor, timestamp: nowIso, details: `${evidenceItem.name} (v${nextVer})` },
          ...(next.auditTrail || []),
        ].slice(0, 30);
      }

      if (exceptionDetails !== undefined) {
        next.exceptionDetails = exceptionDetails;
        next.hasException = Boolean(exceptionDetails && !exceptionDetails.verifiedClosed);
        if (next.hasException) next.isEscalated = true;
        next.auditTrail = [
          {
            action: exceptionDetails?.verifiedClosed ? "EXCEPTION_CLOSED" : "EXCEPTION_RAISED",
            actor,
            timestamp: nowIso,
            details: exceptionDetails?.reason || "Exception updated",
          },
          ...(next.auditTrail || []),
        ].slice(0, 30);
      }

      if (responsibleUser !== undefined) next.responsibleUser = responsibleUser;
      if (dueDate !== undefined) next.dueDate = dueDate;
      next.updatedAt = nowIso;

      existing[idx] = next;

      // Auto-unlock Blocked dependent successors when a predecessor is Completed or Approved
      let unlockedCount = 0;
      if (next.status === "Completed" || next.status === "Approved") {
        for (let i = 0; i < existing.length; i++) {
          const item = existing[i];
          if (item.status !== "Blocked") continue;
          if (!(item.predecessorKeys || []).includes(next.instanceKey)) continue;
          const stillBlocked = (item.predecessorKeys || []).some((pk) => {
            const p = existing.find((e) => e.instanceKey === pk);
            return p && !["Completed", "Approved"].includes(p.status);
          });
          if (!stillBlocked) {
            existing[i] = {
              ...item,
              status: "Ready",
              auditTrail: [
                {
                  action: "DEPENDENCY_UNLOCKED",
                  actor: "Automation Engine",
                  timestamp: nowIso,
                  details: `Unlocked automatically after ${next.activityId} reached ${next.status}`,
                },
                ...(item.auditTrail || []),
              ].slice(0, 30),
            };
            unlockedCount++;
          }
        }
      }

      const finalInstances = evaluateOverdueFlags(existing);
      await writeInstances(organizationId, finalInstances);

      // Push status update to Jira Project GV automatically in background
      callJiraBackground({
        action: "push_worklist_update",
        companyId: organizationId,
        companyName: user.companyName || "GOVENICS Organization",
        category: next.functionName,
        obligationId: next.obligationId,
        complianceName: `${next.obligationTitle} — ${next.activityTitle}`,
        statutoryReference: next.actAndRule || "",
        compliancePeriod: next.reportingPeriod,
        periodicity: next.frequency,
        status:
          next.status === "Completed" || next.status === "Approved"
            ? "Completed"
            : next.status === "In Review" || next.status === "Submitted"
              ? "In Review"
              : next.status === "In Progress"
                ? "In Progress"
                : "To Do",
        dueDate: next.dueDate,
        jiraIssueKey: next.jiraIssueKey || undefined,
        assigneeEmail: user.email,
        assigneeUserId: user.userId,
        actor,
      }).catch(() => {});

      return successResponse(res, {
        instance: next,
        unlockedCount,
        instances: finalInstances,
      });
    }

    return errorResponse(res, 405, "Method Not Allowed");
  } catch (err) {
    console.error("[compliance/workflow-engine] Error:", err);
    return errorResponse(res, 500, `Internal server error: ${err.message}`);
  }
}
