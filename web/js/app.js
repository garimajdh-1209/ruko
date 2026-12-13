/* Ruko — Final Round 3 End-to-End Consumer App:
 * 8 Complete Zero-Leak Indian Languages · 72 Offline Human Neural Voices · Hands-Free Auto-Listen
 * Profile & Parent Mode · 30-Sec Family Voice Coaching · Unified Phone + WhatsApp Calls & On-Device Contacts
 * Auto/Manual WhatsApp Family Shield · Honest Cyber Police (1930) Reporting · 4-Tab Executive Investor View.
 */
(function () {
  "use strict";

  const D = window.RukoDetector;
  const Speech = window.RukoSpeech;
  const I18N = window.RukoI18n;
  const DEMOS = window.RukoDemo;

  const $ = function (id) { return document.getElementById(id); };
  const appEl = $("app");

  function ic(name, cls) {
    return '<svg class="ic ' + (cls || "xs") + '" aria-hidden="true"><use href="#ic-' + name + '"/></svg>';
  }

  /* ------------------------------------------------------------------ */
  /* Device-local persistence (zero accounts, zero cloud phonebook)     */
  /* ------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* noop */ }
  }

  const DEFAULT_PHONEBOOK = [
    { id: "pb1", name: "Maa", rel: "Mother", phone: "+91 98100 12345", verified: true, whatsapp: true, initials: "M", color: "green" },
    { id: "pb2", name: "Rahul", rel: "Son", phone: "+91 98111 22334", verified: true, whatsapp: true, initials: "R", color: "green" },
    { id: "pb3", name: "Priya", rel: "Daughter", phone: "+91 98201 55412", verified: true, whatsapp: true, initials: "P", color: "green" },
    { id: "pb4", name: "Dr. Mehta Clinic", rel: "Doctor", phone: "+91 98112 77890", verified: true, whatsapp: true, initials: "DM", color: "blue" },
    { id: "pb5", name: "Sharma Ji", rel: "Neighbour", phone: "+91 98710 44321", verified: true, whatsapp: true, initials: "SJ", color: "blue" },
    { id: "pb6", name: "HDFC Bank Official", rel: "Verified Bank", phone: "1800 1600", verified: true, whatsapp: false, initials: "HB", color: "blue" }
  ];

  const DEFAULT_RECENTS = [
    { id: "rc1", name: "Unknown Number", phone: "+91 89204 71832", channel: "phone", status: "unknown", time: "Just now", noteKey: "rcNoteFresh", demoKey: "digital" },
    { id: "rc2", name: "WhatsApp Video Call", phone: "+855 96 441 209", channel: "whatsapp", status: "unknown", time: "14m ago", noteKey: "rcNoteForeign", demoKey: "whatsapp" },
    { id: "rc3", name: "Maa", phone: "+91 98100 12345", channel: "phone", status: "safe", time: "1h ago", noteKey: "rcNoteSaved", demoKey: "safe" },
    { id: "rc4", name: "Rahul", phone: "+91 98111 22334", channel: "whatsapp", status: "safe", time: "Yesterday", noteKey: "rcNoteWaSafe", demoKey: null },
    { id: "rc5", scamType: "bank_kyc", name: "Bank KYC", phone: "+91 93118 40219", channel: "phone", status: "scam", time: "Yesterday", noteKey: "rcNoteBlocked", demoKey: "bank" }
  ];

  const DEFAULT_SETTINGS = {
    profileName: "Garima Gupta",
    profilePhone: "+91 98100 00001",
    seniorMode: false,
    voiceSpeed: 1.0,
    autoListen: false,
    autoWhatsapp: true,
    autoCyber: true,
    permPhone: true,
    permContacts: true,
    permWhatsapp: true,
    safeWord: "KESAR",
    cyberCellName: "National Cyber Crime Cell (1930 / Chakshu)",
    cyberCellEmail: "cybercrime-helpline@gov.in",
    contacts: [
      { id: "c_default", name: "Rahul", rel: "Son", phone: "+91 98111 22334", primary: true }
    ]
  };

  const DEFAULT_RADAR = {
    digital_arrest: { count: 1428, city: "Delhi NCR · Mumbai · Bengaluru" },
    bank_kyc: { count: 2190, city: "Pan-India" },
    upi_collect: { count: 1684, city: "Jaipur · Pune · Lucknow" },
    family_emergency: { count: 842, city: "Hyderabad · Chennai · Kolkata" },
    courier_parcel: { count: 976, city: "Mumbai · Ahmedabad · Surat" },
    remote_access: { count: 615, city: "Bengaluru · Noida · Gurugram" }
  };

  const savedSettings = Object.assign({}, DEFAULT_SETTINGS, readJSON("ruko.v4.settings", {}));
  if (!Array.isArray(savedSettings.contacts) || !savedSettings.contacts.length) {
    savedSettings.contacts = DEFAULT_SETTINGS.contacts.slice();
  }

  function detectDefaultLang() {
    const saved = localStorage.getItem("ruko.lang");
    if (saved && I18N[saved]) return saved;
    const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || "en").toLowerCase().slice(0, 2);
    return I18N[nav] ? nav : "en";
  }

  const state = {
    lang: detectDefaultLang(),
    theme: localStorage.getItem("ruko.theme") || "light",
    tab: "home",
    callSub: "recents",
    invTab: "xray",
    safeChecks: 0,
    view: "home",
    guard: null,
    ask: null,
    incomingKey: null,
    incAutoTimer: null,
    alertOpen: false,
    lastAlert: null,
    lastCallMeta: null,
    lastDossier: null,
    waTimer: null,
    waCountdown: 0,
    waveTimer: null,
    autoCmdAt: 0,
    settings: savedSettings,
    coachStreak: Number(localStorage.getItem("ruko.v4.coachStreak") || 0),
    phonebook: readJSON("ruko.v4.phonebook", DEFAULT_PHONEBOOK),
    recentCalls: readJSON("ruko.v4.recents", DEFAULT_RECENTS),
    waLog: readJSON("ruko.v4.waLog", []),
    dossiers: readJSON("ruko.v4.dossiers", []),
    radar: Object.assign({}, DEFAULT_RADAR, readJSON("ruko.v4.radar", {})),
    llm: { connected: false, provider: "", model: "" },
    stt: { connected: false, provider: "" },
    actions: []
  };

  function dict() { return I18N[state.lang] || I18N.en; }
  function t(key) { return dict()[key] !== undefined ? dict()[key] : I18N.en[key]; }
  function LANG() { return dict().lang || "en-IN"; }
  function pickName(obj) { return (obj && (obj[state.lang] || obj.en || obj.hi)) || ""; }
  function pickWhy(obj) {
    if (!obj) return "";
    const cap = state.lang.charAt(0).toUpperCase() + state.lang.slice(1);
    return obj["why" + cap] || obj.whyEn || obj.whyHi || "";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function saveSettings() { writeJSON("ruko.v4.settings", state.settings); syncUI(); }

  /* ------------------------------------------------------------------ */
  /* Audio beeps, haptics, toast & banner                               */
  /* ------------------------------------------------------------------ */
  let audioCtx = null;
  function beep(times) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++) {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = "triangle";
        o.frequency.value = i % 2 ? 700 : 940;
        g.gain.value = 0.08;
        o.connect(g); g.connect(audioCtx.destination);
        const at = audioCtx.currentTime + i * 0.2;
        o.start(at); o.stop(at + 0.14);
      }
    } catch (e) { /* noop */ }
  }
  function buzz(pattern) { if (navigator.vibrate) navigator.vibrate(pattern); }

  function banner(msg) {
    const b = $("banner");
    if (!msg) { b.hidden = true; return; }
    b.textContent = msg;
    b.hidden = false;
  }

  function toast(msg) {
    const stack = $("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  }

  function pushLiveAction(kind, title, detail) {
    state.actions.unshift({
      kind: kind,
      title: title,
      detail: detail,
      at: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    });
    state.actions = state.actions.slice(0, 6);
    renderLiveActions();
  }

  function renderLiveActions() {
    const box = $("liveActionFeed");
    if (!box) return;
    if (!state.actions.length) {
      box.innerHTML = '<div class="muted-p">Tap any sample call, Coaching Drill, or Incoming Call inside the phone to watch real-time detection, Family WhatsApp alerts &amp; 1930 Cyber Police reporting.</div>';
      return;
    }
    box.innerHTML = state.actions.map(function (a) {
      return '<div class="if-item ' + esc(a.kind) + '"><strong>' + esc(a.title) + '</strong><div>' + esc(a.detail) + ' · ' + esc(a.at) + '</div></div>';
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Theme, Senior Mode, Voice Speed & 100% Zero-Leak Language Apply    */
  /* ------------------------------------------------------------------ */
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const iconHref = state.theme === "dark" ? "#ic-sun" : "#ic-moon";
    ["themeSvg", "themeSvgDesktop"].forEach(function (id) {
      const svg = $(id);
      const useEl = svg && svg.querySelector("use");
      if (useEl) useEl.setAttribute("href", iconHref);
    });
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("ruko.theme", state.theme);
    applyTheme();
  }

  function applyProfilePreferences() {
    const s = state.settings;
    document.documentElement.dataset.senior = s.seniorMode ? "on" : "off";
    Speech.setRate(s.voiceSpeed || 1.0);
    const initial = (s.profileName || "G").trim().charAt(0).toUpperCase() || "G";
    $("profileInitial").textContent = initial;
    $("profileSheetInitial").textContent = initial;
    $("profNameInput").value = s.profileName || "";
    $("profPhoneInput").value = s.profilePhone || "";
    $("seniorModeToggle").checked = !!s.seniorMode;
    document.querySelectorAll(".chip-speed").forEach(function (b) {
      b.classList.toggle("on", Math.abs(Number(b.dataset.speed) - Number(s.voiceSpeed || 1.0)) < 0.05);
    });
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    $("langSelect").value = state.lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.dataset.i18n);
    });
    $("brandSub").textContent = t("brandSub");
    $("greetingTitle").textContent = t("greetingTitle");
    $("greetingSub").textContent = t("greetingSub");
    if ($("voiceNameLabel")) $("voiceNameLabel").textContent = t("voiceName");
    if ($("coachVoiceLabel")) $("coachVoiceLabel").textContent = t("voiceName");
    $("listenLabel").textContent = t("listenBtn");
    $("listenHint").textContent = t("listenHint");
    $("screenCtaTitle").textContent = t("screenCtaTitle");
    $("screenCtaSub").textContent = t("screenCtaSub");
    $("askLabel").textContent = t("askBtn");
    $("askHint").textContent = t("askHint");
    $("demoTitle").textContent = t("demoTitle");
    document.querySelectorAll("[data-demo-lbl]").forEach(function (span) {
      const k = span.dataset.demoLbl;
      if (DEMOS[k]) span.textContent = t(DEMOS[k].key);
    });
    $("typeTitle").textContent = t("typeTitle");
    $("typeInput").placeholder = t("typePlaceholder");
    $("typeCheck").textContent = t("typeCheck");
    $("lookupInput").placeholder = t("searchPh");
    if ($("guardSayInput")) $("guardSayInput").placeholder = t("guardSayPh");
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
    $("call1930").textContent = t("call1930");
    $("tellFamily").textContent = t("tellFamily");
    $("openCyberFromAlert").textContent = t("cyberBtn");
    $("replay").textContent = t("replay");
    $("closeAlert").textContent = t("closeAlert");
    $("voiceHint").textContent = t("voiceHint");
    $("demoBadge").textContent = t("demoBadge");

    // Re-render EVERY dynamic list in the newly chosen language — ZERO cross-language bleed!
    syncUI();
    renderHistory();
    renderRecents($("lookupInput").value);
    renderPhonebook($("lookupInput").value);
    renderContacts();
    renderWaFeed();
    renderDossiers();
    renderRadar();
    if (state.guard) renderGuard();
    if (state.alertOpen && state.lastAlert) fillAlert(state.lastAlert);
  }

  function setLang(l) {
    if (!I18N[l]) return;
    state.lang = l;
    localStorage.setItem("ruko.lang", l);
    applyLang();
  }

  function switchTab(tab) {
    cleanupActiveViews();
    state.tab = tab;
    state.view = "home";
    appEl.dataset.tab = tab;
    appEl.dataset.view = "home";
    setLevel("idle");
    ["home", "calls", "family", "safety"].forEach(function (name) {
      $("tab-" + name).hidden = name !== tab;
    });
    $("guard").hidden = true;
    $("ask").hidden = true;
    document.querySelectorAll("[data-nav]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.nav === tab);
    });
    if ($("liveTcVal")) $("liveTcVal").textContent = "Blind on WhatsApp & live speech";
    if ($("liveRukoVal")) $("liveRukoVal").textContent = "8 Neural Voices · Offline Ready";
    $("mScroll").scrollTop = 0;
    if (state.settings.autoListen) startAutoListenAmbient();
  }

  function switchCallSub(sub) {
    state.callSub = sub;
    ["recents", "contacts", "test"].forEach(function (name) {
      $("sub-" + name).hidden = name !== sub;
    });
    document.querySelectorAll("[data-call-sub]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.callSub === sub);
    });
  }

  function switchInvTab(tab) {
    state.invTab = tab;
    ["xray", "risks", "moat"].forEach(function (name) {
      const el = $("inv-" + name);
      if (el) el.hidden = name !== tab;
    });
    document.querySelectorAll("[data-inv-tab]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.invTab === tab);
    });
  }

  const MENTOR_STRESS_CASES = {
    olx: { label: "OLX Army Buyer QR", text: "Bhaiya main army se hoon, aapka OLX wala sofa le raha hoon, advance bhej raha hoon bas QR code scan karke accept kar lo" },
    challan: { label: "Traffic Challan APK", text: "Sir aapki gaadi ka traffic challan pending hai, parivahan ka file whatsapp par bheja hai usko khol kar bhar do warna license cancel hoga" },
    sextortion: { label: "Video Sextortion", text: "Tumhara private video record ho gaya hai, you tube par upload kar dunga agar 20000 abhi nahi bheje toh" },
    hindiClone: { label: "Pure Hindi Voice-Clone", text: "पापा मेरी गाड़ी ठुक गई है, मेरे दोस्त के फोन से कर रहा हूँ, पुलिस वाले तीस हजार माँग रहे हैं अभी यूपीआई कर दो मम्मी को मत बताना" },
    mummyNews: { label: "Mummy Scam News (Safe)", text: "Mummy aaj news mein dikha rahe the ki digital arrest ke bahut scam ho rahe hain, aap kisi ko OTP mat dena" },
    bankBranch: { label: "Real Bank Branch (Safe)", text: "Namaste sir, main HDFC branch manager bol raha hoon, aapka KYC pending hai, kripya kal subah bank branch mein Aadhaar lekar aa jaiye" }
  };

  function renderXray(verdict, label) {
    if (!verdict || !$("xrayBox")) return;
    const x = verdict.xray || {};
    $("xrayBox").dataset.level = verdict.level;
    $("xrayLevel").textContent = verdict.level.toUpperCase();
    $("xrayLayer").textContent = verdict.layer || "Layer 1 On-Device Rules";
    $("xrayScore").textContent = verdict.score + "/100";
    $("xrayLatency").textContent = (x.latencyMs != null ? x.latencyMs : "<1") + " ms";
    $("xrayScript").textContent = x.script || "Latin / Hinglish";
    $("xrayMath").textContent = (x.rawScore || 0) + " + " + (x.comboBonus || 0);

    const hasSafe = x.safeContext && x.safeContext.length > 0;
    $("xraySafeState").textContent = hasSafe ? "Shield Fired ✓" : (verdict.level === "safe" ? "Clear" : "Bypassed (Real Threat)");

    const sigBox = $("xraySignals");
    sigBox.innerHTML = "";
    if (verdict.matched && verdict.matched.length) {
      verdict.matched.forEach(function (m) {
        const span = document.createElement("span");
        span.className = "xray-sig";
        span.textContent = "+" + m.w + " " + (m.en || m.id);
        sigBox.appendChild(span);
      });
      (x.combos || []).forEach(function (c) {
        const span = document.createElement("span");
        span.className = "xray-sig combo";
        span.textContent = c;
        sigBox.appendChild(span);
      });
    } else if (!hasSafe) {
      sigBox.innerHTML = '<span class="xray-empty">Zero scam signals matched — normal conversation.</span>';
    }
    if (x.cloudProvider) {
      const span = document.createElement("span");
      span.className = "xray-sig combo";
      span.textContent = "Layer 3 · " + x.cloudProvider + (x.cloudLatencyMs ? " (" + x.cloudLatencyMs + "ms)" : "");
      sigBox.appendChild(span);
    }

    const safeBanner = $("xraySafeBanner");
    if (hasSafe) {
      safeBanner.hidden = false;
      safeBanner.textContent = "Safe-Context Shield: " + x.safeContext.join(" · ") + " (Raw " + (x.rawScore || 0) + " → Forced 0)";
    } else {
      safeBanner.hidden = true;
    }

    if (label) {
      if (verdict.level === "safe") {
        state.safeChecks = (state.safeChecks || 0) + 1;
        if ($("kpiSafe")) $("kpiSafe").textContent = String(state.safeChecks);
      } else if (verdict.level === "scam") {
        state.scamChecks = (state.scamChecks || 0) + 1;
        const blockedHistory = loadHistory().filter(function (x) { return x.level === "scam"; }).length;
        if ($("kpiBlocked")) $("kpiBlocked").textContent = String(Math.max(blockedHistory, state.scamChecks));
      }
      pushLiveAction(verdict.level === "scam" ? "brand" : "wa", "X-Ray · " + label + " → " + verdict.level.toUpperCase() + " (" + verdict.score + ")", verdict.layer + " · " + (x.cloudLatencyMs || x.latencyMs || 0.2) + "ms");
    }
  }

  function updateAiModeBadge(llmLabel) {
    if (!$("aiModeBadge")) return;
    const llm = llmLabel || state.llm.provider;
    if (state.llm.connected && state.stt.connected) {
      $("aiModeBadge").textContent = (llm || "Cloud AI") + " + " + (state.stt.provider || "Whisper") + " · Live";
    } else if (state.llm.connected) {
      $("aiModeBadge").textContent = (llm || "Cloud LLM") + " · Live";
    } else {
      $("aiModeBadge").textContent = "On-Device AI · Key Ready";
    }
  }

  function mergeCloudVerdict(base, cloud) {
    if (!base || !cloud) return base;
    // Never let cloud override a verified Safe-Context & Negation Shield suppression
    if (base.xray && base.xray.safeContext && base.xray.safeContext.length > 0) return base;

    const baseRank = D.LEVELS[base.level] || 0;
    const cloudRank = D.LEVELS[cloud.level] || 0;
    const upgraded = cloudRank > baseRank || (cloudRank === baseRank && cloud.score > base.score);

    const nextScore = upgraded ? Math.max(base.score, cloud.score) : base.score;
    const nextLevel = upgraded ? cloud.level : base.level;
    const nextType = (upgraded && cloud.type && D.TYPES[cloud.type] && cloud.type !== "generic")
      ? cloud.type
      : base.type;

    const nextMatched = (base.matched || []).slice();
    if (upgraded && cloud.level !== "safe") {
      nextMatched.push({
        id: "cloud_llm",
        group: "THREAT",
        w: cloud.score,
        types: [nextType],
        hi: "AI जाँच: " + cloud.reason,
        en: "Layer 3 AI: " + cloud.reason
      });
    }

    return Object.assign({}, base, {
      score: nextScore,
      level: nextLevel,
      type: nextType,
      typeInfo: D.TYPES[nextType] || D.TYPES.generic,
      matched: nextMatched,
      layer: upgraded
        ? "Layer 3 Cloud LLM · " + (cloud.shortLabel || cloud.provider)
        : (base.layer + " + " + (cloud.shortLabel || "Cloud AI")),
      xray: Object.assign({}, base.xray || {}, {
        cloudProvider: cloud.shortLabel || cloud.provider,
        cloudModel: cloud.model || "",
        cloudLatencyMs: cloud.latencyMs || 0,
        cloudReason: cloud.reason || ""
      })
    });
  }

  function queryCloudLLM(transcript) {
    if (!state.llm.connected || !transcript || String(transcript).trim().length < 20) {
      return Promise.resolve(null);
    }
    return fetch("/api/analyze-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript: transcript })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (data && data.mode === "hybrid-cloud-llm" && data.result) {
        updateAiModeBadge(data.result.shortLabel);
        return data.result;
      }
      return null;
    }).catch(function () { return null; });
  }

  function runMentorStress(keyOrText, customLabel) {
    const preset = MENTOR_STRESS_CASES[keyOrText];
    const text = preset ? preset.text : String(keyOrText || "").trim();
    const label = preset ? preset.label : (customLabel || "Custom Mentor Test");
    if (!text) return;
    switchInvTab("xray");
    const v = D.analyse(text);

    const finalizeVerdict = function (finalV, finalLabel, isCloud) {
      renderXray(finalV, finalLabel);
      if ($("liveRukoVal")) {
        $("liveRukoVal").textContent = finalV.level === "scam"
          ? (isCloud ? "Cloud AI Caught: " : "Caught: ") + pickName(finalV.typeInfo) + " (" + finalV.score + "/100)"
          : finalV.level === "careful"
            ? "Caution Flagged (" + finalV.score + "/100)"
            : "Safe Verified (" + (finalV.xray && finalV.xray.safeContext.length ? "Negation Shield" : "Clean") + ")";
      }
      if (finalV.level === "scam") {
        toast((isCloud ? "Layer 3 Cloud AI Caught (" : "Caught Off-Script Scam (") + finalV.score + "/100): " + finalLabel);
        speakVerdict(finalV);
      } else if (finalV.level === "careful") {
        toast("Caution (" + finalV.score + "/100): " + finalLabel);
        speakVerdict(finalV);
      } else {
        toast("Safe Call Verified (0 False Alarm): " + finalLabel);
        Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
      }
    };

    // For custom off-script lines where Layer 1+2 is not yet scam & Safe-Context didn't suppress,
    // wait ~250ms for Layer 3 Groq/OpenRouter BEFORE announcing Safe so we never emit contradictory toasts or voices!
    const safeSuppressed = !!(v.xray && v.xray.safeContext && v.xray.safeContext.length > 0);
    if (!preset && state.llm.connected && v.level !== "scam" && !safeSuppressed) {
      renderXray(v, null);
      if ($("xrayLayer")) $("xrayLayer").textContent = "Checking Layer 3 Cloud AI (" + (state.llm.provider || "Cloud") + ")…";
      queryCloudLLM(text).then(function (cloud) {
        const merged = cloud ? mergeCloudVerdict(v, cloud) : v;
        const upgraded = !!(cloud && (merged.level !== v.level || merged.score > v.score));
        finalizeVerdict(merged, upgraded ? label + " (Layer 3)" : label, upgraded);
      });
      return;
    }

    finalizeVerdict(v, label, false);
  }

  function showActiveView(view) {
    state.view = view;
    appEl.dataset.view = view;
    ["home", "calls", "family", "safety"].forEach(function (name) {
      $("tab-" + name).hidden = true;
    });
    $("guard").hidden = view !== "guard";
    $("ask").hidden = view !== "ask";
    $("mScroll").scrollTop = 0;
  }

  function setLevel(level) { appEl.dataset.level = level; }

  /* ------------------------------------------------------------------ */
  /* Sync Toggles, Permissions & Counters (100% localized!)             */
  /* ------------------------------------------------------------------ */
  function syncUI() {
    const s = state.settings;
    $("autoListenToggle").checked = !!s.autoListen;
    $("autoListenSub").textContent = s.autoListen ? t("autoListenOn") : t("autoListenOff");
    $("autoListenBar").hidden = !s.autoListen;
    $("autoListenBarText").textContent = s.autoListen ? t("autoListenBadgeOn") : t("autoListenBadgeOff");

    $("autoWaToggle").checked = !!s.autoWhatsapp;
    $("autoCyberToggle").checked = !!s.autoCyber;
    $("permPhoneToggle").checked = !!s.permPhone;
    $("permContactsToggle").checked = !!s.permContacts;
    $("permWaToggle").checked = !!s.permWhatsapp;

    const activeCount = [s.permPhone, s.permContacts, s.permWhatsapp, s.autoCyber].filter(Boolean).length;
    $("permSummaryBadge").textContent = activeCount + " / 4 " + t("permActiveSuffix");
    $("setupNudgeSub").textContent = t("nudgeSub");
    $("callsSyncBadge").textContent = s.permContacts ? t("contactsSynced") : t("syncPaused");
    $("callsSyncBadge").className = "soft-badge " + (s.permContacts ? "green" : "orange");
    $("homeSafePillText").textContent = t("safePill");

    $("navWaDot").className = "nav-pip " + (s.autoWhatsapp ? "on" : "");
    $("setupWaBadge").textContent = s.autoWhatsapp ? t("waAutoLabel") : t("waManualLabel");
    $("setupCyberBadge").textContent = s.autoCyber ? t("waAutoLabel") : t("waManualLabel");

    $("waModeExplain").textContent = s.autoWhatsapp ? t("famAutoOn") : t("famAutoOff");
    $("waModeBadge").textContent = s.autoWhatsapp ? t("famTagOn") : t("famTagOff");
    $("waModeBadge").className = "mode-tag " + (s.autoWhatsapp ? "" : "off");
    $("cyberModeExplain").textContent = s.autoCyber ? t("permCyberOn") : t("permCyberOff");

    $("safeWordInput").value = s.safeWord || "KESAR";
    $("cyberEmailInput").value = s.cyberCellEmail;

    const blockedHistory = loadHistory().filter(function (x) { return x.level === "scam"; }).length;
    $("peaceChecked").textContent = String(state.recentCalls.length);
    $("peaceBlocked").textContent = String(blockedHistory || 1);
    $("peaceContacts").textContent = String(state.phonebook.length);
    if ($("coachStreakBadge")) $("coachStreakBadge").textContent = String(state.coachStreak);

    if ($("kpiBlocked")) $("kpiBlocked").textContent = String(blockedHistory);
    if ($("kpiSafe")) $("kpiSafe").textContent = String(state.safeChecks || 0);
    if ($("kpiWa")) $("kpiWa").textContent = String(state.waLog.length);
    if ($("kpiCyber")) $("kpiCyber").textContent = String(state.dossiers.length);

    const badge = $("navCyberCount");
    badge.textContent = String(state.dossiers.length);
    badge.hidden = state.dossiers.length === 0;
    $("dossierCountLabel").textContent = String(state.dossiers.length);
    applyProfilePreferences();
  }

  /* ------------------------------------------------------------------ */
  /* Hands-Free Always-On Auto-Listen Voice Router                      */
  /* ------------------------------------------------------------------ */
  let healthReady = Promise.resolve();

  function startAutoListenAmbient() {
    if (!state.settings.autoListen || state.view !== "home") return;
    const onSnippet = function (finals, interim) {
      if (!state.settings.autoListen || state.view !== "home") return;
      const snippet = (finals.slice(-140) + " " + interim).trim();
      if (!snippet) return;

      // 1. Hands-free "Ruko, <command>" voice navigation
      if (/(ruko|रुको|रूको|रुक\s?जाओ|ருக்கோ|రుకో|রুকো|રુકો|ರುಕೋ)/i.test(snippet) && Date.now() - state.autoCmdAt > 3000) {
        const cmd = D.parseCommand(snippet);
        if (cmd) {
          state.autoCmdAt = Date.now();
          if (cmd === "ask") { startAsk(); return; }
          if (cmd === "listen") { startGuard(); return; }
          if (cmd === "screen") { openIncomingSim("live"); return; }
          if (cmd === "coach") { openCoachDrill(); return; }
          if (cmd === "family") { switchTab("family"); return; }
          if (cmd === "cyber") { switchTab("safety"); return; }
          if (cmd === "helpline") { callHelpline(); return; }
        }
      }

      // 2. Automatic ambient scam trigger (hands-free protection with zero taps!)
      const v = D.analyse(snippet);
      if (v.level === "scam" || v.score >= 45) {
        startGuard({
          callerNumber: "Auto-Detected Speaker Call",
          callerLabel: "Hands-Free Auto-Listen Shield",
          channel: "Speaker Audio",
          truecallerStatus: "Blind during call"
        }, snippet);
      }
    };
    const onErr = function (code) {
      if (code === "not-allowed" || code === "service-not-allowed") {
        state.settings.autoListen = false;
        saveSettings();
        banner(t("micDenied"));
      }
    };
    healthReady.then(function () {
      if (!state.settings.autoListen || state.view !== "home") return;
      if (state.stt.connected && Speech.canRecord()) {
        Speech.startServerTranscription(LANG(), { onText: onSnippet, onError: onErr, onState: function () {} });
      } else if (Speech.supported()) {
        Speech.startContinuous(LANG(), { onText: onSnippet, onError: onErr, onState: function () {} });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Device History                                                     */
  /* ------------------------------------------------------------------ */
  function loadHistory() { return readJSON("ruko.history", []); }
  function saveHistory(list) { writeJSON("ruko.history", list.slice(0, 30)); }
  function recordEvent(verdict, snippet, existingId, callerNumber) {
    const list = loadHistory();
    const entry = {
      id: existingId || String(Date.now()),
      at: Date.now(),
      type: verdict.type,
      level: verdict.level,
      callerNumber: callerNumber || "Speaker Call",
      snippet: String(snippet || "").slice(0, 90)
    };
    const idx = list.findIndex(function (x) { return x.id === entry.id; });
    if (idx >= 0) list[idx] = entry; else list.unshift(entry);
    saveHistory(list);
    renderHistory();
    syncUI();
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
      li.innerHTML =
        "<div><strong>" + esc(pickName(info)) + "</strong><small>" + esc(x.callerNumber || "Speaker Call") + "</small></div>" +
        "<small>" + esc(d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })) + "</small>";
      ul.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Unified Recent Calls & On-Device Contacts (100% localized!)        */
  /* ------------------------------------------------------------------ */
  function renderRecents(filterText) {
    const q = String(filterText || "").toLowerCase().trim();
    const ul = $("recentCallsList");
    const items = state.recentCalls.filter(function (r) {
      const displayName = r.scamType ? pickName(D.TYPES[r.scamType]) : r.name;
      if (!q) return true;
      return displayName.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q);
    });
    if (!items.length) {
      ul.innerHTML = '<li class="muted-p">' + esc(t("historyEmpty")) + '</li>';
      return;
    }
    ul.innerHTML = items.map(function (r) {
      const displayName = r.scamType
        ? pickName(D.TYPES[r.scamType])
        : (r.name === "Unknown Number" ? t("unknownCaller") : r.name === "WhatsApp Video Call" ? t("waVideoCall") : r.name);
      const noteText = r.noteKey ? t(r.noteKey) : (r.note || "");
      const avClass = r.status === "scam" ? "red" : r.status === "safe" ? "green" : "";
      const chanIcon = r.channel === "whatsapp" ? ic("whatsapp", "xs") : ic("phone", "xs");
      const badge = r.status === "scam"
        ? '<span class="soft-badge red">' + esc(t("badgeScam")) + '</span>'
        : r.status === "safe"
          ? '<span class="soft-badge green">' + esc(t("badgeVerified")) + '</span>'
          : '<span class="soft-badge orange">' + esc(t("badgeUnknown")) + '</span>';
      const actionBtn = r.status === "unknown"
        ? '<button class="call-act-btn orange" data-rc-screen="' + esc(r.demoKey || "digital") + '" type="button">' + esc(t("btnScreen")) + '</button>'
        : r.status === "scam"
          ? '<button class="call-act-btn" data-rc-cyber="1" type="button">' + esc(t("btnReport")) + '</button>'
          : '<a class="call-act-btn green" href="tel:' + esc(D.normalisePhone(r.phone)) + '">' + esc(t("btnCall")) + '</a>';
      const initials = r.status === "unknown" ? "?" : (displayName.replace(/^["'“”‘’\s]+/, "").slice(0, 1).toUpperCase() || "!");
      return (
        '<li class="call-row ' + (r.status === "scam" ? "scam" : "") + '">' +
          '<div class="avatar-circle ' + avClass + '">' + esc(initials) + '</div>' +
          '<div class="call-info">' +
            '<div class="call-name"><span>' + esc(displayName) + '</span> ' + badge + '</div>' +
            '<div class="call-sub">' + chanIcon + '<span>' + esc(r.phone) + ' · ' + esc(r.time) + '</span></div>' +
            '<div class="call-sub"><span>' + esc(noteText) + '</span></div>' +
          '</div>' +
          actionBtn +
        '</li>'
      );
    }).join("");

    ul.querySelectorAll("[data-rc-screen]").forEach(function (b) {
      b.addEventListener("click", function () { openIncomingSim(b.dataset.rcScreen); });
    });
    ul.querySelectorAll("[data-rc-cyber]").forEach(function (b) {
      b.addEventListener("click", function () { switchTab("safety"); });
    });
  }

  function renderPhonebook(filterText) {
    const q = String(filterText || "").toLowerCase().trim();
    const ul = $("phonebookList");
    const list = state.phonebook.filter(function (c) {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q) || (c.rel || "").toLowerCase().includes(q);
    });
    if (!list.length) {
      ul.innerHTML = '<li class="muted-p">' + esc(t("historyEmpty")) + '</li>';
      return;
    }
    ul.innerHTML = list.map(function (c) {
      const inFamily = state.settings.contacts.some(function (f) { return D.normalisePhone(f.phone) === D.normalisePhone(c.phone); });
      return (
        '<li class="call-row">' +
          '<div class="avatar-circle ' + esc(c.color || "blue") + '">' + esc(c.initials || c.name.slice(0, 1)) + '</div>' +
          '<div class="call-info">' +
            '<div class="call-name"><span>' + esc(c.name) + '</span><span class="soft-badge green">' + esc(c.rel || "") + '</span></div>' +
            '<div class="call-sub">' + ic("phone", "xs") + '<span>' + esc(c.phone) + (c.whatsapp ? " · WhatsApp" : "") + '</span></div>' +
          '</div>' +
          (inFamily
            ? '<span class="soft-badge orange">' + esc(t("badgeFamily")) + '</span>'
            : '<button class="call-act-btn green" data-add-fam="' + esc(c.id) + '" type="button">' + esc(t("btnAddShield")) + '</button>') +
        '</li>'
      );
    }).join("");

    ul.querySelectorAll("[data-add-fam]").forEach(function (b) {
      b.addEventListener("click", function () {
        const c = state.phonebook.find(function (x) { return x.id === b.dataset.addFam; });
        if (c) addFamilyContact(c.name, c.rel, c.phone);
      });
    });
  }

  async function syncDeviceContacts() {
    state.settings.permContacts = true;
    saveSettings();
    if (navigator.contacts && typeof navigator.contacts.select === "function") {
      try {
        const picked = await navigator.contacts.select(["name", "tel"], { multiple: true });
        picked.forEach(function (p) {
          const name = (p.name && p.name[0]) || "Contact";
          const phone = (p.tel && p.tel[0]) || "";
          if (!phone) return;
          if (!state.phonebook.some(function (x) { return D.normalisePhone(x.phone) === D.normalisePhone(phone); })) {
            state.phonebook.unshift({
              id: "pb_" + Date.now() + Math.random(),
              name: name, rel: "Phone", phone: D.normalisePhone(phone) || phone,
              verified: true, whatsapp: true, initials: name.slice(0, 1).toUpperCase(), color: "green"
            });
          }
        });
        writeJSON("ruko.v4.phonebook", state.phonebook);
        renderPhonebook($("lookupInput").value);
        syncUI();
        toast(t("contactsSynced"));
        return;
      } catch (e) { /* cancelled */ }
    }
    renderPhonebook($("lookupInput").value);
    syncUI();
    toast(t("contactsSynced") + " (" + state.phonebook.length + ")");
  }

  function runNumberOrContactLookup(raw) {
    const q = String(raw || "").trim();
    const box = $("lookupResult");
    if (!q) { box.hidden = true; return; }

    const digits = D.normalisePhone(q);
    const saved = state.phonebook.find(function (c) {
      return c.name.toLowerCase().includes(q.toLowerCase()) || (digits && D.normalisePhone(c.phone) === digits);
    });
    if (saved && !/^\+855|89204|93118/.test(q)) {
      box.hidden = false;
      box.className = "lookup-card safe";
      box.innerHTML =
        '<div class="row-sb" style="margin-bottom:6px"><strong>' + esc(saved.name) + ' (' + esc(saved.rel) + ')</strong>' +
        '<span class="soft-badge green">' + esc(t("badgeVerified")) + '</span></div>' +
        '<div class="muted-p">' + esc(saved.phone) + ' · ' + esc(t("rcNoteSaved")) + '</div>';
      return;
    }

    const res = D.analyseNumber(q, state.dossiers);
    box.hidden = false;
    box.className = "lookup-card " + res.risk;
    const badge = res.risk === "high"
      ? '<span class="soft-badge red">' + esc(t("badgeScam")) + ' · ' + res.score + '/100</span>'
      : '<span class="soft-badge orange">' + esc(t("badgeUnknown")) + ' · ' + res.score + '/100</span>';
    box.innerHTML =
      '<div class="row-sb" style="margin-bottom:6px"><strong>' + esc(res.clean || q) + '</strong>' + badge + '</div>' +
      '<ul style="margin:0 0 8px;padding-left:18px;font-size:12.5px">' +
        res.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join("") +
      '</ul>' +
      '<div class="row-sb">' +
        '<span class="muted-p">' + esc(t("screenCtaSub")) + '</span>' +
        '<button class="call-act-btn orange" id="lookupScreenNow" type="button">' + esc(t("btnScreen")) + '</button>' +
      '</div>';
    const btn = $("lookupScreenNow");
    if (btn) btn.addEventListener("click", function () { openIncomingSim(q.includes("855") ? "whatsapp" : "digital"); });
  }

  /* ------------------------------------------------------------------ */
  /* Family Contacts & Zero-Leak WhatsApp Shield                        */
  /* ------------------------------------------------------------------ */
  function primaryContact() {
    return state.settings.contacts.find(function (c) { return c.primary; }) || state.settings.contacts[0] || null;
  }

  function upsertPhonebookContact(name, rel, phone) {
    const cleanPhone = D.normalisePhone(phone) || String(phone || "").trim();
    if (!name || !cleanPhone) return null;
    const existing = state.phonebook.find(function (x) { return D.normalisePhone(x.phone) === cleanPhone; });
    if (existing) {
      existing.name = name;
      if (rel) existing.rel = rel;
      existing.initials = name.trim().slice(0, 2).toUpperCase();
    } else {
      state.phonebook.unshift({
        id: "pb_" + Date.now() + "_" + Math.floor(Math.random() * 999),
        name: name.trim(),
        rel: (rel || "Family").trim(),
        phone: cleanPhone,
        verified: true,
        whatsapp: true,
        initials: name.trim().slice(0, 2).toUpperCase(),
        color: "green"
      });
    }
    writeJSON("ruko.v4.phonebook", state.phonebook);
    renderPhonebook($("lookupInput") ? $("lookupInput").value : "");
    syncUI();
    return cleanPhone;
  }

  function importVcfText(rawText) {
    const cards = String(rawText || "").split(/BEGIN:VCARD/i).slice(1);
    let added = 0;
    cards.forEach(function (card) {
      const fnMatch = card.match(/^FN[^:]*:(.+)$/im);
      const telMatch = card.match(/^TEL[^:]*:(.+)$/im);
      if (fnMatch && telMatch) {
        const name = fnMatch[1].trim();
        const phone = telMatch[1].trim();
        if (name && phone) {
          upsertPhonebookContact(name, "Phone Contact", phone);
          added++;
        }
      }
    });
    if (added > 0) toast("Imported " + added + " contacts privately on-device ✓");
    else toast("No valid contacts found in .vcf file");
  }

  function addFamilyContact(name, rel, phone) {
    if (state.settings.contacts.length >= 10) { toast("Max 10 family contacts"); return; }
    const cleanPhone = D.normalisePhone(phone) || String(phone || "").trim();
    if (!name || !cleanPhone) return;

    // Also save into My Contacts so Family and Calls->Contacts stay 100% synced!
    upsertPhonebookContact(name, rel || "Family", cleanPhone);

    const existing = state.settings.contacts.find(function (c) { return D.normalisePhone(c.phone) === cleanPhone; });
    // Automatically make the newly added real relative Primary so alerts go to them right away!
    state.settings.contacts.forEach(function (c) { c.primary = false; });
    if (existing) {
      existing.name = name.trim();
      if (rel) existing.rel = rel.trim();
      existing.primary = true;
    } else {
      state.settings.contacts.unshift({
        id: "c_" + Date.now(),
        name: name.trim(),
        rel: (rel || "Family").trim(),
        phone: cleanPhone,
        primary: true
      });
    }
    saveSettings();
    renderContacts();
    renderPhonebook($("lookupInput") ? $("lookupInput").value : "");
    toast(name.trim() + " added as Primary Family Alert ✓");
  }

  function renderContacts() {
    const ul = $("contactList");
    ul.innerHTML = "";
    if (!state.settings.contacts.length) {
      ul.innerHTML = '<li class="muted-p">' + esc(t("famEmpty")) + '</li>';
      return;
    }
    state.settings.contacts.forEach(function (c) {
      const li = document.createElement("li");
      li.className = "fam-row" + (c.primary ? " primary" : "");
      li.innerHTML =
        '<div><strong>' + esc(c.name) + (c.rel ? ' · ' + esc(c.rel) : '') + (c.primary ? ' · ' + esc(t("famPrimary")) : '') + '</strong><small>' + esc(c.phone) + '</small></div>' +
        '<div class="fam-acts">' +
          (!c.primary ? '<button class="call-act-btn" data-star="' + esc(c.id) + '" type="button">' + esc(t("famPrimary")) + '</button>' : '') +
          '<button class="call-act-btn" data-del="' + esc(c.id) + '" type="button">' + esc(t("famRemove")) + '</button>' +
        '</div>';
      ul.appendChild(li);
    });
    ul.querySelectorAll("[data-star]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.settings.contacts.forEach(function (c) { c.primary = c.id === b.dataset.star; });
        saveSettings(); renderContacts();
      });
    });
    ul.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.settings.contacts = state.settings.contacts.filter(function (c) { return c.id !== b.dataset.del; });
        if (state.settings.contacts.length && !state.settings.contacts.some(function (c) { return c.primary; })) state.settings.contacts[0].primary = true;
        saveSettings(); renderContacts(); renderPhonebook($("lookupInput").value);
      });
    });
  }

  function openContactPicker() {
    const ul = $("pickerList");
    ul.innerHTML = state.phonebook.filter(function (c) { return c.whatsapp; }).map(function (c) {
      return (
        '<li class="call-row">' +
          '<div class="avatar-circle green">' + esc(c.initials || c.name.slice(0, 1)) + '</div>' +
          '<div class="call-info"><div class="call-name">' + esc(c.name) + ' <span class="soft-badge green">' + esc(c.rel) + '</span></div><div class="call-sub">' + esc(c.phone) + '</div></div>' +
          '<button class="call-act-btn orange" data-pick-id="' + esc(c.id) + '" type="button">' + esc(t("famSelect")) + '</button>' +
        '</li>'
      );
    }).join("");
    ul.querySelectorAll("[data-pick-id]").forEach(function (b) {
      b.addEventListener("click", function () {
        const c = state.phonebook.find(function (x) { return x.id === b.dataset.pickId; });
        if (c) addFamilyContact(c.name, c.rel, c.phone);
        $("pickerOverlay").hidden = true;
      });
    });
    $("pickerOverlay").hidden = false;
  }

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  }

  function waUrlFor(phone, text) {
    const digits = phone ? D.normalisePhone(phone).replace(/\D/g, "") : "";
    if (isMobileDevice()) {
      return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
    }
    return "https://web.whatsapp.com/send?" + (digits ? "phone=" + digits + "&" : "") + "text=" + encodeURIComponent(text);
  }

  function waDesktopAppUrlFor(phone, text) {
    const digits = phone ? D.normalisePhone(phone).replace(/\D/g, "") : "";
    return "whatsapp://send?" + (digits ? "phone=" + digits + "&" : "") + "text=" + encodeURIComponent(text);
  }

  function formatWaMessage(w) {
    const scamLabel = pickName(D.TYPES[w.scamType] || D.TYPES.generic);
    return t("familyMsg")(scamLabel, w.callerNumber) + (w.refId ? "\n1930 Ref: " + w.refId : "");
  }

  function dispatchWhatsAppAlert(opts) {
    opts = opts || {};
    const contact = primaryContact();
    const scamType = opts.scamType || (state.lastAlert && state.lastAlert.type) || "digital_arrest";
    const callerNum = opts.callerNumber || (state.lastCallMeta && state.lastCallMeta.callerNumber) || "+91 89204 71832";
    const refId = state.lastDossier ? state.lastDossier.caseId : "";

    // Store structured data so renderWaFeed() re-renders cleanly in ANY language!
    const record = {
      id: "wa_" + Date.now(),
      at: Date.now(),
      mode: opts.mode || "manual",
      scamType: scamType,
      callerNumber: callerNum,
      refId: refId,
      toName: contact ? contact.name : "Family",
      toPhone: contact ? contact.phone : ""
    };
    state.waLog.unshift(record);
    state.waLog = state.waLog.slice(0, 15);
    writeJSON("ruko.v4.waLog", state.waLog);
    renderWaFeed();
    syncUI();

    const msg = formatWaMessage(record);
    const url = waUrlFor(record.toPhone, msg);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).catch(function () {});
    }
    fetch("/api/whatsapp-alert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contact: contact, message: msg, mode: record.mode, callerNumber: callerNum })
    }).catch(function () { /* static mode */ });

    pushLiveAction("wa", (record.mode === "auto" ? "Auto-WhatsApp Sent" : "Manual WhatsApp Sent"), record.toName + " · " + callerNum);
    toast(t("waOpenBtn") + ": " + record.toName);

    if (opts.openWindow) {
      if (opts.viaVoice) window.location.href = url;
      else window.open(url, "_blank", "noopener");
    }
    return { record: record, url: url };
  }

  function renderWaFeed() {
    const box = $("waFeed");
    if (!state.waLog.length) {
      box.innerHTML = '<div class="muted-p">' + esc(t("waEmpty")) + '</div>';
      return;
    }
    box.innerHTML = state.waLog.slice(0, 6).map(function (w, idx) {
      const time = new Date(w.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const msg = formatWaMessage(w);
      const webUrl = waUrlFor(w.toPhone, msg);
      const appUrl = waDesktopAppUrlFor(w.toPhone, msg);
      const modeLbl = w.mode === "auto" ? t("waAutoLabel") : t("waManualLabel");
      return (
        '<div class="wa-msg">' +
          '<div class="wa-msg-head"><span>' + esc(modeLbl) + ' → ' + esc(w.toName) + '</span><span>' + esc(time) + '</span></div>' +
          '<pre>' + esc(msg) + '</pre>' +
          '<div class="dossier-btns" style="margin-top:8px">' +
            '<a class="btn-soft-sm" href="' + esc(appUrl) + '">' + ic("whatsapp", "xs") + '<span>WhatsApp App</span></a>' +
            '<a class="btn-soft-sm" href="' + esc(webUrl) + '" target="_blank" rel="noopener">' + ic("whatsapp", "xs") + '<span>WhatsApp Web</span></a>' +
            '<button class="btn-soft-sm" data-copy-wa="' + idx + '" type="button">' + ic("copy", "xs") + '<span>Copy</span></button>' +
          '</div>' +
        '</div>'
      );
    }).join("");
    box.querySelectorAll("[data-copy-wa]").forEach(function (b) {
      b.addEventListener("click", function () {
        const w = state.waLog[Number(b.dataset.copyWa)];
        if (w && navigator.clipboard) {
          navigator.clipboard.writeText(formatWaMessage(w)).then(function () { toast("Copied ✓"); });
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Cyber Police (1930) Dossiers & Live Radar                          */
  /* ------------------------------------------------------------------ */
  function escalateToCyberBranch(verdict, meta, autoTriggered) {
    const dossier = D.buildIncidentDossier(verdict, {
      callerNumber: meta && meta.callerNumber,
      channel: meta && meta.channel,
      transcript: meta && meta.transcript,
      cyberCellName: state.settings.cyberCellName,
      cyberCellEmail: state.settings.cyberCellEmail
    });
    dossier.autoTriggered = !!autoTriggered;
    state.lastDossier = dossier;
    state.dossiers.unshift(dossier);
    state.dossiers = state.dossiers.slice(0, 20);
    writeJSON("ruko.v4.dossiers", state.dossiers);

    state.recentCalls.unshift({
      id: "rc_" + Date.now(),
      scamType: verdict.type,
      name: dossier.scamNameEn,
      phone: dossier.callerNumber,
      channel: String(dossier.channel).toLowerCase().includes("whatsapp") ? "whatsapp" : "phone",
      status: "scam",
      time: "Just now",
      noteKey: "rcNoteBlocked",
      demoKey: null
    });
    state.recentCalls = state.recentCalls.slice(0, 15);
    writeJSON("ruko.v4.recents", state.recentCalls);

    const rk = state.radar[verdict.type] ? verdict.type : "digital_arrest";
    state.radar[rk].count = (state.radar[rk].count || 0) + 1;
    writeJSON("ruko.v4.radar", state.radar);

    renderRecents($("lookupInput").value);
    renderDossiers();
    renderRadar();
    syncUI();

    fetch("/api/cyber-escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dossier)
    }).catch(function () { /* static mode */ });

    pushLiveAction("cyber", (autoTriggered ? "1930 Dossier Auto-Sealed" : "1930 Dossier Sealed"), dossier.callerNumber + " · " + dossier.caseId);
    toast(dossier.caseId + " ✓");
    return dossier;
  }

  function mailtoFor(d) {
    return "mailto:" + encodeURIComponent(d.cyberCellEmail) + "?subject=" + encodeURIComponent(d.emailSubject) + "&body=" + encodeURIComponent(d.emailBody);
  }

  function renderDossiers() {
    const box = $("dossierList");
    if (!state.dossiers.length) {
      box.innerHTML = '<div class="muted-p">' + esc(t("cyberEmpty")) + '</div>';
      return;
    }
    box.innerHTML = state.dossiers.slice(0, 8).map(function (d) {
      const time = new Date(d.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const localizedScam = pickName(D.TYPES[d.scamType] || D.TYPES.generic);
      return (
        '<article class="dossier-card">' +
          '<div class="row-sb">' +
            '<span class="dossier-id">' + esc(d.caseId) + '</span>' +
            '<span class="soft-badge blue">' + esc(t("cyberPreviewBadge")) + '</span>' +
          '</div>' +
          '<div class="dossier-h">' + esc(d.callerNumber) + ' · ' + esc(localizedScam) + '</div>' +
          '<div class="muted-p">' + esc(d.cyberCellName) + ' · ' + esc(time) + '</div>' +
          '<details class="mail-details">' +
            '<summary>' + esc(t("cyberReadMail")) + '</summary>' +
            '<pre class="mail-pre">Subject: ' + esc(d.emailSubject) + '\n\n' + esc(d.emailBody) + '</pre>' +
            '<pre class="mail-pre">Subject: ' + esc(d.cyberAckSubject) + '\n\n' + esc(d.cyberAckBody) + '</pre>' +
          '</details>' +
          '<div class="dossier-btns">' +
            '<a class="btn-soft-sm" href="' + esc(mailtoFor(d)) + '">' + ic("mail", "xs") + '<span>' + esc(t("cyberSendReal")) + '</span></a>' +
            '<a class="btn-soft-sm" href="tel:1930">' + ic("phone", "xs") + '<span>' + esc(t("cyberCall1930")) + '</span></a>' +
            '<button class="btn-soft-sm" data-copy-dossier="' + esc(d.caseId) + '" type="button">' + ic("copy", "xs") + '<span>' + esc(t("cyberCopy")) + '</span></button>' +
            '<button class="btn-soft-sm" data-dl-dossier="' + esc(d.caseId) + '" type="button">' + ic("download", "xs") + '<span>' + esc(t("cyberSave")) + '</span></button>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    box.querySelectorAll("[data-copy-dossier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = state.dossiers.find(function (x) { return x.caseId === btn.dataset.copyDossier; });
        if (d && navigator.clipboard) navigator.clipboard.writeText(d.emailSubject + "\n\n" + d.emailBody);
        toast(t("cyberCopy") + " ✓");
      });
    });
    box.querySelectorAll("[data-dl-dossier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = state.dossiers.find(function (x) { return x.caseId === btn.dataset.dlDossier; });
        if (!d) return;
        const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = d.caseId + ".json"; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      });
    });
  }

  function renderRadar() {
    const grid = $("radarGrid");
    grid.innerHTML = Object.keys(state.radar).map(function (key) {
      const info = D.TYPES[key] || D.TYPES.generic;
      const item = state.radar[key];
      return (
        '<div class="radar-box">' +
          '<strong>' + Number(item.count || 0).toLocaleString("en-IN") + '</strong>' +
          '<span>' + esc(pickName(info)) + '</span>' +
          '<small>' + esc(item.city || "Pan-India") + '</small>' +
        '</div>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* 30-Second Family Voice Coaching Drill                              */
  /* ------------------------------------------------------------------ */
  function openCoachDrill() {
    $("coachResult").hidden = true;
    $("coachOverlay").hidden = false;
    Speech.playClip(state.lang, "coach_prompt", t("coachPromptText"), LANG());
  }

  function closeCoachDrill() {
    Speech.stopSpeaking();
    $("coachOverlay").hidden = true;
  }

  function finishCoachChoice(safe) {
    const box = $("coachResult");
    box.hidden = false;
    if (safe) {
      box.className = "type-result safe";
      box.textContent = t("coachWinText");
      state.coachStreak++;
      localStorage.setItem("ruko.v4.coachStreak", String(state.coachStreak));
      syncUI();
      pushLiveAction("brand", "Family Voice Drill Passed", "Streak: " + state.coachStreak + " (" + state.lang.toUpperCase() + ")");
      Speech.playClip(state.lang, "coach_win", t("coachWinText"), LANG());
    } else {
      box.className = "type-result careful";
      box.textContent = t("coachWarnText");
      Speech.playClip(state.lang, "careful", t("coachWarnText"), LANG());
    }
  }

  /* ------------------------------------------------------------------ */
  /* Waveform & Guard Rendering                                         */
  /* ------------------------------------------------------------------ */
  function initWaveBars() {
    const box = $("waveBars");
    if (!box || box.children.length) return;
    for (let i = 0; i < 16; i++) {
      const bar = document.createElement("div");
      bar.className = "wave-bar";
      box.appendChild(bar);
    }
  }
  function paintWave(levels) {
    const bars = $("waveBars").children;
    for (let i = 0; i < bars.length; i++) bars[i].style.height = (levels[i] || 15) + "%";
  }
  function startSynthWave() {
    stopSynthWave();
    state.waveTimer = setInterval(function () {
      const arr = [];
      for (let i = 0; i < 16; i++) arr.push(16 + Math.floor(Math.random() * 78));
      paintWave(arr);
    }, 150);
  }
  function stopSynthWave() {
    if (state.waveTimer) { clearInterval(state.waveTimer); state.waveTimer = null; }
    paintWave([14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14]);
  }

  function highlight(text, spans) {
    const merged = [];
    spans.forEach(function (s) {
      const last = merged[merged.length - 1];
      if (last && s.start < last.end) last.end = Math.max(last.end, s.end);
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

    $("guardCallerNum").textContent = g.meta.callerNumber;
    $("guardCallerSub").textContent = g.meta.callerLabel + " · " + g.meta.channel;
    $("guardTcPill").textContent = "Truecaller: " + g.meta.truecallerStatus;
    if ($("liveTcVal")) $("liveTcVal").textContent = g.meta.truecallerStatus;

    $("transcript").innerHTML = full
      ? highlight(full, live.spans)
      : '<span class="ph">' + esc(t("transcriptEmpty")) + "</span>";

    const level = !full ? "listening" : v.level;
    setLevel(level);
    $("statusText").textContent = !full ? t("listening") : levelText(v.level);
    $("statusScoreSub").textContent = full ? pickName(v.typeInfo) : t("listening");
    $("guardScoreNum").textContent = String(full ? v.score : 0);
    if ($("guardLayerPill")) $("guardLayerPill").textContent = g.cloudProvider || (v && v.layer) || "Layer 1 Rules + Layer 2 Semantic Intent";

    if ($("liveRukoVal")) {
      $("liveRukoVal").textContent = !full
        ? "Listening live…"
        : v.level === "scam" ? "Scam Stopped (" + v.score + "/100)" : v.level === "careful" ? "Warning (" + v.score + "/100)" : "Safe (" + v.score + "/100)";
    }

    const m = meterFor(v);
    $("meterFill").style.width = (full ? m.pct : 0) + "%";
    $("meterFill").style.background = m.color;
    if (full) renderXray(live);

    const ul = $("flags");
    ul.innerHTML = "";
    if (!v.matched.length) ul.innerHTML = '<li class="none">' + esc(t("noFlags")) + "</li>";
    else v.matched.forEach(function (s) { const li = document.createElement("li"); li.textContent = pickName(s); ul.appendChild(li); });
  }

  /* ------------------------------------------------------------------ */
  /* Neural Speech + Red Scam Alert Overlay                             */
  /* ------------------------------------------------------------------ */
  function warningSpeech(verdict) {
    if (verdict.level === "scam") return t("spokenScamPre") + " " + pickWhy(verdict.typeInfo) + " " + t("spokenScamPost");
    return t("spokenCareful");
  }
  function clipKeyForVerdict(verdict) {
    if (!verdict) return "scam_generic";
    if (verdict.level === "safe") return "safe";
    if (verdict.level === "careful") return "careful";
    if (verdict.type === "digital_arrest") return "scam_digital";
    if (verdict.type === "bank_kyc" || verdict.type === "upi_collect") return "scam_bank";
    if (verdict.type === "family_emergency") return "scam_family";
    return "scam_generic";
  }
  function speakVerdict(verdict) {
    return Speech.playClip(state.lang, clipKeyForVerdict(verdict), warningSpeech(verdict), LANG());
  }

  function fillAlert(verdict) {
    $("alertType").textContent = pickName(verdict.typeInfo);
    $("alertWhy").textContent = pickWhy(verdict.typeInfo);
    const meta = state.lastCallMeta || { callerNumber: "Speaker Call", channel: "Voice" };
    $("alertCallerTag").textContent = meta.callerNumber + " · " + meta.channel;

    const isFamilyScam = verdict.type === "family_emergency";
    $("alertSafeWordBox").hidden = !isFamilyScam;
    if (isFamilyScam) {
      $("alertSafeWordVal").textContent = (state.settings.safeWord || "KESAR").toUpperCase();
      const pc = primaryContact();
      const link = $("alertCallRealFamily");
      if (pc) { link.href = "tel:" + D.normalisePhone(pc.phone); link.textContent = t("btnCall") + " " + pc.name + " (" + pc.phone + ")"; }
      else { link.href = "tel:1930"; link.textContent = t("call1930"); }
    }
  }

  function clearWaCountdown() { if (state.waTimer) { clearInterval(state.waTimer); state.waTimer = null; } }

  function setupAlertAutomation(verdict, fullText) {
    clearWaCountdown();
    const meta = state.lastCallMeta || { callerNumber: "Speaker Call", channel: "Voice" };
    meta.transcript = fullText;

    const pc = primaryContact();
    const targetLabel = pc ? pc.name + " (" + pc.phone + ")" : "Family";
    const waDesc = $("alertWaDesc");
    const waBtn = $("alertWaActionBtn");
    const barWrap = $("alertWaBarWrap");
    const bar = $("alertWaBar");

    if (state.settings.autoWhatsapp) {
      state.waCountdown = 5;
      barWrap.hidden = false;
      bar.style.width = "100%";
      waDesc.textContent = targetLabel + " · 5s…";
      waBtn.textContent = t("no");
      waBtn.onclick = function () {
        clearWaCountdown();
        barWrap.hidden = true;
        waDesc.textContent = t("famTagOff");
        waBtn.textContent = t("tellFamily");
        waBtn.onclick = function () {
          dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamType: verdict.type });
          waDesc.textContent = t("waManualLabel") + " → " + targetLabel;
        };
      };

      state.waTimer = setInterval(function () {
        state.waCountdown--;
        bar.style.width = Math.max(0, state.waCountdown * 20) + "%";
        if (state.waCountdown > 0) {
          waDesc.textContent = targetLabel + " · " + state.waCountdown + "s…";
        } else {
          clearWaCountdown();
          barWrap.hidden = true;
          const out = dispatchWhatsAppAlert({ mode: "auto", openWindow: false, callerNumber: meta.callerNumber, scamType: verdict.type });
          waDesc.textContent = t("waAutoLabel") + " → " + targetLabel;
          waBtn.textContent = t("waOpenBtn");
          waBtn.onclick = function () { window.open(out.url, "_blank", "noopener"); };
        }
      }, 1000);
    } else {
      barWrap.hidden = true;
      waDesc.textContent = t("famTagOff");
      waBtn.textContent = t("waOpenBtn");
      waBtn.onclick = function () {
        dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamType: verdict.type });
        waDesc.textContent = t("waManualLabel") + " → " + targetLabel;
      };
    }

    const cyDesc = $("alertCyberDesc");
    const cyBtn = $("alertCyberActionBtn");
    if (state.settings.autoCyber) {
      const dossier = escalateToCyberBranch(verdict, meta, true);
      cyDesc.textContent = dossier.caseId + " · " + t("cyberPreviewBadge");
      cyBtn.textContent = t("btnReport");
      cyBtn.onclick = function () { closeAlert(); switchTab("safety"); };
    } else {
      state.lastDossier = null;
      cyDesc.textContent = t("permCyberOff");
      cyBtn.textContent = t("btnReport");
      cyBtn.onclick = function () {
        const dossier = escalateToCyberBranch(verdict, meta, false);
        cyDesc.textContent = dossier.caseId + " · " + t("cyberPreviewBadge");
        cyBtn.onclick = function () { closeAlert(); switchTab("safety"); };
      };
    }
  }

  function openAlert(verdict, opts) {
    opts = opts || {};
    state.lastAlert = verdict;
    state.alertOpen = true;
    fillAlert(verdict);
    setupAlertAutomation(verdict, opts.transcript || "");
    $("alert").hidden = false;
    $("alertListen").hidden = !opts.listening;
    $("alertListen").textContent = t("listening");
    $("voiceHint").hidden = !opts.listening;
    $("closeAlert").focus();
  }

  function closeAlert() {
    clearWaCountdown();
    state.alertOpen = false;
    $("alert").hidden = true;
    Speech.stopSpeaking();
  }

  function callHelpline() { window.location.href = "tel:1930"; }
  function replayAlert() { if (state.lastAlert) speakVerdict(state.lastAlert); }

  /* ------------------------------------------------------------------ */
  /* Guard: Live Listening & Native 8-Language Demos                    */
  /* ------------------------------------------------------------------ */
  function newGuard(demo, meta) {
    return {
      demo: !!demo,
      meta: meta || { callerNumber: "Speaker Call", callerLabel: "Phone / WhatsApp", channel: "Speaker", truecallerStatus: "Blind during call" },
      finals: "", interim: "", best: null, spoken: 0, recId: null, timer: null, cmdPos: 0, cmdAt: 0,
      cloudTimer: null, cloudLastLen: 0, cloudInFlight: false, cloudProvider: ""
    };
  }

  function scheduleCloudGuardCheck(g, full) {
    if (!g || !state.llm.connected || !full || full.length < 28) return;
    if (g.best && g.best.level === "scam") return;
    if (g.best && g.best.xray && g.best.xray.safeContext && g.best.xray.safeContext.length > 0) return;
    if (g.cloudInFlight || full.length - g.cloudLastLen < 22) return;

    if (g.cloudTimer) clearTimeout(g.cloudTimer);
    g.cloudTimer = setTimeout(function () {
      if (state.guard !== g || g.cloudInFlight) return;
      g.cloudInFlight = true;
      g.cloudLastLen = full.length;
      queryCloudLLM(full).then(function (cloud) {
        g.cloudInFlight = false;
        if (!cloud || state.guard !== g) return;
        g.cloudProvider = cloud.provider || "Layer 3 Cloud LLM";
        const merged = mergeCloudVerdict(g.best || D.analyse(full), cloud);
        if (!g.best || merged.score > g.best.score || (D.LEVELS[merged.level] || 0) > (D.LEVELS[g.best.level] || 0)) {
          g.best = merged;
          renderGuard();
          renderXray(merged, "Live Call (Layer 3)");
          escalate(g.best, full);
        } else {
          renderGuard();
        }
      });
    }, 850);
  }

  function onGuardText(finals, interim) {
    const g = state.guard;
    if (!g) return;
    if (state.alertOpen && !g.demo) { handleVoiceCommand(finals, interim); return; }
    g.finals = finals; g.interim = interim;
    const full = (finals + " " + interim).trim();
    const v = D.analyse(full);
    if (!g.best || v.score >= g.best.score) g.best = v;
    renderGuard();
    escalate(g.best, full);
    scheduleCloudGuardCheck(g, full);
  }

  function escalate(verdict, full) {
    const g = state.guard;
    if (!g) return;
    if (verdict.level === "careful" && g.spoken < 1) {
      g.spoken = 1; buzz([150, 80, 150]); beep(2);
      speakVerdict(verdict);
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      pushLiveAction("brand", "Early Caution Spoken", pickName(verdict.typeInfo));
    } else if (verdict.level === "scam" && g.spoken < 2) {
      g.spoken = 2; g.cmdPos = g.finals.length; state.lastCallMeta = g.meta;
      buzz([300, 120, 300, 120, 300]); beep(4);
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      openAlert(verdict, { listening: !g.demo && (Speech.supported() || (state.stt.connected && Speech.canRecord())), transcript: full });
      speakVerdict(verdict);
    }
  }

  function handleVoiceCommand(finals, interim) {
    const g = state.guard;
    const fresh = (finals.slice(g.cmdPos) + " " + interim).trim();
    if (!/(ruko|रुको|रूको|रुक\s?जाओ|ருக்கோ|రుకో|রুকো|રુકો|ರುಕೋ)/i.test(fresh)) return;
    const cmd = D.parseCommand(fresh);
    if (!cmd || Date.now() - g.cmdAt < 2500) return;
    g.cmdAt = Date.now(); g.cmdPos = finals.length;
    if (cmd === "helpline") callHelpline();
    else if (cmd === "family") dispatchWhatsAppAlert({ mode: "manual", openWindow: true, viaVoice: true });
    else if (cmd === "cyber") { closeAlert(); switchTab("safety"); }
    else if (cmd === "cancel") { clearWaCountdown(); $("alertWaBarWrap").hidden = true; $("alertWaDesc").textContent = t("famTagOff"); }
    else if (cmd === "repeat") replayAlert();
    else if (cmd === "stop") { closeAlert(); stopGuard(); }
  }

  function setGuardMicMode(text) {
    if ($("guardMicMode")) $("guardMicMode").textContent = text;
  }

  function pulseWaveOnce() {
    const arr = [];
    for (let i = 0; i < 16; i++) arr.push(28 + Math.floor(Math.random() * 68));
    paintWave(arr);
    setTimeout(function () {
      if (state.guard && !state.waveTimer) {
        paintWave([16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16]);
      }
    }, 360);
  }

  function startServerMicInGuard(g) {
    const label = state.stt.provider || "Cloud Whisper";
    setGuardMicMode("Live Mic (" + label + ") · Speak as caller now!");
    Speech.startServerTranscription(LANG(), {
      onLevels: paintWave,
      onStatus: function (msg) {
        if (state.guard === g) setGuardMicMode(label + " · " + msg);
      },
      onText: function (finals, interim) {
        if (state.guard !== g) return;
        const base = g.typedFinals ? g.typedFinals + " " : "";
        onGuardText((base + finals).trim(), interim);
      },
      onError: function (code) {
        if (state.guard !== g) return;
        if (code === "not-allowed" || code === "audio-capture") {
          banner(t("micDenied"));
          setGuardMicMode("Mic blocked · Allow mic access or type caller's lines below");
        } else if (Speech.supported()) {
          startBrowserSpeechInGuard(g);
          return;
        } else {
          setGuardMicMode("Mic unavailable · Type caller's lines below");
        }
        if ($("guardSayInput")) $("guardSayInput").focus();
      },
      onState: function () {}
    });
  }

  function startBrowserSpeechInGuard(g) {
    setGuardMicMode("Starting Live Mic…");
    Speech.startContinuous(LANG(), {
      onState: function (active) {
        if (state.guard !== g) return;
        if (active) setGuardMicMode("Live Mic Active · Speak as caller now!");
      },
      onHearing: function (hearing) {
        if (state.guard !== g) return;
        if (hearing) {
          setGuardMicMode("Hearing voice…");
          pulseWaveOnce();
        }
      },
      onText: function (finals, interim) {
        if (state.guard !== g) return;
        pulseWaveOnce();
        const base = g.typedFinals ? g.typedFinals + " " : "";
        onGuardText((base + finals).trim(), interim);
      },
      onError: function (code) {
        if (state.guard !== g) return;
        Speech.stop();
        if (code === "not-allowed" || code === "audio-capture") {
          banner(t("micDenied"));
          setGuardMicMode("Mic blocked · Allow mic or type lines below");
          if ($("guardSayInput")) $("guardSayInput").focus();
        } else {
          startLocalWhisperInGuard(g);
        }
      }
    });
  }

  function startLocalWhisperInGuard(g) {
    if (!window.RukoWhisperLocal || !Speech.canRecord()) {
      setGuardMicMode("Type caller's lines below to test live");
      if ($("guardSayInput")) $("guardSayInput").focus();
      return;
    }
    window.RukoWhisperLocal.start(state.lang, {
      onStatus: function (msg) {
        if (state.guard === g) setGuardMicMode(msg);
      },
      onLevels: function (bars) {
        if (state.guard === g) paintWave(bars);
      },
      onText: function (finals, interim) {
        if (state.guard !== g) return;
        const base = g.typedFinals ? g.typedFinals + " " : "";
        onGuardText((base + finals).trim(), interim);
      },
      onError: function () {
        if (state.guard !== g) return;
        setGuardMicMode("Mic unavailable · Type caller's lines below");
        if ($("guardSayInput")) $("guardSayInput").focus();
      }
    });
  }

  function startGuard(meta, seedText) {
    Speech.unlockAudio();
    banner("");
    cleanupActiveViews();
    const g = state.guard = newGuard(false, meta);
    g.typedFinals = "";
    showActiveView("guard");
    $("demoBadge").hidden = true;
    if ($("guardSayForm")) $("guardSayForm").hidden = false;
    renderGuard();
    beep(0);
    if (seedText) {
      g.typedFinals = seedText;
      onGuardText(seedText, "");
    }

    setGuardMicMode("Connecting live microphone…");
    healthReady.then(function () {
      if (state.guard !== g) return;

      // Tier 1: Cloud Whisper (/api/transcribe via Groq Whisper v3) — works in Chrome, Safari, Firefox, Mobile & Electron!
      if (state.stt.connected && Speech.canRecord()) {
        startServerMicInGuard(g);
        return;
      }

      // Tier 2: Chrome / Edge native Web Speech (no competing getUserMedia stream)
      if (Speech.supported()) {
        startBrowserSpeechInGuard(g);
        return;
      }

      // Tier 3: Safari / Firefox / Electron offline — 100% Free On-Device Browser Whisper AI
      if (window.RukoWhisperLocal && Speech.canRecord()) {
        startLocalWhisperInGuard(g);
        return;
      }

      // Tier 4: Always-working inline caller simulator
      setGuardMicMode("Type caller's lines below (works in every browser)");
      if ($("guardSayInput")) $("guardSayInput").focus();
    });
  }

  function runDemo(key) {
    Speech.unlockAudio();
    cleanupActiveViews();
    banner("");
    const script = DEMOS[key];
    if (!script) return;
    const rawText = (script.texts && script.texts[state.lang]) || script.text;
    const words = rawText.split(" ");
    const g = state.guard = newGuard(true, {
      callerNumber: script.callerNumber, callerLabel: script.callerLabel,
      channel: script.channel, truecallerStatus: script.truecallerStatus
    });
    showActiveView("guard");
    $("demoBadge").hidden = false;
    if ($("guardSayForm")) $("guardSayForm").hidden = true;
    setGuardMicMode("Sample Call Playback");
    renderGuard();
    startSynthWave();
    let i = 0;
    g.timer = setInterval(function () {
      if (!state.guard || state.guard !== g) { clearInterval(g.timer); stopSynthWave(); return; }
      i++;
      onGuardText(words.slice(0, i).join(" "), "");
      if (i >= words.length) {
        clearInterval(g.timer); stopSynthWave();
        if (key === "safe") Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
      }
    }, 185);
  }

  function stopGuard() { cleanupActiveViews(); switchTab(state.tab); }

  function cleanupActiveViews() {
    if (state.guard && state.guard.timer) clearInterval(state.guard.timer);
    if (state.guard && state.guard.cloudTimer) clearTimeout(state.guard.cloudTimer);
    state.guard = null;
    if (state.ask) { state.ask.alive = false; if (state.ask.cancel) state.ask.cancel(null); }
    state.ask = null;
    if (state.incAutoTimer) { clearTimeout(state.incAutoTimer); state.incAutoTimer = null; }
    stopSynthWave();
    Speech.stopRingtone();
    Speech.stop();
    if (window.RukoWhisperLocal) window.RukoWhisperLocal.stop();
    Speech.stopSpeaking();
    $("incomingOverlay").hidden = true;
    closeAlert();
  }

  /* ------------------------------------------------------------------ */
  /* Incoming Call Simulator (Auto-Screens when Auto-Listen is ON!)     */
  /* ------------------------------------------------------------------ */
  const LIVE_DUMMY_META = {
    callerNumber: "+91 89204 71832",
    callerLabel: "Live Dummy Call · You play the caller",
    channel: "Mobile Call (Live)",
    truecallerStatus: "Unknown · 0 spam reports"
  };

  function openIncomingSim(demoKey) {
    Speech.unlockAudio();
    cleanupActiveViews();
    const isLive = demoKey === "live";
    const d = isLive ? LIVE_DUMMY_META : (DEMOS[demoKey] || DEMOS.digital);
    state.incomingKey = demoKey || "live";
    $("incChannel").textContent = d.channel;
    $("incNumber").textContent = d.callerNumber;
    $("incLabel").textContent = d.callerLabel;
    $("incTcStatus").textContent = d.truecallerStatus;
    if ($("incScreenTitle")) {
      $("incScreenTitle").textContent = isLive ? "Let Ruko Screen (You Speak as Caller)" : "Let Ruko Answer & Check";
    }
    if ($("incScreenSub")) {
      $("incScreenSub").textContent = isLive ? "Ruko greets first, then listens live to your voice or text" : "Ruko asks who is calling before you talk";
    }
    if ($("incPlayDemoBtn")) $("incPlayDemoBtn").hidden = !isLive;
    $("incScreenLive").hidden = true;
    $("incActions").hidden = false;
    $("incomingOverlay").hidden = false;
    Speech.startRingtone();

    if (state.settings.autoListen) {
      toast("Hands-Free Auto-Listen: Auto-screening in 2s…");
      state.incAutoTimer = setTimeout(function () { runAiScreener(); }, 2000);
    }
  }

  function closeIncomingSim() {
    if (state.incAutoTimer) { clearTimeout(state.incAutoTimer); state.incAutoTimer = null; }
    Speech.stopRingtone();
    $("incomingOverlay").hidden = true;
    if (state.settings.autoListen) startAutoListenAmbient();
  }

  async function runAiScreener() {
    Speech.unlockAudio();
    if (state.incAutoTimer) { clearTimeout(state.incAutoTimer); state.incAutoTimer = null; }
    const key = state.incomingKey || "live";
    Speech.stopRingtone();
    $("incActions").hidden = true;
    $("incScreenLive").hidden = false;
    $("incAiSay").textContent = "\u201C" + t("screenerPrompt") + "\u201D";
    $("incAiHear").textContent = t("voiceName");
    await Speech.playClip(state.lang, "screener", t("screenerPrompt"), LANG());
    $("incAiHear").textContent = key === "live" ? "Your turn — speak as the caller now…" : t("listening");
    setTimeout(function () {
      $("incomingOverlay").hidden = true;
      if (key === "live") startGuard(LIVE_DUMMY_META);
      else runDemo(key);
    }, 350);
  }

  /* ------------------------------------------------------------------ */
  /* Ask Ruko (Voice Q&A in ALL 8 Languages!)                           */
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
    if ($("askStatusText")) $("askStatusText").textContent = "Ruko is speaking…";
    return Speech.say(text, LANG()).then(function () {
      if (state.ask === a && $("askStatusText") && $("askStatusText").textContent === "Ruko is speaking…") {
        $("askStatusText").textContent = t("listening");
      }
    });
  }

  function typedFallback(a) {
    return new Promise(function (resolve) {
      const form = document.createElement("form");
      form.className = "stack";
      form.innerHTML = '<textarea rows="2"></textarea><button class="btn-solid" type="submit">' + esc(t("typeCheck")) + "</button>";
      form.querySelector("textarea").placeholder = t("typePlaceholder");
      $("chat").appendChild(form);
      a.cancel = function (v) { form.remove(); resolve(v); };
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const val = form.querySelector("textarea").value.trim();
        if (!val) return;
        form.remove(); a.cancel = null; resolve(val);
      });
    });
  }

  function listenOnceAuto(opts) {
    return healthReady.then(function () {
      // Prefer Groq Whisper v3 (consistent Indian accent & Hinglish accuracy in every browser including Electron & Safari)
      if (state.stt.connected && Speech.canRecord()) return Speech.listenOnceServer(LANG(), opts);
      if (Speech.supported()) return Speech.listenOnce(LANG(), opts);
      return Promise.reject(new Error("unsupported"));
    });
  }

  if ($("askMic")) {
    $("askMic").style.cursor = "pointer";
    $("askMic").title = "Tap to finish speaking";
    $("askMic").addEventListener("click", function () {
      if (Speech.stopListeningOnce) Speech.stopListeningOnce();
    });
  }

  async function hearDescription(a) {
    for (let i = 0; i < 2 && a.alive; i++) {
      setAskMic(true, t("askListen"));
      try {
        const r = await listenOnceAuto({ onInterim: function (txt) { setAskMic(true, txt); }, timeoutMs: 9000 });
        setAskMic(false);
        if (!a.alive) return null;
        const words = r.text.split(/\s+/).filter(Boolean).length;
        const unsure = r.confidence > 0 && r.confidence < 0.35;
        if ((words >= 2 || r.text.length >= 8) && !unsure) return r.text;
        if (words >= 1 && i === 1) return r.text;
      } catch (e) {
        setAskMic(false);
        if (!a.alive) return null;
        if (e.message === "not-allowed" || e.message === "service-not-allowed" || e.message === "audio-capture" || e.message === "unsupported") {
          if (e.message !== "unsupported") banner(t("micDenied"));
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
        done = true; a.cancel = null; $("yn").hidden = true; setAskMic(false); Speech.stop(); resolve(v);
      };
      a.cancel = finish;
      $("ynYes").onclick = function () { bubble("you", t("yes")); finish("yes"); };
      $("ynNo").onclick = function () { bubble("you", t("no")); finish("no"); };
      $("yn").hidden = false;

      (async function () {
        for (let i = 0; i < 2 && !done; i++) {
          setAskMic(true, t("askListen"));
          try {
            const r = await listenOnceAuto({ onInterim: function (txt) { if (!done) setAskMic(true, txt); }, timeoutMs: 7000 });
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
        setAskMic(false);
      })();
    });
  }

  function questionPlan() {
    const mk = function (group, q, ans, w, types, id) { return { group: group, q: q, ans: ans, w: w, types: types, id: id }; };
    return [
      mk("CRED", "qCred", "ansCred", 70, ["bank_kyc"], "ans_cred"),
      mk("MONEY", "qMoney", "ansMoney", 34, ["digital_arrest", "fake_job_invest"], "ans_money"),
      mk("SECRET", "qSecret", "ansSecret", 28, ["digital_arrest"], "ans_secret"),
      mk("REMOTE", "qRemote", "ansRemote", 60, ["remote_access"], "ans_remote"),
      mk("THREAT", "qThreat", "ansThreat", 26, ["digital_arrest", "bank_kyc"], "ans_threat")
    ];
  }

  async function startAsk() {
    Speech.unlockAudio();
    banner("");
    cleanupActiveViews();
    const a = state.ask = { alive: true, cancel: null };
    showActiveView("ask");
    $("chat").innerHTML = ""; $("yn").hidden = true;
    setAskStatus("listening", t("listening"));

    await ruSay(a, t("askOpen"));
    if (!a.alive) return;
    const text = await hearDescription(a);
    if (!a.alive || !text) return;
    bubble("you", text);

    const extras = [];
    const answerSignal = function (p) {
      const obj = { id: p.id, group: p.group, w: p.w, types: p.types };
      Object.keys(I18N).forEach(function (k) { obj[k] = I18N[k][p.ans]; });
      return obj;
    };
    let verdict = D.analyse(text, extras);
    setAskStatus(verdict.level === "safe" ? "listening" : verdict.level, verdict.level === "safe" ? t("listening") : levelText(verdict.level), verdict);

    const plan = questionPlan().filter(function (p) { return !verdict.matched.some(function (m) { return m.group === p.group; }); });
    let asked = 0;
    for (let i = 0; i < plan.length && asked < 3 && verdict.level !== "scam" && a.alive; i++) {
      const p = plan[i]; asked++;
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

    // Layer 3 Cloud LLM rescue for subtle off-script calls described in Ask Ruko
    const askSafeSuppressed = !!(verdict.xray && verdict.xray.safeContext && verdict.xray.safeContext.length > 0);
    if (state.llm.connected && verdict.level !== "scam" && !askSafeSuppressed) {
      const cloud = await queryCloudLLM(text);
      if (!a.alive) return;
      if (cloud) {
        verdict = mergeCloudVerdict(verdict, cloud);
        renderXray(verdict, "Ask Ruko (Layer 3)");
      }
    }

    setAskStatus(verdict.level, levelText(verdict.level), verdict);
    const flags = verdict.matched.map(function (s) { return pickName(s); });
    if (flags.length) bubble("note", flags.join(" · "));

    if (verdict.level === "scam") {
      state.lastCallMeta = { callerNumber: "Ask Ruko", channel: "Voice Q&A" };
      bubble("ruko", pickName(verdict.typeInfo) + ": " + pickWhy(verdict.typeInfo));
      buzz([300, 120, 300]); beep(4);
      recordEvent(verdict, text, null, "Ask Ruko");
      openAlert(verdict, { listening: false, transcript: text });
      await speakVerdict(verdict);
    } else if (verdict.level === "careful") {
      recordEvent(verdict, text, null, "Ask Ruko");
      buzz([150, 80, 150]);
      await Speech.playClip(state.lang, "careful", t("spokenCarefulAsk"), LANG());
    } else {
      await Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
    }
  }

  function stopAsk() { cleanupActiveViews(); switchTab(state.tab); }

  function typedCheck(text, callerNum) {
    const v = D.analyse(text);
    const applyTyped = function (verdict, tag) {
      renderXray(verdict, tag);
      const box = $("typeResult");
      box.hidden = false;
      box.className = "type-result " + verdict.level;
      box.textContent = levelText(verdict.level) + (verdict.level !== "safe" ? " · " + pickName(verdict.typeInfo) : "");
      if (verdict.level === "scam") {
        state.lastCallMeta = { callerNumber: callerNum || "Typed Check", channel: "Text" };
        beep(3);
        recordEvent(verdict, text, null, callerNum || "Typed Check");
        openAlert(verdict, { listening: false, transcript: text });
        speakVerdict(verdict);
      }
    };
    applyTyped(v, "Typed Check");

    const safeSuppressed = !!(v.xray && v.xray.safeContext && v.xray.safeContext.length > 0);
    if (state.llm.connected && v.level !== "scam" && !safeSuppressed) {
      queryCloudLLM(text).then(function (cloud) {
        if (!cloud) return;
        const merged = mergeCloudVerdict(v, cloud);
        if (merged.level !== v.level || merged.score > v.score) {
          applyTyped(merged, "Typed Check (Layer 3)");
        }
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wire up all interactions                                           */
  /* ------------------------------------------------------------------ */
  $("langSelect").addEventListener("change", function (e) { setLang(e.target.value); });
  if ($("hearVoiceBtn")) {
    $("hearVoiceBtn").addEventListener("click", function () {
      Speech.playClip(state.lang, "screener", t("screenerPrompt"), LANG());
      toast(t("voiceName"));
    });
  }
  $("themeToggle").addEventListener("click", toggleTheme);
  if ($("themeToggleDesktop")) $("themeToggleDesktop").addEventListener("click", toggleTheme);
  $("brandHome").addEventListener("click", function () { switchTab("home"); });
  $("brandHome").addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); switchTab("home"); }
  });

  document.querySelectorAll("[data-nav]").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.nav); });
  });
  document.querySelectorAll("[data-call-sub]").forEach(function (b) {
    b.addEventListener("click", function () { switchCallSub(b.dataset.callSub); });
  });
  document.querySelectorAll("[data-inv-tab]").forEach(function (b) {
    b.addEventListener("click", function () { switchInvTab(b.dataset.invTab); });
  });
  document.querySelectorAll("[data-stress]").forEach(function (b) {
    b.addEventListener("click", function () { runMentorStress(b.dataset.stress); });
  });
  if ($("mentorTestForm")) {
    $("mentorTestForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const val = $("mentorTestInput").value.trim();
      if (!val) return;
      runMentorStress(val, "Mentor Live Line");
    });
  }

  // Hands-Free Auto-Listen Shield toggle
  $("autoListenToggle").addEventListener("change", function (e) {
    state.settings.autoListen = !!e.target.checked;
    saveSettings();
    if (state.settings.autoListen) {
      startAutoListenAmbient();
      toast(t("autoListenBadgeOn"));
    } else {
      Speech.stop();
      toast(t("autoListenBadgeOff"));
    }
  });

  // Profile & Parent/Elder Mode Sheet
  $("profileBtn").addEventListener("click", function () { applyProfilePreferences(); $("profileOverlay").hidden = false; });
  $("closeProfileBtn").addEventListener("click", function () { $("profileOverlay").hidden = true; });
  $("profileForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const pname = $("profNameInput").value.trim() || "Garima Gupta";
    const pphone = $("profPhoneInput").value.trim() || "+91 98100 00001";
    state.settings.profileName = pname;
    state.settings.profilePhone = pphone;
    upsertPhonebookContact(pname, "Me (Owner)", pphone);
    saveSettings();
    toast(pname + " saved & synced to Contacts ✓");
  });
  $("seniorModeToggle").addEventListener("change", function (e) {
    state.settings.seniorMode = !!e.target.checked;
    if (state.settings.seniorMode) state.settings.voiceSpeed = 0.88;
    saveSettings();
    toast(t("seniorTitle") + (state.settings.seniorMode ? " ON" : " OFF"));
  });
  document.querySelectorAll(".chip-speed").forEach(function (b) {
    b.addEventListener("click", function () {
      state.settings.voiceSpeed = Number(b.dataset.speed) || 1.0;
      saveSettings();
      Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
    });
  });
  $("inviteParentsBtn").addEventListener("click", function () {
    const invite = "Namaste! Install Ruko (https://ruko-1saw.onrender.com/) on your phone so it warns you out loud in our language if a fake police, bank OTP, or WhatsApp scam call arrives.";
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(invite).catch(function () {});
    window.open(waUrlFor("", invite), "_blank", "noopener");
  });
  $("resetDemoBtn").addEventListener("click", function () {
    localStorage.removeItem("ruko.history");
    localStorage.removeItem("ruko.v4.waLog");
    localStorage.removeItem("ruko.v4.dossiers");
    localStorage.removeItem("ruko.v4.recents");
    localStorage.removeItem("ruko.v4.phonebook");
    localStorage.removeItem("ruko.v4.coachStreak");
    state.waLog = []; state.dossiers = []; state.coachStreak = 0; state.safeChecks = 0;
    state.phonebook = DEFAULT_PHONEBOOK.slice();
    state.settings.contacts = DEFAULT_SETTINGS.contacts.slice();
    state.recentCalls = DEFAULT_RECENTS.slice();
    state.actions = [];
    saveSettings();
    $("profileOverlay").hidden = true;
    applyLang();
    renderLiveActions();
    toast("Fresh demo state ready ✓");
  });

  // 30-Second Family Voice Coaching Drill
  $("openCoachBtn").addEventListener("click", openCoachDrill);
  $("closeCoachBtn").addEventListener("click", closeCoachDrill);
  $("coachReplayBtn").addEventListener("click", function () { Speech.playClip(state.lang, "coach_prompt", t("coachPromptText"), LANG()); });
  $("coachSafeBtn").addEventListener("click", function () { finishCoachChoice(true); });
  $("coachRiskyBtn").addEventListener("click", function () { finishCoachChoice(false); });

  $("listenBtn").addEventListener("click", function () { startGuard(); });
  $("openScreenCta").addEventListener("click", function () { openIncomingSim("live"); });
  $("askBtn").addEventListener("click", startAsk);
  $("stopBtn").addEventListener("click", stopGuard);
  if ($("guardBackBtn")) $("guardBackBtn").addEventListener("click", stopGuard);
  if ($("guardSayForm")) {
    $("guardSayForm").addEventListener("submit", function (e) {
      e.preventDefault();
      Speech.unlockAudio();
      const g = state.guard;
      const inp = $("guardSayInput");
      if (!g || !inp) return;
      const line = inp.value.trim();
      if (!line) return;
      inp.value = "";
      g.typedFinals = (g.typedFinals ? g.typedFinals + " " : "") + line;
      const combined = (g.finals ? g.finals + " " : "") + line;
      pulseWaveOnce();
      onGuardText(combined.trim(), "");
    });
  }
  $("askStop").addEventListener("click", stopAsk);
  if ($("askBackBtn")) $("askBackBtn").addEventListener("click", stopAsk);

  // Tap dimmed backdrop to dismiss bottom sheets cleanly
  [["setupOverlay", closeSetup], ["profileOverlay", function () { $("profileOverlay").hidden = true; }], ["coachOverlay", closeCoachDrill], ["pickerOverlay", function () { $("pickerOverlay").hidden = true; }], ["qrOverlay", function () { $("qrOverlay").hidden = true; }]].forEach(function (pair) {
    const el = $(pair[0]);
    if (el) el.addEventListener("click", function (e) { if (e.target === el) pair[1](); });
  });

  // Phone QR Code Share Sheet for Live Mentor & Jury Phone Testing
  function updateQrPreview(urlStr) {
    const clean = String(urlStr || "").trim() || window.location.origin + window.location.pathname;
    if ($("qrUrlInput")) $("qrUrlInput").value = clean;
    if ($("qrUrlLabel")) $("qrUrlLabel").textContent = clean;
    if ($("qrImg")) {
      $("qrImg").src = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&data=" + encodeURIComponent(clean);
    }
  }
  if ($("qrShareDesktop")) {
    $("qrShareDesktop").addEventListener("click", function () {
      const savedPublic = localStorage.getItem("ruko.publicUrl") || "";
      const defaultUrl = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(window.location.origin)
        ? (savedPublic || "https://ruko-1saw.onrender.com/")
        : (window.location.origin + window.location.pathname);
      updateQrPreview(defaultUrl);
      if ($("qrOverlay")) $("qrOverlay").hidden = false;
    });
  }
  if ($("closeQrBtn")) $("closeQrBtn").addEventListener("click", function () { $("qrOverlay").hidden = true; });
  if ($("qrUrlInput")) {
    $("qrUrlInput").addEventListener("input", function (e) {
      const v = e.target.value.trim();
      if (/^https?:\/\//i.test(v)) {
        localStorage.setItem("ruko.publicUrl", v);
        updateQrPreview(v);
      }
    });
  }
  if ($("qrCopyBtn")) {
    $("qrCopyBtn").addEventListener("click", function () {
      const u = $("qrUrlInput") ? $("qrUrlInput").value.trim() : window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(u).then(function () { toast("Live URL copied ✓"); });
      }
    });
  }
  $("closeAlert").addEventListener("click", closeAlert);
  $("replay").addEventListener("click", replayAlert);
  $("tellFamily").addEventListener("click", function () { dispatchWhatsAppAlert({ mode: "manual", openWindow: true }); });
  $("openCyberFromAlert").addEventListener("click", function () { closeAlert(); switchTab("safety"); });

  // Permissions Setup Sheet
  function openSetup() { $("setupOverlay").hidden = false; }
  function closeSetup() { $("setupOverlay").hidden = true; }
  $("setupNudgeBtn").addEventListener("click", openSetup);
  if ($("setupTriggerDesktop")) $("setupTriggerDesktop").addEventListener("click", openSetup);
  $("closeSetupBtn").addEventListener("click", closeSetup);
  $("finishSetupBtn").addEventListener("click", function () { closeSetup(); toast(t("safePill")); });
  $("setupSyncContacts").addEventListener("click", syncDeviceContacts);

  if ($("investorToggle")) {
    $("investorToggle").addEventListener("click", function () {
      const c = $("canvas");
      const next = c.dataset.investor === "on" ? "off" : "on";
      c.dataset.investor = next;
      $("investorToggle").classList.toggle("active", next === "on");
    });
  }

  $("autoWaToggle").addEventListener("change", function (e) { state.settings.autoWhatsapp = !!e.target.checked; saveSettings(); toast(state.settings.autoWhatsapp ? t("famTagOn") : t("famTagOff")); });
  $("autoCyberToggle").addEventListener("change", function (e) { state.settings.autoCyber = !!e.target.checked; saveSettings(); });
  $("permPhoneToggle").addEventListener("change", function (e) { state.settings.permPhone = !!e.target.checked; saveSettings(); });
  $("permContactsToggle").addEventListener("change", function (e) { state.settings.permContacts = !!e.target.checked; saveSettings(); });
  $("permWaToggle").addEventListener("change", function (e) { state.settings.permWhatsapp = !!e.target.checked; saveSettings(); });

  $("syncContactsBtn").addEventListener("click", syncDeviceContacts);
  if ($("importVcfBtn") && $("vcfImportInput")) {
    $("importVcfBtn").addEventListener("click", function () { $("vcfImportInput").click(); });
    $("vcfImportInput").addEventListener("change", function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () { importVcfText(reader.result); };
      reader.readAsText(file);
      e.target.value = "";
    });
  }
  if ($("pbAddForm")) {
    $("pbAddForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const name = $("pbName").value.trim(), rel = $("pbRel").value.trim(), phone = $("pbPhone").value.trim();
      if (!name || !phone) return;
      upsertPhonebookContact(name, rel || "Relative", phone);
      toast(name + " added to My Contacts ✓");
      $("pbName").value = ""; $("pbRel").value = ""; $("pbPhone").value = "";
    });
  }
  $("pickFromContactsBtn").addEventListener("click", openContactPicker);
  $("closePickerBtn").addEventListener("click", function () { $("pickerOverlay").hidden = true; });
  $("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const name = $("cName").value.trim(), rel = $("cRel").value.trim(), phone = $("cPhone").value.trim();
    if (!name || !phone) return;
    addFamilyContact(name, rel, phone);
    $("cName").value = ""; $("cRel").value = ""; $("cPhone").value = "";
  });
  $("safeWordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const w = $("safeWordInput").value.trim().toUpperCase();
    if (!w) return;
    state.settings.safeWord = w; saveSettings(); toast(w + " ✓");
  });
  $("testWaBtn").addEventListener("click", function () {
    dispatchWhatsAppAlert({ mode: state.settings.autoWhatsapp ? "auto" : "manual", openWindow: true, scamType: "digital_arrest", callerNumber: "+91 89204 71832" });
  });

  if ($("previewCyberSampleBtn")) {
    $("previewCyberSampleBtn").addEventListener("click", function () {
      const sampleVerdict = D.analyse("Main Mumbai Police cyber crime se Inspector Rathore bol raha hoon. Aap digital arrest mein hain, kisi ko mat batana, abhi paise transfer kijiye.");
      escalateToCyberBranch(sampleVerdict, {
        callerNumber: "+91 89204 71832",
        channel: "Mobile Call (Sample)",
        transcript: "Main Mumbai Police cyber crime se Inspector Rathore bol raha hoon. Aap digital arrest mein hain, kisi ko mat batana, abhi paise transfer kijiye."
      }, false);
    });
  }

  $("cyberCellSelect").addEventListener("change", function (e) {
    const parts = e.target.value.split("|");
    state.settings.cyberCellName = parts[0];
    if (parts[1] !== "custom") { state.settings.cyberCellEmail = parts[1]; $("cyberEmailInput").value = parts[1]; }
    else $("cyberEmailInput").focus();
    saveSettings();
  });
  $("cyberEmailInput").addEventListener("change", function (e) {
    const v = e.target.value.trim();
    if (v) { state.settings.cyberCellEmail = v; saveSettings(); toast("✓"); }
  });

  $("lookupInput").addEventListener("input", function (e) {
    const val = e.target.value;
    renderRecents(val);
    renderPhonebook(val);
    if ($("lookupClearBtn")) $("lookupClearBtn").hidden = !val.length;
    if (!val.trim()) $("lookupResult").hidden = true;
  });
  if ($("lookupClearBtn")) {
    $("lookupClearBtn").addEventListener("click", function () {
      $("lookupInput").value = "";
      $("lookupClearBtn").hidden = true;
      $("lookupResult").hidden = true;
      renderRecents("");
      renderPhonebook("");
      $("lookupInput").focus();
    });
  }
  $("lookupForm").addEventListener("submit", function (e) {
    e.preventDefault(); runNumberOrContactLookup($("lookupInput").value);
  });

  document.querySelectorAll("[data-incoming]").forEach(function (b) {
    b.addEventListener("click", function () { openIncomingSim(b.dataset.incoming); });
  });
  $("incScreenBtn").addEventListener("click", runAiScreener);
  $("incAnswerShieldBtn").addEventListener("click", function () {
    const key = state.incomingKey || "live";
    const meta = key === "live" ? LIVE_DUMMY_META : (DEMOS[key] || LIVE_DUMMY_META);
    closeIncomingSim();
    startGuard(meta);
  });
  if ($("incPlayDemoBtn")) {
    $("incPlayDemoBtn").addEventListener("click", function () {
      closeIncomingSim();
      runDemo("digital");
    });
  }
  $("incDeclineBtn").addEventListener("click", closeIncomingSim);

  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () { runDemo(b.dataset.demo); });
  });
  $("typeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const v = $("typeInput").value.trim();
    if (v) typedCheck(v, $("typeCallerInput").value.trim());
  });
  $("historyClear").addEventListener("click", function () { saveHistory([]); renderHistory(); syncUI(); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (state.alertOpen) closeAlert();
      else if (!$("incomingOverlay").hidden) closeIncomingSim();
      else if (!$("profileOverlay").hidden) $("profileOverlay").hidden = true;
      else if (!$("coachOverlay").hidden) closeCoachDrill();
      else if (!$("setupOverlay").hidden) closeSetup();
      else if (!$("pickerOverlay").hidden) $("pickerOverlay").hidden = true;
    }
  });

  document.addEventListener("pointerdown", function () { Speech.unlockAudio(); }, { once: true });

  healthReady = fetch("/health").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    state.llm = { connected: !!j.llmConnected, provider: j.llmProvider || "", model: j.llmModel || "" };
    state.stt = { connected: !!j.sttConnected, provider: j.sttProvider || "" };
    $("relayStatusPill").textContent = j.emailConnected ? "Live Email Ready" : "Server Relay Ready";
    updateAiModeBadge(j.llmProvider);
  }).catch(function () {
    $("relayStatusPill").textContent = "Browser Ready";
  });

  initWaveBars();
  applyTheme();
  applyLang();
  renderLiveActions();

  window.__ruko = { state: state, runDemo: runDemo, startAsk: startAsk, openIncomingSim: openIncomingSim, openCoachDrill: openCoachDrill, switchTab: switchTab };
})();
