/* HYPERCITY — entry point. */
(function () {
  'use strict';
  const HC = window.HC;
  function start() {
    HC.game.boot();
    const q = new URLSearchParams(location.search);
    if (q.get('quick')) { HC.game.newGame({}); return; }
    if (HC.ui.title) HC.ui.title(); else HC.game.newGame({});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
