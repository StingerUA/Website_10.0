/* Alba Space Academy, first page. The solo mission is the free beginning: it is open to everyone.
 * The teacher's and the player's screens open for those the site allows (sign-in or access, see /admin/). */
(() => {
  'use strict';
  const lang = (document.documentElement.lang || 'tr').slice(0, 2);
  const need = {
    tr: 'Tek kişilik görev herkese açık. Sınıf odaları Alba Space hesabı olanlar için ücretsiz.',
    en: 'The solo mission is open to everyone. Class rooms are free with an Alba Space account.',
    ru: 'Одиночная миссия открыта всем. Комнаты для класса бесплатны для тех, у кого есть аккаунт Alba Space.'
  }[lang];
  document.querySelectorAll('a[href="./teacher.html"], a[href="./player.html"]').forEach(link => link.addEventListener('click', async event => {
    if (!window.AlbaAccess || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (await AlbaAccess.require('game-academy', { lang, name: 'Alba Space Academy', text: need, back: new URL(link.href).pathname })) location.href = link.href;
  }));
})();
