// makes small rock puzzles and solves them (fewest pushes); node rocks.mjs
const { rng } = await import('/home/user/prikklok-turtle/web/sky/echo/rules/rand.js');
export function solve(rows, max = 60000) { // -> { pushes, steps, seen } with the fewest pushes, or null
  const H = rows.length, W = Math.max(...rows.map(r => r.length)), at = (x, y) => rows[y]?.[x] ?? '#', D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  let me, rocks = []; const marks = new Set(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y), i = y * W + x; if (c === '@') me = i; if ('o*'.includes(c)) rocks.push(i); if ('x*'.includes(c)) marks.add(i); }
  const wall = i => at(i % W, Math.floor(i / W)) === '#', step = (i, k) => i + D[k][0] + D[k][1] * W;
  const walk = (from, set) => { const p = new Map([[from, '']]), q = [from]; for (const i of q) for (const k in D) { const n = step(i, k); if (!wall(n) && !set.has(n) && !p.has(n)) { p.set(n, p.get(i) + k); q.push(n); } } return p; };
  const start = { me, rocks: rocks.sort((a, b) => a - b), n: 0, path: '' }, seen = new Set(), q = [start];
  for (const s of q) {
    const set = new Set(s.rocks), w = walk(s.me, set), key = Math.min(...w.keys()) + ':' + s.rocks.join(); if (seen.has(key)) continue; seen.add(key); if (seen.size > max) return null;
    if (s.rocks.every(r => marks.has(r))) return { pushes: s.n, steps: s.path, seen: seen.size };
    for (const r of s.rocks) for (const k in D) { const to = step(r, k), from = r - (step(r, k) - r); if (wall(to) || set.has(to) || !w.has(from)) continue; q.push({ me: r, rocks: s.rocks.map(o => (o === r ? to : o)).sort((a, b) => a - b), n: s.n + 1, path: s.path + w.get(from) + k }); }
  }
  return null;
}
if (process.argv[1].endsWith('rocks.mjs')) {
  const R = rng(20261223), pick = l => l.splice(Math.floor(R() * l.length), 1)[0];
  for (const [zone, W, H, walls, rocks, lo, hi] of [['meadow', 5, 4, 1, 1, 4, 5], ['grove', 5, 5, 3, 2, 6, 8], ['falls', 6, 5, 4, 2, 9, 11], ['ember', 6, 5, 5, 2, 12, 14], ['crags', 6, 6, 6, 3, 14, 17], ['moon', 7, 6, 8, 3, 18, 21], ['crown', 7, 6, 8, 3, 23, 28]]) {
    let best = null, t = Date.now();
    while (Date.now() - t < 6000) {
      const free = []; for (let y = 1; y <= H; y++) for (let x = 1; x <= W; x++) free.push([x, y]); const g = Array.from({ length: H + 2 }, (_, y) => Array.from({ length: W + 2 }, (_, x) => (y && x && y <= H && x <= W ? '.' : '#')));
      for (let i = 0; i < walls; i++) { const [x, y] = pick(free); g[y][x] = '#'; } const inner = free.filter(([x, y]) => x > 1 && y > 1 && x < W && y < H); if (inner.length < rocks) continue;
      for (let i = 0; i < rocks; i++) { const p = pick(inner); g[p[1]][p[0]] = 'o'; free.splice(free.indexOf(p), 1); } for (let i = 0; i < rocks; i++) { const p = pick(free); g[p[1]][p[0]] = 'x'; } { const p = pick(free); g[p[1]][p[0]] = '@'; }
      const rows = g.map(r => r.join('')), s = solve(rows, 6000); if (!s || s.pushes < lo || s.pushes > hi) continue;
      const lone = free.some(([x, y]) => g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => g[y + b][x + a] === '#')); if (lone) continue; // no shut-off corner
      const score = -s.steps.length - s.seen / 40; if (!best || score > best.score) best = { rows, s, score }; // the calmest of its kind: little walking, few wrong roads
    }
    console.log(`  ${zone}: ${JSON.stringify(best?.rows).replaceAll('"', "'").replaceAll(',', ', ')}, // ${best?.s.pushes} pushes, ${best?.s.steps.length} steps, ${best?.s.seen} seen ${best?.s.steps}`);
  }
}
