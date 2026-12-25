/* Model pages that are sold (/atlas/atlas-*): shows the real model to those who may open it, the placeholder to the rest.
 * The page itself carries data-access="atlas-..." on <model-viewer>; rules live on the server (see alba-access.js). */
(() => {
  'use strict';
  const viewer = document.querySelector('model-viewer[data-access]'); if (!viewer) return;
  const code = viewer.dataset.access, LOCKED = '/assets/models/zaglushka.glb', API = 'https://api.albaspace.com.tr';
  const lang = window.AlbaAccess ? AlbaAccess.lang() : 'tr';
  const T = {
    tr: { free: 'Bu model herkese ücretsiz açık', yours: 'Bu model hesabınızda açık', guest: 'Satın aldınız mı?', login: 'Giriş yapın', guestEnd: ', model burada açılır.', locked: 'Satın aldıktan sonra model bu sayfada açılır.' },
    en: { free: 'This model is free for everyone', yours: 'This model is open on your account', guest: 'Already bought it?', login: 'Sign in', guestEnd: ' and the model opens here.', locked: 'The model opens on this page after purchase.' },
    ru: { free: 'Эта модель открыта всем бесплатно', yours: 'Эта модель открыта на вашем аккаунте', guest: 'Уже купили?', login: 'Войдите', guestEnd: ', и модель откроется здесь.', locked: 'Модель откроется на этой странице после покупки.' }
  }[lang] || {};
  const cart = document.getElementById('mvCartWrap');
  const plain = v => String(v || '').split('?')[0];

  function note(kind) {
    let p = document.querySelector('.atlas-access-note');
    if (!p) {
      p = document.createElement('p'); p.className = 'atlas-access-note';
      p.style.cssText = 'margin:14px auto 0;padding:0 16px;max-width:640px;text-align:center;font-size:16px;line-height:1.5;color:#c6d3f5';
      if (cart) cart.before(p); else (viewer.closest('.container') || viewer).after(p);
    }
    if (kind !== 'guest') { p.textContent = T[kind]; return; }
    const a = document.createElement('a'); a.href = '#'; a.textContent = T.login; a.style.cssText = 'color:#ffc83d;text-decoration:underline;text-underline-offset:3px';
    a.addEventListener('click', e => { e.preventDefault(); AlbaAccess.login(); });
    p.replaceChildren(T.guest + ' ', a, T.guestEnd);
  }

  async function check() {
    let answer;
    try {
      const key = localStorage.getItem('albaspace_access_token') || '';
      const r = await fetch(`${API}/product-access?slug=${encodeURIComponent(code)}`, { credentials: 'include', cache: 'no-store', headers: key ? { Authorization: 'Bearer ' + key } : {} });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      answer = await r.json();
    } catch (e) { console.warn('[AlbaSpace] access check failed', e); return; }     // keep what the page shows
    const open = answer.access === 'premium' && answer.model;
    const want = open ? answer.model : LOCKED;
    if (plain(viewer.getAttribute('src') || viewer.dataset.src) !== want) { delete viewer.dataset.src; viewer.setAttribute('src', want); }
    if (cart) open ? cart.style.setProperty('display', 'none', 'important') : cart.style.removeProperty('display');
    note(open ? (answer.mode === 'open' ? 'free' : 'yours') : answer.authenticated ? 'locked' : 'guest');
  }
  check();
  let left = 0;                                                // back from another tab (sign-in, WhatsApp): look again
  document.addEventListener('visibilitychange', () => { if (document.hidden) left = Date.now(); else if (Date.now() - left > 3000) check(); });
})();
