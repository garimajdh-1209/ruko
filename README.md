# Ruko · रुको (v2) — Beyond Caller ID: India's Voice Call Shield

> **Caller ID stops at the number. Ruko listens to the scam.** Put any unknown mobile or WhatsApp call on speaker (or let Ruko's AI Voice Screener answer first). Ruko catches scams live across **6 Indian languages**, alerts your family on **WhatsApp (Auto or Manual)**, and **automatically escalates the suspect number to the Cyber Crime Branch (1930 / Chakshu)** with a timestamped evidence dossier.

Built for **Scaler × Wispr Flow: Build for Bharat 2026 · Round 3 Finale** (Theme: *Everyday access for all*).

| | |
|---|---|
| **Live prototype** | https://garimajdh-1209.github.io/ruko/ (open in **Chrome / Edge**, allow microphone) |
| **Run it yourself** | `docker compose up` → open http://localhost:8080 |
| **Keys needed** | **None.** Works completely without `.env`, accounts, or paid APIs. Optional webhook/SMTP vars unlock live cloud dispatch. |

---

## Why Ruko Replaces Truecaller

| Dimension | Truecaller (Legacy Caller ID) | Ruko v2 (Voice Call Intelligence) |
|---|---|---|
| **Before pickup** | Checks number against static spam list — fails on fresh SIMs & spoofed bank IDs | **AI Voice Call Screener**: answers unknown callers, asks who's calling & why, flags risk before you speak |
| **WhatsApp & Video Calls** | 100% blind | **Works on every channel** (mobile speaker + WhatsApp audio/video) |
| **During the call** | Zero protection once answered | **Live Voice Shield**: highlights red flags word-by-word, speaks urgent warnings in **6 Indian languages** in <3s |
| **Privacy** | Uploads entire contact book + ad-heavy UI | **100% on-device detection**, zero contact upload, zero accounts, ad-free |
| **Family & Police Action** | Manual spam tag only | **Auto/Manual WhatsApp Family Shield** + **Automated Cyber Crime Branch Escalation & Dossier Mail** + **Family Safe Word** |

---

## What's New in Round 3 (v2)

1. **AI Voice Call Screener & Incoming Call Simulator (`Screen` tab)** — Live side-by-side proof showing Truecaller showing *"Unknown · 0 spam reports"* or *"Blind on WhatsApp"* while Ruko intercepts, speaks to the caller, and stops the scam live. Includes **Privacy-First Caller Number Risk Lookup** (VoIP/spoof corridor checks + local community radar, zero phonebook upload).
2. **WhatsApp Family Shield with Auto / Manual Toggle (`Family` tab)** — Save up to 3 trusted family contacts + big **Auto-Deliver ON/OFF switch**:
   - **Auto ON:** On a Red Scam Alert, a 5-second cancelable countdown runs (tap or say *"Ruko, mat bhejo"* to cancel) → auto-delivers the alert (scam type, caller number, Cyber Cell ref) to your primary WhatsApp contact and logs a delivery receipt.
   - **Auto OFF (Manual Mode):** Auto-send is disabled; user controls sending via a 1-tap **"Send WhatsApp to Family"** button or voice command (*"Ruko, parivar ko batao"*).
3. **Automated Cyber Crime Branch Escalation & Branch Mail (`Cyber Cell` tab)** — Dedicated **Auto-Escalate ON/OFF switch** + selectable State / National Cyber Cell target (National 1930 / Chakshu, Delhi IFSO, Mumbai, Bengaluru CEN, Hyderabad, or custom live test email):
   - Seals a structured **Incident Dossier** (`RUKO-1930-YYYYMMDD-XXXX`) with suspect number, timestamp, AI risk score, flagged transcript excerpt, and red flags.
   - Dispatches via the built-in Node relay (`/api/cyber-escalate`, supporting optional Resend/Webhook live email in `.env`) or 1-tap `mailto:` + Chakshu copy / JSON evidence export in static mode, and logs an automated **Cyber Branch Acknowledgement Receipt**.
4. **Anti-AI Voice-Clone Family Safe Word** — Family sets a secret word (e.g., `KESAR`). When Ruko hears a *"beta in accident / new number / send money"* deepfake script, it warns out loud to ask the Safe Word and shows a 1-tap button to call their real saved number.
5. **6 Indian Languages + 10 Scam Categories** — Hindi, English, Marathi, Tamil, Telugu, and Bengali (plus Hinglish/code-mixed speech), covering Digital Arrest, Bank KYC/OTP, **UPI Collect / QR Refund**, Courier Drugs, Remote Access (AnyDesk/APK), **AI Voice-Clone Relative Emergency**, Lottery, Fake Job/Investment, and Utility Cut-off.
6. **Redesigned High-Trust Consumer UI & Custom SVG Brand** — Custom Shield + Stop-Palm + Soundwave SVG logo, Plus Jakarta Sans + Noto Sans Devanagari typography, Light Mode default (readable for 55+ parents & auditorium projectors) + Dark Mode toggle, 16-bar live audio waveform, and responsive 3-column desktop stage view + mobile bottom tab bar.

---

## Run & Test

```bash
# 1-command start (Node 20 zero-dependency server + live API relays, no .env needed)
docker compose up             # http://localhost:8080

# Or run directly with Node 20+
PORT=8080 node server.js

# Run all 34 automated unit + HTTP API tests
node --test tests/*.test.js
```

## Repository Layout

```
server.js              zero-dependency Node 20 HTTP server (static web/ + /api/cyber-escalate + /api/whatsapp-alert)
web/
  index.html           4-tab consumer app (Shield, Screen, Family, Cyber Cell) + desktop stage telemetry rail
  styles.css           Light + Dark high-trust design system
  icon.svg             custom Shield + Stop-Palm + Voice-Wave brand emblem
  js/detector.js       6-language, 10-scam-type on-device engine + number risk analyser + Cyber Dossier builder
  js/i18n.js           Hindi, English, Marathi, Tamil, Telugu, Bengali UI & spoken warnings
  js/speech.js         Web Speech ASR/TTS + Web Audio live mic waveform + incoming ringtone
  js/demo.js           5 live stage demos (Digital Arrest, Spoofed Bank, AI Voice Clone, WhatsApp Scam, Safe Mom)
  js/app.js            UI controller, AI Call Screener, Auto/Manual WhatsApp & Cyber Branch workflows
tests/
  detector.test.js     34 automated tests (scam, safe, 6 languages, UPI, number lookup, Cyber Dossier, server API)
docs/
  Ruko-Round3-Pitch-Deck.pptx / .pdf   Round 3 investor & finale pitch deck
  round3-stage-demo-script.md          13 Dec campus finale live demo script & judge Q&A playbook
```

## Licence

MIT. Built solo by Garima Gupta for Scaler × Wispr Flow: Build for Bharat 2026.
