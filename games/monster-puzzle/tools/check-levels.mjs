// Проверка уровней: node games/monster-puzzle/tools/check-levels.mjs
// Проигрывает решение каждого уровня и считает кратчайшее, чтобы 3 звезды всегда были возможны.
import { LEVELS, DAILY } from '../js/data/levels.js';
import { HEROES } from '../js/data/heroes.js';
import { FRIENDS } from '../js/data/friends.js';
import { parse, apply, solve } from '../js/engine.js';

let bad = 0; const fail = (n, m) => { bad++; console.error(`✗ ${n}: ${m}`); };
const check = (l, n) => {
  if (new Set(l.map.map(r => r.length)).size > 1) return fail(n, 'строки карты разной длины');
  const { L, s } = parse(l);
  for (const [id, x, z] of l.heroes) if (!HEROES[id] || l.map[z][x] !== '.') fail(n, `герой ${id} стоит не на полу`);
  if (!s.g.includes(69)) fail(n, 'нет портала');
  let q = s; for (const a of l.sol) { q = apply(L, q, a); if (!q) return fail(n, `решение ломается на ходу ${a}`); }
  if (!q.done) fail(n, 'решение не доводит до портала');
  let best = l.sol.length; if (L.ids.length < 4) { const r = solve(L, s, 6e6); if (!r.path) return fail(n, 'решение не найдено'); best = r.path.length; }
  if (best > l.par) fail(n, `3 звезды невозможны: нужно ${best}, а в par ${l.par}`);
  return best;
};
const out = LEVELS.map((l, i) => {
  if (l.id !== i + 1) fail(l.id, 'номер не по порядку');
  for (const k of ['ru', 'tr', 'en']) if (!l.title[k] || !l.say[k]) fail(l.id, `нет текста ${k}`);
  return `${l.id}:${check(l, l.id)}/${l.par}`;
});
DAILY.forEach((l, i) => check(l, `день ${i + 1}`));
if (FRIENDS.length < LEVELS.length) fail('друзья', 'их меньше, чем уровней');
console.log(out.join('  ')); console.log(`Уровней: ${LEVELS.length}, ежедневных: ${DAILY.length}, ошибок: ${bad}`); process.exit(bad ? 1 : 0);
