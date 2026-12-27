// test/govenics_32_agents_test.mjs
// Automated Verification Suite for GOVENICS 32-Agent Split Architecture
// Verifies: 16 Non-LLM Agents (Vercel Node.js) + 16 LLM Agents (Supabase Edge Function + Node.js LLM Factory + Prompt Library)

import assert from "node:assert/strict";
import { GOVENICS_32_AGENTS, executeGovenicsAgent } from "../api/_lib/agents/agentRegistry.js";
import { listPromptTemplates, getPromptTemplate } from "../api/_lib/agents/promptLibrary.js";
import { LLMFactory } from "../api/_lib/agents/llmFactory.js";

async function run() {
  console.log("Running GOVENICS 32-Agent Split Architecture Tests...");

  // 1. Catalogue integrity: 32 total = 16 Vercel Non-LLM + 16 Supabase LLM
  assert.equal(GOVENICS_32_AGENTS.length, 32, "Expected exactly 32 agents");
  const vercelAgents = GOVENICS_32_AGENTS.filter((a) => a.runtime === "vercel");
  const supabaseAgents = GOVENICS_32_AGENTS.filter((a) => a.runtime === "supabase");
  assert.equal(vercelAgents.length, 16, "Expected 16 Non-LLM agents on Vercel");
  assert.equal(supabaseAgents.length, 16, "Expected 16 LLM agents on Supabase");

  // 2. Prompt Library coverage: every Supabase LLM agent has a versioned prompt template
  const prompts = listPromptTemplates();
  assert.equal(prompts.length, 16, "Expected 16 prompt templates in Prompt Library");
  for (const sa of supabaseAgents) {
    const p = getPromptTemplate(sa.id);
    assert.ok(p && p.version === "1.0.0" && p.systemPrompt.length > 50, `Missing prompt for ${sa.id}`);
  }

  // 3. LLM Factory instantiation test
  const client = LLMFactory.create();
  assert.ok(client && typeof client.generate === "function", "LLMFactory.create() must return a valid provider");

  // 4. Execute ALL 16 Non-LLM Vercel Agents
  const nonLlmTests = [
    ["GOV_REG_01", { regulationName: "TNPCB Biomedical Waste Rules", jurisdiction: "Tamil Nadu" }],
    ["GOV_REG_02", { title: "Biomedical Waste Management Rules 2016", text: "Hospital waste segregation and SPCB authorization" }],
    ["GOV_REG_03", { regulationName: "EPF Act", authorityCandidate: "EPFO" }],
    ["GOV_CMP_01", { documentId: "BMW", documentText: "Rule 4. Duties of Occupier to segregate waste.\nRule 10. Every occupier shall obtain authorization from SPCB." }],
    ["GOV_CMP_03", { obligation: "File Annual Biomedical Waste Return Form IV before June 30" }],
    ["GOV_APP_01", { obligationScope: { industry: "Healthcare", state: "Tamil Nadu", minEmployees: 20 }, organizationProfile: { industry: "Healthcare", state: "Tamil Nadu", headcount: 500 } }],
    ["GOV_APP_02", { obligation: "Hospital laboratory sample biosafety testing", processes: ["Clinical Laboratory", "Pharmacy"] }],
    ["GOV_MAP_001", { obligation: "TNPCB Consent to Operate renewal", category: "EHS" }],
    ["GOV_MAP_002", { department: "EHS", obligation: "Fire NOC Renewal" }],
    ["GOV_RSK_02", { controlStatus: "Partial", priorIncidents: 2, overdueDays: 5 }],
    ["GOV_RSK_03", { criminalPenalty: false, licenseRevocation: true, financialPenaltyInr: 500000 }],
    ["GOV_EVD_02", { organizationId: "ORG-1", obligationId: "OBL-1", compliancePeriod: "2026-Q4", evidenceMetadata: { organizationId: "ORG-1", obligationId: "OBL-1", compliancePeriod: "2026-Q4" } }],
    ["GOV_AUD_01", { auditRequest: { title: "EHS Q4 Audit", department: "EHS" }, applicableObligations: [{ id: "OBL-1", department: "EHS" }, { id: "OBL-2", department: "Finance" }] }],
    ["GOV_CAP_02", { rootCause: "Missing automated reminder before license expiry", correctiveAction: "Enable T-30 automated alert", owner: "CCO", targetDate: "2026-12-31" }],
    ["GOV_WKL_01", { complianceName: "TNPCB CTO Renewal", dueDate: "2027-01-15" }],
    ["GOV_MGT_002", { items: [{ id: "T1", title: "Fire NOC", severity: "Critical", dueDate: "2026-12-20", downstreamDependents: 2 }, { id: "T2", title: "Monthly Log", severity: "Low", dueDate: "2027-02-01", downstreamDependents: 0 }] }],
  ];

  for (const [id, input] of nonLlmTests) {
    const res = await executeGovenicsAgent(id, input, { dryRun: true });
    assert.equal(res.success, true, `Vercel agent ${id} failed`);
    assert.equal(res.executedOn, "vercel-nodejs", `Agent ${id} must run on vercel-nodejs`);
    assert.ok(res.output && typeof res.output === "object", `Agent ${id} returned empty output`);
  }

  // 5. Execute sample Supabase LLM Agent via local Node.js LLMFactory fallback
  const llmRes = await executeGovenicsAgent(
    "GOV_CMP_02",
    { clauseRef: "Rule 4", text: "Every hospital shall segregate biomedical waste into colour-coded bins." },
    { forceLocalLlm: true }
  );
  assert.equal(llmRes.success, true);
  assert.equal(llmRes.agent.runtime, "supabase");
  assert.ok(llmRes.promptVersion === "1.0.0");

  console.log("✓ All 32 GOVENICS agents verified: 16 Vercel Non-LLM agents executed cleanly + 16 Supabase LLM agents & Prompt Library + LLM Factory validated!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
