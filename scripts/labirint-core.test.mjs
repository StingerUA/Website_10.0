/* AR Labirent: every maze can be finished, every rule works, the ball never leaves the board. */
import assert from 'node:assert/strict';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {readFileSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url)), dir = root + 'games/labirint/';
const load = async f => { const p = join(mkdtempSync(join(tmpdir(), 'lab-')), 'm.mjs'); writeFileSync(p, readFileSync(dir + f, 'utf8')); return import(pathToFileURL(p).href); };
const {WORLDS, Maze, Sim, Pilot, deepSpec, rng, R, MAX_TILT} = await load('core.js');

const play = (m, max = 240) => { const s = new Sim(m), p = new Pilot(s), ev = new Set(); let t = 0; while (s.state !== 'win' && t < max) { const [x, y] = p.tilt(); s.step(1 / 60, x, y); t += 1 / 60; for (const e of s.events) ev.add(e.type); s.events.length = 0; } return {s, ev}; };

// gravity goes up from world to world and matches the NASA Planetary Fact Sheet
assert.deepEqual(WORLDS.map(w => w.g), [1.6, 3.7, 3.7, 8.7, 8.9, 9.0, 11.0, 23.1]);
for (const w of WORLDS) {
  const m = new Maze(w), {s, ev} = play(m);
  assert.equal(s.state, 'win', w.id); assert.ok(s.stars.every(Boolean), w.id + ' stars'); assert.equal(m.holes.length, w.holes, w.id + ' craters');
  if (w.gate) assert.ok(m.gate && ev.has('key'), w.id + ' gate'); if (w.portals) assert.ok(ev.has('port'), w.id + ' rings');
  if (w.vents) assert.equal(m.vents.length, w.vents); if (w.winds) assert.ok(m.winds.length >= 2);
  console.log(`${w.id}: ${s.time.toFixed(0)} s, falls ${s.falls}`);
}
// endless mode
for (let i = 0; i < 90; i++) { const spec = deepSpec(1 + i % 18, i * 7 + 1), {s} = play(new Maze(spec)); assert.equal(s.state, 'win', 'deep ' + JSON.stringify(spec)); }
// wild shaking: inside the board, never inside a wall, the closed gate holds
for (const w of WORLDS) {
  const m = new Maze(w), s = new Sim(m), r = rng(9); let tx = 0, ty = 0;
  for (let i = 0; i < 60 * 90 && s.state !== 'win'; i++) {
    if (i % 25 === 0) { tx = (r() * 2 - 1) * MAX_TILT; ty = (r() * 2 - 1) * MAX_TILT; } s.step(1 / 60, tx, ty); s.events.length = 0;
    assert.ok(s.x > 0 && s.y > 0 && s.x < m.cols && s.y < m.rows, w.id + ' left the board');
    if (s.state === 'play') for (const b of m.rects) { const dx = Math.max(0, Math.abs(s.x - b.x) - b.hw), dy = Math.max(0, Math.abs(s.y - b.y) - b.hh); assert.ok(Math.hypot(dx, dy) > R - .03, w.id + ' inside a wall'); }
  }
}
// falling and burning send the ball back to the last star
{ const m = new Maze(WORLDS[1]), s = new Sim(m); s.step(.1, 0, 0); for (let i = 0; i < 60; i++) s.step(1 / 60, 0, 0); s.x = m.holes[0].x; s.y = m.holes[0].y; s.step(1 / 60, 0, 0); assert.equal(s.state, 'fall'); for (let i = 0; i < 90; i++) s.step(1 / 60, 0, 0); assert.equal(s.state, 'play'); assert.deepEqual([s.x, s.y], s.home); assert.equal(s.falls, 1); }
{ const m = new Maze(WORLDS[4]), s = new Sim(m), v = m.vents[0]; for (let i = 0; i < 60; i++) s.step(1 / 60, 0, 0); while (!s.ventOn(v)) s.step(1 / 60, 0, 0); s.x = v.x; s.y = v.y; s.step(1 / 60, 0, 0); assert.equal(s.state, 'burn'); }

// the same set of texts in every language, every picture is in place
const src = readFileSync(dir + 'i18n.js', 'utf8'); const T = new Function(src.slice(src.indexOf('const T ='), src.indexOf('export const LANG')) + 'return T')(); const keys = Object.keys(T.tr).sort();
for (const l of ['en', 'ru', 'ar']) { assert.deepEqual(Object.keys(T[l]).sort(), keys, l); assert.deepEqual(Object.keys(T[l].w), Object.keys(T.tr.w), l); }
for (const id of Object.keys(T.tr.w)) for (const f of [id, 'w-' + id]) assert.ok(existsSync(`${dir}img/${f}.webp`), f);
for (const p of ['games/labirint/tr/game.html', 'games/labirint/en/game.html', 'games/labirint/ru/game.html', 'ar/games/labirint/ar/game.html']) { const h = readFileSync(root + p, 'utf8'); assert.ok(h.includes('/games/labirint/app.js') && h.includes('/assets/js/alba-access.js') && !/aframe|debug-console|ammo/.test(h), p); }
console.log('LABIRINT_OK');
