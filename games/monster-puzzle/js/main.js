// Экраны, прогресс и управление. Правила — engine.js, картинка — scene.js.
import { LEVELS, DAILY } from './data/levels.js';
import { HEROES, HERO_ORDER } from './data/heroes.js';
import { FRIENDS, STAR_GATES } from './data/friends.js';
import { I18N, LANGS } from './data/i18n.js';
import { parse, move, power, apply, clone, AIMED, doorOpen } from './engine.js';
import * as audio from './audio.js';
import { ITEMS } from './base-art.js';
import { drawDiploma } from './diploma.js';

const $ = (q, r = document) => r.querySelector(q);
const ui = $('#ui'), sheet = $('#sheet'), toastEl = $('#toast'), stage = $('#stage');
const PER = 8, TOTAL = FRIENDS.length + HERO_ORDER.length;

// ---------- сохранение ----------
const KEY = 'albaspace_monster_puzzle_v2', OLD = 'albaspace_monster_puzzle_v1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } } };
const blank = () => ({ stars: {}, best: {}, wallet: 0, built: [], daily: '', streak: 0, met: {}, seen: {}, sfx: true, music: false, guides: true, pad: false, name: '' });
function restore() {
  const v2 = store.get(KEY); if (v2) return { ...blank(), ...v2 };
  const s = blank(), v1 = store.get(OLD); // прогресс из первой версии игры
  if (v1) { for (let i = 1; i <= 8; i++) if (v1.stars?.[i]) { s.stars[i] = v1.stars[i]; if (v1.bestMoves?.[i]) s.best[i] = v1.bestMoves[i]; } s.wallet = v1.wallet | 0; s.built = (v1.installed || []).filter(id => ITEMS[id]); s.daily = v1.dailyCompleted || ''; }
  return s;
}
let save = restore();
const keep = () => store.set(KEY, save);
let lang = (() => { const u = new URLSearchParams(location.search).get('lang'); if (I18N[u]) return u; let l; try { l = localStorage.getItem('alba_monster_lang'); } catch { /* */ } return I18N[l] ? l : 'tr'; })();
let t = I18N[lang];
function setLang(l) { lang = l; t = I18N[l]; document.documentElement.lang = l; document.title = t.doc; try { localStorage.setItem('alba_monster_lang', l); } catch { /* */ } }
setLang(lang); audio.setSfx(save.sfx);

const cleared = n => !!save.stars[n];
const open = n => n === 1 || cleared(n) || cleared(n - 1) || (n > 2 && cleared(n - 2)); // один трудный уровень можно пропустить
const starSum = () => LEVELS.reduce((a, l) => a + (save.stars[l.id] || 0), 0);
const doneCount = () => LEVELS.filter(l => cleared(l.id)).length;
const current = () => LEVELS.find(l => !cleared(l.id)) || null;
const heroOpen = id => open(HEROES[id].level);
const friendOpen = i => i < LEVELS.length ? cleared(i + 1) : starSum() >= STAR_GATES[i - LEVELS.length];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const heroImg = (id, c = '') => `<img class="${c}" src="art/heroes/${id}.webp" alt="" draggable="false">`;
const friendImg = (f, c = '') => `<img class="${c}" src="art/friends/${f.art}.webp" alt="" loading="lazy" draggable="false">`;
const stars3 = n => `<span class="stars" aria-label="${n}/3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const I = { // иконки интерфейса
  back: '<path d="M15 5l-7 7 7 7"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>', pause: '<path d="M9 5v14M15 5v14"/>', undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h9a6 6 0 010 12h-3"/>', bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 15a6.5 6.5 0 117 0c-.6.5-.9 1.2-.9 2h-5.2c0-.8-.3-1.5-.9-2z"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', book: '<path d="M4 5a2 2 0 012-2h13v15H6a2 2 0 00-2 2z"/><path d="M4 20a2 2 0 002 2h13v-4"/>', home: '<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5"/>', sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M19 5l-1.800 1.800M6.800 17.200L5 19"/>', again: '<path d="M4 12a8 8 0 108-8c-2.500 0-4.700 1.100-6.200 2.900L4 9"/><path d="M4 4v5h5"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 018 0v3"/>', gem: '<path d="M12 3l7 7-7 11L5 10z"/><path d="M5 10h14"/>', cap: '<path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v5c3 2.500 9 2.500 12 0v-5"/>', up: '<path d="M6 15l6-6 6 6"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const wallet = () => `<span class="chip star">${starSum()}</span><span class="chip gem">${save.wallet}</span>`;

// ---------- экраны ----------
let view = '', world = 0;
function sky(w, v) { document.body.dataset.world = w; document.body.dataset.view = v; }
function show(v, arg) {
  view = v; closeSheet(); toast(); if (v !== 'game') { scene?.stop(); G = null; }
  ui.scrollTop = 0; ({ home, map, dex, base })[v]?.(arg);
}
const top = (title, sub = '') => `<header class="bar"><button class="round" data-go="home" aria-label="${t.toHome}">${ic('back')}</button><div class="ttl"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="chips">${wallet()}</div></header>`;

function home() {
  const c = current(), n = c ? c.id : 40, w = Math.ceil(n / PER) - 1; sky(w, 'home');
  const crew = HERO_ORDER.filter(heroOpen).slice(-7), pics = crew.length >= 5 ? crew : ['frosty', 'volt', 'flamo', 'buddy', 'puff'];
  const daily = save.daily === today();
  ui.className = 'home'; ui.innerHTML = `
  <header class="bar"><a class="txt" href="/games/index.html">${ic('back')}${t.games}</a><div class="chips">${wallet()}<button class="round" data-act="settings" aria-label="${t.settings}">${ic('gear')}</button></div></header>
  <section class="hero"><p class="brand">ALBA SPACE</p><h1><span>Monster</span><span>Puzzle</span></h1><p class="tag">${t.tagline}</p></section>
  <div class="crew" aria-hidden="true"><img class="lara" src="art/lara.webp" alt="">${pics.map((id, i) => `<div class="c c${i}" style="--i:${i}">${heroImg(id)}</div>`).join('')}</div>
  <section class="acts">
    <button class="big" data-act="play"><b>${doneCount() ? t.cont : t.play}</b><small>${c ? `${t.level} ${n} · ${c.title[lang]}` : t.allDone}</small></button>
    <nav><button data-go="map">${ic('map')}<span>${t.map}</span></button><button data-act="daily" class="${daily ? 'ok' : 'new'}">${ic('sun')}<span>${t.daily}</span></button><button data-go="dex">${ic('book')}<span>${t.dex}</span></button><button data-go="base">${ic('home')}<span>${t.base}</span></button></nav>
  </section>`;
}
function map(focus) {
  sky(0, 'map'); const c = current();
  ui.className = 'map'; ui.innerHTML = top(t.map, `${doneCount()} / ${LEVELS.length}`) + `<div class="worlds">` + [0, 1, 2, 3, 4].map(w => {
    const ls = LEVELS.slice(w * PER, w * PER + PER), got = ls.filter(l => cleared(l.id)).length, on = open(ls[0].id);
    const news = HERO_ORDER.filter(id => HEROES[id].world === w + 1);
    return `<section class="w w${w} ${on ? '' : 'off'}" id="w${w}"><i class="pl" aria-hidden="true"></i>
      <div class="wh"><p>${t.world} ${w + 1}</p><h2>${t.worlds[w][0]}</h2><p>${t.worlds[w][1]}</p><div class="crewline">${news.map(id => heroImg(id, heroOpen(id) ? '' : 'dark')).join('')}</div>
      ${got === PER ? `<button class="small" data-act="cert" data-w="${w}">${ic('cap')}${t.cert}</button>` : ''}</div>
      <ol>${ls.map(l => { const o = open(l.id), s = save.stars[l.id] || 0; return `<li><button class="node ${s ? 'done' : ''} ${o ? '' : 'lock'} ${c?.id === l.id ? 'now' : ''}" data-act="level" data-n="${l.id}" aria-label="${t.level} ${l.id}. ${l.title[lang]}"><b>${o ? l.id : ic('lock')}</b>${stars3(s)}</button></li>`; }).join('')}</ol></section>`;
  }).join('') + `</div>`;
  const w = focus ?? (c ? Math.ceil(c.id / PER) - 1 : 4); if (w) $('#w' + w).scrollIntoView({ block: 'start' });
}
function dex() {
  sky(3, 'dex'); const hs = HERO_ORDER.filter(heroOpen).length, fs = FRIENDS.filter((_, i) => friendOpen(i)).length;
  const cardH = id => { const o = heroOpen(id), h = HEROES[id]; return `<button class="card ${o ? '' : 'off'}" style="--c:${h.color}" ${o ? `data-act="hero" data-id="${id}"` : 'disabled'}>${heroImg(id)}<b>${o ? h.name[lang] : '?'}</b><small>${o ? h.power[lang] : t.lockLevel(h.level - 1)}</small>${o && !save.seen[id] ? `<em>${t.isNew}</em>` : ''}</button>`; };
  const cardF = (f, i) => { const o = friendOpen(i); return `<button class="card fr ${o ? '' : 'off'}" ${o ? `data-act="friend" data-i="${i}"` : 'disabled'}>${friendImg(f)}<b>${o ? f.name[lang] : '?'}</b>${o ? '' : `<small>${i < LEVELS.length ? t.lockLevel(i + 1) : t.lockStars(STAR_GATES[i - LEVELS.length])}</small>`}${o && !save.seen[f.art] ? `<em>${t.isNew}</em>` : ''}</button>`; };
  ui.className = 'dex'; ui.innerHTML = top(t.dex, t.dexSub(hs + fs, TOTAL)) + `<h2>${t.heroes}</h2><div class="cards heroes">${HERO_ORDER.map(cardH).join('')}</div><h2>${t.friends}</h2><div class="cards">${FRIENDS.map(cardF).join('')}</div>`;
}
function base() {
  sky(1, 'base'); const mine = FRIENDS.filter((_, i) => friendOpen(i)), pick = mine.map((f, i) => [Math.sin(i * 78.2 + dayNo()) % 1, f]).sort((a, b) => a[0] - b[0]).slice(0, innerWidth < 700 ? 7 : 12).map(q => q[1]);
  const order = Object.keys(ITEMS), nextId = order.find(id => !save.built.includes(id));
  ui.className = 'base'; ui.innerHTML = top(t.base) + `<p class="sub">${t.baseSub}</p>
  <div class="site"><i class="hill a"></i><i class="hill b"></i>${order.map(id => `<div class="it it-${id} ${save.built.includes(id) ? 'on' : ''}">${ITEMS[id].svg}</div>`).join('')}
  <div class="folk">${pick.map((f, i) => `<button data-act="poke" data-i="${FRIENDS.indexOf(f)}" style="--x:${((i + 0.5) / pick.length * 92 + 2).toFixed(1)}%;--y:${(i * 37 % 26)}px;--d:${(i * 0.37 % 2).toFixed(2)}s" aria-label="${f.name[lang]}">${friendImg(f)}</button>`).join('')}</div>${mine.length ? '' : `<p class="empty">${t.baseEmpty}</p>`}</div>
  <div class="shop">${order.map(id => { const b = save.built.includes(id), c = ITEMS[id].cost; return `<div class="lot ${b ? 'ok' : ''}"><div class="pic">${ITEMS[id].svg}</div><b>${t.items[id]}</b>${b ? `<span class="done">${t.built}</span>` : `<button class="small ${id === nextId ? 'hot' : ''}" data-act="build" data-id="${id}" ${save.wallet < c ? 'disabled' : ''}><span class="chip gem">${c}</span>${t.build}</button>`}</div>`; }).join('')}</div>`;
}

// ---------- окна ----------
let onClose = null;
function openSheet(html, cls = '', cb = null) { sheet.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`; sheet.hidden = false; onClose = cb; (sheet.querySelector('.primary') || sheet.querySelector('button'))?.focus({ preventScroll: true }); }
function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; const f = onClose; onClose = null; f?.(); }
let toastT = 0;
function toast(html = '', ms = 2600, cls = '') { clearTimeout(toastT); toastEl.className = html ? 'on ' + cls : ''; if (html) { toastEl.innerHTML = html; if (ms) toastT = setTimeout(() => toast(), ms); } }
function heroSheet(id) { const h = HEROES[id]; save.seen[id] = 1; keep(); openSheet(`<div class="port" style="--c:${h.color}">${heroImg(id)}</div><p class="over">${h.title[lang]}</p><h2>${h.name[lang]}</h2><p class="pw"><b>${t.power}: ${h.power[lang]}</b>${h.how[lang]}</p><div class="say alb"><img src="art/albamen-face.webp" alt=""><p><b>${t.fact}</b>${h.fact[lang]}</p></div><button class="primary" data-act="close">${t.close}</button>`, 'info', () => view === 'dex' && dexKeep()); }
function friendSheet(i) { const f = FRIENDS[i]; save.seen[f.art] = 1; keep(); openSheet(`<div class="port fr">${friendImg(f)}</div><h2>${f.name[lang]}</h2><p class="lead">${f.line[lang]}</p><button class="primary" data-act="close">${t.close}</button>`, 'info', () => view === 'dex' && dexKeep()); }
const dexKeep = () => { const y = ui.scrollTop; dex(); ui.scrollTop = y; };
function settings() {
  const row = (k, l) => `<label class="row"><span>${l}</span><input type="checkbox" data-set="${k}" ${save[k] ? 'checked' : ''}></label>`;
  openSheet(`<h2>${t.settings}</h2><label class="row"><span>${t.lang}</span><select data-set="lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${k === lang ? 'selected' : ''}>${v}</option>`).join('')}</select></label>${row('sfx', t.sound)}${row('music', t.music)}${row('guides', t.guides)}${row('pad', t.pad)}<p class="note">${t.saveNote}</p><p class="note keys">${t.keys}</p><button class="primary" data-act="close">${t.close}</button><button class="link" data-act="reset">${t.reset}</button>`, 'set', () => { if (view === 'game') { hud(); marks(); } else show(view); });
}
function certSheet(w) { openSheet(`<h2>${t.cert}</h2><p class="lead">${t.certAsk}</p><input id="who" maxlength="28" value="${save.name.replace(/[<>"&]/g, '')}" placeholder="${t.certName}" autocomplete="off"><canvas id="dip" width="1600" height="1131"></canvas><button class="primary" data-act="certget" data-w="${w}">${t.certGet}</button><button class="link" data-act="close">${t.close}</button>`, 'cert'); const draw = () => drawDiploma($('#dip'), { t, w, name: save.name, heroes: HERO_ORDER.filter(id => HEROES[id].world === w + 1), lang }); draw(); $('#who').oninput = e => { save.name = e.target.value; keep(); draw(); }; }

// ---------- игра ----------
let scene = null, G = null, worker = null, hintId = 0;
let tries = 0;
async function getScene() {
  if (scene) return scene;
  const { createScene } = await import('./scene.js' + (tries++ ? `?${tries}` : '')); // неудачную загрузку браузер запоминает, поэтому повтор идёт по новому адресу
  scene = createScene(stage); bindCanvas(scene.canvas); return scene;
}
const dailyLevel = () => { const n = dayNo() % DAILY.length, d = DAILY[n]; return { ...d, id: 0, daily: true, world: n % 5, title: { [lang]: t.daily } }; };
// Уровни 1 и 2 открыты всем; с третьего и для миссии дня решает сайт (вход или доступ).
const FREE = 2;
async function allowed(level) {
  if (!window.AlbaAccess || (!level.daily && level.id <= FREE)) return true;
  const wait = setTimeout(() => toast(t.loading, 0), 350);
  await AlbaAccess.state().finally(() => { clearTimeout(wait); toast(); });
  return AlbaAccess.require('game-monster-puzzle', { name: 'Monster Puzzle 3D', lang });
}
let going = false, retry = null;
const has3D = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
async function start(level, quiet) {
  if (going) return; going = true;
  const ok = await allowed(level).catch(() => false); going = false;
  if (!ok) { if (G?.over) show('map'); return; }
  closeSheet(); view = 'game'; const w = level.daily ? level.world : Math.ceil(level.id / PER) - 1; sky(w, 'game'); ui.className = 'game'; ui.innerHTML = `<div class="boot"><p>${t.loading}</p></div>`;
  let sc; try { sc = await getScene(); } catch (e) { console.error(e); retry = level; // нет 3D или просто оборвалась загрузка — это разные советы
    ui.innerHTML = `<div class="boot"><p>${has3D() ? t.noNet : t.noGL}</p>${has3D() ? `<button class="small" data-act="retry">${t.again2}</button>` : ''}<button class="link" data-go="home">${t.toHome}</button></div>`; return; }
  if (view !== 'game') return;
  const { L, s } = parse(level);
  G = { level, w, L, s, start: s, past: [], i: 0, busy: 0, queue: [], aim: null, over: false, hint: null };
  hud(); sc.start(); sc.load(level, L, s, w); sc.select(0); measure(); marks();
  if (!quiet) intro();
}
function intro() {
  const l = G.level, nid = l.hero, h = nid && HEROES[nid];
  if (l.daily) { toast(`<b>${t.daily}</b> ${t.dailySub}`, 3200); return; }
  const crew = G.L.ids;
  if (h && !save.met[nid]) openSheet(`<p class="over">${t.newHero}</p><div class="port" style="--c:${h.color}">${heroImg(nid)}</div><h2>${h.name[lang]}</h2><p class="pw"><b>${t.power}: ${h.power[lang]}</b>${h.how[lang]}</p><div class="say"><img src="art/lara-face.webp" alt=""><p><b>${t.lara}</b>${l.say[lang]}</p></div><button class="primary" data-act="close">${t.go}</button>`, 'info meet', () => { save.met[nid] = 1; keep(); });
  else openSheet(`<p class="over">${t.level} ${l.id}</p><h2>${l.title[lang]}</h2><div class="team">${crew.map(id => heroImg(id)).join('')}</div><div class="say"><img src="art/lara-face.webp" alt=""><p><b>${t.lara}</b>${l.say[lang]}</p></div><button class="primary" data-act="close">${t.go}</button>`, 'info');
}
function hud() {
  if (!G) return; const { L, s, i, level } = G, id = L.ids[i], h = HEROES[id], left = [...L.crystals.keys()].map(k => s.cm >> k & 1);
  const can = usable(i), empty = id === 'bot' && s.n[i] < 1;
  ui.innerHTML = `
  <header class="gtop"><button class="round" data-act="pause" aria-label="${t.pause}">${ic('pause')}</button>
    <div class="lv"><b>${level.daily ? t.daily : `${level.id}. ${level.title[lang]}`}</b><span class="cr">${left.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</span></div>
    <div class="mv ${s.mv > level.par ? 'late' : ''}" aria-label="${t.moves} ${s.mv}, ${t.target} ${level.par}"><b>${s.mv}</b><small><i></i>${level.par}</small></div></header>
  ${save.pad ? `<div class="pad">${['UP', 'LEFT', 'DOWN', 'RIGHT'].map(d => `<button class="${d}" data-step="${d}" aria-label="${d}">${ic('up')}</button>`).join('')}</div>` : ''}
  <footer class="dock"><div class="tools"><button class="round" data-act="undo" ${G.past.length ? '' : 'disabled'} aria-label="${t.undo}">${ic('undo')}</button><button class="round" data-act="hint" aria-label="${t.hint}">${ic('bulb')}</button></div>
    <div class="team">${L.ids.map((q, k) => `<button class="${k === i ? 'on' : ''}" style="--c:${HEROES[q].color}" data-act="sel" data-i="${k}" aria-label="${HEROES[q].name[lang]}">${heroImg(q)}</button>`).join('')}</div>
    <button class="pow ${can ? 'can' : ''} ${G.aim ? 'aim' : ''}" style="--c:${h.color}" data-act="power" ${empty ? 'disabled' : ''}><b>${G.aim ? '×' : ''}${h.power[lang]}</b>${id === 'bot' ? `<small>${t.charges}: ${s.n[i]}</small>` : ''}</button></footer>`;
}
function measure() { if (scene && innerHeight <= 480 && innerWidth > innerHeight) return scene.setInsets({ top: 10, bottom: 10, left: 176, right: 150 }); const a = $('.gtop'), b = $('.dock'); if (a && b && scene) scene.setInsets({ top: a.offsetHeight + 6, bottom: b.offsetHeight + 8, left: save.pad && innerWidth > innerHeight ? 170 : 0, right: 0 }); }
const aims = i => [0, 1, 2, 3].filter(d => power(G.L, G.s, i, d));
const usable = i => AIMED[G.L.ids[i]] ? aims(i).length > 0 : !!power(G.L, G.s, i);
const side = (p, d) => p + [1, -1, G.L.w, -G.L.w][d];
function targets(i, d) { const ev = []; if (!power(G.L, G.s, i, d, ev)) return []; const id = G.L.ids[i]; if (id === 'bot') return [side(G.s.m[i], d)]; return ev.map(e => e.e === 'swap' ? e.b : e.e === 'beam' || e.e === 'grab' || e.e === 'dive' ? e.to : e.e === 'crate' || e.e === 'fill' ? e.from : e.at).filter(p => p != null); }
function marks() {
  if (!G || G.over) return; const list = [], c = HEROES[G.L.ids[G.i]].color;
  if (G.hint) { list.push({ p: G.hint.p, kind: 'hint' }); }
  if (G.aim) for (const d of G.aim) list.push(...targets(G.i, d).map(p => ({ p, kind: 'power', color: '#fff3a8' })));
  else if (save.guides) {
    for (let d = 0; d < 4; d++) { const ev = [], n = move(G.L, G.s, G.i, d, ev); if (n) list.push({ p: side(G.s.m[G.i], d), kind: 'step' }); }
    if (AIMED[G.L.ids[G.i]] ? G.L.ids[G.i] === 'orion' : true) { const ds = AIMED[G.L.ids[G.i]] ? aims(G.i) : [undefined]; const seen = new Set(); for (const d of ds) for (const p of targets(G.i, d)) if (!seen.has(p)) { seen.add(p); list.push({ p, kind: 'power', color: c }); } }
  }
  scene.setMarks(list);
}
const vibrate = ms => { try { navigator.vibrate?.(ms); } catch { /* */ } };
function commit(act) { // act: [герой, 'm'|'p', направление]
  const ev = [], had = doorSig(), n = apply(G.L, G.s, act, ev); if (!n) return 0;
  G.past.push(G.s); G.s = n; G.aim = null; G.hint = null; toast();
  const ms = scene.play(ev, n), kinds = new Set(ev.map(e => e.e)); if (act[1] === 'p') { scene.cheer(act[0]); vibrate(12); }
  for (const k of kinds) if (k !== 'beam' && !(k === 'walk' && kinds.size > 1)) audio.play(k);
  if (kinds.has('crystal') && n.cm === G.L.full && !n.done) { setTimeout(() => audio.play('portal'), 260); toast(t.portal, 1600, 'good'); }
  else if (doorSig() !== had && act[1] === 'm') audio.play('select');
  hud(); marks(); if (n.done) finish(); return ms;
}
const doorSig = () => 'GDQJ'.split('').map(c => +doorOpen(G.L, G.s, c.charCodeAt(0))).join('');
function run(acts) { if (!G || G.over) return; G.queue = acts; if (!G.busy) pump(); }
function pump() { if (!G || G.over || !G.queue.length) { if (G) G.busy = 0; return; } const g = G, ms = commit(g.queue.shift()); if (!ms) { g.queue = []; g.busy = 0; return; } g.busy = 1; setTimeout(() => { g.busy = 0; if (G === g) pump(); }, Math.max(110, ms - 30)); }
function nope(msg) { audio.play('bump'); scene.shake(G.i); if (msg) toast(msg, 1800); }
const D = { RIGHT: 0, LEFT: 1, DOWN: 2, UP: 3 };
function stepDir(d) { if (!G || G.over || !sheet.hidden) return; if (G.aim) { if (G.aim.includes(d)) run([[G.i, 'p', d]]); else { G.aim = null; hud(); marks(); } return; } if (G.busy) { G.queue = [[G.i, 'm', d]]; return; } if (move(G.L, G.s, G.i, d)) run([[G.i, 'm', d]]); else nope(); }
function usePower() {
  if (!G || G.over || G.busy || !sheet.hidden) return; const id = G.L.ids[G.i];
  if (G.aim) { G.aim = null; toast(); hud(); marks(); return; }
  if (!AIMED[id]) return usable(G.i) ? run([[G.i, 'p']]) : nope(t.noTarget);
  if (id === 'bot' && G.s.n[G.i] < 1) return nope(t.noCharge);
  const ds = aims(G.i); if (!ds.length) return nope(t.noTarget);
  if (ds.length === 1) return run([[G.i, 'p', ds[0]]]);
  G.aim = ds; audio.play('select'); toast(id === 'bot' ? t.aimBot : t.aim, 0); hud(); marks();
}
function select(i) { if (!G || G.over || i === G.i || i >= G.L.ids.length) return; G.i = i; G.aim = null; G.queue = []; if (!G.hint) toast(); audio.play('select'); scene.select(i); scene.cheer(i, 0); hud(); marks(); }
function undo(n = 1) { if (!G || G.over || !G.past.length) return; G.queue = []; while (n-- > 0 && G.past.length) G.s = G.past.pop(); G.aim = null; G.hint = null; toast(); audio.play('click'); scene.sync(G.s); hud(); marks(); }
function path(goal) { // путь активного героя к клетке, не трогая ящики
  const { L, i } = G, q = [[G.s, []]], seen = new Set([G.s.m[i]]), k0 = G.s.k.join();
  for (const [s, a] of q) for (let d = 0; d < 4; d++) { const n = move(L, s, i, d); if (!n || n.k.join() !== k0 || seen.has(n.m[i])) continue; const b = [...a, [i, 'm', d]]; if (n.m[i] === goal) return b; if (n.done) continue; seen.add(n.m[i]); q.push([n, b]); }
  return null;
}
function tap(x, y) {
  if (!G || G.over || !sheet.hidden) return; const { p, hero } = scene.pick(x, y);
  if (G.aim) { const d = G.aim.find(q => targets(G.i, q).includes(p)) ?? (hero >= 0 ? G.aim.find(q => targets(G.i, q).includes(G.s.m[hero])) : undefined); if (d != null) return run([[G.i, 'p', d]]); G.aim = null; toast(); hud(); marks(); return; }
  if (p >= 0 && G.busy) return;
  const at = p >= 0 ? G.s.m.indexOf(p) : -1, who = at >= 0 ? at : hero;
  if (who >= 0 && who !== G.i) return select(who);
  if (p < 0 || p === G.s.m[G.i]) { if (who === G.i && usable(G.i) && !AIMED[G.L.ids[G.i]]) usePower(); return; }
  for (let d = 0; d < 4; d++) if (side(G.s.m[G.i], d) === p && G.s.k.includes(p) && move(G.L, G.s, G.i, d)) return run([[G.i, 'm', d]]); // Бумбо толкает
  const a = path(p); if (a) return run(a);
  if (!AIMED[G.L.ids[G.i]] && targets(G.i).includes(p)) return run([[G.i, 'p']]);
  nope();
}
function bindCanvas(c) {
  let q = null; c.addEventListener('pointerdown', e => { q = { x: e.clientX, y: e.clientY, id: e.pointerId }; audio.unlock(); });
  c.addEventListener('pointerup', e => { if (!q || q.id !== e.pointerId) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q = null; if (Math.hypot(dx, dy) > 26) stepDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : (dy > 0 ? 2 : 3)); else tap(e.clientX, e.clientY); });
  c.addEventListener('pointercancel', () => { q = null; });
}
// ---------- подсказка ----------
const alb = h => `<img src="art/albamen-face.webp" alt=""><span>${h}</span>`;
function askHint() {
  if (!G || G.over || G.busy) return; audio.play('click'); toast(alb(t.hThink), 0, 'alb');
  if (!worker) { worker = new Worker(new URL('./hint-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => gotHint(e.data); worker.onerror = () => toast(alb(t.hNone), 4000, 'alb'); }
  worker.postMessage({ id: ++hintId, L: G.L, s: G.s, history: G.past, sol: G.level.sol, start: G.start });
}
function gotHint(r) {
  if (!G || G.over || r.id !== hintId) return;
  if (r.dead) { G.back = G.past.length - r.back; toast(`${alb(t.hDead)}<button class="small" data-act="goback">${t.hBack}</button>`, 0, 'alb'); return; }
  if (!r.path?.length) return toast(alb(t.hNone), 5000, 'alb');
  const a = r.path[0], i = a[0], name = HEROES[G.L.ids[i]].name[lang]; let s = G.s, txt, p;
  if (a[1] === 'm') { for (const b of r.path) { if (b[0] !== i || b[1] !== 'm') break; const cr = s.cm, k = s.k.join(), n = apply(G.L, s, b); if (n.k.join() !== k && s !== G.s) break; s = n; if (n.cm !== cr || n.k.join() !== k) break; } p = s.m[i]; txt = t.hWalk(name); }
  else { G.i = i; p = targets(i, a[2])[0] ?? G.s.m[i]; txt = (a[2] != null ? t.hAim : t.hPower)(name); }
  G.aim = null; G.i = i; G.hint = { p }; scene.select(i); hud(); if (a[1] === 'p') $('.pow')?.classList.add('pulse'); marks(); toast(alb(txt), 0, 'alb');
}
// ---------- победа ----------
function finish() {
  G.over = true; const g = G, l = g.level, mv = g.s.mv, st = mv <= l.par ? 3 : mv <= Math.ceil(l.par * 1.5) ? 2 : 1; scene.setMarks([]);
  const first = l.daily ? save.daily !== today() : !cleared(l.id), before = starSum(); let gems = 0;
  if (l.daily) { if (first) { const y = new Date(Date.now() - 864e5), ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; save.streak = save.daily === ys ? save.streak + 1 : 1; save.daily = today(); gems = 25; } }
  else { gems = Math.max(0, st - (save.stars[l.id] || 0)) * 3 + (first ? 4 : 0); save.stars[l.id] = Math.max(save.stars[l.id] || 0, st); save.best[l.id] = Math.min(save.best[l.id] || 1e9, mv); }
  save.wallet += gems; keep();
  setTimeout(() => { if (G !== g) return; audio.play('win'); vibrate([20, 60, 30]); g.L.ids.forEach((_, i) => scene.cheer(i, 4)); const e = g.L.ids.length && g.s.m.find(p => String.fromCharCode(g.s.g[p]) === 'E'); if (e) for (const c of [0x7fe6ff, 0xffe14d, 0xff8fc0]) scene.burst(e, c, 16, 0.6); }, 260);
  setTimeout(() => { if (G !== g) return;
    const gate = STAR_GATES.findIndex(n => before < n && starSum() >= n), fr = l.daily ? null : first ? FRIENDS[l.id - 1] : gate >= 0 ? FRIENDS[LEVELS.length + gate] : null, last = !l.daily && l.id % PER === 0;
    openSheet(`<h2>${t.win[3 - st] || t.win[2]}</h2><div class="won">${[1, 2, 3].map(i => `<i class="${i <= st ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</div>
      <p class="lead">${t.moves}: ${mv}. ${st === 3 ? t.perfect : t.better(l.par)}</p>
      ${fr ? `<div class="gift">${friendImg(fr)}<p><small>${t.saved}</small><b>${fr.name[lang]}</b>${fr.line[lang]}</p></div>` : ''}${l.daily ? `<p class="lead">${t.streak(save.streak)}. ${t.dailyDone}</p>` : ''}
      ${gems ? `<p class="earn"><span class="chip gem">${t.reward(gems)}</span></p>` : ''}
      ${last ? `<button class="small" data-act="cert" data-w="${g.w}">${ic('cap')}${t.cert}</button>` : ''}
      ${!l.daily && LEVELS[l.id] ? `<button class="primary" data-act="next">${t.next}</button>` : `<button class="primary" data-go="${l.daily ? 'home' : 'map'}">${l.daily ? t.toHome : t.toMap}</button>`}
      <div class="two"><button class="link" data-act="restart">${ic('again')}${t.again}</button><button class="link" data-go="map">${ic('map')}${t.map}</button></div>`, 'win'); if (fr) save.seen[fr.art] = 0;
    for (let i = 0; i < st; i++) setTimeout(() => audio.play('star'), 250 + i * 260);
  }, 1500);
}
function pause() { if (!G || G.over) return; openSheet(`<h2>${t.pause}</h2><p class="lead">${t.moves}: ${G.s.mv} · ${t.target}: ${G.level.par}</p><button class="primary" data-act="close">${t.resume}</button><button class="alt" data-act="restart">${ic('again')}${t.restart}</button><button class="alt" data-act="settings">${ic('gear')}${t.settings}</button><button class="alt" data-go="${G.level.daily ? 'home' : 'map'}">${ic('map')}${G.level.daily ? t.toHome : t.toMap}</button>`, 'set'); }

// ---------- события ----------
const ACT = {
  play: () => { const c = current(); c ? start(c) : show('map'); }, daily: () => save.daily === today() ? toast(`${t.dailyDone} ${save.streak > 1 ? t.streak(save.streak) : ''}`, 3500) || start(dailyLevel(), true) : start(dailyLevel()),
  level: b => { const n = +b.dataset.n; open(n) ? start(LEVELS[n - 1]) : toast(t.soon, 2000); }, settings, retry: () => start(retry), close: closeSheet, pause, undo: () => undo(), hint: askHint, power: usePower, sel: b => select(+b.dataset.i),
  goback: () => undo(G.back), restart: () => { const l = G.level; onClose = null; start(l, true); }, next: () => { const n = G.level.id; onClose = null; start(LEVELS[n]); },
  hero: b => heroSheet(b.dataset.id), friend: b => friendSheet(+b.dataset.i), cert: b => { onClose = null; certSheet(+b.dataset.w); },
  certget: () => { const a = document.createElement('a'); a.download = 'monster-puzzle-diploma.png'; a.href = $('#dip').toDataURL('image/png'); a.click(); },
  build: b => { const id = b.dataset.id, c = ITEMS[id].cost; if (save.wallet < c || save.built.includes(id)) return; save.wallet -= c; save.built.push(id); keep(); audio.play('buy'); const y = ui.scrollTop; base(); ui.scrollTop = 0; $('.it-' + id)?.classList.add('pop'); if (y > 300) ui.scrollTo({ top: 0, behavior: 'smooth' }); },
  poke: b => { const f = FRIENDS[+b.dataset.i]; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); audio.play('select'); toast(`<b>${f.name[lang]}</b> ${f.line[lang]}`, 3000); },
  reset: () => openSheet(`<h2>${t.reset}</h2><p class="lead">${t.resetAsk}</p><button class="primary" data-act="close">${t.no}</button><button class="alt" data-act="wipe">${t.yes}</button>`, 'set'), wipe: () => { save = { ...blank(), sfx: save.sfx, music: save.music }; keep(); onClose = null; show('home'); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-go]'); if (!b) { if (e.target === sheet && sheet.firstChild?.classList.contains('info')) closeSheet(); return; }
  audio.unlock(); const quiet = ['power', 'sel', 'undo', 'hint', 'build', 'poke'];
  if (b.dataset.step) return stepDir(D[b.dataset.step]);
  if (b.dataset.go) { audio.play('click'); onClose = null; return show(b.dataset.go, b.dataset.go === 'map' && G ? G.w : undefined); }
  if (ACT[b.dataset.act]) { if (!quiet.includes(b.dataset.act)) audio.play('click'); ACT[b.dataset.act](b); }
});
document.addEventListener('change', e => { const k = e.target.dataset?.set; if (!k) return; if (k === 'lang') { setLang(e.target.value); const f = onClose; onClose = null; settings(); onClose = f; } else { save[k] = e.target.checked; keep(); if (k === 'sfx') audio.setSfx(save.sfx); if (k === 'music') audio.setMusic(save.music); if (k === 'pad' && G) { hud(); measure(); } } });
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select') || e.metaKey && e.key !== 'z') return;
  if (e.key === 'Escape') { if (!sheet.hidden) { if (!sheet.querySelector('.win')) closeSheet(); } else if (G?.aim) { G.aim = null; toast(); hud(); marks(); } else pause(); return; }
  if (!G || !sheet.hidden) return; const k = e.key.toLowerCase(), c = e.code;
  const d = { ArrowRight: 0, KeyD: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowUp: 3, KeyW: 3 }[c];
  if (d != null) { e.preventDefault(); stepDir(d); } else if (c === 'Space' || k === 'enter') { e.preventDefault(); if (!e.repeat) usePower(); } else if (c === 'KeyZ') { e.preventDefault(); undo(); } else if (c === 'KeyH') askHint(); else if (c === 'KeyR') start(G.level, true); else if (k >= '1' && k <= '5') select(+k - 1); else if (c === 'Tab') { e.preventDefault(); select((G.i + 1) % G.L.ids.length); }
});
addEventListener('resize', () => measure());
document.addEventListener('visibilitychange', () => { if (document.hidden) { scene?.stop(); keep(); } else if (view === 'game') scene?.start(); });
if (save.music) addEventListener('pointerdown', () => audio.setMusic(true), { once: true });

const q = new URLSearchParams(location.search), direct = +q.get('level'); // ?level=12 — для проверки уровней
show('home'); if (direct && LEVELS[direct - 1]) start(LEVELS[direct - 1]);
window.AlbaAccess?.state(); // узнаём заранее, чтобы третий уровень открылся без ожидания
if (['127.0.0.1', 'localhost'].includes(location.hostname)) window.__mp = { get G() { return G; }, get scene() { return scene; }, start: n => start(LEVELS[n - 1], true), commit: a => commit(a), show, save: () => save };
