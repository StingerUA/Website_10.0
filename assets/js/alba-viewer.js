/*!
 * AlbaSpace 3D viewer — replaces Google <model-viewer> on every model page.
 * Registers the custom element <model-viewer> itself, so existing page markup, CSS and
 * scripts (preloader, narration, analytics) keep working:
 *   attributes: src, data-src (lazy, set by model-preloader), auto-rotate, camera-orbit,
 *               exposure, poster, data-model-name, data-ar-placement (stand | float)
 *   properties: src, loaded, canActivateAR, activateAR(), toBlob(), resetView()
 *   events:     progress {detail.totalProgress}, load, error, poster-dismissed
 * Features: orbit / pinch zoom / two-finger pan (right-drag or Shift-drag on desktop),
 * full screen, AR camera (photo / video with the model), parts mode when
 * /assets/models/details/<name>.json exists (open by default).
 * Maximum-detail versions: /assets/models/hd/index.json lists them; strong phones and computers with good internet get
 * them first, everybody else (or when the file arrives too slowly, or does not open) gets the usual model. See alba-device.js.
 */
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from '../vendor/three/addons/loaders/DRACOLoader.js';
import {OrbitControls} from '../vendor/three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from '../vendor/three/addons/environments/RoomEnvironment.js';
import {hdAllowed, hdFailed, hdGuard, fetchFast, forced} from './alba-device.js?v=20261225g';
import {studioScene} from './alba-studio.js?v=20261225g';

const VERSION = '20261225g';
const LANG = (() => {
  const l = (document.documentElement.lang || '').slice(0, 2).toLowerCase();
  if (['tr', 'en', 'ru'].includes(l)) return l;
  return location.pathname.startsWith('/eng/') ? 'en' : location.pathname.startsWith('/rus/') ? 'ru' : 'tr';
})();
const UI = {
  tr: {loading: 'Model yükleniyor…', err: 'Model yüklenemedi', retry: 'Tekrar dene', fs: 'Tam ekran', exitFs: 'Kapat',
    ar: 'AR Kamera', reset: 'Görünümü sıfırla', open: 'Parçalarına ayır', close: 'Topla', all: 'Tümü',
    hintTouch: 'Bir parmak: döndür · İki parmak: yakınlaştır ve kaydır', hintMouse: 'Sürükle: döndür · Sağ tık / Shift: kaydır · Tekerlek: yakınlaştır',
    parts: 'Parçalar'},
  en: {loading: 'Loading model…', err: 'Could not load the model', retry: 'Try again', fs: 'Full screen', exitFs: 'Close',
    ar: 'AR Camera', reset: 'Reset view', open: 'Take apart', close: 'Assemble', all: 'All',
    hintTouch: 'One finger: rotate · Two fingers: zoom and move', hintMouse: 'Drag: rotate · Right-click / Shift: move · Wheel: zoom',
    parts: 'Parts'},
  ru: {loading: 'Загрузка модели…', err: 'Не удалось загрузить модель', retry: 'Повторить', fs: 'На весь экран', exitFs: 'Закрыть',
    ar: 'AR-камера', reset: 'Сбросить вид', open: 'Разобрать', close: 'Собрать', all: 'Все',
    hintTouch: 'Один палец — вращать · Два пальца — масштаб и сдвиг', hintMouse: 'Тяните — вращать · Правая кнопка / Shift — сдвиг · Колесо — масштаб',
    parts: 'Детали'}
}[LANG];
const tr = o => o ? (o[LANG] || o.en || o.tr || '') : '';
const isTouch = matchMedia('(pointer: coarse)').matches;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

const ICON = {
  fs: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ar: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 3.5v4.5h4.5"/></svg>'
};

const CSS = `
:host{display:block;position:relative;contain:layout paint;-webkit-tap-highlight-color:transparent}
:host([hidden]){display:none}
[hidden]{display:none!important}
.st{position:absolute;inset:0;overflow:hidden;border-radius:inherit;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
.st canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;touch-action:none;outline:none;cursor:grab}
.st canvas:active{cursor:grabbing}
.poster{position:absolute;inset:0;background:center/contain no-repeat;transition:opacity .4s;pointer-events:none}
.load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:12px;font-size:13px;color:#cfe6ff;pointer-events:none;text-align:center}
.load .ring{width:38px;height:38px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:#57d6ff;animation:sp 1s linear infinite}
.load .bar{width:140px;height:3px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}.load .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#72efff,#3ea1ff);transition:width .2s}
.load.err .ring,.load.err .bar{display:none}.load button{pointer-events:auto}
@keyframes sp{to{transform:rotate(360deg)}}
.btns{position:absolute;top:10px;right:10px;display:flex;flex-direction:column;gap:8px;z-index:3}
.b{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;padding:0;cursor:pointer;color:#fff;background:rgba(6,14,28,.5);border:1px solid rgba(255,255,255,.2);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:transform .15s,background .2s}
.b:hover{background:rgba(20,44,80,.7)}.b:active{transform:scale(.92)}
.b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.b:focus-visible,.pill:focus-visible,.chip:focus-visible{outline:2px solid #7fe3ff;outline-offset:2px}
.arpill{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:3}
.pill{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 18px;border-radius:999px;border:0;cursor:pointer;font:700 13px/1 system-ui,Arial,sans-serif;letter-spacing:.06em;color:#061528;background:linear-gradient(135deg,#8ff3ff,#4aa8ff);box-shadow:0 6px 22px rgba(62,161,255,.35);white-space:nowrap}
.pill svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pill.ghost{color:#fff;background:rgba(6,14,28,.55);border:1px solid rgba(255,255,255,.22);box-shadow:none;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.hint{position:absolute;left:50%;top:12px;transform:translateX(-50%);max-width:calc(100% - 120px);padding:7px 14px;border-radius:999px;font-size:12px;text-align:center;background:rgba(6,14,28,.55);border:1px solid rgba(255,255,255,.14);opacity:0;transition:opacity .5s;pointer-events:none;z-index:2}
.hint.on{opacity:1}
/* parts mode */
.parts{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:10px 10px 10px;background:linear-gradient(transparent,rgba(0,0,0,.6) 35%);display:none}
.has-parts .parts{display:block}.has-parts .arpill{bottom:auto;top:10px;left:10px;transform:none}
.row{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.row .pill{height:34px;padding:0 14px;font-size:12px}
.rng{flex:1;accent-color:#4aa8ff;min-width:60px}
.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}.chips::-webkit-scrollbar{display:none}
.chip{flex:0 0 auto;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.07);color:#fff;border-radius:999px;padding:7px 12px;font-size:12.5px;cursor:pointer}
.chip.on{background:#4aa8ff;border-color:#4aa8ff;color:#061528;font-weight:700}
.card{position:absolute;z-index:4;right:58px;top:10px;width:min(340px,calc(100% - 76px));max-height:calc(100% - 130px);overflow:auto;background:rgba(6,14,28,.86);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:12px 14px;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transform:translateY(-6px);transition:opacity .25s,transform .25s;pointer-events:none;text-align:left}
.card.on{opacity:1;transform:none;pointer-events:auto}
.card h3{margin:0 0 6px;font-size:15px;color:#8fd8ff;text-align:left}.card p{margin:0;font-size:13.5px;line-height:1.45;color:#dfe7f5;text-align:left;text-shadow:none;max-width:none}
.card .x{position:absolute;top:6px;right:8px;background:none;border:0;color:#9fb3cc;font-size:18px;cursor:pointer}
@media (max-width:640px){.card{left:10px;right:10px;width:auto;top:auto;bottom:92px;max-height:46%;padding:10px 12px}
 .card h3{font-size:14px;padding-right:18px}.card p{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
 .card.more p{display:block;-webkit-line-clamp:unset}}
/* full screen */
.fs-host .st{border-radius:0}
.fs-host .btns{top:calc(env(safe-area-inset-top) + 12px);right:calc(env(safe-area-inset-right) + 12px)}
.fs-host .parts{padding-bottom:calc(env(safe-area-inset-bottom) + 12px)}
.fs-host .arpill{bottom:calc(env(safe-area-inset-bottom) + 16px)}
`;

/* The branded "please wait" screen (model-preloader.js) used to arrive only after the site header
   had been fetched. Ask for it right away, so it covers the viewer from the first moment. */
(() => {
  if (document.querySelector('script[data-model-preloader]') || document.body?.dataset.disableModelExtras === 'true') return;
  if (!document.querySelector('model-viewer')) return;
  const s = document.createElement('script');
  s.src = '/assets/js/model-preloader.js?v=20261223';
  s.dataset.modelPreloader = 'true';
  document.head.appendChild(s);
})();

/* ---------- shared resources ---------- */
// three r147+ dropped KHR_materials_pbrSpecularGlossiness; several older models still use it
class SpecGlossPlugin {
  constructor(parser) { this.parser = parser; this.name = 'KHR_materials_pbrSpecularGlossiness'; }
  _ext(i) { const d = this.parser.json.materials[i]; return d && d.extensions && d.extensions[this.name]; }
  getMaterialType(i) { return this._ext(i) ? THREE.MeshStandardMaterial : null; }
  extendMaterialParams(i, params) {
    const ext = this._ext(i);
    if (!ext) return Promise.resolve();
    const f = ext.diffuseFactor || [1, 1, 1, 1];
    params.color = new THREE.Color().setRGB(f[0], f[1], f[2], THREE.LinearSRGBColorSpace);
    params.opacity = f[3];
    params.metalness = 0;
    params.roughness = 1 - (ext.glossinessFactor !== undefined ? ext.glossinessFactor : 1) * .85;
    const jobs = [];
    if (ext.diffuseTexture) jobs.push(this.parser.assignTexture(params, 'map', ext.diffuseTexture, THREE.SRGBColorSpace));
    return Promise.all(jobs);
  }
}
let sharedLoader = null;
function loader() {
  if (sharedLoader) return sharedLoader;
  sharedLoader = new GLTFLoader();
  sharedLoader.register(p => new SpecGlossPlugin(p));
  const d = new DRACOLoader();
  d.setDecoderPath(new URL('../vendor/three/draco/', import.meta.url).href);
  sharedLoader.setDRACOLoader(d);
  return sharedLoader;
}
const detailsCache = new Map();
function fetchDetails(name) {
  if (!name) return Promise.resolve(null);
  if (!detailsCache.has(name)) {
    detailsCache.set(name, fetch('/assets/models/details/' + encodeURIComponent(name) + '.json', {cache: 'no-cache'})
      .then(r => r.ok ? r.json() : null).then(c => (c && Array.isArray(c.parts) && c.parts.length) ? c : null).catch(() => null));
  }
  return detailsCache.get(name);
}
/* cards stay the same; the heavy version may move its nodes differently and bring extra parts */
function mergeCfg(cfg, hd) {
  const parts = cfg.parts.map(p => hd.nodes && hd.nodes[p.id] ? {...p, nodes: hd.nodes[p.id]} : p);
  for (const e of hd.parts || []) { const at = parts.findIndex(p => p.id === e.after); parts.splice(at < 0 ? parts.length : at + 1, 0, e); }
  return {...cfg, orbit: hd.orbit || cfg.orbit, parts};
}
function loadClassic(src) {
  return new Promise((res, rej) => {
    if (document.querySelector('script[data-av-src="' + src + '"]')) return res();
    const s = document.createElement('script'); s.src = src; s.dataset.avSrc = src;
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
/* maximum-detail version of a model, if there is one: {url, size, cfg} */
const HD = '/assets/models/hd/';
let hdIndex = null;
async function hdVersion(name, src) {
  if (!name || /zaglushka/i.test(src) || !hdAllowed()) return null;
  hdIndex = hdIndex || fetch(HD + 'index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const e = (await hdIndex)[name];
  return e && !(e.only && !src.includes(e.only)) ? {url: HD + (e.file || name) + '.glb?v=' + e.v, size: e.size, cfg: e.cfg} : null;
}
/* glow of the air round a planet: bright along the edge of the disc, fading out into space (material extras "rim") */
const isRim = m => m && m.userData && m.userData.rim;
function rimMaterial(src) {
  const q = src.userData.rim, m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: {c: {value: new THREE.Color().fromArray(q.c)}, k: {value: q.k}, s: {value: q.s}, p: {value: q.p}, b: {value: q.b || 0}, o: {value: 1}},
    vertexShader: 'varying vec3 n, v; void main() { vec4 e = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -e.xyz; gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform vec3 c; uniform float k, s, p, b, o; varying vec3 n, v; void main() { float x = clamp(dot(normalize(n), normalize(v)), 0., 1.); float g = x < k ? pow(x / k, 2.2) : pow((1. - x) / (1. - k), p) + b; gl_FragColor = vec4(c, g * s * o * .8); }'});
  m.name = src.name; m.userData = {...src.userData};
  return m;
}
let arLaunch = null;                                       // one AR button: alba-ar-launch.js picks the way
const loadArLaunch = () => arLaunch || (arLaunch = import('./alba-ar-launch.js?v=20261225g'));

/* ---------- the element ---------- */
const tmp = new THREE.Vector3();
class AlbaViewer extends HTMLElement {
  static get observedAttributes() { return ['src', 'auto-rotate', 'exposure', 'poster']; }

  constructor() {
    super();
    this._root = this.attachShadow({mode: 'open'});
    this._loaded = false;
    this._seq = 0;
    this._parts = [];
    this._explode = 0;
  }

  /* model-viewer compatible API */
  get src() { return this.getAttribute('src') || ''; }
  set src(v) { if (v == null) this.removeAttribute('src'); else this.setAttribute('src', v); }
  get loaded() { return this._loaded; }
  get modelIsVisible() { return this._loaded; }
  get canActivateAR() { return true; }
  activateAR() { this._openAr(); }
  resetView() { this._frame(true); }
  dismissPoster() {}
  showPoster() {}
  toBlob(opts = {}) {
    return new Promise(res => {
      if (!this._renderer) return res(null);
      this._render();
      this._renderer.domElement.toBlob(b => res(b), opts.mimeType || 'image/png', opts.qualityArgument);
    });
  }

  connectedCallback() {
    if (this._built) { this._resume(); return; }
    this._built = true;
    const st = this._st = document.createElement('div');
    st.className = 'st';
    st.innerHTML = `
      <div class="poster" part="poster"></div>
      <div class="load" part="progress"><div class="ring"></div><span class="msg">${UI.loading}</span><div class="bar"><i></i></div></div>
      <div class="hint"></div>
      <div class="btns">
        <button type="button" class="b fsb" aria-label="${UI.fs}" title="${UI.fs}">${ICON.fs}</button>
        <button type="button" class="b rst" aria-label="${UI.reset}" title="${UI.reset}">${ICON.reset}</button>
      </div>
      <div class="arpill"><button type="button" class="pill arb" hidden>${ICON.ar}<span>${UI.ar}</span></button></div>
      <div class="card" role="dialog" aria-live="polite"><button type="button" class="x" aria-label="${UI.exitFs}">×</button><h3></h3><p></p></div>
      <div class="parts" role="group" aria-label="${UI.parts}">
        <div class="row"><button type="button" class="pill ghost ex"></button><input class="rng" type="range" min="0" max="1000" value="0" aria-label="${UI.open}"></div>
        <div class="chips"></div>
      </div>`;
    const style = document.createElement('style'); style.textContent = CSS;
    this._style = style;
    this._root.append(style, st);
    const q = s => st.querySelector(s);
    this._ui = {load: q('.load'), msg: q('.msg'), bar: q('.bar i'), poster: q('.poster'), hint: q('.hint'), arb: q('.arb'),
      card: q('.card'), ex: q('.ex'), rng: q('.rng'), chips: q('.chips')};
    q('.fsb').addEventListener('click', () => this._toggleFs());
    q('.rst').addEventListener('click', () => { this._select(null, true); this._frame(true); });
    this._ui.arb.addEventListener('click', () => this._openAr());
    this._ui.ex.addEventListener('click', () => this._animExplode(this._explode > .5 ? 0 : 1));
    this._ui.rng.addEventListener('input', () => { this._explodeAnim = null; this._setExplode(this._ui.rng.value / 1000); });
    q('.card .x').addEventListener('click', () => this._select(null));
    q('.card').addEventListener('click', e => { if (!e.target.closest('.x, button, audio, input')) q('.card').classList.toggle('more'); });
    this._updatePoster();
    this._initGL();
    if (this.src) this._load();
  }

  disconnectedCallback() {
    // the element may only be moving (full screen); stop drawing until it comes back
    cancelAnimationFrame(this._raf); this._raf = 0;
  }

  attributeChangedCallback(name, oldV, newV) {
    if (!this._built) return;
    if (name === 'src' && newV !== oldV && newV) this._load();
    if (name === 'auto-rotate' && this._controls) this._controls.autoRotate = this.hasAttribute('auto-rotate');
    if (name === 'exposure' && this._renderer) this._renderer.toneMappingExposure = parseFloat(newV) || 1;
    if (name === 'poster') this._updatePoster();
  }

  _updatePoster() {
    const p = this.getAttribute('poster');
    this._ui.poster.style.backgroundImage = p ? `url("${p}")` : '';
    this._ui.poster.style.opacity = p && !this._loaded ? '1' : '0';
  }

  _initGL() {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false});
    } catch (e) {
      this._fail(e); return;
    }
    this._renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = parseFloat(this.getAttribute('exposure')) || 1;
    this._st.prepend(renderer.domElement);
    const scene = this._scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    this._room = scene.environment = pm.fromScene(new RoomEnvironment(renderer), .04).texture;
    pm.dispose();
    const key = this._key = new THREE.DirectionalLight(0xfff4e6, 1.1); key.position.set(3, 5, 4); scene.add(key, key.target);
    const cam = this._camera = new THREE.PerspectiveCamera(30, 1, .01, 1000);
    const c = this._controls = new OrbitControls(cam, renderer.domElement);
    c.enableDamping = true; c.dampingFactor = .09;
    c.enablePan = true; c.screenSpacePanning = true;
    c.rotateSpeed = .8; c.zoomSpeed = .9; c.panSpeed = .9;
    c.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
    c.autoRotate = this.hasAttribute('auto-rotate'); c.autoRotateSpeed = .8;
    c.addEventListener('start', () => { this._userActive = true; this._idleAt = 0; this._camAnim = null; this._hideHint(); });
    c.addEventListener('end', () => { this._userActive = false; this._idleAt = performance.now(); });
    c.addEventListener('change', () => { this._flyThrough(); this._clampTarget(); });
    // Shift + left drag = move (desktop)
    renderer.domElement.addEventListener('pointerdown', e => {
      c.mouseButtons.LEFT = e.shiftKey ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      this._down = [e.clientX, e.clientY];
    }, true);
    renderer.domElement.addEventListener('pointerup', e => this._pick(e));
    renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this);
    this._io = new IntersectionObserver(es => { this._visible = es[0].isIntersecting; if (this._visible) this._resume(); }, {rootMargin: '100px'});
    this._io.observe(this);
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this._lost = true; });
    renderer.domElement.addEventListener('webglcontextrestored', () => { this._lost = false; this._onLost?.(); this._resume(); });
    this._resize();
  }

  /* the maximum-detail version is lit like in a studio: one strong lamp with real shadows */
  _lights(hd) {
    const r = this._renderer, key = this._key;
    r.shadowMap.enabled = hd; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    key.castShadow = hd; key.intensity = hd ? 2.6 : 1.1;
    if (hd && !this._studio) { const pm = new THREE.PMREMGenerator(r); this._studio = pm.fromScene(studioScene(), .01).texture; pm.dispose(); }
    this._scene.environment = hd ? this._studio : this._room;
    if (hd) { key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.radius = 3; }
  }
  _aimKey() {
    if (!this._hd) return;
    const b = this._explodedBox && this._explode > .02 ? this._explodedBox : this._homeBox || this._bounds(), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2, s = this._key.shadow.camera;
    this._key.position.set(3, 5, 4).normalize().multiplyScalar(r * 2.2).add(c); this._key.target.position.copy(c);
    s.left = s.bottom = -r; s.right = s.top = r; s.near = r * .5; s.far = r * 4; s.updateProjectionMatrix();
    this._key.shadow.normalBias = r * .0012;
    this._renderer.shadowMap.needsUpdate = true;
  }

  _resize() {
    if (!this._renderer) return;
    const host = this._fsHost || this;
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    this._renderer.setSize(w, h, false);
    this._camera.aspect = w / h; this._camera.updateProjectionMatrix();
    this._dirty = true; this._resume();
  }

  _resume() {
    if (this._raf || !this._renderer) return;
    const loop = () => {
      this._raf = 0;
      if (!this.isConnected || (!this._visible && !this._fsHost) || document.hidden || this._lost) return;
      this._raf = requestAnimationFrame(loop);
      this._tick();
    };
    this._raf = requestAnimationFrame(loop);
  }

  _tick() {
    const now = performance.now();
    const c = this._controls;
    if (this._explodeAnim) {
      const a = this._explodeAnim, k = Math.min(1, (now - a.t0) / a.ms);
      this._setExplode(a.from + (a.to - a.from) * ease(k));
      if (k >= 1) this._explodeAnim = null;
    }
    if (this._camAnim) {
      const a = this._camAnim, k = Math.min(1, (now - a.t0) / a.ms), e = ease(k);
      c.target.lerpVectors(a.fromT, a.toT, e); this._camera.position.lerpVectors(a.fromP, a.toP, e);
      if (k >= 1) this._camAnim = null;
    }
    // model-viewer style: auto-rotate resumes a few seconds after the user lets go
    if (this.hasAttribute('auto-rotate') && !this._selected) c.autoRotate = !this._userActive && (!this._idleAt || now - this._idleAt > 3500);
    c.update();
    if (this._hd) {                                         // fine depth steps: thin foils on a 20-metre spacecraft must not flicker
      const cam = this._camera, b = this._explodedBox || this._homeBox;
      if (b) { const n = Math.max(this._radius * .0012, (cam.position.distanceTo(b.getCenter(tmp)) - b.getSize(tmp).length() / 2) * .9); if (Math.abs(n / cam.near - 1) > .05) { cam.near = n; cam.updateProjectionMatrix(); } }
    }
    this._render();
  }

  _render() { if (this._model) this._renderer.render(this._scene, this._camera); else this._renderer.clear(); }

  /* ---------- loading ---------- */
  _load() {
    const url = this.src;
    if (!url || !this._renderer) return;
    const seq = ++this._seq;
    this._loaded = false;
    this._ui.load.classList.remove('err');
    this._ui.load.hidden = false;
    this._ui.msg.textContent = UI.loading;
    this._ui.bar.style.width = '0%';
    this._ui.arb.hidden = true;
    this._emit('progress', {totalProgress: 0});
    const name = this.getAttribute('data-model-name'), detailsP = fetchDetails(name);
    const show = (gltf, hd) => detailsP.then(cfg => { if (seq === this._seq) this._onModel(gltf, cfg, hd); });
    const progress = p => {
      if (seq !== this._seq) return;
      if (p) this._ui.bar.style.width = (p * 100).toFixed(0) + '%';
      this._emit('progress', {totalProgress: Math.min(.99, p)});
    };
    const simple = () => { this._abort = null; loader().load(url, gltf => { if (seq === this._seq) show(gltf); },
      e => progress(e.total ? e.loaded / e.total : 0), err => { if (seq === this._seq) this._fail(err); }); };
    this._abort?.abort(); this._abort = null;
    if (this._noHd === url) return simple();
    hdVersion(name, url).then(async hd => {
      if (seq !== this._seq) return;
      if (!hd) return simple();
      const ctl = this._abort = new AbortController();
      let guard;
      try {
        const data = await fetchFast(hd.url, {size: hd.size, signal: ctl.signal, onProgress: progress});
        if (seq !== this._seq) return;
        guard = hdGuard();
        const gltf = await loader().parseAsync(data, '');
        if (seq !== this._seq) { guard(); return; }
        await show(gltf, hd);
        this._watchHd(guard, url);
      } catch (e) {
        guard?.();
        if (seq !== this._seq) return;
        console.info('[alba-viewer] simple version:', e.message || e);
        progress(0); this._ui.bar.style.width = '0%';
        simple();
      }
    });
  }

  /* the heavy version must stay smooth; otherwise the usual model takes its place without a word */
  _watchHd(guard, url) {
    const back = () => { hdFailed(); this._noHd = url; if (this._hd && this.src === url) this._load(); };
    this._onLost = () => { if (this._hd) { guard(); back(); } };
    let n = 0, slow = 0, last = 0;
    const seq = this._seq, t0 = performance.now();
    const look = now => {
      if (seq !== this._seq || !this.isConnected) return guard();
      if (last && !document.hidden && this._raf) { n++; if (now - last > 70) slow++; }
      last = now;
      if (n < 60 && now - t0 < 12000) return requestAnimationFrame(look);
      guard();
      if (!forced && n > 12 && slow / n > .5) back();
    };
    setTimeout(() => requestAnimationFrame(look), 900);           // the first frames upload textures
  }

  _fail(err) {
    console.warn('[alba-viewer]', this.src, err);
    this._ui.load.hidden = false;
    this._ui.load.classList.add('err');
    this._ui.msg.textContent = UI.err;
    if (!this._ui.load.querySelector('button')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pill ghost'; b.textContent = UI.retry;
      b.addEventListener('click', () => { b.remove(); this._load(); });
      this._ui.load.appendChild(b);
    }
    this._emit('error', {type: 'loadfailure', sourceError: err});
  }

  _onModel(gltf, cfg, hd) {
    this._hd = hd || null; this._lights(!!hd);
    if (hd && hd.cfg && cfg) cfg = mergeCfg(cfg, hd.cfg);
    if (this._model) { this._scene.remove(this._model); this._disposeTree(this._model); }
    this._select(null);
    const root = this._model = gltf.scene;
    root.traverse(o => {
      if (o.isMesh) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const an = Math.min(hd ? 16 : 8, this._renderer.capabilities.getMaxAnisotropy());
        mats.forEach(m => { if (m) for (const k of ['map', ...(hd ? ['normalMap', 'roughnessMap', 'metalnessMap'] : [])]) if (m[k]) m[k].anisotropy = an; });
        if (!Array.isArray(o.material) && isRim(o.material)) { o.material = rimMaterial(o.material); o.renderOrder = 2; o.onBeforeRender = (r, sc, cam, geo, m) => { if (m.uniforms.o.value !== m.opacity) { m.uniforms.o.value = m.opacity; m.uniformsNeedUpdate = true; } }; }
        if (hd) { o.castShadow = !mats.some(m => m && (m.transparent || m.transmission)); o.receiveShadow = true; }
      }
    });
    this._scene.add(root);
    root.updateMatrixWorld(true);
    this._setupParts(cfg);
    this._frame(false); this._aimKey();
    this._loaded = true;
    this._ui.load.hidden = true;
    this._ui.poster.style.opacity = '0';
    if (!/zaglushka/i.test(this.src)) loadArLaunch();   // know in advance what this phone can do
    this._ui.arb.hidden = /zaglushka/i.test(this.src);   // no AR for the locked placeholder
    this._dirty = true; this._resume();
    this._emit('progress', {totalProgress: 1});
    this._emit('load', {url: this.src});
    this._emit('poster-dismissed');
    if (!AlbaViewer._hinted) { AlbaViewer._hinted = true; this._showHint(); }
  }

  _disposeTree(o) {
    o.traverse(n => {
      if (n.geometry) n.geometry.dispose();
      const mats = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
      mats.forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    });
  }

  _emit(type, detail) { this.dispatchEvent(new CustomEvent(type, {detail, bubbles: type === 'error'})); }

  _showHint() {
    const h = this._ui.hint; h.textContent = isTouch ? UI.hintTouch : UI.hintMouse; h.classList.add('on');
    clearTimeout(this._hintT); this._hintT = setTimeout(() => this._hideHint(), 5000);
  }
  _hideHint() { this._ui.hint.classList.remove('on'); }

  /* ---------- camera framing ---------- */
  _bounds() { return new THREE.Box3().setFromObject(this._model); }

  _frame(animate, useBox) {
    if (!this._model) return;
    const box = useBox || this._homeBox || (this._homeBox = this._bounds());
    const center = box.getCenter(new THREE.Vector3());
    const r = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 1e-3);
    this._radius = r; this._center = center;
    const cam = this._camera, c = this._controls;
    // camera-orbit="theta phi radius" (model-viewer syntax); default 0deg 75deg 105%
    const orbit = (this.getAttribute('camera-orbit') || this._cfgOrbit || '').trim().split(/\s+/);
    const ang = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : (/rad/.test(v) ? n : n * Math.PI / 180); };
    const theta = ang(orbit[0], 0), phi = ang(orbit[1], 75 * Math.PI / 180);
    const fov = cam.fov * Math.PI / 180;
    const fit = r / Math.sin(Math.min(fov, fov * cam.aspect) / 2);
    let dist = fit * .95;
    if (orbit[2] && /%$/.test(orbit[2])) dist = fit * parseFloat(orbit[2]) / 100;
    else if (orbit[2] && !isNaN(parseFloat(orbit[2]))) dist = parseFloat(orbit[2]);
    if (this._parts.length) dist *= 1.08; // leave room for the parts bar
    let dir = new THREE.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
    if (useBox) dir = cam.position.clone().sub(c.target).normalize();   // keep the current viewing angle
    const pos = dir.multiplyScalar(dist).add(center);
    cam.near = Math.max(r / 1000, 1e-4); cam.far = r * 200; cam.updateProjectionMatrix();
    c.minDistance = r * .008; c.maxDistance = r * 10; this._pivot = r * .07;
    if (useBox) { this._center = this._homeCenter || center; this._radius = Math.max(this._homeRadius || r, r); }
    else { this._homeCenter = center; this._homeRadius = r; }
    if (animate) this._camAnim = {t0: performance.now(), ms: 700, fromT: c.target.clone(), toT: center, fromP: cam.position.clone(), toP: pos};
    else { c.target.copy(center); cam.position.copy(pos); c.update(); }
  }

  /* zooming in does not stop at the orbit point: the camera goes on through the hull and between the parts */
  _flyThrough() {
    if (this._camAnim || !this._pivot) return;
    const c = this._controls, d = c.target.distanceTo(this._camera.position);
    if (d < this._pivot && d < (this._lastDist || 0) - 1e-9) {
      const v = this._camera.getWorldDirection(new THREE.Vector3());
      c.target.addScaledVector(v, this._pivot - d); this._lastDist = this._pivot; return;
    }
    this._lastDist = d;
  }

  _clampTarget() {
    // panning is free, but the model can never be pushed completely off screen
    if (!this._center || this._camAnim) return;
    const t = this._controls.target, lim = this._radius * 1.6;
    const d = t.clone().sub(this._center);
    if (d.length() > lim) {
      d.setLength(lim);
      const shift = this._center.clone().add(d).sub(t);
      t.add(shift); this._camera.position.add(shift);
    }
  }

  _toggleFs() {
    if (this._fsHost) return this._exitFs();
    // render into a body-level overlay (ancestor transforms / filters would trap position:fixed)
    const host = this._fsHost = document.createElement('div');
    host.className = 'alba-viewer-fs';
    host.setAttribute('role', 'dialog');
    host.style.cssText = 'position:fixed;inset:0;z-index:2147482500;background:radial-gradient(ellipse at 50% 40%,#0d1b33 0%,#02050c 75%);width:100vw;height:100vh;height:100dvh;';
    const sr = host.attachShadow({mode: 'open'});
    const style = this._style.cloneNode(true);
    const wrap = document.createElement('div'); wrap.className = 'fs-host'; wrap.style.cssText = 'position:absolute;inset:0';
    sr.append(style, wrap);
    wrap.appendChild(this._st);
    document.body.appendChild(host);
    this._prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const fsb = this._st.querySelector('.fsb');
    fsb.innerHTML = ICON.close; fsb.setAttribute('aria-label', UI.exitFs); fsb.title = UI.exitFs;
    this._onKey = e => { if (e.key === 'Escape') this._exitFs(); };
    document.addEventListener('keydown', this._onKey);
    if (isTouch && host.requestFullscreen) host.requestFullscreen({navigationUI: 'hide'}).catch(() => {});
    this._onFsChange = () => { if (!document.fullscreenElement && this._fsHost && this._wentNative) this._exitFs(); this._wentNative = !!document.fullscreenElement; };
    document.addEventListener('fullscreenchange', this._onFsChange);
    this._fsRo = new ResizeObserver(() => this._resize()); this._fsRo.observe(host);
    this._resize();
  }

  _exitFs() {
    const host = this._fsHost; if (!host) return;
    this._fsHost = null;
    this._root.appendChild(this._st);
    host.remove();
    this._fsRo?.disconnect();
    document.removeEventListener('keydown', this._onKey);
    document.removeEventListener('fullscreenchange', this._onFsChange);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this._wentNative = false;
    document.documentElement.style.overflow = this._prevOverflow || '';
    const fsb = this._st.querySelector('.fsb');
    fsb.innerHTML = ICON.fs; fsb.setAttribute('aria-label', UI.fs); fsb.title = UI.fs;
    this._resize();
  }

  /* ---------- AR camera ---------- */
  async _openAr() {
    if (!this._model) return;
    if (this._fsHost) this._exitFs();
    const name = this.getAttribute('data-model-name') || '';
    const h1 = document.querySelector('h1')?.textContent?.trim();
    const getObject = () => {                              // a clean copy in its assembled state
    const saved = this._explode; this._setExplode(0);
    const obj = this._model.clone(true);
    this._setExplode(saved);
    obj.traverse(o => {
      if (o.isMesh && o.material) {
        const restore = m => (m.userData && m.userData.base) ? Object.assign(m.clone(), {transparent: m.userData.base.t, opacity: m.userData.base.o, depthWrite: m.userData.base.dw}) : m;
        o.material = Array.isArray(o.material) ? o.material.map(restore) : restore(o.material);
      }
    });
    return obj;
    };
    const placement = this.getAttribute('data-ar-placement') || (/neil|astronaut|albamen/i.test(name + this.src) ? 'stand' : 'float');
    const {launchAR} = await loadArLaunch();
    await launchAR({src: this.src, name, title: (h1 && h1.length < 40 ? h1 : name.replace(/[-_]/g, ' ')), placement, getObject});
  }

  /* ---------- parts mode (open by default when details exist) ---------- */
  _setupParts(cfg) {
    this._parts = []; this._meshes = []; this._partOf = new WeakMap(); this._homeBox = null; this._explodedBox = null; this._explode = 0;
    const st = this._st, chips = this._ui.chips;
    chips.textContent = '';
    st.classList.remove('has-parts');
    this._cfgOrbit = (cfg && cfg.orbit) || '';   // default viewing angle from the details file
    if (!cfg) return;
    const root = this._model;
    cfg.parts.forEach(p => {
      // one card can drive several nodes, each with its own direction: "nodes": {"NodeName": [x, y, z], ...}
      const items = Object.entries(p.nodes || {[p.id]: p.explode || [0, 0, 0]}).map(([id, ex]) => {
        const node = root.getObjectByName(id) || root.getObjectByName(String(id).replace(/[^\w-]/g, '_'));
        if (!node) return null;
        const inv = new THREE.Matrix4().copy(node.parent.matrixWorld).invert();
        const o = new THREE.Vector3().applyMatrix4(inv), d = new THREE.Vector3().fromArray(ex).applyMatrix4(inv).sub(o);
        return {node, p0: node.position.clone(), d};
      }).filter(Boolean);
      if (!items.length) return;
      const part = {cfg: p, items, meshes: []};
      items.forEach(i => i.node.traverse(m => {
        if (!m.isMesh) return;
        m.material = Array.isArray(m.material) ? m.material.map(x => x.clone()) : m.material.clone();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach(mat => {
          mat.userData.base = {e: mat.emissive ? mat.emissive.clone() : null, t: mat.transparent, o: mat.opacity, dw: mat.depthWrite};
        });
        this._partOf.set(m, part); part.meshes.push(m); this._meshes.push(m);
      }));
      this._parts.push(part);
    });
    if (!this._parts.length) return;
    st.classList.add('has-parts');
    const all = document.createElement('button'); all.type = 'button'; all.className = 'chip on'; all.textContent = UI.all;
    all.addEventListener('click', () => this._select(null, true)); chips.appendChild(all);
    this._parts.forEach(p => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = tr(p.cfg.name);
      b.addEventListener('click', () => this._select(p)); p.chip = b; chips.appendChild(b);
    });
    // home framing must contain the fully exploded model too
    const place = k => this._parts.forEach(p => p.items.forEach(i => i.node.position.copy(i.p0).addScaledVector(i.d, k)));
    place(1);
    root.updateMatrixWorld(true);
    const exploded = new THREE.Box3().setFromObject(root);
    place(0);
    root.updateMatrixWorld(true);
    const assembled = new THREE.Box3().setFromObject(root);
    this._homeBox = assembled;
    this._explodedBox = assembled.clone().union(exploded);
    this._setExplode(0);
    this._slug = this.getAttribute('data-model-name');
  }

  _setExplode(k) {
    this._explode = k;
    if (this._hd && this._loaded) this._aimKey();
    this._parts.forEach(p => p.items.forEach(i => i.node.position.copy(i.p0).addScaledVector(i.d, k)));
    if (this._ui) {
      this._ui.rng.value = Math.round(k * 1000);
      this._ui.ex.textContent = k > .5 ? UI.close : UI.open;
    }
  }
  _animExplode(to, ms = 1400) {
    this._explodeAnim = {from: this._explode, to, t0: performance.now(), ms};
    // zoom out so the taken-apart model fits, and back in when it is assembled again
    if (!this._selected && this._explodedBox) this._frame(true, to > .5 ? this._explodedBox : this._homeBox);
  }

  _pick(e) {
    if (!this._down || !this._parts.length || Math.hypot(e.clientX - this._down[0], e.clientY - this._down[1]) > 6) return;
    const r = this._renderer.domElement.getBoundingClientRect();
    const ptr = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ptr, this._camera);
    const first = h => Array.isArray(h.object.material) ? h.object.material[0] : h.object.material, air = h => { const u = first(h).userData; return u.rim || u.air; };   // clouds and air do not cover what lies under them
    const all = ray.intersectObjects(this._meshes, false).filter(h => { const m = first(h); return !m.transparent || m.opacity > .5; }), hits = all.filter(h => !air(h));
    if (hits.length || all.length) this._select(this._partOf.get((hits[0] || all[0]).object));
    else if (this._selected) this._select(null);
  }

  _select(p, reframe) {
    this._selected = p || null;
    if (!this._parts.length) return;
    this._ui.chips.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('on', p ? c === p.chip : i === 0));
    this._meshes.forEach(m => {
      const mine = !p || this._partOf.get(m) === p;
      if (this._hd) m.castShadow = mine && !(Array.isArray(m.material) ? m.material[0] : m.material).userData.base.t;
      (Array.isArray(m.material) ? m.material : [m.material]).forEach(mat => {
        const b = mat.userData.base;
        mat.transparent = mine ? b.t : true;
        mat.opacity = mine ? b.o : Math.min(.12, b.o);
        mat.depthWrite = mine ? b.dw : false;
        if (mat.emissive) mat.emissive.copy(p && mine && !this._hd && !(b.e && b.e.getHex()) ? new THREE.Color(0x0a1a2e) : (b.e || new THREE.Color(0)));   // glowing parts keep their own glow
        mat.needsUpdate = true;
      });
    });
    if (this._hd) this._renderer.shadowMap.needsUpdate = true;
    const card = this._ui.card;
    if (p) {
      card.querySelector('h3').textContent = tr(p.cfg.name);
      card.querySelector('p').textContent = tr(p.cfg.desc);
      card.classList.remove('more'); card.classList.add('on');
      this._playVoice(p);
      this._controls.autoRotate = false;
      if (this._explode < .6) { this._animExplode(1, 900); setTimeout(() => this._focus(p), 500); } else this._focus(p);
    } else {
      card.classList.remove('on');
      if (this._voice) this._voice.hide();
      if (reframe) this._frame(true, this._explode > .5 ? this._explodedBox : null);
    }
  }

  _focus(p) {
    if (this._selected !== p) return;
    // aim at the place where the part will stop, even while it is still flying out
    const k = this._explodeAnim ? this._explodeAnim.to : this._explode, b = new THREE.Box3();
    p.items.forEach(i => {
      const at = i.node.position.clone();
      i.node.position.copy(i.p0).addScaledVector(i.d, k); i.node.updateWorldMatrix(true, true);
      b.expandByObject(i.node);
      i.node.position.copy(at); i.node.updateWorldMatrix(true, true);
    });
    const c = b.getCenter(new THREE.Vector3()), r = Math.max(b.getSize(new THREE.Vector3()).length() / 2, this._radius * .04);
    const dir = this._camera.position.clone().sub(this._controls.target).normalize();
    const f = (this._fsHost || this).clientWidth < (this._fsHost || this).clientHeight ? 3.6 : 2.6;
    this._pivot = Math.min(this._radius * .07, r * .5);
    this._camAnim = {t0: performance.now(), ms: 900, fromT: this._controls.target.clone(), toT: c,
      fromP: this._camera.position.clone(), toP: c.clone().addScaledVector(dir, r * f / Math.tan(this._camera.fov * Math.PI / 360) * .6)};
  }

  _playVoice(p) {
    const audioName = id => String(id).toLowerCase().replace(/\+/g, 'plus').replace(/_-/g, '_minus').replace(/_/g, '-');
    const url = '/assets/audio/pro/details/' + this._slug + '/' + LANG + '/' + (p.cfg.audio || audioName(p.cfg.id)) + '.mp3';
    const go = () => {
      if (!window.AlbaMiniPlayer) return;
      if (!this._voice) this._voice = window.AlbaMiniPlayer.create(this._ui.card);
      this._voice.load(url, false);
    };
    if (window.AlbaMiniPlayer) go();
    else loadClassic('/assets/js/alba-mini-player.js?v=20261218').then(go).catch(() => {});
  }
}

if (!customElements.get('model-viewer')) {
  customElements.define('model-viewer', AlbaViewer);
  window.__albaViewer = VERSION;
}
export {AlbaViewer};
