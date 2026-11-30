'use strict';
/* ============ TETRIS · core rules: spawn, gravity, scoring, state ============ */
(function () {
  const C = Tetris.Config;
  const TM = Tetris.Tetromino;

  const E = {
    state: 'menu',                     // menu | playing | clearing | paused | over
    board: Array.from({ length: C.ROWS }, () => Array(C.COLS).fill(0)),
    piece: null,                       // { type, shape, x, y }
    nextType: null,
    score: 0, lines: 0, level: 1,
    dropAcc: 0,
    clearRows: [], clearT: 0,
    shake: 0,
    keys: { left: false, right: false, down: false },
    touchDown: false,                  // touch: finger held on the board → soft-drop gravity
    dasDir: 0, dasT: 0, arrT: 0,
    dirty: true,                       // render dirty flag — skip redraw when unchanged
  };

  function markDirty() { E.dirty = true; }
  const SFX = () => Tetris.Audio.sfx;

  function collide(shape, ox, oy) {
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (!shape[y][x]) continue;
        const bx = ox + x, by = oy + y;
        if (bx < 0 || bx >= C.COLS || by >= C.ROWS) return true;
        if (by >= 0 && E.board[by][bx]) return true;
      }
    }
    return false;
  }

  function spawn() {
    const type = E.nextType || TM.draw();
    E.nextType = TM.draw();
    const shape = TM.SHAPES[type].map(r => r.slice());
    E.piece = { type, shape, x: Math.floor((C.COLS - shape[0].length) / 2), y: 0 };
    Tetris.Render.drawNext();
    markDirty();
    if (collide(E.piece.shape, E.piece.x, E.piece.y)) {
      E.piece = null;
      Tetris.Engine.gameOver();
    }
  }

  function lockPiece() {
    let out = false;
    E.piece.shape.forEach((row, y) => row.forEach((v, x) => {
      if (!v) return;
      const by = E.piece.y + y, bx = E.piece.x + x;
      if (by < 0) { out = true; return; }
      E.board[by][bx] = E.piece.type;
    }));
    E.piece = null;
    markDirty();
    if (out) { Tetris.Engine.gameOver(); return; }
    afterMerge();
    Tetris.UI.updateHUD();
  }

  function afterMerge() {
    const rows = [];
    for (let y = 0; y < C.ROWS; y++) if (E.board[y].every(v => v)) rows.push(y);
    if (rows.length) {
      E.state = 'clearing';
      E.clearRows = rows; E.clearT = 0;
      markDirty();
      if (rows.length === 4) { SFX().tetris(); E.shake = 9; }
      else { SFX().clear(rows.length); E.shake = 4; }
      return;
    }
    spawn();
  }

  function finishClear() {
    E.clearRows.forEach(y => { E.board.splice(y, 1); E.board.unshift(Array(C.COLS).fill(0)); });
    const n = E.clearRows.length;
    E.score += C.SCORES[Math.min(n, 4)] * E.level;
    E.lines += n;
    const newLevel = Math.floor(E.lines / C.LINES_PER_LEVEL) + 1;
    if (newLevel > E.level) { E.level = newLevel; SFX().level(); }
    E.clearRows = [];
    E.state = 'playing';
    E.dropAcc = 0;
    spawn();
    Tetris.UI.updateHUD();
  }

  function move(dx) {
    if (E.state !== 'playing' || !E.piece) return;
    if (!collide(E.piece.shape, E.piece.x + dx, E.piece.y)) {
      E.piece.x += dx; markDirty(); SFX().move();
    }
  }

  function softDrop() {
    if (E.state !== 'playing' || !E.piece) return;
    if (!collide(E.piece.shape, E.piece.x, E.piece.y + 1)) {
      E.piece.y++; markDirty();
      E.score += C.DROP.soft;
      Tetris.UI.updateHUD();
    }
  }

  function hardDrop() {
    if (E.state !== 'playing' || !E.piece) return;
    let d = 0;
    while (!collide(E.piece.shape, E.piece.x, E.piece.y + 1)) { E.piece.y++; d++; }
    E.score += d * C.DROP.hard;
    SFX().hard();
    E.shake = Math.max(E.shake, C.SHAKE.hard);
    lockPiece();
  }

  function tryRotate(dir) {
    if (E.state !== 'playing' || !E.piece || E.piece.type === 'O') return;
    const shape = dir > 0 ? TM.rotCW(E.piece.shape) : TM.rotCCW(E.piece.shape);
    for (const [kx, ky] of TM.KICKS) {
      if (!collide(shape, E.piece.x + kx, E.piece.y + ky)) {
        E.piece.shape = shape;
        E.piece.x += kx; E.piece.y += ky;
        markDirty();
        SFX().rotate();
        return;
      }
    }
  }

  function ghostY() {
    let y = E.piece.y;
    while (!collide(E.piece.shape, E.piece.x, y + 1)) y++;
    return y;
  }

  const speed = () => Math.max(C.SPEED.min, C.SPEED.base * Math.pow(C.SPEED.factor, E.level - 1));

  function update(dt) {
    if (E.state !== 'playing' || !E.piece) return;
    /* DAS / ARR auto-repeat */
    if (E.dasDir) {
      E.dasT += dt;
      if (E.dasT >= C.DAS) {
        E.arrT += dt;
        while (E.arrT >= C.ARR) { move(E.dasDir); E.arrT -= C.ARR; }
      }
    }
    /* gravity — ArrowDown key or a held touch both accelerate the drop */
    let g = speed();
    if (E.keys.down || E.touchDown) g = Math.min(g * C.SOFT.factor, C.SOFT.min);
    E.dropAcc += dt;
    while (E.dropAcc >= g) {
      E.dropAcc -= g;
      if (!collide(E.piece.shape, E.piece.x, E.piece.y + 1)) E.piece.y++;
      else { lockPiece(); break; }
    }
    if (E.state === 'playing' && E.piece && E.piece.y > 0) markDirty();
  }

  function gameOver() {
    E.state = 'over';
    E.shake = C.SHAKE.over;
    SFX().over();
    Tetris.UI.onGameOver();
    markDirty();
  }

  function startGame() {
    E.board = Array.from({ length: C.ROWS }, () => Array(C.COLS).fill(0));
    TM.resetBag();
    E.score = 0; E.lines = 0; E.level = 1;
    E.dropAcc = 0; E.clearRows = []; E.clearT = 0; E.shake = 0;
    E.keys = { left: false, right: false, down: false };
    E.touchDown = false;
    E.dasDir = 0; E.dasT = 0; E.arrT = 0;
    E.nextType = TM.draw();
    E.state = 'playing';
    Tetris.UI.onStart();
    spawn();
    Tetris.UI.updateHUD();
  }

  function togglePause() {
    if (E.state === 'playing') {
      E.state = 'paused';
      SFX().pause();
      Tetris.UI.showOverlay('PAUSED', 'SYSTEM HALTED', 'RESUME', 'PRESS P TO CONTINUE');
      markDirty();
    } else if (E.state === 'paused') {
      E.state = 'playing';
      Tetris.UI.hideOverlay();
      markDirty();
    }
  }

  function tickClear(dt) {
    E.clearT += dt;
    markDirty(); // flash animates every frame
    if (E.clearT >= C.CLEAR_MS) finishClear();
  }

  Tetris.Engine = {
    state: E,                          // live state object (mutated by input module)
    update, tickClear,
    move, softDrop, hardDrop, tryRotate,
    ghostY, speed,
    startGame, togglePause, gameOver,
    consumeDirty: () => E.dirty,
    markDirty,
  };
})();