# Ruko · रुको — Your Safe Call Companion for India (Round 3 Finale)

> **Caller ID stops at the number. Ruko listens to the scam.** A warm, mobile-first **Family Voice Guardian** across **8 complete zero-leak Indian languages** with **72 offline studio human-like neural voice clips**, **Hands-Free Auto-Listen Shield**, **Profile & Parent/Elder Mode**, **30-Second Family Voice Coaching Drill**, a **2-Layer Hybrid Scam Engine** (on-device rules + semantic intent + optional Cloud LLM), unified **Phone & WhatsApp Calls + On-Device Contacts**, **Auto/Manual WhatsApp Family Alerts**, and **1930 / Cyber Crime Branch** reporting.

Built for **Scaler × Wispr Flow: Build for Bharat 2026 · Round 3 Finale** (Theme: *Everyday access for all*).

| | |
|---|---|
| **Live HTTPS App (Full AI + Whisper Mic)** | https://ruko-1saw.onrender.com/ (works on **iPhone Safari, Android Chrome, Desktop**) |
| **Static Backup (GitHub Pages)** | https://garimajdh-1209.github.io/ruko/ (offline rules + 72 neural voices) |
| **Run it yourself** | `docker compose up` → open http://localhost:8080 (or `PORT=8080 node server.js`) |
| **Keys needed** | **None.** Works 100% offline-ready with zero `.env` keys. Optional `.env` keys unlock live Layer 3 Cloud LLM (`OPENROUTER_API_KEY` free router, `LLM_BASE_URL`+`LLM_API_KEY` for any hackathon API, or `GEMINI_API_KEY`/`GROQ_API_KEY`/`OPENAI_API_KEY`), universal Whisper mic (`/api/transcribe` via `GROQ_API_KEY`/`OPENAI_API_KEY`/`STT_BASE_URL`), and live email/WhatsApp dispatch (`RESEND_API_KEY`/webhooks). |
| **1-click HTTPS host** | Includes `render.yaml` + `Dockerfile` so judges can test all live server APIs on any iPhone or Android browser. |

---

## Why Ruko Wins Over Truecaller, Airtel Spam & Legacy Caller ID

| Capability | Truecaller | Airtel AI / Carrier Spam | Ruko (Family Voice Guardian) |
|---|---|---|---|
| **Fresh SIM & Spoofed Bank IDs** | Shows *"Unknown"* or spoofed name | Partial network heuristics | **AI Voice Call Screener** interviews unknown callers before you speak |
| **WhatsApp Voice & Video Calls** | 100% blind | 100% blind (encrypted OTT) | **Protects WhatsApp & Mobile calls** live on speaker |
| **During Live Conversations** | Zero protection after pickup | Zero protection after pickup | **2-Layer Hybrid Shield** catches scams in `<3s` & interrupts in **8 Indian neural voices** |
| **AI Voice-Clone Relative Scams** | None | None | Detects *"accident + new number"* & prompts **Family Secret Word** + 1-tap call saved number |
| **Contacts Privacy & UX** | Uploads entire phonebook + ads | Carrier metadata | **On-device Contacts sync only** — never uploaded, ad-free, warm elder-friendly UI |
| **Family & Police Loop** | Manual spam tag only | None | **Auto/Manual WhatsApp Family Shield** + **Cyber Police (1930 / Chakshu) Email & Dossier** |

---

## Key Features (4 Simple Mobile Tabs: `Home` · `Calls` · `Family` · `Safety` + Live Mentor X-Ray)

1. **8 Complete Indian Languages + 72 Offline Human Neural Audio Clips** — 100% zero-leak translated UI, native sample demos, 30-second family coaching drills, and warm studio neural voices (`Swara` Hindi, `NeerjaExpressive` Indian English, `Aarohi` Marathi, `Pallavi` Tamil, `Shruti` Telugu, `Tanishaa` Bengali, `Dhwani` Gujarati, `Sapna` Kannada) bundled in `web/audio/` so audio never sounds robotic and works even if Wi-Fi drops.
2. **3-Layer Hybrid Brain + Safe-Context & Negation Shield (`detector.js` + `/api/analyze-ai`)** —
   - **Layer 1 (`<5ms` on-device):** 14 Indian scam families (Digital Arrest, Bank OTP, UPI Collect/OLX Army QR, Traffic Challan/Parivahan APK, Video Sextortion, Loan-App Contact Harassment, SEBI Stock Traps, Pure Hindi Voice Clones) + 9 combination multipliers.
   - **Safe-Context & Negation Shield (`0/8` false alarms):** Distinguishes scam-awareness news talk (*"Mummy news mein digital arrest scam ho rahe hain, OTP mat dena"*), real in-person bank/police branch visits, outgoing friend repayments, and routine hostel/school fees.
   - **Layer 2 + Layer 3 Hybrid AI:** On-device Social-Engineering Triad scorer catches novel subtle scams with zero buzzwords, plus optional live Gemini/Groq/OpenAI verification in `server.js`.
   - **Live Brain X-Ray Inspector:** Real-time desktop Mentor & Jury companion with sub-5ms signal weights, 6 one-click off-script stress tests, Risks & Fallbacks matrix, and Moat & VC Unit Economics.
3. **Truecaller Replacement (`Calls` tab + 1-Tap Permissions Setup)** — Search bar for Contacts + unknown numbers, **Unified Phone & WhatsApp Recent Calls**, on-device **Contacts Sync** (never uploaded), **Hands-Free Auto-Listen Shield**, **Profile & Parent/Elder Mode**, and **Incoming Call Simulator**.
4. **WhatsApp Family Shield (`Family` tab)** — Pick up to 3 family members directly from synced Contacts + master **Auto-Alert ON/OFF switch** (5s cancelable countdown when ON; 1-tap manual send when OFF) + **Family Secret Word (`KESAR`)**.
5. **Transparent Cyber Police Reporting (`Safety` tab)** — Master **Auto-Report ON/OFF switch**, selectable State/National Cyber Cell email (or custom judge email for live demo), sealed `RUKO-1930-...` evidence dossier, 1-tap **Send Real Email (`mailto:` or live Resend API)**, Copy/JSON export, and clearly labeled **Chakshu / 1930 B2G API preview**.
6. **Honest Production OS Architecture** — Native Android & iOS bypass OS call-audio locks cleanly via **Conditional Call-Forwarding SIP Voice Bridge** + **Pre-UPI Banking SDK** for banks & insurers.

---

## Run & Test

```bash
# Run directly with Node 20+ (zero dependencies, zero .env needed)
PORT=8080 node server.js       # http://localhost:8080

# Or via Docker
docker compose up              # http://localhost:8080

# Run all 58 automated tests (28 core + 18 off-script mentor stress cases + 72 MP3 + 8-lang zero-leak + HTTP APIs)
node --test tests/*.test.js
```

## Repository Layout

```
server.js              zero-dependency Node 20 HTTP server (web/, MP3 audio, /api/analyze-ai, /api/cyber-escalate, /api/whatsapp-alert)
web/
  index.html           mobile-first 4-tab consumer app (Home, Calls, Family, Safety) + 3-Tab Mentor & Jury Live Inspector
  styles.css           warm alabaster Best-UX Light/Dark + Parent/Elder Mode design system (zero emojis)
  icon.svg             custom Shield + Stop-Palm + Voice-Wave brand emblem
  audio/<lang>/*.mp3   72 studio-quality offline Indian Neural voice clips across 8 languages
  js/detector.js       8-language 3-Layer Hybrid detector + Safe-Context Negation Shield + Live X-Ray telemetry + Cyber Dossier
  js/i18n.js           100% zero-leak translated UI strings across HI, EN, MR, TA, TE, BN, GU, KN
  js/speech.js         offline Neural MP3 playback + Web Speech ASR/TTS + live mic waveform + ringtone
  js/demo.js           6 native-language sample demos across all 8 languages (incl. Subtle New Scam AI test)
  js/app.js            mobile-first UI controller, Live Brain X-Ray, 6 1-click Mentor Stress Tests, WhatsApp & Cyber Police workflows
tests/
  detector.test.js     58 automated tests (10/10 off-script scams, 8/8 tricky safe calls, 8 languages, 72 MP3 check, zero-leak audit, live APIs)
docs/
  Ruko-Round3-Pitch-Deck.pptx / .pdf   13-slide Finale Pitch Deck synced to official 2-stage rubric (with live UI screenshots)
  round3-stage-demo-script.md          13 Dec campus finale Stage 1 Mentor + Stage 2 Jury live demo & Q&A playbook
```

## Licence

MIT. Built solo by Garima Gupta for Scaler × Wispr Flow: Build for Bharat 2026.
