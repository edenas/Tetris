'use strict';
/* ============ TETRIS · proportional viewport scaling ============
   Measures the unscaled layout size of .game-fit once, then on every
   resize / orientation change computes:

       scale = min(availW / refW, availH / refH)

   and applies it as a single `transform: scale(...)` on .game-fit.
   The layout dimensions of the element are never changed — only its
   visual projection — so all CSS (borders, padding, font-sizes) stays
   in a fixed 1-to-1 px relationship and `getBoundingClientRect()`
   reports the correct visual box.                                  */
(function () {
  const wrap  = document.getElementById('gameScale');
  const inner = document.getElementById('gameFit');
  if (!wrap || !inner) return;

  var refW = 0, refH = 0;

  function measure() {
    /* read natural layout size (before any transform) */
    refW = inner.offsetWidth;
    refH = inner.offsetHeight;
  }

  function fit() {
    if (!refW || !refH) measure();
    var availW = window.innerWidth  || document.documentElement.clientWidth;
    var availH = window.innerHeight || document.documentElement.clientHeight;
    var s = Math.min(availW / refW, availH / refH);
    if (s > 1) s = 1;
    inner.style.transform = 'scale(' + s + ')';
  }

  /* initial measure happens after fonts + layout are settled */
  window.addEventListener('load', function () { measure(); fit(); });
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () {
    setTimeout(fit, 150);   /* iOS fires resize after orientation */
  });

  /* also handle dynamic font loading or late layout shifts */
  setTimeout(function () { measure(); fit(); }, 100);
})();