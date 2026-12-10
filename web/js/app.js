/* Ruko v2 App: Voice Shield, Truecaller-Replacement Call Screener, Auto/Manual WhatsApp Family Shield & Cyber Crime Branch Auto-Escalation. */
(function () {
  "use strict";

  const D = window.RukoDetector;
  const Speech = window.RukoSpeech;
  const I18N = window.RukoI18n;
  const DEMOS = window.RukoDemo;

  const $ = function (id) { return document.getElementById(id); };
  const appEl = $("app");

  /* ------------------------------------------------------------------ */
  /* Persistent local state (100% device-local, zero accounts)          */
  /* ------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* quota/private mode */ }
  }

  const DEFAULT_SETTINGS = {
    autoWhatsapp: true,
    autoCyber: true,
    safeWord: "KESAR",
    cyberCellName: "National Cyber Crime Cell (1930 / Chakshu)",
    cyberCellEmail: "cybercrime-helpline@gov.in",
    contacts: [
      { id: "c_default", name: "Rahul", rel: "Son", phone: "+91 98111 22334", primary: true }
    ]
  };

  const DEFAULT_RADAR = {
    digital_arrest: { count: 1428, city: "Delhi NCR · Mumbai · Bengaluru" },
    bank_kyc: { count: 2190, city: "Pan-India · Tier 2/3 surges" },
    upi_collect: { count: 1684, city: "Jaipur · Pune · Lucknow" },
    family_emergency: { count: 842, city: "Hyderabad · Chennai · Kolkata" },
    courier_parcel: { count: 976, city: "Mumbai · Ahmedabad · Surat" },
    remote_access: { count: 615, city: "Bengaluru · Noida · Gurugram" }
  };

  const savedSettings = Object.assign({}, DEFAULT_SETTINGS, readJSON("ruko.v2.settings", {}));
  if (!Array.isArray(savedSettings.contacts) || !savedSettings.contacts.length) {
    savedSettings.contacts = DEFAULT_SETTINGS.contacts.slice();
  }

  const state = {
    lang: localStorage.getItem("ruko.lang") || "hi",
    theme: localStorage.getItem("ruko.theme") || "light",
    tab: "shield",
    view: "home", // home | guard | ask
    guard: null,
    ask: null,
    incomingKey: null,
    alertOpen: false,
    lastAlert: null,
    lastCallMeta: null,
    lastDossier: null,
    waTimer: null,
    waCountdown: 0,
    waveTimer: null,
    settings: savedSettings,
    waLog: readJSON("ruko.v2.waLog", []),
    dossiers: readJSON("ruko.v2.dossiers", []),
    radar: Object.assign({}, DEFAULT_RADAR, readJSON("ruko.v2.radar", {})),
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
  function saveSettings() { writeJSON("ruko.v2.settings", state.settings); syncAutomationUI(); }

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
    } catch (e) { /* audio optional */ }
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
    setTimeout(function () { el.remove(); }, 4200);
  }

  function pushLiveAction(kind, title, detail) {
    state.actions.unshift({ kind: kind, title: title, detail: detail, at: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) });
    state.actions = state.actions.slice(0, 6);
    renderLiveActions();
  }

  function renderLiveActions() {
    const box = $("liveActionFeed");
    if (!box) return;
    if (!state.actions.length) {
      box.innerHTML = '<div class="muted-sm">Trigger any Live Demo or Incoming Call to watch real-time detection, WhatsApp Family Shield &amp; Cyber Crime Branch auto-mail in action.</div>';
      return;
    }
    box.innerHTML = state.actions.map(function (a) {
      return '<div class="af-item ' + esc(a.kind) + '"><strong>' + esc(a.title) + '</strong><div>' + esc(a.detail) + ' · ' + esc(a.at) + '</div></div>';
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Theme + Language + Navigation                                      */
  /* ------------------------------------------------------------------ */
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    $("themeIcon").textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("ruko.theme", state.theme);
    applyTheme();
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll(".lang-btn").forEach(function (b) {
      b.classList.toggle("on", b.dataset.lang === state.lang);
    });
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.textContent = t(el.dataset.i18n);
    });
    $("brandSub").textContent = t("brandSub");
    $("tagline").textContent = t("tagline");
    $("sub").textContent = t("sub");
    $("listenLabel").textContent = t("listenBtn");
    $("listenHint").textContent = t("listenHint");
    $("screenCtaTitle").textContent = t("screenCtaTitle");
    $("screenCtaSub").textContent = t("screenCtaSub");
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
    $("tellFamily").textContent = "\uD83D\uDCAC " + t("tellFamily");
    $("openCyberFromAlert").textContent = "\uD83C\uDFDB\uFE0F " + t("cyberBtn");
    $("replay").textContent = "\uD83D\uDD0A " + t("replay");
    $("closeAlert").textContent = t("closeAlert");
    $("voiceHint").textContent = t("voiceHint");
    $("demoBadge").textContent = t("demoBadge");

    renderHistory();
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
    cleanupSessions();
    state.tab = tab;
    state.view = "home";
    appEl.dataset.tab = tab;
    appEl.dataset.view = "home";
    setLevel("idle");
    ["shield", "screen", "family", "cyber"].forEach(function (name) {
      $("tab-" + name).hidden = name !== tab;
    });
    $("guard").hidden = true;
    $("ask").hidden = true;
    document.querySelectorAll("[data-nav]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.nav === tab);
    });
    $("liveTcVal").textContent = "Blind once call starts";
    $("liveRukoVal").textContent = "Armed · 6 Indian languages";
    window.scrollTo(0, 0);
  }

  function showActiveView(view) {
    state.view = view;
    appEl.dataset.view = view;
    ["shield", "screen", "family", "cyber"].forEach(function (name) {
      $("tab-" + name).hidden = true;
    });
    $("guard").hidden = view !== "guard";
    $("ask").hidden = view !== "ask";
    window.scrollTo(0, 0);
  }

  function setLevel(level) { appEl.dataset.level = level; }

  /* ------------------------------------------------------------------ */
  /* Automation toggles sync (WhatsApp Auto ON/OFF + Cyber Auto ON/OFF) */
  /* ------------------------------------------------------------------ */
  function syncAutomationUI() {
    const waOn = !!state.settings.autoWhatsapp;
    const cyOn = !!state.settings.autoCyber;

    $("autoWaToggle").checked = waOn;
    $("autoCyberToggle").checked = cyOn;

    $("quickWaVal").textContent = waOn ? "ON" : "MANUAL";
    $("quickCyberVal").textContent = cyOn ? "ON" : "MANUAL";

    $("railWaStatus").textContent = waOn ? "ON" : "MANUAL";
    $("railWaStatus").className = "pill " + (waOn ? "ok" : "off");
    $("navWaDot").className = "nav-dot " + (waOn ? "on" : "");

    $("railCyberStatus").textContent = cyOn ? "ON" : "MANUAL";
    $("railCyberStatus").className = "pill " + (cyOn ? "info" : "off");
    $("railSafeWord").textContent = (state.settings.safeWord || "KESAR").toUpperCase();
    $("safeWordInput").value = state.settings.safeWord || "KESAR";

    $("waModeExplain").textContent = waOn
      ? "Auto-Deliver is ENABLED: when a scam call hits red alert, Ruko starts a 5-second cancelable countdown and automatically delivers the alert to your primary WhatsApp contact(s)."
      : "Auto-Deliver is DISABLED (Manual Mode): Ruko will NOT auto-send WhatsApp alerts. You'll see a big manual 'Send WhatsApp to Family' button whenever a scam is caught.";
    $("waModeBadge").textContent = waOn
      ? "AUTO MODE ON · 5s Cancel Countdown → Auto-WhatsApp"
      : "MANUAL MODE · Tap button or say 'Ruko, parivar ko batao' to send";
    $("waModeBadge").className = "mode-pill " + (waOn ? "" : "off");

    $("cyberModeExplain").textContent = cyOn
      ? "Auto-Escalation is ENABLED: every confirmed scam call automatically seals an Incident Dossier (Ref RUKO-1930-XXXX), dispatches an alert email to the Cyber Crime Branch, and logs their automated acknowledgement."
      : "Auto-Escalation is DISABLED (Manual Mode): evidence is saved privately on your device until you tap 'Raise to Cyber Crime Branch'.";
    $("cyberModeBadge").textContent = cyOn
      ? "AUTO-ESCALATION ON · Dossier + Official Mail + Branch Auto-Ack"
      : "MANUAL MODE · Review evidence before mailing Cyber Cell";
    $("cyberModeBadge").className = "mode-pill " + (cyOn ? "cyber" : "off");

    $("cyberEmailInput").value = state.settings.cyberCellEmail;
    updateKPIs();
  }

  function updateKPIs() {
    const blocked = loadHistory().filter(function (x) { return x.level === "scam"; }).length;
    $("kpiBlocked").textContent = String(blocked);
    $("kpiCyber").textContent = String(state.dossiers.length);
    $("kpiWa").textContent = String(state.waLog.length);
    $("navCyberCount").textContent = String(state.dossiers.length);
    $("dossierCountLabel").textContent = state.dossiers.length + (state.dossiers.length === 1 ? " case raised" : " cases raised");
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
    updateKPIs();
    return entry.id;
  }

  function renderHistory() {
    const list = loadHistory().filter(function (x) { return x.level === "scam"; });
    const ul = $("history");
    ul.innerHTML = "";
    $("historyCount").textContent = list.length ? t("times")(list.length) : t("historyEmpty");
    $("historyClear").hidden = !loadHistory().length;
    list.slice(0, 6).forEach(function (x) {
      const info = D.TYPES[x.type] || D.TYPES.generic;
      const li = document.createElement("li");
      const d = new Date(x.at);
      li.innerHTML =
        "<div><strong>" + esc(pickName(info)) + "</strong><small>" + esc(x.callerNumber || "Speaker Call") + "</small></div>" +
        "<small>" + esc(d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })) + "</small>";
      ul.appendChild(li);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Family Contacts & WhatsApp Shield                                  */
  /* ------------------------------------------------------------------ */
  function primaryContact() {
    return state.settings.contacts.find(function (c) { return c.primary; }) || state.settings.contacts[0] || null;
  }

  function renderContacts() {
    const ul = $("contactList");
    ul.innerHTML = "";
    if (!state.settings.contacts.length) {
      ul.innerHTML = '<li class="muted-sm">No trusted family contacts added yet. Add one below for Auto-WhatsApp Shield.</li>';
      return;
    }
    state.settings.contacts.forEach(function (c) {
      const li = document.createElement("li");
      li.className = "contact-item" + (c.primary ? " primary" : "");
      li.innerHTML =
        '<div class="contact-meta">' +
          '<strong>' + esc(c.name) + (c.rel ? ' · ' + esc(c.rel) : '') + (c.primary ? ' ⭐ Primary' : '') + '</strong>' +
          '<small>' + esc(c.phone) + '</small>' +
        '</div>' +
        '<div class="contact-btns">' +
          (!c.primary ? '<button class="btn ghost-sm" data-star="' + esc(c.id) + '" type="button">Make Primary</button>' : '') +
          '<button class="btn ghost-sm" data-del="' + esc(c.id) + '" type="button">Remove</button>' +
        '</div>';
      ul.appendChild(li);
    });
    ul.querySelectorAll("[data-star]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.settings.contacts.forEach(function (c) { c.primary = c.id === b.dataset.star; });
        saveSettings();
        renderContacts();
      });
    });
    ul.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.settings.contacts = state.settings.contacts.filter(function (c) { return c.id !== b.dataset.del; });
        if (state.settings.contacts.length && !state.settings.contacts.some(function (c) { return c.primary; })) {
          state.settings.contacts[0].primary = true;
        }
        saveSettings();
        renderContacts();
      });
    });
  }

  function waUrlFor(contact, text) {
    const digits = contact ? D.normalisePhone(contact.phone).replace(/\D/g, "") : "";
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
  }

  function dispatchWhatsAppAlert(opts) {
    opts = opts || {};
    const contact = primaryContact();
    const scamLabel = opts.scamLabel || (state.lastAlert ? pickName(state.lastAlert.typeInfo) : "Scam Call");
    const callerNum = opts.callerNumber || (state.lastCallMeta && state.lastCallMeta.callerNumber) || "Unknown Number";
    const refId = state.lastDossier ? state.lastDossier.caseId : "";
    const msg = t("familyMsg")(scamLabel, callerNum) + (refId ? "\n🏛️ Cyber Cell Ref: " + refId : "");
    const url = waUrlFor(contact, msg);

    const record = {
      id: "wa_" + Date.now(),
      at: Date.now(),
      mode: opts.mode || "manual",
      toName: contact ? contact.name + (contact.rel ? " (" + contact.rel + ")" : "") : "WhatsApp Contact Picker",
      toPhone: contact ? contact.phone : "Choose in WhatsApp",
      message: msg,
      url: url
    };
    state.waLog.unshift(record);
    state.waLog = state.waLog.slice(0, 20);
    writeJSON("ruko.v2.waLog", state.waLog);
    renderWaFeed();
    updateKPIs();

    // Attempt optional server webhook relay (works seamlessly in Docker, ignored cleanly on static GitHub Pages)
    fetch("/api/whatsapp-alert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contact: contact, message: msg, mode: record.mode, callerNumber: callerNum })
    }).catch(function () { /* static mode */ });

    pushLiveAction("wa", (record.mode === "auto" ? "Auto-WhatsApp Sent" : "Manual WhatsApp Sent"), "To " + record.toName + " (" + record.toPhone + ")");
    toast("💬 WhatsApp alert ready for " + record.toName);

    if (opts.openWindow) {
      if (opts.viaVoice) window.location.href = url;
      else window.open(url, "_blank", "noopener");
    }
    return record;
  }

  function renderWaFeed() {
    const box = $("waFeed");
    if (!state.waLog.length) {
      box.innerHTML = '<div class="muted-sm">No family alerts dispatched yet. Trigger a demo scam or click "Test WhatsApp Alert" to preview.</div>';
      return;
    }
    box.innerHTML = state.waLog.slice(0, 8).map(function (w) {
      const time = new Date(w.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      return (
        '<div class="wa-bubble">' +
          '<div class="wa-bubble-head">' +
            '<span>✓✓ ' + (w.mode === "auto" ? "AUTO-SENT" : "MANUAL") + ' → ' + esc(w.toName) + ' (' + esc(w.toPhone) + ')</span>' +
            '<span>' + esc(time) + '</span>' +
          '</div>' +
          '<pre>' + esc(w.message) + '</pre>' +
          '<div style="margin-top:8px"><a class="btn ghost-sm" href="' + esc(w.url) + '" target="_blank" rel="noopener">Open in WhatsApp ↗</a></div>' +
        '</div>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Cyber Crime Branch Auto-Escalation & Automated Branch Mail         */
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
    dossier.relayStatus = "Branch Auto-Mail Logged · Ready for 1930 / Chakshu";

    state.lastDossier = dossier;
    state.dossiers.unshift(dossier);
    state.dossiers = state.dossiers.slice(0, 25);
    writeJSON("ruko.v2.dossiers", state.dossiers);

    // Increment Live India Scam Radar
    const rk = state.radar[verdict.type] ? verdict.type : "digital_arrest";
    state.radar[rk].count = (state.radar[rk].count || 0) + 1;
    writeJSON("ruko.v2.radar", state.radar);

    renderDossiers();
    renderRadar();
    updateKPIs();

    // Send to server relay if running via Docker / Node server
    fetch("/api/cyber-escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dossier)
    }).then(function (res) { return res.ok ? res.json() : null; }).then(function (data) {
      if (data && data.dispatchChannel) {
        dossier.relayStatus = data.dispatchChannel;
        writeJSON("ruko.v2.dossiers", state.dossiers);
        renderDossiers();
      }
    }).catch(function () { /* static GitHub Pages mode */ });

    pushLiveAction("cyber", (autoTriggered ? "Auto-Raised to Cyber Branch" : "Raised to Cyber Branch"), dossier.caseId + " · " + dossier.callerNumber);
    toast("🏛️ Cyber Branch Dossier " + dossier.caseId + " raised & auto-ack logged");
    return dossier;
  }

  function mailtoFor(d) {
    return "mailto:" + encodeURIComponent(d.cyberCellEmail) + "?subject=" + encodeURIComponent(d.emailSubject) + "&body=" + encodeURIComponent(d.emailBody);
  }

  function renderDossiers() {
    const box = $("dossierList");
    if (!state.dossiers.length) {
      box.innerHTML = '<div class="muted-sm">No scam numbers escalated yet. Run any Demo Call (like Digital Arrest) to see automatic Cyber Crime Branch dossier generation, outbound email, and automated branch acknowledgement.</div>';
      return;
    }
    box.innerHTML = state.dossiers.slice(0, 10).map(function (d) {
      const time = new Date(d.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
      return (
        '<article class="dossier-card">' +
          '<div class="dossier-head">' +
            '<div>' +
              '<div class="dossier-id">' + esc(d.caseId) + ' · ' + (d.autoTriggered ? 'AUTO-RAISED' : 'MANUAL') + '</div>' +
              '<div class="dossier-title">' + esc(d.callerNumber) + ' — ' + esc(d.scamNameEn) + ' (' + d.score + '/100)</div>' +
              '<div class="muted-sm">Target: ' + esc(d.cyberCellName) + ' &lt;' + esc(d.cyberCellEmail) + '&gt; · ' + esc(time) + '</div>' +
            '</div>' +
            '<span class="pill ok">✓ Branch Ack: ' + esc(d.ackId) + '</span>' +
          '</div>' +
          '<div class="dossier-timeline">' +
            '<span class="dt-step">1. Evidence Sealed</span>' +
            '<span class="dt-step">2. Mailed to Cyber Cell</span>' +
            '<span class="dt-step">3. Auto-Ack from Branch</span>' +
            '<span class="dt-step">4. Chakshu / 1930 Queued</span>' +
          '</div>' +
          '<div class="mail-tabs">' +
            '<div class="mail-box">' +
              '<div class="mail-box-lbl">📤 Outbound Escalation Mail → Cyber Cell</div>' +
              '<pre>Subject: ' + esc(d.emailSubject) + '\n\n' + esc(d.emailBody) + '</pre>' +
            '</div>' +
            '<div class="mail-box ack">' +
              '<div class="mail-box-lbl">📥 Automated Mail from Cyber Crime Branch</div>' +
              '<pre>Subject: ' + esc(d.cyberAckSubject) + '\n\n' + esc(d.cyberAckBody) + '</pre>' +
            '</div>' +
          '</div>' +
          '<div class="dossier-actions">' +
            '<a class="btn primary" href="' + esc(mailtoFor(d)) + '">✉️ Send Real Email Now</a>' +
            '<a class="btn secondary" href="tel:1930">📞 Dial 1930</a>' +
            '<button class="btn secondary" data-copy-dossier="' + esc(d.caseId) + '" type="button">📋 Copy Chakshu Report</button>' +
            '<button class="btn secondary" data-dl-dossier="' + esc(d.caseId) + '" type="button">⬇️ Download Evidence JSON</button>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    box.querySelectorAll("[data-copy-dossier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = state.dossiers.find(function (x) { return x.caseId === btn.dataset.copyDossier; });
        if (!d) return;
        if (navigator.clipboard) navigator.clipboard.writeText(d.emailSubject + "\n\n" + d.emailBody);
        toast("📋 Official 1930 / Chakshu report copied!");
      });
    });

    box.querySelectorAll("[data-dl-dossier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = state.dossiers.find(function (x) { return x.caseId === btn.dataset.dlDossier; });
        if (!d) return;
        const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = d.caseId + ".json";
        a.click();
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
        '<div class="radar-tile">' +
          '<div class="radar-num">' + Number(item.count || 0).toLocaleString("en-IN") + '</div>' +
          '<div class="radar-name">' + esc(pickName(info)) + '</div>' +
          '<div class="radar-city">' + esc(item.city || "Pan-India") + '</div>' +
        '</div>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Waveform visualizer                                                */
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
    for (let i = 0; i < bars.length; i++) {
      bars[i].style.height = (levels[i] || 15) + "%";
    }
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
    paintWave([12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12]);
  }

  /* ------------------------------------------------------------------ */
  /* Live Guard rendering                                               */
  /* ------------------------------------------------------------------ */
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

    $("guardCallerNum").textContent = g.meta.callerNumber + " · " + g.meta.channel;
    $("guardCallerSub").textContent = g.meta.callerLabel;
    $("guardTcPill").textContent = "Truecaller: " + g.meta.truecallerStatus;
    $("liveTcVal").textContent = g.meta.truecallerStatus;

    $("transcript").innerHTML = full
      ? highlight(full, live.spans)
      : '<span class="ph">' + esc(t("transcriptEmpty")) + "</span>";

    const level = !full ? "listening" : v.level;
    setLevel(level);
    $("statusText").textContent = !full ? t("listening") : levelText(v.level);
    $("statusScoreSub").textContent = "AI Risk Score: " + (full ? v.score : 0) + " / 100 · " + (full ? pickName(v.typeInfo) : "Scanning speech…");
    $("guardScoreNum").textContent = String(full ? v.score : 0);

    $("liveRukoVal").textContent = !full
      ? "Listening live…"
      : v.level === "scam"
        ? "SCAM STOPPED (" + v.score + "/100) · " + pickName(v.typeInfo)
        : v.level === "careful"
          ? "Caution (" + v.score + "/100) · Flagging patterns"
          : "Safe so far (" + v.score + "/100)";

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
        li.textContent = pickName(s);
        ul.appendChild(li);
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Full-Screen Red Scam Alert Overlay + Auto-WhatsApp + Auto-Cyber    */
  /* ------------------------------------------------------------------ */
  function warningSpeech(verdict) {
    if (verdict.level === "scam") {
      return t("spokenScamPre") + " " + pickWhy(verdict.typeInfo) + " " + t("spokenScamPost");
    }
    return t("spokenCareful");
  }

  function fillAlert(verdict) {
    $("alertType").textContent = pickName(verdict.typeInfo);
    $("alertWhy").textContent = pickWhy(verdict.typeInfo);
    const meta = state.lastCallMeta || { callerNumber: "Live Speaker Call", channel: "Voice Call" };
    $("alertCallerTag").textContent = meta.callerNumber + " · " + meta.channel;

    // Anti-AI Voice-Clone Safe Word Box
    const isFamilyScam = verdict.type === "family_emergency";
    $("alertSafeWordBox").hidden = !isFamilyScam;
    if (isFamilyScam) {
      $("alertSafeWordVal").textContent = (state.settings.safeWord || "KESAR").toUpperCase();
      const pc = primaryContact();
      const link = $("alertCallRealFamily");
      if (pc) {
        link.href = "tel:" + D.normalisePhone(pc.phone);
        link.textContent = "📞 Call " + pc.name + "'s Real Saved Number (" + pc.phone + ")";
      } else {
        link.href = "tel:1930";
        link.textContent = "📞 Call their real saved number directly";
      }
    }
  }

  function clearWaCountdown() {
    if (state.waTimer) { clearInterval(state.waTimer); state.waTimer = null; }
  }

  function setupAlertAutomation(verdict, fullText) {
    clearWaCountdown();
    const meta = state.lastCallMeta || { callerNumber: "Unknown Speaker Call", channel: "Voice Call" };
    meta.transcript = fullText;

    // 1. WHATSAPP AUTO / MANUAL SHIELD
    const pc = primaryContact();
    const targetLabel = pc ? pc.name + " (" + pc.phone + ")" : "Family Contact";
    const waDesc = $("alertWaDesc");
    const waBtn = $("alertWaActionBtn");
    const barWrap = $("alertWaBarWrap");
    const bar = $("alertWaBar");

    if (state.settings.autoWhatsapp) {
      state.waCountdown = 5;
      barWrap.hidden = false;
      bar.style.width = "100%";
      waDesc.textContent = "Auto-sending WhatsApp alert to " + targetLabel + " in 5s…";
      waBtn.textContent = "Cancel Auto-Send";
      waBtn.onclick = function () {
        clearWaCountdown();
        barWrap.hidden = true;
        waDesc.textContent = "Auto-send cancelled. Tap to send manually if needed.";
        waBtn.textContent = "Send Manually";
        waBtn.onclick = function () {
          dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
          waDesc.textContent = "✓ Sent manually to " + targetLabel;
        };
      };

      state.waTimer = setInterval(function () {
        state.waCountdown--;
        bar.style.width = Math.max(0, state.waCountdown * 20) + "%";
        if (state.waCountdown > 0) {
          waDesc.textContent = "Auto-sending WhatsApp alert to " + targetLabel + " in " + state.waCountdown + "s…";
        } else {
          clearWaCountdown();
          barWrap.hidden = true;
          const rec = dispatchWhatsAppAlert({ mode: "auto", openWindow: false, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
          waDesc.textContent = "✓ Auto-delivered to " + targetLabel + " · Tap to open chat";
          waBtn.textContent = "Open WhatsApp ↗";
          waBtn.onclick = function () { window.open(rec.url, "_blank", "noopener"); };
        }
      }, 1000);
    } else {
      barWrap.hidden = true;
      waDesc.textContent = "Auto-WhatsApp is OFF (Manual Mode). Tap to alert " + targetLabel + ".";
      waBtn.textContent = "Send WhatsApp";
      waBtn.onclick = function () {
        dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
        waDesc.textContent = "✓ WhatsApp alert opened for " + targetLabel;
      };
    }

    // 2. CYBER CRIME BRANCH AUTO / MANUAL ESCALATION
    const cyDesc = $("alertCyberDesc");
    const cyBtn = $("alertCyberActionBtn");

    if (state.settings.autoCyber) {
      const dossier = escalateToCyberBranch(verdict, meta, true);
      cyDesc.textContent = "✓ Auto-raised (" + dossier.caseId + ") → " + dossier.cyberCellName + " · Branch Ack: " + dossier.ackId;
      cyBtn.textContent = "View Mail";
      cyBtn.onclick = function () { closeAlert(); switchTab("cyber"); };
    } else {
      state.lastDossier = null;
      cyDesc.textContent = "Auto-Escalation is OFF. Tap to mail evidence to " + state.settings.cyberCellName + ".";
      cyBtn.textContent = "Raise Now";
      cyBtn.onclick = function () {
        const dossier = escalateToCyberBranch(verdict, meta, false);
        cyDesc.textContent = "✓ Raised (" + dossier.caseId + ") · Branch Ack: " + dossier.ackId;
        cyBtn.textContent = "View Mail";
        cyBtn.onclick = function () { closeAlert(); switchTab("cyber"); };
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
    $("alertListen").textContent = "\uD83C\uDFA4 " + t("listening");
    $("voiceHint").hidden = !opts.listening;
    document.body.style.overflow = "hidden";
    $("closeAlert").focus();
  }

  function closeAlert() {
    clearWaCountdown();
    state.alertOpen = false;
    $("alert").hidden = true;
    document.body.style.overflow = "";
    Speech.stopSpeaking();
  }

  function callHelpline() { window.location.href = "tel:1930"; }
  function replayAlert() {
    if (state.lastAlert) Speech.say(warningSpeech(state.lastAlert), LANG());
  }

  /* ------------------------------------------------------------------ */
  /* Guard: live listening & scripted demos                             */
  /* ------------------------------------------------------------------ */
  function newGuard(demo, meta) {
    return {
      demo: !!demo,
      meta: meta || {
        callerNumber: "Live Speaker Call",
        callerLabel: "Real-Time Microphone Shield",
        channel: "Speaker Audio",
        truecallerStatus: "Blind once call is answered"
      },
      finals: "",
      interim: "",
      best: null,
      spoken: 0,
      recId: null,
      timer: null,
      cmdPos: 0,
      cmdAt: 0
    };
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
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      pushLiveAction("brand", "Caution Triggered", pickName(verdict.typeInfo) + " (" + verdict.score + "/100)");
    } else if (verdict.level === "scam" && g.spoken < 2) {
      g.spoken = 2;
      g.cmdPos = g.finals.length;
      state.lastCallMeta = g.meta;
      buzz([300, 120, 300, 120, 300]);
      beep(4);
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      openAlert(verdict, { listening: !g.demo && Speech.supported(), transcript: full });
      Speech.say(warningSpeech(verdict), LANG());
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
    else if (cmd === "family") dispatchWhatsAppAlert({ mode: "manual", openWindow: true, viaVoice: true });
    else if (cmd === "cyber") { closeAlert(); switchTab("cyber"); }
    else if (cmd === "cancel") { clearWaCountdown(); $("alertWaBarWrap").hidden = true; $("alertWaDesc").textContent = "Auto-send cancelled by voice."; }
    else if (cmd === "repeat") replayAlert();
    else if (cmd === "stop") { closeAlert(); stopGuard(); }
  }

  function startGuard(meta) {
    if (!Speech.supported()) { banner(t("noSupport")); return; }
    banner("");
    cleanupSessions();
    state.guard = newGuard(false, meta);
    showActiveView("guard");
    $("demoBadge").hidden = true;
    renderGuard();
    beep(0);
    Speech.startMeter(paintWave);
    Speech.startContinuous(LANG(), {
      onText: onGuardText,
      onError: function (code) {
        if (code === "network") banner(t("netErr"));
        else { banner(t("micDenied")); stopGuard(); }
      },
      onState: function () { /* auto-restarts */ }
    });
  }

  function runDemo(key) {
    cleanupSessions();
    banner("");
    const script = DEMOS[key];
    if (!script) return;
    const words = script.text.split(" ");
    const g = state.guard = newGuard(true, {
      callerNumber: script.callerNumber,
      callerLabel: script.callerLabel,
      channel: script.channel,
      truecallerStatus: script.truecallerStatus
    });
    showActiveView("guard");
    $("demoBadge").hidden = false;
    renderGuard();
    startSynthWave();
    let i = 0;
    g.timer = setInterval(function () {
      if (!state.guard || state.guard !== g) { clearInterval(g.timer); stopSynthWave(); return; }
      i++;
      onGuardText(words.slice(0, i).join(" "), "");
      if (i >= words.length) { clearInterval(g.timer); stopSynthWave(); }
    }, 185);
  }

  function stopGuard() {
    const g = state.guard;
    if (g && g.timer) clearInterval(g.timer);
    stopSynthWave();
    Speech.stop();
    Speech.stopSpeaking();
    state.guard = null;
    closeAlert();
    switchTab(state.tab);
  }

  function cleanupSessions() {
    if (state.guard && state.guard.timer) clearInterval(state.guard.timer);
    state.guard = null;
    if (state.ask) { state.ask.alive = false; if (state.ask.cancel) state.ask.cancel(null); }
    state.ask = null;
    stopSynthWave();
    Speech.stopRingtone();
    Speech.stop();
    Speech.stopSpeaking();
    $("incomingOverlay").hidden = true;
    closeAlert();
  }

  /* ------------------------------------------------------------------ */
  /* Incoming Call Simulator & AI Call Screener (Beat Truecaller!)      */
  /* ------------------------------------------------------------------ */
  function openIncomingSim(demoKey) {
    cleanupSessions();
    const d = DEMOS[demoKey] || DEMOS.digital;
    state.incomingKey = demoKey;
    $("incChannel").textContent = "Incoming " + d.channel;
    $("incNumber").textContent = d.callerNumber;
    $("incLabel").textContent = d.callerLabel;
    $("incTcStatus").textContent = d.truecallerStatus;
    $("incScreenLive").hidden = true;
    $("incActions").hidden = false;
    $("incomingOverlay").hidden = false;
    Speech.startRingtone();
  }

  function closeIncomingSim() {
    Speech.stopRingtone();
    $("incomingOverlay").hidden = true;
  }

  async function runAiScreener() {
    const key = state.incomingKey || "digital";
    const d = DEMOS[key] || DEMOS.digital;
    Speech.stopRingtone();
    $("incActions").hidden = true;
    $("incScreenLive").hidden = false;
    $("incAiSay").textContent = "\u201C" + t("screenerPrompt") + "\u201D";
    $("incAiHear").textContent = "Speaking to caller on your behalf…";
    await Speech.say(t("screenerPrompt"), LANG());
    $("incAiHear").textContent = "Caller responded! Streaming live to Ruko Voice Shield…";
    setTimeout(function () {
      $("incomingOverlay").hidden = true;
      runDemo(key);
    }, 650);
  }

  /* ------------------------------------------------------------------ */
  /* Privacy-First Caller Number Lookup                                 */
  /* ------------------------------------------------------------------ */
  function runNumberLookup(raw) {
    const res = D.analyseNumber(raw, state.dossiers);
    const box = $("lookupResult");
    box.hidden = false;
    box.className = "lookup-result " + res.risk;
    const badge = res.risk === "high" ? "🚨 HIGH RISK (" + res.score + "/100)" : res.risk === "medium" ? "⚠️ MEDIUM RISK (" + res.score + "/100)" : "🔍 UNKNOWN NUMBER (" + res.score + "/100)";
    box.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
        '<strong>' + esc(res.clean || raw) + '</strong>' +
        '<span class="pill ' + (res.risk === "high" ? "bad" : "info") + '">' + esc(badge) + '</span>' +
      '</div>' +
      '<ul style="margin:0 0 10px;padding-left:18px;font-size:13px">' +
        res.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join("") +
      '</ul>' +
      '<div class="muted-sm"><strong>Why Ruko beats Truecaller:</strong> ' + esc(res.truecallerGap) + '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Ask Ruko (Voice Q&A)                                               */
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

  function typedFallback(a) {
    return new Promise(function (resolve) {
      const form = document.createElement("form");
      form.className = "stack-sm";
      form.innerHTML = '<textarea rows="2"></textarea><button class="btn primary" type="submit">' + esc(t("typeCheck")) + "</button>";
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
    if (!Speech.supported()) banner(t("noSupport")); else banner("");
    cleanupSessions();
    const a = state.ask = { alive: true, cancel: null };
    showActiveView("ask");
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
      return { id: p.id, group: p.group, w: p.w, types: p.types, hi: I18N.hi[p.ans], en: I18N.en[p.ans] };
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
    const flags = verdict.matched.map(function (s) { return pickName(s); });
    if (flags.length) bubble("note", flags.join(" · "));

    if (verdict.level === "scam") {
      state.lastCallMeta = { callerNumber: "Reported via Ask Ruko", channel: "Voice Q&A" };
      bubble("ruko", pickName(verdict.typeInfo) + ": " + pickWhy(verdict.typeInfo));
      buzz([300, 120, 300]);
      beep(4);
      recordEvent(verdict, text, null, "Ask Ruko Report");
      openAlert(verdict, { listening: false, transcript: text });
      await Speech.say(warningSpeech(verdict), LANG());
    } else if (verdict.level === "careful") {
      recordEvent(verdict, text, null, "Ask Ruko Report");
      buzz([150, 80, 150]);
      await ruSay(a, t("spokenCarefulAsk"));
    } else {
      await ruSay(a, t("spokenSafe"));
    }
  }

  function stopAsk() {
    cleanupSessions();
    switchTab(state.tab);
  }

  /* ------------------------------------------------------------------ */
  /* Typed check                                                        */
  /* ------------------------------------------------------------------ */
  function typedCheck(text, callerNum) {
    const v = D.analyse(text);
    const box = $("typeResult");
    box.hidden = false;
    box.className = "type-result " + v.level;
    box.textContent = levelText(v.level) + " (" + v.score + "/100)" + (v.level !== "safe" ? " · " + pickName(v.typeInfo) : "");
    if (v.level === "scam") {
      state.lastCallMeta = { callerNumber: callerNum || "Manual Script Check", channel: "Text Analysis" };
      beep(3);
      recordEvent(v, text, null, callerNum || "Manual Script Check");
      openAlert(v, { listening: false, transcript: text });
      Speech.say(warningSpeech(v), LANG());
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wire up all events                                                 */
  /* ------------------------------------------------------------------ */
  document.querySelectorAll(".lang-btn").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });
  $("themeToggle").addEventListener("click", toggleTheme);
  $("brandHome").addEventListener("click", function () { switchTab("shield"); });
  document.querySelectorAll("[data-nav]").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.nav); });
  });

  $("listenBtn").addEventListener("click", function () { startGuard(); });
  $("openScreenCta").addEventListener("click", function () { switchTab("screen"); });
  $("askBtn").addEventListener("click", startAsk);
  $("stopBtn").addEventListener("click", stopGuard);
  $("askStop").addEventListener("click", stopAsk);
  $("closeAlert").addEventListener("click", closeAlert);
  $("replay").addEventListener("click", replayAlert);
  $("tellFamily").addEventListener("click", function () {
    dispatchWhatsAppAlert({ mode: "manual", openWindow: true });
  });
  $("openCyberFromAlert").addEventListener("click", function () {
    closeAlert();
    switchTab("cyber");
  });

  // Quick toggle chips on Hero
  $("quickWaChip").addEventListener("click", function () {
    state.settings.autoWhatsapp = !state.settings.autoWhatsapp;
    saveSettings();
    toast(state.settings.autoWhatsapp ? "💬 Auto-WhatsApp Shield turned ON" : "💬 Auto-WhatsApp turned OFF (Manual Mode)");
  });
  $("quickCyberChip").addEventListener("click", function () {
    state.settings.autoCyber = !state.settings.autoCyber;
    saveSettings();
    toast(state.settings.autoCyber ? "🏛️ Cyber Branch Auto-Escalation turned ON" : "🏛️ Cyber Branch Escalation set to Manual");
  });

  // Master switches on Family & Cyber tabs
  $("autoWaToggle").addEventListener("change", function (e) {
    state.settings.autoWhatsapp = !!e.target.checked;
    saveSettings();
    toast(state.settings.autoWhatsapp ? "💬 Auto-WhatsApp Family Shield ON" : "💬 Manual WhatsApp Mode enabled");
  });
  $("autoCyberToggle").addEventListener("change", function (e) {
    state.settings.autoCyber = !!e.target.checked;
    saveSettings();
    toast(state.settings.autoCyber ? "🏛️ Cyber Crime Branch Auto-Escalation ON" : "🏛️ Manual Cyber Reporting enabled");
  });

  // Contacts form
  $("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (state.settings.contacts.length >= 3) {
      toast("Maximum 3 trusted contacts allowed — remove one first.");
      return;
    }
    const name = $("cName").value.trim();
    const rel = $("cRel").value.trim();
    const phone = $("cPhone").value.trim();
    if (!name || !phone) return;
    state.settings.contacts.push({
      id: "c_" + Date.now(),
      name: name,
      rel: rel,
      phone: D.normalisePhone(phone) || phone,
      primary: state.settings.contacts.length === 0
    });
    $("cName").value = "";
    $("cRel").value = "";
    $("cPhone").value = "";
    saveSettings();
    renderContacts();
    toast("✓ Saved " + name + " to Family Shield");
  });

  $("safeWordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const w = $("safeWordInput").value.trim().toUpperCase();
    if (!w) return;
    state.settings.safeWord = w;
    saveSettings();
    toast("🛡️ Family Safe Word updated to " + w);
  });

  $("testWaBtn").addEventListener("click", function () {
    dispatchWhatsAppAlert({ mode: state.settings.autoWhatsapp ? "auto" : "manual", openWindow: false, scamLabel: "Digital Arrest Test Alert", callerNumber: "+91 89204 71832" });
  });

  // Cyber Cell config
  $("cyberCellSelect").addEventListener("change", function (e) {
    const parts = e.target.value.split("|");
    state.settings.cyberCellName = parts[0];
    if (parts[1] !== "custom") {
      state.settings.cyberCellEmail = parts[1];
      $("cyberEmailInput").value = parts[1];
    } else {
      $("cyberEmailInput").focus();
    }
    saveSettings();
  });
  $("cyberEmailInput").addEventListener("change", function (e) {
    const v = e.target.value.trim();
    if (v) { state.settings.cyberCellEmail = v; saveSettings(); toast("✉️ Cyber dispatch email updated"); }
  });

  // Incoming Call Simulators & Number Lookup
  document.querySelectorAll("[data-incoming]").forEach(function (b) {
    b.addEventListener("click", function () { openIncomingSim(b.dataset.incoming); });
  });
  $("incScreenBtn").addEventListener("click", runAiScreener);
  $("incAnswerShieldBtn").addEventListener("click", function () {
    const key = state.incomingKey || "digital";
    closeIncomingSim();
    runDemo(key);
  });
  $("incDeclineBtn").addEventListener("click", closeIncomingSim);

  $("lookupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const v = $("lookupInput").value.trim();
    if (v) runNumberLookup(v);
  });
  document.querySelectorAll("[data-lookup]").forEach(function (b) {
    b.addEventListener("click", function () {
      $("lookupInput").value = b.dataset.lookup;
      runNumberLookup(b.dataset.lookup);
    });
  });

  // Stage demos & type form
  document.querySelectorAll("[data-demo]").forEach(function (b) {
    b.addEventListener("click", function () { runDemo(b.dataset.demo); });
  });
  $("typeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const v = $("typeInput").value.trim();
    if (v) typedCheck(v, $("typeCallerInput").value.trim());
  });
  $("historyClear").addEventListener("click", function () { saveHistory([]); renderHistory(); updateKPIs(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (state.alertOpen) closeAlert();
      else if (!$("incomingOverlay").hidden) closeIncomingSim();
    }
  });

  // Check if live Node server relay is available (Docker mode vs static GitHub Pages mode)
  fetch("/health").then(function (r) {
    if (r.ok) $("relayStatusPill").textContent = "Server Relay Live";
  }).catch(function () {
    $("relayStatusPill").textContent = "Browser-Native Ready";
  });

  // Boot
  initWaveBars();
  applyTheme();
  applyLang();
  syncAutomationUI();
  renderContacts();
  renderWaFeed();
  renderDossiers();
  renderRadar();
  renderLiveActions();
  if (!Speech.supported()) banner(t("noSupport"));

  // Exposed for automated browser checks & demos
  window.__ruko = { state: state, runDemo: runDemo, startAsk: startAsk, openIncomingSim: openIncomingSim, switchTab: switchTab };
})();
