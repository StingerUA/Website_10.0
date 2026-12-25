/* Alba Space Academy, solo mission: pure game rules (no DOM). Tested by cloudflare-worker/tests/solo-rules.test.mjs. */
import { shuffled, textMatches } from "../answers.js?v=20261225a";

export const SAVE_VERSION = 1;
export const TOPICS = ["PLANETS", "SATELLITES", "TELESCOPES", "ROVERS", "TURKISH_SATELLITES"];
/* Modules of the real International Space Station. needs = the module it docks to. */
export const MODULES = {
  zarya: { cost: 0, needs: null, year: 1998 },
  unity: { cost: 0, needs: "zarya", year: 1998 },
  zvezda: { cost: 200, needs: "zarya", year: 2000 },
  destiny: { cost: 230, needs: "unity", year: 2001 },
  quest: { cost: 210, needs: "unity", year: 2001 },
  tranquility: { cost: 240, needs: "unity", year: 2010 },
  cupola: { cost: 210, needs: "tranquility", year: 2010 },
  harmony: { cost: 240, needs: "destiny", year: 2007 },
  columbus: { cost: 300, needs: "harmony", year: 2008 },
  kibo: { cost: 320, needs: "harmony", year: 2008 },
};
export const TOTAL = Object.keys(MODULES).length;
export const PAY = { correct: 100, wrong: 40, streakStep: 15, streakMax: 45, topic: 30, comfort: 30, helpAfter: 16, helpFactor: 2 };
export const EVENT_PAY = { protectedBonus: 40, loss: 50, photo: 40, photoCupola: 90, dock: { perfect: 80, good: 50, miss: 20 } };
export const HINTS = { start: 3, destiny: 3 };
export const DISCOUNT = 0.85;
const TOPIC_BONUS = { PLANETS: "cupola", TELESCOPES: "cupola", SATELLITES: "columbus", TURKISH_SATELLITES: "columbus" };

export function createMission({ age = "6-8", name = "", seen = [] } = {}) {
  return {
    v: SAVE_VERSION, age, name, phase: "question", coins: 0, modules: ["zarya", "unity"], hints: HINTS.start,
    asked: 0, correct: 0, streak: 0, bestStreak: 0, topics: Object.fromEntries(TOPICS.map(t => [t, { asked: 0, correct: 0 }])),
    topicBag: [], seen: [...seen], current: null, result: null, event: null, events: 0, eventBag: [], startedAt: Date.now(),
  };
}

const has = (m, id) => m.modules.includes(id);
export const priceOf = (m, id) => Math.round(MODULES[id].cost * (has(m, "harmony") ? DISCOUNT : 1) / 5) * 5;
export const available = m => Object.keys(MODULES).filter(id => !has(m, id) && has(m, MODULES[id].needs));
export const affordable = m => available(m).filter(id => priceOf(m, id) <= m.coins);
export const nextPrice = m => Math.min(...available(m).map(id => priceOf(m, id)));
export const helping = m => m.asked >= PAY.helpAfter;

/* Picks a question: topics take turns, seen questions come back only when the bank is used up. */
export function nextQuestion(m, bank, random = Math.random) {
  if (!m.topicBag.length) m.topicBag = shuffled(TOPICS.length, random).map(i => TOPICS[i]);
  const topic = m.topicBag.shift();
  const all = bank.filter(q => q.topic === topic && q.age === m.age);
  let pool = all.filter(q => !m.seen.includes(q.id));
  if (!pool.length) { const ids = new Set(all.map(q => q.id)); m.seen = m.seen.filter(id => !ids.has(id)); pool = all; }
  if (m.asked < 4 && pool.some(q => q.difficulty !== "HARD")) pool = pool.filter(q => q.difficulty !== "HARD");
  const q = pool[Math.floor(random() * pool.length)];
  m.seen.push(q.id);
  m.current = { id: q.id, order: q.type === "BOOL" ? [0, 1] : q.options ? shuffled(q.options.length, random) : null, removed: [], range: q.type === "NUMBER" ? [q.min, q.max] : null, clue: 0 };
  m.result = null;
  m.phase = "question";
  return q;
}

export function isCorrect(q, value) {
  if (q.type === "NUMBER") return Number.isFinite(Number(value)) && Math.abs(Number(value) - q.correct) <= q.tolerance + 1e-9;
  if (q.options) return q.options[value] === q.answers[0];
  return textMatches(value, q.answers);
}

/* A hint removes a wrong option, narrows the slider or opens letters of a typed answer. */
export function useHint(m, q, random = Math.random) {
  const c = m.current;
  if (m.phase !== "question" || m.hints < 1 || !canHint(m, q)) return false;
  if (q.type === "CHOICE") {
    const wrong = c.order.filter(i => q.options[i] !== q.answers[0] && !c.removed.includes(i));
    c.removed.push(wrong[Math.floor(random() * wrong.length)]);
  } else if (q.type === "NUMBER") {
    const [lo, hi] = c.range, span = (hi - lo) / 2, snap = v => q.min + Math.round((v - q.min) / q.step) * q.step;
    const from = Math.max(lo, Math.min(hi - span, q.correct - span * (0.25 + random() * 0.5)));
    c.range = [Math.min(snap(from), q.correct), Math.max(snap(from + span), q.correct)].map(v => +v.toFixed(3));
  } else c.clue += c.clue ? 1 : 2;
  m.hints -= 1;
  return true;
}
export function canHint(m, q) {
  const c = m.current;
  if (q.type === "CHOICE") return c.order.length - c.removed.length > 2;
  if (q.type === "NUMBER") return (c.range[1] - c.range[0]) / q.step > 4;
  return q.type === "TEXT" && c.clue < Math.ceil(q.answers[0].length / 2);
}

export function answer(m, q, value) {
  if (m.phase !== "question" || m.current?.id !== q.id) return m.result;
  const ok = isCorrect(q, value), parts = [];
  m.asked += 1; m.topics[q.topic].asked += 1;
  if (ok) {
    m.correct += 1; m.topics[q.topic].correct += 1; m.streak += 1; m.bestStreak = Math.max(m.bestStreak, m.streak);
    parts.push(["correct", PAY.correct]);
    const run = Math.min(PAY.streakMax, (m.streak - 1) * PAY.streakStep) * (has(m, "kibo") ? 2 : 1);
    if (run) parts.push([has(m, "kibo") ? "kibo" : "streak", run]);
    const helper = TOPIC_BONUS[q.topic];
    if (helper && has(m, helper)) parts.push([helper, PAY.topic]);
  } else {
    m.streak = 0;
    parts.push(["try", PAY.wrong]);
    if (has(m, "tranquility")) parts.push(["tranquility", PAY.comfort]);
  }
  const base = parts.reduce((s, p) => s + p[1], 0);
  if (m.asked > PAY.helpAfter) parts.push(["albamen", base * (PAY.helpFactor - 1)]);
  const coins = parts.reduce((s, p) => s + p[1], 0);
  m.coins += coins;
  m.result = { ok, value, coins, parts };
  m.phase = "result";
  return m.result;
}

/* After a result: an event every third question, then building if something is affordable, then the next question. */
export function afterResult(m, random = Math.random) {
  if (m.asked % 3 === 0 && m.events < m.asked / 3) {
    m.events += 1;
    if (!m.eventBag.length) m.eventBag = m.events === 1 ? ["dock", ...pick(["storm", "rocks", "photo"], random)] : pick(["storm", "rocks", "photo", "dock"], random);
    m.event = { type: m.eventBag.shift(), done: false, coins: 0 };
    m.phase = "event";
  } else m.phase = affordable(m).length ? "build" : "next";
  return m.phase;
}
const pick = (list, random) => shuffled(list.length, random).map(i => list[i]);

export function resolveEvent(m, dockScore = "miss") {
  const ev = m.event;
  if (!ev || ev.done) return ev;
  if (ev.type === "dock") { ev.score = dockScore; ev.coins = EVENT_PAY.dock[dockScore] ?? EVENT_PAY.dock.miss; }
  if (ev.type === "photo") { ev.helped = has(m, "cupola"); ev.coins = ev.helped ? EVENT_PAY.photoCupola : EVENT_PAY.photo; }
  if (ev.type === "storm" || ev.type === "rocks") {
    ev.helped = has(m, ev.type === "storm" ? "zvezda" : "quest");
    ev.coins = ev.helped ? EVENT_PAY.protectedBonus : -Math.min(EVENT_PAY.loss, m.coins);
  }
  m.coins += ev.coins; ev.done = true;
  return ev;
}
export function afterEvent(m) { m.event = null; return m.phase = affordable(m).length ? "build" : "next"; }

export function build(m, id) {
  if (m.phase !== "build" || !affordable(m).includes(id)) return false;
  m.coins -= priceOf(m, id);
  m.modules.push(id);
  if (id === "destiny") m.hints += HINTS.destiny;
  if (m.modules.length === TOTAL) m.phase = "end";
  else if (!affordable(m).length) m.phase = "next";
  return true;
}
export function skipBuild(m) { if (m.phase === "build") m.phase = "next"; }

export function summary(m) {
  const share = m.asked ? m.correct / m.asked : 0;
  return { stars: share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1, share, asked: m.asked, correct: m.correct, bestStreak: m.bestStreak, minutes: Math.max(1, Math.round((Date.now() - m.startedAt) / 60000)) };
}

/* Accepts a save only when it can really be continued with this bank. */
export function restore(raw, bank) {
  try {
    const m = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!m || m.v !== SAVE_VERSION || !Array.isArray(m.modules) || !m.modules.every(id => MODULES[id]) || !Number.isFinite(m.coins)) return null;
    if (!["question", "result", "event", "build", "next", "end"].includes(m.phase) || !TOPICS.every(t => m.topics?.[t])) return null;
    if ((m.phase === "question" || m.phase === "result") && !bank.some(q => q.id === m.current?.id)) return null;
    if (m.phase === "event" && !m.event) return null;
    return m;
  } catch { return null; }
}
