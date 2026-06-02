/* ============================================================================
   ai.js — the brain
   ----------------------------------------------------------------------------
   Talks to a real LLM using YOUR key (kept only in your browser). Supports:
     • Anthropic  (Claude)         — default
     • OpenAI-compatible endpoints — OpenAI, OpenRouter, Together, local proxies…
   Streams tokens so text appears live. Nothing is sent to any mochi server,
   because there isn't one — this is a static app.
   ========================================================================== */

import { Store } from "./state.js";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

export function hasKey() {
  return !!(Store.get("settings").apiKey || "").trim();
}

export function modelLabel() {
  const s = Store.get("settings");
  return s.provider === "anthropic" ? `Claude · ${s.model}` : `${s.model}`;
}

/* Brand voice → a compact instruction block injected into every system prompt.
   This is what keeps outputs on-brand and human instead of generic. */
export function brandContext() {
  const b = Store.get("brand");
  const tone = (b.voice || []).join(", ");
  return [
    `BRAND: ${b.name}. ${b.oneLiner}`,
    `AUDIENCE: ${b.audience}`,
    tone && `TONE OF VOICE: ${tone}.`,
    b.notes && `STYLE NOTES: ${b.notes}`,
    b.avoidWords && `NEVER USE these words/clichés: ${b.avoidWords}.`,
  ].filter(Boolean).join("\n");
}

/* The shared philosophy prepended to every creative tool. */
export const CO_PILOT_RULES = `You are mochi — a sharp, friendly creative co-pilot for a marketing team.
Your job is to AMPLIFY the human's creativity, never replace it. So:
- Offer distinct directions/options, not one "final" answer. Make them genuinely different.
- Sound like the brand below, like a clever human wrote it — specific, fresh, never generic AI filler.
- Be robust to typos, shorthand and messy natural-language briefs; infer intent confidently and proceed.
- Keep the human in control: end longer outputs with 1–2 short "push-your-thinking" questions or unexpected angles they could explore.
- No corporate cliché, no purple prose, no emoji unless the brand voice calls for it.`;

function temp() {
  const c = Number(Store.get("settings").creativity);
  return isNaN(c) ? 0.8 : Math.max(0, Math.min(1, c));
}

/* -------------------------------------------------------------------------
   generate() — core call. Returns the full text; streams via onToken(chunk).
   opts: { system, user, history=[], maxTokens=1600, temperature, onToken }
   history: array of {role:'user'|'assistant', text}
   ------------------------------------------------------------------------- */
export async function generate(opts) {
  const s = Store.get("settings");
  const key = (s.apiKey || "").trim();
  if (!key) throw new Error("NO_KEY");

  const temperature = opts.temperature ?? temp();
  const maxTokens = opts.maxTokens ?? 1600;
  const history = opts.history || [];

  if (s.provider === "anthropic") {
    return callAnthropic({ key, model: s.model, system: opts.system, user: opts.user, history, temperature, maxTokens, onToken: opts.onToken });
  }
  return callOpenAI({ key, baseUrl: s.baseUrl, model: s.model, system: opts.system, user: opts.user, history, temperature, maxTokens, onToken: opts.onToken });
}

/* ---------------------------- Anthropic ---------------------------------- */
async function callAnthropic({ key, model, system, user, history, temperature, maxTokens, onToken }) {
  const messages = [
    ...history.map((m) => ({ role: m.role, content: m.text })),
    { role: "user", content: user },
  ];
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, temperature, stream: true, messages }),
  });
  if (!res.ok) throw await errorFrom(res);

  return readSSE(res, (json) => {
    if (json.type === "content_block_delta" && json.delta?.type === "text_delta") return json.delta.text;
    return "";
  }, onToken);
}

/* ------------------------ OpenAI-compatible ------------------------------ */
async function callOpenAI({ key, baseUrl, model, system, user, history, temperature, maxTokens, onToken }) {
  const url = baseUrl.replace(/\/+$/, "") + "/chat/completions";
  const messages = [
    { role: "system", content: system },
    ...history.map((m) => ({ role: m.role, content: m.text })),
    { role: "user", content: user },
  ];
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature, max_tokens: maxTokens, stream: true, messages }),
  });
  if (!res.ok) throw await errorFrom(res);

  return readSSE(res, (json) => json.choices?.[0]?.delta?.content || "", onToken);
}

/* ------------------------ shared SSE reader ------------------------------ */
async function readSSE(res, pick, onToken) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();                 // keep last partial line
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        const piece = pick(json) || "";
        if (piece) { full += piece; onToken && onToken(piece); }
      } catch { /* ignore keep-alives / partial frames */ }
    }
  }
  return full;
}

async function errorFrom(res) {
  let detail = "";
  try { const j = await res.json(); detail = j.error?.message || j.message || JSON.stringify(j); }
  catch { detail = await res.text().catch(() => ""); }
  const e = new Error(detail || `Request failed (${res.status})`);
  e.status = res.status;
  return e;
}

/* Quick health check used by the Settings "Test connection" button. */
export async function testConnection() {
  const out = await generate({
    system: "You are a connection test. Reply with exactly: ok",
    user: "ping",
    maxTokens: 8,
    temperature: 0,
  });
  return out.toLowerCase().includes("ok");
}

/* Friendly error text for the UI. */
export function explainError(err) {
  if (err.message === "NO_KEY") return "Add your API key in Settings to start generating.";
  if (err.status === 401) return "That API key was rejected. Double-check it in Settings.";
  if (err.status === 404) return "Model not found. Pick a valid model name in Settings.";
  if (err.status === 429) return "Rate limit / quota reached on your account. Try again shortly.";
  if (/Failed to fetch|NetworkError/i.test(err.message)) return "Network/CORS issue reaching the API. Check your connection and key.";
  return err.message || "Something went wrong.";
}
