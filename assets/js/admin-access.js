/* Administrator's section. Every action is checked again on the server (cloudflare-worker/access-backend.js). */
(() => {
  'use strict';
  const API = 'https://api.albaspace.com.tr/api/admin/access/';
  const view = document.getElementById('view'), tabs = document.querySelector('.tabs'), badge = document.querySelector('.count'), toastBox = document.getElementById('toast');
  const GROUPS = [['book', 'Книга'], ['game', 'Игры'], ['app', 'Приложения'], ['kahramanlar', 'Модели: герои и первые шаги'], ['turk-uydulari', 'Модели: спутники Турции'], ['gezegenler', 'Модели: планеты'], ['mars', 'Модели: миссии на Марс'], ['teleskoplar', 'Модели: телескопы'], ['diger', 'Модели: другие']];
  const SIGN = { book: '📖', game: '🎮', app: '📱', model: '🛰️' };
  const MODE = { open: 'Всем', login: 'Вошедшим', grant: 'По доступу' };
  const SOURCE = { sale: 'оплачено', gift: 'подарок', earlier: 'было раньше' };
  let items = [], files = {}, how = { source: 'sale', note: '' };

  /* ── helpers ── */
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
    n.append(...kids.flat().filter(k => k != null && k !== false)); return n;
  };
  const by = code => items.find(i => i.code === code), title = code => by(code) ? by(code).title.ru : code;
  const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
  const when = s => s ? new Date(s * 1000).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', ...(new Date(s * 1000).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) : '';
  const since = v => { const d = new Date(String(v || '').replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const contact = u => [u.email, u.username ? '@' + u.username : ''].filter(Boolean).join(' · ') || 'без почты';
  const face = u => u.avatar && /^(https:\/\/|\/)/.test(u.avatar) ? el('img', { className: 'face', src: u.avatar, alt: '', referrerPolicy: 'no-referrer', onerror: e => e.target.replaceWith(face({ name: u.name })) }) : el('span', { className: 'face', ariaHidden: 'true' }, (u.name || '?').trim().charAt(0).toUpperCase());
  let toastTimer;
  function toast(text, undo) {
    toastBox.replaceChildren(text, undo ? el('button', { type: 'button', onclick: () => { toastBox.classList.remove('show'); undo(); } }, 'Вернуть') : '');
    toastBox.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastBox.classList.remove('show'), undo ? 7000 : 3500);
  }
  const PROBLEM = { AUTH_REQUIRED: 'Вы вышли из аккаунта. Войдите снова.', ADMIN_ONLY: 'Нужен аккаунт администратора.', ALREADY_HANDLED: 'Эта заявка уже обработана.', USER_NOT_FOUND: 'Такого аккаунта нет.',
    PERSONAL_APP: 'Не загружено: это личная версия, внутри неё ключ вашего робота. Нужен файл ALBA-Go2-Kontrol.apk для покупателей.', TRIAL_APP: 'Не загружено: это пробная версия с временной подписью. Для продажи нужна версия с постоянной подписью.',
    UNPACK_FIRST: 'Это архив. Распакуйте его и выберите файл .apk внутри.', NOT_AN_APP: 'Это не приложение для Android, или файл скачался не полностью.', TOO_LARGE: 'Файл больше 60 МБ.' };
  async function api(path, body) {
    let key = ''; try { key = localStorage.getItem('albaspace_access_token') || ''; } catch (_) {}
    let r;
    try {
      r = await fetch(API + path, { method: body ? 'POST' : 'GET', credentials: 'include', cache: 'no-store', body: body && JSON.stringify(body),
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(key ? { Authorization: 'Bearer ' + key } : {}) } });
    } catch (_) { throw Object.assign(new Error('Нет связи с сервером. Проверьте интернет.'), { status: 0 }); }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(PROBLEM[data.error] || `Не получилось (${data.error || r.status}).`), { status: r.status });
    return data;
  }
  /* the app's file goes up as it is, with progress: it is large and the connection may be slow */
  const sendFile = (code, file, progress) => new Promise((done, fail) => {
    let key = ''; try { key = localStorage.getItem('albaspace_access_token') || ''; } catch (_) {}
    const x = new XMLHttpRequest(), lost = () => fail(new Error('Связь прервалась, файл не загружен. Попробуйте ещё раз.'));
    x.open('POST', API + 'file?item=' + encodeURIComponent(code)); x.withCredentials = true; x.responseType = 'json';
    x.setRequestHeader('Content-Type', 'application/octet-stream'); if (key) x.setRequestHeader('Authorization', 'Bearer ' + key);
    x.upload.onprogress = e => { if (e.lengthComputable) progress(Math.floor(e.loaded / e.total * 100)); };
    x.onerror = x.onabort = lost;
    x.onload = () => { const d = x.response || {}; if (x.status === 200 && d.file) done(d.file); else fail(new Error(PROBLEM[d.error] || `Не получилось (${d.error || x.status}).`)); };
    x.send(file);
  });
  const failed = e => { console.warn(e); toast(e.message); };
  const broken = (e, again) => view.replaceChildren(el('div', { className: 'gate' }, el('h2', {}, 'Не загрузилось'), el('p', {}, e.message), el('button', { className: 'btn', type: 'button', onclick: again }, 'Попробовать ещё раз')));
  const orders = n => { badge.textContent = n; badge.hidden = !n; };
  const picture = item => item.img ? el('img', { src: item.img, alt: '', loading: 'lazy' }) : el('span', { className: 'sign', ariaHidden: 'true' }, SIGN[item.kind]);
  const grouped = list => GROUPS.map(([id, name]) => [name, list.filter(i => (i.kind === 'model' ? i.group : i.kind) === id)]).filter(g => g[1].length);

  /* ── people ── */
  let query = '', peopleTimer, turn = 0;
  function people() {
    const list = el('ul', { className: 'rows' }), info = el('p', { className: 'hint', style: 'margin-top:12px' });
    const load = async () => {
      const mine = ++turn;
      try {
        const { users } = await api('users?q=' + encodeURIComponent(query)); if (mine !== turn) return;
        info.textContent = query ? '' : 'Сначала новые аккаунты.';
        list.replaceChildren(...users.map(u => el('li', {}, el('a', { className: 'person', href: '#user=' + u.id }, face(u), el('span', { className: 'who' }, el('b', {}, u.name || 'Без имени'), el('span', {}, contact(u))),
          el('span', { className: 'has' }, u.grants ? plural(u.grants, 'доступ', 'доступа', 'доступов') : 'нет доступов')))));
        if (!users.length) list.replaceChildren(el('li', { className: 'none' }, 'Никого не нашлось. Человек должен хотя бы раз войти на сайт.'));
      } catch (e) { if (mine === turn) broken(e, people); }
    };
    view.replaceChildren(el('input', { className: 'find', type: 'search', value: query, placeholder: 'Имя, почта или логин', ariaLabel: 'Найти человека', autocomplete: 'off',
      oninput: e => { query = e.target.value.trim(); clearTimeout(peopleTimer); peopleTimer = setTimeout(load, 250); } }), info, list);
    load();
  }

  /* ── one person ── */
  async function person(id) {
    let data; view.replaceChildren(el('p', { className: 'wait' }, 'Загружаю…'));
    try { data = await api('user?id=' + id); } catch (e) { return broken(e, () => person(id)); }
    if (location.hash !== '#user=' + id) return;
    const u = data.user; let own = new Map(data.grants.map(g => [g.code, g]));
    const box = el('div');
    const change = async (action, codes, undoable = true) => {
      try {
        const r = await api(action, { userId: u.id, items: codes, source: how.source, note: how.note });
        own = new Map(r.grants.map(g => [g.code, g])); draw();
        const what = codes.length === 1 ? `«${title(codes[0])}»` : plural(codes.length, 'позиция', 'позиции', 'позиций');
        toast(action === 'grant' ? `Открыто: ${what}` : `Закрыто: ${what}`, undoable ? () => change(action === 'grant' ? 'revoke' : 'grant', codes, false) : null);
      } catch (e) { failed(e); draw(); }
    };
    const line = item => {
      const g = own.get(item.code), free = item.mode === 'open', login = item.mode === 'login';
      const sub = g ? [SOURCE[g.source], when(g.granted_at), g.note].filter(Boolean).join(' · ') : free ? 'открыто всем' : login ? 'после демо открыта всем вошедшим' : 'нет доступа';
      return el('li', { className: 'item' }, picture(item), el('span', { className: 'name' }, el('b', {}, item.title.ru), el('span', {}, sub)),
        el('button', { className: 'switch', type: 'button', role: 'switch', ariaChecked: String(!!g), ariaLabel: item.title.ru, onclick: e => { e.currentTarget.disabled = true; change(g ? 'revoke' : 'grant', [item.code]); } }));
    };
    const draw = () => {
      const models = items.filter(i => i.kind === 'model' && i.mode !== 'open'), missing = models.filter(i => !own.has(i.code)), held = models.filter(i => own.has(i.code));
      const sections = grouped(items).map(([name, list]) => {
        const n = list.filter(i => own.has(i.code)).length;
        return [el('h3', {}, name, el('small', {}, `${n} из ${list.length}`)), el('ul', { className: 'grid' }, list.map(line))];
      });
      const first = sections.findIndex(s => s[0].textContent.startsWith('Модели'));
      sections.splice(first, 0, [el('h3', {}, 'Все платные модели', el('small', {}, `${held.length} из ${models.length}`)), el('div', { className: 'all' },
        el('button', { className: 'btn', type: 'button', disabled: !missing.length, onclick: () => change('grant', missing.map(i => i.code)) }, missing.length ? 'Открыть все модели' : 'Все модели открыты'),
        held.length ? el('button', { className: 'btn ghost', type: 'button', onclick: () => change('revoke', held.map(i => i.code)) }, 'Закрыть все') : null)]);
      const y = scrollY; box.replaceChildren(...sections.flat()); scrollTo({ top: y, behavior: 'instant' });
    };
    const seg = el('span', { className: 'seg', role: 'group', ariaLabel: 'Почему открываете' });
    const paint = () => seg.replaceChildren(...[['sale', 'Оплата'], ['gift', 'Подарок']].map(([v, n]) => el('button', { type: 'button', ariaPressed: String(how.source === v), onclick: () => { how.source = v; paint(); } }, n)));
    paint();
    const waiting = data.requests.filter(r => r.status === 'new');
    view.replaceChildren(
      el('a', { className: 'hint', href: '#people' }, '← Все люди'),
      el('div', { className: 'head' }, face(u), el('span', { className: 'who' }, el('h2', {}, u.name || 'Без имени'), el('span', {}, contact(u)), el('span', {}, [`№${u.id}`, since(u.created_at) && `на сайте с ${since(u.created_at)}`].filter(Boolean).join(' · ')))),
      data.admin ? el('p', { className: 'hint', style: 'margin-bottom:14px' }, 'Это администратор: ему открыто всё, переключатели на него не влияют.') : '',
      waiting.length ? el('p', { style: 'margin-bottom:14px' }, el('a', { href: '#orders' }, `Ждёт ответа: ${plural(waiting.length, 'заявка', 'заявки', 'заявок')}`)) : '',
      el('div', { className: 'how' }, el('span', {}, 'Открываю как'), seg, el('input', { type: 'text', maxLength: 200, value: how.note, placeholder: 'Заметка для себя', ariaLabel: 'Заметка для себя', oninput: e => { how.note = e.target.value; } })), box);
    draw(); view.focus({ preventScroll: true }); scrollTo(0, 0);
  }

  /* ── orders ── */
  async function ordersView(done = false) {
    view.replaceChildren(el('p', { className: 'wait' }, 'Загружаю…'));
    let list; try { list = (await api('requests' + (done ? '?status=done' : ''))).requests; } catch (e) { return broken(e, () => ordersView(done)); }
    if (location.hash !== '#orders') return;
    if (!done) orders(list.length);
    const act = async (r, action, buttons) => {
      buttons.forEach(b => { b.disabled = true; });
      try { await api('request', { id: r.id, action }); toast(action === 'approve' ? `Заявка №${r.id}: доступ открыт` : `Заявка №${r.id} отклонена`); ordersView(); } catch (e) { failed(e); ordersView(); }
    };
    view.replaceChildren(
      el('span', { className: 'seg', role: 'group', ariaLabel: 'Какие заявки' }, el('button', { type: 'button', ariaPressed: String(!done), onclick: () => ordersView() }, 'Новые'), el('button', { type: 'button', ariaPressed: String(done), onclick: () => ordersView(true) }, 'Обработанные')),
      el('ul', { className: 'rows' }, list.length ? list.map(r => {
        const buttons = [];
        if (!done) buttons.push(el('button', { className: 'btn', type: 'button', onclick: () => act(r, 'approve', buttons) }, 'Оплачено, открыть'), el('button', { className: 'btn ghost', type: 'button', onclick: () => act(r, 'decline', buttons) }, 'Отклонить'));
        return el('li', { className: 'order' }, el('h2', {}, `№${r.id}`, r.total ? ` на ${r.total} TL` : ''), el('p', { className: 'hint' }, when(r.created_at)),
          el('a', { className: 'person', href: '#user=' + r.user_id }, face(r), el('span', { className: 'who' }, el('b', {}, r.name || 'Без имени'), el('span', {}, contact(r)))),
          el('ul', {}, r.items.map(c => el('li', {}, title(c)))), done ? el('p', { className: 'state ' + r.status }, r.status === 'done' ? 'Доступ открыт' : 'Отклонена') : el('div', { className: 'act' }, buttons));
      }) : el('li', { className: 'none' }, done ? 'Пока ничего не обработано.' : 'Новых заявок нет. Они появляются, когда вошедший покупатель нажимает в корзине кнопку WhatsApp.')));
  }

  /* ── what is open ── */
  function itemsView() {
    const set = async (item, mode, li) => {
      if (item.mode === mode) return; const before = item.mode;
      try { await api('mode', { item: item.code, mode }); item.mode = mode; li.replaceWith(line(item)); toast(`«${item.title.ru}»: ${MODE[mode].toLowerCase()}`, () => { const now = document.querySelector(`[data-code="${item.code}"]`); if (now) set(item, before, now); }); } catch (e) { failed(e); }
    };
    const line = item => {
      const li = el('li', { className: 'item mode', 'data-code': item.code }, picture(item), el('span', { className: 'name' }, el('b', {}, item.title.ru), el('span', {}, item.people ? `выдан ${plural(item.people, 'человеку', 'людям', 'людям')}` : 'никому не выдан')));
      const modes = item.kind === 'model' || item.kind === 'book' ? ['open', 'grant'] : ['open', 'login', 'grant'];
      li.append(el('span', { className: 'seg', role: 'group', ariaLabel: 'Кому открыто: ' + item.title.ru }, modes.map(m => el('button', { type: 'button', ariaPressed: String(item.mode === m), onclick: () => set(item, m, li) }, MODE[m]))));
      if (item.code in files) li.append(fileBox(item));
      return li;
    };
    const fileBox = item => {
      const text = el('p', {}), problem = el('p', { className: 'problem', role: 'alert' }), input = el('input', { type: 'file', hidden: true }), button = el('button', { className: 'btn ghost', type: 'button', onclick: () => input.click() });
      const paint = () => { const f = files[item.code]; text.textContent = f ? `Файл для покупателей: ${Math.max(1, Math.round(f.size / 1048576))} МБ, загружен ${when(f.at)}` : 'Файла для покупателей пока нет. На странице они видят, что он готовится.'; button.textContent = f ? 'Заменить файл' : 'Загрузить файл'; button.disabled = false; };
      input.onchange = async () => {
        const file = input.files[0]; input.value = ''; if (!file) return;
        problem.textContent = ''; button.disabled = true; button.textContent = 'Загружаю…';
        try {
          if (file.size > 60 * 1048576) throw new Error(PROBLEM.TOO_LARGE);
          files[item.code] = await sendFile(item.code, file, n => { button.textContent = n < 100 ? `Загружаю ${n}%` : 'Проверяю…'; }); toast('Файл загружен. Покупатели уже могут его скачать.');
        } catch (e) { console.warn(e); problem.textContent = e.message; }
        paint();
      };
      paint(); return el('div', { className: 'file' }, text, button, input, problem);
    };
    view.replaceChildren(el('p', { className: 'hint' }, 'У игр это про часть после бесплатного начала: само начало открыто всегда.'),
      ...grouped(items).flatMap(([name, list]) => [el('h3', {}, name), el('ul', { className: 'rows', style: 'margin-top:0' }, list.map(line))]));
  }

  /* ── log ── */
  async function logView() {
    view.replaceChildren(el('p', { className: 'wait' }, 'Загружаю…'));
    let list; try { list = (await api('log')).log; } catch (e) { return broken(e, logView); }
    if (location.hash !== '#log') return;
    const names = codes => (codes || []).length > 4 ? `${codes.slice(0, 3).map(title).join(', ')} и ещё ${codes.length - 3}` : (codes || []).map(title).join(', ');
    const text = r => { const p = r.payload || {}, who = r.person || r.person_email || '№' + r.target_id;
      return r.event_type === 'access.grant' ? `${who}: открыто ${names(p.items)} (${SOURCE[p.source] || p.source}${p.note ? ', ' + p.note : ''})` : r.event_type === 'access.revoke' ? `${who}: закрыто ${names(p.items)}`
        : r.event_type === 'access.file' ? `«${title(r.target_id)}»: загружен новый файл, ${Math.max(1, Math.round((p.size || 0) / 1048576))} МБ`
        : r.event_type === 'access.mode' ? `«${title(r.target_id)}» теперь: ${(MODE[p.mode] || p.mode).toLowerCase()}` : `${who}: заявка №${p.request} отклонена`; };
    view.replaceChildren(el('ul', { className: 'rows log', style: 'margin-top:0' }, list.length ? list.map(r => el('li', {}, el('p', {}, text(r)), el('time', {}, [when(r.created_at), r.actor].filter(Boolean).join(' · ')))) : el('li', { className: 'none' }, 'Здесь будет видно, кому и что вы открывали.')));
  }

  /* ── start ── */
  function route() {
    const h = location.hash.slice(1), user = h.match(/^user=(\d+)$/), tab = user ? 'people' : ['people', 'orders', 'items', 'log'].includes(h) ? h : 'people';
    tabs.querySelectorAll('a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (!user && h !== tab) { history.replaceState(null, '', '#' + tab); }
    if (user) person(Number(user[1])); else ({ people, orders: () => ordersView(), items: itemsView, log: logView })[tab]();
    if (!user) scrollTo(0, 0);
  }
  async function start() {
    try {
      const o = await api('overview'); items = o.items; files = o.files || {}; orders(o.newRequests); tabs.hidden = false;
      addEventListener('hashchange', async () => { if (location.hash === '#items') { try { const o = await api('overview'); items = o.items; files = o.files || {}; } catch (_) {} } route(); });
      route();
    } catch (e) {
      if (e.status === 401) view.replaceChildren(el('div', { className: 'gate' }, el('h2', {}, 'Войдите как администратор'), el('p', {}, 'Этот раздел открывается только с вашего аккаунта.'), el('button', { className: 'btn', type: 'button', onclick: () => AlbaAccess.login('/admin/' + location.hash) }, 'Войти')));
      else if (e.status === 403) view.replaceChildren(el('div', { className: 'gate' }, el('h2', {}, 'Нет доступа'), el('p', {}, 'Вы вошли с аккаунта, который не является администратором.'), el('a', { href: '/' }, 'На главную')));
      else broken(e, start);
    }
  }
  start();
})();
