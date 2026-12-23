/* Game state, board drawing, input, and the live solvability check. */
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const { LAYOUTS, links, isFree, group, rng, pairDeck, layPairs } = Rules;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let opt = { lang: (navigator.language || 'de').startsWith('de') ? 'de' : 'en', table: 'lacquer', live: true, dim: true, index: true, sound: true, fx: true, full: false, ...load('mj-options', {}) };
  let stats = load('mj-stats', {});
  let game = null;              // plain JSON, saved after every move
  let link = [], tiles = [];    // links and places of the current layout
  let els = [], shades = [];    // one button and one shadow per tile
  let sel = -1, focus = -1, unit = 1, box = { x: 0, y: 0 };
  let hinted = [];              // the pair shown by a hint, until the next move
  let line = null;              // a proven winning line from the current position
  let worker = null, job = 0, pending = null;
  let combo = 0, streak = null, toastTimer = 0; // streak: the running bonus bar, also the bonus clock
  const T = () => TEXT[opt.lang], motion = () => opt.fx && !calm.matches;
  const snd = (n, a) => { if (opt.sound) Fx.sound(n, a); };
  const has = i => game.alive[i];
  const present = () => tiles.map((_, i) => i).filter(has);
  const clock = s => { const h = s / 3600 | 0, m = (s / 60 | 0) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const total = () => Math.max(0, game.score - (game.fee || 0)); // hint costs are kept apart, so undo cannot refund them
  const num = n => n.toLocaleString(opt.lang === 'de' ? 'de-DE' : 'en-GB');

  function name(face) {
    const n = T().names, k = face[0], v = +face[1];
    return Array.isArray(n[k]) ? n[k][v - 1] : `${n[k]} ${v}`;
  }
  function toast(msg, ms = 3200) {
    $('toast').textContent = msg; $('toast').classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
  }

  /* ---------- Starting and saving ---------- */
  function start(layout, seed = Math.random() * 2 ** 31 | 0, daily = '', used = false) { // used: no records, see won()
    const all = LAYOUTS[layout].tiles, l = links(all), rnd = rng(seed);
    const deal = layPairs(l, all.map((_, i) => i), pairDeck(all.length, rnd), rnd);
    game = { v: 1, layout, seed, daily, faces: all.map((_, i) => deal.faces[i]), alive: all.map(() => true), hist: [], known: [1], score: 0, fee: 0, time: 0, used, over: false };
    line = deal.line;
    mount(); dealIn(); save();
  }
  function save() { store('mj-game', game); }
  function valid(g) {
    const l = g && LAYOUTS[g.layout];
    return !!l && g.v === 1 && g.faces?.length === l.tiles.length && g.alive?.length === l.tiles.length && Array.isArray(g.hist) && Array.isArray(g.known);
  }
  function resume(g) { game = g; line = null; mount(); afterMove(); }
  function mount() {
    tiles = LAYOUTS[game.layout].tiles; link = links(tiles); sel = focus = -1; hinted = []; endStreak(); cancelCheck(); Fx.clear();
    build(); refresh();
  }

  /* ---------- Drawing the board ---------- */
  const { W, H, D } = Tiles;
  const spot = i => { const [x, y, z] = tiles[i]; return [x * W / 2 - z * D, y * H / 2 - z * D]; };
  function build() {
    const top = Math.max(...tiles.map(t => t[2]));
    $('board').innerHTML = Array.from({ length: top + 1 }, (_, z) => `<div class="sh" id="sh${z}"></div><div class="ly" id="ly${z}"></div>`).join('') + '<div id="fly"></div>';
    els = []; shades = [];
    const order = tiles.map((_, i) => i).sort((a, b) => tiles[a][0] + tiles[a][1] - tiles[b][0] - tiles[b][1]);
    for (const i of order) {
      const b = document.createElement('button'), s = document.createElement('b');
      b.className = 'tile'; b.dataset.i = i; b.tabIndex = -1; b.innerHTML = Tiles.svg(game.faces[i]);
      $('ly' + tiles[i][2]).append(b); $('sh' + tiles[i][2]).append(s);
      els[i] = b; shades[i] = s; b.hidden = s.hidden = !has(i);
    }
    place();
  }
  function place() {
    if (!game) return;
    const m = $('board').parentElement, aw = m.clientWidth - 20, ah = m.clientHeight - 20;
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    tiles.forEach((_, i) => { const [x, y] = spot(i); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + W + D); y1 = Math.max(y1, y + H + D); });
    unit = Math.max(.2, Math.min(aw / (x1 - x0), ah / (y1 - y0), 1.500));
    const bw = (x1 - x0) * unit, bh = (y1 - y0) * unit, r = devicePixelRatio || 1, px = v => Math.round(v * r) / r + 'px';
    box = { x: x0, y: y0 };
    Object.assign($('board').style, { width: bw + 'px', height: bh + 'px', left: px((m.clientWidth - bw) / 2), top: px((m.clientHeight - bh) / 2) });
    tiles.forEach((_, i) => {
      const [x, y] = spot(i), l = (x - x0) * unit, t = (y - y0) * unit;
      Object.assign(els[i].style, { left: px(l), top: px(t), width: (W + D) * unit + 'px', height: (H + D) * unit + 'px' });
      Object.assign(shades[i].style, { left: l + (D + 4) * unit + 'px', top: t + (D + 5) * unit + 'px', width: W * unit + 'px', height: H * unit + 'px' });
    });
  }
  function freePairs() {
    const g = {}; let n = 0;
    present().filter(i => isFree(link[i], has)).forEach(i => { const k = group(game.faces[i]); n += g[k] = (g[k] ?? -1) + 1; });
    return n;
  }
  function refresh() {
    const p = present();
    p.forEach(i => {
      const blocked = !isFree(link[i], has), b = els[i];
      b.classList.toggle('blk', blocked); b.classList.toggle('sel', i === sel); b.classList.toggle('hint', hinted.includes(i)); b.classList.remove('why');
      b.setAttribute('aria-label', name(game.faces[i]) + (blocked ? ', ' + T().isBlocked : ''));
      b.setAttribute('aria-pressed', i === sel); b.tabIndex = -1;
    });
    if (!has(focus)) focus = p.find(i => isFree(link[i], has)) ?? -1;
    if (focus >= 0) els[focus].tabIndex = 0;
    $('sLeft').textContent = p.length; $('sMoves').textContent = freePairs(); $('sScore').textContent = num(total()); $('sTime').textContent = clock(game.time);
    $('bUndo').disabled = !game.hist.length || game.over;
    for (const b of ['bHint', 'bCheck', 'bMix']) $(b).disabled = game.over;
    drawChip();
  }

  /* ---------- The solvability check ---------- */
  const known = () => game.known[game.hist.length] || 0;
  const setKnown = s => { game.known.length = game.hist.length + 1; game.known[game.hist.length] = s; };
  function cancelCheck() { if (pending) { worker?.terminate(); worker = null; pending.done(null); pending = null; } }
  /* Does the line we already have still clear the board? Then no search is needed. */
  function lineHolds() {
    if (!line) return false;
    const here = new Set(present()), h = j => here.has(j), rest = line.filter(([a, b]) => h(a) && h(b));
    const odd = line.flatMap(([a, b]) => h(a) !== h(b) ? [h(a) ? a : b] : []);
    if (odd.length === 2) { // the player split two pairs of the line: play the leftovers together at the later point
      const k = line.findLastIndex(p => p.includes(odd[0]) || p.includes(odd[1]));
      rest.splice(line.slice(0, k).filter(([a, b]) => h(a) && h(b)).length, 0, odd);
    }
    if (rest.length * 2 !== here.size) return false;
    for (const [a, b] of rest) {
      if (!isFree(link[a], h) || !isFree(link[b], h) || group(game.faces[a]) !== group(game.faces[b])) return false;
      here.delete(a); here.delete(b);
    }
    line = rest; return true;
  }
  /* Resolves to 1 (winnable), -1 (proven lost), 0 (undecided in time), null (overtaken by another move). */
  function analyse(ms = 15000) {
    if (pending) return pending.promise;
    if (known() === -1) return Promise.resolve(-1);
    if (lineHolds()) { setKnown(1); return Promise.resolve(1); }
    const id = ++job, q = { layout: game.layout, faces: game.faces, present: present(), ms };
    let done; const promise = new Promise(r => done = r);
    pending = { done, promise }; drawChip();
    const finish = r => {
      if (id !== job || !pending) return;
      pending = null; line = r.state === 1 ? r.line : null; setKnown(r.state); save(); drawChip(); done(r.state);
    };
    const local = () => setTimeout(() => { if (pending && id === job) finish(Rules.solve(link, q.faces, q.present, 1500)); }, 30);
    try {
      worker ??= new Worker('solver-worker.js');
      worker.onmessage = e => { if (e.data.id === id) finish(e.data); };
      worker.onerror = () => { worker = null; local(); };
      worker.postMessage({ id, ...q });
    } catch { worker = null; local(); }
    return promise;
  }
  const MARK = { yes: 'M5 12.500L10 17.500L19 7', no: 'M6 6L18 18M18 6L6 18', wait: 'M12 4A8 8 0 1 1 4 12', idle: 'M12 6V13M12 17.500V18', open: 'M12 6V13M12 17.500V18' };
  function drawChip() {
    const k = known(), tested = game.known.length > game.hist.length && game.known[game.hist.length] !== undefined;
    const s = pending ? 'wait' : k === 1 ? 'yes' : k === -1 ? 'no' : tested && game.known[game.hist.length] === 0 ? 'open' : 'idle', c = $('chip');
    c.hidden = game.over; c.dataset.s = s;
    c.firstElementChild.innerHTML = `<svg class="i" viewBox="0 0 24 24"><path d="${MARK[s]}"/></svg>`;
    c.lastElementChild.innerHTML = T().chip[s] + (s === 'no' ? `<small>${T().chip.noSub}</small>` : '');
  }
  async function check() {
    const s = await analyse(30000);
    if (s === null) return;
    snd(s === 1 ? 'hint' : 'dead'); toast(s === 1 ? T().yes(present().length / 2) : s === -1 ? T().no : T().open, 4500);
  }
  function afterMove() {
    refresh(); save();
    if (!present().length) return won();
    if (known() !== -1 && (opt.live || line)) {
      const before = game.known[game.hist.length - 1];
      if (lineHolds()) { setKnown(1); drawChip(); }
      else if (opt.live) analyse().then(s => { if (s === -1 && before !== -1 && freePairs()) snd('dead'); });
    }
    if (!freePairs()) setTimeout(() => { if (!game.over && present().length && !freePairs()) ended(false); }, motion() ? 650 : 50);
  }

  /* ---------- Bonus streak ----------
     The next pair counts for more while the bar runs. It stands still with the clock: in dialogs and hidden tabs. */
  const STREAK_MS = 7000;
  function endStreak() { combo = 0; streak?.cancel(); streak = null; $('streak').classList.remove('on'); }
  function runStreak() {
    streak?.cancel(); $('streak').classList.add('on');
    streak = $('streak').firstElementChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: STREAK_MS, fill: 'forwards' });
    streak.onfinish = endStreak;
  }
  function holdStreak() {
    if (!streak || streak.playState === 'finished') return;
    if (document.hidden || dialogs.some(d => d.open)) streak.pause(); else streak.play();
  }

  /* ---------- Moves ---------- */
  function pick(i) {
    if (game.over || !has(i)) return;
    if (document.activeElement?.classList.contains('tile')) setFocus(i);
    if (!isFree(link[i], has)) {
      snd('block'); toast(T().blocked, 1400);
      if (motion()) els[i].animate({ transform: ['none', 'translateX(-5px)', 'translateX(5px)', 'translateX(-3px)', 'none'] }, 220);
      const up = link[i].up.filter(has), why = up.length ? up : [...link[i].left, ...link[i].right].filter(has);
      why.forEach(j => els[j].classList.add('why')); setTimeout(() => els.forEach(e => e.classList.remove('why')), 700);
      return;
    }
    if (i === sel) { sel = -1; snd('pick'); return refresh(); }
    if (sel < 0 || group(game.faces[i]) !== group(game.faces[sel])) { sel = i; snd('pick'); return refresh(); }
    match(sel, i);
  }
  function match(a, b) {
    combo = Math.min(combo + 1, 5); runStreak();
    cancelCheck(); sel = -1; hinted = [];
    const gain = 100 * combo, prev = known();
    game.hist.push({ a, b, s: game.score }); game.score += gain;
    game.known.length = game.hist.length; if (prev === -1) setKnown(-1); // once lost, always lost
    fly(a, b, gain); snd('match', combo - 1);
    for (const i of [a, b]) { game.alive[i] = false; els[i].hidden = shades[i].hidden = true; }
    afterMove();
  }
  function fly(a, b, gain) {
    if (!motion()) return;
    const layer = $('fly'), A = els[a], B = els[b], p = e => [parseFloat(e.style.left), parseFloat(e.style.top)];
    const [ax, ay] = p(A), [bx, by] = p(B), w = (W + D) * unit, h = (H + D) * unit, half = W * unit / 2, left = ax <= bx ? 1 : -1;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, m = $('board').getBoundingClientRect();
    [[A, ax, ay, -left], [B, bx, by, left]].forEach(([e, x, y, side]) => {
      const c = e.cloneNode(true); c.hidden = false; c.className = 'tile'; c.tabIndex = -1; c.removeAttribute('data-i'); c.setAttribute('aria-hidden', 'true'); layer.append(c);
      const tx = mx + side * half - x, ty = my - y;
      c.animate([
        { transform: 'translate(-5%,-7%) scale(1)', easing: 'ease-out' },
        { transform: `translate(${tx * .15 + side * w * .35}px,${ty * .15 - h * .3}px) scale(1.12)`, offset: .3, easing: 'cubic-bezier(.6,0,.9,.6)' },
        { transform: `translate(${tx}px,${ty}px) scale(1.12)`, offset: .62, opacity: 1 },
        { transform: `translate(${tx}px,${ty}px) scale(1.2)`, offset: .72, opacity: 1 },
        { transform: `translate(${tx - side * half * .6}px,${ty - h * .1}px) scale(.3)`, opacity: 0 }], { duration: 520, fill: 'forwards' }).onfinish = () => c.remove();
    });
    const c = combo;
    setTimeout(() => {
      Fx.burst(m.left + mx + w / 2, m.top + my + h / 2, Math.max(.7, Math.min(unit * 1.300, 1.500)), c);
      const s = document.createElement('div'); s.className = 'pop'; s.textContent = '+' + gain + (c > 1 ? `  ×${c}` : '');
      layer.append(s); s.style.left = Math.max(0, Math.min(mx + w / 2 - s.offsetWidth / 2, layer.clientWidth - s.offsetWidth)) + 'px'; s.style.top = my + 'px';
      s.animate([{ transform: 'translateY(6px) scale(.7)', opacity: 0 }, { transform: 'translateY(-10px) scale(1.1)', opacity: 1, offset: .25 }, { transform: 'translateY(-44px)', opacity: 0 }], { duration: 950, fill: 'forwards' }).onfinish = () => s.remove();
    }, 320);
  }
  function back() { // takes back one entry without redrawing everything
    const h = game.hist.pop(); if (!h) return;
    if (h.faces) { game.faces = h.faces; tiles.forEach((_, i) => els[i].innerHTML = Tiles.svg(game.faces[i])); }
    else for (const i of [h.a, h.b]) {
      game.alive[i] = true; els[i].hidden = shades[i].hidden = false;
      if (motion()) els[i].animate([{ transform: 'translateY(-24px) scale(1.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-in' });
    }
    game.score = h.s; game.known.length = game.hist.length + 1; line = null; sel = -1; hinted = []; endStreak();
  }
  function undo() { if (!game.hist.length || game.over) return; cancelCheck(); back(); snd('undo'); refresh(); save(); if (opt.live && freePairs()) analyse(); }
  /* Goes back move by move until the solver confirms that the position can be won. */
  async function rewind() {
    cancelCheck(); let n = 0;
    while (game.hist.length) {
      back(); n++; refresh();
      const s = known() === 1 ? 1 : await analyse();
      if (s === null) return;
      if (s === 1) break;
    }
    snd('undo'); save(); analyse(); toast(T().rewound(n), 4000);
  }
  async function hint() {
    if (game.over || !freePairs()) return;
    const s = await analyse(); if (s === null) return;
    let p = s === 1 ? line[0] : null;
    if (!p) { const f = present().filter(i => isFree(link[i], has)); for (const a of f) { const b = f.find(j => j > a && group(game.faces[j]) === group(game.faces[a])); if (b !== undefined) { p = [a, b]; break; } } }
    if (!hinted.length) { game.fee = (game.fee || 0) + 50; game.used = true; }
    hinted = p; sel = -1; refresh(); snd('hint'); save();
    toast(s === 1 ? T().hintGood : s === -1 ? T().hintDead : T().hintOpen);
  }
  function mix() {
    const p = present(); if (game.over || !p.length) return;
    cancelCheck();
    const g = {}; p.forEach(i => (g[group(game.faces[i])] ??= []).push(game.faces[i]));
    const deck = Rules.shuffle(Object.values(g).flatMap(f => { Rules.shuffle(f, Math.random); return f.length === 4 ? [[f[0], f[1]], [f[2], f[3]]] : [f]; }), Math.random);
    const deal = layPairs(link, p, deck, Math.random);
    if (!deal) { toast(T().noMix, 5000); if (opt.live) analyse(); return; }
    game.hist.push({ faces: game.faces.slice(), s: game.score });
    p.forEach(i => game.faces[i] = deal.faces[i]);
    game.score = Math.max(0, game.score - 300); game.used = true; line = deal.line; setKnown(1); sel = -1; hinted = []; endStreak(); snd('mix');
    p.forEach(i => {
      const swap = () => { if (els[i]) els[i].innerHTML = Tiles.svg(game.faces[i]); };
      if (!motion()) return swap();
      const d = Math.random() * 220;
      els[i].animate([{ transform: 'none' }, { transform: 'scaleX(0) translateY(-8px)' }, { transform: 'none' }], { duration: 380, delay: d, easing: 'ease-in-out' });
      setTimeout(swap, d + 190);
    });
    refresh(); save(); toast(T().mixed);
  }
  function dealIn() {
    snd('mix'); if (!motion()) return;
    tiles.forEach(([x, y, z], i) => {
      const o = { duration: 300, delay: z * 130 + (x + y) * 11, easing: 'cubic-bezier(.3,.8,.4,1)', fill: 'backwards' };
      els[i].animate([{ transform: 'translate(-14px,-46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], o);
      shades[i].animate([{ opacity: 0 }, { opacity: 1 }], o);
    });
  }

  /* ---------- Ending ---------- */
  /* Records need a fair game: no hint, no shuffle, and a deal the player has not seen before. */
  function won() {
    game.over = true; cancelCheck(); endStreak();
    game.score += Math.max(0, 3000 - game.time * 4);
    const s = stats[game.layout] ??= { won: 0 }, rec = game.used ? { helped: true } : { time: !s.time || game.time < s.time, score: !s.score || total() > s.score };
    s.won++; if (rec.time) s.time = game.time; if (rec.score) s.score = total();
    store('mj-stats', stats); refresh(); save();
    setTimeout(() => { snd('win'); if (motion()) Fx.petals(); ended(true, rec); }, motion() ? 700 : 50);
  }
  let endState = null;
  function ended(win, rec = {}) {
    endState = [win, rec]; const t = T(), l = t.layouts[game.layout];
    $('endT').textContent = win ? t.winT : t.stuckT; $('endP').textContent = win ? t.winP(l) + (rec.helped ? ' ' + t.helped : '') : t.stuckP(present().length);
    $('res').hidden = !win;
    $('res').innerHTML = [[t.time, clock(game.time), rec.time], [t.points, num(total()), rec.score]]
      .map(([a, b, r]) => `<div><span>${a}</span><b>${b}</b>${r ? `<em>${t.record}</em>` : ''}</div>`).join('');
    $('endA').innerHTML = win ? `<button class="btn" data-a="retry">${t.retry}</button><button class="btn alt" data-a="new">${t.another}</button>`
      : `<button class="btn" data-a="rewind">${t.rewind}</button><button class="btn alt" data-a="mix">${t.mix}</button><button class="btn alt" data-a="again">${t.again}</button>`;
    open('dEnd');
  }

  /* ---------- Dialogs and settings ---------- */
  const dialogs = [...document.querySelectorAll('dialog')];
  const shut = () => dialogs.forEach(d => d.open && d.close());
  const open = id => { shut(); $(id).showModal(); $(id).scrollTop = 0; holdStreak(); };
  dialogs.forEach(d => d.addEventListener('close', holdStreak));
  document.addEventListener('open-dialog', e => open(e.detail)); // used by pwa.js
  document.addEventListener('visibilitychange', holdStreak);
  function thumb(l) {
    const t = LAYOUTS[l].tiles, w = Math.max(...t.map(p => p[0])) + 2, h = Math.max(...t.map(p => p[1])) + 2, C = ['#17784a', '#3f8f5f', '#c9b387', '#f1dfb6', '#fffdf6'];
    return `<svg viewBox="-2 -2 ${w * 6 + 4} ${h * 8 + 4}" aria-hidden="true">${[...t].sort((a, b) => a[2] - b[2]).map(([x, y, z]) => `<rect x="${x * 6 - z * 1.800}" y="${y * 8 - z * 1.800}" width="11.400" height="15.400" rx="1.500" fill="${C[z]}" stroke="#2a1512" stroke-width=".7"/>`).join('')}</svg>`;
  }
  function drawLayouts() {
    const t = T(), tall = innerHeight > innerWidth, order = tall ? ['lotus', 'pagoda', 'garden', 'cube', 'turtle', 'fortress'] : ['turtle', 'fortress', 'garden', 'lotus', 'pagoda', 'cube'];
    $('lays').innerHTML = order.map(l => {
      const L = LAYOUTS[l], s = stats[l];
      return `<button data-a="layout" data-l="${l}" aria-current="${game?.layout === l}">${thumb(l)}<strong>${t.layouts[l]}</strong><span>${t.tiles(L.tiles.length)}, ${t.levels[L.level]}</span><span>${s?.time ? t.best(clock(s.time)) : s?.won ? t.wonOnly : tall && L.cols > 9 ? t.wide : t.noBest}</span></button>`;
    }).join('');
  }
  function words() { // applies language and settings to the whole page
    const t = T(); root.lang = opt.lang; root.dataset.table = opt.table;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t[e.dataset.t]);
    document.querySelectorAll('.x').forEach(e => e.setAttribute('aria-label', t.close));
    document.querySelectorAll('#lang span').forEach(e => e.classList.toggle('on', e.dataset.l === opt.lang));
    $('lang').ariaLabel = t.language; $('bApp').ariaLabel = $('bApp').title = t.install;
    $('bHelp').ariaLabel = $('bHelp').title = t.help; $('bSet').ariaLabel = $('bSet').title = t.settings;
    $('bSound').ariaLabel = $('bSound').title = opt.sound ? t.soundOn : t.soundOff;
    $('bSound').querySelector('.on').style.display = opt.sound ? '' : 'none'; $('bSound').querySelector('.off').style.display = opt.sound ? 'none' : '';
    drawFull();
    $('defs').innerHTML = Tiles.defs(opt.index, t.winds);
    $('board').classList.toggle('dim', opt.dim);
    const col = { lacquer: '#a92a22', jade: '#23705c', night: '#3a4a86' };
    $('tables').innerHTML = Object.keys(col).map(k => `<button data-a="table" data-l="${k}" aria-pressed="${opt.table === k}"><i style="background:${col[k]}"></i>${t.tables[k]}</button>`).join('');
    $('sets').innerHTML = Object.entries(t.sets).map(([k, [a, b]]) => `<label class="set"><span><b>${a}</b><small>${b}</small></span><input type="checkbox" role="switch" id="o-${k}" data-o="${k}" ${opt[k] ? 'checked' : ''}></label>`).join('');
    $('helpText').innerHTML = t.helpHtml(f => `<div class="demo">${f.map(i => `<span role="img" aria-label="${name(i)}">${Tiles.svg(i)}</span>`).join('')}</div>`);
    if (game) { refresh(); drawLayouts(); $('askP').textContent = t.askP(present().length); if ($('dEnd').open) ended(...endState); }
  }
  function change(k, v) { opt[k] = v; store('mj-options', opt); words(); if (k === 'live' && v && !game.over) analyse(); }

  /* ---------- Full screen: hides the system bars, also in the installed app ---------- */
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function setFull(on) {
    try {
      const r = on ? (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen())
        : document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      r?.catch?.(() => {});
    } catch {}
  }
  const bare = matchMedia('(display-mode: fullscreen)'); // the installed Android app
  function drawFull() {
    const b = $('bFull'), on = isFull();
    b.hidden = !(document.fullscreenEnabled || document.webkitFullscreenEnabled) || (bare.matches && !on); // no use on iPhones, or when the app already starts without bars
    b.ariaLabel = b.title = T().full[+on];
    b.querySelector('.in').style.display = on ? 'none' : ''; b.querySelector('.out').style.display = on ? '' : 'none';
  }
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, drawFull);
  bare.addEventListener?.('change', drawFull);
  // Browsers only allow full screen after a tap, so the installed app returns to it with the first one.
  if (opt.full && matchMedia('(display-mode: standalone)').matches) document.addEventListener('click', e => { if (!e.target.closest('#bFull') && !isFull()) setFull(true); }, { once: true, capture: true });

  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  /* Asks first when a running game would be lost. */
  let next = null;
  function leave(go) {
    if (game.over || !game.hist.length || !freePairs()) { shut(); return go(); }
    next = go; $('askP').textContent = T().askP(present().length); open('dAsk');
  }
  function daily() { // only the first go at today's deal counts for records
    const d = today(), seen = load('mj-daily', 0) === d;
    store('mj-daily', d); start(['lotus', 'pagoda', 'cube'][d % 3], d, String(d), seen);
  }
  const act = {
    close: shut, undo, hint, check,
    full: () => { opt.full = !isFull(); store('mj-options', opt); setFull(opt.full); },
    mix: () => { shut(); mix(); }, rewind: () => { shut(); rewind(); },
    new: () => { drawLayouts(); open('dNew'); }, settings: () => open('dSet'), help: () => open('dHelp'),
    sound: () => { change('sound', !opt.sound); snd('pick'); toast(opt.sound ? T().soundOn : T().soundOff, 1300); },
    go: () => { shut(); next?.(); next = null; },
    layout: b => leave(() => start(b.dataset.l)), retry: () => { shut(); start(game.layout); },
    again: () => leave(() => start(game.layout, game.seed, game.daily, true)),
    daily: () => leave(daily),
    table: b => change('table', b.dataset.l),
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.id === 'lang') return change('lang', opt.lang === 'de' ? 'en' : 'de');
    if (b?.id === 'chip') return b.dataset.s === 'no' ? rewind() : check();
    if (b?.dataset.a) return act[b.dataset.a](b);
    if (b?.dataset.i) return pick(+b.dataset.i);
    if (e.target.tagName === 'DIALOG') return shut(); // click on the backdrop
    if (e.target.closest('main') && sel >= 0) { sel = -1; refresh(); }
  });
  $('sets').addEventListener('change', e => { const k = e.target.dataset.o; change(k, e.target.checked); $('o-' + k).focus(); });

  /* ---------- Keyboard ---------- */
  function setFocus(i) { if (has(focus)) els[focus].tabIndex = -1; focus = i; els[i].tabIndex = 0; els[i].focus({ preventScroll: true }); }
  function step(dx, dy) {
    if (focus < 0) return;
    if (!document.activeElement.classList.contains('tile')) return setFocus(focus);
    const [x, y] = spot(focus); let best = -1, cost = 1e9;
    present().filter(i => i !== focus && isFree(link[i], has)).forEach(i => {
      const [a, b] = spot(i), along = (a - x) * dx + (b - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx);
      if (along > 4 && along + off * 2.500 < cost) { cost = along + off * 2.500; best = i; }
    });
    if (best >= 0) setFocus(best);
  }
  document.addEventListener('keydown', e => {
    if (dialogs.some(d => d.open) || e.ctrlKey || e.metaKey || e.altKey) return;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (arrows) { e.preventDefault(); return step(...arrows); }
    const k = { u: 'undo', h: 'hint', p: 'check', m: 'mix', n: 'new', f: 'full' }[e.key.toLowerCase()];
    if (k) act[k](); else if (e.key === 'Escape' && sel >= 0) { sel = -1; refresh(); }
  });

  /* ---------- Clock, resize, boot ---------- */
  setInterval(() => {
    if (!game || game.over || document.hidden || dialogs.some(d => d.open)) return;
    $('sTime').textContent = clock(++game.time); if (game.time % 5 === 0) save();
  }, 1000);
  addEventListener('pagehide', () => game && save());
  const sizer = new ResizeObserver(place); sizer.observe($('board').parentElement);

  words();
  const kept = load('mj-game', null);
  if (valid(kept) && !kept.over) resume(kept);
  else start(valid(kept) ? kept.layout : innerHeight > innerWidth ? 'lotus' : 'turtle'); // after a win: the same layout again
}
