// 3D-сцена: поле, герои, эффекты. Правил игры здесь нет, только картинка.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HEROES } from './data/heroes.js';
import { doorOpen, REVEAL } from './engine.js';

const THEMES = [
  { a: 0x6fd694, b: 0x55c27f, side: 0x7a5a45, wall: 0x7f8fa6, deep: 0x1b1238, water: [0x0c74c4, 0x5fd0ff], sun: 0xfff3dc, sky: 0xcfe8ff, gnd: 0x35506a },
  { a: 0xe99a68, b: 0xdd8755, side: 0x7d3424, wall: 0xb3523a, deep: 0x260c18, water: [0x0c74c4, 0x5fd0ff], sun: 0xffe2c2, sky: 0xffd9c4, gnd: 0x5c2f3a },
  { a: 0xd9ecf7, b: 0xc2deef, side: 0x4d7ea8, wall: 0x8cc6ea, deep: 0x07153a, water: [0x064a9c, 0x39b5ee], sun: 0xffffff, sky: 0xd8efff, gnd: 0x335a86 },
  { a: 0xa793ea, b: 0x937edb, side: 0x3d2c7d, wall: 0x6a50c4, deep: 0x0c0628, water: [0x3b2bb0, 0x9a7bff], sun: 0xffe9ff, sky: 0xd7c8ff, gnd: 0x3a2a72 },
  { a: 0xd5dde8, b: 0xc0cbda, side: 0x4a566c, wall: 0x7886a0, deep: 0x0a1026, water: [0x0c74c4, 0x5fd0ff], sun: 0xffffff, sky: 0xdbe7ff, gnd: 0x3f4b66 }
];
const DOOR = { G: 0xff8a2b, D: 0x35c8ff, Q: 0xc77bff, J: 0xff3d5a };
const BURST = { melt: 0xffa24a, light: 0xffa24a, freeze: 0xbdeaff, grow: 0x7bea8c, zap: 0xffe14d, smash: 0xe0b59a, lens: 0xff5470, clear: 0xcdb8ff, reveal: 0x9ff5ea, print: 0x7cc4ff, fill: 0xffc56e, crystal: 0x7fe6ff, grab: 0x59c8ff, fade: 0x9ff5ea };

// ---------- общие формы ----------
const geoCache = {};
const geo = (k, f) => geoCache[k] || (geoCache[k] = f());
function roundBox(w, h, d, r = 0.08) {
  return geo(`rb${w},${h},${d},${r}`, () => {
    const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r, c = Math.min(0.14, x);
    s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c); s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y);
    s.lineTo(-x + c, y); s.quadraticCurveTo(-x, y, -x, y - c); s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
    const g = new THREE.ExtrudeGeometry(s, { depth: h - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, r - h, 0); // верх на y=0
    return g;
  });
}
const matCache = {};
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...o }));
}
const glow = (color, intensity = 1) => mat(color, { emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const texCache = {};
const tex = (k, size, f) => texCache[k] || (texCache[k] = canvasTex(size, f));
const softDot = () => tex('soft', 64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
const blobTex = () => tex('blob', 64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(8,6,30,.62)'); r.addColorStop(0.55, 'rgba(8,6,30,.34)'); r.addColorStop(1, 'rgba(8,6,30,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
function icon(kind) { // значок на двери показывает, чем она открывается
  return tex('ic' + kind, 128, (g, s) => {
    g.translate(s / 2, s / 2); g.fillStyle = 'rgba(8,12,38,.86)'; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff';
    g.beginPath();
    if (kind === 'D') { g.moveTo(10, -36); g.lineTo(-22, 6); g.lineTo(-2, 6); g.lineTo(-10, 36); g.lineTo(22, -8); g.lineTo(2, -8); g.closePath(); g.fill(); }
    else if (kind === 'Q') { g.roundRect(-28, -2, 56, 22, 8); g.fill(); g.beginPath(); g.moveTo(0, -4 - 2); g.lineTo(-13, -22); g.lineTo(-5, -22); g.lineTo(-5, -36); g.lineTo(5, -36); g.lineTo(5, -22); g.lineTo(13, -22); g.closePath(); g.fill(); }
    else if (kind === 'G') { g.moveTo(0, -38); g.bezierCurveTo(30, -8, 26, 32, 0, 34); g.bezierCurveTo(-28, 32, -26, 2, -10, -10); g.bezierCurveTo(-8, 2, -2, 2, 0, -38); g.fill(); }
    else { g.moveTo(0, -30); g.lineTo(28, -4); g.lineTo(0, 34); g.lineTo(-28, -4); g.closePath(); g.fill(); }
  });
}
function numberTex(n) { return tex('n' + n, 96, (g, s) => { g.fillStyle = 'rgba(8,30,48,.8)'; g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fill(); g.fillStyle = '#c9fff7'; g.font = '700 58px "Unbounded Alba",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 48, 52); }); }
const markTex = {
  step: () => tex('mstep', 64, (g, s) => { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(32, 32, 13, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); }),
  power: () => tex('mpow', 128, (g, s) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; const a = 14, b = 114, l = 30; for (const [x, y, u, v] of [[a, a, 1, 1], [b, a, -1, 1], [a, b, 1, -1], [b, b, -1, -1]]) { g.beginPath(); g.moveTo(x + u * l, y); g.lineTo(x + u * 8, y); g.quadraticCurveTo(x, y, x, y + v * 8); g.lineTo(x, y + v * l); g.stroke(); } }),
  hint: () => tex('mhint', 128, (g, s) => { g.fillStyle = '#ffe14d'; g.strokeStyle = '#6b4a00'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 118); g.lineTo(20, 66); g.lineTo(46, 66); g.lineTo(46, 12); g.lineTo(82, 12); g.lineTo(82, 66); g.lineTo(108, 66); g.closePath(); g.fill(); g.stroke(); })
};

const spriteVert = `
uniform vec2 size; uniform vec3 fx; varying vec2 vUv; // fx: сжатие, наклон, отражение
void main(){
  vUv = vec2(fx.z < 0. ? 1.-uv.x : uv.x, uv.y);
  vec3 base = (modelMatrix*vec4(0.,0.,0.,1.)).xyz;
  float sc = length(modelMatrix[0].xyz);
  vec3 r = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 u = normalize(mix(vec3(0.,1.,0.), vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), .82));
  vec2 q = position.xy*size*sc*vec2(1.+fx.x, 1.-fx.x);
  q.x += fx.y*q.y;
  gl_Position = projectionMatrix*viewMatrix*vec4(base + r*q.x + u*q.y, 1.);
  vec4 d = projectionMatrix*viewMatrix*vec4(base + r*q.x + vec3(0.,q.y*.9,.16), 1.);
  gl_Position.z = d.z/d.w*gl_Position.w; // глубина как у стоящей фигуры
}`;
const spriteFrag = `
uniform sampler2D map; uniform float light, alpha; varying vec2 vUv;
void main(){ vec4 c = texture2D(map, vUv); if(c.a<.02) discard; gl_FragColor = vec4(c.rgb*light + vec3(light-1.)*.12, c.a*alpha);
#include <colorspace_fragment>
}`;
const waterMat = (deep, light, whirl) => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, a: { value: new THREE.Color(deep) }, b: { value: new THREE.Color(light) }, whirl: { value: whirl ? 1 : 0 } },
  vertexShader: 'varying vec2 w; varying vec2 l; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xz; l=position.xz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: `uniform float t,whirl; uniform vec3 a,b; varying vec2 w,l;
    void main(){ vec2 p=w*3.2; float s=0.; 
      for(int i=0;i<3;i++){ p+=vec2(sin(p.y*1.3+t*.9),cos(p.x*1.1-t*.7))*.55; s+=abs(sin(p.x+p.y*.6)); }
      float c=smoothstep(2.35,2.95,s);
      if(whirl>.5){ float r=length(l), an=atan(l.y,l.x); c=smoothstep(.35,.95,sin(an*3.+r*17.+t*5.))*smoothstep(.52,.3,r); c=mix(c,-.7,smoothstep(.16,.02,r)); }
      gl_FragColor=vec4(mix(a,b,.28+c*.72),1.);
      #include <colorspace_fragment>
    }`
});

export function createScene(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x334466, 1.7), sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-5, 11, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);
  const board = new THREE.Group(); scene.add(board);

  let L = null, S = null, T = THEMES[0], w = 0, h = 0, insets = { top: 60, bottom: 150, left: 0, right: 0 };
  let cells = [], cellKey = [], crates = [], crystals = [], heroes = [], marks = [], fx = [], active = 0, running = false, waters = [], wallSet = [];
  const wx = p => p % w - (w - 1) / 2, wz = p => ((p / w) | 0) - (h - 1) / 2;
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
  const sprite = (map, sx, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, ...o })); s.scale.setScalar(sx); return s; };
  const add = (blend = true) => blend ? { blending: THREE.AdditiveBlending } : {};
  const rnd = (p, k) => { const v = Math.sin(p * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };

  // ---------- модели героев: art/heroes/ID.webp, а если есть models/ID.glb — берём её ----------
  const texLoader = new THREE.TextureLoader(), heroTex = {}, models = {};
  const gltf = new GLTFLoader(), draco = new DRACOLoader(); draco.setDecoderPath('/assets/vendor/three/draco/'); gltf.setDRACOLoader(draco);
  const heroMap = id => heroTex[id] || (heroTex[id] = texLoader.load(`art/heroes/${id}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; }));
  function model(id) { // null, если файла ещё нет
    return models[id] || (models[id] = fetch(`models/${id}.glb`).then(r => r.ok ? r.arrayBuffer() : null)
      .then(b => b && new DataView(b).getUint32(0, true) === 0x46546c67 ? gltf.parseAsync(b, 'models/') : null).catch(e => { console.warn('model', id, e); return null; }));
  }
  function makeHero(id) {
    const H = HEROES[id], root = new THREE.Group(), body = new THREE.Group();
    const shadow = new THREE.Mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
    shadow.scale.set(0.95, 1, 0.72); shadow.position.y = 0.012; shadow.renderOrder = 1;
    const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(0.4, 0.475, 48).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: H.color, transparent: true, opacity: 0, depthWrite: false }));
    ring.position.y = 0.02; ring.renderOrder = 2;
    const m = new THREE.ShaderMaterial({ vertexShader: spriteVert, fragmentShader: spriteFrag, transparent: true, depthWrite: false, uniforms: { map: { value: heroMap(id) }, size: { value: new THREE.Vector2(H.h * H.aspect, H.h) }, fx: { value: new THREE.Vector3(0, 0, 1) }, light: { value: 1 }, alpha: { value: 1 } } });
    const card = new THREE.Mesh(geo('card', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)), m); card.frustumCulled = false; card.renderOrder = 5;
    body.add(card); root.add(shadow, ring, body); board.add(root);
    const o = { id, H, root, body, card, u: m.uniforms, ring, shadow, x: 0, z: 0, seed: Math.random() * 9, lift: H.fly || 0, pop: 0, face: 0 };
    model(id).then(g => {
      if (!g || !o.root.parent) return;
      const md = g.scene.clone(true), box = new THREE.Box3().setFromObject(md), sz = box.getSize(new THREE.Vector3()), k = H.h * 0.96 / sz.y, c = box.getCenter(new THREE.Vector3());
      md.scale.multiplyScalar(k); md.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      md.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; n.frustumCulled = false; } });
      const holder = new THREE.Group(); holder.add(md); body.remove(card); body.add(holder); o.model = holder;
      if (g.animations?.length) {
        o.mixer = new THREE.AnimationMixer(md); o.clips = {};
        for (const a of g.animations) for (const n of ['idle', 'walk', 'power', 'happy']) if (a.name.toLowerCase().includes(n)) o.clips[n] = o.mixer.clipAction(a);
        (o.clips.idle || o.mixer.clipAction(g.animations[0])).play();
      }
    });
    return o;
  }
  const clip = (o, n) => { const c = o.clips?.[n]; if (c) { c.reset().setLoop(THREE.LoopOnce).play(); } };

  // ---------- клетки ----------
  function wall(p) {
    const g = new THREE.Group(), r = rnd(p, 1), i = THEMES.indexOf(T), m = mat(T.wall, { flatShading: true, roughness: 0.85 });
    if (i === 0) {
      const b = mesh(geo('ico', () => new THREE.IcosahedronGeometry(0.47, 1)), m, 0, 0.2, 0); b.scale.set(1, 0.72 + r * 0.3, 0.95); b.rotation.y = r * 6; g.add(b);
      if (r > 0.6) { g.add(mesh(geo('stem', () => new THREE.CylinderGeometry(0.06, 0.09, 0.3, 10)), mat(0xf6ead6), 0.08, 0.62, 0.05)); const cap = mesh(geo('cap', () => new THREE.SphereGeometry(0.23, 18, 10, 0, 7, 0, 1.6)), mat(r > 0.8 ? 0xff7bb0 : 0xa06bff), 0.08, 0.7, 0.05); g.add(cap); }
      else for (const [x, y, z, s] of [[-0.16, 0.5, 0.1, 0.2], [0.14, 0.55, -0.05, 0.24], [0.02, 0.5, 0.2, 0.17]]) { const l = mesh(geo('sph', () => new THREE.IcosahedronGeometry(1, 2)), mat(r > 0.3 ? 0x3f9f63 : 0x58b56a, { flatShading: true }), x, y, z); l.scale.setScalar(s); g.add(l); }
    } else if (i === 1) {
      const c = (y, s, hh, k) => { const q = mesh(geo('mesa', () => new THREE.CylinderGeometry(0.42, 0.5, 1, 7)), k ? mat(0xc9694a, { flatShading: true }) : m, 0, y, 0); q.scale.set(s, hh, s); q.rotation.y = r * 6 + y; g.add(q); };
      c(0.14, 1, 0.3, 0); c(0.4 + r * 0.05, 0.78, 0.26, 1); if (r > 0.4) c(0.62 + r * 0.05, 0.5, 0.24, 0);
    } else if (i === 2) {
      const im = mat(T.wall, { flatShading: true, roughness: 0.18, metalness: 0.1, emissive: 0x2a6fae, emissiveIntensity: 0.25 });
      for (let k = 0; k < 4; k++) { const a = r * 6 + k * 1.7, s = k ? 0.5 + rnd(p, k) * 0.35 : 1; const q = mesh(geo('shard', () => new THREE.ConeGeometry(0.24, 1, 5)), im, k ? Math.cos(a) * 0.24 : 0, 0.42 * s, k ? Math.sin(a) * 0.24 : 0); q.scale.set(s, s * 0.95, s); q.rotation.set(Math.sin(a) * 0.25 * !!k, a, -Math.cos(a) * 0.25 * !!k); g.add(q); }
    } else if (i === 3) {
      const cm = mat(r > 0.5 ? 0x8a6bff : 0x5a46b8, { flatShading: true, roughness: 0.25, emissive: r > 0.5 ? 0x6a3cff : 0x2f1f86, emissiveIntensity: 0.45 });
      for (let k = 0; k < 3; k++) { const a = r * 6 + k * 2.1, s = k ? 0.6 : 1; const q = mesh(geo('oct', () => new THREE.OctahedronGeometry(0.3, 0)), cm, k ? Math.cos(a) * 0.26 : 0, 0.3 * s, k ? Math.sin(a) * 0.26 : 0); q.scale.set(s * 0.85, s * 1.75, s * 0.85); q.rotation.set(k * 0.2, a, k * 0.16); g.add(q); }
    } else {
      g.add(mesh(roundBox(0.9, 0.56, 0.9, 0.09), mat(T.wall, { metalness: 0.35, roughness: 0.45 }), 0, 0.55, 0));
      g.add(mesh(roundBox(0.62, 0.1, 0.62, 0.04), mat(0x55627c, { metalness: 0.4 }), 0, 0.63, 0));
      const st = mesh(roundBox(0.93, 0.06, 0.93, 0.02), glow(r > 0.5 ? 0x38c6ff : 0xffb347, 0.9), 0, 0.28, 0, false); g.add(st);
    }
    return g;
  }
  function floor(p, c1 = T.a, c2 = T.b, o) { const m = mesh(roundBox(0.965, 0.42, 0.965, 0.055), mat(((p % w) + ((p / w) | 0)) % 2 ? c1 : c2, o), 0, 0, 0, false); return m; }
  function hole() { return new THREE.Group(); }
  function anim(g, f) { (g.userData.anim ||= []).push(f); return g; }
  function coil(on, color) {
    const g = new THREE.Group(), met = mat(0x8793ad, { metalness: 0.5, roughness: 0.35 });
    g.add(mesh(geo('cb', () => new THREE.CylinderGeometry(0.3, 0.36, 0.14, 24)), met, 0, 0.07, 0));
    for (let i = 0; i < 3; i++) g.add(mesh(geo('cr', () => new THREE.TorusGeometry(0.17, 0.045, 10, 26).rotateX(Math.PI / 2)), mat(0xd98b4a, { metalness: 0.55, roughness: 0.35 }), 0, 0.22 + i * 0.11, 0));
    g.add(mesh(geo('cc', () => new THREE.CylinderGeometry(0.1, 0.12, 0.42, 14)), met, 0, 0.3, 0));
    const orb = mesh(geo('co', () => new THREE.SphereGeometry(0.17, 24, 16)), on ? glow(color, 1.3) : mat(new THREE.Color(color).lerp(new THREE.Color(0x3a4468), 0.35).getHex(), { roughness: 0.25 }), 0, 0.62, 0); g.add(orb);
    g.add(mesh(geo('cring', () => new THREE.TorusGeometry(0.34, 0.035, 10, 32).rotateX(Math.PI / 2)), glow(color, on ? 1.2 : 0.35), 0, 0.12, 0));
    const s = sprite(softDot(), on ? 1.3 : 0.6, { color, opacity: on ? 0.6 : 0.25, ...add() }); s.position.y = 0.62; g.add(s);
    return on ? anim(g, t => { s.scale.setScalar(1.15 + Math.sin(t * 9) * 0.18); }) : g;
  }
  function doorway(p, ch, open) {
    const g = new THREE.Group(), c = DOOR[ch];
    const post = (k) => { const q = mesh(geo('post', () => new THREE.CylinderGeometry(0.075, 0.1, 0.72, 12)), mat(0x5a668a, { metalness: 0.45, roughness: 0.4 }), 0, 0.36, 0); q.position.x = k * 0.42; g.add(q); const cap = mesh(geo('pcap', () => new THREE.SphereGeometry(0.1, 14, 10)), glow(c, open ? 0.35 : 1), 0, 0.74, 0); cap.position.x = k * 0.42; g.add(cap); };
    post(-1); post(1);
    if (!open) {
      const pane = new THREE.Mesh(geo('pane', () => new THREE.BoxGeometry(0.8, 0.62, 0.05)), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false })); pane.position.y = 0.36; pane.renderOrder = 3; g.add(pane);
      const ic = sprite(icon(ch), 0.5, { depthTest: true }); ic.position.set(0, 0.42, 0.12); ic.renderOrder = 4; g.add(ic);
      anim(g, t => { pane.material.opacity = 0.42 + Math.sin(t * 5 + p) * 0.1; });
    }
    return g;
  }
  function cell(p, ch) {
    const g = new THREE.Group(), add2 = o => { g.add(o); return o; };
    const from = o => { g.add(o); if (o.userData.anim) for (const f of o.userData.anim) anim(g, f); };
    switch (ch) {
      case '#': add2(floor(p)); add2(wall(p)); break;
      case '.': add2(floor(p)); break;
      case '~': case '@': { const m = waters[ch === '@' ? 1 : 0]; add2(mesh(geo('wt', () => new THREE.PlaneGeometry(1.004, 1.004).rotateX(-Math.PI / 2)), m, 0, -0.13, 0, false)); break; }
      case 'f': { add2(floor(p, 0xc6f0ff, 0xb2e6fb, { roughness: 0.12, metalness: 0.08, emissive: 0x3aa5d8, emissiveIntensity: 0.18 })); break; }
      case 'S': { add2(floor(p, 0xa9dcf6, 0x9ad2f0, { roughness: 0.06, metalness: 0.12 })); const s = add2(mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: tex('slip', 128, (c) => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.lineCap = 'round'; for (const [a, b, l] of [[30, 84, 34], [52, 88, 50], [86, 100, 24]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a + l, b - l); c.stroke(); } }), transparent: true, depthWrite: false }), 0, 0.008, 0, false)); s.scale.setScalar(0.9); break; }
      case 'I': { add2(floor(p)); const b = add2(mesh(roundBox(0.8, 0.74, 0.8, 0.1), mat(0x9fe2ff, { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.86, emissive: 0x2f9fe0, emissiveIntensity: 0.3 }), 0, 0.76, 0)); b.rotation.y = 0.06; const s = add2(sprite(softDot(), 0.5, { opacity: 0.5, ...add() })); s.position.set(-0.18, 0.72, 0.3); break; }
      case 'R': { add2(floor(p)); const m = mat(0xd9b38c, { flatShading: true, roughness: 0.95 }); const b = add2(mesh(geo('ico', () => new THREE.IcosahedronGeometry(0.47, 1)), m, 0, 0.3, 0)); b.scale.set(0.95, 0.85, 0.95); b.rotation.y = rnd(p, 3) * 6;
        const cr = add2(new THREE.Mesh(geo('crk', () => new THREE.PlaneGeometry(0.8, 0.8)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex('crack', 128, c => { c.strokeStyle = '#4b2c1d'; c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; for (const q of [[64, 60, 40, 40, 44, 18], [64, 60, 90, 46, 100, 24], [64, 60, 58, 88, 72, 112], [64, 60, 30, 74, 14, 70], [58, 88, 36, 104]]) { c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke(); } }) }))); cr.position.set(0, 0.5, 0.34); cr.rotation.x = -0.85; cr.renderOrder = 3; break; }
      case 'B': case 'b': { add2(floor(p)); add2(mesh(geo('ped', () => new THREE.CylinderGeometry(0.3, 0.2, 0.34, 8)), mat(0x8a5a44, { flatShading: true }), 0, 0.22, 0)); add2(mesh(geo('bowl', () => new THREE.CylinderGeometry(0.36, 0.28, 0.12, 20)), mat(0xc98b52, { metalness: 0.4, roughness: 0.4 }), 0, 0.43, 0));
        if (ch === 'b') { const a = add2(mesh(geo('fl', () => new THREE.ConeGeometry(0.2, 0.5, 12)), new THREE.MeshBasicMaterial({ color: 0xff8a2b }), 0, 0.72, 0, false)), b = add2(mesh(geo('fl', null), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0, 0.64, 0.02, false)); b.scale.set(0.55, 0.6, 0.55); const s = add2(sprite(softDot(), 1.5, { color: 0xff9a3c, opacity: 0.6, ...add() })); s.position.y = 0.7; anim(g, t => { a.scale.set(1 + Math.sin(t * 13) * 0.08, 1 + Math.sin(t * 17 + 1) * 0.16, 1); s.scale.setScalar(1.45 + Math.sin(t * 11) * 0.15); }); }
        else { add2(mesh(geo('coal', () => new THREE.SphereGeometry(0.24, 14, 8)), mat(0x3a2a2a), 0, 0.42, 0)).scale.y = 0.5; const ic = add2(sprite(icon('G'), 0.34)); ic.position.set(0, 0.74, 0); ic.material.opacity = 0.85; } break; }
      case 'T': case 't': add2(floor(p)); from(coil(ch === 't', DOOR.D)); break;
      case 'U': case 'u': add2(floor(p)); from(coil(ch === 'u', DOOR.Q)); break;
      case 'L': case 'l': { add2(floor(p)); add2(mesh(geo('ped', () => new THREE.CylinderGeometry(0.3, 0.2, 0.34, 8)), mat(0x6d5a78, { flatShading: true }), 0, 0.2, 0)); const on = ch === 'l'; const j = add2(mesh(geo('gem', () => new THREE.OctahedronGeometry(0.26, 0)), on ? glow(0xff3d5a, 1.2) : mat(0xa8324c, { flatShading: true, roughness: 0.2 }), 0, 0.62, 0)); j.scale.y = 1.15; const s = add2(sprite(softDot(), on ? 1.4 : 0.6, { color: 0xff3d5a, opacity: on ? 0.65 : 0.3, ...add() })); s.position.y = 0.62; anim(g, t => { j.rotation.y = t * (on ? 2.5 : 0.7) + p; }); break; }
      case 'V': { from(hole()); const s = []; for (let i = 0; i < 7; i++) { const q = add2(sprite(softDot(), 0.26, { color: 0x7dff9b, ...add() })); s.push(q); } anim(g, t => s.forEach((q, i) => { const a = t * (0.4 + i * 0.05) + i * 0.9; q.position.set(Math.cos(a) * 0.3 * (0.4 + i % 3 * 0.3), -0.15 + ((t * 0.16 + i * 0.143) % 1) * 0.55, Math.sin(a * 1.2) * 0.3); q.material.opacity = 0.9 * Math.sin(((t * 0.16 + i * 0.143) % 1) * Math.PI); })); break; }
      case 'v': { for (let i = 0; i < 4; i++) { const b = add2(mesh(geo('vine', () => new THREE.CapsuleGeometry(0.115, 0.82, 4, 10).rotateZ(Math.PI / 2)), mat(i % 2 ? 0x3fae5a : 0x57c56d), 0, -0.1, -0.36 + i * 0.24)); b.rotation.y = (rnd(p, i) - 0.5) * 0.1; } for (let i = 0; i < 4; i++) { const l = add2(mesh(geo('sph', () => new THREE.IcosahedronGeometry(1, 2)), mat(i ? 0x8be06f : 0xff8fc0), Math.cos(i * 1.7 + p) * 0.36, 0.04, Math.sin(i * 1.7 + p) * 0.36)); l.scale.set(0.1, 0.05, 0.08); } break; }
      case 'H': case 'O': { from(hole()); if (ch === 'O') { const gt = tex('ghost', 128, c => { c.setLineDash([13, 11]); c.strokeStyle = 'rgba(159,245,234,.9)'; c.lineWidth = 5; c.beginPath(); c.roundRect(16, 16, 96, 96, 18); c.stroke(); }); const pl = add2(new THREE.Mesh(geo('pl', null), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false }))); pl.position.y = -0.03; const s = add2(sprite(softDot(), 0.22, { color: 0x9ff5ea, ...add() })); anim(g, t => { pl.material.opacity = 0.22 + 0.2 * Math.sin(t * 1.8 + p); const k = (t * 0.7 + rnd(p, 2) * 5) % 3; s.material.opacity = Math.max(0, 1 - Math.abs(k - 0.5) * 2); s.position.set(rnd(p, 5) - 0.5, 0.02, rnd(p, 6) - 0.5); }); } break; }
      case 'o': { const b = add2(mesh(roundBox(0.92, 0.14, 0.92, 0.05), new THREE.MeshStandardMaterial({ color: 0x9ff5ea, emissive: 0x35d6c4, emissiveIntensity: 0.6, transparent: true, opacity: 0.82, roughness: 0.2 }), 0, 0, 0, false)); const n = add2(sprite(numberTex(S.t), 0.4)); n.position.set(0, 0.1, 0.3); n.renderOrder = 4; g.userData.num = n; anim(g, t => { const low = S.t <= 2; b.material.opacity = low ? 0.5 + 0.35 * Math.sin(t * 10) : 0.82; }); break; }
      case 'h': { const c = add2(mesh(roundBox(0.94, 0.4, 0.94, 0.06), mat(0xd79a55), 0, -0.02, 0, false)); c.add(plankTop()); break; }
      case 'P': { add2(floor(p)); const down = S.k.includes(p) || S.m.some((q, i) => q === p && L.ids[i] !== 'lumi'); add2(mesh(geo('pr', () => new THREE.CylinderGeometry(0.42, 0.44, 0.07, 32)), mat(0x5a4a86, { metalness: 0.3 }), 0, 0.03, 0)); add2(mesh(geo('pt', () => new THREE.CylinderGeometry(0.34, 0.36, 0.1, 32)), glow(DOOR.Q, down ? 1.1 : 0.4), 0, down ? 0.04 : 0.09, 0)); break; }
      case 'N': { add2(floor(p)); const cl = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + p, q = add2(mesh(geo('sph', () => new THREE.IcosahedronGeometry(1, 2)), mat(i % 2 ? 0x2c1f52 : 0x3a2a68, { roughness: 1 }), i ? Math.cos(a) * 0.25 : 0, 0.3 + (i % 3) * 0.13, i ? Math.sin(a) * 0.25 : 0)); q.scale.setScalar(0.2 + rnd(p, i) * 0.11); cl.push(q); } anim(g, t => cl.forEach((q, i) => { q.position.y = 0.32 + (i % 3) * 0.13 + Math.sin(t * 1.4 + i * 1.3) * 0.04; })); break; }
      case 'G': case 'D': case 'Q': case 'J': add2(floor(p)); from(doorway(p, ch, doorOpen(L, S, ch.charCodeAt(0)))); break;
      case 'E': { add2(floor(p)); const open = S.cm === L.full; const col = open ? 0x5fe3ff : 0x7a86a8; const rg = add2(mesh(geo('port', () => new THREE.TorusGeometry(0.38, 0.07, 14, 44).rotateX(Math.PI / 2)), open ? glow(0x3fd2ff, 1.1) : mat(0x8b97b8, { metalness: 0.5, roughness: 0.35 }), 0, 0.07, 0));
        const sw = add2(new THREE.Mesh(geo('disc', () => new THREE.CircleGeometry(0.36, 36).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: open ? 1 : 0.35, map: tex('swirl', 256, (c, s) => { c.translate(s / 2, s / 2); const r = c.createRadialGradient(0, 0, 4, 0, 0, s / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.3, '#8df0ff'); r.addColorStop(1, '#2b5cff'); c.fillStyle = r; c.beginPath(); c.arc(0, 0, s / 2, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 9; for (let a = 0; a < 4; a++) { c.beginPath(); for (let i = 0; i < 60; i++) { const q = a * 1.57 + i * 0.07, R = 6 + i * 2; c.lineTo(Math.cos(q) * R, Math.sin(q) * R); } c.stroke(); } }) }))); sw.position.y = 0.075; sw.renderOrder = 1;
        if (open) { const beam = add2(new THREE.Mesh(geo('beam', () => new THREE.CylinderGeometry(0.33, 0.36, 1.5, 28, 1, true)), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...add(), map: tex('fade', 64, (c, s) => { const r = c.createLinearGradient(0, 0, 0, s); r.addColorStop(0, 'rgba(90,220,255,0)'); r.addColorStop(1, 'rgba(90,220,255,.75)'); c.fillStyle = r; c.fillRect(0, 0, s, s); }) }))); beam.position.y = 0.8; beam.renderOrder = 6; anim(g, t => { sw.rotation.y = t * 2.4; beam.scale.x = beam.scale.z = 1 + Math.sin(t * 4) * 0.05; }); } else anim(g, t => { sw.rotation.y = t * 0.3; }); break; }
    }
    g.position.set(wx(p), 0, wz(p)); return g;
  }
  function plankTop() { const m = new THREE.Mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: boxTex(), transparent: true, depthWrite: false })); m.scale.setScalar(0.8); m.position.y = 0.006; return m; }
  const boxTex = () => tex('box', 128, c => { c.strokeStyle = 'rgba(110,62,18,.85)'; c.lineWidth = 7; c.beginPath(); c.roundRect(8, 8, 112, 112, 14); c.stroke(); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(64, 64, 30, 0, 7); c.fill(); c.fillStyle = '#1c8fe0'; c.beginPath(); c.arc(64, 66, 22, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(50, 86); c.lineTo(64, 44); c.lineTo(78, 86); c.stroke(); });
  function crate(p) {
    const g = new THREE.Group(), b = mesh(roundBox(0.74, 0.7, 0.74, 0.07), mat(0xf0b062), 0, 0.71, 0); g.add(b);
    const top = plankTop(); top.scale.setScalar(0.62); top.position.y = 0.72; g.add(top);
    const fr = new THREE.Mesh(geo('crk2', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: boxTex(), transparent: true, depthWrite: false })); fr.scale.setScalar(0.58); fr.position.set(0, 0.36, 0.374); g.add(fr);
    g.position.set(wx(p), 0, wz(p)); g.userData = { x: wx(p), z: wz(p), s: 1 }; board.add(g); return g;
  }
  function crystal(p, i) {
    const g = new THREE.Group(); const m = mesh(geo('cry', () => new THREE.LatheGeometry([[0, -0.2], [0.17, -0.02], [0.17, 0.06], [0, 0.24]].map(q => new THREE.Vector2(...q)), 6).toNonIndexed()), mat(0x35c9ff, { flatShading: true, roughness: 0.1, metalness: 0.1, emissive: 0x0a6fd8, emissiveIntensity: 0.55 }), 0, 0, 0, false); m.scale.y = 1.5; g.add(m);
    const s = sprite(softDot(), 1.05, { color: 0x4fd8ff, opacity: 0.55, ...add() }); g.add(s); const sh = new THREE.Mesh(geo('pl', null), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false })); sh.scale.setScalar(0.5); sh.renderOrder = 1; g.userData = { m, s, sh, i }; g.add(sh);
    g.position.set(wx(p), 0, wz(p)); board.add(g); return g;
  }

  // ---------- состояние -> картинка ----------
  function refreshCells(pop) {
    for (let p = 0; p < S.g.length; p++) {
      const x = p % w, z = (p / w) | 0, ch = String.fromCharCode(S.g[p]);
      if (ch === '#' && (!x || !z || x === w - 1 || z === h - 1)) continue;
      let k = ch;
      if ('GDQJ'.includes(ch)) k += doorOpen(L, S, S.g[p]); else if (ch === 'E') k += S.cm === L.full; else if (ch === 'P') k += S.k.includes(p) || S.m.some((q, i) => q === p && L.ids[i] !== 'lumi');
      if (cellKey[p] === k) { const n = cells[p].userData.num; if (n) n.material.map = numberTex(S.t); continue; }
      if (cells[p]) board.remove(cells[p]);
      cells[p] = cell(p, ch); board.add(cells[p]);
      if (pop && cellKey[p] && !'P'.includes(ch)) fx.push({ t: 0, d: 0.35, f: ((o) => q => { const e = 1 + Math.sin(q * Math.PI) * 0.12; o.scale.set(e, 0.4 + 0.6 * Math.min(1, q * 1.6), e); })(cells[p]) });
      cellKey[p] = k;
    }
  }
  function load(level, L_, S_, theme) {
    L = L_; S = S_; T = THEMES[theme] || THEMES[0]; w = L.w; h = L.h; board.clear(); cells = []; cellKey = []; fx = []; marks = [];
    waters = [waterMat(T.water[0], T.water[1]), waterMat(T.water[0], T.water[1], true)];
    hemi.color.set(T.sky); hemi.groundColor.set(T.gnd); sun.color.set(T.sun);
    const bw = w - 2, bh = h - 2;
    const slab = mesh(roundBox(bw + 0.5, 0.6, bh + 0.5, 0.14), mat(T.side, { roughness: 0.9 }), 0, -0.5, 0, false); board.add(slab);
    const pit = mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: T.deep }), 0, -0.492, 0, false); pit.scale.set(bw + 0.02, 1, bh + 0.02); board.add(pit);
    // бортик
    const rim = (x, z, sx, sz) => board.add(mesh(roundBox(+sx.toFixed(2), 0.5, +sz.toFixed(2), 0.07), mat(T.side, { roughness: 0.85 }), x, 0.05, z));
    rim(0, -bh / 2 - 0.13, bw + 0.5, 0.24); rim(0, bh / 2 + 0.13, bw + 0.5, 0.24); rim(-bw / 2 - 0.13, 0, 0.24, bh + 0.06); rim(bw / 2 + 0.13, 0, 0.24, bh + 0.06);
    const under = mesh(roundBox(+(bw - 0.3).toFixed(2), 0.7, +(bh - 0.3).toFixed(2), 0.2), mat(T.side, { roughness: 1 }), 0, -1.0, 0, false); under.material = under.material.clone(); under.material.color.multiplyScalar(0.55); board.add(under);
    const ext = Math.max(bw, bh) * 0.75 + 1; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 30 }); sun.shadow.camera.updateProjectionMatrix();
    refreshCells(); crates = S.k.map(crate); crystals = L.crystals.map((p, i) => S.cm >> i & 1 ? null : crystal(p, i));
    heroes = L.ids.map((id, i) => { const o = makeHero(id); o.root.position.set(o.x = wx(S.m[i]), 0, o.z = wz(S.m[i])); o.pop = -i * 0.12 - 0.05; return o; });
    fit();
  }
  function sync(S_) { // мгновенно (отмена хода)
    S = S_; refreshCells(); crates.forEach(c => board.remove(c)); crates = S.k.map(crate);
    crystals.forEach((c, i) => { const got = S.cm >> i & 1; if (got && c) { board.remove(c); crystals[i] = null; } else if (!got && !c) crystals[i] = crystal(L.crystals[i], i); });
    heroes.forEach((o, i) => { o.x = wx(S.m[i]); o.z = wz(S.m[i]); });
  }
  const tween = (d, f, end, delay = 0) => fx.push({ t: -delay, d, f, end });
  function burst(p, color, n = 14, y = 0.35) {
    for (let i = 0; i < n; i++) { const s = sprite(softDot(), 0.3, { color, ...add() }), a = Math.random() * 7, v = 0.6 + Math.random() * 1.3, u = 1 + Math.random() * 1.6; s.renderOrder = 8; board.add(s); const x = wx(p), z = wz(p); tween(0.55 + Math.random() * 0.3, q => { s.position.set(x + Math.cos(a) * v * q, y + u * q - 1.7 * q * q, z + Math.sin(a) * v * q); s.scale.setScalar(0.3 * (1 - q)); }, () => { board.remove(s); s.material.dispose(); }); }
  }
  function line(a, b, color, r, d) { // луч или щупальце
    const A = new THREE.Vector3(wx(a), 0.45, wz(a)), B = new THREE.Vector3(wx(b), 0.45, wz(b)), len = A.distanceTo(B);
    const m = new THREE.Mesh(geo('ln', () => new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color, transparent: true })); m.position.copy(A).lerp(B, 0.5); m.lookAt(B); board.add(m);
    const s = sprite(softDot(), 1, { color, ...add() }); s.position.copy(B); board.add(s);
    tween(d, q => { const k = Math.sin(Math.min(1, q * 1.2) * Math.PI); m.scale.set(r * k, r * k, len); s.scale.setScalar(1.2 * k); }, () => { board.remove(m, s); });
  }
  function play(ev, S_) { // события одного хода; возвращает длительность в мс
    S = S_; let time = 170;
    for (const e of ev) {
      const o = heroes[e.i];
      if (e.e === 'walk') { const n = Math.abs(wx(e.to) - wx(e.from)) + Math.abs(wz(e.to) - wz(e.from)); o.x = wx(e.to); o.z = wz(e.to); o.d = e.d; if (e.d < 2) o.face = e.d ? -1 : 1; o.hop = n > 1 ? 0 : 1; clip(o, 'walk'); time = Math.max(time, 120 + n * 70); }
      else if (e.e === 'crate') { const c = crates[e.k]; c.userData.x = wx(e.to); c.userData.z = wz(e.to); time = Math.max(time, 260); }
      else if (e.e === 'fill') { const c = crates.splice(e.k, 1)[0]; c.userData.x = wx(e.to); c.userData.z = wz(e.to); tween(0.42, q => { c.position.y = q < 0.55 ? 0 : -(q - 0.55) * 1.6; }, () => board.remove(c)); burst(e.to, BURST.fill, 10, 0.1); time = 420; }
      else if (e.e === 'crystal') { const c = crystals[e.i]; crystals[e.i] = null; if (c) { const b = heroes[e.by]; tween(0.45, q => { c.position.y = q * 1.1; c.position.x += (b.x - c.position.x) * 0.2; c.position.z += (b.z - c.position.z) * 0.2; c.scale.setScalar(1 - q * q); }, () => board.remove(c)); } burst(e.at, BURST.crystal, 16); }
      else if (e.e === 'beam') { line(e.from, e.to, 0xff3d5a, 0.07, 0.5); time = 420; }
      else if (e.e === 'grab') { line(e.from, e.to, 0x3fb8f2, 0.1, 0.5); time = 420; }
      else if (e.e === 'dive') { const a = o; tween(0.6, q => { a.dy = q < 0.5 ? -q * 2.6 : -(1 - q) * 2.6; if (q >= 0.5 && !a.dv) { a.dv = 1; a.x = wx(e.to); a.z = wz(e.to); a.root.position.x = a.x; a.root.position.z = a.z; } }, () => { a.dy = 0; a.dv = 0; }); burst(e.from, 0x8fdcff); burst(e.to, 0x8fdcff); time = 620; }
      else if (e.e === 'swap') { const j = e.j >= 0 ? heroes[e.j] : null, c = j ? null : crates[e.k]; burst(e.a, 0xffe6b0, 18); burst(e.b, 0xffe6b0, 18); tween(0.5, q => { o.zoom = Math.abs(1 - q * 2); if (j) j.zoom = o.zoom; else c.scale.setScalar(Math.max(0.01, o.zoom)); if (q >= 0.5) { o.x = wx(e.b); o.z = wz(e.b); o.root.position.x = o.x; o.root.position.z = o.z; if (j) { j.x = wx(e.a); j.z = wz(e.a); j.root.position.x = j.x; j.root.position.z = j.z; } else { c.position.x = c.userData.x = wx(e.a); c.position.z = c.userData.z = wz(e.a); } } }, () => { o.zoom = 1; if (j) j.zoom = 1; else c.scale.setScalar(1); }); time = 520; }
      else if (e.e === 'print') { burst(e.at, BURST.print, 18); if (!e.fill) { const c = crate(e.at); crates.push(c); tween(0.45, q => { c.scale.set(1, Math.max(0.02, q), 1); }); } time = 460; }
      else if (BURST[e.e]) { burst(e.at, BURST[e.e], e.e === 'fade' ? 5 : 14); time = Math.max(time, 320); }
    }
    refreshCells(true); return time;
  }
  const cheer = (i, k = 1) => { const o = heroes[i]; if (o) { o.pop = 0.001; o.cheer = k; clip(o, k > 1 ? 'happy' : 'power'); } };
  const shake = i => { const o = heroes[i]; if (o) o.no = 0.3; };

  function setMarks(list) { // [{p, kind:'step'|'power'|'hint', color}]
    marks.forEach(m => board.remove(m.o)); marks = [];
    for (const q of list) {
      let o; const c = q.color || 0xffffff;
      if (q.kind === 'hint') { o = sprite(markTex.hint(), 0.6, { depthTest: false }); o.renderOrder = 12; }
      else { o = new THREE.Mesh(geo('pl', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: markTex[q.kind](), color: c, transparent: true, depthWrite: false, depthTest: q.kind === 'step' })); o.scale.setScalar(q.kind === 'step' ? 0.42 : 1.02); o.renderOrder = q.kind === 'step' ? 2 : 9; }
      const ch = S.g[q.p], low = ch === 126 || ch === 64; o.position.set(wx(q.p), q.kind === 'step' ? (low ? -0.1 : 0.03) : 0.05, wz(q.p)); board.add(o); marks.push({ o, k: q.kind });
    }
  }

  // ---------- камера ----------
  const v = new THREE.Vector3();
  function fit() {
    const W = host.clientWidth || 1, H = host.clientHeight || 1; if (!L) return;
    const availW = Math.max(80, W - insets.left - insets.right), availH = Math.max(80, H - insets.top - insets.bottom);
    const bw = (w - 2) / 2 + 0.3, bh = (h - 2) / 2 + 0.3, tall = availH / availW > bh / bw * 0.95;
    const pitch = (tall ? 58 : 50) * Math.PI / 180;
    camera.clearViewOffset(); camera.aspect = W / H; camera.updateProjectionMatrix();
    let lo = 4, hi = 70, box;
    const bounds = d => { camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y, z] of [[-bw, 0, bh], [bw, 0, bh], [-bw, -0.4, bh], [bw, -0.4, bh], [-bw, 0.95, -bh + 0.6], [bw, 0.95, -bh + 0.6]]) { v.set(x, y, z).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return [x0 * W / 2, x1 * W / 2, y0 * H / 2, y1 * H / 2]; };
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; box = bounds(d); if (box[1] - box[0] > availW - 12 || box[3] - box[2] > availH - 8) lo = d; else hi = d; }
    box = bounds(hi);
    const cx = insets.left + availW / 2 - W / 2, cy = H / 2 - (insets.top + availH / 2);
    camera.setViewOffset(W, H, (box[0] + box[1]) / 2 - cx, cy - (box[2] + box[3]) / 2, W, H); camera.updateProjectionMatrix();
  }
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() { renderer.setPixelRatio(dpr); renderer.setSize(host.clientWidth || 1, host.clientHeight || 1); fit(); }
  new ResizeObserver(resize).observe(host);

  // ---------- кадр ----------
  const clock = new THREE.Clock(); let slow = 0, frames = 0;
  function frame() {
    if (!running) return; requestAnimationFrame(frame);
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
    if (++frames > 40 && frames < 400) { slow += raw > 0.03 ? 1 : 0; if (frames === 160 && slow > 70 && dpr > 1) { dpr = 1; sun.shadow.mapSize.set(512, 512); sun.shadow.map?.dispose(); sun.shadow.map = null; resize(); } }
    render(t, dt);
  }
  function render(t, dt) {
    waters.forEach(m => { m.uniforms.t.value = t; });
    for (const c of cells) if (c?.userData.anim) for (const f of c.userData.anim) f(t);
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t < 0) continue; e.f(Math.min(1, e.t / e.d)); if (e.t >= e.d) { fx.splice(i, 1); e.end?.(); } }
    crates.forEach(c => { const u = c.userData, k = 1 - Math.exp(-dt * 15); c.position.x += (u.x - c.position.x) * k; c.position.z += (u.z - c.position.z) * k; });
    crystals.forEach((c, i) => { if (!c) return; const u = c.userData; u.m.rotation.y = t * 1.6 + i; u.m.position.y = u.s.position.y = 0.46 + Math.sin(t * 2.4 + i * 1.4) * 0.07; u.sh.position.y = 0.015; });
    heroes.forEach((o, i) => {
      const r = o.root.position, k = 1 - Math.exp(-dt * 16), dx = o.x - r.x, dz = o.z - r.z, dist = Math.hypot(dx, dz); r.x += dx * k; r.z += dz * k;
      const on = i === active, ch = S.g[S.m[i]], swim = ch === 126 || ch === 64;
      let y = o.lift ? o.lift + Math.sin(t * 3 + o.seed) * 0.06 : 0, sq = Math.sin(t * 2.6 + o.seed) * 0.014 * (on ? 1.6 : 1), lean = 0;
      if (dist > 0.02 && o.hop !== 0) { y += Math.sin(Math.min(1, dist) * Math.PI) * 0.26; sq -= 0.05 * Math.min(1, dist * 2); lean = -dx * 0.12; }
      if (swim && !o.lift) y -= 0.3 + Math.sin(t * 2.2 + o.seed) * 0.03;
      if (o.pop < 0) { o.pop += dt; if (o.pop >= 0) o.pop = 0.001; }
      let zoom = o.zoom ?? 1;
      if (o.pop < 0) zoom = 0; else if (o.pop > 0) { o.pop += dt; const q = Math.min(1, o.pop / 0.45); if (!o.born) zoom = q < 1 ? 1 - Math.pow(1 - q, 3) * Math.cos(q * 9) : 1; else { y += Math.sin(q * Math.PI) * 0.3; sq += Math.sin(q * Math.PI * 3) * 0.09; } if (q >= 1) { o.pop = 0; o.born = 1; if (--o.cheer > 0) o.pop = 0.001; } }
      if (o.no > 0) { o.no -= dt; lean += Math.sin(o.no * 60) * 0.12; }
      o.body.position.y = y + (o.dy || 0); o.root.scale.setScalar(Math.max(0.001, zoom));
      o.shadow.material.opacity = swim ? 0 : o.lift ? 0.55 : 1;
      o.u.fx.value.set(sq, lean, o.face || 1); o.u.light.value += ((on ? 1.06 : 0.86) - o.u.light.value) * 0.15;
      if (o.model) { o.model.scale.set(1 + sq, 1 - sq, 1 + sq); o.model.rotation.z = lean; const want = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][o.d ?? 2]; let a = want - o.model.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); o.model.rotation.y += a * 0.2; o.mixer?.update(dt); }
      o.ring.material.opacity = on ? 0.95 : 0; o.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.045); o.ring.position.y = swim ? -0.11 : 0.02;
    });
    marks.forEach((m, i) => { if (m.k === 'hint') m.o.position.y = 1.35 + Math.sin(t * 5) * 0.12; else if (m.k === 'power') { m.o.material.opacity = 0.65 + Math.sin(t * 5) * 0.3; } else m.o.material.opacity = 0.5; });
    renderer.render(scene, camera);
  }

  // ---------- касания ----------
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function pick(cx, cy) { // {hero} или {p}
    const b = renderer.domElement.getBoundingClientRect(), x = (cx - b.left) / b.width * 2 - 1, y = 1 - (cy - b.top) / b.height * 2;
    ray.setFromCamera({ x, y }, camera); let p = -1;
    if (ray.ray.intersectPlane(plane, v)) { const c = Math.round(v.x + (w - 1) / 2), r = Math.round(v.z + (h - 1) / 2); if (c > 0 && r > 0 && c < w - 1 && r < h - 1) p = r * w + c; }
    let hero = -1, best = 0.42; // попадание в фигуру: по центру тела на экране
    heroes.forEach((o, i) => { v.set(o.x, 0.45 + o.lift, o.z); const d0 = v.clone().project(camera), e = v.clone().add(new THREE.Vector3(1, 0, 0)).project(camera), un = Math.hypot((e.x - d0.x) * b.width, (e.y - d0.y) * b.height); const d = Math.hypot((x - d0.x) * b.width, (y - d0.y) * b.height * 0.75) / un; if (d < best) { best = d; hero = i; } });
    return { p, hero };
  }
  return {
    load, sync, play, burst, cheer, shake, setMarks, pick, fit, canvas: renderer.domElement,
    select: i => { active = i; }, setInsets: q => { insets = { ...insets, ...q }; fit(); },
    start() { if (!running) { running = true; clock.getDelta(); resize(); requestAnimationFrame(frame); } }, stop() { running = false; },
    renderOnce(t = 1) { resize(); for (let i = 0; i < 90; i++) { heroes.forEach(o => { if (o.pop < 0) o.pop = -0.0001; }); render(t + i * 0.03, 0.03); if (i > 60) break; } }, info: () => renderer.info.render
  };
}
