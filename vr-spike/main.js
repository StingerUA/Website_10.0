import * as THREE from './vendor/three.module.min.js';

// ---------- настройки ----------
const CACHE_NAME = 'albamen-vr-demo-v1';          // должно совпадать с sw.js
const STORE_KEY = 'albamen-vr-demo-progress';
const PROGRESS_TTL_MS = 5 * 60 * 1000;          // прогресс живёт 5 минут
const START_POS = [0, 1.3, -0.5];
const PINCH_ON = 0.025;                         // м: щипок начался
const PINCH_OFF = 0.045;                        // м: щипок закончился
const GRAB_RADIUS = 0.12;                       // м: насколько близко к кубу можно схватить

const $ = (id) => document.getElementById(id);
const ui = { enter: $('enter'), reset: $('reset'), net: $('net'), cache: $('cache'), xr: $('xrstate') };

// ---------- сцена ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1026);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.02, 100);
camera.position.set(0, 1.5, 0.7);
camera.lookAt(0, 1.3, -0.5);

scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x1a1f3a, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(1, 3, 1);
scene.add(sun);

const grid = new THREE.GridHelper(6, 24, 0x4f7bff, 0x22305f);
scene.add(grid);

// звёзды
{
  const n = 600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 12 + Math.random() * 8, a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI * 0.9;
    pos[i * 3] = Math.cos(a) * Math.sin(b) * r;
    pos[i * 3 + 1] = Math.cos(b) * r + 2;
    pos[i * 3 + 2] = Math.sin(a) * Math.sin(b) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05 })));
}

// куб
const CUBE_COLOR = 0xffd166, CUBE_HELD = 0x6ef0a0;
const cube = new THREE.Mesh(
  new THREE.BoxGeometry(0.15, 0.15, 0.15),
  new THREE.MeshStandardMaterial({ color: CUBE_COLOR, roughness: 0.4, metalness: 0.1 })
);
cube.position.fromArray(START_POS);
scene.add(cube);
let grabs = 0;

// ---------- прогресс (5 минут) ----------
function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ t: Date.now(), pos: cube.position.toArray(), grabs }));
  } catch (e) { /* хранилище может быть недоступно */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (Date.now() - p.t > PROGRESS_TTL_MS) { localStorage.removeItem(STORE_KEY); return null; }
    return p;
  } catch (e) { return null; }
}
function resetProgress() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  cube.position.fromArray(START_POS);
  cube.quaternion.identity();
  grabs = 0;
  holder = -1;
}
function progressSecondsLeft() {
  const p = loadProgress();
  if (!p) return null;
  return Math.max(0, Math.round((PROGRESS_TTL_MS - (Date.now() - p.t)) / 1000));
}
{
  const p = loadProgress();
  if (p) { cube.position.fromArray(p.pos); grabs = p.grabs || 0; }
}
setInterval(() => { loadProgress(); }, 5000); // просроченный прогресс удаляется при проверке

// ---------- кнопка сброса в VR (нажимается пальцем) ----------
function makeLabelTexture(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 128);
  x.fillStyle = fg; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const resetBtn = new THREE.Mesh(
  new THREE.BoxGeometry(0.16, 0.08, 0.03),
  new THREE.MeshBasicMaterial({ map: makeLabelTexture('СБРОС', '#d6454a', '#ffffff') })
);
resetBtn.position.set(0.4, 1.1, -0.5);
resetBtn.rotation.y = -0.4;
scene.add(resetBtn);
let lastResetPress = 0;

// ---------- информационная панель в VR ----------
const panelCanvas = document.createElement('canvas');
panelCanvas.width = 640; panelCanvas.height = 320;
const pctx = panelCanvas.getContext('2d');
const panelTex = new THREE.CanvasTexture(panelCanvas);
panelTex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.64, 0.32),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: true })
);
panel.position.set(-0.55, 1.4, -0.7);
panel.rotation.y = 0.45;
scene.add(panel);

const state = { online: navigator.onLine, cache: 'проверяю…', cacheOk: false, hands: 0, controllers: 0 };

function drawPanel() {
  pctx.clearRect(0, 0, 640, 320);
  pctx.fillStyle = 'rgba(11,16,38,0.88)';
  pctx.fillRect(0, 0, 640, 320);
  pctx.strokeStyle = '#4f7bff'; pctx.lineWidth = 4; pctx.strokeRect(2, 2, 636, 316);
  pctx.font = 'bold 34px sans-serif'; pctx.textBaseline = 'middle';
  const left = progressSecondsLeft();
  const mm = left == null ? '—' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  const lines = [
    [state.online ? 'Сеть: ONLINE' : 'Сеть: OFFLINE', state.online ? '#6ef0a0' : '#ff7b7b'],
    ['Кэш: ' + state.cache, state.cacheOk ? '#6ef0a0' : '#ffd166'],
    [state.hands > 0 ? 'Руки видны: ' + state.hands + '/2' : (state.controllers > 0 ? 'Положи контроллер — нужны руки' : 'Руки не найдены'), state.hands > 0 ? '#6ef0a0' : '#ffd166'],
    ['Захватов куба: ' + grabs, '#e8ecff'],
    ['Прогресс сбросится: ' + mm, '#e8ecff']
  ];
  lines.forEach(([t, color], i) => { pctx.fillStyle = color; pctx.fillText(t, 28, 44 + i * 58); });
  panelTex.needsUpdate = true;
}

// ---------- руки ----------
const hands = [renderer.xr.getHand(0), renderer.xr.getHand(1)];
hands.forEach((h) => scene.add(h));

const JOINT_NAMES = [
  'wrist',
  'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
  'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip',
  'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip',
  'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'
];
const jointGeo = new THREE.SphereGeometry(1, 10, 8);
const jointMat = new THREE.MeshStandardMaterial({ color: 0x7fe3ff, emissive: 0x1a5566 });
const tipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x555555 });

function decorateJoints(hand) {
  for (const name of JOINT_NAMES) {
    const j = hand.joints && hand.joints[name];
    if (j && !j.userData.decorated) {
      const isTip = name.endsWith('tip');
      const m = new THREE.Mesh(jointGeo, isTip ? tipMat : jointMat);
      m.scale.setScalar(isTip ? 0.009 : 0.006);
      j.add(m);
      j.userData.decorated = true;
    }
  }
}

const vA = new THREE.Vector3(), vB = new THREE.Vector3();
function readPinch(hand) {
  const t = hand.joints && hand.joints['thumb-tip'];
  const i = hand.joints && hand.joints['index-finger-tip'];
  if (!t || !i || !t.visible || !i.visible) return null;
  t.getWorldPosition(vA);
  i.getWorldPosition(vB);
  return { dist: vA.distanceTo(vB), mid: vA.clone().add(vB).multiplyScalar(0.5), tip: vB.clone() };
}

let holder = -1;                       // какая рука держит куб (-1 = никакая)
const pinching = [false, false];
const grabOffset = new THREE.Vector3();

function updateHands() {
  hands.forEach((hand, idx) => {
    decorateJoints(hand);
    const p = readPinch(hand);
    if (!p) { if (holder === idx) release(); pinching[idx] = false; return; }

    // гистерезис щипка
    if (!pinching[idx] && p.dist < PINCH_ON) pinching[idx] = true;
    else if (pinching[idx] && p.dist > PINCH_OFF) pinching[idx] = false;

    if (pinching[idx] && holder === -1 && p.mid.distanceTo(cube.position) < GRAB_RADIUS) {
      holder = idx;
      grabOffset.copy(cube.position).sub(p.mid);
      cube.material.color.setHex(CUBE_HELD);
      grabs++;
    }
    if (holder === idx) {
      if (!pinching[idx]) release();
      else cube.position.copy(p.mid).add(grabOffset);
    }

    // нажатие кнопки сброса указательным пальцем
    if (p.tip.distanceTo(resetBtn.position) < 0.06 && performance.now() - lastResetPress > 1500) {
      lastResetPress = performance.now();
      resetProgress();
      cube.material.color.setHex(CUBE_COLOR);
    }
  });
}
function release() {
  holder = -1;
  cube.material.color.setHex(CUBE_COLOR);
  saveProgress();
}

// ---------- статус сети / кэша / рук ----------
function refreshNet() {
  state.online = navigator.onLine;
  ui.net.textContent = state.online ? 'ONLINE' : 'OFFLINE';
  ui.net.className = state.online ? 'ok' : 'bad';
}
window.addEventListener('online', refreshNet);
window.addEventListener('offline', refreshNet);
refreshNet();

async function refreshCache() {
  try {
    const hasSW = !!navigator.serviceWorker && !!navigator.serviceWorker.controller;
    const names = await caches.keys();
    let n = 0;
    if (names.includes(CACHE_NAME)) n = (await (await caches.open(CACHE_NAME)).keys()).length;
    state.cacheOk = n > 0 && hasSW;
    state.cache = state.cacheOk ? 'готов (' + n + ' файлов)' : (n > 0 ? 'файлы есть, перезагрузи страницу' : 'не готов');
  } catch (e) {
    state.cacheOk = false; state.cache = 'недоступен';
  }
  ui.cache.textContent = state.cache;
  ui.cache.className = state.cacheOk ? 'ok' : 'bad';
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(refreshCache).catch(() => refreshCache());
  navigator.serviceWorker.addEventListener('controllerchange', refreshCache);
} else {
  refreshCache();
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

function refreshInputs() {
  const s = renderer.xr.getSession();
  let h = 0, c = 0;
  if (s) for (const src of s.inputSources) { if (src.hand) h++; else c++; }
  state.hands = h; state.controllers = c;
}
setInterval(() => { refreshInputs(); refreshCache(); drawPanel(); }, 1000);
drawPanel();

// ---------- вход в VR ----------
async function initXR() {
  if (!navigator.xr) { ui.xr.textContent = 'WebXR недоступен в этом браузере.'; return; }
  const ok = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
  if (!ok) { ui.xr.textContent = 'immersive-vr не поддерживается.'; return; }
  ui.xr.textContent = 'VR доступен. Положи контроллер, включи отслеживание рук и нажми «Войти в VR».';
  ui.enter.disabled = false;
}
ui.enter.addEventListener('click', async () => {
  try {
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'hand-tracking']
    });
    await renderer.xr.setSession(session);
    session.addEventListener('end', () => { ui.xr.textContent = 'Сессия VR закрыта.'; });
  } catch (e) {
    ui.xr.textContent = 'Не удалось войти в VR: ' + e.message;
  }
});
ui.reset.addEventListener('click', () => { resetProgress(); cube.material.color.setHex(CUBE_COLOR); drawPanel(); });
initXR();

// ---------- цикл ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop((time) => {
  cube.rotation.y += holder === -1 ? 0.005 : 0;
  if (renderer.xr.isPresenting) updateHands();
  renderer.render(scene, camera);
});
