# Ruko · रुको: a voice-first scam-call shield for India

> **Before the scam, Ruko (Stop).** Put a suspicious call on speaker, tap one button, and Ruko listens. The moment the caller says something like *"digital arrest"* or *"OTP batao"*, it speaks a warning in Hindi, in time to hang up.

Built for **Build for Bharat · Round 2** (theme: *Everyday access for all*).

| | |
|---|---|
| **Live prototype** | https://garimajdh-1209.github.io/ruko/ (open in **Chrome**, allow the microphone) |
| **Run it yourself** | `docker compose up` then open http://localhost:8080 |
| **Keys needed** | **None.** No `.env`, no accounts, no paid APIs. |

## The problem

Phone scams (fake police / CBI "digital arrest", fake bank KYC, courier-drugs parcels, lottery, "beta in an accident") reach **everyone with a phone**, and the people hurt most are older parents. The victim is on a live call, scared, with no time to Google. Typing a question into an app is impossible at that moment. **The threat arrives as a voice, so the defence has to work by voice.**

India's Ministry of Home Affairs reported about ₹22,848 crore lost to cyber-fraud in 2024 across 19.18 lakh financial-fraud complaints, and "digital arrest" and related cases alone were 1,23,672 in 2024 with about ₹1,935 crore reported lost (MHA replies to Parliament, as reported by Economic Times Government and MHA press releases). The national helpline is **1930**.

## What it does (the one core flow)

1. **Listen mode.** One big button (**कॉल सुनो / Listen to call**). Ruko transcribes the call live in Hindi / Hinglish / English.
2. **Live risk.** Every few words, the on-device detector re-scores the call. Red-flag phrases are highlighted in the transcript and a meter fills.
3. **Spoken warning.**
   - *Careful* → beep + *"सावधान! यह कॉल ठगी जैसी लग रही है…"*
   - *Scam* → full-screen red alert and a spoken warning that names the scam type: *"रुको! यह ठगी है। पुलिस या सीबीआई फोन पर कभी गिरफ्तार नहीं करती… कॉल काट दीजिए… 1930 पर रिपोर्ट कीजिए।"*
4. **Hands-free commands during the alert.** Say *"रुको, परिवार को बताओ"* (opens a ready WhatsApp message to family) or *"रुको, 1930"* (dials the helpline) or *"रुको, दोबारा बोलो"*. The wake word `रुको` stops a scammer's own words from triggering actions.
5. **Ask mode (पूछो).** If the call is already over, say what happened. Ruko asks up to 3 short yes / no questions by voice (*"क्या उन्होंने OTP माँगा?"*), then gives a spoken verdict.

Everything also works **without a microphone** through three demo calls (digital arrest, bank OTP, and a *safe* call from Mom, to show it does not cry wolf) and a type-to-check box.

## Voice-first design

- The main action is **one tap, then speech in, speech out**. No forms, no typing.
- Replies are **short and spoken** (Hindi `hi-IN` by default, English `en-IN` optional).
- Ruko **mutes its own listening while it speaks**, so it never hears itself.
- Yes / no answers are parsed from natural Hindi / Hinglish ("haan", "हाँ", "nahi", "नहीं", "ji", "bilkul").

## When things go wrong

| Situation | What Ruko does |
|---|---|
| Noise / low confidence | Re-asks once in speech (*"ठीक से सुनाई नहीं दिया"*), then shows big **हाँ / नहीं** buttons or a text box |
| Accents and spelling variants | The recogniser returns Devanagari or Latin; the detector knows both scripts and many spellings (ओटीपी / OTP / o t p, सीबीआई / CBI) |
| Hindi-English mixing | One detector handles Hindi, Hinglish and English in the same sentence |
| Mic blocked / no network | Clear message, plus demo calls and typing keep working |
| Unsupported browser (no speech API) | Banner explains: open in Chrome; demo and typing still work |
| Silent stretches of a long call | Listening restarts itself automatically |
| False alarm risk | A normal family call stays **green** (see `tests/`); a single weak word never triggers the red alert |

## How detection works

`web/js/detector.js` is a pure function (`text → verdict`) built on three ideas:

1. **Signals** in 12 groups (authority, threat, urgency, secrecy, OTP/PIN, remote-access app, money, bait, family emergency, and hard signals such as "digital arrest").
2. **Combinations score higher than any single word** (e.g. *authority + money*, *secrecy + threat*, *OTP + pressure*).
3. **Eight scam types** (digital arrest, bank/KYC/OTP, courier-parcel, lottery, remote-access, relative-emergency, fake job/investment, utility cut-off), each with a plain-language reason spoken back.

It runs fully **on the device**. No transcript is uploaded by Ruko.

## Run it

```bash
docker compose up          # http://localhost:8080  (no .env needed)
```

Or without Docker: serve the `web/` folder with any static server (microphone needs `localhost` or HTTPS), for example `cd web && python3 -m http.server 8080`.

Run the detector tests (Node 18+):

```bash
node --test tests/
```

## Dependencies (and honest limits)

| Dependency | Used for | Cost | Risk |
|---|---|---|---|
| Browser Web Speech API (`SpeechRecognition`) | Voice → text | Free | Best in Chrome (Android / desktop). In Chrome the audio is processed by Google's speech service, so it needs internet. Roadmap: on-device / Bhashini ASR. |
| Browser `speechSynthesis` | Text → voice | Free | Voice quality depends on the phone's installed Hindi voice. |
| nginx (Docker) | Serves static files | Free | None. |

Limits: rule-based detection can miss a brand-new script and cannot recognise a cloned voice by itself; Ruko warns, it never blocks calls. Android does not let web apps tap into the phone-call audio directly, so the prototype listens through the **speaker**; a native Android build would use the call-screening API.

## Repository layout

```
web/            static app (index.html, styles.css, js/)
  js/detector.js    scam scoring engine (pure, tested)
  js/speech.js      speech in / out wrapper
  js/app.js         screens, guard mode, ask mode, alert, voice commands
  js/i18n.js        Hindi + English strings and spoken replies
  js/demo.js        scripted demo calls
tests/          node:test cases (scam, safe, careful, yes/no, commands)
docs/           pitch deck, demo-video script
Dockerfile, docker-compose.yml, nginx.conf, .env.example
```

## Licence

MIT. Built solo by Garima Gupta for Build for Bharat 2026.
