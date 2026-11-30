'use strict';
/* ============ TETRIS · responsive board sizing (no transform: scale) ============
   The cabinet fills the viewport via CSS flex (base.css); the sidebar compacts
   independently with CSS clamp(). This script only sizes the board canvas to
   the largest 1:2 box that fits its column (.board-wrap), so the playfield
   always fills the available area at any viewport / orientation.           */
(function () {
  const board = document.getElementById('board');
  const wrap  = document.querySelector('.board-wrap');
  if (!board || !wrap) return;

  /* Measure with offsetWidth/Height (the LAYOUT box), NOT getBoundingClientRect().
     The .screen power-on animation applies transform: scaleY() to an ancestor;
     getBoundingClientRect() bakes in that transform, so it reports a wrong (scaled)
     size during the 0.9s intro and mis-sizes the board. offsetWidth/Height are the
     stable layout values and are unaffected by ancestor transforms.               */
  function doFit() {
    const availW = wrap.offsetWidth;
    const availH = wrap.offsetHeight;
    if (!availW || !availH) return;

    /* box-sizing is border-box, so style.width/height set the BORDER box. We want
     * the CONTENT box (the actual canvas drawing area) to be exactly 1:2, so pick a
     * content width `cw`, keep content height = 2*cw, and add the board's own border
     * back on for the border box. This fills the tighter column axis to 100%.      */
    const cs  = getComputedStyle(board);
    const hb  = (parseFloat(cs.borderLeftWidth)  || 0) + (parseFloat(cs.borderRightWidth)  || 0); // total horiz border
    const vb  = (parseFloat(cs.borderTopWidth)   || 0) + (parseFloat(cs.borderBottomWidth) || 0); // total vert  border
    let cw = Math.min(availW - hb, (availH - vb) / 2);   // content width from the tighter axis
    cw = Math.max(60, Math.floor(cw));
    board.style.width  = (cw + hb) + 'px';   // border-box width
    board.style.height = (2 * cw + vb) + 'px'; // border-box height  → content is exactly cw x 2cw
  }

  window.addEventListener('resize', doFit);
  window.addEventListener('orientationchange', function () {
    setTimeout(doFit, 150);   /* iOS fires resize after orientation */
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', doFit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(doFit);
  /* Robust refit whenever the column's real layout size changes (post-intro settle,
     iOS dynamic toolbar, devtools) — fires on layout changes, not ancestor transforms. */
  if (typeof ResizeObserver === 'function') new ResizeObserver(doFit).observe(wrap);
  doFit();
})();