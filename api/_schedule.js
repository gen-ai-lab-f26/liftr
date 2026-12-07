// Pure helpers for push reminders: validating what the phone sends, and deciding what is due.
// Kept free of network calls so they can be tested with `node --test`.

const crypto = require('crypto');

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const MAX_REMINDERS = 3;
const WINDOW_MIN = 15; // the cron runs every 15 minutes

function cleanText(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function validTimeZone(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
}

/** Returns a clean reminder list, or null if the input is not usable. */
function cleanReminders(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const r of list.slice(0, MAX_REMINDERS)) {
    if (!r || typeof r !== 'object') return null;
    const id = typeof r.id === 'string' && /^[a-z0-9-]{1,24}$/i.test(r.id) ? r.id : '';
    const hour = Number(r.hour);
    const min = Number(r.min);
    if (!id || !Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(min) || min < 0 || min > 59) return null;
    let days;
    if (r.freq === 'DAILY') days = DAY_CODES.slice();
    else {
      days = String(r.byday || '').split(',').map((d) => d.trim().toUpperCase()).filter((d) => DAY_CODES.includes(d));
      if (!days.length) return null;
    }
    const title = cleanText(r.title, 80);
    if (!title) return null;
    out.push({ id, hour, min, days: [...new Set(days)], title, body: cleanText(r.note, 140) });
  }
  return out;
}

/** Push subscriptions come from the browser. Only accept known push services over https. */
function cleanSubscription(sub) {
  if (!sub || typeof sub !== 'object' || typeof sub.endpoint !== 'string') return null;
  let u;
  try { u = new URL(sub.endpoint); } catch (e) { return null; }
  if (u.protocol !== 'https:' || sub.endpoint.length > 1000) return null;
  const okHost = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/i;
  if (!okHost.test(u.hostname)) return null;
  const k = sub.keys || {};
  const b64 = /^[A-Za-z0-9_-]{16,200}={0,2}$/;
  if (!b64.test(k.p256dh || '') || !b64.test(k.auth || '')) return null;
  return { endpoint: sub.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
}

function subId(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
}

/** Local wall-clock parts for `date` in `tz`. */
function localParts(date, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short',
  });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    dayKey: `${p.year}-${p.month}-${p.day}`,
    day: DAY_CODES[['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)],
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

/**
 * Which reminders are due for one subscriber right now.
 * A reminder is due if its time fell within the last WINDOW_MIN minutes (local time),
 * today is one of its days, and it has not already been sent today.
 */
function dueReminders(record, now = new Date()) {
  const cur = localParts(now, record.tz);
  // A reminder late in the evening (say 11:55 pm) is caught just after midnight,
  // so also look at yesterday when the window crosses midnight.
  const prev = localParts(new Date(now.getTime() - WINDOW_MIN * 60000), record.tz);
  const views = [{ parts: cur, minutes: cur.minutes }];
  if (prev.dayKey !== cur.dayKey) views.push({ parts: prev, minutes: cur.minutes + 1440 });
  const sent = record.lastSent || {};
  const out = [];
  for (const r of record.reminders) {
    const at = r.hour * 60 + r.min;
    const hit = views.find((v) => r.days.includes(v.parts.day) && v.minutes >= at && v.minutes < at + WINDOW_MIN && sent[r.id] !== v.parts.dayKey);
    if (hit) out.push({ ...r, dayKey: hit.parts.dayKey });
  }
  return out;
}

module.exports = { cleanReminders, cleanSubscription, validTimeZone, subId, localParts, dueReminders, WINDOW_MIN, MAX_REMINDERS };
