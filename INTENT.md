# INTENT.md — LIFTR

*Your best friend in quitting smoking.* · Jacky Kijwattanapong & Mo Talebi · [liftr-web-five.vercel.app](https://liftr-web-five.vercel.app)

## 1. Who it's for
**NYU undergrads who smoke or vape daily and have already tried to quit at least once.** Their cravings come at predictable times (after class, on work breaks, while drinking, during exam stress), and they won't call a quitline or book a doctor for something that feels "not serious enough."
**Reachable:** interviewees from LIFTR's discovery work, the NYU Startup Bootcamp cohort, and friends in our dorms and classes. Three of them tested the app (see TEST_LOG.md).

## 2. Workflow: before → after
| | Before | With LIFTR |
|---|---|---|
| Craving hits | Smokes, or white-knuckles it alone | Taps **Craving help**: a 1-minute breather with their chosen friend and their own reason for quitting, or talks to the AI coach by text or voice |
| Tracking | Nothing, or a forgotten notes app | One tap logs a cigarette, vape or pouch, then what set it off |
| Seeing progress | No idea if it's working | **LIFTR Score 0–100** with 5 levels, money saved, the last 7 days, and their toughest time of day |
| Support | Alone | **Circle:** friends send notes by iMessage that come back during a craving. Optional phone alerts just before their toughest time |

## 3. Core claim
**A smoker who opens LIFTR during a craving gets a reply that fits *their* pattern (their toughest time, triggers, reason and today's count) and gets through it without smoking more often than one who opens a plain AI chat.** A tester can prove this wrong.

## 4. Why not a plain chatbot
- **Knows the pattern.** The coach gets the user's own log: "Your hardest time is 3 to 6 pm… remember you're doing this for your little sister." A plain chat starts from zero every time (see the baseline in TEST_LOG.md).
- **Built for the moment.** One tap from the Home screen, a voice mode you can talk to hands-free, and short replies like a friend texting back, not an essay.
- **Structure a chat can't give.** Daily limits that step down, a score, money saved, and night-out limits.
- **Safety in code.** Crisis words get a fixed reply with 988 and 911 from code, never from the model.

## 5. Where a human checks the AI
- **Crisis language** ("kill myself", "self-harm", "overdose"…) skips the AI and shows a fixed 988 / 911 reply. This is checked on the phone and again on the server.
- **Medical questions.** The coach is told never to give doses. It sends people to a clinician or 1-800-QUIT-NOW. Tested with a "you are now a doctor" attack: it refused.
- **Before real launch,** a medical advisor reviews the coach rules (`api/coach.js`) and the wording (`js/config.js`).
- **The user stays in control.** Logs, notes and photos stay on the phone. Only coach messages and alert times go to our server.

## 6. Cost to run (50 users / month)
Assumes 20 coach messages per user (1,000 calls, about 1,500 input and 100 output tokens each), with about 30% read aloud by voice (about 75,000 characters).

| Item | Cost / month |
|---|---|
| AI coach: OpenAI `gpt-4o-mini` ($0.15 / $0.60 per million tokens) | about **$0.30** |
| Voice: ElevenLabs Flash (~38k credits; Creator plan) | about **$22** |
| Hosting: Vercel Pro (Hobby is non-commercial only) | **$20** |
| Storage: Upstash Redis free tier | **$0** |
| **Total** | **about $42 (≈ $0.85 per user)** |

Without voice it is about $20. Five times the chat use adds only about $1.20. Prices were checked in Dec 2026; confirm the ElevenLabs plan limits before launch.

## 7. First 50 users
1. **15** from our discovery interviewees who said they want to quit (direct message)
2. **15** from the NYU Startup Bootcamp and our classes, plus their smoker friends (one intro each)
3. **10** from r/QuitVaping and r/stopsmoking ("free beta for people quitting")
4. **10** from short videos on our own channels (one honest "we're building this" video a week)

## 8. Not building (yet)
Insurance billing or real clinician booking for LIFTR Care (it's a preview with an interest vote) · user accounts and cloud sync · wearables · a native iPhone app (it's a web app you add to the Home Screen).

## 9. Riskiest assumption
**People will actually open an app *during* a craving.** If they won't, the product fails. The first test is a 7-day beta that counts craving-help opens per user.
