'use strict';
/* ============ TETRIS · HUD, overlay, high score (DOM) ============ */
(function () {
  const C = Tetris.Config;
  let high = Number(localStorage.getItem(C.LS_HIGH) || 0);
  let bestAtStart = high;

  const el = {
    score:   document.getElementById('score'),
    high:    document.getElementById('high'),
    level:   document.getElementById('level'),
    lines:   document.getElementById('lines'),
    overlay: document.getElementById('overlay'),
    ovTitle: document.getElementById('ovTitle'),
    ovMsg:   document.getElementById('ovMsg'),
    ovBtn:   document.getElementById('ovBtn'),
    ovHint:  document.getElementById('ovHint'),
  };

  /* cached values — only touch the DOM when something actually changed */
  let _s = null, _h = null, _l = null, _n = null;
  function updateHUD() {
    const E = Tetris.Engine.state;
    const s = String(E.score).padStart(6, '0');
    const h = String(high).padStart(6, '0');
    const l = String(E.level).padStart(2, '0');
    const n = String(E.lines).padStart(3, '0');
    if (s !== _s) { el.score.textContent = s; _s = s; }
    if (h !== _h) { el.high.textContent  = h; _h = h; }
    if (l !== _l) { el.level.textContent = l; _l = l; }
    if (n !== _n) { el.lines.textContent = n; _n = n; }
  }

  function showOverlay(title, msg, btnLabel, hint, cls) {
    el.ovTitle.textContent = title;
    el.ovTitle.className = 'ov-title ' + (cls || '');
    el.ovMsg.innerHTML = msg;
    el.ovBtn.textContent = btnLabel;
    el.ovHint.textContent = hint;
    el.overlay.classList.remove('hidden');
  }

  function hideOverlay() { el.overlay.classList.add('hidden'); }

  function onGameOver() {
    const E = Tetris.Engine.state;
    let record = false;
    if (E.score > high) { high = E.score; record = E.score > bestAtStart; }
    localStorage.setItem(C.LS_HIGH, String(high));
    showOverlay(
      'GAME OVER',
      record ? '★ NEW HIGH SCORE ★<br>SCORE ' + E.score
             : 'SCORE ' + E.score + ' · BEST ' + high,
      'PLAY AGAIN', 'PRESS ENTER', record ? 'gold' : 'bad'
    );
    updateHUD();
  }

  function onStart() {
    bestAtStart = high;
    hideOverlay();
  }

  /* overlay start/resume button */
  el.ovBtn.addEventListener('click', () => {
    const E = Tetris.Engine.state;
    if (E.state === 'menu' || E.state === 'over') Tetris.Engine.startGame();
    else if (E.state === 'paused') Tetris.Engine.togglePause();
  });

  /* ---- keys panel: show the gesture list on touch devices ---- */
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse) {
    const t = document.getElementById('keysTitle');
    if (t) t.textContent = 'GESTURES';
  }

  Tetris.UI = {
    updateHUD, showOverlay, hideOverlay,
    onGameOver, onStart,
    getHigh() { return high; },
  };
})();