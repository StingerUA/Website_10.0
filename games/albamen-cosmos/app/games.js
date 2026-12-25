// Три мини-игры. Каждая рисует себя в el, сообщает результат через done(очки 0–100, число для подписи) и возвращает функцию остановки.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const port = (src, cls = '') => `<span class="port ${cls} ${src.startsWith('/') ? 'cut' : ''}"><img src="${src}" alt="" draggable="false"></span>`;

// ── Расставь по порядку: нажимаем по очереди, корабль летит от точки к точке ──
export function order(el, g, { T, sfx, shuffle, done, narrate }) {
  const n = g.items.length;
  let at = 0, miss = 0;
  el.innerHTML = `<div class="g-order"><h2 class="g-title">${esc(g.t)}</h2>
    <div class="lane" style="--n:${n}">${g.items.map(() => '<span class="slot"></span>').join('')}<img class="lane-ship" src="assets/ui/starsheep.webp" alt=""></div>
    <p class="g-ask" aria-live="polite">${esc(T.first)}</p>
    <div class="tray">${shuffle(g.items.map((_, i) => i)).map(i => `<button class="pick" data-i="${i}">${port(g.items[i][0])}<b>${esc(g.items[i][1])}</b></button>`).join('')}</div></div>`;
  const lane = el.querySelector('.lane'), ask = el.querySelector('.g-ask'), slots = [...el.querySelectorAll('.slot')];
  const ship = () => lane.style.setProperty('--at', Math.min(at, n - 1));
  ship();
  const tap = e => {
    const b = e.target.closest('.pick');
    if (!b || b.disabled) return;
    if (+b.dataset.i !== at) {
      miss++; sfx('no'); ask.textContent = T.wrongTap;
      b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
      return;
    }
    slots[at].innerHTML = port(g.items[at][0]); slots[at].classList.add('on');
    b.disabled = true; b.classList.add('gone'); at++; ship();
    if (at < n) { sfx('ok'); ask.textContent = T.nextOne; return; }
    sfx('star');
    const facts = g.items.map((it, i) => `<li><button class="fact" data-fact="${i}" ${narrate ? '' : 'disabled'}>${port(it[0])}<b>${esc(it[1])}</b>${it[2] ? `<small>${esc(it[2])}</small>` : ''}</button></li>`).join('');
    done(Math.max(10, 100 - miss * 10), miss, `<ol class="facts">${facts}</ol>${narrate ? `<p class="soft">${esc(T.tapPlanet)}</p>` : ''}`);
  };
  el.addEventListener('click', tap);
  return () => el.removeEventListener('click', tap);
}

// ── Поймай ответ: корабль слева, астероиды с ответами летят навстречу ──
export function catcher(el, rounds, { T, sfx, shuffle, done }) {
  el.innerHTML = `<div class="g-catch"><div class="c-top"><div class="c-dots">${rounds.map(() => '<i></i>').join('')}</div><h2 class="g-title" aria-live="polite"></h2></div>
    <div class="c-stage" tabindex="0" aria-label="${esc(T.gCatch)}"><div class="c-stars"></div><img class="c-ship" src="assets/ui/starsheep.webp" alt="" draggable="false"><p class="c-tip">${esc(T.catchGo)}</p></div></div>`;
  const stage = el.querySelector('.c-stage'), ship = el.querySelector('.c-ship'), title = el.querySelector('.g-title'), tip = el.querySelector('.c-tip'), dots = [...el.querySelectorAll('.c-dots i')];
  let W = 0, H = 0, R = 0, y = 0, goal = 0, i = -1, rocks = [], first = true, good = 0, wait = 0, last = 0, raf = 0, dir = 0, over = false, tipTimer = 0;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; R = Math.min(H / 6.4, W / 5.4, 74); stage.style.setProperty('--r', R + 'px'); if (!y) y = goal = H / 2; };
  const say = t => { tip.textContent = t; tip.classList.add('on'); clearTimeout(tipTimer); tipTimer = setTimeout(() => tip.classList.remove('on'), 2200); };
  const wave = () => {
    rocks.forEach(r => r.el.remove());
    const [, right, ...wrong] = rounds[i], lanes = shuffle([0, 1, 2]);
    rocks = [right, ...wrong].map((text, k) => {
      const d = document.createElement('div');
      d.className = `rock k${(i + k) % 3}`; d.innerHTML = `<span></span><b>${esc(text)}</b>`;
      stage.append(d);
      return { el: d, ok: k === 0, x: W + R * 1.2 + (lanes[k] * 0.9 + (k ? 0.4 : 0)) * R, lane: lanes[k], live: true, t: Math.random() * 6 };
    });
  };
  const next = () => {
    i++; first = true;
    if (i >= rounds.length) { over = true; sfx('star'); return done(Math.round(good / rounds.length * 100), good); }
    title.textContent = rounds[i][0]; dots.forEach((d, k) => d.classList.toggle('now', k === i)); wave();
  };
  const frame = ts => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (over) return;
    if (dir) goal += dir * H * 0.9 * dt;
    goal = Math.max(R * 0.7, Math.min(H - R * 0.7, goal));
    const before = y; y += (goal - y) * Math.min(1, dt * 11);
    ship.style.transform = `translate3d(0,${y}px,0) translateY(-50%) rotate(${Math.max(-16, Math.min(16, (y - before) * 1.6))}deg)`;
    if (wait > 0) { wait -= dt; if (wait <= 0) { next(); if (over) return; } }
    const speed = (W + R * 2) / (calm() ? 9 : 7.2) * (1 + i * 0.05), nose = Math.min(W * 0.3, 150) * 0.92;
    let live = 0;
    for (const r of rocks) {
      if (!r.live) continue;
      r.x -= speed * dt; r.t += dt;
      const ry = H * (r.lane + 0.5) / 3 + Math.sin(r.t * 1.3) * H * 0.025;
      r.el.style.transform = `translate3d(${r.x}px,${ry}px,0) translate(-50%,-50%)`;
      if (r.x < -R * 1.4) { r.live = false; r.el.remove(); continue; }
      live++;
      if (wait > 0 || r.x - R * 0.75 > nose || r.x < nose * 0.2 || Math.abs(ry - y) > R * 1.02) continue;
      r.live = false;
      if (r.ok) {
        r.el.classList.add('boom'); sfx('ok'); say(T.catchHit); if (first) good++;
        dots[i].classList.add(first ? 'full' : 'half'); wait = 1.1;
        rocks.forEach(o => { if (o !== r) { o.live = false; o.el.classList.add('fade'); } });
      } else {
        first = false; r.el.classList.add('crash'); sfx('no'); say(T.catchMiss);
        if (!calm()) { stage.classList.remove('hit'); void stage.offsetWidth; stage.classList.add('hit'); }
      }
    }
    if (!live && wait <= 0) { first = false; wave(); }
  };
  const aim = e => { if (e.type === 'pointermove' && e.pointerType === 'mouse' ? false : e.type === 'pointermove' && !e.buttons) return; const b = stage.getBoundingClientRect(); goal = e.clientY - b.top - (e.pointerType === 'touch' ? R * 0.35 : 0); e.preventDefault(); };
  const key = e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); dir = e.type === 'keydown' ? d : dir === d ? 0 : dir; };
  stage.addEventListener('pointerdown', aim); stage.addEventListener('pointermove', aim);
  addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', size);
  size(); tip.classList.add('on'); next(); raf = requestAnimationFrame(frame); tipTimer = setTimeout(() => tip.classList.remove('on'), 4200);
  return () => { cancelAnimationFrame(raf); clearTimeout(tipTimer); removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', size); };
}

// ── Найди пару: после совпадения карточка называет себя ──
export function pairs(el, items, { T, sfx, shuffle, done }) {
  const deck = shuffle([...items.keys(), ...items.keys()]);
  el.innerHTML = `<div class="g-pairs"><p class="g-ask" aria-live="polite">${esc(T.gPairsSub)}</p><div class="deck">${deck.map((k, i) => `<button class="tile" data-i="${i}" aria-label="${esc(T.hidden)} ${i + 1}"><span class="t-in"><span class="t-back"><img src="assets/ui/starsheep.webp" alt=""></span><span class="t-face">${port(items[k][0])}<b>${esc(items[k][1])}</b></span></span></button>`).join('')}</div></div>`;
  const tiles = [...el.querySelectorAll('.tile')], ask = el.querySelector('.g-ask');
  let open = [], moves = 0, found = 0, timer = 0;
  const label = i => tiles[i].setAttribute('aria-label', tiles[i].classList.contains('up') ? items[deck[i]][1] : `${T.hidden} ${i + 1}`);
  const shut = () => { clearTimeout(timer); timer = 0; open.forEach(i => { tiles[i].classList.remove('up'); label(i); }); open = []; };
  const tap = e => {
    const b = e.target.closest('.tile');
    if (!b || b.classList.contains('up')) return;
    if (open.length === 2) shut();
    const i = +b.dataset.i;
    b.classList.add('up'); label(i); open.push(i); sfx('flip');
    if (open.length < 2) return;
    moves++;
    const [p, q] = open;
    if (deck[p] !== deck[q]) { timer = setTimeout(shut, 1100); return; }
    open = []; found++; ask.textContent = items[deck[p]][1];
    [p, q].forEach(k => tiles[k].classList.add('match'));
    setTimeout(() => sfx(found === items.length ? 'star' : 'ok'), 180);
    if (found === items.length) timer = setTimeout(() => done(Math.max(10, 100 - Math.max(0, moves - items.length - 2) * 5), moves), 900);
  };
  el.addEventListener('click', tap);
  return () => { clearTimeout(timer); el.removeEventListener('click', tap); };
}
