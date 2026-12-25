/* AlbaSpace AR Face Try-On (caps and glasses).
 *
 * Head pose = weighted Procrustes between MediaPipe's canonical face model and
 * the live landmarks (same rigid basis and weights MediaPipe uses), so the
 * accessory follows yaw / pitch / roll and distance, not just in-plane tilt.
 * Accessories are placed in the canonical face space (centimetres); a face
 * mesh + head ellipsoid write depth only, so temples and the inside of a cap
 * disappear behind the head the way they do in a mirror.
 */
import { TryOnApp, THREE, T, loc, DEBUG, loadModel, normalizeModel, occluderMaterial, prefetchModels, showPhotoPreview, guardItems } from './tryon-engine.js?v=20261225';
import { FACE_VERTICES, FACE_TRIANGLES, PROCRUSTES_IDS, PROCRUSTES_WEIGHTS } from './face-geometry.js';
import { similarityTransform, imagePoint, OneEuroVec, OneEuro, OneEuroQuat, quat, clamp } from './tryon-math.js';

const BASE = '/ar-shop-demo/';
const V = '?v=20261216-tryon-1';

/* fit: placement in canonical face space (cm). x → image right, y up, z toward camera.
 *   width    — width of the whole model (x), cm
 *   anchor   — which point of the model's bounding box goes to `position`
 *   position — where that point sits on the canonical face
 *   rotation — extra rotation of the model, degrees */
export const FACE_CATALOG = [
  {
    id: 'cap1', kind: 'cap', url: `${BASE}cap1.glb${V}`,
    name: { tr: 'Monogramlı şapka', ru: 'Кепка с монограммой', en: 'Monogram cap' },
    fit: { width: 19.0, anchor: [0, -1, 0], position: [0, 4.6, -1.2], rotation: [-4, 0, 0] }
  },
  {
    id: 'glasses1', kind: 'glasses', url: `${BASE}glasses1.glb${V}`,
    name: { tr: 'Aynalı güneş gözlüğü', ru: 'Зеркальные солнцезащитные очки', en: 'Mirrored sunglasses' },
    fit: { width: 14.6, anchor: [0, 0, 1], position: [0, 2.85, 6.55], rotation: [0, 0, 0] }
  },
  {
    id: 'glasses2', kind: 'glasses', url: `${BASE}glasses2.glb${V}`,
    name: { tr: 'Neon gözlük', ru: 'Неоновые очки', en: 'Neon glasses' },
    fit: { width: 14.6, anchor: [0, 0, 1], position: [0, 2.85, 6.55], rotation: [0, 0, 0] }
  }
];

/* Calibration helper: ?fit=y,z,tiltDeg,width overrides the catalogue values. */
function calibratedFit(item) {
  const raw = new URLSearchParams(location.search).get('fit');
  if (!raw) return item.fit;
  const [y, z, tilt, width] = raw.split(',').map(Number);
  return {
    ...item.fit,
    position: [item.fit.position[0], Number.isFinite(y) ? y : item.fit.position[1], Number.isFinite(z) ? z : item.fit.position[2]],
    rotation: [Number.isFinite(tilt) ? tilt : item.fit.rotation[0], item.fit.rotation[1], item.fit.rotation[2]],
    width: Number.isFinite(width) ? width : item.fit.width
  };
}

const HEAD_ELLIPSOID = { center: [0, 1.4, -4.7], radii: [7.75, 11.6, 9.0] };
const LOST_AFTER = 0.25; // s

class FaceTryOn {
  constructor(app) {
    this.app = app;
    this.index = 0; this.userScale = 1; this.lastSeen = -1; this.loadSeq = 0; this.item = null;
    this.head = new THREE.Group();
    this.head.matrixAutoUpdate = false;
    this.head.visible = false;
    app.scene.add(this.head);

    const faceGeo = new THREE.BufferGeometry();
    faceGeo.setAttribute('position', new THREE.BufferAttribute(FACE_VERTICES, 3));
    faceGeo.setIndex(new THREE.BufferAttribute(FACE_TRIANGLES, 1));
    faceGeo.computeVertexNormals();
    const faceMat = DEBUG === 'synthetic'
      ? new THREE.MeshStandardMaterial({ color: 0xc9a58a, roughness: 0.75, side: THREE.DoubleSide })
      : occluderMaterial();
    const face = new THREE.Mesh(faceGeo, faceMat);
    face.renderOrder = -2;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), occluderMaterial());
    headMesh.position.fromArray(HEAD_ELLIPSOID.center);
    headMesh.scale.fromArray(HEAD_ELLIPSOID.radii);
    headMesh.renderOrder = -2;
    this.head.add(face, headMesh);

    this.holder = new THREE.Group();
    this.head.add(this.holder);

    this.fT = new OneEuroVec(3, { minCutoff: 1.6, beta: 0.012, dCutoff: 1 });
    this.fS = new OneEuro({ minCutoff: 1.2, beta: 0.6, dCutoff: 1 });
    this.fQ = new OneEuroQuat({ minCutoff: 1.6, beta: 0.7, dCutoff: 1 });
    this.src = PROCRUSTES_IDS.map((id) => [FACE_VERTICES[id * 3], FACE_VERTICES[id * 3 + 1], FACE_VERTICES[id * 3 + 2]]);
  }

  reset() { this.fT.reset(); this.fS.reset(); this.fQ.reset(); this.head.visible = false; }

  onFrame(result, frame) {
    const lm = result && result.faceLandmarks && result.faceLandmarks[0];
    if (!lm) {
      if (this.head.visible && frame.t - this.lastSeen > LOST_AFTER) { this.head.visible = false; this.reset(); this.app.status(T.showFace, 'hint'); }
      return;
    }
    const dst = PROCRUSTES_IDS.map((id) => imagePoint(lm[id], frame.width, frame.height));
    const fit = similarityTransform(this.src, dst, PROCRUSTES_WEIGHTS);
    const t = this.fT.filter(fit.t, frame.t);
    const s = Math.exp(this.fS.filter(Math.log(fit.s), frame.t));
    const q = this.fQ.filter(fit.q, frame.t);
    this.app.applyPose(this.head, { s, q, t }, frame);
    if (!this.head.visible) { this.head.visible = Boolean(this.item); if (this.item) this.app.status(`${T.ready} · ${loc(this.item.name)}`, 'ok'); }
    this.lastSeen = frame.t;
    this.lastFit = { s, q, t, rms: fit.rms };
  }

  async setItem(index) {
    const n = FACE_CATALOG.length;
    this.index = ((index % n) + n) % n;
    const item = FACE_CATALOG[this.index];
    const seq = ++this.loadSeq;
    this.app.status(`${T.loadingItem} ${loc(item.name)}`, 'loading');
    try {
      const raw = await loadModel(item.url);
      if (seq !== this.loadSeq) return;
      const fit = calibratedFit(item);
      const model = normalizeModel(raw, fit);
      const placed = new THREE.Group();
      placed.add(model);
      placed.position.fromArray(fit.position);
      placed.rotation.set(fit.rotation[0] * Math.PI / 180, fit.rotation[1] * Math.PI / 180, fit.rotation[2] * Math.PI / 180);
      placed.scale.setScalar(this.userScale);
      model.traverse((o) => { if (o.isMesh) { o.renderOrder = 1; o.frustumCulled = false; } });
      this.holder.clear();
      this.holder.add(placed);
      this.placed = placed;
      this.item = item;
      this.head.visible = this.lastSeen > 0 && this.lastFit != null;
      this.app.status(this.head.visible ? `${T.ready} · ${loc(item.name)}` : T.showFace, this.head.visible ? 'ok' : 'hint');
      if (!this.prefetched) { this.prefetched = true; prefetchModels(FACE_CATALOG.map((i) => i.url)); }
    } catch (error) {
      console.error('[FaceTryOn] model failed', item.url, error);
      if (seq === this.loadSeq) this.app.status(`${T.errModel}: ${loc(item.name)}`, 'error');
    }
    return item;
  }

  changeScale(dir) {
    this.userScale = clamp(Math.round((this.userScale + dir * 0.04) * 100) / 100, 0.8, 1.25);
    if (this.placed) this.placed.scale.setScalar(this.userScale);
    return this.userScale;
  }
}

/* ------------------------------------------------------- synthetic face */
/* ?debug=synthetic[&pose=yaw,pitch,roll] — canonical face animated in front of
   a virtual camera; used for calibration and automated tests. */
function syntheticFace(frame) {
  const params = new URLSearchParams(location.search);
  const fixed = (params.get('pose') || '').split(',').map(Number);
  const yaw = fixed.length === 3 ? fixed[0] * Math.PI / 180 : Math.sin(frame.t * 0.6) * 0.55;
  const pitch = fixed.length === 3 ? fixed[1] * Math.PI / 180 : Math.sin(frame.t * 0.8) * 0.18;
  const roll = fixed.length === 3 ? fixed[2] * Math.PI / 180 : Math.sin(frame.t * 0.45) * 0.12;
  const qy = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], qx = [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)], qz = [0, 0, Math.sin(roll / 2), Math.cos(roll / 2)];
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const q = mul(mul(qy, qx), qz);
  const R = quat.toMatrix(q);
  const zoom = Number(params.get('zoom') || 1);
  const s = Math.min(frame.width, frame.height) * 0.042 * zoom;
  const t = [0, frame.height * 0.06 * zoom - (zoom < 1 ? frame.height * 0.08 : 0), 0];
  const lm = [];
  for (let i = 0; i < 468; i++) {
    const v = [FACE_VERTICES[i * 3], FACE_VERTICES[i * 3 + 1], FACE_VERTICES[i * 3 + 2]];
    const r = [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
    const Q = [s * r[0] + t[0], s * r[1] + t[1], s * r[2] + t[2]];
    lm.push({ x: (Q[0] + frame.width / 2) / frame.width, y: (frame.height / 2 - Q[1]) / frame.height, z: -Q[2] / frame.width });
  }
  return { faceLandmarks: [lm] };
}

/* --------------------------------------------------------------------- UI */
function boot() {
  const $ = (id) => document.getElementById(id);
  const root = $('app-container');
  const statusEl = $('status');
  const sizeEl = $('size-display');
  const app = new TryOnApp({
    root, video: $('webcam'), canvas: $('three_canvas'), task: 'face', facing: 'user', fov: 60,
    onStatus: (text, kind) => { statusEl.textContent = text; statusEl.dataset.kind = kind; root.dataset.state = kind; },
    onFrame: (result, frame) => tryon.onFrame(result, frame),
    synthetic: syntheticFace
  });
  const tryon = new FaceTryOn(app);
  app.onReset = () => tryon.reset();
  app.onCameraChange = ({ count }) => { $('btn-switch').hidden = count < 2; };
  window.__tryon = { app, tryon, catalog: FACE_CATALOG };

  const label = (id, text) => { const b = $(id); if (b) { b.setAttribute('aria-label', text); b.title = text; } };
  label('btn-scale-down', T.smaller); label('btn-scale-up', T.bigger); label('btn-prev', T.prev); label('btn-next', T.next);
  label('photo_button', T.photo); label('btn-switch', T.switchCam);
  $('preview-cancel').textContent = T.cancel;
  $('preview-title').textContent = T.photoTitle;
  $('btn-retry').textContent = T.retry;

  const showSize = (v) => { if (sizeEl) sizeEl.textContent = `${Math.round(v * 100)}%`; };
  $('btn-scale-down').addEventListener('click', () => showSize(tryon.changeScale(-1)));
  $('btn-scale-up').addEventListener('click', () => showSize(tryon.changeScale(1)));
  const go = guardItems(tryon, FACE_CATALOG.length, 'app-face-tryon');
  $('btn-prev').addEventListener('click', () => go(-1));
  $('btn-next').addEventListener('click', () => go(1));
  $('btn-switch').addEventListener('click', () => app.switchCamera());
  $('btn-retry').addEventListener('click', () => location.reload());
  $('photo_button').addEventListener('click', async () => {
    root.classList.add('is-flash'); setTimeout(() => root.classList.remove('is-flash'), 160);
    const blob = await app.capture();
    if (blob) showPhotoPreview(blob, { filename: `Albaspace-AR-${Date.now()}.jpg`, dialog: $('photo-preview'), image: $('preview-image'), saveBtn: $('download_link'), cancelBtn: $('preview-cancel') });
  });
  showSize(1);

  const startIndex = Math.max(0, FACE_CATALOG.findIndex((i) => i.id === new URLSearchParams(location.search).get('item')));
  tryon.setItem(startIndex);
  app.start();
}

boot();
