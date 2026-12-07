/* AlbaSpace homepage ISS viewer.
   Run the original ISS page in an isolated iframe so its canvas sizing,
   DOM IDs, controls and Three.js lifecycle remain identical to /iss/. */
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
  const host = hero.querySelector(':scope > .hero-image');
  if (!host) return;
  const frame = document.createElement('iframe');
  frame.className = 'home-iss-frame';
  frame.title = labels[lang] || labels.tr;
  frame.src = sourcePath + '?embed=home&v=20261207-isolated';
  frame.loading = 'eager';
  frame.allow = 'fullscreen; xr-spatial-tracking';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  const showcase = document.createElement('aside');
  showcase.className = 'home-iss-showcase';
  showcase.setAttribute('aria-label', frame.title);
  showcase.appendChild(frame);
  host.replaceWith(showcase);
})();
