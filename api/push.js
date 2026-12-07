// Vercel serverless function: saves or removes a phone's push alert schedule.
//   GET    /api/push  -> { publicKey }  (the VAPID public key, not a secret)
//   POST   /api/push  { subscription, reminders, tz }  -> saves the schedule
//   DELETE /api/push  { endpoint }  -> stops alerts for that phone
// Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and Upstash Redis (see README).

const { store } = require('./_redis');
const { cleanReminders, cleanSubscription, validTimeZone, subId } = require('./_schedule');

const KEY = 'push:subs';
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

function readBody(req) {
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  return body && typeof body === 'object' ? body : {};
}

module.exports = async (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY || '';
  if (req.method === 'GET') {
    if (!publicKey) { res.status(501).json({ error: 'Push alerts are not set up yet.' }); return; }
    res.setHeader('cache-control', 'public, max-age=3600');
    res.status(200).json({ publicKey });
    return;
  }
  if (req.method !== 'POST' && req.method !== 'DELETE') { res.status(405).json({ error: 'Use GET, POST or DELETE' }); return; }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (tooMany(ip)) { res.status(429).json({ error: 'Too many requests. Try again in a minute.' }); return; }
  if (!publicKey || !process.env.VAPID_PRIVATE_KEY) { res.status(501).json({ error: 'Push alerts are not set up yet.' }); return; }
  const redis = store();
  if (!redis) { res.status(501).json({ error: 'No storage connected yet. See the README.' }); return; }

  const body = readBody(req);
  try {
    if (req.method === 'DELETE') {
      if (typeof body.endpoint !== 'string' || !body.endpoint) { res.status(400).json({ error: 'Send { endpoint }' }); return; }
      await redis('HDEL', KEY, subId(body.endpoint));
      res.status(200).json({ ok: true });
      return;
    }
    const subscription = cleanSubscription(body.subscription);
    const reminders = cleanReminders(body.reminders);
    if (!subscription) { res.status(400).json({ error: 'That push subscription is not valid.' }); return; }
    if (!reminders || !reminders.length) { res.status(400).json({ error: 'Send 1 to 3 valid reminders.' }); return; }
    if (!validTimeZone(body.tz)) { res.status(400).json({ error: 'Send a valid time zone, like America/New_York.' }); return; }
    const record = { subscription, reminders, tz: body.tz, lastSent: {}, savedAt: new Date().toISOString() };
    await redis('HSET', KEY, subId(subscription.endpoint), JSON.stringify(record));
    res.status(200).json({ ok: true, reminders: reminders.length });
  } catch (e) {
    console.error('push save failed', e && e.message);
    res.status(502).json({ error: 'Could not save your alerts. Try again.' });
  }
};
