// Shared UI pieces: icons, friend stickers, nav, sheets, toasts, links.
import { S, friendName, mood, REASONS, userName } from './state.js';

let renderFn = null;
export function setRender(fn) { renderFn = fn; }
export function rerender() { if (renderFn) renderFn(true); }
export function go(path) {
  if (location.hash === `#/${path}`) rerender();
  else location.hash = `#/${path}`;
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const PATHS = {
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chart: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 4 6"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  heart: '<path d="M12 20s-7-4.4-9-8.8C1.6 8 3.5 4.5 7 4.5c2 0 3.4 1.2 5 3 1.6-1.8 3-3 5-3 3.5 0 5.4 3.5 4 6.7C19 15.6 12 20 12 20z"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.3 0-2.4-.5-3-1.5M12 6.3v1.5M12 16.3v1.4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  couple: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 19a5.5 5.5 0 0 1 11 0M10.5 19a5.5 5.5 0 0 1 11 0"/>',
  camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5 21 8v8l-5-2.5z"/>',
  note: '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/><path d="M11 13 20 4"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  phone: '<path d="M5 4h3l2 5-2 1.5a11 11 0 0 0 5.5 5.5L15 14l5 2v3a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 8 7 9 4-1 7-4.5 7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  cig: '<rect x="2.5" y="10" width="19" height="4.5" rx="1.2"/><path d="M16 10v4.5M19 6.5c0-1.5 1.5-1.5 1.5-3M16.5 6.5c0-1.5 1.5-1.5 1.5-3"/>',
  vape: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><path d="M8 8h8M11 5h2"/>',
  pouch: '<ellipse cx="12" cy="12" rx="9" ry="6"/><path d="M5 10.5c2 1.3 4.3 2 7 2s5-.7 7-2"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
};

export function icon(name, size = 20, sw = 1.9) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;
}

export function friendImg(id, m = 'ok', height = 200, extra = '') {
  const deco = m === 'tired' ? '<span class="zz" aria-hidden="true">z z</span>'
    : m === 'great' ? `<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" fill="#FFD66B" stroke="#FFFFFF" stroke-width="1.2"/></svg>` : '';
  return `<span class="friend ${m}" style="height:${height}px;${extra}">${deco}<img src="assets/friends/${id}.webp" alt="" style="height:${height}px"></span>`;
}
export function headSrc(id = S.friend.id) { return `assets/friends/${id}-head.webp`; }

export function nav(active) {
  const item = (id, label, ic, go) => {
    if (id === 'log') return `<button class="log" data-go="log" aria-label="Log">${icon('plus', 22, 2.4)}</button>`;
    const on = active === id;
    return `<button class="${on ? 'on' : ''}" data-go="${go}" aria-label="${label}" ${on ? 'aria-current="page"' : ''}>${icon(ic, 20, on ? 2 : 1.9)}${on ? label : ''}</button>`;
  };
  return `<nav class="nav" aria-label="Main">${item('home', 'Home', 'home', 'home')}${item('coach', 'Coach', 'chat', 'coach')}${item('log')}${item('progress', 'Progress', 'chart', 'progress')}${item('circle', 'Circle', 'people', 'circle')}</nav>`;
}

export function backRow(title = '', right = '', to = 'back') {
  return `<div class="back-row"><button class="icon-btn" data-go="${to}" aria-label="Back">${icon('back', 20, 2.2)}</button>${title ? `<h1 class="t-h2" style="flex:1">${esc(title)}</h1>` : '<span style="flex:1"></span>'}${right}</div>`;
}

/* The pills that show today's count against the limit */
export function pills(count, limit) {
  const slots = Math.max(limit, count, 1);
  const cols = slots <= 15 ? slots : 10;
  let html = '';
  for (let i = 0; i < slots; i++) {
    const cls = i < Math.min(count, limit) ? 'used' : i < limit ? 'left' : 'over';
    html += `<span class="pill ${cls}"></span>`;
  }
  return `<div class="pills" role="img" aria-label="${count} of ${limit} today" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${html}</div>`;
}

/* "You're quitting for Mia and your health" */
export function whyParts() {
  const w = S.why || {};
  const parts = [];
  const rs = (w.reasons || []).slice(0, 2);
  rs.forEach((id) => {
    if (id === 'custom') { if (w.custom) parts.push({ id, text: w.custom }); return; }
    const r = REASONS.find((x) => x.id === id);
    if (!r) return;
    if ((id === 'family' || id === 'partner') && w.forWho) parts.push({ id, text: w.forWho });
    else parts.push({ id, text: r.phrase });
  });
  if (!parts.length) parts.push({ id: 'health', text: 'a fresh start' });
  return parts;
}
export function whyLine() {
  const p = whyParts().map((x) => x.text);
  return p.length > 1 ? `${p[0]} and ${p[1]}` : p[0];
}
export function stickerFor(part, first) {
  const media = S.why && S.why.media;
  if (first && media && (part.id === 'family' || part.id === 'partner' || part.id === 'custom')) {
    return media.type === 'video'
      ? '<span class="sticker photo"><video data-media="why" muted playsinline preload="metadata"></video></span>'
      : '<span class="sticker photo"><img data-media="why" alt="Your photo"></span>';
  }
  const map = { health: 'heart', family: 'home', partner: 'heart', money: 'coin', looks: 'sparkle', custom: 'star' };
  const name = map[part.id] || 'heart';
  return `<svg class="sticker icon" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="st-${part.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E7AD8"/><stop offset="1" stop-color="#6650B0"/></linearGradient></defs><g fill="url(#st-${part.id})" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round">${STICKERS[name]}</g></svg>`;
}
const STICKERS = {
  heart: '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.6 4.5c2.2 0 3.7 1.3 4.4 2.6.7-1.3 2.2-2.6 4.4-2.6 3.7 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z"/>',
  home: '<path d="M2.5 11.2 12 3l9.5 8.2h-2.6v9.3h-5.4v-5.8h-3v5.8H5.1v-9.3z"/>',
  coin: '<circle cx="12" cy="12" r="9.5"/><text x="12" y="16.6" text-anchor="middle" font-size="13" font-weight="700" fill="#FFFFFF" stroke="none" font-family="DM Sans, sans-serif">$</text>',
  sparkle: '<path d="M12 1.5l2.6 7.3 7.4 2.4-7.4 2.6L12 21l-2.6-7.2L2 11.2l7.4-2.4z"/>',
  star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z"/>',
};

/* The town behind a character. kind: ok, great, tired, night or dusk */
export function scene(kind = 'ok') {
  const img = kind === 'tired' ? 'smoggy' : 'bright';
  const night = kind === 'night'
    ? '<span class="star" style="left:10%;top:12%"></span><span class="star" style="left:26%;top:6%;opacity:.6"></span><span class="star" style="left:42%;top:16%"></span><span class="star" style="left:58%;top:7%;opacity:.7"></span><span class="star" style="left:74%;top:14%;opacity:.8"></span><span class="star" style="left:88%;top:5%;opacity:.6"></span>'
    : '';
  return `<span class="scene ${kind}" aria-hidden="true">${night}<img class="city" src="assets/city/${img}.webp" alt=""></span>`;
}
export function moodScene(m = mood()) { return m === 'tired' ? 'tired' : m === 'great' ? 'great' : 'ok'; }

/* Sheets, toasts */
const layer = () => document.getElementById('layer');
export function openSheet(html, label = 'Details') {
  layer().innerHTML = `<div class="scrim" data-scrim="1"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grab"></div>${html}</div></div>`;
  const first = layer().querySelector('input, textarea, button');
  if (first && first.tagName !== 'BUTTON') setTimeout(() => first.focus(), 250);
}
export function closeSheet() { layer().innerHTML = ''; }
export function sheetOpen() { return !!layer().firstChild; }

let toastTimer = null;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}

/* Links that travel through iMessage */
export function b64e(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64d(str) {
  try {
    const s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(s + '==='.slice((s.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return null; }
}
export function appBase() { return `${location.origin}${location.pathname}`; }
export function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
export function smsLink(phone, body) {
  const num = String(phone || '').replace(/[^\d+]/g, '');
  const sep = isIOS() ? '&' : '?';
  return `sms:${num}${sep}body=${encodeURIComponent(body)}`;
}

/* Calendar reminders: the phone's calendar sends the alert */
export function downloadICS({ title, note, start, byday, freq = 'WEEKLY', id }) {
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const txt = (x) => String(x).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const rule = freq === 'DAILY' ? 'RRULE:FREQ=DAILY' : `RRULE:FREQ=WEEKLY;BYDAY=${byday}`;
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LIFTR//Reminders//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${id}-${Date.now()}@liftr`, `DTSTAMP:${stamp}`, `DTSTART:${fmt(start)}`, 'DURATION:PT10M', rule,
    `SUMMARY:${txt(title)}`, `DESCRIPTION:${txt(note)}\\n${appBase()}`, `URL:${appBase()}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${txt(title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `liftr-${id}.ics`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function timeAgo(iso) {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
export function timeOf(iso) { return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }

export function greetName() { const n = userName(); return n ? `, ${esc(n)}` : ''; }
export function moodNow() { return mood(); }
export function fname() { return esc(friendName()); }
