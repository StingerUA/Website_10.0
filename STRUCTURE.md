# AlbaSpace Game Structure

## Runtime

- `game/AlbaSpace/ru/` — Russian static game entry points (`index.html`, `teacher.html`, `player.html`, `classroom.html`, `anchors.html`).
- `game/AlbaSpace/*/solo.html` + `game/AlbaSpace/shared/solo/` — solo mission (no sign-in): `rules.js` pure rules, `scene.js` 3D ISS, `main.js` screens, `copy.js` texts.
- `tools/academy/` — question bank source; run `node tools/academy/build-questions.mjs` after editing it.
- `game/AlbaSpace/shared/answers.js` — answer checking shared by the browser and the Worker; `class-question.js` — question view of the class mode.
- `game/AlbaSpace/tr/` — Turkish static mirror with localized UI and question database.
- `assets/js/worker-auth.js` and account-menu templates — site-wide browser auth bridge and email/Google account UI.
- `game/AlbaSpace/*/assets/js/engine.js` — immutable game constants, topics, economy and ranking helpers.
- `game/AlbaSpace/*/assets/js/game-client.js` — API requests, OAuth token fragment consumption, SSE subscription and polling fallback.
- `player.js` — Player state projection, answer input and station controls.
- `teacher.js` — Teacher room lifecycle, question controls, station readiness and ranking.
- `classroom.js` — projected classroom scoreboard.
- `station-3d.js` — procedural Babylon.js station renderer and camera lifecycle.
- `ar-mode.js` — mobile camera/QR anchor fallback.
- `cloudflare-worker/worker-auth.index.js` — auth/session API and game route gateway.
- `cloudflare-worker/game-backend.js` — Durable Object game room state machine and D1 persistence.

## State contract

The Worker owns authoritative room state. Frontends receive role-filtered snapshots with `version`, `phase`, `round`, `currentQuestion`, `players`, and optional results. Frontends may keep local drafts and camera state, but commands go through the Worker and are idempotent by `requestId`.

## Compatibility constraints

Keep static hosting paths, the existing Worker endpoint, API request shapes, D1 schema, Durable Object binding, and RU/TR file parity. Procedural meshes are preferred over adding large binary assets.

## Restaurant AR menu

The restaurant experience is isolated at `/ar-restaurant/` (TR, login required) and `/rus/ar-restaurant/` (RU, guest) because the shared site loader injects preloaders, audio controls and fullscreen wrappers around every `model-viewer`. The page owns its own lifecycle and uses the same Three.js r128 engine family as the ISS Orbital Explorer.

| Layer | File | Responsibility |
|---|---|---|
| Entry UI | `ar-restaurant/index.html`, `rus/ar-restaurant/index.html` | Canvas, HUD, dish sheet, ingredients panel, menu, AR dialog, auth gate |
| Visual system | `assets/css/restaurant-explorer.css` | Dark glass HUD shared with the ISS explorer, responsive phone/desktop layouts |
| Viewer engine | `assets/js/restaurant-explorer.js` | Three.js scene, smooth orbit, zoom, HD (4K) swap, ingredients mode (hologram shell, exploded layers, pins), lazy model-viewer for AR, auth gate |
| Menu + ingredient data | `assets/js/restaurant-explorer-data.js` | Dishes, prices, models, ingredients (amount, kcal, allergens, 3D shape or real mesh match) in TR/RU/EN |
| 3D content | `assets/models/restaurant/ar/*.glb` (2K, AR) and `assets/models/restaurant/*.glb` (4K originals for HD) | Dish models; the döner kebab GLTF has separate meshes per ingredient |
| Legacy | `assets/js/restaurant-model-viewer-core.js` | Old model-viewer menu; no page loads it, kept only as the reference catalogue for `scripts/restaurant-next.test.mjs` |
