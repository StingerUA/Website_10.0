/* Teacher's and player's screens. Guests are met by the game's own sign-in; here only the administrator's "by access" rule works. */
(async () => {
  'use strict';
  if (!window.AlbaAccess) return;
  const state = await AlbaAccess.state(), rule = state && state.items && state.items['game-academy'];
  if (rule && state.authenticated && !rule.allowed && !(await AlbaAccess.require('game-academy', { name: 'ALBA Space Academy' }))) location.href = './index.html';
})();
