// api/_handlers/agents/index.js
// GOVENICS GRC — Content Extraction & Nurturing Agents Gateway API
// Exposes autonomous extraction, plain-English nurturing, and CMS staging.

import { ContentExtractionService } from "../../_lib/agents/contentExtractionService.js";
import { ContentNurturingService } from "../../_lib/agents/contentNurturingService.js";
import { GOVENICS_32_AGENTS, executeGovenicsAgent } from "../../_lib/agents/agentRegistry.js";
import { dispatchAutoWorkflow, runRegulatoryIntelligenceWorkflow } from "../../_lib/agents/autoAgentOrchestrator.js";
import { storeComplianceInCms } from "../../_lib/agents/cmsCompliancePublisher.js";
import { listPromptTemplates } from "../../_lib/agents/promptLibrary.js";
import { resolveAvailableProvider } from "../../_lib/agents/llmFactory.js";
import { setCorsHeaders, handleOptions } from "../../_lib/cors.js";

const extractor = new ContentExtractionService();
const nurturer = new ContentNurturingService();

function sendJson(res, statusCode, data) {
  if (!res.headersSent) {
    res.status(statusCode).json(data);
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res);
  if (handleOptions(req, res)) return;

  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, `https://${req.headers?.host || "localhost"}`);
  const pathname = parsed.pathname.replace(/\/$/, "") || "/api/agents";
  const method = (req.method || "GET").toUpperCase();

  try {
    // ── 1. GET /api/agents/status ─────────────────────────────────────────────
    if (pathname === "/api/agents" || pathname === "/api/agents/status") {
      if (method !== "GET") return sendJson(res, 405, { error: "Method Not Allowed" });
      return sendJson(res, 200, {
        success: true,
        service: "GOVENICS Content Extraction & Nurturing Agents",
        version: "2.0",
        agents: [
          {
            name: "Content Extraction Agent",
            status: "ONLINE",
            capabilities: ["statutory_provisions", "penalties", "authorities", "forms", "canonical_schema"]
          },
          {
            name: "Content Nurturing Agent",
            status: "ONLINE",
            capabilities: ["executive_summaries", "compliance_checklists", "advisory_faqs", "wordpress_publishing", "linkedin_snippets"]
          }
        ]
      });
    }

    // ── 2. POST /api/agents/extract ───────────────────────────────────────────
    if (pathname === "/api/agents/extract") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { text, title, hints } = req.body || {};

      if (!text || typeof text !== "string") {
        return sendJson(res, 400, { error: "Missing required 'text' string parameter in request body." });
      }

      const extracted = await extractor.extractFromText(text, title || "", hints || {});
      const agentIntelligence = await runRegulatoryIntelligenceWorkflow({
        title: title || extracted.title,
        text,
        regulatoryAuthority: extracted.issuing_authority,
        jurisdiction: extracted.jurisdiction,
      }).catch(() => null);
      return sendJson(res, 200, {
        success: true,
        message: "Content extracted and analyzed by GOVENICS 32-Agent Regulatory Intelligence.",
        data: { ...extracted, agentIntelligence },
        agentIntelligence,
      });
    }

    // ── 3. POST /api/agents/nurture ───────────────────────────────────────────
    if (pathname === "/api/agents/nurture") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { extractedRecord, publishToCms = true } = req.body || {};

      if (!extractedRecord || !extractedRecord.content_id) {
        return sendJson(res, 400, { error: "Missing required 'extractedRecord' object with valid content_id." });
      }

      const asset = await nurturer.nurture(extractedRecord, { publishToCms });
      return sendJson(res, 200, {
        success: true,
        message: "Content nurtured and stored in WordPress CMS.",
        data: asset
      });
    }

    // ── 4. POST /api/agents/pipeline (Extract + Nurture in one flow) ──────────
    if (pathname === "/api/agents/pipeline") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { text, title, hints, publishToCms = true } = req.body || {};

      if (!text || typeof text !== "string") {
        return sendJson(res, 400, { error: "Missing required 'text' string parameter." });
      }

      // Step 1: Extract
      const extracted = await extractor.extractFromText(text, title || "", hints || {});

      // Step 2: Nurture
      const asset = await nurturer.nurture(extracted, { publishToCms });

      return sendJson(res, 200, {
        success: true,
        message: "Pipeline completed: Content extracted and nurtured successfully.",
        extracted,
        nurtured: asset
      });
    }

    // ── 5. GET /api/agents/catalogue (32-Agent Split Architecture) ────────────
    if (pathname === "/api/agents/catalogue") {
      if (method !== "GET") return sendJson(res, 405, { error: "Method Not Allowed" });
      const vercelAgents = GOVENICS_32_AGENTS.filter((a) => a.runtime === "vercel");
      const supabaseAgents = GOVENICS_32_AGENTS.filter((a) => a.runtime === "supabase");
      return sendJson(res, 200, {
        success: true,
        totalAgents: GOVENICS_32_AGENTS.length,
        architecture: {
          vercelNonLlmCount: vercelAgents.length,
          supabaseLlmCount: supabaseAgents.length,
          activeLlmProvider: resolveAvailableProvider(),
        },
        vercelNonLlmAgents: vercelAgents,
        supabaseLlmAgents: supabaseAgents,
        allAgents: GOVENICS_32_AGENTS,
      });
    }

    // ── 6. GET /api/agents/prompts (Versioned Prompt Library) ─────────────────
    if (pathname === "/api/agents/prompts") {
      if (method !== "GET") return sendJson(res, 405, { error: "Method Not Allowed" });
      const prompts = listPromptTemplates();
      return sendJson(res, 200, {
        success: true,
        totalPrompts: prompts.length,
        prompts,
      });
    }

    // ── 7. POST /api/agents/execute (Unified 32-Agent Router) ─────────────────
    if (pathname === "/api/agents/execute") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { agentId, input = {}, companyId, userId, provider, model, dryRun } = req.body || {};
      if (!agentId) {
        return sendJson(res, 400, { success: false, error: "agentId is required (e.g., GOV_REG_02 or GOV_CMP_02)." });
      }
      const result = await executeGovenicsAgent(agentId, input, { companyId, userId, provider, model, dryRun });
      return sendJson(res, 200, result);
    }

    // ── 8. POST /api/agents/auto-workflow (Multi-Agent GRC Orchestrator) ─────
    if (pathname === "/api/agents/auto-workflow") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { workflow, payload = {}, companyId, userId, provider, model, skipCms = false, dryRun = false } = req.body || {};
      if (!workflow) {
        return sendJson(res, 400, {
          success: false,
          error: "workflow is required (regulatory-intelligence, due-date-penalty-check, applicability, evidence-validation, risk-penalty, audit-management, capa-validation, executive-intelligence).",
        });
      }
      const result = await dispatchAutoWorkflow(workflow, payload, { companyId, userId, provider, model, skipCms, dryRun });
      return sendJson(res, 200, { success: true, ...result });
    }

    // ── 9. POST /api/agents/publish-cms (Direct Agent Compliance -> WP CMS) ──
    if (pathname === "/api/agents/publish-cms") {
      if (method !== "POST") return sendJson(res, 405, { error: "Method Not Allowed" });
      const { title, slug, workflow = "compliance-record", agentsInvoked = [], metadata = {}, results = {}, status = "publish" } = req.body || {};
      if (!title) {
        return sendJson(res, 400, { success: false, error: "title is required to publish compliance record to WordPress CMS." });
      }
      const cmsRecord = await storeComplianceInCms({ title, slug, workflow, agentsInvoked, metadata, results, status });
      return sendJson(res, cmsRecord.stored ? 200 : 502, { success: cmsRecord.stored, cmsRecord });
    }

    return sendJson(res, 404, { error: `Endpoint not found: ${pathname}` });
  } catch (err) {
    console.error("[Agents API Handler Error]:", err);
    return sendJson(res, 500, {
      success: false,
      error: "Internal error processing agents request.",
      details: err.message
    });
  }
}

