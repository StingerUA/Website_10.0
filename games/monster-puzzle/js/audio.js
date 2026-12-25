// Звуки и музыка синтезируются на лету, файлов нет.
let ctx = null, out = null, sfx = true, musicOn = false, timer = 0, bar = 0;
const N = [0, 3, 5, 7, 10, 12, 15, 17]; // пентатоника
function init() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume();
  return true;
}
function tone(f, { type = 'sine', d = 0.15, v = 0.12, to = 0, at = 0, a = 0.005 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
}
let noiseBuf = null;
function noise({ d = 0.3, v = 0.12, from = 800, to = 2400, q = 1.2, at = 0 } = {}) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const c = noiseBuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d);
}
const S = {
  click: () => tone(520, { d: 0.06, v: 0.07, to: 640 }),
  walk: () => tone(300 + Math.random() * 50, { d: 0.09, v: 0.08, to: 470 }),
  bump: () => tone(140, { type: 'triangle', d: 0.13, v: 0.14, to: 90 }),
  select: () => { tone(440, { d: 0.08, v: 0.08 }); tone(660, { d: 0.1, v: 0.08, at: 0.06 }); },
  crystal: () => [587, 880, 1175].forEach((f, i) => tone(f, { type: i === 2 ? 'triangle' : 'sine', d: 0.16 + i * 0.07, v: 0.13, at: i * 0.07 })),
  crate: () => noise({ d: 0.22, v: 0.16, from: 260, to: 190, q: 2 }),
  fill: () => { noise({ d: 0.2, v: 0.14, from: 300, to: 160, q: 2 }); tone(110, { type: 'triangle', d: 0.25, v: 0.22, to: 60, at: 0.2 }); },
  melt: () => { noise({ d: 0.5, v: 0.14, from: 700, to: 3800 }); tone(220, { type: 'sawtooth', d: 0.25, v: 0.05, to: 520 }); },
  light: () => { noise({ d: 0.4, v: 0.14, from: 400, to: 1500 }); tone(392, { d: 0.4, v: 0.08, at: 0.08 }); },
  freeze: () => [988, 1319, 1760].forEach((f, i) => tone(f, { type: 'triangle', d: 0.22, v: 0.08, at: i * 0.06 })),
  grow: () => [392, 494, 587, 784].forEach((f, i) => tone(f, { d: 0.18, v: 0.1, at: i * 0.055 })),
  zap: () => { for (let i = 0; i < 4; i++) tone(300 + Math.random() * 900, { type: 'square', d: 0.05, v: 0.05, at: i * 0.045 }); tone(880, { d: 0.3, v: 0.08, at: 0.18 }); },
  smash: () => { noise({ d: 0.3, v: 0.3, from: 500, to: 120, q: 0.8 }); tone(90, { type: 'triangle', d: 0.25, v: 0.25, to: 50 }); },
  lens: () => { tone(1400, { type: 'sawtooth', d: 0.28, v: 0.05, to: 300 }); tone(740, { d: 0.35, v: 0.1, at: 0.2 }); },
  grab: () => tone(260, { d: 0.28, v: 0.14, to: 700 }),
  dive: () => { tone(620, { d: 0.25, v: 0.12, to: 180 }); tone(240, { d: 0.25, v: 0.12, to: 720, at: 0.3 }); },
  clear: () => { noise({ d: 0.45, v: 0.08, from: 900, to: 5200 }); [880, 1175, 1568].forEach((f, i) => tone(f, { d: 0.3, v: 0.06, at: i * 0.07 })); },
  reveal: () => { tone(1250, { d: 0.35, v: 0.12 }); tone(1250, { d: 0.35, v: 0.05, at: 0.24 }); tone(1250, { d: 0.35, v: 0.02, at: 0.48 }); },
  fade: () => tone(700, { d: 0.35, v: 0.07, to: 260 }),
  print: () => { for (let i = 0; i < 6; i++) tone(500 + (i % 2) * 140 + i * 30, { type: 'square', d: 0.05, v: 0.03, at: i * 0.055 }); tone(660, { d: 0.15, v: 0.09, at: 0.36 }); },
  swap: () => { tone(330, { d: 0.45, v: 0.12, to: 990 }); tone(990, { d: 0.45, v: 0.08, to: 330 }); },
  portal: () => [440, 554, 659, 880].forEach((f, i) => tone(f, { d: 0.45, v: 0.07, at: i * 0.05 })),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { type: 'triangle', d: 0.34, v: 0.14, at: i * 0.11 })),
  star: () => tone(1047 + Math.random() * 40, { type: 'triangle', d: 0.3, v: 0.12, to: 1568 }),
  buy: () => { tone(784, { d: 0.12, v: 0.1 }); tone(1175, { d: 0.25, v: 0.1, at: 0.1 }); }
};
export const play = n => { if (sfx && S[n] && init()) S[n](); };
export const setSfx = v => { sfx = v; };
export function setMusic(v) {
  musicOn = v; clearInterval(timer); if (!v || !init()) return;
  const roots = [220, 174.6, 196, 164.8];
  const tick = () => {
    if (!musicOn || document.hidden) return; const r = roots[bar % 4];
    for (const m of [0.5, 1, 1.5]) tone(r * m, { d: 5.4, v: 0.028, a: 1.6 });
    for (let i = 0; i < 6; i++) if (Math.random() < 0.7) tone(220 * Math.pow(2, N[(Math.random() * N.length) | 0] / 12) * 2, { d: 1.3, v: 0.022, at: i * 0.8 + Math.random() * 0.08, a: 0.02 });
    bar++;
  };
  tick(); timer = setInterval(tick, 4800);
}
export const unlock = () => { if ((sfx || musicOn) && init() && musicOn && !timer) setMusic(true); };
