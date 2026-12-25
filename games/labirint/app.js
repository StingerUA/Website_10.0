/* AR Labirent — screens, controls and the game loop. */
import {WORLDS, Maze, Sim, Pilot, deepSpec, MAX_TILT} from './core.js?v=1';
import {View, THEMES} from './view.js?v=1';
import {t, world, num, LANG} from './i18n.js?v=2';
import * as snd from './sound.js?v=1';

const TOUCH = matchMedia('(pointer:coarse)').matches;
const $ = s => document.querySelector(s), IDS = [...WORLDS.map(w => w.id), 'deep'], NEED = 12;
const KEY = 'alba-labirent-1';
const save = (() => { const d = {best: {}, deep: 0, mute: false, ctl: 'tilt', seed: Math.floor(Math.random() * 1e6)}; try { return Object.assign(d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return d; } })();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const total = () => WORLDS.reduce((s, w) => s + (save.best[w.id]?.s || 0), 0);
const debug = new URLSearchParams(location.search);
const icon = {
  back: '<path d="M15 5l-7 7 7 7"/>', pause: '<path d="M9 5v14M15 5v14"/>', on: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.500z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 9.500v5h3.500L12 18V6L7.5 9.500z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  level: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3.500V7M12 17v3.500M3.5 12H7M17 12h3.5"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', next: '<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${icon[k]}</svg>`;
const star = '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.600l2.9 6.1 6.6.8-4.9 4.6 1.3 6.600L12 17.400l-5.9 3.3 1.3-6.600L2.5 9.500l6.6-.8z"/></svg>';
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const clock = s => s < 60 ? num(s, 1) : time(s);

/* ------------------------------------------------------------------ page */
$('#ui').innerHTML = `
<div id="pad"></div>
<section id="home">
  <header><a class="ic" href="${t('gamesUrl')}" aria-label="${t('games')}">${svg('back')}</a><h1>${t('title')}</h1><button class="ic" data-mute></button></header>
  <div id="stage"></div>
  <div class="deck">
    <div class="who"><h2 id="wName"></h2><div class="grav"><b id="wG"></b><span>${t('unit')}</span><em id="wRatio"></em></div></div>
    <p id="wRule"></p>
    <div class="rail" role="listbox" aria-label="${t('pick')}">${IDS.map(id => `<button role="option" data-w="${id}" aria-label="${world(id)[0]}"><img src="${new URL(`img/w-${id}.webp?v=1`, import.meta.url)}" alt="" width="56" height="56" draggable="false"><i></i></button>`).join('')}</div>
    <div class="acts"><button class="go" id="bCam" ${TOUCH ? '' : 'hidden'}>${t('camera')}</button><button class="go alt" id="bTable" hidden>${t('table')}</button><button class="go ${TOUCH ? 'alt' : ''}" id="bPlain">${t(TOUCH ? 'plain' : 'play')}</button></div>${TOUCH ? '' : `<p class="note">${t('onPhone')}</p>`}
  </div>
</section>
<section id="hud" hidden>
  <button class="ic" id="bPause" aria-label="${t('pause')}">${svg('pause')}</button>
  <div class="pill"><span id="hName"></span><b id="hTime">0:00</b></div>
  <div class="pill got" id="hStars" role="status">${star.repeat(3)}</div>
</section>
<button class="chip" id="bLevel" hidden>${svg('level')}<span>${t('level')}</span></button>
<div id="toast" role="status" aria-live="polite"></div>
<div id="stick" hidden><i></i></div>
<div id="veil" hidden></div>
<section id="sheet" role="dialog" aria-modal="true" hidden></section>`;

let view;
try { view = new View($('#gl')); } catch (e) {                            // 3D graphics are switched off in this browser
  $('#sheet').innerHTML = `<h2>${t('noGL')}</h2><p>${t('noGLText')}</p><div class="acts"><a class="go" href="${t('gamesUrl')}">${t('games')}</a></div>`; $('#sheet').hidden = $('#veil').hidden = false; throw e;
}
const video = $('#cam');
let st = 'home', sel = 0, maze = null, sim = null, pilot = null, depth = 1, mode = 'plain', ctl = 'stick', stream = null, token = 0, wake = null, shown = -1;
let tilt = [0, 0], grav = null, neutral = null, lastTilt = 0, stick = null, keys = new Set(), queue = [];

const setMute = v => { save.mute = v; store(); snd.setMuted(v); document.querySelectorAll('[data-mute]').forEach(b => { b.innerHTML = svg(v ? 'off' : 'on') + (b.classList.contains('ic') ? '' : `<span>${t(v ? 'soundOn' : 'soundOff')}</span>`); b.setAttribute('aria-label', t(v ? 'soundOn' : 'soundOff')); }); };
let toastT = 0; const toast = (s, ms = 2600) => { const e = $('#toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };
let sayT = 0; const say = list => { clearTimeout(sayT); (function next(i) { if (i >= list.length || st !== 'play') return; toast(list[i], 3600); sayT = setTimeout(next, 3900, i + 1); })(0); };
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

/* where the board goes on the screen */
function rect() {
  const W = innerWidth, H = innerHeight;
  if (st === 'home') { const r = $('#stage').getBoundingClientRect(); return {x: r.x + 6, y: r.y + 4, w: Math.max(80, r.width - 12), h: Math.max(80, r.height - 8)}; }
  const top = 74, bot = ctl === 'tilt' ? 74 : 26, land = W > H; return {x: land ? 90 : 10, y: top, w: W - (land ? 180 : 20), h: H - top - bot};
}
const elev = () => st === 'home' ? 1 : 1.24;
const layout = () => { view.resize(innerWidth, innerHeight); view.fit(rect(), elev()); };
addEventListener('resize', layout); addEventListener('orientationchange', () => { neutral = null; setTimeout(layout, 250); });

/* ------------------------------------------------------------------ worlds */
const spec = (id, d = depth) => id === 'deep' ? deepSpec(d, save.seed) : WORLDS.find(w => w.id === id);
const lockedDeep = () => total() < NEED;
/* The first world is open to everyone, the rest as the site decides: assets/js/alba-access.js, rules are set at /admin/ */
const FREE = 1, CODE = 'game-labirint'; let full = window.AlbaAccess ? null : true;       // null = the answer has not come yet
const closed = i => i >= FREE && !full;
/* true: play now. A window was shown: false, even after signing in, because camera and sensors need a new tap */
async function gate(i) {
  if (!closed(i) || (full = await AlbaAccess.can(CODE))) return true;
  full = await AlbaAccess.require(CODE, {name: t('title'), text: t('rest'), back: `${location.pathname}?w=${IDS[i]}`}); rail(); return false;
}
async function show(id, d) {
  const my = ++token, m = new Maze(spec(id, d)); document.body.style.setProperty('--accent', THEMES[id].accent); document.body.dataset.world = id;
  try { await view.load(m); } catch (e) { if (my === token) fail(); throw e; }
  if (my !== token) return false; maze = m; sim = new Sim(m); view.fit(rect(), elev()); return true;
}
function fail() { sheet(`<h2>${t('failed')}</h2><div class="acts"><button class="go" data-a="reload">${t('retry')}</button></div>`); }
function rail() {
  document.querySelectorAll('.rail button').forEach((b, k) => { b.setAttribute('aria-selected', k === sel); const s = save.best[IDS[k]]?.s || 0; b.lastElementChild.innerHTML = full === false && k >= FREE || IDS[k] === 'deep' && lockedDeep() ? svg('lock') : star.repeat(s); });
}
async function pick(i) {
  sel = i; const id = IDS[i], w = world(id), g = id === 'deep' ? 9.8 : WORLDS[i].g, lock = id === 'deep' && lockedDeep();
  $('#wName').textContent = w[0]; $('#wG').textContent = num(g); $('#wRatio').textContent = id === 'deep' ? t('earth') : t('ratio', {x: num(g / 9.8, 2)});
  $('#wRule').textContent = lock ? t('locked', {n: total()}) : w[1] + (id === 'deep' && save.deep ? ' ' + t('deepest', {n: save.deep}) : '');
  for (const b of ['#bCam', '#bTable', '#bPlain']) $(b).disabled = lock;
  rail();
  const r = document.querySelector('.rail'), b = r.children[i]; r.scrollTo({left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: shown < 0 ? 'auto' : 'smooth'}); shown = i;
  if (await show(id, Math.max(1, save.deep)).catch(() => false)) pilot = new Pilot(sim, {speed: 1.25});
}
document.querySelector('.rail').addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) { snd.wake(); pick(IDS.indexOf(b.dataset.w)); } });
{ // swipe over the board changes the world
  let x0 = null; const h = $('#home'); h.addEventListener('pointerdown', e => { x0 = e.target.closest('.deck,header') ? null : e.clientX; });
  h.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 45) pick((sel + (d < 0 ? 1 : -1) + IDS.length) % IDS.length); });
}

/* ------------------------------------------------------------------ controls */
const rad = Math.PI / 180;
/* gravity in the frame of the screen: x right, y up, z towards the eyes */
function onOrient(e) {
  if (e.beta === null || e.gamma === null) return;
  const b = e.beta * rad, g = e.gamma * rad, x = Math.cos(b) * Math.sin(g), y = -Math.sin(b), z = -Math.cos(b) * Math.cos(g), a = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
  grav = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; lastTilt = performance.now(); neutral ||= grav;
}
/* how far the phone has turned from the position in which the player started; works at any holding angle */
export function relative(n, g) {
  // shortest rotation that brings n to straight down (0,0,-1), applied to g
  const [ax, ay] = [-n[1], n[0]], c = -n[2], l2 = ax * ax + ay * ay; if (l2 < 1e-9) return c > 0 ? [g[0], g[1], g[2]] : [g[0], -g[1], -g[2]];
  // Rodrigues with axis (ax, ay, 0), |axis| = sin
  const k = (1 - c) / l2, d = (ax * g[0] + ay * g[1]) * k; return [g[0] * c + ay * g[2] + ax * d, g[1] * c - ax * g[2] + ay * d, g[2] * c + ax * g[1] - ay * g[0]];
}
/* iPhone asks for permission; whatever the answer, only real sensor events decide (hasTilt) */
const askTilt = async () => { const D = window.DeviceOrientationEvent; if (!D) return false; try { await D.requestPermission?.(); } catch {} addEventListener('deviceorientation', onOrient); return true; };
const hasTilt = () => new Promise(r => { const t0 = performance.now(); (function w() { if (grav) r(true); else if (performance.now() - t0 > 900) r(false); else setTimeout(w, 40); })(); });
const flat = () => { neutral = grav; tilt = [0, 0]; };
function useCtl(c) { ctl = c; $('#bLevel').hidden = !(st === 'play' && c === 'tilt'); $('#pad').hidden = false; if (c === 'tilt') flat(); layout(); }

const pad = $('#pad'), pts = new Map(); let pinch = 0;
pad.addEventListener('pointerdown', e => {
  pts.set(e.pointerId, [e.clientX, e.clientY]); if (st === 'scan') { if (view.place()) placed(); return; }
  if (st !== 'play' || ctl !== 'stick') return; pad.setPointerCapture?.(e.pointerId);
  if (pts.size > 1) { stick = null; $('#stick').hidden = true; return; }
  stick = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0}; const s = $('#stick'); s.hidden = false; s.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; s.firstElementChild.style.transform = '';
});
pad.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2 && view.xr) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom(d / pinch); pinch = d; return; }
  if (!stick || stick.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), M = 62;
  if (l > M) { stick.x += dx * (1 - M / l); stick.y += dy * (1 - M / l); dx *= M / l; dy *= M / l; $('#stick').style.transform = `translate(${stick.x}px,${stick.y}px)`; }
  stick.dx = dx / M; stick.dy = dy / M; $('#stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const up = e => { pts.delete(e.pointerId); pinch = 0; if (stick?.id === e.pointerId) { stick = null; $('#stick').hidden = true; } };
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
const ARROWS = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1]};
addEventListener('keydown', e => {
  if (e.code === 'Escape' && st === 'play') return pause();
  if (st === 'home' && $('#sheet').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight') && e.target === document.body) return pick((sel + (e.code === 'ArrowRight' ? 1 : -1) + IDS.length) % IDS.length);
  if (st === 'play' && ARROWS[e.code]) { keys.add(e.code); e.preventDefault(); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function wanted() {
  let x = 0, y = 0;
  if (keys.size) { for (const k of keys) { x += ARROWS[k][0]; y += ARROWS[k][1]; } const l = Math.hypot(x, y) || 1; return view.turn(x / l * .17, y / l * .17); }
  if (ctl === 'tilt' && grav && neutral) { const r = relative(neutral, grav), dead = v => Math.abs(v) < .008 ? 0 : v; x = dead(r[0]) * 1.15; y = dead(-r[1]) * 1.15; const l = Math.hypot(x, y); return l > MAX_TILT ? [x * MAX_TILT / l, y * MAX_TILT / l] : [x, y]; }
  if (stick) { const l = Math.hypot(stick.dx, stick.dy) || 1, k = l * (.35 + .65 * l) / l * .25; return view.turn(stick.dx * k, stick.dy * k); }
  return [0, 0];
}

/* ------------------------------------------------------------------ game */
const lockScreen = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} };
/* Android: whole screen, and the picture does not turn over while the phone is being tilted */
async function fullscreen() { const e = document.documentElement; if (!e.requestFullscreen || document.fullscreenElement || /iPhone|iPad/.test(navigator.userAgent)) return; try { await e.requestFullscreen({navigationUI: 'hide'}); await screen.orientation.lock(innerWidth > innerHeight ? 'landscape' : 'portrait'); } catch {} }
async function camera() {
  if (stream?.active) return true;
  try { stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false}); video.srcObject = stream; await video.play().catch(() => {}); return true; } catch { return false; }
}
function stopCamera() { stream?.getTracks().forEach(q => q.stop()); stream = null; video.srcObject = null; document.body.classList.remove('live'); }

async function begin(m) {
  snd.wake(); if (closed(sel) && !await gate(sel)) return; const phone = TOUCH; busy(true); let tiltOK = false, cam = false; const notes = [];
  try {
    if (phone && m !== 'table' && save.ctl === 'tilt') tiltOK = await askTilt();
    if (m === 'camera') { cam = await camera(); if (!cam) notes.push(t('noCam')); }
    if (tiltOK) tiltOK = await hasTilt();
  } finally { busy(false); }
  mode = m === 'camera' && cam ? 'camera' : m === 'table' ? 'table' : 'plain'; document.body.classList.toggle('live', mode === 'camera');
  if (phone && m !== 'table' && save.ctl === 'tilt' && !tiltOK) notes.push(t('noTilt'));
  ctl = tiltOK ? 'tilt' : 'stick'; depth = 1; if (IDS[sel] === 'deep') depth = Math.max(1, save.deep);
  lockScreen(); if (phone) fullscreen(); await start([...notes, world(IDS[sel])[1], ...(tiltOK || !phone || !notes.includes(t('noTilt')) ? [t(!phone ? 'hintKeys' : ctl === 'tilt' ? 'hintTilt' : 'hintStick')] : [])]);
}
const busy = v => { for (const b of ['#bCam', '#bTable', '#bPlain']) $(b).disabled = v; };
async function start(list) {
  const id = IDS[sel]; pilot = null; closeSheet(); st = 'play'; $('#home').hidden = true; $('#hud').hidden = false; document.body.classList.add('playing');
  if (!await show(id, depth).catch(() => false)) return;
  $('#hName').textContent = id === 'deep' ? t('depth', {n: depth}) : world(id)[0]; marks(); useCtl(ctl); tilt = [0, 0]; sim.reset();
  say(list || [world(id)[1]]);
}
function marks() { [...$('#hStars').children].forEach((e, i) => e.classList.toggle('on', i < sim.stars.filter(Boolean).length)); $('#hStars').setAttribute('aria-label', t('stars', {n: sim.stars.filter(Boolean).length})); }
function home() {
  st = 'home'; closeSheet(); clearTimeout(sayT); $('#toast').classList.remove('on'); $('#hud').hidden = true; $('#bLevel').hidden = true; $('#home').hidden = false; document.body.classList.remove('playing'); stopCamera(); snd.rolling(0); wake?.release?.().catch(() => {}); wake = null; stick = null; $('#stick').hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); if (view.xr) view.xr.session.end().catch(() => {}); removeEventListener('deviceorientation', onOrient); grav = neutral = null; tilt = [0, 0]; mode = 'plain'; pick(sel);
}
function sheet(html, cls = '') { const s = $('#sheet'); s.className = cls; s.innerHTML = html; s.hidden = false; $('#veil').hidden = false; $('#toast').classList.remove('on'); setMute(save.mute); s.querySelector('.go')?.focus({preventScroll: true}); }
function closeSheet() { $('#sheet').hidden = true; $('#veil').hidden = true; }
function pause() {
  if (st !== 'play') return; st = 'pause'; snd.rolling(0); stick = null; $('#stick').hidden = true; keys.clear();
  const canTilt = TOUCH && mode !== 'table' && 'DeviceOrientationEvent' in window;
  sheet(`<h2>${t('paused')}</h2>
  ${canTilt ? `<div class="seg" role="group" aria-label="${t('control')}"><button data-a="tilt" aria-pressed="${ctl === 'tilt'}">${t('byTilt')}</button><button data-a="stick" aria-pressed="${ctl === 'stick'}">${t('byStick')}</button></div>` : ''}
  ${mode === 'table' ? `<div class="seg"><button data-a="move">${t('move')}</button><button data-a="small">${t('smaller')}</button><button data-a="big">${t('bigger')}</button></div>` : ''}
  <div class="acts"><button class="go" data-a="resume">${t('resume')}</button><button class="go alt" data-a="restart">${t('restart')}</button></div>
  <div class="links"><button data-a="home">${t('worlds')}</button><button data-mute></button></div>`);
}
function finish() {
  const id = IDS[sel], s = sim.stars.filter(Boolean).length, before = total(), old = save.best[id], T = sim.time; let rec = false;
  if (id === 'deep') save.deep = Math.max(save.deep, depth + 1); else { rec = old && T < old.t; save.best[id] = {t: Math.min(T, old?.t ?? 1e9), s: Math.max(s, old?.s || 0)}; }
  store(); const opened = before < NEED && total() >= NEED, last = id !== 'deep' && sel === WORLDS.length - 1 && total() < NEED, nx = id === 'deep' ? t('deeper') : last ? '' : t('next', {w: world(IDS[sel + 1])[0]}), fact = world(id)[2];
  sheet(`<div class="stars">${[0, 1, 2].map(i => star.replace('class="st"', `class="st ${i < s ? 'on' : ''}" style="--i:${i}"`)).join('')}</div>
  <h2>${t('win')}</h2>
  <dl><div><dt>${t('time')}</dt><dd>${clock(T)}</dd></div>${id === 'deep' ? `<div><dt>${t('depth', {n: ''}).trim()}</dt><dd>${depth}</dd></div>` : `<div><dt>${rec ? t('record') : t('best')}</dt><dd>${clock(save.best[id].t)}</dd></div>`}<div><dt>${t('falls')}</dt><dd>${sim.falls}</dd></div></dl>
  ${fact ? `<figure><img src="${new URL('img/albamen.webp?v=1', import.meta.url)}" alt="" width="74" height="80"><figcaption><b>${t('tells')}</b>${fact}</figcaption></figure>` : ''}
  ${opened ? `<p class="new">${t('opened')}</p>` : ''}
  <div class="acts">${nx ? `<button class="go" data-a="next">${nx}</button>` : ''}<button class="go ${nx ? 'alt' : ''}" data-a="again">${t('again')}</button></div>
  <div class="links"><button data-a="home">${t('worlds')}</button></div>`, 'win'); st = 'won';
}
$('#sheet').addEventListener('click', async e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; snd.wake();
  if (a === 'resume') { closeSheet(); st = 'play'; if (ctl === 'tilt') flat(); }
  else if (a === 'restart') { closeSheet(); st = 'play'; sim.reset(); marks(); if (ctl === 'tilt') flat(); }
  else if (a === 'again') start(); else if (a === 'home') home(); else if (a === 'reload') location.reload();
  else if (a === 'next') {
    if (closed(sel + 1)) {
      if (mode === 'table') { sel++; home(); gate(sel); return; }          // the site window is not visible inside table AR
      if (!await gate(sel + 1) && !full) return;
    }
    if (IDS[sel] === 'deep') depth++; else { sel++; if (IDS[sel] === 'deep') depth = Math.max(1, save.deep); } start(); }
  else if (a === 'big' || a === 'small') view.zoom(a === 'big' ? 1.2 : 1 / 1.2);
  else if (a === 'move') { closeSheet(); view.replace(); scan(); }
  else if (a === 'tilt' || a === 'stick') { let c = a; if (a === 'tilt' && !(await askTilt() && await hasTilt())) { toast(t('noTilt')); c = 'stick'; } save.ctl = c; store(); ctl = c; if (c === 'tilt') flat(); document.querySelectorAll('.seg [aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === c)); st = 'play'; useCtl(c); st = 'pause'; }
});
$('#bPause').onclick = pause; $('#bLevel').onclick = () => { flat(); toast(t('levelDone')); };
$('#bCam').onclick = () => begin('camera'); $('#bPlain').onclick = () => begin('plain');
$('#ui').addEventListener('click', e => { if (e.target.closest('[data-mute]')) { snd.wake(); setMute(!save.mute); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (st !== 'home') { lockScreen(); if (stream) video.play().catch(() => {}); } });

/* ------------------------------------------------------------------ table AR */
navigator.xr?.isSessionSupported?.('immersive-ar').then(ok => { if (ok && !/OculusBrowser|Quest/i.test(navigator.userAgent)) $('#bTable').hidden = false; }).catch(() => {});
$('#bTable').onclick = async () => {
  snd.wake(); if (closed(sel) && !await gate(sel)) return;
  try {
    const s = await navigator.xr.requestSession('immersive-ar', {requiredFeatures: ['hit-test', 'dom-overlay'], domOverlay: {root: $('#ui')}});
    mode = 'table'; ctl = 'stick'; onTable = false; if (IDS[sel] === 'deep') depth = Math.max(1, save.deep); document.body.classList.add('live'); await view.enterXR(s, () => { document.body.classList.remove('live'); if (st !== 'home') home(); }); pilot = null; $('#home').hidden = true; document.body.classList.add('playing'); scan();
  } catch (e) { console.warn(e); toast(t('noTable')); if (view.xr) view.xr.session.end().catch(() => {}); }
};
$('#ui').addEventListener('beforexrselect', e => e.preventDefault());
function scan() { st = 'scan'; $('#hud').hidden = true; $('#bLevel').hidden = true; toast(t('scan'), 60000); }
let onTable = false;                                                     // false until the maze stood on the table once
async function placed() { if (onTable) { st = 'play'; $('#hud').hidden = false; toast(t('hintStick')); return; } onTable = true; await start([world(IDS[sel])[1], t('hintStick')]); }

/* ------------------------------------------------------------------ loop */
let last = 0, slow = 0, seen = 0;
view.renderer.setAnimationLoop((now, frame) => {
  const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, Math.max(0, raw)); frameStep(dt, frame);
  // three seconds of low frame rate: draw less
  if (st === 'play' && raw < .25) { seen += raw; slow += raw > .026 ? raw : 0; if (seen > 3) { if (slow > 1.8) view.slower(); seen = slow = 0; } }
});
function frameStep(dt, frame) {
  if (frame && view.xr) { view.xrFrame(frame); if (st === 'scan') { const e = $('#toast'), s = t(view.xr.pose ? 'tap' : 'scan'); if (e.textContent !== s) toast(s, 60000); } }
    if (sim && st === 'home' && pilot) { const p = pilot.tilt(); tilt = tilt.map((v, i) => v + (p[i] - v) * Math.min(1, dt * 14)); sim.step(dt, p[0], p[1]); sim.events.length = 0; if (sim.state === 'win' && sim.t > 1.4) { sim.reset(); pilot = new Pilot(sim, {speed: 1.25}); } }
  else if (sim && (st === 'play' || st === 'won')) {
    const w = st === 'play' ? wanted() : [0, 0]; tilt = tilt.map((v, i) => v + (w[i] - v) * Math.min(1, dt * 22)); sim.step(dt, tilt[0], tilt[1]);
    for (const e of sim.events) react(e); sim.events.length = 0;
    const sp = sim.state === 'play' ? Math.hypot(sim.vx, sim.vy) : 0; snd.rolling(sp); const s = Math.floor(sim.time); if (st === 'play' && $('#hTime').dataset.s !== String(s)) { $('#hTime').dataset.s = s; $('#hTime').textContent = time(s); }
    if (st === 'play' && sim.state === 'win' && sim.t > .95) finish();
  }
  const k = mode === 'camera' && st !== 'home' ? .6 : st === 'home' ? .8 : 1; view.feed(mode === 'camera' ? video : null, dt); view.update(dt, sim, tilt[0] * k, tilt[1] * k); view.render();
}
function react(e) {
  snd.play(e); const m = maze;
  if (e.type === 'hit') { if (e.v > 2.4) buzz(Math.min(18, e.v * 3)); }
  else if (e.type === 'star') { marks(); buzz(25); view.burst(m.cx(m.stars[e.i]), m.cy(m.stars[e.i]), '#ffc14a'); }
  else if (e.type === 'key') { buzz([20, 40, 20]); toast(t('gateOpen')); view.burst(m.cx(m.key), m.cy(m.key), '#5a9bff'); }
  else if (e.type === 'fall') buzz([30, 40, 70]);
  else if (e.type === 'burn') { buzz(90); view.burst(sim.x, sim.y, '#ff7a2a', 34, 2.6, 3); }
  else if (e.type === 'port') { buzz(35); for (const c of m.portals) view.burst(m.cx(c), m.cy(c), '#a98bff', 16, 1.4, 1.6); }
  else if (e.type === 'win') { buzz([30, 50, 30, 50, 80]); view.burst(m.cx(m.exit), m.cy(m.exit), '#4df0b4', 60, 2.6, 5); view.burst(m.cx(m.exit), m.cy(m.exit), '#ffe2a0', 40, 2, 6); }
}

setMute(save.mute); layout(); if (full === null) AlbaAccess.can(CODE).then(v => { full = v; rail(); });
pick(Math.max(0, debug.get('w') ? IDS.indexOf(debug.get('w')) : WORLDS.findIndex(w => !save.best[w.id]))).finally(() => { layout(); document.body.classList.add('ready'); });
if (debug.has('test') || debug.has('peek')) { if (debug.has('test')) view.renderer.setAnimationLoop(null); window.__maze = {view, get sim() { return sim; }, get st() { return st; }, frame: frameStep, Pilot, begin, pick, IDS, save, setTilt: v => { grav = v; }, relative, finish, get tilt() { return tilt; }}; }
