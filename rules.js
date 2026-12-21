/* Mahjongg rules: layouts, dealing, and the exact solvability solver.
   Used by the page and by solver-worker.js; holds no DOM code. */
const Rules = (() => {
  /* ---------- Layouts. x and y count half tiles, z counts layers. ---------- */
  // rows: how many tiles in each row, centred in `cols` columns, starting at row `y0`
  const rows = (cols, z, y0, counts) => counts.flatMap((n, r) =>
    Array.from({ length: n }, (_, i) => [cols - n + i * 2, (y0 + r) * 2, z]));
  const rect = (x0, x1, y0, y1, z) => {
    const out = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x * 2, y * 2, z]);
    return out;
  };
  const LAYOUTS = {
    turtle: { cols: 15, level: 2, tiles: [
      ...[[1, 12], [3, 10], [2, 11], [1, 12], [1, 12], [2, 11], [3, 10], [1, 12]].flatMap(([a, b], y) => rect(a, b, y, y, 0)),
      [0, 7, 0], [26, 7, 0], [28, 7, 0],
      ...rect(4, 9, 1, 6, 1), ...rect(5, 8, 2, 5, 2), ...rect(6, 7, 3, 4, 3), [13, 7, 4]] },
    lotus: { cols: 8, level: 2, tiles: [
      ...rows(8, 0, 0, [4, 6, 8, 8, 8, 8, 8, 6, 4]), ...rows(8, 1, 1, [4, 6, 6, 6, 6, 6, 4]),
      ...rows(8, 2, 2, [4, 6, 6, 6, 4]), ...rows(8, 3, 2, [2, 4, 4, 4, 2]), ...rows(8, 4, 3.5, [2, 2])] },
    pagoda: { cols: 8, level: 2, tiles: [
      ...rows(8, 0, 0, [2, 4, 6, 4, 6, 8, 6, 8, 8, 8]), ...rows(8, 1, 1, [2, 4, 2, 4, 6, 4, 6, 6, 6]),
      ...rows(8, 2, 2, [2, 2, 2, 4, 4, 4, 4, 4]), ...rows(8, 3, 4, [2, 2, 2, 2, 2, 2]), ...rows(8, 4, 5, [2, 2, 2])] },
    garden: { cols: 6, level: 1, tiles: [
      ...rows(6, 0, 0, [4, 6, 6, 6, 6, 6, 4]), ...rows(6, 1, 1, [4, 4, 4, 4, 4]),
      ...rows(6, 2, 2, [2, 4, 2]), ...rows(6, 3, 2, [2, 2, 2])] },
    fortress: { cols: 12, level: 3, tiles: [
      ...rect(0, 11, 0, 6, 0), ...rect(0, 11, 0, 0, 1), ...rect(0, 11, 6, 6, 1), ...rect(0, 0, 1, 5, 1), ...rect(11, 11, 1, 5, 1),
      ...rect(4, 7, 2, 4, 1), ...rect(0, 1, 0, 0, 2), ...rect(10, 11, 0, 0, 2), ...rect(0, 1, 6, 6, 2), ...rect(10, 11, 6, 6, 2),
      ...rect(5, 6, 2, 4, 2)] },
    cube: { cols: 6, level: 3, tiles: [...rect(0, 5, 0, 7, 0), ...rect(0, 5, 0, 7, 1), ...rect(0, 5, 0, 7, 2)] },
  };

  /* For each tile: the tiles that sit on it, and those touching its left and right edge. */
  function links(tiles) {
    return tiles.map(([x, y, z]) => {
      const up = [], left = [], right = [];
      tiles.forEach(([a, b, c], j) => {
        if (Math.abs(b - y) >= 2) return;
        if (c === z + 1 && Math.abs(a - x) < 2) up.push(j);
        else if (c === z && a === x - 2) left.push(j);
        else if (c === z && a === x + 2) right.push(j);
      });
      return { up, left, right };
    });
  }
  const isFree = (link, has) => !link.up.some(has) && (!link.left.some(has) || !link.right.some(has));

  /* ---------- Tile set: 34 kinds four times, plus 4 flowers and 4 seasons ---------- */
  // Faces: b1-b9 bamboo, c1-c9 characters, d1-d9 dots, w1-w4 winds, r1-r3 dragons, f1-f4 flowers, s1-s4 seasons
  const KINDS = [...['b', 'c', 'd'].flatMap(s => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => s + n)),
    'w1', 'w2', 'w3', 'w4', 'r1', 'r2', 'r3'];
  const group = face => /^[fs]/.test(face) ? face[0] : face; // flowers match flowers, seasons match seasons

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pairDeck(count, rnd) {
    const extra = k => { const s = shuffle([1, 2, 3, 4], rnd).map(n => k + n); return [[s[0], s[1]], [s[2], s[3]]]; };
    if (count === 144) return shuffle([...KINDS.flatMap(k => [[k, k], [k, k]]), ...extra('f'), ...extra('s')], rnd);
    const kinds = shuffle([...KINDS], rnd).slice(0, (count - 8) / 4);
    return shuffle([...kinds.flatMap(k => [[k, k], [k, k]]), ...extra('f'), ...extra('s')], rnd);
  }

  /* Lay the given pairs onto the given places by playing backwards, so at least one full solution exists.
     Returns {faces: {index: face}, line: that solution}, or null when these places can never be cleared (e.g. two stacked tiles). */
  function layPairs(link, places, deck, rnd) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const here = new Set(places), has = j => here.has(j), faces = {}, line = [];
      let k = 0;
      while (here.size) {
        const open = [...here].filter(i => isFree(link[i], has));
        if (open.length < 2) break;
        shuffle(open, rnd);
        const [a, b] = open;
        [faces[a], faces[b]] = deck[k++];
        line.push([a, b]);
        here.delete(a); here.delete(b);
      }
      if (!here.size) return { faces, line };
    }
    return null;
  }

  /* ---------- Solver ----------
     Order never matters once it is fixed which tiles go together: removing a pair only ever frees more.
     So the search is over how each group of four splits into pairs (three ways), not over move orders.
     `run(strict)` plays every possible pair until nothing moves. Undecided groups are handled two ways:
       strict  - the first two that come free are paired; finishing this way is a real solution
       relaxed - any tile leaves once a partner has been free too; failing this way proves it impossible
     Returns {state: 1, line} solvable, {state: -1} proven impossible, {state: 0} out of time. */
  function solve(link, faces, present, ms = 6000) {
    const n = link.length, end = Date.now() + ms;
    const groups = new Map();
    present.forEach(i => { const g = group(faces[i]); groups.has(g) ? groups.get(g).push(i) : groups.set(g, [i]); });
    const G = [...groups.values()], gid = new Int16Array(n).fill(-1);
    G.forEach((g, k) => g.forEach(i => gid[i] = k));
    const split = G.map(g => g.length === 2 ? [[g[0], g[1]]] : null);
    const here0 = new Uint8Array(n); present.forEach(i => here0[i] = 1);
    const downs = Array.from({ length: n }, () => []); // who gets freer when i leaves
    present.forEach(i => { for (const k of ['up', 'left', 'right']) link[i][k].forEach(j => downs[j].push(i)); });

    function run(strict) {
      const here = here0.slice(), open = new Uint8Array(n), line = [], queue = [];
      let left = present.length;
      const free = i => {
        const l = link[i];
        for (const j of l.up) if (here[j]) return false;
        let a = false, b = false;
        for (const j of l.left) if (here[j]) { a = true; break; }
        if (!a) return true;
        for (const j of l.right) if (here[j]) { b = true; break; }
        return !b;
      };
      const drop = i => { here[i] = 0; left--; for (const j of downs[i]) if (here[j] && !open[j] && free(j)) { open[j] = 1; queue.push(j); } };
      present.forEach(i => { if (free(i)) { open[i] = 1; queue.push(i); } });
      while (queue.length) {
        const i = queue.pop(), k = gid[i], g = G[k];
        if (!here[i]) continue;
        if (split[k]) {
          const p = split[k].find(p => p[0] === i || p[1] === i), o = p[0] === i ? p[1] : p[0];
          if (open[o]) { line.push([i, o]); drop(i); drop(o); }
        } else if (strict) {
          const o = g.find(j => j !== i && here[j] && open[j]);
          if (o !== undefined) { line.push([i, o]); drop(i); drop(o); }
        } else if (g.some(j => j !== i && open[j])) {
          for (const j of g) if (here[j] && open[j]) drop(j);
        }
      }
      return { done: left === 0, line, here };
    }
    const ways = ([a, b, c, d]) => [[[a, b], [c, d]], [[a, c], [b, d]], [[a, d], [b, c]]];

    let nodes = 0, late = false;
    function search() {
      nodes++;
      const fixed = [];
      const back = r => { fixed.forEach(k => split[k] = null); return r; };
      for (;;) {
        const s = run(true);
        if (s.done) return s.line;
        if (!run(false).done) return back(null);
        if (Date.now() > end) { late = true; return back(null); }
        // Try all three splits of every undecided group; a group with none left refutes, with one left is settled.
        let best = null, changed = false;
        for (let k = 0; k < G.length; k++) {
          if (split[k]) continue;
          const ok = ways(G[k]).filter(w => { split[k] = w; const r = run(false).done; split[k] = null; return r; });
          if (!ok.length) return back(null);
          if (ok.length === 1) { split[k] = ok[0]; fixed.push(k); changed = true; continue; }
          const stuck = G[k].reduce((t, i) => t + s.here[i], 0), score = stuck * 4 - ok.length;
          if (!best || score > best.score) best = { k, ok, score };
        }
        if (changed) continue;
        for (const w of best.ok) {
          split[best.k] = w;
          const r = search();
          if (r) return r;
          split[best.k] = null;
          if (late) break;
        }
        return back(null);
      }
    }
    const line = search();
    return line ? { state: 1, line, nodes } : { state: late ? 0 : -1, nodes };
  }

  return { LAYOUTS, KINDS, links, isFree, group, rng, shuffle, pairDeck, layPairs, solve };
})();
if (typeof module !== 'undefined') module.exports = Rules;
