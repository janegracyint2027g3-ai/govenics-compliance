// test/compliance_checklist_test.mjs
// End-to-end test for compliance checklist generation, retrieval, and status updates
import assert from "node:assert/strict";
import { signJwt } from "../api/_lib/jwt.js";
import generateHandler from "../api/_handlers/compliance/generate.js";
import checklistHandler from "../api/_handlers/compliance/checklist.js";
import { handleDashboardStats } from "../api/_handlers/compliance/dashboard-stats-manager.js";

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
  return res;
}

function createMockReq(method, token, body = {}) {
  return {
    method,
    headers: {
      origin: "http://localhost:5173",
      authorization: `Bearer ${token}`,
    },
    body,
  };
}

async function run() {
  console.log("Running Compliance Checklist End-to-End Tests...");

  // Scenario 1: Stateless JWT user with NO companyId & NO Redis company record (grace jane scenario)
  const statelessUserId = `user-grace-test-${Date.now()}`;
  const token = signJwt({
    sub: statelessUserId,
    userId: statelessUserId,
    email: "janegracy2005@gmail.com",
    fullName: "grace jane",
    companyId: null,
    accountStatus: "active",
  });

  // 1a. Generate checklist
  const genRes = createMockRes();
  await generateHandler(createMockReq("POST", token, { country: "India" }), genRes);
  assert.equal(genRes.statusCode, 200, `Expected 200 on generate, got ${genRes.statusCode}: ${JSON.stringify(genRes.body)}`);
  assert.equal(genRes.body?.success, true);
  assert.ok(genRes.body?.checklist?.items?.length > 0, "Expected generated checklist items > 0");
  assert.ok(genRes.body?.checklist?.summary, "Expected checklist.summary to be present");
  assert.equal(genRes.body.checklist.summary.totalItems, genRes.body.checklist.items.length);
  assert.equal(genRes.body.checklist.items[0].status, "Not Started");
  console.log(`✓ Scenario 1a passed: Generated ${genRes.body.checklist.items.length} items for stateless user without prior company record.`);

  // 1b. Fetch checklist via GET /api/compliance/checklist
  const getRes = createMockRes();
  await checklistHandler(createMockReq("GET", token), getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body?.success, true);
  assert.equal(getRes.body?.checklist?.items?.length, genRes.body.checklist.items.length);
  assert.ok(getRes.body?.checklist?.summary, "GET should return checklist.summary");
  console.log("✓ Scenario 1b passed: GET /api/compliance/checklist returned generated items and summary.");

  // 1c. Update status to "In Progress" and verify progress % + dashboard-stats sync
  const targetRuleId = genRes.body.checklist.items[0].ruleId;
  const inProgRes = createMockRes();
  await checklistHandler(
    createMockReq("PUT", token, {
      itemUpdates: [{ ruleId: targetRuleId, status: "In Progress", notes: "Working on it" }],
    }),
    inProgRes
  );
  assert.equal(inProgRes.statusCode, 200);
  assert.equal(inProgRes.body?.checklist?.summary?.inProgressItems, 1);
  assert.ok(inProgRes.body?.checklist?.summary?.completionPercentage > 0, "In Progress should yield > 0% progress");

  const statsRes = createMockRes();
  await handleDashboardStats(createMockReq("GET", token), statsRes);
  assert.equal(statsRes.statusCode, 200);
  assert.equal(statsRes.body?.success, true);
  assert.ok(statsRes.body?.stats?.complianceRate > 0, "GRC dashboard-stats complianceRate should reflect In Progress checklist item");
  assert.equal(statsRes.body?.stats?.totalRequirements, genRes.body.checklist.items.length);
  assert.ok(statsRes.body?.stats?.departmentScores?.length > 0, "Department scorecards should be populated from checklist");
  assert.ok(statsRes.body?.stats?.regulationScores?.length > 0, "Regulation scores should be populated from checklist");
  console.log(`✓ Scenario 1c passed: In Progress updated progress to ${inProgRes.body.checklist.summary.completionPercentage}% and synced to /api/grc/dashboard-stats (${statsRes.body.stats.complianceRate}%).`);

  // 1d. Update status using UI field name (`status: "Completed"`)
  const putRes = createMockRes();
  await checklistHandler(
    createMockReq("PUT", token, {
      itemUpdates: [{ ruleId: targetRuleId, status: "Completed", notes: "Verified in test" }],
    }),
    putRes
  );
  assert.equal(putRes.statusCode, 200);
  assert.equal(putRes.body?.success, true);
  assert.equal(putRes.body?.checklist?.summary?.completedItems, 1);
  assert.ok(putRes.body?.checklist?.summary?.completionPercentage > 0);
  const updatedItem = putRes.body.checklist.items.find((i) => i.ruleId === targetRuleId);
  assert.equal(updatedItem.status, "Completed");
  assert.equal(updatedItem.completionStatus, "Completed");
  assert.equal(updatedItem.notes, "Verified in test");
  console.log("✓ Scenario 1d passed: PUT /api/compliance/checklist persisted status and recalculated summary.");

  // 1e. Re-generate and ensure existing status + notes are preserved
  const regenRes = createMockRes();
  await generateHandler(createMockReq("POST", token, {}), regenRes);
  assert.equal(regenRes.statusCode, 200);
  const preservedItem = regenRes.body.checklist.items.find((i) => i.ruleId === targetRuleId);
  assert.equal(preservedItem.status, "Completed");
  assert.equal(preservedItem.notes, "Verified in test");
  assert.equal(regenRes.body.checklist.summary.completedItems, 1);
  console.log("✓ Scenario 1e passed: Re-generation preserved existing item status and notes.");

  // Scenario 2: Unauthenticated request returns 401
  const unauthRes = createMockRes();
  await generateHandler({ method: "POST", headers: {}, body: {} }, unauthRes);
  assert.equal(unauthRes.statusCode, 401);
  console.log("✓ Scenario 2 passed: Unauthenticated request rejected with 401.");

  console.log("\nAll Compliance Checklist tests passed!");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
