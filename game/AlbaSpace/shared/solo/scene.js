/* Alba Space Academy, solo mission: the 3D view. The modules are the site's own ISS models; they already share the
   station's real coordinates, so every module lands exactly where it is on the ISS (about 0.027 units = 1 metre). */
import * as THREE from "/assets/vendor/three/three.module.min.js";
import { GLTFLoader } from "/assets/vendor/three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "/assets/vendor/three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "/assets/vendor/three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "/assets/vendor/three/addons/environments/RoomEnvironment.js";

const V = "20261225a", M = 0.0274, HERE = new URL("./", import.meta.url).href;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/* From which side each module arrives. */
const APPROACH = { zarya: [0, 0, -1], unity: [0, 0, 1], zvezda: [0, 0, -1], destiny: [0, 0, 1], quest: [-1, 0, 0], tranquility: [1, 0, 0], cupola: [0, -1, 0], harmony: [0, 0, 1], columbus: [-1, 0, 0], kibo: [1, 0, 0] };
const ORBIT = V3(1, 0.1, 0.25).normalize();
const ease = t => 1 - Math.pow(1 - t, 3), smooth = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

/* The camera stands where the solar wings do not hide the modules: first beside the station, later above it. It sways gently. */
const SIDE = [V3(-0.78, 0.42, 0.62).normalize(), V3(-0.52, 0.98, 0.78).normalize()];

let loaderCache;
function loader() {
  if (!loaderCache) { const d = new DRACOLoader(); d.setDecoderPath("/assets/vendor/three/draco/"); loaderCache = new GLTFLoader(); loaderCache.setDRACOLoader(d); }
  return loaderCache;
}

export function createStation(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x03060f);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.02, 400);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: true, dampingFactor: 0.06, minDistance: 0.55, maxDistance: 5, rotateSpeed: 0.7 });

  const sunDir = V3(-0.62, 0.55, 0.56).normalize();
  const sun = new THREE.DirectionalLight(0xfff3df, 3.6); sun.position.copy(sunDir).multiplyScalar(10); scene.add(sun);
  const earthGlow = new THREE.HemisphereLight(0x3c5f9a, 0x6fb4ff, 0.75); scene.add(earthGlow);

  const tick = new Set();              // running animations: fn(dt, now) returns false when finished
  const tween = (ms, fn, done) => { if (reduced) ms = Math.min(ms, 250); let t = 0; const f = dt => { t = Math.min(1, t + dt * 1000 / ms); fn(t); if (t >= 1) { done?.(); return false; } }; tick.add(f); return () => tick.delete(f); };

  /* --- Earth, stars, Sun --- */
  const tl = new THREE.TextureLoader(), tex = (u, srgb) => { const t = tl.load(u); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; return t; };
  const R = 26, earth = new THREE.Group(); earth.position.set(5, -30.2, -4); scene.add(earth);
  const eu = { day: { value: tex("/games/moon-meditation/assets/earth.jpg", true) }, aux: { value: tex("/games/moon-meditation/assets/earth-aux.jpg") }, sun: { value: sunDir }, time: { value: 0 } };
  const vs = "varying vec2 v; varying vec3 n,w; void main(){ v=uv; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }";
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.ShaderMaterial({ uniforms: eu, vertexShader: vs, fragmentShader: `
    uniform sampler2D day,aux; uniform vec3 sun; uniform float time; varying vec2 v; varying vec3 n,w;
    void main(){ vec3 N=normalize(n),E=normalize(cameraPosition-w); vec3 a=texture2D(aux,v).rgb; float cl=smoothstep(.2,.95,texture2D(aux,v+vec2(time*.0004,0.)).b)*.9;
      float d=dot(N,sun), l=smoothstep(-.12,.5,d); vec3 c=texture2D(day,v).rgb; c=mix(pow(c,vec3(1.18)),c*vec3(.7,.95,1.2),a.g);
      float s=pow(max(dot(N,normalize(sun+E)),0.),70.)*a.g*(1.-cl); c=c*l*1.02+s*vec3(1.,.9,.7)*.8; c=mix(c,vec3(1.)*l*1.05,cl*.85);
      c+=vec3(1.,.72,.36)*pow(a.r,1.4)*(1.-smoothstep(-.1,.12,d))*.9; float f=pow(1.-max(dot(N,E),0.),3.); c+=vec3(.25,.55,1.)*f*(.15+l);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  /* Türkiye (39 N, 35 E) lies right behind the station, north up, when the mission starts. */
  { const c = earth.position, o = V3(0, 0, -0.1).sub(c), v = SIDE[1].clone().negate(), b = o.dot(v), n = o.addScaledVector(v, -b - Math.sqrt(b * b - o.lengthSq() + R * R)).divideScalar(R);
    const lat = 39 * Math.PI / 180, u = (35 + 180) / 180 * Math.PI, at = V3(-Math.cos(u) * Math.cos(lat), Math.sin(lat), Math.sin(u) * Math.cos(lat)), north0 = V3(Math.cos(u) * Math.sin(lat), Math.cos(lat), -Math.sin(u) * Math.sin(lat));
    const north = v.clone().addScaledVector(n, -v.dot(n)).normalize(), basis = (y, z) => new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z); globe.quaternion.setFromRotationMatrix(basis(north, n).multiply(basis(north0, at).invert())); }
  earth.add(globe);
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.022, 96, 64), new THREE.ShaderMaterial({ uniforms: eu, vertexShader: vs, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: "uniform vec3 sun; varying vec3 n,w; void main(){ vec3 N=normalize(n),E=normalize(cameraPosition-w); float r=max(-dot(N,E),0.); float a=pow(smoothstep(0.,.32,r),1.6)*smoothstep(-.35,.5,dot(N,sun)); gl_FragColor=vec4(vec3(.32,.62,1.)*a*1.25,a); }" })));
  { const n = 1800, p = new Float32Array(n * 3), c = new Float32Array(n * 3); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z), b = 0.25 + Math.pow(r(), 5) * 1.1, h = r(); p.set([Math.cos(a) * q * 180, z * 180, Math.sin(a) * q * 180], i * 3); c.set([b * (h > .7 ? 1 : .82), b * .9, b * (h < .5 ? 1 : .8)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false }))); }
  const dot = (stops, size = 128) => { const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glowTex = dot([[0, "rgba(255,255,255,1)"], [.12, "rgba(255,244,214,.95)"], [.3, "rgba(255,206,120,.28)"], [1, "rgba(255,180,80,0)"]]);
  const sprite = (size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity })); s.scale.setScalar(size); return s; };
  const sunSprite = sprite(42); sunSprite.position.copy(sunDir).multiplyScalar(150); scene.add(sunSprite);

  /* --- station --- */
  const station = new THREE.Group(); scene.add(station);
  const extras = new THREE.Group(); station.add(extras);
  const built = new Map(), loading = new Map();
  const load = id => { if (!loading.has(id)) loading.set(id, loader().loadAsync(`${HERE}models/${id}.glb?v=${V}`).then(g => { const root = g.scene; root.traverse(o => { if (o.isMesh) { o.material.envMapIntensity = 1; if (o.material.map) o.material.map.anisotropy = 4; } }); root.userData.box = new THREE.Box3().setFromObject(root); return root; }).catch(e => { loading.delete(id); throw e; })); return loading.get(id); };

  /* Truss, solar wings and radiators grow with the station (they are built here, not separate modules). */
  const cells = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 512; const x = c.getContext("2d"); x.fillStyle = "#31447c"; x.fillRect(0, 0, 128, 512);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) { x.fillStyle = (i + j) % 5 ? "#14235c" : "#1b2f74"; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); } x.fillStyle = "#c9923f"; x.fillRect(61, 0, 5, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.7, roughness: 0.42 }), white = new THREE.MeshStandardMaterial({ color: 0xc3ccd4, metalness: 0.1, roughness: 0.55 });
  const cellMat = new THREE.MeshStandardMaterial({ map: cells, metalness: 0.15, roughness: 0.5, emissive: 0x0a1848, emissiveIntensity: 0.55 });
  const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
  function truss(from, to) { const g = new THREE.Group(), s = 0.075, y = 0.155, z = 0.17, len = to - from, mid = (from + to) / 2;
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) g.add(box(len, 0.011, 0.011, metal, mid, y + a * s / 2, z + b * s / 2));
    const n = Math.round(len / 0.085); for (let i = 0; i <= n; i++) { const x = from + len * i / n; g.add(box(0.008, s, 0.008, metal, x, y, z - s / 2), box(0.008, s, 0.008, metal, x, y, z + s / 2), box(0.008, 0.008, s, metal, x, y + s / 2, z), box(0.008, 0.008, s, metal, x, y - s / 2, z));
      if (i < n) { const h = len / n, d = box(0.007, Math.hypot(h, s), 0.007, metal, x + h / 2, y, z + s / 2); d.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(h, s); g.add(d); if (i % 3 === 1) g.add(box(h * 0.8, s * 0.72, s * 0.72, white, x + h / 2, y, z)); } } return g; }
  function wing(x) { const g = new THREE.Group(); g.position.set(x, 0.155, 0.17); for (const dir of [-1, 1]) { const p = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.004, 0.9), [metal, metal, cellMat, cellMat, metal, metal]); b.position.set(s * 0.082, 0, 0.53); p.add(b); } p.add(box(0.016, 0.016, 0.95, metal, 0, 0, 0.5)); p.scale.z = dir; p.userData.unfold = 1; g.add(p); } g.rotation.x = 0.5; return g; }
  function radiator(x) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(box(0.075, 0.006, 0.13, white, x, 0.1 - i * 0.004, 0.02 - i * 0.135)); return g; }
  const STAGES = [[4, () => [truss(-0.36, 0.36)]], [6, () => [truss(-1.02, -0.36), truss(0.36, 1.02), wing(-0.95), wing(0.95), radiator(-0.28), radiator(0.28)]], [8, () => [truss(-1.42, -1.02), truss(1.02, 1.42), wing(-1.36), wing(1.36)]]];
  { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.07, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.4, roughness: 0.6 })); a.position.set(0, 0, -0.125); extras.add(a); }
  let stage = 0;
  function growExtras(count, animate) { while (stage < STAGES.length && count >= STAGES[stage][0]) { const parts = STAGES[stage++][1](); for (const p of parts) { extras.add(p); if (!animate) continue; const wings = p.children.filter(c => c.userData.unfold); if (wings.length) wings.forEach(w => { const s = Math.sign(w.scale.z); w.scale.z = 0.02 * s; tween(2600, t => { w.scale.z = Math.max(0.02, smooth(t)) * s; }); }); else { p.scale.setScalar(0.001); tween(1200, t => p.scale.setScalar(Math.max(0.001, ease(t)))); } } } }

  const bounds = () => { const b = new THREE.Box3(); built.forEach(r => b.union(r.userData.box)); if (b.isEmpty()) b.set(V3(-.1, -.1, -.5), V3(.1, .1, .1)); return b; };
  const goal = { target: V3(0, 0, -0.1), dist: 1.5, dir: SIDE[0].clone(), active: false, sway: 0 };
  function frame(box3, k = 1) { const c = box3.getCenter(V3(0, 0, 0)), s = box3.getSize(V3(0, 0, 0)); goal.target.copy(c); goal.dist = Math.min(4.6, Math.max(0.62, s.length() * (stage > 1 ? 1.0 : 1.22) * k + 0.22) / Math.min(1, Math.max(0.62, view.aspect))); goal.dir.copy(SIDE[stage > 1 ? 1 : 0]); goal.sway = 0; goal.active = true; }
  function frameStation(k) { const b = bounds(); if (stage >= 2) b.expandByVector(V3(stage > 2 ? 0.75 : 0.45, 0, 0)); frame(b, k); }

  async function dock(id, instant) {
    const root = await load(id);
    if (built.has(id)) return;
    built.set(id, root); station.add(root);
    if (instant) return;
    clearGhost();
    const from = V3(...APPROACH[id]).multiplyScalar(1.15), center = root.userData.box.getCenter(V3(0, 0, 0));
    frameStation(0.9);
    await new Promise(done => tween(2300, t => { root.position.copy(from).multiplyScalar(1 - smooth(t)); }, done));
    root.position.set(0, 0, 0);
    const spot = center.clone().sub(from.clone().normalize().multiplyScalar(root.userData.box.getSize(V3(0, 0, 0)).length() * 0.3));
    const s = sprite(0.05, 1); s.position.copy(spot); station.add(s); tween(900, t => { s.scale.setScalar(0.05 + t * 0.7); s.material.opacity = 1 - t; }, () => s.removeFromParent());
    growExtras(built.size, true);
  }
  async function setModules(ids) { await Promise.all(ids.map(id => dock(id, true).catch(() => {}))); growExtras(built.size, false); frameStation(); snap(); }

  /* Hologram of the module that is about to be built. */
  let ghost = null, ghostId = null; const ghostMat = new THREE.MeshBasicMaterial({ color: 0x12b2ff, transparent: true, opacity: 0.4, depthWrite: false });
  function clearGhost() { ghost?.removeFromParent(); ghost = null; ghostId = null; }
  async function preview(id) { if (!id) { clearGhost(); return frameStation(); } if (ghostId === id) return; clearGhost(); ghostId = id; let root; try { root = await load(id); } catch { return; } if (ghostId !== id || built.has(id)) return;
    ghost = root.clone(true); ghost.position.set(0, 0, 0); ghost.traverse(o => { if (o.isMesh) o.material = ghostMat; }); station.add(ghost); const b = bounds().union(root.userData.box); frame(b, 0.92); }

  /* --- events --- */
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vs, fragmentShader: "uniform float k; varying vec3 n,w; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),2.2); gl_FragColor=vec4(vec3(.3,.85,1.)*f*k,f*k); }" }));
  shield.visible = false; station.add(shield);
  function raiseShield() { const b = bounds(); shield.position.copy(b.getCenter(V3(0, 0, 0))); shield.scale.copy(b.getSize(V3(0, 0, 0))).multiplyScalar(0.62).addScalar(0.18); shield.visible = true; tween(4200, t => { shield.material.uniforms.k.value = Math.sin(Math.PI * Math.min(1, t * 1.1)) * 1.1; }, () => { shield.visible = false; }); }
  function storm(safe) {
    const n = 260, p = new Float32Array(n * 3), side = V3(0, 1, 0).cross(sunDir).normalize(), up = sunDir.clone().cross(side), c = bounds().getCenter(V3(0, 0, 0)), seeds = Array.from({ length: n }, () => [Math.random(), Math.random() * 2 - 1, Math.random() * 2 - 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 0.07, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
    if (safe) raiseShield();
    tween(4200, t => { seeds.forEach(([o, a, b], i) => { const d = 3 - ((o + t * 2.4) % 1) * 6, q = c.clone().addScaledVector(sunDir, d).addScaledVector(side, a * 1.3).addScaledVector(up, b * 1.3); p.set([q.x, q.y, q.z], i * 3); }); g.attributes.position.needsUpdate = true; const k = Math.sin(Math.PI * t); pts.material.opacity = k; sun.intensity = 3.6 + k * (safe ? 1.5 : 3.5 + Math.sin(t * 60)); sunSprite.scale.setScalar(42 + k * 40); }, () => { pts.removeFromParent(); g.dispose(); sun.intensity = 3.6; sunSprite.scale.setScalar(42); });
  }
  const rockGeo = new THREE.IcosahedronGeometry(1, 1); { const a = rockGeo.attributes.position; for (let i = 0; i < a.count; i++) { const k = 0.8 + 0.35 * Math.abs(Math.sin(a.getX(i) * 7 + a.getY(i) * 5 + a.getZ(i) * 9)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } rockGeo.computeVertexNormals(); }
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.95, flatShading: true });
  function rocks(safe) {
    const c = bounds().getCenter(V3(0, 0, 0)), dir = V3(0.8, -0.35, -0.45).normalize();
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(rockGeo, rockMat), off = V3((Math.random() - .5) * 1.4, (Math.random() - .5) * 1.1, (Math.random() - .5) * 1.4); m.scale.setScalar(0.008 + Math.random() * 0.022); scene.add(m); m.visible = false; const spin = Math.random() * 9;
      setTimeout(() => { m.visible = true; tween(1500, t => { m.position.copy(c).add(off).addScaledVector(dir, lerp(-2.6, 2.6, t)); m.rotation.set(t * spin, t * spin * .7, 0); }, () => m.removeFromParent()); }, reduced ? 0 : i * 150); }
    const hit = sprite(0.05, 0); const z = [...built.values()].at(-1)?.userData.box.getCenter(V3(0, 0, 0)) || c; hit.position.copy(z); station.add(hit);
    setTimeout(() => tween(900, t => { hit.material.opacity = 1 - t; hit.scale.setScalar(0.08 + t * 0.35); }, () => hit.removeFromParent()), reduced ? 0 : 900);
  }
  /* A cargo ship comes to the rear port of the station. */
  let ship = null;
  function cargo() {
    ship?.removeFromParent(); ship = new THREE.Group(); const y = new THREE.CylinderGeometry(0.045, 0.045, 0.15, 24).rotateX(Math.PI / 2), n = new THREE.ConeGeometry(0.045, 0.05, 24).rotateX(Math.PI / 2);
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a255, metalness: 0.7, roughness: 0.4 }); const body = new THREE.Mesh(y, white), nose = new THREE.Mesh(n, gold); nose.position.z = 0.1; ship.add(body, nose, box(0.32, 0.004, 0.07, cellMat, 0.21, 0, -0.03), box(0.32, 0.004, 0.07, cellMat, -0.21, 0, -0.03)); station.add(ship);
    const end = bounds().min.z - 0.13, c = bounds().getCenter(V3(0, 0, 0)), s = ship; frame(bounds().expandByPoint(V3(0, 0, end - 0.55)), 0.95); s.position.set(0, 0, end - 1.4);
    tween(2600, t => { if (s === ship) s.position.set(0, 0, end - 0.55 - (1 - ease(t)) * 0.9); });
    return score => { const y0 = score === "miss" ? 0.05 : score === "good" ? 0.02 : 0, z0 = s.position.z; tween(1500, t => { s.position.set(0, y0 * Math.sin(t * Math.PI * 2) * (1 - t), lerp(z0, end, smooth(t))); }, () => { const f = sprite(0.05); f.position.set(0, 0, end + 0.13); station.add(f); tween(800, t => { f.scale.setScalar(0.05 + t * 0.5); f.material.opacity = 1 - t; }, () => f.removeFromParent()); setTimeout(() => tween(2600, t => { s.position.z = end - smooth(t) * 3; }, () => { s.removeFromParent(); if (ship === s) ship = null; }), 3500); }); };
  }
  function finale() { frameStation(0.9); let i = 0; const burst = () => { if (i++ > 9) return; const s = sprite(0.05), b = bounds(); s.material.color.setHSL(Math.random(), 0.8, 0.65); s.position.set(lerp(b.min.x - .5, b.max.x + .5, Math.random()), lerp(b.min.y, b.max.y + .5, Math.random()), lerp(b.min.z, b.max.z, Math.random())); station.add(s); tween(1100, t => { s.scale.setScalar(0.05 + ease(t) * 0.7); s.material.opacity = 1 - t; }, () => s.removeFromParent()); setTimeout(burst, 380); }; if (!reduced) burst(); }

  /* --- view: the free part of the screen (not covered by the panel) stays centred --- */
  const view = { w: 1, h: 1, right: 0, bottom: 0, top: 0, aspect: 1 };
  function layout({ right = view.right, bottom = view.bottom, top = view.top } = {}) {
    Object.assign(view, { right, bottom, top }); view.w = canvas.clientWidth || 1; view.h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(view.w, view.h, false);
    const fw = Math.max(80, view.w - right), fh = Math.max(80, view.h - bottom - top); view.aspect = fw / fh;
    camera.aspect = view.w / view.h; camera.fov = 2 * Math.atan(Math.tan(19 * Math.PI / 180) * view.h / fh) * 180 / Math.PI;
    camera.setViewOffset(view.w, view.h, right / 2, (bottom - top) / 2, view.w, view.h); camera.updateProjectionMatrix(); if (built.size) frameStation();
  }
  function snap() { controls.target.copy(goal.target); camera.position.copy(goal.target).addScaledVector(goal.dir, goal.dist); controls.update(); goal.active = false; }
  let held = false; const UP = V3(0, 1, 0);
  controls.addEventListener("start", () => { goal.active = false; held = true; }); controls.addEventListener("end", () => { held = false; });

  let last = 0, raf = 0, dead = false;
  function loop(now) { if (dead) return; raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; step(dt); }
  function step(dt) {
    for (const f of [...tick]) if (f(dt) === false) tick.delete(f);
    if (goal.active) { const k = 1 - Math.exp(-dt * 2.6), dir = camera.position.clone().sub(controls.target), d = dir.length(); dir.divideScalar(d).lerp(goal.dir, k).normalize(); controls.target.lerp(goal.target, k); camera.position.copy(controls.target).addScaledVector(dir, lerp(d, goal.dist, k)); if (Math.abs(d - goal.dist) < 0.004 && controls.target.distanceTo(goal.target) < 0.004 && dir.distanceTo(goal.dir) < 0.01) goal.active = false; }
    else if (!reduced && !held) { const a = goal.sway; goal.sway += dt; camera.position.sub(controls.target).applyAxisAngle(UP, 0.3 * (Math.sin(goal.sway * 0.13) - Math.sin(a * 0.13))).add(controls.target); }
    if (!reduced) { globe.rotateOnWorldAxis(ORBIT, dt * 0.0035); eu.time.value += dt; }
    ghostMat.opacity = 0.42 + 0.16 * Math.sin(performance.now() / 260);
    controls.update(); renderer.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); });
  layout(); raf = requestAnimationFrame(loop);
  return { setModules, dock, preview, storm, rocks, cargo, finale, layout, frameStation, preload: id => load(id).catch(() => {}), step, dispose() { dead = true; cancelAnimationFrame(raf); renderer.dispose(); } };
}

/* A small turntable for one of the free 3D models inside a question. */
const MODEL_FILES = { sputnik: "sputnik", gokturk1: "gokturk-1", rasat: "rasat", sojourner: "sojourner", opportunity: "opportunity" };
export async function createPeek(host, id, { reduced = false } = {}) {
  const gltf = await loader().loadAsync(`/assets/models/${MODEL_FILES[id]}.glb`);
  if (!host.isConnected) return null;
  const canvas = document.createElement("canvas"), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 2); scene.add(key);
  const root = gltf.scene, b = new THREE.Box3().setFromObject(root), r = b.getSize(V3(0, 0, 0)).length() / 2;
  /* Aim at the body, not at the middle of long antennas: the average corner of the model is where most of it is. */
  const c = V3(0, 0, 0), p = V3(0, 0, 0); let n = 0; root.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, skip = Math.max(1, Math.floor(a.count / 400)); for (let i = 0; i < a.count; i += skip) { c.add(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); n++; } });
  c.divideScalar(n || 1).lerp(b.getCenter(V3(0, 0, 0)), 0.35); root.position.sub(c); scene.add(root);
  const camera = new THREE.PerspectiveCamera(32, 1, r / 50, r * 20); camera.position.set(0.9, 0.5, 1).normalize().multiplyScalar(r * (id === "sputnik" ? 1.35 : 2.6));
  const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enablePan: false, enableZoom: false, enableDamping: true, autoRotate: !reduced, autoRotateSpeed: 2.2 });
  const size = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  host.append(canvas); size(); let on = true;
  (function loop() { if (!on) return; if (!canvas.isConnected) { on = false; renderer.dispose(); return; } requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
  return { dispose() { on = false; renderer.dispose(); canvas.remove(); } };
}
