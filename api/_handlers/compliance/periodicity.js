// api/_handlers/compliance/periodicity.js
// GET & POST /api/compliance/periodicity — Compliance Periodicity Management API

import crypto from "crypto";
import { getAuthenticatedUser, auditLog } from "../../_lib/auth.js";
import { redis, KEYS } from "../../_lib/redis.js";
import { setCorsHeaders, handleOptions, successResponse, errorResponse } from "../../_lib/cors.js";
import { getSupabaseAdmin } from "../../_lib/supabase.js";
import { runPeriodicityRuleWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
import {
  PERIODICITY_CATEGORIES,
  DEFAULT_REMINDER_OFFSETS,
  normalizePeriodicityType,
  evaluateCycleStatus,
  generateCyclesForRule,
  evaluateRemindersAndEscalations,
  buildPeriodicityAnalytics,
} from "../../_lib/compliance/periodicityEngine.js";

const PERIODICITY_STORE_KEY = (companyId) => `govenics:periodicity:${companyId}`;

async function loadStore(companyId) {
  const raw = await redis.get(PERIODICITY_STORE_KEY(companyId));
  if (raw) {
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  }
  return null;
}

async function saveStore(companyId, store) {
  await redis.set(PERIODICITY_STORE_KEY(companyId), JSON.stringify(store));
}

function defaultDueDateForFrequency(freq) {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const norm = normalizePeriodicityType(freq);
  if (norm === "Daily") return now.toISOString().slice(0, 10);
  if (norm === "Weekly") {
    const d = new Date(Date.UTC(y, m, now.getUTCDate() + 5));
    return d.toISOString().slice(0, 10);
  }
  if (norm === "Monthly") {
    const d = new Date(Date.UTC(y, m, 20));
    return d.toISOString().slice(0, 10);
  }
  if (norm === "Quarterly") {
    const qEndMonth = Math.floor(m / 3) * 3 + 2;
    return new Date(Date.UTC(y, qEndMonth + 1, 15)).toISOString().slice(0, 10);
  }
  if (norm === "Half-Yearly") {
    const hMonth = m < 6 ? 6 : 11;
    return new Date(Date.UTC(y, hMonth, 30)).toISOString().slice(0, 10);
  }
  if (norm === "Annually" || norm === "Biennially") {
    return `${y}-09-30`;
  }
  return new Date(Date.UTC(y, m + 1, 15)).toISOString().slice(0, 10);
}

async function initializeStoreFromCompany(companyId, user) {
  const [companyRaw, chkRaw] = await Promise.all([
    redis.get(KEYS.company(companyId)),
    redis.get(KEYS.checklist(companyId)),
  ]);
  const company = companyRaw ? (typeof companyRaw === "string" ? JSON.parse(companyRaw) : companyRaw) : null;
  const checklist = chkRaw ? (typeof chkRaw === "string" ? JSON.parse(chkRaw) : chkRaw) : null;

  const parentEntity = {
    id: `ENT-${companyId}-PARENT`,
    entityCode: "PARENT-HQ",
    entityName: company?.companyName || user.companyName || "Primary Organization",
    entityType: "Parent Organization",
    parentEntityId: null,
    industry: company?.industrySector || user.industry || "General Industry",
    subIndustry: company?.subIndustry || "",
    jurisdictionCountry: company?.country || "India",
    jurisdictionState: company?.state || "",
    responsiblePerson: user.fullName || "Compliance Lead",
    createdAt: new Date().toISOString(),
  };

  const rules = [];
  const cycles = [];
  const history = [];

  // Populate initial periodicity rules from existing ICP checklist obligations if present
  if (checklist?.items?.length) {
    for (const item of checklist.items) {
      const pType = normalizePeriodicityType(item.frequency || "Monthly");
      const dueDate = item.internalDeadline || defaultDueDateForFrequency(pType);
      const rule = {
        id: `PRULE-${item.ruleId || crypto.randomUUID().slice(0, 8)}`,
        ruleKey: item.ruleId || crypto.randomUUID().slice(0, 8),
        entityId: parentEntity.id,
        entityName: parentEntity.entityName,
        businessUnit: "Corporate & Operations",
        complianceName: item.title,
        complianceCategory: item.category || "Corporate & Business Compliance",
        industry: parentEntity.industry,
        jurisdictionCountry: parentEntity.jurisdictionCountry,
        jurisdictionState: parentEntity.jurisdictionState,
        description: item.description || item.legislation || "",
        periodicityType: pType,
        effectiveDate: new Date().toISOString().slice(0, 10),
        dueDate,
        statutoryDeadlineLabel: item.deadline || dueDate,
        gracePeriodDays: 0,
        responsiblePerson: user.fullName || "Compliance Officer",
        reviewerApprover: user.designation || "Compliance Head",
        evidenceRequirements: item.documentation || "",
        periodicityConfig: {
          yearType: "Financial Year",
          statutoryDayOfMonth: new Date(dueDate).getUTCDate() || 20,
        },
        reminderConfig: {
          offsets: DEFAULT_REMINDER_OFFSETS,
          escalations: ["Responsible Person", "Compliance Officer", "Department Head", "Compliance Head / Management"],
        },
        status: "Active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      rules.push(rule);
      const generated = generateCyclesForRule(rule, cycles, { lookaheadCount: pType === "One-Time" ? 1 : 2 });
      for (const c of generated) {
        if (item.status === "Completed" && generated.indexOf(c) === 0) {
          c.status = "Completed";
          c.completedAt = item.updatedAt || new Date().toISOString();
          c.completedBy = user.fullName || "User";
        }
        cycles.push(c);
      }
    }
  }

  const { newReminders, newEscalations } = evaluateRemindersAndEscalations(rules, cycles, [], []);

  const store = {
    entities: [parentEntity],
    rules,
    cycles,
    reminders: newReminders,
    escalations: newEscalations,
    history,
    updatedAt: new Date().toISOString(),
  };

  await saveStore(companyId, store);
  return store;
}

async function syncRuleToSupabase(companyId, rule) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) return;
    await sb.from("compliance_periodicity_rules").upsert(
      {
        company_id: companyId,
        rule_key: rule.ruleKey || rule.id,
        entity_name: rule.entityName,
        business_unit: rule.businessUnit || null,
        compliance_name: rule.complianceName,
        compliance_category: rule.complianceCategory,
        industry: rule.industry || null,
        jurisdiction_country: rule.jurisdictionCountry || "India",
        jurisdiction_state: rule.jurisdictionState || null,
        description: rule.description || null,
        periodicity_type: rule.periodicityType,
        effective_date: rule.effectiveDate || new Date().toISOString().slice(0, 10),
        due_date: rule.dueDate || null,
        statutory_deadline_label: rule.statutoryDeadlineLabel || null,
        grace_period_days: Number(rule.gracePeriodDays || 0),
        responsible_person: rule.responsiblePerson || null,
        reviewer_approver: rule.reviewerApprover || null,
        evidence_requirements: rule.evidenceRequirements || null,
        periodicity_config: rule.periodicityConfig || {},
        reminder_config: rule.reminderConfig || {},
        status: rule.status || "Active",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "company_id,rule_key" }
    );
  } catch {
    // Non-blocking best-effort Supabase sync
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res, req.headers.origin);
  if (handleOptions(req, res)) return;

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return errorResponse(res, 401, "Not authenticated.");
    const companyId = user.companyId || user.userId;

    let store = await loadStore(companyId);
    if (!store) {
      store = await initializeStoreFromCompany(companyId, user);
    }

    if (req.method === "GET") {
      const entityFilter = req.query?.entityId || "";
      const refreshedCycles = (store.cycles || []).map((c) => ({
        ...c,
        status: evaluateCycleStatus(c),
      }));

      // Evaluate any new reminders/escalations dynamically
      const { newReminders, newEscalations } = evaluateRemindersAndEscalations(
        store.rules || [],
        refreshedCycles,
        store.reminders || [],
        store.escalations || []
      );

      if (newReminders.length > 0 || newEscalations.length > 0) {
        store.reminders = [...(store.reminders || []), ...newReminders];
        store.escalations = [...(store.escalations || []), ...newEscalations];
        store.cycles = refreshedCycles;
        await saveStore(companyId, store);
      }

      const rules = entityFilter
        ? (store.rules || []).filter((r) => r.entityId === entityFilter)
        : store.rules || [];
      const ruleIdSet = new Set(rules.map((r) => r.id));
      const cycles = refreshedCycles.filter((c) => ruleIdSet.has(c.ruleId));

      const analytics = buildPeriodicityAnalytics(rules, cycles, store.entities || []);

      return successResponse(res, {
        categories: PERIODICITY_CATEGORIES,
        entities: store.entities || [],
        rules,
        cycles: analytics.enrichedCycles,
        reminders: (store.reminders || []).filter((r) => !entityFilter || r.entityId === entityFilter),
        escalations: (store.escalations || []).filter((e) => !entityFilter || e.entityId === entityFilter),
        history: (store.history || []).slice(0, 100),
        analytics: {
          cards: analytics.cards,
          distribution: analytics.distribution,
          trends: analytics.trends,
          entitySummaries: analytics.entitySummaries,
        },
      });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const { action } = body;

      if (action === "create_entity") {
        const entity = {
          id: `ENT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          entityCode: body.entityCode || `SUB-${(store.entities?.length || 1) + 1}`,
          entityName: String(body.entityName || "").trim(),
          entityType: body.entityType || "Subsidiary",
          parentEntityId: body.parentEntityId || store.entities?.[0]?.id || null,
          industry: body.industry || "General Industry",
          subIndustry: body.subIndustry || "",
          jurisdictionCountry: body.jurisdictionCountry || "India",
          jurisdictionState: body.jurisdictionState || "",
          responsiblePerson: body.responsiblePerson || user.fullName || "Compliance Lead",
          createdAt: new Date().toISOString(),
        };
        if (!entity.entityName) return errorResponse(res, 400, "Entity name is required.");
        store.entities = [...(store.entities || []), entity];
        store.history = [
          {
            id: `HIST-${crypto.randomUUID().slice(0, 8)}`,
            action: "Entity Created",
            actor: user.fullName || user.email,
            notes: `Added ${entity.entityType}: ${entity.entityName} (${entity.industry}, ${entity.jurisdictionState || entity.jurisdictionCountry})`,
            createdAt: new Date().toISOString(),
          },
          ...(store.history || []),
        ];
        await saveStore(companyId, store);
        return successResponse(res, { entity, entities: store.entities });
      }

      if (action === "create_rule" || action === "update_rule") {
        const isUpdate = action === "update_rule" && body.id;
        const pType = normalizePeriodicityType(body.periodicityType || "Monthly");
        const entity =
          (store.entities || []).find((e) => e.id === body.entityId) ||
          store.entities?.[0] ||
          { id: "ENT-PARENT", entityName: "Primary Organization" };

        const dueDate = body.dueDate || defaultDueDateForFrequency(pType);
        const ruleObj = {
          id: isUpdate ? body.id : `PRULE-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          ruleKey: body.ruleKey || (isUpdate ? body.id : crypto.randomUUID().slice(0, 8)),
          entityId: entity.id,
          entityName: entity.entityName,
          businessUnit: body.businessUnit || "Corporate & Operations",
          complianceName: String(body.complianceName || "").trim(),
          complianceCategory: body.complianceCategory || "Corporate & Business Compliance",
          industry: body.industry || entity.industry || "General Industry",
          jurisdictionCountry: body.jurisdictionCountry || entity.jurisdictionCountry || "India",
          jurisdictionState: body.jurisdictionState || entity.jurisdictionState || "",
          description: body.description || "",
          periodicityType: pType,
          effectiveDate: body.effectiveDate || new Date().toISOString().slice(0, 10),
          dueDate,
          statutoryDeadlineLabel: body.statutoryDeadlineLabel || dueDate,
          gracePeriodDays: Number(body.gracePeriodDays || 0),
          responsiblePerson: body.responsiblePerson || entity.responsiblePerson || user.fullName || "",
          reviewerApprover: body.reviewerApprover || "Compliance Officer",
          evidenceRequirements: body.evidenceRequirements || "",
          periodicityConfig: body.periodicityConfig || {},
          reminderConfig: body.reminderConfig || {
            offsets: DEFAULT_REMINDER_OFFSETS,
            escalations: ["Responsible Person", "Compliance Officer", "Department Head", "Compliance Head / Management"],
          },
          status: body.status || "Active",
          createdAt: isUpdate ? body.createdAt || new Date().toISOString() : new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        if (!ruleObj.complianceName) {
          return errorResponse(res, 400, "Compliance Name is required.");
        }

        if (isUpdate) {
          store.rules = (store.rules || []).map((r) => (r.id === ruleObj.id ? ruleObj : r));
        } else {
          store.rules = [ruleObj, ...(store.rules || [])];
        }

        const newCycles = generateCyclesForRule(ruleObj, store.cycles || [], {
          lookaheadCount: pType === "One-Time" ? 1 : 3,
          triggerEvent: body.triggerEvent || null,
        });
        store.cycles = [...(store.cycles || []), ...newCycles];

        const { newReminders, newEscalations } = evaluateRemindersAndEscalations(
          store.rules,
          store.cycles,
          store.reminders || [],
          store.escalations || []
        );
        store.reminders = [...(store.reminders || []), ...newReminders];
        store.escalations = [...(store.escalations || []), ...newEscalations];

        store.history = [
          {
            id: `HIST-${crypto.randomUUID().slice(0, 8)}`,
            ruleId: ruleObj.id,
            action: isUpdate ? "Periodicity Rule Updated" : "Periodicity Rule Created",
            actor: user.fullName || user.email,
            notes: `${ruleObj.complianceName} (${ruleObj.periodicityType}) for ${ruleObj.entityName}`,
            createdAt: new Date().toISOString(),
          },
          ...(store.history || []),
        ];

        const agentRuleIntelligence = await runPeriodicityRuleWorkflow(ruleObj, {
          companyId,
          userId: user.userId,
        }).catch(() => null);
        if (agentRuleIntelligence) {
          ruleObj.agentIntelligence = agentRuleIntelligence;
        }

        await saveStore(companyId, store);
        await syncRuleToSupabase(companyId, ruleObj);
        await auditLog({
          action: isUpdate ? "PERIODICITY_RULE_UPDATED" : "PERIODICITY_RULE_CREATED",
          userId: user.userId,
          companyId,
          details: { ruleId: ruleObj.id, periodicityType: pType },
        });

        return successResponse(res, { rule: ruleObj, generatedCycles: newCycles, agentRuleIntelligence });
      }

      if (action === "trigger_event") {
        const rule = (store.rules || []).find((r) => r.id === body.ruleId);
        if (!rule) return errorResponse(res, 404, "Compliance rule not found.");
        const eventDate = body.eventDate || new Date().toISOString().slice(0, 10);
        const eventName = body.eventName || rule.periodicityConfig?.triggerEvent || "Statutory Event";
        const newCycles = generateCyclesForRule(rule, store.cycles || [], {
          triggerEvent: {
            eventDate,
            eventName,
            statutoryWindowDays: Number(body.statutoryWindowDays ?? rule.periodicityConfig?.statutoryWindowDays ?? 30),
          },
        });
        store.cycles = [...(store.cycles || []), ...newCycles];
        store.history = [
          {
            id: `HIST-${crypto.randomUUID().slice(0, 8)}`,
            ruleId: rule.id,
            cycleId: newCycles[0]?.id || null,
            action: "Event-Based Cycle Triggered",
            actor: user.fullName || user.email,
            notes: `Event "${eventName}" on ${eventDate} generated ${newCycles.length} statutory cycle(s).`,
            createdAt: new Date().toISOString(),
          },
          ...(store.history || []),
        ];
        await saveStore(companyId, store);
        return successResponse(res, { generatedCycles: newCycles });
      }

      if (action === "update_cycle_status") {
        const { cycleId, status, evidenceNotes } = body;
        const cycleIdx = (store.cycles || []).findIndex((c) => c.id === cycleId);
        if (cycleIdx === -1) return errorResponse(res, 404, "Compliance cycle not found.");

        const prev = store.cycles[cycleIdx];
        const updatedCycle = {
          ...prev,
          status,
          evidenceNotes: evidenceNotes ?? prev.evidenceNotes,
          completedAt: status === "Completed" ? new Date().toISOString() : prev.completedAt,
          completedBy: status === "Completed" ? user.fullName || user.email : prev.completedBy,
          updatedAt: new Date().toISOString(),
        };
        store.cycles[cycleIdx] = updatedCycle;

        // If completed on a recurring periodicity, automatically generate the next statutory cycle
        let nextCycles = [];
        const rule = (store.rules || []).find((r) => r.id === updatedCycle.ruleId);
        if (status === "Completed" && rule && rule.periodicityType !== "One-Time" && rule.periodicityType !== "Event-Based") {
          nextCycles = generateCyclesForRule(rule, store.cycles, { lookaheadCount: 1 });
          store.cycles = [...store.cycles, ...nextCycles];
        }

        store.history = [
          {
            id: `HIST-${crypto.randomUUID().slice(0, 8)}`,
            ruleId: updatedCycle.ruleId,
            cycleId: updatedCycle.id,
            action: "Cycle Status Updated",
            previousStatus: prev.status,
            newStatus: status,
            actor: user.fullName || user.email,
            notes: `${rule?.complianceName || "Cycle"} (${updatedCycle.periodLabel}) → ${status}${nextCycles.length ? ` · Auto-generated next cycle (${nextCycles[0].periodLabel})` : ""}`,
            createdAt: new Date().toISOString(),
          },
          ...(store.history || []),
        ];

        await saveStore(companyId, store);
        return successResponse(res, { cycle: updatedCycle, nextCycles });
      }

      if (action === "generate_cycles") {
        let totalGenerated = 0;
        for (const rule of store.rules || []) {
          if (rule.periodicityType === "Event-Based" || rule.periodicityType === "One-Time") continue;
          const gen = generateCyclesForRule(rule, store.cycles || [], { lookaheadCount: 2 });
          if (gen.length > 0) {
            store.cycles = [...(store.cycles || []), ...gen];
            totalGenerated += gen.length;
          }
        }
        const { newReminders, newEscalations } = evaluateRemindersAndEscalations(
          store.rules || [],
          store.cycles || [],
          store.reminders || [],
          store.escalations || []
        );
        store.reminders = [...(store.reminders || []), ...newReminders];
        store.escalations = [...(store.escalations || []), ...newEscalations];
        await saveStore(companyId, store);
        return successResponse(res, {
          generatedCount: totalGenerated,
          newRemindersCount: newReminders.length,
          newEscalationsCount: newEscalations.length,
        });
      }

      if (action === "delete_rule") {
        const { ruleId } = body;
        store.rules = (store.rules || []).filter((r) => r.id !== ruleId);
        store.cycles = (store.cycles || []).filter((c) => c.ruleId !== ruleId);
        await saveStore(companyId, store);
        return successResponse(res, { deleted: ruleId });
      }

      return errorResponse(res, 400, "Unknown periodicity action.");
    }

    return errorResponse(res, 405, "Method not allowed.");
  } catch (err) {
    return errorResponse(res, 500, err.message || "Internal server error.");
  }
}
