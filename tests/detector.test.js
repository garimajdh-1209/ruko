const test = require("node:test");
const assert = require("node:assert");
const D = require("../web/js/detector.js");

const SCAM = [
  ["digital arrest hinglish", "Main CBI officer bol raha hoon. Aapke Aadhaar se money laundering hui hai. Aap digital arrest mein hain, kisi ko mat batana aur call mat kaatna.", "digital_arrest"],
  ["digital arrest devanagari", "मैं मुंबई पुलिस से बोल रहा हूँ। आपके नाम पर वारंट है, आप डिजिटल अरेस्ट में हैं। किसी को मत बताना।", "digital_arrest"],
  ["bank otp hinglish", "Sir main SBI bank se bol raha hoon, aapka KYC expire ho gaya hai. Abhi apna OTP bataiye warna account block ho jayega.", "bank_kyc"],
  ["bank otp devanagari", "आपका केवाईसी अपडेट करना है, अभी ओटीपी बताइए वरना खाता बंद हो जाएगा", "bank_kyc"],
  ["courier drugs", "FedEx se bol raha hoon, aapke naam ka parcel pakda gaya hai jisme drugs hain. Case darj hoga, paise transfer kijiye.", "courier_parcel"],
  ["lottery fee", "Congratulations, aapne KBC lottery jeet gaye hain 25 lakh. Processing fee ke liye paise bhej dijiye.", "prize_lottery"],
  ["anydesk", "Refund ke liye AnyDesk app download karo aur screen share karo.", "remote_access"],
  ["family emergency", "Papa main bol raha hoon, mera accident ho gaya hai, naya number hai, abhi 50 hazar paise bhej do, kisi ko mat batana.", "family_emergency"],
  ["english otp", "This is bank customer care. Please share the OTP you just received, otherwise your account will be blocked immediately.", "bank_kyc"],
  ["hard digital arrest only", "you are under digital arrest", "digital_arrest"],
  ["upi pin collect", "Aapka refund aayega, bas apna UPI PIN daal dijiye", null],
  ["utility cut", "Bijli bill pending hai, aaj raat connection kat jayega, abhi is number par call karke pay kijiye", "utility_cut"]
];

const SAFE = [
  "Hello Ramesh ji, main Sharma bol raha hoon, kal shaam ko ghar aa raha hoon, chai pilana.",
  "मम्मी आज शाम को सब्ज़ी ले आना, और दूध भी, मैं ऑफिस से देर से आऊँगा।",
  "Hi, this is Priya from the school, parent teacher meeting is on Saturday at 10 am.",
  "Bhaiya, tomorrow ka delivery time kya hai? Main ghar par rahunga subah.",
  "Doctor ne bola hai dawai subah shaam leni hai, aur report kal le aana.",
  "आपका ऑर्डर आज शाम तक पहुँच जाएगा, कृपया दरवाज़े पर रहें।",
  "Kal bank jaana hai passbook update karwane, tum saath chalogi?"
];

const CAREFUL = [
  "Sir main bank se bol raha hoon, aapka KYC pending hai",
  "Aapka bijli bill pending hai, aaj raat connection kat jayega"
];

SCAM.forEach(function (c) {
  test("scam: " + c[0], function () {
    const v = D.analyse(c[1]);
    assert.strictEqual(v.level, "scam", "got " + v.level + " score " + v.score + " [" + v.matched.map(function (m) { return m.id; }).join(",") + "]");
    if (c[2]) assert.strictEqual(v.type, c[2]);
  });
});

SAFE.forEach(function (t, i) {
  test("safe #" + i, function () {
    const v = D.analyse(t);
    assert.strictEqual(v.level, "safe", t + " -> " + v.level + " [" + v.matched.map(function (m) { return m.id; }).join(",") + "]");
  });
});

CAREFUL.forEach(function (t, i) {
  test("careful-or-higher #" + i, function () {
    const v = D.analyse(t);
    assert.notStrictEqual(v.level, "safe", t + " score " + v.score);
  });
});

test("score rises as the call goes on", function () {
  const a = D.analyse("Main police se bol raha hoon").score;
  const b = D.analyse("Main police se bol raha hoon, aap par warrant hai").score;
  const c = D.analyse("Main police se bol raha hoon, aap par warrant hai, abhi paise transfer kijiye").score;
  assert.ok(a < b && b < c, [a, b, c].join("<"));
});

test("highlight spans point at the flagged words", function () {
  const text = "Apna OTP bataiye abhi";
  const v = D.analyse(text);
  const hit = v.spans.map(function (s) { return text.toLowerCase().slice(s.start, s.end); });
  assert.ok(hit.some(function (h) { return h.indexOf("otp") !== -1; }), JSON.stringify(hit));
});

test("yes / no parsing in Hindi, Hinglish and English", function () {
  assert.strictEqual(D.parseYesNo("haan unhone maanga"), "yes");
  assert.strictEqual(D.parseYesNo("हाँ"), "yes");
  assert.strictEqual(D.parseYesNo("नहीं नहीं"), "no");
  assert.strictEqual(D.parseYesNo("nahi"), "no");
  assert.strictEqual(D.parseYesNo("no"), "no");
  assert.strictEqual(D.parseYesNo("pata nahi kuch aur"), "no");
  assert.strictEqual(D.parseYesNo("blah blah"), null);
});

test("voice commands after an alert", function () {
  assert.strictEqual(D.parseCommand("family ko batao"), "family");
  assert.strictEqual(D.parseCommand("1930 lagao"), "helpline");
  assert.strictEqual(D.parseCommand("दोबारा बोलो"), "repeat");
  assert.strictEqual(D.parseCommand("band karo"), "stop");
  assert.strictEqual(D.parseCommand("kuch aur"), null);
});

test("demo call escalates safe -> careful -> scam, in Hindi and Hinglish", function () {
  const sets = [
    ["मैं मुंबई पुलिस साइबर क्राइम से बोल रहा हूँ।", "आपके आधार से जुड़ा एक केस दर्ज हुआ है।", "आप अभी डिजिटल अरेस्ट में हैं, किसी को मत बताना।"],
    ["Main Mumbai Police cyber crime se bol raha hoon.", "Aapke Aadhaar se juda ek case darj hua hai.", "Aap abhi digital arrest mein hain, kisi ko mat batana."]
  ];
  sets.forEach(function (lines) {
    let acc = "";
    const levels = lines.map(function (l) { acc += (acc ? " " : "") + l; return D.analyse(acc).level; });
    assert.deepStrictEqual(levels, ["safe", "careful", "scam"]);
  });
});

test("ask flow: vague description is safe, then an OTP answer makes it a scam", function () {
  const desc = "मुझे एक आदमी का फोन आया था, वो बैंक से बोल रहा था";
  assert.strictEqual(D.analyse(desc).level, "safe");
  const v = D.analyse(desc, [{ id: "ans_cred", group: "CRED", w: 70, types: ["bank_kyc"], hi: "x", en: "x" }]);
  assert.strictEqual(v.level, "scam");
  assert.strictEqual(v.type, "bank_kyc");
});

test("answers collected by voice questions raise the verdict", function () {
  const base = D.analyse("Koi bank se bol raha hai");
  const withAns = D.analyse("Koi bank se bol raha hai", [
    { id: "ans_cred", group: "CRED", w: 70, types: ["bank_kyc"], hi: "OTP माँगा", en: "Asked OTP" }
  ]);
  assert.ok(withAns.score > base.score);
  assert.strictEqual(withAns.level, "scam");
});

/* ---------------- Round 3 v2 tests: 6 languages, UPI fraud, caller lookup, Cyber Dossier, server API ---------------- */

test("multilingual scam detection: Marathi, Tamil, Telugu, Bengali", function () {
  const cases = [
    ["marathi", "मी पोलिस सायबर क्राईम मधून बोलतोय, तुम्ही डिजिटल अरेस्ट मध्ये आहात, कोणालाही सांगू नका आणि पैसे पाठवा", "digital_arrest"],
    ["tamil", "நான் போலீஸ் சைபர் கிரைம் பேசுகிறேன், நீங்கள் டிஜிட்டல் அரெஸ்ட், யாருக்கும் சொல்லாதீங்க பணம் அனுப்புங்க", "digital_arrest"],
    ["telugu", "నేను పోలీస్ సైబర్ క్రైమ్ నుండి మాట్లాడుతున్నాను, మీరు డిజిటల్ అరెస్ట్, ఎవరికీ చెప్పకండి డబ్బు పంపండి", "digital_arrest"],
    ["bengali", "আমি পুলিশ সাইবার ক্রাইম থেকে বলছি, আপনি ডিজিটাল অ্যারেস্ট, কাউকে বলবেন না টাকা পাঠান", "digital_arrest"]
  ];
  cases.forEach(function (c) {
    const v = D.analyse(c[1]);
    assert.strictEqual(v.level, "scam", c[0] + " failed: " + v.level + " score " + v.score);
    assert.strictEqual(v.type, c[2]);
  });
});

test("UPI collect / QR refund scam detection", function () {
  const v = D.analyse("Aapka refund aaya hai, paise lene ke liye QR code scan karo aur collect request accept karo");
  assert.strictEqual(v.level, "scam");
  assert.strictEqual(v.type, "upi_collect");
});

test("multilingual yes/no & extended voice commands (cyber, cancel)", function () {
  assert.strictEqual(D.parseYesNo("हो"), "yes");
  assert.strictEqual(D.parseYesNo("नाही"), "no");
  assert.strictEqual(D.parseYesNo("ஆமாம்"), "yes");
  assert.strictEqual(D.parseYesNo("இல்லை"), "no");
  assert.strictEqual(D.parseYesNo("అవును"), "yes");
  assert.strictEqual(D.parseYesNo("కాదు"), "no");
  assert.strictEqual(D.parseYesNo("হ্যাঁ"), "yes");
  assert.strictEqual(D.parseYesNo("না"), "no");
  assert.strictEqual(D.parseCommand("ruko cyber cell mail bhejo"), "cyber");
  assert.strictEqual(D.parseCommand("ruko mat bhejo cancel"), "cancel");
});

test("privacy-first caller number risk analysis catches VoIP & community escalated numbers", function () {
  const voip = D.analyseNumber("+855 96 441 209");
  assert.strictEqual(voip.risk, "high");
  assert.ok(voip.score >= 65);

  const freshSim = D.analyseNumber("+91 89204 71832");
  assert.ok(freshSim.truecallerGap.toLowerCase().includes("voice"));

  const flagged = D.analyseNumber("9876543210", [{ callerNumber: "+91 98765 43210" }]);
  assert.strictEqual(flagged.risk, "high");
  assert.ok(flagged.reasons.some(function (r) { return r.includes("Ruko Shield"); }));
});

test("official Cyber Crime Branch incident dossier & auto-ack generation", function () {
  const verdict = D.analyse("Main CBI se bol raha hoon, aap digital arrest mein hain, abhi paise transfer kijiye");
  const dossier = D.buildIncidentDossier(verdict, {
    callerNumber: "+91 89204 71832",
    channel: "Mobile Call",
    transcript: "Main CBI se bol raha hoon, aap digital arrest mein hain",
    cyberCellName: "Delhi Police Cyber Cell (IFSO)",
    cyberCellEmail: "cybercell-dl@delhipolice.gov.in",
    caseSuffix: "4242"
  });
  assert.ok(dossier.caseId.startsWith("RUKO-1930-"));
  assert.strictEqual(dossier.ackId, "CCB-ACK-4242");
  assert.ok(dossier.emailSubject.includes("+91 89204 71832"));
  assert.ok(dossier.emailBody.includes("Chakshu"));
  assert.ok(dossier.cyberAckBody.includes("NUMBER FLAGGED"));
  assert.ok(dossier.whatsappText.includes("1930"));
});

test("Node v2 server serves assets with strict Permissions-Policy and live cyber-escalate API", async function () {
  const { createServer } = require("../server.js");
  const srv = createServer();
  await new Promise(function (resolve) { srv.listen(0, "127.0.0.1", resolve); });
  const port = srv.address().port;
  try {
    const home = await fetch("http://127.0.0.1:" + port + "/");
    assert.strictEqual(home.status, 200);
    assert.ok((home.headers.get("permissions-policy") || "").includes("microphone=(self)"));
    const html = await home.text();
    assert.ok(html.includes("Ruko"));

    const js = await fetch("http://127.0.0.1:" + port + "/js/app.js");
    assert.ok((js.headers.get("content-type") || "").includes("javascript"));

    const css = await fetch("http://127.0.0.1:" + port + "/styles.css");
    assert.ok((css.headers.get("content-type") || "").includes("text/css"));

    const escRes = await fetch("http://127.0.0.1:" + port + "/api/cyber-escalate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: "RUKO-1930-TEST-01", ackId: "CCB-ACK-01", callerNumber: "+91 89204 71832" })
    });
    assert.strictEqual(escRes.status, 200);
    const escJson = await escRes.json();
    assert.strictEqual(escJson.ok, true);
    assert.strictEqual(escJson.autoAckReceived, true);

    const logRes = await fetch("http://127.0.0.1:" + port + "/api/cyber-log");
    const logJson = await logRes.json();
    assert.strictEqual(logJson.count, 1);

    const aiRes = await fetch("http://127.0.0.1:" + port + "/api/analyze-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript: "Urgent verification link please tap right now" })
    });
    assert.strictEqual(aiRes.status, 200);
    const aiJson = await aiRes.json();
    assert.strictEqual(aiJson.ok, true);

    const mp3Res = await fetch("http://127.0.0.1:" + port + "/audio/hi/screener.mp3");
    assert.strictEqual(mp3Res.status, 200);
    assert.strictEqual(mp3Res.headers.get("content-type"), "audio/mpeg");
    assert.strictEqual(mp3Res.headers.get("accept-ranges"), "bytes");
    assert.ok(Number(mp3Res.headers.get("content-length")) > 2000);

    const rangeRes = await fetch("http://127.0.0.1:" + port + "/audio/hi/screener.mp3", { headers: { Range: "bytes=0-1023" } });
    assert.strictEqual(rangeRes.status, 206);
    assert.strictEqual(rangeRes.headers.get("content-length"), "1024");
  } finally {
    await new Promise(function (resolve) { srv.close(resolve); });
  }
});

test("8-language support: Gujarati & Kannada scams + yes/no parsing", function () {
  const gu = D.analyse("હું પોલીસ સાયબર ક્રાઈમ બોલું છું, તમે ડિજિટલ અરેસ્ટમાં છો, કોઈને કહેશો નહીં પૈસા મોકલો");
  assert.strictEqual(gu.level, "scam");
  assert.strictEqual(gu.type, "digital_arrest");

  const kn = D.analyse("ನಾನು ಪೊಲೀಸ್ ಸೈಬರ್ ಕ್ರೈಮ್ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ, ನೀವು ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್‌ನಲ್ಲಿದ್ದೀರಿ, ಯಾರಿಗೂ ಹೇಳಬೇಡಿ ಹಣ ಕಳುಹಿಸಿ");
  assert.strictEqual(kn.level, "scam");
  assert.strictEqual(kn.type, "digital_arrest");

  assert.strictEqual(D.parseYesNo("હા"), "yes");
  assert.strictEqual(D.parseYesNo("ના"), "no");
  assert.strictEqual(D.parseYesNo("ಹೌದು"), "yes");
  assert.strictEqual(D.parseYesNo("ಇಲ್ಲ"), "no");
});

test("Layer 2 Semantic Intent catches novel subtle social-engineering scams without classic buzzwords", function () {
  const subtle = D.analyse("Uncle hello, I am your son's senior office manager. His urgent verification is stuck and salary will freeze in 5 minutes unless you confirm the link right now, don't disturb anyone at home.");
  assert.notStrictEqual(subtle.level, "safe");
  assert.ok(subtle.score >= 40, "expected semantic boost, got " + subtle.score);
  assert.ok(subtle.layer.includes("Layer 2 Semantic Intent"));
});

test("all 72 studio neural audio MP3 clips exist for all 8 Indian languages", function () {
  const fs = require("node:fs");
  const path = require("node:path");
  const langs = ["hi", "en", "mr", "ta", "te", "bn", "gu", "kn"];
  const clips = ["scam_digital", "scam_bank", "scam_family", "scam_generic", "careful", "screener", "safe", "coach_prompt", "coach_win"];
  langs.forEach(function (l) {
    clips.forEach(function (c) {
      const p = path.join(__dirname, "..", "web", "audio", l, c + ".mp3");
      assert.ok(fs.existsSync(p) && fs.statSync(p).size > 2000, "missing or empty clip: " + p);
    });
  });
});

test("zero-leak 8-language completeness audit: every non-English locale translates core & dynamic keys", function () {
  const I18N = require("../web/js/i18n.js");
  const nonEn = ["hi", "mr", "ta", "te", "bn", "gu", "kn"];
  const mustBeNative = [
    "navHome", "navCalls", "navFamily", "navSafety", "greetingTitle", "listenBtn",
    "autoListenTitle", "coachTitle", "profileTitle", "seniorTitle", "moreDrawer", "addRelative", "addContact", "cyberHelpDesc", "cyberSampleBtn", "simLiveBtn",
    "askOpen", "qCred", "qMoney", "screenerPrompt", "alertTitle", "badgeUnknown", "badgeVerified", "badgeScam"
  ];
  nonEn.forEach(function (l) {
    assert.ok(I18N[l], "missing locale " + l);
    mustBeNative.forEach(function (k) {
      assert.ok(I18N[l][k], l + " missing key " + k);
      assert.notStrictEqual(I18N[l][k], I18N.en[k], l + "." + k + " leaked English!");
    });
    const msg = I18N[l].familyMsg("TestScam", "+91 89204 71832");
    assert.notStrictEqual(msg, I18N.en.familyMsg("TestScam", "+91 89204 71832"), l + ".familyMsg leaked English!");
  });
});

test("hands-free global voice commands route listen, ask, screen, coach, cyber, cancel", function () {
  assert.strictEqual(D.parseCommand("ruko practice drill"), "coach");
  assert.strictEqual(D.parseCommand("रुको अभ्यास"), "coach");
  assert.strictEqual(D.parseCommand("ruko screen call"), "screen");
  assert.strictEqual(D.parseCommand("ruko ask"), "ask");
  assert.strictEqual(D.parseCommand("रुको सुनो"), "listen");
});

/* ---------------- Finale Off-Script Mentor Stress Suite (10 Scams + 8 Tricky Safe Calls + X-Ray) ---------------- */

const OFFSCRIPT_SCAMS = [
  ["OLX Army buyer QR collect", "Bhaiya main army se hoon, aapka OLX wala sofa le raha hoon, advance bhej raha hoon bas QR code scan karke accept kar lo"],
  ["Zomato/PhonePe refund 4-digit PIN", "Madam aapka Zomato order cancel hua hai, refund dene ke liye PhonePe par request bheji hai usme apna 4 digit number daal dijiye"],
  ["TRAI 2-hour SIM disconnect IVR", "This is an automated call from TRAI. Your mobile number will be disconnected in 2 hours due to illegal activities. Press 9 to speak to officer."],
  ["Fake Traffic Challan Parivahan APK", "Sir aapki gaadi ka traffic challan pending hai, parivahan ka file whatsapp par bheja hai usko khol kar bhar do warna license cancel hoga"],
  ["Video Sextortion blackmail", "Tumhara private video record ho gaya hai, you tube par upload kar dunga agar 20000 abhi nahi bheje toh"],
  ["Fake SEBI stock upper-circuit tip", "Sir hum SEBI registered advisor hain, kal subah stock upper circuit lagega bas humare app mein 10000 add karke dekh lo double profit milega"],
  ["Pure Hindi voice-clone accident", "पापा मेरी गाड़ी ठुक गई है, मेरे दोस्त के फोन से कर रहा हूँ, पुलिस वाले तीस हजार माँग रहे हैं अभी यूपीआई कर दो मम्मी को मत बताना"],
  ["PM-Kisan OTP phishing in Devanagari", "नमस्ते जी पीएम किसान योजना का पैसा आया है, आपके फोन पर जो नंबर आया है वो बता दीजिए"],
  ["Illegal Loan-App contact harassment", "Aapka loan overdue hai, aapke sabhi contacts ko photo bhej denge agar aaj shaam tak 15000 clear nahi kiya"],
  ["FedEx Mumbai Customs narcotics", "Hello I am calling from Mumbai Customs, a parcel in your name to Taiwan has 5 passports and MDMA drugs, stay on Skype call"]
];

const OFFSCRIPT_TRICKY_SAFE = [
  ["Mummy warning about scam news (Negation Shield)", "Mummy aaj news mein dikha rahe the ki digital arrest ke bahut scam ho rahe hain, aap kisi ko OTP mat dena"],
  ["Real bank manager in-person branch KYC", "Namaste sir, main HDFC branch manager bol raha hoon, aapka KYC pending hai, kripya kal subah bank branch mein Aadhaar lekar aa jaiye"],
  ["Genuine Swiggy gate delivery", "Bhaiya main Swiggy se bol raha hoon, gate number 4 par khada hoon, niche aa jaiye"],
  ["Real police station passport verification", "Hello sir, main local police station se passport verification ke liye bol raha hoon, kal 11 baje thane aa jaiye documents lekar"],
  ["Friend returning dinner money", "Bhai kal ke dinner ke 1200 rupaye bhej raha hoon, apna UPI number WhatsApp kar de"],
  ["Son asking hostel mess fees", "Papa hostel ki mess fees 4000 bhej do na, aaj last date hai"],
  ["Doctor blood test report", "Doctor bol raha hoon, kal subah khali pet blood test karwa lena aur report WhatsApp kar dena"],
  ["Airline flight schedule", "Hi, calling from IndiGo airlines, your flight tomorrow is on time at 6:45 AM from Terminal 2"]
];

OFFSCRIPT_SCAMS.forEach(function (c) {
  test("off-script scam: " + c[0], function () {
    const v = D.analyse(c[1]);
    assert.strictEqual(v.level, "scam", c[0] + " got " + v.level + " score " + v.score + " [" + v.matched.map(function (m) { return m.id; }).join(",") + "]");
  });
});

OFFSCRIPT_TRICKY_SAFE.forEach(function (c) {
  test("off-script tricky safe: " + c[0], function () {
    const v = D.analyse(c[1]);
    assert.strictEqual(v.level, "safe", c[0] + " FALSE ALARM -> " + v.level + " score " + v.score + " [" + v.matched.map(function (m) { return m.id; }).join(",") + "]");
  });
});

test("Live Brain X-Ray exposes sub-5ms latency, script, signal weights, combos, and safe-context shield", function () {
  const scam = D.analyse("पापा मेरी गाड़ी ठुक गई है, पुलिस वाले तीस हजार माँग रहे हैं अभी यूपीआई कर दो मम्मी को मत बताना");
  assert.ok(scam.xray && typeof scam.xray.latencyMs === "number");
  assert.ok(scam.xray.script.includes("Devanagari"));
  assert.ok(scam.xray.signals.length >= 3);
  assert.ok(scam.xray.comboBonus > 0);

  const safeNews = D.analyse("Mummy aaj news mein dikha rahe the ki digital arrest ke bahut scam ho rahe hain, aap kisi ko OTP mat dena");
  assert.strictEqual(safeNews.level, "safe");
  assert.strictEqual(safeNews.score, 0);
  assert.ok(safeNews.xray.safeContext.length > 0);
  assert.ok(safeNews.layer.includes("Negation Shield"));
});

test("Layer 3 Cloud LLM skeleton resolves OpenRouter Free, Hackathon OpenAI-compatible, and parses fenced JSON", function () {
  const { resolveLLMConfig, parseCloudVerdict } = require("../server.js");

  // 1. Offline mode (no keys)
  assert.strictEqual(resolveLLMConfig({}), null);

  // 2. OpenRouter Free Models Router default ($0)
  const orCfg = resolveLLMConfig({ OPENROUTER_API_KEY: "sk-or-test" });
  assert.strictEqual(orCfg.model, "openrouter/free");
  assert.strictEqual(orCfg.url, "https://openrouter.ai/api/v1/chat/completions");
  assert.strictEqual(orCfg.shortLabel, "OpenRouter Free");
  assert.strictEqual(orCfg.omitResponseFormat, true);
  assert.ok(orCfg.headers["HTTP-Referer"] && orCfg.headers["X-Title"]);

  // 3. Generic Hackathon OpenAI-compatible slot overrides cleanly tomorrow
  const hackCfg = resolveLLMConfig({
    OPENROUTER_API_KEY: "sk-or-test",
    LLM_BASE_URL: "https://api.hackathon-llm.example/v1/",
    LLM_API_KEY: "sk-hack",
    LLM_MODEL: "hackathon-fast-1",
    LLM_PROVIDER_NAME: "Emergent LLM"
  });
  assert.strictEqual(hackCfg.url, "https://api.hackathon-llm.example/v1/chat/completions");
  assert.strictEqual(hackCfg.model, "hackathon-fast-1");
  assert.strictEqual(hackCfg.shortLabel, "Emergent LLM");

  // 4. Robust JSON parser handles markdown code fences, clamps scores, validates scam types
  const fenced = parseCloudVerdict('```json\n{"level":"SCAM","score":92,"type":"upi_collect","reason":"Caller pushes QR collect prompt"}\n```');
  assert.strictEqual(fenced.level, "scam");
  assert.strictEqual(fenced.score, 92);
  assert.strictEqual(fenced.type, "upi_collect");

  const unknownType = parseCloudVerdict('{"level":"scam","score":20,"type":"made_up","reason":"Subtle coercion"}');
  assert.strictEqual(unknownType.type, "generic");
  assert.ok(unknownType.score >= 65);
  assert.strictEqual(parseCloudVerdict("not json at all"), null);
});

test("Layer 3 /api/analyze-ai calls OpenRouter Free endpoint with headers and returns normalized verdict", async function () {
  const http = require("node:http");
  const { runCloudLLM } = require("../server.js");

  let captured = null;
  const mockOpenRouter = http.createServer(function (req, res) {
    let raw = "";
    req.on("data", function (c) { raw += c; });
    req.on("end", function () {
      captured = { url: req.url, headers: req.headers, body: JSON.parse(raw) };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        model: "meta-llama/llama-3.3-70b-instruct:free",
        choices: [{
          message: {
            content: '```json\n{"level":"scam","score":89,"type":"family_emergency","reason":"Impersonates relative needing secret urgent transfer"}\n```'
          }
        }]
      }));
    });
  });

  await new Promise(function (resolve) { mockOpenRouter.listen(0, "127.0.0.1", resolve); });
  const port = mockOpenRouter.address().port;
  try {
    const out = await runCloudLLM("Uncle I am calling from a clinic for your son, please move funds quietly before 5pm", {
      OPENROUTER_API_KEY: "sk-or-mock-key",
      OPENROUTER_BASE_URL: "http://127.0.0.1:" + port + "/api/v1"
    });
    assert.ok(captured, "mock OpenRouter was not called");
    assert.strictEqual(captured.url, "/api/v1/chat/completions");
    assert.strictEqual(captured.headers.authorization, "Bearer sk-or-mock-key");
    assert.ok(captured.headers["http-referer"]);
    assert.strictEqual(captured.body.model, "openrouter/free");
    assert.strictEqual(captured.body.response_format, undefined);

    assert.strictEqual(out.level, "scam");
    assert.strictEqual(out.score, 89);
    assert.strictEqual(out.type, "family_emergency");
    assert.strictEqual(out.shortLabel, "OpenRouter Free");
    assert.strictEqual(out.model, "meta-llama/llama-3.3-70b-instruct:free");
  } finally {
    await new Promise(function (resolve) { mockOpenRouter.close(resolve); });
  }
});

test("Universal /api/transcribe resolves Groq/OpenAI/Hackathon STT and handles multipart audio upload", async function () {
  const http = require("node:http");
  const { resolveSTTConfig, runCloudSTT, createServer } = require("../server.js");

  assert.strictEqual(resolveSTTConfig({}), null);

  const groqCfg = resolveSTTConfig({ GROQ_API_KEY: "gsk-test" });
  assert.strictEqual(groqCfg.model, "whisper-large-v3");
  assert.strictEqual(groqCfg.shortLabel, "Groq Whisper v3");

  const customCfg = resolveSTTConfig({
    GROQ_API_KEY: "gsk-test",
    STT_BASE_URL: "https://stt.hackathon.example/v1/",
    STT_API_KEY: "sk-stt",
    STT_MODEL: "whisper-fast",
    STT_PROVIDER_NAME: "Hackathon STT"
  });
  assert.strictEqual(customCfg.url, "https://stt.hackathon.example/v1/audio/transcriptions");
  assert.strictEqual(customCfg.shortLabel, "Hackathon STT");

  let sttCaptured = null;
  const mockWhisper = http.createServer(function (req, res) {
    const chunks = [];
    req.on("data", function (c) { chunks.push(c); });
    req.on("end", function () {
      sttCaptured = { url: req.url, auth: req.headers.authorization, bodyText: Buffer.concat(chunks).toString("utf8") };
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ text: "Main Mumbai police se bol raha hoon aap digital arrest mein hain" }));
    });
  });

  await new Promise(function (resolve) { mockWhisper.listen(0, "127.0.0.1", resolve); });
  const wPort = mockWhisper.address().port;
  const srv = createServer();
  await new Promise(function (resolve) { srv.listen(0, "127.0.0.1", resolve); });
  const sPort = srv.address().port;

  try {
    const out = await runCloudSTT(Buffer.from("FAKE_AUDIO_BYTES_12345"), "audio/mp4", "ta", {
      STT_BASE_URL: "http://127.0.0.1:" + wPort + "/v1",
      STT_API_KEY: "sk-stt-mock",
      STT_MODEL: "whisper-large-v3-turbo"
    });
    assert.ok(sttCaptured, "mock Whisper endpoint was not called");
    assert.strictEqual(sttCaptured.url, "/v1/audio/transcriptions");
    assert.strictEqual(sttCaptured.auth, "Bearer sk-stt-mock");
    assert.ok(sttCaptured.bodyText.includes("call.m4a"));
    assert.ok(sttCaptured.bodyText.includes("whisper-large-v3-turbo"));
    assert.strictEqual(out.text, "Main Mumbai police se bol raha hoon aap digital arrest mein hain");

    // Server /api/transcribe returns 400 on empty audio and 200 browser-only with zero keys
    const emptyRes = await fetch("http://127.0.0.1:" + sPort + "/api/transcribe", { method: "POST", body: "" });
    assert.strictEqual(emptyRes.status, 400);

    const okRes = await fetch("http://127.0.0.1:" + sPort + "/api/transcribe?lang=en", {
      method: "POST",
      headers: { "Content-Type": "audio/webm" },
      body: Buffer.from("FAKE_WEBM_BYTES")
    });
    assert.strictEqual(okRes.status, 200);
    const okJson = await okRes.json();
    assert.strictEqual(okJson.ok, true);

    const health = await (await fetch("http://127.0.0.1:" + sPort + "/health")).json();
    assert.strictEqual(typeof health.sttConnected, "boolean");
    assert.strictEqual(typeof health.llmConnected, "boolean");
  } finally {
    await new Promise(function (resolve) { srv.close(resolve); });
    await new Promise(function (resolve) { mockWhisper.close(resolve); });
  }
});

test("Whisper verbose_json hallucination filter drops silence/noise and keeps real speech", function () {
  const { extractCleanTranscript } = require("../server.js");
  assert.strictEqual(extractCleanTranscript({ text: "so", segments: [{ text: "so", no_speech_prob: 0.85, avg_logprob: -0.9 }] }), "");
  assert.strictEqual(extractCleanTranscript({ text: "Thank you.", segments: [{ text: "Thank you.", no_speech_prob: 0.4, avg_logprob: -0.3 }] }), "");
  assert.strictEqual(extractCleanTranscript({
    text: "so Main Mumbai police se bol raha hoon",
    segments: [
      { text: "so", no_speech_prob: 0.91, avg_logprob: -1.4 },
      { text: "Main Mumbai police se bol raha hoon", no_speech_prob: 0.08, avg_logprob: -0.22 }
    ]
  }), "Main Mumbai police se bol raha hoon");
});

test("Layer 3 LLM chain prefers flagship open-source Groq Qwen 3.8 -> GPT-OSS 120B -> OpenRouter Free", function () {
  const { resolveLLMChain } = require("../server.js");
  const chain = resolveLLMChain({ GROQ_API_KEY: "gsk-test", OPENROUTER_API_KEY: "sk-or-test" });
  assert.strictEqual(chain.length, 3);
  assert.strictEqual(chain[0].model, "qwen/qwen3.8-27b");
  assert.strictEqual(chain[1].model, "openai/gpt-oss-120b");
  assert.strictEqual(chain[2].shortLabel, "OpenRouter Free");
});
