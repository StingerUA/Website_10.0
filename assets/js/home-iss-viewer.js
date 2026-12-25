/* AlbaSpace homepage ISS viewer.
   A light transparent picture of the station floats over the page background first.
   The real 3D station (the /iss/ page in an isolated iframe) is loaded only after the page
   itself is ready and the block is near the screen, then it softly replaces the picture. */
(() => {
  'use strict';
  const hero = document.querySelector('body.home-page .home-main section.hero');
  if (!hero || hero.dataset.issViewerMounted === 'true') return;
  hero.dataset.issViewerMounted = 'true';
  const lang = (document.documentElement.lang || 'tr').toLowerCase().slice(0, 2);
  const sourcePath = lang === 'en' ? '/eng/iss/' : lang === 'ru' ? '/rus/iss/' : lang === 'ar' ? '/ar/iss/' : '/iss/';
  const labels = {
    tr: 'Uluslararası Uzay İstasyonu etkileşimli 3D modeli',
    en: 'Interactive International Space Station 3D model',
    ru: 'Интерактивная 3D-модель Международной космической станции',
    ar: 'نموذج ثلاثي الأبعاد تفاعلي لمحطة الفضاء الدولية'
  };
  const showcase = hero.querySelector(':scope > .home-iss-showcase');
  if (!showcase) return;
  const title = labels[lang] || labels.tr;
  showcase.setAttribute('aria-label', title);

  let frame = null;
  const mount = () => {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.className = 'home-iss-frame';
    frame.title = title;
    frame.src = sourcePath + '?embed=home&v=20261225g';
    frame.allow = 'fullscreen; xr-spatial-tracking; camera; web-share';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    showcase.appendChild(frame);
  };
  // the station says when it is really on screen; until then (or if 3D fails) the picture stays
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || !frame || event.source !== frame.contentWindow) return;
    if (event.data === 'alba-iss-ready') showcase.classList.add('is-ready');
  });

  // Without a working graphics accelerator 3D would freeze the whole page:
  // keep the floating picture there and start the 3D station only on a tap.
  const has3dAcceleration = () => {
    try {
      const probe = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!probe) return false;
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return true;
    } catch (_) { return false; }
  };
  const mountOnTap = () => {
    const open = event => {
      if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      showcase.classList.remove('is-tap');
      ['click', 'keydown'].forEach(type => showcase.removeEventListener(type, open));
      showcase.removeAttribute('role'); showcase.removeAttribute('tabindex');
      mount();
    };
    showcase.classList.add('is-tap');
    showcase.setAttribute('role', 'button'); showcase.tabIndex = 0;
    ['click', 'keydown'].forEach(type => showcase.addEventListener(type, open));
  };

  const whenNear = () => {
    if (!has3dAcceleration()) { mountOnTap(); return; }
    if (!('IntersectionObserver' in window)) { mount(); return; }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      mount();
    }, { rootMargin: '300px' });
    observer.observe(showcase);
  };
  const idle = () => ('requestIdleCallback' in window) ? requestIdleCallback(whenNear, { timeout: 2000 }) : setTimeout(whenNear, 400);
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
})();
