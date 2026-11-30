'use strict';
/* ============ TETRIS · config & constants ============ */
window.Tetris = window.Tetris || {};

Tetris.Config = {
  COLS: 10,
  ROWS: 20,
  CELL: 30,
  DAS: 160,                 // auto-shift delay (ms)
  ARR: 40,                  // auto-shift repeat (ms)
  CLEAR_MS: 340,            // line-clear flash duration
  LS_HIGH: 'tetrarcade_high_v1',
  SCORES: [0, 100, 300, 500, 800],  // points per 0..4 lines, before level mult
  SPEED: { base: 900, factor: 0.82, min: 70 },       // gravity ms per row
  SOFT: { factor: 0.12, min: 35 },                   // soft-drop gravity
  DROP: { soft: 1, hard: 2 },                        // points per row dropped
  LINES_PER_LEVEL: 10,
  SHAKE: { decay: 0.04, hard: 3, clear: 4, tetris: 9, over: 12 },
};