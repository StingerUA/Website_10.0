/**
 * Holo-bag video galleries:
 * - four vertical demonstrations: holobag-01.mp4 ... holobag-04.mp4 (9:16)
 * - six square brand examples: brand-01.mp4 ... brand-06.mp4 (1:1)
 *
 * A real HTML5 player is created only after the matching MP4 is available.
 * Missing files keep their polished placeholders; no broken video icons appear.
 */
(() => {
  'use strict';

  const selectors = '[data-holobag-video], [data-holobag-brand-video]';
  const slots = document.querySelectorAll(selectors);
  if (!slots.length) return;

  const otherVideos = () => document.querySelectorAll(
    '.holo-video-frame video, .holo-brand-video-frame video'
  );

  slots.forEach(async (frame, index) => {
    const isBrand = frame.hasAttribute('data-holobag-brand-video');
    const path = frame.getAttribute(isBrand ? 'data-holobag-brand-video' : 'data-holobag-video');
    const validPath = isBrand
      ? /^\/assets\/videos\/holobag\/brand-0[1-6]\.mp4$/.test(path || '')
      : /^\/assets\/videos\/holobag\/holobag-0[1-4]\.mp4$/.test(path || '');
    if (!validPath) return;

    try {
      const response = await fetch(path, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit'
      });
      if (!response.ok || !frame.isConnected) return;

      const mime = response.headers.get('content-type') || '';
      if (mime && !/video\//i.test(mime) && !/octet-stream/i.test(mime)) return;

      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-label', frame.dataset.videoLabel || 'Holo-bag video ' + (index + 1));
      video.src = path;
      video.addEventListener('play', () => {
        otherVideos().forEach(other => {
          if (other !== video) other.pause();
        });
      });
      video.addEventListener('error', () => {
        video.remove();
        frame.querySelector('.holo-video-placeholder')?.removeAttribute('hidden');
      });

      frame.querySelector('.holo-video-placeholder')?.setAttribute('hidden', '');
      frame.appendChild(video);
    } catch (_) {
      // Network/CDN error: retain the placeholder instead of a broken player.
    }
  });
})();
