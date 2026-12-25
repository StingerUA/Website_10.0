/* Alba Space Academy, solo mission: screens and flow. Rules live in rules.js, the 3D view in scene.js. */
import * as R from "./rules.js?v=20261225a";
import { COPY } from "./copy.js?v=20261225a";
import { play, setSound, unlock } from "./sound.js?v=20261225a";

const lang = COPY[document.documentElement.lang] ? document.documentElement.lang : "tr";
const T = COPY[lang], V = "20261225a", IMG = new URL("./img/", import.meta.url).href;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => esc(o[k]));
const nf = new Intl.NumberFormat(T.speech), any = list => list[Math.floor(Math.random() * list.length)];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode: play without saving */ } } };
const SAVE = "alba-academy-solo", SEEN = "alba-academy-seen", SOUND = "alba-academy-sound";

const root = $("#academy"), panel = $("#panel"), hud = $("#hud"), overlay = $("#overlay"), canvas = $("#sky");
let bank = [], m = null, station = null, stationReady = null, peek = null, justBuilt = null, picked = null, timer = 0, shownCoins = 0;
const q = () => bank.find(x => x.id === m.current.id);
const save = () => { store.set(SAVE, JSON.stringify(m)); store.set(SEEN, JSON.stringify(m.seen)); };
const readSeen = () => { try { const s = JSON.parse(store.get(SEEN) || "[]"); return Array.isArray(s) ? s : []; } catch { return []; } };

/* ---------- 3D ---------- */
async function openStation() {
  if (stationReady) return stationReady;
  return stationReady = (async () => {
    try { const { createStation } = await import(`./scene.js?v=${V}`); station = createStation(canvas, { reduced }); root.classList.add("has-3d"); layout(); new ResizeObserver(layout).observe(panel); addEventListener("resize", layout); }
    catch (error) { console.warn("3D is off:", error); station = null; root.classList.add("no-3d"); }
  })();
}
function layout() {
  if (!station) return;
  const wide = innerWidth > innerHeight && innerWidth >= 760, r = panel.getBoundingClientRect();
  station.layout(wide ? { right: panel.hidden ? 0 : innerWidth - r.left, bottom: 0, top: 0 } : { right: 0, bottom: panel.hidden ? 0 : Math.max(0, innerHeight - r.top - 14), top: 56 });
}
const preloadNext = () => { if (station && m) (window.requestIdleCallback || setTimeout)(() => R.available(m).forEach(id => station.preload(id))); };

/* ---------- building blocks ---------- */
const FACE = { albamen: "albamen-happy", think: "albamen-think", lara: "lara-happy", wow: "lara-wow", hmm: "lara-think" };
const host = (who, text) => `<div class="host"><img src="${IMG}${FACE[who]}.webp?v=${V}" width="96" height="96" alt=""><p>${text}</p></div>`;
const coin = '<i class="coin" aria-hidden="true"></i>';
const moduleThumb = id => `${IMG}mod-${id}.webp?v=${V}`;
function show(html, { focus = "h1,h2", kind = "" } = {}) {
  peek?.dispose(); peek = null; panel.hidden = false; panel.dataset.kind = kind; panel.innerHTML = `<div class="plate">${html}</div>`; panel.scrollTop = 0;
  const f = panel.querySelector(focus); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
  drawHud(); layout();
}
function drawHud() {
  if (!m) { hud.hidden = true; return; }
  hud.hidden = false;
  const n = m.modules.length;
  $("#progress").innerHTML = Object.keys(R.MODULES).map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
  $("#progress").setAttribute("aria-label", fill(T.modules, { n, t: R.TOTAL })); $("#count").textContent = `${n}/${R.TOTAL}`;
  const from = shownCoins, to = m.coins, el = $("#coins"); shownCoins = to; clearInterval(timer);
  if (from === to || reduced) { el.textContent = nf.format(to); return; }
  let i = 0; timer = setInterval(() => { i++; el.textContent = nf.format(Math.round(from + (to - from) * i / 14)); if (i >= 14) clearInterval(timer); }, 36);
}
const voices = () => window.speechSynthesis?.getVoices?.() || [];
const canRead = () => voices().some(v => v.lang.toLowerCase().replace("_", "-").startsWith(lang));
function readAloud(text) { const u = new SpeechSynthesisUtterance(text); u.lang = T.speech; u.voice = voices().find(v => v.lang.toLowerCase().startsWith(lang)) || null; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); }
const hush = () => window.speechSynthesis?.cancel?.();

/* ---------- start ---------- */
function renderStart() {
  const old = R.restore(store.get(SAVE), bank); root.dataset.screen = "start"; hud.hidden = true;
  const resume = old && old.phase !== "end" && old.asked > 0;
  show(`<h1>${esc(T.title)}</h1><p class="lead">${esc(T.lead)}</p>
    ${resume ? `<button class="go" id="resume">${esc(T.resume)}<small>${fill(T.resumeNote, { n: old.modules.length })}</small></button><h2>${esc(T.fresh)}</h2>` : `<h2>${esc(T.age)}</h2>`}
    <div class="ages"><button data-age="6-8"><b>${esc(T.a)}</b><small>${esc(T.aNote)}</small></button><button data-age="9-12"><b>${esc(T.b)}</b><small>${esc(T.bNote)}</small></button></div><p class="note">${esc(T.free)}</p>`, { kind: "start" });
  panel.querySelectorAll("[data-age]").forEach(b => b.onclick = () => { m = R.createMission({ age: b.dataset.age, seen: readSeen() }); shownCoins = 0; enter(renderIntro); });
  const r = $("#resume"); if (r) r.onclick = () => { m = old; shownCoins = m.coins; enter(go); };
}
async function enter(then) {
  unlock(); play("tap"); root.dataset.screen = "play"; show(`<p class="wait">${esc(T.loading)}</p>`, { kind: "wait" });
  await openStation(); if (station) await station.setModules(m.modules);
  then(); if (!station) toast(T.no3d); preloadNext();
}
function renderIntro() {
  show(`${host("albamen", esc(T.intro1))}${host("lara", fill(T.intro2, { n: R.TOTAL }))}<button class="go" id="begin">${esc(T.begin)}</button>`, { focus: "#begin" });
  $("#begin").onclick = () => { play("tap"); m.phase = "next"; go(); };
}

/* ---------- flow ---------- */
function go() {
  if (justBuilt) return renderBuilt();
  if (m.phase === "next" || (m.phase === "question" && !m.current)) { R.nextQuestion(m, bank); preloadNext(); }
  save();
  ({ question: renderQuestion, result: renderQuestion, event: renderEvent, build: renderBuild, end: renderEnd })[m.phase]();
}

/* ---------- question and its result share one screen, so the child sees what changed ---------- */
function renderQuestion() {
  const s = q(), c = m.current, r = m.phase === "result" ? m.result : null; picked = null;
  const order = c.order || [], right = i => s.options[i] === s.answers[0];
  let body = "";
  if (s.options) body = `<div class="options ${s.optionImages ? "pics" : ""} ${s.type === "BOOL" ? "two" : ""}">${order.map((i, n) => {
    const gone = c.removed.includes(i), state = r ? (right(i) ? "right" : r.value === i ? "wrong" : "idle") : gone ? "gone" : "";
    return `<button data-i="${i}" class="${state}" ${r || gone ? "disabled" : ""} ${n < 9 ? `aria-keyshortcuts="${n + 1}"` : ""}>${s.optionImages ? `<img src="${s.optionImages[i]}" alt="" loading="eager">` : ""}<span>${esc(s.options[i])}</span></button>`; }).join("")}</div>`;
  else if (r) body = `<p class="truth ${r.ok ? "right" : ""}">${fill(T.theAnswer, { a: s.type === "NUMBER" ? `${s.correct > 1900 && s.correct < 2100 ? s.correct : nf.format(s.correct)} ${s.unit}` : s.answers[0] })}</p>`;
  else if (s.type === "NUMBER") { const [lo, hi] = c.range, v = lo + Math.round((hi - lo) / 2 / s.step) * s.step; body = `<div class="dial"><output id="value"></output><div class="slide"><button id="less" aria-label="${esc(T.minus)}">−</button><input id="range" type="range" min="${lo}" max="${hi}" step="${s.step}" value="${v}" aria-label="${esc(s.text)}"><button id="more" aria-label="${esc(T.plus)}">+</button></div></div><button class="go" id="send">${esc(T.answer)}</button>`; }
  else body = `${c.clue ? `<p class="letters">${esc(T.letters)} <b>${esc(s.answers[0].slice(0, c.clue))}…</b></p>` : ""}<form id="typed"><input id="word" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="40" placeholder="${esc(T.type)}" aria-label="${esc(T.type)}"><button class="go">${esc(T.answer)}</button></form>`;
  const pic = s.image && !s.optionImages ? `<div class="pic ${s.model ? "live" : ""}" id="pic"><img src="${s.image}" alt=""></div>` : "";
  const tools = r ? "" : `<div class="tools">${canRead() ? `<button id="read" aria-label="${esc(T.read)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg></button>` : ""}${s.type === "BOOL" ? "" : `<button id="hint" ${m.hints && R.canHint(m, s) ? "" : "disabled"} title="${fill(T.hintLeft, { n: m.hints })}">${esc(T.hint)} <b>${m.hints}</b></button>`}</div>`;
  const reward = r ? `<div class="after">${host(r.ok ? any(["albamen", "lara"]) : any(["think", "hmm"]), `<b>${esc(r.ok ? T.right[m.asked % 4] : T.wrong[m.asked % 3])}</b> ${esc(s.explanation)}`)}
    <div class="earned"><strong>+${nf.format(r.coins)}${coin}</strong>${r.parts.length > 1 ? `<ul>${r.parts.map(([k, v]) => `<li>${esc(T.parts[k])} <b>+${v}</b></li>`).join("")}</ul>` : `<span>${esc(T.parts[r.parts[0][0]])}</span>`}</div><button class="go" id="next">${esc(T.next)}</button></div>` : "";
  show(`<div class="ask ${pic ? "with-pic" : ""}"><div><p class="topic t-${s.topic}">${esc(T.topics[s.topic])}</p><h2>${esc(s.text)}</h2>${tools}</div>${pic}</div>${body}${reward}`, { kind: r ? "result" : "question" });
  if (r) { panel.querySelector(".after").setAttribute("role", "status"); requestAnimationFrame(() => panel.querySelector(".after").scrollIntoView({ block: "end", behavior: reduced ? "auto" : "smooth" })); }
  if (s.model && station) import(`./scene.js?v=${V}`).then(async x => { const h = $("#pic"), id = m.current.id; if (!h) return; const p = await x.createPeek(h, s.model, { reduced }); if (!p) return; if (!h.isConnected || m.current.id !== id) return p.dispose(); peek = p; h.classList.add("on"); h.title = T.turn; }).catch(() => {});

  panel.querySelectorAll(".options button:not([disabled])").forEach(b => b.onclick = () => submit(Number(b.dataset.i)));
  if ($("#read")) $("#read").onclick = () => readAloud(`${s.text} ${s.options && !s.optionImages ? order.filter(i => !c.removed.includes(i)).map(i => s.options[i]).join(". ") : ""}`);
  if ($("#hint")) $("#hint").onclick = () => { if (R.useHint(m, s)) { play("hint"); renderQuestion(); save(); } };
  if ($("#range")) { const x = $("#range"), year = s.min > 1900 && s.max < 2100, draw = () => { $("#value").textContent = `${year ? x.value : nf.format(x.value)} ${s.unit}`; x.style.setProperty("--p", `${(x.value - x.min) / (x.max - x.min) * 100}%`); }; x.oninput = draw; $("#less").onclick = () => { x.stepDown(); draw(); }; $("#more").onclick = () => { x.stepUp(); draw(); }; $("#send").onclick = () => submit(Number(x.value)); draw(); }
  if ($("#typed")) $("#typed").onsubmit = e => { e.preventDefault(); const v = $("#word").value.trim(); if (v) submit(v); else $("#word").focus(); };
  if ($("#next")) $("#next").onclick = () => { play("tap"); hush(); const help = m.asked === R.PAY.helpAfter; R.afterResult(m); help ? renderHelp() : go(); };
}
function submit(value) { hush(); const r = R.answer(m, q(), value); play(r.ok ? "right" : "wrong"); setTimeout(() => play("coin"), r.ok ? 420 : 560); save(); renderQuestion(); }
function renderHelp() { save(); show(`${host("albamen", esc(T.helpNow))}<button class="go" id="ok">${esc(T.next)}</button>`, { focus: "#ok" }); $("#ok").onclick = go; }

/* ---------- events ---------- */
function renderEvent() {
  const e = m.event, c = T.events[e.type];
  if (e.done) return renderEventEnd();
  if (e.type === "dock") return renderDock(c);
  station?.frameStation(0.95);
  show(`<h2>${esc(c.title)}</h2>${host("wow", esc(c.say))}`, { kind: "event" });
  play(e.type); const safe = m.modules.includes(e.type === "storm" ? "zvezda" : "quest");
  if (e.type === "storm") station?.storm(safe); if (e.type === "rocks") station?.rocks(safe);
  if (e.type === "photo") { overlay.className = "flash"; setTimeout(() => { overlay.className = ""; }, 700); }
  setTimeout(() => { if (m.event !== e || e.done) return; R.resolveEvent(m); save(); renderEventEnd(); if (e.coins > 0) play("coin"); }, reduced ? 900 : e.type === "photo" ? 1900 : 3600);
}
function renderEventEnd() {
  const e = m.event, c = T.events[e.type], text = e.type === "dock" ? c[e.score] : e.helped ? c.helped : e.coins === 0 ? c.calm : c.hurt;
  show(`<h2>${esc(c.title)}</h2>${host(e.type === "dock" || e.helped || e.type === "photo" ? "lara" : "think", esc(text))}${e.coins ? `<div class="earned ${e.coins < 0 ? "minus" : ""}"><strong>${e.coins > 0 ? "+" : "−"}${Math.abs(e.coins)}${coin}</strong></div>` : ""}<button class="go" id="next">${esc(T.next)}</button>`, { kind: "event", focus: "#next" });
  $("#next").onclick = () => { play("tap"); R.afterEvent(m); go(); };
}
function renderDock(c) {
  const finish = station?.cargo(); play("ship");
  show(`<h2>${esc(c.title)}</h2>${host("wow", esc(c.say))}<div class="aim" id="aim"><i class="ring"></i><i class="cross" id="cross"></i></div><button class="go" id="dock">${esc(c.act)}</button>`, { kind: "event", focus: "#dock" });
  const cross = $("#cross"), t0 = performance.now(), speed = m.age === "6-8" ? 0.75 : 1.1, pos = t => [Math.sin(t * 1.9 * speed) * 0.9, Math.sin(t * 1.23 * speed + 0.9) * 0.55]; let raf, at = [1, 1];
  (function move(now = t0) { at = pos((now - t0) / 1000); cross.style.transform = `translate(${at[0] * 100}px,${at[1] * 62}px)`; raf = requestAnimationFrame(move); })(performance.now());
  $("#dock").onclick = () => { cancelAnimationFrame(raf); const d = Math.hypot(at[0] * 100, at[1] * 62), score = d < 20 ? "perfect" : d < 48 ? "good" : "miss"; $("#dock").disabled = true; $("#aim").classList.add(score); finish?.(score); play("dock"); R.resolveEvent(m, score); save(); setTimeout(() => { renderEventEnd(); play("coin"); }, reduced ? 500 : 1600); };
}

/* ---------- building ---------- */
function renderBuild() {
  const list = R.available(m).sort((a, b) => R.priceOf(m, a) - R.priceOf(m, b)), can = R.affordable(m); if (!can.includes(picked)) picked = null;
  show(`<h2>${esc(T.buildTitle)}</h2>${host("lara", esc(T.buildSay))}<div class="shop">${list.map(id => `<button data-m="${id}" aria-pressed="${picked === id}" ${can.includes(id) ? "" : "disabled"}><img src="${moduleThumb(id)}" alt="" width="96" height="72"><span><b>${esc(T.mod[id][0])}</b><small>${esc(T.mod[id][1])}</small></span><em>${R.priceOf(m, id)}${coin}</em></button>`).join("")}</div><div class="row"><button class="plain" id="later">${esc(T.later)}</button><button class="go" id="build" disabled></button></div>`, { kind: "build" });
  const go2 = $("#build"), mark = () => { panel.querySelectorAll("[data-m]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === picked))); go2.disabled = !picked; go2.innerHTML = fill(T.buildIt, { p: picked ? R.priceOf(m, picked) : "…" }); };
  panel.querySelectorAll("[data-m]:not([disabled])").forEach(b => b.onclick = () => { picked = b.dataset.m; play("tap"); station?.preview(picked); mark(); });
  if (can.length === 1) { picked = can[0]; station?.preview(picked); } mark();
  $("#later").onclick = () => { play("tap"); station?.preview(null); R.skipBuild(m); go(); };
  go2.onclick = async () => { const id = picked; if (!R.build(m, id)) return; justBuilt = id; save(); drawHud(); show(`<p class="wait">${esc(T.mod[id][0])}…</p>`, { kind: "wait" }); play("fly"); if (station) { try { await station.dock(id); } catch { /* the model did not load: the module still counts */ } } play("dock"); renderBuilt(); };
}
function renderBuilt() {
  const id = justBuilt, [name, power, fact] = T.mod[id];
  const left = m.phase === "next" ? R.nextPrice(m) - m.coins : 0;
  show(`<h2>${fill(T.docked, { m: name })}</h2><div class="card"><img src="${moduleThumb(id)}" alt="" width="200" height="150"><div><p class="power">${esc(power)}</p><p>${esc(fact)} ${fill(T.launched, { y: R.MODULES[id].year })}</p></div></div>${left > 0 ? `<p class="note">${fill(T.toNext, { n: left })}</p>` : ""}<button class="go" id="next">${esc(T.next)}</button>`, { focus: "#next", kind: "built" });
  $("#next").onclick = () => { play("tap"); justBuilt = null; go(); };
}

/* ---------- finale ---------- */
function renderEnd() {
  const s = R.summary(m), best = Object.entries(m.topics).filter(([, t]) => t.asked).sort((a, b) => b[1].correct / b[1].asked - a[1].correct / a[1].asked || b[1].correct - a[1].correct)[0];
  if (!m.minutes) m.minutes = s.minutes; save(); station?.finale(); play("finale");
  show(`<div class="stars" role="img" aria-label="${fill(T.stars, { n: s.stars })}">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= s.stars ? "on" : ""}"><path d="M12 2.2l3 6.3 6.8.9-5 4.8 1.3 6.9L12 17.7l-6.1 3.4 1.3-6.9-5-4.8 6.8-.9z"/></svg>`).join("")}</div><h2>${esc(T.endTitle)}</h2>${host("albamen", esc(T.endSay))}
    <dl class="stats"><div><dt>${esc(T.statRight)}</dt><dd>${s.correct}/${s.asked}</dd></div><div><dt>${esc(T.statStreak)}</dt><dd>${s.bestStreak}</dd></div><div><dt>${esc(T.statTime)}</dt><dd>${fill(T.minutes, { n: m.minutes })}</dd></div></dl>${best && best[1].correct ? `<p class="note">${fill(T.best, { t: T.topics[best[0]] })}</p>` : ""}
    <button class="go" id="again">${esc(T.again)}</button><a class="plain" href="${T.iss}">${esc(T.explore)}</a>`, { kind: "end" });
  $("#again").onclick = () => { store.set(SAVE, null); location.reload(); };
}

function toast(text) { const t = $("#toast"); t.textContent = text; t.hidden = false; setTimeout(() => { t.hidden = true; }, 5200); }
function drawSound() { const off = store.get(SOUND) === "0", b = $("#sound"); setSound(!off); b.setAttribute("aria-label", off ? T.soundOn : T.soundOff); b.classList.toggle("off", off); }

/* ---------- boot ---------- */
document.addEventListener("keydown", e => {
  if (e.target.matches?.("input") || e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key); if (n >= 1 && n <= 4) panel.querySelectorAll(".options button")[n - 1]?.click();
});
$("#sound").onclick = () => { unlock(); store.set(SOUND, store.get(SOUND) === "0" ? "1" : "0"); drawSound(); play("tap"); };
$("#exit").setAttribute("aria-label", T.exit); $("#coinbox").setAttribute("title", T.coins); drawSound();
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
async function boot() {
  try { const r = await fetch(`${T.bank}?v=${V}`); if (!r.ok) throw new Error(r.status); bank = await r.json(); renderStart(); }
  catch (error) { console.warn(error); show(`<h2>${esc(T.failed)}</h2><button class="go" id="retry">${esc(T.retry)}</button>`); $("#retry").onclick = boot; }
}
boot();
