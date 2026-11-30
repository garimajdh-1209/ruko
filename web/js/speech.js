/* Speech layer: browser speech recognition (input) + speech synthesis (output). No keys. */
(function (root) {
  "use strict";
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const synth = root.speechSynthesis;

  let rec = null;
  let keepAlive = false;
  let muted = false; // true while Ruko itself is speaking, so it never "hears" itself
  let voices = [];

  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) {
    loadVoices();
    synth.onvoiceschanged = loadVoices;
  }

  function pickVoice(lang) {
    const base = lang.slice(0, 2);
    return (
      voices.find(function (v) { return v.lang === lang; }) ||
      voices.find(function (v) { return v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase(); }) ||
      voices.find(function (v) { return v.lang.slice(0, 2) === base; }) ||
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
      u.lang = lang;
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.rate = 0.95;
      u.pitch = 1;
      muted = true;
      let done = false;
      const finish = function () {
        if (done) return;
        done = true;
        setTimeout(function () { muted = false; resolve(); }, 350);
      };
      u.onend = finish;
      u.onerror = finish;
      // Safety net: some engines never fire onend.
      setTimeout(finish, Math.min(20000, 1500 + text.length * 120));
      synth.speak(u);
    });
  }

  function stopSpeaking() {
    if (synth) synth.cancel();
    muted = false;
  }

  function newRec(lang, continuous) {
    const r = new SR();
    r.lang = lang;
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
        // "no-speech" and "aborted" are normal during a quiet call; auto-restart handles them.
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

  function stop() {
    keepAlive = false;
    if (rec) {
      rec.onend = null;
      rec.onresult = null;
      rec.onerror = null;
      try { rec.abort(); } catch (e) { /* noop */ }
      rec = null;
    }
  }

  root.RukoSpeech = { supported: supported, canSpeak: canSpeak, say: say, stopSpeaking: stopSpeaking, startContinuous: startContinuous, listenOnce: listenOnce, stop: stop };
})(window);
