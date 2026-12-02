import * as THREE from './vendor/three.module.min.js';

// ---------- настройки ----------
const CACHE_NAME = 'albamen-spike-v2';          // должно совпадать с sw.js
const STORE_KEY = 'albamen-spike-progress';
const PROGRESS_TTL_MS = 5 * 60 * 1000;          // прогресс живёт 5 минут
const START_POS = [0, 1.3, -0.5];

// Щипок: расстояние большой–указательный, в метрах.
// Сглаживаем по времени и используем гистерезис, чтобы офлайн-дрожание не срывало захват.
const PINCH_ON = 0.035;                         // щипок начался (было 0.025)
const PINCH_OFF = 0.055;                        // щипок закончился (было 0.045)
const SMOOTH = 0.5;                             // 0..1, чем меньше, тем плавнее
const GRAB_RADIUS = 0.14;                       // радиус захвата центра щипка
const TIP_GRAB_RADIUS = 0.10;                   // радиус захвата кончиком указательного пальца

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

scene.add(new THREE.GridHelper(6, 24, 0x4f7bff, 0x22305f));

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
let holder = -1;                                // 0 = левая, 1 = правая, -1 = никто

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
  cube.material.color.setHex(CUBE_COLOR);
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
setInterval(loadProgress, 5000);                // просроченный прогресс удаляется при проверке

// ---------- кнопка сброса в VR ----------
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

// ---------- отладочная панель в VR ----------
const PANEL_W = 640, PANEL_H = 420;
const panelCanvas = document.createElement('canvas');
panelCanvas.width = PANEL_W; panelCanvas.height = PANEL_H;
const pctx = panelCanvas.getContext('2d');
const panelTex = new THREE.CanvasTexture(panelCanvas);
panelTex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.64, 0.42),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: true })
);
panel.position.set(-0.55, 1.45, -0.7);
panel.rotation.y = 0.45;
scene.add(panel);

const state = {
  online: navigator.onLine, cache: 'проверяю…', cacheOk: false,
  hands: 0, controllers: 0,
  joints: [0, 0], jointsTotal: [0, 0],
  dist: [null, null], pinching: [false, false]
};

function drawPanel() {
  pctx.clearRect(0, 0, PANEL_W, PANEL_H);
  pctx.fillStyle = 'rgba(11,16,38,0.9)';
  pctx.fillRect(0, 0, PANEL_W, PANEL_H);
  pctx.strokeStyle = '#4f7bff'; pctx.lineWidth = 4; pctx.strokeRect(2, 2, PANEL_W - 4, PANEL_H - 4);
  pctx.font = 'bold 30px sans-serif'; pctx.textBaseline = 'middle';

  const left = progressSecondsLeft();
  const mm = left == null ? '—' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  const fmtHand = (i) => {
    const name = i === 0 ? 'Л' : 'П';
    const d = state.dist[i] == null ? '—' : (state.dist[i] * 100).toFixed(1) + ' см';
    return name + ': суставы ' + state.joints[i] + '/' + state.jointsTotal[i] +
      '  щипок ' + d + (state.pinching[i] ? ' ✔' : '');
  };
  const holdName = holder === -1 ? '—' : (holder === 0 ? 'левая' : 'правая');

  const lines = [
    [state.online ? 'Сеть: ONLINE' : 'Сеть: OFFLINE', state.online ? '#6ef0a0' : '#ff7b7b'],
    ['Кэш: ' + state.cache, state.cacheOk ? '#6ef0a0' : '#ffd166'],
    [state.hands > 0 ? 'Руки в сессии: ' + state.hands + '/2' : 'Руки не найдены', state.hands > 0 ? '#6ef0a0' : '#ffd166'],
    [fmtHand(0), '#e8ecff'],
    [fmtHand(1), '#e8ecff'],
    ['Держит: ' + holdName + '   Захватов: ' + grabs, '#e8ecff'],
    ['Порог ON/OFF: ' + (PINCH_ON * 100).toFixed(1) + '/' + (PINCH_OFF * 100).toFixed(1) + ' см', '#9aa3c7'],
    ['Прогресс сбросится: ' + mm, '#e8ecff']
  ];
  lines.forEach(([t, color], i) => { pctx.fillStyle = color; pctx.fillText(t, 24, 40 + i * 46); });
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
  return {
    dist: vA.distanceTo(vB),
    mid: vA.clone().add(vB).multiplyScalar(0.5),
    tip: vB.clone()
  };
}

const smoothDist = [null, null];
const grabOffset = new THREE.Vector3();

function updateHands() {
  hands.forEach((hand, idx) => {
    decorateJoints(hand);

    // счётчик видимых суставов для панели
    let vis = 0, total = 0;
    for (const name of JOINT_NAMES) {
      const j = hand.joints && hand.joints[name];
      if (j) { total++; if (j.visible) vis++; }
    }
    state.joints[idx] = vis;
    state.jointsTotal[idx] = total;

    const p = readPinch(hand);
    if (!p) {
      smoothDist[idx] = null;
      state.dist[idx] = null;
      state.pinching[idx] = false;
      if (holder === idx) release();
      return;
    }

    // сглаживание расстояния и гистерезис щипка
    smoothDist[idx] = smoothDist[idx] == null ? p.dist : smoothDist[idx] + (p.dist - smoothDist[idx]) * SMOOTH;
    const d = smoothDist[idx];
    state.dist[idx] = d;
    if (!state.pinching[idx] && d < PINCH_ON) state.pinching[idx] = true;
    else if (state.pinching[idx] && d > PINCH_OFF) state.pinching[idx] = false;

    // захват: центр щипка или кончик указательного пальца рядом с кубом
    const nearMid = p.mid.distanceTo(cube.position) < GRAB_RADIUS;
    const nearTip = p.tip.distanceTo(cube.position) < TIP_GRAB_RADIUS;
    if (state.pinching[idx] && holder === -1 && (nearMid || nearTip)) {
      holder = idx;
      grabOffset.copy(cube.position).sub(p.mid);
      cube.material.color.setHex(CUBE_HELD);
      grabs++;
    }

    if (holder === idx) {
      if (!state.pinching[idx]) release();
      else cube.position.copy(p.mid).add(grabOffset);
    }

    // нажатие кнопки сброса указательным пальцем
    if (p.tip.distanceTo(resetBtn.position) < 0.06 && performance.now() - lastResetPress > 1500) {
      lastResetPress = performance.now();
      resetProgress();
    }
  });
}
function release() {
  holder = -1;
  cube.material.color.setHex(CUBE_COLOR);
  saveProgress();
}

// ---------- сеть / кэш / входы ----------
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
  ui.xr.textContent = 'VR доступен. Включи отслеживание рук и нажми «Войти в VR».';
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
ui.reset.addEventListener('click', () => { resetProgress(); drawPanel(); });
initXR();

// ---------- цикл ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  if (holder === -1) cube.rotation.y += 0.005;
  if (renderer.xr.isPresenting) updateHands();
  renderer.render(scene, camera);
});