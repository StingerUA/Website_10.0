/* Alba Space Academy, solo mission: every sound is synthesised, so there is nothing to download. */
let ctx, out, on = true, noiseBuffer;
export function setSound(value) { on = value; if (out) out.gain.value = on ? 0.5 : 0; }
export function unlock() { if (ctx) return ctx.resume?.(); const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination); }
function tone(f, at = 0, len = 0.18, { type = "sine", gain = 0.25, to } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.03);
}
function noise(at, len, { from = 400, to = 400, gain = 0.3, q = 0.8 } = {}) {
  if (!noiseBuffer) { noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuffer; s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + len * 0.25); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len + 0.05);
}
const SOUNDS = {
  tap: () => tone(520, 0, 0.07, { type: "triangle", gain: 0.12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.075, 0.34, { type: "triangle", gain: 0.2 })),
  wrong: () => { tone(330, 0, 0.22, { gain: 0.18 }); tone(262, 0.16, 0.34, { gain: 0.18 }); },
  coin: () => { tone(988, 0, 0.08, { type: "square", gain: 0.05 }); tone(1319, 0.07, 0.22, { type: "square", gain: 0.05 }); },
  hint: () => [880, 1175].forEach((f, i) => tone(f, i * 0.09, 0.25, { gain: 0.14 })),
  fly: () => noise(0, 2.2, { from: 180, to: 620, gain: 0.16 }),
  dock: () => { tone(110, 0, 0.5, { gain: 0.5, to: 48 }); noise(0, 0.2, { from: 1800, to: 500, gain: 0.25 }); [392, 523, 659].forEach((f, i) => tone(f, 0.18 + i * 0.1, 0.5, { type: "triangle", gain: 0.15 })); },
  storm: () => { noise(0, 3.6, { from: 300, to: 1500, gain: 0.3, q: 0.5 }); [0, 0.5, 1].forEach(t => tone(740, t, 0.22, { type: "square", gain: 0.04 })); },
  rocks: () => { for (let i = 0; i < 9; i++) noise(i * 0.16, 0.12, { from: 2600 - i * 130, to: 700, gain: 0.2 }); },
  photo: () => { noise(0, 0.06, { from: 3500, to: 2500, gain: 0.4 }); noise(0.12, 0.07, { from: 2400, to: 1800, gain: 0.35 }); },
  ship: () => { noise(0, 2.4, { from: 500, to: 160, gain: 0.14 }); [660, 660].forEach((f, i) => tone(f, i * 0.28, 0.14, { gain: 0.1 })); },
  finale: () => { [523, 523, 523, 698, 880, 784, 698, 880, 1047].forEach((f, i) => tone(f, [0, .13, .26, .4, .72, 1.02, 1.18, 1.34, 1.56][i], i > 7 ? 1.4 : 0.32, { type: "triangle", gain: 0.2 })); [262, 349, 440].forEach(f => tone(f, 1.56, 1.8, { gain: 0.1 })); },
};
export function play(name) { if (!on || !ctx) return; try { SOUNDS[name]?.(); } catch { /* sound is optional */ } }
