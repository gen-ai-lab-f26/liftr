<div align="center">

<img src="assets/logo.png" alt="LIFTR" width="120">

# LIFTR

**Your best friend in quitting smoking.**

Pick a friend, set your pace, and keep your reason close.

[**Open the app →**](https://liftr-web-five.vercel.app) &nbsp;·&nbsp; [Features](#features) &nbsp;·&nbsp; [Run it](#run-it-locally) &nbsp;·&nbsp; [Deploy](#deploy) &nbsp;·&nbsp; [Privacy](#privacy-and-safety)

[![Tests](https://github.com/gen-ai-lab-f26/liftr/actions/workflows/test.yml/badge.svg)](https://github.com/gen-ai-lab-f26/liftr/actions/workflows/test.yml)
![Platform](https://img.shields.io/badge/platform-web%20%7C%20PWA-6650B0)
![Hosting](https://img.shields.io/badge/hosted%20on-Vercel-0A0E24)

</div>

<p align="center">
  <img src="docs/screenshots/welcome.png" alt="Welcome screen" width="200">
  <img src="docs/screenshots/home.png" alt="Home: your reason, today's count and a check-in" width="200">
  <img src="docs/screenshots/craving.png" alt="Craving help: breathe with your friend and remember why" width="200">
  <img src="docs/screenshots/progress.png" alt="Progress: LIFTR Score, money saved and the last 7 days" width="200">
</p>

<p align="center"><sub>Screens from the built-in demo. Alex, Mia and every number shown are sample data.</sub></p>

## About

LIFTR helps people cut down and quit cigarettes, vapes and nicotine pouches. It's built for the moment a craving hits: one tap opens a breathing exercise with your chosen friend, your own reason for quitting, and an AI coach that knows your toughest times.

It runs in the browser and installs to the phone's Home Screen like an app. There are no accounts, and logs stay on the phone.

## Features

| | |
|---|---|
| **One-tap logging** | Log a cigarette, vape or pouch in one tap, then tag what set it off. No judgment, and a slip never resets your progress. |
| **Craving help** | A one-minute guided breather with your friend, your reason for quitting, and quick ideas when the urge won't pass. |
| **AI coach** | A friend who knows your pace, triggers and toughest time of day. Short, warm replies. Never gives medical doses, and points to 988 or 911 in a crisis. |
| **LIFTR Score** | 0 to 100, with 5 levels from Starting out to Thriving. 100 means smoke-free every day. Recent weeks count most, so one slip only nudges it. |
| **Money saved** | What you've kept in your pocket since day one. |
| **Circle** | Invite supporters by iMessage. They write you a note that comes back when you need it. No app or account for them. |
| **Phone alerts** | Optional nudges just before your toughest times, sent as push alerts at your local time. Private mode keeps the wording neutral. |
| **Night out** | Set a limit before you go, count as you go, and check in the next morning. |
| **LIFTR Care** | A preview of booking a 20-minute video visit with a clinician, plus free help: 1-800-QUIT-NOW and 988. |

## How it works

```
Phone (browser / Home Screen app)              Vercel
┌──────────────────────────────────┐         ┌───────────────────────────────┐
│ index.html, styles.css, js/       │         │ api/coach.js     → Anthropic  │
│ Voice mode plays coach audio      │         │ api/speak.js     → ElevenLabs │
│ Logs, score, notes: localStorage  │ ──────▶ │ api/vote.js      → Upstash    │
│ Photo / video reminder: IndexedDB │         │ api/push.js      → Upstash    │
│ sw.js shows push alerts           │ ◀────── │ api/push-cron.js (every 15 m) │
└──────────────────────────────────┘         └───────────────────────────────┘
```

No build step. The app is plain HTML, CSS and ES modules. The server is five small Vercel functions.

## Run it locally

You need Node 20 or newer.

```sh
git clone https://github.com/gen-ai-lab-f26/liftr.git
cd liftr
npm install
npx vercel dev          # serves the app and the api/ functions
```

Open the printed address and tap **Explore a demo** to load six weeks of sample data. Without any keys, everything works except the live AI coach (it falls back to built-in replies), vote storage and phone alerts.

Run the tests:

```sh
npm test
```

## Deploy

```sh
npx vercel --prod
```

Then add these in **Vercel → Project → Settings → Environment Variables** and redeploy. Copy [`.env.example`](.env.example) for a local `.env`. Never commit real keys.

| Variable | Needed for | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | AI coach | Set a monthly spend limit in the Anthropic console. |
| `OPENAI_API_KEY` | AI coach | Alternative to Anthropic, used only when `ANTHROPIC_API_KEY` is empty. Model: `OPENAI_MODEL` (default `gpt-4o-mini`). |
| `COACH_MODEL` | AI coach | Optional. Default `claude-haiku-5-5`. |
| `ELEVENLABS_API_KEY` | Coach voice | Natural voice for Voice mode. Without it, the phone's built-in voice is used. |
| `ELEVENLABS_VOICE_ID` | Coach voice | Optional. Any voice ID from your ElevenLabs library. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Phone alerts | Make a pair with `npx web-push generate-vapid-keys`. |
| `CRON_SECRET` | Phone alerts | Any long random string. Vercel sends it to the cron job. |
| `VAPID_SUBJECT` | Phone alerts | Optional. Default `mailto:contact@liftr.world`. |
| `VOTES_KEY` | LIFTR Care votes | Password for reading totals at `/api/vote?key=…`. |
| Upstash Redis | Votes and alerts | **Storage → Create Database → Upstash for Redis**, then connect it to the project. |

Phone alerts run on a 15-minute Vercel Cron schedule (see [`vercel.json`](vercel.json)), which needs the Vercel Pro plan. On iPhone, alerts work after **Share → Add to Home Screen** (iOS 16.4 or newer).

## Project structure

```
index.html, styles.css    the page and the design system (brand colours at the top)
manifest.webmanifest      Home Screen app settings
sw.js                     service worker for push alerts
js/
  app.js                  router and event wiring
  onboarding.js           welcome, sign-up steps, supporter pages
  screens.js              Home, Log, Craving help, Coach, Progress
  screens2.js             Circle, Check-ins, LIFTR Care, Night out, Settings
  state.js                limits, money saved, LIFTR Score, patterns
  push.js                 phone alert sign-up
  coach.js, charts.js, media.js, ui.js, config.js
api/
  coach.js                AI coach (Anthropic)
  speak.js                coach voice (ElevenLabs)
  vote.js                 LIFTR Care interest votes
  push.js, push-cron.js   phone alerts
  _schedule.js, _redis.js shared helpers (not routes)
test/                     node --test suites
assets/                   friends, city scenes, icons, fonts
```

## Brand

| Colour | Hex | Used for |
|---|---|---|
| LIFTR purple | `#6650B0` | Buttons, active tab, highlights |
| Deep purple | `#513F90` | Pressed states |
| LIFTR blue | `#2E7AD2` | End of the brand gradient |
| Ink | `#0A0E24` | Text |
| Navy | `#0B0F24` | LIFTR Care, night cards |
| Lavender | `#F3F1F9` | Cards |
| Lilac line | `#D4CEE9` | Borders |

Type is DM Sans (SIL Open Font License, `assets/fonts/OFL.txt`).

## Privacy and safety

- **On the phone only:** logs, score, notes from supporters, and the photo or video reminder.
- **Sent to the server:** coach messages, with the name, reason and today's count, go to Vercel and Anthropic to get a reply. Phone alert times and wording go to Vercel if alerts are turned on. LIFTR Care votes are anonymous.
- LIFTR is a support tool, not medical care. The coach never gives medication doses, and the app always shows 911, 988 and 1-800-QUIT-NOW.
- Before launching to real users, a medical advisor should review the coach rules in `api/coach.js` and the wording in `js/config.js`.

See [SECURITY.md](SECURITY.md) to report a problem.

## Team

- **Jacky Kijwattanapong:** product, design and research
- **Mo Talebi:** engineering

Built for the Gen AI course, NYU, Fall 2026.
