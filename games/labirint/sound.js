/* AR Labirent — all sounds are made in the browser, no audio files. */
let ac = null, out = null, roll = null, muted = false;
export function setMuted(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : .9, ac.currentTime, .03); }
export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .9; out.connect(ac.destination);
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { q = q * .97 + (Math.random() * 2 - 1) * .03; d[i] = q * 7; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); roll = {s, f, g, b};
  }
  if (ac.state !== 'running') ac.resume();
}
export function rolling(v) { if (!roll) return; const t = ac.currentTime; roll.g.gain.setTargetAtTime(Math.min(.5, v * .11), t, .05); roll.f.frequency.setTargetAtTime(190 + v * 150, t, .06); roll.s.playbackRate.setTargetAtTime(.6 + v * .16, t, .06); }
function tone(f0, f1, len, vol, type = 'sine', at = 0) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
function noise(f, q, len, vol, f1 = f) { const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = roll.b; s.playbackRate.value = 2.4; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); }
export function play(e) {
  if (!ac || ac.state !== 'running') return;
  if (e.type === 'hit') { const v = Math.min(1, e.v / 6); tone(1500 + v * 500, 900, .05, .05 + v * .13, 'triangle'); tone(260, 150, .09, .06 + v * .22); }
  else if (e.type === 'star') [0, 7].forEach((s, i) => tone(880 * 2 ** ((s + (e.n - 1) * 3) / 12), 880 * 2 ** ((s + (e.n - 1) * 3) / 12), .42, .16, 'triangle', i * .08));
  else if (e.type === 'key') { tone(1320, 1320, .16, .14, 'triangle'); tone(1760, 1760, .3, .14, 'triangle', .09); noise(300, 2, .5, .5, 120); }
  else if (e.type === 'fall') { tone(520, 70, .6, .26); noise(500, 1, .4, .3, 90); }
  else if (e.type === 'burn') { noise(1600, .7, .55, 1.1, 300); tone(200, 60, .3, .2, 'sawtooth'); }
  else if (e.type === 'port') { tone(300, 1400, .28, .16); noise(500, 1.5, .4, .6, 3000); }
  else if (e.type === 'spawn') tone(420, 260, .12, .08, 'triangle', .42);
  else if (e.type === 'win') [0, 4, 7, 12, 16].forEach((s, i) => tone(523.25 * 2 ** (s / 12), 523.25 * 2 ** (s / 12), .7, .15, 'triangle', i * .09));
}
