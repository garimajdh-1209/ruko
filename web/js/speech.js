/* Speech & Audio layer: Studio Neural Indian MP3 playback (offline-first, 8 languages) + Web Speech ASR/TTS + Live Mic Waveform + Ringtone. */
(function (root) {
  "use strict";
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const synth = root.speechSynthesis;

  let rec = null;
  let keepAlive = false;
  let muted = false; // true while Ruko itself is speaking, so it never hears itself
  let voices = [];
  let currentAudio = null;
  let speechRate = 1.0;

  function setRate(r) { speechRate = Math.max(0.75, Math.min(1.2, Number(r) || 1.0)); }

  let micStream = null;
  let meterCtx = null;
  let analyser = null;
  let meterRaf = null;
  let ringTimer = null;
  let ringCtx = null;
  let audioUnlocked = false;
  let serverRecAlive = false;
  let serverRecStream = null;
  let serverMediaRec = null;
  let serverSliceTimer = null;

  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  let sharedAudio = null;
  let clipRunId = 0;

  /** Unlock WebAudio + reusable HTML5 Audio on first user gesture so iOS Safari never blocks delayed warnings. */
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      if (!sharedAudio) {
        sharedAudio = new Audio();
        sharedAudio.preload = "auto";
        sharedAudio.playsInline = true;
        sharedAudio.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
        const p = sharedAudio.play();
        if (p && typeof p.then === "function") p.then(function () { sharedAudio.pause(); }).catch(function () {});
      }
      const AC = root.AudioContext || root.webkitAudioContext;
      if (AC) {
        ringCtx = ringCtx || new AC();
        if (ringCtx.state === "suspended") ringCtx.resume().catch(function () {});
        const buf = ringCtx.createBuffer(1, 1, 22050);
        const src = ringCtx.createBufferSource();
        src.buffer = buf;
        src.connect(ringCtx.destination);
        src.start(0);
      }
    } catch (e) { /* optional */ }
  }

  function pickRecordMime() {
    if (!root.MediaRecorder || typeof root.MediaRecorder.isTypeSupported !== "function") return "";
    const prefs = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    for (let i = 0; i < prefs.length; i++) {
      if (root.MediaRecorder.isTypeSupported(prefs[i])) return prefs[i];
    }
    return "";
  }

  function canRecord() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && root.MediaRecorder);
  }

  function pickVoice(lang) {
    const norm = String(lang || "hi-IN").replace("_", "-").toLowerCase();
    const base = norm.slice(0, 2);
    const matching = voices.filter(function (v) {
      const vl = v.lang.replace("_", "-").toLowerCase();
      return vl === norm || vl.slice(0, 2) === base;
    });
    // Prefer warm human-sounding Neural/Natural/Google/Apple voices; never force English TTS on non-English scripts
    return (
      matching.find(function (v) { return /(neural|natural|google|neerja|swara|lekha|rishi|pallavi|aarohi|shruti|tanishaa|dhwani|sapna)/i.test(v.name); }) ||
      matching.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === norm; }) ||
      matching[0] ||
      (base === "en" ? voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === "en-in"; }) : null) ||
      null
    );
  }

  function isElectron() {
    return /Electron/i.test(navigator.userAgent || "");
  }

  function supported() { return !!SR && !isElectron(); }
  function canSpeak() { return true; } // Neural MP3s always work even without speechSynthesis

  /** Play pre-generated studio human-like Indian Neural MP3 clip (offline-ready), falling back to TTS only on load failure. */
  function playClip(langCode, clipKey, fallbackText, locale) {
    return new Promise(function (resolve) {
      stopSpeaking();
      const myRun = ++clipRunId;
      const src = "audio/" + encodeURIComponent(langCode || "hi") + "/" + encodeURIComponent(clipKey) + ".mp3";
      const audio = sharedAudio || new Audio();
      sharedAudio = audio;
      currentAudio = audio;
      audio.onended = null;
      audio.onerror = null;
      audio.src = src;
      audio.currentTime = 0;
      audio.playbackRate = speechRate;
      muted = true;
      let settled = false;
      const done = function (usedFallback) {
        if (settled) return;
        settled = true;
        if (currentAudio === audio && myRun === clipRunId) currentAudio = null;
        if (usedFallback && myRun === clipRunId) {
          say(fallbackText, locale).then(resolve);
        } else {
          if (myRun === clipRunId) setTimeout(function () { if (myRun === clipRunId) muted = false; resolve(); }, 250);
          else resolve();
        }
      };
      audio.onended = function () { done(false); };
      audio.onerror = function () { done(myRun === clipRunId); };
      setTimeout(function () { done(false); }, 18000);
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          // AbortError happens when user rapidly starts a newer clip — never fall back to robot TTS
          if (err && err.name === "AbortError") done(false);
          else done(myRun === clipRunId);
        });
      }
    });
  }

  /** Speak arbitrary dynamic text with the warmest available voice; resolves when finished. */
  function say(text, lang) {
    return new Promise(function (resolve) {
      if (!synth || !text) { muted = false; return resolve(); }
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || "hi-IN";
      const v = pickVoice(u.lang);
      if (v) u.voice = v;
      u.rate = Math.max(0.8, Math.min(1.15, 0.94 * speechRate));
      u.pitch = 1.0;
      muted = true;
      let done = false;
      let started = false;
      let startTimer = null;
      let maxTimer = null;
      const finish = function () {
        if (done) return;
        done = true;
        if (startTimer) clearTimeout(startTimer);
        if (maxTimer) clearTimeout(maxTimer);
        setTimeout(function () { muted = false; resolve(); }, 220);
      };
      u.onstart = function () {
        started = true;
        if (startTimer) { clearTimeout(startTimer); startTimer = null; }
      };
      u.onend = finish;
      u.onerror = finish;
      // If TTS engine doesn't start speaking within 900ms (e.g., Electron or muted browser), never hang Ask Ruko!
      startTimer = setTimeout(function () { if (!started) finish(); }, 900);
      maxTimer = setTimeout(finish, Math.min(16000, 1500 + text.length * 105));
      try { synth.speak(u); } catch (e) { finish(); }
    });
  }

  function stopSpeaking() {
    if (currentAudio) {
      try { currentAudio.pause(); currentAudio.currentTime = 0; } catch (e) { /* noop */ }
      currentAudio = null;
    }
    if (synth) synth.cancel();
    muted = false;
  }

  function newRec(lang, continuous) {
    const r = new SR();
    r.lang = lang || "hi-IN";
    r.continuous = continuous;
    r.interimResults = true;
    r.maxAlternatives = 1;
    return r;
  }

  function startContinuous(lang, cb) {
    stop();
    if (!supported()) return false;
    muted = false;
    keepAlive = true;
    let finals = "";
    let netErrors = 0;

    const boot = function () {
      if (!keepAlive) return;
      rec = newRec(lang, true);
      let started = false;
      const startWatchdog = setTimeout(function () {
        if (!started && keepAlive) {
          keepAlive = false;
          try { rec.abort(); } catch (e) {}
          cb.onError && cb.onError("no-speech-service");
        }
      }, 2800);

      rec.onstart = function () {
        started = true;
        netErrors = 0;
        clearTimeout(startWatchdog);
        cb.onState && cb.onState(true);
      };
      rec.onsoundstart = function () { cb.onHearing && cb.onHearing(true); };
      rec.onspeechstart = function () { cb.onHearing && cb.onHearing(true); };
      rec.onspeechend = function () { cb.onHearing && cb.onHearing(false); };
      rec.onresult = function (e) {
        if (muted) return;
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finals += (finals ? " " : "") + res[0].transcript.trim();
          else interim += res[0].transcript;
        }
        cb.onText && cb.onText(finals, interim.trim());
      };
      rec.onerror = function (e) {
        clearTimeout(startWatchdog);
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          keepAlive = false;
          cb.onError && cb.onError(e.error);
        } else if (e.error === "network") {
          netErrors++;
          if (netErrors >= 2) {
            keepAlive = false;
            cb.onError && cb.onError("network");
          }
        }
      };
      rec.onend = function () {
        clearTimeout(startWatchdog);
        cb.onState && cb.onState(false);
        if (keepAlive) setTimeout(boot, 250);
      };
      try { rec.start(); } catch (err) { clearTimeout(startWatchdog); setTimeout(boot, 400); }
    };
    boot();
    return true;
  }

  function listenOnce(lang, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      if (!supported()) return reject(new Error("unsupported"));
      stop();
      const r = newRec(lang, false);
      rec = r;
      let best = "";
      let conf = 0;
      let settled = false;
      const timer = setTimeout(function () { try { r.stop(); } catch (e) { /* noop */ } }, opts.timeoutMs || 9000);
      r.onresult = function (e) {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) { best = res[0].transcript.trim(); conf = res[0].confidence || 0; }
          else interim += res[0].transcript;
        }
        if (opts.onInterim) opts.onInterim(best || interim.trim());
      };
      r.onerror = function (e) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error(e.error || "error"));
      };
      r.onend = function () {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        if (best) resolve({ text: best, confidence: conf });
        else reject(new Error("no-speech"));
      };
      try { r.start(); } catch (err) { settled = true; clearTimeout(timer); reject(err); }
    });
  }

  function startMeter(onLevels) {
    stopMeter();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      micStream = stream;
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      meterCtx = new AC();
      const src = meterCtx.createMediaStreamSource(stream);
      analyser = meterCtx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = function () {
        if (!analyser) return;
        analyser.getByteFrequencyData(data);
        const bars = [];
        for (let i = 0; i < 16; i++) {
          bars.push(Math.max(12, Math.min(100, Math.round((data[i] || 0) / 2.2))));
        }
        onLevels && onLevels(bars);
        meterRaf = requestAnimationFrame(tick);
      };
      tick();
    }).catch(function () { /* optional */ });
  }

  function stopMeter() {
    if (meterRaf) { cancelAnimationFrame(meterRaf); meterRaf = null; }
    if (micStream) {
      micStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) { /* noop */ } });
      micStream = null;
    }
    if (meterCtx) {
      try { meterCtx.close(); } catch (e) { /* noop */ }
      meterCtx = null;
    }
    analyser = null;
  }

  function startRingtone() {
    stopRingtone();
    const playBurst = function () {
      try {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        ringCtx = ringCtx || new AC();
        [587.33, 783.99, 987.77].forEach(function (freq, idx) {
          const o = ringCtx.createOscillator();
          const g = ringCtx.createGain();
          o.type = "sine";
          o.frequency.value = freq;
          const t0 = ringCtx.currentTime + idx * 0.11;
          g.gain.setValueAtTime(0.001, t0);
          g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
          o.connect(g); g.connect(ringCtx.destination);
          o.start(t0); o.stop(t0 + 0.26);
        });
      } catch (e) { /* noop */ }
    };
    playBurst();
    ringTimer = setInterval(playBurst, 1900);
  }

  function stopRingtone() {
    if (ringTimer) { clearInterval(ringTimer); ringTimer = null; }
  }

  let serverPollTimer = null;
  let activeOnceStopper = null;

  function stopListeningOnce() {
    if (typeof activeOnceStopper === "function") {
      const fn = activeOnceStopper;
      activeOnceStopper = null;
      fn();
      return true;
    }
    return false;
  }

  function stopServerTranscription() {
    serverRecAlive = false;
    activeOnceStopper = null;
    if (serverSliceTimer) { clearTimeout(serverSliceTimer); serverSliceTimer = null; }
    if (serverPollTimer) { clearInterval(serverPollTimer); serverPollTimer = null; }
    if (serverMediaRec) {
      try { if (serverMediaRec.state !== "inactive") serverMediaRec.stop(); } catch (e) { /* noop */ }
      serverMediaRec = null;
    }
    if (serverRecStream) {
      serverRecStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) { /* noop */ } });
      serverRecStream = null;
    }
  }

  /** Compute time-domain RMS amplitude (0..1) — accurate across all laptop/phone mics regardless of sample rate. */
  function readRms(an, timeBuf) {
    an.getByteTimeDomainData(timeBuf);
    let sq = 0;
    for (let i = 0; i < timeBuf.length; i++) {
      const n = (timeBuf[i] - 128) / 128;
      sq += n * n;
    }
    return Math.sqrt(sq / timeBuf.length);
  }

  /**
   * Universal MediaRecorder + /api/transcribe live voice loop.
   * Uses real time-domain RMS VAD + pause-aware slicing so phrases flush smoothly (~0.9s after pause, max 3.5s)
   * without dropping quiet MacBook/phone speech or sending empty silence.
   */
  function startServerTranscription(lang, cb) {
    stop();
    if (!canRecord()) {
      cb && cb.onError && cb.onError("unsupported");
      return false;
    }
    serverRecAlive = true;
    let finals = "";
    const langShort = String(lang || "en-IN").slice(0, 2);
    const VOICE_RMS = 0.010;

    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      if (!serverRecAlive) {
        stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) { /* noop */ } });
        return;
      }
      serverRecStream = stream;
      cb && cb.onState && cb.onState(true);

      let sliceHeardVoice = false;
      let lastVoiceAt = 0;
      let currentRms = 0;
      let meterReady = false;

      try {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (AC) {
          meterCtx = new AC();
          if (meterCtx.state === "suspended") meterCtx.resume().catch(function () {});
          const src = meterCtx.createMediaStreamSource(stream);
          analyser = meterCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const freqData = new Uint8Array(analyser.frequencyBinCount);
          const timeData = new Uint8Array(analyser.fftSize);
          const tick = function () {
            if (!analyser || !serverRecAlive) return;
            meterReady = meterCtx && meterCtx.state === "running";
            currentRms = readRms(analyser, timeData);
            if (!muted && currentRms >= VOICE_RMS) {
              sliceHeardVoice = true;
              lastVoiceAt = Date.now();
            }
            analyser.getByteFrequencyData(freqData);
            const bars = [];
            // Focus on voice spectrum bins (0..31) for lively visual bars
            for (let i = 0; i < 16; i++) {
              const v = Math.max(freqData[i] || 0, Math.round(currentRms * 520));
              bars.push(Math.max(12, Math.min(100, Math.round(v / 2.0))));
            }
            cb && cb.onLevels && cb.onLevels(bars);
            meterRaf = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch (e) { /* optional */ }

      const mime = pickRecordMime();
      const recordSlice = function () {
        if (!serverRecAlive || !serverRecStream) return;
        const chunks = [];
        const startedAt = Date.now();
        sliceHeardVoice = false;
        lastVoiceAt = 0;
        let stoppedThis = false;
        let mr;
        try {
          mr = mime ? new root.MediaRecorder(serverRecStream, { mimeType: mime }) : new root.MediaRecorder(serverRecStream);
        } catch (err) {
          cb && cb.onError && cb.onError("unsupported");
          return;
        }
        serverMediaRec = mr;
        mr.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        const finishSlice = function () {
          if (stoppedThis) return;
          stoppedThis = true;
          if (serverPollTimer) { clearInterval(serverPollTimer); serverPollTimer = null; }
          try { if (mr.state === "recording") mr.stop(); } catch (e) { /* noop */ }
        };
        mr.onstop = function () {
          if (serverPollTimer) { clearInterval(serverPollTimer); serverPollTimer = null; }
          // Never drop audio if meterCtx didn't start running; otherwise require real RMS speech
          const shouldSend = !muted && (!meterReady || sliceHeardVoice);
          if (serverRecAlive) serverSliceTimer = setTimeout(recordSlice, 30);
          if (!shouldSend || !chunks.length) return;
          const blob = new Blob(chunks, { type: mime || "audio/webm" });
          if (blob.size < 1400) return;
          cb && cb.onStatus && cb.onStatus("Hearing voice → Transcribing…");
          fetch("/api/transcribe?lang=" + encodeURIComponent(langShort), {
            method: "POST",
            headers: { "Content-Type": blob.type || "audio/webm", "X-Ruko-Lang": langShort },
            body: blob
          }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
            if (!serverRecAlive) return;
            cb && cb.onStatus && cb.onStatus("Live Mic Ready · Speak as caller now!");
            if (!j || !j.text) return;
            finals += (finals ? " " : "") + j.text.trim();
            cb && cb.onText && cb.onText(finals, "");
          }).catch(function () {
            if (serverRecAlive) cb && cb.onStatus && cb.onStatus("Live Mic Ready · Speak as caller now!");
          });
        };
        try {
          mr.start();
          serverPollTimer = setInterval(function () {
            if (!serverRecAlive || stoppedThis) { clearInterval(serverPollTimer); serverPollTimer = null; return; }
            const now = Date.now();
            const elapsed = now - startedAt;
            if (sliceHeardVoice) {
              cb && cb.onStatus && cb.onStatus("Hearing voice…");
              // Flush cleanly ~850ms after caller pauses, or at 3.6s max for fast talkers
              if ((elapsed >= 1200 && now - lastVoiceAt >= 850) || elapsed >= 3600) finishSlice();
            } else if (elapsed >= 2800) {
              // Quiet window — recycle silently (if meterReady is false, sends slice anyway)
              finishSlice();
            }
          }, 150);
        } catch (e) {
          cb && cb.onError && cb.onError("audio-capture");
        }
      };
      recordSlice();
    }).catch(function (err) {
      serverRecAlive = false;
      const name = err && err.name;
      cb && cb.onError && cb.onError(name === "NotAllowedError" || name === "PermissionDeniedError" ? "not-allowed" : "audio-capture");
    });
    return true;
  }

  /**
   * Universal single-turn recording with RMS voice-activity auto-stop + tap-to-finish for Ask Ruko.
   * Works everywhere (Chrome, Safari, Firefox, Mobile, VS Code Electron) via Groq Whisper v3.
   */
  function listenOnceServer(lang, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      if (!canRecord()) return reject(new Error("unsupported"));
      stop();
      const langShort = String(lang || "en-IN").slice(0, 2);
      const maxMs = Math.max(3000, Math.min(opts.timeoutMs || 8000, 11000));
      const VOICE_RMS = 0.010;
      let settled = false;

      navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      }).then(function (stream) {
        const mime = pickRecordMime();
        const chunks = [];
        let mr;
        try {
          mr = mime ? new root.MediaRecorder(stream, { mimeType: mime }) : new root.MediaRecorder(stream);
        } catch (err) {
          stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
          return reject(new Error("unsupported"));
        }
        serverRecStream = stream;
        serverMediaRec = mr;

        let heardSpeech = false;
        let lastSpeechAt = 0;
        let localMeterCtx = null;
        let localAn = null;
        let timeData = null;

        try {
          const AC = root.AudioContext || root.webkitAudioContext;
          if (AC) {
            localMeterCtx = new AC();
            if (localMeterCtx.state === "suspended") localMeterCtx.resume().catch(function () {});
            const src = localMeterCtx.createMediaStreamSource(stream);
            localAn = localMeterCtx.createAnalyser();
            localAn.fftSize = 256;
            src.connect(localAn);
            timeData = new Uint8Array(localAn.fftSize);
          }
        } catch (e) { /* optional */ }

        const cleanupLocal = function () {
          if (serverPollTimer) { clearInterval(serverPollTimer); serverPollTimer = null; }
          if (serverSliceTimer) { clearTimeout(serverSliceTimer); serverSliceTimer = null; }
          activeOnceStopper = null;
          if (localMeterCtx) { try { localMeterCtx.close(); } catch (e) {} localMeterCtx = null; }
          stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
          if (serverRecStream === stream) serverRecStream = null;
          if (serverMediaRec === mr) serverMediaRec = null;
        };

        const finishRec = function () {
          try { if (mr.state === "recording") mr.stop(); } catch (e) {}
        };
        activeOnceStopper = finishRec;

        mr.ondataavailable = function (ev) { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        mr.onstop = function () {
          cleanupLocal();
          if (settled) return;
          if (!chunks.length) { settled = true; return reject(new Error("no-speech")); }
          const blob = new Blob(chunks, { type: mime || "audio/webm" });
          if (blob.size < 1200) { settled = true; return reject(new Error("no-speech")); }
          opts.onInterim && opts.onInterim("Transcribing your voice…");
          fetch("/api/transcribe?lang=" + encodeURIComponent(langShort), {
            method: "POST",
            headers: { "Content-Type": blob.type || "audio/webm", "X-Ruko-Lang": langShort },
            body: blob
          }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
            if (settled) return;
            settled = true;
            if (j && j.text) resolve({ text: j.text.trim(), confidence: 0.92 });
            else reject(new Error("no-speech"));
          }).catch(function () {
            if (settled) return;
            settled = true;
            reject(new Error("network"));
          });
        };

        const startedAt = Date.now();
        opts.onInterim && opts.onInterim("Listening… speak now (tap when done)");
        mr.start();

        serverPollTimer = setInterval(function () {
          const now = Date.now();
          const elapsed = now - startedAt;
          if (localAn && timeData && localMeterCtx && localMeterCtx.state === "running") {
            const rms = readRms(localAn, timeData);
            if (rms >= VOICE_RMS) {
              if (!heardSpeech) opts.onInterim && opts.onInterim("Hearing you… (tap when done)");
              heardSpeech = true;
              lastSpeechAt = now;
            }
          }
          // Auto-stop cleanly ~1.45s after user finishes speaking, or at maxMs
          if ((heardSpeech && elapsed >= 1400 && now - lastSpeechAt >= 1450) || elapsed >= maxMs) {
            finishRec();
          }
        }, 120);
      }).catch(function (err) {
        if (settled) return;
        settled = true;
        const name = err && err.name;
        reject(new Error(name === "NotAllowedError" || name === "PermissionDeniedError" ? "not-allowed" : "audio-capture"));
      });
    });
  }

  function stop() {
    keepAlive = false;
    stopServerTranscription();
    stopMeter();
    if (rec) {
      rec.onend = null;
      rec.onresult = null;
      rec.onerror = null;
      try { rec.abort(); } catch (e) { /* noop */ }
      rec = null;
    }
  }

  root.RukoSpeech = {
    supported: supported,
    isElectron: isElectron,
    canRecord: canRecord,
    canSpeak: canSpeak,
    unlockAudio: unlockAudio,
    setRate: setRate,
    playClip: playClip,
    say: say,
    stopSpeaking: stopSpeaking,
    startContinuous: startContinuous,
    startServerTranscription: startServerTranscription,
    listenOnce: listenOnce,
    listenOnceServer: listenOnceServer,
    stopListeningOnce: stopListeningOnce,
    startMeter: startMeter,
    stopMeter: stopMeter,
    startRingtone: startRingtone,
    stopRingtone: stopRingtone,
    stop: stop
  };
})(window);
