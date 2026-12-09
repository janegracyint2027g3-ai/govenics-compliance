// test/periodicity_engine_test.mjs
import assert from "node:assert/strict";
import {
  PERIODICITY_CATEGORIES,
  generateCyclesForRule,
  evaluateCycleStatus,
  evaluateRemindersAndEscalations,
  buildPeriodicityAnalytics,
} from "../api/_lib/compliance/periodicityEngine.js";

console.log("Running GOVENICS Compliance Periodicity Engine Tests...");

// 0. All 11 periodicity categories supported
assert.equal(PERIODICITY_CATEGORIES.length, 11, "Must support all 11 periodicity categories");

// 1. Monthly compliance generates correct subsequent cycles & prevents duplicates
const monthlyRule = {
  id: "RULE-GST-3B",
  entityId: "ENT-SUB-1",
  entityName: "ABC Chemicals Ltd",
  complianceName: "GSTR-3B Monthly Return",
  complianceCategory: "Tax & Financial Compliance",
  periodicityType: "Monthly",
  effectiveDate: "2026-01-01",
  dueDate: "2026-02-20",
  gracePeriodDays: 0,
  responsiblePerson: "CFO",
  reviewerApprover: "FCO",
  periodicityConfig: { statutoryDayOfMonth: 20, reportingMonthOffset: -1 },
  reminderConfig: { offsets: [30, 15, 7, 3, 0] },
};
const mCycles = generateCyclesForRule(monthlyRule, [], {
  lookaheadCount: 3,
  referenceDate: "2026-02-01",
});
assert.equal(mCycles.length, 3, "Monthly lookahead=3 should generate 3 cycles");
assert.equal(mCycles[0].dueDate, "2026-02-20");
assert.equal(mCycles[1].dueDate, "2026-03-20");
assert.equal(mCycles[2].dueDate, "2026-04-20");
// Duplicate prevention
const mCyclesDup = generateCyclesForRule(monthlyRule, mCycles, { lookaheadCount: 2 });
assert.equal(mCyclesDup[0].dueDate, "2026-05-20", "Advancing should not duplicate existing months");

// 2. Quarterly compliance tracks each quarter independently (Indian FY)
const quarterlyRule = {
  id: "RULE-TDS-Q",
  entityId: "ENT-SUB-1",
  entityName: "ABC Chemicals Ltd",
  complianceName: "TDS Quarterly Return (26Q)",
  periodicityType: "Quarterly",
  dueDate: "2026-07-31",
  periodicityConfig: { yearType: "Financial Year", statutoryDayOfMonth: 31 },
};
const qCycles = generateCyclesForRule(quarterlyRule, [], {
  lookaheadCount: 4,
  referenceDate: "2026-04-15",
});
assert.equal(qCycles.length, 4);
assert.notEqual(qCycles[0].cycleKey, qCycles[1].cycleKey);
assert.ok(qCycles[0].periodLabel.startsWith("Q1"), `Expected Q1 label, got ${qCycles[0].periodLabel}`);

// 3. Annual compliance follows configured Financial Year or Calendar Year
const annualFYRule = {
  id: "RULE-AOC4",
  entityId: "ENT-SUB-1",
  complianceName: "MCA AOC-4 Annual Filing",
  periodicityType: "Annually",
  dueDate: "2026-10-30",
  periodicityConfig: { yearType: "Financial Year" },
};
const aCyclesFY = generateCyclesForRule(annualFYRule, [], { lookaheadCount: 2, referenceDate: "2026-06-01" });
assert.equal(aCyclesFY.length, 2);
assert.ok(aCyclesFY[0].periodLabel.startsWith("FY "), `Expected FY label, got ${aCyclesFY[0].periodLabel}`);

const annualCYRule = { ...annualFYRule, id: "RULE-CY", periodicityConfig: { yearType: "Calendar Year" } };
const aCyclesCY = generateCyclesForRule(annualCYRule, [], { lookaheadCount: 1, referenceDate: "2026-06-01" });
assert.ok(aCyclesCY[0].periodLabel.startsWith("CY "), `Expected CY label, got ${aCyclesCY[0].periodLabel}`);

// 4. Event-Based compliance ONLY generates when triggering event occurs
const eventRule = {
  id: "RULE-DIR12",
  entityId: "ENT-SUB-2",
  complianceName: "DIR-12 Director Change",
  periodicityType: "Event-Based",
  periodicityConfig: { triggerEvent: "Director Appointment", statutoryWindowDays: 30 },
};
const evNone = generateCyclesForRule(eventRule, []);
assert.equal(evNone.length, 0, "Event-based rule must NOT generate cycles without an event");

const evTriggered = generateCyclesForRule(eventRule, [], {
  triggerEvent: { eventName: "Director Appointment", eventDate: "2026-05-01", statutoryWindowDays: 30 },
});
assert.equal(evTriggered.length, 1);
assert.equal(evTriggered[0].dueDate, "2026-05-31");

// 5. One-Time compliance does NOT generate recurring cycles
const oneTimeRule = {
  id: "RULE-FACTORY-LIC",
  entityId: "ENT-SUB-1",
  complianceName: "Initial Factory Plan Approval",
  periodicityType: "One-Time",
  dueDate: "2026-08-15",
};
const ot1 = generateCyclesForRule(oneTimeRule, [], { lookaheadCount: 3 });
assert.equal(ot1.length, 1, "One-time compliance must generate exactly 1 cycle");
const ot2 = generateCyclesForRule(oneTimeRule, ot1, { lookaheadCount: 3 });
assert.equal(ot2.length, 0, "One-time compliance must NEVER generate recurring cycles");

// 6. Multi-entity & 7. Overdue detection & 8. History retention
const entities = [
  { id: "ENT-SUB-1", entityName: "ABC Chemicals Ltd", entityType: "Subsidiary", industry: "Chemicals" },
  { id: "ENT-SUB-2", entityName: "ABC Tech Services", entityType: "Subsidiary", industry: "IT Services" },
];
const completedCycle = { ...mCycles[0], status: "Completed", completedAt: "2026-02-18T10:00:00Z" };
const overdueCycle = { ...mCycles[1], status: "Upcoming" }; // due 2026-03-20
assert.equal(evaluateCycleStatus(overdueCycle, "2026-03-25"), "Overdue", "Past dueDate must evaluate as Overdue");
assert.equal(evaluateCycleStatus(completedCycle, "2026-03-25"), "Completed", "Completed status must be retained");

// 9. Notifications (reminders & escalations) are NEVER duplicated
const allRules = [monthlyRule, eventRule];
const allCycles = [overdueCycle, ...evTriggered];
const firstEval = evaluateRemindersAndEscalations(allRules, allCycles, [], [], "2026-03-25");
assert.ok(firstEval.newReminders.length > 0, "Should queue reminders");
assert.equal(firstEval.newEscalations.length, 4, "Overdue cycle should create 4 escalation tiers");

const secondEval = evaluateRemindersAndEscalations(
  allRules,
  allCycles,
  firstEval.newReminders,
  firstEval.newEscalations,
  "2026-03-25"
);
assert.equal(secondEval.newReminders.length, 0, "Reminders must NEVER be duplicated");
assert.equal(secondEval.newEscalations.length, 0, "Escalations must NEVER be duplicated");

// 10. Dashboard analytics reflect actual cycle records per entity
const analytics = buildPeriodicityAnalytics(
  [monthlyRule, eventRule],
  [completedCycle, overdueCycle, ...evTriggered],
  entities,
  "2026-03-25"
);
const sub1 = analytics.entitySummaries.find((e) => e.id === "ENT-SUB-1");
const sub2 = analytics.entitySummaries.find((e) => e.id === "ENT-SUB-2");
assert.equal(sub1.completed, 1);
assert.equal(sub1.overdue, 1);
assert.equal(sub1.completionPct, 50);
assert.equal(sub2.totalCycles, 1);

console.log("ALL 10 PERIODICITY ENGINE VALIDATION TESTS PASSED!");
