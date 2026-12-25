# Alba Space Academy Implementation Plan

**Goal:** ship the solo mission, the 150-question bank and the rebalanced class mode.
**Spec:** docs/superpowers/specs/2026-12-25-alba-space-academy-design.md
**Execution:** inline, one session; push to main at the end.

## Global constraints
- Addresses `/game/AlbaSpace/{tr,en,ru}/*.html` and the three question-file URLs do not change.
- Languages TR, EN, RU everywhere. No answer sent to a class player before the result.
- Live 3D in questions only for: sputnik, gokturk-1, rasat, sojourner, opportunity (free), other pictures are the public atlas renders.

## Review focus
1. localStorage blocked or holding an old save → the mission still starts.
2. WebGL or a model file fails → questions and building still work without 3D.
3. A room created before the update (old question types) → still finishes.
4. Reload in the middle of a mission → continues from the same step.
5. `Türksat 5A` typed for `Türksat 6A`, `a` typed for `Ay` → wrong.

## Tasks
1. **Question bank** — `tools/academy/bank.mjs` (source), `tools/academy/build-questions.mjs` → three localized JSON files. Test: `cloudflare-worker/tests/question-bank.audit.mjs` (150 ids, 30 per topic, 15 per age, options unique, first option correct, images exist, languages aligned).
2. **Solo rules** — `game/AlbaSpace/shared/solo/rules.js`, pure functions `createMission`, `nextQuestion`, `answer`, `buildable`, `build`, `resolveEvent`, `summary`. Test: `solo-rules.test.mjs` (simulated 80 % player finishes in 13–17 questions; 40 % player always finishes; each bonus changes the outcome it names).
3. **Solo mission UI** — `shared/solo/{main,scene,sound,copy}.js`, `solo.css`, `{tr,en,ru}/solo.html`.
4. **Class backend** — choice/true-false answers by index, age group, strict text matching, new prices. Test: `class-questions.test.mjs`.
5. **Class screens** — options, pictures, sliders; phone order; age and pace choice; AR removed.
6. **Entry pages** — academy index and the games catalogue in three languages.
7. **Verify** — full mission in a browser on phone and desktop sizes, class round, all audits, deploy.
