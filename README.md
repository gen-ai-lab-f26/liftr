# LIFTR web app

Your best friend in quitting smoking. A phone-first web app you can host on Vercel for free.

## Put it online (about 5 minutes)

**Option A: drag and drop (no code tools)**
1. Unzip this folder.
2. Make a free GitHub account, create a new repository and upload everything in this folder (keep the folder structure).
3. Go to vercel.com, sign in with GitHub, click **Add New → Project**, pick the repository.
4. Framework preset: **Other**. Leave the build settings empty. Click **Deploy**.

**Option B: from a terminal**
```
npx vercel          # first time: answer the questions, preview link
npx vercel --prod   # live link
```

You get a link like `liftr-yourname.vercel.app`. Open it on your phone, tap **Share → Add to Home Screen**, and it works like an app.

Tip: for the nicest link previews in iMessage, open `index.html` and change `content="assets/og.jpg"` to your full link, like `https://liftr-yourname.vercel.app/assets/og.jpg`.

## Turn on the AI coach (optional)

The Coach tab is your friend as an AI coach. Without a key, it still answers with built-in replies.

1. Get an API key at console.anthropic.com (set a monthly spend limit there).
2. In Vercel: **Project → Settings → Environment Variables**, add `ANTHROPIC_API_KEY` = your key.
3. Redeploy (Deployments → ⋯ → Redeploy).

Optional settings: `COACH_MODEL` (default `claude-haiku-5-5`) and `ANTHROPIC_VERSION` (default `2026-10-21`).
The key stays on the server. The app never shows it.

## Count the LIFTR Care votes (optional)

"Talk to a professional" opens a booking preview, then asks "Interested in LIFTR Care?" with Yes / No. To count the answers:

1. In Vercel: **Project → Storage → Create Database → Upstash for Redis** (free plan), then **Connect** it to this project.
2. **Settings → Environment Variables**: add `VOTES_KEY` = any password you choose.
3. Redeploy.
4. See the results any time: `https://your-link.vercel.app/api/vote?key=YOUR_PASSWORD`
   You get something like `{"yes": 12, "no": 3, "total": 15, "yesShare": "80%"}`.

Each phone counts once, and changing an answer replaces it. Votes are anonymous. Before storage is connected, each vote still shows in **Vercel → Logs** as `care_vote`.

## Brand colors (from the LIFTR pitch deck)

| Color | Hex | Used for |
|---|---|---|
| LIFTR purple | `#6650B0` | Buttons, active tab, highlights |
| Deep purple | `#513F90` | Pressed states, pill ends |
| LIFTR blue | `#2E7AD2` | End of the brand gradient |
| Ink | `#0A0E24` | Text |
| Navy | `#0B0F24` | LIFTR Care, night cards |
| Lavender | `#F3F1F9` | Cards |
| Lilac line | `#D4CEE9` | Borders |

They live at the top of `styles.css`. The town pictures are in `assets/city/`.

## Good to know

| Topic | How it works now |
|---|---|
| User data | Logs are saved on each person's own phone (no accounts). Coach messages (with the name, reason and today's count) go to the server and to Anthropic to get a reply. Phone alert times go to the server if alerts are turned on. Clearing the browser deletes the rest. Settings has "Download my data". |
| Photo / video reminder | Stays on the phone. Never uploaded. |
| Inviting a supporter | Sends an iMessage with a link. They write one note, it comes back to you by iMessage, you tap **Save**. No app or account for them. |
| iPhone home-screen app | iPhone keeps home-screen apps separate from Safari. If a note link opens in Safari, tap **Copy note**, then in LIFTR go to **Circle → Paste a note**. |
| Reminders before tough times | Added to the phone's calendar (max 2 a week). Real push alerts need a server and a database, a good next step. |
| LIFTR Care | A booking preview, then a Yes / No interest vote (see above). "How LIFTR Care works" explains the service. Free help links: 1-800-QUIT-NOW and 988. |
| Demo | "Explore a demo" on the first screen loads 6 weeks of sample data. |

## Before you launch to real users

- Have your medical advisor review the wording in `js/config.js` (the patch answer) and the coach rules in `api/coach.js`.
- Change the Care email or status in `js/config.js` if needed.
- LIFTR is a support tool, not medical care. Keep the 911 and 988 lines in place.

## Files

- `index.html`, `styles.css`: the page and the design system
- `js/app.js`: screen switching
- `js/onboarding.js`: welcome, the 3 sign-up steps, the supporter pages
- `js/screens.js`: Home, Log, Craving help, Coach, Progress
- `js/screens2.js`: Circle, Check-ins, LIFTR Care, Night out, Settings
- `js/state.js`: limits, money saved, LIFTR Score, patterns
- `api/coach.js`: the AI coach (runs on Vercel)
- `api/vote.js`: counts the LIFTR Care interest votes (runs on Vercel)
- `assets/`: friends, logo, icons

## Phone alerts (push reminders)

Check-ins → **Phone alerts → Turn on** sends the nudges shown above as real alerts, so no calendar file is needed.

- **iPhone:** works only after **Share → Add to Home Screen** (iOS 16.4 or newer), opened from the Home Screen icon.
- **What leaves the phone:** only the reminder times, their wording (neutral words in private mode), the phone's time zone and its push address. Logs stay on the phone.
- **Setup in Vercel** (Settings → Environment Variables), then redeploy:
  - `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`: make a pair with `npx web-push generate-vapid-keys`.
  - `CRON_SECRET`: any long random string. Vercel sends it to `/api/push-cron`.
  - Optional `VAPID_SUBJECT` (default `mailto:contact@liftr.world`).
  - Upstash Redis connected (same database as the votes).
- **Timing:** `vercel.json` runs `/api/push-cron` every 15 minutes, so an alert arrives within 15 minutes after its time. Cron jobs this frequent need the Vercel Pro plan; the Hobby plan only allows once a day.
- Run the scheduler tests with `npm test`.
