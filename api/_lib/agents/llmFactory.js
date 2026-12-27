// api/_lib/agents/llmFactory.js
// GOVENICS Enterprise Multi-Provider LLM Factory (Node.js)
// Supports Google Gemini, OpenAI, Anthropic Claude, and Safe Deterministic Fallback.
// Used by Node.js orchestration & mirrored identically in Supabase Edge Functions (_shared/llmFactory.ts).

const DEFAULT_MODELS = {
  vaaya: process.env.VAAYA_MODEL || "vaaya/free",
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-haiku-latest",
};

const VAAYA_BASE_URL = (process.env.VAAYA_BASE_URL || "https://vaaya.ai/api/llm/v1").replace(/\/$/, "");

function stripCodeFences(raw = "") {
  const text = String(raw || "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : text;
}

function safeParseJson(raw) {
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

export function resolveAvailableProvider(preferred) {
  const pref = (preferred || process.env.LLM_PROVIDER || "").toLowerCase().trim();
  const hasVaaya = Boolean(process.env.VAAYA_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);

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

class VaayaProvider {
  constructor(apiKey, model) {
    this.provider = "vaaya";
    this.apiKey = apiKey;
    this.model = model || DEFAULT_MODELS.vaaya;
  }

  async generate({ systemPrompt, userPrompt, temperature = 0.1, maxTokens = 2048 }) {
    const res = await fetch(`${VAAYA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Vaaya AI API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || "";
    const usage = data?.usage || {};
    return {
      text,
      usage: {
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
      },
    };
  }
}

class GeminiProvider {
  constructor(apiKey, model) {
    this.provider = "gemini";
    this.apiKey = apiKey;
    this.model = model || DEFAULT_MODELS.gemini;
  }

  async generate({ systemPrompt, userPrompt, temperature = 0.1, maxTokens = 2048, jsonMode = true }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(jsonMode ? { responseMimeType: "application/json" } : {}),
      },
    };
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const usage = data?.usageMetadata || {};
    return {
      text,
      usage: {
        promptTokens: usage.promptTokenCount || 0,
        completionTokens: usage.candidatesTokenCount || 0,
        totalTokens: usage.totalTokenCount || 0,
      },
    };
  }
}

class OpenAIProvider {
  constructor(apiKey, model) {
    this.provider = "openai";
    this.apiKey = apiKey;
    this.model = model || DEFAULT_MODELS.openai;
  }

  async generate({ systemPrompt, userPrompt, temperature = 0.1, maxTokens = 2048, jsonMode = true }) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature,
        max_tokens: maxTokens,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`OpenAI API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || "";
    const usage = data?.usage || {};
    return {
      text,
      usage: {
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
      },
    };
  }
}

class AnthropicProvider {
  constructor(apiKey, model) {
    this.provider = "anthropic";
    this.apiKey = apiKey;
    this.model = model || DEFAULT_MODELS.anthropic;
  }

  async generate({ systemPrompt, userPrompt, temperature = 0.1, maxTokens = 2048 }) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Anthropic API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data?.content?.[0]?.text || "";
    const usage = data?.usage || {};
    return {
      text,
      usage: {
        promptTokens: usage.input_tokens || 0,
        completionTokens: usage.output_tokens || 0,
        totalTokens: (usage.input_tokens || 0) + (usage.output_tokens || 0),
      },
    };
  }
}

class DeterministicFallbackProvider {
  constructor() {
    this.provider = "fallback";
    this.model = "deterministic-grc-fallback-v1";
  }

  async generate({ agentId, input }) {
    return {
      text: JSON.stringify({
        agentId: agentId || "UNKNOWN",
        status: "fallback_no_llm_key",
        requiresLlmReview: true,
        summary: "No live LLM API key configured in this environment. Configure GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY in Supabase Secrets to enable live LLM inference.",
        inputPreview: Object.keys(input || {}),
      }),
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}

export class LLMFactory {
  static create({ provider, model } = {}) {
    const resolved = resolveAvailableProvider(provider);
    if (resolved === "vaaya") {
      return new VaayaProvider(process.env.VAAYA_API_KEY, model);
    }
    if (resolved === "gemini") {
      return new GeminiProvider(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY, model);
    }
    if (resolved === "openai") {
      return new OpenAIProvider(process.env.OPENAI_API_KEY, model);
    }
    if (resolved === "anthropic") {
      return new AnthropicProvider(process.env.ANTHROPIC_API_KEY, model);
    }
    return new DeterministicFallbackProvider();
  }

  static async invokeStructured({
    agentId,
    systemPrompt,
    userPrompt,
    input,
    provider,
    model,
    temperature = 0.1,
    maxTokens = 2048,
  }) {
    const startedAt = Date.now();
    const client = LLMFactory.create({ provider, model });
    const rawResult = await client.generate({
      agentId,
      input,
      systemPrompt,
      userPrompt,
      temperature,
      maxTokens,
      jsonMode: true,
    });
    const { parsed, validJson } = safeParseJson(rawResult.text);
    return {
      provider: client.provider,
      model: client.model,
      latencyMs: Date.now() - startedAt,
      usage: rawResult.usage,
      validJson,
      data: parsed,
    };
  }
}
