/* AlbaSpace AR Menu — Dish Explorer.
 *
 * Same engine family as the ISS Orbital Explorer (iss-orbital-explorer.js):
 * Three.js r128 scene, smooth orbit controller, zoom slider, projected pins and
 * a bottom sheet. Google model-viewer is loaded only when the guest asks for AR.
 *
 * New: “ingredients” mode. The dish turns into a holographic shell and its
 * ingredients rise out of it layer by layer. Dishes whose GLB already contains
 * separate meshes (e.g. the döner kebab) are pulled apart for real; other
 * dishes get procedural ingredient layers from restaurant-explorer-data.js.
 */
(() => {
'use strict';

const DATA = window.ALBA_RESTAURANT_DATA;
const root = document.getElementById('dish-explorer');
if (!root || root.dataset.initialized === 'true') return;
root.dataset.initialized = 'true';

/* ------------------------------------------------------------------ config */
const html = document.documentElement;
const LANG = (() => {
  const l = (html.lang || 'tr').slice(0, 2).toLowerCase();
  return ['tr', 'ru', 'en'].includes(l) ? l : 'tr';
})();
const AUTH_MODE = html.dataset.authMode || 'required';
const MAIN_API = 'https://api.albaspace.com.tr';
const AUTH_TOKEN_KEY = 'albaspace_access_token';
const AUTH_FRAGMENT_KEYS = ['access_token', AUTH_TOKEN_KEY];
const AUTH_RETURN_KEY = 'albaspace_auth_return_to';
const MODEL_VIEWER_SRC = '/assets/js/model-viewer.min.js';
const DRACO_PATH = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE_POINTER = window.matchMedia('(pointer: coarse)').matches;
const DEG = Math.PI / 180;
const VIEW_THETA = 25 * DEG;
const VIEW_PHI = 64 * DEG;

const TEXTS = {
  tr: {
    menu: 'Menü', close: 'Kapat', ingredients: 'İçindekiler', placeOnTable: 'Masaya yerleştir',
    backToDish: 'Yemeğe dön', layers: 'Katmanlar', compact: 'Birleşik', exploded: 'Ayrık',
    portion: 'Porsiyon', allergens: 'Alerjenler', noAllergens: 'Bilinen alerjen yok',
    disclaimer: 'Değerler bir porsiyon için yaklaşıktır. Alerjiniz varsa lütfen personele danışın.',
    tapIngredient: 'Ayrıntı için bir malzemeye dokunun',
    ingredientsHint: 'Malzemeye dokunun · kaydırıcıyla katmanları ayırın',
    loading: 'Yemek yükleniyor…', loadingDetail: '3D model hazırlanıyor',
    loadError: 'Yemek yüklenemedi', loadErrorDetail: 'Bağlantıyı kontrol edip tekrar deneyin.', retry: 'Tekrar dene',
    ready: 'Yemek hazır', readyDetail: 'Döndürün, yakınlaştırın veya içine bakın',
    reset: 'Kamerayı sıfırla', autoRotate: 'Otomatik döndürme', pins: 'Etiketler',
    fullscreen: 'Tam ekran', exitFullscreen: 'Tam ekrandan çık', zoom: 'ZOOM',
    prevDish: 'Önceki yemek', nextDish: 'Sonraki yemek', prevIng: 'Önceki malzeme', nextIng: 'Sonraki malzeme',
    arKicker: 'AR · KAMERA', arPreparing: 'AR görünümü hazırlanıyor…',
    arReady: 'Hazır. Kamerayı açın ve telefonu masaya doğrultun.', arLaunch: 'Kamerayı aç',
    arUnsupported: 'Bu cihaz veya tarayıcı AR desteklemiyor. Sayfayı ARCore destekli bir Android telefonda ya da iPhone’da açın.',
    arFailed: 'AR başlatılamadı. Kamera iznini kontrol edip tekrar deneyin.',
    arNote: 'Android’de Google AR, iPhone’da Apple Quick Look açılır.',
    arScan: 'Telefonu masanın üzerinde yavaşça gezdirin', arScanDetail: 'Yüzey bulununca yemek masaya yerleşir.',
    arExit: 'AR görünümünden çık', engineError: '3D görüntüleyici başlatılamadı', engineErrorDetail: 'Sayfayı yenileyip tekrar deneyin.',
    authChecking: 'Giriş kontrol ediliyor', authWait: 'Lütfen bekleyin.', authRequired: 'Giriş yapmanız gerekiyor',
    authText: 'AR Menü yalnızca Alba Space hesabına giriş yapan kullanıcılar tarafından kullanılabilir.',
    login: 'Giriş yap veya hesap oluştur', kcal: 'kcal', g: 'g', ml: 'ml', energy: 'Enerji',
    hd: 'HD 4K dokular', hdLoading: '4K dokular yükleniyor…', hdReady: 'HD görünüm açık (4K dokular)', hdOff: 'Standart kalite (2K dokular)',
    hdUnavailable: 'Bu yemek için ayrı bir 4K model yok', ingredientsLoading: 'Malzemeler hazırlanıyor…',
    itemsCount: (n) => `${n} malzeme`, menuHint: 'Bir yemek seçin — 3D inceleyin, içine bakın, masanıza koyun.'
  },
  ru: {
    menu: 'Меню', close: 'Закрыть', ingredients: 'Состав', placeOnTable: 'На стол (AR)',
    backToDish: 'К блюду', layers: 'Слои', compact: 'Вместе', exploded: 'Раздельно',
    portion: 'Порция', allergens: 'Аллергены', noAllergens: 'Известных аллергенов нет',
    disclaimer: 'Значения приблизительные, на одну порцию. При аллергии уточните у персонала.',
    tapIngredient: 'Нажмите на ингредиент, чтобы узнать подробности',
    ingredientsHint: 'Нажмите на ингредиент · слайдером разведите слои',
    loading: 'Загрузка блюда…', loadingDetail: 'Подготавливаем 3D-модель',
    loadError: 'Не удалось загрузить блюдо', loadErrorDetail: 'Проверьте подключение и попробуйте снова.', retry: 'Повторить',
    ready: 'Блюдо готово', readyDetail: 'Вращайте, приближайте или загляните внутрь',
    reset: 'Сбросить камеру', autoRotate: 'Автовращение', pins: 'Метки',
    fullscreen: 'Во весь экран', exitFullscreen: 'Выйти из полноэкранного режима', zoom: 'ZOOM',
    prevDish: 'Предыдущее блюдо', nextDish: 'Следующее блюдо', prevIng: 'Предыдущий ингредиент', nextIng: 'Следующий ингредиент',
    arKicker: 'AR · КАМЕРА', arPreparing: 'Готовим AR-просмотр…',
    arReady: 'Готово. Откройте камеру и наведите телефон на стол.', arLaunch: 'Открыть камеру',
    arUnsupported: 'Это устройство или браузер не поддерживает AR. Откройте страницу на Android-телефоне с ARCore или на iPhone.',
    arFailed: 'Не удалось запустить AR. Проверьте доступ к камере и попробуйте снова.',
    arNote: 'На Android откроется Google AR, на iPhone — Apple Quick Look.',
    arScan: 'Медленно ведите телефоном над столом', arScanDetail: 'Когда поверхность найдётся, блюдо встанет на стол.',
    arExit: 'Выйти из AR', engineError: 'Не удалось запустить 3D-просмотрщик', engineErrorDetail: 'Обновите страницу и попробуйте снова.',
    authChecking: 'Проверяем вход', authWait: 'Пожалуйста, подождите.', authRequired: 'Нужно войти в аккаунт',
    authText: 'AR-меню доступно только пользователям, вошедшим в аккаунт Alba Space.',
    login: 'Войти или создать аккаунт', kcal: 'ккал', g: 'г', ml: 'мл', energy: 'Энергия',
    hd: 'HD: текстуры 4K', hdLoading: 'Загружаем 4K-текстуры…', hdReady: 'HD-режим включён (текстуры 4K)', hdOff: 'Стандартное качество (текстуры 2K)',
    hdUnavailable: 'Для этого блюда нет отдельной 4K-модели', ingredientsLoading: 'Готовим ингредиенты…',
    itemsCount: (n) => `${n} ${plural(n, 'ингредиент', 'ингредиента', 'ингредиентов')}`,
    menuHint: 'Выберите блюдо — рассмотрите в 3D, загляните внутрь, поставьте на стол.'
  },
  en: {
    menu: 'Menu', close: 'Close', ingredients: 'Ingredients', placeOnTable: 'Place on table',
    backToDish: 'Back to dish', layers: 'Layers', compact: 'Together', exploded: 'Apart',
    portion: 'Portion', allergens: 'Allergens', noAllergens: 'No known allergens',
    disclaimer: 'Values are approximate, per portion. If you have an allergy, please ask our staff.',
    tapIngredient: 'Tap an ingredient for details',
    ingredientsHint: 'Tap an ingredient · use the slider to pull layers apart',
    loading: 'Loading dish…', loadingDetail: 'Preparing the 3D model',
    loadError: 'Could not load the dish', loadErrorDetail: 'Check your connection and try again.', retry: 'Try again',
    ready: 'Dish ready', readyDetail: 'Rotate, zoom or look inside',
    reset: 'Reset camera', autoRotate: 'Auto-rotate', pins: 'Labels',
    fullscreen: 'Full screen', exitFullscreen: 'Exit full screen', zoom: 'ZOOM',
    prevDish: 'Previous dish', nextDish: 'Next dish', prevIng: 'Previous ingredient', nextIng: 'Next ingredient',
    arKicker: 'AR · CAMERA', arPreparing: 'Preparing AR view…',
    arReady: 'Ready. Open the camera and point your phone at the table.', arLaunch: 'Open camera',
    arUnsupported: 'This device or browser does not support AR. Open the page on an ARCore Android phone or an iPhone.',
    arFailed: 'AR could not start. Check camera permission and try again.',
    arNote: 'Android opens Google AR, iPhone opens Apple Quick Look.',
    arScan: 'Move your phone slowly over the table', arScanDetail: 'The dish lands as soon as a surface is found.',
    arExit: 'Exit AR', engineError: 'The 3D viewer could not start', engineErrorDetail: 'Reload the page and try again.',
    authChecking: 'Checking sign-in', authWait: 'Please wait.', authRequired: 'Please sign in',
    authText: 'The AR Menu is available to signed-in Alba Space users only.',
    login: 'Sign in or create an account', kcal: 'kcal', g: 'g', ml: 'ml', energy: 'Energy',
    hd: 'HD 4K textures', hdLoading: 'Loading 4K textures…', hdReady: 'HD view on (4K textures)', hdOff: 'Standard quality (2K textures)',
    hdUnavailable: 'No separate 4K model for this dish', ingredientsLoading: 'Preparing ingredients…',
    itemsCount: (n) => `${n} ingredient${n === 1 ? '' : 's'}`, menuHint: 'Pick a dish — inspect it in 3D, look inside, put it on your table.'
  }
};
const T = TEXTS[LANG];

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

/* --------------------------------------------- auth compatibility (kept) */
// Carried over unchanged in behaviour from restaurant-model-viewer.js:
// quick Uzaydaş accounts intentionally have no e-mail, while the restaurant
// gate uses `user.email` as its logged-in flag. Only /me responses are touched.
(() => {
  if (window.__albaRestaurantFetchPatched) return;
  window.__albaRestaurantFetchPatched = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async function restaurantAuthCompatibleFetch(input, init) {
    const response = await nativeFetch(input, init);
    let requestUrl = '';
    try { requestUrl = typeof input === 'string' ? input : (input && input.url) || String(input || ''); } catch (_) {}
    if (!response.ok || requestUrl !== `${MAIN_API}/me`) return response;
    try {
      const user = await response.clone().json();
      if (user && !user.email && (user.id || user.name || user.google_id)) {
        const compatibilityIdentity = user.quick_username || user.name || `user-${user.id || 'quick'}`;
        return new Response(JSON.stringify({ ...user, email: compatibilityIdentity }), {
          status: response.status, statusText: response.statusText, headers: response.headers
        });
      }
    } catch (_) {}
    return response;
  };
})();

/* ----------------------------------------------------------------- helpers */
const $ = (id) => document.getElementById(id);
const loc = (value) => (value && (value[LANG] || value.tr || value.en)) || '';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const amountText = (ing) => `${ing.amount} ${ing.unit === 'ml' ? T.ml : T.g}`;
const allergenName = (key) => loc(DATA && DATA.allergens && DATA.allergens[key]) || key;

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seedText) {
  let a = hashString(seedText) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------------------------------------- catalogue */
const CATEGORIES = (DATA && Array.isArray(DATA.categories)) ? DATA.categories.filter((c) => c.items && c.items.length) : [];
function itemTotals(item) {
  const list = item.ingredients || [];
  const kcal = list.reduce((sum, ing) => sum + (Number(ing.kcal) || 0), 0);
  const weight = list.reduce((sum, ing) => sum + (Number(ing.amount) || 0), 0);
  const allergens = [];
  list.forEach((ing) => (ing.allergens || []).forEach((a) => { if (!allergens.includes(a)) allergens.push(a); }));
  return { kcal: Math.round(kcal), weight: Math.round(weight), allergens };
}
function findDish(id) {
  for (let c = 0; c < CATEGORIES.length; c++) {
    const i = CATEGORIES[c].items.findIndex((item) => item.id === id);
    if (i >= 0) return { c, i };
  }
  return null;
}
function modelUrl(item) {
  return `${DATA.modelBase}${item.model}?v=${encodeURIComponent(DATA.assetVersion || '1')}`;
}
function hdUrl(item) {
  return item.hd ? `${DATA.hdBase || DATA.modelBase}${item.hd}?v=${encodeURIComponent(DATA.assetVersion || '1')}` : '';
}
function assetUrl(path) {
  return path.startsWith('/') ? path : `${DATA.modelBase}${path}`;
}
function posterUrl(item) {
  return item.poster ? `${DATA.posterBase}${item.poster}?v=${encodeURIComponent(DATA.assetVersion || '1')}` : '';
}

/* --------------------------------------------------------------------- dom */
const el = {
  viewport: $('dx-canvas'), pins: $('dx-pins'), toast: $('dx-toast'),
  menuBtn: $('dx-menu-btn'), fullscreenBtn: $('dx-fullscreen'),
  resetBtn: $('dx-reset'), rotateBtn: $('dx-rotate'), pinsBtn: $('dx-pins-btn'), hdBtn: $('dx-hd'), zoom: $('dx-zoom'),
  poster: $('dx-poster'), posterImg: $('dx-poster-img'),
  status: $('dx-status'), statusTitle: $('dx-status-title'), statusDetail: $('dx-status-detail'),
  progress: $('dx-progress'), retry: $('dx-retry'),
  sheet: $('dx-sheet'), kicker: $('dx-kicker'), count: $('dx-count'), name: $('dx-name'), price: $('dx-price'),
  desc: $('dx-desc'), facts: $('dx-facts'), prev: $('dx-prev'), next: $('dx-next'),
  ingBtn: $('dx-ingredients-btn'), ingCount: $('dx-ingredients-count'), arBtn: $('dx-ar-btn'),
  ingPanel: $('dx-ing-panel'), ingBack: $('dx-ing-back'), ingTitle: $('dx-ing-title'), explode: $('dx-explode'),
  ingStrip: $('dx-ing-strip'), ingDetail: $('dx-ing-detail'),
  menu: $('dx-menu'), menuClose: $('dx-menu-close'), menuCats: $('dx-menu-cats'), menuItems: $('dx-menu-items'),
  ar: $('dx-ar'), arTitle: $('dx-ar-title'), arClose: $('dx-ar-close'), arMount: $('dx-ar-mount'),
  arLaunch: $('dx-ar-launch'), arStatus: $('dx-ar-status'), arNote: $('dx-ar-note'),
  gate: $('auth-gate'), gateChecking: $('auth-checking'), gateRequired: $('auth-required'), loginLink: $('login-link')
};

/* ------------------------------------------------------------------- state */
const state = {
  cat: 0, idx: 0, seq: 0, loading: false,
  mode: 'view',            // 'view' | 'ingredients'
  explode: 0, explodeTarget: 0,
  reveal: 0, revealTarget: 0, revealFrom: 0, revealStart: 0, revealDur: 1,
  scanFrom: 0, scanTo: 0, scanStart: -1, scanDuration: 1050,
  selected: null, hovered: null,
  showPins: true, autoRotate: !REDUCED_MOTION,
  lastInteraction: 0, menuOpen: false, arOpen: false,
  viewOffset: { x: 0, y: 0 }, viewOffsetTarget: { x: 0, y: 0 },
  pendingIngredients: false, started: false, menuCat: 0,
  hd: false, hdSeq: 0, pendingHd: null, buildingLayers: false
};

let renderer = null, scene = null, camera = null, controls = null, stage = null;
let ingredientRoot = null, shadowMesh = null, pedestal = null, scanRing = null, ghostMaterial = null;
let dish = null, flyAnim = null, toastTimer = null, statusTimer = null, dracoLoader = null;
let dirty = true, lastFrame = 0, arViewer = null, mvScriptPromise = null;
let clipOriginal = null, clipGhost = null, raycaster = null, pointerNdc = null, tmpV = null;

function invalidate() { dirty = true; }
// Time-based (not frame-based) so slow devices finish the animation on time.
function setReveal(target, immediate) {
  state.revealFrom = immediate ? target : state.reveal;
  state.revealTarget = target;
  state.revealStart = performance.now();
  state.revealDur = REDUCED_MOTION || immediate ? 1 : (target > state.reveal ? 1100 : 450);
  if (immediate) state.reveal = target;
  invalidate();
}
function markInteraction() { state.lastInteraction = performance.now(); }

/* ---------------------------------------------------------------- UI text */
function applyStaticText() {
  document.querySelectorAll('[data-t]').forEach((node) => {
    const value = T[node.dataset.t];
    if (typeof value === 'string') node.textContent = value;
  });
  document.querySelectorAll('[data-t-aria]').forEach((node) => {
    const value = T[node.dataset.tAria];
    if (typeof value === 'string') { node.setAttribute('aria-label', value); node.title = value; }
  });
}

function showToast(message, ms = 3200) {
  if (!el.toast || !message) return;
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

function setStatus(title, detail, mode = 'loading', visible = true) {
  clearTimeout(statusTimer);
  el.statusTitle.textContent = title;
  el.statusDetail.textContent = detail || '';
  el.status.dataset.mode = mode;
  el.status.hidden = !visible;
  el.retry.hidden = mode !== 'error';
}
function hideStatusSoon(ms = 1400) {
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { if (!state.loading) el.status.hidden = true; }, ms);
}
function setProgress(pct) { el.progress.style.width = `${clamp(pct, 0, 100)}%`; }

function showPoster(item) {
  const src = posterUrl(item);
  el.poster.classList.remove('is-hiding', 'is-error');
  if (src) { el.posterImg.src = src; el.posterImg.alt = loc(item.alt); }
  el.poster.hidden = !src;
}
function hidePoster() {
  el.poster.classList.add('is-hiding');
  setTimeout(() => { if (!state.loading) { el.poster.hidden = true; el.poster.classList.remove('is-hiding'); } }, 320);
}

/* ------------------------------------------------------------ orbit control */
class SmoothOrbitController {
  constructor(cam, dom) {
    this.camera = cam; this.dom = dom;
    this.target = new THREE.Vector3();
    this.spherical = new THREE.Spherical(); this.targetSpherical = new THREE.Spherical();
    this.minDistance = 0.3; this.maxDistance = 6; this.minPhi = 0.14; this.maxPhi = 1.72;
    this.damping = 0.12; this.pointers = new Map(); this.prevPinch = null; this.lastPos = null;
    this.syncFromCamera(); this.bind();
  }
  syncFromCamera() {
    const offset = this.camera.position.clone().sub(this.target);
    this.spherical.setFromVector3(offset); this.targetSpherical.copy(this.spherical);
  }
  setRadius(radius) {
    this.targetSpherical.radius = clamp(radius, this.minDistance, this.maxDistance);
  }
  bind() {
    const dom = this.dom;
    dom.addEventListener('pointerdown', (e) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { dom.setPointerCapture(e.pointerId); } catch (_) {}
      if (this.pointers.size === 1) this.lastPos = { x: e.clientX, y: e.clientY };
      else if (this.pointers.size === 2) { const p = [...this.pointers.values()]; this.prevPinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
    });
    dom.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1 && this.lastPos) {
        const dx = e.clientX - this.lastPos.x, dy = e.clientY - this.lastPos.y;
        this.lastPos = { x: e.clientX, y: e.clientY };
        this.targetSpherical.theta -= dx * 0.0062;
        this.targetSpherical.phi = clamp(this.targetSpherical.phi - dy * 0.0062, this.minPhi, this.maxPhi);
        markInteraction(); invalidate();
      } else if (this.pointers.size === 2) {
        const p = [...this.pointers.values()], d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (this.prevPinch) this.setRadius(this.targetSpherical.radius * (this.prevPinch / Math.max(d, 1)));
        this.prevPinch = d; markInteraction(); invalidate();
      }
    });
    const up = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.prevPinch = null;
      if (this.pointers.size === 1) { const p = [...this.pointers.values()][0]; this.lastPos = { x: p.x, y: p.y }; } else this.lastPos = null;
    };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setRadius(this.targetSpherical.radius * (e.deltaY > 0 ? 1.09 : 0.92));
      markInteraction(); invalidate();
    }, { passive: false });
  }
  update() {
    const s = this.spherical, t = this.targetSpherical, k = this.damping;
    const dTheta = t.theta - s.theta, dPhi = t.phi - s.phi, dR = t.radius - s.radius;
    const moving = Math.abs(dTheta) > 1e-5 || Math.abs(dPhi) > 1e-5 || Math.abs(dR) > 1e-5 * Math.max(1, s.radius);
    s.theta += dTheta * k; s.phi += dPhi * k; s.radius += dR * k;
    this.camera.position.copy(this.target).add(new THREE.Vector3().setFromSpherical(s));
    this.camera.lookAt(this.target);
    return moving;
  }
}

/* ------------------------------------------------------------- materials */
function srgb(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
function makeMaterial(color, opts = {}) {
  const material = new THREE.MeshStandardMaterial({
    color: srgb(color), roughness: opts.rough != null ? opts.rough : 0.62, metalness: 0,
    map: opts.map || null, side: opts.side || THREE.FrontSide, envMapIntensity: 0.95
  });
  if (opts.opacity != null && opts.opacity < 1) { material.transparent = true; material.opacity = opts.opacity; material.depthWrite = opts.opacity > 0.6; }
  return material;
}
function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding; texture.anisotropy = 4;
  return texture;
}
function speckleTexture(base, spot, seed) {
  const r = rng(seed);
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 170; i++) {
      ctx.globalAlpha = 0.18 + r() * 0.45; ctx.fillStyle = spot;
      ctx.beginPath(); ctx.ellipse(r() * s, r() * s, 2 + r() * 9, 1.5 + r() * 6, r() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}
function grillTexture() {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s * 0.7);
    g.addColorStop(0, '#8a4a28'); g.addColorStop(1, '#4e2914');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.save(); ctx.translate(s / 2, s / 2); ctx.rotate(-0.6);
    ctx.fillStyle = 'rgba(28,12,5,.82)';
    for (let x = -s; x < s; x += 38) ctx.fillRect(x, -s, 11, s * 2);
    ctx.restore();
  });
}
function radialTexture(stops) {
  return canvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    stops.forEach(([offset, color]) => g.addColorStop(offset, color));
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  });
}

function createGhostMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x55e2ff) },
      uOpacity: { value: 0 },
      uScanY: { value: -999 },
      uScanWidth: { value: 0.035 }
    },
    vertexShader: `
      #include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vWorldY;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldY = worldPos.y;
        vec4 mvPosition = viewMatrix * worldPos;
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uScanY;
      uniform float uScanWidth;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying float vWorldY;
      void main() {
        #include <clipping_planes_fragment>
        float facing = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float fres = pow(1.0 - facing, 2.0);
        float band = 1.0 - smoothstep(0.0, uScanWidth, abs(vWorldY - uScanY));
        float lines = step(0.55, fract(vWorldY * 70.0)) * 0.05;
        float alpha = uOpacity * (0.05 + 0.55 * fres + lines) + band * 0.6;
        vec3 color = mix(uColor * (0.7 + 0.5 * fres), vec3(1.0), band * 0.6);
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
      }`,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, clipping: true
  });
}

/* --------------------------------------------------------- shape builders */
/* Every shape is built at “unit” size (footprint radius ≈ 1) and later scaled
   into the dish. Returns a THREE.Group centred on the origin. */
function displaceDisc(geometry, seed, wave, wobble) {
  const r = rng(seed), p1 = r() * 6.28, p2 = r() * 6.28;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), rad = Math.hypot(x, z), ang = Math.atan2(z, x);
    const f = 1 + wobble * (Math.sin(ang * 5 + p1) * 0.6 + Math.sin(ang * 11 + p2) * 0.4);
    pos.setX(i, x * f); pos.setZ(i, z * f);
    pos.setY(i, pos.getY(i) + wave * 0.4 * Math.sin(ang * 3 + p1) * rad);
  }
  geometry.computeVertexNormals();
  return geometry;
}
function scatterPoints(count, maxR, seed, minDist) {
  const r = rng(seed), points = [];
  for (let attempt = 0; points.length < count && attempt < count * 60; attempt++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * maxR;
    const p = { x: Math.cos(a) * d, z: Math.sin(a) * d };
    if (points.every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= minDist)) points.push(p);
  }
  while (points.length < count) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * maxR; points.push({ x: Math.cos(a) * d, z: Math.sin(a) * d }); }
  return points;
}
function instanced(geometry, material, transforms, colors) {
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  transforms.forEach((t, i) => {
    e.set(t.rx || 0, t.ry || 0, t.rz || 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(t.x, t.y || 0, t.z), q, new THREE.Vector3(t.sx || 1, t.sy || t.sx || 1, t.sz || t.sx || 1));
    mesh.setMatrixAt(i, m);
    if (colors) mesh.setColorAt(i, colors[i]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
function jitterColors(hex, count, seed, amount = 0.08) {
  const r = rng(seed), base = new THREE.Color(hex), hsl = {};
  base.getHSL(hsl);
  return Array.from({ length: count }, () => new THREE.Color().setHSL(hsl.h + (r() - 0.5) * amount * 0.3, clamp(hsl.s + (r() - 0.5) * amount, 0, 1), clamp(hsl.l + (r() - 0.5) * amount * 1.6, 0, 1)).convertSRGBToLinear());
}

const SHAPES = {
  disc(ing, s, seed) {
    const thick = s.thick || 0.2;
    const geometry = displaceDisc(new THREE.CylinderGeometry(1, 1, thick, 72, 2), seed, s.wave || 0, 0.025);
    const map = s.speckle ? speckleTexture(ing.color, s.speckle, seed) : null;
    return [new THREE.Mesh(geometry, makeMaterial(map ? '#ffffff' : ing.color, { map, rough: 0.78 }))];
  },
  liquid(ing, s) {
    const geometry = new THREE.CylinderGeometry(1, 1, s.thick || 0.25, 72, 1);
    const material = makeMaterial(ing.color, { rough: s.gloss ? 0.1 : 0.2, opacity: s.opacity != null ? s.opacity : 0.9 });
    material.emissive = srgb(ing.color).multiplyScalar(0.18);
    const out = [new THREE.Mesh(geometry, material)];
    if (s.bubbles) {
      const r = rng(`${ing.id}:bubbles`), n = 26, half = (s.thick || 0.25) / 2;
      const transforms = Array.from({ length: n }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.85, k = 0.025 + r() * 0.035; return { x: Math.cos(a) * d, y: (r() * 2 - 1) * half * 0.8, z: Math.sin(a) * d, sx: k }; });
      out.push(instanced(new THREE.SphereGeometry(1, 10, 8), makeMaterial('#ffffff', { rough: 0.05, opacity: 0.7 }), transforms));
    }
    return out;
  },
  drizzle(ing, s, seed) {
    const r = rng(seed), turns = s.turns || 3, pts = [];
    for (let i = 0; i <= 160; i++) {
      const t = i / 160, a = t * turns * Math.PI * 2 + r() * 0.02;
      const rad = 0.82 - t * 0.7;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(t * 40) * 0.012, Math.sin(a) * rad));
    }
    const geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.05, 8, false);
    return [new THREE.Mesh(geometry, makeMaterial(ing.color, { rough: 0.32 }))];
  },
  strips(ing, s, seed) {
    const count = s.count || 14, r = rng(seed), pts = scatterPoints(count, 0.72, seed, 0.18);
    const transforms = pts.map((p) => ({ x: p.x, y: (r() - 0.5) * 0.1, z: p.z, ry: r() * Math.PI, rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3, sx: 0.8 + r() * 0.5 }));
    const mesh = instanced(new THREE.BoxGeometry(0.52, 0.075, 0.14), makeMaterial('#ffffff', { rough: 0.7 }), transforms, jitterColors(ing.color, count, seed, 0.2));
    return [mesh];
  },
  slices(ing, s, seed) {
    const count = s.count || 4, rad = s.r || 0.3, r = rng(seed), out = [];
    const pts = scatterPoints(count, Math.max(0.05, 0.86 - rad), seed, rad * 1.7);
    const outer = makeMaterial(s.rind || ing.color, { rough: 0.45 }), inner = makeMaterial(s.inner || ing.color, { rough: 0.5 });
    pts.forEach((p) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.07, 36), outer));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.8, rad * 0.8, 0.074, 36), inner));
      g.position.set(p.x, (r() - 0.5) * 0.06, p.z); g.rotation.set((r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25);
      out.push(g);
    });
    return out;
  },
  rings(ing, s, seed) {
    const count = s.count || 5, r = rng(seed), pts = scatterPoints(count, 0.6, seed, 0.3), out = [];
    pts.forEach((p, i) => {
      const radius = 0.16 + r() * 0.12;
      const color = i % 2 ? new THREE.Color(ing.color).lerp(new THREE.Color('#ffffff'), 0.35).getStyle() : ing.color;
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 10, 48), makeMaterial(color, { rough: 0.4 }));
      mesh.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * 3); mesh.position.set(p.x, (r() - 0.5) * 0.06, p.z);
      out.push(mesh);
    });
    return out;
  },
  leaves(ing, s, seed) {
    const count = s.count || 6, r = rng(seed), out = [];
    const colors = jitterColors(ing.color, count, seed, 0.16);
    for (let i = 0; i < count; i++) {
      const w = s.narrow ? 0.12 : 0.36, l = s.narrow ? 0.75 : 0.62;
      const geometry = new THREE.PlaneGeometry(w, l, 6, 10);
      geometry.rotateX(-Math.PI / 2);
      const pos = geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), z = pos.getZ(v), u = z / l + 0.5;
        const taper = Math.sin(clamp(u, 0, 1) * Math.PI) * 0.9 + 0.1;
        pos.setX(v, x * taper);
        pos.setY(v, Math.sin(u * Math.PI) * 0.07 + Math.abs(x) * 0.35 + Math.sin(x * 40 + z * 20) * (s.narrow ? 0.004 : 0.012));
      }
      geometry.computeVertexNormals();
      const material = makeMaterial('#ffffff', { rough: 0.55, side: THREE.DoubleSide });
      material.color.copy(colors[i]);
      const mesh = new THREE.Mesh(geometry, material);
      const a = (i / count) * Math.PI * 2 + r() * 0.5;
      mesh.position.set(Math.cos(a) * 0.38, (r() - 0.5) * 0.05, Math.sin(a) * 0.38);
      mesh.rotation.set((r() - 0.5) * 0.25, -a + Math.PI / 2, (r() - 0.5) * 0.25);
      out.push(mesh);
    }
    return out;
  },
  spheres(ing, s, seed) {
    const count = s.count || 8, rad = s.r || 0.14, r = rng(seed), out = [];
    const palette = (s.colors || [ing.color]);
    let pts;
    if (s.ring) pts = Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2; return { x: Math.cos(a) * 0.72, z: Math.sin(a) * 0.72 }; });
    else pts = scatterPoints(count, 0.85 - rad, seed, rad * (s.flat ? 1.4 : 1.8));
    if (!s.stems) {
      const colors = pts.map((_, i) => jitterColors(palette[i % palette.length], 1, seed + i, 0.1)[0]);
      const transforms = pts.map((p) => ({ x: p.x, y: (r() - 0.5) * (s.flat ? 0.03 : 0.08), z: p.z, sx: rad * (0.85 + r() * 0.3), sy: rad * (s.flat ? 0.45 : 1), sz: rad * (0.85 + r() * 0.3), ry: r() * 3 }));
      transforms.forEach((t) => { t.sz = t.sz || t.sx; });
      out.push(instanced(new THREE.SphereGeometry(1, 16, 12), makeMaterial('#ffffff', { rough: 0.32 }), transforms, colors));
      return out;
    }
    const fruit = makeMaterial(palette[0], { rough: 0.22 }), stem = makeMaterial('#5d6b2a', { rough: 0.7 });
    pts.forEach((p) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(rad, 24, 18), fruit));
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, rad * 2.4, 6), stem);
      st.position.set(rad * 0.35, rad * 1.9, 0); st.rotation.z = -0.35; g.add(st);
      g.position.set(p.x, 0, p.z); g.rotation.y = r() * 6;
      out.push(g);
    });
    return out;
  },
  berries(ing, s, seed) {
    const count = s.count || 4, r = rng(seed), out = [];
    const profile = [[0, -0.3], [0.07, -0.27], [0.15, -0.17], [0.2, -0.03], [0.2, 0.08], [0.14, 0.16], [0.001, 0.19]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.LatheGeometry(profile, 24);
    const red = makeMaterial(ing.color, { rough: 0.3 }), green = makeMaterial('#3f8f3a', { rough: 0.6, side: THREE.DoubleSide });
    const pts = scatterPoints(count, 0.55, seed, 0.38);
    pts.forEach((p) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(body, red));
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.06, 7), green); hull.position.y = 0.2; hull.rotation.x = Math.PI; g.add(hull);
      g.position.set(p.x, 0, p.z); g.rotation.set(Math.PI + (r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.5);
      out.push(g);
    });
    return out;
  },
  cubes(ing, s, seed) {
    const count = s.count || 12, size = s.s || 0.14, r = rng(seed);
    const pts = scatterPoints(count, 0.85 - size * 0.7, seed, size * 1.1);
    const transforms = pts.map((p) => ({ x: p.x, y: (r() - 0.5) * size * 1.2, z: p.z, rx: r() * 3, ry: r() * 3, rz: r() * 3, sx: 0.75 + r() * 0.5 }));
    const material = s.glass ? makeMaterial(ing.color, { rough: 0.04, opacity: 0.38 }) : makeMaterial('#ffffff', { rough: 0.75 });
    return [instanced(new THREE.BoxGeometry(size, size, size), material, transforms, s.glass ? null : jitterColors(ing.color, count, seed, 0.14))];
  },
  pods(ing, s, seed) {
    const count = s.count || 4, r = rng(seed), out = [];
    const colors = jitterColors(ing.color, count, seed, 0.18);
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const material = makeMaterial('#ffffff', { rough: 0.3 }); material.color.copy(colors[i]);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), material); pod.scale.set(0.62, 0.11, 0.11); g.add(pod);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 8), makeMaterial('#6b7a2f')); stem.rotation.z = Math.PI / 2; stem.position.x = 0.66; g.add(stem);
      g.position.set((r() - 0.5) * 0.15, (r() - 0.5) * 0.04, -0.5 + (i / Math.max(1, count - 1)) * 1.0);
      g.rotation.y = (r() - 0.5) * 0.35;
      out.push(g);
    }
    return out;
  },
  slab(ing, s, seed) {
    const geometry = displaceDisc(new THREE.CylinderGeometry(1, 0.95, 0.3, 64, 2), seed, 0.04, 0.05);
    geometry.scale(1, 1, 0.66);
    const side = makeMaterial('#5a2e18', { rough: 0.75 });
    const top = makeMaterial('#ffffff', { rough: 0.55, map: grillTexture() });
    return [new THREE.Mesh(geometry, [side, top, side])];
  },
  foam(ing) {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), makeMaterial(ing.color, { rough: 0.92 }));
    dome.scale.y = 0.22; g.add(dome);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 64), makeMaterial(ing.color, { rough: 0.9 }));
    base.position.y = -0.04; g.add(base);
    return [g];
  }
};

/* Box3.setFromObject in r128 ignores InstancedMesh instance matrices, so
   scattered pieces (lentils, crumbs, strips) are measured here manually. */
function measure(object) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3(), part = new THREE.Box3(), m = new THREE.Matrix4();
  object.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        part.copy(o.geometry.boundingBox).applyMatrix4(m).applyMatrix4(o.matrixWorld);
        box.union(part);
      }
    } else {
      part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(part);
    }
  });
  return box;
}

function buildShape(ing, dishId) {
  const shape = ing.shape || { type: 'disc' };
  const builder = SHAPES[shape.type] || SHAPES.disc;
  const inner = new THREE.Group();
  builder(ing, shape, `${dishId}:${ing.id}`).forEach((child) => inner.add(child));
  const box = measure(inner);
  const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  inner.position.sub(center);
  const group = new THREE.Group(); group.add(inner);
  group.userData.unit = { height: Math.max(size.y, 0.02), radius: Math.max(size.x, size.z) / 2 };
  return group;
}

/* ------------------------------------------------------------ three scene */
function initScene() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.01, 60);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, COARSE_POINTER ? 1.75 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.localClippingEnabled = true;
  el.viewport.append(renderer.domElement);

  if (THREE.RoomEnvironment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  } else {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.1));
  }
  const key = new THREE.DirectionalLight(0xfff4e5, 0.85); key.position.set(2.5, 4, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9bdcff, 0.45); rim.position.set(-3, 2, -3); scene.add(rim);

  stage = new THREE.Group(); scene.add(stage);
  ingredientRoot = new THREE.Group(); ingredientRoot.visible = false; stage.add(ingredientRoot);

  shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: radialTexture([[0, 'rgba(0,0,0,0.55)'], [0.45, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]),
    transparent: true, depthWrite: false, toneMapped: false
  }));
  shadowMesh.rotation.x = -Math.PI / 2; shadowMesh.position.y = 0.001; shadowMesh.renderOrder = -2; stage.add(shadowMesh);

  pedestal = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x55e2ff, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128), ringMat); ring.rotation.x = -Math.PI / 2; pedestal.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.065, 128), ringMat.clone()); ring2.material.opacity = 0.16; ring2.rotation.x = -Math.PI / 2; pedestal.add(ring2);
  pedestal.position.y = 0.002; stage.add(pedestal);

  scanRing = new THREE.Group();
  const scanDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({
    map: radialTexture([[0, 'rgba(85,226,255,0)'], [0.72, 'rgba(85,226,255,0.06)'], [0.97, 'rgba(160,240,255,0.55)'], [1, 'rgba(85,226,255,0)']]),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false
  }));
  scanDisc.rotation.x = -Math.PI / 2; scanRing.add(scanDisc); scanRing.visible = false; stage.add(scanRing);

  ghostMaterial = createGhostMaterial();
  raycaster = new THREE.Raycaster(); pointerNdc = new THREE.Vector2(); tmpV = new THREE.Vector3();
  clipOriginal = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  clipGhost = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

  camera.position.set(1.2, 0.9, 1.4);
  controls = new SmoothOrbitController(camera, renderer.domElement);

  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', invalidate);
  const start = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (e) => { start.x = e.clientX; start.y = e.clientY; flyAnim = null; markInteraction(); });
  canvas.addEventListener('pointerup', (e) => {
    if (state.mode !== 'ingredients' || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) return;
    const layer = pickLayer(e.clientX, e.clientY);
    selectIngredient(layer ? layer.ing.id : null, { fly: false });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state.mode !== 'ingredients' || e.pointerType === 'touch' || controls.pointers.size) return;
    const layer = pickLayer(e.clientX, e.clientY), id = layer ? layer.ing.id : null;
    if (id !== state.hovered) { state.hovered = id; applyHighlight(); canvas.style.cursor = id ? 'pointer' : ''; }
  });
  canvas.addEventListener('dblclick', () => { if (state.mode === 'view' && dish) enterIngredients(); });
}

function resize() {
  if (!renderer) return;
  const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
  camera.aspect = w / h;
  renderer.setSize(w, h, false);
  updateViewOffsetTarget();
  applyViewOffset();
  invalidate();
}

/* Keep the dish centred in the free area: below the top bar and beside or
   above the info sheet (bottom sheet on phones, side panel on wide screens). */
function activeSheet() { return state.mode === 'ingredients' ? el.ingPanel : el.sheet; }
function freeArea() {
  const r = root.getBoundingClientRect();
  const w = Math.max(1, r.width), h = Math.max(1, r.height);
  let x0 = 0, x1 = w, y0 = 64, y1 = h;
  const sheet = activeSheet();
  const sr = sheet && !sheet.hidden ? sheet.getBoundingClientRect() : null;
  if (sr && sr.height) {
    const sideDock = sr.left - r.left > w * 0.45 && sr.width < w * 0.5;
    if (sideDock) x1 = Math.max(w * 0.4, sr.left - r.left - 16);
    else y1 = Math.max(h * 0.38, sr.top - r.top);
  }
  return { w, h, x0, x1, y0, y1 };
}
function updateViewOffsetTarget() {
  const a = freeArea();
  state.viewOffsetTarget = { x: a.w / 2 - (a.x0 + a.x1) / 2, y: a.h / 2 - (a.y0 + a.y1) / 2 };
}
function applyViewOffset() {
  const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
  camera.setViewOffset(w, h, state.viewOffset.x, state.viewOffset.y, w, h);
  camera.updateProjectionMatrix();
}
function fitDistance(radius) {
  const a = freeArea();
  const fracY = clamp((a.y1 - a.y0) / a.h, 0.32, 1), fracX = clamp((a.x1 - a.x0) / a.w, 0.32, 1);
  const tanHalf = Math.tan(camera.fov * DEG / 2);
  const halfV = Math.atan(tanHalf * fracY);
  const halfH = Math.atan(tanHalf * camera.aspect * fracX);
  return radius / Math.sin(Math.min(halfV, halfH)) * 1.05;
}

/* ---------------------------------------------------------------- loading */
function createLoader() {
  const loader = new THREE.GLTFLoader();
  if (THREE.DRACOLoader) {
    if (!dracoLoader) {
      dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath(DRACO_PATH);
      if (typeof dracoLoader.setWorkerLimit === 'function') dracoLoader.setWorkerLimit(2);
    }
    loader.setDRACOLoader(dracoLoader);
  }
  return loader;
}
function loadGLTF(url, onProgress) {
  return new Promise((resolve, reject) => {
    createLoader().load(url, resolve, (xhr) => {
      if (onProgress && xhr.total > 0) onProgress(Math.min(96, Math.round((xhr.loaded / xhr.total) * 100)));
    }, reject);
  });
}
function disposeObject(object) {
  if (!object) return;
  object.traverse((o) => {
    if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      if (!m || m === ghostMaterial) return;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'].forEach((k) => { if (m[k]) m[k].dispose(); });
      m.dispose();
    });
  });
}

function disposeDish() {
  if (!dish) return;
  clearLayers();
  stage.remove(dish.holder);
  disposeObject(dish.holder);
  dish = null;
}

function meshNames(mesh) {
  const names = [];
  let o = mesh;
  while (o && o !== stage) { if (o.name) names.push(o.name); o = o.parent; }
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  mats.forEach((m) => { if (m && m.name) names.push(m.name); });
  return names.join(' | ').toLowerCase();
}

function buildDish(item, model) {
  const holder = new THREE.Group();
  holder.add(model);
  stage.add(holder);
  holder.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  const scale = 1 / maxDim;
  const center = rawBox.getCenter(new THREE.Vector3());
  holder.scale.setScalar(scale);
  holder.position.set(-center.x * scale, -rawBox.min.y * scale, -center.z * scale);
  holder.updateMatrixWorld(true);

  const baseKeys = (item.base || []).map((k) => k.toLowerCase());
  const partKeys = (item.ingredients || []).filter((ing) => Array.isArray(ing.match)).map((ing) => ({ ing, keys: ing.match.map((k) => k.toLowerCase()) }));
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const result = { item, holder, shell: [], base: [], parts: new Map(), originals: new Map(), ghosts: [], layers: [], built: false };

  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      if (!m) return;
      if (m.map) m.map.anisotropy = Math.min(8, maxAniso);
      if ('envMapIntensity' in m) m.envMapIntensity = 1;
    });
    const names = meshNames(o);
    if (baseKeys.some((k) => names.includes(k))) { result.base.push(o); return; }
    const part = partKeys.find((p) => p.keys.some((k) => names.includes(k)));
    if (part) {
      if (!result.parts.has(part.ing.id)) result.parts.set(part.ing.id, []);
      result.parts.get(part.ing.id).push(o);
      return;
    }
    result.shell.push(o);
  });

  const boxOf = (meshes) => meshes.reduce((box, m) => box.expandByObject(m), new THREE.Box3());
  result.wholeBox = new THREE.Box3().setFromObject(holder);
  result.shellBox = result.shell.length ? boxOf(result.shell) : (result.parts.size ? boxOf([...result.parts.values()].flat()) : result.wholeBox.clone());
  if (result.shellBox.isEmpty()) result.shellBox = result.wholeBox.clone();

  const size = result.wholeBox.getSize(new THREE.Vector3());
  const foot = Math.max(size.x, size.z);
  shadowMesh.scale.set(foot * 1.45, foot * 1.45, 1);
  pedestal.scale.setScalar(foot * 0.62);
  renderer.toneMappingExposure = item.exposure != null ? item.exposure : 1.08;
  dish = result;
}

async function loadDish(item) {
  const seq = ++state.seq;
  state.loading = true;
  state.hdSeq++;
  if (state.pendingHd) { disposeObject(state.pendingHd); state.pendingHd = null; }
  setHdBusy(false);
  exitIngredients(true);
  disposeDish();
  showPoster(item);
  setProgress(4);
  setStatus(T.loading, T.loadingDetail, 'loading', true);
  invalidate();
  try {
    const gltf = await loadGLTF(modelUrl(item), (p) => { if (seq === state.seq) setProgress(p); });
    if (seq !== state.seq) { disposeObject(gltf.scene); return; }
    buildDish(item, gltf.scene);
    state.loading = false;
    setProgress(100);
    hidePoster();
    frameView(false);
    setStatus(T.ready, T.readyDetail, 'ready', true);
    hideStatusSoon(1500);
    markInteraction();
    invalidate();
    if (state.pendingIngredients) { state.pendingIngredients = false; setTimeout(enterIngredients, 250); }
    if (state.hd && item.hd) loadVariant(item, seq, true);
  } catch (error) {
    if (seq !== state.seq) return;
    console.error('[AR Menu] Dish failed to load:', item.id, error);
    state.loading = false;
    el.poster.classList.add('is-error');
    setProgress(0);
    setStatus(T.loadError, T.loadErrorDetail, 'error', true);
  }
}

/* ---------------------------------------------------------------- HD (4K) */
/* The 2K AR model shows first; the 4K original then loads in the background
   and replaces it without moving the camera (same geometry, same framing). */
function setHdBusy(on) { if (el.hdBtn) el.hdBtn.classList.toggle('busy', on); }
function syncHdButton() {
  if (!el.hdBtn) return;
  const item = currentItem();
  el.hdBtn.classList.toggle('active', state.hd);
  el.hdBtn.classList.toggle('unavailable', !(item && item.hd));
  el.hdBtn.setAttribute('aria-pressed', String(state.hd));
}
function swapModel(item, model, isHd) {
  const position = camera.position.clone(), target = controls.target.clone();
  const minD = controls.minDistance, maxD = controls.maxDistance;
  disposeDish();
  buildDish(item, model);
  dish.isHd = isHd;
  controls.target.copy(target); camera.position.copy(position); controls.syncFromCamera();
  controls.minDistance = minD; controls.maxDistance = maxD;
  invalidate();
}
async function loadVariant(item, seq, hd) {
  const url = hd ? hdUrl(item) : modelUrl(item);
  if (!url) return;
  const hdSeq = ++state.hdSeq;
  setHdBusy(true);
  try {
    const gltf = await loadGLTF(url, (p) => { if (hdSeq === state.hdSeq && el.hdBtn) el.hdBtn.style.setProperty('--hd-progress', `${p}%`); });
    if (seq !== state.seq || hdSeq !== state.hdSeq || state.hd !== hd) { disposeObject(gltf.scene); return; }
    if (state.mode === 'ingredients' || state.buildingLayers) {
      if (state.pendingHd) disposeObject(state.pendingHd);
      state.pendingHd = gltf.scene; state.pendingHd.userData.isHd = hd;
      return;
    }
    swapModel(item, gltf.scene, hd);
    showToast(hd ? T.hdReady : T.hdOff, 2200);
  } catch (error) {
    console.warn('[AR Menu] Model variant failed to load:', url, error);
  } finally {
    if (hdSeq === state.hdSeq) setHdBusy(false);
  }
}
function toggleHd() {
  state.hd = !state.hd;
  try { localStorage.setItem('albaspace_ar_menu_hd', state.hd ? '1' : '0'); } catch (_) {}
  syncHdButton();
  const item = currentItem();
  if (!item || !dish || state.loading) return;
  if (!item.hd) { showToast(state.hd ? T.hdUnavailable : T.hdOff, 2200); return; }
  if (Boolean(dish.isHd) === state.hd) { state.hdSeq++; setHdBusy(false); return; }
  if (state.hd) showToast(T.hdLoading, 2600);
  loadVariant(item, state.seq, state.hd);
}
function initialHd() {
  const param = new URLSearchParams(location.search).get('hd');
  if (param === '1' || param === '0') return param === '1';
  try { const saved = localStorage.getItem('albaspace_ar_menu_hd'); if (saved === '1' || saved === '0') return saved === '1'; } catch (_) {}
  const memory = navigator.deviceMemory;
  return !COARSE_POINTER && (memory === undefined || memory >= 4);
}

/* -------------------------------------------------------------- framing */
function animateCamera(position, target, duration = 800) {
  if (REDUCED_MOTION) duration = 1;
  flyAnim = { from: camera.position.clone(), to: position.clone(), fromTarget: controls.target.clone(), toTarget: target.clone(), start: performance.now(), duration };
  invalidate();
}
function placeCamera(target, radius, theta, phi, animate) {
  const offset = new THREE.Vector3().setFromSphericalCoords(radius, phi, theta);
  const position = target.clone().add(offset);
  if (animate) animateCamera(position, target);
  else { controls.target.copy(target); camera.position.copy(position); controls.syncFromCamera(); camera.lookAt(target); }
}
function frameView(animate) {
  if (!dish) return;
  const sphere = dish.wholeBox.getBoundingSphere(new THREE.Sphere());
  const dist = fitDistance(sphere.radius * 0.88);
  controls.minDistance = dist * 0.3; controls.maxDistance = dist * 2.6;
  const theta = animate ? controls.spherical.theta : VIEW_THETA;
  placeCamera(sphere.center, dist, theta, VIEW_PHI, animate);
}
function frameIngredients() {
  if (!dish) return;
  const box = dish.wholeBox.clone();
  // Frame for the layout the slider is heading to (apart vs. together).
  if (state.explodeTarget > 0.35) dish.layers.forEach((L) => box.union(L.explodedBox));
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const dist = fitDistance(sphere.radius * 0.9);
  controls.minDistance = dist * 0.25; controls.maxDistance = dist * 2.2;
  placeCamera(sphere.center, dist, controls.spherical.theta, 74 * DEG, true);
}
function resetCamera() {
  if (state.mode === 'ingredients') frameIngredients(); else frameView(true);
  markInteraction();
}

/* ------------------------------------------------------- ingredient layers */
function clearLayers() {
  if (!dish) return;
  dish.layers.forEach((L) => {
    if (L.pin) L.pin.remove();
    if (L.kind === 'shape') { ingredientRoot.remove(L.group); disposeObject(L.group); }
    if (L.kind === 'part') { stage.remove(L.group); disposeObject(L.group); }
  });
  dish.ghosts.forEach((g) => { if (g.parent) g.parent.remove(g); });
  dish.layers = []; dish.ghosts = []; dish.built = false;
}

/* An ingredient may point to its own GLB (`model`) — e.g. a realistic tomato
   slice exported from Blender. It is normalised to the same unit footprint as
   the procedural shapes, so the layout code treats both alike. */
async function loadIngredientModel(ing) {
  const gltf = await loadGLTF(assetUrl(ing.model));
  const inner = new THREE.Group(); inner.add(gltf.scene);
  const box = measure(inner);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const k = 2 / Math.max(size.x, size.z, 1e-6);
  inner.scale.setScalar(k);
  inner.position.copy(center).multiplyScalar(-k);
  const group = new THREE.Group(); group.add(inner);
  group.userData.unit = { height: Math.max(size.y * k, 0.02), radius: 1 };
  return group;
}

async function buildLayers() {
  if (!dish || dish.built || state.buildingLayers) return;
  const current = dish;
  const item = dish.item, list = item.ingredients || [];
  const shell = dish.shellBox, sSize = shell.getSize(new THREE.Vector3()), sCenter = shell.getCenter(new THREE.Vector3());
  const layers = [];

  const external = new Map();
  const withModels = list.filter((ing) => ing.model && !(dish.parts.get(ing.id) || []).length);
  if (withModels.length) {
    state.buildingLayers = true;
    showToast(T.ingredientsLoading, 6000);
    await Promise.all(withModels.map((ing) => loadIngredientModel(ing)
      .then((group) => external.set(ing.id, group))
      .catch((error) => console.warn('[AR Menu] Ingredient model failed, using shape instead:', ing.model, error))));
    state.buildingLayers = false;
    if (dish !== current) { external.forEach((g) => disposeObject(g)); return; }
  }

  list.forEach((ing, order) => {
    const meshes = dish.parts.get(ing.id);
    if (external.has(ing.id)) {
      const group = external.get(ing.id);
      group.traverse((o) => { if (o.isMesh) o.userData.layerId = ing.id; });
      ingredientRoot.add(group);
      layers.push({ ing, order, kind: 'shape', group, unit: group.userData.unit, materials: collectMaterials(group) });
    } else if (meshes && meshes.length) {
      const group = new THREE.Group(); stage.add(group);
      meshes.forEach((mesh) => {
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => m.clone()) : mesh.material.clone();
        group.attach(mesh);
        mesh.userData.layerId = ing.id;
      });
      stage.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(group);
      layers.push({ ing, order, kind: 'part', group, meshes, homeBox: box, materials: collectMaterials(group) });
    } else if (ing.shape) {
      const group = buildShape(ing, item.id);
      group.traverse((o) => { if (o.isMesh) o.userData.layerId = ing.id; });
      ingredientRoot.add(group);
      layers.push({ ing, order, kind: 'shape', group, unit: group.userData.unit, materials: collectMaterials(group) });
    } else if (ing.match) {
      console.warn('[AR Menu] No mesh matched', ing.match, 'in', item.model);
    }
  });

  // Compact layout: ingredients sit inside the dish shell.
  const shapes = layers.filter((L) => L.kind === 'shape');
  const n = Math.max(1, shapes.length);
  const rx = sSize.x * 0.5 * 0.8, rz = sSize.z * 0.5 * 0.8, rAvg = (rx + rz) / 2;
  const spread = item.layout === 'spread';
  shapes.forEach((L, i) => {
    const sizeMul = (L.ing.shape && L.ing.shape.size) || 1;
    let pos, scale;
    if (spread) {
      const at = L.ing.at || [0, 0];
      const uniform = Math.min(sSize.x, sSize.z) * 0.5 * sizeMul;
      pos = new THREE.Vector3(sCenter.x + at[0] * sSize.x * 0.41, shell.min.y + sSize.y * 0.5 + L.unit.height * uniform * 0.5 + i * 0.004, sCenter.z + at[1] * sSize.z * 0.41);
      scale = new THREE.Vector3(uniform, uniform, uniform);
    } else {
      const slot = (sSize.y * 0.84) / n;
      const y = shell.min.y + sSize.y * 0.08 + slot * (i + 0.5);
      const isLiquid = L.ing.shape && L.ing.shape.type === 'liquid';
      const sy = isLiquid ? (slot * 0.94) / L.unit.height : Math.min(rAvg * sizeMul, (slot * 1.3) / L.unit.height);
      pos = new THREE.Vector3(sCenter.x, y, sCenter.z);
      scale = new THREE.Vector3(rx * sizeMul, Math.max(sy, 0.0005), rz * sizeMul);
    }
    L.compact = { pos, scale };
  });

  // Exploded layout: a vertical stack rising out of the dish.
  const exScale = shapes.map((L) => clamp(((L.compact.scale.x + L.compact.scale.z) / 2) * 1.35, 0.17, 0.34));
  const heights = shapes.map((L, i) => L.unit.height * exScale[i] * (L.ing.shape && L.ing.shape.type === 'liquid' ? 0.6 : 1));
  const stackTarget = Math.max(sSize.y * 1.15, 0.95 + 0.04 * n);
  const gap = Math.max(0.06, (stackTarget - heights.reduce((a, b) => a + b, 0)) / Math.max(1, n - 1));
  let y = shell.min.y + (heights[0] || 0) / 2 + 0.02;
  shapes.forEach((L, i) => {
    if (i > 0) y += heights[i - 1] / 2 + gap + heights[i] / 2;
    const ys = exScale[i] * (L.ing.shape && L.ing.shape.type === 'liquid' ? 0.6 : 1);
    L.exploded = { pos: new THREE.Vector3(sCenter.x, y, sCenter.z), scale: new THREE.Vector3(exScale[i], ys, exScale[i]) };
    const r = L.unit.radius * exScale[i];
    L.explodedBox = new THREE.Box3(new THREE.Vector3(sCenter.x - r, y - heights[i] / 2, sCenter.z - r), new THREE.Vector3(sCenter.x + r, y + heights[i] / 2, sCenter.z + r));
  });

  // Real mesh parts: each part is lifted by its rank.
  const parts = layers.filter((L) => L.kind === 'part');
  const partsHeight = parts.reduce((max, L) => Math.max(max, L.homeBox.getSize(new THREE.Vector3()).y), 0);
  const step = Math.max(partsHeight * 1.1, 0.9 / Math.max(1, parts.length));
  parts.forEach((L, rank) => {
    L.lift = rank * step;
    L.explodedBox = L.homeBox.clone().translate(new THREE.Vector3(0, L.lift, 0));
  });

  // Ghost copies share geometry with the originals: shell meshes, or — for
  // dishes made only of parts — the assembled dish left behind as an outline.
  const ghostSources = dish.shell.length ? dish.shell : parts.flatMap((L) => L.meshes);
  stage.updateMatrixWorld(true);
  ghostSources.forEach((mesh) => {
    const ghost = new THREE.Mesh(mesh.geometry, ghostMaterial);
    ghost.userData.sharedGeometry = true;
    ghost.matrixAutoUpdate = false;
    ghost.matrix.copy(mesh.matrixWorld);
    ghost.renderOrder = 5;
    ghost.visible = false;
    stage.add(ghost);
    dish.ghosts.push(ghost);
  });
  dish.ghostsReplaceShell = dish.shell.length > 0;

  layers.forEach((L) => {
    L.side = 1;
    L.pin = makePin(L);
  });
  dish.layers = layers;
  dish.built = true;
  renderIngredientStrip();
}

function collectMaterials(group) {
  const list = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (m && !list.some((x) => x.m === m)) list.push({ m, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, emissive: m.emissive ? m.emissive.clone() : null });
    });
  });
  return list;
}

function applyHighlight() {
  if (!dish) return;
  const focus = state.mode === 'ingredients' ? state.selected : null;
  dish.layers.forEach((L) => {
    const dim = focus && L.ing.id !== focus;
    const hover = state.mode === 'ingredients' && state.hovered === L.ing.id && !dim;
    L.materials.forEach((s) => {
      const m = s.m;
      m.transparent = dim ? true : s.transparent;
      m.opacity = dim ? Math.min(s.opacity, 0.14) : s.opacity;
      m.depthWrite = dim ? false : s.depthWrite;
      if (m.emissive && s.emissive) {
        if (hover || (focus && L.ing.id === focus)) m.emissive.setRGB(0.05, 0.16, 0.2);
        else m.emissive.copy(s.emissive);
      }
      m.needsUpdate = true;
    });
    if (L.pin) {
      L.pin.classList.toggle('selected', L.ing.id === state.selected);
      L.pin.classList.toggle('dim', Boolean(dim));
    }
  });
  invalidate();
}

function pickLayer(clientX, clientY) {
  if (!dish || !dish.layers.length) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNdc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointerNdc, camera);
  const targets = dish.layers.filter((L) => L.group.visible).map((L) => L.group);
  const hits = raycaster.intersectObjects(targets, true);
  for (const hit of hits) {
    const id = hit.object.userData.layerId;
    if (id) return dish.layers.find((L) => L.ing.id === id) || null;
  }
  return null;
}

/* ------------------------------------------------------------------ pins */
function makePin(L) {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'dx-pin';
  pin.dataset.id = L.ing.id;
  pin.style.setProperty('--pin-color', L.ing.color || '#55e2ff');
  pin.setAttribute('aria-label', `${loc(L.ing.name)}, ${amountText(L.ing)}`);
  const dot = document.createElement('span'); dot.className = 'dx-pin-dot';
  const label = document.createElement('span'); label.className = 'dx-pin-label';
  const name = document.createElement('strong'); name.textContent = loc(L.ing.name);
  const amount = document.createElement('small'); amount.textContent = amountText(L.ing);
  label.append(name, amount);
  pin.append(dot, label);
  pin.classList.toggle('left', L.side < 0);
  pin.addEventListener('click', (e) => { e.stopPropagation(); selectIngredient(state.selected === L.ing.id ? null : L.ing.id, { fly: false }); });
  pin.addEventListener('pointerenter', () => { state.hovered = L.ing.id; applyHighlight(); });
  pin.addEventListener('pointerleave', () => { if (state.hovered === L.ing.id) { state.hovered = null; applyHighlight(); } });
  el.pins.append(pin);
  return pin;
}

function layerAnchor(L, out) {
  if (L.kind === 'part') {
    L.homeBox.getCenter(out); out.y += L.lift * easeInOut(state.explode);
    const size = L.homeBox.getSize(new THREE.Vector3());
    return { point: out, extent: Math.max(size.x, size.z) * 0.5 };
  }
  out.copy(L.group.position);
  return { point: out, extent: L.unit.radius * Math.max(L.group.scale.x, L.group.scale.z) };
}

function updatePins() {
  const show = state.mode === 'ingredients' && state.showPins && dish && dish.built && state.reveal > 0.6;
  el.pins.classList.toggle('is-visible', Boolean(show));
  if (!show) return;
  const w = root.clientWidth, h = root.clientHeight;
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const a = freeArea();
  const toScreen = (v) => ({ x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, z: v.z });
  const hudRect = el.resetBtn.parentElement.getBoundingClientRect(), rootRect = root.getBoundingClientRect();
  const hud = { left: hudRect.left - rootRect.left, top: hudRect.top - rootRect.top, bottom: hudRect.bottom - rootRect.top };
  dish.layers.forEach((L) => {
    if (!L.pin) return;
    if (L.kind === 'part') {
      // Long real meshes: use the projected outline of the part's box.
      const box = L.homeBox.clone().translate(new THREE.Vector3(0, L.lift * easeInOut(state.explode), 0));
      const c = toScreen(box.getCenter(new THREE.Vector3()).project(camera));
      let minX = Infinity, maxX = -Infinity;
      for (let i = 0; i < 8; i++) {
        const v = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
        const sx = (v.x * 0.5 + 0.5) * w; minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
      }
      placePin(L, { x: maxX + 4, y: c.y, z: c.z }, { x: minX - 4, y: c.y, z: c.z }, a, hud);
      return;
    }
    const { point, extent } = layerAnchor(L, tmpV);
    const rightPt = toScreen(point.clone().addScaledVector(right, extent * 1.04).project(camera));
    const leftPt = toScreen(point.clone().addScaledVector(right, -extent * 1.04).project(camera));
    placePin(L, rightPt, leftPt, a, hud);
  });
}

/* Put the label on the side with room; if neither side fits the full label,
   use the roomier side and let the text ellipsize. */
function placePin(L, rightPt, leftPt, a, hud) {
  const natural = L.pinWidth || (L.pinWidth = L.pin.scrollWidth || 130);
  const limitRight = (rightPt.y > hud.top - 18 && rightPt.y < hud.bottom + 18) ? Math.min(a.x1, hud.left) : a.x1;
  const roomRight = limitRight - 6 - rightPt.x, roomLeft = leftPt.x - (a.x0 + 6);
  let side = roomRight >= natural ? 1 : (roomLeft >= natural ? -1 : (roomRight >= roomLeft ? 1 : -1));
  const p = side > 0 ? rightPt : leftPt;
  const room = Math.max(72, side > 0 ? roomRight : roomLeft);
  if (side !== L.side) { L.side = side; L.pin.classList.toggle('left', side < 0); }
  const maxWidth = room < natural ? `${Math.round(room)}px` : '';
  if (L.pin.style.maxWidth !== maxWidth) L.pin.style.maxWidth = maxWidth;
  const visible = p.z < 1 && p.z > -1 && p.y > a.y0 - 6 && p.y < a.y1 - 4 && p.x > a.x0 - 2 && p.x < a.x1 + 2;
  L.pin.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
  L.pin.classList.toggle('off', !visible);
}

/* ------------------------------------------------------- ingredient mode */
function setGhostVisible(on) {
  if (!dish) return;
  dish.ghosts.forEach((g) => { g.visible = on; });
}
function setShellClipping(on) {
  if (!dish) return;
  dish.shell.forEach((mesh) => {
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => { m.clippingPlanes = on ? [clipOriginal] : null; m.needsUpdate = true; });
  });
  ghostMaterial.clippingPlanes = on ? [clipGhost] : null;
  ghostMaterial.needsUpdate = true;
}
function setShellVisible(on) { if (dish) dish.shell.forEach((m) => { m.visible = on; }); }

function startScan(upwards) {
  if (!dish) return;
  const box = dish.shellBox;
  state.scanFrom = upwards ? box.min.y - 0.02 : box.max.y + 0.02;
  state.scanTo = upwards ? box.max.y + 0.02 : box.min.y - 0.02;
  state.scanStart = REDUCED_MOTION ? -1 : performance.now();
  const size = box.getSize(new THREE.Vector3());
  scanRing.scale.setScalar(Math.max(size.x, size.z) * 0.62);
  if (dish.ghostsReplaceShell && state.scanStart > 0) setShellClipping(true);
}

async function enterIngredients() {
  if (!dish || state.loading || state.mode === 'ingredients' || state.buildingLayers) return;
  const current = dish;
  await buildLayers();
  if (dish !== current || state.mode === 'ingredients' || state.loading) return;
  if (!dish.layers.length) { showToast(T.loadError); return; }
  closeMenu();
  state.mode = 'ingredients';
  root.classList.add('is-ingredients');
  el.sheet.hidden = true; el.ingPanel.hidden = false;
  ingredientRoot.visible = true;
  setGhostVisible(true);
  state.reveal = 0; setReveal(1);
  state.explode = 0; state.explodeTarget = 1; el.explode.value = '100';
  state.selected = null; state.hovered = null;
  startScan(true);
  if (state.scanStart < 0 && dish.ghostsReplaceShell) setShellVisible(false);
  renderIngredientDetail(); applyHighlight();
  updateUrl();
  requestAnimationFrame(() => { updateViewOffsetTarget(); frameIngredients(); });
  showToast(T.ingredientsHint);
}

function exitIngredients(immediate) {
  if (!dish || state.mode !== 'ingredients') {
    if (immediate) { root.classList.remove('is-ingredients'); el.ingPanel.hidden = true; el.sheet.hidden = false; }
    return;
  }
  state.mode = 'view';
  root.classList.remove('is-ingredients');
  el.ingPanel.hidden = true; el.sheet.hidden = false;
  state.selected = null; state.hovered = null; applyHighlight();
  setReveal(0, immediate || REDUCED_MOTION); state.explodeTarget = 0;
  if (immediate || REDUCED_MOTION) { state.explode = 0; finishExit(); }
  else { setShellVisible(true); startScan(false); }
  updateUrl();
  requestAnimationFrame(() => { updateViewOffsetTarget(); frameView(true); });
}

function finishExit() {
  if (!dish) return;
  setShellClipping(false);
  setShellVisible(true);
  setGhostVisible(false);
  ingredientRoot.visible = false;
  dish.layers.forEach((L) => { if (L.kind === 'part') L.group.position.set(0, 0, 0); });
  state.scanStart = -1; scanRing.visible = false;
  ghostMaterial.uniforms.uScanY.value = -999;
  invalidate();
  if (state.pendingHd && !state.loading) {
    const model = state.pendingHd; state.pendingHd = null;
    setTimeout(() => { if (state.mode === 'view') swapModel(currentItem(), model, Boolean(model.userData.isHd)); else disposeObject(model); }, 0);
  }
}

function selectIngredient(id, opts = {}) {
  if (!dish) return;
  state.selected = id;
  applyHighlight();
  renderIngredientDetail();
  el.ingStrip.querySelectorAll('button').forEach((b) => {
    const on = b.dataset.id === id;
    b.classList.toggle('is-selected', on);
    b.setAttribute('aria-pressed', String(on));
    if (on) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
  });
  if (id && opts.fly) {
    const L = dish.layers.find((x) => x.ing.id === id);
    if (L) {
      const target = layerAnchor(L, new THREE.Vector3()).point.clone();
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(0.94);
      animateCamera(target.clone().add(offset), target, 650);
    }
  }
}
function stepIngredient(dir) {
  if (!dish || !dish.layers.length) return;
  const ids = dish.layers.map((L) => L.ing.id);
  const i = ids.indexOf(state.selected);
  const next = i < 0 ? (dir > 0 ? 0 : ids.length - 1) : (i + dir + ids.length) % ids.length;
  selectIngredient(ids[next], { fly: true });
}

function renderIngredientStrip() {
  el.ingStrip.replaceChildren();
  if (!dish) return;
  dish.layers.forEach((L) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dx-chip'; b.dataset.id = L.ing.id; b.setAttribute('aria-pressed', 'false');
    const dot = document.createElement('span'); dot.className = 'dx-dot'; dot.style.background = L.ing.color || '#55e2ff';
    const label = document.createElement('span'); label.textContent = loc(L.ing.name);
    b.append(dot, label);
    b.addEventListener('click', () => selectIngredient(state.selected === L.ing.id ? null : L.ing.id, { fly: true }));
    el.ingStrip.append(b);
  });
}

function allergenChips(keys) {
  const wrap = document.createElement('div'); wrap.className = 'dx-allergens';
  if (!keys.length) { const s = document.createElement('span'); s.className = 'dx-tag ok'; s.textContent = T.noAllergens; wrap.append(s); return wrap; }
  keys.forEach((key) => { const s = document.createElement('span'); s.className = 'dx-tag warn'; s.textContent = allergenName(key); wrap.append(s); });
  return wrap;
}

function renderIngredientDetail() {
  const box = el.ingDetail; box.replaceChildren();
  if (!dish) return;
  const item = dish.item;
  el.ingTitle.textContent = loc(item.name);
  const L = dish.layers.find((x) => x.ing.id === state.selected);
  if (!L) {
    const totals = itemTotals(item);
    const stats = document.createElement('div'); stats.className = 'dx-stats';
    stats.innerHTML = '<div><small></small><strong></strong></div><div><small></small><strong></strong></div><div><small></small><strong></strong></div>';
    const cells = stats.querySelectorAll('div');
    cells[0].querySelector('small').textContent = T.portion; cells[0].querySelector('strong').textContent = `≈ ${totals.weight} ${T.g}`;
    cells[1].querySelector('small').textContent = T.energy;
    cells[1].querySelector('strong').textContent = `≈ ${totals.kcal} ${T.kcal}`;
    cells[2].querySelector('small').textContent = T.ingredients; cells[2].querySelector('strong').textContent = String(dish.layers.length);
    const hint = document.createElement('p'); hint.className = 'dx-hint'; hint.textContent = T.tapIngredient;
    const label = document.createElement('small'); label.className = 'dx-label'; label.textContent = T.allergens;
    const note = document.createElement('p'); note.className = 'dx-disclaimer'; note.textContent = T.disclaimer;
    box.append(stats, label, allergenChips(totals.allergens), hint, note);
    return;
  }
  const ing = L.ing;
  const head = document.createElement('div'); head.className = 'dx-ing-head';
  const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'dx-icon-btn small'; prev.textContent = '‹'; prev.setAttribute('aria-label', T.prevIng); prev.addEventListener('click', () => stepIngredient(-1));
  const next = document.createElement('button'); next.type = 'button'; next.className = 'dx-icon-btn small'; next.textContent = '›'; next.setAttribute('aria-label', T.nextIng); next.addEventListener('click', () => stepIngredient(1));
  const title = document.createElement('div'); title.className = 'dx-ing-name';
  const dot = document.createElement('span'); dot.className = 'dx-dot big'; dot.style.background = ing.color || '#55e2ff';
  const name = document.createElement('strong'); name.textContent = loc(ing.name);
  title.append(dot, name);
  head.append(prev, title, next);
  const meta = document.createElement('div'); meta.className = 'dx-ing-meta';
  meta.innerHTML = '<span></span><span></span>';
  meta.children[0].textContent = amountText(ing);
  meta.children[1].textContent = `${ing.kcal || 0} ${T.kcal}`;
  box.append(head, meta);
  if (ing.note) { const p = document.createElement('p'); p.className = 'dx-note'; p.textContent = loc(ing.note); box.append(p); }
  box.append(allergenChips(ing.allergens || []));
}

/* ---------------------------------------------------------- dish & sheet */
function currentItem() { const c = CATEGORIES[state.cat]; return c ? c.items[state.idx] : null; }

function renderSheet() {
  const c = CATEGORIES[state.cat], item = currentItem();
  if (!item) return;
  const totals = itemTotals(item);
  el.kicker.textContent = loc(c.label);
  el.count.textContent = `${state.idx + 1} / ${c.items.length}`;
  el.name.textContent = loc(item.name);
  el.price.textContent = item.price || '';
  el.desc.textContent = loc(item.desc);
  el.facts.replaceChildren();
  const facts = [`≈ ${totals.kcal} ${T.kcal}`, `≈ ${totals.weight} ${T.g}`];
  facts.forEach((text) => { const s = document.createElement('span'); s.className = 'dx-tag'; s.textContent = text; el.facts.append(s); });
  totals.allergens.slice(0, 3).forEach((key) => { const s = document.createElement('span'); s.className = 'dx-tag warn'; s.textContent = allergenName(key); el.facts.append(s); });
  if (totals.allergens.length > 3) { const s = document.createElement('span'); s.className = 'dx-tag warn'; s.textContent = `+${totals.allergens.length - 3}`; el.facts.append(s); }
  el.ingCount.textContent = String((item.ingredients || []).length);
  el.ingBtn.hidden = !(item.ingredients || []).length;
  syncHdButton();
  const multi = c.items.length > 1 || CATEGORIES.length > 1;
  el.prev.disabled = el.next.disabled = !multi;
  document.title = `${loc(item.name)} — AR ${T.menu} · Alba Space`;
}

function selectDish(cat, idx, opts = {}) {
  if (!CATEGORIES[cat] || !CATEGORIES[cat].items[idx]) return;
  state.cat = cat; state.idx = idx;
  renderSheet();
  renderMenu();
  updateUrl();
  if (opts.load !== false) loadDish(currentItem());
}
function stepDish(dir) {
  const flat = [];
  CATEGORIES.forEach((c, ci) => c.items.forEach((_, ii) => flat.push([ci, ii])));
  const i = flat.findIndex(([c, ii]) => c === state.cat && ii === state.idx);
  const [c, ii] = flat[(i + dir + flat.length) % flat.length];
  selectDish(c, ii);
}

function updateUrl() {
  const item = currentItem();
  if (!item) return;
  try {
    const params = new URLSearchParams(location.search);
    params.set('dish', item.id);
    if (state.mode === 'ingredients') params.set('view', 'ingredients'); else params.delete('view');
    history.replaceState(null, '', `${location.pathname}?${params.toString()}${location.hash}`);
  } catch (_) {}
}

/* ------------------------------------------------------------------- menu */
function renderMenu() {
  el.menuCats.replaceChildren();
  CATEGORIES.forEach((c, ci) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dx-cat'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(ci === state.menuCat));
    b.classList.toggle('is-active', ci === state.menuCat);
    b.textContent = loc(c.label);
    b.addEventListener('click', () => { state.menuCat = ci; renderMenu(); });
    el.menuCats.append(b);
  });
  el.menuItems.replaceChildren();
  const c = CATEGORIES[state.menuCat] || CATEGORIES[0];
  if (!c) return;
  c.items.forEach((item, ii) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dx-menu-item';
    const selected = state.menuCat === state.cat && ii === state.idx;
    b.classList.toggle('is-selected', selected);
    if (selected) b.setAttribute('aria-current', 'true');
    const img = document.createElement('img'); img.src = posterUrl(item); img.alt = ''; img.width = 72; img.height = 64; img.loading = 'lazy'; img.decoding = 'async';
    const main = document.createElement('span'); main.className = 'dx-menu-main';
    const name = document.createElement('strong'); name.textContent = loc(item.name);
    const desc = document.createElement('small'); desc.textContent = loc(item.desc);
    const kcal = document.createElement('em'); kcal.textContent = `≈ ${itemTotals(item).kcal} ${T.kcal} · ${T.itemsCount((item.ingredients || []).length)}`;
    main.append(name, desc, kcal);
    const price = document.createElement('span'); price.className = 'dx-menu-price'; price.textContent = item.price || '';
    b.append(img, main, price);
    b.addEventListener('click', () => { closeMenu(); selectDish(state.menuCat, ii); });
    el.menuItems.append(b);
  });
}
function openMenu() {
  state.menuOpen = true; state.menuCat = state.cat; renderMenu();
  el.menu.hidden = false; el.menuBtn.setAttribute('aria-expanded', 'true');
  setTimeout(() => { const s = el.menuItems.querySelector('.is-selected') || el.menuItems.querySelector('button'); if (s) s.focus({ preventScroll: true }); }, 40);
}
function closeMenu() {
  if (!state.menuOpen) return;
  state.menuOpen = false; el.menu.hidden = true; el.menuBtn.setAttribute('aria-expanded', 'false');
  if (el.menu.contains(document.activeElement)) el.menuBtn.focus({ preventScroll: true });
}

/* --------------------------------------------------------------------- AR */
function loadModelViewer() {
  if (window.customElements && customElements.get('model-viewer')) return Promise.resolve();
  if (!mvScriptPromise) {
    mvScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.type = 'module'; s.src = MODEL_VIEWER_SRC;
      s.onload = resolve;
      s.onerror = () => { mvScriptPromise = null; reject(new Error('model-viewer script unavailable')); };
      document.head.append(s);
    }).then(() => Promise.race([customElements.whenDefined('model-viewer'), new Promise((_, rej) => setTimeout(() => rej(new Error('model-viewer timeout')), 12000))]));
  }
  return mvScriptPromise;
}

function arStatus(text) { el.arStatus.textContent = text || ''; }

async function openAr() {
  const item = currentItem();
  if (!item || state.arOpen) return;
  closeMenu();
  state.arOpen = true;
  el.ar.hidden = false;
  el.arTitle.textContent = loc(item.name);
  el.arLaunch.disabled = true;
  arStatus(T.arPreparing);
  el.arMount.replaceChildren();
  try { await loadModelViewer(); } catch (error) { console.warn('[AR Menu]', error); arStatus(T.arUnsupported); return; }
  if (!state.arOpen) return;
  const scale = item.arScale || 1;
  const mv = document.createElement('model-viewer');
  const attrs = {
    src: modelUrl(item), alt: loc(item.alt), poster: posterUrl(item),
    ar: '', 'ar-modes': 'webxr scene-viewer quick-look', 'ar-placement': 'floor', 'ar-scale': 'fixed',
    scale: `${scale} ${scale} ${scale}`, 'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none',
    'camera-orbit': '25deg 68deg auto', 'shadow-intensity': '1.15', 'shadow-softness': '0.85',
    exposure: String(item.exposure != null ? item.exposure : 1.15), 'environment-image': 'neutral',
    'xr-environment': '', loading: 'eager', reveal: 'auto'
  };
  Object.entries(attrs).forEach(([k, v]) => mv.setAttribute(k, v));
  mv.innerHTML = `
    <button slot="ar-button" hidden></button>
    <div slot="progress-bar"></div>
    <button slot="exit-webxr-ar-button" class="dx-ar-exit" type="button"></button>
    <div slot="ar-prompt" class="dx-ar-prompt"><span class="dx-scan-icon" aria-hidden="true"></span><strong></strong><small></small></div>`;
  const exit = mv.querySelector('.dx-ar-exit'); exit.textContent = '×'; exit.setAttribute('aria-label', T.arExit);
  mv.querySelector('.dx-ar-prompt strong').textContent = T.arScan;
  mv.querySelector('.dx-ar-prompt small').textContent = T.arScanDetail;
  mv.addEventListener('load', () => {
    if (mv !== arViewer) return;
    if (!mv.canActivateAR) { arStatus(T.arUnsupported); el.arLaunch.disabled = true; return; }
    el.arLaunch.disabled = false;
    arStatus(T.arReady);
    // Same tap still “active” (model came from cache) → go straight to the camera.
    if (navigator.userActivation && navigator.userActivation.isActive) launchAr();
  });
  mv.addEventListener('error', () => { if (mv === arViewer) { arStatus(T.loadError); el.arLaunch.disabled = true; } });
  mv.addEventListener('ar-status', (e) => {
    const s = e.detail && e.detail.status;
    if (s === 'failed') arStatus(T.arFailed);
    else if (s === 'not-presenting') arStatus(T.arReady);
  });
  arViewer = mv;
  el.arMount.append(mv);
}
function launchAr() {
  const mv = arViewer;
  if (!mv || !mv.loaded) return;
  if (!mv.canActivateAR) { arStatus(T.arUnsupported); return; }
  try {
    const p = mv.activateAR();
    if (p && typeof p.catch === 'function') p.catch(() => arStatus(T.arFailed));
  } catch (_) { arStatus(T.arFailed); }
}
function closeAr() {
  if (!state.arOpen) return;
  state.arOpen = false;
  el.ar.hidden = true;
  el.arMount.replaceChildren();
  arViewer = null;
  invalidate();
  el.arBtn.focus({ preventScroll: true });
}

/* --------------------------------------------------------------- frame */
function updateIngredientAnimation(dt, now) {
  if (!dish || !dish.built) return false;
  let active = false;
  if (state.reveal !== state.revealTarget) {
    const t = clamp((now - state.revealStart) / state.revealDur, 0, 1);
    state.reveal = t >= 1 ? state.revealTarget : lerp(state.revealFrom, state.revealTarget, t);
    active = true;
  }
  if (Math.abs(state.explodeTarget - state.explode) > 0.0005) {
    state.explode += (state.explodeTarget - state.explode) * (1 - Math.exp(-dt * (state.mode === 'ingredients' ? 3.2 : 7)));
    active = true;
  } else state.explode = state.explodeTarget;

  // Scanner sweep.
  if (state.scanStart > 0) {
    const t = clamp((now - state.scanStart) / state.scanDuration, 0, 1);
    const y = lerp(state.scanFrom, state.scanTo, easeInOut(t));
    ghostMaterial.uniforms.uScanY.value = y;
    clipOriginal.constant = -y; clipGhost.constant = y;
    scanRing.visible = t < 1; scanRing.position.y = y;
    active = true;
    if (t >= 1) {
      state.scanStart = -1; scanRing.visible = false;
      ghostMaterial.uniforms.uScanY.value = -999;
      if (state.mode === 'ingredients') { setShellClipping(false); if (dish.ghostsReplaceShell) setShellVisible(false); }
    }
  }
  const ghostTarget = state.mode === 'ingredients' ? (dish.ghostsReplaceShell ? 0.62 : 0.34) : 0;
  const u = ghostMaterial.uniforms.uOpacity;
  if (Math.abs(u.value - ghostTarget) > 0.002) { u.value += (ghostTarget - u.value) * (1 - Math.exp(-dt * 6)); active = true; }

  const e = easeInOut(state.explode);
  const n = dish.layers.length;
  dish.layers.forEach((L, i) => {
    if (L.kind === 'part') { L.group.position.set(0, L.lift * e, 0); return; }
    const stagger = n > 1 ? 0.35 / (n - 1) : 0;
    const r = clamp((state.reveal - i * stagger) / (1 - 0.35), 0, 1);
    const k = state.revealTarget > 0 ? easeOutBack(r) : easeOut(r);
    L.group.position.lerpVectors(L.compact.pos, L.exploded.pos, e);
    L.group.scale.lerpVectors(L.compact.scale, L.exploded.scale, e).multiplyScalar(Math.max(k, 0.0001));
    L.group.visible = r > 0.001;
  });

  if (state.mode === 'view' && state.reveal <= 0 && state.explode <= 0.001 && state.scanStart < 0 && ingredientRoot.visible) finishExit();
  return active;
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!renderer || document.hidden || state.arOpen) { lastFrame = now; return; }
  const dt = Math.min(0.12, Math.max(0, (now - (lastFrame || now)) / 1000));
  lastFrame = now;
  let active = false;

  const vo = state.viewOffset, vt = state.viewOffsetTarget;
  if (Math.abs(vo.x - vt.x) > 0.3 || Math.abs(vo.y - vt.y) > 0.3) {
    const k = 1 - Math.exp(-dt * 9);
    vo.x += (vt.x - vo.x) * k; vo.y += (vt.y - vo.y) * k;
    applyViewOffset(); active = true;
  }

  const idle = now - state.lastInteraction > 3500;
  if (state.autoRotate && idle && state.mode === 'view' && dish && !state.loading && !state.menuOpen && !flyAnim) {
    controls.targetSpherical.theta += dt * 0.28; active = true;
  }

  if (flyAnim) {
    const p = Math.min(1, (now - flyAnim.start) / flyAnim.duration), e = easeOut(p);
    camera.position.lerpVectors(flyAnim.from, flyAnim.to, e);
    controls.target.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, e);
    camera.lookAt(controls.target);
    if (p >= 1) { flyAnim = null; controls.syncFromCamera(); }
    active = true;
  } else if (controls.update()) active = true;

  if (updateIngredientAnimation(dt, now)) active = true;

  if (active || dirty) {
    dirty = false;
    renderer.render(scene, camera);
    updatePins();
    syncZoomSlider();
  }
}
function syncZoomSlider() {
  if (!el.zoom || document.activeElement === el.zoom) return;
  const q = Math.log(controls.targetSpherical.radius / controls.maxDistance) / Math.log(controls.minDistance / controls.maxDistance);
  el.zoom.value = String(Math.round(clamp(q, 0, 1) * 100));
}

/* ------------------------------------------------------------------ wiring */
function wireUi() {
  el.menuBtn.addEventListener('click', () => (state.menuOpen ? closeMenu() : openMenu()));
  el.menuClose.addEventListener('click', closeMenu);
  el.prev.addEventListener('click', () => stepDish(-1));
  el.next.addEventListener('click', () => stepDish(1));
  el.ingBtn.addEventListener('click', enterIngredients);
  el.ingBack.addEventListener('click', () => exitIngredients(false));
  el.arBtn.addEventListener('click', openAr);
  el.arClose.addEventListener('click', closeAr);
  el.arLaunch.addEventListener('click', launchAr);
  el.ar.addEventListener('click', (e) => { if (e.target === el.ar) closeAr(); });
  el.retry.addEventListener('click', () => { const item = currentItem(); if (item) loadDish(item); });
  el.resetBtn.addEventListener('click', resetCamera);
  el.rotateBtn.addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    el.rotateBtn.classList.toggle('active', state.autoRotate);
    el.rotateBtn.setAttribute('aria-pressed', String(state.autoRotate));
    state.lastInteraction = 0; invalidate();
  });
  el.rotateBtn.classList.toggle('active', state.autoRotate);
  el.rotateBtn.setAttribute('aria-pressed', String(state.autoRotate));
  el.pinsBtn.addEventListener('click', () => {
    state.showPins = !state.showPins;
    el.pinsBtn.classList.toggle('active', state.showPins);
    el.pinsBtn.setAttribute('aria-pressed', String(state.showPins));
    invalidate();
  });
  if (el.hdBtn) el.hdBtn.addEventListener('click', toggleHd);
  el.zoom.addEventListener('input', () => {
    const q = Number(el.zoom.value) / 100;
    controls.setRadius(controls.maxDistance * Math.pow(controls.minDistance / controls.maxDistance, q));
    markInteraction(); invalidate();
  });
  el.explode.addEventListener('input', () => { state.explodeTarget = Number(el.explode.value) / 100; invalidate(); });
  el.explode.addEventListener('change', () => { if (state.mode === 'ingredients') frameIngredients(); });

  const fsSupported = document.fullscreenEnabled && html.requestFullscreen;
  el.fullscreenBtn.hidden = !fsSupported;
  el.fullscreenBtn.addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await html.requestFullscreen({ navigationUI: 'hide' }); } catch (_) {}
  });
  document.addEventListener('fullscreenchange', () => {
    const on = Boolean(document.fullscreenElement);
    el.fullscreenBtn.textContent = on ? '⤢' : '⛶';
    el.fullscreenBtn.setAttribute('aria-label', on ? T.exitFullscreen : T.fullscreen);
    el.fullscreenBtn.title = on ? T.exitFullscreen : T.fullscreen;
  });

  document.addEventListener('keydown', (e) => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'Escape') {
      if (state.arOpen) closeAr(); else if (state.menuOpen) closeMenu(); else if (state.mode === 'ingredients') exitIngredients(false);
      return;
    }
    if (state.arOpen || state.menuOpen || !state.started) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      if (e.target && e.target.type === 'range') return;
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (state.mode === 'ingredients') stepIngredient(dir); else stepDish(dir);
    } else if (e.key === 'i' || e.key === 'I') {
      if (state.mode === 'ingredients') exitIngredients(false); else enterIngredients();
    }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastFrame = 0; invalidate(); } });

  el.loginLink.addEventListener('click', () => {
    try { sessionStorage.setItem(AUTH_RETURN_KEY, `${location.pathname}${location.search}${location.hash}`); } catch (_) {}
  });

  const ro = window.ResizeObserver ? new ResizeObserver(() => resize()) : null;
  if (ro) { ro.observe(root); ro.observe(el.sheet); ro.observe(el.ingPanel); }
  window.addEventListener('resize', resize, { passive: true });
}

/* -------------------------------------------------------------------- auth */
function consumeAuthToken() {
  const hash = location.hash.replace(/^#/, '');
  const parts = hash ? hash.split('&') : [];
  const tokenPart = parts.find((part) => AUTH_FRAGMENT_KEYS.some((key) => part.startsWith(`${key}=`)));
  if (!tokenPart) return;
  const token = decodeURIComponent(tokenPart.slice(tokenPart.indexOf('=') + 1));
  if (token) { try { localStorage.setItem(AUTH_TOKEN_KEY, token); } catch (_) {} }
  const rest = parts.filter((part) => !AUTH_FRAGMENT_KEYS.some((key) => part.startsWith(`${key}=`)));
  history.replaceState(null, document.title, `${location.pathname}${location.search}${rest.length ? `#${rest.join('&')}` : ''}`);
}
async function checkLogin() {
  consumeAuthToken();
  let token = '';
  try { token = localStorage.getItem(AUTH_TOKEN_KEY) || ''; } catch (_) {}
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${MAIN_API}/me`, {
      credentials: 'include', mode: 'cors', signal: controller.signal,
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    return response.ok ? await response.json() : null;
  } catch (_) {
    return null;
  } finally { clearTimeout(timer); }
}
// The compatibility wrapper above gives quick accounts an e-mail field.
const isSignedIn = (user) => Boolean(user && user.email);

/* -------------------------------------------------------------------- boot */
function start() {
  if (state.started) return;
  state.started = true;
  state.hd = initialHd();
  initScene();
  resize();
  state.viewOffset = { ...state.viewOffsetTarget }; applyViewOffset();
  const params = new URLSearchParams(location.search);
  const found = params.get('dish') ? findDish(params.get('dish')) : null;
  state.pendingIngredients = params.get('view') === 'ingredients';
  const at = found || { c: 0, i: 0 };
  state.menuCat = at.c;
  selectDish(at.c, at.i);
  requestAnimationFrame(frame);
}

async function boot() {
  applyStaticText();
  if (!CATEGORIES.length || !window.THREE || !THREE.GLTFLoader) {
    el.gate.hidden = true;
    setStatus(T.engineError, T.engineErrorDetail, 'error', true);
    el.retry.hidden = true;
    console.error('[AR Menu] Missing data or Three.js', { data: Boolean(DATA), three: Boolean(window.THREE) });
    return;
  }
  wireUi();
  renderSheet();
  if (AUTH_MODE === 'guest') { el.gate.hidden = true; start(); return; }
  el.gate.hidden = false; el.gateChecking.hidden = false; el.gateRequired.hidden = true;
  const user = await checkLogin();
  el.gateChecking.hidden = true;
  if (!isSignedIn(user)) { el.gateRequired.hidden = false; return; }
  el.gate.hidden = true;
  start();
}

boot();
})();
