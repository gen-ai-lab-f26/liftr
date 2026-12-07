// Push alerts before tough times. The phone keeps your logs; only the reminder
// times, their wording and the push address are sent to the server.

const STATE_KEY = 'liftr.push';

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** iPhone only allows web push for apps added to the Home Screen. */
export function needsHomeScreen() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return ios && !standalone;
}

export function pushState() {
  try { return JSON.parse(localStorage.getItem(STATE_KEY)) || { on: false }; } catch (e) { return { on: false }; }
}
function setState(s) { localStorage.setItem(STATE_KEY, JSON.stringify(s)); }

export function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function keyBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function api(method, body) {
  const r = await fetch('/api/push', { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let data = {};
  try { data = await r.json(); } catch (e) { /* empty */ }
  if (!r.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}

/**
 * Ask for permission, subscribe, and save the schedule.
 * Must be called from a tap (browsers block the permission prompt otherwise).
 * reminders: [{ id, hour, min, byday?, freq?, title, note }]
 */
export async function enablePush(reminders) {
  if (!pushSupported()) throw new Error('This browser can’t show alerts.');
  if (needsHomeScreen()) throw new Error('On iPhone, add LIFTR to your Home Screen first (Share → Add to Home Screen), then open it from there.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Alerts are blocked. You can allow them in your phone’s settings.');
  const { publicKey } = await api('GET');
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  await api('POST', { subscription: sub.toJSON(), reminders, tz });
  setState({ on: true, ids: reminders.map((r) => r.id), at: new Date().toISOString() });
}

export async function disablePush() {
  const st = pushState();
  setState({ on: false });
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return;
  try { await api('DELETE', { endpoint: sub.endpoint }); } catch (e) { if (st.on) throw e; }
  await sub.unsubscribe().catch(() => {});
}
