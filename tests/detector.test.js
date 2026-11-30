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
