import * as THREE from './vendor/three.module.min.js';

// ---------- настройки ----------
const CACHE_NAME = 'albamen-climb-v1';          // должно совпадать с sw.js
const STORE_KEY = 'albamen-climb-progress';
const PROGRESS_TTL_MS = 5 * 60 * 1000;          // прогресс хранится 5 минут
const RUN_SECONDS = 180;                        // 3 минуты на подъём
const WALL_Z = -0.55;                           // стена в полуметре перед игроком
const WALL_H = 30;                              // условная высота стены-скарпа, м
const WALL_W = 7;                               // половина ширины стены, м
const ROW_STEP = 0.6;                           // шаг между рядами зацепов, м
const GRAB_DIST = 0.13;                         // радиус захвата зацепа, м
const PINCH_ON = 0.035, PINCH_OFF = 0.055;      // щипок: порог включения/выключения, м
const SMOOTH = 0.5;                             // сглаживание расстояния щипка
const FALL_SPEED = 0.35;                        // падение без зацепа, м/с
const RESET_DIST = 0.07;                        // касание кнопки СБРОС, м

const $ = (id) => document.getElementById(id);
const ui = { enter: $('enter'), reset: $('reset'), net: $('net'), cache: $('cache'), xr: $('xrstate') };

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x5a3426, 0.006);  // пыльная марсианская дымка

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 1200);
camera.position.set(0, 1.6, 0);

// dolly — тело игрока. Лазание двигает dolly, камера и руки едут вместе с ним.
const dolly = new THREE.Group();
dolly.add(camera);
scene.add(dolly);

// свет: холодный ночной + тусклый "лунный"
scene.add(new THREE.HemisphereLight(0x7f93d8, 0x4a2415, 1.1));
const moon = new THREE.DirectionalLight(0xb7c6ff, 0.9);
moon.position.set(-4, 8, 5);
scene.add(moon);

// ---------- небо: градиент + Млечный путь ----------
const GN = new THREE.Vector3(0.35, 0.9, 0.25).normalize(); // плоскость Млечного пути

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    varying vec3 vDir;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float vnoise(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float n000 = hash(i), n100 = hash(i + vec3(1,0,0)), n010 = hash(i + vec3(0,1,0)), n110 = hash(i + vec3(1,1,0));
      float n001 = hash(i + vec3(0,0,1)), n101 = hash(i + vec3(1,0,1)), n011 = hash(i + vec3(0,1,1)), n111 = hash(i + vec3(1,1,1));
      return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
                 mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
    }
    void main() {
      vec3 d = normalize(vDir);
      float h = clamp(d.y, -0.2, 1.0);
      vec3 zenith = vec3(0.01, 0.015, 0.05);
      vec3 horizon = vec3(0.13, 0.09, 0.14);
      vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.8, h));
      // Млечный путь: мягкая полоса с тёмными пылевыми прожилками
      vec3 gn = normalize(vec3(0.35, 0.9, 0.25));
      float dd = dot(d, gn);
      float band = exp(-dd * dd * 40.0);
      float lanes = smoothstep(0.35, 0.7, vnoise(d * 7.0) * 0.6 + vnoise(d * 17.0) * 0.4);
      col += vec3(0.55, 0.55, 0.75) * band * (0.35 + 0.65 * vnoise(d * 11.0)) * (1.0 - 0.6 * lanes) * 0.55;
      // пыльная дымка у горизонта
      col += vec3(0.10, 0.04, 0.02) * (1.0 - smoothstep(0.0, 0.25, h));
      gl_FragColor = vec4(col, 1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMat);
sky.renderOrder = -10;
scene.add(sky);

// звёзды, гуще в полосе Млечного пути
{
  const N = 1800;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  let k = 0;
  while (k < N) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
    if (v.y < -0.02) continue;
    const inBand = Math.abs(v.dot(GN)) < 0.25;
    if (!inBand && Math.random() < 0.55) continue;
    const r = 800;
    pos.set([v.x * r, v.y * r, v.z * r], k * 3);
    const b = 0.6 + Math.random() * 0.4;
    col.set([b, b * 0.95, b], k * 3);
    k++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({
    size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false
  })));
}

// Фобос и Деймос — маленькие точки в небе
{
  const m = new THREE.MeshBasicMaterial({ color: 0xd8cbb8, fog: false });
  const phobos = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 8), m);
  phobos.position.set(-280, 260, 250);
  const deimos = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 6), m);
  deimos.position.set(200, 320, -360);
  scene.add(phobos, deimos);
}

// северное сияние: занавеси на цилиндре над горизонтом (стилизация)
const auroraMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  fog: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `
    varying vec2 vUv; varying vec3 vPos;
    void main() {
      vUv = uv; vPos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv; varying vec3 vPos;
    void main() {
      float a = atan(vPos.z, vPos.x);
      float w1 = sin(a * 5.0 + uTime * 0.4 + sin(a * 3.0 - uTime * 0.2) * 1.8);
      float w2 = sin(a * 11.0 - uTime * 0.7 + vUv.y * 6.0);
      float curtain = pow(clamp(0.5 + 0.5 * w1, 0.0, 1.0), 2.5) * (0.6 + 0.4 * w2 * w2);
      float vert = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
      vec3 green = vec3(0.25, 1.0, 0.55);
      vec3 purple = vec3(0.65, 0.35, 1.0);
      vec3 c = mix(green, purple, smoothstep(0.4, 0.9, vUv.y + 0.2 * w2));
      gl_FragColor = vec4(c, curtain * vert * 0.5);
    }`
});
const aurora = new THREE.Mesh(new THREE.CylinderGeometry(280, 280, 120, 128, 1, true), auroraMat);
aurora.position.y = 75;
scene.add(aurora);

// ---------- Олимп: дальний конус вулкана ----------
const olympus = new THREE.Mesh(
  new THREE.ConeGeometry(520, 150, 72, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x8c4428, roughness: 1, flatShading: true, side: THREE.DoubleSide })
);
olympus.position.set(0, 75, -520);
scene.add(olympus);

// ---------- поверхность ----------
const groundGeo = new THREE.PlaneGeometry(900, 900, 180, 180);
groundGeo.rotateX(-Math.PI / 2);
{
  const p = groundGeo.attributes.position;
  const cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let h = Math.sin(x * 0.05) * 0.5 + Math.cos(z * 0.04) * 0.7 + Math.sin((x + z) * 0.21) * 0.12 + Math.sin(x * 0.9 + z * 1.3) * 0.05;
    const flat = Math.min(1, Math.max(0, (Math.abs(z + 1) - 3) / 8)); // ровно у базы и у стены
    p.setY(i, h * flat);
    const s = 0.8 + 0.2 * Math.sin(x * 0.3 + z * 0.2) + (Math.random() - 0.5) * 0.08;
    cols.push(0.60 * s, 0.30 * s, 0.18 * s);
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  groundGeo.computeVertexNormals();
}
scene.add(new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));

// камни на поверхности
{
  const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b3320, roughness: 1, flatShading: true });
  for (let i = 0; i < 60; i++) {
    const r = new THREE.Mesh(rockGeo, rockMat);
    const s = 0.2 + Math.random() * 0.8;
    r.scale.set(s, s * 0.6, s);
    r.position.set((Math.random() - 0.5) * 30, 0, -3 - Math.random() * 12);
    r.rotation.set(Math.random(), Math.random(), Math.random());
    scene.add(r);
  }
}

// ---------- стена-скарп ----------
const wallGeo = new THREE.PlaneGeometry(WALL_W * 2, WALL_H, 56, 60);
wallGeo.translate(0, WALL_H / 2, 0);
{
  const p = wallGeo.attributes.position;
  const cols = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const n = Math.sin(x * 1.7 + y * 0.9) * 0.05 + Math.sin(x * 4.3 - y * 2.1) * 0.02 + Math.sin(y * 7.1 + x * 0.3) * 0.01;
    p.setZ(i, n);
    const t = Math.min(1, y / WALL_H);
    const k = 0.75 + 0.25 * Math.sin(x * 0.9 + y * 0.4);
    cols.push((0.55 * k + 0.1 * t), 0.28 * k, 0.18 * k);
  }
  wallGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  wallGeo.computeVertexNormals();
}
const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
wall.position.set(0, 0, WALL_Z);
scene.add(wall);

// ---------- зацепы ----------
const holds = [];                                // { mesh, holder }  holder: -1 или 0/1
const holdGeo = new THREE.DodecahedronGeometry(0.1, 0);
const holdMat = new THREE.MeshStandardMaterial({ color: 0x7a2e1a, roughness: 0.8, emissive: 0x2a0f05 });
function addHold(x, y) {
  const s = 0.75 + Math.random() * 0.5;
  const m = new THREE.Mesh(holdGeo, holdMat);
  m.scale.set(s, s * 0.7, s * 0.9);
  m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  m.position.set(x, y, WALL_Z + 0.1);
  scene.add(m);
  holds.push({ mesh: m, holder: -1 });
}
for (let row = 0, y = 0.9; y < WALL_H - 0.5; row++, y += ROW_STEP) {
  const off = row % 2 ? 0.7 : -0.7;
  addHold(off + (Math.random() - 0.5) * 1.2, y + (Math.random() - 0.5) * 0.12);
  addHold(-off * 0.9 + (Math.random() - 0.5) * 1.2, y + 0.25 + Math.random() * 0.1);
}

// ---------- стартовая марсианская база ----------
{
  const base = new THREE.Group();
  base.position.set(-6, 0, -3);
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.6 });
  const domes = [[0, 0, 0, 1.6], [-3.2, 0, 0.8, 1.1], [2.8, 0, -0.6, 1.2]];
  for (const [x, y, z, r] of domes) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    d.position.set(x, y, z);
    base.add(d);
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(r * 0.8, 0.08, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffa640, emissiveIntensity: 0.8 })
    );
    win.position.set(x, 0.2, z + r + 0.02);
    base.add(win);
  }
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1d2a57, roughness: 0.3, metalness: 0.6 }));
  panel.position.set(-1.5, 1.4, 2.8);
  panel.rotation.x = -0.35;
  base.add(panel);
  const rover = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0xc8c2b8 }));
  rover.position.set(3.2, 0.3, 2.2);
  base.add(rover);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3030, fog: false }));
  beacon.position.set(0, 3.2, 0);
  base.add(beacon);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x9aa0b0 }));
  mast.position.set(0, 1.6, 0);
  base.add(mast);
  scene.add(base);
  window.__beacon = beacon;
}

// ---------- кнопка СБРОС у базы ----------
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
resetBtn.position.set(3.4, 1.2, -0.6);
resetBtn.rotation.y = -0.6;
scene.add(resetBtn);
let lastResetPress = 0;

// ---------- панель статуса (едет вместе с игроком) ----------
const PW = 720, PH = 460;
const pc = document.createElement('canvas');
pc.width = PW; pc.height = PH;
const pctx = pc.getContext('2d');
const panelTex = new THREE.CanvasTexture(pc);
panelTex.colorSpace = THREE.SRGBColorSpace;
const panel = new THREE.Mesh(
  new THREE.PlaneGeometry(0.72, 0.46),
  new THREE.MeshBasicMaterial({ map: panelTex, transparent: true })
);
panel.position.set(0.55, 1.35, -0.4);
panel.rotation.y = -0.6;
dolly.add(panel);

// ---------- руки ----------
const hands = [renderer.xr.getHand(0), renderer.xr.getHand(1)];
hands.forEach((h) => dolly.add(h));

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

const vT = new THREE.Vector3(), vI = new THREE.Vector3();
function readPinch(hand) {
  const t = hand.joints && hand.joints['thumb-tip'];
  const i = hand.joints && hand.joints['index-finger-tip'];
  if (!t || !i || !t.visible || !i.visible) return null;
  t.getWorldPosition(vT);
  i.getWorldPosition(vI);
  return {
    dist: vT.distanceTo(vI),
    mid: vT.clone().add(vI).multiplyScalar(0.5),
    tip: vI.clone()
  };
}

// ---------- состояние забега ----------
let state = 'idle';                              // idle | play | won | lost
let timeLeft = RUN_SECONDS;
let grabs = 0;
const holdOf = [-1, -1];                         // индекс зацепа, который держит каждая рука
const pinching = [false, false];
const smoothDist = [null, null];
let handsSeen = 0;

function dropHold(i) {
  if (holdOf[i] !== -1) {
    holds[holdOf[i]].holder = -1;
    holdOf[i] = -1;
    saveProgress();
  }
}

// ---------- прогресс (5 минут) ----------
function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ t: Date.now(), y: dolly.position.y, left: timeLeft, grabs }));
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

function resetRun() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  dolly.position.set(0, 0, 0);
  holds.forEach((h) => { h.holder = -1; });
  holdOf[0] = holdOf[1] = -1;
  pinching[0] = pinching[1] = false;
  smoothDist[0] = smoothDist[1] = null;
  timeLeft = RUN_SECONDS;
  grabs = 0;
  state = renderer.xr.isPresenting ? 'play' : 'idle';
}

function startRun() {
  const saved = loadProgress();
  if (saved && saved.left > 0 && saved.y < WALL_H - 1.5) {
    dolly.position.set(0, saved.y, 0);
    timeLeft = saved.left;
    grabs = saved.grabs || 0;
    holds.forEach((h) => { h.holder = -1; });
    holdOf[0] = holdOf[1] = -1;
    state = 'play';
  } else {
    resetRun();
    state = 'play';
  }
}

// ---------- лазание ----------
const glue = new THREE.Vector3();
function updateHands() {
  glue.set(0, 0, 0);
  let n = 0;

  hands.forEach((hand, i) => {
    decorateJoints(hand);
    const p = readPinch(hand);
    if (!p) { dropHold(i); pinching[i] = false; smoothDist[i] = null; return; }

    // кнопка СБРОС (касание указательным)
    if (p.tip.distanceTo(resetBtn.position) < RESET_DIST && performance.now() - lastResetPress > 1500) {
      lastResetPress = performance.now();
      resetRun();
      return;
    }

    // щипок: сглаживание + гистерезис
    smoothDist[i] = smoothDist[i] == null ? p.dist : smoothDist[i] + (p.dist - smoothDist[i]) * SMOOTH;
    const d = smoothDist[i];
    if (!pinching[i] && d < PINCH_ON) pinching[i] = true;
    else if (pinching[i] && d > PINCH_OFF) pinching[i] = false;

    if (!pinching[i]) { dropHold(i); return; }

    // захват ближайшего свободного зацепа
    if (holdOf[i] === -1) {
      let best = -1, bestD = GRAB_DIST;
      holds.forEach((h, k) => {
        if (h.holder !== -1) return;
        const dd = h.mesh.position.distanceTo(p.mid);
        if (dd < bestD) { bestD = dd; best = k; }
      });
      if (best !== -1) {
        holds[best].holder = i;
        holdOf[i] = best;
        grabs++;
      }
    }

    // тело "привязано" к зацепу: если тянешь руку вниз, тело поднимается
    if (holdOf[i] !== -1) {
      const target = holds[holdOf[i]].mesh.position;
      glue.x += target.x - p.mid.x;
      glue.y += target.y - p.mid.y;
      n++;
    }
  });

  if (state === 'play' && n > 0) {
    dolly.position.x += glue.x / n;
    dolly.position.y += glue.y / n;
  }
}

function updateBody(dt) {
  const holding = holdOf[0] !== -1 || holdOf[1] !== -1;
  if (!holding) dolly.position.y -= FALL_SPEED * dt;
  if (dolly.position.y < 0) dolly.position.y = 0;
  dolly.position.x = THREE.MathUtils.clamp(dolly.position.x, -WALL_W + 0.5, WALL_W - 0.5);
}

function tick(dt) {
  if (state !== 'play') return;
  timeLeft -= dt;
  updateBody(dt);
  if (dolly.position.y >= WALL_H - 1.5) { state = 'won'; saveProgress(); }
  else if (timeLeft <= 0) { timeLeft = 0; state = 'lost'; saveProgress(); }
}

// ---------- панель ----------
function fmtTime(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
}
function drawPanel() {
  pctx.fillStyle = 'rgba(11,16,38,0.92)';
  pctx.fillRect(0, 0, PW, PH);
  pctx.strokeStyle = '#4f7bff'; pctx.lineWidth = 4;
  pctx.strokeRect(2, 2, PW - 4, PH - 4);

  const title = state === 'won' ? 'ВЕРШИНА!' : state === 'lost' ? 'ВРЕМЯ ВЫШЛО' : state === 'play' ? 'Олимп: подъём' : 'Нажми «Войти в VR»';
  const color = state === 'won' ? '#6ef0a0' : state === 'lost' ? '#ff7b7b' : '#ffd166';
  pctx.font = 'bold 40px sans-serif';
  pctx.fillStyle = color;
  pctx.fillText(title, 24, 52);

  pctx.font = '32px sans-serif';
  pctx.fillStyle = '#e8ecff';
  const lines = [
    'Высота: ' + dolly.position.y.toFixed(1) + ' м из ' + WALL_H,
    'Осталось: ' + fmtTime(timeLeft),
    'Захватов: ' + grabs + '   Держу: ' + (holdOf[0] !== -1 ? 'Л ' : '- ') + (holdOf[1] !== -1 ? 'П' : '-'),
    'Руки в трекинге: ' + handsSeen + '/2',
    'Сеть: ' + (navigator.onLine ? 'ONLINE' : 'OFFLINE')
  ];
  lines.forEach((t, i) => pctx.fillText(t, 24, 124 + i * 56));

  pctx.font = '24px sans-serif';
  pctx.fillStyle = '#9aa3c7';
  pctx.fillText('Щипок у зацепа — захват. Тяни руку вниз — поднимаешься.', 24, 434);
  panelTex.needsUpdate = true;
}

// ---------- сеть / кэш / входы ----------
function refreshNet() {
  ui.net.textContent = navigator.onLine ? 'ONLINE' : 'OFFLINE';
  ui.net.className = navigator.onLine ? 'ok' : 'bad';
}
window.addEventListener('online', refreshNet);
window.addEventListener('offline', refreshNet);
refreshNet();

async function refreshCache() {
  let text = 'не готов', ok = false;
  try {
    const hasSW = !!navigator.serviceWorker && !!navigator.serviceWorker.controller;
    const names = await caches.keys();
    let n = 0;
    if (names.includes(CACHE_NAME)) n = (await (await caches.open(CACHE_NAME)).keys()).length;
    ok = n > 0 && hasSW;
    text = ok ? 'готов (' + n + ' файлов)' : (n > 0 ? 'перезагрузи страницу' : 'не готов');
  } catch (e) {
    text = 'недоступен';
  }
  ui.cache.textContent = text;
  ui.cache.className = ok ? 'ok' : 'bad';
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(refreshCache).catch(refreshCache);
  navigator.serviceWorker.addEventListener('controllerchange', refreshCache);
} else {
  refreshCache();
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

function refreshInputs() {
  const s = renderer.xr.getSession();
  let h = 0;
  if (s) for (const src of s.inputSources) { if (src.hand) h++; }
  handsSeen = h;
}
setInterval(() => { refreshInputs(); refreshCache(); drawPanel(); }, 500);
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
    startRun();
    ui.xr.textContent = 'Лезь! Щипок у зацепа — захват.';
    session.addEventListener('end', () => {
      state = 'idle';
      saveProgress();
      ui.xr.textContent = 'Сессия VR закрыта. Прогресс сохранён на 5 минут.';
    });
  } catch (e) {
    ui.xr.textContent = 'Не удалось войти в VR: ' + e.message;
  }
});
ui.reset.addEventListener('click', () => { resetRun(); drawPanel(); });
initXR();

// ---------- цикл ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastT = performance.now();
let lastSave = 0;
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;

  if (renderer.xr.isPresenting) {
    updateHands();
    tick(dt);
    if (state === 'play' && now - lastSave > 2000) { saveProgress(); lastSave = now; }
  }

  auroraMat.uniforms.uTime.value = now / 1000;
  if (window.__beacon) window.__beacon.visible = Math.floor(now / 800) % 2 === 0;

  renderer.render(scene, camera);
});
