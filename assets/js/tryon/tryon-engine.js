/* AlbaSpace AR Try-On — shared engine for the face (glasses / caps) and hand
 * (rings) try-on apps.
 *
 *  • Camera: getUserMedia with front/rear switching, clear error messages,
 *    pause when the tab is hidden, tracks stopped on page exit.
 *  • Tracking: MediaPipe Tasks Vision (pinned version), GPU delegate with an
 *    automatic CPU fallback, one detection per NEW video frame.
 *  • Rendering: Three.js perspective camera in centimetres. The WebGL canvas
 *    has the video's aspect ratio and the same `object-fit: cover` as the
 *    video, so overlay and picture line up on every screen shape.
 *  • Light estimation from the camera picture (exposure + ambient colour).
 *  • Photo: exactly the visible crop, mirrored like the preview, saved through
 *    the share sheet on phones or as a download on desktop.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp } from './tryon-math.js';

export { THREE };

export const TASKS_VERSION = '1.4.0';
const TASKS_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}`;
const TASK_MODELS = {
  face: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  hand: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
};

/* ------------------------------------------------------------------- i18n */
const STRINGS = {
  tr: {
    starting: 'Kamera başlatılıyor…', loadingAi: 'Yapay zekâ modeli yükleniyor…', loadingItem: 'Model yükleniyor…',
    showFace: 'Yüzünüzü kameraya gösterin', showHand: 'Elinizi kameraya gösterin (elin üstü kameraya dönük)',
    ready: 'Hazır', lost: 'Takip kayboldu — kameraya geri dönün',
    errInsecure: 'Kamera yalnızca güvenli (https) bağlantıda çalışır.',
    errDenied: 'Kamera izni verilmedi. Tarayıcı ayarlarından kameraya izin verip tekrar deneyin.',
    errNoCamera: 'Kamera bulunamadı.', errBusy: 'Kamera başka bir uygulama tarafından kullanılıyor.',
    errAi: 'Yapay zekâ modeli yüklenemedi. İnternet bağlantınızı kontrol edin.', errModel: 'Model yüklenemedi',
    retry: 'Tekrar dene', save: 'Kaydet', share: 'Paylaş', cancel: 'İptal', photoTitle: 'Fotoğraf hazır',
    smaller: 'Küçült', bigger: 'Büyüt', prev: 'Önceki', next: 'Sonraki', photo: 'Fotoğraf çek', switchCam: 'Kamerayı değiştir',
    finger: 'Parmak', fingers: { index: 'İşaret parmağı', middle: 'Orta parmak', ring: 'Yüzük parmağı', little: 'Serçe parmak' }
  },
  ru: {
    starting: 'Запуск камеры…', loadingAi: 'Загрузка модели ИИ…', loadingItem: 'Загрузка модели…',
    showFace: 'Покажите лицо в камеру', showHand: 'Покажите руку в камеру (тыльной стороной)',
    ready: 'Готово', lost: 'Трекинг потерян — вернитесь в кадр',
    errInsecure: 'Камера работает только по защищённому (https) соединению.',
    errDenied: 'Нет доступа к камере. Разрешите камеру в настройках браузера и попробуйте снова.',
    errNoCamera: 'Камера не найдена.', errBusy: 'Камера занята другим приложением.',
    errAi: 'Не удалось загрузить модель ИИ. Проверьте подключение к интернету.', errModel: 'Не удалось загрузить модель',
    retry: 'Повторить', save: 'Сохранить', share: 'Поделиться', cancel: 'Отмена', photoTitle: 'Фото готово',
    smaller: 'Уменьшить', bigger: 'Увеличить', prev: 'Предыдущий', next: 'Следующий', photo: 'Сделать фото', switchCam: 'Сменить камеру',
    finger: 'Палец', fingers: { index: 'Указательный', middle: 'Средний', ring: 'Безымянный', little: 'Мизинец' }
  },
  en: {
    starting: 'Starting camera…', loadingAi: 'Loading the AI model…', loadingItem: 'Loading model…',
    showFace: 'Show your face to the camera', showHand: 'Show your hand to the camera (back of the hand)',
    ready: 'Ready', lost: 'Tracking lost — come back into view',
    errInsecure: 'The camera only works over a secure (https) connection.',
    errDenied: 'Camera access was denied. Allow the camera in your browser settings and try again.',
    errNoCamera: 'No camera found.', errBusy: 'The camera is being used by another app.',
    errAi: 'The AI model could not be loaded. Check your internet connection.', errModel: 'Model could not be loaded',
    retry: 'Try again', save: 'Save', share: 'Share', cancel: 'Cancel', photoTitle: 'Photo ready',
    smaller: 'Smaller', bigger: 'Bigger', prev: 'Previous', next: 'Next', photo: 'Take photo', switchCam: 'Switch camera',
    finger: 'Finger', fingers: { index: 'Index finger', middle: 'Middle finger', ring: 'Ring finger', little: 'Little finger' }
  }
};
export function detectLang() {
  const param = new URLSearchParams(location.search).get('lang');
  const candidates = [param, document.documentElement.lang, navigator.language];
  for (const c of candidates) {
    const l = (c || '').slice(0, 2).toLowerCase();
    if (STRINGS[l]) return l;
  }
  return 'tr';
}
export const LANG = detectLang();
export const T = STRINGS[LANG];
export const loc = (obj) => (obj && (obj[LANG] || obj.tr || obj.en)) || '';
export const DEBUG = new URLSearchParams(location.search).get('debug') || '';

/* -------------------------------------------------------------- MediaPipe */
let visionModulePromise = null;
function loadVisionModule() {
  if (!visionModulePromise) visionModulePromise = import(/* @vite-ignore */ `${TASKS_BASE}/vision_bundle.mjs`);
  return visionModulePromise;
}
/** Creates a FaceLandmarker / HandLandmarker, GPU first, CPU as fallback. */
export async function createLandmarker(kind, { cpu = false } = {}) {
  const vision = await loadVisionModule();
  const fileset = await vision.FilesetResolver.forVisionTasks(`${TASKS_BASE}/wasm`);
  const common = { runningMode: 'VIDEO' };
  const options = kind === 'face'
    ? { ...common, numFaces: 1, minFaceDetectionConfidence: 0.5, minFacePresenceConfidence: 0.5, minTrackingConfidence: 0.5 }
    : { ...common, numHands: 1, minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 };
  const Ctor = kind === 'face' ? vision.FaceLandmarker : vision.HandLandmarker;
  const delegates = cpu ? ['CPU'] : ['GPU', 'CPU'];
  let lastError = null;
  for (const delegate of delegates) {
    try {
      const task = await Ctor.createFromOptions(fileset, { ...options, baseOptions: { modelAssetPath: TASK_MODELS[kind], delegate } });
      task.__delegate = delegate;
      return task;
    } catch (error) {
      lastError = error;
      console.warn(`[TryOn] ${kind} landmarker with ${delegate} failed`, error);
    }
  }
  throw lastError || new Error('landmarker unavailable');
}

/* ------------------------------------------------------------------ models */
const gltfLoader = new GLTFLoader();
const modelCache = new Map();
/** Loads a GLB once; every call returns an independent clone. */
export function loadModel(url) {
  if (!modelCache.has(url)) {
    modelCache.set(url, new Promise((resolve, reject) => gltfLoader.load(url, (g) => resolve(g.scene), undefined, reject)));
    modelCache.get(url).catch(() => modelCache.delete(url));
  }
  return modelCache.get(url).then((scene) => scene.clone(true));
}
/** Prefetch models after the first one is shown (switching becomes instant). */
export function prefetchModels(urls) {
  const run = () => urls.forEach((u) => loadModel(u).catch(() => {}));
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 4000 }); else setTimeout(run, 1500);
}

/**
 * Wraps `object` so that its bounding box is `width` cm wide (x) and the
 * chosen point of the box sits at the origin:
 *   anchor = [ax, ay, az] with each component in {-1, 0, 1} → min / centre / max.
 */
export function normalizeModel(object, { width, anchor = [0, 0, 0], rotation = [0, 0, 0] }) {
  const inner = new THREE.Group();
  inner.add(object);
  inner.rotation.set(rotation[0] * Math.PI / 180, rotation[1] * Math.PI / 180, rotation[2] * Math.PI / 180);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const k = width / Math.max(size.x, 1e-6);
  const pick = (min, max, a) => (a < 0 ? min : a > 0 ? max : (min + max) / 2);
  const origin = new THREE.Vector3(pick(box.min.x, box.max.x, anchor[0]), pick(box.min.y, box.max.y, anchor[1]), pick(box.min.z, box.max.z, anchor[2]));
  const scaled = new THREE.Group();
  scaled.add(inner);
  scaled.scale.setScalar(k);
  scaled.position.copy(origin).multiplyScalar(-k);
  const outer = new THREE.Group();
  outer.add(scaled);
  outer.userData.size = size.multiplyScalar(k);
  return outer;
}

/** Depth-only material: hides what is behind it, draws nothing itself. */
export function occluderMaterial() {
  if (DEBUG) return new THREE.MeshBasicMaterial({ color: 0x55e2ff, transparent: true, opacity: 0.28, depthWrite: true });
  return new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true });
}

/* ------------------------------------------------------------------- app */
export class TryOnApp {
  /**
   * @param {object} o
   *   root, video, canvas — DOM elements
   *   task: 'face' | 'hand'
   *   facing: 'user' | 'environment' (initial camera)
   *   fov: assumed vertical field of view of the camera, degrees
   *   onStatus(text, kind) — UI hook
   *   onFrame(result, frame) — called for every tracked video frame
   *   synthetic(frame) — optional generator for ?debug=synthetic (no camera)
   */
  constructor(o) {
    Object.assign(this, { fov: 60, facing: 'user', ...o });
    this.stream = null; this.landmarker = null; this.running = false;
    this.lastTs = 0; this.frameSize = { width: 1280, height: 720 };
    this.lightTimer = 0; this.exposure = 1; this.targetExposure = 1;
    this.cameraCount = 0; this.cpuRetry = false;
    this.initThree();
    this.bindLifecycle();
  }

  // A fatal error (no camera, no permission, AI model missing) stays on screen:
  // later progress messages (e.g. an accessory finishing loading) must not hide it.
  status(text, kind = 'info') {
    if (this.fatal && kind !== 'error') return;
    if (this.onStatus) this.onStatus(text, kind);
  }
  fail(text) { this.fatal = true; this.running = false; if (this.onStatus) this.onStatus(text, 'error'); }

  initThree() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(this.renderer), 0.04).texture;
    pmrem.dispose();
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x3a3f4a, 0.8);
    this.key = new THREE.DirectionalLight(0xffffff, 1.6);
    this.key.position.set(20, 60, 80);
    this.scene.add(this.hemi, this.key);
    this.camera = new THREE.PerspectiveCamera(this.fov, 16 / 9, 1, 3000);
    this.camera.position.set(0, 0, 0);
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 24; this.lightCanvas.height = 16;
    this.lightCtx = this.lightCanvas.getContext('2d', { willReadFrequently: true });
  }

  /** Focal length in video pixels for the assumed field of view. */
  get focal() { return (this.frameSize.height / 2) / Math.tan((this.fov * Math.PI / 180) / 2); }

  setFrameSize(width, height) {
    if (!width || !height) return;
    this.frameSize = { width, height };
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.resizeCanvas();
  }

  resizeCanvas() {
    const { width: vw, height: vh } = this.frameSize;
    const rect = this.root.getBoundingClientRect();
    const cover = Math.max(rect.width / vw, rect.height / vh);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let k = clamp(cover * dpr, 0.5, 2);
    const longSide = Math.max(vw, vh) * k;
    if (longSide > 2560) k *= 2560 / longSide;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(vw * k), Math.round(vh * k), false);
    this.canvasScale = k;
  }

  get mirrored() { return this.facing === 'user'; }

  /* ------------------------------------------------------------ camera */
  async start() {
    this.status(T.starting, 'loading');
    if (DEBUG === 'synthetic') return this.startSynthetic();
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.fail(T.errInsecure); return false;
    }
    // Camera and AI model load in parallel; a camera problem is reported first.
    const [camera, model] = await Promise.allSettled([this.openCamera(this.facing), this.ensureLandmarker()]);
    if (camera.status === 'rejected' || camera.value !== true) {
      this.fail(camera.status === 'fulfilled' && camera.value && camera.value.error ? camera.value.error : T.errNoCamera);
      return false;
    }
    if (model.status === 'rejected') {
      console.error('[TryOn] AI model failed', model.reason);
      this.fail(T.errAi);
      return false;
    }
    this.running = true;
    this.status(this.task === 'face' ? T.showFace : T.showHand, 'hint');
    this.loop();
    return true;
  }

  async ensureLandmarker() {
    if (this.landmarker) return this.landmarker;
    this.status(T.loadingAi, 'loading');
    this.landmarker = await createLandmarker(this.task, { cpu: this.cpuRetry });
    return this.landmarker;
  }

  async openCamera(facing) {
    this.stopCamera();
    const attempts = [
      { video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: true, audio: false }
    ];
    let lastError = null;
    for (const constraints of attempts) {
      try { this.stream = await navigator.mediaDevices.getUserMedia(constraints); break; } catch (error) { lastError = error; if (error && error.name === 'NotAllowedError') break; }
    }
    if (!this.stream) {
      const name = lastError && lastError.name;
      return { error: name === 'NotAllowedError' || name === 'SecurityError' ? T.errDenied : name === 'NotReadableError' ? T.errBusy : T.errNoCamera };
    }
    const track = this.stream.getVideoTracks()[0];
    const settings = track && track.getSettings ? track.getSettings() : {};
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.cameraCount = devices.filter((d) => d.kind === 'videoinput').length;
    } catch (_) { this.cameraCount = 1; }
    // Laptop webcams report no facingMode: they face the user, so mirror them.
    this.facing = settings.facingMode || (this.cameraCount <= 1 ? 'user' : facing);
    this.root.classList.toggle('is-mirrored', this.mirrored);
    this.video.srcObject = this.stream;
    this.video.muted = true; this.video.playsInline = true;
    await new Promise((resolve) => {
      if (this.video.readyState >= 1) resolve();
      else this.video.addEventListener('loadedmetadata', resolve, { once: true });
    });
    try { await this.video.play(); } catch (_) {}
    this.setFrameSize(this.video.videoWidth, this.video.videoHeight);
    if (this.onCameraChange) this.onCameraChange({ facing: this.facing, count: this.cameraCount });
    return true;
  }

  async switchCamera() {
    const next = this.facing === 'user' ? 'environment' : 'user';
    this.running = false;
    let ok = await this.openCamera(next);
    if (ok !== true) ok = await this.openCamera(this.facing === next ? 'user' : this.facing); // fall back to the old camera
    this.lastTs = 0;
    if (this.onReset) this.onReset();
    if (ok === true) { this.running = true; this.loop(); } else this.fail(ok.error);
  }

  stopCamera() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  bindLifecycle() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.paused = true; }
      else if (this.paused) { this.paused = false; if (this.running) this.loop(); }
    });
    window.addEventListener('pagehide', () => this.stopCamera());
    const onResize = () => { this.resizeCanvas(); this.render(); };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => {
      if (this.video.videoWidth) this.setFrameSize(this.video.videoWidth, this.video.videoHeight);
      onResize();
    }, 350));
  }

  /* -------------------------------------------------------------- loop */
  // Each call starts a new generation; callbacks of an older generation (for
  // example a frame callback of a stream that was just replaced) simply stop.
  loop() {
    const gen = this.loopGen = (this.loopGen || 0) + 1;
    const step = () => {
      if (gen !== this.loopGen || !this.running || this.paused) return;
      this.processFrame();
      this.requestNext(step);
    };
    this.requestNext(step);
  }

  requestNext(fn) {
    if (this.video.requestVideoFrameCallback) this.video.requestVideoFrameCallback(() => fn());
    else requestAnimationFrame(fn);
  }

  processFrame() {
    const video = this.video;
    if (video.readyState < 2 || !video.videoWidth) return;
    if (video.videoWidth !== this.frameSize.width || video.videoHeight !== this.frameSize.height) this.setFrameSize(video.videoWidth, video.videoHeight);
    if (video.currentTime === this.lastVideoTime && !video.requestVideoFrameCallback) return;
    this.lastVideoTime = video.currentTime;
    let ts = performance.now();
    if (ts <= this.lastTs) ts = this.lastTs + 1;
    this.lastTs = ts;
    let result = null;
    try {
      result = this.landmarker.detectForVideo(video, ts);
    } catch (error) {
      console.error('[TryOn] detection failed', error);
      if (this.landmarker.__delegate === 'GPU' && !this.cpuRetry) {
        this.cpuRetry = true; this.running = false;
        try { this.landmarker.close(); } catch (_) {}
        this.landmarker = null;
        this.ensureLandmarker().then(() => { this.running = true; this.loop(); }).catch(() => this.fail(T.errAi));
      }
      return;
    }
    this.estimateLight(ts);
    this.onFrame(result, { ...this.frameSize, focal: this.focal, t: ts / 1000 });
    this.render();
  }

  /* Ambient light from the picture: darker room → darker accessory. */
  estimateLight(ts) {
    if (ts - this.lightTimer < 450) return;
    this.lightTimer = ts;
    try {
      this.lightCtx.drawImage(this.video, 0, 0, 24, 16);
      const d = this.lightCtx.getImageData(0, 0, 24, 16).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; r /= n * 255; g /= n * 255; b /= n * 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      this.targetExposure = clamp(0.55 + lum * 1.1, 0.6, 1.35);
      const m = Math.max(r, g, b, 1e-3);
      this.hemi.color.setRGB(0.55 + 0.45 * r / m, 0.55 + 0.45 * g / m, 0.55 + 0.45 * b / m);
    } catch (_) {}
  }

  render() {
    this.exposure += (this.targetExposure - this.exposure) * 0.15;
    this.renderer.toneMappingExposure = this.exposure;
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Converts a similarity pose (pixels, from similarityTransform on
   * camera-space image points) into a centimetre pose for the 3D camera.
   * Writes the result into `object.matrix` (object.matrixAutoUpdate = false).
   */
  applyPose(object, pose, frame) {
    const s = Math.max(pose.s, 1e-6);
    const depth = frame.focal / s;
    object.matrix.compose(
      new THREE.Vector3(pose.t[0] / s, pose.t[1] / s, -depth),
      new THREE.Quaternion(pose.q[0], pose.q[1], pose.q[2], pose.q[3]),
      new THREE.Vector3(1, 1, 1)
    );
    object.matrixWorldNeedsUpdate = true;
  }

  /* ------------------------------------------------------------- photo */
  /** Returns a JPEG blob of exactly what the user sees (crop + mirror). */
  async capture() {
    this.render();
    const rect = this.root.getBoundingClientRect();
    const { width: vw, height: vh } = this.frameSize;
    const cover = Math.max(rect.width / vw, rect.height / vh);
    const cropW = rect.width / cover, cropH = rect.height / cover;
    const cropX = (vw - cropW) / 2, cropY = (vh - cropH) / 2;
    const k = this.canvasScale || 1;
    const outScale = clamp(k, 1, 2);
    const out = document.createElement('canvas');
    out.width = Math.round(cropW * outScale); out.height = Math.round(cropH * outScale);
    const ctx = out.getContext('2d');
    ctx.save();
    if (this.mirrored) { ctx.translate(out.width, 0); ctx.scale(-1, 1); }
    if (this.syntheticBackground) this.syntheticBackground(ctx, out.width, out.height);
    else ctx.drawImage(this.video, cropX, cropY, cropW, cropH, 0, 0, out.width, out.height);
    ctx.drawImage(this.canvas, cropX * k, cropY * k, cropW * k, cropH * k, 0, 0, out.width, out.height);
    ctx.restore();
    return new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.92));
  }

  /* --------------------------------------------- synthetic debug input */
  startSynthetic() {
    const [w, h] = (new URLSearchParams(location.search).get('frame') || '720x1280').split('x').map(Number);
    this.facing = new URLSearchParams(location.search).get('facing') || this.facing;
    this.root.classList.toggle('is-mirrored', this.mirrored);
    this.root.classList.add('is-synthetic');
    this.setFrameSize(w, h);
    this.running = true;
    this.syntheticBackground = (ctx, cw, ch) => { const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#2b3a55'); g.addColorStop(1, '#10151f'); ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); };
    const start = performance.now();
    const tick = () => {
      if (!this.running) return;
      const now = performance.now();
      const t = (now - start) / 1000;
      const result = this.synthetic({ ...this.frameSize, t });
      this.onFrame(result, { ...this.frameSize, focal: this.focal, t: now / 1000 });
      this.render();
      this.syntheticHandle = requestAnimationFrame(tick);
    };
    this.status(this.task === 'face' ? T.showFace : T.showHand, 'hint');
    tick();
    return true;
  }
}

/* ------------------------------------------------------------- photo UI */
/** Shows the photo preview dialog; saving uses the share sheet when possible. */
export function showPhotoPreview(blob, { filename, dialog, image, saveBtn, cancelBtn }) {
  const url = URL.createObjectURL(blob);
  image.src = url;
  dialog.hidden = false;
  const file = new File([blob], filename, { type: 'image/jpeg' });
  const canShare = navigator.canShare && navigator.canShare({ files: [file] });
  saveBtn.textContent = canShare ? T.share : T.save;
  const close = () => { dialog.hidden = true; URL.revokeObjectURL(url); saveBtn.onclick = null; cancelBtn.onclick = null; };
  cancelBtn.onclick = close;
  saveBtn.onclick = async () => {
    if (canShare) {
      try { await navigator.share({ files: [file], title: 'Alba Space AR' }); close(); return; } catch (error) { if (error && error.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(close, 400);
  };
}

/* The first product is open to everyone, the rest after sign-in or access (the site decides, see alba-access.js). */
export function guardItems(tryon, count, code, free = 1) {
  let busy = false;
  return async (step) => {
    const next = (tryon.index + step + count) % count;
    if (next >= free && window.AlbaAccess) {
      if (busy) return; busy = true;
      const ok = await window.AlbaAccess.require(code, { name: document.title });
      busy = false; if (!ok) return;
    }
    tryon.setItem(next);
  };
}
