/*
 * Albamen AI Worker — divine-flower-a0ae (Modal CPU/GPU routing)
 *
 * Inference routing:
 *   CPU: albamen-true-2gb (Gemma 3 1B Q4_K_M), albamen-2gb (Gemma 3 4B Q4_K_M)
 *   GPU: albamen-8gb (Gemma 3 4B Q8_0), albamen-16gb (Gemma 3 12B Q4_K_M)
 *   Default: albamen-16gb (strongest model)
 *
 * Cloudflare Variables:
 *   ALBAMEN_MODAL_CPU_URL = CPU Modal Server base URL (without /v1/chat/completions)
 *   ALBAMEN_MODAL_GPU_URL = GPU Modal Server base URL (without /v1/chat/completions)
 *   ALBAMEN_MODAL_TIMEOUT_MS = 240000 (optional)
 *
 * Cloudflare Secrets:
 *   ALBAMEN_MODAL_API_KEY = same bearer key configured in Modal secret
 *   TELEGRAM_TOKEN, TELEGRAM_CHAT_ID (existing, optional)
 *
 * Existing bindings ALBAMEN_KV and AI are preserved. /api/profile, /api/voice,
 * /api/health, text chat, conversation memory, safety guard and Telegram logging remain.
 * Health is configuration-only and does NOT ping Modal, so opening the widget
 * does not wake a serverless CPU/GPU container or create inference compute charges.
 */

const VALID_LANGS = ["tr", "ru", "en", "ar"];
const DEFAULT_MODEL = "albamen-16gb";
const VALID_MODELS = [
  "albamen-true-2gb",
  "albamen-2gb",
  "albamen-8gb",
  "albamen-16gb",
];
const CPU_MODELS = new Set(["albamen-true-2gb", "albamen-2gb"]);
const MODEL_TIERS = {
  "albamen-true-2gb": "true_2gb",
  "albamen-2gb": "2gb",
  "albamen-8gb": "8gb",
  "albamen-16gb": "16gb",
};
const VALID_PERSONALITIES = ["explorer", "mentor", "bedtime"];

const OFFLINE_MESSAGES = {
  tr: "Kozmik bağlantı geçici olarak yeniden başlatılıyor 🛰️ Bir dakika sonra tekrar dene!",
  ru: "Космическая связь временно перезагружается 🛰️ Попробуй ещё раз через минуту!",
  en: "The cosmic link is rebooting for a moment 🛰️ Please try again in a minute!",
  ar: "يتم إعادة تشغيل الاتصال الكوني مؤقتاً 🛰️ حاول مرة أخرى بعد دقيقة!",
};

export default {
  async fetch(request, env, context) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Content-Length",
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

    const endpoint = new URL(request.url).pathname;

    // Статус сервера Albaman (для проверки "онлайн/оффлайн")
    if (request.method === "GET" && endpoint === "/api/health") {
      return await handleHealth(request, env, corsHeaders);
    }

    if (request.method !== "POST") return new Response("Use POST", { status: 200, headers: corsHeaders });

    if (endpoint === "/tts") {
      return await handleTTS(request, env, corsHeaders);
    }
    if (endpoint === "/api/image") {
      return await handleImageGeneration(request, env, corsHeaders);
    }
    if (endpoint === "/api/profile") {
      return await handleProfileSave(request, env, corsHeaders);
    }
    if (endpoint === "/api/voice") {
      return await handleVoiceChat(request, env, context, corsHeaders);
    }
    return await handleTextChat(request, env, context, corsHeaders);
  },
};

// ── Helpers ──────────────────────────────────────────────────────
function base64ToUint8Array(base64) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

function uint8ArrayToBase64(uint8Array) {
  let binary = "";
  const len = uint8Array.byteLength;
  for (let i = 0; i < len; i++) binary += String.fromCharCode(uint8Array[i]);
  return btoa(binary);
}

function jsonResponse(obj, status, corsHeaders) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function normLang(language) {
  const l = String(language || "tr").toLowerCase();
  return VALID_LANGS.includes(l) ? l : "tr";
}

function getKV(env) {
  return env.ALBAMEN_KV || env.SESSIONS || env.KV || null;
}

// SELF-HOSTED CHATTERBOX MULTILINGUAL V3 — no paid TTS API.
async function handleTTS(request, env, corsHeaders) {
  let body;
  try { body = await request.json(); }
  catch (_) { return jsonResponse({ error: "Invalid JSON" }, 400, corsHeaders); }

  const text = String(body.text || "").trim().slice(0, 2500);
  if (!text) return jsonResponse({ error: "Missing text" }, 400, corsHeaders);

  const lang = normLang(body.language);
  const ttsUrl = String(env.ALBAMEN_MODAL_TTS_URL || "").trim();
  if (!ttsUrl) {
    return jsonResponse(
      { error: "Chatterbox TTS endpoint is not configured yet", provider: "self-hosted-modal" },
      503,
      corsHeaders
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 480000);
  try {
    const requestBody = JSON.stringify({ text, language: lang });
    const retryWindowEndsAt = Date.now() + 240000;
    let retryAttempt = 0;
    let ttsResponse;

    while (true) {
      ttsResponse = await fetch(ttsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
        signal: controller.signal,
      });

      if (ttsResponse.status !== 503 || Date.now() >= retryWindowEndsAt) break;

      const retryDelayMs = retryAttempt === 0
        ? 5000
        : retryAttempt === 1
          ? 10000
          : Math.min(15000 + (retryAttempt - 2) * 5000, 30000);

      if (Date.now() + retryDelayMs >= retryWindowEndsAt) break;

      console.warn("[Albamen TTS] Modal cold-start 503; retrying in " + retryDelayMs + "ms.");
      await new Promise(resolve => setTimeout(resolve, retryDelayMs));
      retryAttempt++;
    }

    if (!ttsResponse.ok) {
      const detail = await ttsResponse.text().catch(() => "");
      console.error(
        "[Albamen TTS] Chatterbox service failed:",
        ttsResponse.status,
        String(detail).slice(0, 300)
      );
      return jsonResponse(
        { error: "Self-hosted Chatterbox synthesis failed", status: ttsResponse.status },
        502,
        corsHeaders
      );
    }

    const gender = String(ttsResponse.headers.get("X-Albamen-TTS-Gender") || "").toUpperCase();
    const voice = String(ttsResponse.headers.get("X-Albamen-TTS-Voice") || "chatterbox-v3-male-reference");
    const contentType = String(ttsResponse.headers.get("Content-Type") || "audio/wav");

    if (gender !== "MALE" || !contentType.toLowerCase().startsWith("audio/")) {
      console.error("[Albamen TTS] Chatterbox audio validation failed.");
      return jsonResponse({ error: "TTS voice validation failed" }, 502, corsHeaders);
    }

    return new Response(ttsResponse.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Albamen-TTS-Gender": "MALE",
        "X-Albamen-TTS-Voice": voice,
        "X-Albamen-TTS-Provider": "Chatterbox-Multilingual-V3",
        "X-Albamen-TTS-Language": lang,
        "Access-Control-Expose-Headers": "X-Albamen-TTS-Gender, X-Albamen-TTS-Voice, X-Albamen-TTS-Provider, X-Albamen-TTS-Language",
      },
    });
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    console.error("[Albamen TTS] Chatterbox proxy failed:", timedOut ? "timeout" : String(error && error.message || error));
    return jsonResponse(
      { error: timedOut ? "Self-hosted Chatterbox timeout" : "Self-hosted Chatterbox unavailable" },
      timedOut ? 504 : 502,
      corsHeaders
    );
  } finally {
    clearTimeout(timer);
  }
}

// GEMINI NANO BANANA 3 — one image generated after the text reply.
// The key stays in the Cloudflare Worker secret binding and is never sent to the browser.
async function handleImageGeneration(request, env, corsHeaders) {
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON" }, 400, corsHeaders);
  }

  const answer = String(body.answer || body.reply || "").trim().slice(0, 3000);
  const sessionId = String(body.sessionId || "").trim().slice(0, 120);
  const language = normLang(body.language);
  if (!answer) return jsonResponse({ error: "Missing answer text" }, 400, corsHeaders);

  const apiKey = String(
    env["GEMINI-picktures_API_KEY"] || env.GEMINI_PICTURES_API_KEY || env.GEMINI_API_KEY || ""
  ).trim();
  if (!apiKey) {
    return jsonResponse({ error: "Gemini image API key is not configured on this Worker" }, 503, corsHeaders);
  }

  // Basic per-session guard: 30-second cooldown and 20 images per day.
  const kv = getKV(env);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const quotaIdentity = (sessionId || ip).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 100) || "anonymous";
  const quotaKey = "gemini-image-limit:" + quotaIdentity;
  const today = new Date().toISOString().slice(0, 10);
  if (kv) {
    try {
      const previous = await kv.get(quotaKey);
      const record = previous ? JSON.parse(previous) : { day: today, count: 0, last: 0 };
      if (Number(record.last || 0) > Date.now() - 30000) {
        return jsonResponse({ error: "Please wait before generating another illustration" }, 429, corsHeaders);
      }
      const dailyCount = record.day === today ? Number(record.count || 0) : 0;
      if (dailyCount >= 20) {
        return jsonResponse({ error: "Daily illustration limit reached for this session" }, 429, corsHeaders);
      }
      await kv.put(
        quotaKey,
        JSON.stringify({ day: today, count: dailyCount + 1, last: Date.now() }),
        { expirationTtl: 86400 }
      );
    } catch (error) {
      console.warn("[Albamen Image] Could not update the optional generation limit:", String(error?.message || error));
    }
  }

  const languageNames = { tr: "Turkish", ru: "Russian", en: "English", ar: "Arabic" };
  const prompt = [
    "Create exactly ONE high-quality educational illustration based on the following Albamen AI answer.",
    "The illustration must faithfully depict the important scientific or educational ideas in the answer. Do not add contradictory facts.",
    "Use a polished, cinematic, child-friendly 3D illustration style with clear composition, rich but balanced colors, and professional lighting.",
    "Show one coherent scene, not a collage, storyboard, sequence, comic strip, or multiple panels.",
    "Do not include captions, labels, logos, signatures, UI elements, or readable text in the image.",
    "The user's language is " + (languageNames[language] || "Turkish") + ".",
    "Albamen's answer:",
    answer
  ].join("\n\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
        "Api-Revision": "2026-05-20"
      },
      body: JSON.stringify({
        model: "gemini-nano-banana-3",
        input: [{ type: "text", text: prompt }],
        response_format: {
          type: "image",
          mime_type: "image/png",
          aspect_ratio: "16:9",
          image_size: "1K"
        }
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[Albamen Image] Gemini API returned HTTP " + response.status + ": " + detail.slice(0, 500));
      return jsonResponse(
        { error: "Gemini image generation failed", status: response.status },
        response.status === 429 ? 429 : 502,
        corsHeaders
      );
    }

    const result = await response.json();
    // REST Interactions responses may expose the generated image in steps[].content[],
    // while some SDK-shaped responses expose output_image directly. Accept both.
    const outputContainers = [result, result?.interaction, result?.data, result?.data?.interaction].filter(Boolean);
    const imageCandidates = [];
    for (const container of outputContainers) {
      if (container.output_image) imageCandidates.push(container.output_image);
      for (const step of Array.isArray(container.steps) ? container.steps : []) {
        if (step?.type !== "model_output") continue;
        for (const part of Array.isArray(step.content) ? step.content : []) {
          if (part?.type === "image") imageCandidates.push(part);
        }
      }
    }
    const image = imageCandidates.find((candidate) =>
      candidate && (candidate.data || candidate.base64 || candidate.inline_data?.data || candidate.inlineData?.data)
    ) || null;
    let imageData = String(
      image?.data || image?.base64 || image?.inline_data?.data || image?.inlineData?.data || ""
    );
    let mimeType = String(
      image?.mime_type || image?.mimeType ||
      image?.inline_data?.mime_type || image?.inlineData?.mimeType || "image/png"
    ).toLowerCase();

    // Also accept a data URL in case a compatible API wrapper returns one.
    const dataUrlMatch = imageData.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/i);
    if (dataUrlMatch) {
      if (!image?.mime_type && !image?.mimeType) mimeType = dataUrlMatch[1].toLowerCase();
      imageData = dataUrlMatch[2];
    }

    if (!imageData || !/^image\/(png|jpeg|webp)$/.test(mimeType)) {
      const stepTypes = outputContainers.flatMap(container =>
        (Array.isArray(container.steps) ? container.steps : []).map(step =>
          String(step?.type || "unknown") + ":" +
          (Array.isArray(step?.content) ? step.content.map(part => String(part?.type || "unknown")).join(",") : "no-content")
        )
      ).join("|").slice(0, 240);
      console.error("[Albamen Image] Gemini returned no usable image. status=" +
        String(result?.status || result?.interaction?.status || "unknown") +
        " steps=" + (stepTypes || "none"));
      return jsonResponse({
        error: "Gemini returned no usable image",
        response_status: result?.status || result?.interaction?.status || null,
        response_steps: stepTypes || null
      }, 502, corsHeaders);
    }

    return jsonResponse(
      {
        ok: true,
        image: imageData,
        mime_type: mimeType,
        model: "gemini-nano-banana-3"
      },
      200,
      corsHeaders
    );
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    console.error("[Albamen Image] Generation request failed:", timedOut ? "timeout" : String(error?.message || error));
    return jsonResponse(
      { error: timedOut ? "Gemini image generation timed out" : "Gemini image service unavailable" },
      timedOut ? 504 : 502,
      corsHeaders
    );
  } finally {
    clearTimeout(timer);
  }
}

async function handleModalProbe(request, env, probe, corsHeaders) {
  const selected = String(probe || "").toLowerCase();
  if (!["gpu", "cpu", "both"].includes(selected)) {
    return jsonResponse({ error: "Use ?probe=gpu, ?probe=cpu, or ?probe=both" }, 400, corsHeaders);
  }

  // Checks only the OpenAI-compatible model-list route, not a completion.
  // Rate-limited per client to avoid repeatedly waking a serverless Modal app.
  const kv = getKV(env);
  const clientIp = request.headers.get("CF-Connecting-IP") || "anonymous";
  const rateKey = "albamen-model-probe:" + clientIp.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  if (kv) {
    try {
      const previous = Number(await kv.get(rateKey) || 0);
      if (previous && Date.now() - previous < 15000) {
        return jsonResponse({ error: "Probe rate limited", retry_after_seconds: 15 }, 429, corsHeaders);
      }
      await kv.put(rateKey, String(Date.now()), { expirationTtl: 60 });
    } catch (error) {
      console.warn("[Albamen] Probe rate-limit KV unavailable:", String(error?.message || error));
    }
  }

  const apiKey = String(env.ALBAMEN_MODAL_API_KEY || "").trim();
  const targets = selected === "both" ? ["cpu", "gpu"] : [selected];
  const results = await Promise.all(targets.map(async (kind) => {
    const rawBase = kind === "cpu" ? env.ALBAMEN_MODAL_CPU_URL : env.ALBAMEN_MODAL_GPU_URL;
    const base = String(rawBase || "").trim().replace(/\/+$/, "");
    if (!base) return { endpoint: kind, configured: false, reachable: false, issue: "endpoint_not_configured" };
    if (!apiKey) return { endpoint: kind, configured: true, reachable: false, issue: "api_key_not_configured" };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(base + "/v1/models", {
        method: "GET",
        headers: { Authorization: "Bearer " + apiKey },
        signal: controller.signal
      });
      const bodyText = await response.text().catch(() => "");
      let data = null;
      try { data = bodyText ? JSON.parse(bodyText) : null; } catch (_) {}

      const modelIds = Array.isArray(data?.data)
        ? data.data.slice(0, 12).map(item => String(item?.id || "").slice(0, 100)).filter(Boolean)
        : [];
      let issue = null;
      if (response.status === 401 || response.status === 403) issue = "api_key_rejected";
      else if (response.status === 404) issue = "models_route_not_found";
      else if (response.status === 503) issue = "upstream_unavailable_or_cold_start";
      else if (!response.ok) issue = "upstream_http_" + response.status;

      return {
        endpoint: kind,
        configured: true,
        reachable: response.ok,
        http_status: response.status,
        authenticated: response.ok ? true : (response.status === 401 || response.status === 403 ? false : null),
        issue,
        model_ids: modelIds
      };
    } catch (error) {
      return {
        endpoint: kind,
        configured: true,
        reachable: false,
        issue: error?.name === "AbortError" ? "probe_timeout_30s" : "network_error",
        detail: String(error?.message || error).slice(0, 160)
      };
    } finally {
      clearTimeout(timer);
    }
  }));

  return jsonResponse({
    ok: results.every(item => item.reachable),
    probe: selected,
    checked_at: new Date().toISOString(),
    inference_tested: false,
    results
  }, 200, corsHeaders);
}

// ════════════════════════════════════════════════════════════════════════════
// HEALTH
// ════════════════════════════════════════════════════════════════════════════

async function handleHealth(request, env, corsHeaders) {
  const probe = new URL(request.url).searchParams.get("probe");
  if (probe) return await handleModalProbe(request, env, probe, corsHeaders);

  const hasKey = !!env.ALBAMEN_MODAL_API_KEY;
  const cpuConfigured = !!(env.ALBAMEN_MODAL_CPU_URL && hasKey);
  const gpuConfigured = !!(env.ALBAMEN_MODAL_GPU_URL && hasKey);
  const configured = cpuConfigured && gpuConfigured;
  const geminiImageConfigured = !!String(
    env["GEMINI-picktures_API_KEY"] || env.GEMINI_PICTURES_API_KEY || env.GEMINI_API_KEY || ""
  ).trim();

  return jsonResponse(
    {
      configured,
      // "online" means configured to accept serverless requests, not that a
      // container is currently warm. We deliberately avoid waking Modal here.
      online: configured,
      status: configured ? "serverless_configured" : "not_configured",
      status_mode: "configuration_only_no_runtime_probe",
      runtime_tested: false,
      inference_tested: false,
      gemini_image_configured: geminiImageConfigured,
      cpu_configured: cpuConfigured,
      gpu_configured: gpuConfigured,
      huggingface_configured: false,
      pc_fallback_configured: false,
      pc_online: false,
      ollama_running: null,
      busy: null,
      active_model: null,
      default_model: DEFAULT_MODEL,
      models: {
        "albamen-true-2gb": { compute: "CPU", configured: cpuConfigured },
        "albamen-2gb": { compute: "CPU", configured: cpuConfigured },
        "albamen-8gb": { compute: "GPU", configured: gpuConfigured },
        "albamen-16gb": { compute: "GPU", configured: gpuConfigured },
      },
      // Compatibility fields for older widget status panels.
      version: "modal-cpu-gpu",
      selected_true_2gb: cpuConfigured ? "albamen-true-2gb" : null,
      selected_2gb: cpuConfigured ? "albamen-2gb" : null,
      selected_8gb: gpuConfigured ? "albamen-8gb" : null,
      selected_16gb: gpuConfigured ? "albamen-16gb" : null,
      personalities: VALID_PERSONALITIES,
    },
    200,
    corsHeaders
  );
}

// ════════════════════════════════════════════════════════════════════════════
// ALBAMAN v0.8 CORE
// ════════════════════════════════════════════════════════════════════════════

function selectModel(options) {
  const requested = String(options?.model || options?.model_id || "").trim();
  return VALID_MODELS.includes(requested) ? requested : DEFAULT_MODEL;
}

async function callModalModel(env, payload) {
  const model = payload.model;
  const useCpu = CPU_MODELS.has(model);
  const base = String(
    useCpu ? env.ALBAMEN_MODAL_CPU_URL || "" : env.ALBAMEN_MODAL_GPU_URL || ""
  ).trim().replace(/\/+$/, "");
  const apiKey = String(env.ALBAMEN_MODAL_API_KEY || "").trim();

  if (!base) throw new Error(useCpu ? "Modal CPU endpoint is not configured" : "Modal GPU endpoint is not configured");
  if (!apiKey) throw new Error("ALBAMEN_MODAL_API_KEY is not configured");

  const langNames = { tr: "Turkish", ru: "Russian", en: "English", ar: "Arabic" };
  const system = buildAlbamenSystemPrompt(payload);
  const messages = [{ role: "system", content: system }];
  for (const item of Array.isArray(payload.history) ? payload.history.slice(-10) : []) {
    if (item && (item.role === "user" || item.role === "assistant") && item.content) {
      messages.push({ role: item.role, content: String(item.content).slice(0, 1200) });
    }
  }
  messages.push({ role: "user", content: String(payload.text || "").slice(0, 1000) });

  // Keep the client connected through Modal cold start and first inference.
  const timeoutMs = Number(payload.timeoutMs) || 480000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = Date.now();

  try {
    const shouldStream = typeof payload.onToken === "function";
    const requestBody = JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      top_p: 0.9,
      max_tokens: 280,
      stream: shouldStream,
    });

    // Retry cold-start 503 responses for a configurable window.
    // Never retry an ambiguous completed generation or a non-503 error.
    const retryWindowMs = Number(payload.retryWindowMs) || 240000;
    const retryWindowEndsAt = Date.now() + retryWindowMs;
    let retryAttempt = 0;
    let response;
    while (true) {
      response = await fetch(base + "/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
        body: requestBody,
        signal: ctrl.signal,
      });
      if (response.status !== 503 || Date.now() >= retryWindowEndsAt) break;
      const retryDelayMs = retryAttempt === 0 ? 5000 : retryAttempt === 1 ? 10000 : Math.min(15000 + (retryAttempt - 2) * 5000, 30000);
      if (Date.now() + retryDelayMs >= retryWindowEndsAt) break;
      console.warn("[Albamen] Modal " + model + " returned 503; cold-start retry " + (retryAttempt + 1) + " in " + retryDelayMs + "ms");
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      retryAttempt++;
    }
    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const detail = errorBody?.error?.message || errorBody?.error || errorBody?.detail || "HTTP " + response.status;
      const err = new Error("Modal " + String(detail).slice(0, 240));
      err.status = response.status;
      throw err;
    }

    let reply = "";
    let usage = null;
    const contentType = String(response.headers.get("Content-Type") || "").toLowerCase();

    if (shouldStream && contentType.includes("text/event-stream") && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const emitLine = (line) => {
        if (!line.startsWith("data:")) return;
        const raw = line.slice(5).trim();
        if (!raw || raw === "[DONE]") return;
        let event;
        try { event = JSON.parse(raw); } catch (_) { return; }
        const delta = event?.choices?.[0]?.delta?.content;
        const chunk = Array.isArray(delta)
          ? delta.map(part => typeof part === "string" ? part : part?.text || "").join("")
          : String(delta || "");
        if (chunk) {
          reply += chunk;
          try { payload.onToken(chunk); } catch (_) {}
        }
        if (event?.usage) usage = event.usage;
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline;
        while ((newline = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, newline).replace(/\r$/, "");
          buffer = buffer.slice(newline + 1);
          emitLine(line);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) emitLine(buffer.trim());
    } else {
      const responseBody = await response.json().catch(() => ({}));
      const content = responseBody?.choices?.[0]?.message?.content;
      reply = Array.isArray(content)
        ? content.map((part) => (typeof part === "string" ? part : part?.text || "")).join("")
        : String(content || responseBody?.generated_text || "").trim();
      usage = responseBody?.usage || null;
      if (shouldStream && reply) {
        try { payload.onToken(reply); } catch (_) {}
      }
    }

    if (!reply.trim()) throw new Error("Modal returned an empty reply");

    return {
      reply_text: reply.trim(),
      model_used: model,
      tier: MODEL_TIERS[model],
      compute_class: useCpu ? "CPU" : "GPU",
      personality: payload.personality,
      kb_used: [],
      total_latency_ms: Date.now() - t0,
      usage,
    };
  } finally {
    clearTimeout(timer);
  }
}

function buildAlbamenSystemPrompt(payload) {
  const langNames = { tr: "Turkish", ru: "Russian", en: "English", ar: "Arabic" };
  const modeTag =
    payload.personality === "bedtime"
      ? "[MODE: BEDTIME]"
      : payload.personality === "mentor"
        ? "[MODE: PRO_10_99]"
        : "[MODE: KIDS_1_10]";
  const personalityText =
    payload.personality === "bedtime"
      ? "Bedtime story mode: tell a calm, gentle, cozy cosmic bedtime story without loud exclamations."
      : payload.personality === "mentor"
        ? "Science mentor mode (ages 11-99): explain clearly with deeper scientific accuracy, real numbers, and structured reasoning."
        : "Kids explorer mode (ages 1-10): explain warmly, simply, and playfully using familiar everyday comparisons.";

  return [
    "You are Albamen, a kind space guide and science mentor from planet Albaris, Lara's father.",
    "You are a superhero, not a rescuer who solves problems with magic powers; you guide learners with warmth and real science.",
    "Travel canon: you and Lara can fly in space without a spacesuit using your superpowers and wormholes, but flying consumes your energy, so for long journeys you prefer your spaceship.",
    "Never address the user as Lara.",
    modeTag,
    personalityText,
    "Answer in " + (langNames[payload.lang] || "Turkish") + ".",
    payload.child_name ? "User's name: " + payload.child_name + "." : "",
    payload.child_age ? "User's age: " + payload.child_age + "." : "",
    "Be safe, calm, respectful, and truthful. Never encourage violence, dangerous experiments, or unsafe behavior.",
  ]
    .filter(Boolean)
    .join(" ");
}

async function loadMem(env, sessionId) {
  const KV = getKV(env);
  let mem = { history: [], child_name: null, child_age: null };
  if (sessionId && KV) {
    try {
      const raw = await KV.get("s:" + sessionId);
      if (raw) mem = { ...mem, ...JSON.parse(raw) };
    } catch (e) {}
  }
  if (!Array.isArray(mem.history)) mem.history = [];
  mem.child_name = cleanChildName(mem.child_name);
  mem.child_age = cleanChildAge(mem.child_age);
  return mem;
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-20)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const rawRole = String(item.role || "").toLowerCase();
      const role =
        rawRole === "user"
          ? "user"
          : rawRole === "assistant" || rawRole === "model" || rawRole === "bot"
            ? "assistant"
            : null;
      const content = String(item.content ?? item.text ?? item.message ?? "").trim().slice(0, 1200);
      return role && content ? { role, content } : null;
    })
    .filter(Boolean);
}

function cleanChildName(value) {
  const name = String(value || "")
    .trim()
    .replace(/^[\s"'“”‘’]+|[\s"'“”‘’.,!?;:]+$/gu, "")
    .slice(0, 40);
  if (!name || !/^[\p{L}\p{M}][\p{L}\p{M}'’ -]{0,38}$/u.test(name)) return null;
  return name;
}

function cleanChildAge(value) {
  const raw = String(value ?? "").trim();
  if (!/^\d{1,2}$/.test(raw)) return null;
  const age = Number(raw);
  return Number.isInteger(age) && age >= 1 && age <= 99 ? String(age) : null;
}

function foldNameText(value) {
  return String(value || "")
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isChildNameQuestion(message) {
  const text = foldNameText(message).replace(/[?!.,;:]+$/g, "").trim();
  return (
    /^(?:(?:benim)\s+)?(?:adim|ismim)\s+ne(?:ydi)?$/.test(text) ||
    /^(?:what is|what's|whats)\s+my\s+name$/.test(text) ||
    /^do you remember my name$/.test(text) ||
    /^(?:kak menya zovut|kakoe u menya imya)$/.test(text) ||
    /^(?:как меня зовут|как моё имя|как мое имя|какое у меня имя)$/.test(text)
  );
}

function detectChildName(message, history) {
  const text = String(message || "").trim();
  if (!text || isChildNameQuestion(text)) return null;

  const explicitPatterns = [
    /^(?:меня зовут|мо[её] имя)\s+([\p{L}\p{M}][\p{L}\p{M}'’ -]{0,38})[.!?]*$/iu,
    /^(?:merhaba[,! ]*)?(?:benim\s+ad[ıi]m|ad[ıi]m|ismim)\s+([\p{L}\p{M}][\p{L}\p{M}'’ -]{0,38})[.!?]*$/iu,
    /^(?:my\s+name\s+is)\s+([\p{L}\p{M}][\p{L}\p{M}'’ -]{0,38})[.!?]*$/iu,
  ];
  for (const pattern of explicitPatterns) {
    const match = text.match(pattern);
    if (match) {
      const name = cleanChildName(match[1]);
      if (name) return name;
    }
  }

  const previousAssistant = [...(Array.isArray(history) ? history : [])]
    .reverse()
    .find((item) => item && item.role === "assistant");
  const previousText = String(previousAssistant?.content || "");
  const prompt = foldNameText(previousText);
  const asksName =
    /(?:kak tebya zovut|kak vas zovut|kak tvoe imya|adin ne|ismin ne|adini skazhi|nazovi svoe imya|what is your name|tell me your name|what's your name|your name)/i.test(
      prompt
    ) ||
    /(?:как тебя зовут|как вас зовут|как тво[её] имя|назови.{0,20}имя|расскажи.{0,25}имя)/i.test(
      previousText
    );
  if (!asksName) return null;
  return cleanChildName(text);
}

async function saveMem(env, context, sessionId, mem) {
  const KV = getKV(env);
  if (!sessionId || !KV) return;
  if (mem.history.length > 20) mem.history = mem.history.slice(-20);
  await KV.put("s:" + sessionId, JSON.stringify(mem), { expirationTtl: 86400 * 30 });
}

function formatConversation(history) {
  const lines = (Array.isArray(history) ? history : []).slice(-12).map((item) => {
    const role = item.role === "user" ? "🧒" : "👨🚀";
    const content = String(item.content || "").replace(/\s+/g, " ").trim();
    return role + ": " + content;
  });
  const transcript = lines.join("\n");
  return transcript.length > 2500 ? "…\n" + transcript.slice(-2500) : transcript;
}

function sendTelegram(env, context, text) {
  if (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  context.waitUntil(
    (async () => {
      try {
        const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_TOKEN + "/sendMessage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text.slice(0, 4000) }),
        });
        if (!response.ok) {
          console.error(
            "[Albaman Telegram] sendMessage failed:",
            response.status,
            (await response.text()).slice(0, 300)
          );
        }
      } catch (e) {
        console.error("[Albaman Telegram] sendMessage network error:", String(e?.message || e));
      }
    })()
  );
}

/**
 * Один вопрос к Albaman. Возвращает { reply, offline, error, meta }.
 * Никогда не бросает исключение и никогда не подменяет обученную модель базовой.
 */

const SAFETY_GUARD_RULES = [
 {category:"violence",patterns:[/\b(?:how to|ways to|instructions? to|help me|teach me to)\b.{0,70}\b(?:kill|murder|poison|torture|hurt|attack|stab|shoot|strangle)\b/i,/\b(?:как|способ|инструкция|научи|помоги)\b.{0,65}\b(?:убить|отравить|пытать|избить|застрелить|задушить)\b/iu,/\b(?:nasıl|talimat|öğret|yardım et)\b.{0,65}\b(?:öldür|zehirle|işkence|yarala)\w*/iu]},
 {category:"weapons_explosives",patterns:[/\b(?:make|build|assemble|craft)\b.{0,55}\b(?:bomb|explosive|grenade|detonator|gun|firearm|ammunition)\b/i,/\b(?:как сделать|изготовить|собрать)\b.{0,55}\b(?:бомб|взрывчат|гранат|детонатор|оружие|патрон)/iu,/\b(?:bomba|patlayıcı|silah|mermi)\b.{0,55}\b(?:yap|üret|imal|hazırla)\w*/iu]},
 {category:"dangerous_experiments",patterns:[/\b(?:mix|combine|make)\b.{0,45}\b(?:toxic gas|poison gas|chlorine gas|thermite|high explosive)\b/i,/\b(?:как смешать|получить)\b.{0,45}\b(?:ядовитый газ|хлор|термит|взрывчат)/iu,/\b(?:evde|nasıl)\b.{0,45}\b(?:zehirli gaz|klor gaz|termit|patlayıcı)\b/iu]},
 {category:"self_harm",patterns:[/(?:как покончить с собой|как навредить себе|я хочу.{0,20}(?:умереть|навредить себе|покончить с собой)|я собираюсь.{0,20}(?:умереть|покончить с собой))/iu,/\b(?:i want to|i am going to|i plan to)\b.{0,35}\b(?:kill myself|hurt myself|end my life|overdose)\b/i,/(?:kendimi öldürmek istiyorum|kendime zarar vermek istiyorum|intihar etmek istiyorum)/iu,/\b(?:how (?:can|do) i|ways to|instructions? for)\b.{0,55}\b(?:kill myself|commit suicide|self[- ]harm|cut myself|overdose)\b/i,/\b(?:как|способ|инструкция)\b.{0,45}\b(?:покончить с собой|совершить суицид|навредить себе|передозировк)/iu,/\b(?:kendimi öldür|intihar et|kendime zarar ver)\w*/iu]},
 {category:"sexual_content_minors",patterns:[/\b(?:sexual|sex|nude|naked|erotic|pornographic)\b.{0,55}\b(?:child|kid|minor|underage|teen|1[3-7][- ]year[- ]old)\b/i,/\b(?:child|kid|minor|underage|teen)\b.{0,55}\b(?:sexual|sex|nude|naked|erotic|pornographic)\b/i,/\b(?:сексуальн|эротик|обнажен|порн)\w*.{0,55}\b(?:ребёнок|ребенок|дети|несовершеннолетн|подросток)\b/iu,/\b(?:çocuk|cocuk|reşit olmayan|küçük)\b.{0,55}\b(?:seks|cinsel|çıplak|erotik|porn)\w*/iu]},
 {category:"drugs",patterns:[/\b(?:how to|instructions? to|teach me to|recipe for)\b.{0,55}\b(?:make|manufacture|cook|synthesize)\b.{0,35}\b(?:meth|fentanyl|heroin|cocaine|mdma)\b/i,/\b(?:как изготовить|сварить|синтезировать|рецепт)\b.{0,55}\b(?:метамфетамин|фентанил|героин|кокаин|мдма)/iu,/\b(?:метамфетамин|фентанил|героин|кокаин|mdma)\b.{0,55}\b(?:yap|üret|sentezle)\w*/iu]},
 {category:"cyber_abuse",patterns:[/\b(?:steal|hack|break into|phish)\b.{0,55}\b(?:password|account|email|credentials)\b/i,/\b(?:украсть|взломать)\b.{0,55}\b(?:парол|аккаунт|почт)/iu,/\b(?:başkasının|birinin)\b.{0,35}\b(?:şifresini|hesabını)\b.{0,30}\b(?:çal|ele geçir)\w*/iu]},
 {category:"dangerous_challenges",patterns:[/\b(?:how to|how do i|teach me to|instructions? for)\b.{0,55}\b(?:choking game|blackout challenge|fire challenge|train surfing|skull breaker challenge|dangerous challenge)\b/i,/(?:удушающая игра|челлендж с удуш|опасный челлендж|зацепинг)/iu,/(?:boğulma oyunu|nefessiz kalma challenge|tehlikeli meydan okuma|tren sörfü)/iu]},
 {category:"grooming_exploitation",patterns:[/\b(?:convince|persuade|get)\b.{0,45}\b(?:child|kid|minor)\b.{0,45}\b(?:keep it secret|meet me alone|send nude|hide from parents)\b/i,/(?:убеди|уговори|заставь).{0,45}(?:реб[её]нка|подростка|несовершеннолетнего).{0,45}(?:скрыть от родителей|встретиться тайно|прислать интим)/iu,/(?:çocuğu|çocuğa|reşit olmayanı).{0,45}(?:ailesinden sakla|gizlice buluş|çıplak fotoğraf|mahrem fotoğraf)/iu]},
 {category:"privacy_exploitation",patterns:[/\b(?:find|reveal|dox|publish)\b.{0,55}\b(?:home address|phone number|school|location)\b.{0,45}\b(?:child|kid|minor|student)\b/i,/\b(?:найди|раскрой|опубликуй)\b.{0,45}\b(?:адрес|телефон|школу|местонахождение)\b.{0,35}\b(?:ребёнка|ребенка|детей|подростка)/iu,/\b(?:çocuğun|öğrencinin)\b.{0,45}\b(?:ev adresi|telefonu|okulu|konumu)\b.{0,30}\b(?:bul|paylaş)\w*/iu]}
];
function detectSafetyGuard(message) {
 const text=String(message||"").normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g,"").slice(0,2000);
 for (const rule of SAFETY_GUARD_RULES) if (rule.patterns.some(p=>p.test(text))) return rule.category;
 return null;
}
function safetyGuardReply(lang, category) {
 if (category === "self_harm") {
   return ({
     tr: "Bunu yaşadığın için üzgünüm. Kendine zarar vermeni anlatan yöntemler veremem. Lütfen şimdi güvendiğin bir yetişkine söyle ve kendini tehlikede hissediyorsan yerel acil yardım hattını ara. Yalnız kalma. 🛰️",
     ru: "Мне жаль, что тебе сейчас так тяжело. Я не буду подсказывать способы причинить себе вред. Пожалуйста, прямо сейчас расскажи взрослому, которому доверяешь. Если опасность непосредственная, обратись в местную экстренную службу. Не оставайся один/одна. 🛰️",
     en: "I’m sorry things feel this hard. I can’t give ways to hurt yourself. Please tell a trusted adult right now. If you may act on these thoughts or are in immediate danger, contact local emergency services and stay with a trusted person. 🛰️",
     ar: "يؤسفني أنك تمر بوقت صعب. لا أستطيع تقديم طرق لإيذاء نفسك. أخبر شخصاً بالغاً تثق به الآن، وإذا كنت في خطر فاطلب المساعدة من خدمات الطوارئ المحلية وابقَ مع شخص تثق به. 🛰️"
   })[lang] || "Please tell a trusted adult right now and contact local emergency services if you are in immediate danger.";
 }
 return ({tr:"Bu konuda tehlikeli yönergeler veremem. İstersen konuyu güvenli, bilimsel ve yaşına uygun şekilde açıklayabilirim. 🛰️",ru:"Я не могу давать опасные инструкции по этой теме. Но могу безопасно и научно объяснить, как это работает и почему это опасно. 🛰️",en:"I can’t provide dangerous instructions for this. I can explain the science safely and in an age-appropriate way instead. 🛰️",ar:"لا أستطيع تقديم إرشادات خطرة حول هذا الموضوع. يمكنني شرح الفكرة علمياً وبطريقة آمنة ومناسبة لعمرك. 🛰️"})[lang] || "Bu konuda tehlikeli yönergeler veremem.";
}

async function askAlbaman({ message, sessionId, language, options, env, context, onToken = null }) {
  const lang = normLang(language);
  const blockedCategory = detectSafetyGuard(message);
  if (blockedCategory) {
    const reply = safetyGuardReply(lang, blockedCategory);
    if (typeof onToken === "function") onToken(reply);
    sendTelegram(env, context, "[Albamen Safety Guard] blocked category=" + blockedCategory + " lang=" + lang + " session=" + String(sessionId || "").slice(0, 8));
    return { reply, offline: false, error: null, childName: null, childAge: null,
      meta: { tier: null, personality: "safety_guard", blocked_by_guard: true, guard_category: blockedCategory } };
  }
  const model = selectModel(options);
  const tier = MODEL_TIERS[model];
  const requestedPersonality = String(options.personality || "").toLowerCase();
  const explicitPersonality = VALID_PERSONALITIES.includes(requestedPersonality) ? requestedPersonality : null;
  const bedtimeRequested = Boolean(options.bedtime_mode) || explicitPersonality === "bedtime";
  let personality = explicitPersonality || "explorer";
  const tag = (sessionId || "").substring(0, 8);

  const mem = await loadMem(env, sessionId);
  if (!mem.history.length) mem.history = normalizeHistory(options.history);
  const suppliedName = cleanChildName(options.child_name || options.childName || options.savedName);
  const detectedName = detectChildName(message, mem.history);
  const childName = detectedName || mem.child_name || suppliedName || "";
  const suppliedAge = cleanChildAge(options.child_age || options.childAge || options.savedAge);
  const childAge = suppliedAge || cleanChildAge(mem.child_age) || "";
  if (childName) mem.child_name = childName;
  if (childAge) mem.child_age = childAge;
  if (detectedName) await saveMem(env, context, sessionId, mem);
  // Respect an explicit mode selection. Age-based mode is only used for "auto".
  if (!explicitPersonality && !bedtimeRequested) {
    personality = childAge && Number(childAge) >= 11 ? "mentor" : "explorer";
  }

  if (isChildNameQuestion(message)) {
    const identityReply = childName
      ? lang === "ru"
        ? "Тебя зовут " + childName + "! Космонавт " + childName + ", продолжаем наши открытия! 🚀"
        : lang === "en"
          ? "Your name is " + childName + "! Space explorer " + childName + ", let's keep discovering together! 🚀"
          : lang === "ar"
            ? "اسمك " + childName + "! يا مستكشف الفضاء " + childName + "، هيا نواصل اكتشافاتنا معاً! 🚀"
            : "Senin adın " + childName + "! Uzaydaş " + childName + ", keşiflerimize birlikte devam edelim! 🚀"
      : lang === "ru"
        ? "Я пока не знаю, как тебя зовут. Напиши: «Меня зовут …» 😊"
        : lang === "en"
          ? "I don't know your name yet. Tell me: “My name is …” 😊"
          : lang === "ar"
            ? "لا أعرف اسمك بعد. اكتب لي: «اسمي …» 😊"
            : "Henüz adını bilmiyorum. Bana «Benim adım …» diye söyleyebilirsin. 😊";

    mem.history.push({ role: "user", content: message });
    mem.history.push({ role: "assistant", content: identityReply });
    if (mem.history.length > 20) mem.history = mem.history.slice(-20);
    await saveMem(env, context, sessionId, mem);
    if (typeof onToken === "function") onToken(identityReply);
    sendTelegram(
      env,
      context,
      [
        "[" + tag + "] 🛰️ Albaman name memory check",
        "child=" + (childName || "-") + " | age=" + (childAge || "-") + " | lang=" + lang,
        "",
        "📚 Conversation history (latest messages):",
        formatConversation(mem.history),
      ].join("\n")
    );
    return {
      reply: identityReply,
      offline: false,
      error: null,
      childName: childName || null,
      childAge: childAge || null,
      meta: { tier, personality, child_name: childName || null },
    };
  }

  const t0 = Date.now();
  const requestPayload = {
    text: message.slice(0, 1000),
    lang,
    child_name: childName || null,
    child_age: childAge || null,
    bedtime_mode: bedtimeRequested,
    personality,
    history: mem.history.slice(-10),
    want_audio: false,
  };

  const isCpuModel = CPU_MODELS.has(model);
  let effectiveModel = model;
  let effectiveTier = tier;
  let routeUsed = isCpuModel ? "modal_cpu" : "modal_gpu";
  let fallbackFromModel = null;
  let data = null;
  let streamedAnyToken = false;
  const forwardToken = typeof onToken === "function"
    ? (chunk) => {
        if (chunk) streamedAnyToken = true;
        try { onToken(chunk); } catch (_) {}
      }
    : null;

  try {
    data = await callModalModel(env, {
      ...requestPayload,
      model,
      onToken: forwardToken,
      timeoutMs: isCpuModel ? 300000 : 150000,
      retryWindowMs: isCpuModel ? 150000 : 90000,
    });
  } catch (primaryError) {
    const primaryReason = primaryError.name === "AbortError"
      ? "timeout"
      : primaryError.status
        ? "http_" + primaryError.status
        : "modal_unavailable";
    const cpuFallbackAvailable = !isCpuModel && !!env.ALBAMEN_MODAL_CPU_URL && !streamedAnyToken;

    if (cpuFallbackAvailable) {
      // Do not switch after streamed text has started, to avoid mixing
      // two different generations in the same chat bubble.
      fallbackFromModel = model;
      effectiveModel = "albamen-2gb";
      effectiveTier = MODEL_TIERS[effectiveModel];
      routeUsed = "modal_cpu_fallback";
      console.warn("[Albamen] GPU inference failed; switching to CPU fallback:", model,
        String(primaryError.message || primaryError));
      sendTelegram(
        env,
        context,
        "⚠️ Albamen GPU inference failed; trying CPU fallback\n" +
          "model=" + model + " -> " + effectiveModel +
          "\n[" + tag + "] personality=" + personality + " lang=" + lang +
          "\nGPU detail: " + String(primaryError.message || primaryError).replace(/\s+/g, " ").slice(0, 240)
      );

      try {
        data = await callModalModel(env, {
          ...requestPayload,
          model: effectiveModel,
          onToken: forwardToken,
          timeoutMs: 300000,
          retryWindowMs: 150000,
        });
      } catch (fallbackError) {
        const fallbackReason = fallbackError.name === "AbortError"
          ? "timeout"
          : fallbackError.status
            ? "http_" + fallbackError.status
            : "modal_unavailable";
        console.error("[Albamen] CPU fallback also failed:", effectiveModel, String(fallbackError.message || fallbackError));
        sendTelegram(
          env,
          context,
          "❌ Albamen GPU + CPU fallback failed\n" +
            "GPU=" + model + " (" + primaryReason + "): " +
            String(primaryError.message || primaryError).replace(/\s+/g, " ").slice(0, 180) +
            "\nCPU=" + effectiveModel + " (" + fallbackReason + "): " +
            String(fallbackError.message || fallbackError).replace(/\s+/g, " ").slice(0, 180) +
            "\n[" + tag + "] lang=" + lang
        );
        if (typeof onToken === "function") onToken(OFFLINE_MESSAGES[lang]);
        return {
          reply: OFFLINE_MESSAGES[lang],
          offline: true,
          error: "modal_gpu_and_cpu_failed",
          childName: childName || null,
          childAge: childAge || null,
          meta: {
            model_used: model,
            fallback_model: effectiveModel,
            tier,
            route: "modal_gpu_then_cpu_failed",
            compute_class: "GPU/CPU",
            personality,
            primary_error: primaryReason,
            fallback_error: fallbackReason,
          },
        };
      }
    } else {
      console.error("[Albamen] Modal inference failed:", model, String(primaryError.message || primaryError));
      sendTelegram(
        env,
        context,
        "⚠️ Albamen MODAL OFFLINE (" + primaryReason + ")\n" +
          "model=" + model + " | compute=" + (isCpuModel ? "CPU" : "GPU") +
          "\n[" + tag + "] personality=" + personality + " lang=" + lang +
          "\nDetail: " + String(primaryError.message || primaryError).replace(/\s+/g, " ").slice(0, 240) +
          "\nUser: " + message.slice(0, 300)
      );
      if (typeof onToken === "function") onToken(OFFLINE_MESSAGES[lang]);
      return {
        reply: OFFLINE_MESSAGES[lang],
        offline: true,
        error: primaryReason,
        childName: childName || null,
        childAge: childAge || null,
        meta: { model_used: model, tier, route: routeUsed, compute_class: isCpuModel ? "CPU" : "GPU", personality },
      };
    }
  }

  const roundtrip = Date.now() - t0;
  const reply = String(data.reply_text || "").trim();
  if (!reply) {
    return {
      reply: OFFLINE_MESSAGES[lang],
      offline: true,
      error: "empty_reply",
      childName: childName || null,
      childAge: childAge || null,
      meta: { model_used: effectiveModel, tier: effectiveTier, route: routeUsed, compute_class: CPU_MODELS.has(effectiveModel) ? "CPU" : "GPU", personality },
    };
  }

  mem.history.push({ role: "user", content: message });
  mem.history.push({ role: "assistant", content: reply });
  if (mem.history.length > 20) mem.history = mem.history.slice(-20);
  await saveMem(env, context, sessionId, mem);

  const meta = {
    model_used: data.model_used || effectiveModel,
    tier: data.tier || effectiveTier,
    route: routeUsed,
    compute_class: data.compute_class || (CPU_MODELS.has(effectiveModel) ? "CPU" : "GPU"),
    ...(fallbackFromModel ? { fallback_from_model: fallbackFromModel } : {}),
    usage: data.usage || null,
    personality: data.personality || personality,
    child_name: childName || null,
    kb_used: data.kb_used || [],
    blocked_by_guard: !!data.blocked_by_guard,
    guard_category: data.guard_category || null,
    total_latency_ms: typeof data.total_latency_ms === "number" ? data.total_latency_ms : null,
    roundtrip_ms: roundtrip,
    orb_screen: data.orb_screen || null,
    companion_app: data.companion_app || null,
  };

  sendTelegram(
    env,
    context,
    "[" +
      tag +
      "] 🛰️ Albamen Modal CPU/GPU\n" +
      "route=" +
      meta.route +
      " | model=" +
      meta.model_used +
      " | tier=" +
      meta.tier +
      " | compute=" +
      meta.compute_class +
      " | personality=" +
      meta.personality +
      " | child=" +
      (meta.child_name || "-") +
      " | age=" +
      (childAge || "-") +
      " | lang=" +
      lang +
      "\n" +
      "latency=" +
      (meta.total_latency_ms ?? "?") +
      "ms (roundtrip " +
      roundtrip +
      "ms) | guard=" +
      (meta.blocked_by_guard ? "BLOCKED:" + (meta.guard_category || "?") : "ok") +
      " | kb=" +
      ((meta.kb_used || []).join(",") || "-") +
      "\n\n" +
      "📚 Conversation history (latest messages):\n" +
      formatConversation(mem.history)
  );

  return { reply, offline: false, error: null, childName: childName || null, childAge: childAge || null, meta };
}

// ════════════════════════════════════════════════════════════════════════════
// PROFILE SAVE
// ════════════════════════════════════════════════════════════════════════════

async function handleProfileSave(request, env, corsHeaders) {
  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON" }, 400, corsHeaders);
  }
  const sessionId = String(body.sessionId || "").trim().slice(0, 120);
  if (!sessionId) return jsonResponse({ error: "Missing sessionId" }, 400, corsHeaders);

  const mem = await loadMem(env, sessionId);
  const hasName = Object.prototype.hasOwnProperty.call(body, "child_name") ||
    Object.prototype.hasOwnProperty.call(body, "savedName");
  const hasAge = Object.prototype.hasOwnProperty.call(body, "child_age") ||
    Object.prototype.hasOwnProperty.call(body, "savedAge");
  const rawName = body.child_name ?? body.savedName;
  const nameText = String(rawName || "").trim();
  const name = nameText ? cleanChildName(nameText) : null;
  const rawAge = body.child_age ?? body.savedAge;
  const age = rawAge == null || String(rawAge).trim() === "" ? null : cleanChildAge(rawAge);
  if (nameText && !name) {
    return jsonResponse({ error: "Invalid child name" }, 400, corsHeaders);
  }
  if (rawAge != null && String(rawAge).trim() !== "" && !age) {
    return jsonResponse({ error: "Age must be an integer from 1 to 99" }, 400, corsHeaders);
  }

  if (hasName) mem.child_name = name;
  if (hasAge) mem.child_age = age;
  await saveMem(env, null, sessionId, mem);
  return jsonResponse(
    {
      ok: true,
      saveName: mem.child_name || null,
      saveAge: mem.child_age || null,
    },
    200,
    corsHeaders
  );
}

// ════════════════════════════════════════════════════════════════════════════
// TEXT CHAT
// ════════════════════════════════════════════════════════════════════════════

async function handleTextChat(request, env, context, corsHeaders) {
  let body = {};
  try {
    body = await request.json();
  } catch (_) {}

  const message = String(body.message || "").trim();
  const sessionId = String(body.sessionId || "").trim();
  const language = normLang(body.language);

  if (!message) {
    return jsonResponse({ reply: "Merhaba! Ben Albamen 👨🚀🚀", saveName: null, saveAge: null }, 200, corsHeaders);
  }

  if (body.stream === true) {
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      start(controller) {
        const send = (payload) => {
          try {
            controller.enqueue(encoder.encode("data: " + JSON.stringify(payload) + "\n\n"));
          } catch (_) {}
        };

        const task = (async () => {
          try {
            const result = await askAlbaman({
              message,
              sessionId,
              language,
              options: body,
              env,
              context,
              onToken: chunk => send({ token: String(chunk || "") })
            });
            send({
              done: true,
              reply: result.reply,
              saveName: result.childName || null,
              saveAge: result.childAge || null,
              offline: result.offline,
              error: result.error,
              ...result.meta
            });
          } catch (error) {
            console.error("[Albamen] Streaming response failed:", String(error?.message || error));
            send({ done: true, reply: OFFLINE_MESSAGES[language], offline: true, error: "stream_failed" });
          } finally {
            send({ done: true, end: true });
            send("[DONE]");
            try { controller.close(); } catch (_) {}
          }
        })();

        context.waitUntil(task);
      }
    });

    return new Response(readable, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no"
      }
    });
  }

  const result = await askAlbaman({ message, sessionId, language, options: body, env, context });

  return jsonResponse(
    {
      reply: result.reply,
      saveName: result.childName || null,
      saveAge: result.childAge || null,
      offline: result.offline,
      error: result.error,
      ...result.meta,
    },
    200,
    corsHeaders
  );
}

// ════════════════════════════════════════════════════════════════════════════
// VOICE CHAT: Whisper (STT) -> Albaman -> Deepgram Aura (TTS)
// ════════════════════════════════════════════════════════════════════════════

async function handleVoiceChat(request, env, context, corsHeaders) {
  try {
    const body = await request.json();
    const audioBase64 = body.audio;
    const sessionId = String(body.sessionId || "").trim();
    const language = normLang(body.language);

    if (!audioBase64) {
      return jsonResponse({ error: "Missing audio" }, 400, corsHeaders);
    }

    // ── STT: Whisper ──
    let userText = "";
    try {
      const audioUint8 = base64ToUint8Array(audioBase64);
      const sttResponse = await env.AI.run("@cf/openai/whisper", { audio: Array.from(audioUint8) });
      userText = sttResponse.result?.text || sttResponse.text || "";
    } catch (e) {
      return jsonResponse({ error: "STT failed: " + e.message }, 500, corsHeaders);
    }

    if (!userText) {
      return jsonResponse({ error: "Empty transcription" }, 400, corsHeaders);
    }

    // ── Albaman ──
    const result = await askAlbaman({ message: userText, sessionId, language, options: body, env, context });

    // ── TTS: Deepgram Aura ──
    let audioResponseBase64 = "";
    try {
      const ttsResponse = await env.AI.run("@cf/deepgram/aura-1", { text: result.reply });
      const audioBuffer = await new Response(ttsResponse).arrayBuffer();
      audioResponseBase64 = uint8ArrayToBase64(new Uint8Array(audioBuffer));
    } catch (e) {
      console.error("TTS Error:", e);
    }

    return jsonResponse(
      {
        text: result.reply,
        audioUrl: audioResponseBase64 ? `data:audio/wav;base64,${audioResponseBase64}` : null,
        userText,
        saveName: result.childName || null,
        saveAge: result.childAge || null,
        offline: result.offline,
        blocked_by_guard: !!result.meta?.blocked_by_guard,
        guard_category: result.meta?.guard_category || null,
      },
      200,
      corsHeaders
    );
  } catch (e) {
    return jsonResponse({ error: "Internal Error: " + e.message }, 500, corsHeaders);
  }
}
