// ============================================================================
//  Monster Puzzle — правила игры. Без графики: этот же файл использует
//  проверка уровней (tools/check-levels.mjs) и подсказчик (hint-worker.js).
//
//  Клетки поля:
//   #  скала                 .  пол                  E  портал
//   ~  вода        -> f      I  ледяной куб -> .     S  скользкий лёд
//   B  чаша огня   -> b      G  огненные ворота (открыты, когда горят все чаши)
//   T  катушка     -> t      D  синяя дверь (открыта, когда заряжена T)
//   U  катушка     -> u      Q  лиловая дверь (заряжена U или нажаты все плиты)
//   P  нажимная плита        V  пропасть со спорами -> v
//   H  яма         -> h      R  треснувшая скала -> .
//   L  рубиновая линза -> l  J  рубиновая дверь (открыта, когда горят все линзы)
//   @  водоворот             N  тёмное облако -> .
//   O  невидимый мост -> o (исчезает по таймеру)
// ============================================================================
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // RIGHT, LEFT, DOWN, UP
export const REVEAL = 8;                 // сколько ходов виден мост Эхо
export const AIMED = { bot: 1, orion: 1 }; // силы, которым нужно направление

const code = s => s.charCodeAt(0);
const set = s => { const a = new Uint8Array(128); for (const ch of s) a[code(ch)] = 1; return a; };
const WALK = set('.fvhPESo');            // может стоять любой
const SWIM = set('~@');                  // + Аксо
const FLY = set('~@HVO');                // + Люми
const CRATE = set('.fvhPSo');            // может стоять ящик
const SOLID = set('#IBbTtUuRLlN');       // не пропускает луч, щупальце и взгляд
const DYNAMIC = set('~IBTUVHRLNO');
const C = {}; for (const ch of '#.~fIBbGTtDUuQPVvHhRLlJ@NOoSE') C[ch] = code(ch);

export function parse(level) {
  const h = level.map.length, w = level.map[0].length;
  const g = new Uint8Array(w * h), crystals = [], crates = [];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    let ch = level.map[z][x];
    const p = z * w + x;
    if (ch === '*') { crystals.push(p); ch = '.'; }
    else if (ch === 'k') { crates.push(p); ch = '.'; }
    g[p] = code(ch);
  }
  for (const [x, z] of level.crystals || []) crystals.push(z * w + x);
  for (const [x, z] of level.crates || []) crates.push(z * w + x);
  const ids = level.heroes.map(q => q[0]);
  const dyn = []; for (let p = 0; p < g.length; p++) if (DYNAMIC[g[p]]) dyn.push(p);
  const L = { w, h, ids, crystals, dyn, full: (1 << crystals.length) - 1, hasPlate: g.includes(C.P),
    pools: [...g.keys()].filter(p => g[p] === C['@']) };
  const s = { g, m: level.heroes.map(q => q[2] * w + q[1]), n: level.heroes.map(q => q[3] ?? (q[0] === 'bot' ? 2 : 0)),
    k: crates, cm: 0, t: 0, mv: 0, done: false };
  return { L, s };
}

export const clone = s => ({ g: s.g.slice(), m: s.m.slice(), n: s.n.slice(), k: s.k.slice(), cm: s.cm, t: s.t, mv: s.mv, done: s.done });

function step(L, p, d) { // сосед или -1 за краем
  const x = p % L.w + DIRS[d][0], z = ((p / L.w) | 0) + DIRS[d][1];
  return x < 0 || z < 0 || x >= L.w || z >= L.h ? -1 : z * L.w + x;
}
const has = (g, c) => g.indexOf(c) >= 0;

export function doorOpen(L, s, c) {
  if (c === C.G) return !has(s.g, C.B);
  if (c === C.D) return has(s.g, C.t);
  if (c === C.J) return !has(s.g, C.L);
  if (c === C.Q) {
    if (has(s.g, C.u)) return true;
    if (!L.hasPlate) return false;
    for (let p = 0; p < s.g.length; p++) if (s.g[p] === C.P) {
      if (s.k.includes(p)) continue;
      const i = s.m.indexOf(p);
      if (i < 0 || L.ids[i] === 'lumi') return false; // Люми слишком лёгкая
    }
    return true;
  }
  return false;
}
const isDoor = c => c === C.G || c === C.D || c === C.Q || c === C.J;

export function terrainOk(L, s, id, p) {
  const c = s.g[p];
  if (WALK[c]) return true;
  if (id === 'axo' && SWIM[c]) return true;
  if (id === 'lumi' && FLY[c]) return true;
  return isDoor(c) && doorOpen(L, s, c);
}
export const canStand = (L, s, id, p) => p >= 0 && !s.m.includes(p) && !s.k.includes(p) && terrainOk(L, s, id, p);

const crystalAt = (L, s, p) => { const i = L.crystals.indexOf(p); return i >= 0 && !(s.cm >> i & 1) ? i : -1; };
function crateOk(L, s, p) {
  if (p < 0 || s.m.includes(p) || s.k.includes(p) || crystalAt(L, s, p) >= 0) return false;
  const c = s.g[p];
  return CRATE[c] || (isDoor(c) && doorOpen(L, s, c));
}
const blocksRay = (L, s, p) => SOLID[s.g[p]] || (isDoor(s.g[p]) && !doorOpen(L, s, s.g[p]));

// Двигает ящик k на одну клетку; false — если некуда. Скользит по льду S.
function shove(L, s, k, d, ev, once) {
  const from = s.k[k]; let moved = false;
  for (let i = 0; i < 16; i++) {
    const q = step(L, s.k[k], d);
    if (q >= 0 && s.g[q] === C.H && !s.m.includes(q) && !s.k.includes(q)) {
      s.g[q] = C.h; s.k.splice(k, 1);
      ev?.push({ e: 'fill', k, from, to: q }); return true;
    }
    if (!crateOk(L, s, q)) break;
    s.k[k] = q; moved = true;
    if (s.g[q] === C.P) break;
    if (once && s.g[q] !== C.S) break;
  }
  if (moved) ev?.push({ e: 'crate', k, from, to: s.k[k] });
  return moved;
}
function take(L, s, p, ev, by) {
  const i = crystalAt(L, s, p);
  if (i >= 0) { s.cm |= 1 << i; ev?.push({ e: 'crystal', i, at: p, by }); }
}
function finish(L, s, ev, fresh) {
  s.mv++;
  if (!fresh && s.t > 0) s.t--;
  if (s.t === 0) for (const p of L.dyn) if (s.g[p] === C.o && !s.m.includes(p) && !s.k.includes(p)) { s.g[p] = C.O; ev?.push({ e: 'fade', at: p }); }
  if (s.cm === L.full && s.m.some(p => s.g[p] === C.E)) s.done = true;
  return s;
}

// Шаг героя i в направлении d. Возвращает новое состояние или null.
export function move(L, s0, i, d, ev) {
  if (s0.done) return null;
  const id = L.ids[i], from = s0.m[i];
  let q = step(L, from, d);
  if (q < 0 || s0.m.includes(q)) return null;
  const k = s0.k.indexOf(q);
  if (k >= 0 && id !== 'bumbo') return null;
  if (k < 0 && !terrainOk(L, s0, id, q)) return null;
  const s = clone(s0);
  if (k >= 0 && (!shove(L, s, k, d, ev, true) || !terrainOk(L, s, id, q))) return null;
  s.m[i] = q; take(L, s, q, ev, i);
  while (s.g[q] === C.S && id !== 'lumi') { // скользим
    const r = step(L, q, d);
    s.m[i] = -9; const ok = canStand(L, s, id, r); s.m[i] = q;
    if (!ok) break;
    q = r; s.m[i] = q; take(L, s, q, ev, i);
  }
  ev?.unshift({ e: 'walk', i, from, to: q, d });
  return finish(L, s, ev);
}

// Суперсила героя i. d нужно только Альба-Боту и Ориону.
export function power(L, s0, i, d, ev) {
  if (s0.done) return null;
  const id = L.ids[i], p = s0.m[i], s = clone(s0);
  let hit = false, fresh = false;
  const turn = (q, to, e) => { s.g[q] = C[to]; ev?.push({ e, at: q }); hit = true; };
  const around = f => { for (let a = 0; a < 4; a++) { const q = step(L, p, a); if (q >= 0) f(q, s.g[q], a); } };
  switch (id) {
    case 'flamo': around((q, c) => { if (c === C.I) turn(q, '.', 'melt'); else if (c === C.B) turn(q, 'b', 'light'); }); break;
    case 'frosty': around((q, c) => { if (c === C['~']) turn(q, 'f', 'freeze'); }); break;
    case 'buddy': around((q, c) => { if (c === C.V) turn(q, 'v', 'grow'); }); break;
    case 'volt': around((q, c) => { if (c === C.T) turn(q, 't', 'zap'); else if (c === C.U) turn(q, 'u', 'zap'); }); break;
    case 'bumbo': around((q, c) => { if (c === C.R) turn(q, '.', 'smash'); }); break;
    case 'puff': around((q, c, a) => { const k = s.k.indexOf(q); if (k >= 0 && shove(L, s, k, a, ev, false)) hit = true; }); break;
    case 'ruby':
      for (let a = 0; a < 4; a++) {
        let q = p, last = p;
        for (;;) {
          q = step(L, q, a); if (q < 0) break;
          if (s.g[q] === C.L) { ev?.push({ e: 'beam', from: p, to: q }); turn(q, 'l', 'lens'); break; }
          if (blocksRay(L, s, q) || s.m.includes(q) || s.k.includes(q)) break;
          last = q;
        }
      } break;
    case 'okto':
      for (let a = 0; a < 4; a++) {
        let q = p, dist = 0;
        for (;;) {
          q = step(L, q, a); dist++;
          if (q < 0 || blocksRay(L, s, q) || s.m.includes(q)) break;
          if (crystalAt(L, s, q) >= 0) { ev?.push({ e: 'grab', from: p, to: q }); take(L, s, q, ev, i); hit = true; break; }
          const k = s.k.indexOf(q);
          if (k >= 0) { if (dist > 1) { const n0 = ev?.length; if (shove(L, s, k, a ^ 1, ev, false)) { hit = true; ev?.splice(n0, 0, { e: 'grab', from: p, to: q }); } } break; }
        }
      } break;
    case 'axo':
      if (s.g[p] === C['@']) {
        const n = L.pools.length, a = L.pools.indexOf(p);
        for (let j = 1; j < n; j++) { const q = L.pools[(a + j) % n]; if (!s.m.includes(q) && s.g[q] === C['@']) { s.m[i] = q; ev?.push({ e: 'dive', i, from: p, to: q }); take(L, s, q, ev, i); hit = true; break; } }
      } break;
    case 'lumi':
      for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) {
        const x = p % L.w + dx, z = ((p / L.w) | 0) + dz, q = z * L.w + x;
        if (x >= 0 && z >= 0 && x < L.w && z < L.h && s.g[q] === C.N) turn(q, '.', 'clear');
      } break;
    case 'echo':
      for (let dz = -2; dz < 3; dz++) for (let dx = -2; dx < 3; dx++) {
        const x = p % L.w + dx, z = ((p / L.w) | 0) + dz, q = z * L.w + x;
        if (x >= 0 && z >= 0 && x < L.w && z < L.h && (s.g[q] === C.O || s.g[q] === C.o)) { s.g[q] = C.o; ev?.push({ e: 'reveal', at: q }); hit = true; }
      }
      if (hit) { s.t = REVEAL; fresh = true; } break;
    case 'bot': {
      if (s.n[i] < 1 || d == null) return null;
      const q = step(L, p, d); if (q < 0) return null;
      if (s.g[q] === C.H && !s.m.includes(q)) { s.g[q] = C.h; ev?.push({ e: 'print', at: q, fill: true }); }
      else if (crateOk(L, s, q)) { s.k.push(q); ev?.push({ e: 'print', at: q }); }
      else return null;
      s.n[i]--; hit = true; break;
    }
    case 'orion': {
      if (d == null) return null;
      let q = p;
      for (;;) {
        q = step(L, q, d); if (q < 0 || blocksRay(L, s, q)) return null;
        const j = s.m.indexOf(q), k = s.k.indexOf(q);
        if (j < 0 && k < 0) continue;
        if (!terrainOk(L, s, 'orion', q)) return null;
        if (j >= 0) { if (!terrainOk(L, s, L.ids[j], p)) return null; s.m[j] = p; s.m[i] = q; take(L, s, p, ev, j); }
        else { const c = s.g[p]; if (!CRATE[c] && !isDoor(c)) return null; s.k[k] = p; s.m[i] = q; }
        take(L, s, q, ev, i);
        ev?.push({ e: 'swap', i, j, k, a: p, b: q }); hit = true; break;
      }
    }
  }
  if (!hit) return null;
  return finish(L, s, ev, fresh);
}

export function actions(L, s) { // все возможные ходы: [герой, 'm'|'p', направление]
  const out = [];
  for (let i = 0; i < L.ids.length; i++) {
    for (let d = 0; d < 4; d++) out.push([i, 'm', d]);
    if (AIMED[L.ids[i]]) for (let d = 0; d < 4; d++) out.push([i, 'p', d]); else out.push([i, 'p']);
  }
  return out;
}
export const apply = (L, s, a, ev) => a[1] === 'm' ? move(L, s, a[0], a[2], ev) : power(L, s, a[0], a[2], ev);

export function key(L, s) {
  let r = String.fromCharCode(s.cm + 1, s.t + 1), b = 0, n = 0;
  for (const p of s.m) r += String.fromCharCode(p + 1);
  for (const p of L.dyn) { const c = s.g[p]; b = b << 1 | (c > 96 && c < 123 || c === 46 ? 1 : 0); if (++n === 15) { r += String.fromCharCode(b + 1); b = n = 0; } }
  r += String.fromCharCode(b + 1);
  for (const q of s.n) r += String.fromCharCode(q + 1);
  if (s.k.length) for (const p of s.k.slice().sort((a, c) => a - c)) r += String.fromCharCode(p + 1);
  return r;
}

// Поиск в ширину: кратчайшее решение. limit — предел числа позиций.
// { path } — решение, { dead:true } — решения нет, { limit:true } — не успели.
export function solve(L, s0, limit = 2e5, deadline = Infinity) {
  if (s0.done) return { path: [], seen: 0 };
  const acts = actions(L, s0), q = [s0], par = [-1], via = [-1], seen = new Set([key(L, s0)]);
  for (let i = 0; i < q.length; i++) {
    const s = q[i]; q[i] = null;
    for (let a = 0; a < acts.length; a++) {
      const n = apply(L, s, acts[a]); if (!n) continue;
      if (n.done) { const path = [acts[a]]; for (let j = i; par[j] >= 0; j = par[j]) path.push(acts[via[j]]); return { path: path.reverse(), seen: seen.size }; }
      const kk = key(L, n); if (seen.has(kk)) continue;
      seen.add(kk); q.push(n); par.push(i); via.push(a);
    }
    if (seen.size > limit || ((i & 1023) === 0 && Date.now() > deadline)) return { limit: true, seen: seen.size };
  }
  return { dead: true, seen: seen.size };
}

// Быстрый поиск не самого короткого, но верного решения — для больших уровней.
export function beam(L, s0, width = 4000, depth = 90) {
  const acts = actions(L, s0), seen = new Set([key(L, s0)]);
  const lit = s => { let n = 0; for (const p of L.dyn) { const c = s.g[p]; if (c !== C.O && c !== C.o && (c > 96 && c < 123 || c === 46)) n++; } return n; };
  const bits = v => { let n = 0; while (v) { v &= v - 1; n++; } return n; };
  const exit = s0.g.indexOf(C.E), dist = (a, b) => Math.abs(a % L.w - b % L.w) + Math.abs(((a / L.w) | 0) - ((b / L.w) | 0));
  const JOB = { flamo: 'IB', frosty: '~', buddy: 'V', volt: 'TU', bumbo: 'R', lumi: 'N' }; // к чему кому идти
  const jobs = L.ids.map(id => L.dyn.filter(p => (JOB[id] || '').includes(String.fromCharCode(s0.g[p]))));
  const score = s => {
    let d = 99, j = 0;
    jobs.forEach((list, i) => { let m = 99; for (const p of list) if (s.g[p] === s0.g[p]) m = Math.min(m, dist(p, s.m[i])); if (m < 99) j += m * 0.6; }); const goals = L.crystals.filter((_, i) => !(s.cm >> i & 1)); if (!goals.length) goals.push(exit);
    for (const g of goals) for (const p of s.m) d = Math.min(d, dist(p, g));
    return bits(s.cm) * 24 + lit(s) * 5 + (doorOpen(L, s, C.Q) ? 6 : 0) - d - j + ((s.m[0] * 7 + s.m[s.m.length - 1] * 3) % 5) * 0.2;
  };
  let layer = [{ s: s0, up: null, a: null }];
  for (let d = 0; d < depth && layer.length; d++) {
    const next = [];
    for (const n of layer) for (const a of acts) {
      const s = apply(L, n.s, a); if (!s) continue;
      const node = { s, up: n, a };
      if (s.done) { const path = []; for (let q = node; q.up; q = q.up) path.push(q.a); return { path: path.reverse() }; }
      const k = key(L, s); if (seen.has(k)) continue; seen.add(k); node.v = score(s); next.push(node);
    }
    next.sort((a, b) => b.v - a.v); layer = next.slice(0, width);
  }
  return { limit: true };
}
