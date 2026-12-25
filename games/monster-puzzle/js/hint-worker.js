// Подсказчик: считает в отдельном потоке, чтобы игра не замирала.
import { solve, beam, key, apply } from './engine.js';
onmessage = ({ data: { id, L, s, history, sol, start } }) => {
  const done = r => postMessage({ id, ...r });
  if (sol && start) { // стоим на известном решении?
    let q = start; const k = key(L, s);
    for (let i = 0; i < sol.length; i++) { if (key(L, q) === k) return done({ path: sol.slice(i) }); q = apply(L, q, sol[i]); if (!q) break; }
  }
  const big = L.ids.length > 3;
  let r = big ? { limit: true } : solve(L, s, 6e5, Date.now() + 5000);
  if (r.limit) r = beam(L, s, 1200);
  if (r.path) return done({ path: r.path });
  if (!r.dead) return done({ limit: true });
  let lo = 0, hi = history.length - 1; // ищем последний ход, после которого ещё можно победить
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (solve(L, history[m], 6e5, Date.now() + 3000).path) lo = m; else hi = m - 1; }
  done({ dead: true, back: lo });
};
