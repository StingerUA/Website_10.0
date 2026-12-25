/* AR Labirent — game rules without any graphics: maze generator, ball physics, worlds, autopilot.
 * Runs in the browser and in Node (scripts/labirint-core.test.mjs).
 * Units: 1 = one maze cell, x to the right, y towards the player. Tilt = sine of the board angle.
 */
export const WALL = .15;      // wall thickness
export const R = .18;         // ball radius
export const HOLE = .235;     // crater radius
export const MAX_TILT = .3;   // about 17 degrees
const UNIT = .18;             // metres in one cell, keeps real gravity playable
const ROLL = 5 / 7;           // a solid ball rolling, not sliding
const H = WALL / 2;

/* Gravity in m/s2: NASA Planetary Fact Sheet. Worlds go from the lightest to the heaviest. */
export const WORLDS = [
  {id: 'moon',    g: 1.6,  cols: 5, rows: 6,  seed: 278, holes: 0},
  {id: 'mercury', g: 3.7,  cols: 5, rows: 7,  seed: 246, holes: 5},
  {id: 'mars',    g: 3.7,  cols: 6, rows: 7,  seed: 293, holes: 4, gate: true},
  {id: 'uranus',  g: 8.7,  cols: 6, rows: 8,  seed: 11, holes: 5, ice: true},
  {id: 'venus',   g: 8.9,  cols: 6, rows: 8,  seed: 399, holes: 3, vents: 3},
  {id: 'saturn',  g: 9.0,  cols: 6, rows: 9,  seed: 70, holes: 5, portals: true},
  {id: 'neptune', g: 11.0, cols: 7, rows: 9,  seed: 105, holes: 5, winds: 3},
  {id: 'jupiter', g: 23.1, cols: 7, rows: 10, seed: 99, holes: 5, storm: true, gate: true}
];

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* Endless mode: every depth is a new random maze that slowly gets bigger and mixes the rules of all worlds. */
export function deepSpec(depth, seed) {
  const r = rng(seed * 131 + depth), d = Math.min(depth, 12);
  const mix = ['gate', 'vents', 'winds', 'portals', 'storm', 'ice'].sort(() => r() - .5).slice(0, depth < 3 ? 1 : depth < 8 ? 2 : 3);
  const s = {id: 'deep', g: 9.8, cols: 5 + Math.floor(d / 5), rows: 7 + Math.floor(d / 3.5), seed: seed * 7 + depth, holes: 3 + Math.floor(d / 2), depth};
  for (const m of mix) s[m] = m === 'vents' || m === 'winds' ? 2 : true;
  return s;
}

const N = 20;                 // grid steps per cell in path checks
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export class Maze {
  constructor(spec) {
    Object.assign(this, spec); this.spec = spec;
    const {cols, rows} = spec, rnd = this.rnd = rng(spec.seed), n = cols * rows;
    this.right = new Uint8Array(n); this.down = new Uint8Array(n);       // 1 = passage
    this.stars = []; this.holes = []; this.vents = []; this.winds = []; this.portals = null; this.gate = null; this.key = null; this.storm = null;
    this.#carve();
    if (spec.storm) this.#room();
    this.#braid(spec.storm ? .3 : .22);
    this.start = 0;
    const far = this.dist(0); this.exit = far.indexOf(Math.max(...far));
    let path = this.path(this.start, this.exit);
    this.used = new Set([this.start, this.exit]);
    if (this.storm) for (const c of this.storm.cells) this.used.add(c);
    if (spec.portals) { this.#portals(path); path = this.path(this.start, this.exit); }
    if (spec.gate) this.#gate(path);
    this.main = path;
    this.#stars();
    if (spec.vents) this.#vents(path, spec.vents);
    if (spec.winds) this.#winds(path, spec.winds);
    this.rects = this.#rects();
    this.#holes(spec.holes || 0);
    delete this.rnd; delete this.used; delete this.b0; delete this.b1;
  }
  cx(c) { return c % this.cols + .5; }
  cy(c) { return Math.floor(c / this.cols) + .5; }
  at(c, d) { const x = c % this.cols + DIRS[d][0], y = Math.floor(c / this.cols) + DIRS[d][1]; return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? -1 : y * this.cols + x; }
  open(c, d) { const k = this.at(c, d); return k < 0 ? 0 : d === 0 ? this.right[c] : d === 1 ? this.down[c] : d === 2 ? this.right[k] : this.down[k]; }
  set(c, d, v) { const k = this.at(c, d); if (k < 0) return; if (d === 0) this.right[c] = v; else if (d === 1) this.down[c] = v; else if (d === 2) this.right[k] = v; else this.down[k] = v; }
  exits(c) { return [0, 1, 2, 3].filter(d => this.open(c, d)); }

  #carve() {
    const seen = new Uint8Array(this.cols * this.rows), st = [[0, -1]]; seen[0] = 1;
    while (st.length) {
      const [c, last] = st[st.length - 1];
      const ds = [0, 1, 2, 3].filter(d => { const k = this.at(c, d); return k >= 0 && !seen[k]; });
      if (!ds.length) { st.pop(); continue; }
      const d = ds.includes(last) && this.rnd() < .42 ? last : ds[Math.floor(this.rnd() * ds.length)];
      this.set(c, d, 1); const k = this.at(c, d); seen[k] = 1; st.push([k, d]);
    }
  }
  /* 2x2 hall for the great storm */
  #room() {
    const x = Math.floor((this.cols - 2) / 2), y = Math.floor((this.rows - 2) / 2), a = y * this.cols + x, b = a + 1, c = a + this.cols, d = c + 1;
    this.right[a] = this.right[c] = this.down[a] = this.down[b] = 1;
    this.storm = {x: x + 1, y: y + 1, r: .93, hole: .27, cells: [a, b, c, d]};
  }
  #braid(p) {
    for (let c = 0; c < this.right.length; c++) if (this.exits(c).length === 1 && c && this.rnd() < p) {
      const ds = [0, 1, 2, 3].filter(d => this.at(c, d) >= 0 && !this.open(c, d));
      if (ds.length) this.set(c, ds[Math.floor(this.rnd() * ds.length)], 1);
    }
  }
  /* steps between cells; ban = [cell, dir] edge treated as a wall */
  dist(from, ban) {
    const D = new Array(this.cols * this.rows).fill(-1), q = [from]; D[from] = 0;
    const bk = ban ? this.at(...ban) : -1;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], go = k => { if (D[k] < 0) { D[k] = D[c] + 1; q.push(k); } };
      for (const d of this.exits(c)) { const k = this.at(c, d); if (ban && ((c === ban[0] && k === bk) || (k === ban[0] && c === bk))) continue; go(k); }
      if (this.portals) { if (c === this.portals[0]) go(this.portals[1]); else if (c === this.portals[1]) go(this.portals[0]); }
    }
    return D;
  }
  path(a, b) {
    const D = this.dist(b), p = [a]; let c = a;
    while (c !== b && D[c] > 0) {
      let next = this.exits(c).map(d => this.at(c, d)).find(k => D[k] === D[c] - 1);
      if (next === undefined && this.portals) next = c === this.portals[0] ? this.portals[1] : this.portals[0];
      p.push(c = next);
    }
    return p;
  }
  /* an edge of the path which is the only way forward; from, to = part of the path to look at */
  #bridge(path, from, to) {
    const list = [];
    for (let i = Math.max(1, Math.floor(path.length * from)); i < Math.min(path.length - 2, Math.ceil(path.length * to)); i++) {
      const d = [0, 1, 2, 3].find(d => this.at(path[i], d) === path[i + 1] && this.open(path[i], d));
      if (d === undefined || this.used.has(path[i]) && this.storm?.cells.includes(path[i]) && this.storm.cells.includes(path[i + 1])) continue;
      if (this.dist(this.start, [path[i], d])[this.exit] < 0) list.push([path[i], d]);
    }
    return list.length ? list[Math.floor(this.rnd() * list.length)] : null;
  }
  #forceBridge(path, from, to) {
    let b = this.#bridge(path, from, to) || this.#bridge(path, .2, .95);
    if (b) return b;
    // loops everywhere: close them one by one until some edge is the only way
    for (let c = 0; c < this.right.length; c++) for (const d of [0, 1]) {
      if (!this.open(c, d) || this.storm?.cells.includes(c) && this.storm.cells.includes(this.at(c, d))) continue;
      this.set(c, d, 0);
      if (this.dist(this.start).includes(-1)) { this.set(c, d, 1); continue; }
      b = this.#bridge(this.path(this.start, this.exit), from, to);
      if (b) return b;
    }
    return null;
  }
  #portals(path) {
    const b = this.#forceBridge(path, .4, .7); if (!b) return;
    this.set(...b, 0);
    const A = this.dist(this.start), B = this.dist(this.exit);
    const pick = D => { let best = -1, v = -1; for (let c = 0; c < D.length; c++) if (D[c] > v && !this.used.has(c)) { v = D[c]; best = c; } return best; };
    const a = pick(A), z = pick(B);
    if (a < 0 || z < 0) { this.set(...b, 1); return; }
    this.portals = [a, z]; this.used.add(a); this.used.add(z);
  }
  #gate(path) {
    const b = this.#forceBridge(path, .5, .9); if (!b) return;
    const D = this.dist(this.start, b), on = new Set(path); let best = -1, v = -1;
    for (let c = 0; c < D.length; c++) { const s = D[c] + (on.has(c) ? 0 : 3) + (this.exits(c).length === 1 ? 2 : 0); if (D[c] > 1 && !this.used.has(c) && s > v) { v = s; best = c; } }
    if (best < 0) return;
    const [c, d] = b, x = this.cx(c) + DIRS[d][0] / 2, y = this.cy(c) + DIRS[d][1] / 2, hor = d === 1 || d === 3;
    this.gate = {x, y, hw: hor ? .5 : H * .7, hh: hor ? H * .7 : .5, edge: b}; this.key = best; this.used.add(best); this.used.add(c); this.used.add(this.at(c, d));
  }
  #stars() {
    const on = new Set(this.main), from = [this.start, this.exit];
    if (this.key !== null) from.push(this.key);
    for (let i = 0; i < 3; i++) {
      let best = -1, v = -1e9; const Ds = from.map(c => this.dist(c));
      for (let c = 0; c < this.right.length; c++) {
        if (this.used.has(c)) continue;
        const s = Math.min(...Ds.map(D => D[c])) + (on.has(c) ? 0 : 2) + (this.exits(c).length === 1 ? 2.5 : 0) + this.rnd() * 1.5;
        if (s > v) { v = s; best = c; }
      }
      if (best < 0) break;
      this.stars.push(best); this.used.add(best); from.push(best);
    }
  }
  /* barriers of fire that switch on and off; they stand on passages of the main path */
  #vents(path, n) {
    const E = [];
    for (let i = 1; i < path.length - 2; i++) { const d = [0, 1, 2, 3].find(d => this.at(path[i], d) === path[i + 1] && this.open(path[i], d)); if (d !== undefined && !this.storm?.cells.includes(path[i]) && !(this.gate && this.gate.edge[0] === path[i])) E.push([i, d]); }
    for (let k = 0; k < n && E.length; k++) {
      const [i, d] = E[Math.floor((k + .35 + this.rnd() * .3) / n * E.length)], c = path[i], hor = d === 1 || d === 3;
      const x = this.cx(c) + DIRS[d][0] / 2, y = this.cy(c) + DIRS[d][1] / 2;
      if (this.vents.some(v => Math.hypot(v.x - x, v.y - y) < 1.2)) continue;
      this.vents.push({x, y, hor, period: 3.6, on: 1.5, shift: this.rnd() * 3.6}); this.used.add(c); this.used.add(path[i + 1]);
    }
  }
  /* wind blows against the direction of travel in straight corridors */
  #winds(path, n) {
    const runs = [];
    for (let i = 0; i < path.length - 1;) {
      const dir = (a, b) => [0, 1, 2, 3].find(d => this.at(a, d) === b && this.open(a, d));
      const d = dir(path[i], path[i + 1]); let j = i + 1;
      while (d !== undefined && j < path.length - 1 && dir(path[j], path[j + 1]) === d) j++;
      if (d !== undefined && j - i >= 2) runs.push([i, j, d]);
      i = j;
    }
    runs.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    for (const [i, j, d] of runs.slice(0, n)) {
      const xs = [this.cx(path[i]), this.cx(path[j])], ys = [this.cy(path[i]), this.cy(path[j])], [dx, dy] = DIRS[d];
      const x0 = Math.min(...xs) - .5, x1 = Math.max(...xs) + .5, y0 = Math.min(...ys) - .5, y1 = Math.max(...ys) + .5;
      this.winds.push({x: (x0 + x1) / 2, y: (y0 + y1) / 2, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2, dx: -dx, dy: -dy, a: ROLL * this.g * .085 / UNIT, shift: this.rnd() * 6});
    }
  }
  /* walls as boxes {x, y, hw, hh}; long straight pieces are joined */
  #rects() {
    const {cols, rows} = this, out = [];
    for (let y = 0; y <= rows; y++) for (let x = 0; x < cols;) {
      const solid = x => y === 0 || y === rows || !this.down[(y - 1) * cols + x];
      if (!solid(x)) { x++; continue; }
      let e = x; while (e < cols && solid(e)) e++;
      out.push({x: (x + e) / 2, y, hw: (e - x) / 2 + H, hh: H}); x = e;
    }
    for (let x = 0; x <= cols; x++) for (let y = 0; y < rows;) {
      const solid = y => x === 0 || x === cols || !this.right[y * cols + x - 1];
      if (!solid(y)) { y++; continue; }
      let e = y; while (e < rows && solid(e)) e++;
      out.push({x, y: (y + e) / 2, hw: H, hh: (e - y) / 2 + H}); y = e;
    }
    return out;
  }
  #holes(n) {
    const all = [...Array(this.right.length).keys()].filter(c => !this.used.has(c)), on = new Set(this.main);
    const near = new Set(DIRS.map((_, d) => this.at(this.start, d)));
    const score = c => (on.has(c) ? 1.2 : 0) + (this.exits(c).length > 1 ? .4 : 0) + this.rnd();
    const list = all.filter(c => !near.has(c)).map(c => [score(c), c]).sort((a, b) => b[0] - a[0]).map(v => v[1]);
    const o = .5 - H - HOLE - .015;
    for (const c of list) {
      if (this.holes.length >= n) break;
      if (this.holes.some(h => Math.hypot(h.x - this.cx(c), h.y - this.cy(c)) < 1.3)) continue;
      const spots = [[o, o], [-o, o], [o, -o], [-o, -o], [o, 0], [-o, 0], [0, o], [0, -o]].sort(() => this.rnd() - .5);
      for (const [dx, dy] of spots) {
        this.holes.push({x: this.cx(c) + dx, y: this.cy(c) + dy, r: HOLE});
        if (this.solvable()) break;
        this.holes.pop();
      }
    }
  }
  /* every star, the key and the exit can be reached with some room to spare */
  solvable() {
    const flood = gate => {
      const W = this.cols * N + 1, Hh = this.rows * N + 1, B = (gate ? this.b1 ||= this.#mask(true) : this.b0 ||= this.#mask(false)).slice();
      for (const h of this.hazards()) stamp(B, W, Hh, h.x, h.y, 0, 0, h.r + .05);
      const ix = c => Math.round(this.cy(c) * N) * W + Math.round(this.cx(c) * N), q = new Int32Array(W * Hh), P = this.portals?.map(ix); let n = 0;
      const go = k => { if (!B[k]) { B[k] = 2; q[n++] = k; } }; go(ix(this.start));
      for (let i = 0; i < n; i++) { const k = q[i]; go(k + 1); go(k - 1); go(k + W); go(k - W); if (P) { if (k === P[0]) go(P[1]); else if (k === P[1]) go(P[0]); } }
      return c => B[ix(c)] === 2;
    };
    const ok = flood(false); if (!ok(this.exit) || !this.stars.every(ok)) return false;
    return this.key === null || flood(true)(this.key);
  }
  #mask(gate) {
    const W = this.cols * N + 1, Hh = this.rows * N + 1, B = new Uint8Array(W * Hh);
    for (const w of this.rects) stamp(B, W, Hh, w.x, w.y, w.hw, w.hh, R - .004);
    if (gate && this.gate) stamp(B, W, Hh, this.gate.x, this.gate.y, this.gate.hw, this.gate.hh, R);
    return B;
  }
  hazards() { return this.storm ? [...this.holes, {x: this.storm.x, y: this.storm.y, r: this.storm.hole}] : this.holes; }
}

function stamp(B, W, H, x, y, hw, hh, r) {
  for (let j = Math.max(0, Math.ceil((y - hh - r) * N)); j <= Math.min(H - 1, (y + hh + r) * N); j++)
    for (let i = Math.max(0, Math.ceil((x - hw - r) * N)); i <= Math.min(W - 1, (x + hw + r) * N); i++)
      if (Math.hypot(Math.max(0, Math.abs(i / N - x) - hw), Math.max(0, Math.abs(j / N - y) - hh)) < r) B[j * W + i] = 1;
}

/* Distance to a goal for the centre of the ball, on a fine grid: the way for the autopilot. */
export class Flow {
  constructor(m, gx, gy, {gate = false, margin = .05} = {}) {
    this.m = m; const W = this.W = m.cols * N + 1, Hh = this.H = m.rows * N + 1, block = new Uint8Array(W * Hh), cost = this.cost = new Float32Array(W * Hh);
    const paint = (x, y, hw, hh, r, v) => {
      for (let j = Math.max(0, Math.ceil((y - hh - r) * N)); j <= Math.min(Hh - 1, (y + hh + r) * N); j++)
        for (let i = Math.max(0, Math.ceil((x - hw - r) * N)); i <= Math.min(W - 1, (x + hw + r) * N); i++) {
          const dx = Math.max(0, Math.abs(i / N - x) - hw), dy = Math.max(0, Math.abs(j / N - y) - hh), q = Math.hypot(dx, dy);
          if (q < v) block[j * W + i] = 1; else if (q < r) cost[j * W + i] = Math.max(cost[j * W + i], (r - q) / (r - v));
        }
    };
    const rects = m.rects || [];
    for (const w of rects) paint(w.x, w.y, w.hw, w.hh, R + .1, R - .004);
    if (gate && m.gate) paint(m.gate.x, m.gate.y, m.gate.hw, m.gate.hh, R + .01, R);
    for (const h of m.hazards()) paint(h.x, h.y, 0, 0, h.r + margin + .16, h.r + margin);
    const D = this.D = new Float64Array(W * Hh).fill(Infinity), heap = new Heap(), s = this.#i(gx, gy);
    D[s] = 0; heap.push(0, s);
    const P = m.portals?.map(c => this.#i(m.cx(c), m.cy(c)));
    while (heap.n) {
      const [d, i] = heap.pop(); if (d > D[i]) continue;
      const x = i % W, y = (i - x) / W;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
        if (!a && !b) continue; const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= Hh) continue;
        const k = Y * W + X; if (block[k] || a && b && (block[y * W + X] || block[Y * W + x])) continue;
        const e = d + (a && b ? 1.4142 : 1) / N * (1 + cost[k] * 4); if (e < D[k]) { D[k] = e; heap.push(e, k); }
      }
      if (P) { const t = i === P[0] ? P[1] : i === P[1] ? P[0] : -1; if (t >= 0 && d + .3 < D[t]) { D[t] = d + .3; heap.push(d + .3, t); } }
    }
  }
  #i(x, y) { return Math.round(y * N) * this.W + Math.round(x * N); }
  d(x, y) { return this.D[this.#i(x, y)]; }
  /* point about `len` ahead on the way to the goal */
  ahead(x, y, len) {
    const {W, H, D} = this; let i = this.#i(x, y);
    if (D[i] === Infinity) { let best = Infinity, b = i; const x0 = i % W, y0 = (i - x0) / W; for (let a = -4; a < 5; a++) for (let c = -4; c < 5; c++) { const X = x0 + a, Y = y0 + c; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const v = D[Y * W + X] + Math.hypot(a, c) / N; if (v < best) { best = v; b = Y * W + X; } } i = b; }
    for (let s = 0; s < len * N; s++) {
      const x0 = i % W, y0 = (i - x0) / W; let best = D[i], b = i;
      for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const X = x0 + a, Y = y0 + c; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (D[k] < best) { best = D[k]; b = k; } }
      if (b === i) break; i = b;
    }
    return [i % W / N, Math.floor(i / W) / N];
  }
}
class Heap {
  constructor() { this.k = []; this.v = []; this.n = 0; }
  push(k, v) { let i = this.n++; const K = this.k, V = this.v; while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v, r = [K[0], V[0]], k = K[--this.n], v = V[this.n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= this.n) break; if (c + 1 < this.n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; return r; }
}

const DT = 1 / 240;
export class Sim {
  constructor(maze) { this.m = maze; this.events = []; this.reset(); }
  reset() {
    const m = this.m;
    this.time = 0; this.clock = 0; this.acc = 0; this.falls = 0; this.stars = m.stars.map(() => false); this.hasKey = m.key === null; this.gateY = 0;
    this.home = [m.cx(m.start), m.cy(m.start)]; this.sink = 0; this.#spawn();
  }
  #spawn() { [this.x, this.y] = this.home; this.vx = this.vy = 0; this.state = 'drop'; this.t = 0; this.cool = .5; this.hole = null; this.events.push({type: 'spawn'}); }
  ventOn(v, ahead = 0) { const p = (this.clock + v.shift + ahead) % v.period; return p < v.on; }
  ventWarn(v) { return !this.ventOn(v) && this.ventOn(v, .55); }
  windForce(w) { return .35 + .65 * Math.max(0, Math.sin((this.clock + w.shift) * 1.05)); }
  /* advance by real seconds with the current tilt */
  step(dt, tx, ty) {
    this.acc = Math.min(this.acc + dt, .1);
    while (this.acc >= DT) { this.acc -= DT; this.#tick(tx, ty); }
  }
  #tick(tx, ty) {
    const m = this.m; this.t += DT; this.clock += DT;
    if (m.gate && this.hasKey && m.key !== null) this.gateY = Math.min(1, this.gateY + DT * 1.6);
    if (this.state === 'drop') { if (this.t > .45) this.state = 'play'; else return; }
    if (this.state === 'win') { this.#pull(m.cx(m.exit), m.cy(m.exit), 14); return; }
    if (this.state !== 'play') { if (this.hole) this.#pull(this.hole.x, this.hole.y, 10); if (this.t > .85) this.#spawn(); return; }
    this.time += DT;
    const l = Math.hypot(tx, ty); if (l > MAX_TILT) { tx *= MAX_TILT / l; ty *= MAX_TILT / l; }
    const k = ROLL * m.g / UNIT; let ax = tx * k, ay = ty * k;
    for (const w of m.winds) if (Math.abs(this.x - w.x) < w.hw && Math.abs(this.y - w.y) < w.hh) { const f = w.a * this.windForce(w); ax += w.dx * f; ay += w.dy * f; }
    if (m.storm) {
      const dx = this.x - m.storm.x, dy = this.y - m.storm.y, q = Math.hypot(dx, dy);
      if (q < m.storm.r && q > .05) { const f = k * .05 * (1 - q / m.storm.r * .6); ax += (dy / q * 1.0 - dx / q * .5) * f; ay += (-dx / q * 1.0 - dy / q * .5) * f; }
    }
    this.vx += ax * DT; this.vy += ay * DT;
    // rolling resistance and air
    const v = Math.hypot(this.vx, this.vy), stop = (m.ice ? .0012 : .006) * m.g / UNIT * DT;
    if (v > 0) { const f = Math.max(0, v - stop) / v * Math.exp(-(m.ice ? .12 : .6) * DT) * Math.min(1, 7.5 / v); this.vx *= f; this.vy *= f; }
    this.x += this.vx * DT; this.y += this.vy * DT;
    for (const w of m.rects) this.#hit(w);
    if (m.gate && this.gateY < .8) this.#hit(m.gate);
    this.#touch();
  }
  #pull(x, y, k) { this.vx += ((x - this.x) * k * k - 2 * k * this.vx * .8) * DT; this.vy += ((y - this.y) * k * k - 2 * k * this.vy * .8) * DT; this.x += this.vx * DT; this.y += this.vy * DT; }
  #hit(w) {
    const nx0 = Math.max(w.x - w.hw, Math.min(this.x, w.x + w.hw)), ny0 = Math.max(w.y - w.hh, Math.min(this.y, w.y + w.hh));
    let dx = this.x - nx0, dy = this.y - ny0; const d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 === 0) return;
    const d = Math.sqrt(d2); dx /= d; dy /= d; this.x = nx0 + dx * R; this.y = ny0 + dy * R;
    const vn = this.vx * dx + this.vy * dy; if (vn >= 0) return;
    const e = -vn > .35 ? (this.m.ice ? .45 : .34) : 0; this.vx -= (1 + e) * vn * dx; this.vy -= (1 + e) * vn * dy;
    if (-vn > .5) this.events.push({type: 'hit', v: -vn});
  }
  #lose(type, hole) { this.state = type; this.t = 0; this.hole = hole || null; if (!hole) this.vx = this.vy = 0; this.falls++; this.events.push({type}); }
  #touch() {
    const m = this.m, near = (c, r) => (this.x - m.cx(c)) ** 2 + (this.y - m.cy(c)) ** 2 < r * r;
    for (const h of m.holes) if ((this.x - h.x) ** 2 + (this.y - h.y) ** 2 < h.r * h.r) return this.#lose('fall', h);
    if (m.storm && (this.x - m.storm.x) ** 2 + (this.y - m.storm.y) ** 2 < m.storm.hole ** 2) return this.#lose('fall', m.storm);
    for (const v of m.vents) if (this.ventOn(v) && Math.abs(this.x - v.x) < (v.hor ? .5 : R * .6) && Math.abs(this.y - v.y) < (v.hor ? R * .6 : .5)) return this.#lose('burn');
    m.stars.forEach((c, i) => { if (!this.stars[i] && near(c, .36)) { this.stars[i] = true; this.home = [m.cx(c), m.cy(c)]; this.events.push({type: 'star', i, n: this.stars.filter(Boolean).length}); } });
    if (!this.hasKey && near(m.key, .36)) { this.hasKey = true; this.home = [m.cx(m.key), m.cy(m.key)]; this.events.push({type: 'key'}); }
    if (m.portals) {
      const [a, b] = m.portals, ia = near(a, .2), ib = near(b, .2);
      if (this.cool > 0) { if (!near(a, .3) && !near(b, .3)) this.cool -= DT * 8; }
      else if (ia || ib) { const t = ia ? b : a; this.events.push({type: 'port', from: ia ? 0 : 1}); this.x = m.cx(t); this.y = m.cy(t); this.vx *= .5; this.vy *= .5; this.cool = .5; }
    }
    if (near(m.exit, .2)) { this.state = 'win'; this.t = 0; this.events.push({type: 'win'}); }
  }
}

/* Plays by itself: background of the start screen and automatic checks of every maze. */
export class Pilot {
  constructor(sim, {speed = 1.5, collect = true} = {}) { this.s = sim; this.speed = speed; this.collect = collect; this.goal = null; }
  tilt() {
    const s = this.s, m = s.m; if (s.state !== 'play') return [0, 0];
    const todo = []; if (this.collect) m.stars.forEach((c, i) => { if (!s.stars[i]) todo.push(c); }); if (!s.hasKey) todo.push(m.key); if (!todo.length) todo.push(m.exit);
    const tag = todo.join() + s.hasKey;
    if (tag !== this.tag) { this.tag = tag; const fs = todo.map(c => new Flow(m, m.cx(c), m.cy(c), {gate: !s.hasKey})); this.flow = fs.reduce((a, b) => b.ahead && b.d(s.x, s.y) < a.d(s.x, s.y) ? b : a); }
    const p = this.flow.ahead(s.x, s.y, .3), q = this.flow.ahead(s.x, s.y, .75), k = ROLL * m.g / UNIT, amax = k * MAX_TILT * .8;
    const bend = Math.hypot(q[0] - s.x, q[1] - s.y) / .75;             // 1 on a straight, less before a corner
    let vmax = Math.min(this.speed, Math.sqrt(2 * amax * .35)) * Math.max(.45, Math.min(1, bend)), dx = p[0] - s.x, dy = p[1] - s.y; const d = Math.hypot(dx, dy) || 1;
    let ux = dx / d * vmax * Math.min(1, d / .15), uy = dy / d * vmax * Math.min(1, d / .15);
    for (const v of m.vents) { const fx = v.x - s.x, fy = v.y - s.y, r = Math.hypot(fx, fy); if (r < .8 && (fx * dx + fy * dy) > 0 && r > .2 && (s.ventOn(v) || s.ventOn(v, .5) || s.ventOn(v, 1))) { const b = r > .5 ? 0 : -.4; ux = dx / d * b; uy = dy / d * b; } }
    let ax = (ux - s.vx) * 7, ay = (uy - s.vy) * 7;
    for (const w of m.winds) if (Math.abs(s.x - w.x) < w.hw && Math.abs(s.y - w.y) < w.hh) { const f = w.a * s.windForce(w); ax -= w.dx * f; ay -= w.dy * f; }
    let tx = ax / k, ty = ay / k; const l = Math.hypot(tx, ty), cap = MAX_TILT * .95; if (l > cap) { tx *= cap / l; ty *= cap / l; }
    return [tx, ty];
  }
}
