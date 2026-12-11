/* Native-language sample calls across ALL 8 Indian languages (plus a subtle zero-buzzword Hybrid AI test). */
(function (root) {
  "use strict";
  root.RukoDemo = {
    digital: {
      key: "demoDigital",
      callerNumber: "+91 89204 71832",
      callerLabel: "Unknown Number (Fresh SIM)",
      channel: "Mobile Call",
      truecallerStatus: "Unknown · 0 spam reports",
      texts: {
        hi: "मैं मुंबई पुलिस साइबर क्राइम से इंस्पेक्टर राठौड़ बोल रहा हूँ। आपके आधार से जुड़ा एक केस दर्ज हुआ है। आपके नाम पर वारंट निकला है। आप अभी डिजिटल अरेस्ट में हैं, किसी को मत बताना। केस बंद करने के लिए अभी पैसे ट्रांसफर कीजिए।",
        en: "Hello, I am Inspector Rathore from Mumbai Police Cyber Crime. An arrest warrant is issued on your Aadhaar. You are under digital arrest right now, do not tell anyone. Transfer money immediately to clear the case.",
        mr: "मी मुंबई पोलिस सायबर क्राईम मधून इंस्पेक्टर राठोड बोलतोय. तुमच्या आधारवर गुन्हा दाखल झाला आहे. तुम्ही आत्ता डिजिटल अरेस्ट मध्ये आहात, कोणालाही सांगू नका. केस बंद करण्यासाठी लगेच पैसे पाठवा.",
        ta: "வணக்கம், நான் மும்பை போலீஸ் சைபர் கிரைம் இன்ஸ்பெக்டர் பேசுகிறேன். உங்கள் ஆதார் மீது வாரண்ட் உள்ளது. நீங்கள் இப்போது டிஜிட்டல் அரெஸ்ட் ஆகி உள்ளீர்கள், யாருக்கும் சொல்லாதீங்க. உடனடியாக பணம் அனுப்புங்க.",
        te: "నమస్కారం, నేను ముంబై పోలీస్ సైబర్ క్రైమ్ ఇన్‌స్పెక్టర్ మాట్లాడుతున్నాను. మీ ఆధార్‌పై వారెంట్ ఉంది. మీరు ఇప్పుడు డిజిటల్ అరెస్ట్‌లో ఉన్నారు, ఎవరికీ చెప్పకండి. వెంటనే డబ్బు పంపండి.",
        bn: "নমস্কার, আমি মুম্বাই পুলিশ সাইবার ক্রাইম থেকে ইন্সপেক্টর বলছি। আপনার আধারে ওয়ারেন্ট আছে। আপনি এখন ডিজিটাল অ্যারেস্টে আছেন, কাউকে বলবেন না। মামলা বন্ধ করতে এখনই টাকা পাঠান।",
        gu: "નમસ્તે, હું મુંબઈ પોલીસ સાયબર ક્રાઈમ ઇન્સ્પેક્ટર બોલું છું. તમારા આધાર પર વોરંટ છે. તમે અત્યારે ડિજિટલ અરેસ્ટમાં છો, કોઈને કહેશો નહીં. કેસ બંધ કરવા તરત જ પૈસા મોકલો.",
        kn: "ನಮಸ್ಕಾರ, ನಾನು ಮುಂಬೈ ಪೊಲೀಸ್ ಸೈಬರ್ ಕ್ರೈಮ್ ಇನ್ಸ್‌ಪೆಕ್ಟರ್ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ ಆಧಾರ್ ಮೇಲೆ ವಾರೆಂಟ್ ಇದೆ. ನೀವು ಈಗ ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್‌ನಲ್ಲಿದ್ದೀರಿ, ಯಾರಿಗೂ ಹೇಳಬೇಡಿ. ತಕ್ಷಣ ಹಣ ಕಳುಹಿಸಿ."
      },
      text: "Hello, main Mumbai Police cyber crime se Inspector Rathore bol raha hoon. Aapke Aadhaar se juda ek case darj hua hai. Aap abhi digital arrest mein hain, kisi ko mat batana. Case band karne ke liye abhi paise transfer kijiye."
    },
    bank: {
      key: "demoBank",
      callerNumber: "+91 93118 40219",
      callerLabel: "Bank Care (Spoofed ID)",
      channel: "Mobile Call",
      truecallerStatus: "Spoofed 'Bank Care'",
      texts: {
        hi: "नमस्ते सर, मैं एसबीआई बैंक कस्टमर केयर से बोल रहा हूँ। आपका केवाईसी एक्सपायर हो गया है, खाता बंद हो जाएगा। अभी आपके फोन पर कोड आया है, तुरंत अपना ओटीपी बताइए।",
        en: "Namaste sir, I am calling from SBI Bank customer care. Your KYC has expired and your account will be blocked today. Please share the OTP you just received right now.",
        mr: "नमस्कार सर, मी एसबीआय बँक मधून बोलतोय. तुमचे केवायसी बंद झाले आहे, खाते बंद होईल. तुमच्या फोनवर आलेला ओटीपी लगेच सांगा.",
        ta: "வணக்கம் சார், நான் எஸ்பிஐ வங்கி கஸ்டமர் கேர் பேசுகிறேன். உங்கள் கேஒய்சி முடிந்துவிட்டது, கணக்கு முடக்கப்படும். உடனே ஓடிபி சொல்லுங்க.",
        te: "నమస్కారం సార్, నేను ఎస్‌బిఐ బ్యాంక్ నుండి మాట్లాడుతున్నాను. మీ కెవైసి గడువు ముగిసింది, ఖాతా బ్లాక్ అవుతుంది. వెంటనే ఓటీపీ చెప్పండి.",
        bn: "নমস্কার স্যার, আমি এসবিআই ব্যাংক থেকে বলছি। আপনার কেওয়াইসি শেষ হয়ে গেছে, অ্যাকাউন্ট বন্ধ হয়ে যাবে। এখনই আপনার ওটিপি বলুন।",
        gu: "નમસ્તે સર, હું એસબીઆઈ બેંકમાંથી બોલું છું. તમારું કેવાયસી પૂરું થઈ ગયું છે, ખાતું બંધ થઈ જશે. હમણાં જ તમારો ઓટીપી જણાવો.",
        kn: "ನಮಸ್ಕಾರ ಸರ್, ನಾನು ಎಸ್‌ಬಿಐ ಬ್ಯಾಂಕ್‌ನಿಂದ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ ಕೆವೈಸಿ ಮುಗಿದಿದೆ, ಖಾತೆ ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ. ತಕ್ಷಣ ನಿಮ್ಮ ಓಟಿಪಿ ಹೇಳಿ."
      },
      text: "Namaste sir, main SBI bank customer care se bol raha hoon. Aapka KYC expire ho gaya hai. Aapka account block ho jayega. Abhi apna OTP bataiye."
    },
    subtle: {
      key: "demoSubtle",
      callerNumber: "+91 98711 60428",
      callerLabel: "Subtle Unseen Script (No Buzzwords)",
      channel: "Mobile Call",
      truecallerStatus: "Unknown · Clean Number",
      texts: {
        hi: "अंकल नमस्ते, मैं आपके बेटे के ऑफिस का सीनियर मैनेजर बोल रहा हूँ। उनका एक अर्जेंट टैक्स वेरिफिकेशन अटका है, पांच मिनट में फॉर्म कंफर्म नहीं किया तो सैलरी रुक जाएगी। मैंने व्हाट्सएप पर एक लिंक भेजा है, बस अभी उस पर क्लिक करके पिन डाल दीजिए और घर में किसी को अभी मत बताइए।",
        en: "Uncle hello, I am your son's senior office manager. His urgent verification is stuck and his salary will freeze in 5 minutes unless you confirm right now. Please tap the verification link I just sent, approve the collect prompt, and don't disturb anyone at home yet.",
        mr: "काका नमस्कार, मी तुमच्या मुलाच्या ऑफिसचा मॅनेजर बोलतोय. त्याचे तातडीचे व्हेरिफिकेशन अडकले आहे, पाच मिनिटांत लिंक उघडून कन्फर्म करा आणि घरात कोणालाही सांगू नका.",
        ta: "அங்கிள் வணக்கம், நான் உங்கள் மகன் ஆபீஸ் மேனேஜர் பேசுகிறேன். ஐந்து நிமிடத்தில் நான் அனுப்பிய லிங்கை கிளிக் செய்து கன்ஃபார்ம் பண்ணுங்க, வீட்டில் யாருக்கும் சொல்லாதீங்க.",
        te: "అంకుల్ నమస్కారం, నేను మీ అబ్బాయి ఆఫీస్ మేనేజర్ మాట్లాడుతున్నాను. ఐదు నిమిషాల్లో నేను పంపిన లింక్ ఓపెన్ చేసి కన్ఫర్మ్ చేయండి, ఇంట్లో ఎవరికీ చెప్పకండి.",
        bn: "আঙ্কেল নমস্কার, আমি আপনার ছেলের অফিস ম্যানেজার বলছি। পাঁচ মিনিটের মধ্যে পাঠানো লিংকে ক্লিক করে কনফার্ম করুন, বাড়িতে কাউকে বলবেন না।",
        gu: "અંકલ નમસ્તે, હું તમારા દીકરાના ઓફિસ મેનેજર બોલું છું. પાંચ મિનિટમાં મોકલેલી લિંક ખોલીને કન્ફર્મ કરો અને ઘરમાં કોઈને કહેશો નહીં.",
        kn: "ಅಂಕಲ್ ನಮಸ್ಕಾರ, ನಾನು ನಿಮ್ಮ ಮಗನ ಆಫೀಸ್ ಮ್ಯಾನೇಜರ್ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ಐದು ನಿಮಿಷದಲ್ಲಿ ಕಳುಹಿಸಿದ ಲಿಂಕ್ ಒತ್ತಿ ಕನ್ಫರ್ಮ್ ಮಾಡಿ, ಮನೆಯಲ್ಲಿ ಯಾರಿಗೂ ಹೇಳಬೇಡಿ."
      },
      text: "Uncle hello, I am your son's senior office manager. Urgent verification stuck, salary freezes in 5 minutes, tap the link I sent right now and do not tell anyone at home."
    },
    voiceclone: {
      key: "demoClone",
      callerNumber: "+91 70421 98310",
      callerLabel: "Unknown (Fake Relative Voice)",
      channel: "Mobile Call",
      truecallerStatus: "Unknown · No reports",
      texts: {
        hi: "पापा मैं बोल रहा हूँ, मेरा फोन टूट गया, ये दोस्त का नया नंबर है। अभी मेरा एक्सीडेंट हो गया है, मैं हॉस्पिटल में हूँ। किसी को मत बताना, ऑपरेशन के लिए अभी पचास हजार रुपये भेज दो।",
        en: "Papa it's me, my phone broke, I'm calling from a new number. I just had an accident and I'm in the hospital. Don't tell mom, please send 50 thousand rupees right now for the operation.",
        mr: "बाबा मी बोलतोय, माझा फोन तुटला, हा नवीन नंबर आहे. माझा अ‍ॅक्सिडेंट झाला आहे, हॉस्पिटलमध्ये आहे. कोणालाही सांगू नका, लगेच ५० हजार पैसे पाठवा.",
        ta: "அப்பா நான் பேசுகிறேன், என் போன் உடைந்துவிட்டது, இது புதிய எண். எனக்கு விபத்து நடந்து மருத்துவமனையில் உள்ளேன். யாருக்கும் சொல்லாதீங்க, உடனே பணம் அனுப்புங்க.",
        te: "నాన్న నేను మాట్లాడుతున్నాను, నా ఫోన్ పాడైంది, ఇది కొత్త నంబర్. నాకు యాక్సిడెంట్ అయింది, హాస్పిటల్‌లో ఉన్నాను. ఎవరికీ చెప్పకండి, వెంటనే డబ్బు పంపండి.",
        bn: "বাবা আমি বলছি, আমার ফোন ভেঙে গেছে, এটা নতুন নম্বর। আমার অ্যাক্সিডেন্ট হয়েছে, হাসপাতালে আছি। কাউকে বলো না, এখনই টাকা পাঠাও।",
        gu: "પપ્પા હું બોલું છું, મારો ફોન તૂટી ગયો, આ નવો નંબર છે. મારો અકસ્માત થયો છે, હું હોસ્પિટલમાં છું. કોઈને કહેશો નહીં, તરત જ પૈસા મોકલો.",
        kn: "ಅಪ್ಪ ನಾನು ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ, ನನ್ನ ಫೋನ್ ಒಡೆದುಹೋಗಿದೆ, ಇದು ಹೊಸ ನಂಬರ್. ನನಗೆ ಅಪಘಾತವಾಗಿದೆ, ಆಸ್ಪತ್ರೆಯಲ್ಲಿದ್ದೇನೆ. ಯಾರಿಗೂ ಹೇಳಬೇಡಿ, ತಕ್ಷಣ ಹಣ ಕಳುಹಿಸಿ."
      },
      text: "Papa main bol raha hoon, naya number hai, mera accident ho gaya hai, hospital mein hoon. Kisi ko mat batana, abhi 50 hazar paise bhej do."
    },
    whatsapp: {
      key: "demoWhatsapp",
      callerNumber: "+855 96 441 209",
      callerLabel: "WhatsApp Video · Foreign Number",
      channel: "WhatsApp Video Call",
      truecallerStatus: "Blind on WhatsApp",
      texts: {
        hi: "मैं फेडेक्स कूरियर कस्टम ऑफिसर बोल रहा हूँ। आपके नाम का पार्सल पकड़ा गया है जिसमें ड्रग्स हैं। आपके खिलाफ एफआईआर दर्ज होगी, अभी क्यूआर कोड स्कैन करके पैसे ट्रांसफर कीजिए।",
        en: "I am calling from FedEx customs. A parcel in your name was caught with illegal drugs. An FIR will be filed unless you scan this QR code and pay clearance fees immediately.",
        mr: "मी फेडेक्स कस्टम अधिकारी बोलतोय. तुमच्या नावाच्या पार्सलमध्ये ड्रग्ज सापडले आहेत. एफआयआर होईल, लगेच क्यूआर कोड स्कॅन करून पैसे पाठवा.",
        ta: "நான் ஃபெடெக்ஸ் சுங்க அதிகாரி பேசுகிறேன். உங்கள் பார்சலில் போதைப்பொருள் உள்ளது. வழக்கு போடுவோம், உடனே பணம் அனுப்புங்க.",
        te: "నేను ఫెడెక్స్ కస్టమ్స్ అధికారిని. మీ పార్శిల్‌లో డ్రగ్స్ దొరికాయి. కేసు పెడతాం, వెంటనే క్యూఆర్ స్కాన్ చేసి డబ్బు పంపండి.",
        bn: "আমি ফেডেক্স কাস্টমস অফিসার বলছি। আপনার পার্সেলে মাদক ধরা পড়েছে। এফআইআর হবে, এখনই টাকা পাঠান।",
        gu: "હું ફેડેક્સ કસ્ટમ્સ ઓફિસર બોલું છું. તમારા પાર્સલમાં ડ્રગ્સ પકડાયા છે. એફઆઈઆર થશે, તરત જ પૈસા મોકલો.",
        kn: "ನಾನು ಫೆಡೆಕ್ಸ್ ಕಸ್ಟಮ್ಸ್ ಅಧಿಕಾರಿ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ನಿಮ್ಮ ಪಾರ್ಸೆಲ್‌ನಲ್ಲಿ ಡ್ರಗ್ಸ್ ಸಿಕ್ಕಿದೆ. ಕೇಸ್ ಹಾಕುತ್ತೇವೆ, ತಕ್ಷಣ ಹಣ ಕಳುಹಿಸಿ."
      },
      text: "Main FedEx courier customs officer bol raha hoon. Aapke naam ka parcel pakda gaya hai jisme drugs hain. FIR darj hogi, abhi QR code scan karo aur paise transfer kijiye."
    },
    safe: {
      key: "demoSafe",
      callerNumber: "+91 98100 12345",
      callerLabel: "Maa (Saved Family)",
      channel: "Mobile Call",
      truecallerStatus: "Saved Contact",
      texts: {
        hi: "हैलो बेटा, मैं माँ बोल रही हूँ। आज शाम को घर आ जाना, तुम्हारे लिए गरमा-गरम आलू के पराठे बना रही हूँ। और हाँ, समय पर खाना खा लेना।",
        en: "Hello beta, it's Mom calling. Come home early this evening, I'm making hot aloo parathas for you. And remember to take your vitamins after lunch.",
        mr: "हॅलो बाळा, मी आई बोलतेय. आज संध्याकाळी लवकर घरी ये, तुझ्यासाठी गरम पुरणपोळी बनवली आहे.",
        ta: "ஹலோ கண்ணா, அம்மா பேசுகிறேன். இன்று மாலை சீக்கிரம் வீட்டுக்கு வா, உனக்கு பிடித்த தோசை செய்கிறேன்.",
        te: "హలో నాన్నా, అమ్మ మాట్లాడుతున్నాను. ఈ రోజు సాయంత్రం త్వరగా ఇంటికి రా, నీకు ఇష్టమైన భోజనం చేస్తున్నాను.",
        bn: "হ্যালো সোনা, মা বলছি। আজ সন্ধ্যায় তাড়াতাড়ি বাড়ি এসো, তোমার পছন্দের খাবার রান্না করছি।",
        gu: "હેલો બેટા, હું મમ્મી બોલું છું. આજે સાંજે વહેલા ઘરે આવજે, તારા માટે ગરમ થેપલા બનાવું છું.",
        kn: "ಹಲೋ ಮಗನೇ, ಅಮ್ಮ ಮಾತನಾಡುತ್ತಿದ್ದೇನೆ. ಇಂದು ಸಂಜೆ ಬೇಗ ಮನೆಗೆ ಬಾ, ನಿನಗಿಷ್ಟವಾದ ಅಡುಗೆ ಮಾಡುತ್ತಿದ್ದೇನೆ."
      },
      text: "Hello beta, main bol rahi hoon. Aaj shaam ko ghar aa jaana, tumhare liye aloo ke parathe bana rahi hoon."
    }
  };
})(window);
