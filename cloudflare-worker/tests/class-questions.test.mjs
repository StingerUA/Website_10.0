import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GameRoomDO } from "../game-backend-session.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = file => JSON.parse(readFileSync(join(root, "game/AlbaSpace", file), "utf8"));
const bank = { ru: read("ru/data/questions.ru.json"), tr: read("tr/data/questions.ru.json"), en: read("en/data/questions.en.json") };
const TOPICS = ["PLANETS", "SATELLITES", "TELESCOPES", "ROVERS", "TURKISH_SATELLITES"];
function makeRoom(sets = bank) {
  const map = new Map(), storage = { get: async k => structuredClone(map.get(k)), put: async (k, v) => void map.set(k, structuredClone(v)) };
  const room = new GameRoomDO({ storage }, { DB: { prepare: () => ({ bind: () => ({ run: async () => {} }) }) } });
  room.questions = async locale => structuredClone(sets[locale]);
  let n = 0;
  const call = async (path, user, locale, body) => { const r = await room.fetch(new Request(`https://x${path}`, { method: "POST", headers: { "X-Game-User": JSON.stringify(user), "X-Game-Locale": locale }, body: JSON.stringify(body) })); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.state; };
  return { room, call, cmd: (user, type, payload = {}, locale = "tr") => call("/command", user, locale, { type, payload, requestId: `r${n++}` }) };
}
const T = { id: "teacher" }, A = { id: "a", name: "A" }, B = { id: "b", name: "B" };
async function start(ageGroup, sets) {
  const x = makeRoom(sets);
  const s = await x.call("/init", T, "tr", { roomId: "R", code: "1", mode: "STANDARD", presentationMode: "3D", locale: "tr", ageGroup });
  assert.equal(s.ageGroup, ageGroup || "ALL");
  for (const p of [A, B]) { await x.cmd(p, "JOIN_GAME_ROOM"); await x.cmd(p, "SET_COMPANY_NAME", { name: `Company ${p.id}` }); await x.cmd(p, "SELECT_START_CADETS", { topics: TOPICS.slice(0, 3) }); }
  await x.cmd(T, "START_GAME");
  return x;
}

// ---- age group, no answer leaks, the same order in every language, localized answers
for (const age of ["6-8", "9-12", undefined]) {
  const x = await start(age), kinds = new Set();
  for (let i = 0; i < (age ? 75 : 40); i++) {   // one age has 75 questions: take them all, the order is random
    const s = await x.cmd(T, "START_NEXT_ROUND"), seen = s.currentQuestion, src = bank.tr.find(q => q.id === seen.id); kinds.add(seen.type);
    if (age) assert.equal(seen.age, age);
    if (age === "6-8") assert.notEqual(seen.type, "TEXT");
    for (const [user, locale] of [[A, "tr"], [B, "en"], [T, "ru"]]) {
      const q = (await x.cmd(user, "REQUEST_ROOM_SNAPSHOT", {}, locale)).currentQuestion;
      for (const key of ["answers", "correct", "correctIndex", "tolerance", "acceptedAnswers"]) assert.equal(q[key], undefined, `${key} leaked for ${q.id}`);
      if (user !== T) assert.equal(q.explanation, undefined);
      if (q.options) q.options.forEach((o, k) => assert.equal(bank[locale].find(z => z.id === q.id).options.indexOf(o), src.options.indexOf(seen.options[k]), "options must be in the same order in every language"));
    }
    if (seen.options) {
      const good = seen.options.indexOf(src.answers[0]), bad = (good + 1) % seen.options.length;
      await assert.rejects(x.cmd(A, "SUBMIT_ANSWER", { value: 9 })); await assert.rejects(x.cmd(A, "SUBMIT_ANSWER", { value: "" })); await assert.rejects(x.cmd(A, "SUBMIT_ANSWER", { value: null }));
      const mine = (await x.cmd(A, "SUBMIT_ANSWER", { value: good })).players.find(p => p.company === "Company a"); assert.equal(mine.lastAnswer, src.answers[0]);
      await x.cmd(B, "SUBMIT_ANSWER", { value: String(bad) }, "en");
      await x.cmd(T, "CLOSE_ANSWERS");
      const ru = await x.cmd(T, "REQUEST_ROOM_SNAPSHOT", {}, "ru"), q = bank.ru.find(z => z.id === seen.id), [a, b] = ["Company a", "Company b"].map(c => ru.results.items.find(z => z.company === c));
      assert.equal(ru.results.correct, q.answers[0]); assert.equal(a.answer, q.answers[0]); assert.ok(a.valid && !b.valid && q.options.includes(b.answer)); assert.equal(b.credits, 20);
    } else { await x.cmd(A, "SUBMIT_ANSWER", { value: src.type === "NUMBER" ? src.correct : src.answers[0] }); const s2 = await x.cmd(T, "CLOSE_ANSWERS"); assert.ok(s2.results.items.find(z => z.company === "Company a").valid); }
    await x.cmd(T, "START_STATION_PHASE");
  }
  if (age) assert.ok(kinds.has("CHOICE") && kinds.has("NUMBER"));
}

// ---- 75 questions without a repeat for one age
{ const x = await start("6-8"), ids = new Set(); for (let i = 0; i < 75; i++) { ids.add((await x.cmd(T, "START_NEXT_ROUND")).currentQuestion.id); await x.cmd(T, "CLOSE_ANSWERS"); await x.cmd(T, "START_STATION_PHASE"); } assert.equal(ids.size, 75); }

// ---- a room that was opened before the update still finishes its old question
{ const old = [{ id: "x1", topic: "PLANETS", topicLabel: "P", difficulty: "EASY", type: "TEXT", text: "?", answers: ["Mars"], explanation: "" }];
  const x = await start("9-12"), room = await x.room.load(); delete room.ageGroup; Object.assign(room, { phase: "QUESTION", currentQuestion: old[0], currentQuestionI18n: { tr: old[0], en: old[0], ru: old[0] } }); await x.room.save(room);
  await x.cmd(A, "SUBMIT_ANSWER", { value: "mars" }); await x.cmd(B, "SUBMIT_ANSWER", { value: "Venus" }); const s = await x.cmd(T, "CLOSE_ANSWERS");
  assert.equal(s.ageGroup, "ALL"); assert.deepEqual(s.results.items.map(i => [i.answer, i.valid]), [["mars", true], ["Venus", false]]); }

// ---- balance: a class with one good player finishes a lesson
{ const rounds = [];
  for (let g = 0; g < 14; g++) { const x = await start("9-12"); let seed = g * 97 + 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    game: for (let i = 1; i <= 45; i++) {
      for (const p of [A, B]) { let s = await x.cmd(p, "REQUEST_ROOM_SNAPSHOT"), me = s.players.find(z => z.id === s.viewerPlayerId);
        const recruit = async () => { for (;;) { const act = me.cadets.filter(c => c.status === "ACTIVE"); if (act.length >= me.seatCapacity) return; const t = [...TOPICS].sort((a, b) => act.filter(c => c.topic === a).length - act.filter(c => c.topic === b).length)[0]; s = await x.cmd(p, "RECRUIT_CADET", { topic: t }); me = s.players.find(z => z.id === s.viewerPlayerId); } };
        await recruit(); const type = me.small < 7 && me.credits >= 350 ? "SMALL" : me.large < 3 && me.credits >= 500 ? "LARGE" : null;
        if (type && me.moduleBoughtRound !== s.round) { s = await x.cmd(p, "BUY_MODULE", { type }); if (s.phase === "ENDGAME") { rounds.push(i - 1); break game; } me = s.players.find(z => z.id === s.viewerPlayerId); await recruit(); } }
      const q = (await x.cmd(T, "START_NEXT_ROUND")).currentQuestion, src = bank.tr.find(z => z.id === q.id);
      for (const [p, skill] of [[A, 0.8], [B, 0.5]]) { const ok = rnd() < skill; await x.cmd(p, "SUBMIT_ANSWER", { value: q.options ? (q.options.indexOf(src.answers[0]) + (ok ? 0 : 1)) % q.options.length : q.type === "NUMBER" ? (ok ? src.correct : src.max + 500) : ok ? src.answers[0] : "zzz" }); }
      await x.cmd(T, "CLOSE_ANSWERS"); await x.cmd(T, "START_STATION_PHASE");
    } }
  rounds.sort((a, b) => a - b); console.log("class rounds to finish:", rounds.join(" ")); assert.equal(rounds.length, 14, "every class must finish"); const median = rounds[7]; assert.ok(median >= 13 && median <= 17, `median ${median}`); }

// ---- the browser shows the same prices as the Worker
{ const pick = (file, re) => JSON.stringify(Object.fromEntries([...readFileSync(join(root, file), "utf8").match(re)[1].matchAll(/(\w+)\s*:\s*(\d+)/g)].map(m => [m[1], +m[2]]))); assert.equal(pick("cloudflare-worker/game-backend.js", /const ECON = \{([^}]+)\}/), pick("game/AlbaSpace/shared/engine.js", /const ECON = \{([^}]+)\}/)); }
console.log("CLASS_QUESTIONS_OK");
