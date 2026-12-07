// Welcome, the 3 sign-up steps, and the two pages people reach from iMessage links.
import { S, save, FRIENDS, REASONS, DEFAULT_TRIGGERS, TRIED, friendInfo, replaceState, demoState, dayKey, addDays, startOfDay, limitOn } from './state.js';
import { esc, icon, friendImg, headSrc, go, rerender, toast, b64e, b64d, appBase, smsLink, openSheet, closeSheet, scene } from './ui.js';
import { saveMedia, compressImage, deleteMedia, getMediaURL, copyMedia } from './media.js';

export const screens = {};
export const actions = {};
export const mounts = {};

const Q_TOTAL = 10;

function d() {
  if (!S.draft || typeof S.draft !== 'object') S.draft = {};
  const x = S.draft;
  if (x.friendId === undefined) x.friendId = 'smart';
  if (x.friendName === undefined) x.friendName = '';
  if (!Array.isArray(x.reasons)) x.reasons = [];
  if (x.forWho === undefined) x.forWho = '';
  if (x.custom === undefined) x.custom = '';
  if (x.note === undefined) x.note = '';
  if (x.media === undefined) x.media = null;
  if (x.name === undefined) x.name = '';
  if (!Array.isArray(x.uses)) x.uses = ['cig'];
  if (x.perDay === undefined) x.perDay = 10;
  if (x.weekly === undefined) x.weekly = 40;
  if (!Array.isArray(x.triggers)) x.triggers = [];
  if (!Array.isArray(x.customTags)) x.customTags = [];
  if (!Array.isArray(x.tried)) x.tried = [];
  if (x.pace === undefined) x.pace = 'cutdown';
  if (x.quitDate === undefined) x.quitDate = '';
  if (x.tone === undefined) x.tone = 'friend';
  if (x.checkins === undefined) x.checkins = 'tough';
  if (x.private === undefined) x.private = true;
  if (x.q === undefined) x.q = 0;
  return x;
}
const fn = () => esc((d().friendName || '').trim() || 'your friend');

function header(step, back, label) {
  const segs = [1, 2, 3].map((i) => `<span class="${i < step ? 'done' : i === step ? 'now' : ''}"></span>`).join('');
  return `<div class="back-row"><button class="icon-btn" data-go="${back}" aria-label="Back">${icon('back', 20, 2.2)}</button><div class="steps" aria-hidden="true">${segs}</div><span class="qcount">${label || `${step} of 3`}</span></div>`;
}
function editBar(label = 'Save') {
  return `<div class="bottom-bar"><button class="btn" data-act="saveEdit">${label}</button><button class="link-btn" data-go="settings">Cancel</button></div>`;
}

/* ---------- Welcome ---------- */
screens.welcome = () => `
<main class="welcome">
  <img class="logo" src="assets/logo.png" alt="LIFTR">
  <div class="cast" aria-hidden="true">
    ${scene('great')}
    ${friendImg('sporty', 'great', 226, 'left:8px;transform:rotate(-6deg);')}
    ${friendImg('caring', 'ok', 214, 'right:10px;transform:rotate(5deg);')}
    ${friendImg('smart', 'ok', 282, 'left:50%;margin-left:-72px;z-index:2;')}
  </div>
  <h1 class="t-display" style="font-size:34px">Your best friend in <span class="hl">quitting smoking.</span></h1>
  <p class="t-body muted">Pick a friend, set your pace, and keep your reason close.</p>
  <div class="stack" style="margin-top:auto">
    <button class="btn" data-act="startOnboarding">Get started</button>
    <button class="btn ghost" data-act="demo">Explore a demo</button>
  </div>
</main>`;

actions.startOnboarding = () => { d(); S.draft.edit = false; save(); go('start/friend'); };
actions.demo = () => { replaceState(demoState()); toast('Demo loaded. This is Alex’s app.'); go('home'); };

/* ---------- Step 1: friend ---------- */
screens['start/friend'] = () => {
  const x = d();
  const f = friendInfo(x.friendId);
  const edit = x.edit;
  return `
<main class="screen no-nav">
  ${edit ? `<div class="back-row"><button class="icon-btn" data-go="settings" aria-label="Back">${icon('back', 20, 2.2)}</button><h1 class="t-h2" style="flex:1">Your friend</h1></div>` : header(1, 'welcome')}
  <div class="stack-sm">
    <h1 class="t-h1">Pick your friend</h1>
    <p class="t-body muted">They quit with you, every day.</p>
  </div>
  <div class="friend-stage">
    ${scene('ok')}
    <span class="trait">${esc(f.title)}<br><span class="muted" style="font-weight:500">${esc(f.trait)}</span></span>
    ${friendImg(f.id, 'ok', 226)}
  </div>
  <div class="friends" role="radiogroup" aria-label="Friends">
    ${FRIENDS.map((o) => `<button class="friend-opt ${o.id === x.friendId ? 'on' : ''}" role="radio" aria-checked="${o.id === x.friendId}" data-act="pickFriend" data-id="${o.id}"><img src="${headSrc(o.id)}" alt="">${o.label}</button>`).join('')}
  </div>
  <div class="field">
    <label for="fname">Name your friend</label>
    <input id="fname" class="input" maxlength="16" placeholder="Type a name" value="${esc(x.friendName)}" data-input="setFriendName" autocomplete="off" enterkeyhint="done">
  </div>
  ${edit ? editBar() : `<div class="bottom-bar"><button class="btn" id="next" data-act="next1" ${x.friendName.trim() ? '' : 'disabled'}>Next</button></div>`}
</main>`;
};
actions.pickFriend = (el) => { d().friendId = el.dataset.id; save(); rerender(); };
actions.setFriendName = (el) => {
  d().friendName = el.value.slice(0, 16); save();
  const b = document.getElementById('next'); if (b) b.disabled = !el.value.trim();
};
actions.next1 = () => { if (!d().friendName.trim()) return; go('start/why'); };

/* ---------- Step 2: why ---------- */
screens['start/why'] = () => {
  const x = d();
  const order = x.reasons;
  const tile = (id, label, ic) => {
    const i = order.indexOf(id);
    return `<button class="reason ${i >= 0 ? 'on' : ''}" aria-pressed="${i >= 0}" data-act="toggleReason" data-id="${id}"><span class="ico">${icon(ic, 20, 2)}</span><b>${label}</b>${i >= 0 ? `<span class="num">${i + 1}</span>` : ''}</button>`;
  };
  const who = order.includes('family') || order.includes('partner');
  const media = x.media;
  return `
<main class="screen no-nav">
  ${x.edit ? `<div class="back-row"><button class="icon-btn" data-go="settings" aria-label="Back">${icon('back', 20, 2.2)}</button><h1 class="t-h2" style="flex:1">Your why</h1></div>` : header(2, 'start/friend')}
  <div class="stack-sm">
    <h1 class="t-h1">What are you quitting for?</h1>
    <p class="t-body muted">Pick up to 2. ${fn()} will remind you when it’s hard.</p>
  </div>
  <div class="reasons">
    ${REASONS.map((r) => tile(r.id, r.label, r.icon)).join('')}
    ${tile('custom', 'Write your own', 'edit')}
  </div>
  ${who ? `<div class="field"><label for="who">Who is it for? <span class="muted" style="font-weight:500">(optional)</span></label><input id="who" class="input" maxlength="20" placeholder="Their name, like Mia" value="${esc(x.forWho)}" data-input="setWho" autocomplete="off"></div>` : ''}
  ${order.includes('custom') ? `<div class="field"><label for="custom">Your reason</label><input id="custom" class="input" maxlength="28" placeholder="Like running my first 10K" value="${esc(x.custom)}" data-input="setCustom" autocomplete="off"></div>` : ''}
  <div class="stack-sm" style="margin-top:6px">
    <h2 class="t-h2">Add a reminder</h2>
    <p class="t-sm">A photo, video or note. It pops up when a craving hits.</p>
  </div>
  <div class="pickers">
    <label class="picker ${media && media.type === 'image' ? 'on' : ''}">${icon('camera', 24)}Photo<input type="file" accept="image/*" data-change="pickPhoto" aria-label="Add a photo"></label>
    <label class="picker ${media && media.type === 'video' ? 'on' : ''}">${icon('video', 24)}Video<input type="file" accept="video/*" data-change="pickVideo" aria-label="Add a video"></label>
    <button class="picker ${x.noteOpen || x.note ? 'on' : ''}" data-act="toggleNote">${icon('note', 24)}Note</button>
  </div>
  ${media ? `<div class="why-preview">${media.type === 'video' ? '<video data-media="why" controls playsinline preload="metadata"></video>' : '<img data-media="why" alt="Your reminder photo">'}<button class="icon-btn white x" data-act="removeMedia" aria-label="Remove">${icon('close', 18, 2.2)}</button></div>` : ''}
  ${x.noteOpen || x.note ? `<div class="field"><label for="note">A note to future you</label><textarea id="note" class="textarea" maxlength="160" placeholder="Mia starts school next year. I want to be there." data-input="setNote">${esc(x.note)}</textarea></div>` : ''}
  ${x.edit ? editBar() : `<div class="bottom-bar"><button class="btn" id="next" data-act="next2" ${order.length ? '' : 'disabled'}>Next</button><p class="hint center">You can change this later.</p></div>`}
</main>`;
};
actions.toggleReason = (el) => {
  const x = d(); const id = el.dataset.id;
  const i = x.reasons.indexOf(id);
  if (i >= 0) x.reasons.splice(i, 1);
  else if (x.reasons.length >= 2) { toast('Pick up to 2. Tap one to remove it.'); return; }
  else x.reasons.push(id);
  save(); rerender();
};
actions.setWho = (el) => { d().forWho = el.value.slice(0, 20); save(); };
actions.setCustom = (el) => { d().custom = el.value.slice(0, 28); save(); };
actions.setNote = (el) => { d().note = el.value.slice(0, 160); save(); };
actions.toggleNote = () => { const x = d(); x.noteOpen = !x.noteOpen || !!x.note; save(); rerender(); setTimeout(() => { const n = document.getElementById('note'); if (n) n.focus(); }, 60); };
actions.pickPhoto = async (el) => {
  const file = el.files && el.files[0]; if (!file) return;
  toast('Adding your photo…');
  try { const blob = await compressImage(file); await saveMedia('why-draft', blob); d().media = { type: 'image' }; save(); rerender(); toast('Photo added.'); }
  catch (e) { toast('Couldn’t add that photo. Try another one.'); }
};
actions.pickVideo = async (el) => {
  const file = el.files && el.files[0]; if (!file) return;
  if (file.size > 80 * 1024 * 1024) { toast('That video is too big. Try one under 1 minute.'); return; }
  toast('Adding your video…');
  try { await saveMedia('why-draft', file); d().media = { type: 'video' }; save(); rerender(); toast('Video added.'); }
  catch (e) { toast('Couldn’t add that video. Try another one.'); }
};
actions.removeMedia = async () => { await deleteMedia('why-draft'); d().media = null; save(); rerender(); };
actions.next2 = () => { if (!d().reasons.length) return; d().q = 0; save(); go('start/you'); };
mounts['start/why'] = async () => {
  const url = await getMediaURL('why-draft');
  document.querySelectorAll('[data-media="why"]').forEach((m) => { if (url) m.src = url; });
};

/* ---------- Step 3: about you (one question at a time) ---------- */
const QUESTIONS = [
  { id: 'name', title: () => `What should ${fn()} call you?` },
  { id: 'uses', title: () => 'What do you use?', hint: 'Pick all that apply.' },
  { id: 'perDay', title: () => 'How many a day, usually?', hint: 'Count each cigarette or vape session.' },
  { id: 'weekly', title: () => 'What do you spend in a week?', hint: 'We use it to show what you save.' },
  { id: 'triggers', title: () => 'When do you smoke most?', hint: 'These become your quick tags when you log.' },
  { id: 'tried', title: () => 'Have you tried quitting before?', hint: 'Pick all that apply.' },
  { id: 'pace', title: () => 'How do you want to quit?' },
  { id: 'tone', title: () => `How should ${fn()} talk to you?` },
  { id: 'checkins', title: () => `How often should ${fn()} check in?` },
  { id: 'private', title: () => 'Keep it private?', hint: 'For reminders that show on your lock screen.' },
];

function option(act, value, on, title, sub, ic) {
  return `<button class="option ${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-v="${value}">${ic ? `<span class="ico">${icon(ic, 20, 2)}</span>` : ''}<span class="txt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="tick">${on ? `<span style="color:#fff">${icon('check', 14, 3)}</span>` : ''}</span></button>`;
}

function questionBody(q, x) {
  switch (q.id) {
    case 'name':
      return `<div class="field"><label class="sr-only" for="uname">Your name</label><input id="uname" class="input" maxlength="20" placeholder="Your first name" value="${esc(x.name)}" data-input="setName" autocomplete="given-name" enterkeyhint="next"></div>`;
    case 'uses':
      return `<div class="stack">${[['cig', 'Cigarettes', 'cig'], ['vape', 'Vapes', 'vape'], ['pouch', 'Nicotine pouches', 'pouch']].map(([v, t, ic]) => option('toggleUse', v, x.uses.includes(v), t, '', ic)).join('')}</div>`;
    case 'perDay':
      return `<div class="stepper"><button data-act="perDay" data-v="-1" aria-label="Less">−</button><output aria-live="polite">${x.perDay}</output><button data-act="perDay" data-v="1" aria-label="More">+</button></div>
      <p class="hint center">That’s your starting point. Your first limit is ${Math.max(0, x.perDay - 1)} a day.</p>`;
    case 'weekly':
      return `<div class="money"><span>$</span><input class="input" inputmode="decimal" maxlength="5" value="${esc(x.weekly)}" data-input="setWeekly" aria-label="Dollars a week"></div>`;
    case 'triggers': {
      const list = [...new Set([...DEFAULT_TRIGGERS, ...x.customTags])];
      return `<div class="chips">${list.map((t) => `<button class="chip ${x.triggers.includes(t) ? 'on' : ''}" aria-pressed="${x.triggers.includes(t)}" data-act="toggleTrigger" data-v="${esc(t)}">${esc(t)}</button>`).join('')}<button class="chip add" data-act="addTriggerOpen">${icon('plus', 16, 2.2)}Add your own</button></div>`;
    }
    case 'tried':
      return `<div class="chips">${TRIED.map((t) => `<button class="chip ${x.tried.includes(t) ? 'on' : ''}" aria-pressed="${x.tried.includes(t)}" data-act="toggleTried" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    case 'pace': {
      const min = dayKey(addDays(new Date(), 2));
      return `<div class="stack">${option('setPace', 'cutdown', x.pace === 'cutdown', 'Cut down step by step', 'Your daily limit drops by 1 each week.', 'chart')}
      ${option('setPace', 'quitday', x.pace === 'quitday', 'Pick a quit day', 'We ease you down to zero by that day.', 'calendar')}</div>
      ${x.pace === 'quitday' ? `<div class="field"><label for="qd">Your quit day</label><input id="qd" class="input" type="date" min="${min}" value="${esc(x.quitDate)}" data-change="setQuitDate"></div>` : ''}`;
    }
    case 'tone': {
      const name = fn();
      return `<div class="stack">
      ${option('setTone', 'friend', x.tone === 'friend', 'Like a friend', `“Hey, you’ve got this. Want to walk it off?”`, 'heart')}
      ${option('setTone', 'calm', x.tone === 'calm', 'Calm and clear', '“A craving passes in a few minutes. Try one slow breath.”', 'wind')}
      ${option('setTone', 'push', x.tone === 'push', 'Push me', `“Not this one. Beat it and log the win.”`, 'sparkles')}</div>
      <p class="hint">${name} will talk this way in the coach and in check-ins.</p>`;
    }
    case 'checkins':
      return `<div class="stack">
      ${option('setCheckins', 'tough', x.checkins === 'tough', 'At my tough times', 'Only before the hours you usually smoke. Recommended.', 'clock')}
      ${option('setCheckins', 'daily', x.checkins === 'daily', 'Once a day', 'A short “how are you?” each day.', 'bell')}
      ${option('setCheckins', 'ask', x.checkins === 'ask', 'Only when I open the app', 'No reminders.', 'home')}</div>`;
    case 'private':
      return `<div class="stack">
      ${option('setPrivate', 'yes', x.private, 'Yes, keep words neutral', 'Reminders won’t say “smoking” or “craving”.', 'shield')}
      ${option('setPrivate', 'no', !x.private, 'No, that’s fine', 'Reminders can be direct.', 'bell')}</div>`;
    default: return '';
  }
}

function canNext(q, x) {
  if (q.id === 'name') return !!x.name.trim();
  if (q.id === 'uses') return x.uses.length > 0;
  if (q.id === 'pace') return x.pace === 'cutdown' || !!x.quitDate;
  return true;
}

screens['start/you'] = () => {
  const x = d();
  if (x.q >= Q_TOTAL) return doneScreen(x);
  const q = QUESTIONS[x.q];
  const back = x.q === 0 ? 'start/why' : '';
  const label = `${x.q + 1} of ${Q_TOTAL}`;
  const head = x.edit
    ? `<div class="back-row"><button class="icon-btn" data-go="settings" aria-label="Back">${icon('back', 20, 2.2)}</button><span style="flex:1"></span></div>`
    : `<div class="back-row"><button class="icon-btn" ${back ? `data-go="${back}"` : 'data-act="prevQ"'} aria-label="Back">${icon('back', 20, 2.2)}</button><div class="steps" aria-hidden="true"><span class="done"></span><span class="done"></span><span class="now"></span></div><span class="qcount">3 of 3</span></div>`;
  const skip = ['weekly', 'triggers', 'tried'].includes(q.id);
  return `
<main class="screen no-nav">
  ${head}
  ${x.edit ? '' : `<p class="qcount" style="margin:2px 0 0">Question ${label}</p>`}
  <div class="row" style="gap:12px;align-items:flex-start">
    <div class="stack-sm" style="flex:1">
      <h1 class="t-h1">${q.title()}</h1>
      ${q.hint ? `<p class="t-sm">${q.hint}</p>` : ''}
    </div>
    <img src="${headSrc(x.friendId)}" alt="" style="width:52px;height:52px;border-radius:26px;background:var(--lav-2);flex:none">
  </div>
  ${questionBody(q, x)}
  ${x.edit ? editBar() : `<div class="bottom-bar"><button class="btn" id="next" data-act="nextQ" ${canNext(q, x) ? '' : 'disabled'}>Next</button>${skip ? '<button class="link-btn" data-act="nextQ" data-skip="1">Skip</button>' : ''}</div>`}
</main>`;
};

function doneScreen(x) {
  const limit = Math.max(0, x.perDay - 1);
  return `
<main class="screen no-nav">
  <div class="back-row"><button class="icon-btn" data-act="prevQ" aria-label="Back">${icon('back', 20, 2.2)}</button><div class="steps" aria-hidden="true"><span class="done"></span><span class="done"></span><span class="done"></span></div><span class="qcount">Done</span></div>
  <div class="friend-stage" style="height:280px">
    ${scene('great')}
    <span class="trait">Let’s do this, ${esc(x.name.trim())}!</span>
    ${friendImg(x.friendId, 'great', 250)}
  </div>
  <h1 class="t-display">${fn()} is ready when you are.</h1>
  <div class="card">
    <div class="row between"><span class="t-sm">Today’s limit</span><b>${x.pace === 'quitday' ? 'Easing down' : `${limit} a day`}</b></div>
    <div class="row between"><span class="t-sm">Your pace</span><b>${x.pace === 'quitday' ? 'Quit day' : 'Cut down'}</b></div>
    <div class="row between"><span class="t-sm">${fn()} talks</span><b>${{ friend: 'Like a friend', calm: 'Calm and clear', push: 'Push me' }[x.tone]}</b></div>
  </div>
  <div class="bottom-bar"><button class="btn" data-act="finish">Start</button></div>
</main>`;
}

actions.setName = (el) => { d().name = el.value.slice(0, 20); save(); const b = document.getElementById('next'); if (b) b.disabled = !el.value.trim(); };
actions.toggleUse = (el) => { const x = d(); const v = el.dataset.v; const i = x.uses.indexOf(v); if (i >= 0) x.uses.splice(i, 1); else x.uses.push(v); save(); rerender(); };
actions.perDay = (el) => { const x = d(); x.perDay = Math.max(1, Math.min(60, Number(x.perDay) + Number(el.dataset.v))); save(); rerender(); };
actions.setWeekly = (el) => { const v = parseFloat(String(el.value).replace(/[^\d.]/g, '')); d().weekly = Number.isFinite(v) ? Math.min(2000, v) : 0; save(); };
actions.toggleTrigger = (el) => { const x = d(); const v = el.dataset.v; const i = x.triggers.indexOf(v); if (i >= 0) x.triggers.splice(i, 1); else x.triggers.push(v); save(); rerender(); };
actions.addTriggerOpen = () => {
  openSheet(`<h2 class="t-h2">Add your own</h2><p class="t-sm">Like “Driving” or “After class”.</p>
  <input id="newTrig" class="input" maxlength="20" placeholder="Type a moment" autocomplete="off">
  <button class="btn" data-act="addTrigger">Add</button>`, 'Add your own');
};
actions.addTrigger = () => {
  const v = (document.getElementById('newTrig').value || '').trim().slice(0, 20);
  if (!v) return;
  const x = d();
  if (!x.customTags.includes(v)) x.customTags.push(v);
  if (!x.triggers.includes(v)) x.triggers.push(v);
  save(); closeSheet(); rerender();
};
actions.toggleTried = (el) => {
  const x = d(); const v = el.dataset.v;
  if (v === 'Not yet') x.tried = x.tried.includes(v) ? [] : ['Not yet'];
  else { x.tried = x.tried.filter((t) => t !== 'Not yet'); const i = x.tried.indexOf(v); if (i >= 0) x.tried.splice(i, 1); else x.tried.push(v); }
  save(); rerender();
};
actions.setPace = (el) => { d().pace = el.dataset.v; save(); rerender(); };
actions.setQuitDate = (el) => { d().quitDate = el.value; save(); rerender(); };
actions.setTone = (el) => { d().tone = el.dataset.v; save(); rerender(); };
actions.setCheckins = (el) => { d().checkins = el.dataset.v; save(); rerender(); };
actions.setPrivate = (el) => { d().private = el.dataset.v === 'yes'; save(); rerender(); };
actions.nextQ = (el) => {
  const x = d(); const q = QUESTIONS[x.q];
  if (!el.dataset.skip && !canNext(q, x)) return;
  x.q = Math.min(Q_TOTAL, x.q + 1); save(); rerender(); window.scrollTo(0, 0);
};
actions.prevQ = () => { const x = d(); if (x.q <= 0) { go('start/why'); return; } x.q -= 1; save(); rerender(); };

actions.finish = async () => {
  const x = d();
  S.user.name = x.name.trim();
  S.friend = { id: x.friendId, name: x.friendName.trim() };
  S.why = { reasons: [...x.reasons], forWho: x.forWho.trim(), custom: x.custom.trim(), note: x.note.trim(), media: x.media };
  S.profile = { uses: [...x.uses], perDay: x.perDay, weekly: x.weekly, triggers: [...x.triggers], tried: [...x.tried], pace: x.pace, quitDate: x.quitDate, tone: x.tone, checkins: x.checkins, private: x.private };
  S.customTags = [...x.customTags];
  S.startedAt = startOfDay(new Date()).toISOString();
  S.onboarded = true;
  if (x.media) await copyMedia('why-draft', 'why');
  S.draft = { q: 0 };
  save();
  toast(`Welcome, ${S.user.name}. ${S.friend.name} is with you.`);
  go('home');
};

/* ---------- Editing from Settings reuses these screens ---------- */
export async function beginEdit(target, q = 0) {
  S.draft = {
    edit: true, target, q,
    friendId: S.friend.id, friendName: S.friend.name,
    reasons: [...(S.why.reasons || [])], forWho: S.why.forWho || '', custom: S.why.custom || '', note: S.why.note || '', media: S.why.media || null,
    name: S.user.name || '', uses: [...S.profile.uses], perDay: S.profile.perDay, weekly: S.profile.weekly,
    triggers: [...S.profile.triggers], customTags: [...S.customTags], tried: [...S.profile.tried], pace: S.profile.pace, quitDate: S.profile.quitDate || '',
    tone: S.profile.tone, checkins: S.profile.checkins, private: S.profile.private,
  };
  if (S.why.media) await copyMedia('why', 'why-draft');
  else await deleteMedia('why-draft');
  save();
  go(target);
}
actions.saveEdit = async () => {
  const x = d();
  if (x.target === 'start/friend') {
    if (!x.friendName.trim()) { toast('Give your friend a name.'); return; }
    S.friend = { id: x.friendId, name: x.friendName.trim() };
  } else if (x.target === 'start/why') {
    if (!x.reasons.length) { toast('Pick at least one reason.'); return; }
    S.why = { reasons: [...x.reasons], forWho: x.forWho.trim(), custom: x.custom.trim(), note: x.note.trim(), media: x.media };
    if (x.media) await copyMedia('why-draft', 'why');
    else await deleteMedia('why');
  } else {
    const q = QUESTIONS[x.q];
    if (!canNext(q, x)) { toast('Finish this one first.'); return; }
    if (q.id === 'name') S.user.name = x.name.trim();
    else if (q.id === 'triggers') { S.profile.triggers = [...x.triggers]; S.customTags = [...x.customTags]; }
    else S.profile[q.id] = Array.isArray(x[q.id]) ? [...x[q.id]] : x[q.id];
    if (q.id === 'pace') S.profile.quitDate = x.quitDate;
  }
  S.draft = { q: 0 };
  save(); toast('Saved.'); go('settings');
};

/* ---------- Invite: what the supporter sees after tapping the iMessage link ---------- */
screens.invite = (params) => {
  const inv = b64d(params.get('d'));
  if (!inv || !inv.f) {
    return `<main class="screen no-nav"><img class="logo" src="assets/logo.png" alt="LIFTR"><h1 class="t-h1">This link isn’t complete.</h1><p class="t-body muted">Ask your friend to send it again.</p></main>`;
  }
  const from = esc(String(inv.f).slice(0, 20));
  const fid = FRIENDS.some((f) => f.id === inv.c) ? inv.c : 'smart';
  if (S.inviteSent === params.get('d')) {
    return `<main class="screen no-nav"><img class="logo" src="assets/logo.png" alt="LIFTR">
    <div class="friend-stage" style="height:280px">${scene('great')}${friendImg(fid, 'great', 250)}</div>
    <h1 class="t-h1">You’re in. Thank you for showing up for ${from}.</h1>
    <p class="t-body muted">${from} will see your note when a craving hits. You can close this page.</p></main>`;
  }
  if (S.inviteDeclined === params.get('d')) {
    return `<main class="screen no-nav"><img class="logo" src="assets/logo.png" alt="LIFTR"><h1 class="t-h1">No problem. Nothing was sent.</h1><p class="t-body muted">If you change your mind, open the link again.</p><button class="btn ghost" data-act="inviteUndo">Write a note after all</button></main>`;
  }
  const ideas = ['You’ve got this.', 'Proud of you. Call me anytime.', 'One craving at a time. I’m with you.'];
  return `
<main class="screen no-nav">
  <img class="logo" src="assets/logo.png" alt="LIFTR">
  <div class="friend-stage" style="height:240px">
    ${scene('great')}
    ${inv.n ? `<span class="trait">Hi ${esc(String(inv.n).slice(0, 20))}!</span>` : ''}
    ${friendImg(fid, 'great', 212)}
  </div>
  <div class="stack-sm">
    <h1 class="t-h1">${from} asked you to cheer them on.</h1>
    <p class="t-body muted">${from} is cutting down on smoking with LIFTR. Write a short note. They’ll see it when a craving hits.</p>
  </div>
  <div class="row" style="gap:16px;flex-wrap:wrap">
    <span class="badge green">${icon('check', 14, 3)}&nbsp;No app or account</span>
    <span class="badge green">${icon('check', 14, 3)}&nbsp;Only ${from} sees it</span>
  </div>
  <div class="field"><label for="noteText">Your note</label><textarea id="noteText" class="textarea" maxlength="200" placeholder="You’ve got this. I’m proud of you." data-input="noteDraft">${esc(S.noteDraft || '')}</textarea></div>
  <div class="chips">${ideas.map((t) => `<button class="chip sm" data-act="noteIdea" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
  <div class="field"><label for="noteFrom">Your name</label><input id="noteFrom" class="input" maxlength="20" value="${esc(S.noteFrom || inv.n || '')}" data-input="noteFrom" autocomplete="given-name"></div>
  <div class="bottom-bar">
    <button class="btn" data-act="sendNote" data-d="${esc(params.get('d'))}">${icon('send', 18, 2.2)}Send to ${from}</button>
    <button class="link-btn" data-act="declineInvite" data-d="${esc(params.get('d'))}">No thanks</button>
  </div>
</main>`;
};
actions.noteDraft = (el) => { S.noteDraft = el.value.slice(0, 200); save(); };
actions.noteFrom = (el) => { S.noteFrom = el.value.slice(0, 20); save(); };
actions.noteIdea = (el) => { const t = document.getElementById('noteText'); t.value = el.dataset.v; S.noteDraft = el.dataset.v; save(); t.focus(); };
actions.declineInvite = (el) => { S.inviteDeclined = el.dataset.d; save(); rerender(); };
actions.inviteUndo = () => { S.inviteDeclined = ''; save(); rerender(); };
actions.sendNote = async (el) => {
  const inv = b64d(el.dataset.d) || {};
  const text = (document.getElementById('noteText').value || '').trim();
  const name = (document.getElementById('noteFrom').value || '').trim();
  if (!text) { toast('Write a short note first.'); return; }
  if (!name) { toast('Add your name so they know it’s you.'); return; }
  const payload = b64e({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, from: name.slice(0, 20), text: text.slice(0, 200), i: inv.id || '' });
  const link = `${appBase()}#/note?d=${payload}`;
  const message = `${text}\n— ${name}\n\nSave my note in LIFTR: ${link}`;
  S.inviteSent = el.dataset.d; save();
  if (navigator.share) {
    try { await navigator.share({ text: message }); rerender(); return; } catch (e) { if (e && e.name === 'AbortError') { S.inviteSent = ''; save(); return; } }
  }
  location.href = smsLink(inv.p || '', message);
  setTimeout(rerender, 400);
};

/* ---------- Note: the smoker taps the link that comes back in iMessage ---------- */
screens.note = (params) => {
  const n = b64d(params.get('d'));
  if (!n || !n.text) return `<main class="screen no-nav"><img class="logo" src="assets/logo.png" alt="LIFTR"><h1 class="t-h1">This note link isn’t complete.</h1></main>`;
  if (!S.onboarded) {
    return `
<main class="screen no-nav">
  <img class="logo" src="assets/logo.png" alt="LIFTR">
  <h1 class="t-h1">${esc(String(n.from || 'A friend').slice(0, 20))} sent you a note</h1>
  <div class="card"><p class="t-body" style="font-size:18px;font-weight:600">“${esc(String(n.text).slice(0, 200))}”</p></div>
  <div class="card white">
    <b style="font-size:16px">Using LIFTR from your home screen?</b>
    <p class="t-sm">Copy this note. Then open LIFTR and go to Circle → Paste a note.</p>
    <button class="btn soft" data-act="copyNote">${icon('note', 18, 2)}Copy note</button>
  </div>
  <div class="bottom-bar"><button class="btn ghost" data-go="welcome">New to LIFTR? Start here</button></div>
</main>`;
  }
  const saved = S.notes.some((x) => x.id === n.id);
  return `
<main class="screen no-nav">
  ${''}<div class="back-row"><button class="icon-btn" data-go="home" aria-label="Home">${icon('back', 20, 2.2)}</button><span style="flex:1"></span></div>
  <div class="friend-stage" style="height:240px">${scene('great')}${friendImg(S.friend.id, 'great', 212)}</div>
  <h1 class="t-h1">${esc(String(n.from || 'A friend').slice(0, 20))} sent you a note</h1>
  <div class="card"><p class="t-body" style="font-size:18px;font-weight:600">“${esc(String(n.text).slice(0, 200))}”</p></div>
  <div class="bottom-bar">${saved ? '<button class="btn soft" data-go="circle">Saved. See your circle</button>' : `<button class="btn" data-act="saveNote" data-d="${esc(params.get('d'))}">Save to my circle</button>`}</div>
</main>`;
};
actions.copyNote = async () => {
  try { await navigator.clipboard.writeText(location.href); toast('Copied. Now open LIFTR.'); }
  catch (e) { toast('Press and hold the link in Messages, then copy it.'); }
};
export function addNote(n) {
  if (!n || !n.text) return false;
  if (!n.id) n.id = `n${Date.now().toString(36)}`;
  if (!S.notes.some((x) => x.id === n.id)) S.notes.unshift({ id: n.id, from: String(n.from || 'A friend').slice(0, 20), text: String(n.text).slice(0, 200), at: new Date().toISOString(), fresh: true });
  const person = S.circle.find((p) => p.id === n.i) || S.circle.find((p) => p.name.toLowerCase() === String(n.from).toLowerCase());
  if (person) person.status = 'note';
  else S.circle.push({ id: (typeof n.i === 'string' && /^[a-z0-9]{1,24}$/i.test(n.i)) ? n.i : `c${Date.now()}`, name: String(n.from || 'A friend').slice(0, 20), relation: 'Friend', status: 'note', at: new Date().toISOString() });
  save();
  return true;
}
actions.saveNote = (el) => {
  const n = b64d(el.dataset.d); if (!n) return;
  addNote(n); toast('Saved. It’ll show when cravings hit.'); go('circle');
};

export { QUESTIONS, limitOn };
