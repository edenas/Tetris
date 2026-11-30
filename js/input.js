'use strict';
/* ============ TETRIS · input: keyboard + board touch gestures + auto-pause ============ */
(function () {
  const C = Tetris.Config;
  const E = Tetris.Engine.state;
  const EN = Tetris.Engine;
  const canvas = document.getElementById('board');

  /* ---- keyboard (unchanged) ---- */
  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' '].indexOf(k) !== -1) e.preventDefault();
    if (e.repeat) return;
    switch (k) {
      case 'ArrowLeft':
        E.keys.left = true; E.dasDir = -1; E.dasT = 0; E.arrT = 0; EN.move(-1); break;
      case 'ArrowRight':
        E.keys.right = true; E.dasDir = 1; E.dasT = 0; E.arrT = 0; EN.move(1); break;
      case 'ArrowDown':
        E.keys.down = true; E.dropAcc = 0; EN.softDrop(); break;
      case 'ArrowUp': case 'x': case 'X':
        EN.tryRotate(1); break;
      case 'z': case 'Z':
        EN.tryRotate(-1); break;
      case ' ':
        EN.hardDrop(); break;
      case 'p': case 'P':
        EN.togglePause(); break;
      case 'r': case 'R':
        if (E.state !== 'menu') EN.startGame(); break;
      case 'Enter':
        if (E.state === 'menu' || E.state === 'over') EN.startGame();
        else if (E.state === 'paused') EN.togglePause();
        break;
      case 'm': case 'M':
        Tetris.Audio.toggleMute();
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft')  { E.keys.left  = false; if (E.dasDir === -1) E.dasDir = 0; }
    if (e.key === 'ArrowRight') { E.keys.right = false; if (E.dasDir ===  1) E.dasDir = 0; }
    if (e.key === 'ArrowDown')  E.keys.down = false;
  });

  /* ---- small utility buttons (pause / restart / sound only) ---- */
  function holdButton(id, action) {
    const b = document.getElementById(id);
    if (!b) return;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); action(); });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  holdButton('btnPause',   () => EN.togglePause());
  holdButton('btnRestart', () => { if (E.state !== 'menu') EN.startGame(); });
  holdButton('btnMute',    () => Tetris.Audio.toggleMute());
  /* ---- board gesture control — exclusive gesture state machine ----
     IDLE ──pointerdown──▶ PENDING ──commit──▶ HORIZONTAL ─┐
                     └────────────────────────▶ VERTICAL ───┴──▶ IDLE
     • NO gameplay action while PENDING — a touch alone does nothing
       (gravity runs at its normal rate; no accelerated soft drop).
     • PENDING + release within TAP_MS & tapPx()        -> tap: one CW rotate
     • HORIZONTAL: follows the finger, round(net dx / cell) cells applied,
       both directions, mid-gesture direction changes allowed; never drops,
       never rotates on release, no repeated moves while the finger is still.
     • VERTICAL: controlled soft drop only — 1 soft-drop line per committed
       downward cell of finger travel (upward travel adds nothing); never
       moves horizontally, never rotates on release.
     • Touch-based hard drop is intentionally DISABLED (keyboard Space works).
     • Once HORIZONTAL/VERTICAL is committed, the type is locked until the
       pointer is released, cancelled, or the capture is lost.             */
  const G = {
    id: null,
    state: 'IDLE',             // IDLE | PENDING | HORIZONTAL | VERTICAL
    startX: 0, startY: 0,
    lastX: 0, lastY: 0,
    downT: 0,
    hApplied: 0,               // cells already applied this gesture (HORIZONTAL)
    vAccum: 0,                 // uncommitted downward px this gesture (VERTICAL)
  };

  /* thresholds respond to the rendered (visual) cell size, not fixed pixels.
     getBoundingClientRect() accounts for CSS transforms, so this works
     correctly at any scale factor set by fit.js.                */
  const cellPx   = () => { const r = canvas.getBoundingClientRect(); return (r.width / C.COLS) || (canvas.width / C.COLS); };
  const commitPx = () => Math.max(12, cellPx() * 0.5);   // motion needed to commit a gesture
  const tapPx    = () => Math.max(10, cellPx() * 0.4);   // max wobble for a tap
  const TAP_MS   = 320;                                   // max duration for a tap

  /* visual-px → canvas-px: divide by visual width, multiply by intrinsic width */
  function px(e) { const r = canvas.getBoundingClientRect(); return (e.clientX - r.left) * (canvas.width  / (r.width  || canvas.width)); }
  function py(e) { const r = canvas.getBoundingClientRect(); return (e.clientY - r.top)  * (canvas.height / (r.height || canvas.height)); }
  const now = () => (window.performance ? performance.now() : Date.now());

  function resetGesture() {
    G.id = null;
    G.state = 'IDLE';
    G.hApplied = 0;
    G.vAccum = 0;
  }

  /* commit PENDING -> HORIZONTAL or VERTICAL once motion is dominant enough */
  function commit() {
    const dx = G.lastX - G.startX;
    const dy = G.lastY - G.startY;
    const t = commitPx();
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= t) G.state = 'HORIZONTAL';
    else if (dy > Math.abs(dx) && dy >= t)                G.state = 'VERTICAL';
    /* otherwise stays PENDING — still no actions */
  }

  function applyHorizontal(x) {
    const target = Math.round((x - G.startX) / cellPx());
    const delta = target - G.hApplied;
    if (delta === 0) return;                 /* finger stationary -> no repeated moves */
    G.hApplied = target;
    if (delta > 0) for (let i = 0; i < delta; i++) EN.move(1);
    else           for (let i = 0; i > delta; i--) EN.move(-1);
  }

  function applyVertical(dyStep) {
    if (dyStep <= 0) return;                 /* upward / lateral travel adds no drops */
    G.vAccum += dyStep;
    const n = Math.floor(G.vAccum / cellPx());
    if (n === 0) return;
    G.vAccum -= n * cellPx();
    for (let i = 0; i < n; i++) EN.softDrop();
  }

  function pointerdown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (G.id !== null) return;               /* ignore extra pointers mid-gesture */
    e.preventDefault();                      /* block synthetic mousedown/click etc. */
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* unsupported */ }
    G.id = e.pointerId;
    G.state = 'PENDING';
    G.startX = G.lastX = px(e);
    G.startY = G.lastY = py(e);
    G.downT = now();
    G.hApplied = 0;
    G.vAccum = 0;
  }

  function pointermove(e) {
    if (e.pointerId !== G.id) return;        /* other pointers never act */
    const x = px(e), y = py(e);
    const dyStep = y - G.lastY;
    G.lastX = x; G.lastY = y;

    if (G.state === 'PENDING') {
      commit();
      if (G.state === 'HORIZONTAL') applyHorizontal(x);   /* apply motion so far */
      else if (G.state === 'VERTICAL') applyVertical(dyStep);
    } else if (G.state === 'HORIZONTAL') {
      applyHorizontal(x);
    } else if (G.state === 'VERTICAL') {
      applyVertical(dyStep);
    }
  }

  function pointerup(e) {
    if (e.pointerId !== G.id) return;
    /* a tap is the ONLY release-time action: short + still + never committed */
    if (G.state === 'PENDING') {
      const dur = now() - G.downT;
      const dist = Math.hypot(px(e) - G.startX, py(e) - G.startY);
      if (dur <= TAP_MS && dist <= tapPx()) EN.tryRotate(1);
    }
    resetGesture();
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', pointerdown);
    canvas.addEventListener('pointermove', pointermove);
    canvas.addEventListener('pointerup', pointerup);
    /* cancel = hard reset: never rotates, never drops */
    canvas.addEventListener('pointercancel', (e) => {
      if (e && e.pointerId !== undefined && e.pointerId !== G.id) return;
      resetGesture();
    });
    /* lostpointercapture fires BEFORE the synthetic pointerup (spec order),
       and that synthetic pointerup may have no pointerId — so do NOT reset
       here (it would swallow a legitimate tap); only clear identity, and let
       the following pointerup / guard logic finish the reset.            */
    canvas.addEventListener('lostpointercapture', (e) => {
      if (e && e.pointerId !== undefined && e.pointerId !== G.id) return;
      G.id = null;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* ---- input cleanup on blur / tab switch ---- */
  window.addEventListener('blur', () => resetGesture());
  document.addEventListener('visibilitychange', () => {
    resetGesture();
    if (document.hidden && E.state === 'playing') EN.togglePause();
  });
})();
