// LIFTR app: router and event wiring.
import { S, save } from './state.js';
import { setRender, go, closeSheet, sheetOpen } from './ui.js';
import * as onboarding from './onboarding.js';
import * as main from './screens.js';
import * as more from './screens2.js';
import { registerSW } from './push.js';

const screens = { ...onboarding.screens, ...main.screens, ...more.screens };
const actions = { ...onboarding.actions, ...main.actions, ...more.actions };
const mounts = { ...onboarding.mounts, ...main.mounts, ...more.mounts };

const app = document.getElementById('app');
const OPEN = ['welcome', 'start/friend', 'start/why', 'start/you', 'invite', 'note'];
let current = null;

function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, qs] = h.split('?');
  return { path: path || '', params: new URLSearchParams(qs || '') };
}

function render(keepScroll = false) {
  const { path, params } = parse();
  if (!S.onboarded && !OPEN.includes(path)) { location.replace('#/welcome'); return; }
  if (S.onboarded && (path === '' || path === 'welcome')) { location.replace('#/home'); return; }
  const view = Object.hasOwn(screens, path) ? screens[path] : screens.home;
  const y = window.scrollY;
  const changed = current !== path;
  if (changed && sheetOpen()) closeSheet();
  try {
    app.innerHTML = view(params);
  } catch (err) {
    console.error(err);
    app.innerHTML = `<main class="screen no-nav"><h1 class="t-h1">Something went wrong.</h1><p class="t-body muted">Please go back home and try again.</p><button class="btn" data-go="home">Go home</button></main>`;
  }
  if (changed) window.scrollTo(0, 0); else if (keepScroll) window.scrollTo(0, y);
  current = path;
  const mount = mounts[path];
  if (mount) { try { mount(params); } catch (err) { console.error(err); } }
}
setRender(render);

document.addEventListener('click', (e) => {
  const scrim = e.target.closest('[data-scrim]');
  if (scrim && e.target === scrim) { closeSheet(); return; }
  const goEl = e.target.closest('[data-go]');
  if (goEl) {
    e.preventDefault();
    const to = goEl.dataset.go;
    if (to === 'back') { if (history.length > 1) history.back(); else go('home'); }
    else go(to);
    return;
  }
  const el = e.target.closest('[data-act]');
  if (el) {
    const fn = actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  }
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-input]');
  if (el && actions[el.dataset.input]) actions[el.dataset.input](el, e);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el && actions[el.dataset.change]) actions[el.dataset.change](el, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetOpen()) { closeSheet(); return; }
  if (e.key !== 'Enter') return;
  const el = e.target.closest('[data-enter]');
  if (el && actions[el.dataset.enter]) { e.preventDefault(); actions[el.dataset.enter](el, e); }
});
// Forms never reload the page; their buttons and Enter key run app actions instead.
// (Done here, not with an inline onsubmit, so the Content-Security-Policy can block inline scripts.)
document.addEventListener('submit', (e) => e.preventDefault());
window.addEventListener('hashchange', () => render());
window.addEventListener('storage', (e) => { if (e.key === 'liftr.v1') location.reload(); });

render();
save();
registerSW();
