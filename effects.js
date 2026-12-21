/* Particles on one canvas (idle when nothing moves) and synthesised sound. */
const Fx = (() => {
  const cv = document.getElementById('fx'), g = cv.getContext('2d');
  let parts = [], raf = 0, last = 0;
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * r; cv.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0);
  }
  function step(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    g.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => (p.t += dt) < p.life && p.y < innerHeight + 40);
    for (const p of parts) {
      if (p.t < 0) continue;
      const f = p.t / p.life;
      if (p.kind === 'ring') {
        g.globalAlpha = (1 - f) ** 1.5; g.strokeStyle = p.c; g.lineWidth = 7 * (1 - f) + 1;
        g.beginPath(); g.arc(p.x, p.y, p.r * (1 - (1 - f) ** 3), 0, 7); g.stroke(); continue;
      }
      p.vy += p.g * dt; p.vx *= p.drag; p.x += (p.vx + (p.sway ? Math.sin(p.t * 2 + p.a) * p.sway : 0)) * dt; p.y += p.vy * dt; p.a += p.va * dt;
      g.globalAlpha = Math.min(1, (1 - f) * 2.5); g.fillStyle = p.c;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, p.sway ? .35 + .65 * Math.abs(Math.cos(p.t * 2.300 + p.va)) : 1);
      const s = p.r; g.beginPath();
      if (p.kind === 'petal') { g.moveTo(0, s); g.bezierCurveTo(s * 1.100, s * .3, s * .8, -s, 0, -s * .7); g.bezierCurveTo(-s * .8, -s, -s * 1.100, s * .3, 0, s); }
      else { g.moveTo(0, -s); g.quadraticCurveTo(0, 0, s, 0); g.quadraticCurveTo(0, 0, 0, s); g.quadraticCurveTo(0, 0, -s, 0); g.quadraticCurveTo(0, 0, 0, -s); }
      g.fill(); g.restore();
    }
    g.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(step) : 0;
    if (!raf) g.clearRect(0, 0, innerWidth, innerHeight);
  }
  const go = () => { if (!raf) { size(); last = performance.now(); raf = requestAnimationFrame(step); } };
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
  function burst(x, y, k, combo) {
    parts.push({ kind: 'ring', x, y, r: 40 * k + 8 * combo, t: 0, life: .55, c: '#ffe2a0' });
    for (let i = 0; i < 16 + combo * 5; i++) {
      const a = R(0, 6.283), v = R(60, 260) * k, petal = i % 3 === 0;
      parts.push({ kind: petal ? 'petal' : 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: petal ? 160 : 260, drag: .97, r: petal ? R(4, 7) * k : R(4, 10) * k, a, va: R(-5, 5), sway: petal ? 20 : 0, t: 0, life: R(.5, 1.100), c: petal ? pick(['#ff9db5', '#ffd0da']) : pick(['#ffd25a', '#fff3cf', '#ffb02e']) });
    }
    go();
  }
  function petals() {
    for (let i = 0; i < 130; i++) parts.push({ kind: 'petal', x: R(-20, innerWidth), y: -20, vx: R(-10, 30), vy: R(50, 130), g: 6, drag: 1, r: R(6, 12), a: R(0, 6), va: R(-2, 2), sway: R(20, 60), t: -R(0, 4), life: 14, c: pick(['#ff9db5', '#ffd0da', '#ffb6c8', '#fff0f3', '#ffd25a']) });
    go();
  }
  addEventListener('resize', () => { if (raf) size(); });

  /* ---- sound ---- */
  let ac, out;
  function audio() {
    if (!ac) try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .5; out.connect(v); v.connect(ac.destination);
    } catch { return null; }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function tone(f, at, len, vol, type = 'sine') {
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .02);
  }
  function clack(at = 0, vol = .5, pitch = 1) { // stone on stone: a short filtered click with two dry partials
    const n = ac.createBufferSource(), b = ac.createBuffer(1, 1200, ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), v = ac.createGain();
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 6;
    n.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600 * pitch; f.Q.value = 1.200; v.gain.value = vol;
    n.connect(f); f.connect(v); v.connect(out); n.start(ac.currentTime + at);
    tone(1850 * pitch, at, .05, vol * .25); tone(1130 * pitch, at, .07, vol * .2);
  }
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const play = {
    pick: () => clack(0, .45, 1),
    match: c => { clack(.16, .7, .95); clack(.19, .4, 1.200); tone(scale[c], .18, .7, .16); tone(scale[Math.min(c + 2, 7)], .26, .9, .12); },
    block: () => { tone(150, 0, .12, .3, 'triangle'); clack(0, .15, .4); },
    undo: () => { clack(0, .35, .8); clack(.07, .25, .7); },
    mix: () => { for (let i = 0; i < 16; i++) clack(i * .045 + Math.random() * .03, .2 + Math.random() * .25, .8 + Math.random() * .5); },
    hint: () => { tone(880, 0, .4, .1); tone(1318.5, .09, .5, .09); },
    dead: () => { tone(330, 0, .5, .13, 'triangle'); tone(262, .16, .8, .13, 'triangle'); },
    win: () => [0, 2, 3, 4, 5, 7, 5, 7].forEach((n, i) => { tone(scale[n], i * .13, 1.300, .16); tone(scale[n] / 2, i * .13, 1.100, .07, 'triangle'); }),
  };
  const sound = (name, arg) => { if (audio()) try { play[name](arg); } catch {} };
  return { burst, petals, sound, clear: () => parts = [] };
})();
