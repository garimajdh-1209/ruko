/*
 * Ruko v2 Scam & Call Intelligence Engine.
 * Pure function: multilingual call speech (Hindi, English, Hinglish, Marathi, Tamil, Telugu, Bengali) -> verdict.
 * Plus privacy-first caller number risk analysis & official Cyber Crime Branch incident dossier builder.
 * Runs 100% on-device. Zero accounts. Zero keys.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RukoDetector = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VERBS_GIVE =
    "(?:bata|bol|share|send|bhej|bhez|de\\s?do|dijiye|dijie|batao|bataiye|batana|dena|dalo|daal|enter|sanga|saanga|sollunga|cheppandi|bolun|pathava|anuppunga|janavo|moklo|heli|kaluhisi|बता|बोल|भेज|दे|दीजिए|दीजिये|शेयर|डाल|बताइए|बताओ|बताना|देना|सांगा|पाठवा|சொல்லுங்க|அனுப்புங்க|చెప్పండి|పంపండి|বলুন|পাঠান|જણાવો|મોકલો|ಹೇಳಿ|ಕಳುಹಿಸಿ)";

  // group: AUTH_GOV, AUTH_BANK, AUTH_COURIER, THREAT, URGENT, SECRET, CRED, REMOTE, MONEY, BAIT, FAMILY, HARD
  const SIGNALS = [
    // ---- Authority: government / police
    {
      id: "police", group: "AUTH_GOV", w: 14, types: ["digital_arrest"],
      hi: "पुलिस / जाँच एजेंसी का नाम", en: "Police / agency impersonation",
      mr: "पोलिस / तपास यंत्रणेचे नाव", ta: "போலீஸ் / புலனாய்வு நிறுவனம்", te: "పోలీసు / దర్యాప్తు సంస్థ పేరు", bn: "পুলিশ / তদন্ত সংস্থার নাম", gu: "પોલીસ / તપાસ એજન્સીનું નામ", kn: "ಪೊಲೀಸ್ / ತನಿಖಾ ಸಂಸ್ಥೆಯ ಹೆಸರು",
      pats: [
        "police", "पुलिस", "पोलिस", "पोलीस", "போலீஸ்", "పోలీస్", "పోలీసు", "পুলিশ", "પોલીસ", "ಪೊಲೀಸ್",
        "cbi", "सीबीआई", "सी बी आई", "சிபிஐ", "సిబిఐ", "সিবিআই", "સીબીઆઈ", "ಸಿಬಿಐ",
        "crime branch", "क्राइम ब्रांच", "क्राईम ब्रांच", "cyber crime", "cybercrime", "साइबर क्राइम", "सायबर क्राईम", "साइबर सेल", "சைபர் கிரைம்", "సైబర్ క్రైమ్", "সাইবার ক্রাইম", "સાયબર ક્રાઈમ", "ಸೈಬರ್ ಕ್ರೈಮ್",
        "narcotics", "नारकोटिक्स", "enforcement directorate", "ईडी", "supreme court", "सुप्रीम कोर्ट",
        "income tax", "इनकम टैक्स", "inspector", "इंस्पेक्टर", "इंस्पेक्टर", "ઇન્સ્પેક્ટર", "ಇನ್ಸ್‌ಪೆಕ್ಟರ್", "officer", "ऑफिसर", "अधिकारी",
        "trai", "ट्राई", "mumbai police", "मुंबई पुलिस", "high court", "हाई कोर्ट", "delhi police", "दिल्ली पुलिस"
      ]
    },
    // ---- Authority: bank / KYC
    {
      id: "bank", group: "AUTH_BANK", w: 10, types: ["bank_kyc"],
      hi: "बैंक / KYC का नाम", en: "Bank / KYC mention",
      mr: "बँक / KYC चा उल्लेख", ta: "வங்கி / KYC குறிப்பு", te: "బ్యాంక్ / KYC ప్రస్తావన", bn: "ব্যাংক / KYC উল্লেখ", gu: "બેંક / KYC નો ઉલ્લેખ", kn: "ಬ್ಯಾಂಕ್ / KYC ಉಲ್ಲೇಖ",
      pats: [
        "bank", "बैंक", "बँक", "வங்கி", "బ్యాంక్", "బ్యాంకు", "ব্যাংক", "ব্যাঙ্ক", "બેંક", "ಬ್ಯಾಂಕ್",
        "kyc", "केवाईसी", "केवायसी", "கேஒய்சி", "కెవైసి", "কেওয়াইসি", "કેવાયસી", "ಕೆವೈಸಿ",
        "rbi", "आरबीआई", "customer care", "कस्टमर केयर", "sbi", "एसबीआई", "એસબીઆઈ", "ಎಸ್‌ಬಿಐ", "hdfc", "icici", "axis bank",
        "paytm", "पेटीएम", "phonepe", "फोनपे", "gpay", "google pay", "credit card", "क्रेडिट कार्ड",
        "debit card", "डेबिट कार्ड", "atm card", "एटीएम कार्ड"
      ]
    },
    // ---- Authority: courier / customs
    {
      id: "courier", group: "AUTH_COURIER", w: 14, types: ["courier_parcel"],
      hi: "कूरियर / कस्टम का नाम", en: "Courier / customs mention",
      mr: "कुरिअर / कस्टमचा उल्लेख", ta: "கூரியர் / சுங்கத்துறை", te: "కొరియర్ / కస్టమ్స్ పేరు", bn: "কুরিয়ার / কাস্টমস উল্লেখ", gu: "કુરિયર / કસ્ટમ્સનો ઉલ્લેખ", kn: "ಕೊರಿಯರ್ / ಕಸ್ಟಮ್ಸ್ ಹೆಸರು",
      pats: [
        "courier", "कूरियर", "कुरिअर", "கூரியர்", "కొరియర్", "কুরিয়ার", "કુરિયર", "ಕೊರಿಯರ್",
        "parcel", "पार्सल", "பார்சல்", "పార్శిల్", "পার্সেল", "પાર્સલ", "ಪಾರ್ಸೆಲ್",
        "fedex", "फेडेक्स", "फेडएक्स", "ફેડેક્સ", "ಫೆಡೆಕ್ಸ್", "dhl", "customs", "कस्टम", "કસ્ટમ્સ", "ಕಸ್ಟಮ್ಸ್", "consignment", "कंसाइनमेंट", "package", "पैकेज", "blue dart"
      ]
    },
    // ---- Threat
    {
      id: "arrest", group: "THREAT", w: 26, types: ["digital_arrest", "courier_parcel"],
      hi: "गिरफ्तारी / कार्रवाई की धमकी", en: "Arrest / legal threat",
      mr: "अटक / कायदेशीर कारवाईची धमकी", ta: "கைது / சட்ட நடவடிக்கை மிரட்டல்", te: "అరెస్ట్ / చట్టపరమైన బెదిరింపు", bn: "গ্রেপ্তার / আইনি হুমকি", gu: "ધરપકડ / કાનૂની કાર્યવાહીની ધમકી", kn: "ಬಂಧನ / ಕಾನೂನು ಕ್ರಮದ ಬೆದರಿಕೆ",
      pats: [
        "arrest", "अरेस्ट", "giraftar", "गिरफ्तार", "अटक", "கைது", "అరెస్ట్", "গ্রেপ্তার", "গ্রেফতার", "ધરપકડ", "ಬಂಧನ",
        "warrant", "वारंट", "वॉरंट", "வாரண்ட்", "వారెంట్", "ওয়ারেন্ট", "વોરંટ", "ವಾರೆಂಟ್",
        "fir", "एफआईआर", "एफ आई आर", "এফআইআর", "એફઆઈઆર", "jail", "जेल", "तुरुंग", "சிறை", "జైలు", "জেল",
        "money laundering", "मनी लॉन्ड्रिंग", "मनी लॉन्डरिंग", "legal action", "कानूनी कार्रवाई", "कानूनी कार्यवाही", "कायदेशीर कारवाई",
        "case darj", "केस दर्ज", "गुन्हा दाखल", "mukadma", "मुकदमा", "सम्मन", "summon", "court case", "कोर्ट केस", "ಕೇಸ್"
      ]
    },
    {
      id: "drugs", group: "THREAT", w: 22, types: ["courier_parcel", "digital_arrest"],
      hi: "ड्रग्स / गैरकानूनी सामान का आरोप", en: "Drugs / illegal goods claim",
      mr: "ड्रग्ज / बेकायदेशीर सामानाचा आरोप", ta: "போதைப்பொருள் / சட்டவிரோத பார்சல்", te: "డ్రగ్స్ / అక్రమ పార్శిల్ ఆరోపణ", bn: "মাদক / অবৈধ পার্সেলের অভিযোগ", gu: "ડ્રગ્સ / ગેરકાયદેસર પાર્સલનો આરોપ", kn: "ಡ್ರಗ್ಸ್ / ಅಕ್ರಮ ಪಾರ್ಸೆಲ್ ಆರೋಪ",
      pats: [
        "pakda gaya", "पकड़ा गया", "drugs", "ड्रग्स", "ड्रग", "ड्रग्ज", "போதைப்பொருள்", "డ్రగ్స్", "মাদক", "ડ્રગ્સ", "ಡ್ರಗ್ಸ್",
        "mdma", "fake passport", "नकली पासपोर्ट", "illegal", "गैरकानूनी", "अवैध", "बेकायदेशीर",
        "aadhaar misuse", "आधार का गलत इस्तेमाल"
      ]
    },
    {
      id: "block", group: "THREAT", w: 20, types: ["bank_kyc", "utility_cut"],
      hi: "खाता / सिम / कनेक्शन बंद होने की धमकी", en: "Account / SIM / connection block threat",
      mr: "खाते / सिम / कनेक्शन बंद करण्याची धमकी", ta: "வங்கிக் கணக்கு / சிம் முடக்க மிரட்டல்", te: "ఖాతా / సిమ్ బ్లాక్ చేస్తామని బెదిరింపు", bn: "অ্যাকাউন্ট / সিম বন্ধের হুমকি", gu: "ખાતું / સિમ બંધ કરવાની ધમકી", kn: "ಖಾತೆ / ಸಿಮ್ ಬ್ಲಾಕ್ ಬೆದರಿಕೆ",
      pats: [
        "sim band", "सिम बंद", "sim block", "सिम ब्लॉक", "account block", "अकाउंट ब्लॉक", "खाता बंद", "खाता ब्लॉक", "खाते बंद", "ખાતું બંધ", "ಖಾತೆ ಬ್ಲಾಕ್",
        "freeze", "फ्रीज", "blocked", "ब्लॉक हो", "band ho jayega", "बंद हो जाएगा", "बंद हो जाएगी", "बंद होईल",
        "disconnect", "कनेक्शन कट", "कनेक्शन बंद", "connection kat", "connection cut", "kat jayega", "कट जाएगा", "कट जाएगी",
        "बिजली कट", "bijli kat", "suspend", "सस्पेंड", "முடக்கப்படும்", "బ్లాక్ అవుతుంది", "বন্ধ হয়ে যাবে"
      ]
    },
    // ---- Urgency
    {
      id: "urgent", group: "URGENT", w: 10, types: [],
      hi: "जल्दबाज़ी का दबाव", en: "Urgency pressure",
      mr: "घाईचा दबाव", ta: "அவசர அழுத்தம்", te: "తొందరపాటు ఒత్తిడి", bn: "তাড়াহুড়োর চাপ", gu: "તાત્કાલિક દબાણ", kn: "ತುರ್ತು ಒತ್ತಡ",
      pats: [
        "abhi", "अभी", "आत्ताच", "लगेच", "turant", "तुरंत", "immediately", "right now", "aaj hi", "आज ही",
        "वरना", "warna", "jaldi", "जल्दी", "last warning", "आखिरी चेतावनी", "next 30 minutes", "30 मिनट",
        "2 ghante", "दो घंटे", "within 24 hours", "24 घंटे", "आखिरी मौका", "last chance",
        "உடனடியாக", "వెంటనే", "এখনই", "জরুরি", "તરત જ", "હમણાં જ", "ತಕ್ಷಣ"
      ]
    },
    // ---- Secrecy / isolation
    {
      id: "secret", group: "SECRET", w: 28, types: ["digital_arrest", "family_emergency"],
      hi: "\u201Cकिसी को मत बताना\u201D / कॉल मत काटना", en: "\u201CDon't tell anyone\u201D / isolation",
      mr: "\u201Cकोणालाही सांगू नका\u201D / कॉल कट करू नका", ta: "\u201Cயாருக்கும் சொல்லாதீங்க\u201D / அழைப்பை துண்டிக்காதீர்கள்", te: "\u201Cఎవరికీ చెప్పకండి\u201D / కాల్ కట్ చేయకండి", bn: "\u201Cকাউকে বলবেন না\u201D / কল কাটবেন না", gu: "\u201Cકોઈને કહેશો નહીં\u201D / કોલ કાપશો નહીં", kn: "\u201Cಯಾರಿಗೂ ಹೇಳಬೇಡಿ\u201D / ಕರೆ ಕಡಿತಗೊಳಿಸಬೇಡಿ",
      pats: [
        "kisi ko mat bata", "किसी को मत बता", "किसी को न बता", "किसी को नहीं बता", "kisi ko na bata",
        "कोणालाही सांगू नका", "konala sangu naka",
        "யாருக்கும் சொல்லாதீங்க", "yaarukkum sollathinga",
        "ఎవరికీ చెప్పకండి", "evariki cheppakandi",
        "কাউকে বলবেন না", "kauke bolben na", "কাউকে বলো না",
        "કોઈને કહેશો નહીં", "koine kahesho nahi",
        "ಯಾರಿಗೂ ಹೇಳಬೇಡಿ", "yaarigu helabedi",
        "don't tell anyone", "do not tell anyone", "dont tell anyone", "don't disturb anyone", "don't tell mom", "confidential", "गोपनीय", "gopniya",
        "call mat kat", "कॉल मत काट", "phone mat kat", "फोन मत काट", "कॉल मत रख", "call mat rakh",
        "वीडियो कॉल पर", "video call par", "video call pe", "skype", "stay on call", "stay on video", "ghar se bahar mat", "घर से बाहर मत",
        "family ko mat bata", "परिवार को मत बता", "घरवालों को मत बता", "मम्मी को मत बता", "mummy ko mat bata", "पापा को मत बता", "papa ko mat bata",
        "jaanch ke dauran", "जांच के दौरान", "जाँच के दौरान", "investigation ke dauran",
        "कैमरे के सामने", "camera ke saamne", "kisi se baat mat", "किसी से बात मत"
      ]
    },
    // ---- Credentials (OTP / PIN / CVV)
    {
      id: "otp_ask", group: "CRED", w: 70, types: ["bank_kyc", "remote_access"],
      hi: "OTP / PIN / CVV माँगा गया", en: "Asked for OTP / PIN / CVV",
      mr: "OTP / PIN / CVV मागितला", ta: "OTP / PIN / CVV கேட்கப்பட்டது", te: "OTP / PIN / CVV అడిగారు", bn: "OTP / PIN / CVV চাওয়া হয়েছে", gu: "OTP / PIN / CVV માંગવામાં આવ્યો", kn: "OTP / PIN / CVV ಕೇಳಲಾಗಿದೆ",
      pats: [
        new RegExp("(?:\\botp\\b|ओटीपी|ओ टी पी|o t p|ஓடிபி|ఓటీపీ|ওটিপি|ઓટીપી|ಓಟಿಪಿ|\\bpin\\b|पिन|பின்|పిన్|পিন|પિન|ಪಿನ್|\\bcvv\\b|सीवीवी|सी वी वी|password|पासवर्ड|upi pin|यूपीआई पिन).{0,38}" + VERBS_GIVE, "g"),
        new RegExp(VERBS_GIVE + ".{0,38}(?:\\botp\\b|ओटीपी|ओ टी पी|ஓடிபி|ఓటీపీ|ওটিপি|ઓટીપી|ಓಟಿಪಿ|\\bpin\\b|पिन|\\bcvv\\b|सीवीवी|password|पासवर्ड)", "g"),
        "6 digit", "छह अंकों का", "6 अंकों का", "card number", "कार्ड नंबर", "कार्ड का नंबर", "expiry date", "एक्सपायरी"
      ]
    },
    // ---- UPI Collect / QR Refund / OLX Marketplace Fraud
    {
      id: "upi_collect", group: "CRED", w: 66, types: ["upi_collect", "bank_kyc"],
      hi: "पैसे पाने के लिए QR स्कैन / UPI पिन / OLX ठगी", en: "QR scan / UPI PIN / OLX collect scam",
      mr: "पैसे मिळवण्यासाठी QR स्कॅन / UPI पिन मागणे", ta: "பணம் பெற QR ஸ்கேன் / UPI பின் கேட்டல்", te: "డబ్బు రావడానికి QR స్కాన్ / UPI పిన్", bn: "টাকা পেতে QR স্ক্যান / UPI পিন চাওয়া", gu: "પૈસા મેળવવા QR સ્કેન / UPI પિન", kn: "ಹಣ ಪಡೆಯಲು QR ಸ್ಕ್ಯಾನ್ / UPI ಪಿನ್",
      pats: [
        "collect request", "कलेक्ट रिक्वेस्ट", "collect prompt", "accept karo", "accept kar lo", "रिफंड के लिए qr", "refund ke liye qr",
        "paise lene ke liye pin", "पैसे लेने के लिए पिन", "receive karne ke liye upi pin",
        "qr code scan karo paise", "qr code scan karke accept", "scan karke pin dalo", "स्कैन करके पिन डालो", "request accept kijiye",
        "4 digit number daal", "four digit pin", "phonepe par request bheji", "refund dene ke liye", "olx", "army se hoon"
      ]
    },
    // ---- Traffic Challan / Parivahan APK & Government Subsidy Phishing
    {
      id: "challan_apk", group: "REMOTE", w: 68, types: ["remote_access", "utility_cut"],
      hi: "नकली ट्रैफ़िक चालान / परिवहन APK फ़ाइल ठगी", en: "Fake traffic challan / Parivahan APK scam",
      mr: "बनावट ट्रॅफिक चालान / APK फसवणूक", ta: "போலி டிராஃபிக் சலான் / APK மோசடி", te: "నకిలీ ట్రాఫిక్ చలాన్ / APK మోసం", bn: "ভুয়া ট্রাফিক চালান / APK প্রতারণা", gu: "નકલી ટ્રાફિક ચલણ / APK છેતરપિંડી", kn: "ನಕಲಿ ಟ್ರಾಫಿಕ್ ಚಲನ್ / APK ಮೋಸ",
      pats: [
        "traffic challan", "ट्रैफिक चालान", "e challan", "parivahan", "परिवहन", "challan pending", "license cancel", "लाइसेंस कैंसल",
        "file whatsapp par bheja", "whatsapp par apk", "pm kisan", "पीएम किसान", "योजना का पैसा", "जो नंबर आया है वो बता"
      ]
    },
    // ---- Sextortion / Private Video Blackmail & Loan-App Contact Harassment
    {
      id: "extortion", group: "HARD", w: 82, types: ["extortion_blackmail"],
      hi: "ब्लैकमेल / प्राइवेट वीडियो या कॉन्टैक्ट्स को फोटो भेजने की धमकी", en: "Video sextortion / loan-app contact blackmail",
      mr: "व्हिडिओ ब्लॅकमेल / कॉन्टॅक्ट्सना फोटो पाठवण्याची धमकी", ta: "வீடியோ மிரட்டல் / தொடர்புகளுக்கு புகைப்படம் அனுப்பும் மிரட்டல்", te: "వీడియో బ్లాక్‌మెయిల్ / కాంటాక్ట్స్‌కు ఫోటో బెదిరింపు", bn: "ভিডিও ব্ল্যাকমেইল / কন্টাক্টসে ছবি পাঠানোর হুমকি", gu: "વિડિયો બ્લેકમેલ / કોન્ટેક્ટ્સમાં ફોટો મોકલવાની ધમકી", kn: "ವಿಡಿಯೋ ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ / ಸಂಪರ್ಕಗಳಿಗೆ ಫೋಟೋ ಬೆದರಿಕೆ",
      pats: [
        "private video", "प्राइवेट वीडियो", "video record ho gaya", "youtube par upload", "viral kar dunga", "वायरल कर दूंगा",
        "contacts ko photo", "sabhi contacts ko", "contact list par bhej", "loan overdue", "फोटो भेज देंगे", "वीडियो वायरल"
      ]
    },
    // ---- Remote access / malicious app
    {
      id: "remote", group: "REMOTE", w: 60, types: ["remote_access", "bank_kyc"],
      hi: "रिमोट ऐप / APK / लिंक इंस्टॉल कराना", en: "Remote-access app / APK / link install",
      mr: "रिमोट अ‍ॅप / APK / लिंक इन्स्टॉल करायला सांगणे", ta: "ரிமோட் ஆப் / APK / லிங்க் நிறுவச் சொல்லுதல்", te: "రిమోట్ యాప్ / APK / లింక్ ఇన్‌స్టాల్", bn: "রিমোট অ্যাপ / APK / লিংক ইনস্টল", gu: "રિમોટ એપ / APK / લિંક ખોલવા કહેવું", kn: "ರಿಮೋಟ್ ಆ್ಯಪ್ / APK / ಲಿಂಕ್ ಒತ್ತಲು ಹೇಳುವುದು",
      pats: [
        "anydesk", "एनीडेस्क", "एनी डेस्क", "teamviewer", "टीमव्यूअर", "टीम व्यूअर", "quicksupport", "rustdesk",
        "screen share", "स्क्रीन शेयर", "apk", "एपीके", "app download", "ऐप डाउनलोड", "एप डाउनलोड",
        "app install", "ऐप इंस्टॉल", "install karo", "इंस्टॉल करो", "इंस्टॉल कीजिए",
        "link par click", "लिंक पर क्लिक", "link pe click", "link kholo", "लिंक खोलो", "लिंक खोलिए", "लिंक उघडून", "லிங்கை கிளிக்", "లింక్ ఓపెన్", "লিংকে ক্লিক", "લિંક ખોલીને", "ಲಿಂಕ್ ಒತ್ತಿ", "tap the verification link", "press 9"
      ]
    },
    // ---- Money
    {
      id: "money_ask", group: "MONEY", w: 34, types: ["digital_arrest", "courier_parcel", "prize_lottery", "family_emergency", "fake_job_invest"],
      hi: "पैसे भेजने / ट्रांसफर को कहा", en: "Asked to send / transfer money",
      mr: "पैसे पाठवायला / ट्रान्सफर करायला सांगितले", ta: "பணம் அனுப்ப / மாற்றச் சொன்னார்கள்", te: "డబ్బు పంపమని / ట్రాన్స్‌ఫర్ చేయమని అడిగారు", bn: "টাকা পাঠাতে / ট্রান্সফার করতে বলা হয়েছে", gu: "પૈસા મોકલવા / ટ્રાન્સફર કરવા કહ્યું", kn: "ಹಣ ಕಳುಹಿಸಲು / ಟ್ರಾನ್ಸ್‌ಫರ್ ಮಾಡಲು ಹೇಳಿದ್ದಾರೆ",
      pats: [
        new RegExp("(?:paise|paisa|पैसे|पैसा|amount|रकम|rupee|rupaye|rupay|रुपये|रुपए|रुपया|lakh|लाख|hazar|हजार|हज़ार|fee|फीस|fine|जुर्माना|deposit|डिपॉजिट|panam|பணம்|dabbu|డబ్బు|taka|টাকা|પૈસા|ಹಣ).{0,38}(?:bhej\\s?do|bhej\\s?dijiye|bhez|transfer|de\\s?do|dena|dena hoga|jama|daal|dal\\s|भेज\\s?दो|भेज\\s?दीजिए|ट्रांसफर|जमा|दे\\s?दो|देना|दीजिए|दीजिये|डाल|भरना|bharna|pay|माँग रहे|पाठवा|pathava|anuppunga|அனுப்புங்க|pampandi|పంపండి|pathan|পাঠান|পাঠাও|મોકલો|ಕಳುಹಿಸಿ)", "g"),
        new RegExp("(?:transfer|ट्रांसफर|pay|send|bhej\\s?do|भेज\\s?दो|जमा|jama|पाठवा|அனுப்புங்க|పంపండి|পাঠান|મોકલો|ಕಳುಹಿಸಿ).{0,28}(?:money|paise|paisa|पैसे|पैसा|amount|रकम|rupee|rupees|रुपये|रुपए|lakh|लाख|thousand|account|अकाउंट|खाते|பணம்|డబ్బు|টাকা|પૈસા|ಹಣ|\\d{4,})", "g"),
        "safe account", "सेफ अकाउंट", "pay kijiye", "pay karo", "payment karo", "payment kijiye", "पेमेंट करो", "पेमेंट कीजिए", "पे कीजिए", "पे करो",
        "यूपीआई कर दो", "upi kar do", "rbi account", "आरबीआई अकाउंट", "verification ke liye paise", "वेरिफिकेशन के लिए पैसे",
        "security deposit", "सिक्योरिटी डिपॉजिट", "processing fee", "प्रोसेसिंग फीस", "registration fee", "रजिस्ट्रेशन फीस",
        "clearance fee", "क्लियरेंस", "upi id par", "यूपीआई आईडी पर", "scan karo", "स्कैन करो", "qr code", "क्यूआर कोड", "क्यूआर स्कैन"
      ]
    },
    // ---- Bait: prize, KYC, jobs, investments, utility
    {
      id: "prize", group: "BAIT", w: 24, types: ["prize_lottery"],
      hi: "लॉटरी / इनाम का लालच", en: "Lottery / prize bait",
      mr: "लॉटरी / बक्षिसाचे आमिष", ta: "லாட்டரி / பரிசு ஆசை", te: "లాటరీ / బహుమతి ఆశ", bn: "লটারি / পুরস্কারের লোভ", gu: "લોટરી / ઇનામની લાલચ", kn: "ಲಾಟರಿ / ಬಹುಮಾನದ ಆಸೆ",
      pats: ["lottery", "लॉटरी", "inam", "इनाम", "prize", "पुरस्कार", "kbc", "केबीसी", "lucky draw", "लकी ड्रॉ", "cashback", "कैशबैक", "gift", "गिफ्ट", "jeet gaye", "जीत गए", "जीते हैं", "जीता है", "winner", "विजेता", "refund", "रिफंड"]
    },
    {
      id: "kyc_update", group: "BAIT", w: 22, types: ["bank_kyc"],
      hi: "KYC अपडेट का बहाना", en: "KYC update pretext",
      mr: "KYC अपडेटचे निमित्त", ta: "KYC புதுப்பிப்பு காரணம்", te: "KYC అప్‌డేట్ నెపం", bn: "KYC আপডেটের অজুহাত", gu: "KYC અપડેટનું બહાનું", kn: "KYC ಅಪ್‌ಡೇಟ್ ನೆಪ",
      pats: ["kyc update", "केवाईसी अपडेट", "kyc expire", "केवाईसी एक्सपायर", "kyc has expired", "kyc pending", "kyc verify", "pan update", "पैन अपडेट", "aadhaar update", "आधार अपडेट", "account verify", "अकाउंट वेरिफाई", "खाता वेरीफाई", "points expire", "reward points", "रिवॉर्ड पॉइंट"]
    },
    {
      id: "job_invest", group: "BAIT", w: 34, types: ["fake_job_invest"],
      hi: "घर बैठे कमाई / SEBI / स्टॉक निवेश का लालच", en: "Work-from-home / fake SEBI stock-tip scam",
      mr: "घरबसल्या कमाई / बनावट शेअर गुंतवणूक", ta: "வீட்டிலிருந்து வேலை / போலி பங்கு முதலீடு", te: "ఇంటి నుండి పని / నకిలీ స్టాక్ పెట్టుబడి", bn: "ঘরে বসে আয় / ভুয়া শেয়ার বিনিয়োগ", gu: "ઘરે બેઠા કમાણી / નકલી સ્ટોક રોકાણ", kn: "ಮನೆಯಿಂದ ಕೆಲಸ / ನಕಲಿ ಸ್ಟಾಕ್ ಹೂಡಿಕೆ",
      pats: [
        "part time job", "पार्ट टाइम जॉब", "work from home", "वर्क फ्रॉम होम", "घर बैठे कमाई", "ghar baithe", "task complete", "टास्क पूरा", "टास्क कंप्लीट", "like karo", "youtube video like",
        "guaranteed return", "गारंटीड", "double paisa", "double profit", "पैसे दोगुने", "दोगुना", "upper circuit", "sebi registered", "stock tip",
        "trading", "ट्रेडिंग", "invest", "इन्वेस्ट", "निवेश", "high return", "हर दिन कमाई", "daily income", "डेली इनकम", "telegram group", "टेलीग्राम ग्रुप", "loan approved", "लोन अप्रूव", "instant loan", "इंस्टेंट लोन", "app mein 10000 add", "app mein paise add"
      ]
    },
    {
      id: "sebi_stock_trap", group: "HARD", w: 68, types: ["fake_job_invest"],
      hi: "नकली SEBI / गारंटीड स्टॉक प्रॉफ़िट / ऐप डिपॉज़िट ठगी", en: "Fake SEBI stock-tip / guaranteed double-profit trap",
      mr: "बनावट SEBI / दुप्पट नफा शेअर अ‍ॅप फसवणूक", ta: "போலி SEBI / இரட்டிப்பு லாப பங்கு ஆப் மோசடி", te: "నకిలీ SEBI / డబుల్ ప్రాఫిట్ స్టాక్ మోసం", bn: "ভুয়া SEBI / দ্বিগুণ লাভের শেয়ার অ্যাপ প্রতারণা", gu: "નકલી SEBI / ડબલ પ્રોફિટ સ્ટોક એપ છેતરપિંડી", kn: "ನಕಲಿ SEBI / ಡಬಲ್ ಲಾಭದ ಸ್ಟಾಕ್ ಆ್ಯಪ್ ಮೋಸ",
      pats: [
        new RegExp("(?:sebi|upper circuit|stock tip|guaranteed return|double profit|double paisa).{0,90}(?:add|invest|profit|circuit|deposit|join|app)", "g"),
        new RegExp("(?:app mein|telegram group).{0,40}(?:\\d{4,}|paise|add karke|deposit)", "g")
      ]
    },
    {
      id: "utility", group: "BAIT", w: 20, types: ["utility_cut"],
      hi: "बिजली / गैस / मोबाइल बिल कटने का डर", en: "Utility disconnection scare",
      mr: "वीज / गॅस बिल कट होण्याची भीती", ta: "மின்சார / எரிவாயு இணைப்பு துண்டிப்பு பயம்", te: "విద్యుత్ / గ్యాస్ బిల్లు కట్ అవుతుందనే భయం", bn: "বিদ্যুৎ / গ্যাস সংযোগ কাটার ভয়", gu: "વીજળી / ગેસ કનેક્શન કાપવાનો ડર", kn: "ವಿದ್ಯುತ್ / ಗ್ಯಾಸ್ ಕಟ್ ಭಯ",
      pats: ["bijli bill", "बिजली बिल", "electricity bill", "बिजली का बिल", "gas connection", "गैस कनेक्शन", "bill update", "बिल अपडेट", "bill pending", "बिल बाकी", "आज रात", "aaj raat", "9:30", "साढ़े नौ", "disconnected in 2 hours"]
    },
    // ---- Family emergency / AI voice-clone impersonation
    {
      id: "family", group: "FAMILY", w: 30, types: ["family_emergency"],
      hi: "\u201Cबेटा/अपना\u201D बनकर इमरजेंसी / नकली आवाज़", en: "Relative-in-trouble / fake voice story",
      mr: "नातेवाईक संकटात / बनावट आवाजाची कथा", ta: "உறவினர் அவசரம் / போலி குரல் மோசடி", te: "బంధువు అత్యవసరం / నకిలీ గొంతు మోసం", bn: "আত্মীয়ের বিপদ / নকল কণ্ঠের প্রতারণা", gu: "સંબંધીની ઇમરજન્સી / નકલી અવાજ", kn: "ಸಂಬಂಧಿಕರ ತುರ್ತು / ನಕಲಿ ಧ್ವನಿ ಮೋಸ",
      pats: [
        "accident ho gaya", "एक्सीडेंट हो गया", "एक्सीडेंट में", "गाड़ी ठुक गई", "gadi thuk gayi", "had an accident", "અકસ્માત થયો", "ಅಪಘಾತವಾಗಿದೆ", "अ‍ॅक्सिडेंट झाला", "విபத்து", "యాక్సిడెంట్ అయింది", "অ্যাক্সিডেন্ট হয়েছে",
        "hospital mein", "हॉस्पिटल में", "अस्पताल में", "in the hospital", "હોસ્પિટલમાં", "ಆಸ್ಪತ್ರೆಯಲ್ಲಿದ್ದೇನೆ", "bail", "बेल",
        "naya number", "नया नंबर", "new number", "नवीन नंबर", "નવો નંબર", "ಹೊಸ ನಂಬರ್", "दोस्त के फोन से", "dost ke phone se", "मम्मी को मत बता", "mummy ko mat bata",
        "mera number band", "मेरा नंबर बंद", "aapka beta", "आपका बेटा", "आपकी बेटी", "पकड़ा गया बेटा", "kidnap", "अपहरण",
        "papa main", "पापा मैं", "मम्मी मैं", "mummy main", "beta main", "बेटा मैं", "दोस्त का नंबर", "फोन टूट गया", "phone toot gaya", "phone broke", "ऑपरेशन के लिए", "operation ke liye"
      ]
    },
    // ---- Hard signals: nobody legitimate says these
    {
      id: "digital_arrest", group: "HARD", w: 85, types: ["digital_arrest"],
      hi: "\u201Cडिजिटल अरेस्ट\u201D \u2014 ऐसा कुछ होता ही नहीं", en: "\u201CDigital arrest\u201D \u2014 this does not exist",
      mr: "\u201Cडिजिटल अरेस्ट\u201D \u2014 असे काहीही नसते", ta: "\u201Cடிஜிட்டல் அரெஸ்ட்\u201D \u2014 இப்படி எதுவும் இல்லை", te: "\u201Cడిజిటల్ అరెస్ట్\u201D \u2014 అలాంటిది ఏమీ లేదు", bn: "\u201Cডিজিটাল অ্যারেস্ট\u201D \u2014 এরকম কিছু হয় না", gu: "\u201Cડિજિટલ અરેસ્ટ\u201D \u2014 આવું કંઈ હોતું જ નથી", kn: "\u201Cಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್\u201D \u2014 ಅಂತಹದು ಏನೂ ಇಲ್ಲ",
      pats: ["digital arrest", "डिजिटल अरेस्ट", "डिजिटल गिरफ्तार", "digital giraftar", "ई-अरेस्ट", "virtual arrest", "वर्चुअल अरेस्ट", "house arrest karenge", "हाउस अरेस्ट", "டிஜிட்டல் அரெஸ்ட்", "డిజిటల్ అరెస్ట్", "ডিজিটাল অ্যারেস্ট", "ડિજિટલ અરેસ્ટ", "ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್"]
    }
  ];

  const TYPES = {
    digital_arrest: {
      hi: "\u201Cडिजिटल अरेस्ट\u201D धमकी", en: "\u201CDigital arrest\u201D threat",
      mr: "\u201Cडिजिटल अरेस्ट\u201D धमकी", ta: "\u201Cடிஜிட்டல் அரெஸ்ட்\u201D மோசடி", te: "\u201Cడిజిటల్ అరెస్ట్\u201D మోసం", bn: "\u201Cডিজিটাল অ্যারেস্ট\u201D প্রতারণা",
      gu: "\u201Cડિજિટલ અરેસ્ટ\u201D છેતરપિંડી", kn: "\u201Cಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್\u201D ಮೋಸ",
      whyHi: "पुलिस, सीबीआई या कोर्ट फोन या वीडियो कॉल पर कभी गिरफ्तार नहीं करती और न ही पैसे माँगती है।",
      whyEn: "Police, CBI or courts never arrest anyone over a phone or video call, and never ask for money.",
      whyMr: "पोलिस, सीबीआय किंवा न्यायालय फोन किंवा व्हिडिओ कॉलवर कधीही अटक करत नाहीत आणि पैसे मागत नाहीत.",
      whyTa: "போலீஸ், சிபிஐ அல்லது நீதிமன்றம் ஒருபோதும் தொலைபேசியில் கைது செய்யாது, பணம் கேட்காது.",
      whyTe: "పోలీసులు, సిబిఐ లేదా కోర్టులు ఎప్పుడూ ఫోన్ లేదా వీడియో కాల్‌లో అరెస్ట్ చేయవు, డబ్బు అడగవు.",
      whyBn: "পুলিশ, সিবিআই বা আদালত কখনো ফোন বা ভিডিও কলে গ্রেপ্তার করে না এবং টাকা চায় না।",
      whyGu: "પોલીસ, સીબીઆઈ કે કોર્ટ ફોન પર ક્યારેય ધરપકડ કરતી નથી અને પૈસા માંગતી નથી.",
      whyKn: "ಪೊಲೀಸರು, ಸಿಬಿಐ ಅಥವಾ ನ್ಯಾಯಾಲಯ ಫೋನ್‌ನಲ್ಲಿ ಎಂದಿಗೂ ಬಂಧಿಸುವುದಿಲ್ಲ ಮತ್ತು ಹಣ ಕೇಳುವುದಿಲ್ಲ."
    },
    bank_kyc: {
      hi: "बैंक / KYC / OTP ठगी", en: "Bank / KYC / OTP fraud",
      mr: "बँक / KYC / OTP फसवणूक", ta: "வங்கி / KYC / OTP மோசடி", te: "బ్యాంక్ / KYC / OTP మోసం", bn: "ব্যাংক / KYC / OTP প্রতারণা",
      gu: "બેંક / KYC / OTP છેતરપિંડી", kn: "ಬ್ಯಾಂಕ್ / KYC / OTP ಮೋಸ",
      whyHi: "बैंक कभी फोन पर OTP, पिन या कार्ड नंबर नहीं माँगता।",
      whyEn: "A bank never asks for your OTP, PIN or card number on a call.",
      whyMr: "बँक कधीही फोनवर OTP, पिन किंवा कार्ड नंबर मागत नाही.",
      whyTa: "எந்த வங்கியும் தொலைபேசியில் OTP, பின் அல்லது கார்டு எண்ணைக் கேட்காது.",
      whyTe: "బ్యాంకులు ఎప్పుడూ ఫోన్‌లో OTP, పిన్ లేదా కార్డ్ నంబర్ అడగవు.",
      whyBn: "ব্যাংক কখনো ফোনে OTP, পিন বা কার্ড নম্বর চায় না।",
      whyGu: "કોઈ પણ બેંક ફોન પર OTP, પિન કે કાર્ડ નંબર ક્યારેય માંગતી નથી.",
      whyKn: "ಯಾವುದೇ ಬ್ಯಾಂಕ್ ಫೋನ್‌ನಲ್ಲಿ OTP, ಪಿನ್ ಅಥವಾ ಕಾರ್ಡ್ ಸಂಖ್ಯೆ ಕೇಳುವುದಿಲ್ಲ."
    },
    upi_collect: {
      hi: "UPI / QR रिफंड ठगी", en: "UPI Collect / QR refund scam",
      mr: "UPI / QR रिफंड फसवणूक", ta: "UPI / QR பணம் பெறும் மோசடி", te: "UPI / QR రీఫండ్ మోసం", bn: "UPI / QR রিফান্ড প্রতারণা",
      gu: "UPI / QR રિફંડ છેતરપિંડી", kn: "UPI / QR ರೀಫಂಡ್ ಮೋಸ",
      whyHi: "पैसे पाने के लिए कभी QR कोड स्कैन नहीं करना पड़ता और न ही UPI पिन डालना होता है। पिन सिर्फ़ पैसे भेजने के लिए होता है।",
      whyEn: "You NEVER scan a QR code or enter your UPI PIN to receive money. Entering your PIN only sends money out.",
      whyMr: "पैसे मिळवण्यासाठी कधीही QR कोड स्कॅन किंवा UPI पिन टाकावा लागत नाही.",
      whyTa: "பணம் பெற ஒருபோதும் QR குறியீட்டை ஸ்கேன் செய்யவோ UPI பின் போடவோ தேவையில்லை.",
      whyTe: "డబ్బు పొందడానికి ఎప్పుడూ QR స్కాన్ చేయనవసరం లేదు, UPI పిన్ ఎంటర్ చేయకూడదు.",
      whyBn: "টাকা পাওয়ার জন্য কখনো QR স্ক্যান করতে বা UPI পিন দিতে হয় না।",
      whyGu: "પૈસા મેળવવા માટે ક્યારેય QR કોડ સ્કેન કે UPI પિન નાખવો પડતો નથી.",
      whyKn: "ಹಣ ಪಡೆಯಲು ಎಂದಿಗೂ QR ಸ್ಕ್ಯಾನ್ ಮಾಡುವ ಅಥವಾ UPI ಪಿನ್ ಹಾಕುವ ಅಗತ್ಯವಿಲ್ಲ."
    },
    courier_parcel: {
      hi: "कूरियर / पार्सल ठगी", en: "Courier / parcel scam",
      mr: "कुरिअर / पार्सल फसवणूक", ta: "கூரியர் / பார்சல் மோசடி", te: "కొరియర్ / పార్శిల్ మోసం", bn: "কুরিয়ার / পার্সেল প্রতারণা",
      gu: "કુરિયર / પાર્સલ છેતરપિંડી", kn: "ಕೊರಿಯರ್ / ಪಾರ್ಸೆಲ್ ಮೋಸ",
      whyHi: "असली कूरियर या कस्टम ड्रग्स के नाम पर फोन पर पैसे नहीं माँगते।",
      whyEn: "Real couriers or customs never demand money on a call over a \u201Cdrugs parcel\u201D.",
      whyMr: "खरे कुरिअर किंवा कस्टम ड्रग्जच्या नावाखाली फोनवर पैसे मागत नाहीत.",
      whyTa: "உண்மையான கூரியர் அல்லது சுங்கத்துறை போதைப்பொருள் பார்சல் என பணம் கேட்காது.",
      whyTe: "నిజమైన కొరియర్ లేదా కస్టమ్స్ డ్రగ్స్ పేరుతో ఫోన్‌లో డబ్బు అడగరు.",
      whyBn: "আসল কুরিয়ার বা কাস্টমস কখনো ফোনে মাদকের নামে টাকা চায় না।",
      whyGu: "સાચી કુરિયર કે કસ્ટમ્સ ક્યારેય ડ્રગ્સના નામે ફોન પર પૈસા માંગતી નથી.",
      whyKn: "ನಿಜವಾದ ಕೊರಿಯರ್ ಅಥವಾ ಕಸ್ಟಮ್ಸ್ ಡ್ರಗ್ಸ್ ಹೆಸರಿನಲ್ಲಿ ಹಣ ಕೇಳುವುದಿಲ್ಲ."
    },
    prize_lottery: {
      hi: "लॉटरी / इनाम ठगी", en: "Lottery / prize scam",
      mr: "लॉटरी / बक्षीस फसवणूक", ta: "லாட்டரி / பரிசு மோசடி", te: "లాటరీ / బహుమతి మోసం", bn: "লটারি / পুরস্কার প্রতারণা",
      gu: "લોટરી / ઇનામ છેતરપિંડી", kn: "ಲಾಟರಿ / ಬಹುಮಾನ ಮೋಸ",
      whyHi: "जो इनाम आपने जीता ही नहीं, उसके लिए फीस माँगना ठगी है।",
      whyEn: "Asking a fee to release a prize you never entered for is a scam.",
      whyMr: "न जिंकलेल्या बक्षिसासाठी फी मागणे ही फसवणूक आहे.",
      whyTa: "நீங்கள் பங்கேற்காத பரிசுக்கு கட்டணம் கேட்பது மோசடி.",
      whyTe: "మీరు పాల్గొనని బహుమతికి ఫీజు అడగడం మోసం.",
      whyBn: "আপনি যে পুরস্কার জেতেননি তার জন্য ফি চাওয়া প্রতারণা।",
      whyGu: "ન જીતેલા ઇનામ માટે ફી માંગવી એ છેતરપિંડી છે.",
      whyKn: "ನೀವು ಗೆಲ್ಲದ ಬಹುಮಾನಕ್ಕೆ ಶುಲ್ಕ ಕೇಳುವುದು ಮೋಸ."
    },
    remote_access: {
      hi: "रिमोट ऐप / लिंक ठगी", en: "Remote-access / phishing link scam",
      mr: "रिमोट अ‍ॅप / लिंक फसवणूक", ta: "ரிமோட் ஆப் / லிங்க் மோசடி", te: "రిమోట్ యాప్ / లింక్ మోసం", bn: "রিমোট অ্যাপ / লিংক প্রতারণা",
      gu: "રિમોટ એપ / લિંક છેતરપિંડી", kn: "ರಿಮೋಟ್ ಆ್ಯಪ್ / ಲಿಂಕ್ ಮೋಸ",
      whyHi: "अनजान लिंक, APK या AnyDesk ऐप से ठग आपके फोन और बैंक खाते पर कब्ज़ा कर लेते हैं।",
      whyEn: "Unknown links, APKs or screen-sharing apps let scammers take over your phone and bank account.",
      whyMr: "अनोळखी लिंक किंवा AnyDesk मुळे ठग तुमच्या फोन आणि बँकेवर ताबा मिळवतात.",
      whyTa: "தெரியாத லிங்க் அல்லது AnyDesk மூலம் மோசடியாளர்கள் உங்கள் போனைக் கட்டுப்படுத்தலாம்.",
      whyTe: "తెలియని లింక్ లేదా AnyDesk తో మోసగాళ్లు మీ ఫోన్, బ్యాంక్‌ను నియంత్రిస్తారు.",
      whyBn: "অজানা লিংক বা AnyDesk অ্যাপ দিয়ে প্রতারকরা আপনার ফোন ও ব্যাংক দখল করে।",
      whyGu: "અજાણી લિંક કે AnyDesk એપથી ઠગ તમારા ફોન અને બેંક ખાતા પર કબજો કરી લે છે.",
      whyKn: "ತಿಳಿಯದ ಲಿಂಕ್ ಅಥವಾ AnyDesk ಆ್ಯಪ್ ಮೂಲಕ ಮೋಸಗಾರರು ನಿಮ್ಮ ಫೋನ್ ನಿಯಂತ್ರಿಸುತ್ತಾರೆ."
    },
    family_emergency: {
      hi: "रिश्तेदार की इमरजेंसी / नकली आवाज़ ठगी", en: "Relative-emergency / fake voice scam",
      mr: "नातेवाईक इमर्जन्सी / बनावट आवाज फसवणूक", ta: "உறவினர் அவசரம் / போலி குரல் மோசடி", te: "బంధువు అత్యవసరం / నకిలీ గొంతు మోసం", bn: "আত্মীয়ের বিপদ / নকল কণ্ঠের প্রতারণা",
      gu: "સંબંધીની ઇમરજન્સી / નકલી અવાજ છેતરપિંડી", kn: "ಸಂಬಂಧಿಕರ ತುರ್ತು / ನಕಲಿ ಧ್ವನಿ ಮೋಸ",
      whyHi: "नकली आवाज़ अपनों जैसी लग सकती है। उनसे अपना Family Secret Word पूछिए और उनके पुराने नंबर पर खुद कॉल कीजिए।",
      whyEn: "A cloned voice can sound like family. Ask them your Family Secret Word and call them back on their saved number.",
      whyMr: "आवाज आपल्या माणसासारखा वाटू शकतो. त्यांना तुमचा Family Secret Word विचारा आणि जुन्या नंबरवर कॉल करा.",
      whyTa: "குரல் உறவினர் போலவே இருக்கலாம். உங்கள் குடும்ப ரகசிய வார்த்தையைக் கேளுங்கள்.",
      whyTe: "గొంతు బంధువులలాగే అనిపించవచ్చు. మీ Family Secret Word అడగండి, పాత నంబర్‌కు కాల్ చేయండి.",
      whyBn: "কণ্ঠ আত্মীয়ের মতো শোনাতে পারে। তাঁদের Family Secret Word জিজ্ঞেস করুন ও পুরনো নম্বরে কল করুন।",
      whyGu: "અવાજ પોતાના જેવો લાગી શકે છે. તેમને પરિવારનો ગુપ્ત શબ્દ પૂછો અને જૂના નંબર પર કોલ કરો.",
      whyKn: "ಧ್ವನಿ ನಿಮ್ಮವರಂತೆಯೇ ಕೇಳಿಸಬಹುದು. ಅವರಿಗೆ ಕುಟುಂಬದ ರಹಸ್ಯ ಪದ ಕೇಳಿ, ಹಳೆಯ ನಂಬರ್‌ಗೆ ಕರೆ ಮಾಡಿ."
    },
    fake_job_invest: {
      hi: "नकली जॉब / निवेश ठगी", en: "Fake job / investment scam",
      mr: "बनावट नोकरी / गुंतवणूक फसवणूक", ta: "போலி வேலை / முதலீட்டு மோசடி", te: "నకిలీ ఉద్యోగం / పెట్టుబడి మోసం", bn: "ভুয়া চাকরি / বিনিয়োগ প্রতারণা",
      gu: "નકલી નોકરી / રોકાણ છેતરપિંડી", kn: "ನಕಲಿ ಉದ್ಯೋಗ / ಹೂಡಿಕೆ ಮೋಸ",
      whyHi: "घर बैठे आसान कमाई या गारंटीड मुनाफ़ा, पहले पैसे लगवाने की ठगी होती है।",
      whyEn: "Easy income or guaranteed returns that start with you paying first is a scam.",
      whyMr: "घरबसल्या सोपी कमाई किंवा खात्रीशीर नफा सांगून पैसे भरायला लावणे ही फसवणूक आहे.",
      whyTa: "எளிதான வருமானம் என முதலில் பணம் கட்டச் சொல்வது மோசடி.",
      whyTe: "సులభమైన ఆదాయం అని ముందుగా డబ్బు కట్టమనడం మోసం.",
      whyBn: "ঘরে বসে সহজ আয়ের নামে আগে টাকা জমা দিতে বলা প্রতারণা।",
      whyGu: "ઘરે બેઠા સરળ કમાણીના નામે પહેલા પૈસા માંગવા એ છેતરપિંડી છે.",
      whyKn: "ಸುಲಭ ಆದಾಯದ ಹೆಸರಿನಲ್ಲಿ ಮೊದಲು ಹಣ ಕೇಳುವುದು ಮೋಸ."
    },
    utility_cut: {
      hi: "बिजली / बिल कटने की ठगी", en: "Utility-disconnection scam",
      mr: "वीज / बिल कट होण्याची फसवणूक", ta: "மின்சார / பில் துண்டிப்பு மோசடி", te: "విద్యుత్ / బిల్లు కట్ మోసం", bn: "বিদ্যুৎ / বিল কাটার প্রতারণা",
      gu: "વીજળી / બિલ કાપવાની છેતરપિંડી", kn: "ವಿದ್ಯುತ್ / ಬಿಲ್ ಕಟ್ ಮೋಸ",
      whyHi: "बिजली विभाग फोन पर लिंक या ऐप भेजकर बिल नहीं भरवाता।",
      whyEn: "Utilities do not make you pay by sending a link or app on a call.",
      whyMr: "वीज मंडळ फोनवर लिंक किंवा अ‍ॅप पाठवून बिल भरायला सांगत नाही.",
      whyTa: "மின்சார வாரியம் தொலைபேசியில் லிங்க் அனுப்பி பில் கட்டச் சொல்லாது.",
      whyTe: "విద్యుత్ శాఖ ఫోన్‌లో లింక్ లేదా యాప్ పంపి బిల్లు కట్టమనదు.",
      whyBn: "বিদ্যুৎ দপ্তর কখনো ফোনে লিংক বা অ্যাপ পাঠিয়ে বিল নেয় না।",
      whyGu: "વીજળી વિભાગ ફોન પર લિંક મોકલીને બિલ ભરાવતો નથી.",
      whyKn: "ವಿದ್ಯುತ್ ಇಲಾಖೆ ಫೋನ್‌ನಲ್ಲಿ ಲಿಂಕ್ ಕಳುಹಿಸಿ ಬಿಲ್ ಕಟ್ಟಲು ಹೇಳುವುದಿಲ್ಲ."
    },
    extortion_blackmail: {
      hi: "ब्लैकमेल / वीडियो या लोन-ऐप धमकी", en: "Sextortion / loan-app contact blackmail",
      mr: "व्हिडिओ ब्लॅकमेल / लोन-अ‍ॅप धमकी", ta: "வீடியோ மிரட்டல் / லோன் ஆப் மிரட்டல்", te: "వీడియో బ్లాక్‌మెయిల్ / లోన్ యాప్ బెదిరింపు", bn: "ভিডিও ব্ল্যাকমেইল / লোন অ্যাপ হুমকি",
      gu: "વિડિયો બ્લેકમેલ / લોન-એપ ધમકી", kn: "ವಿಡಿಯೋ ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ / ಲೋನ್ ಆ್ಯಪ್ ಬೆದರಿಕೆ",
      whyHi: "ब्लैकमेल करने वालों को कभी पैसे न दें — पैसे देने से वे और ज़्यादा माँगते हैं। तुरंत कॉल काटें और 1930 पर रिपोर्ट करें।",
      whyEn: "Never pay blackmailers — paying only makes them demand more. Hang up immediately and report the number to 1930.",
      whyMr: "ब्लॅकमेल करणाऱ्यांना कधीही पैसे देऊ नका. लगेच फोन ठेवा आणि 1930 वर तक्रार करा.",
      whyTa: "மிரட்டுபவர்களுக்கு ஒருபோதும் பணம் கொடுக்காதீர்கள். உடனே துண்டித்து 1930 இல் புகார் செய்யுங்கள்.",
      whyTe: "బ్లాక్‌మెయిల్ చేసేవారికి ఎప్పుడూ డబ్బు ఇవ్వకండి. వెంటనే కాల్ కట్ చేసి 1930 కి రిపోర్ట్ చేయండి.",
      whyBn: "ব্ল্যাকমেইলারদের কখনো টাকা দেবেন না। সাথে সাথে কল কেটে 1930-এ রিপোর্ট করুন।",
      whyGu: "બ્લેકમેલ કરનારાઓને ક્યારેય પૈસા ન આપો. તરત કોલ કાપી 1930 પર ફરિયાદ કરો.",
      whyKn: "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ ಮಾಡುವವರಿಗೆ ಎಂದಿಗೂ ಹಣ ಕೊಡಬೇಡಿ. ತಕ್ಷಣ ಕರೆ ಕಡಿತಗೊಳಿಸಿ 1930 ಕ್ಕೆ ವರದಿ ಮಾಡಿ."
    },
    generic: {
      hi: "संदिग्ध / सोशल-इंजीनियरिंग ठगी", en: "Suspicious / social-engineering scam",
      mr: "संशयास्पद कॉल", ta: "சந்தேகத்திற்குரிய அழைப்பு", te: "అనుమానాస్పద కాల్", bn: "সন্দেহজনক কল",
      gu: "શંકાસ્પદ કોલ", kn: "ಅನುಮಾನಾಸ್ಪದ ಕರೆ",
      whyHi: "फोन पर जल्दबाज़ी, डर या गुप्त रहने का दबाव डालकर लिंक/पैसे माँगना ठगी का पक्का तरीका है।",
      whyEn: "Combining urgency, secrecy, and a link or money demand on a call is a classic social-engineering scam.",
      whyMr: "फोनवर भीती किंवा घाई दाखवून लिंक किंवा पैसे मागणे ही फसवणूक आहे.",
      whyTa: "தொலைபேசியில் அவசரம் மற்றும் ரகசியம் என லிங்க் அல்லது பணம் கேட்பது மோசடி.",
      whyTe: "ఫోన్‌లో తొందరపెట్టి లింక్ లేదా డబ్బు అడగడం మోసం.",
      whyBn: "ফোনে তাড়াহুড়ো ও গোপনীয়তা দেখিয়ে লিংক বা টাকা চাওয়া প্রতারণা।",
      whyGu: "ફોન પર ઉતાવળ કે ડર બતાવીને લિંક કે પૈસા માંગવા એ છેતરપિંડી છે.",
      whyKn: "ಫೋನ್‌ನಲ್ಲಿ ತರಾತುರಿ ಅಥವಾ ಭಯ ಹುಟ್ಟಿಸಿ ಲಿಂಕ್ ಅಥವಾ ಹಣ ಕೇಳುವುದು ಮೋಸ."
    }
  };

  const LEVELS = { safe: 0, careful: 1, scam: 2 };
  const THRESHOLDS = { careful: 30, scam: 65 };

  const ASCII_SHORT = /^[a-z0-9' ]{1,5}$/;
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  const COMPILED = SIGNALS.map(function (s) {
    const res = s.pats.map(function (p) {
      if (p instanceof RegExp) return new RegExp(p.source, "g");
      const lower = p.toLowerCase();
      if (ASCII_SHORT.test(lower)) return new RegExp("\\b" + escapeRe(lower) + "\\b", "g");
      return new RegExp(escapeRe(lower), "g");
    });
    return { signal: s, res: res };
  });

  function normalise(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[.,!?;:।|"'()\[\]\-_\u2018\u2019\u201C\u201D]/g, " ")
      .replace(/\s/g, " ");
  }

  function detectScript(text) {
    const s = String(text || "");
    if (/[\u0900-\u097F]/.test(s)) return "Devanagari (Hindi / Marathi)";
    if (/[\u0B80-\u0BFF]/.test(s)) return "Tamil Script";
    if (/[\u0C00-\u0C7F]/.test(s)) return "Telugu Script";
    if (/[\u0980-\u09FF]/.test(s)) return "Bengali Script";
    if (/[\u0A80-\u0AFF]/.test(s)) return "Gujarati Script";
    if (/[\u0C80-\u0CFF]/.test(s)) return "Kannada Script";
    return "Latin (Hinglish / English)";
  }

  /**
   * Layer 2 On-Device Semantic Intent Scorer:
   * Catches subtle, novel social-engineering scripts that avoid classic scam buzzwords
   * by scoring Social-Engineering Triads: (Impersonation/Loss-Fear + Action-Link/Approve + Time-Pressure/Secrecy).
   */
  const SEMANTIC_PILLARS = {
    fearOrAuthority: /(manager|boss|senior|tax|salary|freeze|stuck|atka|रुक जाएगी|अटका|verify|verification|वेरिफिकेशन|व्हेरिफिकेशन|கன்ஃபார்ம்|కన్ఫర్మ్|কনফার্ম|કન્ફર્મ|ಕನ್ಫರ್ಮ್|department|office|ऑफिस)/i,
    actionDemand: /(link|लिंक|લિંક|ಲಿಂಕ್|லிங்கை|లింక్|লিংকে|confirm|approve|click|tap|open|install|scan|forward|share|pin|code|collect)/i,
    pressureOrSecrecy: /(5 minute|five minute|पांच मिनट|पाच मिनिटांत|ஐந்து நிமிடத்தில்|ఐదు నిమిషాల్లో|পাঁচ মিনিটের|પાંચ મિનિટમાં|ಐದು ನಿಮಿಷದಲ್ಲಿ|immediately|right now|don t disturb|mat batana|मत बताइए|कोणालाही सांगू|யாருக்கும்|ఎవరికీ|কাউকে|કોઈને|ಯಾರಿಗೂ)/i
  };

  function analyseSemanticIntent(norm) {
    let hits = 0;
    const cues = [];
    if (SEMANTIC_PILLARS.fearOrAuthority.test(norm)) { hits++; cues.push("authority/loss fear"); }
    if (SEMANTIC_PILLARS.actionDemand.test(norm)) { hits++; cues.push("link/approval demand"); }
    if (SEMANTIC_PILLARS.pressureOrSecrecy.test(norm)) { hits++; cues.push("time/secrecy pressure"); }
    if (hits >= 3) return { boost: 42, cues: cues };
    if (hits === 2 && (SEMANTIC_PILLARS.actionDemand.test(norm) && SEMANTIC_PILLARS.pressureOrSecrecy.test(norm))) return { boost: 26, cues: cues };
    return { boost: 0, cues: [] };
  }

  /**
   * Safe-Context & Negation Shield:
   * Prevents false alarms when families talk ABOUT scam news, receive real
   * in-person bank/police visit invites, receive money from friends, or pay routine expenses.
   */
  const SAFE_ADVISORY_RE = /(news mein|samachar|tv par|खबर में|न्यूज़ में|scam ho rahe|scam chal rahe|thagi ho rahi|fraud ho rahe|ठगी हो रही|स्कैम हो रहे|savdhan rehna|सावधान रहना|bach kar rehna|बच कर रहना|otp mat dena|ओटीपी मत देना|pin mat dena|पिन मत देना|kisi ko otp mat|never share otp|don t share otp|do not share otp|mat share karna otp)/i;
  const SAFE_INPERSON_RE = /(bank branch mein|branch mein|branch aakar|branch par aa|visit.*branch|nearest branch|बैंक ब्रांच में|ब्रांच आ जाइए|police station aa|thane aa jaiye|थाने आ जाइए|office aakar|ऑफिस आकर|passport verification|पासपोर्ट वेरिफिकेशन|collect kar lijiye)/i;
  const SAFE_OUTGOING_RE = /(bhej raha hoon|bhej rahi hoon|भेज रहा हूँ|भेज रही हूँ|wapas bhej|वापस भेज|returning.*money|sending you)/i;
  const SAFE_ROUTINE_EXPENSE_RE = /(hostel|हॉस्टल|mess fees|मेस|school fees|स्कूल फीस|college fees|tuition|ट्यूशन|rent|किराया|kiraya|dinner ke|lunch ke|groceries|राशन|दवाई|dawai)/i;

  function analyseSafeContext(norm, matched, hasExtra) {
    if (hasExtra) return { suppressAll: false, penalty: 0, reasons: [] };

    const groups = {};
    matched.forEach(function (m) { groups[m.group] = true; });
    const hasHard = !!groups.HARD;
    const hasCred = !!groups.CRED;
    const hasRemote = !!groups.REMOTE;
    const hasThreat = !!groups.THREAT;
    const hasSecret = !!groups.SECRET;
    const hasMoney = !!groups.MONEY;
    const hasAuth = !!(groups.AUTH_GOV || groups.AUTH_BANK || groups.AUTH_COURIER);
    const hasFamily = !!groups.FAMILY;
    const hasBait = !!groups.BAIT;

    if (SAFE_ADVISORY_RE.test(norm) && !hasRemote && !hasMoney) {
      return { suppressAll: true, penalty: 100, reasons: ["Advisory / scam-awareness talk detected (Negation Shield active)"] };
    }
    if (SAFE_INPERSON_RE.test(norm) && !hasCred && !hasRemote && !hasMoney && !hasHard && !hasThreat && !hasSecret) {
      return { suppressAll: true, penalty: 60, reasons: ["In-person bank/station visit invite (no OTP, link, or money ask)"] };
    }
    if (SAFE_OUTGOING_RE.test(norm) && !hasCred && !hasRemote && !hasHard && !hasThreat && !hasSecret && !hasAuth) {
      return { suppressAll: true, penalty: 45, reasons: ["Caller is returning/sending YOU money (no QR scan or PIN trap)"] };
    }
    if (hasMoney && !hasCred && !hasRemote && !hasHard && !hasThreat && !hasSecret && !hasAuth && !hasFamily && !hasBait && SAFE_ROUTINE_EXPENSE_RE.test(norm)) {
      return { suppressAll: true, penalty: 40, reasons: ["Routine family expense with zero threat, secrecy, or impersonation"] };
    }
    return { suppressAll: false, penalty: 0, reasons: [] };
  }

  function analyse(text, extra) {
    const t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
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

    const hasExtra = !!(extra && extra.length);
    (extra || []).forEach(function (e) {
      if (!matched.some(function (m) { return m.id === e.id; })) matched.push(e);
    });

    const safeCtx = analyseSafeContext(norm, matched, hasExtra);

    const sem = safeCtx.suppressAll ? { boost: 0, cues: [] } : analyseSemanticIntent(norm);
    if (sem.boost > 0) {
      matched.push({
        id: "semantic_triad",
        group: "THREAT",
        w: sem.boost,
        types: ["remote_access"],
        hi: "सोशल-इंजीनियरिंग पैटर्न (जल्दबाज़ी + लिंक/दबाव)",
        en: "Social-engineering intent (" + sem.cues.join(" + ") + ")",
        mr: "फसवणुकीचा दबाव पॅटर्न",
        ta: "அவசர + லிங்க் மோசடி முறை",
        te: "తొందరపాటు + లింక్ మోసం నమూనా",
        bn: "তাড়াহুড়ো + লিংক প্রতারণার ধরন",
        gu: "ઉતાવળ + લિંક છેતરપિંડી પેટર્ન",
        kn: "ತರಾತುರಿ + ಲಿಂಕ್ ಮೋಸದ ಮಾದರಿ"
      });
    }

    const res = score(matched, spans, safeCtx);
    const t1 = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    const latencyMs = Math.max(0.1, Number((t1 - t0).toFixed(2)));

    res.layer = safeCtx.suppressAll
      ? "Safe-Context & Negation Shield (<5ms)"
      : (sem.boost > 0 ? "Layer 1 Rules + Layer 2 Semantic Intent" : "Layer 1 On-Device Rules (<5ms)");
    res.xray = {
      latencyMs: latencyMs,
      script: detectScript(text),
      rawScore: res._rawScore,
      comboBonus: res._comboBonus,
      combos: res._combos,
      safeContext: safeCtx.reasons,
      safePenalty: safeCtx.penalty,
      semanticCues: sem.cues,
      signals: matched.map(function (m) { return { id: m.id, group: m.group, weight: m.w, label: m.en }; })
    };
    delete res._rawScore;
    delete res._comboBonus;
    delete res._combos;
    return res;
  }

  function score(matched, spans, safeCtx) {
    const groups = {};
    let raw = 0;
    const typeScore = {};

    matched.forEach(function (s) {
      groups[s.group] = true;
      raw += s.w;
      (s.types || []).forEach(function (t) { typeScore[t] = (typeScore[t] || 0) + s.w; });
    });

    const g = function (n) { return !!groups[n]; };
    const authority = g("AUTH_GOV") || g("AUTH_BANK") || g("AUTH_COURIER");
    const pressure = g("THREAT") || g("URGENT") || g("SECRET");

    let comboBonus = 0;
    const combos = [];
    function addCombo(pts, label) { comboBonus += pts; combos.push(label + " (+" + pts + ")"); }

    if (authority && g("MONEY")) addCombo(25, "Authority + Money");
    if ((g("AUTH_GOV") || g("AUTH_COURIER")) && g("THREAT")) addCombo(20, "Gov/Courier + Threat");
    else if (g("AUTH_BANK") && g("THREAT")) addCombo(8, "Bank + Threat");
    if (g("THREAT") && g("MONEY")) addCombo(15, "Threat + Money");
    if (g("SECRET") && (g("MONEY") || g("CRED") || g("THREAT"))) addCombo(20, "Secrecy + Pressure");
    if (g("CRED") && (authority || pressure)) addCombo(15, "OTP/PIN + Authority/Pressure");
    if (g("REMOTE") && (authority || g("MONEY"))) addCombo(15, "Remote/APK + Authority/Money");
    if (g("FAMILY") && g("MONEY")) addCombo(25, "Family Emergency + Money");
    if (g("BAIT") && g("MONEY")) addCombo(20, "Bait + Money");
    if (g("URGENT") && g("MONEY")) addCombo(10, "Urgency + Money");

    const total = Math.min(100, raw + comboBonus);

    if (safeCtx && safeCtx.suppressAll) {
      return {
        score: 0,
        level: "safe",
        type: "generic",
        typeInfo: TYPES.generic,
        matched: [],
        spans: [],
        _rawScore: raw,
        _comboBonus: comboBonus,
        _combos: combos
      };
    }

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
      spans: spans.sort(function (a, b) { return a.start - b.start; }),
      _rawScore: raw,
      _comboBonus: comboBonus,
      _combos: combos
    };
  }

  /** Privacy-first caller number risk analysis (zero phonebook upload). */
  const HIGH_RISK_PREFIXES = [
    { prefix: "+855", label: "Cambodia VoIP / WhatsApp scam corridor (+855)" },
    { prefix: "+92", label: "International spoofed police/lottery corridor (+92)" },
    { prefix: "+84", label: "Foreign VoIP call claiming Indian authority (+84)" },
    { prefix: "+234", label: "High-risk foreign scam prefix (+234)" },
    { prefix: "+62", label: "Foreign WhatsApp scam prefix (+62)" },
    { prefix: "+44", label: "Foreign prefix commonly spoofed on WhatsApp (+44)" }
  ];

  const KNOWN_DEMO_SCAMMERS = {
    "+918920471832": { reports: 0, tag: "Brand-new SIM (0 Truecaller reports) — voice screening critical!" },
    "+919311840219": { reports: 14, tag: "Reported for fake Bank KYC / OTP calls" },
    "+917042198310": { reports: 6, tag: "Reported for AI Voice-Clone relative emergency scam" },
    "+85596441209": { reports: 29, tag: "WhatsApp Video Courier / Digital Arrest syndicate" }
  };

  function normalisePhone(raw) {
    const s = String(raw || "").trim();
    const hasPlus = s.startsWith("+");
    const digits = s.replace(/\D/g, "");
    if (!digits) return "";
    if (hasPlus) return "+" + digits;
    if (digits.length === 10) return "+91" + digits;
    if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
    return "+" + digits;
  }

  function analyseNumber(rawPhone, communityReported) {
    const clean = normalisePhone(rawPhone);
    if (!clean) {
      return { clean: "", risk: "unknown", score: 0, reasons: ["Enter a phone number to check"], truecallerGap: "Voice screening protects you even without knowing the number." };
    }
    const reasons = [];
    let riskScore = 15;
    let communityHits = 0;

    // 1. Check local community escalations (device + session)
    (communityReported || []).forEach(function (entry) {
      if (normalisePhone(entry.callerNumber) === clean) communityHits++;
    });
    if (communityHits > 0) {
      riskScore += 65;
      reasons.push("Flagged by Ruko Shield (" + communityHits + " verified scam escalation" + (communityHits > 1 ? "s" : "") + ")");
    }

    // 2. Known threat feed pattern
    const known = KNOWN_DEMO_SCAMMERS[clean];
    if (known) {
      if (known.reports > 0) {
        riskScore += 55;
        reasons.push(known.tag + " (" + known.reports + " community flags)");
      } else {
        riskScore += 25;
        reasons.push(known.tag);
      }
    }

    // 3. International VoIP / spoof corridor check
    HIGH_RISK_PREFIXES.forEach(function (p) {
      if (clean.startsWith(p.prefix)) {
        riskScore += 50;
        reasons.push(p.label);
      }
    });

    // 4. Non-standard 140/160 telemarketer check vs 10-digit mobile impersonation
    if (/^\+91140/.test(clean)) {
      riskScore += 20;
      reasons.push("TRAI 140 commercial telemarketing series");
    } else if (/^\+91[6-9]\d{9}$/.test(clean) && !reasons.length) {
      reasons.push("Standard 10-digit Indian mobile number — no prior scam history yet");
      reasons.push("Remember: scammers rotate fresh SIMs every 2 hours. Screen by voice!");
    } else if (!reasons.length) {
      riskScore += 30;
      reasons.push("Unverified / non-standard VoIP format — screen with Ruko before trusting");
    }

    riskScore = Math.min(100, riskScore);
    const risk = riskScore >= 65 ? "high" : riskScore >= 35 ? "medium" : "unknown";
    const truecallerGap =
      clean.startsWith("+855") || clean.startsWith("+92")
        ? "Truecaller cannot inspect WhatsApp audio or live voice calls. Ruko listens to what they actually say."
        : "Even if Truecaller shows 'Unknown' or a spoofed bank name, Ruko AI Voice Screener catches the scam live.";

    return { clean: clean, risk: risk, score: riskScore, reasons: reasons, truecallerGap: truecallerGap };
  }

  /** Official Cyber Crime Branch Incident Dossier + Auto-Ack builder (pure & testable). */
  function buildIncidentDossier(verdict, meta) {
    meta = meta || {};
    const now = meta.at ? new Date(meta.at) : new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    const dateTag = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate());
    const rand = meta.caseSuffix || String(Math.floor(1000 + Math.random() * 9000));
    const caseId = "RUKO-1930-" + dateTag + "-" + rand;
    const callerNumber = meta.callerNumber || "Unknown / Speaker Call";
    const channel = meta.channel || "Voice Call";
    const cyberCellEmail = meta.cyberCellEmail || "cybercrime-helpline@gov.in";
    const cyberCellName = meta.cyberCellName || "National Cyber Crime Cell (1930 / Chakshu)";
    const scamNameEn = (verdict && verdict.typeInfo ? verdict.typeInfo.en : TYPES.generic.en);
    const scamNameHi = (verdict && verdict.typeInfo ? verdict.typeInfo.hi : TYPES.generic.hi);
    const flagsEn = (verdict && verdict.matched ? verdict.matched : []).map(function (m) { return m.en; });
    const excerpt = String(meta.transcript || "").trim().slice(0, 360) || "(Voice Q&A verified scam pattern)";

    const emailSubject = "[URGENT SCAM NUMBER] " + callerNumber + " — " + scamNameEn + " | Ref " + caseId;
    const emailBody = [
      "AUTOMATED SCAM CALL INCIDENT ESCALATION (RUKO VOICE SHIELD)",
      "============================================================",
      "Case Reference ID : " + caseId,
      "Timestamp (IST)   : " + now.toLocaleString("en-IN"),
      "Suspect Number    : " + callerNumber,
      "Call Channel      : " + channel,
      "Detected Scam     : " + scamNameEn + " (" + scamNameHi + ")",
      "AI Risk Score     : " + (verdict ? verdict.score : 85) + " / 100 (HIGH CONFIDENCE)",
      "Red Flags Caught  : " + (flagsEn.length ? flagsEn.join(", ") : "Coercive scam script"),
      "",
      "VERBATIM TRANSCRIPT EXCERPT (ON-DEVICE CAPTURE):",
      "\"" + excerpt + "\"",
      "",
      "REQUESTED ACTION:",
      "1. Flag suspect number " + callerNumber + " on Chakshu (Sanchar Saathi) & 1930 Telecom Blocklist.",
      "2. Issue cross-carrier alert to prevent further victims.",
      "",
      "Dispatched via Ruko Voice Call Shield (User-Authorized Auto-Escalation)."
    ].join("\n");

    const ackId = "CCB-ACK-" + rand;
    const cyberAckSubject = "[Demo Preview · B2G 1930 API Ready] Re: " + emailSubject + " (" + ackId + ")";
    const cyberAckBody = [
      "[SIMULATED BRANCH ACK PREVIEW — READY FOR CHAKSHU / 1930 B2G API]",
      "FROM: " + cyberCellName + " <" + cyberCellEmail + ">",
      "ACK ID: " + ackId + " | STATUS: NUMBER FLAGGED FOR IMMEDIATE REVIEW",
      "",
      "Your user-authorized scam-call report for " + callerNumber + " (" + scamNameEn + ") is formatted & ready under Reference " + caseId + ".",
      "• Live Action Today: Tap 'Send Email' to mail real evidence directly, or configure RESEND_API_KEY in .env for instant live dispatch.",
      "• B2G Roadmap: Direct Chakshu (Sanchar Saathi) & 1930 intake API for automated telecom blocklisting.",
      "• Citizen Safety: If any money or OTP was shared, call 1930 immediately."
    ].join("\n");

    const whatsappText =
      "⚠️ RUKO SCAM ALERT!\n" +
      "A suspected \"" + scamNameEn + "\" (" + scamNameHi + ") scam call just came in.\n" +
      "📞 Caller: " + callerNumber + " (" + channel + ")\n" +
      "🛡️ Status: Blocked by Ruko Voice Shield. No OTP or money shared.\n" +
      "🏛️ Cyber Cell Ref: " + caseId + "\n" +
      "Please stay alert & call me if needed. National Cyber Helpline: 1930";

    return {
      caseId: caseId,
      ackId: ackId,
      at: now.getTime(),
      callerNumber: callerNumber,
      channel: channel,
      scamType: verdict ? verdict.type : "generic",
      scamNameEn: scamNameEn,
      scamNameHi: scamNameHi,
      score: verdict ? verdict.score : 85,
      flags: flagsEn,
      excerpt: excerpt,
      cyberCellEmail: cyberCellEmail,
      cyberCellName: cyberCellName,
      emailSubject: emailSubject,
      emailBody: emailBody,
      cyberAckSubject: cyberAckSubject,
      cyberAckBody: cyberAckBody,
      whatsappText: whatsappText
    };
  }

  /** Voice yes/no parser across all 8 Indian languages (HI, EN, MR, TA, TE, BN, GU, KN). */
  function parseYesNo(text) {
    const t = normalise(text);
    const no = /(\bnahi\b|\bnahin\b|\bnai\b|\bna\b|\bno\b|नहीं|नही|नहि|नाही|\bnope\b|बिल्कुल नहीं|कभी नहीं|\bnhi\b|இல்லை|\billai\b|కాదు|\bkaadu\b|না|ના|ಇಲ್ಲ|\billa\b)/.test(t);
    const yes = /(\bhaan\b|\bhan\b|\bha\b|\bhaa\b|\bji\b|\byes\b|\bbilkul\b|हाँ|हां|हा\b|हो|होय|\bजी\b|बिल्कुल|\bsahi\b|सही|\bkaha\b|कहा|\bmanga\b|\bmaanga\b|माँगा|मांगा|मांग|माँग|\bkiya\b|किया|\byeah\b|\byep\b|ஆமாம்|\baama\b|అవును|\bavunu\b|হ্যাঁ|હા|ಹೌದು|\bhoudu\b)/.test(t);
    if (no && !yes) return "no";
    if (yes && !no) return "yes";
    if (yes && no) {
      const iy = Math.max(t.lastIndexOf("haan"), t.lastIndexOf("हाँ"), t.lastIndexOf("हां"), t.lastIndexOf("yes"), t.lastIndexOf("हो"), t.lastIndexOf("હા"), t.lastIndexOf("ಹೌದು"));
      const inn = Math.max(t.lastIndexOf("nahi"), t.lastIndexOf("नहीं"), t.lastIndexOf("नही"), t.lastIndexOf("no"), t.lastIndexOf("नाही"), t.lastIndexOf("ના"), t.lastIndexOf("ಇಲ್ಲ"));
      return inn > iy ? "no" : "yes";
    }
    return null;
  }

  /** Voice commands available during/after an alert AND in Hands-Free Auto-Listen mode. */
  function parseCommand(text) {
    const t = normalise(text);
    if (/(mat bhejo|मत भेजो|cancel|कैंसल|रद्द|don t send|dont send|nahi bhejna|नहीं भेजना)/.test(t)) return "cancel";
    if (/(cyber|साइबर|सायबर|mail|मेल|email|ईमेल|chakshu|चक्षु)/.test(t)) return "cyber";
    if (/(1930|उन्नीस सौ तीस|ek nau teen|एक नौ तीन|helpline|हेल्पलाइन|report|रिपोर्ट|complaint|शिकायत)/.test(t)) return "helpline";
    if (/(family|फैमिली|परिवार|ghar wale|घर वालों|घरवालों|बेटे|बेटी|beta|बेटा|whatsapp|व्हाट्सएप|व्हाट्सऐप|बता दो|batao|bata do)/.test(t) && /(family|फैमिली|परिवार|ghar|घर|beta|बेटा|बेटे|बेटी|whatsapp|व्हाट्सएप|व्हाट्सऐप)/.test(t)) return "family";
    if (/(dobara|दोबारा|phir se|फिर से|repeat|रिपीट|again|एक बार और)/.test(t)) return "repeat";
    if (/(band karo|बंद करो|stop|रुक जाओ|bas|बस|रोको|khatam|खत्म)/.test(t)) return "stop";
    if (/(practice|drill|coach|अभ्यास|सराव|பயிற்சி|సాధన|অনুশীলন|અભ્યાસ|ಅಭ್ಯಾಸ)/.test(t)) return "coach";
    if (/(screen|uthao|उठाओ|answer|जवाब|उचल|பேசட்டும்)/.test(t)) return "screen";
    if (/(ask|poochho|पूछो|पूछें|विचारा|கேள்|అడగండి|জিজ্ঞাসা|પૂછો|ಕೇಳಿ)/.test(t)) return "ask";
    if (/(listen|suno|सुनो|सुनें|ऐका|கேள்|వినండి|শুনুন|સાંભળો|ಆಲಿಸಿ)/.test(t)) return "listen";
    return null;
  }

  return {
    analyse: analyse,
    score: score,
    analyseNumber: analyseNumber,
    normalisePhone: normalisePhone,
    buildIncidentDossier: buildIncidentDossier,
    parseYesNo: parseYesNo,
    parseCommand: parseCommand,
    normalise: normalise,
    TYPES: TYPES,
    SIGNALS: SIGNALS,
    THRESHOLDS: THRESHOLDS,
    LEVELS: LEVELS
  };
});
