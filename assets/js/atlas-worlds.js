/* Space Atlas in all languages (texts come from the page): search, free-model filter, section tabs, "explored" stars, add to cart. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const items = $$('.aw-item'), worlds = $$('.aw-world'), tabs = $$('.aw-tab');
  const input = $('#aw-q'), freeBtn = $('.aw-free-toggle'), empty = $('#aw-empty'), root = $('.aw');
  if (!root || !items.length) return;

  /* ── search and filter ── */
  // letters of any alphabet; accents, hamza and the Arabic article do not matter
  const locale = document.documentElement.lang === 'tr' ? 'tr' : 'en';
  const fold = s => s.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/(^| )ال(?=\p{L}{2})/gu, '$1').trim();
  const index = new Map(items.map(el => {
    const world = el.closest('.aw-world'), group = el.closest('.aw-group').querySelector('h3');
    const text = fold([el.dataset.search, $('h2', world).textContent, group ? group.textContent : ''].join(' '));
    return [el, { words: text.split(' '), joined: text.replace(/ /g, '') }];
  }));
  // a typed word matches the beginning of any word; longer ones may also be written together (“turksat6a”)
  const hit = (t, w) => t.words.some(x => x.startsWith(w)) || (w.length > 3 && t.joined.includes(w));
  const apply = () => {
    const words = fold(input.value).split(' ').filter(Boolean), free = freeBtn.getAttribute('aria-pressed') === 'true';
    const active = words.length > 0 || free;
    let shown = 0;
    items.forEach(el => {
      const ok = (!free || 'free' in el.dataset) && words.every(w => hit(index.get(el), w));
      el.hidden = !ok; if (ok) shown++;
    });
    $$('.aw-group').forEach(g => { g.hidden = !g.querySelector('.aw-item:not([hidden])'); });
    worlds.forEach(w => { w.hidden = !w.querySelector('.aw-item:not([hidden])'); });
    root.classList.toggle('is-filtered', active);
    empty.hidden = !active;
    if (active) empty.textContent = shown ? root.dataset.found.replace('{n}', shown) : root.dataset.none;
  };
  input.addEventListener('input', apply);
  freeBtn.addEventListener('click', () => {
    const on = freeBtn.getAttribute('aria-pressed') !== 'true';
    freeBtn.setAttribute('aria-pressed', String(on)); apply();
  });
  $('.aw-search').addEventListener('submit', e => { e.preventDefault(); input.blur(); });
  // choosing a stop always shows that whole section again
  $$('.aw-stop, .aw-tab').forEach(a => a.addEventListener('click', () => {
    if (!root.classList.contains('is-filtered')) return;
    input.value = ''; freeBtn.setAttribute('aria-pressed', 'false'); apply();
  }));

  /* ── tabs follow the section on screen ── */
  const mark = id => tabs.forEach(t => {
    const on = t.hash === '#' + id;
    if (on === t.classList.contains('is-on')) return;
    t.classList.toggle('is-on', on);
    if (on) { t.setAttribute('aria-current', 'true'); const p = t.parentElement, a = t.getBoundingClientRect(), b = p.getBoundingClientRect(); p.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2 }); }
    else t.removeAttribute('aria-current');
  });
  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver(list => {
      list.forEach(e => e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id));
      const now = worlds.find(w => seen.has(w.id)); mark(now ? now.id : '');
    }, { rootMargin: '-35% 0px -60% 0px' });
    worlds.forEach(w => io.observe(w));
  }

  /* ── explored models get a star (kept only in this browser) ── */
  const KEY = 'alba_atlas_seen_v1';
  let seenIds = [];
  try { seenIds = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) {}
  if (!Array.isArray(seenIds)) seenIds = [];
  const paint = () => {
    items.forEach(el => el.classList.toggle('is-seen', seenIds.includes(el.dataset.id)));
    $('#aw-seen').textContent = String(items.filter(el => seenIds.includes(el.dataset.id)).length);
  };
  root.addEventListener('click', e => {
    const link = e.target.closest('.aw-link'); if (!link) return;
    const id = link.closest('.aw-item').dataset.id;
    if (!seenIds.includes(id)) { seenIds.push(id); try { localStorage.setItem(KEY, JSON.stringify(seenIds)); } catch (_) {} }
  });
  window.addEventListener('pageshow', paint); paint();

  /* ── free for everybody / opened on this account: the server knows, the administrator changes it ── */
  if (window.AlbaAccess) AlbaAccess.state().then(state => {
    if (!state || !state.items) return;
    items.forEach(el => {
      const rule = state.items['atlas-' + el.dataset.id]; if (!rule) return;
      const free = rule.mode === 'open', mine = !free && rule.allowed && state.authenticated;
      const link = $('.aw-link', el), cart = $('.aw-cart', el); let badge = $('.aw-free', el);
      if (!free && 'free' in el.dataset) link.href = root.dataset.base + '/atlas/atlas-' + el.dataset.id + '/';   // no longer a free demo
      el.toggleAttribute('data-free', free);
      if (cart) cart.hidden = free || mine;
      if (free || mine) {
        if (!badge) { badge = document.createElement('span'); badge.className = 'aw-free'; $('.aw-text', el).append(badge); }
        badge.textContent = free ? root.dataset.free : root.dataset.yours;
      } else if (badge) badge.remove();
    });
    if (root.classList.contains('is-filtered')) apply();
  });

  /* ── add to cart (same cart, ids and price as before) ── */
  const toast = name => {
    let t = $('#albaCartToast');
    if (!t) { t = document.createElement('div'); t.id = 'albaCartToast'; t.className = 'alba-cart-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = '🛒 ' + root.dataset.added.replace('{name}', name); t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), 2500);
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('.aw-cart'); if (!b) return;
    const it = { id: b.dataset.id, name: b.dataset.name, price: parseFloat(b.dataset.price) || 50, image: b.dataset.img, url: location.origin + root.dataset.base + '/atlas/' + b.dataset.id + '/', qty: 1 };
    if (window.cartManager && window.cartManager.addItem) window.cartManager.addItem(it);
    else try {
      const cart = JSON.parse(localStorage.getItem('alba_space_cart_v1') || '[]'), same = cart.find(x => x.id === it.id);
      if (same) same.qty += 1; else cart.push(it);
      localStorage.setItem('alba_space_cart_v1', JSON.stringify(cart));
      const n = cart.reduce((s, x) => s + (Number(x.qty) || 0), 0);
      $$('[data-cart-count], .cart-count').forEach(x => { x.textContent = String(n); });
    } catch (_) {}
    toast($('.aw-name', b.closest('.aw-item')).firstChild.textContent);
  });
})();
