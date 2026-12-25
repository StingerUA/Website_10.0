/* AR Labirent — everything you see in 3D: the board carved from one piece, the steel ball, effects, table AR. */
import * as THREE from '/assets/vendor/three/three.module.min.js';
import {RoomEnvironment} from '/assets/vendor/three/addons/environments/RoomEnvironment.js';
import {WALL, R} from './core.js?v=1';

const EXPO = .86;
const H = WALL / 2, TOP = .31, BASE = .46, RIM = .4;
/* body = colour of the carved board, accent = light line, exit and effects of the world */
export const THEMES = {
  moon:    {body: '#eceae5', accent: '#9fb4d8', shade: '#6d6f78', normal: 1},
  mercury: {body: '#e9e4dc', accent: '#ffb566', shade: '#5a4e44', normal: 1},
  mars:    {body: '#f0e9e2', accent: '#ff7a4d', shade: '#7c3a26', normal: 1},
  uranus:  {body: '#eef3f3', accent: '#7fe6ef', shade: '#4a8792', normal: .7},
  venus:   {body: '#35302f', accent: '#ff9a3c', shade: '#1c0f08', normal: 1.1},
  saturn:  {body: '#343847', accent: '#ffd88a', shade: '#2a2418', normal: 0},
  neptune: {body: '#eef1f7', accent: '#6fa8ff', shade: '#1b2f7a', normal: 0},
  jupiter: {body: '#f1ebe3', accent: '#ff8a5c', shade: '#6b3d2a', normal: 0},
  deep:    {body: '#e4e6ee', accent: '#a58bff', shade: '#15162c', normal: 0}
};
const GO = new THREE.Color('#3df0ac'), LOCK = new THREE.Color('#1a5cf0'), PORT = new THREE.Color('#7d4dff');   // exit; key and gate; ring portals

const loader = new THREE.ImageLoader(), cache = new Map();
const image = name => { if (!cache.has(name)) cache.set(name, loader.loadAsync(new URL(`img/${name}.webp?v=1`, import.meta.url).href).catch(e => { cache.delete(name); throw e; })); return cache.get(name); };

/* outlines of the corridors; solid pieces inside them (free-standing walls) come out with the opposite direction */
function corridors(m) {
  const {cols, rows} = m, W = 2 * cols + 1, Hh = 2 * rows + 1;
  const cell = (x, y) => y * cols + x;
  const edgeV = (x, y) => x > 0 && x < cols && m.right[cell(x - 1, y)];      // passage through the vertical line x
  const edgeH = (x, y) => y > 0 && y < rows && m.down[cell(x, y - 1)];
  const open = (i, j) => {
    if (i < 0 || j < 0 || i >= W || j >= Hh) return 0;
    const x = i >> 1, y = j >> 1;
    if (i & 1 && j & 1) return 1;
    if (j & 1) return edgeV(x, y);
    if (i & 1) return edgeH(x, y);
    return x > 0 && y > 0 && x < cols && y < rows && edgeV(x, y - 1) && edgeV(x, y) && edgeH(x - 1, y) && edgeH(x, y);
  };
  const pos = i => (i >> 1) + (i & 1 ? H : -H);                              // left side of tile i
  const next = new Map(), key = (i, j) => j * (W + 1) + i;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (open(i, j)) {
    if (!open(i, j - 1)) next.set(key(i, j), [i + 1, j]);
    if (!open(i + 1, j)) next.set(key(i + 1, j), [i + 1, j + 1]);
    if (!open(i, j + 1)) next.set(key(i + 1, j + 1), [i, j + 1]);
    if (!open(i - 1, j)) next.set(key(i, j + 1), [i, j]);
  }
  const loops = [];
  while (next.size) {
    const [k0] = next.keys(); let p = [k0 % (W + 1), Math.floor(k0 / (W + 1))]; const pts = [];
    for (;;) { const k = key(...p), q = next.get(k); if (!q) break; next.delete(k); pts.push([pos(p[0]), pos(p[1])]); p = q; }
    const n = pts.length, keep = pts.filter((c, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]; return Math.abs((c[0] - a[0]) * (b[1] - c[1]) - (c[1] - a[1]) * (b[0] - c[0])) > 1e-9; });
    const area = keep.reduce((s, a, i) => { const b = keep[(i + 1) % keep.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
    loops.push({pts: keep, island: area < 0});
  }
  return loops;
}
/* polygon -> path with round corners; board coordinates -> shape coordinates */
function rounded(path, pts, m, rIn, rOut) {
  const n = pts.length, X = x => x - m.cols / 2, Y = y => m.rows / 2 - y;
  pts.forEach((c, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const turn = (c[0] - a[0]) * (b[1] - c[1]) - (c[1] - a[1]) * (b[0] - c[0]);
    const r = Math.min(turn > 0 ? rIn : rOut, la / 2, lb / 2), p = [c[0] + (a[0] - c[0]) / la * r, c[1] + (a[1] - c[1]) / la * r], q = [c[0] + (b[0] - c[0]) / lb * r, c[1] + (b[1] - c[1]) / lb * r];
    i ? path.lineTo(X(p[0]), Y(p[1])) : path.moveTo(X(p[0]), Y(p[1]));
    for (let s = 1; s <= 5; s++) { const t = s / 5, u = 1 - t; path.lineTo(X(u * u * p[0] + 2 * u * t * c[0] + t * t * q[0]), Y(u * u * p[1] + 2 * u * t * c[1] + t * t * q[1])); }
  });
  path.closePath(); return path;
}
function roundRect(shape, w, h, r) {
  shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0); shape.lineTo(w, h - r); shape.absarc(w - r, h - r, r, 0, Math.PI / 2);
  shape.lineTo(-w + r, h); shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); shape.lineTo(-w, -h + r); shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); return shape;
}
const starShape = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .088 : .19; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; })();
const FX = `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

export class View {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
    this.ratio = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.ratio);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = EXPO; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.xr.enabled = true;
    const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(32, 1, .05, 200);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(r), .03).texture; pm.dispose();
    this.sky = new THREE.HemisphereLight(0xffffff, 0x8a8f9c, .35); s.add(this.sky);
    this.world = new THREE.Group(); s.add(this.world);                   // stays level: place in the room, stand, sun
    this.board = new THREE.Group(); this.world.add(this.board);          // tilts
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e6, 2.9); sun.position.set(-4.2, 9, -3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 3; this.world.add(sun, sun.target);
    this.time = 0; this.level = null; this.room = null; this.tx = this.ty = 0;
    this.#ball(); this.#sparks();
    this.catcher = new THREE.Mesh(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({opacity: .38})); this.catcher.receiveShadow = true; this.catcher.visible = false; this.world.add(this.catcher);
    this.stand = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.25, .62, 48), new THREE.MeshStandardMaterial({color: '#23262e', roughness: .4, metalness: .6})); this.stand.castShadow = true; this.stand.visible = false; this.world.add(this.stand);
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(.09, .1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffffff'})); this.reticle.matrixAutoUpdate = false; this.reticle.visible = false; s.add(this.reticle);
  }
  #ball() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#e8eaee'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#3c4454'; g.fillRect(0, 122, 512, 12);
    g.fillStyle = '#2e7df0'; for (const x of [64, 320]) { g.beginPath(); g.ellipse(x, 60, 30, 20, 0, 0, 7); g.ellipse(x, 196, 30, 20, 0, 0, 7); g.fill(); }
    g.fillStyle = '#d63b3b'; for (const x of [192, 448]) { g.beginPath(); g.ellipse(x, 60, 30, 20, 0, 0, 7); g.ellipse(x, 196, 30, 20, 0, 0, 7); g.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    this.roomTex = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), {width: 128, height: 128})); this.uRoom = {value: 0};
    const mat = new THREE.MeshStandardMaterial({map, metalness: .92, roughness: .16, envMapIntensity: 1.25});
    mat.onBeforeCompile = sh => {
      sh.uniforms.room = {value: this.roomTex}; sh.uniforms.uRoom = this.uRoom;
      sh.fragmentShader = 'uniform sampler2D room; uniform float uRoom;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 q = reflect(-normalize(vViewPosition), normal); vec2 ruv = q.xy / (2. * sqrt(q.x*q.x + q.y*q.y + (q.z+1.)*(q.z+1.))) + .5;
          vec3 rc = texture2D(room, ruv, 1.).rgb; totalEmissiveRadiance += diffuseColor.rgb * rc * rc * uRoom; }`);
    };
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), mat); this.ball.castShadow = true; this.board.add(this.ball);
    const s = document.createElement('canvas'); s.width = s.height = 64; const q = s.getContext('2d'), gr = q.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.45, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(.52, .52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(s), transparent: true, depthWrite: false})); this.blob.renderOrder = 2; this.board.add(this.blob);
  }
  #sparks() {
    const N = 220, g = new THREE.BufferGeometry(); this.sp = {N, i: 0, v: new Float32Array(N * 3), p: new Float32Array(N * 3), c: new Float32Array(N * 3), a: new Float32Array(N), g};
    g.setAttribute('position', new THREE.BufferAttribute(this.sp.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.sp.c, 3)); g.setAttribute('life', new THREE.BufferAttribute(this.sp.a, 1));
    this.spMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {k: {value: 100}},
      vertexShader: 'attribute float life; attribute vec3 color; varying vec4 c; uniform float k; void main(){vec4 p=modelViewMatrix*vec4(position,1.); c=vec4(color,min(1.,life*1.6)); gl_Position=projectionMatrix*p; gl_PointSize=k*(.35+life)/gl_Position.w;}',
      fragmentShader: 'varying vec4 c; void main(){float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(c.rgb*a*c.a*1.6,a*c.a*.5);}'});
    const pts = new THREE.Points(g, this.spMat); pts.frustumCulled = false; pts.renderOrder = 9; this.board.add(pts);
  }
  burst(x, y, color, n = 26, power = 2.2, up = 2.4) {
    const s = this.sp, c = new THREE.Color(color), m = this.level.m;
    for (let k = 0; k < n; k++) { const i = s.i = (s.i + 1) % s.N, a = Math.random() * 6.283, v = power * (.3 + Math.random() * .7); s.p.set([x - m.cols / 2, .2, y - m.rows / 2], i * 3); s.v.set([Math.cos(a) * v, up * (.4 + Math.random() * .8), Math.sin(a) * v], i * 3); s.c.set([c.r, c.g, c.b], i * 3); s.a[i] = .7 + Math.random() * .5; }
    s.g.attributes.color.needsUpdate = true;
  }

  async load(m) {
    const th = THEMES[m.id], [img, nrm] = await Promise.all([image(m.id), th.normal ? image(m.id + '-n') : null]);
    const old = this.level, L = {m, th, g: new THREE.Group(), tick: [], bin: []}, {cols, rows} = m, g = L.g;
    const own = (...a) => { L.bin.push(...a); return a[0]; }, X = x => x - cols / 2, Z = y => y - rows / 2;
    const accent = new THREE.Color(th.accent), shade = new THREE.Color(th.shade), body = new THREE.Color(th.body);

    // board: one solid piece with the corridors cut out
    const loops = corridors(m), W = cols / 2 + RIM, D = rows / 2 + RIM, shapes = [roundRect(new THREE.Shape(), W, D, .5)];
    for (const l of loops) if (!l.island) shapes[0].holes.push(rounded(new THREE.Path(), l.pts, m, .16, H));
    for (const l of loops) if (l.island) shapes.push(rounded(new THREE.Shape(), l.pts, m, .16, H));
    const bev = .022, top = own(new THREE.ExtrudeGeometry(shapes, {depth: TOP - bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 10})); top.rotateX(-Math.PI / 2);
    { // darker and tinted by the ground near the floor
      const p = top.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const edge = Math.max(Math.abs(p.getX(i)) - cols / 2, Math.abs(p.getZ(i)) - rows / 2) > .1; const k = edge ? 1 : Math.min(1, Math.max(0, p.getY(i) / (TOP * .82))); t.copy(shade).lerp(body, .3 + .7 * k); c.set([t.r, t.g, t.b], i * 3); }
      top.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    const mat = own(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .42, metalness: 0, envMapIntensity: .55}));
    const walls = new THREE.Mesh(top, mat); walls.castShadow = walls.receiveShadow = true; g.add(walls);
    const ring = roundRect(new THREE.Shape(), W, D, .5); ring.holes.push(roundRect(new THREE.Path(), W - .2, D - .2, .3));
    const lower = new THREE.Mesh(own(new THREE.ExtrudeGeometry(ring, {depth: BASE, bevelEnabled: false, curveSegments: 10})), own(new THREE.MeshStandardMaterial({color: body.clone().multiplyScalar(.9), roughness: .42, envMapIntensity: .55}))); lower.geometry.rotateX(-Math.PI / 2); lower.position.y = -BASE - .05; lower.castShadow = true; g.add(lower);
    const line = roundRect(new THREE.Shape(), W - .012, D - .012, .49); line.holes.push(roundRect(new THREE.Path(), W - .1, D - .1, .4));
    const glow = new THREE.Mesh(own(new THREE.ExtrudeGeometry(line, {depth: .05, bevelEnabled: false, curveSegments: 10})), own(new THREE.MeshBasicMaterial({color: accent.clone().multiplyScalar(1.15), toneMapped: false}))); glow.geometry.rotateX(-Math.PI / 2); glow.position.y = -.05; g.add(glow);

    // floor with real openings
    const pits = [...m.hazards(), {x: m.cx(m.exit), y: m.cy(m.exit), r: .235, exit: true}];
    const fs = new THREE.Shape(); fs.moveTo(-cols / 2, -rows / 2); fs.lineTo(cols / 2, -rows / 2); fs.lineTo(cols / 2, rows / 2); fs.lineTo(-cols / 2, rows / 2); fs.closePath();
    for (const h of pits) fs.holes.push(new THREE.Path().absarc(X(h.x), -Z(h.y), h.r, 0, Math.PI * 2, true));
    const fg = own(new THREE.ShapeGeometry(fs, 28)), fp = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < fp.count; i++) uv.setXY(i, fp.getX(i) / cols + .5, fp.getY(i) / rows + .5); fg.rotateX(-Math.PI / 2);
    const map = own(new THREE.CanvasTexture(this.#paint(m, th, img))); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const fm = own(new THREE.MeshStandardMaterial({map, roughness: m.ice ? .22 : .86, envMapIntensity: m.ice ? .8 : .42}));
    if (nrm) { const t = own(new THREE.Texture(nrm)); t.needsUpdate = true; t.repeat.set(cols / rows, 1); t.offset.set((1 - cols / rows) / 2, 0); t.anisotropy = 4; fm.normalMap = t; fm.normalScale.setScalar(th.normal * .75); }
    const floor = new THREE.Mesh(fg, fm); floor.receiveShadow = true; g.add(floor);
    const tube = own(new THREE.CylinderGeometry(1, .92, 1, 36, 6, true)); { const p = tube.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = Math.pow(p.getY(i) + .5, 1.6) * .55; c.set([k, k, k], i * 3); } tube.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const dark = own(new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, color: shade.clone().lerp(new THREE.Color('#fff'), .12)})), black = own(new THREE.MeshBasicMaterial({color: '#030305'})), disc = own(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2)), lip = own(new THREE.TorusGeometry(1, .06, 10, 48).rotateX(Math.PI / 2)), lipM = own(new THREE.MeshStandardMaterial({color: '#2a2c33', roughness: .35, metalness: .85}));
    for (const h of pits) {
      if (h.exit) continue;
      const t = new THREE.Mesh(tube, dark), b = new THREE.Mesh(disc, black), l = new THREE.Mesh(lip, lipM); t.scale.set(h.r, .44, h.r); t.position.set(X(h.x), -.22, Z(h.y)); b.scale.setScalar(h.r); b.position.set(X(h.x), -.43, Z(h.y)); l.scale.set(h.r, h.r * .5, h.r); l.position.set(X(h.x), .002, Z(h.y)); l.receiveShadow = true; g.add(t, b, l);
    }
    this.#exit(L, X, Z, own); this.#items(L, X, Z, own, accent);

    this.board.add(g); this.level = L;
    if (old) { this.board.remove(old.g); for (const x of old.bin) x.dispose(); }
    const S = Math.max(W, D) + 1.2, sc = this.sun.shadow.camera; sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 24; sc.updateProjectionMatrix();
    this.ball.quaternion.identity(); this.px = this.py = null;
    this.renderer.compile(this.scene, this.camera);
  }

  /* ground picture: planet surface, soft shadow at the foot of the walls, marks */
  #paint(m, th, img) {
    const k = Math.min(150, 2048 / m.rows) | 0, c = document.createElement('canvas'), w = c.width = m.cols * k, h = c.height = m.rows * k, g = c.getContext('2d'), a = m.cols / m.rows, iw = img.width;
    g.imageSmoothingQuality = 'high'; g.drawImage(img, iw * (1 - a) / 2, 0, iw * a, iw, 0, 0, w, h);
    const ring = (x, y, r, lw, col) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); g.arc(x * k, y * k, r * k, 0, 7); g.stroke(); };
    ring(m.cx(m.start), m.cy(m.start), .3, .025, 'rgba(255,255,255,.75)'); ring(m.cx(m.start), m.cy(m.start), .24, .01, 'rgba(255,255,255,.5)');
    for (const v of m.winds) { // chevrons along the wind
      g.save(); g.translate(v.x * k, v.y * k); g.rotate(Math.atan2(v.dy, v.dx)); g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = .035 * k; g.lineCap = 'round'; const L = Math.max(v.hw, v.hh);
      for (let x = -L + .45; x < L - .2; x += .5) { g.beginPath(); g.moveTo((x - .09) * k, -.13 * k); g.lineTo((x + .05) * k, 0); g.lineTo((x - .09) * k, .13 * k); g.stroke(); } g.restore();
    }
    for (const v of m.vents) { const r = g.createRadialGradient(v.x * k, v.y * k, 0, v.x * k, v.y * k, .55 * k); r.addColorStop(0, 'rgba(10,4,2,.75)'); r.addColorStop(1, 'rgba(10,4,2,0)'); g.fillStyle = r; g.fillRect((v.x - .6) * k, (v.y - .6) * k, 1.2 * k, 1.2 * k); }
    for (const p of m.hazards()) { const r = g.createRadialGradient(p.x * k, p.y * k, p.r * k, p.x * k, p.y * k, (p.r + .12) * k); r.addColorStop(0, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(p.x * k, p.y * k, (p.r + .12) * k, 0, 7); g.fill(); }
    const x = m.cx(m.exit), y = m.cy(m.exit), r = g.createRadialGradient(x * k, y * k, .2 * k, x * k, y * k, .5 * k); r.addColorStop(0, 'rgba(60,240,175,.7)'); r.addColorStop(1, 'rgba(60,240,175,0)'); g.fillStyle = r; g.beginPath(); g.arc(x * k, y * k, .5 * k, 0, 7); g.fill();
    // walls are drawn outside the picture, only their blurred shadow falls inside
    for (const [blur, alpha] of [[.3, .5], [.1, .45]]) { g.save(); g.shadowColor = `rgba(8,8,16,${alpha})`; g.shadowBlur = blur * k; g.shadowOffsetX = w * 2; g.fillStyle = '#000'; g.beginPath(); for (const b of m.rects) g.rect((b.x - b.hw) * k - w * 2, (b.y - b.hh) * k, b.hw * 2 * k, b.hh * 2 * k); g.fill(); g.restore(); }
    return c;
  }

  #exit(L, X, Z, own) {
    const {m, g} = L, x = X(m.cx(m.exit)), z = Z(m.cy(m.exit)), G = new THREE.Group(); G.position.set(x, 0, z); g.add(G);
    const cup = new THREE.Mesh(own(new THREE.SphereGeometry(.262, 32, 12, 0, 6.2832, Math.PI * .62, Math.PI * .38)), own(new THREE.MeshStandardMaterial({color: '#0d4634', emissive: GO, emissiveIntensity: .5, roughness: .3, metalness: .4, side: THREE.BackSide}))); cup.position.y = .095; G.add(cup);
    const rim = new THREE.Mesh(own(new THREE.TorusGeometry(.245, .024, 12, 56).rotateX(Math.PI / 2)), own(new THREE.MeshBasicMaterial({color: GO.clone().multiplyScalar(1.3), toneMapped: false}))); rim.position.y = .008; G.add(rim);
    const wave = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, c: {value: GO}}, vertexShader: FX, fragmentShader: 'varying vec2 vUv; uniform float t; uniform vec3 c; void main(){float r=length(vUv*2.-1.); float w=fract(r*1.6-t*.7); float a=smoothstep(.0,.25,w)*smoothstep(.6,.25,w)*smoothstep(1.,.5,r)*step(.52,r); gl_FragColor=vec4(c*a*.9,0.);}'}));
    const wm = new THREE.Mesh(own(new THREE.CircleGeometry(.46, 48).rotateX(-Math.PI / 2)), wave); wm.position.y = .01; G.add(wm);
    const beamM = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, c: {value: GO}, p: {value: 1}}, vertexShader: FX, fragmentShader: 'varying vec2 vUv; uniform float t,p; uniform vec3 c; void main(){float a=pow(1.-vUv.y,2.2)*(.55+.2*sin(vUv.x*50.+t*2.)*sin(vUv.x*31.-t)); a+=smoothstep(.06,0.,abs(fract(vUv.y-t*.35)-.5))*.35*(1.-vUv.y); gl_FragColor=vec4(c*a*.8*p,0.);}'}));
    const beam = new THREE.Mesh(own(new THREE.CylinderGeometry(.25, .235, 1.15, 40, 1, true)), beamM); beam.position.y = .58; beam.renderOrder = 6; G.add(beam);
    L.tick.push((t, dt, s) => { beamM.uniforms.t.value = wave.uniforms.t.value = t; const w = s && s.state === 'win' ? 3.2 : 1; beamM.uniforms.p.value += (w - beamM.uniforms.p.value) * Math.min(1, dt * 6); rim.material.color.copy(GO).multiplyScalar(1.05 + .3 * Math.sin(t * 3)); });
  }

  #items(L, X, Z, own, accent) {
    const {m, g} = L, brass = own(new THREE.MeshStandardMaterial({color: '#ffc14a', emissive: '#a85a00', emissiveIntensity: .45, metalness: .75, roughness: .24, envMapIntensity: 1.3}));
    const sg = own(new THREE.ExtrudeGeometry(starShape, {depth: .035, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 2})); sg.translate(0, 0, -.0175);
    const float = (o, i, got) => L.tick.push((t, dt, s) => { o.rotation.set(-1.02 + Math.sin(t * 1.7 + i) * .12, Math.sin(t * 1.3 + i * 2) * .55, 0, 'YXZ'); o.position.y = .3 + Math.sin(t * 2 + i * 2) * .03; const k = s && got(s) ? 0 : 1; o.scale.setScalar(Math.max(.0001, o.scale.x + (k - o.scale.x) * Math.min(1, dt * 14))); o.visible = o.scale.x > .02; });
    m.stars.forEach((c, i) => { const o = new THREE.Mesh(sg, brass); o.castShadow = true; o.position.set(X(m.cx(c)), .3, Z(m.cy(c))); g.add(o); float(o, i, s => s.stars[i]); });
    if (m.key !== null) {
      const k = new THREE.Group(), gm = own(new THREE.MeshStandardMaterial({color: LOCK, emissive: LOCK, emissiveIntensity: .3, metalness: .3, roughness: .25}));
      const add = (geo, x, y) => { const q = new THREE.Mesh(own(geo), gm); q.position.set(x, y, 0); q.castShadow = true; k.add(q); };
      add(new THREE.TorusGeometry(.075, .024, 10, 28), 0, .1); add(new THREE.CylinderGeometry(.022, .022, .24, 10), 0, -.1); add(new THREE.BoxGeometry(.075, .03, .035), .04, -.2); add(new THREE.BoxGeometry(.06, .03, .035), .035, -.13);
      k.children.forEach(q => { q.geometry.scale(1.3, 1.3, 1.3); q.position.multiplyScalar(1.3); }); k.position.set(X(m.cx(m.key)), .3, Z(m.cy(m.key))); g.add(k); float(k, 1, s => s.hasKey);
    }
    if (m.gate) {
      const q = m.gate, hor = q.hw > q.hh, G = new THREE.Group(); G.position.set(X(q.x), 0, Z(q.y)); if (!hor) G.rotation.y = Math.PI / 2; g.add(G);
      const bar = own(new THREE.MeshStandardMaterial({color: LOCK, emissive: LOCK, emissiveIntensity: .35, roughness: .3, metalness: .2}));
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(own(new THREE.CylinderGeometry(.042, .042, TOP - .04, 14)), bar); b.position.set(-.33 + i * .165, TOP / 2 - .02, 0); b.castShadow = true; G.add(b); }
      const rail = new THREE.Mesh(own(new THREE.BoxGeometry(.85, .04, .09)), bar); rail.position.y = TOP - .05; G.add(rail);
      L.tick.push((t, dt, s) => { const o = s ? s.gateY : 0; G.position.y = -o * TOP * 1.1; G.visible = o < 1; });
    }
    const flames = [];
    for (const v of m.vents) {
      const G = new THREE.Group(); G.position.set(X(v.x), 0, Z(v.y)); if (!v.hor) G.rotation.y = Math.PI / 2; g.add(G);
      const nm = own(new THREE.MeshStandardMaterial({color: '#4a4c55', roughness: .35, metalness: .9})), hot = own(new THREE.MeshBasicMaterial({color: '#ff8a2a', toneMapped: false}));
      for (const e of [-1, 1]) { const n = new THREE.Mesh(own(new THREE.CylinderGeometry(.07, .09, .07, 20).rotateZ(-e * Math.PI / 2)), nm), d = new THREE.Mesh(own(new THREE.CircleGeometry(.05, 20).rotateY(-e * Math.PI / 2)), hot); n.position.set(e * .4, .17, 0); d.position.set(e * .363, .17, 0); G.add(n, d); }
      const fm = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {t: {value: 0}, on: {value: 0}}, vertexShader: FX, fragmentShader: NOISE + 'varying vec2 vUv; uniform float t,on; void main(){vec2 p=vUv*2.-1.; float e=abs(p.x); float n=n2(vec2(e*5.-t*7.,p.y*3.+t))*.6+n2(vec2(e*11.-t*11.,p.y*7.))*.4; float w=.3+.75*n*(1.-e*.3); float a=smoothstep(w,w*.1,abs(p.y))*smoothstep(1.,.93,e)*on; vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.92,.7),smoothstep(.3,.95,a*(.45+n))); gl_FragColor=vec4(c*a*2.1,a*.75);}'}));
      const f1 = new THREE.Mesh(own(new THREE.PlaneGeometry(.78, .56)), fm), f2 = new THREE.Mesh(own(new THREE.PlaneGeometry(.78, .62).rotateX(-Math.PI / 2)), fm); f1.position.y = .24; f2.position.y = .19; f1.renderOrder = f2.renderOrder = 7; G.add(f1, f2); flames.push(fm);
      L.tick.push((t, dt, s) => { const on = s ? (s.ventOn(v) ? 1 : s.ventWarn(v) ? .16 + .1 * Math.sin(t * 40) : 0) : 0, u = fm.uniforms; u.t.value = t; u.on.value += (on - u.on.value) * Math.min(1, dt * 16); hot.color.set(on ? '#ffb060' : '#5a2a12'); });
    }
    if (m.portals) m.portals.forEach((c, i) => {
      const G = new THREE.Group(); G.position.set(X(m.cx(c)), 0, Z(m.cy(c))); g.add(G);
      const pm = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}, c: {value: PORT}}, vertexShader: FX, fragmentShader: NOISE + 'varying vec2 vUv; uniform float t; uniform vec3 c; void main(){vec2 p=vUv*2.-1.; float r=length(p),a=atan(p.y,p.x); float s=n2(vec2(a*2.5+r*7.-t*2.4,r*5.+t*.8)); float ring=.5+.5*sin(r*46.); float k=smoothstep(1.,.93,r); vec3 q=sqrt(c); vec3 col=mix(vec3(.2,.08,.5),q*1.05,(.35+.65*s)*(.6+.4*ring)); col=mix(col,vec3(.93,.88,1.),smoothstep(.42,.02,r)*(.75+.25*sin(t*4.))); gl_FragColor=vec4(col*k,k);}'}));
      const d = new THREE.Mesh(own(new THREE.CircleGeometry(.31, 48).rotateX(-Math.PI / 2)), pm); d.position.y = .006; d.renderOrder = 1; G.add(d);
      const hoops = [0, 1].map(k => { const h = new THREE.Mesh(own(new THREE.TorusGeometry(.33 + k * .05, .013 - k * .004, 8, 64).rotateX(Math.PI / 2)), own(new THREE.MeshStandardMaterial({color: PORT, emissive: PORT, emissiveIntensity: .5, metalness: .4, roughness: .3}))); h.position.y = .03 + k * .03; G.add(h); return h; });
      L.tick.push(t => { pm.uniforms.t.value = t + i * 3; hoops[1].rotation.set(Math.sin(t * 1.3 + i) * .16, 0, Math.cos(t * 1.1 + i) * .16); });
    });
    for (const w of m.winds) {
      const n = Math.round(w.hw * w.hh * 16), geo = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), im = new THREE.InstancedMesh(geo, own(new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .5, depthWrite: false})), n), L2 = Math.max(w.hw, w.hh), S2 = Math.min(w.hw, w.hh) - .14, d = new THREE.Object3D();
      const seed = Array.from({length: n}, () => [Math.random(), (Math.random() * 2 - 1) * S2, .05 + Math.random() * .24, .7 + Math.random() * .7]); im.position.set(X(w.x), 0, Z(w.y)); im.rotation.y = -Math.atan2(w.dy, w.dx); im.frustumCulled = false; im.renderOrder = 5; g.add(im); own(im);
      L.tick.push((t, dt, s) => { const f = s ? s.windForce(w) : .6; im.material.opacity = .1 + .5 * f; seed.forEach((q, i) => { q[0] = (q[0] + dt * q[3] * (.35 + f) * 1.5 / L2) % 1; const x = (q[0] * 2 - 1) * L2, e = Math.sin(q[0] * Math.PI); d.position.set(x * .94, q[2], q[1]); d.scale.set((.12 + .4 * f) * e, 1, .012); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; });
    }
    if (m.storm) {
      const s = m.storm, sm = own(new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: {value: 0}}, vertexShader: FX, fragmentShader: NOISE + 'varying vec2 vUv; uniform float t; void main(){vec2 p=vUv*2.-1.; float r=length(p),a=atan(p.y,p.x); float w=a*3.+log(r+.02)*7.+t*2.2; float n=n2(vec2(cos(a)*3.+r*6.,sin(a)*3.+t*.3))*.7; float s=.5+.5*sin(w+n*3.); vec3 c=mix(vec3(.46,.13,.05),vec3(1.,.68,.42),s); c=mix(c,vec3(.2,.04,.02),smoothstep(.5,.28,r)); float al=smoothstep(1.,.66,r)*.92; gl_FragColor=vec4(c*al,al);}'}));
      const d = new THREE.Mesh(own(new THREE.RingGeometry(s.hole, s.r, 72, 3).rotateX(-Math.PI / 2)), sm); d.position.set(X(s.x), .005, Z(s.y)); g.add(d); L.tick.push(t => { sm.uniforms.t.value = t; });
    }
  }

  /* reflections and light colour from the camera picture */
  feed(video, dt) {
    this.uRoom.value += ((video ? .85 : 0) - this.uRoom.value) * .1;
    if (!video || video.readyState < 2) { this.sky.color.lerp(new THREE.Color('#fff'), .1); return; }
    this.ft = (this.ft || 0) + dt; if (this.ft < .1) return; this.ft = 0;
    const c = this.roomTex.image, g = c.getContext('2d', {willReadFrequently: true}), v = Math.min(video.videoWidth, video.videoHeight);
    g.drawImage(video, (video.videoWidth - v) / 2, (video.videoHeight - v) / 2, v, v, 0, 0, 128, 128); this.roomTex.needsUpdate = true;
    if ((this.fn = (this.fn || 0) + 1) % 5) return;
    const d = g.getImageData(0, 0, 128, 128).data; let r = 0, G = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 332) { r += d[i]; G += d[i + 1]; b += d[i + 2]; n += 255; }
    r /= n; G /= n; b /= n; const l = (r + G + b) / 3 || .01, k = Math.min(1.12, .62 + l * .95), mix = (q) => 1 + (q / l - 1) * .45;
    this.sky.color.lerp(new THREE.Color(mix(r), mix(G), mix(b)), .4); this.renderer.toneMappingExposure += (k * EXPO - this.renderer.toneMappingExposure) * .3;
  }

  /* sim may be null; tilt = board angle to show */
  update(dt, sim, tx, ty) {
    this.time += dt; const L = this.level; if (!L) return; const {m} = L, q = Math.min(1, dt * 12);
    this.tx += (tx - this.tx) * q; this.ty += (ty - this.ty) * q; this.board.rotation.set(Math.asin(this.ty), 0, -Math.asin(this.tx));
    for (const f of L.tick) f(this.time, dt, sim);
    if (sim) {
      const x = sim.x, z = sim.y; let y = R, s = 1;
      if (sim.state === 'drop') { const k = Math.min(1, sim.t / .45); y = R + (1 - k * k) * 1.5; s = Math.min(1, k * 3); }
      else if (sim.state === 'fall') { y = R - Math.min(1.1, sim.t * sim.t * 9); s = Math.max(.001, 1 - Math.max(0, sim.t - .25) * 3); }
      else if (sim.state === 'burn') s = Math.max(.001, 1 - sim.t * 4);
      else if (sim.state === 'win') y = R - Math.min(.16, sim.t * .8);
      if (this.px !== null && sim.state !== 'drop') { const dx = x - this.px, dz = z - this.py, l = Math.hypot(dx, dz); if (l > 1e-5 && l < .6) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / l, 0, -dx / l), l / R)); }
      this.px = x; this.py = z; this.ball.visible = true; this.ball.position.set(x - m.cols / 2, y, z - m.rows / 2); this.ball.scale.setScalar(s);
      this.blob.visible = sim.state === 'play' || sim.state === 'drop'; this.blob.position.set(x - m.cols / 2, .012, z - m.rows / 2); this.blob.material.opacity = sim.state === 'drop' ? .8 * Math.max(0, 1 - (y - R)) : .8;
    } else this.ball.visible = this.blob.visible = false;
    const s = this.sp; let live = false; for (let i = 0; i < s.N; i++) if (s.a[i] > 0) { live = true; s.a[i] = Math.max(0, s.a[i] - dt * 1.3); s.v[i * 3 + 1] -= 6 * dt; for (let k = 0; k < 3; k++) s.p[i * 3 + k] += s.v[i * 3 + k] * dt; if (s.p[i * 3 + 1] < .03) { s.p[i * 3 + 1] = .03; s.v[i * 3 + 1] *= -.4; } }
    if (live || this.was) { s.g.attributes.position.needsUpdate = s.g.attributes.life.needsUpdate = true; } this.was = live;
  }
  render() { this.renderer.render(this.scene, this.camera); }

  resize(w, h) { if (this.renderer.xr.isPresenting) return; this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.fit(this.rect); }
  /* put the board into a rectangle of the screen (CSS pixels) */
  fit(rect, tilt = this.elev || 1.12) {
    this.rect = rect; this.elev = tilt; if (!rect || !this.level || this.renderer.xr.isPresenting) return;
    const c = this.camera, {m} = this.level, W = m.cols / 2 + RIM, D = m.rows / 2 + RIM, v = new THREE.Vector3(); let d = 16, box;
    c.clearViewOffset(); c.fov = 32; c.updateProjectionMatrix();
    for (let k = 0; k < 9; k++) {
      c.position.set(0, Math.sin(tilt) * d, Math.cos(tilt) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); box = [9, 9, -9, -9];
      for (const x of [-W, W]) for (const y of [-BASE, TOP]) for (const z of [-D, D]) { v.set(x, y, z).project(c); box = [Math.min(box[0], v.x), Math.min(box[1], v.y), Math.max(box[2], v.x), Math.max(box[3], v.y)]; }
      d *= Math.max((box[2] - box[0]) * this.w / 2 / rect.w, (box[3] - box[1]) * this.h / 2 / rect.h);
    }
    const bx = (box[0] + box[2]) / 4 * this.w + this.w / 2, by = this.h / 2 - (box[1] + box[3]) / 4 * this.h;
    c.setViewOffset(this.w, this.h, bx - (rect.x + rect.w / 2), by - (rect.y + rect.h / 2), this.w, this.h); this.spMat.uniforms.k.value = this.h * this.ratio * .11;
  }
  /* slower phones: fewer pixels first, then no moving shadows */
  slower() { if (this.ratio > 1.25) { this.ratio = Math.max(1.25, this.ratio - .35); this.renderer.setPixelRatio(this.ratio); this.resize(this.w, this.h); return true; } if (this.sun.shadow.mapSize.x > 1024) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; return true; } return false; }

  /* ---- table AR (Android, WebXR) ---- */
  async enterXR(session, onEnd) {
    this.xr = {session, placed: false, scale: .05, hit: null, pose: false};
    this.renderer.xr.setReferenceSpaceType('local'); this.camera.clearViewOffset(); await this.renderer.xr.setSession(session);
    const vs = await session.requestReferenceSpace('viewer'); this.xr.hit = await session.requestHitTestSource({space: vs});
    this.world.visible = false; this.catcher.visible = this.stand.visible = true; this.board.position.y = 1.12; this.stand.position.y = .31; this.catcher.position.y = .001;
    session.addEventListener('end', () => { this.xr = null; this.reticle.visible = false; this.world.visible = true; this.world.position.set(0, 0, 0); this.world.rotation.y = 0; this.world.scale.setScalar(1); this.board.position.y = 0; this.catcher.visible = this.stand.visible = false; this.resize(innerWidth, innerHeight); onEnd(); }, {once: true});
  }
  xrFrame(frame) {
    const x = this.xr; if (!x?.hit || x.placed) return;
    const p = frame.getHitTestResults(x.hit)[0]?.getPose(this.renderer.xr.getReferenceSpace()); x.pose = !!p; this.reticle.visible = x.pose; if (p) this.reticle.matrix.fromArray(p.transform.matrix);
  }
  place() {
    const x = this.xr; if (!x || !x.pose) return false; const p = new THREE.Vector3().setFromMatrixPosition(this.reticle.matrix), c = new THREE.Vector3().setFromMatrixPosition(this.camera.matrixWorld);
    this.world.position.copy(p); this.world.rotation.y = Math.atan2(c.x - p.x, c.z - p.z); this.world.scale.setScalar(x.scale); this.world.visible = true; x.placed = true; this.reticle.visible = false; this.spMat.uniforms.k.value = innerHeight * this.ratio * .11 * x.scale; return true;
  }
  replace() { if (this.xr) { this.xr.placed = false; this.world.visible = false; } }
  zoom(k) { const x = this.xr; if (!x) return; x.scale = Math.min(.12, Math.max(.022, x.scale * k)); this.world.scale.setScalar(x.scale); }
  /* finger direction on the screen -> direction on the board, for any place you stand */
  turn(x, y) {
    if (!this.xr) return [x, y]; const f = new THREE.Vector3(); this.camera.getWorldDirection(f); const u = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
    if (Math.abs(f.y) > .8) f.copy(u); const a = Math.atan2(-f.x, -f.z) - this.world.rotation.y, c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, y * c - x * s];
  }
}
