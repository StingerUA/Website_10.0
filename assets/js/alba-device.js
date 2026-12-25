/* AlbaSpace: how strong are this phone / computer and its internet?
 * deviceTier() -> 'high' | 'normal'     (recent iPhones, flagship Android phones, computers with a real graphics card = 'high')
 * netTier()    -> 'fast' | 'slow' | 'unknown'   (what the browser tells; the real speed is measured while the file arrives)
 * fetchFast(url, {limit, size, onProgress}) -> ArrayBuffer, or throws Error('slow') as soon as it is clear that the file would take too long
 * hdAllowed() / hdFailed() / hdGuard() remember a phone on which the heavy version did not work
 * ?hd=1 forces the heavy version, ?hd=0 the simple one (for checking).
 */
const q = new URLSearchParams(location.search).get('hd');
export const forced = q === '1' ? true : q === '0' ? false : null;
const ua = navigator.userAgent;
export const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/i.test(ua);

let info = null;
function gpu() {
  if (info) return info;
  info = {name: '', tex: 0};
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2');
    if (gl) {
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      info = {name: String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''), tex: gl.getParameter(gl.MAX_TEXTURE_SIZE)};
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {}
  return info;
}

let tier = '';
export function deviceTier() {
  if (forced !== null) return forced ? 'high' : 'normal';
  return tier || (tier = measure());
}
function measure() {
  const g = gpu(), n = g.name, dpr = window.devicePixelRatio || 1;
  if (!g.tex || g.tex < 8192) return 'normal';
  const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
  if (isIOS) {
    // Safari hides the model, but every recent iPhone has its own screen: 390 pt and wider at 3x (12-16e, 14 Pro ... 18 Pro Max, Air).
    // 414 x 896 is the old XR / 11 / XS Max family.
    if (/iPad/.test(ua) || a >= 700) return a >= 820 ? 'high' : 'normal';
    return dpr >= 3 && a >= 390 && !(a === 414 && b === 896) ? 'high' : 'normal';
  }
  const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
  if (isAndroid) {
    if ((mem && mem < 8) || (cores && cores < 8)) return 'normal';
    let m;
    if ((m = /Adreno[^0-9]*(\d{3})/i.exec(n))) { const v = +m[1]; return (v >= 650 && v < 700) || (v >= 725 && v < 800) || v >= 825 ? 'high' : 'normal'; }
    if (/Immortalis|Xclipse|Mali-G(78|710|715|720|725|9\d\d)|PowerVR.*DXT/i.test(n)) return 'high';
    return 'normal';
  }
  if (/SwiftShader|llvmpipe|softpipe|Basic Render|Microsoft Basic|VMware|VirtualBox/i.test(n)) return 'normal';
  if ((mem && mem < 8) || (cores && cores < 4)) return 'normal';
  if (/Intel/i.test(n) && !/Iris|Arc|Xe/i.test(n)) return 'normal';      // office laptops with HD / UHD Graphics
  return 'high';
}

let measured = '';                                             // real speed, known after the first heavy file on this page
export function netTier() {
  if (forced) return 'fast';
  if (measured) return measured;
  const c = navigator.connection;
  if (!c) return 'unknown';
  if (c.saveData || /(^|-)[23]g$/.test(c.effectiveType || '')) return 'slow';
  if (c.downlink && c.downlink < 1.2) return 'slow';          // a rough first guess of the browser; the true speed is measured in fetchFast
  return c.downlink ? 'fast' : 'unknown';
}

/* ---------- a phone on which the heavy version crashed or was too slow gets the simple one for a month ---------- */
const OFF = 'alba-hd-off', TRY = 'alba-hd-try', MONTH = 30 * 864e5;
const st = {get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} }};
export function hdFailed() { st.del(TRY); if (!forced) st.set(OFF, Date.now()); }
export function hdAllowed() {
  if (forced !== null) return forced;
  if (Date.now() - (+st.get(OFF) || 0) < MONTH) return false;
  return deviceTier() === 'high' && netTier() !== 'slow';
}
if (st.get(TRY)) hdFailed();      // the page died last time while it was opening a heavy model
/* call before the heavy work; the returned function says "all went well" */
export function hdGuard() {
  st.set(TRY, Date.now());
  const done = () => { st.del(TRY); removeEventListener('pagehide', done); document.removeEventListener('visibilitychange', done); };
  addEventListener('pagehide', done); document.addEventListener('visibilitychange', done);     // leaving the page is not a crash
  return done;
}

export async function fetchFast(url, {limit = 14, size = 0, signal, onProgress} = {}) {
  const ctl = new AbortController(), stop = () => ctl.abort(); signal?.addEventListener('abort', stop);
  const t0 = performance.now(), late = setTimeout(stop, 6000);          // no answer at all
  let slow = false;
  try {
    const r = await fetch(url, {signal: ctl.signal});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    clearTimeout(late);
    const total = size || +r.headers.get('content-length') || 0, reader = r.body.getReader(), parts = [];
    let got = 0, t1 = performance.now();
    const check = setInterval(() => {
      if (forced || !total) return;
      const s = (performance.now() - t1) / 1000; if (s < 1.6) return;
      const left = (total - got) / Math.max(got / s, 1);
      if (s + left > limit && left > 3) { slow = true; stop(); }
    }, 300);
    try {
      for (;;) { const {done, value} = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(total ? got / total : 0); }
    } finally { clearInterval(check); }
    if (got > 3e6) measured = 'fast';
    const out = new Uint8Array(got); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
    return out.buffer;
  } catch (e) {
    if (slow || (ctl.signal.aborted && !signal?.aborted)) { measured = 'slow'; throw new Error('slow after ' + Math.round(performance.now() - t0) + ' ms'); }
    throw e;
  } finally { clearTimeout(late); signal?.removeEventListener('abort', stop); }
}
