// Прогресс ALBAMEN Cosmos. Чистые функции: их используют и страница игры, и сервер (объединение устройств).
// Очки не хранятся числом, а складываются из записей «что сделано», поэтому объединение их не удваивает.
export const LEVEL_XP = 200;
export const XP = { card: 5, game: 25, sticker: 50 };
export const DAILY = [['login', 1, 1, 20], ['quiz', 2, 5, 30], ['cards', 4, 10, 25]]; // имя, бит, цель, очки

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const num = (v, max = 1e15) => (Number.isFinite(+v) && +v > 0 ? Math.min(Math.floor(+v), max) : 0);
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
const okKey = k => /^[A-Za-z0-9_-]{1,40}$/.test(k);

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const dayNumber = key => Math.round(Date.parse(key + 'T00:00:00Z') / 864e5);

export function blank() {
  return { v: 2, baseXp: 0, onboarded: false, streak: 0, lastDay: '', quiz: {}, cards: {}, games: {}, daily: {}, stickers: {}, ach: {} };
}

// Принимает прогресс любой версии, в том числе старый (v1) и повреждённый
export function normalize(raw, now = Date.now()) {
  raw = obj(raw);
  return raw.v === 2 ? cleanV2(raw) : fromV1(raw, now);
}

function cleanV2(r) {
  const s = blank();
  s.baseXp = num(r.baseXp, 1e6);
  s.onboarded = !!r.onboarded;
  s.lastDay = isDay(r.lastDay) ? r.lastDay : '';
  s.streak = s.lastDay ? num(r.streak, 1e5) : 0;
  for (const [k, q] of Object.entries(obj(r.quiz))) if (okKey(k) && q) s.quiz[k] = { ok: q.ok ? 1 : 0, at: num(q.at), x: num(q.x, 50), miss: q.miss ? 1 : 0 };
  for (const [k, c] of Object.entries(obj(r.cards))) if (okKey(k) && c) s.cards[k] = { s: c.s === 'learned' ? 'learned' : 'review', at: num(c.at), x: num(c.x, XP.card) };
  for (const [k, g] of Object.entries(obj(r.games))) if (okKey(k) && g) s.games[k] = { best: num(g.best, 1e6), at: num(g.at), x: num(g.x, XP.game) };
  for (const [k, b] of Object.entries(obj(r.daily))) if (isDay(k)) s.daily[k] = num(b, 7) & 7;
  for (const [k, t] of Object.entries(obj(r.stickers))) if (okKey(k)) s.stickers[k] = num(t) || 1;
  for (const [k, t] of Object.entries(obj(r.ach))) if (okKey(k)) s.ach[k] = num(t) || 1;
  return s;
}

function fromV1(r, now) {
  const s = blank(), today = dayKey(now);
  let xp = num(r.xp, 1e6);
  for (const [k, q] of Object.entries(obj(r.quiz))) if (okKey(k) && q) s.quiz[k] = { ok: q.correct ? 1 : 0, at: num(q.at), x: 0, miss: q.correct ? 0 : 1 };
  for (const [k, c] of Object.entries(obj(r.cards))) {
    const st = typeof c === 'string' ? c : obj(c).status;
    if (okKey(k) && st) s.cards[k] = { s: st === 'learned' ? 'learned' : 'review', at: num(obj(r.cardTimes)[k]), x: 0 };
  }
  // Награды сегодняшнего дня остаются отмеченными, чтобы их не выдали второй раз
  for (const [name, bit, , reward] of DAILY) if (obj(r.dailyRewards)[`${today}:${name}`]) { s.daily[today] = (s.daily[today] || 0) | bit; xp -= reward; }
  s.baseXp = Math.max(0, xp);
  s.lastDay = isDay(r.lastPlayDate) ? r.lastPlayDate : '';
  s.streak = s.lastDay ? num(r.streak, 1e5) : 0;
  const answered = num(r.answered), studied = num(r.studied), correct = num(r.correct);
  s.onboarded = 'onboardingComplete' in r ? !!r.onboardingComplete : answered > 0 || studied > 0;
  // Достижения старой игры считались по накрученным счётчикам: честно заработанное тогда не отбираем
  const level = Math.floor(num(r.xp, 1e6) / LEVEL_XP) + 1, learned = learnedCount(s);
  const had = { first: correct >= 1, xp100: r.xp >= 100, xp500: r.xp >= 500, xp1000: r.xp >= 1000, quiz10: correct >= 10, quiz50: correct >= 50, cards10: learned >= 10, cards50: learned >= 50, streak3: s.streak >= 3, streak7: s.streak >= 7, level5: level >= 5, level10: level >= 10 };
  for (const k in had) if (had[k]) s.ach[k] = 1;
  return s;
}

export function merge(a, b) {
  a = normalize(a); b = normalize(b);
  const s = blank(), late = a.lastDay >= b.lastDay ? a : b;
  const both = (name, fn) => { for (const k of new Set([...Object.keys(a[name]), ...Object.keys(b[name])])) s[name][k] = a[name][k] === undefined ? b[name][k] : b[name][k] === undefined ? a[name][k] : fn(a[name][k], b[name][k]); };
  s.baseXp = Math.max(a.baseXp, b.baseXp);
  s.onboarded = a.onboarded || b.onboarded;
  s.lastDay = late.lastDay;
  s.streak = a.lastDay === b.lastDay ? Math.max(a.streak, b.streak) : late.streak;
  both('quiz', (p, q) => { const n = p.at >= q.at ? p : q; return { ok: p.ok | q.ok, at: n.at, x: Math.max(p.x, q.x), miss: n.miss }; });
  both('cards', (p, q) => { const n = p.at >= q.at ? p : q; return { s: n.s, at: n.at, x: Math.max(p.x, q.x) }; });
  both('games', (p, q) => ({ best: Math.max(p.best, q.best), at: Math.max(p.at, q.at), x: Math.max(p.x, q.x) }));
  both('daily', (p, q) => p | q);
  both('stickers', Math.min);
  both('ach', Math.min);
  return s;
}

const sum = (o, f) => Object.values(o).reduce((n, v) => n + f(v), 0);
export function totalXp(s) {
  return s.baseXp + sum(s.quiz, q => q.x) + sum(s.cards, c => c.x) + sum(s.games, g => g.x) + Object.keys(s.stickers).length * XP.sticker
    + sum(s.daily, bits => DAILY.reduce((n, [, bit, , reward]) => n + (bits & bit ? reward : 0), 0));
}
export const levelOf = s => Math.floor(totalXp(s) / LEVEL_XP) + 1;
export const solvedCount = s => sum(s.quiz, q => q.ok);
export function learnedCount(s) { return sum(s.cards, c => (c.s === 'learned' ? 1 : 0)); }
export const missedIds = s => Object.keys(s.quiz).filter(k => s.quiz[k].miss);

// День засчитывается, когда ребёнок что-то сделал, а не просто открыл страницу
export function touchDay(s, now = Date.now()) {
  const t = dayKey(now);
  if (s.lastDay === t) return;
  s.streak = s.lastDay && dayNumber(t) - dayNumber(s.lastDay) === 1 ? s.streak + 1 : 1;
  s.lastDay = t;
}
export function currentStreak(s, now = Date.now()) {
  if (!s.lastDay) return 0;
  const gap = dayNumber(dayKey(now)) - dayNumber(s.lastDay);
  return gap <= 1 ? s.streak : 0;
}

export function answer(s, id, ok, xp, now = Date.now()) {
  const old = s.quiz[id] || { ok: 0, x: 0 }, gain = ok && !old.ok ? xp : 0;
  s.quiz[id] = { ok: ok || old.ok ? 1 : 0, at: now, x: old.x + gain, miss: ok ? 0 : 1 };
  touchDay(s, now);
  return gain;
}
export function studyCard(s, id, learned, now = Date.now()) {
  const old = s.cards[id] || { x: 0 }, gain = learned && !old.x && old.s !== 'learned' ? XP.card : 0;
  s.cards[id] = { s: learned ? 'learned' : 'review', at: now, x: old.x + gain };
  touchDay(s, now);
  return gain;
}
export function finishGame(s, topic, score, now = Date.now()) {
  const old = s.games[topic] || { best: 0, x: 0 }, gain = old.x ? 0 : XP.game;
  s.games[topic] = { best: Math.max(old.best, score), at: now, x: old.x + gain };
  touchDay(s, now);
  return gain;
}

export function dailyCounts(s, now = Date.now()) {
  const t = dayKey(now), n = o => Object.values(o).filter(v => v.at && dayKey(v.at) === t).length;
  return { login: 1, quiz: n(s.quiz), cards: n(s.cards) };
}
export function claimDaily(s, now = Date.now()) {
  const t = dayKey(now), have = dailyCounts(s, now);
  let gain = 0;
  for (const [name, bit, target, reward] of DAILY) if (have[name] >= target && !((s.daily[t] || 0) & bit)) { s.daily[t] = (s.daily[t] || 0) | bit; gain += reward; }
  return gain;
}

// topic: { q: [...], c: [...] }. Звёзды остановки: карточки просмотрены, 8 вопросов из 10 решены, мини-игра пройдена
export const QUIZ_GOAL = 8;
export function stopStars(s, id, topic) {
  const seen = topic.c.filter(k => s.cards[k]).length, solved = topic.q.filter(k => s.quiz[k]?.ok).length;
  const stars = { cards: seen >= topic.c.length, quiz: solved >= Math.min(QUIZ_GOAL, topic.q.length), game: !!s.games[id] };
  return { ...stars, seen, solved, total: stars.cards + stars.quiz + stars.game };
}
export function claimSticker(s, id, topic, now = Date.now()) {
  if (s.stickers[id] || stopStars(s, id, topic).total < 3) return false;
  s.stickers[id] = now;
  return true;
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function seeded(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Сначала новые вопросы и ошибки, решённые — только если остальных не хватило
export function pickRound(s, ids, n, rng = Math.random) {
  const mix = shuffle(ids, rng), rank = id => (!s.quiz[id]?.ok ? 0 : s.quiz[id].miss ? 1 : 2);
  return shuffle([...mix].sort((a, b) => rank(a) - rank(b)).slice(0, n), rng);
}
