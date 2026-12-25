/* AlbaSpace AR Ring Try-On.
 *
 * MediaPipe Hand Landmarker gives 21 image landmarks plus metric 3D “world”
 * landmarks. A weighted Procrustes fit registers the metric hand onto the
 * picture (scale → distance, full 3D rotation), so the ring:
 *   • sits on the proximal phalanx of the chosen finger,
 *   • follows the finger in 3D (tilt, twist, distance), not just in-plane,
 *   • keeps its stone on the BACK of the hand (left/right hand aware),
 *   • is sized from the hand's own knuckle span,
 *   • is partly hidden by the finger and its neighbours (depth occluders).
 */
import { TryOnApp, THREE, T, loc, DEBUG, loadModel, occluderMaterial, prefetchModels, showPhotoPreview, guardItems } from './tryon-engine.js?v=20261225';
import { similarityTransform, imagePoint, worldPointCm, fingerFrame, FINGERS, HAND_FIT_IDS, HAND_FIT_WEIGHTS, OneEuro, OneEuroVec, OneEuroQuat, v3, quat, clamp } from './tryon-math.js';

const V = '?v=20261216-tryon-1';
/* innerRadius — radius of the ring's hole in model units (hole axis = +Y,
   stone toward +Z, hole centred on the origin). */
export const RING_CATALOG = [
  { id: 'ring_01', url: `/ring_01.glb${V}`, innerRadius: 0.0377, name: { tr: 'Pırlantalı altın yüzük', ru: 'Золотое кольцо с бриллиантом', en: 'Gold diamond ring' } },
  { id: 'ring_02', url: `/ring_02.glb${V}`, innerRadius: 0.0410, name: { tr: 'Fantezi yüzük', ru: 'Фантазийное кольцо', en: 'Fantasy ring' } }
];
const FINGER_ORDER = ['ring', 'middle', 'index', 'little'];
const LOST_AFTER = 0.2; // s
const LOOSE_FIT = 1.03; // ring slightly larger than the finger

class RingTryOn {
  constructor(app) {
    this.app = app;
    this.index = 0; this.userScale = 1; this.finger = 'ring';
    this.lastSeen = -1; this.loadSeq = 0; this.item = null; this.palmSign = 0;

    this.hand = new THREE.Group();
    this.hand.matrixAutoUpdate = false;
    this.hand.visible = false;
    app.scene.add(this.hand);

    // Finger occluders: proximal + middle phalanx of every long finger.
    const debugSkin = DEBUG === 'synthetic' ? new THREE.MeshStandardMaterial({ color: 0xc9a58a, roughness: 0.7 }) : null;
    this.cyl = new THREE.CylinderGeometry(1, 1, 1, 28, 1, false);
    this.occluders = [];
    Object.keys(FINGERS).forEach((name) => {
      [[0, 1], [1, 2]].forEach(([a, b]) => {
        const mesh = new THREE.Mesh(this.cyl, debugSkin || occluderMaterial());
        mesh.renderOrder = -2;
        mesh.userData = { finger: name, a, b };
        this.hand.add(mesh);
        this.occluders.push(mesh);
      });
    });
    if (debugSkin) {
      this.palm = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), debugSkin);
      this.hand.add(this.palm);
    }

    this.ringHolder = new THREE.Group();
    this.ringHolder.matrixAutoUpdate = false;
    this.hand.add(this.ringHolder);

    this.fT = new OneEuroVec(3, { minCutoff: 2.0, beta: 0.015, dCutoff: 1 });
    this.fS = new OneEuro({ minCutoff: 1.5, beta: 0.8, dCutoff: 1 });
    this.fQ = new OneEuroQuat({ minCutoff: 2.0, beta: 0.9, dCutoff: 1 });
    this.fAnchor = new OneEuroVec(3, { minCutoff: 2.0, beta: 0.4 });
    this.fDir = new OneEuroVec(3, { minCutoff: 2.0, beta: 0.5 });
    this.fBack = new OneEuroVec(3, { minCutoff: 1.6, beta: 0.5 });
    this.fDiam = new OneEuro({ minCutoff: 0.3, beta: 0 });
  }

  reset() {
    [this.fT, this.fS, this.fQ, this.fAnchor, this.fDir, this.fBack, this.fDiam].forEach((f) => f.reset());
    this.hand.visible = false; this.palmSign = 0;
  }

  onFrame(result, frame) {
    const lm = result && result.landmarks && result.landmarks[0];
    const wl = result && result.worldLandmarks && result.worldLandmarks[0];
    if (!lm || !wl) {
      if (this.hand.visible && frame.t - this.lastSeen > LOST_AFTER) { this.hand.visible = false; this.reset(); this.app.status(T.showHand, 'hint'); }
      return;
    }
    const label = result.handedness && result.handedness[0] && result.handedness[0][0];
    const handedness = label && label.score > 0.6 ? label.categoryName : null;
    const world = wl.map(worldPointCm);
    const src = HAND_FIT_IDS.map((i) => world[i]);
    const dst = HAND_FIT_IDS.map((i) => imagePoint(lm[i], frame.width, frame.height));
    const fit = similarityTransform(src, dst, HAND_FIT_WEIGHTS);
    const t = this.fT.filter(fit.t, frame.t);
    const s = Math.exp(this.fS.filter(Math.log(fit.s), frame.t));
    const q = this.fQ.filter(fit.q, frame.t);
    this.app.applyPose(this.hand, { s, q, t }, frame);

    const f = fingerFrame(world, handedness, this.finger, 0.42, this.palmSign);
    this.palmSign = f.palmSign;
    const anchor = this.fAnchor.filter(f.anchor, frame.t);
    const dir = v3.norm(this.fDir.filter(f.dir, frame.t));
    let back = this.fBack.filter(f.back, frame.t);
    back = v3.norm(v3.sub(back, v3.scale(dir, v3.dot(back, dir))));
    const diameter = this.fDiam.filter(f.diameter, frame.t);
    this.placeRing(anchor, dir, back, diameter);
    this.placeOccluders(world, f.diameter);

    if (!this.hand.visible) { this.hand.visible = Boolean(this.item); if (this.item) this.app.status(`${T.ready} · ${loc(this.item.name)}`, 'ok'); }
    this.lastSeen = frame.t;
    this.last = { handedness, evidence: f.evidence, palmSign: f.palmSign, diameter, s, rms: fit.rms };
  }

  placeRing(anchor, dir, back, diameter) {
    if (!this.item) return;
    const xAxis = v3.norm(v3.cross(dir, back));
    const radius = (diameter / 2) * LOOSE_FIT * this.userScale;
    const k = radius / this.item.innerRadius;
    const m = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(...xAxis).multiplyScalar(k),
      new THREE.Vector3(...dir).multiplyScalar(k),
      new THREE.Vector3(...back).multiplyScalar(k)
    );
    m.setPosition(anchor[0], anchor[1], anchor[2]);
    this.ringHolder.matrix.copy(m);
    this.ringHolder.matrixWorldNeedsUpdate = true;
  }

  placeOccluders(world, ringDiameter) {
    const span = v3.len(v3.sub(world[5], world[17]));
    const ratio = { index: 0.29, middle: 0.29, ring: 0.27, little: 0.235 };
    const up = new THREE.Vector3(0, 1, 0);
    this.occluders.forEach((mesh) => {
      const ids = FINGERS[mesh.userData.finger];
      const a = world[ids[mesh.userData.a]], b = world[ids[mesh.userData.b]];
      const seg = v3.sub(b, a), len = v3.len(seg);
      const base = mesh.userData.finger === this.finger ? ringDiameter : span * ratio[mesh.userData.finger];
      const r = (base / 2) * (mesh.userData.a === 0 ? 0.96 : 0.86);
      const mid = v3.lerp(a, b, 0.5);
      mesh.position.set(mid[0], mid[1], mid[2]);
      mesh.quaternion.setFromUnitVectors(up, new THREE.Vector3(...v3.norm(seg)));
      mesh.scale.set(r, len * 1.12, r);
    });
    if (this.palm) {
      const c = v3.scale(v3.add(v3.add(world[0], world[5]), v3.add(world[9], world[17])), 0.25);
      this.palm.position.set(...c);
      const plane = v3.norm(v3.cross(v3.sub(world[5], world[0]), v3.sub(world[17], world[0])));
      this.palm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...plane));
      this.palm.scale.set(span * 0.62, span * 0.75, 1.2);
    }
  }

  async setItem(index) {
    const n = RING_CATALOG.length;
    this.index = ((index % n) + n) % n;
    const item = RING_CATALOG[this.index];
    const seq = ++this.loadSeq;
    this.app.status(`${T.loadingItem} ${loc(item.name)}`, 'loading');
    try {
      const model = await loadModel(item.url);
      if (seq !== this.loadSeq) return;
      model.traverse((o) => { if (o.isMesh) { o.renderOrder = 1; o.frustumCulled = false; } });
      this.ringHolder.clear();
      this.ringHolder.add(model);
      this.item = item;
      this.app.status(this.hand.visible ? `${T.ready} · ${loc(item.name)}` : T.showHand, this.hand.visible ? 'ok' : 'hint');
      if (!this.prefetched) { this.prefetched = true; prefetchModels(RING_CATALOG.map((i) => i.url)); }
    } catch (error) {
      console.error('[RingTryOn] model failed', item.url, error);
      if (seq === this.loadSeq) this.app.status(`${T.errModel}: ${loc(item.name)}`, 'error');
    }
  }

  changeScale(dir) {
    this.userScale = clamp(Math.round((this.userScale + dir * 0.04) * 100) / 100, 0.84, 1.2);
    return this.userScale;
  }

  nextFinger() {
    this.finger = FINGER_ORDER[(FINGER_ORDER.indexOf(this.finger) + 1) % FINGER_ORDER.length];
    this.fAnchor.reset(); this.fDir.reset(); this.fBack.reset(); this.fDiam.reset();
    return this.finger;
  }
}

/* ------------------------------------------------------- synthetic hand */
/* Right hand, cm, camera-space axes, palm toward the camera, fingers up. */
const SYNTH_RIGHT = [
  [0, 0, 0], [2.5, 2, 1.2], [4, 3.8, 2], [5, 5.5, 2.5], [5.8, 7, 2.8],
  [2.6, 9, 0], [2.9, 13, 0.6], [3, 15.5, 1.2], [3, 17.5, 1.8],
  [0.6, 9.3, 0], [0.6, 13.6, 0.6], [0.6, 16.4, 1.2], [0.6, 18.6, 1.8],
  [-1.4, 8.9, 0], [-1.5, 12.9, 0.6], [-1.6, 15.4, 1.2], [-1.6, 17.5, 1.8],
  [-3.3, 8, 0], [-3.6, 11.2, 0.5], [-3.8, 13.2, 1], [-3.9, 14.8, 1.5]
];
/* ?debug=synthetic[&pose=yaw,pitch,roll][&hand=left|right][&side=back|palm] */
function syntheticHand(frame) {
  const params = new URLSearchParams(location.search);
  const left = params.get('hand') === 'left';
  const palm = params.get('side') === 'palm';
  const fixed = (params.get('pose') || '').split(',').map(Number);
  const yaw = (fixed.length === 3 ? fixed[0] * Math.PI / 180 : Math.sin(frame.t * 0.7) * 0.6) + (palm ? 0 : Math.PI);
  const pitch = fixed.length === 3 ? fixed[1] * Math.PI / 180 : Math.sin(frame.t * 0.9) * 0.35;
  const roll = fixed.length === 3 ? fixed[2] * Math.PI / 180 : Math.sin(frame.t * 0.5) * 0.25;
  let pts = SYNTH_RIGHT.map((p) => (left ? [-p[0], p[1], p[2]] : p.slice()));
  const c = pts.reduce((a, p) => v3.add(a, p), [0, 0, 0]).map((v) => v / pts.length);
  pts = pts.map((p) => v3.sub(p, c));
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const q = mul(mul([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]), [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)]);
  const R = quat.toMatrix(q);
  const world = pts.map((p) => [R[0] * p[0] + R[1] * p[1] + R[2] * p[2], R[3] * p[0] + R[4] * p[1] + R[5] * p[2], R[6] * p[0] + R[7] * p[1] + R[8] * p[2]]);
  const zoom = Number(params.get('zoom') || 1);
  const s = Math.min(frame.width, frame.height) * 0.05 * zoom;
  const landmarks = world.map((p) => {
    const Q = [s * p[0], s * p[1] + frame.height * 0.04, s * p[2]];
    return { x: (Q[0] + frame.width / 2) / frame.width, y: (frame.height / 2 - Q[1]) / frame.height, z: -Q[2] / frame.width };
  });
  const worldLandmarks = world.map((p) => ({ x: p[0] / 100, y: -p[1] / 100, z: -p[2] / 100 }));
  return { landmarks: [landmarks], worldLandmarks: [worldLandmarks], handedness: [[{ categoryName: left ? 'Left' : 'Right', score: 0.97 }]] };
}

/* --------------------------------------------------------------------- UI */
function boot() {
  const $ = (id) => document.getElementById(id);
  const root = $('app-container');
  const statusEl = $('status');
  const sizeEl = $('size-display');
  const fingerBtn = $('btn-finger');
  const app = new TryOnApp({
    root, video: $('input_video'), canvas: $('output_canvas'), task: 'hand', facing: 'environment', fov: 63,
    onStatus: (text, kind) => { statusEl.textContent = text; statusEl.dataset.kind = kind; root.dataset.state = kind; },
    onFrame: (result, frame) => tryon.onFrame(result, frame),
    synthetic: syntheticHand
  });
  const tryon = new RingTryOn(app);
  app.onReset = () => tryon.reset();
  app.onCameraChange = ({ count }) => { $('btn-switch').hidden = count < 2; };
  window.__tryon = { app, tryon, catalog: RING_CATALOG };

  const label = (id, text) => { const b = $(id); if (b) { b.setAttribute('aria-label', text); b.title = text; } };
  label('scale-down', T.smaller); label('scale-up', T.bigger); label('prev-btn', T.prev); label('next-btn', T.next);
  label('camera-btn', T.photo); label('btn-switch', T.switchCam);
  $('preview-cancel').textContent = T.cancel;
  $('preview-title').textContent = T.photoTitle;
  $('btn-retry').textContent = T.retry;

  const showSize = (v) => { sizeEl.textContent = `${Math.round(v * 100)}%`; };
  const showFinger = () => { fingerBtn.textContent = `☝ ${T.fingers[tryon.finger]}`; fingerBtn.setAttribute('aria-label', `${T.finger}: ${T.fingers[tryon.finger]}`); };
  $('scale-down').addEventListener('click', () => showSize(tryon.changeScale(-1)));
  $('scale-up').addEventListener('click', () => showSize(tryon.changeScale(1)));
  const go = guardItems(tryon, RING_CATALOG.length, 'app-ring-tryon');
  $('prev-btn').addEventListener('click', () => go(-1));
  $('next-btn').addEventListener('click', () => go(1));
  fingerBtn.addEventListener('click', () => { tryon.nextFinger(); showFinger(); });
  $('btn-switch').addEventListener('click', () => app.switchCamera());
  $('btn-retry').addEventListener('click', () => location.reload());
  $('camera-btn').addEventListener('click', async () => {
    root.classList.add('is-flash'); setTimeout(() => root.classList.remove('is-flash'), 160);
    const blob = await app.capture();
    if (blob) showPhotoPreview(blob, { filename: `Albaspace-AR-ring-${Date.now()}.jpg`, dialog: $('photo-preview'), image: $('preview-image'), saveBtn: $('download_link'), cancelBtn: $('preview-cancel') });
  });
  const params = new URLSearchParams(location.search);
  if (FINGER_ORDER.includes(params.get('finger'))) tryon.finger = params.get('finger');
  showSize(1); showFinger();
  tryon.setItem(Math.max(0, RING_CATALOG.findIndex((i) => i.id === params.get('item'))));
  app.start();
}

boot();
