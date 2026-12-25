// Builds the three localized question files of Alba Space Academy from bank-a.mjs and bank-b.mjs.
// Run from the repository root: node tools/academy/build-questions.mjs
import { writeFileSync } from "node:fs";
import A from "./bank-a.mjs";
import B from "./bank-b.mjs";
import D from "./dictionary.mjs";

const OUT = { tr: "game/AlbaSpace/tr/data/questions.ru.json", en: "game/AlbaSpace/en/data/questions.en.json", ru: "game/AlbaSpace/ru/data/questions.ru.json" };
const TOPIC = {
  P: ["PLANETS", "🟣 Gezegenler", "🟣 Planets", "🟣 Планеты"],
  S: ["SATELLITES", "🔵 Uydular", "🔵 Satellites", "🔵 Спутники"],
  T: ["TELESCOPES", "🟢 Teleskoplar", "🟢 Telescopes", "🟢 Телескопы"],
  R: ["ROVERS", "🟠 Mars gezginleri", "🟠 Mars rovers", "🟠 Марсоходы"],
  K: ["TURKISH_SATELLITES", "🟡 Türk uyduları", "🟡 Turkish satellites", "🟡 Турецкие спутники"],
};
const LEVEL = { E: "EASY", N: "NORMAL", H: "HARD" };
const YESNO = { tr: ["Doğru", "Yanlış"], en: ["True", "False"], ru: ["Правда", "Неправда"] };
const TYPE = { C: "CHOICE", B: "BOOL", N: "NUMBER", T: "TEXT" };

export function build() {
  const out = { tr: [], en: [], ru: [] };
  for (const [age, bank] of [["6-8", A], ["9-12", B]]) for (const [id, t, level, type, data, ...texts] of bank) {
    ["tr", "en", "ru"].forEach((lang, i) => {
      const [text, explanation, extra] = texts[i];
      const q = { id, topic: TOPIC[t][0], topicLabel: TOPIC[t][i + 1], age, difficulty: LEVEL[level], type: TYPE[type], text, explanation };
      if (data.img) { q.image = D[data.img].img; if (D[data.img].free) q.model = data.img; }
      if (type === "C") {
        q.options = data.keys ? data.keys.map(k => D[k][lang]) : extra;
        if (data.pics) q.optionImages = data.keys.map(k => D[k].img);
        q.answers = [q.options[0]];
      }
      if (type === "B") { q.options = YESNO[lang]; q.answers = [q.options[data.ok ? 0 : 1]]; }
      if (type === "N") Object.assign(q, { correct: data.n, tolerance: data.tol, min: data.min, max: data.max, step: data.step, unit: extra });
      if (type === "T") q.answers = [...new Set([D[data.ans][lang], D[data.ans].tr, D[data.ans].en, D[data.ans].ru, ...(data.also || [])])];
      out[lang].push(q);
    });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = build();
  for (const lang of Object.keys(OUT)) writeFileSync(OUT[lang], "[\n" + out[lang].map(q => JSON.stringify(q)).join(",\n") + "\n]\n");
  console.log("questions:", out.tr.length);
}
