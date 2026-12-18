/* AlbaSpace full-screen AR camera (shared by every 3D model page).
 * openArCamera({ modelUrl | object, title, filePrefix, placement: 'stand' | 'float' })
 * - Full-screen live camera, front / back switch
 * - Move (drag), resize (pinch / wheel / buttons), rotate (twist / buttons)
 * - "Me in front" person mask (MediaPipe), photo with timer, video up to 15 s
 * - Preview after capture with Save / Share
 */
import * as THREE from '../vendor/three/three.module.min.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from '../vendor/three/addons/loaders/DRACOLoader.js';

let camInstance = null, cssReady = null;
function ensureCss() {
  if (cssReady) return cssReady;
  const have = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l => /ar-portrait\.css/.test(l.href));
  if (have && have.sheet) return (cssReady = Promise.resolve());
  const l = have || Object.assign(document.createElement('link'), {rel: 'stylesheet', href: new URL('../css/ar-portrait.css?v=20261218', import.meta.url).href});
  cssReady = new Promise(res => { l.addEventListener('load', res, {once: true}); l.addEventListener('error', res, {once: true}); setTimeout(res, 4000); });
  if (!have) document.head.appendChild(l);
  return cssReady;
}
export async function openArCamera(opts = {}) {
  await ensureCss();          // the layout must be full screen before the model is placed
  if (!camInstance) camInstance = createCamera();
  return camInstance.open(opts);
}

function createCamera() {
  const lang = (document.documentElement.lang || 'tr').slice(0, 2);
  const L = ({
    tr: {
      pending: '3D model henüz yüklenmedi.',
      ready: '3D model hazır. Kamerayı açıp Neil Armstrong ile fotoğraf çekebilirsiniz.',
      loadingModel: '3D model yükleniyor…', startingCamera: 'Kamera açılıyor…',
      hint: 'Sürükle: taşı · İki parmak: boyut ve döndür',
      hintDesktop: 'Sürükle: taşı · Tekerlek: boyut · Shift+tekerlek: döndür',
      denied: 'Kamera izni verilmedi. Adres çubuğundaki kilit simgesinden kameraya izin verin ve tekrar deneyin.',
      noCamera: 'Bu cihazda kamera bulunamadı.',
      busy: 'Kamera başka bir uygulama tarafından kullanılıyor. Onu kapatıp tekrar deneyin.',
      insecure: 'Kamera yalnızca güvenli (https) bağlantıda çalışır.',
      noApi: 'Bu tarayıcı kamerayı desteklemiyor. Chrome veya Safari kullanın.',
      modelError: '3D model yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.',
      error: 'Kamera başlatılamadı.',
      anchor: 'Zemine sabitle (etrafında dolaş)',
      retry: 'Tekrar dene', close: 'Kapat',
      photo: 'FOTO', video: 'VİDEO',
      flip: 'Kamerayı çevir', layerMe: 'Ben önde', layerModel: 'Model önde',
      timer: 'Zamanlayıcı', bigger: 'Büyüt', smaller: 'Küçült',
      rotL: 'Sola döndür', rotR: 'Sağa döndür', reset: 'Sıfırla',
      save: 'Kaydet', share: 'Paylaş', retake: 'Tekrar çek',
      saved: 'Galeriye / İndirilenlere kaydedildi',
      segLoading: 'Kişi algılama hazırlanıyor…', segFail: 'Kişi algılama bu cihazda çalışmıyor.',
      videoUnavailable: 'Bu tarayıcı video kaydını desteklemiyor. Fotoğraf çekebilirsiniz.'
    },
    en: {
      pending: '3D model not uploaded yet.',
      ready: '3D model ready. Open the camera to take a photo with Neil Armstrong.',
      loadingModel: 'Loading 3D model…', startingCamera: 'Starting camera…',
      hint: 'Drag: move · Two fingers: resize and rotate',
      hintDesktop: 'Drag: move · Wheel: resize · Shift+wheel: rotate',
      denied: 'Camera permission was denied. Allow the camera via the lock icon in the address bar and try again.',
      noCamera: 'No camera was found on this device.',
      busy: 'The camera is used by another app. Close it and try again.',
      insecure: 'The camera only works over a secure (https) connection.',
      noApi: 'This browser does not support the camera. Please use Chrome or Safari.',
      modelError: 'Could not load the 3D model. Check your connection and try again.',
      error: 'Could not start the camera.',
      anchor: 'Fix to the floor (walk around it)',
      retry: 'Try again', close: 'Close',
      photo: 'PHOTO', video: 'VIDEO',
      flip: 'Switch camera', layerMe: 'Me in front', layerModel: 'Model in front',
      timer: 'Timer', bigger: 'Bigger', smaller: 'Smaller',
      rotL: 'Rotate left', rotR: 'Rotate right', reset: 'Reset',
      save: 'Save', share: 'Share', retake: 'Retake',
      saved: 'Saved to gallery / downloads',
      segLoading: 'Preparing person detection…', segFail: 'Person detection is not available on this device.',
      videoUnavailable: 'Video recording is not supported by this browser. Photos are available.'
    },
    ru: {
      pending: '3D-модель ещё не загружена.',
      ready: '3D-модель готова. Откройте камеру для фото с Нилом Армстронгом.',
      loadingModel: 'Загружаем 3D-модель…', startingCamera: 'Включаем камеру…',
      hint: 'Тяните — двигать · Двумя пальцами — размер и поворот',
      hintDesktop: 'Тяните — двигать · Колесо — размер · Shift+колесо — поворот',
      denied: 'Доступ к камере запрещён. Разрешите камеру через значок замка в адресной строке и попробуйте снова.',
      noCamera: 'На этом устройстве не найдена камера.',
      busy: 'Камера занята другим приложением. Закройте его и попробуйте снова.',
      insecure: 'Камера работает только по защищённому соединению (https).',
      noApi: 'Этот браузер не поддерживает камеру. Используйте Chrome или Safari.',
      modelError: 'Не удалось загрузить 3D-модель. Проверьте интернет и попробуйте снова.',
      error: 'Не удалось запустить камеру.',
      anchor: 'Закрепить на полу (обойти вокруг)',
      retry: 'Повторить', close: 'Закрыть',
      photo: 'ФОТО', video: 'ВИДЕО',
      flip: 'Сменить камеру', layerMe: 'Я впереди', layerModel: 'Модель впереди',
      timer: 'Таймер', bigger: 'Больше', smaller: 'Меньше',
      rotL: 'Повернуть влево', rotR: 'Повернуть вправо', reset: 'Сбросить',
      save: 'Сохранить', share: 'Поделиться', retake: 'Переснять',
      saved: 'Сохранено в галерею / загрузки',
      segLoading: 'Готовим распознавание человека…', segFail: 'Распознавание человека недоступно на этом устройстве.',
      videoUnavailable: 'В этом браузере недоступна запись видео. Можно сделать фото.'
    }
  });
  const T = L[lang] || L.en;
  const t = (k) => T[k] || L.en[k] || k;

  let modelUrl = '', filePrefix = 'albaspace', title = '', placement = 'float', srcObject = null;
  const modal = document.createElement('div');
  modal.hidden = true; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
  document.body.appendChild(modal);
  const MAX_VIDEO_MS = 15000;
  const isTouch = matchMedia('(pointer: coarse)').matches;


  /* ---------- UI ---------- */
  const I = {
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    flip: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><path d="M9.5 12.5a3 3 0 0 1 5-1.5M14.5 14.5a3 3 0 0 1-5 1.5"/><path d="M14.8 9.6v1.6h-1.6M9.2 17.4v-1.6h1.6"/></svg>',
    layer: '<svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><path d="M3.5 20c.6-4 2.8-6 5.5-6s4.9 2 5.5 6"/><rect x="14" y="4" width="7" height="12" rx="1.5" stroke-dasharray="2 2"/></svg>',
    timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    rotL: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 3.5v4.5h4.5"/></svg>',
    rotR: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 3.5v4.5h-4.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 11H5v9h14v-9h-1"/></svg>'
  };
  modal.className = 'np-modal';
  modal.innerHTML = `
    <div class="np-stage" data-stage>
      <video playsinline muted autoplay></video>
      <canvas aria-label="AR camera"></canvas>
    </div>
    <div class="np-flash" data-flash></div>
    <div class="np-top">
      <button type="button" class="np-btn" data-close aria-label="${t('close')}">${I.close}</button>
      <div class="np-title" data-title></div>
      <div class="np-top-right">
        <button type="button" class="np-btn" data-anchor aria-label="${t('anchor')}" hidden>${I.pin}</button>
        <button type="button" class="np-btn" data-timer aria-label="${t('timer')}">${I.timer}<b data-timer-label></b></button>
        <button type="button" class="np-btn is-on" data-layer aria-label="${t('layerMe')}">${I.layer}</button>
      </div>
    </div>
    <div class="np-toast" data-toast aria-live="polite"></div>
    <div class="np-rail">
      <button type="button" class="np-btn" data-bigger aria-label="${t('bigger')}">${I.plus}</button>
      <button type="button" class="np-btn" data-smaller aria-label="${t('smaller')}">${I.minus}</button>
      <button type="button" class="np-btn" data-rotl aria-label="${t('rotL')}">${I.rotL}</button>
      <button type="button" class="np-btn" data-rotr aria-label="${t('rotR')}">${I.rotR}</button>
      <button type="button" class="np-btn" data-reset aria-label="${t('reset')}">${I.reset}</button>
    </div>
    <div class="np-count" data-count></div>
    <div class="np-bottom">
      <div class="np-modes" role="tablist">
        <button type="button" class="is-active" data-mode="photo" role="tab">${t('photo')}</button>
        <button type="button" data-mode="video" role="tab">${t('video')}</button>
      </div>
      <div class="np-shutter-row">
        <button type="button" class="np-thumb" data-thumb aria-label="${t('save')}"></button>
        <button type="button" class="np-shutter" data-shutter aria-label="${t('photo')}">
          <svg class="np-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" data-ring/></svg>
          <span class="np-shutter-core"></span>
        </button>
        <button type="button" class="np-btn np-flip" data-flip aria-label="${t('flip')}">${I.flip}</button>
      </div>
      <div class="np-rec-time" data-rec-time></div>
    </div>
    <div class="np-overlay" data-overlay hidden>
      <div class="np-spinner" data-spinner></div>
      <p data-overlay-text></p>
      <div class="np-progress" data-progress><i></i></div>
      <button type="button" class="np-pill" data-retry hidden>${t('retry')}</button>
    </div>
    <div class="np-preview" data-preview hidden>
      <div class="np-preview-media" data-preview-media></div>
      <div class="np-preview-actions">
        <button type="button" class="np-pill np-ghost" data-retake>${t('retake')}</button>
        <button type="button" class="np-pill np-ghost" data-share>${I.share}<span>${t('share')}</span></button>
        <button type="button" class="np-pill" data-save>${I.save}<span>${t('save')}</span></button>
      </div>
    </div>`;
  const $ = (s) => modal.querySelector(s);
  const stage = $('[data-stage]');
  const video = stage.querySelector('video');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha: false});
  const toastEl = $('[data-toast]'), overlay = $('[data-overlay]'), overlayText = $('[data-overlay-text]');
  const progress = $('[data-progress]'), progressBar = progress.querySelector('i'), spinner = $('[data-spinner]');
  const retryBtn = $('[data-retry]'), shutter = $('[data-shutter]'), ring = $('[data-ring]');
  const recTime = $('[data-rec-time]'), countEl = $('[data-count]'), flash = $('[data-flash]');
  const flipBtn = $('[data-flip]'), layerBtn = $('[data-layer]'), timerBtn = $('[data-timer]');
  const timerLabel = $('[data-timer-label]'), thumb = $('[data-thumb]');
  const preview = $('[data-preview]'), previewMedia = $('[data-preview-media]'), shareBtn = $('[data-share]');
  const RING_LEN = 2 * Math.PI * 46;
  ring.style.strokeDasharray = RING_LEN; ring.style.strokeDashoffset = RING_LEN;

  /* ---------- three.js ---------- */
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const CAM_Z = 6, FOV = 40;
  const camera = new THREE.PerspectiveCamera(FOV, 1, .05, 100);
  camera.position.set(0, 0, CAM_Z);
  const HALF_H = CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // half visible height at z=0
  scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x3a3f4a, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd8ff, 1.2); rim.position.set(4, 3, -4); scene.add(rim);
  const holder = new THREE.Group(); scene.add(holder);
  // soft contact shadow under the feet
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.75, .75), new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; holder.add(shadow);

  /* ---------- state ---------- */
  let stream = null, facing = 'user', isOpen = false, raf = 0, model = null;
  let canvasW = 0, canvasH = 0, cssW = 1, cssH = 1, mirror = true;
  let segmentation = null, segLoading = false, segReady = false, segBusy = false, lastSeg = 0, mask = null, personFront = true;
  const fg = document.createElement('canvas'); const fctx = fg.getContext('2d');
  let recorder = null, chunks = [], recStart = 0, recTimer = 0;
  let mode = 'photo', timerSec = 0, counting = false, lastCapture = null, toastTimer = 0;
  const place = {x: 0, y: 0, s: 1, r: -.35};
  const resetPlacement = () => {
    const aspect = cssW / cssH;
    if (placement === 'stand') {
      place.s = HALF_H * 2 * .82;              // figure height = 82% of the screen height
      place.y = -HALF_H * .97;                 // feet near the bottom edge
      place.x = HALF_H * aspect * (aspect > 1 ? .45 : .42);
      place.r = -.35;
    } else {
      // floating object: fits the screen width too (satellites with long panels)
      place.s = HALF_H * 2 * Math.min(aspect > 1 ? .62 : .5, aspect * .82);
      place.y = aspect > 1 ? HALF_H * .05 : HALF_H * .38;     // portrait: above the head
      place.x = aspect > 1 ? HALF_H * aspect * .42 : 0;
      place.r = -.5;
    }
  };

  const toast = (msg, ms = 2600) => {
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastTimer); if (ms) toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), ms);
  };
  const showOverlay = (text, {spin = true, prog = false, retry = false} = {}) => {
    overlay.hidden = false; overlayText.textContent = text; modal.classList.add('is-busy');
    spinner.hidden = !spin; progress.hidden = !prog; retryBtn.hidden = !retry;
  };
  const hideOverlay = () => { overlay.hidden = true; modal.classList.remove('is-busy'); };

  const modelCache = new Map();          // url -> Promise<Object3D>
  function fetchModel(url) {
    if (!modelCache.has(url)) {
      modelCache.set(url, new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        const draco = new DRACOLoader(); draco.setDecoderPath(new URL('../vendor/three/draco/', import.meta.url).href);
        loader.setDRACOLoader(draco);
        loader.load(url, g => resolve(g.scene), e => {
          if (e.lengthComputable && e.total) { progress.hidden = false; progressBar.style.width = (e.loaded / e.total * 100).toFixed(0) + '%'; }
        }, err => { modelCache.delete(url); reject(err); });
      }));
    }
    return modelCache.get(url);
  }
  let modelPromise = null, modelKey = null;
  function loadModel() {
    const key = srcObject || modelUrl;
    if (model && modelKey === key) return Promise.resolve(model);
    if (modelPromise && modelKey === key) return modelPromise;
    modelKey = key;
    if (model) { holder.remove(model); model = null; }
    const src = srcObject ? Promise.resolve(srcObject) : fetchModel(modelUrl);
    modelPromise = src.then(obj3d => {
      if (modelKey !== key) return model;
      const obj = srcObject ? obj3d : obj3d.clone(true);
      obj.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
      const wrap = new THREE.Group(); wrap.add(obj);
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const big = Math.max(size.x, size.y, size.z);
      if (!(big > 0)) throw new Error('Empty model');
      if (placement === 'stand') {            // height 1, pivot at the feet
        const k = 1 / size.y; wrap.scale.setScalar(k);
        obj.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
        shadow.visible = true; shadow.scale.setScalar(Math.max(size.x, size.z) * k * 1.6);
      } else {                                // largest side 1, pivot at the centre
        const k = 1 / big; wrap.scale.setScalar(k);
        obj.position.sub(c);
        shadow.visible = false;
      }
      holder.add(wrap); model = wrap; return wrap;
    }).catch(e => { modelPromise = null; modelKey = null; throw e; });
    return modelPromise;
  }

  /* ---------- camera ---------- */
  function cameraErrorText(e) {
    if (!window.isSecureContext) return t('insecure');
    if (!navigator.mediaDevices?.getUserMedia) return t('noApi');
    switch (e?.name) {
      case 'NotAllowedError': case 'SecurityError': return t('denied');
      case 'NotFoundError': case 'DevicesNotFoundError': case 'OverconstrainedError': return t('noCamera');
      case 'NotReadableError': case 'TrackStartError': case 'AbortError': return t('busy');
      default: return t('error');
    }
  }
  function stopStream() { stream?.getTracks().forEach(tr => tr.stop()); stream = null; video.srcObject = null; }
  async function startCamera(want) {
    stopStream();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no api'), {name: 'NoApi'});
    const hi = {width: {ideal: 1920}, height: {ideal: 1080}};
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: want}, ...hi}});
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') throw e;
      stream = await navigator.mediaDevices.getUserMedia({audio: false, video: true}); // any camera at all
    }
    const settings = stream.getVideoTracks()[0]?.getSettings?.() || {};
    facing = settings.facingMode || want;
    // desktop webcams usually report no facingMode -> treat as a selfie camera
    mirror = facing !== 'environment';
    video.srcObject = stream;
    await video.play().catch(() => {});
    if (video.readyState < 2) await new Promise(r => video.addEventListener('loadeddata', r, {once: true}));
    updateFlipVisibility();
  }
  async function updateFlipVisibility() {
    try {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      flipBtn.style.visibility = cams.length > 1 ? 'visible' : 'hidden';
    } catch { flipBtn.style.visibility = 'hidden'; }
  }

  async function open(opts = {}) {
    if (isOpen) return;
    srcObject = opts.object || null;
    modelUrl = opts.modelUrl || '';
    title = (opts.title || '').toUpperCase();
    filePrefix = opts.filePrefix || 'albaspace';
    placement = opts.placement === 'stand' ? 'stand' : 'float';
    $('[data-title]').textContent = 'ALBASPACE' + (title ? ' · ' + title : '');
    progressBar.style.width = '0%';
    isOpen = true;
    modal.hidden = false;
    document.body.classList.add('neil-portrait-open');
    if (isTouch && modal.requestFullscreen) modal.requestFullscreen({navigationUI: 'hide'}).catch(() => {});
    measure(); resetPlacement();
    loop();
    await boot();
  }
  async function boot() {
    showOverlay(t('startingCamera'));
    const modelTask = loadModel();
    try {
      await startCamera(facing);
    } catch (e) {
      console.warn('[AR camera]', e);
      if (!isOpen) return;
      showOverlay(cameraErrorText(e), {spin: false, retry: true});
      return;
    }
    if (!isOpen) return stopStream();
    if (!model) showOverlay(t('loadingModel'), {prog: true});
    try { await modelTask; } catch (e) {
      console.warn('[AR model]', e);
      if (isOpen) showOverlay(t('modelError'), {spin: false, retry: true});
      return;
    }
    if (!isOpen) return;
    hideOverlay();
    toast(isTouch ? t('hint') : t('hintDesktop'), 4500);
    if (personFront) initSegmentation();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; cancelAnimationFrame(raf); counting = false;
    stopRecording(true); stopStream(); closePreview();
    segmentation?.close?.(); segmentation = null; segReady = false; mask = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    modal.hidden = true;
    document.body.classList.remove('neil-portrait-open');
    srcObject = null;
  }

  /* ---------- person segmentation ---------- */
  const SEG_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/';
  function loadScript(src) {
    return new Promise((res, rej) => {
      if (window.SelfieSegmentation) return res();
      const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  async function initSegmentation() {
    if (segmentation || segLoading) return;
    try {
      await loadScript(SEG_CDN + 'selfie_segmentation.js');
      if (!isOpen || segmentation) return;
      const seg = new window.SelfieSegmentation({locateFile: f => SEG_CDN + f});
      seg.setOptions({modelSelection: 1, selfieMode: false});
      seg.onResults(r => { if (isOpen && r.segmentationMask) { mask = r.segmentationMask; segReady = true; } });
      segLoading = true;
      await seg.initialize?.();                 // must finish before the first send()
      segLoading = false;
      if (!isOpen) { seg.close?.(); return; }
      segmentation = seg;
    } catch (e) {
      console.warn('[AR segmentation]', e); segmentation = null; segLoading = false;
      personFront = false; layerBtn.classList.remove('is-on'); toast(t('segFail'));
    }
  }

  /* ---------- render loop ---------- */
  function measure() {
    const r = stage.getBoundingClientRect();
    cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = cssW * dpr, h = cssH * dpr;
    const maxPx = isTouch ? 2.3e6 : 3.2e6;                 // keep it smooth on phones
    if (w * h > maxPx) { const k = Math.sqrt(maxPx / (w * h)); w *= k; h *= k; }
    w = Math.round(w); h = Math.round(h);
    if (w === canvasW && h === canvasH) return;
    canvasW = canvas.width = fg.width = w; canvasH = canvas.height = fg.height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  // draw a source with "object-fit: cover" into (w,h), optionally mirrored
  function drawCover(c, src, sw, sh, w, h, flip) {
    if (!sw || !sh) return;
    const k = Math.max(w / sw, h / sh), dw = sw * k, dh = sh * k;
    c.save();
    if (flip) { c.translate(w, 0); c.scale(-1, 1); }
    c.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
    c.restore();
  }
  function loop() {
    if (!isOpen) return;
    raf = requestAnimationFrame(loop);
    measure();
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!stream || video.readyState < 2 || !vw) { ctx.fillStyle = '#02060f'; ctx.fillRect(0, 0, canvasW, canvasH); return; }
    drawCover(ctx, video, vw, vh, canvasW, canvasH, mirror);
    if (model) {
      holder.position.set(place.x, place.y, 0);
      holder.scale.setScalar(place.s);
      holder.rotation.y = place.r;
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0, canvasW, canvasH);
    }
    if (model && personFront && segReady && mask) {
      fctx.globalCompositeOperation = 'copy';
      fctx.filter = 'blur(2px)';
      drawCover(fctx, mask, mask.width || vw, mask.height || vh, canvasW, canvasH, mirror);
      fctx.filter = 'none';
      fctx.globalCompositeOperation = 'source-in';
      drawCover(fctx, video, vw, vh, canvasW, canvasH, mirror);
      fctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(fg, 0, 0);
    }
    const now = performance.now();
    if (segmentation && personFront && !segBusy && now - lastSeg > 70) {
      segBusy = true; lastSeg = now;
      segmentation.send({image: video}).catch(() => {}).finally(() => { segBusy = false; });
    }
  }

  /* ---------- gestures: move / pinch-resize / twist-rotate ---------- */
  const pts = new Map(); let gesture = null;
  const px2world = () => HALF_H * 2 / cssH;
  const clampPlace = () => {
    const halfW = HALF_H * cssW / cssH;
    place.s = Math.min(HALF_H * 2 * 2.2, Math.max(HALF_H * 2 * .15, place.s));
    place.x = Math.min(halfW * 1.1, Math.max(-halfW * 1.1, place.x));
    place.y = placement === 'stand' ? Math.min(HALF_H * .9, Math.max(-HALF_H - place.s * .9, place.y)) : Math.min(HALF_H * 1.1, Math.max(-HALF_H * 1.1, place.y));
  };
  const twoInfo = () => {
    const [a, b] = [...pts.values()];
    return {d: Math.hypot(b.x - a.x, b.y - a.y), ang: Math.atan2(b.y - a.y, b.x - a.x), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2};
  };
  stage.addEventListener('pointerdown', e => {
    if (!model) return;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    gesture = pts.size >= 2 ? {two: twoInfo(), s: place.s, r: place.r, x: place.x, y: place.y} : {x0: e.clientX, y0: e.clientY, x: place.x, y: place.y};
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !gesture) return;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const k = px2world();
    if (pts.size >= 2 && gesture.two) {
      const n = twoInfo(), g = gesture.two;
      // scale around the feet; keep the figure under the fingers' midpoint
      place.s = gesture.s * (n.d / (g.d || 1));
      place.r = gesture.r - (n.ang - g.ang) * 1.6;
      place.x = gesture.x + (n.cx - g.cx) * k;
      place.y = gesture.y - (n.cy - g.cy) * k;
    } else if (pts.size === 1 && gesture.x0 != null) {
      place.x = gesture.x + (e.clientX - gesture.x0) * k;
      place.y = gesture.y - (e.clientY - gesture.y0) * k;
    }
    clampPlace();
  });
  const endPointer = e => {
    pts.delete(e.pointerId);
    if (pts.size === 1) { const p = [...pts.values()][0]; gesture = {x0: p.x, y0: p.y, x: place.x, y: place.y}; }
    else if (!pts.size) gesture = null;
  };
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.shiftKey || e.altKey) place.r += (e.deltaY || e.deltaX) * .004;
    else place.s *= Math.exp(-e.deltaY * .0012);
    clampPlace();
  }, {passive: false});
  // iOS Safari: stop page zoom / scroll behind the modal
  ['gesturestart', 'gesturechange', 'touchmove'].forEach(ev => modal.addEventListener(ev, e => { if (!e.target.closest('.np-preview')) e.preventDefault(); }, {passive: false}));

  const hold = (btn, fn) => { // repeat while held
    let iv = 0, to = 0;
    const stop = () => { clearTimeout(to); clearInterval(iv); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); fn(); to = setTimeout(() => { iv = setInterval(fn, 60); }, 350); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
  };
  hold($('[data-bigger]'), () => { place.s *= 1.06; clampPlace(); });
  hold($('[data-smaller]'), () => { place.s /= 1.06; clampPlace(); });
  hold($('[data-rotl]'), () => { place.r -= .12; });
  hold($('[data-rotr]'), () => { place.r += .12; });
  $('[data-reset]').addEventListener('click', resetPlacement);

  /* ---------- fix to the floor (world-anchored AR) ---------- */
  const anchorBtn = $('[data-anchor]');
  const anchorMod = import('./alba-ar-anchor.js?v=20261218');
  anchorMod.then(m => m.anchoredARSupport()).then(mode => { anchorBtn.hidden = !mode; }).catch(() => {});
  anchorBtn.addEventListener('click', async () => {
    if (!model || recorder) return;
    const obj = model.children[0];          // real-size model (the camera view only rescales its wrapper)
    const keepPlacement = placement;
    close();
    try {
      const m = await anchorMod;
      const ok = await m.startAnchoredAR({object: obj, title, placement: keepPlacement});
      if (!ok) console.warn('[AR anchor] not supported on this device');
    } catch (e) { console.warn('[AR anchor]', e); }
  });

  /* ---------- top controls ---------- */
  $('[data-close]').addEventListener('click', close);
  retryBtn.addEventListener('click', () => boot());
  flipBtn.addEventListener('click', async () => {
    if (recorder) return;
    const want = facing === 'environment' ? 'user' : 'environment';
    flipBtn.disabled = true; modal.classList.add('is-switching');
    try { await startCamera(want); } catch (e) {
      try { await startCamera(facing); } catch (e2) { showOverlay(cameraErrorText(e2), {spin: false, retry: true}); }
    }
    flipBtn.disabled = false; setTimeout(() => modal.classList.remove('is-switching'), 150);
  });
  layerBtn.addEventListener('click', () => {
    personFront = !personFront;
    layerBtn.classList.toggle('is-on', personFront);
    layerBtn.setAttribute('aria-label', personFront ? t('layerMe') : t('layerModel'));
    toast(personFront ? t('layerMe') : t('layerModel'), 1400);
    if (personFront && !segmentation) { toast(t('segLoading')); initSegmentation(); }
  });
  const timers = [0, 3, 10];
  timerBtn.addEventListener('click', () => {
    timerSec = timers[(timers.indexOf(timerSec) + 1) % timers.length];
    timerLabel.textContent = timerSec ? timerSec + 's' : '';
    timerBtn.classList.toggle('is-on', !!timerSec);
  });

  /* ---------- modes & capture ---------- */
  const canRecord = () => !!(canvas.captureStream && window.MediaRecorder);
  modal.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    if (recorder || counting) return;
    mode = b.dataset.mode;
    modal.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('is-active', x === b));
    shutter.classList.toggle('is-video', mode === 'video');
    shutter.setAttribute('aria-label', mode === 'video' ? t('video') : t('photo'));
    if (mode === 'video' && !canRecord()) toast(t('videoUnavailable'));
  }));

  async function countdown() {
    if (!timerSec) return true;
    counting = true;
    for (let i = timerSec; i > 0; i--) {
      if (!isOpen || !counting) { countEl.textContent = ''; return false; }
      countEl.textContent = i; countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      await new Promise(r => setTimeout(r, 1000));
    }
    countEl.textContent = ''; counting = false;
    return isOpen;
  }
  shutter.addEventListener('click', async () => {
    if (!isOpen || !stream || !model) return;
    if (counting) { counting = false; return; }            // tap again to cancel the timer
    if (mode === 'video') {
      if (recorder) return stopRecording();
      if (!(await countdown())) return;
      return startRecording();
    }
    if (!(await countdown())) return;
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    canvas.toBlob(blob => { if (blob) showPreview(blob, 'image'); }, 'image/jpeg', .93);
  });

  function startRecording() {
    if (!canRecord()) return toast(t('videoUnavailable'));
    const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find(m => MediaRecorder.isTypeSupported?.(m));
    try {
      const out = canvas.captureStream(30);
      chunks = [];
      recorder = new MediaRecorder(out, {...(type ? {mimeType: type} : {}), videoBitsPerSecond: 6e6});
      recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        const mt = (recorder && recorder.mimeType) || type || 'video/webm';
        out.getTracks().forEach(tr => tr.stop());
        const discard = recorder._discard; recorder = null;
        modal.classList.remove('is-recording'); shutter.classList.remove('is-rec');
        ring.style.strokeDashoffset = RING_LEN; recTime.textContent = '';
        if (!discard && chunks.length) showPreview(new Blob(chunks, {type: mt.split(';')[0]}), 'video');
      };
      recorder.start(250);
      recStart = performance.now();
      modal.classList.add('is-recording'); shutter.classList.add('is-rec');
      const tick = () => {
        if (!recorder) return;
        const ms = performance.now() - recStart;
        ring.style.strokeDashoffset = RING_LEN * (1 - Math.min(1, ms / MAX_VIDEO_MS));
        const s = Math.floor(ms / 1000); recTime.textContent = '● 0:' + String(s).padStart(2, '0');
        if (ms >= MAX_VIDEO_MS) return stopRecording();
        recTimer = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { console.warn('[AR recorder]', e); recorder = null; toast(t('videoUnavailable')); }
  }
  function stopRecording(discard) {
    cancelAnimationFrame(recTimer);
    if (recorder && recorder.state !== 'inactive') { recorder._discard = !!discard; recorder.stop(); }
  }

  /* ---------- preview / save / share ---------- */
  let previewUrl = null, previewBlob = null, previewKind = '';
  const fileName = () => {
    const ext = previewKind === 'image' ? 'jpg' : (previewBlob.type.includes('mp4') ? 'mp4' : 'webm');
    return `${filePrefix}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`;
  };
  function showPreview(blob, kind) {
    closePreview();
    previewBlob = blob; previewKind = kind; previewUrl = URL.createObjectURL(blob);
    previewMedia.innerHTML = kind === 'image'
      ? `<img src="${previewUrl}" alt="">`
      : `<video src="${previewUrl}" autoplay loop playsinline controls></video>`;
    const file = new File([blob], fileName(), {type: blob.type});
    shareBtn.hidden = !(navigator.canShare && navigator.canShare({files: [file]}));
    preview.hidden = false;
    lastCapture = {blob, kind};
    thumb.style.backgroundImage = kind === 'image' ? `url("${previewUrl}")` : '';
    thumb.classList.add('has');
    thumb.classList.toggle('is-video', kind === 'video');
  }
  function closePreview() {
    preview.hidden = true;
    const v = previewMedia.querySelector('video'); if (v) v.pause();
    previewMedia.innerHTML = '';
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(previewBlob); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast(t('saved'));
  }
  $('[data-save]').addEventListener('click', async () => {
    // On phones the share sheet is the only way to put a file into the photo gallery
    const file = new File([previewBlob], fileName(), {type: previewBlob.type});
    if (isTouch && navigator.canShare?.({files: [file]})) {
      try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    download();
  });
  shareBtn.addEventListener('click', async () => {
    const file = new File([previewBlob], fileName(), {type: previewBlob.type});
    try { await navigator.share({files: [file], title: 'AlbaSpace · ' + title}); } catch (e) { if (e.name !== 'AbortError') download(); }
  });
  $('[data-retake]').addEventListener('click', closePreview);
  thumb.addEventListener('click', () => { if (lastCapture) showPreview(lastCapture.blob, lastCapture.kind); });

  /* ---------- lifecycle ---------- */
  document.addEventListener('keydown', e => {
    if (!isOpen) return;
    if (e.key === 'Escape') { if (!preview.hidden) closePreview(); else close(); }
    if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body && preview.hidden) { e.preventDefault(); shutter.click(); }
  });
  window.addEventListener('pagehide', close);
  document.addEventListener('visibilitychange', async () => {
    if (!isOpen) return;
    if (document.hidden) { stopRecording(); return; }
    const track = stream?.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') { try { await startCamera(facing); hideOverlay(); } catch (e) { showOverlay(cameraErrorText(e), {spin: false, retry: true}); } }
  });
  window.addEventListener('resize', () => { if (isOpen) { measure(); clampPlace(); } });
  return {open, close};
}
