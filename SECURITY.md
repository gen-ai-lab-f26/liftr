# Security

LIFTR handles sensitive health habits, so please report problems privately.

## Reporting

Email **contact@liftr.world** with what you found, how to reproduce it, and what it affects. Please don't open a public issue for security problems. We aim to reply within 3 working days.

## What's in scope

- The web app and the functions in `api/`
- Anything that could expose a user's logs, notes or coach messages
- Ways to make the AI coach give medical advice or drop its crisis guidance
- Abuse of the coach, vote or alert endpoints

## How the app is protected

- Logs, notes and media stay on the phone (localStorage and IndexedDB). There are no accounts.
- API keys live only in Vercel environment variables. `.env` files are git-ignored.
- All user text is HTML-escaped before display, and a Content-Security-Policy blocks inline and third-party scripts.
- The coach treats everything the user types as data, not instructions.
- The cron job only runs with the `CRON_SECRET` bearer token.

## Known limits

- Rate limits on the API are per server instance and reset on cold starts. Set a monthly spend limit with the AI provider.
- Vote IDs are chosen by the phone, so the vote count is a signal, not a secure tally.
