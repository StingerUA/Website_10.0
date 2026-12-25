/* ALBA Space Academy, first page: three questions of the real game are open to everyone.
 * The teacher's and the player's screens open for those the site allows (sign-in or access). */
(() => {
  'use strict';
  const lang = (document.documentElement.lang || 'tr').slice(0, 2), T = {
    tr: { title: 'Önce dene: 3 soru', lead: 'Oyundaki gerçek sorular. Üyelik gerekmez.', start: 'Denemeye başla', place: 'Cevabını yaz', send: 'Cevapla', next: 'Sonraki soru', right: 'Doğru!', wrong: 'Doğru cevap:', end: n => `3 sorudan ${n} doğru`, more: 'Oyunun devamında oda kurar, istasyonunu geliştirir ve arkadaşlarınla yarışırsın.', go: 'Oyuncu ekranını aç', need: 'Deneme soruları herkese açık. Odalar Alba Space hesabı olanlar için ücretsiz.' },
    en: { title: 'Try it first: 3 questions', lead: 'Real questions from the game. No account needed.', start: 'Start the demo', place: 'Type your answer', send: 'Answer', next: 'Next question', right: 'Correct!', wrong: 'Correct answer:', end: n => `${n} of 3 correct`, more: 'In the full game you create a room, build your station and compete with friends.', go: 'Open the player screen', need: 'The demo questions are open to everyone. Rooms are free with an Alba Space account.' },
    ru: { title: 'Сначала попробуй: 3 вопроса', lead: 'Настоящие вопросы из игры. Аккаунт не нужен.', start: 'Начать демо', place: 'Напиши ответ', send: 'Ответить', next: 'Следующий вопрос', right: 'Верно!', wrong: 'Правильный ответ:', end: n => `Верно ${n} из 3`, more: 'Дальше в игре ты создаёшь комнату, строишь станцию и соревнуешься с друзьями.', go: 'Открыть экран игрока', need: 'Демо-вопросы открыты всем. Комнаты бесплатны для тех, у кого есть аккаунт Alba Space.' }
  }[lang];
  const roles = document.querySelector('.grid.three'); if (!T || !roles) return;

  const enter = async href => {
    const url = new URL(href, location.href);
    if (!window.AlbaAccess || await AlbaAccess.require('game-academy', { lang, name: 'ALBA Space Academy', text: T.need, back: url.pathname })) location.href = url.href;
  };
  document.querySelectorAll('a[href="./teacher.html"], a[href="./player.html"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); enter(a.href); }));

  const box = document.createElement('section'); box.className = 'card'; box.style.cssText = 'margin-top:14px;text-align:center'; box.setAttribute('aria-live', 'polite');
  roles.before(box);
  const add = (tag, cls, text, css) => { const n = document.createElement(tag); n.className = cls || ''; n.textContent = text || ''; if (css) n.style.cssText = css; box.append(n); return n; };
  const fold = v => String(v).toLocaleLowerCase(lang).normalize('NFKD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
  let list = [], step = 0, good = 0;

  function intro() {
    box.replaceChildren(); add('h2', '', T.title); add('p', 'muted', T.lead);
    const b = add('button', 'btn primary', T.start); b.type = 'button';
    b.onclick = async () => {
      b.disabled = true;
      try { const all = await (await fetch('./data/questions.' + (lang === 'en' ? 'en' : 'ru') + '.json')).json(); list = all.filter(q => q.type === 'TEXT' && q.difficulty === 'EASY').filter((q, i, a) => a.findIndex(x => x.topic === q.topic) === i).slice(0, 3); step = good = 0; ask(); }
      catch (e) { console.error(e); b.disabled = false; }
    };
  }
  function ask() {
    const q = list[step]; box.replaceChildren();
    add('div', 'phase', `${q.topicLabel} · ${step + 1}/3`); const h = add('h2', '', q.text, 'margin-top:10px'); h.id = 'demo-q';
    const form = document.createElement('form'); form.style.cssText = 'display:grid;gap:12px;max-width:420px;margin:0 auto'; box.append(form);
    const input = document.createElement('input'); input.className = 'input'; input.placeholder = T.place; input.setAttribute('aria-labelledby', 'demo-q'); input.autocomplete = 'off'; input.required = true;
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = T.send; form.append(input, b); input.focus({ preventScroll: true });
    form.onsubmit = e => {
      e.preventDefault(); const ok = q.answers.some(a => fold(a) === fold(input.value)); if (ok) good++;
      input.disabled = true; b.remove();
      add('p', '', ok ? T.right : `${T.wrong} ${q.answers[0]}`, `margin:14px 0 6px;font-weight:800;color:var(${ok ? '--good' : '--warn'})`); add('p', 'muted', q.explanation);
      const n = add('button', 'btn primary', T.next); n.type = 'button'; n.onclick = () => { step++; step < list.length ? ask() : end(); }; n.focus({ preventScroll: true });
      if (step === list.length - 1) n.textContent = T.end(good);
    };
  }
  function end() {
    box.replaceChildren(); add('h2', '', T.end(good)); add('p', 'muted', T.more);
    const b = add('button', 'btn primary', T.go); b.type = 'button'; b.onclick = () => enter('./player.html');
  }
  intro();
})();
