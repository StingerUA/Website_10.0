/* AlbaSpace homepage ISS orbital viewer.
   Reuses the exact interactive ISS component from the localized ISS page. */
(() => {
  'use strict';
  const hero = document.querySelector('body.home-page .home-main section.hero');
  if (!hero || hero.dataset.issViewerMounted === 'true') return;
  hero.dataset.issViewerMounted = 'true';
  const lang = (document.documentElement.lang || 'tr').toLowerCase().slice(0, 2);
  const sourcePath = lang === 'en' ? '/eng/iss/' : lang === 'ru' ? '/rus/iss/' : lang === 'ar' ? '/ar/iss/' : '/iss/';
  const messages = {
    tr: {loading:'ISS görüntüleyicisi yükleniyor…', error:'ISS görüntüleyicisi yüklenemedi.', link:'ISS sayfasını aç'},
    en: {loading:'Loading the ISS viewer…', error:'The ISS viewer could not be loaded.', link:'Open the ISS page'},
    ru: {loading:'Загрузка просмотрщика МКС…', error:'Не удалось загрузить просмотрщик МКС.', link:'Открыть страницу МКС'},
    ar: {loading:'جارٍ تحميل عارض محطة الفضاء…', error:'تعذر تحميل عارض المحطة.', link:'افتح صفحة المحطة'}
  };
  const text = messages[lang] || messages.tr;
  const host = hero.querySelector(':scope > .hero-image');
  if (!host) return;
  const showcase = document.createElement('aside');
  showcase.className = 'home-iss-showcase';
  showcase.setAttribute('aria-label', lang === 'ru' ? 'Интерактивная 3D-модель МКС' : lang === 'en' ? 'Interactive ISS 3D viewer' : lang === 'ar' ? 'عارض محطة الفضاء ثلاثي الأبعاد' : 'ISS etkileşimli 3D görüntüleyici');
  const status = document.createElement('p');
  status.className = 'home-iss-load-status';
  status.setAttribute('role', 'status');
  status.textContent = text.loading;
  showcase.appendChild(status);
  host.replaceWith(showcase);

  function loadScript(src, ready) {
    if (ready && ready()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const absolute = new URL(src, location.href).href;
      const existing = Array.from(document.scripts).find(script => script.src === absolute);
      if (existing) {
        if (ready && ready()) return resolve();
        existing.addEventListener('load', resolve, {once:true});
        existing.addEventListener('error', reject, {once:true});
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(script);
    });
  }

  async function mount() {
    const response = await fetch(sourcePath, {credentials:'same-origin', cache:'no-cache'});
    if (!response.ok) throw new Error('ISS page returned HTTP ' + response.status);
    const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
    const audio = parsed.querySelector('[data-alba-audio-guide]');
    const viewer = parsed.querySelector('#iss-orbital-explorer');
    const picker = parsed.querySelector('.iss-module-picker-outside');
    if (!viewer || !picker) throw new Error('ISS viewer markup was not found');
    showcase.replaceChildren();
    if (audio) showcase.appendChild(document.importNode(audio, true));
    showcase.appendChild(document.importNode(viewer, true));
    showcase.appendChild(document.importNode(picker, true));
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', () => !!window.THREE);
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', () => !!(window.THREE && THREE.GLTFLoader));
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js', () => !!(window.THREE && THREE.DRACOLoader));
    await loadScript('/assets/js/iss-orbital-explorer.js?v=20261203-parse-fix', () => !!(document.getElementById('iss-orbital-explorer')?.dataset.initialized === 'true'));
  }
  mount().catch(error => {
    console.error('[AlbaSpace homepage] ISS viewer failed to initialize:', error);
    const fallback = document.createElement('div');
    fallback.className = 'home-iss-load-error';
    const message = document.createElement('p');
    message.textContent = text.error;
    const link = document.createElement('a');
    link.href = sourcePath;
    link.textContent = text.link + ' ↗';
    fallback.append(message, link);
    showcase.replaceChildren(fallback);
  });
})();
