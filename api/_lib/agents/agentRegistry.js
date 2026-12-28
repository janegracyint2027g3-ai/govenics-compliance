// api/_lib/agents/agentRegistry.js
// GOVENICS 32-Agent GRC Catalogue & Split Execution Router
// - 16 Non-LLM Agents -> Executed directly on Vercel (Node.js) via nonLlmAgents.js
// - 16 LLM-Injected Agents -> Dispatched to Supabase Edge Function `govenics-llm-agents`
//   (with automatic Node.js LLMFactory + PromptLibrary fallback when running locally)

import { executeNonLlmAgent } from "./nonLlmAgents.js";
import { LLMFactory } from "./llmFactory.js";
import { getPromptTemplate } from "./promptLibrary.js";
import { getSupabaseAdmin, getSupabaseConfig } from "../supabase.js";

export const GOVENICS_32_AGENTS = [
  // ── GROUP 1: REGULATORY INTELLIGENCE (4) ──────────────────────────────────
  { id: "GOV_REG_01", group: 1, groupName: "Regulatory Intelligence", name: "Regulation Source Retrieval Agent", load: "Low", agentType: "Tool-Using Agents", classification: "Tool-Based", runtime: "vercel" },
  { id: "GOV_REG_02", group: 1, groupName: "Regulatory Intelligence", name: "Regulation Classification Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based", runtime: "vercel" },
  { id: "GOV_REG_03", group: 1, groupName: "Regulatory Intelligence", name: "Regulatory Authority Verification Agent", load: "Medium", agentType: "Tool-Using Agents", classification: "Tool-Based + RAG", runtime: "vercel" },
  { id: "GOV_REG_04", group: 1, groupName: "Regulatory Intelligence", name: "Regulatory Amendment Analysis Agent", load: "Medium", agentType: "Reasoning Agents", classification: "Tool-Based + LLM", runtime: "supabase" },

  // ── GROUP 2: OBLIGATION IDENTIFICATION AND INTERPRETATION (7) ─────────────
  { id: "GOV_CMP_01", group: 2, groupName: "Obligation Identification and Interpretation", name: "Regulatory Clause Segmentation Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based", runtime: "vercel" },
  { id: "GOV_CMP_02", group: 2, groupName: "Obligation Identification and Interpretation", name: "Obligation Extraction Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM", runtime: "supabase" },
  { id: "GOV_CMP_03", group: 2, groupName: "Obligation Identification and Interpretation", name: "Action Requirement Classification Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based", runtime: "vercel" },
  { id: "GOV_CMP_04", group: 2, groupName: "Obligation Identification and Interpretation", name: "Compliance Frequency Interpretation Agent", load: "Medium", agentType: "Reasoning Agents", classification: "Hybrid: Rule-Based + LLM", runtime: "supabase" },
  { id: "GOV_CMP_05", group: 2, groupName: "Obligation Identification and Interpretation", name: "Due-Date Rule Interpretation Agent", load: "Medium", agentType: "Reasoning Agents", classification: "Hybrid: Rule-Based + LLM", runtime: "supabase" },
  { id: "GOV_CMP_06", group: 2, groupName: "Obligation Identification and Interpretation", name: "Penalty Provision Extraction Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM", runtime: "supabase" },
  { id: "GOV_CMP_07", group: 2, groupName: "Obligation Identification and Interpretation", name: "Evidence Requirement Identification Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM", runtime: "supabase" },

  // ── GROUP 3: APPLICABILITY AND ORGANIZATIONAL MAPPING (5) ─────────────────
  { id: "GOV_APP_01", group: 3, groupName: "Applicability and Organizational Mapping", name: "Organizational Applicability Assessment Agent", load: "Medium", agentType: "Goal-Oriented Agents", classification: "Goal-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_APP_02", group: 3, groupName: "Applicability and Organizational Mapping", name: "Process Applicability Evaluation Agent", load: "Medium", agentType: "Goal-Oriented Agents", classification: "Goal-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_APP_03", group: 3, groupName: "Applicability and Organizational Mapping", name: "Statutory Exemption Verification Agent", load: "Medium", agentType: "Reasoning Agents", classification: "Hybrid: Rule-Based + LLM", runtime: "supabase" },
  { id: "GOV_MAP_001", group: 3, groupName: "Applicability and Organizational Mapping", name: "Department Mapping Agent", load: "Low", agentType: "Tool-Using Agents", classification: "Tool-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_MAP_002", group: 3, groupName: "Applicability and Organizational Mapping", name: "Responsible Role Assignment Agent", load: "Low", agentType: "Tool-Using Agents", classification: "Tool-Based + Rule-Based", runtime: "vercel" },

  // ── GROUP 4: RISK AND EVIDENCE MANAGEMENT (6) ─────────────────────────────
  { id: "GOV_RSK_01", group: 4, groupName: "Risk and Evidence Management", name: "Compliance Risk Identification Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM", runtime: "supabase" },
  { id: "GOV_RSK_02", group: 4, groupName: "Risk and Evidence Management", name: "Compliance Risk Likelihood Assessment Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based", runtime: "vercel" },
  { id: "GOV_RSK_03", group: 4, groupName: "Risk and Evidence Management", name: "Compliance Risk Impact Assessment Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based", runtime: "vercel" },
  { id: "GOV_EVD_01", group: 4, groupName: "Risk and Evidence Management", name: "Evidence Metadata Extraction Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM / OCR", runtime: "supabase" },
  { id: "GOV_EVD_02", group: 4, groupName: "Risk and Evidence Management", name: "Evidence Matching Agent", load: "Low", agentType: "Tool-Using Agents", classification: "Tool-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_EVD_03", group: 4, groupName: "Risk and Evidence Management", name: "Evidence Validation Agent", load: "Medium", agentType: "Deliberative Agents", classification: "Hybrid: Rule-Based + LLM", runtime: "supabase" },

  // ── GROUP 5: AUDIT AND CORRECTIVE ACTION MANAGEMENT (6) ───────────────────
  { id: "GOV_AUD_01", group: 5, groupName: "Audit and Corrective Action Management", name: "Audit Scope Selection Agent", load: "Low", agentType: "Goal-Oriented Agents", classification: "Goal-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_AUD_02", group: 5, groupName: "Audit and Corrective Action Management", name: "Audit Checklist Generation Agent", load: "Medium", agentType: "Deliberative Agents", classification: "RAG + LLM", runtime: "supabase" },
  { id: "GOV_AUD_03", group: 5, groupName: "Audit and Corrective Action Management", name: "Non-Conformity Finding Drafting Agent", load: "Medium", agentType: "Deliberative Agents", classification: "LLM", runtime: "supabase" },
  { id: "GOV_CAP_01", group: 5, groupName: "Audit and Corrective Action Management", name: "Root-Cause Evaluation Agent", load: "Medium", agentType: "Reasoning Agents", classification: "LLM", runtime: "supabase" },
  { id: "GOV_CAP_02", group: 5, groupName: "Audit and Corrective Action Management", name: "Corrective Action Validation Agent", load: "Medium", agentType: "Goal-Oriented Agents", classification: "Goal-Based + Rule-Based", runtime: "vercel" },
  { id: "GOV_CAP_03", group: 5, groupName: "Audit and Corrective Action Management", name: "CAPA Effectiveness Criteria Agent", load: "Medium", agentType: "Planning Agents", classification: "Goal-Based + LLM", runtime: "supabase" },

  // ── GROUP 6: WORKFLOW, COMMUNICATION AND MANAGEMENT INTELLIGENCE (4) ──────
  { id: "GOV_WKL_01", group: 6, groupName: "Workflow, Communication and Management Intelligence", name: "Jira Compliance Work Item Agent", load: "Low", agentType: "Tool-Using Agents", classification: "Tool-Based", runtime: "vercel" },
  { id: "GOV_NOT_01", group: 6, groupName: "Workflow, Communication and Management Intelligence", name: "Compliance Communication Agent", load: "Low", agentType: "Reactive Agents", classification: "Rule-Based + LLM", runtime: "supabase" },
  { id: "GOV_MGT_001", group: 6, groupName: "Workflow, Communication and Management Intelligence", name: "Risk and Audit Intelligence Synthesis Agent", load: "Medium", agentType: "Deliberative Agents", classification: "RAG + LLM", runtime: "supabase" },
  { id: "GOV_MGT_002", group: 6, groupName: "Workflow, Communication and Management Intelligence", name: "Executive Action Prioritization Agent", load: "Medium", agentType: "Goal-Oriented Agents", classification: "Goal-Based + Rule-Based", runtime: "vercel" },
];

export const AGENT_BY_ID = new Map(GOVENICS_32_AGENTS.map((a) => [a.id, a]));

async function logExecution({ companyId, userId, agentId, runtime, provider, model, latencyMs, status, errorMessage }) {
  try {
    const sb = getSupabaseAdmin();
    if (!sb) return;
    await sb.from("agent_execution_logs").insert({
      company_id: companyId || "system",
      user_id: userId || null,
      agent_id: agentId,
      runtime,
      provider: provider || "deterministic",
      model: model || "rule-engine",
      latency_ms: latencyMs || 0,
      status: status || "success",
      error_message: errorMessage || null,
    });
  } catch {
    // Non-blocking audit telemetry
  }
}

/**
 * Unified 32-Agent Dispatcher:
 * - Routes Non-LLM agents to Vercel Node.js (`nonLlmAgents.js`)
 * - Routes LLM agents to Supabase Edge Function `govenics-llm-agents`
 *   (with seamless Node.js LLMFactory fallback if Supabase Edge Function is unreachable)
 */
export async function executeGovenicsAgent(agentId, input = {}, context = {}) {
  const meta = AGENT_BY_ID.get(agentId);
  if (!meta) {
    throw new Error(`Unknown GOVENICS agent ID '${agentId}'.`);
  }

  const startedAt = Date.now();

  // 1. VERCEL NON-LLM EXECUTION PATH
  if (meta.runtime === "vercel") {
    const output = await executeNonLlmAgent(agentId, input, context);
    const latencyMs = Date.now() - startedAt;
    await logExecution({
      companyId: context.companyId,
      userId: context.userId,
      agentId,
      runtime: "vercel",
      provider: "vercel-nodejs",
      model: meta.classification,
      latencyMs,
      status: "success",
    });
    return {
      success: true,
      agent: meta,
      executedOn: "vercel-nodejs",
      latencyMs,
      output,
    };
  }

  // 2. SUPABASE EDGE FUNCTION LLM EXECUTION PATH
  const sbCfg = getSupabaseConfig();
  const supabaseUrl = sbCfg.url || process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.Project_URL;
  const supabaseKey =
    sbCfg.secretKey ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.Secret_key ||
    sbCfg.publishableKey ||
    process.env.SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey && !context.forceLocalLlm) {
    try {
      const fnRes = await fetch(`${supabaseUrl.replace(/\/$/, "")}/functions/v1/govenics-llm-agents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          agentId,
          input,
          companyId: context.companyId || "system",
          userId: context.userId || null,
          provider: context.provider,
          model: context.model,
        }),
      });
      if (fnRes.ok) {
        const j = await fnRes.json();
        return {
          success: true,
          agent: meta,
          executedOn: "supabase-edge-function",
          provider: j.provider,
          model: j.model,
          promptVersion: j.promptVersion,
          latencyMs: j.latencyMs || Date.now() - startedAt,
          usage: j.usage,
          output: j.output,
        };
      }
    } catch {
      // Fall through cleanly to Node.js LLMFactory fallback
    }
  }

  // 3. NODE.JS LLM FACTORY FALLBACK (local dev / before Supabase deploy)
  const prompt = getPromptTemplate(agentId);
  if (!prompt) {
    throw new Error(`No prompt template registered for LLM agent '${agentId}'.`);
  }

  const llmResult = await LLMFactory.invokeStructured({
    agentId,
    systemPrompt: prompt.systemPrompt,
    userPrompt: prompt.buildUserPrompt(input),
    input,
    provider: context.provider,
    model: context.model,
    temperature: prompt.temperature,
  });

  await logExecution({
    companyId: context.companyId,
    userId: context.userId,
    agentId,
    runtime: "supabase-fallback-node",
    provider: llmResult.provider,
    model: llmResult.model,
    latencyMs: llmResult.latencyMs,
    status: "success",
  });

  return {
    success: true,
    agent: meta,
    executedOn: "nodejs-llm-factory-fallback",
    provider: llmResult.provider,
    model: llmResult.model,
    promptVersion: prompt.version,
    latencyMs: llmResult.latencyMs,
    usage: llmResult.usage,
    output: llmResult.data,
  };
}
