// test/compliance_checklist_test.mjs
// End-to-end test for ICP-Specific Compliance Engine, Checklist Persistence, GRC Stats Sync, and Enquiries
import assert from "node:assert/strict";
import { signJwt } from "../api/_lib/jwt.js";
import generateHandler from "../api/_handlers/compliance/generate.js";
import checklistHandler from "../api/_handlers/compliance/checklist.js";
import enquiriesHandler from "../api/_handlers/compliance/enquiries.js";
import { handleDashboardStats } from "../api/_handlers/compliance/dashboard-stats-manager.js";

function createMockRes() {
  return {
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
}

function createMockReq(method, token, body = {}, query = {}) {
  return {
    method,
    query,
    headers: {
      origin: "http://localhost:5173",
      authorization: token ? `Bearer ${token}` : undefined,
    },
    body,
  };
}

async function run() {
  console.log("Running ICP-Specific Compliance Platform End-to-End Tests...");

  const suffix = Date.now();

  // ─── ICP 1: CEO of Fireworks Manufacturing (Tamil Nadu, 250 employees) ───
  const fireworksToken = signJwt({
    sub: `user-fw-${suffix}`,
    userId: `user-fw-${suffix}`,
    email: "ceo@abcfireworks.in",
    fullName: "Grace Jane",
    companyId: null,
    accountStatus: "active",
  });

  const fwGenRes = createMockRes();
  await generateHandler(
    createMockReq("POST", fireworksToken, {
      companyName: "ABC Fireworks Manufacturing",
      designation: "CEO",
      industrySector: "Manufacturing",
      subIndustry: "Fireworks & Explosives Manufacturing",
      country: "India",
      state: "Tamil Nadu",
      city: "Sivakasi",
      employeeCount: 250,
      hasManufacturing: true,
      handlesHazardousMaterials: true,
    }),
    fwGenRes
  );
  assert.equal(fwGenRes.statusCode, 200);
  const fwRuleIds = fwGenRes.body.checklist.items.map((i) => i.ruleId);
  assert.ok(fwRuleIds.includes("IN-EXP-001"), "Fireworks CEO must receive PESO Explosives obligation");
  assert.ok(fwRuleIds.includes("IN-FACT-001"), "Fireworks CEO must receive Factories Act obligation");
  assert.ok(!fwRuleIds.includes("IN-IND-FIN-001"), "Fireworks CEO must NOT receive RBI Banking KYC obligation");
  assert.ok(fwGenRes.body.checklist.items[0].whyApplies.includes("CEO"), "whyApplies must explain designation");
  console.log(`✓ ICP 1 (Fireworks CEO) passed: ${fwRuleIds.length} tailored obligations generated.`);

  // ─── ICP 2: CFO of Banking & Financial Services (Mumbai, 500 employees) ───
  const bankToken = signJwt({
    sub: `user-bank-${suffix}`,
    userId: `user-bank-${suffix}`,
    email: "cfo@metrobank.in",
    fullName: "Arun Mehta",
    companyId: null,
    accountStatus: "active",
  });

  const bankGenRes = createMockRes();
  await generateHandler(
    createMockReq("POST", bankToken, {
      companyName: "Metro FinServe Bank",
      designation: "CFO",
      industrySector: "Banking & Financial Services",
      subIndustry: "Retail Banking & NBFC",
      country: "India",
      state: "Maharashtra",
      city: "Mumbai",
      employeeCount: 500,
    }),
    bankGenRes
  );
  assert.equal(bankGenRes.statusCode, 200);
  const bankRuleIds = bankGenRes.body.checklist.items.map((i) => i.ruleId);
  assert.ok(bankRuleIds.includes("IN-IND-FIN-001"), "Banking CFO must receive RBI KYC/AML obligation");
  assert.ok(bankRuleIds.includes("IN-REP-001"), "Banking CFO must receive Supervisory Returns obligation");
  assert.ok(!bankRuleIds.includes("IN-EXP-001"), "Banking CFO must NOT receive PESO Explosives obligation");
  console.log(`✓ ICP 2 (Banking CFO) passed: ${bankRuleIds.length} tailored obligations generated.`);

  // ─── ICP 3: HR Manager of IT & Software (Bengaluru, 120 employees) ───
  const itToken = signJwt({
    sub: `user-it-${suffix}`,
    userId: `user-it-${suffix}`,
    email: "hr@cloudtech.in",
    fullName: "Priya Nair",
    companyId: null,
    accountStatus: "active",
  });

  const itGenRes = createMockRes();
  await generateHandler(
    createMockReq("POST", itToken, {
      companyName: "CloudTech Solutions",
      designation: "HR Manager",
      industrySector: "IT & Software",
      subIndustry: "Enterprise SaaS",
      country: "India",
      state: "Karnataka",
      city: "Bengaluru",
      employeeCount: 120,
    }),
    itGenRes
  );
  assert.equal(itGenRes.statusCode, 200);
  const itRuleIds = itGenRes.body.checklist.items.map((i) => i.ruleId);
  assert.ok(itRuleIds.includes("IN-LABOUR-001"), "IT HR Manager must receive EPF obligation");
  assert.ok(itRuleIds.includes("IN-LABOUR-003"), "IT HR Manager must receive POSH obligation");
  assert.ok(itRuleIds.includes("IN-CYBER-001"), "IT HR Manager must receive DPDP/CERT-In obligation");
  assert.ok(!itRuleIds.includes("IN-FACT-001"), "IT HR Manager must NOT receive Factories Act obligation");
  console.log(`✓ ICP 3 (IT HR Manager) passed: ${itRuleIds.length} tailored obligations generated.`);

  // ─── Status Update ("In Progress" + "Overdue" + "Completed") & GRC Stats Sync ───
  const targetRuleId = fwRuleIds[0];
  const inProgRes = createMockRes();
  await checklistHandler(
    createMockReq("PUT", fireworksToken, {
      itemUpdates: [{ ruleId: targetRuleId, status: "In Progress", notes: "PESO renewal initiated" }],
    }),
    inProgRes
  );
  assert.equal(inProgRes.statusCode, 200);
  assert.equal(inProgRes.body.checklist.summary.inProgressItems, 1);
  assert.ok(inProgRes.body.checklist.summary.completionPercentage > 0);

  const statsRes = createMockRes();
  await handleDashboardStats(createMockReq("GET", fireworksToken), statsRes);
  assert.equal(statsRes.statusCode, 200);
  assert.ok(statsRes.body.stats.complianceRate > 0);
  assert.equal(statsRes.body.stats.totalRequirements, fwRuleIds.length);
  console.log(`✓ Status update & /api/grc/dashboard-stats sync passed (${statsRes.body.stats.complianceRate}%).`);

  // ─── Compliance Enquiry Submission & Retrieval ───
  const enqPostRes = createMockRes();
  await enquiriesHandler(
    createMockReq("POST", fireworksToken, {
      fullName: "Grace Jane",
      designation: "CEO",
      organizationName: "ABC Fireworks Manufacturing",
      industry: "Manufacturing",
      location: "Sivakasi, Tamil Nadu, India",
      email: "ceo@abcfireworks.in",
      contactNumber: "+91 9876543210",
      complianceCategories: ["Explosives & Hazardous Materials Compliance"],
      natureOfEnquiry: "Licensing Assistance",
      description: "Need PESO Form LE-3 magazine renewal review.",
    }),
    enqPostRes
  );
  assert.equal(enqPostRes.statusCode, 200);
  assert.ok(enqPostRes.body.referenceId.startsWith("ENQ-"));

  const enqGetRes = createMockRes();
  await enquiriesHandler(createMockReq("GET", fireworksToken), enqGetRes);
  assert.equal(enqGetRes.statusCode, 200);
  assert.equal(enqGetRes.body.enquiries.length, 1);
  assert.equal(enqGetRes.body.enquiries[0].status, "Submitted");
  console.log(`✓ Compliance Enquiry workflow passed (${enqPostRes.body.referenceId}).`);

  // ─── Unauthenticated check ───
  const unauthRes = createMockRes();
  await generateHandler(createMockReq("POST", null, {}), unauthRes);
  assert.equal(unauthRes.statusCode, 401);
  console.log("✓ Unauthenticated request rejected with 401.");

  console.log("\nAll ICP-Specific Compliance Platform tests passed!");
}

run().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
