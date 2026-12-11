# Ruko · रुको — Your Safe Call Companion for India (Round 3 Finale)

> **Caller ID stops at the number. Ruko listens to the scam.** A warm, mobile-first **Family Voice Guardian** across **8 complete zero-leak Indian languages** with **72 offline studio human-like neural voice clips**, **Hands-Free Auto-Listen Shield**, **Profile & Parent/Elder Mode**, **30-Second Family Voice Coaching Drill**, a **2-Layer Hybrid Scam Engine** (on-device rules + semantic intent + optional Cloud LLM), unified **Phone & WhatsApp Calls + On-Device Contacts**, **Auto/Manual WhatsApp Family Alerts**, and **1930 / Cyber Crime Branch** reporting.

Built for **Scaler × Wispr Flow: Build for Bharat 2026 · Round 3 Finale** (Theme: *Everyday access for all*).

| | |
|---|---|
| **Live prototype** | https://garimajdh-1209.github.io/ruko/ (open in **Chrome / Edge**, allow microphone) |
| **Run it yourself** | `docker compose up` → open http://localhost:8080 (or `PORT=8080 node server.js`) |
| **Keys needed** | **None.** Works 100% offline-ready with zero `.env` keys. Optional `.env` keys unlock live Cloud LLM (`GEMINI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY`) and live email/WhatsApp dispatch (`RESEND_API_KEY` / webhooks). |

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

## Key Features (4 Simple Mobile Tabs: `Home` · `Calls` · `Family` · `Safety`)

1. **8 Complete Indian Languages + 56 Offline Human Neural Audio Clips** — 100% translated UI, native sample demos, and warm studio neural voices (`Swara` Hindi, `NeerjaExpressive` Indian English, `Aarohi` Marathi, `Pallavi` Tamil, `Shruti` Telugu, `Tanishaa` Bengali, `Dhwani` Gujarati, `Sapna` Kannada) bundled in `web/audio/` so audio never sounds robotic and works even if Wi-Fi drops.
2. **2-Layer Hybrid Scam Intelligence (`detector.js` + `/api/analyze-ai`)** —
   - **Layer 1 (`<5ms` on-device):** 12 signal groups, combination scoring, 10 scam types (including **UPI Collect / QR Refund** and **AI Voice-Clone Emergency**).
   - **Layer 2 (Semantic Intent + Optional Cloud LLM):** On-device Social-Engineering Triad scorer catches novel, subtle scams with **zero classic buzzwords**, plus optional live Gemini/Groq/OpenAI verification in `server.js`.
3. **Truecaller Replacement (`Calls` tab + 1-Tap Permissions Setup)** — Search bar for Contacts + unknown numbers, **Unified Phone & WhatsApp Recent Calls**, on-device **Contacts Sync** (uses Android Chrome Contact Picker API where available — never uploaded), and **Incoming Call Simulator**.
4. **WhatsApp Family Shield (`Family` tab)** — Pick up to 3 family members directly from synced Contacts + master **Auto-Alert ON/OFF switch** (5s cancelable countdown when ON; 1-tap manual send when OFF) + **Family Secret Word (`KESAR`)**.
5. **Transparent Cyber Police Reporting (`Safety` tab)** — Master **Auto-Report ON/OFF switch**, selectable State/National Cyber Cell email (or custom judge email for live demo), sealed `RUKO-1930-...` evidence dossier, 1-tap **Send Real Email (`mailto:` or live Resend API)**, Copy/JSON export, and clearly labeled **Chakshu / 1930 B2G API preview**.
6. **Honest Production OS Architecture** — Native Android & iOS bypass OS call-audio locks cleanly via **Conditional Call-Forwarding SIP Voice Bridge** (same proven mechanism as RoboKiller/Truecaller Assistant) + **Pre-UPI Banking SDK** for banks & insurers.

---

## Run & Test

```bash
# 1-command Docker start (Node 20 zero-dependency server, no .env needed)
docker compose up             # http://localhost:8080

# Or run directly with Node 20+
PORT=8080 node server.js

# Run all 39 automated unit + zero-leak 8-language audit + 72 MP3 + HTTP API tests
node --test tests/*.test.js
```

## Repository Layout

```
server.js              zero-dependency Node 20 HTTP server (web/, MP3 audio, /api/analyze-ai, /api/cyber-escalate, /api/whatsapp-alert)
web/
  index.html           mobile-first 4-tab consumer app (Home, Calls, Family, Safety) + light pencil/marker India backdrop + Investor View
  styles.css           warm sunlit Indian Light Mode + Dark Mode design system (zero emojis)
  icon.svg             custom Shield + Stop-Palm + Voice-Wave brand emblem
  audio/<lang>/*.mp3   56 studio-quality offline Indian Neural voice clips across 8 languages
  js/detector.js       8-language 2-Layer Hybrid detector (Rules + Semantic Intent) + caller lookup + Cyber Dossier
  js/i18n.js           100% translated UI strings across HI, EN, MR, TA, TE, BN, GU, KN
  js/speech.js         offline Neural MP3 playback + Web Speech ASR/TTS + live mic waveform + ringtone
  js/demo.js           6 native-language sample demos across all 8 languages (incl. Subtle New Scam AI test)
  js/app.js            mobile-first UI controller, Contacts sync, Auto/Manual WhatsApp & Cyber Police workflows
tests/
  detector.test.js     37 automated tests (8 languages, semantic intent, 56 MP3 check, number lookup, Cyber Dossier, live APIs)
docs/
  Ruko-Round3-Pitch-Deck.pptx / .pdf   12-slide investor & finale pitch deck (100% synced)
  round3-stage-demo-script.md          13 Dec campus finale live demo script & tough VC/Wispr Q&A playbook
```

## Licence

MIT. Built solo by Garima Gupta for Scaler × Wispr Flow: Build for Bharat 2026.
