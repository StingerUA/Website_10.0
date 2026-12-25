# Alba Space Academy: design (approved by Nick, 2026-12-25)

**Why.** The academy only worked for a teacher with a class. The main audience is parents with children, and the game is also shown to investors, so a link has to open and play at once.

**Goals**
1. **Solo mission**, no sign-in, 10–15 minutes, hosted by Albamen and Lara, progress kept on the device.
2. **150 questions** (30 per topic, 15 for ages 6–8 and 15 for 9–12) in TR/EN/RU: choices, picture choices, true/false, guess-the-number. Typed answers only for 9–12.
3. **Balance**: a good player (about 80 % right) completes the station in about 15 questions, solo and in class.
4. **Building matters** (solo): the child assembles the real ISS from the site's own free models; every module has its own bonus; events happen between questions.
5. **Look**: question visible at once on a phone, brighter station, sounds, 3D models in questions.
6. **Class mode** stays: new questions, balance, age choice, question first on phones.
7. **AR** is removed from the game and its descriptions until a real one exists.

**Non-goals**: accounts or leaderboards for solo, real AR, Arabic version, voice-over files.
**Anti-goals**: losing, timers or pressure for small children; showing paid 3D models for free (live 3D only for models marked free in the atlas); breaking existing addresses.

**Approaches considered**
- *Solo mission first, class mode upgraded with the same bank* — picked: playable from a link, keeps what works.
- Class first — leaves home players and demos without a game.
- Rebuild everything on one engine — slow, risks the working class mode.

**Builder's calls**: solo uses three.js (vendored on the site) and the ISS module models; class keeps its Babylon.js station. Hero names: Albamen (TR), Albaman (EN), Альбамэн (RU).
