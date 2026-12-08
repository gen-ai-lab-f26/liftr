// Circle (iMessage invites), Check-ins (the original notification look), LIFTR Care, Night out, Settings.
import {
  S, save, friendName, userName, dayKey, addDays, patterns, today, limitOn, isTracked, countOn,
  activeNight, nightToReview, countSince, replaceState, demoState, resetState, freshState, FRIENDS, deviceId,
} from './state.js';
import {
  esc, icon, friendImg, headSrc, nav, backRow, openSheet, closeSheet, toast, go, rerender,
  b64e, b64d, appBase, smsLink, downloadICS, timeAgo, whyLine, scene, moodScene,
} from './ui.js';
import { ring } from './charts.js';
import { clearMedia } from './media.js';
import { beginEdit, addNote } from './onboarding.js';
import { CONFIG } from './config.js';
import { pushSupported, pushState, enablePush, disablePush } from './push.js';

export const screens = {};
export const actions = {};
export const mounts = {};

const fn = () => esc(friendName());

/* ---------- Circle ---------- */
function challengeDays(c) {
  const start = new Date(c.startedAt);
  let ok = 0; let done = 0;
  for (let i = 0; i < c.days; i++) {
    const d = addDays(start, i);
    if (d > new Date()) break;
    const k = dayKey(d);
    done += 1;
    if (isTracked(k) && countOn(k) <= limitOn(d)) ok += 1;
  }
  return { ok, done };
}
screens.circle = () => {
  const people = S.circle;
  const notes = S.notes;
  const c = S.challenge;
  const cd = c ? challengeDays(c) : null;
  const status = (p) => (p.status === 'note' ? '<span class="badge green">Sent a note</span>' : '<span class="badge">Waiting</span>');
  return `
<main class="screen">
  <div class="stack-sm"><h1 class="t-h1">Your circle</h1><p class="t-sm">People cheering you on. Nothing is shared until they say yes.</p></div>

  <section class="card" aria-label="Notes for tough moments">
    <div class="stack-sm"><b style="font-size:16px">Notes for tough moments</b><span class="t-sm">They show up in craving help.</span></div>
    ${notes.length ? notes.slice(0, 4).map((n) => `
      <div class="row" style="align-items:flex-start;gap:12px;background:#fff;border-radius:18px;padding:12px 14px">
        <span style="width:38px;height:38px;border-radius:19px;background:var(--lav-2);color:var(--purple-deep);font-weight:700;display:flex;align-items:center;justify-content:center;flex:none">${esc(n.from.charAt(0).toUpperCase())}</span>
        <span class="stack-sm" style="flex:1"><b style="font-size:15px">${esc(n.from)}</b><span class="t-body" style="font-size:15px">“${esc(n.text)}”</span><span class="t-sm">${timeAgo(n.at)}</span></span>
      </div>`).join('') : '<p class="t-sm">No notes yet. Invite someone and their note shows up here.</p>'}
    <button class="link-btn" data-act="pasteNoteOpen" style="align-self:flex-start;padding:4px 0">${icon('note', 16, 2)} Paste a note</button>
  </section>

  ${people.length ? `
  <div class="list">
    ${people.map((p) => `
    <div class="list-row">
      <span class="ico" style="font-weight:700;font-size:16px">${esc(p.name.charAt(0).toUpperCase())}</span>
      <span class="txt"><b>${esc(p.name)}</b><span>${esc(p.relation)}</span></span>
      ${status(p)}
      ${p.status !== 'note' ? `<button class="icon-btn" data-act="resendInvite" data-id="${esc(p.id)}" aria-label="Send again to ${esc(p.name)}" style="width:38px;height:38px">${icon('send', 16, 2)}</button>` : ''}
    </div>`).join('')}
  </div>` : ''}

  <button class="btn" data-act="inviteOpen">${icon('plus', 20, 2.4)}Invite someone</button>

  <div class="grid-3" aria-label="How it works">
    ${[['1', 'You send a text'], ['2', 'They tap the link'], ['3', 'They write you a note']].map(([n, t]) => `
    <div class="stack-sm" style="align-items:center;text-align:center;gap:6px">
      <span style="width:30px;height:30px;border-radius:15px;background:var(--lav-2);color:var(--purple-deep);font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center">${n}</span>
      <span class="t-sm">${t}</span>
    </div>`).join('')}
  </div>

  <details class="card white" ${c ? 'open' : ''} style="gap:0">
    <summary style="list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px">
      <span class="stack-sm"><span class="t-xs">Optional</span><b style="font-size:16px">Friend challenge</b></span>${icon('sparkles', 20)}
    </summary>
    <div class="stack" style="margin-top:12px">
      ${c ? `
      <div class="row" style="gap:14px">
        ${ring(cd.ok / c.days, `${cd.ok}/${c.days}`)}
        <div class="stack-sm"><b style="font-size:16px">${esc(c.with)} bet you can’t do ${c.days} days</b><span class="t-sm">Days under your limit: ${cd.ok} of ${cd.done} so far.</span></div>
      </div>
      <button class="btn ghost sm" data-act="endChallenge" style="width:100%">End challenge</button>` : `
      <p class="t-sm">Ask someone to bet you can stay under your limit. It’s optional, but it can be fun.</p>
      <div class="chips" id="chDays">${[3, 7, 14].map((n) => `<button class="chip ${n === 7 ? 'on' : ''}" data-act="chDays" data-v="${n}">${n} days</button>`).join('')}</div>
      <input id="chWith" class="input" maxlength="20" placeholder="Who’s betting? Like Ben" value="${esc(people[0] ? people[0].name : '')}">
      <button class="btn soft" data-act="startChallenge">Start challenge</button>`}
    </div>
  </details>
</main>
${nav('circle')}`;
};
actions.inviteOpen = () => {
  openSheet(`
    <h2 class="t-h2">Invite someone</h2>
    <p class="t-sm">They get a text with a link. No app needed. They write you a note once, and it comes back to you.</p>
    <div class="field"><label for="invName">Their name</label><input id="invName" class="input" maxlength="20" placeholder="Like Ben" autocomplete="off"></div>
    <div class="field"><span class="label">Who are they?</span>
      <div class="chips" id="invRel">${['Partner', 'Friend', 'Someone who quit', 'Family'].map((r, i) => `<button class="chip ${i === 1 ? 'on' : ''}" data-act="invRel" data-v="${r}">${r}</button>`).join('')}</div>
    </div>
    <div class="field"><label for="invPhone">Their phone number <span class="muted" style="font-weight:500">(optional)</span></label><input id="invPhone" class="input" type="tel" inputmode="tel" placeholder="Fills in the To: field" autocomplete="off"></div>
    <button class="btn" data-act="sendInvite">${icon('send', 18, 2.2)}Send in iMessage</button>`, 'Invite someone');
};
actions.pasteNoteOpen = () => {
  openSheet(`<h2 class="t-h2">Paste a note</h2><p class="t-sm">Got a note link in Messages? Press and hold it, copy, then paste it here.</p>
  <input id="noteLink" class="input" placeholder="Paste the link" autocomplete="off" inputmode="url">
  <button class="btn" data-act="pasteNoteSave">Save note</button>`, 'Paste a note');
};
actions.pasteNoteSave = () => {
  const v = (document.getElementById('noteLink').value || '').trim();
  const m = v.match(/[?&]d=([A-Za-z0-9_-]+)/);
  const n = m ? b64d(m[1]) : null;
  if (!n || !n.text) { toast('That doesn’t look like a note link.'); return; }
  addNote(n); closeSheet(); toast('Saved. It’ll show when cravings hit.'); rerender();
};
actions.invRel = (el) => { document.querySelectorAll('#invRel .chip').forEach((c) => c.classList.toggle('on', c === el)); };
function inviteMessage(person) {
  const payload = b64e({ id: person.id, f: userName() || 'Your friend', c: S.friend.id, n: person.name });
  const link = `${appBase()}#/invite?d=${payload}`;
  return `Hey ${person.name}, I’m cutting down on smoking with LIFTR. Will you cheer me on? It takes a minute: ${link}`;
}
actions.sendInvite = () => {
  const name = (document.getElementById('invName').value || '').trim().slice(0, 20);
  if (!name) { toast('Add their name first.'); return; }
  const rel = (document.querySelector('#invRel .chip.on') || {}).dataset?.v || 'Friend';
  const phone = (document.getElementById('invPhone').value || '').trim();
  const person = { id: `c${Date.now().toString(36)}`, name, relation: rel, status: 'invited', at: new Date().toISOString(), phone };
  S.circle.push(person); save(); closeSheet(); rerender();
  location.href = smsLink(phone, inviteMessage(person));
};
actions.resendInvite = (el) => {
  const p = S.circle.find((x) => x.id === el.dataset.id); if (!p) return;
  location.href = smsLink(p.phone || '', inviteMessage(p));
};
actions.chDays = (el) => { document.querySelectorAll('#chDays .chip').forEach((c) => c.classList.toggle('on', c === el)); };
actions.startChallenge = () => {
  const days = Number((document.querySelector('#chDays .chip.on') || {}).dataset?.v || 7);
  const who = (document.getElementById('chWith').value || '').trim().slice(0, 20) || 'A friend';
  S.challenge = { with: who, days, startedAt: new Date().toISOString() }; save();
  toast(`Challenge on: ${days} days. ${friendName()} believes in you.`); rerender();
};
actions.endChallenge = () => { S.challenge = null; save(); rerender(); };

/* ---------- Check-ins: the original lock-screen notification look ---------- */
let clockTimer = null;
function suggestions() {
  const p = patterns(30);
  const out = [];
  const priv = S.profile.private;
  const f = friendName();
  if (p.total >= 3) {
    const top = p.top;
    const weekend = p.topWeekendShare >= 0.5;
    const hour = Math.max(0, top.from - 1);
    out.push({
      id: 'tough', when: `${weekend ? 'Fri and Sat' : 'Weekdays'} at ${fmtHour(hour, 55)}`, hour, min: 55, byday: weekend ? 'FR,SA' : 'MO,TU,WE,TH,FR',
      title: priv ? `${f} check-in` : `${top.long} is usually tough. Breathe with ${f}?`,
      note: priv ? 'Open LIFTR for a 1-minute breather.' : 'Want a 1-minute breather?',
    });
  }
  if ((S.profile.triggers || []).includes('Drinking or out') || p.weekendShare >= 0.4) {
    out.push({ id: 'night', when: 'Fridays at 8:30 pm', hour: 20, min: 30, byday: 'FR', title: priv ? `${f}: plan for tonight` : 'Heading out? Set your limit first.', note: 'Decide now, while it’s easy.' });
  }
  if (!out.length) out.push({ id: 'daily', when: 'Every day at 12:30 pm', hour: 12, min: 30, freq: 'DAILY', title: `${f} check-in`, note: 'How are you feeling? One word is enough.' });
  return out.slice(0, 2);
}
function fmtHour(h, m = 0) {
  const ap = h >= 12 ? 'pm' : 'am';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ap}`;
}
screens.checkins = () => {
  const p = patterns(30);
  const review = nightToReview();
  const fresh = S.notes.find((n) => n.fresh);
  const now = new Date();
  const toughLine = p.total >= 3 ? `${p.top.long} is usually tough.` : 'Afternoons can be tough.';
  return `
<main class="screen">
  ${backRow('Check-ins')}
  <section class="lock" aria-label="Check-ins">
    ${scene('dusk')}
    <div class="date" id="lockDate">${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
    <div class="clock" id="lockClock">${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '')}</div>
    ${review ? `
    <div class="notif"><div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">this morning</span></div>
      <b>How did last night go?</b><p>One tap. No judgment.</p>
      <div class="acts"><button class="main" data-act="reviewNight" data-v="under">Under my limit</button><button data-act="reviewNight" data-v="over">Went over</button></div></div>` : ''}
    ${fresh ? `
    <div class="notif"><div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">${timeAgo(fresh.at)}</span></div>
      <b>${esc(fresh.from)} sent you a note</b><p>“${esc(fresh.text)}”</p>
      <div class="acts"><button class="main" data-act="openNotes">Read</button></div></div>` : ''}
    <div class="notif"><div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">now</span></div>
      <b>${esc(toughLine)}</b><p>Want a 1-minute breather with ${fn()}?</p>
      <div class="acts"><button class="main" data-go="craving">Breathe now</button><button data-act="notNow">Not now</button></div></div>
    <div class="notif"><div class="head"><img src="assets/icons/favicon.png" alt="">LIFTR<span class="when">12:30 PM</span></div>
      <b>How are you feeling?</b><p>Just checking in. One word is enough.</p>
      <div class="acts"><button data-act="feel" data-v="good">Good</button><button data-act="feel" data-v="okay">Okay</button><button data-act="feel" data-v="craving">Craving</button></div></div>
  </section>

  <section class="card white" aria-label="Reminders">
    <div class="stack-sm"><b style="font-size:17px">Nudges before tough times</b><p class="t-sm">Max 2 a week, so it never gets annoying. Your calendar sends the alert.</p></div>
    ${suggestions().map((s) => `
    <div class="row between" style="background:var(--lav);border-radius:18px;padding:12px 14px">
      <span class="stack-sm" style="flex:1;min-width:0"><b style="font-size:15px">${esc(s.when)}</b><span class="t-sm">“${esc(s.title)}”</span></span>
      <button class="btn xs" data-act="addReminder" data-id="${s.id}">${icon('calendar', 15, 2)}Add</button>
    </div>`).join('')}
    <p class="t-sm">${S.profile.private ? 'Private mode is on: reminders use neutral words.' : 'Reminders can say what they’re for. Turn on private mode in settings.'}</p>
    ${pushCard()}
  </section>

  <section class="card" aria-label="How often">
    <b style="font-size:16px">How often ${fn()} checks in</b>
    <div class="seg">
      ${[['tough', 'Tough times'], ['daily', 'Daily'], ['ask', 'Only in app']].map(([v, t]) => `<button class="${S.profile.checkins === v ? 'on' : ''}" data-act="setFreq" data-v="${v}">${t}</button>`).join('')}
    </div>
  </section>
</main>
${nav(null)}`;
};
mounts.checkins = () => {
  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    const c = document.getElementById('lockClock');
    if (!c) { clearInterval(clockTimer); return; }
    c.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/, '');
  }, 15000);
  S.notes.forEach((n) => { n.fresh = false; });
  save();
};
actions.notNow = () => toast(`Okay. ${friendName()} is here if you need it.`);
actions.setFreq = (el) => { S.profile.checkins = el.dataset.v; save(); rerender(); };
actions.addReminder = (el) => {
  const s = suggestions().find((x) => x.id === el.dataset.id); if (!s) return;
  const start = new Date(); start.setHours(s.hour, s.min, 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  if (s.byday) {
    const map = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
    const days = s.byday.split(',').map((x) => map[x]);
    while (!days.includes(start.getDay())) start.setDate(start.getDate() + 1);
  }
  downloadICS({ title: s.title, note: s.note, start, byday: s.byday, freq: s.freq || 'WEEKLY', id: s.id });
  S.reminders = [...new Set([...(S.reminders || []), s.id])]; save();
  toast('Open the file to add it to your calendar.');
};

/* Push alerts: the same nudges as above, sent by LIFTR instead of the calendar */
function pushCard() {
  if (!pushSupported()) return '';
  const on = pushState().on;
  return `
    <div class="row between" style="border-top:1px solid var(--line, #D4CEE9);padding-top:12px">
      <span class="stack-sm" style="flex:1;min-width:0"><b style="font-size:15px">Phone alerts</b>
        <span class="t-sm">${on ? 'On. LIFTR sends these nudges at the times above.' : 'Get these nudges as alerts, no calendar needed. Sends the times and wording above to LIFTR, nothing else.'}</span></span>
      <button class="btn xs" data-act="${on ? 'pushOff' : 'pushOn'}">${icon('bell', 15, 2)}${on ? 'Turn off' : 'Turn on'}</button>
    </div>`;
}
let pushBusy = false;
actions.pushOn = async () => {
  if (pushBusy) return; pushBusy = true;
  try {
    await enablePush(suggestions());
    toast(`Alerts on. ${friendName()} will nudge you.`);
  } catch (e) {
    toast(e.message || 'Couldn’t turn on alerts.');
  } finally { pushBusy = false; rerender(true); }
};
actions.pushOff = async () => {
  if (pushBusy) return; pushBusy = true;
  try {
    await disablePush();
    toast('Alerts off.');
  } catch (e) {
    toast(e.message || 'Couldn’t turn off alerts.');
  } finally { pushBusy = false; rerender(true); }
};

/* ---------- LIFTR Care ---------- */
const TIMES = ['4:30 pm', '6:15 pm', '7:45 pm'];
function careDays() {
  const out = ['Today', 'Tomorrow'];
  for (let i = 2; i < 4; i += 1) out.push(addDays(new Date(), i).toLocaleDateString('en-US', { weekday: 'short' }));
  return out;
}
function careDraft() {
  if (!S.careDraft || !careDays().includes(S.careDraft.day)) S.careDraft = { day: 'Today', time: TIMES[0], share: false };
  return S.careDraft;
}
function freeHelp() {
  return `
  <section class="list" aria-label="Free help now">
    <a class="list-row" href="tel:${CONFIG.quitlineTel}"><span class="ico">${icon('phone', 20)}</span><span class="txt"><b>1-800-QUIT-NOW</b><span>Free quit coaching by phone in the US</span></span><span class="go soft">${icon('arrow', 14, 2.2)}</span></a>
    <a class="list-row" href="sms:988"><span class="ico">${icon('chat', 20)}</span><span class="txt"><b>988 Lifeline</b><span>Call or text to talk to someone now</span></span><span class="go soft">${icon('arrow', 14, 2.2)}</span></a>
  </section>
  <p class="t-sm center">Not for emergencies. If you feel unwell or unsafe, call 911.</p>`;
}
const careTop = (back = 'back', badge = true) => `
  <div class="back-row">
    <button class="icon-btn white" data-go="${back}" aria-label="Back">${icon('back', 20, 2.2)}</button>
    <span class="t-xs" style="color:var(--purple)">LIFTR Care</span>
    ${badge ? '<span class="badge amber">Preview</span>' : '<span style="width:46px"></span>'}
  </div>`;

/* Booking sample: what booking will feel like when LIFTR Care opens */
screens.care = () => {
  const c = careDraft();
  const chip = (act, v, on) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="${act}" data-v="${esc(v)}">${esc(v)}</button>`;
  return `
<main class="screen no-nav">
  ${careTop('back', true)}
  <div class="stack-sm">
    <h1 class="t-h1">Book a video visit</h1>
    <p class="t-body muted">20 minutes with a licensed clinician, from wherever you are.</p>
  </div>
  <div class="card" style="flex-direction:row;align-items:center;gap:12px">
    <span style="width:48px;height:48px;border-radius:24px;background:var(--grad);color:#fff;display:flex;align-items:center;justify-content:center;flex:none">${icon('video', 22, 2)}</span>
    <span class="stack-sm" style="flex:1;min-width:0"><b style="font-size:15px">Licensed quit-smoking clinician</b><span class="t-sm">Video visit · 20 min · Private</span></span>
  </div>
  <div class="field"><span class="label">Choose a day</span><div class="chips">${careDays().map((d) => chip('careDay', d, d === c.day)).join('')}</div></div>
  <div class="field"><span class="label">Choose a time</span><div class="chips">${TIMES.map((t) => chip('careTime', t, t === c.time)).join('')}</div></div>
  <div class="list">
    <div class="list-row"><span class="ico">${icon('shield', 20, 2)}</span><span class="txt"><b>Insurance</b><span>Add your plan to check coverage</span></span><button class="btn xs soft" data-act="careInsurance">Add</button></div>
    <div class="list-row"><span class="ico">${icon('note', 20, 2)}</span><span class="txt"><b>Share my LIFTR summary</b><span>Only your clinician sees it</span></span><button class="toggle ${c.share ? 'on' : ''}" role="switch" aria-checked="${c.share}" aria-label="Share my LIFTR summary" data-act="careShare"></button></div>
    <div class="list-row"><span class="ico">${icon('coin', 20, 2)}</span><span class="txt"><b>Cost</b><span>With insurance</span></span><b class="nw" style="font-size:15px">Often $0</b></div>
  </div>
  <button class="btn" data-go="care/vote">Confirm · ${esc(c.day)}, ${esc(c.time)}</button>
  <p class="t-sm center" style="margin-top:-6px">We’ll remind you 15 minutes before.</p>
  <button class="link-btn center" data-go="care/info">How LIFTR Care works</button>
  ${freeHelp()}
</main>`;
};
actions.careDay = (el) => { careDraft().day = el.dataset.v; save(); rerender(); };
actions.careTime = (el) => { careDraft().time = el.dataset.v; save(); rerender(); };
actions.careShare = () => { const c = careDraft(); c.share = !c.share; save(); rerender(); };
actions.careInsurance = () => toast('You’ll add your insurance when LIFTR Care opens.');

/* Interest vote: shown after Confirm */
screens['care/vote'] = () => {
  const v = S.careVote || '';
  const bubble = v === 'yes' ? 'Yay! See you there.' : v === 'no' ? 'No worries!' : 'Quick question!';
  const body = !v ? `
  <div class="stack-sm">
    <h1 class="t-h1">Interested in LIFTR Care?</h1>
    <p class="t-body muted">This was a preview. LIFTR Care opens ${esc(CONFIG.careOpens)}. Would you book a visit like this?</p>
  </div>
  <div class="stack" style="margin-top:4px">
    <button class="btn" data-act="careVote" data-v="yes">${icon('check', 18, 2.6)}Yes, I’m interested</button>
    <button class="btn ghost" data-act="careVote" data-v="no">No, not interested</button>
    <p class="t-sm center">Your answer is anonymous.</p>
  </div>` : `
  <div class="stack-sm">
    <h1 class="t-h1">${v === 'yes' ? 'Thanks! You’re on the list.' : 'Thanks for telling us.'}</h1>
    <p class="t-body muted">${v === 'yes' ? 'We’ll let you know when LIFTR Care opens.' : 'It helps us build what you need most.'}</p>
  </div>
  <div class="stack" style="margin-top:4px">
    <button class="btn" data-go="home">Back to home</button>
    <button class="link-btn center" data-act="careVoteReset">Change my answer</button>
  </div>`;
  return `
<main class="screen no-nav">
  ${careTop('care', false)}
  <div class="friend-stage" style="height:270px">${scene('ok')}<span class="trait">${bubble}</span>${friendImg(S.friend.id, v === 'yes' ? 'great' : 'ok', 230)}</div>
  ${body}
</main>`;
};
function sendVote(v) {
  try {
    fetch('/api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ vote: v, id: deviceId() }), keepalive: true }).catch(() => {});
  } catch (e) { /* offline or preview: the answer still shows here */ }
}
actions.careVote = (el) => {
  const v = el.dataset.v === 'yes' ? 'yes' : 'no';
  S.careVote = v; S.careVotedAt = new Date().toISOString(); save(); rerender();
  sendVote(v);
};
actions.careVoteReset = () => { S.careVote = ''; save(); rerender(); };

/* How LIFTR Care works */
screens['care/info'] = () => `
<main class="screen no-nav">
  ${careTop('back', false)}
  <section class="care-card" style="padding:22px;gap:10px">
    <span class="orb" aria-hidden="true"></span>
    <h1 class="t-display" style="font-size:32px;color:#fff;max-width:250px">Talk to a professional.</h1>
    <p class="t-body" style="color:#D9D4F7;max-width:270px">Licensed clinicians who help people quit nicotine. Private and judgment-free.</p>
    <span class="badge white">${esc(CONFIG.careStatus)}</span>
    <button class="btn white" data-go="care" style="margin-top:6px">${icon('video', 18, 2)}See a booking preview</button>
  </section>

  <section class="list" aria-label="How it works">
    ${[['01', 'A short check-in', 'Five minutes of health questions.'], ['02', 'A 20-minute video visit', 'With a licensed clinician, from wherever you are.'], ['03', 'A plan that fits you', 'Patches, gum or a prescription, if it’s right.']].map(([n, t, d]) => `
    <div class="list-row"><span class="ico" style="font-weight:700;font-size:15px">${n}</span><span class="txt"><b>${t}</b><span>${d}</span></span></div>`).join('')}
  </section>

  <section class="card" aria-label="Your options">
    <b style="font-size:16px">Your options</b>
    <div class="row between"><span class="t-body">Patches, gum, lozenges</span><span class="badge white">Over the counter</span></div>
    <div class="row between"><span class="t-body">Prescription pills</span><span class="badge white">From a clinician</span></div>
    <p class="t-sm">A clinician helps you pick one and plan the dose.</p>
  </section>

  <section class="card sky" aria-label="A common question">
    <b style="font-size:16px">“Don’t you just get hooked on patches?”</b>
    <p class="t-body" style="color:var(--sky-ink)">${esc(CONFIG.patchAnswer)}</p>
  </section>

  <section class="card white" aria-label="What it costs">
    <b style="font-size:16px">What it costs</b>
    <div class="row between"><span class="t-body">With insurance</span><b class="nw">Often $0</b></div>
    <div class="row between"><span class="t-body">Without insurance</span><b class="nw">Price shown first</b></div>
  </section>
  ${freeHelp()}
</main>`;

/* ---------- Night out ---------- */
screens.night = () => {
  const active = activeNight();
  const draft = S.nightDraft || { limit: Math.min(2, Math.max(0, today().limit)), plan: ['water', 'log'] };
  const supporter = S.circle[0] ? S.circle[0].name : '';
  const plans = [
    ['water', 'Sparkling water between drinks'],
    ['text', supporter ? `Text ${supporter} if it gets hard` : 'Text a friend if it gets hard'],
    ['home', 'Leave them at home'],
    ['log', 'Log each one'],
  ];
  if (active) {
    const n = countSince(active.startedAt);
    return `
<main class="screen no-nav">
  ${backRow('Night out', '', 'home')}
  <div class="friend-stage" style="height:240px">${scene('night')}<span class="trait">Limit ${active.limit} tonight</span>${friendImg(S.friend.id, n > active.limit ? 'tired' : 'great', 212)}</div>
  <h1 class="t-display">${n} of ${active.limit} so far.</h1>
  <p class="t-body muted">${n > active.limit ? 'That’s okay. Slow down for the rest of the night.' : 'You’re doing it. Sparkling water between drinks helps.'}</p>
  <div class="bottom-bar"><button class="btn" data-go="log">${icon('plus', 20, 2.4)}Log one</button><button class="btn ghost" data-act="endNight">I’m home</button></div>
</main>`;
  }
  return `
<main class="screen no-nav">
  ${backRow('Going out tonight', '', 'home')}
  <div class="friend-stage" style="height:220px">${scene('night')}<span class="trait">Decide now, while it’s easy.</span>${friendImg(S.friend.id, 'ok', 196)}</div>
  <section class="card" aria-label="Your limit for tonight">
    <b style="font-size:16px">Your limit for tonight</b>
    <div class="limits">${[0, 1, 2, 3, 4, 5].map((n) => `<button class="${draft.limit === n ? 'on' : ''}" data-act="nightLimit" data-v="${n}" aria-pressed="${draft.limit === n}">${n}</button>`).join('')}</div>
  </section>
  <section class="card" aria-label="Your plan">
    <b style="font-size:16px">Your plan</b>
    <div class="chips">${plans.map(([id, t]) => `<button class="chip ${draft.plan.includes(id) ? 'on' : ''}" data-act="nightPlan" data-v="${id}">${esc(t)}</button>`).join('')}</div>
  </section>
  <p class="t-sm">${fn()} checks in tomorrow morning. No judgment.</p>
  <div class="bottom-bar"><button class="btn" data-act="startNight">${icon('moon', 18, 2)}I’m heading out</button></div>
</main>`;
};
actions.nightLimit = (el) => { S.nightDraft = { ...(S.nightDraft || { plan: ['water', 'log'] }), limit: Number(el.dataset.v) }; save(); rerender(); };
actions.nightPlan = (el) => {
  const d = S.nightDraft || { limit: 2, plan: ['water', 'log'] };
  const v = el.dataset.v; d.plan = d.plan.includes(v) ? d.plan.filter((x) => x !== v) : [...d.plan, v];
  S.nightDraft = d; save(); rerender();
};
actions.startNight = () => {
  const d = S.nightDraft || { limit: 2, plan: ['water', 'log'] };
  S.nights = S.nights.filter((n) => n.date !== dayKey());
  S.nights.push({ date: dayKey(), limit: d.limit, plan: d.plan, startedAt: new Date().toISOString(), reviewed: false });
  S.nightDraft = null; save();
  toast(`Have fun. Your limit tonight is ${d.limit}.`); go('home');
};
actions.endNight = () => {
  const n = activeNight();
  if (n) { n.endedAt = new Date().toISOString(); save(); }
  toast(`Home safe. ${friendName()} will check in tomorrow.`); go('home'); };

/* ---------- Settings ---------- */
screens.settings = () => {
  const row = (act, ic, t, s, extra = '') => `<button class="list-row" data-act="${act}" ${extra}><span class="ico">${icon(ic, 20)}</span><span class="txt"><b>${t}</b><span>${s}</span></span><span class="go soft">${icon('right', 14, 2.2)}</span></button>`;
  const toneName = { friend: 'Like a friend', calm: 'Calm and clear', push: 'Push me' }[S.profile.tone];
  return `
<main class="screen">
  ${backRow(`You and ${friendName()}`, '', 'home')}
  <div class="friend-stage" style="height:230px">${scene(moodScene())}<span class="trait">${fn()}<br><span class="muted" style="font-weight:500">${esc((FRIENDS.find((f) => f.id === S.friend.id) || {}).title || '')}</span></span>${friendImg(S.friend.id, 'ok', 196)}</div>
  <div class="list">
    ${row('editFriend', 'heart', 'Your friend', `${esc(friendName())} · change look or name`)}
    ${row('editWhy', 'star', 'Your why', esc(whyLine()))}
    ${row('editQ', 'edit', 'Your name', esc(userName() || 'Add your name'), 'data-q="0"')}
    ${row('editQ', 'chart', 'Your pace', S.profile.pace === 'quitday' ? `Quit day ${esc(S.profile.quitDate)}` : 'Cut down step by step', 'data-q="6"')}
    ${row('editQ', 'cig', 'What you use', `${S.profile.perDay} a day before LIFTR`, 'data-q="2"')}
    ${row('editQ', 'coin', 'Weekly spend', `$${esc(S.profile.weekly)} a week`, 'data-q="3"')}
    ${row('editQ', 'clock', 'Your tough moments', esc((S.profile.triggers || []).slice(0, 3).join(', ') || 'Add some'), 'data-q="4"')}
  </div>
  <div class="list">
    ${row('editQ', 'chat', `How ${fn()} talks`, toneName, 'data-q="7"')}
    ${row('editQ', 'bell', 'Check-ins', { tough: 'At tough times', daily: 'Once a day', ask: 'Only in the app' }[S.profile.checkins], 'data-q="8"')}
    ${row('editQ', 'shield', 'Privacy', S.profile.private ? 'Neutral words on lock screen' : 'Direct words', 'data-q="9"')}
    ${row('playlistEdit', 'music', 'Calm playlist', S.playlist ? 'Saved' : 'Add a link')}
  </div>
  <div class="list">
    ${row('exportData', 'download', 'Download my data', 'A copy of everything on this phone')}
    ${S.demo ? row('startOwn', 'sparkles', 'Start my own', 'Leave the demo and sign up') : row('loadDemo', 'sparkles', 'Load demo data', 'See LIFTR with 6 weeks of sample logs')}
    ${row('deleteAll', 'trash', 'Delete everything', 'Start over from the beginning')}
  </div>
  <p class="t-sm center">Your logs stay on this phone. Coach messages and alert times you turn on go to LIFTR’s server. LIFTR is a support tool, not medical care.<br>In an emergency, call 911.</p>
</main>
${nav(null)}`;
};
actions.editFriend = () => beginEdit('start/friend');
actions.editQ = (el) => beginEdit('start/you', Number(el.dataset.q));
actions.playlistEdit = () => {
  openSheet(`<h2 class="t-h2">Calm playlist</h2><p class="t-sm">Paste a link from Spotify, Apple Music or YouTube.</p>
  <input id="pl" class="input" inputmode="url" placeholder="https://" value="${esc(S.playlist)}" autocomplete="off">
  <button class="btn" data-act="savePlaylist">Save</button>`, 'Calm playlist');
};
actions.exportData = () => {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `liftr-data-${dayKey()}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
};
actions.loadDemo = () => {
  openSheet(`<h2 class="t-h2">Load demo data?</h2><p class="t-body muted">This replaces what’s on this phone with Alex’s sample app.</p>
  <button class="btn" data-act="confirmDemo">Load demo</button><button class="btn ghost" data-act="closeSheet">Cancel</button>`, 'Load demo');
};
actions.startOwn = () => {
  openSheet(`<h2 class="t-h2">Start your own LIFTR?</h2><p class="t-body muted">This clears Alex’s sample data and takes you to sign-up. Nothing of yours is lost.</p>
  <button class="btn" data-act="confirmStartOwn">Start my own</button><button class="btn ghost" data-act="closeSheet">Keep exploring</button>`, 'Start my own');
};
actions.confirmStartOwn = async () => { await clearMedia(); resetState(); closeSheet(); go('welcome'); };
actions.confirmDemo = () => { replaceState(demoState()); closeSheet(); toast('Demo loaded.'); go('home'); };
actions.deleteAll = () => {
  openSheet(`<h2 class="t-h2">Delete everything?</h2><p class="t-body muted">Your logs, notes, photo and answers are removed from this phone. This can’t be undone.</p>
  <button class="btn" style="background:var(--coral)" data-act="confirmDelete">Delete everything</button><button class="btn ghost" data-act="closeSheet">Cancel</button>`, 'Delete everything');
};
actions.confirmDelete = async () => { await clearMedia(); resetState(); closeSheet(); toast('Deleted. Fresh start.'); go('welcome'); };

export { freshState };
