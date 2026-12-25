// ALBAMEN Cosmos — экраны игры. Правила прогресса — progress.js, тексты — i18n.js и content/, мини-игры — games.js
const V = new URL(import.meta.url).search;
const [P, { UI }, { icon }, A, G] = await Promise.all(['progress', 'i18n', 'icons', 'audio', 'games'].map(n => import(`./${n}.js${V}`)));

const LANG = UI[document.documentElement.lang] ? document.documentElement.lang : 'tr';
const T = UI[LANG];
const API = 'https://api.albaspace.com.tr', TOKEN_KEY = 'albaspace_access_token', STATE_KEY = 'albamen_cosmos_state_', READ_KEY = 'albamen_cosmos_read';
const ACCOUNT_PAGE = { tr: '/account-menu.html', en: '/eng/account-menu.html', ru: '/rus/account-menu.html' }[LANG];
const FREE = 'gunes-sistemi', ROUND = 5;
const root = document.getElementById('root');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
const one = list => list[Math.floor(Math.random() * list.length)];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let meta, text, user = null, full = false, S = P.blank(), view = { name: 'map' }, stopGame = null, lastTopic = null, shipAt = null, recorded = new Set();
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};

// ── Аккаунт и сохранение ──
const uid = () => (user ? String(user.id ?? user.userId ?? user.email ?? 'account') : 'guest');
const parse = s => { try { return JSON.parse(s || '{}'); } catch { return {}; } };
function takeToken() {
  const u = new URL(location.href), h = new URLSearchParams(u.hash.slice(1));
  let token = null;
  for (const k of [TOKEN_KEY, 'access_token', 'token']) for (const p of [u.searchParams, h]) if (p.get(k)) { token = p.get(k); p.delete(k); }
  if (!token) return;
  store.set(TOKEN_KEY, token);
  history.replaceState(null, '', u.pathname + (u.searchParams.size ? '?' + u.searchParams : '') + (h.size ? '#' + h : ''));
}
async function api(path, { body, ms = 8000, keepalive = false } = {}) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms), token = store.get(TOKEN_KEY);
  try {
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', body, keepalive, credentials: 'include', signal: ctl.signal, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) } });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
let pushTimer = 0, cloud = false;
function save() {
  store.set(STATE_KEY + uid(), JSON.stringify(S));
  if (!user) return;
  clearTimeout(pushTimer); pushTimer = setTimeout(push, 2500);
}
async function push(leaving = false) {
  clearTimeout(pushTimer); pushTimer = 0;
  const body = JSON.stringify({ state: S }), r = await api('/api/cosmos/progress', { body, keepalive: leaving && body.length < 60000 });
  if (r?.state) { cloud = true; if (!leaving) S = P.merge(S, r.state), store.set(STATE_KEY + uid(), JSON.stringify(S)); }
}
addEventListener('visibilitychange', () => { if (document.hidden) { A.hush(); if (user && pushTimer) push(true); } });
function login() {
  try { sessionStorage.setItem('albaspace_auth_return_to', location.pathname + location.search); } catch {}
  location.href = ACCOUNT_PAGE;
}
async function loadProgress() {
  S = P.normalize(parse(store.get(STATE_KEY + uid())));
  if (!user) return;
  const g = store.get(STATE_KEY + 'guest');
  if (g) { S = P.merge(S, parse(g)); store.del(STATE_KEY + 'guest'); }
  const r = await api('/api/cosmos/progress', { ms: 5000 });
  if (r) { cloud = true; if (r.state) S = P.merge(S, r.state); }
  save();
}

// ── Данные ──
const topic = id => meta.topics.find(t => t.id === id);
const name = id => text.topics[id];
// full — открыта вся игра: решает администратор на /admin/ (assets/js/alba-access.js), без ответа сайта — всем вошедшим
const isOpen = id => full || id === FREE;
const stars = id => P.stopStars(S, id, topic(id));
const starTotal = () => meta.topics.reduce((n, t) => n + stars(t.id).total, 0);
const allQ = () => meta.topics.flatMap(t => t.q);
const topicOfQ = id => meta.topics.find(t => t.q.includes(id));
const stopPic = id => `assets/stops/${id}.webp`;
const pic = rel => `assets/topic-images/${rel}`;
const missed = () => P.missedIds(S).filter(q => meta.q[q] && isOpen(topicOfQ(q).id));
const nextTopic = () => meta.topics.find(t => stars(t.id).total < 3) || null;
const GAME = { order: 'gOrder', catch: 'gCatch', pairs: 'gPairs' };
const ACH = {
  first: s => P.solvedCount(s) >= 1, xp100: s => P.totalXp(s) >= 100, xp500: s => P.totalXp(s) >= 500, xp1000: s => P.totalXp(s) >= 1000,
  quiz10: s => P.solvedCount(s) >= 10, quiz50: s => P.solvedCount(s) >= 50, cards10: s => P.learnedCount(s) >= 10, cards50: s => P.learnedCount(s) >= 50,
  streak3: s => P.currentStreak(s) >= 3, streak7: s => P.currentStreak(s) >= 7, level5: s => P.levelOf(s) >= 5, level10: s => P.levelOf(s) >= 10,
  sticker1: s => Object.keys(s.stickers).length >= 1, sticker5: s => Object.keys(s.stickers).length >= 5, sticker15: s => Object.keys(s.stickers).length >= 15, games15: s => Object.keys(s.games).length >= 15
};

// После любого действия: награды, новый уровень, достижения, наклейка
function earnAch(quiet) { for (const k in ACH) if (!S.ach[k] && ACH[k](S)) { S.ach[k] = Date.now(); if (!quiet) toast(fmt(T.achUp, T.ACH[k][0]), 'star'); } }
function settle(cid, before) {
  const daily = P.claimDaily(S);
  if (daily) toast(fmt(T.dailyUp, daily), 'star');
  if (cid && P.claimSticker(S, cid, topic(cid))) view.sticker = cid;
  earnAch();
  if (P.levelOf(S) > before.level) { toast(fmt(T.levelUp, P.levelOf(S)), 'flame'); setTimeout(() => A.sfx('level'), 500); }
  save();
}
const snap = cid => ({ level: P.levelOf(S), stars: cid ? stars(cid) : null });
// Сообщения показываются по одному, чтобы не закрывать экран
const queue = [];
function toast(msg, ic) { queue.push([msg, ic]); if (queue.length === 1) showToast(); }
function showToast() {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const [msg, ic] = queue[0], d = document.createElement('div');
  d.className = 'toast'; d.innerHTML = icon(ic) + `<span>${esc(msg)}</span>`; box.append(d);
  setTimeout(() => { d.remove(); queue.shift(); if (queue.length) showToast(); }, queue.length > 1 ? 1600 : 2600);
}

// ── Навигация: у каждого экрана свой шаг в истории, поэтому работает кнопка «Назад» телефона ──
const keyOf = v => `${v.name}:${v.id || ''}`;
function go(next, { replace = false } = {}) {
  const from = replace ? history.state?.from : keyOf(view);
  history[replace ? 'replaceState' : 'pushState']({ view: { name: next.name, id: next.id, mode: next.mode }, from }, '');
  open(next);
}
function open(next) {
  A.hush(); stopGame?.(); stopGame = null;
  if (next.id && !isOpen(next.id)) next = { name: 'map' };
  if (!full && next.name === 'quiz' && !next.id && next.mode !== 'review') next = { name: 'map' };
  view = next;
  if (next.id) lastTopic = next.id;
  if (next.name === 'quiz') startQuiz(); if (next.name === 'cards') startCards();
  render(true);
}
addEventListener('popstate', e => { closeSheet(); open(e.state?.view || { name: 'map' }); });
function up() {
  const to = view.id && view.name !== 'stop' ? { name: 'stop', id: view.id } : { name: view.mode && view.mode !== 'review' ? 'games' : 'map' };
  if (history.state?.from === keyOf(to)) history.back(); else go(to, { replace: true });
}

// ── Общие куски ──
const port = (id, cls = '') => `<span class="port ${cls}"><img src="${stopPic(id)}" alt="" draggable="false"></span>`;
const starRow = (n, cls = '') => `<span class="stars ${cls}" aria-hidden="true">${[0, 1, 2].map(i => icon('star', i < n ? 'on' : '')).join('')}</span>`;
const bar = (v, max) => `<span class="bar"><i style="width:${Math.min(100, Math.round(v / max * 100))}%"></i></span>`;
const TABS = [['map', 'map'], ['games', 'games'], ['album', 'album'], ['log', 'log']];
function tabs() { return `<nav class="tabs">${TABS.map(([v, i]) => `<button data-act="tab" data-to="${v}" ${view.name === v ? 'aria-current="page"' : ''}>${icon(i)}<span>${esc(T[v])}</span></button>`).join('')}</nav>`; }
function head() {
  return `<header class="head"><img class="logo" src="assets/ui/logo.webp" alt="${LANG === 'en' ? 'Albaman' : 'Albamen'} Cosmos">
    <div class="head-r"><span class="pill" title="${esc(fmt(T.level, P.levelOf(S)))}">${icon('star', 'on')}<b>${starTotal()}</b></span>${soundBtn()}</div></header>`;
}
const soundBtn = () => `<button class="round" data-act="sound" aria-label="${esc(A.soundOn() ? T.soundOff : T.soundOn)}">${icon(A.soundOn() ? 'sound' : 'mute')}</button>`;
const playHead = (title, extra = '') => `<header class="play-head"><button class="round" data-act="up" aria-label="${esc(T.back)}">${icon('back')}</button><div class="play-title">${title}</div>${extra || soundBtn()}</header>`;

// ── Карта ──
function mapView() {
  const nt = nextTopic(), miss = missed(), fresh = !Object.keys(S.quiz).length && !Object.keys(S.cards).length && !Object.keys(S.games).length;
  const hello = fresh ? T.helloNew : !nt ? T.helloAll : miss.length >= 3 ? T.helloMiss : fmt(T.helloNext, name(nt.id));
  const main = !nt ? `<button class="btn" data-act="tab" data-to="album">${icon('album')}${esc(T.toAlbum)}</button>`
    : `<button class="btn" data-act="stop" data-id="${nt.id}">${esc(fresh ? T.start : fmt(T.next, name(nt.id)))}</button>`;
  const rev = miss.length ? `<button class="btn ghost" data-act="review">${icon('wrench')}<span>${esc(T.review)}<small>${esc(fmt(T.reviewN, miss.length))}</small></span></button>` : '';
  let html = '';
  meta.topics.forEach((t, i) => {
    if (i % 5 === 0) html += `<h2 class="sector" data-sector="${i / 5}">${esc(T.sectors[i / 5])}</h2>`;
    const s = stars(t.id), lock = !isOpen(t.id);
    html += `<button class="stop ${lock ? 'locked' : ''} ${s.total === 3 ? 'full' : ''} ${nt?.id === t.id ? 'now' : ''}" data-act="stop" data-id="${t.id}" aria-label="${esc(name(t.id))}, ${s.total}/3${lock ? ', ' + esc(T.locked) : ''}">${port(t.id)}${lock ? `<span class="lock">${icon('lock')}</span>` : ''}${starRow(s.total)}<b>${esc(name(t.id))}</b></button>`;
  });
  return `${head()}<section class="hero"><img class="hero-man" src="assets/ui/albamen-fly.webp?v=2" alt="" fetchpriority="high"><div class="hero-say"><p tabindex="-1" class="focus">${esc(hello)}</p></div><div class="hero-go">${main}${rev}</div></section>
    ${dailyBox()}<section class="route"><svg class="path" aria-hidden="true"><path class="p-all"/><path class="p-done"/></svg>${html}<img class="ship" src="assets/ui/starsheep.webp" alt=""></section>`;
}
function dailyBox() {
  if (!user) return '';
  const have = P.dailyCounts(S), label = { login: T.dLogin, quiz: T.dQuiz, cards: T.dCards };
  return `<section class="daily"><h2>${esc(T.today)}</h2><ul>${P.DAILY.map(([k, , goal, xp]) => `<li class="${have[k] >= goal ? 'ok' : ''}"><span>${esc(label[k])}</span><b>${have[k] >= goal ? icon('check') : `${have[k]}/${goal}`}</b>${bar(have[k], goal)}<small>+${xp} XP</small></li>`).join('')}</ul></section>`;
}
function layoutMap(first) {
  const box = root.querySelector('.route');
  if (!box) return;
  const w = box.clientWidth, wide = w >= 760, stops = [...box.querySelectorAll('.stop')], heads = [...box.querySelectorAll('.sector')], pts = [];
  let y = 0;
  heads.forEach((h, s) => {
    h.style.top = y + 'px'; y += wide ? 78 : 66;
    for (let k = 0; k < 5; k++) {
      const fx = wide ? 0.1 + 0.2 * (s % 2 ? 4 - k : k) : [0.27, 0.71, 0.32, 0.74, 0.29][k], fy = wide ? y + 92 + (k % 2 ? 46 : 0) : y + 74 + k * 158;
      pts.push([w * fx, fy]);
    }
    y += wide ? 290 : 5 * 158 + 26;
  });
  box.style.height = y + 'px';
  stops.forEach((b, i) => { b.style.left = pts[i][0] + 'px'; b.style.top = pts[i][1] + 'px'; });
  const d = n => pts.slice(0, n).reduce((str, [x, yy], i) => {
    if (!i) return `M${x} ${yy}`;
    const [px, py] = pts[i - 1], flat = Math.abs(yy - py) < 90, k = flat ? (x - px) * 0.5 : 0, m = flat ? 0 : (yy - py) * 0.55;
    return `${str}C${px + k} ${py + m} ${x - k} ${yy - m} ${x} ${yy}`;
  }, '');
  const nt = nextTopic(), cur = nt ? meta.topics.indexOf(nt) : 14, svg = box.querySelector('.path');
  svg.setAttribute('viewBox', `0 0 ${w} ${y}`); svg.style.height = y + 'px';
  svg.querySelector('.p-all').setAttribute('d', d(15)); svg.querySelector('.p-done').setAttribute('d', d(cur + 1));
  const ship = box.querySelector('.ship'), at = i => `translate3d(${pts[i][0]}px,${pts[i][1]}px,0)`;
  if (first && shipAt !== null && shipAt !== cur) {
    ship.style.transition = 'none'; ship.style.transform = at(shipAt); void ship.offsetWidth; ship.style.transition = '';
    setTimeout(() => { ship.style.transform = at(cur); A.sfx('fly'); }, 350);
  } else ship.style.transform = at(cur);
  shipAt = cur;
}

// ── Остановка ──
function stopView() {
  const t = topic(view.id), s = stars(t.id);
  const row = (act, ic, title, sub, on) => `<button class="task ${on ? 'on' : ''}" data-act="${act}" data-id="${t.id}"><span class="task-ic">${icon(ic)}</span><span class="task-t"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${icon('star', `task-star ${on ? 'on' : ''}`)}</button>`;
  const best = S.games[t.id];
  return `${playHead('')}<section class="stop-top">${port(t.id, 'big')}<h1 tabindex="-1" class="focus">${esc(name(t.id))}</h1><p class="soft">${esc(s.total === 3 ? T.stickerReady : T.stickerHow)}</p></section>
    <section class="tasks">${row('cards', 'cards', T.cards, fmt(T.cardsSub, s.seen, t.c.length), s.cards)}${row('quiz', 'quiz', T.quiz, fmt(T.quizSub, s.solved, t.q.length, P.QUIZ_GOAL), s.quiz)}${row('game', 'games', T[GAME[t.game]], best ? fmt(T.best, best.best) : T[GAME[t.game] + 'Sub'], s.game)}</section>
    <div class="stop-links">${s.total === 3 ? `<a class="btn alt" href="${t.href[LANG]}">${icon('cube')}${esc(T.link[t.link])}</a>` : ''}<button class="btn ghost" data-act="tab" data-to="map">${icon('map')}${esc(T.toMap)}</button></div>`;
}

// ── Карточки ──
function startCards() {
  const c = topic(view.id).c, left = c.filter(k => !S.cards[k]), weak = c.filter(k => S.cards[k]?.s === 'review');
  view.ids = left.length ? left : weak.length ? weak : [...c]; view.i = 0; view.flipped = false; view.start = snap(view.id); view.learned = 0; view.back = new Set();
}
function cardsView() {
  const id = view.ids[view.i];
  if (!id) return resultView({ title: T.cardsDone, sub: fmt(T.cardsDoneSub, view.learned), main: `<button class="btn" data-act="quiz" data-id="${view.id}">${icon('quiz')}${esc(T.quiz)}</button>` });
  const [f, b, e] = text.c[id], m = meta.c[id];
  return `${playHead(esc(fmt(T.cardOf, view.i + 1, view.ids.length)))}${bar(view.i + (view.flipped ? 1 : 0), view.ids.length)}
    <button class="card ${view.flipped ? 'up' : ''}" data-act="flip" aria-expanded="${view.flipped}"><span class="c-in">
      <span class="c-face"><img src="${pic(m.f)}" alt="" draggable="false"><b tabindex="-1" class="focus">${esc(f)}</b><small>${esc(T.flip)}</small></span>
      <span class="c-face c-ans" ${view.flipped ? '' : 'aria-hidden="true"'}><img src="${pic(m.b)}" alt="" draggable="false"><b>${esc(b)}</b><span>${esc(e)}</span></span></span></button>
    <div class="card-go">${view.flipped ? `<button class="btn ghost" data-act="mark" data-ok="0">${esc(T.again)}</button><button class="btn" data-act="mark" data-ok="1">${icon('check')}${esc(T.gotIt)}</button>` : ''}</div>`;
}

// ── Вопросы ──
function startQuiz() {
  const { id, mode } = view, pool = mode === 'expert' ? allQ().filter(q => meta.q[q].d === 'h') : allQ();
  view.ids = id ? P.pickRound(S, topic(id).q, ROUND) : mode === 'review' ? P.shuffle(missed()).slice(0, ROUND) : mode === 'daily' ? dailyIds() : P.pickRound(S, pool, 10);
  Object.assign(view, { total: view.ids.length, i: 0, picked: null, hint: false, right: 0, gain: 0, start: snap(id), marks: [], line: '' });
  nextOptions();
}
const dailyIds = () => P.shuffle(allQ(), P.seeded('gun:' + P.dayKey())).slice(0, 5);
function nextOptions() { view.opts = P.shuffle([0, 1, 2, 3]); view.off = []; view.picked = null; view.hint = false; }
function quizView() {
  const id = view.ids[view.i];
  if (!id) return resultView({ title: view.right === view.total ? T.roundGood : T.roundDone, sub: fmt(T.roundScore, view.right, view.total), dots: true, gain: view.gain, main: view.id && !stars(view.id).quiz || view.mode === 'review' && missed().length ? `<button class="btn" data-act="round">${esc(T.more)}</button>` : '' });
  const [q, o, e] = text.q[id], m = meta.q[id], done = view.picked !== null, ok = view.picked === 0, redo = view.i >= view.total;
  const level = { e: ['easy', T.easy], m: ['medium', T.medium], h: ['hard', T.hard] }[m.d];
  const canRead = A.canRead(LANG, recorded.has(id));
  return `${playHead(redo ? esc(T.second) : esc(fmt(T.qOf, Math.min(view.i + 1, view.total), view.total)))}
    <div class="dots">${Array.from({ length: view.total }, (_, i) => `<i class="${view.marks[i] || (i === view.i ? 'now' : '')}"></i>`).join('')}</div>
    <section class="quiz ${done ? 'done' : ''}"><div class="q-pic"><img src="${pic(done ? m.b : m.f)}" alt="" draggable="false"><span class="lvl ${level[0]}">${esc(level[1])}</span>${canRead ? `<button class="round listen" data-act="listen" aria-label="${esc(T.listen)}">${icon('sound')}</button>` : ''}</div>
    <div class="q-body"><h1 tabindex="-1" class="focus">${esc(q)}</h1>
    <div class="opts">${view.opts.map(k => `<button class="opt ${done ? (k === 0 ? 'right' : k === view.picked ? 'wrong' : 'dim') : ''}" data-act="pick" data-k="${k}" ${done || view.off.includes(k) ? 'disabled' : ''}>${esc(o[k])}${done && k === 0 ? icon('check') : ''}</button>`).join('')}</div>
    ${done ? `<div class="say ${ok ? 'good' : 'bad'}" role="status"><img src="assets/ui/albamen-${ok ? 'happy' : 'sad'}.webp" alt=""><p><b>${esc(view.line)}</b>${esc(e)}${!ok && !redo ? `<small>${esc(T.retry)}</small>` : ''}</p></div><button class="btn wide" data-act="next">${esc(T.cont)}</button>`
    : view.hint ? `<div class="say lara"><img src="assets/ui/lara-face.webp" alt=""><p><b>Lara</b>${esc(T.hintSaid)}</p></div>` : `<button class="hint" data-act="hint"><img src="assets/ui/lara-face.webp" alt="">${esc(T.hint)}</button>`}</div></section>`;
}
function pick(k) {
  if (view.picked !== null) return;
  const id = view.ids[view.i], ok = k === 0, redo = view.i >= view.total, before = snap(view.id), full = meta.q[id].x;
  const gain = P.answer(S, id, ok, view.hint || redo ? full / 2 : full);
  view.picked = k; view.gain += gain; view.line = one(ok ? T.good : T.bad);
  if (!redo) { view.marks[view.i] = ok ? 'yes' : 'no'; if (ok) view.right++; else view.ids.push(id); }
  A.sfx(ok ? 'ok' : 'no');
  settle(view.id || topicOfQ(id).id, before);
  render();
  if (gain) floatXp(gain);
  root.querySelector('[data-act=next]')?.focus({ preventScroll: true });
  root.querySelector('.say')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
}
function floatXp(n) { const d = document.createElement('div'); d.className = 'xp'; d.textContent = `+${n} XP`; document.body.append(d); setTimeout(() => d.remove(), 1300); }
function listen(auto) {
  const id = view.ids[view.i], [q, o] = text.q[id], btn = root.querySelector('.listen');
  if (!btn || (!auto && btn.classList.contains('on'))) { btn?.classList.remove('on'); return A.hush(); }
  btn.classList.add('on');
  const off = () => btn.classList.remove('on'), rest = view.opts.filter(k => !view.off.includes(k)).map(k => o[k] + '.');
  if (recorded.has(id)) A.play(`assets/voice/${LANG}/${id}.mp3${V}`, () => (A.canRead(LANG) && view.picked === null ? A.read(LANG, rest, off) : off()));
  else A.read(LANG, [q, ...rest], off);
}

// ── Итог раунда, звезда, наклейка ──
function resultView({ title, sub, main = '', gain = 0, dots = false, extra = '' }) {
  const s = view.id ? stars(view.id) : null, b = view.start?.stars;
  const won = s && b ? ['cards', 'quiz', 'game'].find(k => s[k] && !b[k]) : null;
  view.wonStar = won;
  return `${playHead('')}<section class="result">${won ? `<div class="big-star">${icon('star', 'on')}</div><p class="won">${esc(T.starFor[won])}</p>` : view.id ? port(view.id, 'mid') : `<img class="res-man" src="assets/ui/albamen-fly.webp?v=2" alt="">`}
    <h1 tabindex="-1" class="focus">${esc(title)}</h1><p>${esc(sub)}</p>${dots ? `<div class="dots big">${view.marks.map(m => `<i class="${m}"></i>`).join('')}</div>` : ''}${gain ? `<p class="gain">${esc(fmt(T.earned, gain))}</p>` : ''}${extra}
    <div class="res-go">${view.sticker ? `<button class="btn" data-act="sticker">${icon('album')}${esc(T.newSticker)}</button>` : main}<button class="btn ghost" data-act="up">${esc(view.id ? T.toStop : view.mode === 'review' ? T.toMap : T.back)}</button></div></section>`;
}
function stickerView() {
  const t = topic(view.id);
  return `<section class="party"><div class="rays" aria-hidden="true"></div>${confetti()}<p class="party-t">${esc(T.newSticker)}</p><div class="sticker huge">${port(t.id)}</div><h1 tabindex="-1" class="focus">${esc(name(t.id))}</h1><p>${esc(fmt(T.stickerText, name(t.id)))}</p>
    <div class="res-go"><button class="btn" data-act="tab" data-to="map">${esc(T.flyOn)}</button><a class="btn alt" href="${t.href[LANG]}">${icon('cube')}${esc(T.link[t.link])}</a><button class="btn ghost" data-act="tab" data-to="album">${esc(T.toAlbum)}</button></div>
    <img class="party-man" src="assets/ui/albamen-fly.webp?v=2" alt=""><img class="party-girl" src="assets/ui/lara.webp" alt=""></section>`;
}
const confetti = () => `<div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 9) * 0.22}s;--r:${(i * 53) % 360}deg" class="k${i % 4}"></i>`).join('')}</div>`;

// ── Игры ──
function gameView() { const t = topic(view.id); return `${playHead(esc(T[GAME[t.game]]))}<section class="game" id="game"></section>`; }
function runGame() {
  const t = topic(view.id), el = document.getElementById('game'), data = text.g[t.id];
  view.start = snap(t.id);
  const planets = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  const done = (score, n, extra = '') => {
    const gain = P.finishGame(S, t.id, score);
    settle(t.id, view.start);
    setTimeout(() => {
      if (view.name !== 'game') return;
      stopGame?.(); stopGame = null;
      root.querySelector('.view').innerHTML = resultView({ title: T.gameDone, sub: fmt(T.gameScore[t.game], n), gain, extra, main: `<button class="btn" data-act="replay">${esc(T.playAgain)}</button>` });
      focusTop();
    }, 900);
  };
  const kit = { T, sfx: A.sfx, shuffle: P.shuffle, done, narrate: t.id === FREE };
  stopGame = t.game === 'order' ? G.order(el, data, kit) : t.game === 'catch' ? G.catcher(el, data, kit) : G.pairs(el, data, kit);
  view.fact = i => A.play(`/${{ tr: '', en: 'eng/', ru: 'rus/' }[LANG]}assets/audio/albamen/${planets[i + 1]}.mp3`);
}
function gamesView() {
  const kinds = ['order', 'catch', 'pairs'].map(k => `<section class="kind"><h2>${esc(T[GAME[k]])}</h2><p class="soft">${esc(T[GAME[k] + 'Sub'])}</p><div class="kind-row">${meta.topics.filter(t => t.game === k).map(t => `<button class="mini ${isOpen(t.id) ? '' : 'locked'}" data-act="game" data-id="${t.id}">${port(t.id)}${isOpen(t.id) ? '' : `<span class="lock">${icon('lock')}</span>`}<b>${esc(name(t.id))}</b><small>${S.games[t.id] ? esc(fmt(T.best, S.games[t.id].best)) : '&nbsp;'}</small></button>`).join('')}</div></section>`).join('');
  const today = P.dayKey(), dd = dailyIds().every(q => S.quiz[q]?.at && P.dayKey(S.quiz[q].at) === today);
  const sp = (mode, ic, title, sub) => `<button class="task" data-act="special" data-mode="${mode}"><span class="task-ic">${icon(full || mode === 'review' ? ic : 'lock')}</span><span class="task-t"><b>${esc(title)}</b><small>${esc(sub)}</small></span></button>`;
  return `${head()}<section class="title"><h1 tabindex="-1" class="focus">${esc(T.gamesTitle)}</h1><p class="soft">${esc(T.gamesSub)}</p></section>${kinds}
    <section class="kind"><h2>${esc(T.special)}</h2><div class="tasks">${sp('daily', 'star', T.daily, dd ? T.dailyDone : T.dailySub)}${sp('mixed', 'map', T.mixed, T.mixedSub)}${sp('expert', 'flame', T.expert, T.expertSub)}${missed().length ? sp('review', 'wrench', T.review, fmt(T.reviewN, missed().length)) : ''}</div></section>`;
}

// ── Альбом и капитан ──
function albumView() {
  const n = Object.keys(S.stickers).length;
  return `${head()}<section class="title"><h1 tabindex="-1" class="focus">${esc(T.albumTitle)}</h1><p class="soft">${esc(n ? fmt(T.albumSub, n, meta.topics.length) : T.albumEmpty)}</p></section>
    <section class="album">${meta.topics.map((t, i) => { const on = S.stickers[t.id]; return `<button class="slot-s ${on ? 'on' : ''}" data-act="peek" data-id="${t.id}" style="--tilt:${[-5, 3, -2, 5, -4][i % 5]}deg"><span class="sticker">${port(t.id)}</span>${on ? '' : starRow(stars(t.id).total)}<b>${esc(name(t.id))}</b></button>`; }).join('')}</section>`;
}
function logView() {
  const lv = P.levelOf(S), xp = P.totalXp(S), rank = T.ranks[Math.min(T.ranks.length - 1, Math.floor((lv - 1) / 3))], got = Object.keys(ACH).filter(k => S.ach[k]).length;
  const stat = (v, l) => `<li><b>${v}</b><span>${esc(l)}</span></li>`, who = user?.name || user?.full_name || user?.username || user?.email || '';
  return `${head()}<section class="cabin"><img src="assets/ui/lara.webp" alt=""><div><h1 tabindex="-1" class="focus">${esc(rank)}</h1><p>${esc(fmt(T.level, lv))}, ${xp} XP</p>${bar(xp % P.LEVEL_XP, P.LEVEL_XP)}<p class="soft">${esc(fmt(T.toNext, P.LEVEL_XP - xp % P.LEVEL_XP))}</p></div></section>
    ${user ? '' : `<section class="note"><p>${esc(T.guestSave)}</p><button class="btn" data-act="login">${esc(T.signIn)}</button></section>`}
    <ul class="stats">${stat(P.currentStreak(S), T.streak)}${stat(P.solvedCount(S), T.solved)}${stat(P.learnedCount(S), T.learned)}${stat(Object.keys(S.stickers).length, T.stickers)}</ul>
    ${dailyBox()}<section class="kind"><h2>${esc(T.ach)} ${got}/${Object.keys(ACH).length}</h2><ul class="ach">${Object.keys(ACH).map(k => `<li class="${S.ach[k] ? 'on' : ''}">${icon('star', S.ach[k] ? 'on' : '')}<span><b>${esc(T.ACH[k][0])}</b><small>${esc(T.ACH[k][1])}</small></span></li>`).join('')}</ul></section>
    <section class="opts-box">${A.canRead(LANG, recorded.size > 0) ? `<label class="switch"><input type="checkbox" data-act="autoread" ${store.get(READ_KEY) === '1' ? 'checked' : ''}><span>${esc(T.readAloud)}</span></label>` : ''}${user ? `<p class="soft">${who ? esc(fmt(T.account, who)) + '. ' : ''}${cloud ? esc(T.synced) : ''}</p>` : ''}</section>`;
}

// ── Окна ──
function sheet(html) {
  closeSheet();
  const d = document.createElement('dialog');
  d.className = 'sheet'; d.innerHTML = `<button class="round x" data-act="close" aria-label="${esc(T.close)}">×</button>${html}`;
  d.addEventListener('click', e => { if (e.target === d) closeSheet(); else act(e); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}
function closeSheet() { document.querySelector('dialog.sheet')?.close(); }
const askLogin = () => { A.sfx('hint'); if (user && window.AlbaAccess) return void AlbaAccess.require('game-cosmos', { lang: LANG, name: 'Albamen Cosmos' }).then(ok => { if (ok) { full = true; render(); } }); sheet(`<img class="sheet-girl" src="assets/ui/lara.webp" alt=""><h2>${esc(T.lockTitle)}</h2><p>${esc(T.lockText)}</p><button class="btn wide" data-act="login">${esc(T.signIn)}</button><button class="btn ghost wide" data-act="stay">${esc(T.stay)}</button>`); };

// ── Рисуем ──
const VIEWS = { map: mapView, stop: stopView, cards: cardsView, quiz: quizView, game: gameView, sticker: stickerView, games: gamesView, album: albumView, log: logView };
const TAB_VIEWS = ['map', 'games', 'album', 'log'];
function focusTop() { root.querySelector('.view .focus')?.focus({ preventScroll: true }); }
function render(entering = false) {
  const tab = TAB_VIEWS.includes(view.name);
  root.innerHTML = `<main class="view v-${view.name}">${VIEWS[view.name]()}</main>${tab ? tabs() : ''}`;
  if (view.name === 'map') layoutMap(entering);
  if (view.name === 'game') runGame();
  if (!entering) return;
  const back = view.name === 'map' && lastTopic && root.querySelector(`.stop[data-id="${lastTopic}"]`);
  if (back) back.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
  if (!back) focusTop();
  if (view.name === 'sticker') A.sfx('sticker'); else if (view.name === 'quiz') afterQuestion();
}
function afterQuestion() {
  const id = view.ids[view.i];
  if (!id) return;
  for (const src of [meta.q[id].b, meta.q[view.ids[view.i + 1]]?.f]) if (src) new Image().src = pic(src);
  if (store.get(READ_KEY) === '1') setTimeout(() => view.name === 'quiz' && view.picked === null && listen(true), 350);
}

const ACT = {
  tab: d => { if (d.to !== view.name) go({ name: d.to }); },
  sound: (d, b) => { A.setSound(!A.soundOn()); A.sfx('tap'); b.outerHTML = soundBtn(); },
  up, login, close: closeSheet, stay: closeSheet,
  stop: d => (isOpen(d.id) ? (closeSheet(), go({ name: 'stop', id: d.id })) : askLogin()),
  cards: d => go({ name: 'cards', id: d.id }, { replace: view.name !== 'stop' }),
  quiz: d => go({ name: 'quiz', id: d.id }, { replace: view.name !== 'stop' }),
  game: d => (isOpen(d.id) ? go({ name: 'game', id: d.id }) : askLogin()),
  special: d => (full || d.mode === 'review' ? go({ name: 'quiz', mode: d.mode }) : askLogin()),
  review: () => go({ name: 'quiz', mode: 'review' }),
  round: () => go({ name: 'quiz', id: view.id, mode: view.mode }, { replace: true }),
  replay: () => go({ name: 'game', id: view.id }, { replace: true }),
  sticker: () => go({ name: 'sticker', id: view.sticker }, { replace: true }),
  flip: () => { view.flipped = !view.flipped; A.sfx('flip'); const c = root.querySelector('.card'); c.classList.toggle('up', view.flipped); setTimeout(() => { if (view.name === 'cards') render(); }, calm() ? 0 : 420); },
  mark: d => {
    const id = view.ids[view.i], ok = d.ok === '1', before = snap(view.id), gain = P.studyCard(S, id, ok);
    if (ok) view.learned++; else if (!view.back.has(id)) { view.back.add(id); view.ids.push(id); }
    A.sfx(ok ? 'ok' : 'tap'); settle(view.id, before);
    view.i++; view.flipped = false; render(); scrollTo(0, 0); focusTop(); if (gain) floatXp(gain);
    if (!view.ids[view.i] && view.wonStar) A.sfx('star');
  },
  pick: d => pick(+d.k),
  hint: () => { view.hint = true; view.off = P.shuffle([1, 2, 3]).slice(0, 2); A.sfx('hint'); render(); },
  next: () => { view.i++; A.hush(); if (view.ids[view.i]) nextOptions(); render(); scrollTo(0, 0); focusTop(); afterQuestion(); if (!view.ids[view.i] && view.wonStar) A.sfx('star'); },
  listen: () => listen(false),
  autoread: (d, b) => store.set(READ_KEY, b.checked ? '1' : '0'),
  fact: d => view.fact?.(+d.fact),
  peek: d => {
    const t = topic(d.id), on = S.stickers[t.id];
    if (!isOpen(t.id)) return askLogin();
    sheet(`<div class="sticker huge ${on ? '' : 'off'}">${port(t.id)}</div><h2>${esc(name(t.id))}</h2><p>${esc(on ? T.stickerReady : T.stickerHow)}</p>${on ? `<a class="btn alt wide" href="${t.href[LANG]}">${icon('cube')}${esc(T.link[t.link])}</a>` : ''}<button class="btn ${on ? 'ghost' : ''} wide" data-act="stop" data-id="${t.id}">${esc(T.visit)}</button>`);
  }
};
function act(e) {
  const b = e.target.closest('[data-act],[data-fact]');
  if (!b || b.disabled) return;
  const name = b.dataset.act || 'fact';
  if (['tab', 'stop', 'cards', 'quiz', 'game', 'special', 'review', 'round', 'up', 'peek', 'stay', 'close', 'replay', 'next'].includes(name)) A.sfx('tap');
  ACT[name]?.(b.dataset, b);
}
root.addEventListener('click', act);
addEventListener('keydown', e => { if (view.name === 'quiz' && view.picked === null && /^[1-4]$/.test(e.key)) root.querySelectorAll('.opt')[e.key - 1]?.click(); });
let rs = 0;
addEventListener('resize', () => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => layoutMap(false)); });
A.onVoices(() => { if (view.name === 'quiz' && view.ids && view.picked === null && !root.querySelector('.listen')) render(); });

// ── Небо: один рисунок на весь экран ──
function sky() {
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  c.id = 'sky'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c);
  const draw = () => {
    const w = c.width = innerWidth * dpr, h = c.height = innerHeight * dpr, x = c.getContext('2d'), rnd = P.seeded('sky');
    for (const [cx, cy, r, col] of [[0.85, 0.12, 0.75, '92,60,190'], [0.08, 0.5, 0.7, '30,110,200'], [0.75, 0.95, 0.8, '190,70,130']]) {
      const g = x.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, r * Math.max(w, h) * 0.6);
      g.addColorStop(0, `rgba(${col},.34)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < w * h / 5200 / dpr; i++) {
      const s = rnd() ** 3 * 1.7 * dpr + 0.4; x.globalAlpha = 0.25 + rnd() * 0.7; x.fillStyle = ['#fff', '#cfe0ff', '#ffe3cf'][Math.floor(rnd() * 3)];
      x.beginPath(); x.arc(rnd() * w, rnd() * h, s, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  };
  let lastW = innerWidth; draw();
  addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; draw(); } });
}

// ── Старт ──
try {
  takeToken(); sky();
  root.innerHTML = `<div class="boot"><img src="assets/ui/starsheep.webp" alt=""><p>${esc(T.loading)}</p></div>`;
  const json = async p => { const r = await fetch(p + V); if (!r.ok) throw new Error(p); return r.json(); };
  const [m, c, me, access, voice] = await Promise.all([json('content/meta.json'), json(`content/${LANG}.json`), api('/me'), window.AlbaAccess ? AlbaAccess.state() : null, json(`content/voice-${LANG}.json`).catch(() => [])]);
  meta = m; text = c; user = me && !me.error ? me : null; full = access?.items?.['game-cosmos'] ? access.items['game-cosmos'].allowed : !!user; recorded = new Set(voice);
  await loadProgress();
  P.claimDaily(S); earnAch(true); save();
  history.replaceState({ view: { name: 'map' } }, '');
  open({ name: 'map' });
} catch (e) {
  console.error('[ALBAMEN Cosmos]', e);
  root.innerHTML = `<div class="boot"><img src="assets/ui/starsheep.webp" alt=""><p>${esc(T.loadError)}</p><button class="btn" id="reload">${esc(T.reload)}</button></div>`;
  document.getElementById('reload').onclick = () => location.reload();
}
