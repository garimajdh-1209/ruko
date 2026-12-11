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

  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  function pickVoice(lang) {
    const norm = String(lang || "hi-IN").replace("_", "-").toLowerCase();
    const base = norm.slice(0, 2);
    const matching = voices.filter(function (v) {
      const vl = v.lang.replace("_", "-").toLowerCase();
      return vl === norm || vl.slice(0, 2) === base;
    });
    // Prefer warm human-sounding Neural/Natural/Google/Apple voices over robotic defaults
    return (
      matching.find(function (v) { return /(neural|natural|google|neerja|swara|lekha|rishi|pallavi|aarohi|shruti|tanishaa|dhwani|sapna)/i.test(v.name); }) ||
      matching.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === norm; }) ||
      matching[0] ||
      voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === "en-in"; }) ||
      null
    );
  }

  function supported() { return !!SR; }
  function canSpeak() { return true; } // Neural MP3s always work even without speechSynthesis

  /** Play pre-generated studio human-like Indian Neural MP3 clip (offline-ready), falling back to TTS. */
  function playClip(langCode, clipKey, fallbackText, locale) {
    return new Promise(function (resolve) {
      stopSpeaking();
      const src = "audio/" + encodeURIComponent(langCode || "hi") + "/" + encodeURIComponent(clipKey) + ".mp3";
      const audio = new Audio(src);
      audio.playbackRate = speechRate;
      currentAudio = audio;
      muted = true;
      let settled = false;
      const done = function (usedFallback) {
        if (settled) return;
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        if (usedFallback) {
          say(fallbackText, locale).then(resolve);
        } else {
          setTimeout(function () { muted = false; resolve(); }, 280);
        }
      };
      audio.onended = function () { done(false); };
      audio.onerror = function () { done(true); };
      setTimeout(function () { done(false); }, 18000);
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () { done(true); });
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
      const finish = function () {
        if (done) return;
        done = true;
        setTimeout(function () { muted = false; resolve(); }, 300);
      };
      u.onend = finish;
      u.onerror = finish;
      setTimeout(finish, Math.min(20000, 1500 + text.length * 115));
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
    if (!SR) return false;
    keepAlive = true;
    let finals = "";

    const boot = function () {
      if (!keepAlive) return;
      rec = newRec(lang, true);
      rec.onstart = function () { cb.onState && cb.onState(true); };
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
        if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
          keepAlive = false;
          cb.onError && cb.onError(e.error);
        } else if (e.error === "network") {
          cb.onError && cb.onError("network");
        }
      };
      rec.onend = function () {
        cb.onState && cb.onState(false);
        if (keepAlive) setTimeout(boot, 250);
      };
      try { rec.start(); } catch (err) { setTimeout(boot, 400); }
    };
    boot();
    return true;
  }

  function listenOnce(lang, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      if (!SR) return reject(new Error("unsupported"));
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

  function stop() {
    keepAlive = false;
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
    canSpeak: canSpeak,
    setRate: setRate,
    playClip: playClip,
    say: say,
    stopSpeaking: stopSpeaking,
    startContinuous: startContinuous,
    listenOnce: listenOnce,
    startMeter: startMeter,
    stopMeter: stopMeter,
    startRingtone: startRingtone,
    stopRingtone: stopRingtone,
    stop: stop
  };
})(window);
