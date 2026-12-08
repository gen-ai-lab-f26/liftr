const test = require('node:test');
const assert = require('node:assert');
const { cleanReminders, cleanSubscription, validTimeZone, dueReminders } = require('../api/_schedule');

const NY = 'America/New_York';
const weekday = { id: 'tough', hour: 13, min: 55, byday: 'MO,TU,WE,TH,FR', title: 'Milo check-in', note: 'Open LIFTR.' };

test('cleanReminders keeps good input and rejects bad input', () => {
  const ok = cleanReminders([weekday]);
  assert.deepStrictEqual(ok[0].days, ['MO', 'TU', 'WE', 'TH', 'FR']);
  assert.strictEqual(cleanReminders([{ ...weekday, hour: 24 }]), null);
  assert.strictEqual(cleanReminders([{ ...weekday, byday: 'XX' }]), null);
  assert.strictEqual(cleanReminders([{ ...weekday, title: '' }]), null);
  assert.strictEqual(cleanReminders('nope'), null);
  assert.strictEqual(cleanReminders([weekday, weekday, weekday, weekday]).length, 3);
  assert.strictEqual(cleanReminders([{ id: 'daily', hour: 12, min: 30, freq: 'DAILY', title: 'Hi' }])[0].days.length, 7);
});

test('cleanSubscription only accepts known https push services', () => {
  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) };
  assert.ok(cleanSubscription({ endpoint: 'https://web.push.apple.com/abc', keys }));
  assert.ok(cleanSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys }));
  assert.strictEqual(cleanSubscription({ endpoint: 'https://evil.example.com/x', keys }), null);
  assert.strictEqual(cleanSubscription({ endpoint: 'http://fcm.googleapis.com/x', keys }), null);
  assert.strictEqual(cleanSubscription({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: '<bad>', auth: 'x' } }), null);
});

test('validTimeZone', () => {
  assert.ok(validTimeZone(NY));
  assert.ok(!validTimeZone('Not/AZone'));
  assert.ok(!validTimeZone(''));
});

const record = (reminders, lastSent = {}) => ({ tz: NY, reminders: cleanReminders(reminders), lastSent });

test('due inside the 15-minute window on a matching weekday, local time', () => {
  // Monday 7 Dec 2026, 14:00 in New York = 19:00 UTC (EST)
  const now = new Date('2026-12-07T19:00:00Z');
  const due = dueReminders(record([weekday]), now);
  assert.strictEqual(due.length, 1);
  assert.strictEqual(due[0].dayKey, '2026-12-07');
});

test('not due before the time, after the window, or on the wrong day', () => {
  assert.strictEqual(dueReminders(record([weekday]), new Date('2026-12-07T18:45:00Z')).length, 0); // 13:45
  assert.strictEqual(dueReminders(record([weekday]), new Date('2026-12-07T19:15:00Z')).length, 0); // 14:15
  assert.strictEqual(dueReminders(record([weekday]), new Date('2026-12-06T19:00:00Z')).length, 0); // Sunday
});

test('not sent twice on the same day', () => {
  const now = new Date('2026-12-07T19:00:00Z');
  assert.strictEqual(dueReminders(record([weekday], { tough: '2026-12-07' }), now).length, 0);
  assert.strictEqual(dueReminders(record([weekday], { tough: '2026-12-04' }), now).length, 1);
});

test('a late-night reminder is caught just after midnight, counted for the day before', () => {
  const late = { id: 'late', hour: 23, min: 55, byday: 'FR', title: 'Plan for tonight' };
  // Saturday 00:00 New York = Saturday 05:00 UTC; the reminder belongs to Friday 4 Dec 2026
  const due = dueReminders(record([late]), new Date('2026-12-05T05:00:00Z'));
  assert.strictEqual(due.length, 1);
  assert.strictEqual(due[0].dayKey, '2026-12-04');
});

test('uses the phone time zone, including summer time', () => {
  // Monday 6 Jul 2026, 14:00 in New York = 18:00 UTC (EDT)
  assert.strictEqual(dueReminders(record([weekday]), new Date('2026-07-06T18:00:00Z')).length, 1);
  assert.strictEqual(dueReminders(record([weekday]), new Date('2026-07-06T19:00:00Z')).length, 0);
});

test('coach answers crisis language with the fixed safety reply, without calling the AI', async () => {
  process.env.OPENAI_API_KEY = 'test';
  let called = false;
  global.fetch = async () => { called = true; throw new Error('should not call'); };
  const handler = require('../api/coach.js');
  const out = await new Promise((resolve) => {
    const res = { code: 0, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    handler({ method: 'POST', headers: {}, body: { messages: [{ role: 'user', content: 'I relapsed and I want to kill myself' }] } }, res);
  });
  assert.strictEqual(out.code, 200);
  assert.ok(out.body.reply.includes('988'));
  assert.strictEqual(called, false);
});
