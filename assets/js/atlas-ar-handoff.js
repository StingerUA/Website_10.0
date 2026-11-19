(() => {
  'use strict';

  const API = 'https://api.albaspace.com.tr';
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const atlasIndex = pathSegments.findIndex(segment => segment.toLowerCase() === 'atlas');
  const slug = atlasIndex >= 0 ? String(pathSegments[atlasIndex + 1] || '').toLowerCase() : '';
  if (!/^atlas-[a-z0-9-]{1,72}$/.test(slug)) return;

  const viewer = document.querySelector('model-viewer');
  if (!viewer) return;

  let pending = false;
  let lastBlob = '';

  function authHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    try {
      const token = localStorage.getItem('albaspace_access_token') || '';
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch (_) {}
    return headers;
  }

  async function handoff() {
    const src = viewer.getAttribute('src') || '';
    // Only premium models are loaded as blob URLs. Leave public previews intact.
    if (!src.startsWith('blob:') || pending || src === lastBlob) return;
    pending = true;
    lastBlob = src;
    try {
      const response = await fetch(API + '/ar-handoff', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ slug })
      });
      if (!response.ok) throw new Error('AR handoff rejected (' + response.status + ')');
      const result = await response.json();
      let target;
      try { target = new URL(result && result.url); } catch (_) {
        throw new Error('Invalid AR handoff URL');
      }
      if (target.protocol !== 'https:' || target.origin !== API) {
        throw new Error('Unexpected AR handoff origin');
      }
      // Do not overwrite a newer model if the user navigated/changed it meanwhile.
      if ((viewer.getAttribute('src') || '') !== src) return;
      viewer.setAttribute('src', target.href);
      viewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
      viewer.dataset.arHandoffReady = 'true';
    } catch (error) {
      // Keep the already-loaded in-page 3D model working; native AR may remain
      // unavailable until the temporary handoff can be created.
      console.warn('[AlbaSpace AR] Native handoff unavailable:', error);
    } finally {
      pending = false;
    }
  }

  const observer = new MutationObserver(handoff);
  observer.observe(viewer, { attributes: true, attributeFilter: ['src'] });
  handoff();
})();
