import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { textMatches } from "../../game/AlbaSpace/shared/answers.js";
import * as R from "../../game/AlbaSpace/shared/solo/rules.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const bank = JSON.parse(readFileSync(join(root, "game/AlbaSpace/tr/data/questions.ru.json"), "utf8"));
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const right = q => q.type === "NUMBER" ? q.correct : q.options ? q.options.indexOf(q.answers[0]) : q.answers[0];
const wrong = q => q.type === "NUMBER" ? q.max + 999 : q.options ? q.options.findIndex(o => o !== q.answers[0]) : "zzz";

// ---- typed answers: slips are fine, a different thing is not
for (const [value, accepted, ok] of [
  ["Türksat 5A", ["Türksat 6A"], false], ["turksat 6a", ["Türksat 6A"], true], ["тюрксат 6а", ["Тюрксат 6A"], true], ["türksat", ["Türksat 6A"], false],
  ["a", ["Ay"], false], ["ay", ["Ay"], true], ["mart", ["Mars"], false], ["masr", ["Mars"], true], ["rosat", ["RASAT"], false], ["rassat", ["RASAT"], true],
  ["hubbel", ["Hubble"], true], ["curiositi", ["Curiosity"], true], ["oportunity", ["Opportunity"], true], ["gagarin", ["Yuri Gagarin", "gagarin"], true],
  ["IMECE", ["İMECE"], true], ["ımece", ["İMECE"], true], ["", ["Mars"], false], ["джеймс веб", ["джеймс вебб"], true],
]) assert.equal(textMatches(value, accepted), ok, `${value} vs ${accepted}`);

// ---- balance
function play(skill, age, seed, onStep = () => {}) {
  const random = rng(seed), m = R.createMission({ age });
  for (let step = 0; step < 60; step++) {
    const q = R.nextQuestion(m, bank, random);
    assert.equal(q.age, age);
    if (age === "6-8") assert.notEqual(q.type, "TEXT");
    R.answer(m, q, random() < skill ? right(q) : wrong(q));
    onStep(m);
    if (R.afterResult(m, random) === "event") { R.resolveEvent(m, ["perfect", "good", "miss"][Math.floor(random() * 3)]); R.afterEvent(m); }
    while (m.phase === "build") { const list = R.affordable(m); R.build(m, list[Math.floor(random() * list.length)]); }
    assert.ok(m.coins >= 0, "coins never go below zero");
    if (m.phase === "end") return m;
  }
  assert.fail(`a ${skill} player never finished`);
}
const stats = {};
for (const skill of [1, 0.8, 0.6, 0.4, 0]) {
  const runs = []; for (let i = 0; i < 400; i++) runs.push(play(skill, i % 2 ? "6-8" : "9-12", i * 7 + 1).asked);
  runs.sort((a, b) => a - b); stats[skill] = [runs[20], runs[200], runs[380]];
}
console.log("questions to finish (5% / median / 95%):", JSON.stringify(stats));
assert.ok(stats[0.8][1] >= 13 && stats[0.8][1] <= 16, `80% player: ${stats[0.8]}`);
assert.ok(stats[1][0] >= 10, "a perfect player still needs at least 10 questions");
assert.ok(stats[0][2] <= 26, "even a player who never answers right completes the station");

// ---- no repeats inside a mission, and the next mission starts with new questions
{ const ids = []; const m = play(0.5, "6-8", 5, s => ids.push(s.current.id)); assert.equal(new Set(ids).size, ids.length);
  const second = R.createMission({ age: "6-8", seen: m.seen }); for (let i = 0; i < 10; i++) { const q = R.nextQuestion(second, bank, rng(i)); assert.ok(!ids.includes(q.id)); second.phase = "next"; } }

// ---- every bonus changes what it promises
const at = (modules, extra = {}) => Object.assign(R.createMission({ age: "6-8" }), { modules: ["zarya", "unity", ...modules], phase: "question" }, extra);
const ask = (m, topic, good) => { const q = bank.find(x => x.topic === topic && x.age === "6-8" && x.type === "CHOICE"); m.current = { id: q.id, order: [0, 1, 2, 3], removed: [] }; return R.answer(m, q, good ? right(q) : wrong(q)); };
assert.equal(ask(at([]), "PLANETS", true).coins, 100);
assert.equal(ask(at(["cupola"]), "PLANETS", true).coins, 130);
assert.equal(ask(at(["cupola"]), "ROVERS", true).coins, 100);
assert.equal(ask(at(["columbus"]), "TURKISH_SATELLITES", true).coins, 130);
assert.equal(ask(at([]), "PLANETS", false).coins, 40);
assert.equal(ask(at(["tranquility"]), "PLANETS", false).coins, 70);
assert.equal(ask(at([], { streak: 2 }), "ROVERS", true).coins, 130);
assert.equal(ask(at(["kibo"], { streak: 2 }), "ROVERS", true).coins, 160);
assert.equal(ask(at([], { asked: 16 }), "ROVERS", true).coins, 200);
assert.equal(R.priceOf(at([]), "columbus"), 300); assert.equal(R.priceOf(at(["harmony"]), "columbus"), 255);
const event = (type, modules, coins = 200) => R.resolveEvent(at(modules, { coins, event: { type, done: false, coins: 0 } }));
assert.equal(event("storm", []).coins, -50); assert.equal(event("storm", ["zvezda"]).coins, 40); assert.equal(event("storm", [], 20).coins, -20);
assert.equal(event("rocks", ["zvezda"]).coins, -50); assert.equal(event("rocks", ["quest"]).coins, 40);
assert.equal(event("photo", []).coins, 40); assert.equal(event("photo", ["cupola"]).coins, 90);
{ const m = at([], { phase: "build", coins: 500 }); assert.ok(R.build(m, "destiny")); assert.equal(m.hints, 6); assert.ok(!R.build(m, "kibo"), "Kibo needs Harmony first"); }

// ---- hints never remove the right answer
for (const q of bank.filter(x => x.type !== "BOOL")) for (let s = 0; s < 6; s++) {
  const m = R.createMission({ age: q.age }); m.hints = 9; m.current = { id: q.id, order: q.options ? [0, 1, 2, 3] : null, removed: [], range: q.type === "NUMBER" ? [q.min, q.max] : null, clue: 0 };
  const random = rng(s); let used = 0; while (R.useHint(m, q, random)) used++;
  if (q.options) { assert.equal(m.current.removed.length, 2); assert.ok(!m.current.removed.includes(right(q))); }
  if (q.type === "NUMBER") { const [lo, hi] = m.current.range; assert.ok(lo <= q.correct && q.correct <= hi && hi - lo < q.max - q.min, `${q.id} ${lo}..${hi}`); }
  assert.ok(used >= 1, q.id);
}

// ---- saves
{ const m = R.createMission({ age: "9-12" }); R.nextQuestion(m, bank, rng(1)); const back = R.restore(JSON.stringify(m), bank); assert.deepEqual(back, m);
  for (const bad of [null, "", "{", "{}", JSON.stringify({ ...m, v: 0 }), JSON.stringify({ ...m, modules: ["mir"] }), JSON.stringify({ ...m, current: { id: "gone" } }), JSON.stringify({ ...m, coins: null })]) assert.equal(R.restore(bad, bank), null); }
// ---- answering twice pays once
{ const m = at([]); ask(m, "PLANETS", true); const coins = m.coins; const q = bank.find(x => x.id === m.current.id); R.answer(m, q, right(q)); assert.equal(m.coins, coins); }
console.log("SOLO_RULES_OK");
