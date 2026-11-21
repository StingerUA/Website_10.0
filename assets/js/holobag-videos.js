/**
 * Holo-bag video galleries:
 * - four vertical demonstrations: holobag-01.mp4 ... holobag-04.mp4 (9:16)
 * - six square brand examples: brand-01.mp4 ... brand-06.mp4 (1:1)
 *
 * Available clips autoplay muted while visible, pause outside the viewport,
 * and play one at a time to avoid loading all ten videos at once.
 * Missing files keep their polished placeholders.
 */
(() => {
  'use strict';

  const selectors = '[data-holobag-video], [data-holobag-brand-video]';
  const slots = document.querySelectorAll(selectors);
  if (!slots.length) return;

  const otherVideos = () => document.querySelectorAll(
    '.holo-video-frame video, .holo-brand-video-frame video'
  );

  let activeVideo = null;
  const startVideo = (video) => {
    if (activeVideo && activeVideo !== video) activeVideo.pause();
    activeVideo = video;
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {
        // Some browsers may still block autoplay; native controls remain available.
      });
    }
  };

  const stopVideo = (video) => {
    video.pause();
    if (activeVideo === video) activeVideo = null;
  };

  const visibilityObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            startVideo(video);
          } else if (activeVideo === video) {
            stopVideo(video);
          }
        });
      }, { threshold: [0, 0.25, 0.55, 0.8] })
    : null;

  slots.forEach(async (frame, index) => {
    const isBrand = frame.hasAttribute('data-holobag-brand-video');
    const path = frame.getAttribute(isBrand ? 'data-holobag-brand-video' : 'data-holobag-video');
    const validPath = isBrand
      ? new RegExp('^/assets/videos/holobag/brand-0[1-6]\\.mp4;
    if (!validPath) return;

    try {
      const response = await fetch(path, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit'
      });
      if (!response.ok || !frame.isConnected) return;

      const mime = response.headers.get('content-type') || '';
      if (mime && !mime.toLowerCase().startsWith('video/') && !/octet-stream/i.test(mime)) return;

      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.preload = 'none';
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('loop', '');
      video.setAttribute('aria-label', frame.dataset.videoLabel || 'Holo-bag video ' + (index + 1));
      video.src = path;

      video.addEventListener('play', () => {
        otherVideos().forEach(other => {
          if (other !== video) other.pause();
        });
        activeVideo = video;
      });
      video.addEventListener('pause', () => {
        if (activeVideo === video) activeVideo = null;
      });
      video.addEventListener('error', () => {
        if (visibilityObserver) visibilityObserver.unobserve(video);
        if (activeVideo === video) activeVideo = null;
        video.remove();
        frame.querySelector('.holo-video-placeholder')?.removeAttribute('hidden');
      });

      frame.querySelector('.holo-video-placeholder')?.setAttribute('hidden', '');
      frame.appendChild(video);

      if (visibilityObserver) {
        visibilityObserver.observe(video);
      } else if (index === 0) {
        // Older-browser fallback: autoplay the first available clip.
        startVideo(video);
      }
    } catch (_) {
      // Network/CDN error: retain the placeholder instead of a broken player.
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeVideo) stopVideo(activeVideo);
  });
})();
).test(path || '')
      : new RegExp('^/assets/videos/holobag/holobag-0[1-4]\\.mp4;
    if (!validPath) return;

    try {
      const response = await fetch(path, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit'
      });
      if (!response.ok || !frame.isConnected) return;

      const mime = response.headers.get('content-type') || '';
      if (mime && !/video\\//i.test(mime) && !/octet-stream/i.test(mime)) return;

      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.preload = 'none';
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('loop', '');
      video.setAttribute('aria-label', frame.dataset.videoLabel || 'Holo-bag video ' + (index + 1));
      video.src = path;

      video.addEventListener('play', () => {
        otherVideos().forEach(other => {
          if (other !== video) other.pause();
        });
        activeVideo = video;
      });
      video.addEventListener('pause', () => {
        if (activeVideo === video) activeVideo = null;
      });
      video.addEventListener('error', () => {
        if (visibilityObserver) visibilityObserver.unobserve(video);
        if (activeVideo === video) activeVideo = null;
        video.remove();
        frame.querySelector('.holo-video-placeholder')?.removeAttribute('hidden');
      });

      frame.querySelector('.holo-video-placeholder')?.setAttribute('hidden', '');
      frame.appendChild(video);

      if (visibilityObserver) {
        visibilityObserver.observe(video);
      } else if (index === 0) {
        // Older-browser fallback: autoplay the first available clip.
        startVideo(video);
      }
    } catch (_) {
      // Network/CDN error: retain the placeholder instead of a broken player.
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeVideo) stopVideo(activeVideo);
  });
})();
).test(path || '');
    if (!validPath) return;

    try {
      const response = await fetch(path, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'omit'
      });
      if (!response.ok || !frame.isConnected) return;

      const mime = response.headers.get('content-type') || '';
      if (mime && !/video\\//i.test(mime) && !/octet-stream/i.test(mime)) return;

      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.preload = 'none';
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('loop', '');
      video.setAttribute('aria-label', frame.dataset.videoLabel || 'Holo-bag video ' + (index + 1));
      video.src = path;

      video.addEventListener('play', () => {
        otherVideos().forEach(other => {
          if (other !== video) other.pause();
        });
        activeVideo = video;
      });
      video.addEventListener('pause', () => {
        if (activeVideo === video) activeVideo = null;
      });
      video.addEventListener('error', () => {
        if (visibilityObserver) visibilityObserver.unobserve(video);
        if (activeVideo === video) activeVideo = null;
        video.remove();
        frame.querySelector('.holo-video-placeholder')?.removeAttribute('hidden');
      });

      frame.querySelector('.holo-video-placeholder')?.setAttribute('hidden', '');
      frame.appendChild(video);

      if (visibilityObserver) {
        visibilityObserver.observe(video);
      } else if (index === 0) {
        // Older-browser fallback: autoplay the first available clip.
        startVideo(video);
      }
    } catch (_) {
      // Network/CDN error: retain the placeholder instead of a broken player.
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activeVideo) stopVideo(activeVideo);
  });
})();
