// test/cco_fco_classification_test.mjs
// Phase 13 Validation Suite: CCO, FCO, MCA/NIC Classification, HSL Core, and RBAC
import assert from "node:assert/strict";
import { signJwt } from "../api/_lib/jwt.js";
import ccoHandler from "../api/_handlers/grc/cco.js";
import fcoHandler from "../api/_handlers/grc/fco.js";
import classHandler from "../api/_handlers/grc/industry-classification.js";
import hslHandler from "../api/_handlers/grc/hsl-core.js";
import { hasPermission } from "../api/_lib/security/rbacService.js";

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
  console.log("Running Phase 13 CCO, FCO, Classification, HSL Core & RBAC Tests...");
  const suffix = Date.now();
  const ccoToken = signJwt({ sub: `cco-${suffix}`, userId: `cco-${suffix}`, companyId: `org-${suffix}`, role: "Chief Compliance Officer", accountStatus: "active" });
  const fcoToken = signJwt({ sub: `fco-${suffix}`, userId: `fco-${suffix}`, companyId: `org-${suffix}`, role: "Financial Compliance Officer", accountStatus: "active" });

  // 1. Industry Classification (Multi-industry + MCA/NIC mapping + sync)
  const clsRes = mockRes();
  await classHandler(mockReq("POST", ccoToken, {
    companyName: "Test Diversified Mfg Ltd",
    entityType: "Private Limited",
    primaryIndustry: "Manufacturing",
    secondaryIndustries: ["Information Technology"],
    subIndustry: "Fireworks & Explosives Manufacturing",
    operatingStates: ["Tamil Nadu"],
    employeeCount: 250,
    turnoverRange: "10 Cr - 50 Cr",
    isManufacturing: true,
    syncToChecklist: true,
  }), clsRes);
  assert.equal(clsRes.statusCode, 200);
  assert.equal(clsRes.body.classification.primaryMapping.mcaCategoryCode, "MCA-03");
  assert.ok(clsRes.body.classification.primaryMapping.nic2025Code);
  assert.ok(clsRes.body.classification.primaryMapping.nic2008LegacyCode);
  assert.equal(clsRes.body.classification.secondaryMappings.length, 1);
  assert.ok(clsRes.body.obligations.length > 0);
  console.log(`✓ Industry Classification passed: ${clsRes.body.obligations.length} obligations mapped (MCA-03 / NIC ${clsRes.body.classification.primaryMapping.nic2025Code}).`);

  // 2. CCO Workspace CRUD & KPIs
  const ccoPost = mockRes();
  await ccoHandler(mockReq("POST", ccoToken, { entityType: "policy", record: { title: "POSH Policy 2026" } }), ccoPost);
  assert.equal(ccoPost.statusCode, 200);
  const ccoGet = mockRes();
  await ccoHandler(mockReq("GET", ccoToken), ccoGet);
  assert.equal(ccoGet.statusCode, 200);
  assert.equal(ccoGet.body.policies.length, 1);
  assert.ok(ccoGet.body.kpis.totalObligations > 0);
  console.log("✓ CCO Workspace CRUD & KPIs passed.");

  // 3. FCO Workspace CRUD, GST Reconciliation & Applicability
  const fcoPost = mockRes();
  await fcoHandler(mockReq("POST", fcoToken, {
    entityType: "gstReconciliation",
    record: { taxPeriod: "Nov 2026", reconciliationType: "GSTR-2B vs Purchase Register", reportedAmount: 500000, matchedAmount: 475000 },
  }), fcoPost);
  assert.equal(fcoPost.statusCode, 200);
  const fcoGet = mockRes();
  await fcoHandler(mockReq("GET", fcoToken), fcoGet);
  assert.equal(fcoGet.statusCode, 200);
  assert.equal(fcoGet.body.gstReconciliations[0].mismatchAmount, 25000);
  assert.ok(fcoGet.body.applicability.mcaApplicability.length >= 5);
  console.log("✓ FCO Workspace GST Reconciliation & MCA Applicability passed.");

  // 4. HSL Core Honest Placeholder
  const hslRes = mockRes();
  await hslHandler(mockReq("GET", ccoToken), hslRes);
  assert.equal(hslRes.statusCode, 200);
  assert.equal(hslRes.body.hslCore.integrated, false);
  assert.equal(hslRes.body.hslCore.status, "pending_specification");
  console.log("✓ HSL Core placeholder verified.");

  // 5. RBAC Separation
  assert.equal(hasPermission("Chief Compliance Officer", "cco:*"), true);
  assert.equal(hasPermission("Chief Compliance Officer", "gst:*"), false);
  assert.equal(hasPermission("Financial Compliance Officer", "gst:*"), true);
  assert.equal(hasPermission("Financial Compliance Officer", "policies:*"), false);
  assert.equal(hasPermission("Read-only Auditor", "compliance:write"), false);
  console.log("✓ RBAC role separation verified.");
}

run().catch((e) => { console.error(e); process.exit(1); });
