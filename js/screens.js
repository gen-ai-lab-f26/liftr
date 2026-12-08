// Main app screens: Home, Log, Craving help, Coach, Progress.
import {
  S, save, friendName, friendInfo, userName, dayNumber, today, money, fmtMoney, unitWord, allTags,
  scoreInfo, weeklyScores, patterns, weekBars, mood, moodLine, BANDS, bandIndex, dayKey, addDays,
  nextLimitChange, activeNight, nightToReview, countSince, limitOn,
} from './state.js';
import {
  esc, icon, friendImg, headSrc, nav, backRow, pills, whyParts, whyLine, stickerFor, openSheet, closeSheet,
  toast, go, rerender, timeOf, timeAgo, scene, moodScene,
} from './ui.js';
import { gauge, lineChart, bucketBars, dayBars } from './charts.js';
import { coachReply } from './coach.js';
import { getMediaURL } from './media.js';

export const screens = {};
export const actions = {};
export const mounts = {};

const fn = () => esc(friendName());
const un = () => esc(userName());

/* ---------- helpers ---------- */
function dueCheckin() {
  const pref = S.profile.checkins;
  if (pref === 'ask') return false;
  const last = S.feelings[S.feelings.length - 1];
  const hoursSince = last ? (Date.now() - new Date(last.t)) / 3600000 : 99;
  if (pref === 'daily') return !last || dayKey(last.t) !== dayKey();
  const p = patterns(30);
  if (p.total < 3) return !last || dayKey(last.t) !== dayKey();
  const h = new Date().getHours();
  const top = p.top;
  return h >= top.from - 1 && h < top.to && hoursSince > 3;
}
function freshNotes() { return S.notes.filter((n) => n.fresh); }

function whyMediaThumb(cls = '') {
  const m = S.why.media;
  if (!m) return '';
  return m.type === 'video'
    ? `<video data-media="why" muted playsinline preload="metadata" class="${cls}"></video>`
    : `<img data-media="why" alt="Your reminder" class="${cls}">`;
}
async function fillMedia() {
  if (!document.querySelector('[data-media="why"]')) return;
  const url = await getMediaURL('why');
  document.querySelectorAll('[data-media="why"]').forEach((el) => { if (url) el.src = url; });
}

export function openWhy() {
  const m = S.why.media;
  const media = m ? (m.type === 'video'
    ? '<video data-media="why" class="modal-media" controls autoplay playsinline></video>'
    : '<img data-media="why" class="modal-media" alt="Your reminder">') : '';
  openSheet(`
    ${media}
    <p class="t-xs" style="color:var(--purple-deep)">Remember why</p>
    <h2 class="t-display" style="font-size:28px">You’re quitting for ${esc(whyLine())}.</h2>
    ${S.why.note ? `<p class="t-body" style="font-size:17px">“${esc(S.why.note)}”</p>` : ''}
    <button class="btn" data-act="closeSheet">Keep going</button>
    ${m || S.why.note ? '' : '<button class="link-btn" data-act="editWhy">Add a photo, video or note</button>'}`, 'Remember why');
  fillMedia();
}
actions.openWhy = () => openWhy();
actions.closeSheet = () => closeSheet();

/* ---------- Home ---------- */
function heroText(parts) {
  const ink = (p, first) => {
    const w = p.text.split(' ');
    const tail = w.pop();
    return `${w.length ? `${esc(w.join(' '))} ` : ''}<span class="nw">${esc(tail)} ${stickerFor(p, first)}</span>`;
  };
  const hl = (text, p, first) => (text.length <= 18
    ? `<span class="nw"><span class="hl">${esc(text)}</span> ${stickerFor(p, first)}</span>`
    : `<span class="hl">${esc(text)}</span> ${stickerFor(p, first)}`);
  if (!parts[1]) return hl(parts[0].text, parts[0], true);
  return `${ink(parts[0], true)}<br>${hl(`and ${parts[1].text}`, parts[1], false)}`;
}

screens.home = () => {
  const t = today();
  const m = mood();
  const parts = whyParts();
  const money$ = money();
  const n = dayNumber();
  const night = activeNight();
  const review = nightToReview();
  const notes = freshNotes();
  const showCheck = n > 1 && dueCheckin() && !night && !review;
  const media = S.why.media;
  const pillLabel = media ? (media.type === 'video' ? 'Play your video' : 'See your photo') : (S.why.note ? 'Read your note' : 'Add a reminder');
  const left = Math.max(0, t.limit - t.count);
  const over = Math.max(0, t.count - t.limit);
  const word = unitWord(t.count);
  const unitLabel = word === 'time' || word === 'times' ? 'so far today' : `${word} today`;
  const breakdown = Object.entries(t.by).filter(([, v]) => v).map(([k, v]) => `${v} ${{ cig: v === 1 ? 'cigarette' : 'cigarettes', vape: v === 1 ? 'vape' : 'vapes', pouch: v === 1 ? 'pouch' : 'pouches' }[k]}`).join(' · ');
  let caption;
  if (t.limit === 0) caption = t.count ? 'Today’s goal is zero. Tomorrow is a fresh start.' : 'Today’s goal is zero. Smoke-free so far.';
  else if (over) caption = `${over} over your limit. Tomorrow is a fresh start.`;
  else if (left === 0) caption = 'You’ve reached your limit for today.';
  else if (t.count === 0) caption = `None yet. Your limit today is ${t.limit}.`;
  else caption = `${left} left before your limit.`;

  return `
<main class="screen">
  ${S.demo ? `<div class="demo-bar" role="note"><span>You’re exploring a demo. This is Alex’s sample app.</span><button class="btn sm" data-act="startOwn">Start my own</button></div>` : ''}
  <header class="topbar">
    <button class="avatar" data-go="settings" aria-label="You and ${fn()}"><img src="${headSrc()}" alt=""></button>
    <div class="grow">
      <h1 class="t-h2">Hi${un() ? `, ${un()}` : ''}</h1>
      <p class="t-sm">Day ${n} with ${fn()}</p>
    </div>
    <button class="icon-btn" data-go="checkins" aria-label="Check-ins">${icon('bell', 20)}${showCheck || review || notes.length ? '<span class="dot"></span>' : ''}</button>
  </header>

  <section class="hero" aria-label="Why you’re quitting">
    ${scene(moodScene(m))}
    <div class="text">
      <p class="label">You’re quitting for</p>
      <p class="big${parts.some((x) => x.text.length > 12) ? ' long' : ''}">${heroText(parts)}</p>
    </div>
    <span class="bubble">${esc(moodLine())}</span>
    ${friendImg(S.friend.id, m, 232, 'position:absolute;right:20px;bottom:-16px;')}
    <button class="pill-btn" data-act="${media || S.why.note ? 'openWhy' : 'editWhy'}"><span class="play">${icon(media && media.type === 'image' ? 'camera' : media ? 'play' : S.why.note ? 'note' : 'plus', 14, 2.2)}</span>${pillLabel}</button>
  </section>

  ${review ? `
  <div class="notif" style="border:1px solid var(--line);margin-top:8px">
    <div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">this morning</span></div>
    <b>How did last night go?</b><p>One tap. No judgment.</p>
    <div class="acts"><button class="main" data-act="reviewNight" data-v="under">Under my limit</button><button data-act="reviewNight" data-v="over">Went over</button><button data-act="reviewNight" data-v="in">Stayed in</button></div>
  </div>` : ''}

  ${showCheck ? `
  <div class="notif" style="border:1px solid var(--line);margin-top:8px">
    <div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">now</span></div>
    <b>How are you feeling?</b><p>Just checking in. One word is enough.</p>
    <div class="acts"><button data-act="feel" data-v="good">Good</button><button data-act="feel" data-v="okay">Okay</button><button class="main" data-act="feel" data-v="craving">Craving</button></div>
  </div>` : ''}

  ${night ? `
  <button class="card navy tap" data-go="night" style="margin-top:8px">
    <span class="row between"><span class="t-xs" style="color:var(--navy-ink)">Night out</span><span class="badge white">${icon('moon', 14, 2)}&nbsp;Limit ${night.limit}</span></span>
    <span class="t-h2" style="color:#fff">${countSince(night.startedAt)} of ${night.limit} so far</span>
    <span class="t-sm" style="color:var(--navy-ink)">${fn()} checks in tomorrow morning.</span>
  </button>` : ''}

  <section class="card folder" aria-label="Today">
    <span class="tab">Today</span>
    <div class="row between">
      <p style="margin:0;display:flex;align-items:baseline;gap:6px"><span class="num-xl">${t.count}</span><span class="t-h3">${unitLabel}</span></p>
      <span class="limit-pill">Limit: ${t.limit}</span>
    </div>
    ${t.limit === 0 && t.count === 0 ? '' : pills(t.count, t.limit)}
    <p class="t-sm" style="color:var(--ink-2)">${caption}</p>
    <div class="row between"><span class="t-sm">${breakdown || 'Nothing logged yet'}</span><span class="t-sm">${esc(nextLimitChange())}</span></div>
  </section>

  ${aiCard()}

  ${n <= 7 ? `
  <div class="card white">
    <span class="row between"><span class="badge">Week one · Day ${n}</span>${icon('sparkles', 18)}</span>
    <p class="t-body"><b>The first days are often the hardest.</b> It gets easier. Drink water and keep your hands busy.</p>
  </div>` : ''}

  ${notes.length ? `
  <button class="card white tap" data-act="openNotes">
    <span class="row between"><span class="t-xs" style="color:var(--purple-deep)">New note</span>${icon('people', 18)}</span>
    <span class="t-body"><b>${esc(notes[0].from)}:</b> “${esc(notes[0].text)}”</span>
  </button>` : ''}

  <div class="grid-2">
    <button class="tile sky" data-go="progress">
      <span class="corner">${icon('arrow', 14, 2.2)}</span>
      <span class="num-l">${fmtMoney(money$.week)}</span><span class="t-sm">saved this week</span>
    </button>
    <button class="tile night" data-go="night">
      ${scene('night')}
      <span class="corner corner-l" style="background:rgba(255,255,255,.16);color:#fff">${icon('moon', 16, 2)}</span>
      <span class="corner">${icon('arrow', 14, 2.2)}</span>
      <b class="t-h2" style="font-size:18px;color:#fff">Out tonight?</b><span class="t-sm">Set a limit first</span>
    </button>
  </div>

  <div class="cta">
    <button class="btn dark" data-go="craving"><span class="lead">${icon('wind', 20, 2)}</span>Craving? Breathe with ${fn()}</button>
    <button class="round" data-go="craving" aria-label="Open craving help" style="color:#fff">${icon('right', 20, 2.2)}</button>
  </div>

  <button class="care-card" data-go="care">
    <span class="orb" aria-hidden="true"></span>
    <span class="t-xs" style="color:var(--navy-ink)">LIFTR Care</span>
    <span class="t-h2" style="color:#fff">Talk to a professional</span>
    <span class="t-sm" style="color:var(--navy-ink)">${S.careVote === 'yes' ? 'You’re on the list for launch' : 'A 20-minute video visit'}</span>
    <span class="go-pill">See booking${icon('right', 14, 2.2)}</span>
  </button>
</main>
${nav('home')}`;
};
mounts.home = () => fillMedia();

function aiCard() {
  if (S.seen && S.seen.ai === dayKey()) return '';
  const p = patterns(30);
  const known = p.total >= 3;
  return `
  <section class="card white" aria-label="AI coach" style="flex-direction:row;align-items:flex-start;gap:12px">
    <img src="${headSrc()}" alt="" style="width:44px;height:44px;border-radius:22px;background:var(--lav-2);flex:none">
    <div class="stack" style="flex:1;min-width:0;gap:8px">
      <div class="row" style="gap:8px"><b style="font-size:15px">${fn()}</b><span class="ai-tag">${icon('sparkles', 12, 2.2)}AI coach</span></div>
      <p class="t-body">${known ? `${esc(p.top.long)} is usually your toughest time. Want to plan a short break?` : 'I learn your tough times as you log. Ask me anything, any time.'}</p>
      <div class="row" style="gap:8px">
        <button class="btn xs" data-act="aiPlan">${known ? 'Plan a break' : 'Say hi'}</button>
        <button class="btn xs soft" data-act="aiLater">Not now</button>
      </div>
    </div>
  </section>`;
}
actions.aiPlan = () => {
  S.coachPrompt = patterns(30).total >= 3 ? 'Help me plan a break for my toughest time.' : 'Hi!';
  save(); go('coach');
};
actions.aiLater = () => { S.seen = { ...(S.seen || {}), ai: dayKey() }; save(); rerender(); };

actions.feel = (el) => {
  const v = el.dataset.v;
  S.feelings.push({ t: new Date().toISOString(), v });
  // A check-in is not a smoke-free day: only logs or "Mark smoke-free" count toward score and money saved.
  save();
  if (v === 'craving') { go('craving'); return; }
  toast(v === 'good' ? `Love that. ${friendName()} is proud of you.` : `Thanks for checking in. ${friendName()} is here.`);
  rerender();
};
actions.reviewNight = (el) => {
  const n = nightToReview(); if (!n) return;
  n.reviewed = true; n.result = el.dataset.v; save();
  toast(el.dataset.v === 'over' ? 'Thanks for being honest. One step back, not back to the start.' : el.dataset.v === 'under' ? 'You did it! That’s a big win.' : 'Got it. Rest up.');
  rerender();
};
actions.openNotes = () => {
  S.notes.forEach((n) => { n.fresh = false; }); save();
  openSheet(`<h2 class="t-h2">Notes from your circle</h2>
  ${S.notes.length ? S.notes.map((n) => `<div class="card"><p class="t-body" style="font-size:17px;font-weight:600">“${esc(n.text)}”</p><p class="t-sm">${esc(n.from)} · ${timeAgo(n.at)}</p></div>`).join('') : '<p class="t-body muted">No notes yet. Invite someone from your circle.</p>'}
  <button class="btn soft" data-act="toCircle">Go to your circle</button>`, 'Notes');
};
actions.toCircle = () => { closeSheet(); go('circle'); };
actions.editWhy = async () => { closeSheet(); const { beginEdit } = await import('./onboarding.js'); beginEdit('start/why'); };

/* ---------- Log ---------- */
screens.log = () => {
  const t = today();
  const tile = (type, label) => `
    <button class="card tap" data-act="logType" data-type="${type}" style="align-items:center;padding:16px 8px;gap:6px">
      <span style="width:52px;height:52px;border-radius:26px;background:#fff;display:flex;align-items:center;justify-content:center;color:var(--purple-deep);box-shadow:var(--shadow-soft)">${icon(type, 26, 1.8)}</span>
      <b style="font-size:15px">${label}</b><span class="t-sm">${t.by[type] || 0} today</span>
    </button>`;
  const markable = t.count === 0 && !S.days[t.key];
  return `
<main class="screen">
  <div class="row between" style="align-items:flex-start">
    <div class="stack-sm"><h1 class="t-h1">Log it</h1><p class="t-sm">One tap. No judgment.</p></div>
    <button class="tag-pill" data-go="craving" style="border:0">${icon('wind', 16, 2)}Craving help</button>
  </div>
  <div class="grid-3">${tile('cig', 'Cigarette')}${tile('vape', 'Vape')}${tile('pouch', 'Pouch')}</div>
  <button class="card white tap" data-act="voiceLog" style="flex-direction:row;align-items:center;gap:14px">
    <span style="width:52px;height:52px;border-radius:26px;background:var(--purple);color:#fff;display:flex;align-items:center;justify-content:center;flex:none">${icon('mic', 22, 2)}</span>
    <span class="stack-sm"><b style="font-size:16px">Or just say it</b><span class="t-sm">Tap and talk, like “I smoked two.”</span></span>
  </button>
  <section class="card folder" aria-label="Today">
    <span class="tab">Today</span>
    <div class="row between"><b style="font-size:16px">${t.count} of your ${t.limit}</b><span class="t-sm">${t.limit > t.count ? `${t.limit - t.count} left` : t.count > t.limit ? `${t.count - t.limit} over` : 'At your limit'}</span></div>
    ${t.limit === 0 && t.count === 0 ? '<p class="t-sm">Today’s goal is zero. You’re smoke-free so far.</p>' : pills(t.count, t.limit)}
  </section>
  ${t.logs.length ? `
  <div class="list">
    ${t.logs.slice().reverse().map((l) => `
    <div class="list-row">
      <span class="ico">${icon(l.type, 20, 1.9)}</span>
      <span class="txt"><b>${timeOf(l.t)} · ${{ cig: 'Cigarette', vape: 'Vape', pouch: 'Pouch' }[l.type]}</b><span>${l.tag ? esc(l.tag) : '<button class="link-btn" style="padding:0;font-size:13px" data-act="tagLog" data-id="' + l.id + '">Add what set it off</button>'}</span></span>
      <button class="icon-btn" data-act="deleteLog" data-id="${l.id}" aria-label="Delete this log" style="width:38px;height:38px">${icon('trash', 16)}</button>
    </div>`).join('')}
  </div>` : `
  <div class="empty">
    <b style="font-size:16px">Nothing logged today</b>
    <p class="t-sm">${markable ? 'Smoke-free so far? Mark it so it counts.' : 'Marked smoke-free. Nice!'}</p>
    ${markable ? '<button class="btn sm soft" data-act="markFree">Mark a smoke-free day</button>' : ''}
  </div>`}
  <p class="t-sm center">${icon('heart', 14)} A slip makes ${fn()} a little tired. Never back to the start.</p>
</main>
${nav('log')}`;
};

function addLogs(type, n = 1) {
  const now = Date.now();
  const ids = [];
  for (let i = 0; i < n; i++) {
    const id = `l${now.toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`;
    S.logs.push({ id, t: new Date(now - i * 1000).toISOString(), type });
    ids.push(id);
  }
  S.days[dayKey()] = true;
  save();
  return ids;
}
function tagSheet(ids, headline) {
  const t = today();
  const tags = allTags();
  const lines = {
    friend: ['Thanks for being honest.', 'Logged. I’m right here.'],
    calm: ['Logged. Noting the trigger helps.', 'Logged. Let’s learn from it.'],
    push: ['Logged. Now let’s beat the next one.', 'Logged. Next one, we win.'],
  }[S.profile.tone || 'friend'];
  openSheet(`
    <div class="row" style="gap:12px">
      <img src="${headSrc()}" alt="" style="width:52px;height:52px;border-radius:26px;background:var(--lav-2)">
      <div class="stack-sm"><b style="font-size:17px">${headline || `Logged · ${t.count} today`}</b><span class="t-sm">${lines[t.count % 2]} What set it off?</span></div>
    </div>
    <div class="chips">
      ${tags.map((g) => `<button class="chip" data-act="setTag" data-tag="${esc(g)}" data-ids="${ids.join(',')}">${esc(g)}</button>`).join('')}
      <button class="chip add" data-act="customTagOpen" data-ids="${ids.join(',')}">${icon('plus', 16, 2.2)}Add your own</button>
    </div>
    <div id="customTagBox"></div>
    <div class="row between">
      <button class="link-btn" data-act="undoLogs" data-ids="${ids.join(',')}">Undo</button>
      <button class="btn sm soft" data-act="closeSheet">Skip</button>
    </div>`, 'What set it off?');
}
actions.logType = (el) => {
  const ids = addLogs(el.dataset.type, 1);
  rerender();
  tagSheet(ids);
};
actions.tagLog = (el) => tagSheet([el.dataset.id], 'What set it off?');
actions.setTag = (el) => {
  const ids = (el.dataset.ids || '').split(',');
  S.logs.forEach((l) => { if (ids.includes(l.id)) l.tag = el.dataset.tag; });
  save(); closeSheet(); toast(`Noted: ${el.dataset.tag.toLowerCase()}. ${friendName()} will look at it with you.`); rerender();
};
actions.customTagOpen = (el) => {
  document.getElementById('customTagBox').innerHTML = `<div class="row"><input id="ctag" class="input" maxlength="20" placeholder="Like “Driving”" style="height:48px;font-size:16px"><button class="btn sm" data-act="customTagSave" data-ids="${el.dataset.ids}">Add</button></div>`;
  document.getElementById('ctag').focus();
};
actions.customTagSave = (el) => {
  const v = (document.getElementById('ctag').value || '').trim().slice(0, 20);
  if (!v) return;
  if (!S.customTags.includes(v)) S.customTags.push(v);
  el.dataset.tag = v;
  actions.setTag(el);
};
actions.undoLogs = (el) => {
  const ids = (el.dataset.ids || '').split(',');
  S.logs = S.logs.filter((l) => !ids.includes(l.id)); save(); closeSheet(); toast('Undone.'); rerender();
};
actions.deleteLog = (el) => { S.logs = S.logs.filter((l) => l.id !== el.dataset.id); save(); rerender(); };
actions.markFree = () => { S.days[dayKey()] = true; save(); toast(`Smoke-free day marked. ${friendName()} feels great!`); rerender(); };

const WORDS = { one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 };
function parseSpoken(text) {
  const t = text.toLowerCase();
  let n = 1;
  const digit = t.match(/\b(\d{1,2})\b/);
  if (digit) n = Number(digit[1]);
  else { const w = Object.keys(WORDS).find((k) => new RegExp(`\\b${k}\\b`).test(t) && k !== 'a' && k !== 'an'); if (w) n = WORDS[w]; }
  const type = /vape|vaping|puff/.test(t) ? 'vape' : /pouch|zyn|snus/.test(t) ? 'pouch' : 'cig';
  return { n: Math.max(1, Math.min(20, n)), type };
}
actions.voiceLog = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const typed = () => openSheet(`<h2 class="t-h2">Just say it</h2><p class="t-sm">Type it like you’d say it.</p>
    <input id="spoken" class="input" placeholder="I smoked two" autocomplete="off"><button class="btn" data-act="voiceTyped">Log it</button>`, 'Log by text');
  if (!SR) { typed(); return; }
  const rec = new SR();
  rec.lang = 'en-US'; rec.interimResults = false; rec.maxAlternatives = 1;
  openSheet(`<div class="stack center" style="align-items:center;padding:10px 0">
    <span style="width:84px;height:84px;border-radius:42px;background:var(--coral);color:#fff;display:flex;align-items:center;justify-content:center">${icon('mic', 34, 2)}</span>
    <h2 class="t-h2">Listening…</h2><p class="t-sm">Say something like “I smoked two cigarettes.”</p>
    <button class="link-btn" data-act="voiceTypeInstead">Type instead</button></div>`, 'Listening');
  rec.onresult = (e) => {
    const text = e.results[0][0].transcript;
    const { n, type } = parseSpoken(text);
    const ids = addLogs(type, n);
    rerender();
    tagSheet(ids, `“${esc(text)}” · logged ${n}`);
  };
  rec.onerror = () => typed();
  try { rec.start(); } catch (e) { typed(); }
  actions._rec = rec;
};
actions.voiceTypeInstead = () => {
  try { actions._rec && actions._rec.abort(); } catch (e) { /* ignore */ }
  openSheet(`<h2 class="t-h2">Just say it</h2><p class="t-sm">Type it like you’d say it.</p>
    <input id="spoken" class="input" placeholder="I smoked two" autocomplete="off"><button class="btn" data-act="voiceTyped">Log it</button>`, 'Log by text');
};
actions.voiceTyped = () => {
  const v = (document.getElementById('spoken').value || '').trim();
  if (!v) return;
  const { n, type } = parseSpoken(v);
  const ids = addLogs(type, n);
  rerender();
  tagSheet(ids, `Logged ${n}`);
};

/* ---------- Craving help (the original layout) ---------- */
let breathTimer = null;
screens.craving = () => {
  const latest = S.notes[0];
  const m = S.why.media;
  return `
<main class="screen no-nav">
  <div class="crave-top"><span class="tag-pill">${icon('wind', 16, 2)}Craving help</span><button class="icon-btn" data-go="back" aria-label="Close">${icon('close', 20, 2.2)}</button></div>
  <h1 class="t-display center" style="font-size:28px">You’re okay.<br>Let’s ride this one out.</h1>
  <p class="center" style="margin:0"><span class="badge" style="height:30px;font-size:13px">Cravings usually pass in a few minutes.</span></p>
  <div class="glow" id="breathBox">
    ${scene('ok')}
    <div class="breath-ring" id="ring" aria-hidden="true"></div>
    <div class="breath-label" id="bLabel" aria-live="polite"></div>
    <div class="breath-time" id="bTime"></div>
    ${friendImg(S.friend.id, 'ok', 250)}
  </div>
  <div class="stack" style="align-items:center;text-align:center">
    <h2 class="t-h2">Breathe with ${fn()}</h2>
    <button class="btn" id="bBtn" data-act="breathe" style="max-width:260px">${icon('play', 16)}Start · 1 minute</button>
    <p class="t-sm">In for 4 · hold for 1 · out for 5</p>
  </div>
  <div class="list">
    <button class="list-row" data-act="openWhy">
      <span class="ico">${m ? whyMediaThumb() : icon('heart', 20, 2)}</span>
      <span class="txt"><b>Remember why</b><span>You’re quitting for ${esc(whyLine())}</span></span>
      <span class="go">${icon(m && m.type === 'video' ? 'play' : 'arrow', 14, 2.2)}</span>
    </button>
    <button class="list-row" data-act="${latest ? 'openNotes' : 'toCircle'}">
      <span class="ico" style="font-weight:700;font-size:16px">${latest ? esc(latest.from.charAt(0).toUpperCase()) : icon('people', 20)}</span>
      <span class="txt"><b>${latest ? `${esc(latest.from)} left you a note` : 'Notes from your circle'}</b><span>${latest ? `“${esc(latest.text)}”` : 'Invite someone to cheer you on'}</span></span>
      <span class="go soft">${icon('arrow', 14, 2.2)}</span>
    </button>
    <button class="list-row" data-act="playlist">
      <span class="ico">${icon('music', 20)}</span>
      <span class="txt"><b>A song for right now</b><span>${S.playlist ? 'Your calm playlist' : 'Add a calm playlist'}</span></span>
      <span class="go soft">${icon(S.playlist ? 'play' : 'plus', 14, 2.2)}</span>
    </button>
    <button class="list-row" data-act="talkFriend">
      <img class="ico" src="${headSrc()}" alt="" style="background:var(--lav-2)">
      <span class="txt"><b>Talk to ${fn()}</b><span>Say it out loud, or type it</span></span>
      <span class="go soft">${icon('chat', 14, 2.2)}</span>
    </button>
  </div>
  <button class="link-btn center" data-go="care">${icon('shield', 16, 2)} Need more support? Talk to a professional</button>
</main>`;
};
mounts.craving = () => {
  clearInterval(breathTimer);
  fillMedia();
  if (S.why.media || S.why.note || (S.why.reasons || []).length) setTimeout(() => { if (location.hash.startsWith('#/craving')) openWhy(); }, 350);
};
actions.breathe = () => {
  const ring = document.getElementById('ring');
  const label = document.getElementById('bLabel');
  const time = document.getElementById('bTime');
  const btn = document.getElementById('bBtn');
  if (!ring) return;
  clearInterval(breathTimer);
  let t = 0;
  btn.disabled = true; btn.innerHTML = 'Breathing…';
  const step = () => {
    const c = t % 10;
    if (c === 0) { ring.className = 'breath-ring in'; label.textContent = 'Breathe in…'; }
    if (c === 4) { ring.className = 'breath-ring hold'; label.textContent = 'Hold'; }
    if (c === 5) { ring.className = 'breath-ring out'; label.textContent = 'And out, slowly…'; }
    time.textContent = `${60 - t}s`;
    t += 1;
    if (t > 60) {
      clearInterval(breathTimer);
      ring.className = 'breath-ring'; label.textContent = ''; time.textContent = '';
      btn.disabled = false; btn.innerHTML = `${icon('play', 16)}Again · 1 minute`;
      openSheet(`<div class="row" style="gap:12px"><img src="${headSrc()}" alt="" style="width:52px;height:52px;border-radius:26px;background:var(--lav-2)"><div class="stack-sm"><b style="font-size:17px">Nice work.</b><span class="t-sm">How’s the craving now?</span></div></div>
        <div class="grid-2"><button class="btn" data-act="cravingGone">It passed</button><button class="btn soft" data-act="cravingStill">Still there</button></div>`, 'How is it now?');
    }
  };
  step();
  breathTimer = setInterval(step, 1000);
};
actions.cravingGone = () => {
  S.wins = (S.wins || 0) + 1; save();
  closeSheet(); toast(`Craving beaten! That’s ${S.wins} so far.`);
};
actions.cravingStill = () => {
  openSheet(`<h2 class="t-h2">That’s okay. Pick one.</h2>
    <div class="stack">
      <button class="btn" data-act="breatheAgain">Breathe again</button>
      <button class="btn soft" data-act="talkFriend">Talk to ${fn()}</button>
      <button class="btn ghost" data-act="toLog">I smoked. Log it</button>
    </div>`, 'Next step');
};
actions.breatheAgain = () => { closeSheet(); actions.breathe(); };
actions.toLog = () => { closeSheet(); go('log'); };
actions.talkFriend = () => { closeSheet(); S.coachPrompt = 'I’m having a craving right now.'; save(); go('coach'); };
actions.playlist = () => {
  if (S.playlist) { window.open(S.playlist, '_blank', 'noopener'); return; }
  openSheet(`<h2 class="t-h2">Add a calm playlist</h2><p class="t-sm">Paste a link from Spotify, Apple Music or YouTube.</p>
    <input id="pl" class="input" inputmode="url" placeholder="https://" autocomplete="off"><button class="btn" data-act="savePlaylist">Save</button>`, 'Calm playlist');
};
actions.savePlaylist = () => {
  const v = (document.getElementById('pl').value || '').trim();
  if (!/^https:\/\//i.test(v)) { toast('Paste a link that starts with https://'); return; }
  S.playlist = v; save(); closeSheet(); toast('Saved. It’s one tap away now.'); rerender();
};

/* ---------- Coach ---------- */
let pending = false;
function ctx() {
  const p = patterns(30);
  const t = today();
  return {
    friend: friendName(), user: userName(), tone: S.profile.tone, whyLine: whyLine(), note: S.why.note,
    triggers: S.profile.triggers, today: { count: t.count, limit: t.limit }, day: dayNumber(), pace: S.profile.pace,
    toughest: p.total >= 3 ? p.top.long : '', topTag: p.topTagInBucket || (p.topTags[0] ? p.topTags[0][0] : ''),
    tried: S.profile.tried, uses: S.profile.uses,
  };
}
function greeting() {
  const n = userName();
  return {
    friend: `Hey${n ? ` ${n}` : ''}! I’m ${friendName()}, your AI coach. I’m here any time, day or night. What’s up?`,
    calm: `Hi${n ? ` ${n}` : ''}. I’m ${friendName()}, your AI coach. Tell me what’s happening and we’ll take it one step at a time.`,
    push: `${n ? `${n}, ` : ''}it’s ${friendName()}, your AI coach. Let’s get to work. What’s the hardest part today?`,
  }[S.profile.tone || 'friend'];
}
screens.coach = () => {
  if (!S.chat.length) { S.chat.push({ role: 'bot', text: greeting(), at: new Date().toISOString() }); save(); }
  const p = patterns(30);
  const showInsight = p.total >= 3;
  const weekday = p.topWeekendShare < 0.5 ? 'mostly weekdays' : 'mostly Fri to Sun';
  const quick = ['I’m craving right now', 'I slipped', 'Going out tonight', 'I’m stressed'];
  const insight = showInsight ? `
    <div class="msg-row"><img class="mini" src="${headSrc()}" alt=""><div class="msg bot" style="max-width:88%;display:flex;flex-direction:column;gap:10px">
      <span>I looked at your last 30 days. One time stands out:</span>
      <div class="card white" style="padding:12px 14px;gap:4px">
        <span class="t-xs">Toughest time</span>
        <span class="num-l" style="font-size:26px">${esc(p.top.long)}</span>
        ${bucketBars(p.byBucket, 'cb')}
        <span class="t-sm">${p.top.n} of ${p.total} logs · ${weekday}${p.topTagInBucket ? ` · often ${esc(p.topTagInBucket.toLowerCase())}` : ''}</span>
      </div>
      <span>Want to plan a break for that time?</span>
    </div></div>` : '';
  const bubble = (m) => (m.role === 'me'
    ? `<div class="msg me">${esc(m.text)}</div>`
    : `<div class="msg-row"><img class="mini" src="${headSrc()}" alt=""><div class="msg bot">${esc(m.text)}</div></div>`);
  if (S.coachVoice) return voiceView();
  return `
<main class="screen" style="padding-bottom:calc(170px + var(--safe-b))">
  <header class="topbar">
    <img class="avatar" src="${headSrc()}" alt="">
    <div class="grow stack-sm"><h1 class="t-h2">${fn()}</h1><span class="ai-tag" style="align-self:flex-start">${icon('sparkles', 12, 2.2)}AI coach</span></div>
    ${modeToggle()}
  </header>
  <div class="chat" id="chat">
    ${S.chat.map((m, i) => bubble(m) + (i === 0 ? insight : '')).join('')}
    ${pending ? `<div class="msg-row"><img class="mini" src="${headSrc()}" alt=""><div class="msg bot typing" aria-label="${fn()} is typing"><i></i><i></i><i></i></div></div>` : ''}
  </div>
  ${!pending ? `<div class="chips">${(showInsight ? ['Yes, plan a break', ...quick.slice(0, 3)] : quick).map((q) => `<button class="chip sm" data-act="quickSay" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}
  <p class="t-sm center" style="font-size:12px">${fn()} is an AI friend, not a doctor. In an emergency, call 911.</p>
</main>
<form class="composer">
  <label class="sr-only" for="msg">Message ${fn()}</label>
  <input id="msg" placeholder="Message ${fn()}…" autocomplete="off" enterkeyhint="send" data-enter="sendChat">
  <button type="button" class="mic" data-act="chatMic" aria-label="Talk">${icon('mic', 20, 2)}</button>
  <button type="button" class="send" data-act="sendChat" aria-label="Send">${icon('send', 18, 2.2)}</button>
</form>
${nav('coach')}`;
};
function modeToggle() {
  return `<div class="seg" style="width:140px" role="tablist" aria-label="Talk mode">
      <button class="${S.coachVoice ? '' : 'on'}" data-act="coachMode" data-v="text" role="tab" aria-selected="${!S.coachVoice}">Text</button>
      <button class="${S.coachVoice ? 'on' : ''}" data-act="coachMode" data-v="voice" role="tab" aria-selected="${!!S.coachVoice}">Voice</button>
    </div>`;
}

/* ---------- Voice mode: one big circle with the friend, like a call ---------- */
let voiceState = 'idle'; // idle | listening | thinking | speaking
const canListen = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function voiceLabel() {
  return {
    idle: canListen() ? 'Tap to talk' : 'Type below to talk',
    listening: 'Listening…',
    thinking: `${fn()} is thinking…`,
    speaking: `${fn()} is talking · tap to stop`,
  }[voiceState];
}
function voiceView() {
  const last = [...S.chat].reverse().find((m) => m.role === 'bot');
  return `
<main class="screen voice-screen" style="padding-bottom:calc(120px + var(--safe-b))">
  <header class="topbar">
    <div class="grow stack-sm"><h1 class="t-h2">${fn()}</h1><span class="ai-tag" style="align-self:flex-start">${icon('sparkles', 12, 2.2)}AI coach</span></div>
    ${modeToggle()}
  </header>
  <div class="voice-stage">
    <button class="voice-orb ${voiceState}" id="vorb" data-act="voiceOrb" aria-label="${esc(voiceLabel())}">
      <span class="ring r1"></span><span class="ring r2"></span><span class="ring r3"></span>
      <span class="core"><img src="${headSrc()}" alt=""></span>
    </button>
    <p class="voice-status" id="vstatus" aria-live="polite">${esc(voiceLabel())}</p>
    <p class="voice-caption" id="vcaption">${last ? esc(last.text) : ''}</p>
  </div>
  <div class="voice-controls">
    ${canListen()
    ? `<button class="voice-mic ${voiceState === 'listening' ? 'live' : ''}" id="vmic" data-act="voiceTalk" aria-label="Talk to ${fn()}">${icon('mic', 30, 2)}</button>`
    : `<form class="composer voice-type"><label class="sr-only" for="msg">Message ${fn()}</label>
        <input id="msg" placeholder="Say something to ${fn()}…" autocomplete="off" enterkeyhint="send" data-enter="sendChat">
        <button type="button" class="send" data-act="sendChat" aria-label="Send">${icon('send', 18, 2.2)}</button></form>`}
  </div>
  <p class="t-sm center" style="font-size:12px">${fn()} is an AI friend, not a doctor. In an emergency, call 911.</p>
</main>
${nav('coach')}`;
}
function setVoice(state) {
  voiceState = state;
  const orb = document.getElementById('vorb');
  if (!orb) return;
  orb.className = `voice-orb ${state}`;
  orb.setAttribute('aria-label', voiceLabel());
  const st = document.getElementById('vstatus'); if (st) st.textContent = voiceLabel();
  const mic = document.getElementById('vmic'); if (mic) mic.classList.toggle('live', state === 'listening');
  if (state !== 'speaking') orb.style.setProperty('--amp', '0');
}
function setCaption(text) { const c = document.getElementById('vcaption'); if (c) c.textContent = text; }

mounts.coach = () => {
  if (S.coachVoice) { setVoice(voiceState); return; }
  window.scrollTo(0, document.body.scrollHeight);
  if (S.coachPrompt) { const v = S.coachPrompt; S.coachPrompt = ''; save(); sendChat(v); }
};
async function sendChat(text) {
  const v = (text || '').trim();
  if (!v || pending) return;
  S.chat.push({ role: 'me', text: v.slice(0, 600), at: new Date().toISOString() });
  if (S.chat.length > 80) S.chat = S.chat.slice(-80);
  pending = true; save();
  if (S.coachVoice) { setVoice('thinking'); setCaption(`“${v}”`); } else { rerender(); window.scrollTo(0, document.body.scrollHeight); }
  const r = await coachReply(S.chat, ctx());
  pending = false;
  S.chat.push({ role: 'bot', text: r.text, at: new Date().toISOString() });
  save();
  if (S.coachVoice) {
    if (location.hash.startsWith('#/coach')) { setCaption(r.text); speak(r.text); } else voiceState = 'idle';
    return;
  }
  if (location.hash.startsWith('#/coach')) { rerender(); window.scrollTo(0, document.body.scrollHeight); }
}

// Natural voice from ElevenLabs (/api/speak); the phone's own voice only if that isn't available.
// One shared <audio> element, unlocked on a tap, so iPhones allow it to play after the reply arrives.
let player = null;
let audioCtx = null;
let meter = null;
function unlockAudio() {
  if (!player) { player = new Audio(); player.playsInline = true; }
  try { player.muted = true; const p = player.play(); if (p) p.catch(() => {}); player.pause(); player.muted = false; } catch (e) { /* ignore */ }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC && !audioCtx) {
      audioCtx = new AC();
      const src = audioCtx.createMediaElementSource(player);
      meter = audioCtx.createAnalyser(); meter.fftSize = 256;
      src.connect(meter); meter.connect(audioCtx.destination);
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { meter = null; }
}
function animateLevel() {
  const orb = document.getElementById('vorb');
  if (!orb || voiceState !== 'speaking') return;
  if (meter) {
    const buf = new Uint8Array(meter.frequencyBinCount);
    meter.getByteFrequencyData(buf);
    const avg = buf.reduce((a, b) => a + b, 0) / buf.length / 255;
    orb.style.setProperty('--amp', Math.min(1, avg * 2.2).toFixed(3));
  }
  requestAnimationFrame(animateLevel);
}
function stopSpeaking() {
  try { if (player) player.pause(); } catch (e) { /* ignore */ }
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  setVoice('idle');
}
async function speak(text) {
  stopSpeaking();
  setVoice('thinking');
  try {
    const res = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
    if (res.ok && (res.headers.get('content-type') || '').startsWith('audio/')) {
      if (!player) { player = new Audio(); player.playsInline = true; }
      if (player.src && player.src.startsWith('blob:')) URL.revokeObjectURL(player.src);
      player.src = URL.createObjectURL(await res.blob());
      if (audioCtx && audioCtx.state !== 'running') { try { await audioCtx.resume(); } catch (e) { /* ignore */ } }
      player.onended = () => setVoice('idle');
      player.onerror = () => setVoice('idle');
      await player.play();
      setVoice('speaking'); animateLevel();
      return;
    }
  } catch (e) { /* fall back below */ }
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.onend = () => setVoice('idle'); u.onerror = () => setVoice('idle');
      speechSynthesis.speak(u);
      setVoice('speaking');
      return;
    }
  } catch (e) { /* ignore */ }
  setVoice('idle');
}
actions.sendChat = () => { const i = document.getElementById('msg'); if (!i) return; const v = i.value; i.value = ''; sendChat(v); };
actions.quickSay = (el) => {
  const v = el.dataset.v;
  if (v === 'Yes, plan a break') { sendChat('Yes, help me plan a break for my toughest time.'); return; }
  sendChat(v);
};
actions.coachMode = (el) => {
  const voice = el.dataset.v === 'voice';
  if (!voice) stopSpeaking();
  S.coachVoice = voice; voiceState = 'idle'; save(); rerender();
  if (voice) unlockAudio();
};
let recognizer = null;
actions.voiceTalk = () => {
  unlockAudio();
  if (voiceState === 'speaking') { stopSpeaking(); return; }
  if (voiceState === 'listening') { try { recognizer && recognizer.stop(); } catch (e) { /* ignore */ } return; }
  if (pending) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice input isn’t available here. Type instead.'); return; }
  recognizer = new SR(); recognizer.lang = 'en-US'; recognizer.interimResults = true;
  let heard = '';
  recognizer.onresult = (e) => {
    heard = Array.from(e.results).map((r) => r[0].transcript).join(' ');
    setCaption(`“${heard}”`);
  };
  recognizer.onerror = (e) => { setVoice('idle'); if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Didn’t catch that. Try again.'); };
  recognizer.onend = () => { recognizer = null; if (heard.trim()) sendChat(heard); else if (voiceState === 'listening') setVoice('idle'); };
  try { recognizer.start(); setVoice('listening'); } catch (e) { setVoice('idle'); }
};
actions.voiceOrb = () => actions.voiceTalk();
actions.chatMic = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice isn’t available here. Type instead.'); return; }
  const btn = document.querySelector('.composer .mic');
  const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
  btn.classList.add('live');
  rec.onresult = (e) => { btn.classList.remove('live'); sendChat(e.results[0][0].transcript); };
  rec.onerror = () => { btn.classList.remove('live'); toast('Didn’t catch that. Try again.'); };
  rec.onend = () => btn.classList.remove('live');
  try { rec.start(); } catch (e) { btn.classList.remove('live'); }
};

/* ---------- Progress ---------- */
screens.progress = () => {
  const s = scoreInfo();
  const m = money();
  const p = patterns(30);
  const weeks = weeklyScores(6);
  const days = weekBars();
  const weekTotal = days.reduce((a, d) => a + d.value, 0);
  const before = (Number(S.profile.perDay) || 10) * 7;
  const idx = bandIndex(s.score);
  const md = mood();
  const tags = p.topTags.slice(0, 5);
  const maxTag = tags.length ? tags[0][1] : 1;
  const n = dayNumber();
  const badge = !s.tracked ? '<span class="badge">First score tomorrow</span>'
    : s.showDelta ? `<span class="badge ${s.delta >= 0 ? '' : 'coral'}">${s.delta >= 0 ? '+' : ''}${s.delta} this week</span>`
      : '<span class="badge">Updates each morning</span>';
  return `
<main class="screen">
  <div class="stack-sm"><h1 class="t-h1">Progress</h1><p class="t-sm">Day ${n} with ${fn()}. Slow and steady counts.</p></div>

  <section class="card white" aria-label="LIFTR Score">
    <div class="row between"><b style="font-size:15px">LIFTR Score</b>${badge}</div>
    <div style="position:relative;margin:4px 8px 0">
      ${gauge(s.score)}
      <div style="position:absolute;left:0;right:0;bottom:30px;text-align:center;display:flex;flex-direction:column;gap:2px;align-items:center">
        <span style="font-size:48px;font-weight:700;letter-spacing:-0.03em;line-height:1">${s.score}</span>
        <span style="font-size:15px;font-weight:700;color:var(--purple-deep)">${s.band.name}</span>
        <span class="t-sm">${!s.tracked ? 'Your starting point' : s.next ? `${s.toNext} points to ${s.next.name}` : 'Top band. Keep it going!'}</span>
      </div>
    </div>
    <div class="stack-sm" style="margin-top:4px">
      <span class="t-xs">How it’s built</span>
      <div style="display:flex;height:10px;border-radius:5px;overflow:hidden;gap:3px"><span style="flex:7;background:var(--purple)"></span><span style="flex:3;background:var(--lav-4)"></span></div>
      <div class="row between"><span class="t-sm"><b style="color:var(--ink)">70%</b> your last 3 months</span><span class="t-sm"><b style="color:var(--ink)">30%</b> since day one</span></div>
      <p class="t-sm">Fewer than before = higher score. A slip nudges it down a little. It never wipes it out.</p>
    </div>
  </section>

  <div class="grid-2">
    <div class="tile sky"><span class="corner">${icon('coin', 16, 2)}</span><span class="num-l">${fmtMoney(m.total)}</span><span class="t-sm">saved since day 1</span></div>
    <div class="tile"><span class="corner">${icon('sparkles', 16, 2)}</span><span class="num-l">${S.wins || 0}</span><span class="t-sm">cravings beaten</span></div>
  </div>

  <section class="card" aria-label="Last 7 days">
    <div class="stack-sm"><b style="font-size:16px">Last 7 days</b><span class="t-sm">${weekTotal} this week. Before LIFTR: about ${before} a week.</span></div>
    ${dayBars(days)}
    <div class="legend"><span><i style="background:var(--purple)"></i>What you had</span><span><i style="background:var(--ink);opacity:.55;height:2px;border-radius:0;width:12px"></i>Your limit</span><span><i style="background:var(--coral)"></i>Over</span></div>
  </section>

  <section class="card" aria-label="Score by week">
    <div class="row between"><b style="font-size:16px">Your score by week</b><span class="t-sm">6 weeks</span></div>
    ${n > 7 ? lineChart(weeks) : '<p class="t-sm">Your weekly line starts after your first week.</p>'}
  </section>

  <section class="card" aria-label="When cravings hit">
    <div class="row between"><b style="font-size:16px">When cravings hit</b><span class="t-sm">Last 30 days</span></div>
    ${p.total >= 3 ? `${bucketBars(p.byBucket)}<div class="legend"><span><i style="background:var(--purple)"></i>Toughest: ${esc(p.top.long)}</span>${tags[0] ? `<span><i style="background:var(--lav-4)"></i>Top trigger: ${esc(tags[0][0].toLowerCase())}</span>` : ''}</div>` : '<p class="t-sm">Log a few times and your pattern shows up here.</p>'}
  </section>

  ${tags.length ? `
  <section class="card" aria-label="What sets it off">
    <b style="font-size:16px">What sets it off</b>
    <div class="stack" style="gap:12px">${tags.map(([t, c]) => `<div class="hbar"><span>${esc(t)}</span><span class="track"><span class="fill" style="width:${Math.max(8, (c / maxTag) * 100).toFixed(0)}%"></span></span><b>${c}</b></div>`).join('')}</div>
  </section>` : ''}

  <section class="card" aria-label="${fn()}’s energy">
    <div class="row between"><b style="font-size:16px">${fn()}’s energy</b><span class="badge white">${BANDS[idx].energy}</span></div>
    <div class="row" style="gap:14px">
      <div class="mini-stage">${scene(moodScene(md))}${friendImg(S.friend.id, md, 140)}</div>
      <p class="t-body" style="color:var(--ink-2)">${fn()} gets tired when you smoke more. Energy comes back as you cut down.</p>
    </div>
    <div class="stages">${BANDS.map((b, i) => `<div class="stage ${i < idx ? 'done' : i === idx ? 'now' : ''}"><span class="bar"></span>${b.energy}</div>`).join('')}</div>
  </section>
</main>
${nav('progress')}`;
};
