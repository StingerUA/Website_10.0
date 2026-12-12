import * as THREE from './vendor/three.module.min.js';

// =====================================================================
//  Albamen ve Lara — «Олимп: подъём» (WebXR, Meta Quest 3, только руки)
// =====================================================================

// ---------- настройки ----------
const CACHE_NAME = 'albamen-climb-v3';     // должно совпадать с sw.js
const STORE_KEY = 'albamen-climb-progress-v3';
const PROGRESS_TTL_MS = 5 * 60 * 1000;     // прогресс хранится 5 минут
const RUN_SECONDS = 180;                   // 3 минуты на подъём

const BASE_Z = 10;                         // где стоит игрок на старте (у базы), м
const WALK_SECONDS = 9;                    // сколько длится подход к стене
const WALL_Z = -0.7;                       // плоскость стены перед игроком
const CLIMB_H = 24;                        // высота уступа в игре, м
const LEDGES = [6, 12, 18];                // полки-чекпоинты: падение останавливается на них
const CORRIDOR = 1.6;                      // половина ширины полосы зацепов
const ROW_STEP = 0.45;                     // шаг рядов зацепов по высоте

const GRAB_R = 0.16;                       // радиус захвата зацепа, м
const PINCH_ON = 0.03, PINCH_OFF = 0.055;  // щипок по суставам: включение / выключение
const FALL_SPEED = 0.5;                    // падение без зацепов, м/с
const FALL_GRACE = 0.7;                    // сколько секунд можно висеть без рук, чтобы перехватиться
const MAX_STEP = 0.25;                     // защита от рывков трекинга, м за кадр
const RESET_HOLD = 0.8;                    // сколько секунд держать палец на кнопке СБРОС

const $ = (id) => document.getElementById(id);
const ui = { enter: $('enter'), reset: $('reset'), net: $('net'), cache: $('cache'), xr: $('xrstate') };

// ---------- шум для рельефа ----------
function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * noise2(x * f, y * f); f *= 2.03; amp *= 0.5; }
  return s;
}
const smooth = (t) => t * t * (3 - 2 * t);

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x24140f, 45, 520);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.03, 2000);
camera.position.set(0, 1.6, 0);

// dolly — «тело» игрока. Подход и лазание двигают dolly; голова и руки едут вместе с ним.
const dolly = new THREE.Group();
dolly.position.set(0, 0, BASE_Z);
dolly.add(camera);
scene.add(dolly);

// ---------- свет ----------
scene.add(new THREE.HemisphereLight(0x8a9bd6, 0x3a1c10, 0.9));
const moonLight = new THREE.DirectionalLight(0xc4ccff, 0.75);
moonLight.position.set(-6, 10, 8);
scene.add(moonLight);

// налобный фонарь: светит туда, куда смотришь
const headlamp = new THREE.SpotLight(0xfff1dc, 4, 18, 0.55, 0.6, 1);
headlamp.position.set(0, 0.05, 0);
headlamp.target.position.set(0, -0.25, -1);
camera.add(headlamp, headlamp.target);

// ---------- небо: градиент + Млечный путь ----------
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
    float fbm(vec3 p) { return vnoise(p) * 0.5 + vnoise(p * 2.1) * 0.25 + vnoise(p * 4.3) * 0.125 + vnoise(p * 8.7) * 0.0625; }
    void main() {
      vec3 d = normalize(vDir);
      float h = clamp(d.y, -0.2, 1.0);
      vec3 zenith  = vec3(0.006, 0.008, 0.03);
      vec3 horizon = vec3(0.11, 0.07, 0.10);
      vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.7, h));
      // Млечный путь: полоса со звёздной дымкой и тёмными пылевыми прожилками
      vec3 gn = normalize(vec3(0.35, 0.9, 0.25));
      float dd = dot(d, gn);
      float band = exp(-dd * dd * 26.0);
      float core = exp(-dd * dd * 110.0);
      float glow = fbm(d * 9.0);
      float lanes = smoothstep(0.45, 0.72, fbm(d * 14.0 + 3.1));
      vec3 mw = vec3(0.62, 0.60, 0.80) * band * (0.35 + 0.9 * glow) + vec3(0.85, 0.72, 0.55) * core * glow;
      col += mw * (1.0 - 0.75 * lanes) * 0.6;
      // пыльная дымка у горизонта
      col += vec3(0.12, 0.05, 0.03) * (1.0 - smoothstep(0.0, 0.22, h));
      gl_FragColor = vec4(col, 1.0);
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), skyMat);
sky.renderOrder = -10;
sky.frustumCulled = false;
scene.add(sky);

// звёзды: тысячи точек, гуще в полосе Млечного пути
const GN = new THREE.Vector3(0.35, 0.9, 0.25).normalize();
function makeStars(count, size, bandBias) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  let k = 0;
  while (k < count) {
    const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.01) continue;
    v.normalize();
    if (v.y < -0.03) continue;
    const inBand = Math.abs(v.dot(GN)) < 0.22;
    if (!inBand && Math.random() < bandBias) continue;
    v.multiplyScalar(1200);
    pos.set([v.x, v.y, v.z], k * 3);
    const t = Math.random();
    const b = 0.55 + Math.random() * 0.45;
    // немного разных оттенков: голубые, белые, тёплые
    if (t < 0.2) col.set([b * 0.8, b * 0.88, b], k * 3);
    else if (t < 0.35) col.set([b, b * 0.85, b * 0.7], k * 3);
    else col.set([b, b, b], k * 3);
    k++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false }));
  p.frustumCulled = false;
  return p;
}
scene.add(makeStars(3500, 1.4, 0.55));
scene.add(makeStars(250, 2.6, 0.2));

// Земля — яркая голубоватая «звезда» над горизонтом
{
  const earth = new THREE.Mesh(new THREE.SphereGeometry(4, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fc4ff, fog: false }));
  earth.position.set(700, 260, -800);
  scene.add(earth);
}

// Фобос и Деймос
const moonMat = new THREE.MeshBasicMaterial({ color: 0xd9cdb8, fog: false });
const phobos = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), moonMat);
const deimos = new THREE.Mesh(new THREE.SphereGeometry(3.5, 10, 8), moonMat);
deimos.position.set(320, 520, -700);
scene.add(phobos, deimos);

// ---------- полярное сияние (зелёное, как на снимках марсохода Perseverance) ----------
const auroraMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uBoost: { value: 1 } },
  vertexShader: `
    varying vec2 vUv; varying vec3 vPos;
    void main() {
      vUv = uv; vPos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform float uTime; uniform float uBoost;
    varying vec2 vUv; varying vec3 vPos;
    void main() {
      float a = atan(vPos.z, vPos.x);
      float w1 = sin(a * 4.0 + uTime * 0.25 + sin(a * 2.0 - uTime * 0.13) * 2.2);
      float w2 = sin(a * 23.0 - uTime * 0.9 + vUv.y * 9.0 + w1 * 2.0);
      float w3 = sin(a * 9.0 + uTime * 0.4);
      float curtain = pow(clamp(0.5 + 0.5 * w1, 0.0, 1.0), 2.2) * (0.55 + 0.45 * w2 * w2) * (0.7 + 0.3 * w3);
      float vert = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
      vec3 green = vec3(0.25, 1.0, 0.5);
      vec3 teal  = vec3(0.2, 0.75, 0.9);
      vec3 rose  = vec3(0.85, 0.35, 0.7);
      vec3 c = mix(green, teal, smoothstep(0.35, 0.7, vUv.y));
      c = mix(c, rose, smoothstep(0.7, 1.0, vUv.y) * 0.6);
      gl_FragColor = vec4(c, curtain * vert * 0.42 * uBoost);
    }`
});
const aurora = new THREE.Mesh(new THREE.CylinderGeometry(600, 600, 300, 160, 1, true), auroraMat);
aurora.position.y = 210;
aurora.frustumCulled = false;
scene.add(aurora);

// ---------- поверхность Марса ----------
function groundHeight(x, z) {
  const big = (fbm(x * 0.012, z * 0.012, 4) - 0.5) * 18;
  const mid = (fbm(x * 0.06 + 7, z * 0.06 - 3, 3) - 0.5) * 2.2;
  const fine = (noise2(x * 0.6, z * 0.6) - 0.5) * 0.12;
  // ровная площадка: база, тропа и подножие стены
  const dx = Math.max(0, Math.abs(x) - 7) / 10;
  const dz = Math.max(0, z - 20) / 10 + Math.max(0, -z - 2) / 4;
  const flat = Math.min(1, Math.hypot(dx, dz));
  return (big * 0.6 + mid + fine) * smooth(flat);
}
{
  const size = 700, seg = 170;
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    // за стеной (z < -3) поверхность уходит под уступ, её не видно снизу
    const y = z < -3 ? -2 : groundHeight(x, z);
    p.setY(i, y);
    const n = fbm(x * 0.05, z * 0.05, 3);
    const dust = fbm(x * 0.2 + 11, z * 0.2, 2);
    const s = 0.75 + 0.35 * n;
    cols[i * 3] = (0.58 + 0.1 * dust) * s;
    cols[i * 3 + 1] = (0.27 + 0.05 * dust) * s;
    cols[i * 3 + 2] = (0.16 + 0.02 * dust) * s;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
}

// камни: один InstancedMesh — быстро для Quest
{
  const N = 260;
  const geo = new THREE.DodecahedronGeometry(0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x5e2c1b, roughness: 1, flatShading: true });
  const rocks = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), t = new THREE.Vector3();
  let k = 0;
  while (k < N) {
    const x = (Math.random() - 0.5) * 120;
    const z = -2 + Math.random() * 80;
    if (Math.abs(x) < 2.2 && z > -2 && z < BASE_Z + 2) continue; // не на тропе
    const sc = 0.15 + Math.pow(Math.random(), 3) * 2.2;
    s.set(sc, sc * (0.5 + Math.random() * 0.4), sc * (0.8 + Math.random() * 0.4));
    q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
    t.set(x, groundHeight(x, z) + sc * 0.15, z);
    m.compose(t, q, s);
    rocks.setMatrixAt(k++, m);
  }
  scene.add(rocks);
}

// ---------- текстура скалы (процедурная, без файлов) ----------
function makeRockTexture() {
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const strata = Math.sin(y * 0.11 + fbm(x * 0.03, y * 0.02, 2) * 6) * 0.5 + 0.5;
      const grain = fbm(x * 0.08, y * 0.08, 3);
      const crack = Math.pow(1 - Math.abs(noise2(x * 0.05, y * 0.012) - 0.5) * 2, 18);
      const v = 0.55 + 0.25 * strata + 0.3 * (grain - 0.5) - 0.35 * crack;
      const i = (y * W + x) * 4;
      img.data[i] = Math.min(255, 170 * v + 20);
      img.data[i + 1] = Math.min(255, 85 * v + 10);
      img.data[i + 2] = Math.min(255, 55 * v + 8);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 3);
  tex.anisotropy = 4;
  return tex;
}
const rockTex = makeRockTexture();

// ---------- уступ Олимпа (стена) ----------
// выступ стены к игроку (+z) в точке (x, y)
function wallBulge(x, y) {
  const amp = Math.abs(x) < CORRIDOR + 0.6 ? 0.12 : 0.9;
  return (fbm(x * 0.25 + 3, y * 0.25, 3) - 0.5) * 2 * amp + (noise2(x * 1.7, y * 1.7) - 0.5) * 0.05;
}
{
  const WW = 140, HH = CLIMB_H + 1;
  const g = new THREE.PlaneGeometry(WW, HH, 140, 50);
  g.translate(0, HH / 2 - 1, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // по краям стена изгибается назад — не видно, что это плоскость
    const curve = Math.pow(Math.abs(x) / (WW / 2), 2) * 25;
    p.setZ(i, wallBulge(x, y) - curve);
  }
  g.computeVertexNormals();
  const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95, color: 0xd0a090 }));
  wall.position.z = WALL_Z;
  scene.add(wall);
}

// плато на вершине уступа и далёкий щит вулкана
{
  const g = new THREE.PlaneGeometry(400, 400, 60, 60);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const back = Math.max(0, -z - 200) ;
    p.setY(i, (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 3 + back * 0.03);
  }
  g.computeVertexNormals();
  const plateau = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x7a3a24, roughness: 1, flatShading: true }));
  plateau.position.set(0, CLIMB_H, WALL_Z - 200.6);
  scene.add(plateau);

  const shield = new THREE.Mesh(
    new THREE.ConeGeometry(1400, 160, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x6e331f, roughness: 1, side: THREE.DoubleSide })
  );
  shield.position.set(0, CLIMB_H + 80, -1500);
  scene.add(shield);
}

// дальние горы по кругу (силуэты кратеров и холмов)
{
  const g = new THREE.CylinderGeometry(480, 480, 1, 128, 8, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const a = Math.atan2(z, x);
    const h = 8 + fbm(Math.cos(a) * 4 + 10, Math.sin(a) * 4, 4) * 45;
    p.setY(i, (y + 0.5) * h - 6);
  }
  g.computeVertexNormals();
  const hills = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a2216, roughness: 1, side: THREE.BackSide }));
  hills.position.z = 60;
  scene.add(hills);
}

// полки-чекпоинты
const ledgeMat = new THREE.MeshStandardMaterial({ map: rockTex, color: 0xb88a78, roughness: 1 });
for (const y of LEDGES) {
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(2 * CORRIDOR + 1.2, 0.18, 0.9), ledgeMat);
  ledge.position.set(0, y - 0.09, WALL_Z + 0.42);
  scene.add(ledge);
  const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xcfd3dc }));
  flag.position.set(CORRIDOR + 0.3, y + 0.45, WALL_Z + 0.5);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshBasicMaterial({ color: 0x4f7bff, side: THREE.DoubleSide }));
  cloth.position.set(CORRIDOR + 0.45, y + 0.8, WALL_Z + 0.5);
  scene.add(flag, cloth);
}

// ---------- зацепы ----------
const holds = [];          // { mesh, holder }
const holdGeo = new THREE.DodecahedronGeometry(0.07, 0);
const holdMatIdle = new THREE.MeshStandardMaterial({ color: 0xc9774f, roughness: 0.7, emissive: 0x3a1408, flatShading: true });
const holdMatNear = new THREE.MeshStandardMaterial({ color: 0xffc070, roughness: 0.5, emissive: 0x8a4a10, flatShading: true });
const holdMatHeld = new THREE.MeshStandardMaterial({ color: 0x7cf0a8, roughness: 0.5, emissive: 0x1f6a3a, flatShading: true });
function addHold(x, y) {
  const s = 0.9 + Math.random() * 0.6;
  const m = new THREE.Mesh(holdGeo, holdMatIdle);
  m.scale.set(s * 1.3, s * 0.8, s);
  m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  m.position.set(x, y, WALL_Z + wallBulge(x, y) + 0.06);
  scene.add(m);
  holds.push({ mesh: m, holder: -1 });
}
for (let row = 0, y = 0.8; y < CLIMB_H + 0.6; row++, y += ROW_STEP) {
  const shift = (row % 2 ? 0.35 : -0.35);
  addHold(-0.55 + shift + (Math.random() - 0.5) * 0.3, y + (Math.random() - 0.5) * 0.08);
  addHold(0.55 + shift + (Math.random() - 0.5) * 0.3, y + 0.15 + (Math.random() - 0.5) * 0.08);
  if (row % 3 === 0) addHold((Math.random() - 0.5) * 2 * CORRIDOR, y + 0.25);
}

// ---------- марсианская база (старт) ----------
const baseGroup = new THREE.Group();
{
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.55, metalness: 0.1 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x8b8f9c, roughness: 0.4, metalness: 0.6 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffd8a0, emissive: 0xffa640, emissiveIntensity: 1.6 });
  const domes = [[-4.5, 13, 2.2], [4.8, 14.5, 1.8], [-1, 17, 2.6], [7.5, 11, 1.2]];
  for (const [x, z, r] of domes) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    d.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.05, z);
    const win = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, 0.12, 0.05), winMat);
    const dir = new THREE.Vector3(-x, 0, BASE_Z - z).normalize();
    win.position.set(x + dir.x * r * 0.93, r * 0.35, z + dir.z * r * 0.93);
    win.lookAt(win.position.x + dir.x, win.position.y, win.position.z + dir.z);
    baseGroup.add(d, ring, win);
  }
  // переходные туннели
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.6 });
  const tube = (a, b) => {
    const A = new THREE.Vector3(a[0], 0.5, a[1]), B = new THREE.Vector3(b[0], 0.5, b[1]);
    const len = A.distanceTo(B);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, len, 16), tubeMat);
    t.position.copy(A).add(B).multiplyScalar(0.5);
    t.lookAt(B); t.rotateX(Math.PI / 2);
    baseGroup.add(t);
  };
  tube([-4.5, 13], [-1, 17]);
  tube([-1, 17], [4.8, 14.5]);
  // солнечные панели
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1b2a5c, roughness: 0.25, metalness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 1.1), panelMat);
    pnl.position.set(-9.5, 1.1, 10 + i * 1.6);
    pnl.rotation.x = -0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), ringMat);
    leg.position.set(-9.5, 0.55, 10 + i * 1.6);
    baseGroup.add(pnl, leg);
  }
  // марсоход
  const rover = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.9), new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.5 }));
  body.position.y = 0.55;
  rover.add(body);
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.15, 14);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.9 });
  for (const wx of [-0.5, 0, 0.5]) for (const wz of [-0.5, 0.5]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.22, wz);
    rover.add(w);
  }
  const mastR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), ringMat);
  mastR.position.set(0.5, 1.15, 0);
  rover.add(mastR);
  rover.position.set(3.2, 0, 8.5);
  rover.rotation.y = -0.6;
  baseGroup.add(rover);
  // мачта с маяком
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4, 8), ringMat);
  mast.position.set(-1, 4.6, 17);
  baseGroup.add(mast);
  scene.add(baseGroup);
}
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030, fog: false }));
beacon.position.set(-1, 6.7, 17);
scene.add(beacon);
const baseLamp = new THREE.PointLight(0xffb070, 6, 16, 1.2);
baseLamp.position.set(0, 2.5, 13.5);
scene.add(baseLamp);

// огоньки вдоль тропы к стене
{
  const m = new THREE.MeshBasicMaterial({ color: 0x6fd3ff });
  for (let z = BASE_Z - 1; z > 0; z -= 1.5) {
    for (const x of [-1.1, 1.1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), m);
      l.position.set(x, 0.05, z);
      scene.add(l);
    }
  }
}

// ---------- текстовые панели (canvas) ----------
function makeCanvasPanel(w, h, mw, mh) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  mesh.renderOrder = 10;
  return { canvas: c, ctx: c.getContext('2d'), tex, mesh };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = w; y += lh; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

// HUD едет с игроком (слева, чуть ниже взгляда)
const hud = makeCanvasPanel(800, 520, 0.56, 0.364);
hud.mesh.position.set(-0.55, 1.6, -0.5);
hud.mesh.rotation.set(-0.05, 0.75, 0);
dolly.add(hud.mesh);

// кнопка СБРОС (держать палец 0.8 с)
const resetPanel = makeCanvasPanel(256, 128, 0.14, 0.07);
resetPanel.mesh.position.set(0.36, 1.0, -0.36);
resetPanel.mesh.rotation.set(-0.5, -0.5, 0);
dolly.add(resetPanel.mesh);
function drawReset(progress) {
  const { ctx, canvas, tex } = resetPanel;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#c93a40';
  roundRect(ctx, 4, 4, 248, 120, 22); ctx.fill();
  if (progress > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, 4, 4, 248 * progress, 120, 22); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('СБРОС', 128, 66);
  tex.needsUpdate = true;
}
drawReset(0);

// ---------- руки и контроллеры ----------
// Три источника позиции для каждой руки (i = 0 / 1):
//  1) суставы пальцев (hand-tracking) — щипок по расстоянию большой–указательный;
//  2) событие select — Quest отправляет его на щипок рукой и на курок контроллера,
//     даже если суставы недоступны (это спасает офлайн-режим);
//  3) gripSpace — позиция кисти / контроллера, если суставов нет.
const JOINT_NAMES = [
  'wrist',
  'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
  'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip',
  'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip',
  'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'
];
const jointGeo = new THREE.SphereGeometry(1, 10, 8);
const jointMat = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x2a6d80 });
const tipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x777777 });

const inputs = [0, 1].map((i) => {
  const hand = renderer.xr.getHand(i);
  const ctrl = renderer.xr.getController(i);
  const grip = renderer.xr.getControllerGrip(i);
  dolly.add(hand, ctrl, grip);
  // «перчатка» — видна, когда суставов нет (контроллер или упрощённый трекинг)
  const glove = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x2a6d80 }));
  glove.visible = false;
  scene.add(glove);
  const st = {
    hand, ctrl, grip, glove,
    source: null, selecting: false,
    jointPinch: false, pinching: false, wasPinching: false,
    hold: -1, point: new THREE.Vector3(), tip: new THREE.Vector3(), tracked: false, mode: '—'
  };
  ctrl.addEventListener('connected', (e) => { st.source = e.data; });
  ctrl.addEventListener('disconnected', () => { st.source = null; st.selecting = false; });
  ctrl.addEventListener('selectstart', () => { st.selecting = true; });
  ctrl.addEventListener('selectend', () => { st.selecting = false; });
  return st;
});

function decorateJoints(hand) {
  if (hand.userData.decorated || !hand.joints) return;
  let n = 0;
  for (const name of JOINT_NAMES) {
    const j = hand.joints[name];
    if (j && !j.userData.decorated) {
      const isTip = name.endsWith('tip');
      const m = new THREE.Mesh(jointGeo, isTip ? tipMat : jointMat);
      m.scale.setScalar(isTip ? 0.009 : 0.007);
      j.add(m);
      j.userData.decorated = true;
      n++;
    }
  }
  if (n >= JOINT_NAMES.length) hand.userData.decorated = true;
}

const vT = new THREE.Vector3(), vI = new THREE.Vector3();
function readInput(st) {
  decorateJoints(st.hand);
  const t = st.hand.joints && st.hand.joints['thumb-tip'];
  const ix = st.hand.joints && st.hand.joints['index-finger-tip'];
  const jointsOk = !!(t && ix && t.visible && ix.visible);

  if (jointsOk) {
    t.getWorldPosition(vT);
    ix.getWorldPosition(vI);
    const d = vT.distanceTo(vI);
    if (!st.jointPinch && d < PINCH_ON) st.jointPinch = true;
    else if (st.jointPinch && d > PINCH_OFF) st.jointPinch = false;
    st.point.copy(vT).add(vI).multiplyScalar(0.5);
    st.tip.copy(vI);
    st.tracked = true;
    st.mode = 'рука';
    st.glove.visible = false;
  } else {
    st.jointPinch = false;
    const space = st.grip.visible ? st.grip : (st.ctrl.visible ? st.ctrl : null);
    if (space) {
      space.getWorldPosition(st.point);
      st.tip.copy(st.point);
      st.tracked = true;
      st.mode = st.source && st.source.hand ? 'рука*' : 'контроллер';
      st.glove.position.copy(st.point);
      st.glove.visible = true;
    } else {
      st.tracked = false;
      st.mode = '—';
      st.glove.visible = false;
    }
  }
  st.wasPinching = st.pinching;
  st.pinching = st.tracked && (st.jointPinch || st.selecting);
}

function pulse(st, strength = 0.6, ms = 40) {
  const g = st.source && st.source.gamepad;
  const h = g && g.hapticActuators && g.hapticActuators[0];
  if (h && h.pulse) h.pulse(strength, ms).catch(() => {});
}

// ---------- состояние игры ----------
// base → walk → climb → won / lost
let state = 'idle';
let timeLeft = RUN_SECONDS;
let grabs = 0;
let walkT = 0;
let bestLedge = 0;
let endTime = 0;
let resetDwell = 0;
let freeTime = 0;   // сколько секунд игрок ни за что не держится
let message = '';
let messageUntil = 0;

const FACTS = {
  6: 'Лара: Олимп — самый высокий вулкан в Солнечной системе, около 22 км. Это примерно в 2,5 раза выше Эвереста!',
  12: 'Лара: Сила тяжести на Марсе — около 38% земной. Поэтому лезть здесь легче, чем дома.',
  18: 'Лара: Олимп такой широкий, что с его вершины края вулкана не видно — они прячутся за горизонтом.'
};

function say(text, seconds = 7) {
  message = text;
  messageUntil = performance.now() + seconds * 1000;
}

function releaseAll() {
  for (const st of inputs) {
    if (st.hold !== -1) { holds[st.hold].holder = -1; st.hold = -1; }
  }
}

// ---------- прогресс (5 минут) ----------
function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      t: Date.now(), state, y: dolly.position.y, x: dolly.position.x, left: timeLeft, grabs, bestLedge
    }));
  } catch (e) { /* хранилище может быть недоступно */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || Date.now() - p.t > PROGRESS_TTL_MS) { localStorage.removeItem(STORE_KEY); return null; }
    return p;
  } catch (e) { return null; }
}
function clearProgress() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
}

function toBase() {
  releaseAll();
  dolly.position.set(0, 0, BASE_Z);
  timeLeft = RUN_SECONDS;
  grabs = 0;
  walkT = 0;
  bestLedge = 0;
  auroraMat.uniforms.uBoost.value = 1;
  state = renderer.xr.isPresenting ? 'base' : 'idle';
  say('Лара: Shae! Мы на марсианской базе. Видишь стену впереди? Это край Олимпа. Сделай щипок, чтобы пойти к ней.', 12);
}
function fullReset() {
  clearProgress();
  toBase();
}

function startSession() {
  const p = loadProgress();
  if (p && p.state === 'climb' && p.left > 1) {
    releaseAll();
    dolly.position.set(p.x || 0, p.y || 0, 0);
    timeLeft = p.left;
    grabs = p.grabs || 0;
    bestLedge = p.bestLedge || 0;
    state = 'climb';
    say('Лара: Продолжаем подъём с того места, где остановились!', 6);
  } else {
    toBase();
  }
}

// ---------- игровая логика ----------
const glue = new THREE.Vector3();
const nearSet = new Set();

function updateGame(dt, now) {
  for (const st of inputs) readInput(st);
  const anyPinchStart = inputs.some((st) => st.pinching && !st.wasPinching);

  // кнопка СБРОС: удержание пальца
  let touchingReset = false;
  const resetPos = resetPanel.mesh.getWorldPosition(new THREE.Vector3());
  for (const st of inputs) if (st.tracked && st.tip.distanceTo(resetPos) < 0.07) touchingReset = true;
  resetDwell = touchingReset ? resetDwell + dt : 0;
  drawReset(Math.min(1, resetDwell / RESET_HOLD));
  if (resetDwell >= RESET_HOLD) {
    resetDwell = 0;
    fullReset();
    return;
  }

  if (state === 'base') {
    if (anyPinchStart) {
      state = 'walk';
      walkT = 0;
      say('Лара: Идём к подножию. Стой спокойно, я поведу.', 6);
    }
  } else if (state === 'walk') {
    walkT += dt / WALK_SECONDS;
    const k = smooth(Math.min(1, walkT));
    dolly.position.set(0, 0, BASE_Z * (1 - k));
    if (walkT >= 1) {
      state = 'climb';
      timeLeft = RUN_SECONDS;
      say('Лара: Хватайся щипком за камни и тяни руку вниз — так ты поднимаешься. У нас 3 минуты!', 9);
      saveProgress();
    }
  } else if (state === 'climb') {
    timeLeft -= dt;
    climb(dt);
    if (dolly.position.y >= CLIMB_H - 0.3) {
      state = 'won';
      endTime = now;
      releaseAll();
      dolly.position.y = CLIMB_H;
      dolly.position.z = WALL_Z - 1.2; // встаём на край плато
      auroraMat.uniforms.uBoost.value = 2.2;
      say('Лара: Ура! Мы на краю уступа Олимпа! Посмотри на сияние и Млечный путь.', 12);
      clearProgress();
    } else if (timeLeft <= 0) {
      timeLeft = 0;
      state = 'lost';
      endTime = now;
      releaseAll();
      say('Лара: Время вышло, но ты отлично лез! Попробуем ещё раз?', 12);
      clearProgress();
    }
  } else if (state === 'won' || state === 'lost') {
    if (now - endTime > 4000 && anyPinchStart) fullReset();
  }
}

function climb(dt) {
  glue.set(0, 0, 0);
  let n = 0;
  nearSet.clear();

  inputs.forEach((st, i) => {
    if (!st.tracked) { if (st.hold !== -1) { holds[st.hold].holder = -1; st.hold = -1; } return; }

    // подсветка ближайшего зацепа
    let best = -1, bestD = GRAB_R;
    holds.forEach((h, k) => {
      if (h.holder !== -1 && h.holder !== i) return;
      const d = h.mesh.position.distanceTo(st.point);
      if (d < bestD) { bestD = d; best = k; }
    });
    if (best !== -1) nearSet.add(best);

    if (!st.pinching) {
      if (st.hold !== -1) { holds[st.hold].holder = -1; st.hold = -1; saveProgress(); }
      return;
    }
    if (st.hold === -1 && best !== -1 && holds[best].holder === -1) {
      st.hold = best;
      holds[best].holder = i;
      grabs++;
      pulse(st);
    }
    if (st.hold !== -1) {
      const target = holds[st.hold].mesh.position;
      glue.x += target.x - st.point.x;
      glue.y += target.y - st.point.y;
      n++;
    }
  });

  if (n > 0) {
    freeTime = 0;
    glue.divideScalar(n);
    if (glue.length() > MAX_STEP) glue.setLength(MAX_STEP);
    dolly.position.x += glue.x;
    dolly.position.y += glue.y;
  } else {
    // короткая пауза на перехват, затем медленное сползание до последней полки
    freeTime += dt;
    if (freeTime > FALL_GRACE) dolly.position.y = Math.max(bestLedge, dolly.position.y - FALL_SPEED * dt);
  }
  dolly.position.x = THREE.MathUtils.clamp(dolly.position.x, -CORRIDOR, CORRIDOR);
  dolly.position.y = Math.max(0, dolly.position.y);

  for (const y of LEDGES) {
    if (dolly.position.y >= y && bestLedge < y) {
      bestLedge = y;
      say(FACTS[y] || 'Лара: Полка! Здесь можно отдохнуть.', 9);
      saveProgress();
    }
  }

  holds.forEach((h, k) => {
    h.mesh.material = h.holder !== -1 ? holdMatHeld : (nearSet.has(k) ? holdMatNear : holdMatIdle);
  });
}

// ---------- HUD ----------
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function drawHud(now) {
  const { ctx, canvas, tex } = hud;
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(10,14,34,0.86)';
  roundRect(ctx, 6, 6, W - 12, H - 12, 28); ctx.fill();
  ctx.strokeStyle = '#4f7bff'; ctx.lineWidth = 4;
  roundRect(ctx, 6, 6, W - 12, H - 12, 28); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  const titles = {
    idle: ['Олимп: подъём', '#ffd166'],
    base: ['База «Альба»', '#ffd166'],
    walk: ['Идём к Олимпу…', '#9fd8ff'],
    climb: ['Подъём', '#ffd166'],
    won: ['ВЕРШИНА УСТУПА!', '#6ef0a0'],
    lost: ['ВРЕМЯ ВЫШЛО', '#ff8b8b']
  };
  const [title, color] = titles[state] || titles.idle;
  ctx.font = 'bold 50px sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(title, 34, 72);

  ctx.font = 'bold 40px sans-serif';
  ctx.fillStyle = timeLeft < 30 && state === 'climb' ? '#ff8b8b' : '#e8ecff';
  ctx.textAlign = 'right';
  ctx.fillText(fmtTime(timeLeft), W - 34, 72);
  ctx.textAlign = 'left';

  // полоса высоты
  const prog = Math.min(1, dolly.position.y / CLIMB_H);
  ctx.fillStyle = '#1d2550';
  roundRect(ctx, 34, 96, W - 68, 26, 13); ctx.fill();
  ctx.fillStyle = '#ff9a55';
  roundRect(ctx, 34, 96, Math.max(26, (W - 68) * prog), 26, 13); ctx.fill();
  for (const y of LEDGES) {
    const x = 34 + (W - 68) * (y / CLIMB_H);
    ctx.fillStyle = bestLedge >= y ? '#6ef0a0' : '#8a93c7';
    ctx.fillRect(x - 2, 92, 4, 34);
  }

  ctx.font = '30px sans-serif';
  ctx.fillStyle = '#c9d1f5';
  const handInfo = inputs.map((st, i) => (i === 0 ? 'Л: ' : 'П: ') + st.mode + (st.hold !== -1 ? ' ✊' : st.pinching ? ' •' : '')).join('   ');
  ctx.fillText('Высота ' + dolly.position.y.toFixed(1) + ' / ' + CLIMB_H + ' м    Захватов ' + grabs, 34, 166);
  ctx.fillText(handInfo + '    ' + (navigator.onLine ? 'online' : 'offline'), 34, 206);

  // сообщение Лары / подсказка
  let text = '';
  if (now < messageUntil) text = message;
  else if (state === 'base') text = 'Сделай щипок (большой + указательный палец), чтобы пойти к стене.';
  else if (state === 'climb') text = 'Щипок у камня — захват. Тяни руку вниз — поднимаешься. Отпустишь всё — съедешь до последней полки.';
  else if (state === 'won' || state === 'lost') text = now - endTime > 4000 ? 'Щипок — начать заново.' : '';
  else if (state === 'idle') text = 'Нажми «Войти в VR» на странице.';
  if (!inputs.some((st) => st.tracked) && renderer.xr.isPresenting) {
    text = 'Не вижу рук. Положи контроллер и подними ладони перед собой.';
  }
  ctx.font = '32px sans-serif';
  ctx.fillStyle = '#ffffff';
  wrapText(ctx, text, 34, 270, W - 68, 42);

  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#8a93c7';
  ctx.fillText('Красная кнопка справа внизу — держи палец, чтобы сбросить.', 34, H - 28);
  tex.needsUpdate = true;
}

// ---------- сеть / кэш (страница) ----------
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
    const hasSW = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    const names = await caches.keys();
    let n = 0;
    if (names.includes(CACHE_NAME)) n = (await (await caches.open(CACHE_NAME)).keys()).length;
    ok = n > 0 && hasSW;
    text = ok ? 'готов, игра работает офлайн (' + n + ' файлов)' : (n > 0 ? 'скачан — перезагрузи страницу один раз' : 'скачивается…');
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
setInterval(refreshCache, 3000);

// ---------- вход в VR ----------
async function initXR() {
  if (!navigator.xr) { ui.xr.textContent = 'WebXR недоступен. Открой страницу в браузере Meta Quest.'; return; }
  const ok = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
  if (!ok) { ui.xr.textContent = 'immersive-vr не поддерживается на этом устройстве.'; return; }
  ui.xr.textContent = 'Готово. Положи контроллер и нажми «Войти в VR».';
  ui.enter.disabled = false;
}
ui.enter.addEventListener('click', async () => {
  try {
    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'hand-tracking']
    });
    await renderer.xr.setSession(session);
    startSession();
    ui.xr.textContent = 'Игра идёт в очках.';
    session.addEventListener('end', () => {
      if (state === 'climb') saveProgress();
      releaseAll();
      state = 'idle';
      ui.xr.textContent = 'Сессия закрыта. Прогресс подъёма хранится 5 минут.';
    });
  } catch (e) {
    ui.xr.textContent = 'Не удалось войти в VR: ' + e.message;
  }
});
ui.reset.addEventListener('click', () => { fullReset(); ui.xr.textContent = 'Прогресс сброшен.'; });
initXR();

// для отладки из консоли браузера: window.__climb.state, window.__climb.dolly.position
window.__climb = { get state() { return state; }, get timeLeft() { return timeLeft; }, dolly, holds, inputs };

// ---------- цикл ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastT = performance.now();
let lastSave = 0;
let lastHud = 0;
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;

  if (renderer.xr.isPresenting) {
    updateGame(dt, now);
    if (state === 'climb' && now - lastSave > 2000) { saveProgress(); lastSave = now; }
  } else {
    // без очков — медленный облёт сцены, чтобы было видно, что всё загрузилось
    camera.position.set(Math.sin(t * 0.1) * 3, 1.7, 3 + Math.cos(t * 0.1) * 2);
    camera.lookAt(0, 4, WALL_Z);
  }

  if (now - lastHud > 200) { drawHud(now); lastHud = now; }

  auroraMat.uniforms.uTime.value = t;
  phobos.position.set(Math.cos(t * 0.02) * 900, 380 + Math.sin(t * 0.02) * 120, Math.sin(t * 0.02) * 900 - 200);
  beacon.visible = Math.floor(now / 700) % 2 === 0;

  renderer.render(scene, camera);
});
