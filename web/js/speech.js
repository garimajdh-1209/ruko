/* Speech & Audio layer: browser speech recognition (input), speech synthesis (output), live mic visualizer, and incoming call ringtone. Zero keys. */
(function (root) {
  "use strict";
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const synth = root.speechSynthesis;

  let rec = null;
  let keepAlive = false;
  let muted = false; // true while Ruko itself is speaking, so it never "hears" itself
  let voices = [];

  // Audio visualizer state
  let micStream = null;
  let meterCtx = null;
  let analyser = null;
  let meterRaf = null;

  // Ringtone state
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
    return (
      voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === norm; }) ||
      voices.find(function (v) { return v.lang.slice(0, 2).toLowerCase() === base; }) ||
      voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === "en-in"; }) ||
      null
    );
  }

  function supported() { return !!SR; }
  function canSpeak() { return !!synth; }

  /** Speak text; resolves when finished. Recognition results are ignored meanwhile. */
  function say(text, lang) {
    return new Promise(function (resolve) {
      if (!synth || !text) return resolve();
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || "hi-IN";
      const v = pickVoice(u.lang);
      if (v) u.voice = v;
      u.rate = 0.96;
      u.pitch = 1;
      muted = true;
      let done = false;
      const finish = function () {
        if (done) return;
        done = true;
        setTimeout(function () { muted = false; resolve(); }, 320);
      };
      u.onend = finish;
      u.onerror = finish;
      // Safety net: some engines never fire onend.
      setTimeout(finish, Math.min(20000, 1500 + text.length * 115));
      try { synth.speak(u); } catch (e) { finish(); }
    });
  }

  function stopSpeaking() {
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

  /**
   * Continuous listening for a live call. Restarts itself when the browser stops it.
   * cb: { onText(finalText, interimText), onError(code), onState(isListening) }
   */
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

  /** Listen for one spoken answer. Resolves {text, confidence}; rejects with an error code. */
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

  /** Live microphone amplitude meter for waveform visualization (gracefully optional). */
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
    }).catch(function () { /* Mic visualizer optional — SpeechRecognition still runs */ });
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

  /** Soft modern incoming call ringtone for the Truecaller-replacement Screener demo. */
  function startRingtone() {
    stopRingtone();
    const playBurst = function () {
      try {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        ringCtx = ringCtx || new AC();
        const notes = [587.33, 783.99, 987.77];
        notes.forEach(function (freq, idx) {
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
