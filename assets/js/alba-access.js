/* AlbaAccess: one answer to "may this visitor open it?" for games, apps and model pages.
 *
 *   await AlbaAccess.can('game-moon')                    true / false, shows nothing
 *   await AlbaAccess.require('game-moon', { text })      true, or a window with "sign in" / "get access" and then false
 *   await AlbaAccess.state()                             { authenticated, user, admin, items: { code: { mode, allowed } } } or null
 *   await AlbaAccess.order(['atlas-mars'], { lines })    order for the signed-in visitor + WhatsApp message
 *
 * Who may open what is decided on the server; the administrator changes it at /admin/.
 * Codes: tools/access/build_catalog.py. Works on any page, brings its own styles.
 */
(() => {
  'use strict';
  if (window.AlbaAccess) return;
  const API = 'https://api.albaspace.com.tr', PHONE = '905387781018';
  const TOKEN = 'albaspace_access_token', BACK = 'albaspace_auth_return_to', KEEP = 'alba_access_v1', KEEP_DAYS = 14;
  const T = {
    tr: { login: 'Devam etmek için giriş yap', loginText: 'Başlangıç bölümü herkese açık. Devamı Alba Space hesabı olanlar için ücretsiz.', loginBtn: 'Giriş yap veya hesap oluştur',
      buy: 'Bu bölüm erişimle açılıyor', buyText: 'WhatsApp’tan yazın, ödemeden sonra hesabınıza erişim açalım.', buyGuest: 'Önce giriş yapın: erişimi hesabınıza açıyoruz.', buyBtn: 'WhatsApp’tan yaz',
      later: 'Daha sonra', offline: 'Bağlantı kurulamadı', offlineText: 'İnternetinizi kontrol edip tekrar deneyin.', retry: 'Tekrar dene',
      hello: 'Merhaba, erişim almak istiyorum:', account: 'Hesap', order: 'Talep', loginUrl: '/account-menu.html' },
    en: { login: 'Sign in to continue', loginText: 'The beginning is open to everyone. The rest is free with an Alba Space account.', loginBtn: 'Sign in or create an account',
      buy: 'This part opens with access', buyText: 'Write to us on WhatsApp and we will open it on your account after payment.', buyGuest: 'Sign in first: we open access on your account.', buyBtn: 'Write on WhatsApp',
      later: 'Later', offline: 'No connection', offlineText: 'Check your internet and try again.', retry: 'Try again',
      hello: 'Hello, I would like to get access to:', account: 'Account', order: 'Request', loginUrl: '/eng/account-menu.html' },
    ru: { login: 'Войдите, чтобы продолжить', loginText: 'Начало открыто всем. Дальше бесплатно для тех, у кого есть аккаунт Alba Space.', loginBtn: 'Войти или создать аккаунт',
      buy: 'Эта часть открывается по доступу', buyText: 'Напишите нам в WhatsApp, и после оплаты мы откроем её на вашем аккаунте.', buyGuest: 'Сначала войдите: доступ мы открываем на ваш аккаунт.', buyBtn: 'Написать в WhatsApp',
      later: 'Позже', offline: 'Нет связи', offlineText: 'Проверьте интернет и попробуйте ещё раз.', retry: 'Попробовать ещё раз',
      hello: 'Здравствуйте, хочу получить доступ:', account: 'Аккаунт', order: 'Заявка', loginUrl: '/rus/account-menu.html' },
    ar: { login: 'سجّل الدخول للمتابعة', loginText: 'البداية مفتوحة للجميع، والباقي مجاني لمن لديه حساب في Alba Space.', loginBtn: 'تسجيل الدخول أو إنشاء حساب',
      buy: 'هذا الجزء يُفتح بإذن وصول', buyText: 'راسلنا عبر واتساب وسنفتحه في حسابك بعد الدفع.', buyGuest: 'سجّل الدخول أولًا، فنحن نفتح الوصول في حسابك.', buyBtn: 'راسلنا عبر واتساب',
      later: 'لاحقًا', offline: 'لا يوجد اتصال', offlineText: 'تحقق من الإنترنت وحاول مرة أخرى.', retry: 'حاول مرة أخرى',
      hello: 'مرحبًا، أود الحصول على إذن الوصول إلى:', account: 'الحساب', order: 'الطلب', loginUrl: '/ar/account-menu.html' }
  };
  const langOf = v => { const l = String(v || document.documentElement.lang || 'tr').slice(0, 2).toLowerCase(); return T[l] ? l : 'tr'; };

  // some apps run in a frame of our own page: sign-in and WhatsApp must open in the whole window
  const page = (() => { try { return top.location.origin === location.origin ? top : window; } catch (_) { return window; } })();

  /* ── who is here ── */
  const token = () => { try { return localStorage.getItem(TOKEN) || ''; } catch (_) { return ''; } };
  (function takeToken() {                      // after Google sign-in the token comes back in the address
    const parts = location.hash.replace(/^#/, '').split('&'), own = p => p.startsWith('access_token=') || p.startsWith(TOKEN + '=');
    const part = parts.find(own); if (!part) return;
    try { localStorage.setItem(TOKEN, decodeURIComponent(part.slice(part.indexOf('=') + 1))); } catch (_) {}
    const rest = parts.filter(p => p && !own(p));
    history.replaceState(history.state, '', location.pathname + location.search + (rest.length ? '#' + rest.join('&') : ''));
  })();
  async function call(path, options = {}) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 9000), key = token();
    try {
      return await fetch(API + path, { credentials: 'include', cache: 'no-store', signal: ctl.signal, ...options,
        headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(key ? { Authorization: 'Bearer ' + key } : {}) } });
    } finally { clearTimeout(timer); }
  }
  let asked = null;
  function state(fresh) {
    if (!asked || fresh) asked = (async () => {
      try {
        const r = await call('/api/access/me'); if (!r.ok) throw new Error('HTTP ' + r.status);
        const s = await r.json();
        try { localStorage.setItem(KEEP, JSON.stringify({ at: Date.now(), s })); } catch (_) {}
        return s;
      } catch (e) {
        asked = null;
        try {                                  // no internet: remember the last answer, games keep working
          const kept = JSON.parse(localStorage.getItem(KEEP) || 'null');
          if (kept && Date.now() - kept.at < KEEP_DAYS * 864e5) return { ...kept.s, offline: true };
        } catch (_) {}
        return null;
      }
    })();
    return asked;
  }
  const allowed = (s, code) => !!(s && s.items && s.items[code] && s.items[code].allowed);
  const can = async code => allowed(await state(), code);

  function login(back, lang) {
    try { sessionStorage.setItem(BACK, back || page.location.pathname + page.location.search + page.location.hash); } catch (_) {}
    page.location.href = T[langOf(lang)].loginUrl;
  }

  /* ── order ── */
  async function order(codes, { lines, total, lang } = {}) {
    const t = T[langOf(lang)], s = await state(); let number = 0;
    if (s && s.authenticated && codes.length) {
      try { const r = await call('/api/access/requests', { method: 'POST', body: JSON.stringify({ items: codes.map(code => ({ code })), total }) }); if (r.ok) number = (await r.json()).id; } catch (_) {}
    }
    const text = [t.hello && !lines ? t.hello : '', ...(lines || [])].filter(Boolean);
    if (s && s.authenticated) text.push('', `${t.account}: ${[s.user.name, s.user.email].filter(Boolean).join(', ')} (№${s.user.id})`);
    if (number) text.push(`${t.order}: №${number}`);
    page.location.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(text.join('\n'))}`;
  }

  /* ── window ── */
  const CSS = `:host{all:initial}*{box-sizing:border-box;margin:0}
.b{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(2,6,23,.72);font:400 16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eaf1ff}
.w{width:min(420px,100%);max-height:calc(100dvh - 40px);overflow:auto;padding:28px 24px 20px;border-radius:20px;background:#0b1433;border:1px solid #2a3b73;box-shadow:0 24px 60px rgba(0,0,0,.55);text-align:center}
h2{font-size:22px;line-height:1.25;font-weight:700;text-wrap:balance}p{margin-top:10px;color:#b9c6ea;text-wrap:pretty}
button{display:block;width:100%;min-height:50px;margin-top:12px;padding:10px 16px;border-radius:14px;border:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1.25;cursor:pointer}
.m{margin-top:22px;background:#ffc83d;color:#1a1300}.l{background:none;color:#b9c6ea}.l:hover{color:#fff}button:focus-visible{outline:3px solid #7cc4ff;outline-offset:2px}`;
  let opened = null;
  function ask({ title, text, main, onMain, lang, later, check }) {
    if (opened) opened(false);
    return new Promise(done => {
      const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), before = document.activeElement;
      root.innerHTML = `<style>${CSS}</style><div class="b"><div class="w" role="dialog" aria-modal="true" aria-labelledby="t"><h2 id="t"></h2><p></p><button class="m"></button><button class="l"></button></div></div>`;
      const box = root.querySelector('.w'), [go, no] = root.querySelectorAll('button');
      box.lang = lang; box.dir = lang === 'ar' ? 'rtl' : 'ltr';
      root.querySelector('h2').textContent = title; root.querySelector('p').textContent = text; go.textContent = main; no.textContent = later || T[lang].later;
      const end = v => { if (opened !== end) return; opened = null; document.removeEventListener('visibilitychange', again); removeEventListener('keydown', keys, true); host.remove(); if (before && before.focus) before.focus({ preventScroll: true }); done(v); };
      const again = async () => { if (!document.hidden && check && await check()) end(true); };     // signed in in another tab
      const keys = e => { e.stopPropagation(); if (e.key === 'Escape') end(false); if (e.key === 'Tab') { e.preventDefault(); (root.activeElement === go ? no : go).focus(); } };
      opened = end; go.onclick = () => onMain(end); no.onclick = () => end(false);
      document.addEventListener('visibilitychange', again); addEventListener('keydown', keys, true);
      (document.fullscreenElement || document.body).append(host); go.focus({ preventScroll: true });
    });
  }

  async function require(code, { title, text, lang, back, later, name } = {}) {
    let s = await state();
    if (allowed(s, code)) return true;
    const l = langOf(lang), t = T[l], check = async () => allowed(await state(true), code);
    if (!s) return ask({ lang: l, later, title: t.offline, text: t.offlineText, main: t.retry, check, onMain: async end => { end(await check() || await require(code, { title, text, lang, back, later, name })); } });
    const paid = s.items[code] && s.items[code].mode === 'grant';
    if (!s.authenticated) return ask({ lang: l, later, check, title: title || (paid ? t.buy : t.login), text: paid ? t.buyGuest : text || t.loginText, main: t.loginBtn, onMain: () => login(back, l) });
    return ask({ lang: l, later, check, title: t.buy, text: t.buyText, main: t.buyBtn, onMain: () => order([code], { lang: l, lines: [t.hello, name || code] }) });
  }

  window.AlbaAccess = { state, can, require, order, login, ask, lang: langOf, texts: T };
})();
