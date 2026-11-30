'use strict';
/* ============ TETRIS · main loop, shake decay, boot ============ */
(function () {
  const C = Tetris.Config;
  const EN = Tetris.Engine;
  const E = EN.state;

  let last = performance.now();

  function frame(now) {
    const dt = Math.min(50, now - last);   // clamp: tab-switch / stall guard
    last = now;

    if (E.state === 'playing') EN.update(dt);
    if (E.state === 'clearing') EN.tickClear(dt);

    if (E.shake > 0) {
      E.shake = Math.max(0, E.shake - dt * C.SHAKE.decay);
      EN.markDirty();
    }

    if (EN.consumeDirty()) Tetris.Render.render();
    requestAnimationFrame(frame);
  }

  /* ---- boot ---- */
  Tetris.Render.render();
  Tetris.Render.drawNext();
  Tetris.UI.updateHUD();
  requestAnimationFrame(frame);
})();