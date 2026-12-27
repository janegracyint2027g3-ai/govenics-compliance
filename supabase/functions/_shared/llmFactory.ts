// supabase/functions/_shared/llmFactory.ts
// GOVENICS Multi-Provider LLM Factory for Supabase Edge Functions (Deno / TypeScript)
// Supports Google Gemini, OpenAI, Anthropic Claude & Deterministic Safe Fallback.
// API Keys are read strictly from Supabase Secrets (Deno.env.get).

export interface LlmInvokeParams {
  agentId: string;
  systemPrompt: string;
  userPrompt: string;
  input: Record<string, unknown>;
  provider?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LlmInvokeResult {
  provider: string;
  model: string;
  latencyMs: number;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  validJson: boolean;
  data: Record<string, unknown>;
}

const DEFAULT_MODELS: Record<string, string> = {
  vaaya: "vaaya/free",
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-haiku-latest",
};

function stripCodeFences(raw = ""): string {
  const text = String(raw || "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : text;
}

function safeParseJson(raw: string): { parsed: Record<string, unknown>; validJson: boolean } {
  const cleaned = stripCodeFences(raw);
  try {
    return { parsed: JSON.parse(cleaned), validJson: true };
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return { parsed: JSON.parse(cleaned.slice(start, end + 1)), validJson: true };
      } catch {
        // fall through
      }
    }
    return { parsed: { rawText: cleaned }, validJson: false };
  }
}

export function resolveProvider(preferred?: string): string {
  const pref = (preferred || Deno.env.get("LLM_PROVIDER") || "").toLowerCase().trim();
  const hasVaaya = Boolean(Deno.env.get("VAAYA_API_KEY"));
  const hasGemini = Boolean(Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_AI_API_KEY"));
  const hasOpenAI = Boolean(Deno.env.get("OPENAI_API_KEY"));
  const hasAnthropic = Boolean(Deno.env.get("ANTHROPIC_API_KEY"));

  if (pref === "vaaya" && hasVaaya) return "vaaya";
  if (pref === "gemini" && hasGemini) return "gemini";
  if (pref === "openai" && hasOpenAI) return "openai";
  if (pref === "anthropic" && hasAnthropic) return "anthropic";

  if (hasVaaya) return "vaaya";
  if (hasGemini) return "gemini";
  if (hasOpenAI) return "openai";
  if (hasAnthropic) return "anthropic";
  return "fallback";
}

export async function invokeSupabaseLlm(params: LlmInvokeParams): Promise<LlmInvokeResult> {
  const startedAt = Date.now();
  const provider = resolveProvider(params.provider);
  const temperature = params.temperature ?? 0.1;
  const maxTokens = params.maxTokens ?? 2048;

  if (provider === "vaaya") {
    const apiKey = Deno.env.get("VAAYA_API_KEY") || "";
    const baseUrl = (Deno.env.get("VAAYA_BASE_URL") || "https://vaaya.ai/api/llm/v1").replace(/\/$/, "");
    const model = params.model || Deno.env.get("VAAYA_MODEL") || DEFAULT_MODELS.vaaya;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Vaaya AI HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || "";
    const u = json?.usage || {};
    const { parsed, validJson } = safeParseJson(text);
    return {
      provider,
      model,
      latencyMs: Date.now() - startedAt,
      usage: { promptTokens: u.prompt_tokens || 0, completionTokens: u.completion_tokens || 0, totalTokens: u.total_tokens || 0 },
      validJson,
      data: parsed,
    };
  }

  if (provider === "gemini") {
    const apiKey = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_AI_API_KEY") || "";
    const model = params.model || DEFAULT_MODELS.gemini;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
        generationConfig: { temperature, maxOutputTokens: maxTokens, responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const u = json?.usageMetadata || {};
    const { parsed, validJson } = safeParseJson(text);
    return {
      provider,
      model,
      latencyMs: Date.now() - startedAt,
      usage: { promptTokens: u.promptTokenCount || 0, completionTokens: u.candidatesTokenCount || 0, totalTokens: u.totalTokenCount || 0 },
      validJson,
      data: parsed,
    };
  }

  if (provider === "openai") {
    const apiKey = Deno.env.get("OPENAI_API_KEY") || "";
    const model = params.model || DEFAULT_MODELS.openai;
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || "";
    const u = json?.usage || {};
    const { parsed, validJson } = safeParseJson(text);
    return {
      provider,
      model,
      latencyMs: Date.now() - startedAt,
      usage: { promptTokens: u.prompt_tokens || 0, completionTokens: u.completion_tokens || 0, totalTokens: u.total_tokens || 0 },
      validJson,
      data: parsed,
    };
  }

  if (provider === "anthropic") {
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY") || "";
    const model = params.model || DEFAULT_MODELS.anthropic;
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: params.systemPrompt,
        messages: [{ role: "user", content: params.userPrompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.content?.[0]?.text || "";
    const u = json?.usage || {};
    const { parsed, validJson } = safeParseJson(text);
    return {
      provider,
      model,
      latencyMs: Date.now() - startedAt,
      usage: { promptTokens: u.input_tokens || 0, completionTokens: u.output_tokens || 0, totalTokens: (u.input_tokens || 0) + (u.output_tokens || 0) },
      validJson,
      data: parsed,
    };
  }

  return {
    provider: "fallback",
    model: "deterministic-supabase-fallback-v1",
    latencyMs: Date.now() - startedAt,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    validJson: true,
    data: {
      agentId: params.agentId,
      status: "fallback_no_llm_secret",
      requiresLlmReview: true,
      message: "Set GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY in Supabase Edge Function Secrets to enable live LLM inference.",
    },
  };
}
