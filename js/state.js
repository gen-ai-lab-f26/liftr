// App state, saved on this phone. All the math for limits, money, score and patterns lives here.
const KEY = 'liftr.v1';
const DAY = 86400000;

export const FRIENDS = [
  { id: 'chill', label: 'Chill', title: 'The Chill One', trait: 'Easygoing. One day at a time.' },
  { id: 'smart', label: 'Smart', title: 'The Smart One', trait: 'Curious. Loves the science of quitting.' },
  { id: 'cheer', label: 'Cheerleader', title: 'The Cheerleader', trait: 'Celebrates every win.' },
  { id: 'caring', label: 'Caring', title: 'The Caring One', trait: 'Checks in and really listens.' },
  { id: 'sporty', label: 'Sporty', title: 'The Sporty One', trait: 'Turns cravings into movement.' },
  { id: 'wise', label: 'Wise', title: 'The Wise One', trait: 'Patient on the hard days.' },
];

export const REASONS = [
  { id: 'health', label: 'Health and fitness', phrase: 'your health', icon: 'heart' },
  { id: 'family', label: 'Family', phrase: 'your family', icon: 'home' },
  { id: 'partner', label: 'Partner', phrase: 'your partner', icon: 'couple' },
  { id: 'money', label: 'Money', phrase: 'your wallet', icon: 'coin' },
  { id: 'looks', label: 'Looks and smell', phrase: 'feeling fresh', icon: 'spark' },
];

export const DEFAULT_TRIGGERS = ['Stress', 'Drinking or out', 'After meals', 'Coffee', 'Work breaks', 'Bored', 'With friends'];
export const TRIED = ['Not yet', 'Cold turkey', 'Patches or gum', 'An app', 'Medicine', 'Vaping instead'];
export const BANDS = [
  // LIFTR Score is 0 to 100: how much you've cut back. 100 = smoke-free every day.
  { min: 0, max: 24, name: 'Starting out', energy: 'Tired' },
  { min: 25, max: 49, name: 'Cutting down', energy: 'Awake' },
  { min: 50, max: 64, name: 'Recovering', energy: 'Steady' },
  { min: 65, max: 79, name: 'Healthy', energy: 'Strong' },
  { min: 80, max: 100, name: 'Thriving', energy: 'Thriving' },
];
export const BUCKETS = [
  { id: 'early', label: '12–6a', long: '12–6 am', from: 0, to: 6 },
  { id: 'morning', label: '6–9a', long: '6–9 am', from: 6, to: 9 },
  { id: 'late-morning', label: '9–12', long: '9 am–12 pm', from: 9, to: 12 },
  { id: 'noon', label: '12–2p', long: '12–2 pm', from: 12, to: 14 },
  { id: 'afternoon', label: '2–4p', long: '2–4 pm', from: 14, to: 16 },
  { id: 'late-afternoon', label: '4–6p', long: '4–6 pm', from: 16, to: 18 },
  { id: 'evening', label: '6–9p', long: '6–9 pm', from: 18, to: 21 },
  { id: 'night', label: '9p+', long: 'After 9 pm', from: 21, to: 24 },
];

export function freshState() {
  return {
    v: 1,
    onboarded: false,
    startedAt: null,
    user: { name: '' },
    friend: { id: 'smart', name: '' },
    why: { reasons: [], forWho: '', custom: '', note: '', media: null },
    profile: {
      uses: ['cig'], perDay: 10, weekly: 40, triggers: [], tried: [],
      pace: 'cutdown', quitDate: '', tone: 'friend', checkins: 'tough', private: true,
    },
    customTags: [],
    logs: [],
    days: {},
    feelings: [],
    circle: [],
    notes: [],
    challenge: null,
    nights: [],
    chat: [],
    playlist: '',
    reminders: [],
    seen: {},
    draft: { step: 1, q: 0 },
  };
}

export let S = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshState();
    const data = JSON.parse(raw);
    return { ...freshState(), ...data, profile: { ...freshState().profile, ...(data.profile || {}) }, why: { ...freshState().why, ...(data.why || {}) } };
  } catch (e) {
    return freshState();
  }
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
}

export function replaceState(next) {
  S = next;
  save();
}

export function resetState() {
  S = freshState();
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}

/* An anonymous id for this phone, used only to count each vote once */
export function deviceId() {
  if (!S.deviceId) {
    const raw = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    S.deviceId = raw.replace(/[^a-z0-9]/gi, '').slice(0, 24);
    save();
  }
  return S.deviceId;
}

/* ---------- dates ---------- */
export function dayKey(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
export function fromKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
export function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function daysBetween(a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / DAY); }

export function dayNumber() {
  if (!S.startedAt) return 1;
  return Math.max(1, daysBetween(new Date(S.startedAt), new Date()) + 1);
}

/* ---------- names and labels ---------- */
export function friendName() { return (S.friend.name || 'your friend').trim(); }
export function friendInfo(id = S.friend.id) { return FRIENDS.find((f) => f.id === id) || FRIENDS[1]; }
export function userName() { return (S.user.name || '').trim(); }

export function unitWord(n = 2) {
  const u = S.profile.uses || [];
  if (u.length === 1 && u[0] === 'cig') return n === 1 ? 'cigarette' : 'cigarettes';
  if (u.length === 1 && u[0] === 'vape') return n === 1 ? 'vape' : 'vapes';
  if (u.length === 1 && u[0] === 'pouch') return n === 1 ? 'pouch' : 'pouches';
  return n === 1 ? 'time' : 'times';
}

export function allTags() {
  const base = (S.profile.triggers && S.profile.triggers.length) ? S.profile.triggers : DEFAULT_TRIGGERS.slice(0, 6);
  const list = [...base, ...S.customTags];
  return [...new Set(list)];
}

/* ---------- counts and limits ---------- */
export function logsOn(key) { return S.logs.filter((l) => dayKey(l.t) === key); }
export function countOn(key) { return logsOn(key).length; }
export function isTracked(key) { return countOn(key) > 0 || !!S.days[key]; }

export function limitOn(date = new Date()) {
  const base = Math.max(1, Number(S.profile.perDay) || 10);
  const start = S.startedAt ? new Date(S.startedAt) : new Date();
  const d = startOfDay(date);
  if (S.profile.pace === 'quitday' && S.profile.quitDate) {
    const q = fromKey(S.profile.quitDate);
    if (d >= q) return 0;
    const total = Math.max(1, daysBetween(start, q));
    const left = Math.max(0, daysBetween(d, q));
    return Math.max(1, Math.ceil(base * left / total));
  }
  const week = Math.floor(Math.max(0, daysBetween(start, d)) / 7);
  return Math.max(0, base - 1 - week);
}

export function nextLimitChange() {
  if (S.profile.pace === 'quitday' && S.profile.quitDate) {
    const left = daysBetween(new Date(), fromKey(S.profile.quitDate));
    return left > 0 ? `Quit day in ${left} ${left === 1 ? 'day' : 'days'}` : 'Smoke-free days';
  }
  const start = S.startedAt ? new Date(S.startedAt) : new Date();
  const passed = Math.max(0, daysBetween(start, new Date()));
  const left = 7 - (passed % 7);
  const now = limitOn();
  if (now === 0) return 'Limit 0: smoke-free days';
  return `Drops to ${Math.max(0, now - 1)} in ${left} ${left === 1 ? 'day' : 'days'}`;
}

export function today() {
  const key = dayKey();
  const logs = logsOn(key);
  const by = { cig: 0, vape: 0, pouch: 0 };
  logs.forEach((l) => { by[l.type] = (by[l.type] || 0) + 1; });
  return { key, count: logs.length, limit: limitOn(), by, logs };
}

/* ---------- money ---------- */
export function unitCost() {
  const per = Math.max(1, Number(S.profile.perDay) || 10);
  return (Number(S.profile.weekly) || 0) / (per * 7);
}
export function savedBetween(fromDate, toDate) {
  const per = Math.max(1, Number(S.profile.perDay) || 10);
  let total = 0;
  for (let d = startOfDay(fromDate); d < startOfDay(toDate); d = addDays(d, 1)) {
    const k = dayKey(d);
    if (!isTracked(k)) continue;
    total += Math.max(0, per - countOn(k)) * unitCost();
  }
  return total;
}
export function money() {
  const start = S.startedAt ? new Date(S.startedAt) : new Date();
  const now = new Date();
  const weekStart = addDays(startOfDay(now), -7);
  return {
    total: savedBetween(start, now),
    week: savedBetween(weekStart > start ? weekStart : start, now),
  };
}
export function fmtMoney(n) {
  const v = Math.max(0, Math.round(Number(n) || 0));
  return `$${v.toLocaleString('en-US')}`;
}

/* ---------- score ---------- */
function ratio(key) {
  const per = Math.max(1, Number(S.profile.perDay) || 10);
  return Math.max(0, Math.min(1, 1 - countOn(key) / per));
}
// Only finished days count, so the score updates each morning.
export function scoreAt(date = new Date()) {
  if (!S.startedAt) return 0;
  const start = startOfDay(new Date(S.startedAt));
  const end = startOfDay(date);
  const all = [];
  const recent = [];
  const recentFrom = addDays(end, -90);
  for (let d = new Date(start); d < end; d = addDays(d, 1)) {
    const k = dayKey(d);
    if (!isTracked(k)) continue;
    const r = ratio(k);
    all.push(r);
    if (d >= recentFrom) recent.push(r);
  }
  if (!all.length) return 0;
  const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const f = 0.7 * avg(recent.length ? recent : all) + 0.3 * avg(all);
  return Math.round(100 * Math.max(0, Math.min(1, f)));
}
export function band(score) { return BANDS.find((b) => score >= b.min && score <= b.max) || BANDS[0]; }
export function bandIndex(score) { return Math.max(0, BANDS.indexOf(band(score))); }
export function finishedDays() {
  if (!S.startedAt) return 0;
  let n = 0;
  for (let d = startOfDay(new Date(S.startedAt)); d < startOfDay(new Date()); d = addDays(d, 1)) if (isTracked(dayKey(d))) n += 1;
  return n;
}
export function scoreInfo() {
  const now = scoreAt(new Date());
  const before = scoreAt(addDays(new Date(), -7));
  const b = band(now);
  const i = BANDS.indexOf(b);
  const next = BANDS[i + 1];
  const days = finishedDays();
  return { score: now, level: i + 1, levels: BANDS.length, delta: now - before, showDelta: dayNumber() > 7 && days > 0, band: b, next, toNext: next ? next.min - now : 0, tracked: days > 0 };
}
export function weeklyScores(weeks = 6) {
  const out = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const d = addDays(new Date(), -7 * w);
    out.push({ label: w === 0 ? 'Now' : `Wk ${weeks - w}`, value: scoreAt(d) });
  }
  return out;
}

/* ---------- friend mood ---------- */
export function mood() {
  const t = today();
  const s = scoreAt();
  if (t.count > t.limit && t.limit >= 0 && t.count > 0) return 'tired';
  const y = dayKey(addDays(new Date(), -1));
  if (t.count === 0 && isTracked(y) && countOn(y) > limitOn(addDays(new Date(), -1))) return 'tired';
  if (s >= 50 && t.count <= t.limit) return 'great';
  return 'ok';
}
export function moodLine() {
  const m = mood();
  if (m === 'tired') return 'Rough day. I’m here.';
  if (m === 'great') return 'Look at us go!';
  return 'We’ve got this.';
}

/* ---------- patterns ---------- */
export function bucketOf(date) {
  const h = new Date(date).getHours();
  return BUCKETS.find((b) => h >= b.from && h < b.to) || BUCKETS[0];
}
export function patterns(days = 30) {
  const from = addDays(new Date(), -days);
  const recent = S.logs.filter((l) => new Date(l.t) >= from);
  const byBucket = BUCKETS.map((b) => ({ ...b, n: 0 }));
  const byTag = {};
  let weekend = 0;
  recent.forEach((l) => {
    const b = bucketOf(l.t);
    byBucket.find((x) => x.id === b.id).n += 1;
    if (l.tag) byTag[l.tag] = (byTag[l.tag] || 0) + 1;
    const dow = new Date(l.t).getDay();
    if (dow === 0 || dow === 5 || dow === 6) weekend += 1;
  });
  const top = [...byBucket].sort((a, b) => b.n - a.n)[0];
  const topTags = Object.entries(byTag).sort((a, b) => b[1] - a[1]);
  const inTop = recent.filter((l) => bucketOf(l.t).id === top.id);
  const topWeekendShare = inTop.length ? inTop.filter((l) => [0, 5, 6].includes(new Date(l.t).getDay())).length / inTop.length : 0;
  const topTagInBucket = (() => {
    const counts = {};
    recent.filter((l) => bucketOf(l.t).id === top.id && l.tag).forEach((l) => { counts[l.tag] = (counts[l.tag] || 0) + 1; });
    const e = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return e ? e[0] : '';
  })();
  return { total: recent.length, byBucket, top, topTags, topTagInBucket, topWeekendShare, weekendShare: recent.length ? weekend / recent.length : 0 };
}

export function weekBars() {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(new Date(), -i);
    const k = dayKey(d);
    const before = !S.startedAt || startOfDay(d) < startOfDay(new Date(S.startedAt));
    out.push({ label: d.toLocaleDateString('en-US', { weekday: 'narrow' }), value: countOn(k), limit: limitOn(d), today: i === 0, tracked: isTracked(k), before });
  }
  return out;
}

/* ---------- night out ---------- */
export function activeNight() {
  const k = dayKey();
  const y = dayKey(addDays(new Date(), -1));
  const n = S.nights.find((x) => !x.endedAt && !x.reviewed && (x.date === k || (x.date === y && new Date().getHours() < 6)));
  return n || null;
}
export function nightToReview() {
  const y = dayKey(addDays(new Date(), -1));
  const n = S.nights.find((x) => x.date === y && !x.reviewed);
  if (!n) return null;
  return new Date().getHours() >= 6 ? n : null;
}
export function countSince(iso) { return S.logs.filter((l) => new Date(l.t) >= new Date(iso)).length; }

/* ---------- demo data ---------- */
export function demoState() {
  const s = freshState();
  const start = startOfDay(addDays(new Date(), -40));
  s.onboarded = true;
  s.demo = true;
  s.startedAt = start.toISOString();
  s.user.name = 'Alex';
  s.friend = { id: 'smart', name: 'Milo' };
  s.why = { reasons: ['family', 'health'], forWho: 'Mia', custom: '', note: 'Mia starts school next year. I want to be there for all of it.', media: null };
  s.profile = { uses: ['cig', 'vape'], perDay: 10, weekly: 45, triggers: ['Stress', 'Drinking or out', 'Coffee', 'After meals', 'Bored'], tried: ['Cold turkey', 'An app'], pace: 'cutdown', quitDate: '', tone: 'friend', checkins: 'tough', private: true };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i <= 40; i++) {
    const d = addDays(start, i);
    const isToday = i === 40;
    const dow = d.getDay();
    const lim = Math.max(0, 9 - Math.floor(i / 7));
    let n = Math.max(0, Math.round(lim - 0.6 + (rnd() - 0.5) * 2.4));
    if ((dow === 5 || dow === 6) && rnd() > 0.45) n += 2;
    if (isToday) n = 3;
    const key = dayKey(d);
    s.days[key] = true;
    for (let j = 0; j < n; j++) {
      let hour; let tag;
      const r = rnd();
      if ((dow === 5 || dow === 6) && r < 0.35) { hour = 21 + Math.floor(rnd() * 3); tag = 'Drinking or out'; }
      else if (r < 0.62) { hour = 14 + Math.floor(rnd() * 2); tag = 'Stress'; }
      else if (r < 0.78) { hour = 7 + Math.floor(rnd() * 2); tag = 'Coffee'; }
      else if (r < 0.9) { hour = 12 + Math.floor(rnd() * 2); tag = 'After meals'; }
      else { hour = 17 + Math.floor(rnd() * 3); tag = 'Bored'; }
      if (isToday) { hour = [8, 12, 14][j]; tag = ['Coffee', 'After meals', 'Stress'][j]; }
      const t = new Date(d); t.setHours(hour, Math.floor(rnd() * 59), 0, 0);
      if (isToday && t > new Date()) t.setTime(Date.now() - (3 - j) * 3600000);
      s.logs.push({ id: `d${i}-${j}`, t: t.toISOString(), type: rnd() > 0.82 ? 'vape' : 'cig', tag });
    }
  }
  s.circle = [
    { id: 'c1', name: 'Ben', relation: 'Friend', status: 'note', at: addDays(new Date(), -12).toISOString() },
    { id: 'c2', name: 'Maya', relation: 'Partner', status: 'invited', at: addDays(new Date(), -2).toISOString() },
  ];
  s.notes = [{ id: 'n1', from: 'Ben', text: 'Proud of you. Call me if it gets hard.', at: addDays(new Date(), -11).toISOString() }];
  s.chat = [];
  s.wins = 14;
  s.draft = { step: 1, q: 0 };
  return s;
}
