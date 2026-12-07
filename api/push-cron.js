// Vercel Cron job: every 15 minutes, sends the push alerts that are due.
// Vercel calls it with "Authorization: Bearer <CRON_SECRET>". Anyone else is turned away.

const webpush = require('web-push');
const { store } = require('./_redis');
const { dueReminders } = require('./_schedule');

const KEY = 'push:subs';

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) { res.status(401).json({ error: 'Not allowed' }); return; }
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) { res.status(501).json({ error: 'Push alerts are not set up yet.' }); return; }
  const redis = store();
  if (!redis) { res.status(501).json({ error: 'No storage connected yet.' }); return; }

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:contact@liftr.world', pub, priv);

  const all = (await redis('HGETALL', KEY)) || [];
  const now = new Date();
  let sent = 0; let removed = 0; let failed = 0;
  for (let i = 0; i < all.length; i += 2) {
    const id = all[i];
    let record;
    try { record = JSON.parse(all[i + 1]); } catch (e) { await redis('HDEL', KEY, id); removed += 1; continue; }
    let due;
    try { due = dueReminders(record, now); } catch (e) { failed += 1; continue; }
    if (!due.length) continue;
    let gone = false;
    for (const r of due) {
      try {
        await webpush.sendNotification(record.subscription, JSON.stringify({ title: r.title, body: r.body, url: '/#/craving' }), { TTL: 1800 });
        sent += 1;
      } catch (e) {
        // 404 / 410: the phone turned alerts off or the app was removed. Forget it.
        if (e && (e.statusCode === 404 || e.statusCode === 410)) { gone = true; break; }
        failed += 1;
        console.error('push send failed', e && e.statusCode);
      }
      record.lastSent = { ...(record.lastSent || {}), [r.id]: r.dayKey };
    }
    if (gone) { await redis('HDEL', KEY, id); removed += 1; } else await redis('HSET', KEY, id, JSON.stringify(record));
  }
  console.log(JSON.stringify({ event: 'push_cron', subscribers: all.length / 2, sent, removed, failed }));
  res.status(200).json({ sent, removed, failed });
};
