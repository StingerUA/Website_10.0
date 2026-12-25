/* AR maze: the first 40 seconds with the maze on screen are open to everyone, then the site decides (sign-in or access). */
(() => {
  'use strict';
  const { home, name } = document.currentScript.dataset, FREE = 40, marker = document.querySelector('a-marker');
  if (!marker || !window.AlbaAccess) return;
  let seen = false, played = 0, timer = 0;
  marker.addEventListener('markerFound', () => { seen = true; if (!timer) timer = setInterval(tick, 1000); });
  marker.addEventListener('markerLost', () => { seen = false; });
  async function tick() {
    if (!seen || document.hidden || ++played < FREE) return;
    clearInterval(timer);
    if (!(await AlbaAccess.require('game-labirint', { name }))) location.href = home;
  }
})();
