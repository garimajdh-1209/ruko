/*
 * Ruko scam detector.
 * Pure function: text (Hindi / Devanagari / Hinglish / English) -> verdict.
 * No network, no keys, runs fully on the device.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RukoDetector = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VERBS_GIVE =
    "(?:bata|bol|share|send|bhej|bhez|de\\s?do|dijiye|dijie|batao|bataiye|batana|dena|dalo|daal|enter|बता|बोल|भेज|दे|दीजिए|दीजिये|शेयर|डाल|बताइए|बताओ|बताना|देना)";

  // group: AUTH_GOV, AUTH_BANK, AUTH_COURIER, THREAT, URGENT, SECRET, CRED, REMOTE, MONEY, BAIT, FAMILY, HARD
  // pats: strings (plain match; short ASCII words use word boundaries) or RegExp.
  const SIGNALS = [
    // ---- Authority: government / police
    { id: "police", group: "AUTH_GOV", w: 14, types: ["digital_arrest"], hi: "पुलिस / जाँच एजेंसी का नाम", en: "Police / agency name",
      pats: ["police", "पुलिस", "cbi", "सीबीआई", "सी बी आई", "crime branch", "क्राइम ब्रांच", "cyber crime", "cybercrime", "साइबर क्राइम", "साइबर सेल", "narcotics", "नारकोटिक्स", "enforcement directorate", "ईडी", "supreme court", "सुप्रीम कोर्ट", "income tax", "इनकम टैक्स", "inspector", "इंस्पेक्टर", "officer", "ऑफिसर", "अधिकारी", "trai", "ट्राई", "mumbai police", "मुंबई पुलिस", "high court", "हाई कोर्ट"] },
    // ---- Authority: bank / KYC
    { id: "bank", group: "AUTH_BANK", w: 10, types: ["bank_kyc"], hi: "बैंक / KYC का नाम", en: "Bank / KYC mention",
      pats: ["bank", "बैंक", "kyc", "केवाईसी", "केवायसी", "rbi", "आरबीआई", "customer care", "कस्टमर केयर", "sbi", "एसबीआई", "hdfc", "icici", "paytm", "पेटीएम", "phonepe", "फोनपे", "credit card", "क्रेडिट कार्ड", "debit card", "डेबिट कार्ड", "atm card", "एटीएम कार्ड"] },
    // ---- Authority: courier / customs
    { id: "courier", group: "AUTH_COURIER", w: 14, types: ["courier_parcel"], hi: "कूरियर / कस्टम का नाम", en: "Courier / customs mention",
      pats: ["courier", "कूरियर", "parcel", "पार्सल", "fedex", "फेडेक्स", "dhl", "customs", "कस्टम", "consignment", "कंसाइनमेंट", "package", "पैकेज"] },
    // ---- Threat
    { id: "arrest", group: "THREAT", w: 26, types: ["digital_arrest", "courier_parcel"], hi: "गिरफ्तारी / कार्रवाई की धमकी", en: "Arrest / legal threat",
      pats: ["arrest", "अरेस्ट", "giraftar", "गिरफ्तार", "warrant", "वारंट", "fir", "एफआईआर", "एफ आई आर", "jail", "जेल", "money laundering", "मनी लॉन्ड्रिंग", "मनी लॉन्डरिंग", "legal action", "कानूनी कार्रवाई", "कानूनी कार्यवाही", "case darj", "केस दर्ज", "mukadma", "मुकदमा", "सम्मन", "summon", "court case", "कोर्ट केस"] },
    { id: "drugs", group: "THREAT", w: 22, types: ["courier_parcel", "digital_arrest"], hi: "ड्रग्स / गैरकानूनी सामान का आरोप", en: "Drugs / illegal goods claim",
      pats: ["pakda gaya", "पकड़ा गया", "drugs", "ड्रग्स", "ड्रग", "mdma", "fake passport", "नकली पासपोर्ट", "illegal", "गैरकानूनी", "अवैध", "aadhaar misuse", "आधार का गलत इस्तेमाल"] },
    { id: "block", group: "THREAT", w: 20, types: ["bank_kyc", "utility_cut"], hi: "खाता / सिम / कनेक्शन बंद होने की धमकी", en: "Account / SIM / connection will be blocked",
      pats: ["sim band", "सिम बंद", "sim block", "सिम ब्लॉक", "account block", "अकाउंट ब्लॉक", "खाता बंद", "खाता ब्लॉक", "freeze", "फ्रीज", "blocked", "ब्लॉक हो", "band ho jayega", "बंद हो जाएगा", "बंद हो जाएगी", "disconnect", "कनेक्शन कट", "कनेक्शन बंद", "connection kat", "connection cut", "kat jayega", "कट जाएगा", "कट जाएगी", "बिजली कट", "bijli kat", "suspend", "सस्पेंड"] },
    // ---- Urgency
    { id: "urgent", group: "URGENT", w: 10, types: [], hi: "जल्दबाज़ी का दबाव", en: "Urgency pressure",
      pats: ["abhi", "अभी", "turant", "तुरंत", "immediately", "right now", "aaj hi", "आज ही", "वरना", "warna", "jaldi", "जल्दी", "last warning", "आखिरी चेतावनी", "next 30 minutes", "30 मिनट", "2 ghante", "दो घंटे", "within 24 hours", "24 घंटे", "आखिरी मौका", "last chance"] },
    // ---- Secrecy / isolation
    { id: "secret", group: "SECRET", w: 28, types: ["digital_arrest", "family_emergency"], hi: "\u201Cकिसी को मत बताना\u201D / कॉल मत काटना", en: "\u201CDon't tell anyone\u201D / don't hang up",
      pats: ["kisi ko mat bata", "किसी को मत बता", "किसी को न बता", "किसी को नहीं बता", "kisi ko na bata", "don't tell anyone", "do not tell anyone", "dont tell anyone", "confidential", "गोपनीय", "gopniya", "call mat kat", "कॉल मत काट", "phone mat kat", "फोन मत काट", "कॉल मत रख", "call mat rakh", "वीडियो कॉल पर", "video call par", "video call pe", "ghar se bahar mat", "घर से बाहर मत", "family ko mat bata", "परिवार को मत बता", "घरवालों को मत बता", "jaanch ke dauran", "जांच के दौरान", "जाँच के दौरान", "investigation ke dauran", "कैमरे के सामने", "camera ke saamne", "kisi se baat mat", "किसी से बात मत"] },
    // ---- Credentials (OTP / PIN / CVV)
    { id: "otp_ask", group: "CRED", w: 70, types: ["bank_kyc", "remote_access"], hi: "OTP / PIN / CVV माँगा गया", en: "Asked for OTP / PIN / CVV",
      pats: [
        new RegExp("(?:\\botp\\b|ओटीपी|ओ टी पी|o t p|\\bpin\\b|पिन|\\bcvv\\b|सीवीवी|सी वी वी|password|पासवर्ड|upi pin|यूपीआई पिन).{0,30}" + VERBS_GIVE, "g"),
        new RegExp(VERBS_GIVE + ".{0,30}(?:\\botp\\b|ओटीपी|ओ टी पी|\\bpin\\b|पिन|\\bcvv\\b|सीवीवी|password|पासवर्ड)", "g"),
        "6 digit", "छह अंकों का", "6 अंकों का", "card number", "कार्ड नंबर", "कार्ड का नंबर", "expiry date", "एक्सपायरी"
      ] },
    // ---- Remote access / malicious app
    { id: "remote", group: "REMOTE", w: 60, types: ["remote_access", "bank_kyc"], hi: "रिमोट ऐप / APK / लिंक इंस्टॉल कराना", en: "Remote-access app / APK / link install",
      pats: ["anydesk", "एनीडेस्क", "एनी डेस्क", "teamviewer", "टीमव्यूअर", "टीम व्यूअर", "quicksupport", "screen share", "स्क्रीन शेयर", "apk", "एपीके", "app download", "ऐप डाउनलोड", "एप डाउनलोड", "app install", "ऐप इंस्टॉल", "install karo", "इंस्टॉल करो", "इंस्टॉल कीजिए", "link par click", "लिंक पर क्लिक", "link pe click", "link kholo", "लिंक खोलो", "लिंक खोलिए"] },
    // ---- Money
    { id: "money_ask", group: "MONEY", w: 34, types: ["digital_arrest", "courier_parcel", "prize_lottery", "family_emergency", "fake_job_invest"], hi: "पैसे भेजने / ट्रांसफर को कहा", en: "Asked to send / transfer money",
      pats: [
        new RegExp("(?:paise|paisa|पैसे|पैसा|amount|रकम|rupee|rupaye|rupay|रुपये|रुपए|रुपया|lakh|लाख|hazar|हजार|हज़ार|fee|फीस|fine|जुर्माना|deposit|डिपॉजिट).{0,35}(?:bhej|bhez|transfer|de\\s?do|dena|dena hoga|jama|daal|dal\\s|भेज|ट्रांसफर|जमा|दे\\s|देना|दीजिए|दीजिये|डाल|भरना|bharna|pay)", "g"),
        new RegExp("(?:transfer|ट्रांसफर|pay|bhej|भेज|जमा|jama).{0,25}(?:paise|paisa|पैसे|पैसा|amount|रकम|rupee|रुपये|रुपए|lakh|लाख|account|अकाउंट|खाते)", "g"),
        "safe account", "सेफ अकाउंट", "pay kijiye", "pay karo", "payment karo", "payment kijiye", "पेमेंट करो", "पेमेंट कीजिए", "पे कीजिए", "पे करो", "rbi account", "आरबीआई अकाउंट", "verification ke liye paise", "वेरिफिकेशन के लिए पैसे", "security deposit", "सिक्योरिटी डिपॉजिट", "processing fee", "प्रोसेसिंग फीस", "registration fee", "रजिस्ट्रेशन फीस", "clearance fee", "क्लियरेंस", "upi id par", "यूपीआई आईडी पर", "scan karo", "स्कैन करो", "qr code", "क्यूआर कोड"
      ] },
    // ---- Bait: prize, KYC, jobs, investments, utility
    { id: "prize", group: "BAIT", w: 24, types: ["prize_lottery"], hi: "लॉटरी / इनाम का लालच", en: "Lottery / prize bait",
      pats: ["lottery", "लॉटरी", "inam", "इनाम", "prize", "पुरस्कार", "kbc", "केबीसी", "lucky draw", "लकी ड्रॉ", "cashback", "कैशबैक", "gift", "गिफ्ट", "jeet gaye", "जीत गए", "जीते हैं", "जीता है", "winner", "विजेता", "refund", "रिफंड"] },
    { id: "kyc_update", group: "BAIT", w: 22, types: ["bank_kyc"], hi: "KYC अपडेट का बहाना", en: "KYC update pretext",
      pats: ["kyc update", "केवाईसी अपडेट", "kyc expire", "केवाईसी एक्सपायर", "kyc pending", "kyc verify", "pan update", "पैन अपडेट", "aadhaar update", "आधार अपडेट", "account verify", "अकाउंट वेरिफाई", "खाता वेरीफाई", "points expire", "reward points", "रिवॉर्ड पॉइंट"] },
    { id: "job_invest", group: "BAIT", w: 26, types: ["fake_job_invest"], hi: "घर बैठे कमाई / निवेश का लालच", en: "Work-from-home / investment bait",
      pats: ["part time job", "पार्ट टाइम जॉब", "work from home", "वर्क फ्रॉम होम", "घर बैठे कमाई", "ghar baithe", "task complete", "टास्क पूरा", "टास्क कंप्लीट", "like karo", "youtube video like", "guaranteed return", "गारंटीड", "double paisa", "पैसे दोगुने", "दोगुना", "trading", "ट्रेडिंग", "invest", "इन्वेस्ट", "निवेश", "high return", "हर दिन कमाई", "daily income", "डेली इनकम", "telegram group", "टेलीग्राम ग्रुप", "loan approved", "लोन अप्रूव", "instant loan", "इंस्टेंट लोन"] },
    { id: "utility", group: "BAIT", w: 20, types: ["utility_cut"], hi: "बिजली / गैस / मोबाइल बिल कटने का डर", en: "Utility disconnection scare",
      pats: ["bijli bill", "बिजली बिल", "electricity bill", "बिजली का बिल", "gas connection", "गैस कनेक्शन", "bill update", "बिल अपडेट", "bill pending", "बिल बाकी", "आज रात", "aaj raat", "9:30", "साढ़े नौ"] },
    // ---- Family emergency voice-clone / impersonation
    { id: "family", group: "FAMILY", w: 28, types: ["family_emergency"], hi: "\u201Cबेटा/अपना\u201D बनकर इमरजेंसी बताना", en: "Relative-in-trouble emergency story",
      pats: ["accident ho gaya", "एक्सीडेंट हो गया", "एक्सीडेंट में", "hospital mein", "हॉस्पिटल में", "अस्पताल में", "bail", "बेल", "naya number", "नया नंबर", "new number", "mera number band", "मेरा नंबर बंद", "aapka beta", "आपका बेटा", "आपकी बेटी", "पकड़ा गया बेटा", "kidnap", "अपहरण", "papa main", "पापा मैं", "मम्मी मैं", "mummy main", "beta main", "बेटा मैं", "दोस्त का नंबर", "फोन टूट गया", "phone toot gaya", "ऑपरेशन के लिए", "operation ke liye"] },
    // ---- Hard signals: nobody legitimate says these
    { id: "digital_arrest", group: "HARD", w: 85, types: ["digital_arrest"], hi: "\u201Cडिजिटल अरेस्ट\u201D \u2014 ऐसा कुछ होता ही नहीं", en: "\u201CDigital arrest\u201D \u2014 this does not exist",
      pats: ["digital arrest", "डिजिटल अरेस्ट", "डिजिटल गिरफ्तार", "digital giraftar", "ई-अरेस्ट", "virtual arrest", "वर्चुअल अरेस्ट", "house arrest karenge", "हाउस अरेस्ट"] }
  ];

  const TYPES = {
    digital_arrest: {
      hi: "\u201Cडिजिटल अरेस्ट\u201D धमकी", en: "\u201CDigital arrest\u201D threat",
      whyHi: "पुलिस, सीबीआई या कोर्ट फोन या वीडियो कॉल पर कभी गिरफ्तार नहीं करती और न ही पैसे माँगती है।",
      whyEn: "Police, CBI or courts never arrest anyone over a phone or video call, and never ask for money."
    },
    bank_kyc: {
      hi: "बैंक / KYC / OTP ठगी", en: "Bank / KYC / OTP fraud",
      whyHi: "बैंक कभी फोन पर OTP, पिन या कार्ड नंबर नहीं माँगता।",
      whyEn: "A bank never asks for your OTP, PIN or card number on a call."
    },
    courier_parcel: {
      hi: "कूरियर / पार्सल ठगी", en: "Courier / parcel scam",
      whyHi: "असली कूरियर या कस्टम ड्रग्स के नाम पर फोन पर पैसे नहीं माँगते।",
      whyEn: "Real couriers or customs never demand money on a call over a \u201Cdrugs parcel\u201D."
    },
    prize_lottery: {
      hi: "लॉटरी / इनाम ठगी", en: "Lottery / prize scam",
      whyHi: "जो इनाम आपने जीता ही नहीं, उसके लिए फीस माँगना ठगी है।",
      whyEn: "Asking a fee to release a prize you never entered for is a scam."
    },
    remote_access: {
      hi: "रिमोट ऐप / APK ठगी", en: "Remote-access / APK scam",
      whyHi: "AnyDesk, APK या अनजान लिंक से ठग आपके फोन और बैंक पर कब्ज़ा कर लेते हैं।",
      whyEn: "Apps like AnyDesk or unknown APKs let scammers take over your phone and bank."
    },
    family_emergency: {
      hi: "रिश्तेदार की इमरजेंसी ठगी", en: "Relative-emergency scam",
      whyHi: "आवाज़ अपनों जैसी लग सकती है। पैसे भेजने से पहले उस इंसान को उसके पुराने नंबर पर खुद फोन करें।",
      whyEn: "The voice can sound like family. Before sending money, call that person back on their saved number."
    },
    fake_job_invest: {
      hi: "नकली जॉब / निवेश ठगी", en: "Fake job / investment scam",
      whyHi: "घर बैठे आसान कमाई या गारंटीड मुनाफ़ा, पहले पैसे लगवाने की ठगी होती है।",
      whyEn: "Easy income or guaranteed returns that start with you paying first is a scam."
    },
    utility_cut: {
      hi: "बिजली / बिल कटने की ठगी", en: "Utility-disconnection scam",
      whyHi: "बिजली विभाग फोन पर लिंक या ऐप भेजकर बिल नहीं भरवाता।",
      whyEn: "Utilities do not make you pay by sending a link or app on a call."
    },
    generic: {
      hi: "संदिग्ध कॉल", en: "Suspicious call",
      whyHi: "फोन पर डर दिखाकर पैसे या OTP माँगना ठगी का पक्का तरीका है।",
      whyEn: "Using fear to demand money or an OTP on a call is the classic scam pattern."
    }
  };

  const LEVELS = { safe: 0, careful: 1, scam: 2 };
  const THRESHOLDS = { careful: 30, scam: 65 };

  const ASCII_SHORT = /^[a-z0-9' ]{1,5}$/;
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // Pre-compile patterns once.
  const COMPILED = SIGNALS.map(function (s) {
    const res = s.pats.map(function (p) {
      if (p instanceof RegExp) return new RegExp(p.source, "g");
      const lower = p.toLowerCase();
      if (ASCII_SHORT.test(lower)) return new RegExp("\\b" + escapeRe(lower) + "\\b", "g");
      return new RegExp(escapeRe(lower), "g");
    });
    return { signal: s, res: res };
  });

  // Length-preserving normalisation so match offsets map to the original text.
  function normalise(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[.,!?;:।|"'()\[\]\-_\u2018\u2019\u201C\u201D]/g, " ")
      .replace(/\s/g, " ");
  }

  /**
   * analyse(text, extra) -> verdict
   * extra: optional [{id, w, group, hi, en, types}] of answers collected by voice questions.
   */
  function analyse(text, extra) {
    const norm = normalise(text);
    const matched = [];
    const spans = [];

    COMPILED.forEach(function (c) {
      let found = false;
      c.res.forEach(function (re) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(norm)) !== null) {
          if (m[0].length === 0) { re.lastIndex++; continue; }
          found = true;
          spans.push({ start: m.index, end: m.index + m[0].length, group: c.signal.group, id: c.signal.id });
        }
      });
      if (found) matched.push(c.signal);
    });

    (extra || []).forEach(function (e) {
      if (!matched.some(function (m) { return m.id === e.id; })) matched.push(e);
    });

    return score(matched, spans);
  }

  function score(matched, spans) {
    const groups = {};
    let total = 0;
    const typeScore = {};

    matched.forEach(function (s) {
      groups[s.group] = true;
      total += s.w;
      (s.types || []).forEach(function (t) { typeScore[t] = (typeScore[t] || 0) + s.w; });
    });

    const g = function (n) { return !!groups[n]; };
    const authority = g("AUTH_GOV") || g("AUTH_BANK") || g("AUTH_COURIER");
    const pressure = g("THREAT") || g("URGENT") || g("SECRET");

    // Combinations that make a scam far more likely than any one signal.
    if (authority && g("MONEY")) total += 25;
    if ((g("AUTH_GOV") || g("AUTH_COURIER")) && g("THREAT")) total += 20;
    else if (g("AUTH_BANK") && g("THREAT")) total += 8;
    if (g("THREAT") && g("MONEY")) total += 15;
    if (g("SECRET") && (g("MONEY") || g("CRED") || g("THREAT"))) total += 20;
    if (g("CRED") && (authority || pressure)) total += 15;
    if (g("REMOTE") && (authority || g("MONEY"))) total += 15;
    if (g("FAMILY") && g("MONEY")) total += 25;
    if (g("BAIT") && g("MONEY")) total += 20;
    if (g("URGENT") && g("MONEY")) total += 10;

    total = Math.min(100, total);

    let level = "safe";
    if (total >= THRESHOLDS.scam || g("HARD")) level = "scam";
    else if (total >= THRESHOLDS.careful) level = "careful";

    let type = "generic";
    let best = 0;
    Object.keys(typeScore).forEach(function (t) {
      if (typeScore[t] > best) { best = typeScore[t]; type = t; }
    });

    return {
      score: level === "scam" && total < THRESHOLDS.scam ? THRESHOLDS.scam : total,
      level: level,
      type: type,
      typeInfo: TYPES[type],
      matched: matched,
      spans: spans.sort(function (a, b) { return a.start - b.start; })
    };
  }

  /** Voice yes/no parser for the Poochho flow. Returns "yes" | "no" | null. */
  function parseYesNo(text) {
    const t = normalise(text);
    const no = /(\bnahi\b|\bnahin\b|\bnai\b|\bna\b|\bno\b|नहीं|नही|नहि|\bnope\b|बिल्कुल नहीं|कभी नहीं|\bnhi\b)/.test(t);
    const yes = /(\bhaan\b|\bhan\b|\bha\b|\bhaa\b|\bji\b|\byes\b|\bbilkul\b|हाँ|हां|हा\b|\bजी\b|बिल्कुल|\bsahi\b|सही|\bkaha\b|कहा|\bmanga\b|\bmaanga\b|माँगा|मांगा|मांग|माँग|\bkiya\b|किया|\byeah\b|\byep\b)/.test(t);
    if (no && !yes) return "no";
    if (yes && !no) return "yes";
    if (yes && no) {
      // "haan, nahi ..." — the last answer word wins
      const iy = Math.max(t.lastIndexOf("haan"), t.lastIndexOf("हाँ"), t.lastIndexOf("हां"), t.lastIndexOf("yes"));
      const inn = Math.max(t.lastIndexOf("nahi"), t.lastIndexOf("नहीं"), t.lastIndexOf("नही"), t.lastIndexOf("no"));
      return inn > iy ? "no" : "yes";
    }
    return null;
  }

  /** Voice commands available after an alert. */
  function parseCommand(text) {
    const t = normalise(text);
    if (/(1930|उन्नीस सौ तीस|ek nau teen|एक नौ तीन|helpline|हेल्पलाइन|report|रिपोर्ट|complaint|शिकायत)/.test(t)) return "helpline";
    if (/(family|फैमिली|परिवार|ghar wale|घर वालों|घरवालों|बेटे|बेटी|beta|बेटा|whatsapp|व्हाट्सएप|व्हाट्सऐप|बता दो|batao|bata do)/.test(t) && /(family|फैमिली|परिवार|ghar|घर|beta|बेटा|बेटे|बेटी|whatsapp|व्हाट्सएप|व्हाट्सऐप)/.test(t)) return "family";
    if (/(dobara|दोबारा|phir se|फिर से|repeat|रिपीट|again|एक बार और)/.test(t)) return "repeat";
    if (/(band karo|बंद करो|stop|रुक जाओ|bas|बस|रोको|khatam|खत्म)/.test(t)) return "stop";
    return null;
  }

  return {
    analyse: analyse,
    score: score,
    parseYesNo: parseYesNo,
    parseCommand: parseCommand,
    normalise: normalise,
    TYPES: TYPES,
    SIGNALS: SIGNALS,
    THRESHOLDS: THRESHOLDS,
    LEVELS: LEVELS
  };
});
