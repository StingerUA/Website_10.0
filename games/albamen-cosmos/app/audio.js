// Звуки игры собираются на лету (без файлов); чтение вслух — готовая запись или голос устройства
let ctx = null, out = null, enabled = true, player = null;
const KEY = 'albamen_cosmos_sound';
try { enabled = localStorage.getItem(KEY) !== '0'; } catch {}

export const soundOn = () => enabled;
export function setSound(v) { enabled = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} if (!v) hush(); }

function ready() {
  if (!enabled) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain(); out.gain.value = 0.5;
      const lim = ctx.createDynamicsCompressor(); out.connect(lim); lim.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(freq, at, len, { type = 'sine', vol = 0.3, to = 0, attack = 0.008 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
}
function wind(at, len, from, to, vol = 0.25) {
  const n = Math.floor(ctx.sampleRate * len), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
  s.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
// Мягкие колокольчики в одной тональности (ля мажор, пентатоника), чтобы звуки сочетались
const bell = (f, at, vol = 0.22) => { tone(f, at, 0.7, { vol }); tone(f * 2, at, 0.35, { vol: vol * 0.35 }); tone(f * 3.01, at, 0.16, { vol: vol * 0.15 }); };
const SFX = {
  tap: () => tone(660, 0, 0.07, { vol: 0.16, to: 880 }),
  flip: () => { wind(0, 0.16, 900, 2400, 0.14); tone(494, 0.05, 0.1, { vol: 0.08, type: 'triangle' }); },
  ok: () => { bell(659, 0); bell(880, 0.09); bell(1109, 0.18); },
  no: () => { tone(330, 0, 0.2, { type: 'triangle', vol: 0.2, to: 262 }); tone(247, 0.14, 0.28, { type: 'triangle', vol: 0.18, to: 220 }); },
  hint: () => { bell(1109, 0, 0.12); bell(1319, 0.08, 0.12); bell(1760, 0.16, 0.12); },
  star: () => { [880, 1109, 1319, 1760].forEach((f, i) => bell(f, i * 0.08, 0.18)); wind(0, 0.7, 2500, 7000, 0.05); },
  sticker: () => { [440, 554, 659, 880, 1109, 1319, 1760].forEach((f, i) => bell(f, i * 0.09, 0.2)); [440, 554, 659].forEach(f => tone(f, 0.72, 1.4, { type: 'triangle', vol: 0.1, attack: 0.05 })); },
  level: () => { [554, 659, 880, 1109].forEach((f, i) => bell(f, i * 0.12, 0.2)); },
  fly: () => { wind(0, 0.9, 300, 1800, 0.2); tone(110, 0, 0.8, { type: 'sawtooth', vol: 0.04, to: 220, attack: 0.2 }); },
};
export function sfx(name) { if (ready()) try { SFX[name](); } catch {} }

// ── Чтение вслух ──
const TAG = { tr: 'tr-TR', en: 'en-US', ru: 'ru-RU' };
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
function voiceFor(lang) {
  const list = synth?.getVoices() || [], own = list.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(lang));
  return own.find(v => v.localService) || own[0] || null;
}
export function onVoices(fn) { synth?.addEventListener?.('voiceschanged', fn); }
export const canRead = (lang, recorded) => recorded || !!voiceFor(lang);
export function hush() { if (player) { player.pause(); player = null; } try { synth?.cancel(); } catch {} }
export function play(src, done = () => {}) {
  hush();
  const a = player = new Audio(src), end = () => { if (player === a) player = null; done(); };
  a.onended = end; a.onerror = end; a.play().catch(end);
}
export function read(lang, texts, done = () => {}) {
  hush();
  const voice = voiceFor(lang);
  if (!voice) return done();
  texts.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = TAG[lang]; u.rate = 0.92;
    if (i === texts.length - 1) { u.onend = done; u.onerror = done; }
    synth.speak(u);
  });
}
