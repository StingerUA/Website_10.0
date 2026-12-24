/* AlbaSpace: one AR button for every 3D model.
 * launchAR({src, name, title, placement, getObject}) picks the best AR of this phone by itself, without any message:
 *  - Android with ARCore in the browser: our AR, the model stands in the room (alba-ar-anchor.js, WebXR)
 *  - other Android phones: Google Scene Viewer, opened straight in AR
 *  - iPhone / iPad: Apple AR Quick Look
 *  - computers, and any phone where the above did not open: the camera with the model over it (alba-ar-camera.js)
 * Scene Viewer and Quick Look read light copies of the models: /assets/models/ar/ (made by tools/ar/build.mjs).
 */
const V = '20261225';
const NO_GOOGLE = '#alba-ar-camera', SV_KEY = 'alba-ar-google-failed', DAY = 864e5;
const isAndroid = /Android/i.test(navigator.userAgent);
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const base = new URL('../models/ar/', import.meta.url).href;

const anchorMod = import('./alba-ar-anchor.js?v=' + V);
let support;                                               // undefined = not known yet
const supportReady = Promise.race([anchorMod.then(m => m.anchoredARSupport()), new Promise(r => setTimeout(r, 2500, null))]).then(s => (support = s), () => (support = null));
let map = {};
const mapReady = fetch(base + 'map.json?v=' + V).then(r => r.ok ? r.json() : {}).then(m => { map = m; }).catch(() => {});

const store = {get() { try { return +localStorage.getItem(SV_KEY) || 0; } catch { return 0; } }, set(v) { try { v ? localStorage.setItem(SV_KEY, v) : localStorage.removeItem(SV_KEY); } catch {} }};
const fileName = src => /^(blob|data):/.test(src || '') ? '' : (src || '').split(/[?#]/)[0].split('/').pop().replace(/\.glb$/i, '');
/* light copy; a bought model arrives as blob:, then its page name tells which one it is */
function lightUrl({src, name}) {
  const key = map[fileName(src)] || map[name];
  return key ? base + key + '.glb?v=' + V : '';
}

let loaderTools = null;
async function loadGlb(url) {
  loaderTools = loaderTools || Promise.all([import('../vendor/three/addons/loaders/GLTFLoader.js'), import('../vendor/three/addons/loaders/DRACOLoader.js')]);
  const [{GLTFLoader}, {DRACOLoader}] = await loaderTools;
  const loader = new GLTFLoader(), d = new DRACOLoader();
  d.setDecoderPath(new URL('../vendor/three/draco/', import.meta.url).href); loader.setDRACOLoader(d);
  return (await loader.loadAsync(url)).scene;
}
const objectOf = (o, light) => light && lightUrl(o) ? loadGlb(lightUrl(o)) : o.getObject ? Promise.resolve(o.getObject()) : loadGlb(o.src);

async function openCamera(o) {
  const {openArCamera} = await import('./alba-ar-camera.js?v=' + V);
  const object = await objectOf(o, isAndroid || isIOS).catch(() => null);
  return openArCamera({...(object ? {object} : {modelUrl: o.src}), title: o.title, filePrefix: 'albaspace-' + (o.name || 'model'), placement: o.placement || 'float', facing: isAndroid || isIOS ? 'environment' : 'user'});
}

/* Google Scene Viewer. If it does not open, or closes at once (known fault of some Google app versions), the camera opens instead. */
let watching = null;
function openSceneViewer(o) {
  const src = lightUrl(o) || (/^https?:/.test(new URL(o.src || '', location.href).protocol) && o.src ? new URL(o.src, location.href).href : '');
  if (!src || Date.now() - store.get() < 7 * DAY) return openCamera(o);
  watching?.();
  const back = location.href.split('#')[0] + NO_GOOGLE;
  const q = new URLSearchParams({file: src, mode: 'ar_preferred', resizable: 'true', title: (o.title || 'AlbaSpace').slice(0, 58), link: location.href.split('#')[0]});
  let hiddenAt = 0, timer = 0;
  const stop = () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('hashchange', onHash); watching = null; };
  const failed = () => { stop(); store.set(Date.now()); openCamera(o); };
  const onVis = () => {
    if (document.hidden) { hiddenAt = Date.now(); clearTimeout(timer); return; }
    if (hiddenAt && Date.now() - hiddenAt < 3000) failed(); else { stop(); store.set(0); }
  };
  const onHash = () => { if (location.hash === NO_GOOGLE) { history.replaceState(history.state, '', location.href.split('#')[0]); failed(); } };
  document.addEventListener('visibilitychange', onVis); window.addEventListener('hashchange', onHash); watching = stop;
  timer = setTimeout(failed, 3500);
  const a = document.createElement('a');
  a.href = 'intent://arvr.google.com/scene-viewer/1.2?' + q + '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(back) + ';end;';
  a.click();
}

let busy = false;
export async function launchAR(o) {
  if (busy) return; busy = true; setTimeout(() => { busy = false; }, 1500);
  // keep everything synchronous when possible: the phone opens AR only right after a tap
  if (support === undefined) await supportReady;
  if (!support) { if (!isAndroid) return openCamera(o); if (!Object.keys(map).length) await mapReady; return openSceneViewer(o); }
  let ok = false;
  try {
    const {startAnchoredAR} = await anchorMod;
    ok = await startAnchoredAR({object: objectOf(o, support === 'quicklook' || !o.getObject), title: o.title, placement: o.placement, onCamera: () => openCamera({...o})});
  } catch (e) { console.warn('[AR]', e); }
  if (!ok) return isAndroid ? openSceneViewer(o) : openCamera(o);
}
window.AlbaAR = {launch: launchAR};
