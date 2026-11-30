'use strict';
/* ============ TETRIS · canvas rendering (board, piece, ghost, next) ============ */
(function () {
  const C = Tetris.Config;
  const boardCanvas = document.getElementById('board');
  const nextCanvas  = document.getElementById('next');
  const bctx = boardCanvas.getContext('2d');
  const nctx = nextCanvas.getContext('2d');

  /* --- perf: pre-render the static grid once to an offscreen canvas --- */
  const gridLayer = document.createElement('canvas');
  gridLayer.width = boardCanvas.width;
  gridLayer.height = boardCanvas.height;
  (function buildGrid() {
    const g = gridLayer.getContext('2d');
    g.fillStyle = '#050510';
    g.fillRect(0, 0, gridLayer.width, gridLayer.height);
    g.strokeStyle = 'rgba(60,72,150,.2)';
    g.lineWidth = 1;
    for (let x = 1; x < C.COLS; x++) {
      g.beginPath(); g.moveTo(x * C.CELL + 0.5, 0); g.lineTo(x * C.CELL + 0.5, C.ROWS * C.CELL); g.stroke();
    }
    for (let y = 1; y < C.ROWS; y++) {
      g.beginPath(); g.moveTo(0, y * C.CELL + 0.5); g.lineTo(C.COLS * C.CELL, y * C.CELL + 0.5); g.stroke();
    }
  })();

  function drawBlock(ctx, px, py, size, color) {
    const b = Math.max(2, Math.round(size * 0.08));
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,.38)';           /* bevel: top + left  */
    ctx.fillRect(px + 1, py + 1, size - 2, b);
    ctx.fillRect(px + 1, py + 1, b, size - 2);
    ctx.fillStyle = 'rgba(0,0,0,.42)';                 /* bevel: bottom + right */
    ctx.fillRect(px + 1, py + size - 1 - b, size - 2, b);
    ctx.fillRect(px + size - 1 - b, py + 1, b, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,.14)';           /* inner glint */
    const gl = Math.max(2, Math.round(size * 0.18));
    ctx.fillRect(px + Math.round(size * 0.22), py + Math.round(size * 0.22), gl, gl);
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  }

  function render() {
    const E = Tetris.Engine.state;
    const TM = Tetris.Tetromino;
    bctx.save();
    if (E.shake > 0.5) bctx.translate((Math.random() - 0.5) * E.shake, (Math.random() - 0.5) * E.shake);

    bctx.drawImage(gridLayer, 0, 0);

    /* settled blocks */
    for (let y = 0; y < C.ROWS; y++) {
      for (let x = 0; x < C.COLS; x++) {
        const t = E.board[y][x];
        if (!t) continue;
        if (E.clearRows.indexOf(y) !== -1) {
          const p = E.clearT / C.CLEAR_MS;
          const flash = Math.sin(p * Math.PI * 6) * 0.5 + 0.5;
          bctx.fillStyle = 'rgba(255,255,255,' + (0.25 + 0.75 * flash).toFixed(3) + ')';
          bctx.fillRect(x * C.CELL, y * C.CELL, C.CELL, C.CELL);
        } else {
          drawBlock(bctx, x * C.CELL, y * C.CELL, C.CELL, TM.COLORS[t]);
        }
      }
    }

    /* ghost + active piece (ghost offset bug FIXED: includes piece.x) */
    if (E.piece && (E.state === 'playing' || E.state === 'paused')) {
      const gy = Tetris.Engine.ghostY();
      if (gy > E.piece.y) {
        bctx.save();
        bctx.globalAlpha = 0.32;
        bctx.strokeStyle = TM.COLORS[E.piece.type];
        bctx.lineWidth = 2;
        E.piece.shape.forEach((row, y) => row.forEach((v, x) => {
          if (v) bctx.strokeRect((E.piece.x + x) * C.CELL + 3, (gy + y) * C.CELL + 3, C.CELL - 6, C.CELL - 6);
        }));
        bctx.restore();
      }
      E.piece.shape.forEach((row, y) => row.forEach((v, x) => {
        if (v) drawBlock(bctx, (E.piece.x + x) * C.CELL, (E.piece.y + y) * C.CELL, C.CELL, TM.COLORS[E.piece.type]);
      }));
    }
    bctx.restore();
  }

  function drawNext() {
    const E = Tetris.Engine.state;
    const TM = Tetris.Tetromino;
    nctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!E.nextType) return;
    const shape = TM.SHAPES[E.nextType];
    let minX = 9, maxX = -1, minY = 9, maxY = -1;
    shape.forEach((row, y) => row.forEach((v, x) => {
      if (!v) return;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }));
    const cs = 22;
    const ox = (nextCanvas.width  - (maxX - minX + 1) * cs) / 2;
    const oy = (nextCanvas.height - (maxY - minY + 1) * cs) / 2;
    shape.forEach((row, y) => row.forEach((v, x) => {
      if (v) drawBlock(nctx, ox + (x - minX) * cs, oy + (y - minY) * cs, cs, TM.COLORS[E.nextType]);
    }));
  }

  Tetris.Render = { render, drawNext };
})();