// supabase/functions/govenics-llm-agents/index.ts
// Supabase Edge Function hosting all 16 GOVENICS LLM-Injected GRC Agents
// Deploy with: supabase functions deploy govenics-llm-agents
// Secrets: GEMINI_API_KEY (or OPENAI_API_KEY / ANTHROPIC_API_KEY), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { invokeSupabaseLlm } from "../_shared/llmFactory.ts";
import { SUPABASE_PROMPT_LIBRARY } from "../_shared/promptLibrary.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    if (req.method === "GET") {
      return new Response(
        JSON.stringify({
          success: true,
          runtime: "supabase-edge-function",
          totalLlmAgents: Object.keys(SUPABASE_PROMPT_LIBRARY).length,
          agents: Object.values(SUPABASE_PROMPT_LIBRARY).map((p) => ({
            agentId: p.agentId,
            name: p.name,
            promptId: p.promptId,
            version: p.version,
          })),
        }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ success: false, error: "Method Not Allowed" }), {
        status: 405,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { agentId, input = {}, companyId = "system", userId = null, provider, model } = body || {};

    const promptSpec = SUPABASE_PROMPT_LIBRARY[agentId];
    if (!promptSpec) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Agent '${agentId}' is not a registered Supabase LLM agent. Non-LLM agents run on Vercel.`,
        }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const userPrompt = `Return valid JSON matching this contract:\n${promptSpec.outputContract}\n\nInput Data:\n${JSON.stringify(input, null, 2)}`;

    const llmRes = await invokeSupabaseLlm({
      agentId,
      systemPrompt: promptSpec.systemPrompt,
      userPrompt,
      input,
      provider,
      model,
      temperature: promptSpec.temperature,
    });

    // Non-blocking audit log into Supabase agent_execution_logs
    try {
      const sbUrl = Deno.env.get("SUPABASE_URL");
      const sbKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (sbUrl && sbKey) {
        const sb = createClient(sbUrl, sbKey);
        await sb.from("agent_execution_logs").insert({
          company_id: companyId,
          user_id: userId,
          agent_id: agentId,
          runtime: "supabase",
          provider: llmRes.provider,
          model: llmRes.model,
          prompt_version: promptSpec.version,
          latency_ms: llmRes.latencyMs,
          prompt_tokens: llmRes.usage.promptTokens,
          completion_tokens: llmRes.usage.completionTokens,
          status: "success",
        });
      }
    } catch {
      // Non-blocking telemetry
    }

    return new Response(
      JSON.stringify({
        success: true,
        agentId,
        agentName: promptSpec.name,
        runtime: "supabase-edge-function",
        promptVersion: promptSpec.version,
        provider: llmRes.provider,
        model: llmRes.model,
        latencyMs: llmRes.latencyMs,
        usage: llmRes.usage,
        output: llmRes.data,
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : "Supabase LLM Agent execution error",
      }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
