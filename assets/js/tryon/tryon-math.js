/* AlbaSpace AR Try-On — pure math (no DOM, no Three.js; unit-tested in Node).
 *
 * Axes used everywhere in the try-on engine (“camera space”):
 *   x → image right, y → up, z → toward the camera (right-handed, like Three.js).
 * MediaPipe image landmarks (x, y in 0…1, y down, z away from camera) are
 * converted with imagePoint(); MediaPipe world landmarks (metres, y down,
 * z away) with worldPointCm().
 */

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* --------------------------------------------------------------- vectors */
export const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  scale: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};

/** MediaPipe normalized landmark → camera-space pixels (origin = frame centre). */
export function imagePoint(lm, width, height) {
  return [lm.x * width - width / 2, height / 2 - lm.y * height, -(lm.z || 0) * width];
}
/** MediaPipe world landmark (metres) → camera-space centimetres. */
export function worldPointCm(lm) {
  return [lm.x * 100, -lm.y * 100, -lm.z * 100];
}

/* -------------------------------------------------------------- quaternions */
export const quat = {
  normalize(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  /** [x, y, z, w] → row-major 3×3 */
  toMatrix(q) {
    const [x, y, z, w] = q;
    return [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)
    ];
  },
  fromBasis(xAxis, yAxis, zAxis) {
    // Columns are the basis vectors (row-major m[r*3+c]).
    const m00 = xAxis[0], m01 = yAxis[0], m02 = zAxis[0];
    const m10 = xAxis[1], m11 = yAxis[1], m12 = zAxis[1];
    const m20 = xAxis[2], m21 = yAxis[2], m22 = zAxis[2];
    const tr = m00 + m11 + m22;
    let x, y, z, w;
    if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); w = 0.25 / s; x = (m21 - m12) * s; y = (m02 - m20) * s; z = (m10 - m01) * s; }
    else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
    else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
    else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
    return quat.normalize([x, y, z, w]);
  },
  slerp(a, b, t) {
    let [bx, by, bz, bw] = b;
    let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (cos < 0) { cos = -cos; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    if (cos > 0.9995) return quat.normalize([a[0] + (bx - a[0]) * t, a[1] + (by - a[1]) * t, a[2] + (bz - a[2]) * t, a[3] + (bw - a[3]) * t]);
    const theta = Math.acos(cos), sin = Math.sin(theta);
    const wa = Math.sin((1 - t) * theta) / sin, wb = Math.sin(t * theta) / sin;
    return [a[0] * wa + bx * wb, a[1] * wa + by * wb, a[2] * wa + bz * wb, a[3] * wa + bw * wb];
  },
  angle(a, b) {
    const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
    return 2 * Math.acos(Math.min(1, d));
  },
  rotate(q, v) { const m = quat.toMatrix(q); return mat3.apply(m, v); }
};

export const mat3 = {
  apply: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]
};

/* ------------------------------------------------ 4×4 symmetric eigenvector */
function largestEigenvector4(N) {
  // Cyclic Jacobi rotations; N is a 4×4 symmetric matrix as an array of rows.
  const a = N.map((row) => row.slice());
  const V = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (let sweep = 0; sweep < 40; sweep++) {
    let off = 0;
    for (let p = 0; p < 3; p++) for (let q = p + 1; q < 4; q++) off += a[p][q] * a[p][q];
    if (off < 1e-20) break;
    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 4; q++) {
        if (Math.abs(a[p][q]) < 1e-18) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < 4; k++) {
          const akp = a[k][p], akq = a[k][q];
          a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < 4; k++) {
          const apk = a[p][k], aqk = a[q][k];
          a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < 4; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  let best = 0;
  for (let i = 1; i < 4; i++) if (a[i][i] > a[best][best]) best = i;
  return [V[0][best], V[1][best], V[2][best], V[3][best]];
}

/**
 * Weighted similarity transform (Horn 1987, unit quaternions):
 * finds s, R, t minimising Σ wᵢ |dstᵢ − (s·R·srcᵢ + t)|².
 * Returns { s, q:[x,y,z,w], R (row-major 3×3), t:[x,y,z], rms }.
 */
export function similarityTransform(src, dst, weights) {
  const n = src.length;
  let W = 0; const cs = [0, 0, 0], cd = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const w = weights ? weights[i] : 1; W += w;
    for (let k = 0; k < 3; k++) { cs[k] += w * src[i][k]; cd[k] += w * dst[i][k]; }
  }
  for (let k = 0; k < 3; k++) { cs[k] /= W; cd[k] /= W; }
  let Sxx = 0, Sxy = 0, Sxz = 0, Syx = 0, Syy = 0, Syz = 0, Szx = 0, Szy = 0, Szz = 0, srcVar = 0;
  for (let i = 0; i < n; i++) {
    const w = weights ? weights[i] : 1;
    const a0 = src[i][0] - cs[0], a1 = src[i][1] - cs[1], a2 = src[i][2] - cs[2];
    const b0 = dst[i][0] - cd[0], b1 = dst[i][1] - cd[1], b2 = dst[i][2] - cd[2];
    Sxx += w * a0 * b0; Sxy += w * a0 * b1; Sxz += w * a0 * b2;
    Syx += w * a1 * b0; Syy += w * a1 * b1; Syz += w * a1 * b2;
    Szx += w * a2 * b0; Szy += w * a2 * b1; Szz += w * a2 * b2;
    srcVar += w * (a0 * a0 + a1 * a1 + a2 * a2);
  }
  const N = [
    [Sxx + Syy + Szz, Syz - Szy, Szx - Sxz, Sxy - Syx],
    [Syz - Szy, Sxx - Syy - Szz, Sxy + Syx, Szx + Sxz],
    [Szx - Sxz, Sxy + Syx, -Sxx + Syy - Szz, Syz + Szy],
    [Sxy - Syx, Szx + Sxz, Syz + Szy, -Sxx - Syy + Szz]
  ];
  const e = largestEigenvector4(N); // (w, x, y, z)
  const q = quat.normalize([e[1], e[2], e[3], e[0]]);
  const R = quat.toMatrix(q);
  let num = 0;
  for (let i = 0; i < n; i++) {
    const w = weights ? weights[i] : 1;
    const a = mat3.apply(R, [src[i][0] - cs[0], src[i][1] - cs[1], src[i][2] - cs[2]]);
    num += w * (a[0] * (dst[i][0] - cd[0]) + a[1] * (dst[i][1] - cd[1]) + a[2] * (dst[i][2] - cd[2]));
  }
  const s = srcVar > 0 ? num / srcVar : 1;
  const rc = mat3.apply(R, cs);
  const t = [cd[0] - s * rc[0], cd[1] - s * rc[1], cd[2] - s * rc[2]];
  let err = 0;
  for (let i = 0; i < n; i++) {
    const w = weights ? weights[i] : 1;
    const p = mat3.apply(R, src[i]);
    const dx = s * p[0] + t[0] - dst[i][0], dy = s * p[1] + t[1] - dst[i][1], dz = s * p[2] + t[2] - dst[i][2];
    err += w * (dx * dx + dy * dy + dz * dz);
  }
  return { s, q, R, t, rms: Math.sqrt(err / W) };
}

/* --------------------------------------------------------------- One Euro */
/* Casiez et al. 2012: low jitter when still, low lag when moving. */
const alpha = (cutoff, dt) => { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); };

export class OneEuro {
  constructor({ minCutoff = 1, beta = 0, dCutoff = 1 } = {}) { Object.assign(this, { minCutoff, beta, dCutoff }); this.reset(); }
  reset() { this.x = null; this.dx = 0; this.t = null; }
  filter(value, tSec) {
    if (this.x === null) { this.x = value; this.t = tSec; return value; }
    const dt = Math.max(1e-3, tSec - this.t); this.t = tSec;
    const dxRaw = (value - this.x) / dt;
    this.dx += alpha(this.dCutoff, dt) * (dxRaw - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
}
export class OneEuroVec {
  constructor(size, opts) { this.f = Array.from({ length: size }, () => new OneEuro(opts)); }
  reset() { this.f.forEach((f) => f.reset()); }
  filter(v, t) { return v.map((x, i) => this.f[i].filter(x, t)); }
}
export class OneEuroQuat {
  constructor({ minCutoff = 1, beta = 0, dCutoff = 1 } = {}) { Object.assign(this, { minCutoff, beta, dCutoff }); this.reset(); }
  reset() { this.q = null; this.speed = 0; this.t = null; }
  filter(q, tSec) {
    if (!this.q) { this.q = q.slice(); this.t = tSec; return this.q; }
    const dt = Math.max(1e-3, tSec - this.t); this.t = tSec;
    const speedRaw = quat.angle(this.q, q) / dt; // rad/s
    this.speed += alpha(this.dCutoff, dt) * (speedRaw - this.speed);
    const cutoff = this.minCutoff + this.beta * this.speed;
    this.q = quat.slerp(this.q, q, alpha(cutoff, dt));
    return this.q;
  }
}

/* --------------------------------------------------------------- hand frame */
/* MediaPipe hand landmark ids. */
export const HAND = {
  WRIST: 0, THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX: [5, 6, 7, 8], MIDDLE: [9, 10, 11, 12], RING: [13, 14, 15, 16], LITTLE: [17, 18, 19, 20]
};
export const FINGERS = { index: HAND.INDEX, middle: HAND.MIDDLE, ring: HAND.RING, little: HAND.LITTLE };
/* Finger thickness relative to the knuckle span (index MCP ↔ little MCP). */
const FINGER_RATIO = { index: 0.29, middle: 0.29, ring: 0.27, little: 0.235 };

/**
 * Geometry of one finger in hand space (camera-space axes, centimetres).
 *   world      — 21 points from worldPointCm()
 *   handedness — 'Left' | 'Right' | null (subject's hand, unmirrored input)
 *   finger     — 'index' | 'middle' | 'ring' | 'little'
 * Returns { anchor, dir, back, diameter, palmSign, evidence }
 *   dir  — along the proximal phalanx, toward the fingertip
 *   back — unit normal pointing out of the BACK of the hand (where a ring's
 *          stone sits), orthogonal to dir
 */
export function fingerFrame(world, handedness, finger = 'ring', along = 0.42, prevPalmSign = 0) {
  const ids = FINGERS[finger] || HAND.RING;
  const mcp = world[ids[0]], pip = world[ids[1]], dip = world[ids[2]];
  const dir = v3.norm(v3.sub(pip, mcp));
  const anchor = v3.lerp(mcp, pip, along);
  const wrist = world[HAND.WRIST];
  const plane = v3.norm(v3.cross(v3.sub(world[5], wrist), v3.sub(world[17], wrist)));
  // For a RIGHT hand `plane` points out of the palm; for a left hand, out of the back.
  let sign = handedness === 'Right' ? 1 : handedness === 'Left' ? -1 : 0;
  // Anatomical evidence, independent of the label: the thumb base sits on the
  // palm side, and fingers curl toward the palm.
  const thumb = v3.dot(v3.sub(world[HAND.THUMB_MCP], wrist), plane);
  const curl = [HAND.INDEX, HAND.MIDDLE, HAND.RING, HAND.LITTLE].reduce((acc, f) => {
    const a = world[f[0]], b = world[f[1]], c = world[f[3]];
    const axis = v3.norm(v3.sub(b, a));
    const tip = v3.sub(c, b);
    const off = v3.sub(tip, v3.scale(axis, v3.dot(tip, axis)));
    return acc + v3.dot(off, plane);
  }, 0);
  const evidence = thumb * 1.0 + curl * 0.35; // > 0 → `plane` is the palm side
  if (!sign) sign = evidence >= 0 ? 1 : -1;
  else if (Math.sign(evidence) !== sign && Math.abs(evidence) > 2.5) sign = Math.sign(evidence); // label disagrees strongly
  if (prevPalmSign && sign !== prevPalmSign && Math.abs(evidence) < 1.2) sign = prevPalmSign; // hysteresis
  let back = v3.scale(plane, -sign);
  back = v3.norm(v3.sub(back, v3.scale(dir, v3.dot(back, dir))));
  const span = v3.len(v3.sub(world[5], world[17]));
  const diameter = clamp(span * (FINGER_RATIO[finger] || 0.27), 1.3, 2.6);
  const segment = v3.len(v3.sub(pip, mcp));
  return { anchor, dir, back, diameter, palmSign: sign, evidence, mcp, pip, dip, segment };
}

/* Rigid-ish hand points used to register world landmarks onto the image. */
export const HAND_FIT_IDS = [0, 1, 2, 5, 9, 13, 17, 6, 10, 14, 18];
export const HAND_FIT_WEIGHTS = [3, 1, 1, 3, 3, 3, 3, 1, 1, 1, 1];
