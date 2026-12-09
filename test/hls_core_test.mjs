// test/hls_core_test.mjs
// Validation Suite for GOVENICS HLS Core (Clauses 04–10, ISO Registry, Mappings, CCO/FCO/Classification Links)
import assert from "node:assert/strict";
import { signJwt } from "../api/_lib/jwt.js";
import hslHandler from "../api/_handlers/grc/hls-core.js";
import classHandler from "../api/_handlers/grc/industry-classification.js";

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { return this; },
  };
}

function mockReq(method, token, body = {}) {
  return {
    method,
    headers: { origin: "http://localhost:5173", authorization: token ? `Bearer ${token}` : undefined },
    body,
  };
}

async function run() {
  console.log("Running HLS Core Validation Tests...");
  const suffix = Date.now();
  const token = signJwt({
    sub: `hls-user-${suffix}`,
    userId: `hls-user-${suffix}`,
    companyId: `hls-org-${suffix}`,
    fullName: "Grace Jane",
    role: "Chief Compliance Officer",
    accountStatus: "active",
  });

  // 1. Link Industry Classification
  const clsRes = mockRes();
  await classHandler(mockReq("POST", token, {
    companyName: "ABC Fireworks Mfg",
    entityType: "Private Limited",
    primaryIndustry: "Manufacturing",
    subIndustry: "Fireworks & Explosives Manufacturing",
    operatingStates: ["Tamil Nadu"],
    employeeCount: 250,
    isManufacturing: true,
    syncToChecklist: true,
  }), clsRes);
  assert.equal(clsRes.statusCode, 200);

  // 2. Clause 04 Context + Climate Change
  const c04 = mockRes();
  await hslHandler(mockReq("POST", token, {
    action: "saveContext",
    payload: {
      scopeStatement: "Manufacturing & Statutory Compliance Scope",
      climateChangeRelevant: true,
      climateChangeNotes: "SPCB CTO & emissions compliance tracked.",
    },
  }), c04);
  assert.equal(c04.statusCode, 200);

  // 3. Clause 05 Leadership + Policy Approval
  const c05 = mockRes();
  await hslHandler(mockReq("POST", token, {
    action: "approvePolicy",
    payload: { policyName: "Compliance Policy", decision: "Approved" },
  }), c05);
  assert.equal(c05.statusCode, 200);
  assert.equal(c05.body.hlsState.leadership.compliancePolicyStatus, "Approved");

  // 4. Clause 06 Planning + 07 Support + 09 Audit + 10 Improvement + ISO Mapping
  await hslHandler(mockReq("POST", token, { action: "addObjective", payload: { title: "Zero PESO non-compliance", owner: "CCO" } }), mockRes());
  await hslHandler(mockReq("POST", token, { action: "addDocument", payload: { title: "SOP-EHS-01", clauseNumber: "07", fileFormat: "PDF", version: "v1.0" } }), mockRes());
  await hslHandler(mockReq("POST", token, { action: "addAudit", payload: { auditTitle: "ISO 37301 Internal Audit", clauseNumber: "09", auditorName: "Lead Auditor" } }), mockRes());
  await hslHandler(mockReq("POST", token, { action: "addImprovement", payload: { findingTitle: "Log delay", rootCause: "Manual entry", correctiveAction: "Automated alert" } }), mockRes());
  await hslHandler(mockReq("POST", token, { action: "toggleStandard", payload: { code: "ISO 45001" } }), mockRes());
  await hslHandler(mockReq("POST", token, { action: "addMapping", payload: { clauseNumber: "06", standardCode: "ISO 37301", requirementRef: "6.1", controlName: "Risk Matrix", regulatoryObligation: "Factories Act" } }), mockRes());

  // 5. Verify Integrated GET /api/grc/hsl-core
  const getRes = mockRes();
  await hslHandler(mockReq("GET", token), getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body.clauseProgress.length, 7);
  assert.ok(getRes.body.standardsRegistry.length === 6);
  assert.ok(getRes.body.hlsState.activeStandards.includes("ISO 45001"));
  assert.ok(getRes.body.crossLinks.obligations.length > 0);
  assert.ok(getRes.body.crossLinks.fcoStore.gstReturns.length > 0);
  assert.ok(getRes.body.kpis.hlsProgress > 0);
  console.log(`✓ HLS Core integrated test passed: 7 clauses, 6 ISO standards, HLS progress ${getRes.body.kpis.hlsProgress}%, ${getRes.body.crossLinks.obligations.length} CCO obligations & ${getRes.body.crossLinks.fcoStore.gstReturns.length} GST items linked.`);
}

run().catch((e) => { console.error(e); process.exit(1); });
