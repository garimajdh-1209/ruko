/* Ruko Mobile-First Consumer App:
 * Voice Call Shield · Truecaller Replacement (Unified Phone + WhatsApp Calls & Contacts)
 * Auto/Manual WhatsApp Family Shield · Automated Cyber Police (1930) Reporting.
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
    { id: "rc1", name: "Unknown Number", phone: "+91 89204 71832", channel: "phone", status: "unknown", time: "Just now", note: "Fresh SIM · Tap to screen", demoKey: "digital" },
    { id: "rc2", name: "WhatsApp Video Call", phone: "+855 96 441 209", channel: "whatsapp", status: "unknown", time: "14m ago", note: "Foreign number · Truecaller blind", demoKey: "whatsapp" },
    { id: "rc3", name: "Maa", phone: "+91 98100 12345", channel: "phone", status: "safe", time: "1h ago", note: "Saved Contact · Safe", demoKey: "safe" },
    { id: "rc4", name: "Rahul (Son)", phone: "+91 98111 22334", channel: "whatsapp", status: "safe", time: "Yesterday", note: "WhatsApp Voice · Safe", demoKey: null },
    { id: "rc5", name: "Fake Bank KYC", phone: "+91 93118 40219", channel: "phone", status: "scam", time: "Yesterday", note: "Blocked & Reported to 1930", demoKey: "bank" }
  ];

  const DEFAULT_SETTINGS = {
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
    bank_kyc: { count: 2190, city: "Across India" },
    upi_collect: { count: 1684, city: "Jaipur · Pune · Lucknow" },
    family_emergency: { count: 842, city: "Hyderabad · Chennai · Kolkata" },
    courier_parcel: { count: 976, city: "Mumbai · Ahmedabad · Surat" },
    remote_access: { count: 615, city: "Bengaluru · Noida · Gurugram" }
  };

  const savedSettings = Object.assign({}, DEFAULT_SETTINGS, readJSON("ruko.v3.settings", {}));
  if (!Array.isArray(savedSettings.contacts) || !savedSettings.contacts.length) {
    savedSettings.contacts = DEFAULT_SETTINGS.contacts.slice();
  }

  const state = {
    lang: localStorage.getItem("ruko.lang") || "hi",
    theme: localStorage.getItem("ruko.theme") || "light",
    tab: "home",
    callSub: "recents",
    view: "home",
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
    phonebook: readJSON("ruko.v3.phonebook", DEFAULT_PHONEBOOK),
    recentCalls: readJSON("ruko.v3.recents", DEFAULT_RECENTS),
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
  function saveSettings() { writeJSON("ruko.v3.settings", state.settings); syncUI(); }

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
    setTimeout(function () { el.remove(); }, 3800);
  }

  function pushLiveAction(kind, title, detail) {
    state.actions.unshift({
      kind: kind,
      title: title,
      detail: detail,
      at: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    });
    state.actions = state.actions.slice(0, 5);
    renderLiveActions();
  }

  function renderLiveActions() {
    const box = $("liveActionFeed");
    if (!box) return;
    if (!state.actions.length) {
      box.innerHTML = '<div class="muted-p">Tap any sample call or incoming call inside the phone to watch real-time protection, Family WhatsApp alerts &amp; Cyber Police auto-mail.</div>';
      return;
    }
    box.innerHTML = state.actions.map(function (a) {
      return '<div class="if-item ' + esc(a.kind) + '"><strong>' + esc(a.title) + '</strong><div>' + esc(a.detail) + ' · ' + esc(a.at) + '</div></div>';
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Theme, Language & Navigation                                       */
  /* ------------------------------------------------------------------ */
  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const useEl = $("themeSvg").querySelector("use");
    if (useEl) useEl.setAttribute("href", state.theme === "dark" ? "#ic-sun" : "#ic-moon");
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    localStorage.setItem("ruko.theme", state.theme);
    applyTheme();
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

    syncUI();
    renderHistory();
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
    cleanupSessions();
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
    if ($("liveTcVal")) $("liveTcVal").textContent = "Blind once call starts";
    if ($("liveRukoVal")) $("liveRukoVal").textContent = "Listening · 6 Indian languages";
    $("mScroll").scrollTop = 0;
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
  /* Sync Toggles, Permissions & Retention Counters                     */
  /* ------------------------------------------------------------------ */
  function syncUI() {
    const s = state.settings;
    $("autoWaToggle").checked = !!s.autoWhatsapp;
    $("autoCyberToggle").checked = !!s.autoCyber;
    $("permPhoneToggle").checked = !!s.permPhone;
    $("permContactsToggle").checked = !!s.permContacts;
    $("permWaToggle").checked = !!s.permWhatsapp;

    const activeCount = [s.permPhone, s.permContacts, s.permWhatsapp, s.autoCyber].filter(Boolean).length;
    $("permSummaryBadge").textContent = activeCount + " / 4 Active";
    $("setupNudgeSub").textContent = "Replace Truecaller cleanly in 1 tap · " + activeCount + " of 4 active";
    $("callsSyncBadge").textContent = s.permContacts ? "Contacts Synced" : "Sync Paused";
    $("callsSyncBadge").className = "soft-badge " + (s.permContacts ? "green" : "orange");
    $("homeSafePillText").textContent = s.permPhone && s.permWhatsapp ? "Phone & WhatsApp Protected" : "Voice Protection Ready";

    $("navWaDot").className = "nav-pip " + (s.autoWhatsapp ? "on" : "");
    $("setupWaBadge").textContent = s.autoWhatsapp ? "Auto ON" : "Manual";
    $("setupCyberBadge").textContent = s.autoCyber ? "Auto ON" : "Manual";

    $("waModeExplain").textContent = s.autoWhatsapp ? t("famAutoOn") : t("famAutoOff");
    $("waModeBadge").textContent = s.autoWhatsapp ? t("famTagOn") : t("famTagOff");
    $("waModeBadge").className = "mode-tag " + (s.autoWhatsapp ? "" : "off");

    $("cyberModeExplain").textContent = s.autoCyber ? t("permCyberOn") : t("permCyberOff");

    $("safeWordInput").value = s.safeWord || "KESAR";
    $("cyberEmailInput").value = s.cyberCellEmail;

    // KPIs & Daily Peace-of-Mind counters
    const blockedHistory = loadHistory().filter(function (x) { return x.level === "scam"; }).length;
    const totalBlocked = Math.max(1, blockedHistory);
    $("peaceChecked").textContent = String(state.recentCalls.length);
    $("peaceBlocked").textContent = String(blockedHistory || 1);
    $("peaceContacts").textContent = String(state.phonebook.length);

    if ($("kpiBlocked")) $("kpiBlocked").textContent = String(blockedHistory);
    if ($("kpiWa")) $("kpiWa").textContent = String(state.waLog.length);
    if ($("kpiCyber")) $("kpiCyber").textContent = String(state.dossiers.length);

    const badge = $("navCyberCount");
    badge.textContent = String(state.dossiers.length);
    badge.hidden = state.dossiers.length === 0;
    $("dossierCountLabel").textContent = state.dossiers.length + " reported";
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
  /* Unified Recent Calls (Phone + WhatsApp) & Synced Contacts Book     */
  /* ------------------------------------------------------------------ */
  function renderRecents(filterText) {
    const q = String(filterText || "").toLowerCase().trim();
    const ul = $("recentCallsList");
    const items = state.recentCalls.filter(function (r) {
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q) || r.note.toLowerCase().includes(q);
    });
    if (!items.length) {
      ul.innerHTML = '<li class="muted-p">No matching recent calls. Tap Check above to inspect any phone number.</li>';
      return;
    }
    ul.innerHTML = items.map(function (r) {
      const avClass = r.status === "scam" ? "red" : r.status === "safe" ? "green" : "";
      const chanIcon = r.channel === "whatsapp" ? ic("whatsapp", "xs") : ic("phone", "xs");
      const badge = r.status === "scam"
        ? '<span class="soft-badge red">Scam</span>'
        : r.status === "safe"
          ? '<span class="soft-badge green">Verified</span>'
          : '<span class="soft-badge orange">Unknown</span>';
      const actionBtn = r.status === "unknown"
        ? '<button class="call-act-btn orange" data-rc-screen="' + esc(r.demoKey || "digital") + '" type="button">Screen</button>'
        : r.status === "scam"
          ? '<button class="call-act-btn" data-rc-cyber="1" type="button">Report</button>'
          : '<a class="call-act-btn green" href="tel:' + esc(D.normalisePhone(r.phone)) + '">Call</a>';
      const initials = r.status === "unknown" ? "?" : r.name.slice(0, 1).toUpperCase();
      return (
        '<li class="call-row ' + (r.status === "scam" ? "scam" : "") + '">' +
          '<div class="avatar-circle ' + avClass + '">' + esc(initials) + '</div>' +
          '<div class="call-info">' +
            '<div class="call-name"><span>' + esc(r.name) + '</span> ' + badge + '</div>' +
            '<div class="call-sub">' + chanIcon + '<span>' + esc(r.phone) + ' · ' + esc(r.time) + '</span></div>' +
            '<div class="call-sub"><span>' + esc(r.note) + '</span></div>' +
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
      ul.innerHTML = '<li class="muted-p">No contacts match your search.</li>';
      return;
    }
    ul.innerHTML = list.map(function (c) {
      const inFamily = state.settings.contacts.some(function (f) { return D.normalisePhone(f.phone) === D.normalisePhone(c.phone); });
      return (
        '<li class="call-row">' +
          '<div class="avatar-circle ' + esc(c.color || "blue") + '">' + esc(c.initials || c.name.slice(0, 1)) + '</div>' +
          '<div class="call-info">' +
            '<div class="call-name"><span>' + esc(c.name) + '</span><span class="soft-badge green">' + esc(c.rel || "Contact") + '</span></div>' +
            '<div class="call-sub">' + ic("phone", "xs") + '<span>' + esc(c.phone) + (c.whatsapp ? " · WhatsApp" : "") + '</span></div>' +
          '</div>' +
          (inFamily
            ? '<span class="soft-badge orange">Family</span>'
            : '<button class="call-act-btn green" data-add-fam="' + esc(c.id) + '" type="button">+ Shield</button>') +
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
          const name = (p.name && p.name[0]) || "Saved Contact";
          const phone = (p.tel && p.tel[0]) || "";
          if (!phone) return;
          if (!state.phonebook.some(function (x) { return D.normalisePhone(x.phone) === D.normalisePhone(phone); })) {
            state.phonebook.unshift({
              id: "pb_" + Date.now() + Math.random(),
              name: name,
              rel: "Phone Contact",
              phone: D.normalisePhone(phone) || phone,
              verified: true,
              whatsapp: true,
              initials: name.slice(0, 1).toUpperCase(),
              color: "green"
            });
          }
        });
        writeJSON("ruko.v3.phonebook", state.phonebook);
        renderPhonebook($("lookupInput").value);
        syncUI();
        toast("Contacts synced privately on your device");
        return;
      } catch (e) { /* user cancelled or browser restricted */ }
    }
    renderPhonebook($("lookupInput").value);
    syncUI();
    toast("Synced " + state.phonebook.length + " trusted contacts locally on device");
  }

  function runNumberOrContactLookup(raw) {
    const q = String(raw || "").trim();
    const box = $("lookupResult");
    if (!q) { box.hidden = true; return; }

    // 1. Check synced phonebook first (just like Truecaller!)
    const digits = D.normalisePhone(q);
    const saved = state.phonebook.find(function (c) {
      return c.name.toLowerCase().includes(q.toLowerCase()) || (digits && D.normalisePhone(c.phone) === digits);
    });
    if (saved && !/^\+855|89204|93118/.test(q)) {
      box.hidden = false;
      box.className = "lookup-card safe";
      box.innerHTML =
        '<div class="row-sb" style="margin-bottom:6px">' +
          '<strong>' + esc(saved.name) + ' (' + esc(saved.rel) + ')</strong>' +
          '<span class="soft-badge green">Saved Safe Contact</span>' +
        '</div>' +
        '<div class="muted-p">' + esc(saved.phone) + ' · Verified in your on-device Contacts</div>';
      return;
    }

    // 2. Run privacy-first risk analysis on unknown number
    const res = D.analyseNumber(q, state.dossiers);
    box.hidden = false;
    box.className = "lookup-card " + res.risk;
    const badge = res.risk === "high"
      ? '<span class="soft-badge red">High Risk · ' + res.score + '/100</span>'
      : res.risk === "medium"
        ? '<span class="soft-badge orange">Be Careful · ' + res.score + '/100</span>'
        : '<span class="soft-badge blue">Unknown Number</span>';
    box.innerHTML =
      '<div class="row-sb" style="margin-bottom:6px"><strong>' + esc(res.clean || q) + '</strong>' + badge + '</div>' +
      '<ul style="margin:0 0 8px;padding-left:18px;font-size:12.5px">' +
        res.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join("") +
      '</ul>' +
      '<div class="row-sb">' +
        '<span class="muted-p">Let Ruko answer &amp; listen before you trust</span>' +
        '<button class="call-act-btn orange" id="lookupScreenNow" type="button">Screen Call</button>' +
      '</div>';
    const btn = $("lookupScreenNow");
    if (btn) btn.addEventListener("click", function () { openIncomingSim(q.includes("855") ? "whatsapp" : "digital"); });
  }

  /* ------------------------------------------------------------------ */
  /* Family Contacts & WhatsApp Shield                                  */
  /* ------------------------------------------------------------------ */
  function primaryContact() {
    return state.settings.contacts.find(function (c) { return c.primary; }) || state.settings.contacts[0] || null;
  }

  function addFamilyContact(name, rel, phone) {
    if (state.settings.contacts.length >= 3) {
      toast("You can save up to 3 family contacts. Remove one first.");
      return;
    }
    const cleanPhone = D.normalisePhone(phone) || phone;
    if (state.settings.contacts.some(function (c) { return D.normalisePhone(c.phone) === cleanPhone; })) {
      toast(name + " is already in your Family Shield");
      return;
    }
    state.settings.contacts.push({
      id: "c_" + Date.now(),
      name: name,
      rel: rel || "Family",
      phone: cleanPhone,
      primary: state.settings.contacts.length === 0
    });
    saveSettings();
    renderContacts();
    renderPhonebook($("lookupInput").value);
    toast(name + " added to Family WhatsApp Shield");
  }

  function renderContacts() {
    const ul = $("contactList");
    ul.innerHTML = "";
    if (!state.settings.contacts.length) {
      ul.innerHTML = '<li class="muted-p">No family contact added yet. Pick from Contacts or add below.</li>';
      return;
    }
    state.settings.contacts.forEach(function (c) {
      const li = document.createElement("li");
      li.className = "fam-row" + (c.primary ? " primary" : "");
      li.innerHTML =
        '<div>' +
          '<strong>' + esc(c.name) + (c.rel ? ' · ' + esc(c.rel) : '') + (c.primary ? ' · Primary' : '') + '</strong>' +
          '<small>' + esc(c.phone) + '</small>' +
        '</div>' +
        '<div class="fam-acts">' +
          (!c.primary ? '<button class="call-act-btn" data-star="' + esc(c.id) + '" type="button">Primary</button>' : '') +
          '<button class="call-act-btn" data-del="' + esc(c.id) + '" type="button">Remove</button>' +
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
        renderPhonebook($("lookupInput").value);
      });
    });
  }

  function openContactPicker() {
    const ul = $("pickerList");
    ul.innerHTML = state.phonebook.filter(function (c) { return c.whatsapp; }).map(function (c) {
      return (
        '<li class="call-row">' +
          '<div class="avatar-circle green">' + esc(c.initials || c.name.slice(0, 1)) + '</div>' +
          '<div class="call-info">' +
            '<div class="call-name">' + esc(c.name) + ' <span class="soft-badge green">' + esc(c.rel) + '</span></div>' +
            '<div class="call-sub">' + esc(c.phone) + '</div>' +
          '</div>' +
          '<button class="call-act-btn orange" data-pick-id="' + esc(c.id) + '" type="button">Select</button>' +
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
    const msg = t("familyMsg")(scamLabel, callerNum) + (refId ? "\nCyber Police Ref: " + refId : "");
    const url = waUrlFor(contact, msg);

    const record = {
      id: "wa_" + Date.now(),
      at: Date.now(),
      mode: opts.mode || "manual",
      toName: contact ? contact.name + (contact.rel ? " (" + contact.rel + ")" : "") : "WhatsApp Contact",
      toPhone: contact ? contact.phone : "Choose in WhatsApp",
      message: msg,
      url: url
    };
    state.waLog.unshift(record);
    state.waLog = state.waLog.slice(0, 15);
    writeJSON("ruko.v2.waLog", state.waLog);
    renderWaFeed();
    syncUI();

    fetch("/api/whatsapp-alert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contact: contact, message: msg, mode: record.mode, callerNumber: callerNum })
    }).catch(function () { /* static mode */ });

    pushLiveAction("wa", (record.mode === "auto" ? "Auto-WhatsApp Sent" : "Manual WhatsApp Sent"), "To " + record.toName);
    toast("WhatsApp alert ready for " + record.toName);

    if (opts.openWindow) {
      if (opts.viaVoice) window.location.href = url;
      else window.open(url, "_blank", "noopener");
    }
    return record;
  }

  function renderWaFeed() {
    const box = $("waFeed");
    if (!state.waLog.length) {
      box.innerHTML = '<div class="muted-p">No alerts sent yet. Tap "Send Test" above to preview a family WhatsApp alert.</div>';
      return;
    }
    box.innerHTML = state.waLog.slice(0, 6).map(function (w) {
      const time = new Date(w.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      return (
        '<div class="wa-msg">' +
          '<div class="wa-msg-head">' +
            '<span>' + (w.mode === "auto" ? "Auto-Sent" : "Manual") + ' to ' + esc(w.toName) + '</span>' +
            '<span>' + esc(time) + '</span>' +
          '</div>' +
          '<pre>' + esc(w.message) + '</pre>' +
          '<div style="margin-top:8px"><a class="btn-soft-sm" href="' + esc(w.url) + '" target="_blank" rel="noopener">' + ic("whatsapp", "xs") + '<span>Open WhatsApp</span></a></div>' +
        '</div>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Cyber Police Auto-Report & Automated Branch Reply                  */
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
    writeJSON("ruko.v2.dossiers", state.dossiers);

    // Log scam into Unified Recent Calls too
    state.recentCalls.unshift({
      id: "rc_" + Date.now(),
      name: dossier.scamNameEn,
      phone: dossier.callerNumber,
      channel: String(dossier.channel).toLowerCase().includes("whatsapp") ? "whatsapp" : "phone",
      status: "scam",
      time: "Just now",
      note: "Blocked & Reported (" + dossier.caseId + ")",
      demoKey: null
    });
    state.recentCalls = state.recentCalls.slice(0, 15);
    writeJSON("ruko.v3.recents", state.recentCalls);

    const rk = state.radar[verdict.type] ? verdict.type : "digital_arrest";
    state.radar[rk].count = (state.radar[rk].count || 0) + 1;
    writeJSON("ruko.v2.radar", state.radar);

    renderRecents($("lookupInput").value);
    renderDossiers();
    renderRadar();
    syncUI();

    fetch("/api/cyber-escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dossier)
    }).catch(function () { /* static mode */ });

    pushLiveAction("cyber", (autoTriggered ? "Cyber Police Auto-Mailed" : "Reported to Cyber Police"), dossier.callerNumber + " · " + dossier.caseId);
    toast("Cyber Crime Branch notified (" + dossier.ackId + ")");
    return dossier;
  }

  function mailtoFor(d) {
    return "mailto:" + encodeURIComponent(d.cyberCellEmail) + "?subject=" + encodeURIComponent(d.emailSubject) + "&body=" + encodeURIComponent(d.emailBody);
  }

  function renderDossiers() {
    const box = $("dossierList");
    if (!state.dossiers.length) {
      box.innerHTML = '<div class="muted-p">No scam numbers reported yet. Whenever Ruko stops a scam call, it automatically emails Cyber Police and logs their confirmation here.</div>';
      return;
    }
    box.innerHTML = state.dossiers.slice(0, 8).map(function (d) {
      const time = new Date(d.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      return (
        '<article class="dossier-card">' +
          '<div class="row-sb">' +
            '<span class="dossier-id">' + esc(d.caseId) + '</span>' +
            '<span class="soft-badge blue">Preview · 1930 Ready</span>' +
          '</div>' +
          '<div class="dossier-h">' + esc(d.callerNumber) + ' · ' + esc(d.scamNameEn) + '</div>' +
          '<div class="muted-p">' + esc(d.cyberCellName) + ' · ' + esc(time) + '</div>' +
          '<div class="timeline-pills">' +
            '<span class="tp">Evidence Sealed</span>' +
            '<span class="tp">Email Formatted</span>' +
            '<span class="tp">Chakshu / 1930 Payload Ready</span>' +
          '</div>' +
          '<details class="mail-details">' +
            '<summary>Read Official Cyber Police Email &amp; B2G Preview</summary>' +
            '<div class="mini-label" style="margin-top:8px">Outbound Report to Cyber Crime Branch</div>' +
            '<pre class="mail-pre">Subject: ' + esc(d.emailSubject) + '\n\n' + esc(d.emailBody) + '</pre>' +
            '<div class="mini-label">Demo Preview: Expected Cyber Branch Ack (B2G API Roadmap)</div>' +
            '<pre class="mail-pre">Subject: ' + esc(d.cyberAckSubject) + '\n\n' + esc(d.cyberAckBody) + '</pre>' +
          '</details>' +
          '<div class="dossier-btns">' +
            '<a class="btn-soft-sm" href="' + esc(mailtoFor(d)) + '">' + ic("mail", "xs") + '<span>Send Real Email</span></a>' +
            '<a class="btn-soft-sm" href="tel:1930">' + ic("phone", "xs") + '<span>Call 1930</span></a>' +
            '<button class="btn-soft-sm" data-copy-dossier="' + esc(d.caseId) + '" type="button">' + ic("copy", "xs") + '<span>Copy</span></button>' +
            '<button class="btn-soft-sm" data-dl-dossier="' + esc(d.caseId) + '" type="button">' + ic("download", "xs") + '<span>Save</span></button>' +
          '</div>' +
        '</article>'
      );
    }).join("");

    box.querySelectorAll("[data-copy-dossier]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const d = state.dossiers.find(function (x) { return x.caseId === btn.dataset.copyDossier; });
        if (d && navigator.clipboard) navigator.clipboard.writeText(d.emailSubject + "\n\n" + d.emailBody);
        toast("Report copied to clipboard");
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
        '<div class="radar-box">' +
          '<strong>' + Number(item.count || 0).toLocaleString("en-IN") + '</strong>' +
          '<span>' + esc(pickName(info)) + '</span>' +
          '<small>' + esc(item.city || "Across India") + '</small>' +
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
    $("statusScoreSub").textContent = full ? pickName(v.typeInfo) : "Listening carefully to the caller…";
    $("guardScoreNum").textContent = String(full ? v.score : 0);
    if ($("guardLayerPill")) {
      $("guardLayerPill").textContent = g.cloudProvider || (v && v.layer) || "Layer 1 Rules + Layer 2 Semantic Intent";
    }

    if ($("liveRukoVal")) {
      $("liveRukoVal").textContent = !full
        ? "Listening live…"
        : v.level === "scam"
          ? "Scam Stopped (" + v.score + "/100)"
          : v.level === "careful"
            ? "Warning (" + v.score + "/100)"
            : "Safe so far (" + v.score + "/100)";
    }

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
  /* Red Scam Alert + Auto-WhatsApp Countdown + Cyber Police Mail       */
  /* ------------------------------------------------------------------ */
  function warningSpeech(verdict) {
    if (verdict.level === "scam") return t("spokenScamPre") + " " + pickWhy(verdict.typeInfo) + " " + t("spokenScamPost");
    return t("spokenCareful");
  }

  function fillAlert(verdict) {
    $("alertType").textContent = pickName(verdict.typeInfo);
    $("alertWhy").textContent = pickWhy(verdict.typeInfo);
    const meta = state.lastCallMeta || { callerNumber: "Live Speaker Call", channel: "Voice Call" };
    $("alertCallerTag").textContent = meta.callerNumber + " · " + meta.channel;

    const isFamilyScam = verdict.type === "family_emergency";
    $("alertSafeWordBox").hidden = !isFamilyScam;
    if (isFamilyScam) {
      $("alertSafeWordVal").textContent = (state.settings.safeWord || "KESAR").toUpperCase();
      const pc = primaryContact();
      const link = $("alertCallRealFamily");
      if (pc) {
        link.href = "tel:" + D.normalisePhone(pc.phone);
        link.textContent = "Call " + pc.name + " on saved number (" + pc.phone + ")";
      } else {
        link.href = "tel:1930";
        link.textContent = "Call their saved number yourself";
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
      waDesc.textContent = "Messaging " + targetLabel + " on WhatsApp in 5s…";
      waBtn.textContent = "Cancel";
      waBtn.onclick = function () {
        clearWaCountdown();
        barWrap.hidden = true;
        waDesc.textContent = "Cancelled. Tap to send manually anytime.";
        waBtn.textContent = "Send Now";
        waBtn.onclick = function () {
          dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
          waDesc.textContent = "Sent to " + targetLabel;
        };
      };

      state.waTimer = setInterval(function () {
        state.waCountdown--;
        bar.style.width = Math.max(0, state.waCountdown * 20) + "%";
        if (state.waCountdown > 0) {
          waDesc.textContent = "Messaging " + targetLabel + " on WhatsApp in " + state.waCountdown + "s…";
        } else {
          clearWaCountdown();
          barWrap.hidden = true;
          const rec = dispatchWhatsAppAlert({ mode: "auto", openWindow: false, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
          waDesc.textContent = "Alert sent to " + targetLabel;
          waBtn.textContent = "Open Chat";
          waBtn.onclick = function () { window.open(rec.url, "_blank", "noopener"); };
        }
      }, 1000);
    } else {
      barWrap.hidden = true;
      waDesc.textContent = "Auto-send is OFF. Tap to notify " + targetLabel + " manually.";
      waBtn.textContent = "Send Now";
      waBtn.onclick = function () {
        dispatchWhatsAppAlert({ mode: "manual", openWindow: true, callerNumber: meta.callerNumber, scamLabel: pickName(verdict.typeInfo) });
        waDesc.textContent = "WhatsApp opened for " + targetLabel;
      };
    }

    const cyDesc = $("alertCyberDesc");
    const cyBtn = $("alertCyberActionBtn");
    if (state.settings.autoCyber) {
      const dossier = escalateToCyberBranch(verdict, meta, true);
      cyDesc.textContent = "Reported (" + dossier.caseId + ") · Police Reply: " + dossier.ackId;
      cyBtn.textContent = "View Mail";
      cyBtn.onclick = function () { closeAlert(); switchTab("safety"); };
    } else {
      state.lastDossier = null;
      cyDesc.textContent = "Auto-report is OFF. Tap to email Cyber Crime Branch.";
      cyBtn.textContent = "Report Now";
      cyBtn.onclick = function () {
        const dossier = escalateToCyberBranch(verdict, meta, false);
        cyDesc.textContent = "Reported (" + dossier.caseId + ") · Reply: " + dossier.ackId;
        cyBtn.textContent = "View Mail";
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

  function callHelpline() { window.location.href = "tel:1930"; }
  function replayAlert() {
    if (state.lastAlert) speakVerdict(state.lastAlert);
  }

  /* ------------------------------------------------------------------ */
  /* Guard: Live Call Listening & Sample Demos                          */
  /* ------------------------------------------------------------------ */
  function newGuard(demo, meta) {
    return {
      demo: !!demo,
      meta: meta || {
        callerNumber: "Live Speaker Call",
        callerLabel: "Phone or WhatsApp Speaker",
        channel: "Speaker Audio",
        truecallerStatus: "Blind during call"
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
    if (state.alertOpen && !g.demo) { handleVoiceCommand(finals, interim); return; }
    g.finals = finals;
    g.interim = interim;
    const full = (finals + " " + interim).trim();
    const v = D.analyse(full);
    if (!g.best || v.score >= g.best.score) g.best = v;
    renderGuard();
    escalate(g.best, full);
  }

  function verifyWithCloudLLM(g, full) {
    if (!g || g.cloudChecked || !full || full.length < 30) return;
    g.cloudChecked = true;
    fetch("/api/analyze-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript: full })
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (data && data.mode === "hybrid-cloud-llm" && data.result && state.guard === g) {
        g.cloudProvider = data.result.provider || "Live Cloud LLM Verified";
        if ($("aiModeBadge")) $("aiModeBadge").textContent = "Hybrid Cloud LLM Live";
        renderGuard();
      }
    }).catch(function () { /* offline / static mode uses on-device Layer 1 + Layer 2 */ });
  }

  function escalate(verdict, full) {
    const g = state.guard;
    if (!g) return;
    if (verdict.level === "careful" && g.spoken < 1) {
      g.spoken = 1;
      verifyWithCloudLLM(g, full);
      buzz([150, 80, 150]);
      beep(2);
      speakVerdict(verdict);
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      pushLiveAction("brand", "Early Caution Spoken", pickName(verdict.typeInfo));
    } else if (verdict.level === "scam" && g.spoken < 2) {
      g.spoken = 2;
      g.cmdPos = g.finals.length;
      state.lastCallMeta = g.meta;
      verifyWithCloudLLM(g, full);
      buzz([300, 120, 300, 120, 300]);
      beep(4);
      g.recId = recordEvent(verdict, full, g.recId, g.meta.callerNumber);
      openAlert(verdict, { listening: !g.demo && Speech.supported(), transcript: full });
      speakVerdict(verdict);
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
    else if (cmd === "cyber") { closeAlert(); switchTab("safety"); }
    else if (cmd === "cancel") { clearWaCountdown(); $("alertWaBarWrap").hidden = true; $("alertWaDesc").textContent = "Cancelled by voice."; }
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
    const rawText = (script.texts && script.texts[state.lang]) || script.text;
    const words = rawText.split(" ");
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
      if (i >= words.length) {
        clearInterval(g.timer);
        stopSynthWave();
        if (key === "safe") Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
      }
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
  /* Incoming Call Simulator & AI Voice Screener                        */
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
    Speech.stopRingtone();
    $("incActions").hidden = true;
    $("incScreenLive").hidden = false;
    $("incAiSay").textContent = "\u201C" + t("screenerPrompt") + "\u201D";
    $("incAiHear").textContent = "Speaking in natural human voice…";
    await Speech.playClip(state.lang, "screener", t("screenerPrompt"), LANG());
    $("incAiHear").textContent = "Caller answered — checking for scam now…";
    setTimeout(function () {
      $("incomingOverlay").hidden = true;
      runDemo(key);
    }, 500);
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
  function ruSay(a, text) { bubble("ruko", text); return Speech.say(text, LANG()); }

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

    const plan = questionPlan().filter(function (p) { return !verdict.matched.some(function (m) { return m.group === p.group; }); });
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
      await speakVerdict(verdict);
    } else if (verdict.level === "careful") {
      recordEvent(verdict, text, null, "Ask Ruko Report");
      buzz([150, 80, 150]);
      await Speech.playClip(state.lang, "careful", t("spokenCarefulAsk"), LANG());
    } else {
      await Speech.playClip(state.lang, "safe", t("spokenSafe"), LANG());
    }
  }

  function stopAsk() { cleanupSessions(); switchTab(state.tab); }

  function typedCheck(text, callerNum) {
    const v = D.analyse(text);
    const box = $("typeResult");
    box.hidden = false;
    box.className = "type-result " + v.level;
    box.textContent = levelText(v.level) + (v.level !== "safe" ? " · " + pickName(v.typeInfo) : "");
    if (v.level === "scam") {
      state.lastCallMeta = { callerNumber: callerNum || "Typed Check", channel: "Message / Script" };
      beep(3);
      recordEvent(v, text, null, callerNum || "Typed Check");
      openAlert(v, { listening: false, transcript: text });
      speakVerdict(v);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wire up all interactions                                           */
  /* ------------------------------------------------------------------ */
  $("langSelect").addEventListener("change", function (e) { setLang(e.target.value); });
  if ($("hearVoiceBtn")) {
    $("hearVoiceBtn").addEventListener("click", function () {
      Speech.playClip(state.lang, "screener", t("screenerPrompt"), LANG());
      toast("Playing natural voice: " + t("voiceName"));
    });
  }
  $("themeToggle").addEventListener("click", toggleTheme);
  $("brandHome").addEventListener("click", function () { switchTab("home"); });

  document.querySelectorAll("[data-nav]").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.nav); });
  });
  document.querySelectorAll("[data-call-sub]").forEach(function (b) {
    b.addEventListener("click", function () { switchCallSub(b.dataset.callSub); });
  });

  $("listenBtn").addEventListener("click", function () { startGuard(); });
  $("openScreenCta").addEventListener("click", function () { openIncomingSim("digital"); });
  $("askBtn").addEventListener("click", startAsk);
  $("stopBtn").addEventListener("click", stopGuard);
  $("askStop").addEventListener("click", stopAsk);
  $("closeAlert").addEventListener("click", closeAlert);
  $("replay").addEventListener("click", replayAlert);
  $("tellFamily").addEventListener("click", function () { dispatchWhatsAppAlert({ mode: "manual", openWindow: true }); });
  $("openCyberFromAlert").addEventListener("click", function () { closeAlert(); switchTab("safety"); });

  // Permissions & Setup Sheet
  function openSetup() { $("setupOverlay").hidden = false; }
  function closeSetup() { $("setupOverlay").hidden = true; }
  $("setupNudgeBtn").addEventListener("click", openSetup);
  if ($("setupTriggerDesktop")) $("setupTriggerDesktop").addEventListener("click", openSetup);
  $("closeSetupBtn").addEventListener("click", closeSetup);
  $("finishSetupBtn").addEventListener("click", function () { closeSetup(); toast("All protections active on your phone"); });
  $("setupSyncContacts").addEventListener("click", syncDeviceContacts);

  // Desktop Investor View toggle
  if ($("investorToggle")) {
    $("investorToggle").addEventListener("click", function () {
      const c = $("canvas");
      const next = c.dataset.investor === "on" ? "off" : "on";
      c.dataset.investor = next;
      $("investorToggle").classList.toggle("active", next === "on");
    });
  }

  // Switches
  $("autoWaToggle").addEventListener("change", function (e) {
    state.settings.autoWhatsapp = !!e.target.checked;
    saveSettings();
    toast(state.settings.autoWhatsapp ? "Auto-WhatsApp Family Alert ON" : "Manual WhatsApp Alert mode active");
  });
  $("autoCyberToggle").addEventListener("change", function (e) {
    state.settings.autoCyber = !!e.target.checked;
    saveSettings();
    toast(state.settings.autoCyber ? "Auto-Report to Cyber Police ON" : "Manual Cyber Police reporting");
  });
  $("permPhoneToggle").addEventListener("change", function (e) {
    state.settings.permPhone = !!e.target.checked;
    saveSettings();
    toast(state.settings.permPhone ? "Ruko set as Default Caller ID" : "Phone Caller ID paused");
  });
  $("permContactsToggle").addEventListener("change", function (e) {
    state.settings.permContacts = !!e.target.checked;
    saveSettings();
    toast(state.settings.permContacts ? "On-device Contacts Access enabled" : "Contacts sync paused");
  });
  $("permWaToggle").addEventListener("change", function (e) {
    state.settings.permWhatsapp = !!e.target.checked;
    saveSettings();
    toast(state.settings.permWhatsapp ? "WhatsApp Call Shield enabled" : "WhatsApp Shield paused");
  });

  // Contacts & Family
  $("syncContactsBtn").addEventListener("click", syncDeviceContacts);
  $("pickFromContactsBtn").addEventListener("click", openContactPicker);
  $("closePickerBtn").addEventListener("click", function () { $("pickerOverlay").hidden = true; });
  $("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const name = $("cName").value.trim();
    const rel = $("cRel").value.trim();
    const phone = $("cPhone").value.trim();
    if (!name || !phone) return;
    addFamilyContact(name, rel, phone);
    $("cName").value = ""; $("cRel").value = ""; $("cPhone").value = "";
  });
  $("safeWordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const w = $("safeWordInput").value.trim().toUpperCase();
    if (!w) return;
    state.settings.safeWord = w;
    saveSettings();
    toast("Family Secret Word saved: " + w);
  });
  $("testWaBtn").addEventListener("click", function () {
    dispatchWhatsAppAlert({ mode: state.settings.autoWhatsapp ? "auto" : "manual", openWindow: false, scamLabel: "Fake Police Test Call", callerNumber: "+91 89204 71832" });
  });

  // Cyber cell target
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
    if (v) { state.settings.cyberCellEmail = v; saveSettings(); toast("Cyber Crime Branch email updated"); }
  });

  // Search bar (filters contacts + recent calls live & checks unknown numbers on submit)
  $("lookupInput").addEventListener("input", function (e) {
    renderRecents(e.target.value);
    renderPhonebook(e.target.value);
    if (!e.target.value.trim()) $("lookupResult").hidden = true;
  });
  $("lookupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    runNumberOrContactLookup($("lookupInput").value);
  });

  // Incoming simulators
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

  // Sample demos & typed check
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
      else if (!$("setupOverlay").hidden) closeSetup();
      else if (!$("pickerOverlay").hidden) $("pickerOverlay").hidden = true;
    }
  });

  fetch("/health").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    $("relayStatusPill").textContent = j.emailConnected ? "Live Email Ready" : "Server Relay Ready";
    if ($("aiModeBadge")) $("aiModeBadge").textContent = j.llmConnected ? "Hybrid Cloud LLM Live" : "Hybrid On-Device AI";
  }).catch(function () {
    $("relayStatusPill").textContent = "Browser Ready";
  });

  // Boot
  initWaveBars();
  applyTheme();
  applyLang();
  syncUI();
  renderRecents("");
  renderPhonebook("");
  renderContacts();
  renderWaFeed();
  renderDossiers();
  renderRadar();
  renderLiveActions();
  if (!Speech.supported()) banner(t("noSupport"));

  window.__ruko = { state: state, runDemo: runDemo, startAsk: startAsk, openIncomingSim: openIncomingSim, switchTab: switchTab };
})();
