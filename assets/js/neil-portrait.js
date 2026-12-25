/* Neil Armstrong page: "take a photo with Neil" button -> shared full-screen AR camera.
 * Config via data attributes on [data-neil-experience]:
 *   data-model-url   (default /assets/models/neil-armstrong-plss.glb)
 *   data-file-prefix (default albaspace-neil-armstrong)
 *   data-title       (default NEIL ARMSTRONG)
 */
import {openArCamera} from './alba-ar-camera.js?v=20261225c';

const root = document.querySelector('[data-neil-experience]');
if (root) {
  const lang = (document.documentElement.lang || 'tr').slice(0, 2);
  const TXT = {
    tr: {pending: '3D model henüz yüklenmedi.', ready: '3D model hazır. Kamerayı açıp Neil Armstrong ile fotoğraf çekebilirsiniz.'},
    en: {pending: '3D model not uploaded yet.', ready: '3D model ready. Open the camera to take a photo with Neil Armstrong.'},
    ru: {pending: '3D-модель ещё не загружена.', ready: '3D-модель готова. Откройте камеру для фото с Нилом Армстронгом.'}
  }[lang] || {pending: '3D model not uploaded yet.', ready: '3D model ready.'};
  const modelUrl = root.dataset.modelUrl || '/assets/models/neil-armstrong-plss.glb';
  const viewer = root.querySelector('model-viewer');
  const availability = root.querySelector('[data-model-status]');
  const openBtn = root.querySelector('[data-open-portrait]');
  // the old in-page modal markup is no longer used
  document.getElementById('neilPortraitModal')?.remove();

  fetch(modelUrl, {method: 'HEAD', cache: 'no-store'}).then(r => {
    if (!r.ok) throw new Error('No model');
    if (viewer && !viewer.getAttribute('src')) viewer.setAttribute('src', modelUrl);
    if (availability) availability.textContent = TXT.ready;
    if (openBtn) openBtn.disabled = false;
  }).catch(() => {
    if (availability) availability.textContent = TXT.pending;
    if (openBtn) openBtn.disabled = true;
  });

  openBtn?.addEventListener('click', () => openArCamera({
    modelUrl,
    title: root.dataset.title || 'NEIL ARMSTRONG',
    filePrefix: root.dataset.filePrefix || 'albaspace-neil-armstrong',
    placement: 'stand'
  }));
}
