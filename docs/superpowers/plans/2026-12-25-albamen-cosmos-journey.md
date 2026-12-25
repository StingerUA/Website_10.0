# ALBAMEN Cosmos Journey Implementation Plan

**Goal:** Turn the ALBAMEN Cosmos quiz into a journey game without losing addresses or progress.
**Architecture:** Plain ES modules in `games/albamen-cosmos/app/`, content as JSON per language in `content/`, progress rules as pure functions in `app/progress.js` shared by the page and the API Worker.
**Tech Stack:** vanilla JS, WebAudio, Cloudflare Worker + D1, `node --test`.
**Spec:** `docs/superpowers/specs/2026-12-25-albamen-cosmos-journey-design.md`

## Global Constraints
- Page addresses and `localStorage` key `albamen_cosmos_state_<uid>` stay.
- Hero: Albamen (TR), Albaman (EN), Альбамэн (RU).
- No ElevenLabs spend beyond the monthly limit.

## Review Focus
- Old v1 progress opens with the same XP, solved questions, cards and achievements.
- Two devices with different progress merge without losing or doubling XP.
- A guest who signs in keeps the first topic's stars.
- Private mode / blocked storage: the game still plays.
- Slow or failed API: the game opens and saves locally.

## Tasks
- [ ] 1. Unpack code and data to files; shuffled options, XP once per question, solved stays solved, guest first topic. Test: `tests/progress.test.mjs`. Deploy.
- [ ] 2. `app/progress.js`: `normalize(raw)`, `merge(a,b)`, `totalXp(s)`, `answer(s,id,ok,xp,now)`, `card(s,id,status,now)`, `gameWon(s,cid,score,now)`, `stopStars(s,topic)`, `pickRound(s,ids,n,rng)`, `shuffle(a,rng)`.
- [ ] 3. Content: `content/meta.json`, `content/{tr,en,ru}.json`; 15 topics × 10 questions × 10 cards; check script (one correct option, no length tell, every image exists).
- [ ] 4. Map, stop, cards, quiz, album, log screens. Browser run-through on 390 and 1280 px.
- [ ] 5. Mini-games: `app/games.js` with `order`, `catch`, `pairs`.
- [ ] 6. `app/audio.js`: synthesized effects, read-aloud (mp3 if present, device voice otherwise).
- [ ] 7. API `GET/PUT /api/cosmos/progress` in `cloudflare-worker/cosmos-progress-backend.js`, table `cosmos_progress(user_id, state_json, updated_at)`.
- [ ] 8. Deploy, check live in TR/EN/RU.
