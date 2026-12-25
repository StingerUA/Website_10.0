import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../../tools/academy/build-questions.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const FILES = { tr: "tr/data/questions.ru.json", en: "en/data/questions.en.json", ru: "ru/data/questions.ru.json" };
const bank = Object.fromEntries(Object.entries(FILES).map(([lang, file]) => [lang, JSON.parse(readFileSync(join(root, "game/AlbaSpace", file), "utf8"))]));
const TOPICS = ["PLANETS", "SATELLITES", "TELESCOPES", "ROVERS", "TURKISH_SATELLITES"];

assert.deepEqual(bank, build(), "question files are out of date: run node tools/academy/build-questions.mjs");
for (const [lang, list] of Object.entries(bank)) {
  assert.equal(list.length, 150);
  assert.equal(new Set(list.map(q => q.id)).size, 150, `${lang}: ids must be unique`);
  assert.equal(new Set(list.map(q => q.text)).size, 150, `${lang}: question texts must be unique`);
  for (const topic of TOPICS) for (const age of ["6-8", "9-12"]) assert.equal(list.filter(q => q.topic === topic && q.age === age).length, 15, `${lang} ${topic} ${age}`);
  list.forEach((q, i) => {
    const at = `${lang}/${q.id}`;
    assert.equal(q.id, bank.tr[i].id, `${at}: same order in every language`);
    assert.ok(q.text && q.explanation && q.explanation.length <= 170, `${at}: explanation length ${q.explanation?.length}`);
    assert.ok(q.text.length <= 125, `${at}: question is too long (${q.text.length})`);
    if (q.type === "CHOICE") {
      assert.equal(q.options.length, 4, at); assert.equal(new Set(q.options).size, 4, `${at}: options must differ`);
      assert.equal(q.answers[0], q.options[0], at);
      q.options.forEach(o => assert.ok(o.length <= 46, `${at}: long option "${o}"`));
      if (q.optionImages) assert.equal(q.optionImages.filter(Boolean).length, 4, `${at}: every picture option needs a picture`);
    } else if (q.type === "BOOL") assert.ok(q.options.length === 2 && q.options.includes(q.answers[0]), at);
    else if (q.type === "NUMBER") {
      assert.ok(q.min < q.correct && q.correct < q.max && q.unit, at);
      const nearest = q.min + Math.round((q.correct - q.min) / q.step) * q.step;
      assert.ok(Math.abs(nearest - q.correct) <= q.tolerance, `${at}: the slider must be able to reach a correct value`);
    } else { assert.equal(q.type, "TEXT", at); assert.equal(q.age, "9-12", `${at}: typed answers are for ages 9-12 only`); assert.ok(q.answers.length, at); }
    for (const img of [q.image, ...(q.optionImages || [])].filter(Boolean)) assert.ok(existsSync(join(root, img)), `${at}: missing ${img}`);
    if (q.model) assert.ok(["sputnik", "gokturk1", "rasat", "sojourner", "opportunity"].includes(q.model), `${at}: only free models may be shown in 3D`);
  });
}
const kinds = {}; bank.tr.forEach(q => kinds[q.type] = (kinds[q.type] || 0) + 1);
console.log("QUESTION_BANK_OK", kinds, "with pictures:", bank.tr.filter(q => q.image || q.optionImages).length);
