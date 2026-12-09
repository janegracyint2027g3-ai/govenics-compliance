// api/_lib/compliance/periodicityEngine.js
// GOVENICS GRC — Dynamic Statutory Compliance Periodicity & Cycle Generation Engine

export const PERIODICITY_CATEGORIES = [
  "Daily",
  "Weekly",
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Annually",
  "Biennially",
  "Event-Based",
  "One-Time",
  "Renewal-Based",
  "Custom Periodicity",
];

export const DEFAULT_REMINDER_OFFSETS = [30, 15, 7, 3, 0];

export const ESCALATION_TIERS = [
  { tier: 1, label: "Responsible Person", triggerDays: 7 },
  { tier: 2, label: "Compliance Officer", triggerDays: 3 },
  { tier: 3, label: "Department Head", triggerDays: 0 },
  { tier: 4, label: "Compliance Head / Management", triggerDays: -1 },
];

export function normalizePeriodicityType(raw = "") {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "Monthly";
  if (s.includes("daily")) return "Daily";
  if (s.includes("week")) return "Weekly";
  if (s.includes("month") && !s.includes("bi") && !s.includes("half") && !s.includes("6")) return "Monthly";
  if (s.includes("quarter")) return "Quarterly";
  if (s.includes("half") || s.includes("semi") || s.includes("6 month")) return "Half-Yearly";
  if (s.includes("bienn") || s.includes("2 year") || s.includes("two year")) return "Biennially";
  if (s.includes("annual") || s.includes("yearly")) return "Annually";
  if (s.includes("event") || s.includes("ad-hoc") || s.includes("incident")) return "Event-Based";
  if (s.includes("one-time") || s.includes("one time") || s.includes("initial") || s.includes("once")) return "One-Time";
  if (s.includes("renew") || s.includes("expir")) return "Renewal-Based";
  if (s.includes("custom")) return "Custom Periodicity";
  return "Monthly";
}

function toISODate(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return new Date().toISOString().slice(0, 10);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseUTCDate(iso) {
  if (!iso) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  const clean = String(iso).slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  }
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function daysInMonthUTC(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addDaysUTC(date, days) {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function addMonthsClampedUTC(date, months, targetDay) {
  const totalMonths = date.getUTCFullYear() * 12 + date.getUTCMonth() + months;
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths % 12;
  const maxDay = daysInMonthUTC(year, month);
  const day = Math.min(targetDay || date.getUTCDate(), maxDay);
  return new Date(Date.UTC(year, month, day));
}

function diffDaysUTC(a, b) {
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Computes effective cycle status based on current date, due date, and grace period.
 * Preserves terminal states ("Completed", "Not Applicable").
 */
export function evaluateCycleStatus(cycle, referenceDate = new Date()) {
  if (cycle.status === "Completed" || cycle.status === "Not Applicable") {
    return cycle.status;
  }
  const today = parseUTCDate(toISODate(referenceDate));
  const due = parseUTCDate(cycle.dueDate);
  const graceDays = Number(cycle.gracePeriodDays || 0);
  const effectiveDeadline = addDaysUTC(due, graceDays);

  if (today.getTime() > effectiveDeadline.getTime()) {
    return "Overdue";
  }
  if (cycle.status === "In Progress") {
    return "In Progress";
  }
  const daysRemaining = diffDaysUTC(due, today);
  if (daysRemaining >= 0 && daysRemaining <= 7) {
    return "Due Soon";
  }
  return "Upcoming";
}

function formatMonthLabel(year, monthIndex) {
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[monthIndex]} ${year}`;
}

function getIndianQuarterInfo(date, yearMode = "financial") {
  const m = date.getUTCMonth(); // 0..11
  const y = date.getUTCFullYear();
  if (yearMode === "calendar") {
    const q = Math.floor(m / 3) + 1;
    const startMonth = (q - 1) * 3;
    const endMonth = startMonth + 2;
    return {
      key: `CY${y}-Q${q}`,
      label: `Q${q} CY ${y}`,
      periodStart: toISODate(new Date(Date.UTC(y, startMonth, 1))),
      periodEnd: toISODate(new Date(Date.UTC(y, endMonth, daysInMonthUTC(y, endMonth)))),
    };
  }
  // Indian Financial Year (Apr - Mar)
  let fyStart = m >= 3 ? y : y - 1;
  let q = 1;
  let startMonth = 3;
  let startYear = fyStart;
  if (m >= 3 && m <= 5) { q = 1; startMonth = 3; startYear = fyStart; }
  else if (m >= 6 && m <= 8) { q = 2; startMonth = 6; startYear = fyStart; }
  else if (m >= 9 && m <= 11) { q = 3; startMonth = 9; startYear = fyStart; }
  else { q = 4; startMonth = 0; startYear = fyStart + 1; }
  const endMonth = startMonth + 2;
  const fyLabel = `FY ${fyStart}-${String((fyStart + 1) % 100).padStart(2, "0")}`;
  return {
    key: `FY${fyStart}-Q${q}`,
    label: `Q${q} ${fyLabel}`,
    periodStart: toISODate(new Date(Date.UTC(startYear, startMonth, 1))),
    periodEnd: toISODate(new Date(Date.UTC(startYear, endMonth, daysInMonthUTC(startYear, endMonth)))),
  };
}

/**
 * Generates cycle descriptors for a rule according to its periodicity & statutory config.
 * Never duplicates an existing cycleKey.
 */
export function generateCyclesForRule(rule, existingCycles = [], options = {}) {
  const referenceDate = options.referenceDate ? parseUTCDate(toISODate(options.referenceDate)) : parseUTCDate(toISODate(new Date()));
  const lookaheadCount = Number(options.lookaheadCount || 3);
  const periodicity = normalizePeriodicityType(rule.periodicityType);
  const cfg = rule.periodicityConfig || {};
  const gracePeriodDays = Number(rule.gracePeriodDays || 0);

  const existingByKey = new Map();
  for (const c of existingCycles) {
    if (c.ruleId === rule.id) {
      existingByKey.set(c.cycleKey, c);
    }
  }

  const newCycles = [];
  const pushCycleIfMissing = (candidate) => {
    if (existingByKey.has(candidate.cycleKey)) return;
    if (newCycles.some((c) => c.cycleKey === candidate.cycleKey)) return;
    const due = parseUTCDate(candidate.dueDate);
    const graceEndDate = toISODate(addDaysUTC(due, gracePeriodDays));
    const built = {
      id: `CYC-${rule.id}-${candidate.cycleKey}`,
      ruleId: rule.id,
      entityId: rule.entityId || "ENT-PARENT",
      entityName: rule.entityName || "Primary Organization",
      cycleKey: candidate.cycleKey,
      periodLabel: candidate.periodLabel,
      periodStart: candidate.periodStart,
      periodEnd: candidate.periodEnd,
      dueDate: candidate.dueDate,
      gracePeriodDays,
      graceEndDate,
      status: "Upcoming",
      triggerEventName: candidate.triggerEventName || null,
      triggerEventDate: candidate.triggerEventDate || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    built.status = evaluateCycleStatus(built, referenceDate);
    newCycles.push(built);
  };

  // Anchor date
  const anchor = parseUTCDate(rule.dueDate || rule.effectiveDate || toISODate(referenceDate));

  if (periodicity === "One-Time") {
    const dueIso = toISODate(anchor);
    pushCycleIfMissing({
      cycleKey: `ONETIME-${dueIso}`,
      periodLabel: `One-Time (${dueIso})`,
      periodStart: toISODate(parseUTCDate(rule.effectiveDate || dueIso)),
      periodEnd: dueIso,
      dueDate: dueIso,
    });
    return newCycles;
  }

  if (periodicity === "Event-Based") {
    // Event-based compliance ONLY generates a cycle when a triggering event occurs
    if (options.triggerEvent && options.triggerEvent.eventDate) {
      const evDate = parseUTCDate(options.triggerEvent.eventDate);
      const windowDays = Number(options.triggerEvent.statutoryWindowDays ?? cfg.statutoryWindowDays ?? 30);
      const due = addDaysUTC(evDate, windowDays);
      const evIso = toISODate(evDate);
      const safeName = String(options.triggerEvent.eventName || cfg.triggerEvent || "Statutory Event")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .slice(0, 24);
      pushCycleIfMissing({
        cycleKey: `EVT-${evIso}-${safeName}`,
        periodLabel: `${options.triggerEvent.eventName || cfg.triggerEvent || "Event"} (${evIso})`,
        periodStart: evIso,
        periodEnd: toISODate(due),
        dueDate: toISODate(due),
        triggerEventName: options.triggerEvent.eventName || cfg.triggerEvent || "Statutory Event",
        triggerEventDate: evIso,
      });
    }
    return newCycles;
  }

  if (periodicity === "Renewal-Based") {
    const renewalMonths = Number(cfg.renewalIntervalMonths || 12);
    const existingRuleCycles = existingCycles.filter((c) => c.ruleId === rule.id);
    let cursor = anchor;
    if (existingRuleCycles.length > 0) {
      const latest = existingRuleCycles.reduce((acc, c) =>
        parseUTCDate(c.dueDate) > parseUTCDate(acc.dueDate) ? c : acc
      );
      if (latest.status !== "Completed") {
        return newCycles;
      }
      cursor = addMonthsClampedUTC(parseUTCDate(latest.dueDate), renewalMonths, anchor.getUTCDate());
    }
    const dueIso = toISODate(cursor);
    pushCycleIfMissing({
      cycleKey: `RENEW-${dueIso}`,
      periodLabel: `Renewal (${dueIso})`,
      periodStart: toISODate(addMonthsClampedUTC(cursor, -renewalMonths, cursor.getUTCDate())),
      periodEnd: dueIso,
      dueDate: dueIso,
    });
    return newCycles;
  }

  // Recurring periodicities: Daily, Weekly, Monthly, Quarterly, Half-Yearly, Annually, Biennially, Custom
  const existingRuleCycles = existingCycles.filter((c) => c.ruleId === rule.id);
  let cursor = anchor;
  if (existingRuleCycles.length > 0) {
    // Advance from the latest existing cycle's dueDate
    const latest = existingRuleCycles.reduce((acc, c) =>
      parseUTCDate(c.dueDate) > parseUTCDate(acc.dueDate) ? c : acc
    );
    cursor = parseUTCDate(latest.dueDate);
  }

  // If no existing cycles yet, start at anchor; if advancing from latest, step once first
  const startStep = existingRuleCycles.length > 0 ? 1 : 0;
  const targetDay = Number(cfg.statutoryDayOfMonth || anchor.getUTCDate());

  for (let i = startStep; i < startStep + lookaheadCount; i++) {
    let due = cursor;
    let periodLabel = "";
    let cycleKey = "";
    let periodStart = "";
    let periodEnd = "";

    if (periodicity === "Daily") {
      due = addDaysUTC(cursor, i);
      const iso = toISODate(due);
      cycleKey = `D-${iso}`;
      periodLabel = `Daily (${iso})`;
      periodStart = iso;
      periodEnd = iso;
    } else if (periodicity === "Weekly") {
      due = addDaysUTC(cursor, i * 7);
      const iso = toISODate(due);
      const start = addDaysUTC(due, -6);
      cycleKey = `W-${iso}`;
      periodLabel = `Week ending ${iso}`;
      periodStart = toISODate(start);
      periodEnd = iso;
    } else if (periodicity === "Monthly") {
      due = i === 0 ? cursor : addMonthsClampedUTC(cursor, i, targetDay);
      // Reporting month: if due is before the 25th, it typically reports on the previous month unless specified
      const reportingOffset = cfg.reportingMonthOffset ?? (targetDay <= 25 ? -1 : 0);
      const repDate = addMonthsClampedUTC(due, reportingOffset, 1);
      const repY = repDate.getUTCFullYear();
      const repM = repDate.getUTCMonth();
      cycleKey = `M-${repY}-${String(repM + 1).padStart(2, "0")}`;
      periodLabel = formatMonthLabel(repY, repM);
      periodStart = toISODate(new Date(Date.UTC(repY, repM, 1)));
      periodEnd = toISODate(new Date(Date.UTC(repY, repM, daysInMonthUTC(repY, repM))));
    } else if (periodicity === "Quarterly") {
      due = i === 0 ? cursor : addMonthsClampedUTC(cursor, i * 3, targetDay);
      const yearMode = cfg.yearType === "Calendar Year" ? "calendar" : "financial";
      const qRef = addMonthsClampedUTC(due, -1, 1);
      const qInfo = getIndianQuarterInfo(qRef, yearMode);
      cycleKey = qInfo.key;
      periodLabel = qInfo.label;
      periodStart = qInfo.periodStart;
      periodEnd = qInfo.periodEnd;
    } else if (periodicity === "Half-Yearly") {
      due = i === 0 ? cursor : addMonthsClampedUTC(cursor, i * 6, targetDay);
      const y = due.getUTCFullYear();
      const half = due.getUTCMonth() < 6 ? "H1" : "H2";
      cycleKey = `HY-${y}-${half}`;
      periodLabel = `${half} ${y}`;
      periodStart = half === "H1" ? `${y}-01-01` : `${y}-07-01`;
      periodEnd = half === "H1" ? `${y}-06-30` : `${y}-12-31`;
    } else if (periodicity === "Annually") {
      due = i === 0 ? cursor : addMonthsClampedUTC(cursor, i * 12, targetDay);
      const y = due.getUTCFullYear();
      const isFY = cfg.yearType !== "Calendar Year";
      cycleKey = isFY ? `FY-${y - 1}-${y}` : `CY-${y}`;
      periodLabel = isFY ? `FY ${y - 1}-${String(y % 100).padStart(2, "0")}` : `CY ${y}`;
      periodStart = isFY ? `${y - 1}-04-01` : `${y}-01-01`;
      periodEnd = isFY ? `${y}-03-31` : `${y}-12-31`;
    } else if (periodicity === "Biennially") {
      due = i === 0 ? cursor : addMonthsClampedUTC(cursor, i * 24, targetDay);
      const y = due.getUTCFullYear();
      cycleKey = `BI-${y}`;
      periodLabel = `Biennial ${y - 1}-${y}`;
      periodStart = `${y - 2}-04-01`;
      periodEnd = `${y}-03-31`;
    } else {
      // Custom Periodicity
      const interval = Math.max(1, Number(cfg.customInterval || 30));
      const unit = String(cfg.customUnit || "days").toLowerCase();
      if (i === 0) {
        due = cursor;
      } else if (unit.startsWith("month")) {
        due = addMonthsClampedUTC(cursor, i * interval, targetDay);
      } else if (unit.startsWith("week")) {
        due = addDaysUTC(cursor, i * interval * 7);
      } else if (unit.startsWith("year")) {
        due = addMonthsClampedUTC(cursor, i * interval * 12, targetDay);
      } else {
        due = addDaysUTC(cursor, i * interval);
      }
      const iso = toISODate(due);
      cycleKey = `CUST-${iso}`;
      periodLabel = `Custom (${iso})`;
      periodStart = toISODate(addDaysUTC(due, -interval));
      periodEnd = iso;
    }

    pushCycleIfMissing({
      cycleKey,
      periodLabel,
      periodStart,
      periodEnd,
      dueDate: toISODate(due),
    });
  }

  return newCycles;
}

/**
 * Generates deduplicated reminders & 4-tier escalations for active cycles.
 */
export function evaluateRemindersAndEscalations(
  rules,
  cycles,
  existingReminders = [],
  existingEscalations = [],
  referenceDate = new Date()
) {
  const today = parseUTCDate(toISODate(referenceDate));
  const ruleMap = new Map(rules.map((r) => [r.id, r]));

  const reminderKeys = new Set(
    existingReminders.map((r) => `${r.cycleId}::${r.offsetDays}::${r.recipientRole}`)
  );
  const escalationKeys = new Set(
    existingEscalations.map((e) => `${e.cycleId}::${e.tier}`)
  );

  const newReminders = [];
  const newEscalations = [];

  for (const cycle of cycles) {
    if (cycle.status === "Completed" || cycle.status === "Not Applicable") continue;
    const rule = ruleMap.get(cycle.ruleId);
    if (!rule) continue;

    const due = parseUTCDate(cycle.dueDate);
    const daysUntilDue = diffDaysUTC(due, today);
    const offsets = rule.reminderConfig?.offsets || DEFAULT_REMINDER_OFFSETS;

    for (const offset of offsets) {
      if (daysUntilDue <= offset) {
        const tierObj =
          ESCALATION_TIERS.find((t) => offset >= t.triggerDays) ||
          ESCALATION_TIERS[ESCALATION_TIERS.length - 1];
        const recipientRole = tierObj.label;
        const recipientName =
          tierObj.tier === 1
            ? rule.responsiblePerson || "Responsible Person"
            : tierObj.tier === 2
            ? rule.reviewerApprover || "Compliance Officer"
            : tierObj.label;

        const key = `${cycle.id}::${offset}::${recipientRole}`;
        if (!reminderKeys.has(key)) {
          reminderKeys.add(key);
          newReminders.push({
            id: `REM-${cycle.id}-${offset}-${tierObj.tier}`,
            cycleId: cycle.id,
            ruleId: rule.id,
            entityId: cycle.entityId,
            complianceName: rule.complianceName,
            periodLabel: cycle.periodLabel,
            offsetDays: offset,
            scheduledFor: toISODate(addDaysUTC(due, -offset)),
            recipientRole,
            recipientName,
            status: "Pending",
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    // Overdue / due-soon escalation
    if (cycle.status === "Overdue") {
      for (const t of ESCALATION_TIERS) {
        const eKey = `${cycle.id}::${t.tier}`;
        if (!escalationKeys.has(eKey)) {
          escalationKeys.add(eKey);
          newEscalations.push({
            id: `ESC-${cycle.id}-T${t.tier}`,
            cycleId: cycle.id,
            ruleId: rule.id,
            entityId: cycle.entityId,
            complianceName: rule.complianceName,
            periodLabel: cycle.periodLabel,
            dueDate: cycle.dueDate,
            tier: t.tier,
            tierLabel: t.label,
            escalatedTo:
              t.tier === 1
                ? rule.responsiblePerson || "Assigned Owner"
                : t.tier === 2
                ? rule.reviewerApprover || "Compliance Officer"
                : t.label,
            reason: `Cycle "${cycle.periodLabel}" is overdue (due ${cycle.dueDate})`,
            status: "Open",
            escalatedAt: new Date().toISOString(),
          });
        }
      }
    }
  }

  return { newReminders, newEscalations };
}

/**
 * Computes Periodicity Overview cards, charts, and multi-entity summaries from live rules & cycles.
 */
export function buildPeriodicityAnalytics(rules, cycles, entities = [], referenceDate = new Date()) {
  const refreshedCycles = cycles.map((c) => ({
    ...c,
    status: evaluateCycleStatus(c, referenceDate),
  }));

  const ruleMap = new Map(rules.map((r) => [r.id, r]));

  const summaryCategories = [
    "Daily",
    "Weekly",
    "Monthly",
    "Quarterly",
    "Half-Yearly",
    "Annually",
    "Event-Based",
    "One-Time",
  ];

  const cards = summaryCategories.map((cat) => {
    const catRules = rules.filter((r) => normalizePeriodicityType(r.periodicityType) === cat);
    const catRuleIds = new Set(catRules.map((r) => r.id));
    const catCycles = refreshedCycles.filter((c) => catRuleIds.has(c.ruleId));
    const total = catCycles.length;
    const completed = catCycles.filter((c) => c.status === "Completed").length;
    const overdue = catCycles.filter((c) => c.status === "Overdue").length;
    const upcoming = catCycles.filter(
      (c) => c.status === "Upcoming" || c.status === "Due Soon" || c.status === "In Progress"
    ).length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {
      periodicity: cat,
      ruleCount: catRules.length,
      total,
      completed,
      upcoming,
      overdue,
      completionPct,
    };
  });

  // Distribution across all 11 categories
  const distribution = PERIODICITY_CATEGORIES.map((cat) => {
    const count = rules.filter((r) => normalizePeriodicityType(r.periodicityType) === cat).length;
    const catRuleIds = new Set(
      rules.filter((r) => normalizePeriodicityType(r.periodicityType) === cat).map((r) => r.id)
    );
    const catCycles = refreshedCycles.filter((c) => catRuleIds.has(c.ruleId));
    const completed = catCycles.filter((c) => c.status === "Completed").length;
    const overdue = catCycles.filter((c) => c.status === "Overdue").length;
    return {
      name: cat,
      rules: count,
      cycles: catCycles.length,
      completed,
      overdue,
      completionRate: catCycles.length > 0 ? Math.round((completed / catCycles.length) * 100) : 0,
    };
  }).filter((d) => d.rules > 0 || d.cycles > 0);

  // Monthly & Quarterly trends grouped by cycle periodLabel / month
  const monthBuckets = new Map();
  for (const c of refreshedCycles) {
    const key = String(c.dueDate || "").slice(0, 7);
    if (!key) continue;
    if (!monthBuckets.has(key)) {
      monthBuckets.set(key, { month: key, total: 0, completed: 0, overdue: 0, upcoming: 0 });
    }
    const b = monthBuckets.get(key);
    b.total += 1;
    if (c.status === "Completed") b.completed += 1;
    else if (c.status === "Overdue") b.overdue += 1;
    else b.upcoming += 1;
  }
  const trends = Array.from(monthBuckets.values()).sort((a, b) => a.month.localeCompare(b.month));

  // Multi-entity breakdown
  const entitySummaries = entities.map((ent) => {
    const entRules = rules.filter((r) => r.entityId === ent.id);
    const entRuleIds = new Set(entRules.map((r) => r.id));
    const entCycles = refreshedCycles.filter((c) => entRuleIds.has(c.ruleId));
    const completed = entCycles.filter((c) => c.status === "Completed").length;
    const overdue = entCycles.filter((c) => c.status === "Overdue").length;
    const upcoming = entCycles.filter(
      (c) => c.status === "Upcoming" || c.status === "Due Soon" || c.status === "In Progress"
    ).length;
    return {
      ...ent,
      ruleCount: entRules.length,
      totalCycles: entCycles.length,
      completed,
      overdue,
      upcoming,
      completionPct: entCycles.length > 0 ? Math.round((completed / entCycles.length) * 100) : 0,
    };
  });

  // Enrich cycles with rule metadata for calendar & register
  const enrichedCycles = refreshedCycles.map((c) => {
    const r = ruleMap.get(c.ruleId) || {};
    return {
      ...c,
      complianceName: r.complianceName || "Compliance Obligation",
      complianceCategory: r.complianceCategory || "General",
      industry: r.industry || "",
      jurisdictionCountry: r.jurisdictionCountry || "India",
      jurisdictionState: r.jurisdictionState || "",
      businessUnit: r.businessUnit || "",
      periodicityType: r.periodicityType || "Monthly",
      responsiblePerson: r.responsiblePerson || "",
      reviewerApprover: r.reviewerApprover || "",
      evidenceRequirements: r.evidenceRequirements || "",
    };
  });

  return {
    cards,
    distribution,
    trends,
    entitySummaries,
    enrichedCycles,
  };
}
