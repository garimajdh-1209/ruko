/* Ruko app: wires the detector, the voice layer and the screens together. */
(function () {
  "use strict";

  const D = window.RukoDetector;
  const Speech = window.RukoSpeech;
  const I18N = window.RukoI18n;
  const DEMOS = window.RukoDemo;

  const $ = function (id) { return document.getElementById(id); };
  const appEl = $("app");

  const state = {
    lang: localStorage.getItem("ruko.lang") || "hi",
    view: "home",
    guard: null,
    ask: null,
    alertOpen: false,
    lastAlert: null
  };

  function t(key) { return I18N[state.lang][key]; }
  function LANG() { return I18N[state.lang].lang; }
  function pick(obj, field) { return obj[field + (state.lang === "hi" ? "Hi" : "En")] || obj[state.lang]; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ------------------------------------------------------------------ */
  /* Small helpers: beep, vibrate, banner                                 */
  /* ------------------------------------------------------------------ */
  let audioCtx = null;
  function beep(times) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++) {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = "square";
        o.frequency.value = i % 2 ? 660 : 880;
        g.gain.value = 0.08;
        o.connect(g); g.connect(audioCtx.destination);
        const at = audioCtx.currentTime + i * 0.22;
        o.start(at); o.stop(at + 0.16);
      }
    } catch (e) { /* audio not available: the spoken warning still plays */ }
  }
  function buzz(pattern) { if (navigator.vibrate) navigator.vibrate(pattern); }
  function banner(msg) {
    const b = $("banner");
    if (!msg) { b.hidden = true; return; }
    b.textContent = msg;
    b.hidden = false;
  }

  /* ------------------------------------------------------------------ */
  /* Language + static text                                               */
  /* ------------------------------------------------------------------ */
  function applyLang() {
    document.documentElement.lang = state.lang === "hi" ? "hi" : "en";
    $("langHi").classList.toggle("on", state.lang === "hi");
    $("langEn").classList.toggle("on", state.lang === "en");
    $("tagline").textContent = t("tagline");
    $("sub").textContent = t("sub");
    $("listenLabel").textContent = t("listenBtn");
    $("listenHint").textContent = t("listenHint");
    $("askLabel").textContent = t("askBtn");
    $("askHint").textContent = t("askHint");
    $("demoTitle").textContent = t("demoTitle");
    document.querySelectorAll("[data-demo]").forEach(function (b) {
      b.textContent = "\u25B6 " + t(DEMOS[b.dataset.demo].key);
    });
    $("typeTitle").textContent = t("typeTitle");
    $("typeInput").placeholder = t("typePlaceholder");
    $("typeCheck").textContent = t("typeCheck");
    $("historyTitle").textContent = t("historyTitle");
    $("historyClear").textContent = t("historyClear");
    $("transcriptTitle").textContent = t("transcript");
    $("flagsTitle").textContent = t("flags");
    $("stopBtn").textContent = t("stop");
    $("askStop").textContent = t("stop");
    $("ynYes").textContent = t("yes");
    $("ynNo").textContent = t("no");
    $("alertTitle").textContent = t("alertTitle");
    $("step1").textContent = t("step1");
    $("step2").textContent = t("step2");
    $("step3").textContent = t("step3");
    $("call1930").textContent = "\uD83D\uDCDE " + t("call1930");
    $("tellFamily").textContent = "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67 " + t("tellFamily");
    $("replay").textContent = "\uD83D\uDD0A " + t("replay");
    $("closeAlert").textContent = t("closeAlert");
    $("voiceHint").textContent = t("voiceHint");
    $("demoBadge").textContent = t("demoBadge");
    renderHistory();
    if (state.guard) renderGuard();
    if (state.alertOpen && state.lastAlert) fillAlert(state.lastAlert);
  }

  function setLang(l) {
    state.lang = l;
    localStorage.setItem("ruko.lang", l);
    applyLang();
  }

  function show(view) {
    state.view = view;
    appEl.dataset.view = view;
    ["home", "guard", "ask"].forEach(function (v) { $(v).hidden = v !== view; });
    window.scrollTo(0, 0);
  }

  function setLevel(level) { appEl.dataset.level = level; }

  /* ------------------------------------------------------------------ */
  /* History (device only)                                                */
  /* ------------------------------------------------------------------ */
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem("ruko.history") || "[]"); } catch (e) { return []; }
  }
  function saveHistory(list) {
    try { localStorage.setItem("ruko.history", JSON.stringify(list.slice(0, 30))); } catch (e) { /* storage full or blocked */ }
  }
  function recordEvent(verdict, snippet, existingId) {
    const list = loadHistory();
    const entry = { id: existingId || String(Date.now()), at: Date.now(), type: verdict.type, level: verdict.level, snippet: String(snippet || "").slice(0, 80) };
    const idx = list.findIndex(function (x) { return x.id === entry.id; });
    if (idx >= 0) list[idx] = entry; else list.unshift(entry);
    saveHistory(list);
    renderHistory();
    return entry.id;
  }
  function renderHistory() {
    const list = loadHistory().filter(function (x) { return x.level === "scam"; });
    const ul = $("history");
    ul.innerHTML = "";
    $("historyCount").textContent = list.length ? t("times")(list.length) : t("historyEmpty");
    $("historyClear").hidden = !loadHistory().length;
    list.slice(0, 5).forEach(function (x) {
      const info = D.TYPES[x.type] || D.TYPES.generic;
      const li = document.createElement("li");
      const d = new Date(x.at);
      li.innerHTML = "<span>" + esc(info[state.lang]) + "</span><small>" + esc(d.toLocaleDateString(state.lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(state.lang === "hi" ? "hi-IN" : "en-IN", { hour: "2-digit", minute: "2-digit" })) + "</small>";
      ul.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Rendering the live call                                              */
  /* ------------------------------------------------------------------ */
  function highlight(text, spans) {
    const merged = [];
    spans.forEach(function (s) {
      const last = merged[merged.length - 1];
      if (last && s.start < last.end) { last.end = Math.max(last.end, s.end); }
      else merged.push({ start: s.start, end: s.end, group: s.group });
    });
    let out = "";
    let pos = 0;
    merged.forEach(function (m) {
      out += esc(text.slice(pos, m.start));
      out += '<mark class="g-' + m.group + '">' + esc(text.slice(m.start, m.end)) + "</mark>";
      pos = m.end;
    });
    return out + esc(text.slice(pos));
  }

  function levelText(level) { return t(level); }

  function meterFor(verdict) {
    const pct = Math.max(4, Math.min(100, verdict.score));
    const color = verdict.level === "scam" ? "var(--red)" : verdict.level === "careful" ? "var(--amber)" : "var(--green)";
    return { pct: pct, color: color };
  }

  function renderGuard() {
    const g = state.guard;
    if (!g) return;
    const full = (g.finals + (g.interim ? " " + g.interim : "")).trim();
    const v = g.best || D.analyse(full);
    const live = D.analyse(full);

    $("transcript").innerHTML = full
      ? highlight(full, live.spans)
      : '<span class="ph">' + esc(t("transcriptEmpty")) + "</span>";

    const level = !full ? "listening" : v.level;
    setLevel(level);
    $("statusText").textContent = !full ? t("listening") : levelText(v.level);

    const m = meterFor(v);
    $("meterFill").style.width = (full ? m.pct : 0) + "%";
    $("meterFill").style.background = m.color;

    const ul = $("flags");
    ul.innerHTML = "";
    if (!v.matched.length) {
      ul.innerHTML = '<li class="none">' + esc(t("noFlags")) + "</li>";
    } else {
      v.matched.forEach(function (s) {
        const li = document.createElement("li");
        li.textContent = s[state.lang];
        ul.appendChild(li);
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Alert overlay                                                        */
  /* ------------------------------------------------------------------ */
  function warningSpeech(verdict) {
    if (verdict.level === "scam") {
      return t("spokenScamPre") + " " + pick(verdict.typeInfo, "why") + " " + t("spokenScamPost");
    }
    return t("spokenCareful");
  }

  function fillAlert(verdict) {
    $("alertType").textContent = verdict.typeInfo[state.lang];
    $("alertWhy").textContent = pick(verdict.typeInfo, "why");
  }

  function openAlert(verdict, opts) {
    opts = opts || {};
    state.lastAlert = verdict;
    state.alertOpen = true;
    fillAlert(verdict);
    $("alert").hidden = false;
    $("alertListen").hidden = !opts.listening;
    $("alertListen").textContent = "\uD83C\uDFA4 " + t("listening");
    $("voiceHint").hidden = !opts.listening;
    document.body.style.overflow = "hidden";
    $("closeAlert").focus();
  }

  function closeAlert() {
    state.alertOpen = false;
    $("alert").hidden = true;
    document.body.style.overflow = "";
    Speech.stopSpeaking();
  }

  function callHelpline() { window.location.href = "tel:1930"; }

  function tellFamily(viaVoice) {
    const type = (state.lastAlert ? state.lastAlert.typeInfo : D.TYPES.generic)[state.lang];
    const url = "https://wa.me/?text=" + encodeURIComponent(t("familyMsg")(type));
    if (viaVoice) window.location.href = url;
    else window.open(url, "_blank", "noopener");
  }

  function replayAlert() {
    if (state.lastAlert) Speech.say(warningSpeech(state.lastAlert), LANG());
  }

  /* ------------------------------------------------------------------ */
  /* Guard: listening to a call                                           */
  /* ------------------------------------------------------------------ */
  function newGuard(demo) {
    return { demo: !!demo, finals: "", interim: "", best: null, spoken: 0, recId: null, timer: null, cmdPos: 0, cmdAt: 0 };
  }

  function onGuardText(finals, interim) {
    const g = state.guard;
    if (!g) return;

    if (state.alertOpen && !g.demo) {
      handleVoiceCommand(finals, interim);
      return;
    }

    g.finals = finals;
    g.interim = interim;
    const full = (finals + " " + interim).trim();
    const v = D.analyse(full);
    if (!g.best || v.score >= g.best.score) g.best = v;
    renderGuard();
    escalate(g.best, full);
  }

  function escalate(verdict, full) {
    const g = state.guard;
    if (!g) return;
    if (verdict.level === "careful" && g.spoken < 1) {
      g.spoken = 1;
      buzz([150, 80, 150]);
      beep(2);
      Speech.say(t("spokenCareful"), LANG());
      g.recId = recordEvent(verdict, full, g.recId);
    } else if (verdict.level === "scam" && g.spoken < 2) {
      g.spoken = 2;
      g.cmdPos = g.finals.length; // only speech after the alert counts as a command
      buzz([300, 120, 300, 120, 300]);
      beep(4);
      openAlert(verdict, { listening: !g.demo && Speech.supported() });
      Speech.say(warningSpeech(verdict), LANG());
      g.recId = recordEvent(verdict, full, g.recId);
    }
  }

  function handleVoiceCommand(finals, interim) {
    const g = state.guard;
    const fresh = (finals.slice(g.cmdPos) + " " + interim).trim();
    if (!/(ruko|रुको|रूको|रुक\s?जाओ)/i.test(fresh)) return;
    const cmd = D.parseCommand(fresh);
    if (!cmd || Date.now() - g.cmdAt < 2500) return;
    g.cmdAt = Date.now();
    g.cmdPos = finals.length;
    if (cmd === "helpline") callHelpline();
    else if (cmd === "family") tellFamily(true);
    else if (cmd === "repeat") replayAlert();
    else if (cmd === "stop") { closeAlert(); stopGuard(); }
  }

  function startGuard() {
    if (!Speech.supported()) { banner(t("noSupport")); return; }
    banner("");
    cleanupSessions();
    state.guard = newGuard(false);
    show("guard");
    $("demoBadge").hidden = true;
    renderGuard();
    // Warm up audio on the user's tap so beeps and speech are allowed later.
    beep(0);
    Speech.startContinuous(LANG(), {
      onText: onGuardText,
      onError: function (code) {
        if (code === "network") banner(t("netErr"));
        else { banner(t("micDenied")); stopGuard(); }
      },
      onState: function () { /* auto-restarts internally */ }
    });
  }

  function runDemo(key) {
    cleanupSessions();
    banner("");
    const script = DEMOS[key];
    const words = script.text.split(" ");
    const g = state.guard = newGuard(true);
    show("guard");
    $("demoBadge").hidden = false;
    renderGuard();
    let i = 0;
    g.timer = setInterval(function () {
      if (!state.guard || state.guard !== g) { clearInterval(g.timer); return; }
      i++;
      onGuardText(words.slice(0, i).join(" "), "");
      if (i >= words.length) clearInterval(g.timer);
    }, 230);
  }

  function stopGuard() {
    const g = state.guard;
    if (g && g.timer) clearInterval(g.timer);
    Speech.stop();
    Speech.stopSpeaking();
    state.guard = null;
    closeAlert();
    setLevel("idle");
    show("home");
  }

  function cleanupSessions() {
    if (state.guard && state.guard.timer) clearInterval(state.guard.timer);
    state.guard = null;
    if (state.ask) { state.ask.alive = false; if (state.ask.cancel) state.ask.cancel(null); }
    state.ask = null;
    Speech.stop();
    Speech.stopSpeaking();
    closeAlert();
  }

  /* ------------------------------------------------------------------ */
  /* Ask: a short spoken conversation                                     */
  /* ------------------------------------------------------------------ */
  function bubble(kind, text) {
    const b = document.createElement("div");
    b.className = "bubble " + kind;
    b.textContent = text;
    $("chat").appendChild(b);
    b.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function setAskStatus(level, text, verdict) {
    setLevel(level);
    $("askStatusText").textContent = text;
    const m = verdict ? meterFor(verdict) : { pct: 0, color: "var(--green)" };
    $("askMeterFill").style.width = m.pct + "%";
    $("askMeterFill").style.background = m.color;
  }

  function setAskMic(on, text) {
    $("askMic").hidden = !on;
    if (on) $("askMicText").textContent = text || t("askListen");
  }

  function ruSay(a, text) {
    bubble("ruko", text);
    return Speech.say(text, LANG());
  }

  // Free text, used only if the microphone fails twice or is unavailable.
  function typedFallback(a) {
    return new Promise(function (resolve) {
      const form = document.createElement("form");
      form.className = "type-form";
      form.innerHTML = '<textarea rows="2"></textarea><button class="chip" type="submit">' + esc(t("typeCheck")) + "</button>";
      form.querySelector("textarea").placeholder = t("typePlaceholder");
      $("chat").appendChild(form);
      a.cancel = function (v) { form.remove(); resolve(v); };
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const val = form.querySelector("textarea").value.trim();
        if (!val) return;
        form.remove();
        a.cancel = null;
        resolve(val);
      });
    });
  }

  async function hearDescription(a) {
    for (let i = 0; i < 2 && a.alive; i++) {
      setAskMic(true, t("askListen"));
      try {
        const r = await Speech.listenOnce(LANG(), { onInterim: function (txt) { setAskMic(true, txt); }, timeoutMs: 12000 });
        setAskMic(false);
        if (!a.alive) return null;
        const words = r.text.split(/\s+/).filter(Boolean).length;
        const unsure = r.confidence > 0 && r.confidence < 0.35;
        if (words >= 3 && !unsure) return r.text;
        if (words >= 3 && i === 1) return r.text;
      } catch (e) {
        setAskMic(false);
        if (!a.alive) return null;
        if (e.message === "not-allowed" || e.message === "service-not-allowed" || e.message === "audio-capture" || e.message === "unsupported") {
          banner(e.message === "unsupported" ? t("noSupport") : t("micDenied"));
          break;
        }
        if (e.message === "network") { banner(t("netErr")); break; }
      }
      if (i === 0 && a.alive) await ruSay(a, t("retry"));
    }
    if (!a.alive) return null;
    return typedFallback(a);
  }

  function askYesNo(a) {
    return new Promise(function (resolve) {
      let done = false;
      const finish = function (v) {
        if (done) return;
        done = true;
        a.cancel = null;
        $("yn").hidden = true;
        setAskMic(false);
        Speech.stop();
        resolve(v);
      };
      a.cancel = finish;
      $("ynYes").onclick = function () { bubble("you", t("yes")); finish("yes"); };
      $("ynNo").onclick = function () { bubble("you", t("no")); finish("no"); };
      $("yn").hidden = false;

      (async function () {
        for (let i = 0; i < 2 && !done; i++) {
          setAskMic(true, t("askListen"));
          try {
            const r = await Speech.listenOnce(LANG(), { onInterim: function (txt) { if (!done) setAskMic(true, txt); }, timeoutMs: 7000 });
            if (done) return;
            const v = D.parseYesNo(r.text);
            if (v) { bubble("you", r.text); finish(v); return; }
          } catch (e) {
            if (done) return;
            if (e.message === "not-allowed" || e.message === "service-not-allowed" || e.message === "audio-capture" || e.message === "unsupported") break;
          }
          setAskMic(false);
          if (i === 0 && !done) await ruSay(a, t("retryYN"));
        }
        setAskMic(false); // buttons stay available
      })();
    });
  }

  function questionPlan() {
    const mk = function (group, q, ans, w, types, id) {
      return { group: group, q: q, ans: ans, w: w, types: types, id: id };
    };
    return [
      mk("CRED", "qCred", "ansCred", 70, ["bank_kyc"], "ans_cred"),
      mk("MONEY", "qMoney", "ansMoney", 34, ["digital_arrest", "fake_job_invest"], "ans_money"),
      mk("SECRET", "qSecret", "ansSecret", 28, ["digital_arrest"], "ans_secret"),
      mk("REMOTE", "qRemote", "ansRemote", 60, ["remote_access"], "ans_remote"),
      mk("THREAT", "qThreat", "ansThreat", 26, ["digital_arrest", "bank_kyc"], "ans_threat")
    ];
  }

  async function startAsk() {
    if (!Speech.supported()) banner(t("noSupport")); else banner("");
    cleanupSessions();
    const a = state.ask = { alive: true, cancel: null };
    show("ask");
    $("chat").innerHTML = "";
    $("yn").hidden = true;
    setAskStatus("listening", t("listening"));

    await ruSay(a, t("askOpen"));
    if (!a.alive) return;
    const text = await hearDescription(a);
    if (!a.alive || !text) return;
    bubble("you", text);

    const extras = [];
    const answerSignal = function (p) {
      const label = {};
      label.hi = I18N.hi[p.ans];
      label.en = I18N.en[p.ans];
      return { id: p.id, group: p.group, w: p.w, types: p.types, hi: label.hi, en: label.en };
    };
    let verdict = D.analyse(text, extras);
    setAskStatus(verdict.level === "safe" ? "listening" : verdict.level, verdict.level === "safe" ? t("listening") : levelText(verdict.level), verdict);

    const plan = questionPlan().filter(function (p) {
      return !verdict.matched.some(function (m) { return m.group === p.group; });
    });
    let asked = 0;
    for (let i = 0; i < plan.length && asked < 3 && verdict.level !== "scam" && a.alive; i++) {
      const p = plan[i];
      asked++;
      await ruSay(a, t(p.q));
      if (!a.alive) return;
      const ans = await askYesNo(a);
      if (!a.alive || ans === null) return;
      if (ans === "yes") {
        extras.push(answerSignal(p));
        verdict = D.analyse(text, extras);
        setAskStatus(verdict.level === "safe" ? "listening" : verdict.level, verdict.level === "safe" ? t("listening") : levelText(verdict.level), verdict);
      }
    }
    if (!a.alive) return;

    setAskStatus(verdict.level, levelText(verdict.level), verdict);
    const flags = verdict.matched.map(function (s) { return s[state.lang]; });
    if (flags.length) bubble("note", flags.join(" · "));

    if (verdict.level === "scam") {
      bubble("ruko", verdict.typeInfo[state.lang] + ": " + pick(verdict.typeInfo, "why"));
      buzz([300, 120, 300]);
      beep(4);
      openAlert(verdict, { listening: false });
      recordEvent(verdict, text);
      await Speech.say(warningSpeech(verdict), LANG());
    } else if (verdict.level === "careful") {
      recordEvent(verdict, text);
      buzz([150, 80, 150]);
      await ruSay(a, t("spokenCarefulAsk"));
    } else {
      await ruSay(a, t("spokenSafe"));
    }
  }

  function stopAsk() {
    if (state.ask) { state.ask.alive = false; if (state.ask.cancel) state.ask.cancel(null); }
    state.ask = null;
    Speech.stop();
    Speech.stopSpeaking();
    setAskMic(false);
    closeAlert();
    setLevel("idle");
    show("home");
  }

  /* ------------------------------------------------------------------ */
  /* Typed check (works without a microphone)                             */
  /* ------------------------------------------------------------------ */
  function typedCheck(text) {
    const v = D.analyse(text);
    const box = $("typeResult");
    box.hidden = false;
    box.className = "type-result " + v.level;
    box.textContent = levelText(v.level) + (v.level !== "safe" ? " · " + v.typeInfo[state.lang] : "");
    if (v.level === "scam") {
      state.guard = state.guard || null;
      beep(3);
      openAlert(v, { listening: false });
      Speech.say(warningSpeech(v), LANG());
      recordEvent(v, text);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wire up                                                              */
  /* ------------------------------------------------------------------ */
  $("langHi").addEventListener("click", function () { setLang("hi"); });
  $("langEn").addEventListener("click", function () { setLang("en"); });
  $("listenBtn").addEventListener("click", startGuard);
  $("askBtn").addEventListener("click", startAsk);
  $("stopBtn").addEventListener("click", stopGuard);
  $("askStop").addEventListener("click", stopAsk);
  $("closeAlert").addEventListener("click", closeAlert);
  $("replay").addEventListener("click", replayAlert);
  $("tellFamily").addEventListener("click", function () { tellFamily(false); });
  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () { runDemo(b.dataset.demo); });
  });
  $("typeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const v = $("typeInput").value.trim();
    if (v) typedCheck(v);
  });
  $("historyClear").addEventListener("click", function () { saveHistory([]); renderHistory(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.alertOpen) closeAlert(); });

  applyLang();
  if (!Speech.supported()) banner(t("noSupport"));

  // Exposed for the automated browser check.
  window.__ruko = { state: state, runDemo: runDemo, startAsk: startAsk };
})();
