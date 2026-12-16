// AR try-on math: head-pose Procrustes, hand chirality (stone on the back of the hand), One Euro smoothing.
// Run: node scripts/tryon-math.test.mjs
import assert from 'node:assert/strict';
import { similarityTransform, quat, mat3, v3, fingerFrame, OneEuro, OneEuroQuat, worldPointCm, imagePoint } from '../assets/js/tryon/tryon-math.js';
import { FACE_VERTICES, PROCRUSTES_IDS, PROCRUSTES_WEIGHTS } from '../assets/js/tryon/face-geometry.js';

// 1) Procrustes recovers a known pose on the canonical face with noise.
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
const axisAngle = (ax, ang) => { const a = v3.norm(ax), s = Math.sin(ang / 2); return [a[0]*s, a[1]*s, a[2]*s, Math.cos(ang/2)]; };
for (let trial = 0; trial < 50; trial++) {
  const q = axisAngle([rnd()-.5, rnd()-.5, rnd()-.5], (rnd()-.5) * 1.6);
  const s = 8 + rnd() * 20, t = [(rnd()-.5)*400, (rnd()-.5)*600, (rnd()-.5)*50];
  const R = quat.toMatrix(q);
  const src = PROCRUSTES_IDS.map(i => [FACE_VERTICES[i*3], FACE_VERTICES[i*3+1], FACE_VERTICES[i*3+2]]);
  const dst = src.map(p => { const r = mat3.apply(R, p); return [s*r[0]+t[0]+(rnd()-.5)*2, s*r[1]+t[1]+(rnd()-.5)*2, s*r[2]+t[2]+(rnd()-.5)*2]; });
  const fit = similarityTransform(src, dst, PROCRUSTES_WEIGHTS);
  assert.ok(Math.abs(fit.s - s) / s < 0.02, `scale ${fit.s} vs ${s}`);
  assert.ok(quat.angle(fit.q, q) < 0.03, `rotation error ${quat.angle(fit.q, q)}`);
  assert.ok(v3.len(v3.sub(fit.t, t)) < 6, `translation error ${v3.len(v3.sub(fit.t, t))}`);
}
console.log('ok  Procrustes recovers scale/rotation/translation (50 noisy trials)');

// 2) Hand chirality: synthetic RIGHT hand, palm toward camera, fingers up.
const right = [
  [0,0,0], [2.5,2,1.2],[4,3.8,2],[5,5.5,2.5],[5.8,7,2.8],
  [2.6,9,0],[2.9,13,.6],[3,15.5,1.2],[3,17.5,1.8],
  [.6,9.3,0],[.6,13.6,.6],[.6,16.4,1.2],[.6,18.6,1.8],
  [-1.4,8.9,0],[-1.5,12.9,.6],[-1.6,15.4,1.2],[-1.6,17.5,1.8],
  [-3.3,8,0],[-3.6,11.2,.5],[-3.8,13.2,1],[-3.9,14.8,1.5]];
const mirrorX = h => h.map(p => [-p[0], p[1], p[2]]);
const rotY180 = h => h.map(p => [-p[0], p[1], -p[2]]); // turn the hand around: back toward camera
const cases = [
  ['Right palm→camera', right, 'Right', -1],
  ['Left palm→camera', mirrorX(right), 'Left', -1],
  ['Right back→camera', rotY180(right), 'Right', +1],
  ['Left back→camera', rotY180(mirrorX(right)), 'Left', +1],
  ['Right back→camera, no label', rotY180(right), null, +1],
  ['Left palm→camera, no label', mirrorX(right), null, -1],
  ['Right back→camera, WRONG label', rotY180(right), 'Left', +1],
];
for (const [name, hand, label, expectBackZ] of cases) {
  const f = fingerFrame(hand, label, 'ring');
  assert.equal(Math.sign(f.back[2]), expectBackZ, `${name}: back.z=${f.back[2].toFixed(2)} evidence=${f.evidence.toFixed(2)}`);
  assert.ok(Math.abs(v3.dot(f.back, f.dir)) < 1e-6, 'back ⟂ dir');
  assert.ok(f.dir[1] > 0.9, 'dir points to fingertip');
  console.log(`ok  ${name.padEnd(32)} back=${f.back.map(x=>x.toFixed(2))} Ø${(f.diameter*10).toFixed(1)}mm evidence=${f.evidence.toFixed(2)}`);
}

// 3) One Euro: jitter is reduced on a still signal, lag stays small on motion.
const fe = new OneEuro({ minCutoff: 1.2, beta: 0.02 });
let raw = 0, filt = 0, n = 0;
for (let i = 0; i < 300; i++) { const t = i / 30, x = 100 + (rnd()-.5) * 4; const y = fe.filter(x, t); if (i > 30) { raw += (x-100)**2; filt += (y-100)**2; n++; } }
assert.ok(filt < raw * 0.3, `jitter ${Math.sqrt(filt/n).toFixed(2)} vs ${Math.sqrt(raw/n).toFixed(2)}`);
const fm = new OneEuro({ minCutoff: 1.2, beta: 0.02 }); let lagErr = 0;
for (let i = 0; i < 90; i++) { const t = i/30, x = 600 * t; const y = fm.filter(x, t); if (i > 15) lagErr = Math.max(lagErr, x - y); }
assert.ok(lagErr < 25, `lag ${lagErr.toFixed(1)}px at 600px/s`);
console.log(`ok  One Euro: jitter ${Math.sqrt(raw/n).toFixed(2)}→${Math.sqrt(filt/n).toFixed(2)} px, lag ${lagErr.toFixed(1)} px @600 px/s`);
const fq = new OneEuroQuat({ minCutoff: 1, beta: 0.5 }); let qq;
for (let i = 0; i < 60; i++) qq = fq.filter(axisAngle([0,1,0], 0.5), i/30);
assert.ok(quat.angle(qq, axisAngle([0,1,0], .5)) < 1e-3);
console.log('ok  One Euro quaternion converges');

// 4) conversions
assert.deepEqual(imagePoint({x:.5,y:.5,z:0}, 1280, 720), [0, 0, -0]);
assert.deepEqual(worldPointCm({x:.01,y:.02,z:.03}).map(v=>+v.toFixed(6)), [1, -2, -3]);
console.log('ok  coordinate conversions');
