'use strict';
/* ============ TETRIS · WebAudio sfx (lazy context, resume on gesture) ============ */
(function () {
  let actx = null;
  let muted = false;

  function ctx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      actx = new AC();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }

  function beep(freq, dur, type, vol, when) {
    if (muted) return;
    try {
      const c = ctx();
      const t = c.currentTime + (when || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (e) { /* audio unavailable */ }
  }

  const sfx = {
    move:   () => beep(220, 0.035, 'square', 0.03),
    rotate: () => beep(330, 0.05, 'square', 0.04),
    hard:   () => { beep(130, 0.08, 'triangle', 0.09); beep(80, 0.1, 'triangle', 0.08, 0.02); },
    clear:  n  => [440, 554, 659, 880].slice(0, Math.min(n, 4) + 1).forEach((f, i) => beep(f, 0.09, 'square', 0.05, i * 0.05)),
    tetris: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.12, 'square', 0.06, i * 0.06)),
    level:  () => [392, 523, 659].forEach((f, i) => beep(f, 0.1, 'square', 0.05, i * 0.07)),
    over:   () => [392, 311, 247, 165].forEach((f, i) => beep(f, 0.2, 'sawtooth', 0.05, i * 0.15)),
    pause:  () => beep(262, 0.08, 'square', 0.04),
  };

  /* Autoplay policy: resume once on first user gesture */
  const resume = () => { try { if (actx) actx.resume(); } catch (e) {} };
  document.addEventListener('pointerdown', resume, { once: true });
  document.addEventListener('keydown', resume, { once: true });

  Tetris.Audio = {
    sfx,
    toggleMute() { muted = !muted; },
    setMuted(m) { muted = !!m; },
    isMuted() { return muted; },
  };
})();