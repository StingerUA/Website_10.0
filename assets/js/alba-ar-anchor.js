/* AlbaSpace "fix to the floor" AR: the model stays at one point in the room and you can walk around it.
 *  - Android Chrome: WebXR immersive-ar + hit-test (+ anchors when available), our own UI on top
 *  - iPhone / iPad:  Apple AR Quick Look with a USDZ built in the browser (native placement, photo, video)
 * startAnchoredAR({object (or a promise of it), title, placement, onCamera}) -> Promise<boolean> (false = not supported here)
 * anchoredARSupport() -> Promise<'webxr' | 'quicklook' | null>
 */
import * as THREE from '../vendor/three/three.module.min.js';
import {RoomEnvironment} from '../vendor/three/addons/environments/RoomEnvironment.js';

const LANG = (() => { const l = (document.documentElement.lang || 'tr').slice(0, 2); return ['tr', 'en', 'ru'].includes(l) ? l : 'en'; })();
const T = {
  tr: {scan: 'Telefonu yavaşça hareket ettirip zemini tarayın', tap: 'Yerleştirmek için ekrana dokunun', placed: 'Model sabitlendi — etrafında dolaşabilirsiniz',
    move: 'Yeniden yerleştir', close: 'Kapat', bigger: 'Büyüt', smaller: 'Küçült', rotL: 'Sola döndür', rotR: 'Sağa döndür', real: 'Gerçek boyut',
    shot: 'Fotoğraf veya video için telefonun ekran görüntüsü / ekran kaydı özelliğini kullanın', dive: 'Bir modüle bakın ve iki parmakla büyütün: istasyonun içine girin', fail: 'AR başlatılamadı', prep: 'AR hazırlanıyor…', cam: 'Fotoğraf ve video kamerası'},
  en: {scan: 'Move the phone slowly to scan the floor', tap: 'Tap the screen to place', placed: 'Model fixed in place — walk around it',
    move: 'Place again', close: 'Close', bigger: 'Bigger', smaller: 'Smaller', rotL: 'Rotate left', rotR: 'Rotate right', real: 'Real size',
    shot: 'Use your phone screenshot / screen recording for photos and videos', dive: 'Look at a module and spread two fingers: you will step inside the station', fail: 'AR could not start', prep: 'Preparing AR…', cam: 'Photo and video camera'},
  ru: {scan: 'Медленно поводите телефоном, чтобы найти пол', tap: 'Нажмите на экран, чтобы поставить модель', placed: 'Модель закреплена — можно обойти вокруг',
    move: 'Переставить', close: 'Закрыть', bigger: 'Больше', smaller: 'Меньше', rotL: 'Повернуть влево', rotR: 'Повернуть вправо', real: 'Реальный размер',
    shot: 'Для фото и видео используйте скриншот или запись экрана телефона', dive: 'Посмотрите на модуль и раздвиньте пальцы: вы окажетесь внутри станции', fail: 'Не удалось запустить AR', prep: 'Готовим AR…', cam: 'Камера для фото и видео'}
}[LANG];

const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canQuickLook = () => { try { return document.createElement('a').relList.supports('ar'); } catch { return false; } };

export async function anchoredARSupport() {
  try { if (navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')) return 'webxr'; } catch {}
  if (isIOS() && canQuickLook()) return 'quicklook';
  return null;
}

/* size in metres: keep real-size models (0.4–5 m), otherwise make them a comfortable 0.8 m; pivot on the floor */
function prepare(object) {
  const obj = object.clone(true);
  const wrap = new THREE.Group(); wrap.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const big = Math.max(size.x, size.y, size.z) || 1;
  const real = big >= .4 && big <= 5;
  const k = real ? 1 : .8 / big;
  obj.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  wrap.scale.setScalar(k);
  wrap.userData.baseScale = k;
  return wrap;
}

export async function startAnchoredAR(opts) {
  const mode = await anchoredARSupport();
  if (mode === 'webxr') return startWebXR(opts);
  if (mode === 'quicklook') return startQuickLook(opts);
  return false;
}

/* ---------------- iPhone: AR Quick Look ---------------- */
async function startQuickLook({object, title, usdz}) {
  if (usdz) return openQuickLook(usdz, title);              // ready-made file: opens at once, straight from the tap
  const note = document.createElement('div');
  note.textContent = T.prep;
  note.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483600;padding:14px 22px;border-radius:999px;background:rgba(6,14,28,.85);color:#fff;font:600 15px system-ui;border:1px solid rgba(255,255,255,.2)';
  document.body.appendChild(note);
  try { return await buildQuickLook(object, title); } finally { note.remove(); }
}
async function buildQuickLook(source, title) {
  const object = await source;
  const {USDZExporter} = await import('../vendor/three/addons/exporters/USDZExporter.js');
  const model = prepare(object);
  const scene = new THREE.Scene(); scene.add(model);
  scene.updateMatrixWorld(true);
  const data = await new USDZExporter().parse(scene, {quickLookCompatible: true, ar: {anchoring: {type: 'plane'}, planeAnchoring: {alignment: 'horizontal'}}});
  const url = URL.createObjectURL(new Blob([data], {type: 'model/vnd.usdz+zip'}));
  setTimeout(() => URL.revokeObjectURL(url), 120000);
  return openQuickLook(url, title);
}
function openQuickLook(url, title) {
  const a = document.createElement('a');
  a.rel = 'ar';
  a.href = url + '#allowsContentScaling=1' + (title ? '&checkoutTitle=' + encodeURIComponent(title) : '');
  a.appendChild(document.createElement('img'));   // Quick Look needs an <img> child
  document.body.appendChild(a); a.click(); a.remove();
  return true;
}

/* ---------------- Android: WebXR ---------------- */
const CSS = `
.xa{position:fixed;inset:0;z-index:2147483600;font-family:system-ui,-apple-system,Roboto,sans-serif;color:#fff;pointer-events:none;-webkit-user-select:none;user-select:none}
.xa button{pointer-events:auto;cursor:pointer}
.xa-top{position:absolute;top:calc(env(safe-area-inset-top) + 12px);left:14px;right:14px;display:flex;justify-content:space-between;align-items:center}
.xa-b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;padding:0;color:#fff;background:rgba(6,14,28,.5);border:1px solid rgba(255,255,255,.22);font-size:20px;line-height:1}
.xa-b svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.xa-msg{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 72px);transform:translateX(-50%);max-width:88vw;padding:9px 16px;border-radius:999px;background:rgba(6,14,28,.62);border:1px solid rgba(255,255,255,.16);font-size:14px;text-align:center}
.xa-rail{position:absolute;right:14px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:10px}
.xa-bottom{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 22px);display:flex;justify-content:center;gap:10px}
.xa-pill{height:46px;padding:0 20px;border-radius:999px;border:0;font:700 14px/1 system-ui;color:#061528;background:linear-gradient(135deg,#8ff3ff,#4aa8ff)}
.xa-pill.ghost{color:#fff;background:rgba(6,14,28,.55);border:1px solid rgba(255,255,255,.22)}
.xa [hidden]{display:none!important}`;
const SVG = {
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  rotL: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 3.5v4.5h4.5"/></svg>',
  rotR: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3.5v4.5h-4.5"/></svg>'
};

async function startWebXR({object, onCamera}) {
  if (!document.getElementById('xa-css')) { const st = document.createElement('style'); st.id = 'xa-css'; st.textContent = CSS; document.head.appendChild(st); }
  const ui = document.createElement('div'); ui.className = 'xa';
  ui.innerHTML = `
    <div class="xa-top"><button class="xa-b" data-x aria-label="${T.close}">${SVG.close}</button><button class="xa-b" data-cam aria-label="${T.cam}" hidden>${SVG.cam}</button></div>
    <div class="xa-msg" data-msg>${T.scan}</div>
    <div class="xa-rail" data-rail hidden>
      <button class="xa-b" data-plus aria-label="${T.bigger}">${SVG.plus}</button>
      <button class="xa-b" data-minus aria-label="${T.smaller}">${SVG.minus}</button>
      <button class="xa-b" data-rl aria-label="${T.rotL}">${SVG.rotL}</button>
      <button class="xa-b" data-rr aria-label="${T.rotR}">${SVG.rotR}</button>
    </div>
    <div class="xa-bottom" data-bottom hidden>
      <button class="xa-pill ghost" data-real>${T.real}</button>
      <button class="xa-pill" data-move>${T.move}</button>
    </div>`;
  document.body.appendChild(ui);
  const $ = s => ui.querySelector(s), msg = $('[data-msg]');
  // taps on our buttons must not place the model
  ui.addEventListener('beforexrselect', e => { if (e.target.closest('button')) e.preventDefault(); });

  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.xr.enabled = true;
  renderer.domElement.style.cssText = 'position:fixed;inset:0;z-index:2147483500';
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, .01, 100);
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture; pm.dispose(); }
  scene.add(new THREE.HemisphereLight(0xffffff, 0x666655, .8));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(1, 3, 2); scene.add(sun);

  // contact shadow + placement reticle
  const disc = (inner, outer, color, op) => new THREE.Mesh(new THREE.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color, transparent: true, opacity: op, depthWrite: false}));
  const reticle = new THREE.Group(); reticle.add(disc(.09, .11, 0xffffff, .95), disc(0, .02, 0x8ff3ff, .9));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);

  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  let model = null, base = 1;                       // base = largest footprint side in metres
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false}));
  const holder = new THREE.Group(); holder.add(shadow); holder.visible = false; scene.add(holder);
  let userScale = 1, yaw = 0, placed = false, anchor = null;
  /* a model with rooms inside (the space station): it grows around the module you are looking at, up to its real size */
  let rooms = [], maxScale = 12;
  const shift = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  const eye = () => { const m = renderer.xr.getCamera().matrixWorld; v1.setFromMatrixPosition(m); return {p: v1.clone(), d: v2.set(0, 0, -1).transformDirection(m).clone()}; };
  const pivot = () => {                                     // in the holder: the room in view, or the visitor when already inside
    if (!rooms.length || !placed) return null;
    const e = eye(); let best = null, score = .42, inside = false;
    for (const r of rooms) {
      r.node.getWorldPosition(v1); const to = v1.clone().sub(e.p), dist = to.length();
      if (dist < r.size * model.scale.x * .3) { best = e.p.clone().addScaledVector(e.d, .1); inside = true; break; }
      const a = to.angleTo(e.d); if (a < score) { score = a; best = v1.clone(); }
    }
    return best && {at: holder.worldToLocal(best), eye: holder.worldToLocal(e.p), inside};
  };
  const setScale = s => {
    s = Math.min(maxScale, Math.max(.05, s)); const p = pivot();
    if (p) {
      const k = s / userScale; shift.sub(p.at).multiplyScalar(k).add(p.at);
      if (!p.inside && k > 1 && s > 1.5) shift.add(p.eye.sub(p.at).multiplyScalar(1 - Math.pow(k, -.7)));      // the room comes to the visitor while it grows
    }
    userScale = s; if (s <= 1) shift.multiplyScalar(.9); apply();
  };
  const showRooms = () => {                                 // interiors are drawn only near the visitor
    const e = eye();
    for (const r of rooms) { r.node.getWorldPosition(v1); r.node.visible = r.open || v1.distanceTo(e.p) < r.size * model.scale.x * 1.6; }
  };
  const apply = () => { if (!model) return; model.scale.setScalar(model.userData.baseScale * userScale); model.position.copy(shift); shadow.visible = userScale < 3; shadow.scale.set(base * 1.4 * userScale, 1, base * 1.4 * userScale); holder.rotation.y = yaw; };

  // the model may still be loading while the phone looks for the floor
  const loading = Promise.resolve(object).then(o => {
    const m = prepare(o), sz = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    base = Math.max(sz.x, sz.z); model = m; holder.add(m); apply();
    m.traverse(n => { if (/^interior_/.test(n.name)) { const s = new THREE.Box3().setFromObject(n).getSize(new THREE.Vector3()); rooms.push({node: n, size: Math.max(s.x, s.y, s.z) / m.scale.x, open: n.name === 'interior_cupola'}); } });
    if (rooms.length) { maxScale = 40; T.shot = T.dive; m.getObjectByName('exterior')?.traverse(n => { if (n.isMesh) n.material.side = THREE.DoubleSide; }); }
  });
  loading.catch(() => {});

  let session;
  try {
    session = await navigator.xr.requestSession('immersive-ar', {requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors', 'local-floor'], domOverlay: {root: ui}});
  } catch (e) {
    console.warn('[AR anchor]', e); cleanup(); return false;
  }
  let refSpace, hitSource, ended = false, toCamera = false;
  session.addEventListener('end', () => { ended = true; cleanup(); if (toCamera && onCamera) onCamera(); });
  loading.catch(e => { console.warn('[AR model]', e); if (!ended) session.end().catch(() => {}); });
  try {
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
    refSpace = renderer.xr.getReferenceSpace();
    hitSource = await session.requestHitTestSource({space: await session.requestReferenceSpace('viewer')});
  } catch (e) {
    console.warn('[AR anchor]', e); if (!ended) await session.end().catch(() => {}); return false;
  }
  let lastHit = null;

  const place = async () => {
    if (!lastHit || !model) return;
    const pose = lastHit.getPose(refSpace); if (!pose) return;
    holder.position.setFromMatrixPosition(new THREE.Matrix4().fromArray(pose.transform.matrix));
    // face the user
    const camPos = new THREE.Vector3().setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
    if (!placed) yaw = Math.atan2(camPos.x - holder.position.x, camPos.z - holder.position.z);
    apply();
    holder.visible = true; placed = true; reticle.visible = false;
    if (anchor) { try { anchor.delete(); } catch {} anchor = null; }
    if (lastHit.createAnchor) lastHit.createAnchor().then(a => { anchor = a; }).catch(() => {});
    msg.textContent = T.placed;
    $('[data-rail]').hidden = false; $('[data-bottom]').hidden = false;
    setTimeout(() => { if (placed) msg.textContent = T.shot; }, 3500);
    setTimeout(() => { if (placed) msg.hidden = true; }, 9000);
  };
  session.addEventListener('select', () => { if (!placed) place(); });

  const step = (fn) => { let iv = 0; return [() => { fn(); iv = setInterval(fn, 70); }, () => clearInterval(iv)]; };
  [['[data-plus]', () => { setScale(userScale * 1.05); }], ['[data-minus]', () => { setScale(userScale / 1.05); }],
   ['[data-rl]', () => { yaw += .07; apply(); }], ['[data-rr]', () => { yaw -= .07; apply(); }]].forEach(([sel, fn]) => {
    const [start, stop] = step(fn), b = $(sel);
    b.addEventListener('pointerdown', e => { e.preventDefault(); start(); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
  });
  $('[data-real]').addEventListener('click', () => { shift.set(0, 0, 0); userScale = 1 / model.userData.baseScale; apply(); });
  $('[data-move]').addEventListener('click', () => { shift.set(0, 0, 0); if (rooms.length) userScale = 1; apply(); placed = false; holder.visible = false; msg.hidden = false; msg.textContent = T.tap; $('[data-rail]').hidden = true; $('[data-bottom]').hidden = true; });
  // two fingers on empty space: pinch = size, twist = rotate (after placing)
  const pts = new Map(); let g0 = null, last = null;
  const info = () => { const [a, b] = [...pts.values()]; return {d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x)}; };
  ui.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); last = pts.size === 1 ? {x: e.clientX, y: e.clientY} : null; if (pts.size === 2) g0 = {...info(), s: userScale, yaw}; });
  ui.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (pts.size === 2 && g0 && placed) { const n = info(); setScale(g0.s * n.d / g0.d); if (userScale < 4) yaw = g0.yaw - (n.ang - g0.ang); apply(); }
    else if (pts.size === 1 && placed && rooms.length && last) {          // one finger: move the station up, down and sideways
      const m = renderer.xr.getCamera().matrixWorld, k = .0016 * Math.max(1, Math.min(6, userScale * .5)); v1.setFromMatrixColumn(m, 0).multiplyScalar((e.clientX - last.x) * k); v2.setFromMatrixColumn(m, 1).multiplyScalar(-(e.clientY - last.y) * k); v1.add(v2).applyQuaternion(holder.getWorldQuaternion(q1).invert()); shift.add(v1); apply(); last = {x: e.clientX, y: e.clientY};
    } });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) g0 = null; };
  ui.addEventListener('pointerup', up); ui.addEventListener('pointercancel', up);
  ui.style.pointerEvents = 'auto';

  $('[data-x]').addEventListener('click', () => session.end());
  if (onCamera) { $('[data-cam]').hidden = false; $('[data-cam]').addEventListener('click', () => { toCamera = true; session.end(); }); }

  renderer.setAnimationLoop((t, frame) => {
    if (!frame) return;
    const hits = frame.getHitTestResults(hitSource);
    lastHit = hits.length ? hits[0] : null;
    if (!placed) {
      const pose = lastHit && lastHit.getPose(refSpace);
      reticle.visible = !!pose && !!model;
      if (pose) { reticle.matrix.fromArray(pose.transform.matrix); if (model && msg.textContent === T.scan) msg.textContent = T.tap; }
    } else if (anchor && frame.trackedAnchors && frame.trackedAnchors.has(anchor)) {
      const p = frame.getPose(anchor.anchorSpace, refSpace);
      if (p) holder.position.setFromMatrixPosition(new THREE.Matrix4().fromArray(p.transform.matrix));
    }
    if (rooms.length && placed) showRooms();
    renderer.render(scene, camera);
  });

  function cleanup() {
    scene.environment?.dispose?.();
    renderer.setAnimationLoop(null);
    try { hitSource && hitSource.cancel(); } catch {}
    renderer.dispose(); renderer.domElement.remove(); ui.remove();
  }
  return true;
}
