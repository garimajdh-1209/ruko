/*
 * Ruko v2 Zero-Dependency Server
 * Serves static web/ assets with strict microphone-only permissions policy,
 * plus live /api/cyber-escalate and /api/whatsapp-alert relay endpoints.
 * Works out-of-the-box with ZERO API keys; optional webhooks/email keys activate silent cloud dispatch.
 */
"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

// Auto-load local gitignored .env (zero dependencies) so optional API keys work seamlessly on `node server.js`
(function loadLocalEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, "utf8").split(/\r?\n/).forEach(function (line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) return;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (k && v && !process.env[k]) process.env[k] = v;
  });
})();

const WEB_DIR = path.join(__dirname, "web");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const SEC_HEADERS = {
  "Permissions-Policy": "microphone=(self), geolocation=()",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-cache"
};

const cyberLog = [];
const waLog = [];

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let raw = "";
    req.on("data", function (chunk) {
      raw += chunk;
      if (raw.length > 256 * 1024) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", function () {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (e) { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, Object.assign({}, SEC_HEADERS, { "Content-Type": "application/json; charset=utf-8" }));
  res.end(body);
}

async function forwardWebhook(url, payload) {
  if (!url || typeof fetch !== "function") return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    return r.ok;
  } catch (e) { return false; }
}

async function forwardResendEmail(dossier) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RUKO_FROM_EMAIL;
  if (!key || !from || typeof fetch !== "function") return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key
      },
      body: JSON.stringify({
        from: from,
        to: [dossier.cyberCellEmail],
        subject: dossier.emailSubject,
        text: dossier.emailBody
      })
    });
    return r.ok;
  } catch (e) { return false; }
}

function serveStatic(req, res, urlPath) {
  const clean = (urlPath === "/" ? "/index.html" : urlPath).split("?")[0];
  const full = path.resolve(WEB_DIR, "." + clean);
  if (!full.startsWith(WEB_DIR)) {
    res.writeHead(403, SEC_HEADERS);
    return res.end("Forbidden");
  }
  const target = fs.existsSync(full) && fs.statSync(full).isFile()
    ? full
    : path.join(WEB_DIR, "index.html");
  const stat = fs.statSync(target);
  const ext = path.extname(target).toLowerCase();
  const baseHeaders = Object.assign({}, SEC_HEADERS, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Accept-Ranges": "bytes"
  });

  // Proper HTTP Range streaming (206 Partial Content) required by Safari & iOS for MP3 audio playback
  const rangeHeader = req.headers.range;
  if (rangeHeader && /^bytes=/i.test(rangeHeader)) {
    const parts = rangeHeader.replace(/bytes=/i, "").split("-");
    const start = Math.max(0, parseInt(parts[0], 10) || 0);
    const end = Math.min(stat.size - 1, parts[1] ? parseInt(parts[1], 10) : stat.size - 1);
    if (start > end || start >= stat.size) {
      res.writeHead(416, Object.assign({}, baseHeaders, { "Content-Range": "bytes */" + stat.size }));
      return res.end();
    }
    res.writeHead(206, Object.assign({}, baseHeaders, {
      "Content-Range": "bytes " + start + "-" + end + "/" + stat.size,
      "Content-Length": String(end - start + 1)
    }));
    if (req.method === "HEAD") return res.end();
    return fs.createReadStream(target, { start: start, end: end }).pipe(res);
  }

  res.writeHead(200, Object.assign({}, baseHeaders, { "Content-Length": String(stat.size) }));
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(target).pipe(res);
}

const VALID_SCAM_TYPES = new Set([
  "digital_arrest", "bank_kyc", "upi_collect", "courier_parcel", "prize_lottery",
  "remote_access", "family_emergency", "fake_job_invest", "utility_cut", "extortion_blackmail", "generic"
]);

function normalizeChatUrl(baseUrl) {
  const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean) return "";
  if (/\/chat\/completions$/i.test(clean)) return clean;
  return clean + "/chat/completions";
}

function resolveLLMChain(env) {
  env = env || process.env;
  const chain = [];
  // 1. Generic OpenAI-compatible hackathon slot (takes top priority if provided)
  if (env.LLM_BASE_URL && env.LLM_API_KEY) {
    chain.push({
      kind: "openai-compatible",
      url: normalizeChatUrl(env.LLM_BASE_URL),
      apiKey: env.LLM_API_KEY,
      model: env.LLM_MODEL || "gpt-4o-mini",
      provider: env.LLM_PROVIDER_NAME || "Hackathon Cloud LLM (Layer 3)",
      shortLabel: env.LLM_PROVIDER_NAME || "Hackathon LLM",
      headers: {}
    });
  }
  // 2. Groq Open-Source Flagship Chain (Qwen 3.8 27B ~160ms multilingual -> OpenAI GPT-OSS 120B backup)
  if (env.GROQ_API_KEY) {
    const primary = env.GROQ_MODEL || "qwen/qwen3.8-27b";
    chain.push({
      kind: "openai-compatible",
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: env.GROQ_API_KEY,
      model: primary,
      provider: "Groq Qwen 3.8 (Layer 3 Open-Source)",
      shortLabel: "Groq Qwen 3.8",
      omitResponseFormat: true,
      headers: {}
    });
    if (primary !== "openai/gpt-oss-120b") {
      chain.push({
        kind: "openai-compatible",
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey: env.GROQ_API_KEY,
        model: "openai/gpt-oss-120b",
        provider: "Groq GPT-OSS 120B (Layer 3 Backup)",
        shortLabel: "Groq GPT-OSS 120B",
        omitResponseFormat: true,
        headers: {}
      });
    }
  }
  // 3. OpenRouter Free Models Router ($0 automatic backup)
  if (env.OPENROUTER_API_KEY) {
    const model = env.OPENROUTER_MODEL || "openrouter/free";
    const isFree = model === "openrouter/free" || /:free$/i.test(model);
    chain.push({
      kind: "openai-compatible",
      url: normalizeChatUrl(env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"),
      apiKey: env.OPENROUTER_API_KEY,
      model: model,
      provider: isFree ? "OpenRouter Free (Layer 3 Cloud)" : "OpenRouter (Layer 3 Cloud)",
      shortLabel: isFree ? "OpenRouter Free" : "OpenRouter",
      omitResponseFormat: true,
      headers: {
        "HTTP-Referer": env.OPENROUTER_SITE_URL || "https://garimajdh-1209.github.io/ruko/",
        "X-Title": env.OPENROUTER_APP_NAME || "Ruko Safe Call Shield"
      }
    });
  }
  // 4. Google Gemini
  if (env.GEMINI_API_KEY) {
    const model = env.GEMINI_MODEL || "gemini-2.0-flash";
    chain.push({
      kind: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY),
      apiKey: env.GEMINI_API_KEY,
      model: model,
      provider: "Gemini Flash (Layer 3 Cloud)",
      shortLabel: "Gemini Flash",
      headers: {}
    });
  }
  // 5. OpenAI
  if (env.OPENAI_API_KEY) {
    chain.push({
      kind: "openai-compatible",
      url: "https://api.openai.com/v1/chat/completions",
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL || "gpt-4o-mini",
      provider: "OpenAI (Layer 3 Cloud)",
      shortLabel: "OpenAI",
      headers: {}
    });
  }
  return chain;
}

function resolveLLMConfig(env) {
  const chain = resolveLLMChain(env);
  return chain.length ? chain[0] : null;
}

function parseCloudVerdict(rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) return null;
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) return null;
  try {
    const obj = JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    const levelRaw = String(obj.level || "").toLowerCase().trim();
    const level = levelRaw === "scam" ? "scam" : levelRaw === "careful" ? "careful" : levelRaw === "safe" ? "safe" : null;
    if (!level) return null;
    let score = Number(obj.score);
    if (!Number.isFinite(score)) score = level === "scam" ? 85 : level === "careful" ? 45 : 5;
    score = Math.max(0, Math.min(100, Math.round(score)));
    if (level === "scam" && score < 65) score = 75;
    if (level === "careful" && score < 30) score = 40;
    const rawType = String(obj.type || "generic").toLowerCase().trim();
    const type = VALID_SCAM_TYPES.has(rawType) ? rawType : "generic";
    const reason = String(obj.reason || "").replace(/\s+/g, " ").trim().slice(0, 140) || "AI social-engineering intent check";
    return { level: level, score: score, type: type, reason: reason };
  } catch (e) {
    return null;
  }
}

function buildScamPrompt(transcript) {
  return (
    "You are Ruko, India's live phone-call scam detector (Hindi, English, Hinglish & regional Indian languages). " +
    "Detect social-engineering scams even if they avoid obvious buzzwords (fake police/digital arrest, bank OTP/KYC, UPI collect/QR refund, fake courier/customs, APK/challan phishing, voice-clone relative emergency, sextortion, loan-app harassment, fake stock tips). " +
    "IMPORTANT FALSE-ALARM GUARD: Mark as 'safe' if people are only discussing scam news ('news mein scam ho rahe hain, OTP mat dena'), inviting an in-person bank branch or police station visit with no OTP/link/money ask, returning dinner money, or asking routine family/hostel expenses. " +
    "Allowed types: digital_arrest, bank_kyc, upi_collect, courier_parcel, prize_lottery, remote_access, family_emergency, fake_job_invest, utility_cut, extortion_blackmail, generic. " +
    "Reply ONLY with raw JSON (no markdown): " +
    '{"level":"safe|careful|scam","score":0-100,"type":"<allowed type>","reason":"<under 14 words plain English>"}.\n' +
    "Transcript: " + String(transcript || "").slice(0, 800)
  );
}

async function callSingleLLM(cfg, prompt, timeoutMs) {
  const t0 = Date.now();
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;

  try {
    if (cfg.kind === "gemini") {
      const r = await fetch(cfg.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
        })
      });
      if (!r.ok) return null;
      const j = await r.json();
      const txt = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
      const parsed = parseCloudVerdict(txt);
      if (!parsed) return null;
      return Object.assign(parsed, { provider: cfg.provider, shortLabel: cfg.shortLabel, model: cfg.model, latencyMs: Date.now() - t0 });
    }

    const payload = {
      model: cfg.model,
      temperature: 0.1,
      max_tokens: 800,
      messages: [
        { role: "system", content: "You classify Indian phone call transcripts for scams and return strict JSON only." },
        { role: "user", content: prompt }
      ]
    };
    if (!cfg.omitResponseFormat) payload.response_format = { type: "json_object" };

    const reqHeaders = Object.assign({
      "Content-Type": "application/json",
      "Authorization": "Bearer " + cfg.apiKey
    }, cfg.headers);

    let r = await fetch(cfg.url, {
      method: "POST",
      headers: reqHeaders,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify(payload)
    });
    if (r.status === 429 && Date.now() - t0 < timeoutMs - 2500) {
      await new Promise(function (res) { setTimeout(res, 450); });
      r = await fetch(cfg.url, {
        method: "POST",
        headers: reqHeaders,
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify(payload)
      });
    }
    if (!r.ok) return null;
    const j = await r.json();
    const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    const parsed = parseCloudVerdict(txt);
    if (!parsed) return null;
    return Object.assign(parsed, {
      provider: cfg.provider,
      shortLabel: cfg.shortLabel,
      model: j.model || cfg.model,
      latencyMs: Date.now() - t0
    });
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function runCloudLLM(transcript, env) {
  const chain = resolveLLMChain(env || process.env);
  if (!chain.length || typeof fetch !== "function") return null;
  const clean = String(transcript || "").trim();
  if (!clean) return null;

  const prompt = buildScamPrompt(clean);
  const timeoutMs = Math.max(1500, Math.min(20000, Number((env || process.env).LLM_TIMEOUT_MS || 9000)));
  for (let i = 0; i < chain.length; i++) {
    const res = await callSingleLLM(chain[i], prompt, timeoutMs);
    if (res) return res;
  }
  return null;
}

function normalizeTranscribeUrl(baseUrl) {
  const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean) return "";
  if (/\/audio\/transcriptions$/i.test(clean)) return clean;
  return clean + "/audio/transcriptions";
}

function resolveSTTChain(env) {
  env = env || process.env;
  const chain = [];
  // 1. Generic OpenAI-compatible hackathon STT slot (Wispr/Groq/Whisper proxy)
  if (env.STT_BASE_URL && env.STT_API_KEY) {
    chain.push({
      url: normalizeTranscribeUrl(env.STT_BASE_URL),
      apiKey: env.STT_API_KEY,
      model: env.STT_MODEL || "whisper-large-v3",
      shortLabel: env.STT_PROVIDER_NAME || "Hackathon Whisper"
    });
  }
  // 2. Groq Open-Source Whisper Flagship (whisper-large-v3 -> whisper-large-v3-turbo fallback)
  if (env.GROQ_API_KEY) {
    const primary = env.GROQ_STT_MODEL || "whisper-large-v3";
    chain.push({
      url: "https://api.groq.com/openai/v1/audio/transcriptions",
      apiKey: env.GROQ_API_KEY,
      model: primary,
      shortLabel: "Groq Whisper v3"
    });
    if (primary !== "whisper-large-v3-turbo") {
      chain.push({
        url: "https://api.groq.com/openai/v1/audio/transcriptions",
        apiKey: env.GROQ_API_KEY,
        model: "whisper-large-v3-turbo",
        shortLabel: "Groq Whisper Turbo"
      });
    }
  }
  // 3. OpenAI Whisper
  if (env.OPENAI_API_KEY) {
    chain.push({
      url: "https://api.openai.com/v1/audio/transcriptions",
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_STT_MODEL || "whisper-1",
      shortLabel: "OpenAI Whisper"
    });
  }
  return chain;
}

function resolveSTTConfig(env) {
  const chain = resolveSTTChain(env);
  return chain.length ? chain[0] : null;
}

const WHISPER_NOISE_RE = /^(?:thank you\.?|thanks\.?!*|thanks for watching\.?!*|you\.?|so\.?|um+\.?|uh+\.?|hmm+\.?|bye\.?|okay\.?|yeah\.?|silence\.?|music\.?|\[.*?\]|\(.*?\)|subtitles by.*|amara\.org.*|phone conversation in english.*|\.+|\s*)$/i;

function readRawBody(req, maxBytes) {
  maxBytes = maxBytes || 4 * 1024 * 1024;
  return new Promise(function (resolve, reject) {
    const chunks = [];
    let size = 0;
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        reject(new Error("Audio payload too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () { resolve(Buffer.concat(chunks)); });
    req.on("error", reject);
  });
}

function extForMime(mime) {
  const m = String(mime || "").toLowerCase();
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return { ext: "m4a", mime: "audio/mp4" };
  if (m.includes("ogg")) return { ext: "ogg", mime: "audio/ogg" };
  if (m.includes("wav")) return { ext: "wav", mime: "audio/wav" };
  return { ext: "webm", mime: "audio/webm" };
}

function extractCleanTranscript(payload) {
  if (!payload) return "";
  if (Array.isArray(payload.segments) && payload.segments.length) {
    const kept = payload.segments.filter(function (seg) {
      if (!seg || !String(seg.text || "").trim()) return false;
      const noSpeech = Number(seg.no_speech_prob);
      const logprob = Number(seg.avg_logprob);
      if (Number.isFinite(noSpeech) && noSpeech > 0.68) return false;
      if (Number.isFinite(logprob) && logprob < -1.15 && (!Number.isFinite(noSpeech) || noSpeech > 0.35)) return false;
      return true;
    }).map(function (seg) { return String(seg.text || "").trim(); }).join(" ").replace(/\s+/g, " ").trim();
    if (!kept) return "";
    return WHISPER_NOISE_RE.test(kept) ? "" : kept;
  }
  const raw = String(payload.text || "").replace(/\s+/g, " ").trim();
  return WHISPER_NOISE_RE.test(raw) ? "" : raw;
}

async function callSingleSTT(cfg, audioBuf, contentType, langCode, timeoutMs) {
  const t0 = Date.now();
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;

  try {
    const meta = extForMime(contentType);
    const form = new FormData();
    form.append("file", new Blob([audioBuf], { type: meta.mime }), "call." + meta.ext);
    form.append("model", cfg.model);
    form.append("temperature", "0");
    form.append("response_format", "verbose_json");
    form.append("prompt", "Phone conversation in English, Hindi, or Indian languages.");
    const normLang = String(langCode || "").toLowerCase().slice(0, 2);
    if (/^(mr|ta|te|bn|gu|kn)$/.test(normLang)) form.append("language", normLang);

    const r = await fetch(cfg.url, {
      method: "POST",
      headers: { "Authorization": "Bearer " + cfg.apiKey },
      signal: controller ? controller.signal : undefined,
      body: form
    });
    if (!r.ok) return null;
    const j = await r.json();
    const text = extractCleanTranscript(j);
    return { text: text, provider: cfg.shortLabel, model: cfg.model, latencyMs: Date.now() - t0 };
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function runCloudSTT(audioBuf, contentType, langCode, env) {
  const chain = resolveSTTChain(env || process.env);
  if (!chain.length || !audioBuf || !audioBuf.length || typeof fetch !== "function" || typeof FormData !== "function") return null;
  const timeoutMs = Math.max(2000, Math.min(15000, Number((env || process.env).STT_TIMEOUT_MS || 8000)));
  for (let i = 0; i < chain.length; i++) {
    const res = await callSingleSTT(chain[i], audioBuf, contentType, langCode, timeoutMs);
    if (res) return res;
  }
  return null;
}

function createServer() {
  return http.createServer(async function (req, res) {
    const urlObj = new URL(req.url || "/", "http://localhost");
    const urlPath = urlObj.pathname;

    if (urlPath === "/health") {
      const llm = resolveLLMConfig(process.env);
      const stt = resolveSTTConfig(process.env);
      return sendJson(res, 200, {
        ok: true,
        service: "ruko-v3",
        llmConnected: !!llm,
        llmProvider: llm ? llm.shortLabel : null,
        llmModel: llm ? llm.model : null,
        sttConnected: !!stt,
        sttProvider: stt ? stt.shortLabel : null,
        emailConnected: !!(process.env.RESEND_API_KEY || process.env.CYBER_WEBHOOK_URL),
        escalatedCount: cyberLog.length
      });
    }

    if (urlPath === "/api/transcribe" && req.method === "POST") {
      try {
        const audioBuf = await readRawBody(req, 4 * 1024 * 1024);
        if (!audioBuf.length) return sendJson(res, 400, { ok: false, error: "Empty audio payload" });
        const cfg = resolveSTTConfig(process.env);
        if (!cfg) return sendJson(res, 200, { ok: true, mode: "browser-only", text: "" });
        const lang = urlObj.searchParams.get("lang") || req.headers["x-ruko-lang"] || "";
        const sttRes = await runCloudSTT(audioBuf, req.headers["content-type"], lang, process.env);
        if (sttRes) return sendJson(res, 200, { ok: true, mode: "cloud-stt", text: sttRes.text, provider: sttRes.provider, latencyMs: sttRes.latencyMs });
        return sendJson(res, 200, { ok: true, mode: "stt-fallback", text: "" });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (urlPath === "/api/analyze-ai" && req.method === "POST") {
      try {
        const body = await readBody(req);
        const cfg = resolveLLMConfig(process.env);
        if (!cfg) {
          return sendJson(res, 200, { ok: true, mode: "on-device-semantic", result: null });
        }
        const cloud = await runCloudLLM(body.transcript || "", process.env);
        if (cloud) return sendJson(res, 200, { ok: true, mode: "hybrid-cloud-llm", result: cloud });
        return sendJson(res, 200, { ok: true, mode: "on-device-fallback", provider: cfg.shortLabel, result: null });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (urlPath === "/api/cyber-log" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, count: cyberLog.length, dossiers: cyberLog.slice(0, 25) });
    }

    if (urlPath === "/api/cyber-escalate" && req.method === "POST") {
      try {
        const d = await readBody(req);
        if (!d.caseId || !d.callerNumber) {
          return sendJson(res, 400, { ok: false, error: "caseId and callerNumber required" });
        }
        let channel = "Ruko Local Relay Logged (Zero-Key Mode)";
        if (await forwardResendEmail(d)) {
          channel = "Live Email Dispatched via Resend SMTP Relay";
        } else if (await forwardWebhook(process.env.CYBER_WEBHOOK_URL, d)) {
          channel = "Live Webhook Dispatched to Cyber Cell Endpoint";
        }
        const record = Object.assign({}, d, { receivedAt: new Date().toISOString(), dispatchChannel: channel });
        cyberLog.unshift(record);
        if (cyberLog.length > 50) cyberLog.pop();
        return sendJson(res, 200, {
          ok: true,
          caseId: d.caseId,
          ackId: d.ackId,
          dispatchChannel: channel,
          autoAckReceived: true
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (urlPath === "/api/whatsapp-alert" && req.method === "POST") {
      try {
        const body = await readBody(req);
        let channel = "Client WhatsApp Auto-Trigger Logged";
        if (await forwardWebhook(process.env.WHATSAPP_WEBHOOK_URL, body)) {
          channel = "Live WhatsApp Cloud Webhook Dispatched";
        }
        waLog.unshift(Object.assign({}, body, { receivedAt: new Date().toISOString(), dispatchChannel: channel }));
        if (waLog.length > 50) waLog.pop();
        return sendJson(res, 200, { ok: true, dispatchChannel: channel });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (req.method === "GET" || req.method === "HEAD") {
      return serveStatic(req, res, urlPath);
    }

    res.writeHead(405, SEC_HEADERS);
    res.end("Method Not Allowed");
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 80);
  const srv = createServer();
  srv.listen(port, function () {
    console.log("Ruko v2 listening on http://0.0.0.0:" + port);
  });
}

module.exports = {
  createServer: createServer,
  resolveLLMChain: resolveLLMChain,
  resolveLLMConfig: resolveLLMConfig,
  parseCloudVerdict: parseCloudVerdict,
  runCloudLLM: runCloudLLM,
  resolveSTTConfig: resolveSTTConfig,
  runCloudSTT: runCloudSTT,
  extractCleanTranscript: extractCleanTranscript
};
