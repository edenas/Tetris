'use strict';
/* ============ TETRIS · tetromino definitions, rotation, 7-bag ============ */
(function () {
  const COLORS = {
    I: '#19d3f3', O: '#f7d31c', T: '#b45ef0', S: '#2ecc4a',
    Z: '#f34a4a', J: '#3f6cf0', L: '#f08a2e',
  };
  const SHAPES = {
    I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    J: [[1,0,0],[1,1,1],[0,0,0]],
    L: [[0,0,1],[1,1,1],[0,0,0]],
    O: [[1,1],[1,1]],
    S: [[0,1,1],[1,1,0],[0,0,0]],
    T: [[0,1,0],[1,1,1],[0,0,0]],
    Z: [[1,1,0],[0,1,1],[0,0,0]],
  };
  const TYPES = Object.keys(SHAPES);
  const KICKS = [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1]];

  const rotCW  = m => m[0].map((_, c) => m.map(r => r[c]).reverse());
  const rotCCW = m => m[0].map((_, c) => m.map(r => r[m.length - 1 - c]));

  /* 7-bag randomizer (Fisher-Yates) */
  let bag = [];
  function refill() {
    bag = TYPES.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  function draw() { if (bag.length === 0) refill(); return bag.pop(); }
  function resetBag() { bag = []; }

  Tetris.Tetromino = { COLORS, SHAPES, TYPES, KICKS, rotCW, rotCCW, draw, resetBag };
})();