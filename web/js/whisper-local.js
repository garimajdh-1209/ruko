/*
 * Ruko On-Device Browser Whisper Voice-to-Text (Zero API Keys, 100% Client-Side).
 * Lazy-loads @huggingface/transformers Whisper-Tiny (multilingual) ONLY when
 * Cloud Whisper STT & Chrome Web Speech are unavailable (e.g. Safari, Firefox, Brave, offline Chrome).
 * Captures 16kHz mono PCM directly via AudioContext so it works uniformly across browsers.
 */
(function (root) {
  "use strict";

  const TRANSFORMERS_CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1";
  const MODEL_ID = "onnx-community/whisper-tiny";
  const HALLUCINATION_RE = /^(?:\[.*\]|\(.*\)|thank you\.?|thanks for watching\.?!*|you\.?|bye\.?|subtitles by.*|amara\.org.*|\.+|\s*)$/i;

  let pipelinePromise = null;
  let alive = false;
  let stream = null;
  let ctx = null;
  let proc = null;
  let sliceTimer = null;
  let pcmChunks = [];
  let inFlight = false;
  let finals = "";

  function loadPipeline(onProgress) {
    if (pipelinePromise) return pipelinePromise;
    pipelinePromise = import(TRANSFORMERS_CDN).then(function (mod) {
      if (mod.env) {
        mod.env.allowLocalModels = false;
        mod.env.useBrowserCache = true;
      }
      return mod.pipeline("automatic-speech-recognition", MODEL_ID, {
        dtype: { encoder_model: "fp32", decoder_model_merged: "q4" },
        device: "wasm",
        progress_callback: function (p) {
          if (onProgress && p && typeof p.progress === "number") {
            onProgress(Math.round(p.progress));
          }
        }
      });
    }).catch(function (err) {
      pipelinePromise = null;
      throw err;
    });
    return pipelinePromise;
  }

  function downsampleTo16k(float32, inputRate) {
    if (!inputRate || inputRate === 16000) return float32;
    const ratio = inputRate / 16000;
    const outLen = Math.max(1, Math.round(float32.length / ratio));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(float32.length - 1, Math.floor(i * ratio));
      out[i] = float32[idx];
    }
    return out;
  }

  function concatFloat32(arrays) {
    let total = 0;
    for (let i = 0; i < arrays.length; i++) total += arrays[i].length;
    const out = new Float32Array(total);
    let offset = 0;
    for (let i = 0; i < arrays.length; i++) {
      out.set(arrays[i], offset);
      offset += arrays[i].length;
    }
    return out;
  }

  function rmsEnergy(buf) {
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.sqrt(sum / Math.max(1, buf.length));
  }

  function stop() {
    alive = false;
    inFlight = false;
    pcmChunks = [];
    if (sliceTimer) { clearInterval(sliceTimer); sliceTimer = null; }
    if (proc) { try { proc.disconnect(); } catch (e) {} proc = null; }
    if (ctx) { try { ctx.close(); } catch (e) {} ctx = null; }
    if (stream) {
      stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
      stream = null;
    }
  }

  function start(langCode, cb) {
    stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cb && cb.onError && cb.onError("unsupported");
      return false;
    }
    alive = true;
    finals = "";
    const langShort = String(langCode || "en").toLowerCase().slice(0, 2);
    const whisperLangMap = { en: "english", hi: "hindi", mr: "marathi", ta: "tamil", te: "telugu", bn: "bengali", gu: "gujarati", kn: "kannada" };
    const wLang = whisperLangMap[langShort] || "english";

    cb && cb.onStatus && cb.onStatus("Loading On-Device Whisper AI (one-time ~40MB)…");

    Promise.all([
      navigator.mediaDevices.getUserMedia({ audio: true }),
      loadPipeline(function (pct) {
        if (alive && cb && cb.onStatus) cb.onStatus("Loading On-Device Whisper AI (" + pct + "%)…");
      })
    ]).then(function (pair) {
      if (!alive) {
        pair[0].getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
        return;
      }
      stream = pair[0];
      const transcriber = pair[1];
      const AC = root.AudioContext || root.webkitAudioContext;
      ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      proc = ctx.createScriptProcessor(4096, 1, 1);
      const sampleRate = ctx.sampleRate || 48000;

      proc.onaudioprocess = function (ev) {
        if (!alive) return;
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        pcmChunks.push(copy);

        if (cb && cb.onLevels) {
          const level = Math.min(100, Math.max(12, Math.round(rmsEnergy(copy) * 420)));
          const bars = [];
          for (let i = 0; i < 16; i++) {
            const wave = Math.sin((Date.now() / 160) + i * 0.5) * 0.35 + 0.65;
            bars.push(Math.max(12, Math.min(100, Math.round(level * wave))));
          }
          cb.onLevels(bars);
        }
      };

      src.connect(proc);
      proc.connect(ctx.destination);
      cb && cb.onStatus && cb.onStatus("Live Mic · On-Device Whisper Ready (Speak now!)");

      sliceTimer = setInterval(function () {
        if (!alive || inFlight || !pcmChunks.length) return;
        const batch = pcmChunks;
        pcmChunks = [];
        const raw = concatFloat32(batch);
        if (rmsEnergy(raw) < 0.012) return;
        const audio16k = downsampleTo16k(raw, sampleRate);
        inFlight = true;
        transcriber(audio16k, { language: wLang, task: "transcribe", chunk_length_s: 15 })
          .then(function (out) {
            inFlight = false;
            if (!alive) return;
            const txt = String((out && out.text) || "").replace(/\s+/g, " ").trim();
            if (!txt || HALLUCINATION_RE.test(txt)) return;
            finals += (finals ? " " : "") + txt;
            cb && cb.onText && cb.onText(finals, "");
          })
          .catch(function () { inFlight = false; });
      }, 3200);
    }).catch(function (err) {
      stop();
      const name = err && err.name;
      cb && cb.onError && cb.onError(name === "NotAllowedError" || name === "PermissionDeniedError" ? "not-allowed" : "whisper-load-failed");
    });

    return true;
  }

  root.RukoWhisperLocal = {
    start: start,
    stop: stop
  };
})(window);
