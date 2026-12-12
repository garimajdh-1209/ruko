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
  const ext = path.extname(target).toLowerCase();
  const headers = Object.assign({}, SEC_HEADERS, { "Content-Type": MIME[ext] || "application/octet-stream" });
  res.writeHead(200, headers);
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(target).pipe(res);
}

async function runCloudLLM(transcript) {
  const prompt =
    "You are Ruko, India's phone scam detector. Analyse this call transcript for social-engineering scams (even subtle ones without obvious keywords). " +
    "Reply ONLY with valid JSON: {\"level\":\"safe|careful|scam\",\"score\":0-100,\"reason\":\"short plain English explanation\"}.\nTranscript: " +
    String(transcript || "").slice(0, 600);

  if (process.env.GEMINI_API_KEY && typeof fetch === "function") {
    try {
      const r = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(process.env.GEMINI_API_KEY),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json" } })
        }
      );
      if (r.ok) {
        const j = await r.json();
        const txt = j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts[0] && j.candidates[0].content.parts[0].text;
        if (txt) return Object.assign({ provider: "Gemini Flash (Live Cloud Layer 2)" }, JSON.parse(txt));
      }
    } catch (e) { /* fall through */ }
  }

  const openaiUrl = process.env.GROQ_API_KEY
    ? "https://api.groq.com/openai/v1/chat/completions"
    : process.env.OPENAI_API_KEY
      ? "https://api.openai.com/v1/chat/completions"
      : "";
  const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || "";
  const model = process.env.GROQ_API_KEY ? "llama-3.1-8b-instant" : "gpt-4o-mini";

  if (openaiUrl && apiKey && typeof fetch === "function") {
    try {
      const r = await fetch(openaiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
        body: JSON.stringify({ model: model, response_format: { type: "json_object" }, messages: [{ role: "user", content: prompt }] })
      });
      if (r.ok) {
        const j = await r.json();
        const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (txt) return Object.assign({ provider: process.env.GROQ_API_KEY ? "Groq Llama (Live Cloud Layer 2)" : "OpenAI (Live Cloud Layer 2)" }, JSON.parse(txt));
      }
    } catch (e) { /* fall through */ }
  }
  return null;
}

function createServer() {
  return http.createServer(async function (req, res) {
    const urlPath = (req.url || "/").split("?")[0];

    if (urlPath === "/health") {
      return sendJson(res, 200, {
        ok: true,
        service: "ruko-v3",
        llmConnected: !!(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY),
        emailConnected: !!(process.env.RESEND_API_KEY || process.env.CYBER_WEBHOOK_URL),
        escalatedCount: cyberLog.length
      });
    }

    if (urlPath === "/api/analyze-ai" && req.method === "POST") {
      try {
        const body = await readBody(req);
        const cloud = await runCloudLLM(body.transcript || "");
        if (cloud) return sendJson(res, 200, { ok: true, mode: "hybrid-cloud-llm", result: cloud });
        return sendJson(res, 200, { ok: true, mode: "on-device-semantic", result: null });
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

module.exports = { createServer: createServer };
