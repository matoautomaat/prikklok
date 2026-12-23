// THE GREAT WORLD: a wide land (K.wide in kit.js) piece by piece, 32 x 32 m at a time, only near you. No three.js in here, so node can try all of it.
//   createTiles    which piece is made or given back, and when: a little in every picture
//   createGround   what is in a piece, as plain rows of numbers: the ground, the coarse land far away, the coast, grass, flowers, flat stones, pebbles and reeds
// nature.js makes the pictures out of it. Walking never waits for a tile: feet use sd() and top(). The same tile is always the same, and nothing here throws dice of the world.
export const SIZE = 32, ROOT = 8; // metres of a tile; the largest square of ground is ROOT small ones wide
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mixed = (a, b, c) => { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B); h = Math.imul(h ^ (h >>> 13) ^ (b | 0), 0xC2B2AE35); h = Math.imul(h ^ (h >>> 15) ^ (c | 0), 0x27D4EB2F); return (h ^ (h >>> 16)) >>> 0; };
const key = (i, j) => (i + 2048) * 4096 + j + 2048;
// all of a generator at once
export const finish = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
// how near a tile has to stand and how long it stays, for grass that is gone at `far` metres (TIER in nature.js)
export const reach = far => ({ near: far + 24, keep: far + 56 });

// ================================================================ which tile, and when
//   make(tile)          a generator (or a plain function): yields often, returns { group, bytes, dispose() } or null. tile: { i, j, x0, x1, z0, z1, seed }. Stopped halfway? Its `finally` runs.
//   has(i, j)           is there any land in it. Without land a place is always ready
//   swap(tile, stands)  in the moment a tile stands (put it in the picture, hide the coarse one) or goes (the other way round; dispose() comes right after)
//   fault(error, tile)  a tile that went wrong. The coarse land stays there; it is tried again when you come back, three times at most
export function createTiles({ size = SIZE, near = 46, keep = near + 32, make, has = () => true, seed = 1, swap = () => {}, fault = e => console.warn('sky: tile ' + (e?.message || e)), ahead = 1.6, clock = () => performance.now() }) {
  const at = new Map(), list = [], bad = new Map(), me = { x: 0, z: 0, known: false }, stats = { made: 0, gone: 0, broken: 0, dropped: 0, longest: 0 }; let work = null, hold = null, dead = false, busy = false, bytes = 0;
  const off = (i, j, x, z) => { const a = i * size, b = j * size, u = x < a ? a - x : x > a + size ? x - a - size : 0, v = z < b ? b - z : z > b + size ? z - b - size : 0; return Math.sqrt(u * u + v * v); }; // metres from a place to a tile
  const kept = t => (me.known && off(t.i, t.j, me.x, me.z) <= keep) || (hold && off(t.i, t.j, hold.x, hold.z) <= hold.r);
  const lost = k => { const b = bad.get(k); return !!b && (b.now || b.n >= 3); };
  function safely(f, t) { try { f(); return true; } catch (e) { try { fault(e, t); } catch { /* not even that */ } return false; } }
  function give(t) { safely(() => swap(t, false), t); safely(() => t.made?.dispose?.(), t); }
  function fail(e, t) { stats.broken++; const k = key(t.i, t.j), b = bad.get(k) || { n: 0, now: true, i: t.i, j: t.j }; b.n++; b.now = true; bad.set(k, b); safely(() => fault(e, t), t); }
  function begin(i, j) { const tile = { i, j, x0: i * size, x1: (i + 1) * size, z0: j * size, z1: (j + 1) * size, seed: mixed(seed, i, j), group: null, bytes: 0, made: null };
    try { const it = make(tile); work = { tile, it: typeof it?.next === 'function' ? it : (function* () { return it; })() }; } catch (e) { fail(e, tile); } }
  function cancel() { const w = work; work = null; if (w) { stats.dropped++; safely(() => w.it.return?.(), w.tile); } }
  // one small piece of the work; true when that tile is done with
  function slice() {
    const { tile, it } = work; let r = null, wrong = null; busy = true; try { r = it.next(); } catch (e) { wrong = { e }; } busy = false;
    if (dead) { work = null; if (r?.done) safely(() => r.value?.dispose?.(), tile); else if (r) safely(() => it.return?.(), tile); return true; } // taken down while it was being made
    if (wrong) { work = null; fail(wrong.e, tile); return true; }
    if (!r.done) return false;
    work = null; const m = r.value || null; tile.made = m; tile.group = m?.group || null; tile.bytes = m?.bytes || 0;
    try { swap(tile, true); } catch (e) { give(tile); fail(e, tile); return true; }
    if (dead) { give(tile); return true; }
    at.set(key(tile.i, tile.j), tile); list.push(tile); bytes += tile.bytes; stats.made++; return true;
  }
  function remove(n) { const t = list[n]; list[n] = list[list.length - 1]; list.pop(); at.delete(key(t.i, t.j)); bytes -= t.bytes; stats.gone++; give(t); }
  const todo = (i, j) => { const k = key(i, j); return !at.has(k) && !lost(k) && has(i, j); };

  // once a picture: where you are, how fast you go, and how many milliseconds it may take. One tile at a time, the nearest first; at most one is finished and one given back
  function step(x, z, vx = 0, vz = 0, ms = 2) {
    if (dead || busy) return false; const t0 = clock(); me.x = x; me.z = z; me.known = true;
    let ax = vx * ahead, az = vz * ahead; const l = Math.sqrt(ax * ax + az * az), most = Math.min(16, (keep - near) / 2); if (l > most) { ax *= most / l; az *= most / l; } ax += x; az += z;
    if (hold && (--hold.left < 0 || hold.done && Math.hypot(x - hold.x, z - hold.z) < near)) hold = null; // you are there, or you never came
    for (let n = 0; n < list.length; n++) if (!kept(list[n])) { remove(n); break; }
    for (const b of bad.values()) if (b.now && off(b.i, b.j, x, z) > keep) b.now = false;
    if (work && !kept(work.tile)) cancel();
    if (!work) { let best = 1e9, bi = 0, bj = 0; const i1 = Math.floor((Math.max(x, ax) + near) / size), j1 = Math.floor((Math.max(z, az) + near) / size);
      for (let j = Math.floor((Math.min(z, az) - near) / size); j <= j1; j++) for (let i = Math.floor((Math.min(x, ax) - near) / size); i <= i1; i++) {
        const p = off(i, j, x, z), q = off(i, j, ax, az); if (p >= near && q >= near) continue; const d = p === 0 ? -1 : q + p * 0.5 + 0.01 * Math.hypot((i + 0.5) * size - x, (j + 0.5) * size - z); if (d < best && todo(i, j)) { best = d; bi = i; bj = j; } }
      if (best > 1e8) return false; begin(bi, bj); if (!work) return true; }
    let t = clock(), last = 0; do { const done = slice(), now = clock(); last = now - t; t = now; if (last > stats.longest) stats.longest = last; if (done || dead) break; } while (t - t0 + last < ms); // stops when another piece like the last would be too much
    return true;
  }
  // everything within r of a place, for the first picture and before a hop: yields after every small piece how much of it stands (0..1), returns whether all of it stands. What it made stays until you arrive (or for ten seconds)
  function* fill(x, z, r = near) {
    if (dead) return false; const mine = hold = { x, z, r, left: 600, done: false }, l = [];
    for (let j = Math.floor((z - r) / size); j <= Math.floor((z + r) / size); j++) for (let i = Math.floor((x - r) / size); i <= Math.floor((x + r) / size); i++) if (off(i, j, x, z) <= r && has(i, j)) l.push({ i, j, d: off(i, j, x, z) + 0.01 * Math.hypot((i + 0.5) * size - x, (j + 0.5) * size - z) });
    l.sort((a, b) => a.d - b.d); let n = 0; const all = l.length || 1;
    for (const t of l) { const k = key(t.i, t.j); let turns = 0;
      while (!dead && hold === mine && !at.has(k) && !lost(k)) { if (!work) { if (turns++ > 3) break; begin(t.i, t.j); if (!work) continue; } if (!busy) slice(); yield n / all; } // whatever is being made already is finished first
      if (dead || hold !== mine) return false; n++; mine.left = 600; }
    mine.done = true; mine.left = 600; return l.every(t => at.has(key(t.i, t.j)));
  }
  const ready = (x, z) => { const i = Math.floor(x / size), j = Math.floor(z / size); return at.has(key(i, j)) || !has(i, j); };
  function dispose() { if (dead) return; dead = true; hold = null; if (!busy) cancel(); while (list.length) remove(list.length - 1); at.clear(); bad.clear(); }
  return { step, fill, ready, dispose, list, stats, near, keep, get bytes() { return bytes; }, get work() { return work?.tile || null; }, get idle() { return !work; } };
}

// ================================================================ what is in a tile
// What a tier asks for. n: small squares along a tile (32 / n metres each, whole ROOTs), the rest as TIER in nature.js. Pass your own to change them.
export const FINE = { high: { n: 64, grass: 11, flower: 1, wild: 1, blades: 1, far: 52 }, medium: { n: 40, grass: 7, flower: 0.5, wild: 0.7, blades: 1, far: 33 }, low: { n: 32, grass: 3.2, flower: 0.2, wild: 0.4, blades: 0, far: 22 } };
const PLAIN = { tall: 1, rich: 0 }, HEADS = [[255, 252, 244, 255], [255, 214, 70, 255], [255, 252, 244, 255], [255, 158, 178, 255]];
export const GRASS = 8, FLOWERS = 16; // a square of grass, a square of flowers: each is one thing to draw
export const FAR = { n: 16, root: 4, bend: 0.5, drop: 0.05 }; // the coarse land: squares of 4 m, of 8 m where it is flat, of 2 m at the coast and where it bends; a little lower than the real one

// memory to work in, used again for every tile
const spare = [];
function room(n) { const W = n + 1, k = spare.findIndex(q => q.W >= W); if (k >= 0) return spare.splice(k, 1)[0]; const most = 4 * W * W;
  return { W, sdv: new Float32Array(W * W), tops: new Float32Array(W * W), size: new Uint8Array(W * W), ids: new Int32Array(W * W * 4), pos: new Float32Array(most * 3), nor: new Int8Array(most * 4), idx: new Uint32Array(12 * W * W), edge: new Uint32Array(4 * W * W) }; }
const back = q => { if (spare.length < 3) spare.push(q); };
// where the coast crosses the line between two corners of the grid, always felt from the low corner to the high one: every tile and the rim find the very same place
const spot = new Float64Array(2);
function cross(s, F, I, J, down) { const x = I * F, z = J * F, first = s.sd(x, z) < 0; let a = 0, b = 1; for (let q = 0; q < 12; q++) { const m = (a + b) / 2; if (s.sd(down ? x : x + m * F, down ? z + m * F : z) < 0 === first) a = m; else b = m; } const m = (a + b) / 2; spot[0] = down ? x : x + m * F; spot[1] = down ? z + m * F : z; }

// The ground of land s in tile i, j: big squares where it is flat, small ones on hills and along the coast. The way of topOf() in nature.js, but on one grid for the whole world,
// and the sizes are worked out two large squares beyond the border, so neighbours end in the same corners. o: { n, root, bend, drop }
// -> { pos, nor (four bytes), idx, edge: [from, to] corner numbers along the coast, y0, y1, dist(x, z) } or null
function* grid(s, i, j, { n, root = ROOT, bend = 0.024, drop = 0 }, q) {
  const M = root * 2, w = n + 2 * M, W = w + 1, I0 = i * n - M, J0 = j * n - M, F = SIZE / n, { sdv, tops, size, ids, pos, nor, idx, edge } = q, X = a => (I0 + a) * F, Z = b => (J0 + b) * F;
  let any = false; for (let b = 0; b < W; b++) { const z = Z(b); for (let a = 0; a < W; a++) { const v = sdv[b * W + a] = s.sd(X(a), z); if (v < 0 && a >= M && b >= M && a <= n + M && b <= n + M) any = true; } if (b % 8 === 7) yield; }
  if (!any) return null; tops.fill(NaN, 0, W * W); size.fill(0, 0, w * w); ids.fill(-1, 0, W * W * 4);
  const H = (a, b) => { const k = b * W + a; let v = tops[k]; if (v !== v) v = tops[k] = s.top(X(a), Z(b)); return v; }, mark = (a, b, m) => { for (let y = b; y < b + m; y++) size.fill(m, y * w + a, y * w + a + m); }, rim = 0.35 * Math.max(1, F);
  const cut = (a, b, m) => { // may this square stay whole?
    if (m > 1) { let lo = 1e9, hi = -1e9; for (let y = 0; y <= m; y++) for (let x = 0; x <= m; x++) { const v = sdv[(b + y) * W + a + x]; if (v < lo) lo = v; if (v > hi) hi = v; }
      let split = hi > -rim && lo < rim; if (!split && lo < 0) { const A = H(a, b), B = H(a + m, b), C = H(a, b + m), D = H(a + m, b + m); for (let y = 0; y <= m && !split; y++) for (let x = 0; x <= m; x++) { const u = x / m, v = y / m, e = H(a + x, b + y) - (A * (1 - u) + B * u) * (1 - v) - (C * (1 - u) + D * u) * v; if (e > bend || e < -bend) { split = true; break; } } }
      if (split) { const h = m / 2; cut(a, b, h); cut(a + h, b, h); cut(a, b + h, h); cut(a + h, b + h, h); return; } }
    mark(a, b, m); };
  for (let b = 0; b < w; b += root) { for (let a = 0; a < w; a += root) cut(a, b, root); yield; }
  const has = (a, b) => (a < 0 || b < 0 || a >= w || b >= w ? 99 : size[b * w + a]);
  for (let again = true; again;) { again = false; // neighbours differ one step at most
    for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) { const m = size[b * w + a]; if (m < 4 || a % m || b % m) continue; let small = false; for (let k = 0; k < m && !small; k++) small = Math.min(has(a + k, b - 1), has(a + k, b + m), has(a - 1, b + k), has(a + m, b + k)) < m / 2; if (small) { const h = m / 2; mark(a, b, h); mark(a + h, b, h); mark(a, b + h, h); mark(a + h, b + h, h); again = true; } } yield; }
  let np = 0, ni = 0, ne = 0, y0 = 1e9, y1 = -1e9; const byte = v => Math.round(v * 127);
  const vert = (x, z) => { const y = s.top(x, z), e = 0.12, a = s.top(x - e, z) - s.top(x + e, z), b = s.top(x, z - e) - s.top(x, z + e), l = Math.sqrt(a * a + 4 * e * e + b * b), k = np * 3, h = np * 4; pos[k] = x; pos[k + 1] = y - drop; pos[k + 2] = z; nor[h] = byte(a / l); nor[h + 1] = byte(2 * e / l); nor[h + 2] = byte(b / l); nor[h + 3] = 0; if (y < y0) y0 = y; if (y > y1) y1 = y; return np++; };
  const P = (a, b) => { const k = (b * W + a) * 4; let v = ids[k]; if (v < 0) v = ids[k] = vert(X(a), Z(b)); return v; }; // four numbers a corner: itself, the crossing to the right, the crossing down
  const E = (a, b, a2, b2) => { const down = a === a2, u = Math.min(a, a2), v = Math.min(b, b2), k = (v * W + u) * 4 + (down ? 2 : 1); let o = ids[k]; if (o < 0) { cross(s, F, I0 + u, J0 + v, down); o = ids[k] = vert(spot[0], spot[1]); } return o; };
  const ring = new Int32Array(8), CX = [0, 0, 1, 1], CY = [0, 1, 1, 0], end = M + n, tri = (a, b, c) => { idx[ni++] = a; idx[ni++] = b; idx[ni++] = c; };
  for (let b = M; b < end; b++) { for (let a = M; a < end; a++) { const m = size[b * w + a]; if (a % m || b % m) continue; let c = 0;
      if (m > 1) { if (sdv[b * W + a] >= 0) continue; const h = m / 2; ring[c++] = P(a, b); if (has(a - 1, b) < m) ring[c++] = P(a, b + h); ring[c++] = P(a, b + m); if (has(a, b + m) < m) ring[c++] = P(a + h, b + m); ring[c++] = P(a + m, b + m); if (has(a + m, b) < m) ring[c++] = P(a + m, b + h); ring[c++] = P(a + m, b); if (has(a, b - 1) < m) ring[c++] = P(a + h, b);
        if (c === 4) { tri(ring[0], ring[1], ring[2]); tri(ring[0], ring[2], ring[3]); } else { const o = P(a + h, b + h); for (let k = 0; k < c; k++) tri(o, ring[k], ring[(k + 1) % c]); } continue; }
      let many = 0, first = -1, from = -1; for (let k = 0; k < 4; k++) { const g = (k + 1) % 4, p = sdv[(b + CY[k]) * W + a + CX[k]] < 0, r = sdv[(b + CY[g]) * W + a + CX[g]] < 0; if (p) ring[c++] = P(a + CX[k], b + CY[k]); if (p !== r) { const e = E(a + CX[k], b + CY[k], a + CX[g], b + CY[g]); ring[c++] = e; many++; if (p) from = e; else if (from >= 0) { edge[ne++] = from; edge[ne++] = e; from = -1; } else first = e; } }
      if (from >= 0 && first >= 0) { edge[ne++] = from; edge[ne++] = first; } if (c < 3) continue;
      if (c === 4 && !many) { const y = k => pos[ring[k] * 3 + 1], x = X(a) + F / 2, z = Z(b) + F / 2, mid = s.top(x, z) - drop, p = Math.abs(mid - (y(0) + y(2)) / 2), r = Math.abs(mid - (y(1) + y(3)) / 2); // folded along its better diagonal, or with a point in the middle where the ground bends
        if (Math.min(p, r) > bend * 0.75) { const o = vert(x, z); for (let k = 0; k < 4; k++) tri(o, ring[k], ring[(k + 1) % 4]); continue; } if (r < p) { tri(ring[1], ring[2], ring[3]); tri(ring[1], ring[3], ring[0]); continue; } }
      for (let k = 1; k < c - 1; k++) tri(ring[0], ring[k], ring[k + 1]); } if (b % 2) yield; }
  // how far to the coast, for all the grass: read from the grid, and asked again only near the coast
  const dist = (x, z) => { const u = x / F - I0, v = z / F - J0, a = clamp(Math.floor(u), 0, w - 1), b = clamp(Math.floor(v), 0, w - 1), g = u - a, h = v - b, k = b * W + a, d = (sdv[k] * (1 - g) + sdv[k + 1] * g) * (1 - h) + (sdv[k + W] * (1 - g) + sdv[k + W + 1] * g) * h; return d < 0.8 && d > -0.8 ? s.sd(x, z) : d; };
  return ni ? { pos: pos.slice(0, np * 3), nor: nor.slice(0, np * 4), idx: Uint16Array.from(idx.subarray(0, ni)), edge: Uint16Array.from(edge.subarray(0, ne)), y0: y0 - drop, y1: y1 - drop, dist } : null;
}
// several pieces of ground as one
function joined(l) { if (l.length < 2) return l[0] || null; const sum = k => l.reduce((a, g) => a + g[k].length, 0), o = { pos: new Float32Array(sum('pos')), nor: new Int8Array(sum('nor')), idx: new Uint16Array(sum('idx')), edge: new Uint16Array(sum('edge')), y0: Math.min(...l.map(g => g.y0)), y1: Math.max(...l.map(g => g.y1)) }; let p = 0, i = 0, e = 0;
  for (const g of l) { o.pos.set(g.pos, p * 3); o.nor.set(g.nor, p * 4); for (const v of g.idx) o.idx[i++] = v + p; for (const v of g.edge) o.edge[e++] = v + p; p += g.pos.length / 3; } return o; }

// C: the course, after K.seal(). o: a row of FINE, and what only the picture knows:
//   sizes: { name: { r } or { hx, hz } } of the pieces (PIECES), foot: { name: r } of what grows (FOOT in nature.js; these go before sizes, 0: takes no room), field(x, z): a row of FIELD there
export function createGround(C, o = {}) {
  const T = { ...FINE.medium, ...o }, { sizes = {}, foot = {}, field = () => PLAIN, seed = C.seed || 1 } = o, lands = C.solids.filter(s => s.kind === 'land'), wide = lands.filter(s => s.wide), F = SIZE / T.n; if (T.n % ROOT) throw new Error('n: whole ROOTs');
  // ---------------------------------------------------------- once, for the whole world: which tiles there are, and what lies in each
  const tiles = new Map(), all = []; // key -> { i, j, lands, paths, things, waters, flowers, over }
  for (const s of wide) for (let j = Math.floor(s.z0 / SIZE); j <= Math.floor(s.z1 / SIZE); j++) for (let i = Math.floor(s.x0 / SIZE); i <= Math.floor(s.x1 / SIZE); i++) {
    let lo = 1e9; for (let b = 0; b <= 8 && lo > 0; b++) for (let a = 0; a <= 8; a++) lo = Math.min(lo, s.sd(i * SIZE + a * 4, j * SIZE + b * 4)); if (lo > 5) continue; // felt every 4 m: no coast can hide between those
    let t = tiles.get(key(i, j)); if (!t) { tiles.set(key(i, j), t = { i, j, x0: i * SIZE, x1: (i + 1) * SIZE, z0: j * SIZE, z1: (j + 1) * SIZE, seed: mixed(seed, i, j), lands: [], paths: [], things: [], waters: [], flowers: [] }); all.push(t); } t.lands.push(s); }
  const each = (x0, x1, z0, z1, m, f) => { for (let j = Math.floor((z0 - m) / SIZE); j <= Math.floor((z1 + m) / SIZE); j++) for (let i = Math.floor((x0 - m) / SIZE); i <= Math.floor((x1 + m) / SIZE); i++) { const t = tiles.get(key(i, j)); if (t) f(t); } };
  const landAt = (x, z, y) => { let best = null, d = 1e9; for (const s of lands) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.sd(x, z) < 0.6) { const e = Math.abs(s.top(x, z) - y); if (e < d) { d = e; best = s; } } return best; };
  for (const p of C.paths) for (let k = 0; k < p.pts.length - 1; k++) { const [ax, az] = p.pts[k], [bx, bz] = p.pts[k + 1], u = bx - ax, v = bz - az; each(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), p.w / 2 + 2.5, t => t.paths.push(ax, az, u, v, 1 / (u * u + v * v || 1), p.w / 2)); }
  { const stand = (x, z, yaw, hx, hz, r) => { const R = r || Math.hypot(hx, hz); each(x - R, x + R, z - R, z + R, 2.5, t => t.things.push(x, z, Math.cos(yaw), Math.sin(yaw), hx, hz, r)); }; // the same things as in chart() of nature.js
    for (const s of C.solids) { if (s.kind === 'land' || s.move || s.rail) continue; let near = false; const R = s.r || Math.hypot(s.hx, s.hz); each(s.x - R, s.x + R, s.z - R, s.z + R, 2.5, () => { near = true; }); if (!near) continue; let l = null, t = 0; const c = Math.cos(s.yaw || 0), q = Math.sin(s.yaw || 0);
      for (const [a, b] of [[0, 0], [-0.8, 0], [0.8, 0], [0, -0.8], [0, 0.8]]) { const u = a * (s.r || s.hx), v = b * (s.r || s.hz), x = s.x + u * c + v * q, z = s.z - u * q + v * c; if ((l = landAt(x, z, s.y - s.h / 2))) { t = l.top(x, z); break; } }
      if (l && (s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.y) - s.h < t + 0.45 && s.y > t - 0.3) stand(s.x, s.z, s.yaw || 0, s.hx, s.hz, s.kind === 'cyl' ? s.r : 0); }
    for (const d of C.decor) { const k = d.s || 1, f = foot[d.name], p = sizes[d.name]; if (d.name === 'flowers') each(d.x, d.x, d.z, d.z, 1.3 * k, t => t.flowers.push(d)); else if (f !== undefined) { if (f) stand(d.x, d.z, 0, 0, 0, f * k); } else if (p && (p.r || p.hx)) stand(d.x, d.z, d.yaw || 0, (p.hx || 0) * k, (p.hz || 0) * k, p.hx ? 0 : p.r * k); } }
  C.water.forEach((w, n) => { const land = landAt(w.x + w.blobs[0][0], w.z + w.blobs[0][1], w.y), many = new Map(); w.blobs.forEach(([bx, bz, r], m) => { const x = w.x + bx, z = w.z + bz; each(x - r, x + r, z - r, z + r, 5, t => { (many.get(t) || many.set(t, []).get(t)).push(x, z, r, m); }); }); for (const [t, l] of many) t.waters.push({ y: w.y, z: w.z, land, n, l: Float64Array.from(l) }); });
  const falls = C.falls || [], beach = C.beach || [];

  // ---------------------------------------------------------- how far it is to the path, to what stands there, to the water: worked out for one tile, metres, 9 when far
  const waterSd = (l, x, z) => { let d = 1e9; for (let i = 0; i < l.length; i += 4) { const a = x - l[i], b = z - l[i + 1], e = Math.sqrt(a * a + b * b) - l[i + 2], u = 2 - Math.abs(d - e); if (e < d) d = e; if (u > 0) d -= u * u * 0.125; } return d; };
  const shore = (w, x, z) => { const a = -waterSd(w.l, x, z), l = w.land; if (!l) return a; const t = l.top(x, z), e = 0.2, g = Math.hypot(l.top(x + e, z) - l.top(x - e, z), l.top(x, z + e) - l.top(x, z - e)) / (2 * e), deep = w.y - t; return deep > -0.06 && g < 0.04 ? a : Math.min(a, deep / Math.max(0.16, g)); };
  function about(t) {
    const ps = Float64Array.from(t.paths), ts = Float64Array.from(t.things), ws = t.waters;
    const path = (x, z) => { let d = 9; for (let i = 0; i < ps.length; i += 6) { const a = x - ps[i], b = z - ps[i + 1], u = ps[i + 2], v = ps[i + 3], k = clamp((a * u + b * v) * ps[i + 4], 0, 1), p = a - u * k, q = b - v * k, m = d + ps[i + 5], e = p * p + q * q; if (e < m * m) d = Math.sqrt(e) - ps[i + 5]; } return d; };
    const thing = (x, z) => { let d = 9; for (let i = 0; i < ts.length; i += 7) { const a = x - ts[i], b = z - ts[i + 1], r = ts[i + 6]; let e; if (r) e = Math.sqrt(a * a + b * b) - r; else { const c = ts[i + 2], n = ts[i + 3], u = Math.abs(a * c - b * n) - ts[i + 4], v = Math.abs(a * n + b * c) - ts[i + 5]; e = Math.sqrt(Math.max(u, 0) ** 2 + Math.max(v, 0) ** 2) + Math.min(Math.max(u, v), 0); } if (e < d) d = e; } return d; };
    const wet = (x, z) => { let d = 9; for (const w of ws) { const e = waterSd(w.l, x, z), f = e > 2.6 ? e : -shore(w, x, z); if (f < d) d = f; } return d; };
    return { path, thing, wet };
  }

  // ---------------------------------------------------------- what grows: rows of [x, y, z, size, turn, tone, slope x, slope z, colour], then put in order square by square
  const WIDE = 9, bags = []; // a bag to collect them in, used again
  const soft = (x, z, f, p) => 0.5 + 0.25 * Math.sin(x * f + p + 1.7 * Math.sin(z * f * 0.7 + p)) + 0.25 * Math.sin(z * f * 1.3 - p + 1.3 * Math.sin(x * f * 0.9));
  // S: metres of a square. The order within a square is by chance: whoever draws only the first half thins it out evenly (instanceCount), and b.z tells the shader who goes first
  function* squares(rows, n, t, S, R, heads) {
    const w = SIZE / S, count = new Int32Array(w * w + 1), of = new Uint8Array(n), order = new Uint32Array(n); for (let k = 0; k < n; k++) { const c = of[k] = clamp(Math.floor((rows[k * WIDE + 2] - t.z0) / S), 0, w - 1) * w + clamp(Math.floor((rows[k * WIDE] - t.x0) / S), 0, w - 1); count[c + 1]++; }
    for (let c = 0; c < w * w; c++) count[c + 1] += count[c]; const at = count.slice(); for (let k = 0; k < n; k++) order[at[of[k]]++] = k; yield;
    const a = new Float32Array(n * 4), b = new Uint8Array(n * 4), c = heads ? new Uint8Array(n * 4) : new Int8Array(n * 4), cells = [];
    for (let q = 0; q < w * w; q++) { const from = count[q], m = count[q + 1] - from; if (!m) continue; const e = { from, n: m, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; for (let k = m - 1; k > 0; k--) { const g = Math.floor(R() * (k + 1)), v = order[from + k]; order[from + k] = order[from + g]; order[from + g] = v; }
      for (let k = 0; k < m; k++) { const r = order[from + k] * WIDE, i = (from + k) * 4, x = rows[r], y = rows[r + 1], z = rows[r + 2]; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = rows[r + 3]; b[i] = rows[r + 4] * 255; b[i + 1] = rows[r + 5] * 255; b[i + 2] = (k + 0.5) / m * 255; if (heads) c.set(heads[rows[r + 8]], i); else { c[i] = clamp(rows[r + 6] * 127, -127, 127); c[i + 1] = clamp(rows[r + 7] * 127, -127, 127); }
        if (x < e.x0) e.x0 = x; if (x > e.x1) e.x1 = x; if (y < e.y0) e.y0 = y; if (y > e.y1) e.y1 = y; if (z < e.z0) e.z0 = z; if (z > e.z1) e.z1 = z; } cells.push(e); if (q % 4 === 3) yield; }
    return n ? { a, b, c, cells } : null;
  }
  // one land of a tile: near: its ground, for dist()
  function* sow(t, s, near, M, out, bag) {
    const R = dice(mixed(t.seed, s.id, 11)), { path, thing, wet } = M, { dist } = near, over = lands.filter(l => l !== s && l.x0 < t.x1 && l.x1 > t.x0 && l.z0 < t.z1 && l.z1 > t.z0), sands = beach.filter(([x, z, r]) => x + r > t.x0 && x - r < t.x1 && z + r > t.z0 && z - r < t.z1);
    const covered = (x, z, y) => { for (const l of over) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && l.sd(x, z) < 0.05) { const h = l.top(x, z); if (h > y && h - Math.max(l.h, 2) < y + 0.4) return true; } return false; };
    const sand = (x, z) => { let v = 0; for (const [a, b, r] of sands) v = Math.max(v, 1 - smooth(r - 4, r - 0.5, Math.hypot(x - a, z - b))); return v; };
    const kinds = []; for (let k = 0; k < 64; k++) kinds.push(field(t.x0 + (k % 8) * 4 + 2, t.z0 + (k >> 3) * 4 + 2) || PLAIN); const kin = (x, z) => kinds[clamp(Math.floor((z - t.z0) / 4 + (R() - 0.5) * 0.9), 0, 7) * 8 + clamp(Math.floor((x - t.x0) / 4 + (R() - 0.5) * 0.9), 0, 7)]; // asked every 4 m; two areas run into each other
    const head = h => { let k = out.heads.indexOf(h); if (k < 0) k = out.heads.push(h) - 1; return k; }, inside = (x, z) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1;
    const plant = (x, z, big, a, tone, h) => { const y = s.top(x, z), e = 0.2, nx = (y - s.top(x + e, z)) / e, nz = (y - s.top(x, z + e)) / e; if (nx * nx + nz * nz > 0.75 || over.length && covered(x, z, y)) return; if ((bag.n + 1) * WIDE > bag.rows.length) { const l = new Float32Array(bag.rows.length * 2); l.set(bag.rows); bag.rows = l; } const rows = bag.rows, k = bag.n++ * WIDE; rows[k] = x; rows[k + 1] = y - 0.02; rows[k + 2] = z; rows[k + 3] = big; rows[k + 4] = a; rows[k + 5] = tone; rows[k + 6] = nx; rows[k + 7] = nz; rows[k + 8] = h; };
    if (s.look && s.look !== 'grass') return; bag.n = 0;
    { const g = Math.round(SIZE * Math.sqrt(T.grass)), step = SIZE / g; for (let b = 0; b < g; b++) { for (let a = 0; a < g; a++) { const x = t.x0 + (a + R()) * step, z = t.z0 + (b + R()) * step, d = dist(x, z); if (d > -0.03) continue; const p = path(x, z); if (p < -0.85) continue; const q = thing(x, z); if (q < 0.04 || wet(x, z) < 0.14) continue; if (p < 0.02 && (p < -0.25 ? R() > 0.5 || soft(x, z, 1.7, 3) < 0.62 : R() > 0.6)) continue; // a little short grass creeps onto the path
        const low = Math.min(smooth(-0.1, 0.7, p), smooth(-0.1, 0.5, q)); if (R() > 0.35 + 0.65 * low) continue; const f = kin(x, z); if (f.thin && R() < f.thin || sands.length && R() < sand(x, z)) continue; plant(x, z, (0.17 + 0.15 * soft(x, z, 0.31, 2)) * (0.62 + 0.38 * low) * (0.85 + R() * 0.3) * f.tall, R(), R(), 0);
        if (d > -0.55) for (let k = 0; k < 2; k++) { const w = R() * TAU, u = x + Math.cos(w) * 0.2, v = z + Math.sin(w) * 0.2; if (inside(u, v) && s.sd(u, v) < 0.02 && thing(u, v) > 0.04 && path(u, v) > -0.2 && wet(u, v) > 0.14) plant(u, v, 0.18 + R() * 0.13, R(), R(), 0); } } yield; } } // thicker along the coast
    out.grass.push([bag.rows.slice(0, bag.n * WIDE), bag.n]); bag.n = 0; yield;
    // flowers: at the water, in the fields, and where the world asks for them (decor 'flowers'). Those that belong to a pond or a bunch have the dice of that one, so two tiles never disagree
    for (const w of t.waters) if (w.land === s) for (let i = 0; i < w.l.length; i += 4) { const bx = w.l[i], bz = w.l[i + 1], r = w.l[i + 2], D = dice(mixed(seed + 71, w.n, w.l[i + 3])), n = Math.round(r * 9 * Math.max(0.4, T.flower)), l = field(bx, bz)?.heads || HEADS; for (let k = 0; k < n; k++) { const a = D() * TAU, m = r + 0.2 + D() * 0.9, x = bx + Math.cos(a) * m, z = bz + Math.sin(a) * m, h = l[Math.floor(D() * l.length)], big = 0.26 + D() * 0.18, turn = D(), tone = D(); if (!inside(x, z) || Math.sin(a * 2 + w.z) < 0.1 || dist(x, z) > -0.2) continue; const v = wet(x, z); if (v < 0.16 || v > 1.1 || thing(x, z) < 0.05 || path(x, z) < 0.1) continue; plant(x, z, big, turn, tone, head(h)); } yield; }
    { const g = Math.round(SIZE * Math.sqrt(3 * T.flower)), step = SIZE / g; for (let b = 0; b < g; b++) { for (let a = 0; a < g; a++) { const x = t.x0 + (a + R()) * step, z = t.z0 + (b + R()) * step; if (dist(x, z) > -0.25) continue; const k = soft(x, z, 0.42, 5.1) * 0.6 + soft(x, z, 1.1, 0.7) * 0.4, f = kin(x, z), l = f.heads || HEADS; if (k < 0.57 - f.rich || R() > (k - 0.5 + f.rich) * 4 || path(x, z) < 0.12 || thing(x, z) < 0.1 || wet(x, z) < 0.25 || sands.length && R() < sand(x, z)) continue;
        plant(x, z, (0.30 + R() * 0.16) * (f.heads ? 0.75 + 0.25 * f.tall : 1), R(), R(), head(l[Math.floor(soft(x, z, f.heads ? 0.33 : 0.17, 9) * (l.length - 0.4)) % l.length])); } if (b % 2) yield; } }
    for (const d of t.flowers) { if (landAt(d.x, d.z, d.y) !== s) continue; const D = dice(mixed(seed + 5, Math.round(d.x * 100), Math.round(d.z * 100))), n = Math.round(16 * (d.s || 1) * Math.max(0.5, T.flower)), l = field(d.x, d.z)?.heads || HEADS, hue = l[Math.floor(D() * l.length)]; for (let i = 0; i < n; i++) { const a = D() * TAU, r = Math.sqrt(D()) * 1.25 * (d.s || 1), x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r, h = D() < 0.8 ? hue : l[0], big = 0.28 + D() * 0.2, turn = D(), tone = D(); if (inside(x, z) && dist(x, z) < -0.15 && thing(x, z) > 0) plant(x, z, big, turn, tone, head(h)); } yield; }
    out.flowers.push([bag.rows.slice(0, bag.n * WIDE), bag.n]); bag.n = 0;
    // pebbles and reeds at the water, and now and then a stone beside the road or on a slope: few
    const put = (kind, x, y, z, yaw, a, b, c) => out.stones.push(kind, x, y, z, yaw, a, b, c), falling = (x, z) => falls.some(f => Math.hypot(f.x - x, f.z - z) < f.w * 0.6 + 0.4);
    for (const w of t.waters) if (w.land === s) for (let i = 0; i < w.l.length; i += 4) { const bx = w.l[i], bz = w.l[i + 1], r = w.l[i + 2], D = dice(mixed(seed + 17, w.n, w.l[i + 3])), n = Math.round(r * 5); for (let k = 0; k < n; k++) { const a = k / n * TAU + D() * 0.2, u = D(), v = D(), g = D(), h = D(), yaw = D() * TAU, reed = u >= 0.10; if (u >= 0.10 + 0.34 * T.wild || reed && Math.sin(a * 3 + bx) <= -0.2) continue; const c = Math.cos(a), q = Math.sin(a);
        if (waterSd(w.l, bx + c * (r + 1.5), bz + q * (r + 1.5)) < -0.2) continue; let lo = r * 0.5, hi = 0; for (let m = lo; m < r + 1.9; m += 0.4) { if (shore(w, bx + c * m, bz + q * m) < 0.03) { hi = m; break; } lo = m; } if (!hi) continue; for (let m = 0; m < 4; m++) { const e = (lo + hi) / 2; if (shore(w, bx + c * e, bz + q * e) < 0.03) hi = e; else lo = e; } // where the water ends in that direction
        const x = bx + c * hi, z = bz + q * hi; if (!inside(x, z) || Math.abs(shore(w, x, z)) > 0.2 || dist(x, z) > -0.3 || thing(x, z) < 0.4 || path(x, z) < 0.1 || falling(x, z)) continue; const m = 0.16 + v * v * 0.2; if (reed) put(1, x, w.y - 0.1, z, yaw, 0.6 + v * 0.4, 0.5 + g * 0.4, 0.6 + h * 0.4); else put(0, x, w.y - 0.10 * m - 0.05, z, yaw, m, m * (0.8 + g * 0.5), m); } yield; }
    for (let k = 0; k < Math.round(4 * T.wild); k++) { const x = t.x0 + R() * SIZE, z = t.z0 + R() * SIZE, m = 0.12 + R() * R() * 0.2, yaw = R() * TAU, tall = 0.7 + R() * 0.5; if (dist(x, z) > -0.6) continue; const p = path(x, z), y = s.top(x, z), slope = Math.hypot(s.top(x + 0.3, z) - y, s.top(x, z + 0.3) - y) / 0.3; if (!(p > 0.15 && p < 1.6 || slope > 0.35) || p < 0.15 || thing(x, z) < 0.4 || wet(x, z) < 0.3 || covered(x, z, y)) continue; put(0, x, y - 0.12 * m - slope * m * 0.4, z, yaw, m, m * tall, m); }
  }

  // ---------------------------------------------------------- on the path of earth: here and there a flat stone (paving() of nature.js). One loose grid for the whole world; a stone belongs to the tile its middle is in
  const STEP = 0.86, RISE = STEP * 0.78, luck = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, mid = (i, j) => [(i + 0.5 * (j & 1) + 0.5 + (luck(i, j, 1) - 0.5) * 0.62) * STEP, (j + 0.5 + (luck(i, j, 2) - 0.5) * 0.62) * RISE, luck(i, j, 3)];
  const flag = (i, j) => { const v = luck(i, j, 5); if (v > 0.11 || Math.sin(i * 0.23 + Math.sin(j * 0.31) * 1.4) + Math.sin(j * 0.27 + 2) < -0.7) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && luck(i + a, j + b, 5) < v) return false; return true; };
  function* slabs(t, s, near, M, out) {
    if (!t.paths.length) return; const { pos, nor, uv, col, idx, P, N, U, K, I } = out;
    for (let j = Math.floor(t.z0 / RISE) - 1; j <= Math.ceil(t.z1 / RISE); j++) { for (let i = Math.floor(t.x0 / STEP) - 2; i <= Math.ceil(t.x1 / STEP); i++) { if (!flag(i, j)) continue; const [cx, cz, r] = mid(i, j); if (cx < t.x0 || cx >= t.x1 || cz < t.z0 || cz >= t.z1 || M.path(cx, cz) > -0.42 || near.dist(cx, cz) > -0.5 || M.thing(cx, cz) < 0.35 || M.wet(cx, cz) < 0.35 || landAt(cx, cz, s.top(cx, cz)) !== s) continue;
        let poly = [[-0.9, -0.9], [-0.9, 0.9], [0.9, 0.9], [0.9, -0.9]]; for (let b = -2; b <= 2 && poly.length > 2; b++) for (let a = -2; a <= 2 && poly.length > 2; a++) { if (!a && !b) continue; const q = mid(i + a, j + b), vx = q[0] - cx, vz = q[1] - cz, L = Math.hypot(vx, vz), h = L / 2 - 0.035 - r * 0.02, ux = vx / L, uz = vz / L, l = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], da = A[0] * ux + A[1] * uz - h, db = B[0] * ux + B[1] * uz - h; if (da <= 0) l.push(A); if ((da < 0) !== (db < 0)) { const u = da / (da - db); l.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } } poly = l; }
        if (poly.length < 3) continue; const l = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], e = Math.hypot(B[0] - A[0], B[1] - A[1]); if (e < 0.10) { l.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); continue; } const c = Math.min(0.28, 0.09 / e); l.push([A[0] + (B[0] - A[0]) * c, A[1] + (B[1] - A[1]) * c], [B[0] + (A[0] - B[0]) * c, B[1] + (A[1] - B[1]) * c]); }
        let area = 0; for (let k = 0; k < l.length; k++) { const A = l[k], B = l[(k + 1) % l.length]; area += A[0] * B[1] - A[1] * B[0]; } if (Math.abs(area) < 0.24) continue; if (area > 0) l.reverse(); // from here on they all go round the same way
        const R = dice(mixed(i, j, 99)), n = l.length, o = pos.length / 3, tone = 0.86 + R() * 0.22, warm = (R() - 0.5) * 0.08, ou = R() * 3, ov = R() * 3, turn = R() * TAU, ct = Math.cos(turn), st = Math.sin(turn), low = l.reduce((v, [a, b]) => v + s.top(cx + a, cz + b), 0) / n, lift = 0.014 + r * 0.012 + clamp(s.top(cx, cz) - low, 0, 0.05), tx = (R() - 0.5) * 0.018, tz = (R() - 0.5) * 0.018;
        for (const [k, sc, dy, sh] of T.n >= 64 ? [[0, 0.93, 0, 1], [1, 1, -0.018, 0.86], [2, 1.02, -0.07, 0.42]] : [[0, 0.95, 0, 1], [2, 1.02, -0.06, 0.50]]) for (const [a, b] of l) { const x = cx + a * sc, z = cz + b * sc, m = Math.hypot(a, b) || 1, up = k === 0 ? 1 : k === 1 ? 0.72 : 0.2, side = Math.sqrt(1 - up * up), e = tone * sh; pos.push(x, s.top(x, z) + lift + dy + (k ? 0 : a * tx + b * tz), z); nor.push(a / m * side, up, b / m * side); uv.push(ou + (a * ct - b * st) * 0.42, ov + (a * st + b * ct) * 0.42); col.push(e * (1 + warm), e, e * (1 - warm)); }
        { const f = P.length / 3; let m = 0; for (let k = 0; k < n; k += 2) { m++; for (let c = 0; c < 3; c++) { P.push(pos[(o + k) * 3 + c]); N.push(c === 1 ? 1 : 0); K.push(col[(o + k) * 3 + c]); } U.push(uv[(o + k) * 2], uv[(o + k) * 2 + 1]); } for (let k = 1; k < m - 1; k++) I.push(f, f + k, f + k + 1); } // and once more as a flat top only, for further away
        for (let k = 1; k < n - 1; k++) idx.push(o, o + k, o + k + 1); for (let g = 0; g < (T.n >= 64 ? 2 : 1); g++) for (let k = 0; k < n; k++) { const a = o + g * n + k, b = o + g * n + (k + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } } if (!(j & 3)) yield; }
  }
  const cloth = (pos, nor, uv, col, idx) => { if (!idx.length) return null; const n = pos.length / 3, N = new Int8Array(n * 4), K = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { N[i * 4 + c] = clamp(Math.round(nor[i * 3 + c] * 127), -127, 127); K[i * 3 + c] = clamp(Math.round(col[i * 3 + c] / 1.594 * 255), 0, 255); } return { pos: new Float32Array(pos), nor: N, uv: new Float32Array(uv), col: K, idx: new Uint16Array(idx) }; }; // light and dark in bytes as in nature.js: 1 stands for 1.594

  // ---------------------------------------------------------- all numbers of one tile
  //   ground   { pos, nor, idx, edge, y0, y1 }           slabs, slabs_lo   { pos, nor, uv, col, idx } or null (slabs only where there are blades)
  //   grass, flowers   { a: [x, y, z, size], b: [turn, tone, order], c: slope or colour, cells: [{ from, n, x0..z1 }] } or null      stones   { kind: 0 pebble, 1 reeds; at: [x, y, z, yaw, wide, high, deep] } or null
  function* make({ i, j }) {
    const t = tiles.get(key(i, j)); if (!t) return null; const grounds = [], M = about(t), out = { grass: [], flowers: [], stones: [], heads: [] }, st = { pos: [], nor: [], uv: [], col: [], idx: [], P: [], N: [], U: [], K: [], I: [] }, q = room(T.n + 4 * ROOT), bag = bags.pop() || { rows: new Float32Array(WIDE * 8192), n: 0 };
    try { for (const s of t.lands) { const g = yield* grid(s, i, j, { n: T.n }, q); if (!g) continue; grounds.push(g); yield; yield* sow(t, s, g, M, out, bag); yield* slabs(t, s, g, M, st); yield; } } finally { back(q); bags.push(bag); }
    if (!grounds.length) return null; const one = l => { if (l.length < 2) return l[0] || [bag.rows, 0]; const n = l.reduce((a, p) => a + p[1], 0), o = new Float32Array(n * WIDE); let at = 0; for (const [r] of l) { o.set(r, at); at += r.length; } return [o, n]; };
    const g = joined(grounds), R = dice(mixed(t.seed, 3, 3)), ground = { pos: g.pos, nor: g.nor, idx: g.idx, edge: g.edge, y0: g.y0, y1: g.y1 }; yield; const grass = yield* squares(...one(out.grass), t, GRASS, R, null); yield; const flowers = yield* squares(...one(out.flowers), t, FLOWERS, R, out.heads); yield;
    const l = out.stones, m = l.length / 8, stones = m ? { kind: new Uint8Array(m), at: new Float32Array(m * 7) } : null; for (let k = 0; k < m; k++) { stones.kind[k] = l[k * 8]; for (let c = 0; c < 7; c++) stones.at[k * 7 + c] = l[k * 8 + 1 + c]; }
    const o = { i, j, x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, ground, grass, flowers, slabs: T.blades ? cloth(st.pos, st.nor, st.uv, st.col, st.idx) : null, slabs_lo: cloth(st.P, st.N, st.U, st.K, st.I), stones, bytes: 0 }; o.bytes = weigh(o); return o;
  }

  // ---------------------------------------------------------- what is made once and always there: the coarse land, tile by tile, and the line of the coast
  // The coarse land of one tile. Where it stands higher than the real ground at a border, it hangs down there: no slit when only one of the two neighbours is near you.
  function* far(i, j) {
    const t = tiles.get(key(i, j)); if (!t) return null; const l = [], q = room(FAR.n + 4 * FAR.root); try { for (const s of t.lands) { const g = yield* grid(s, i, j, FAR, q); if (g) l.push(skirt(t, s, g)); } } finally { back(q); } const g = joined(l); return g && { pos: g.pos, nor: g.nor, idx: g.idx, y0: g.y0, y1: g.y1, bytes: g.pos.byteLength + g.nor.byteLength + g.idx.byteLength };
  }
  function skirt(t, s, g) {
    const pos = [], nor = [], idx = [], n = g.pos.length / 3; let low = g.y0;
    for (const [c, v, turn] of [[0, t.x0, 1], [0, t.x1, -1], [2, t.z0, -1], [2, t.z1, 1]]) { const d = 2 - c, l = []; for (let k = 0; k < n; k++) if (g.pos[k * 3 + c] === v) l.push(k); l.sort((a, b) => g.pos[a * 3 + d] - g.pos[b * 3 + d]);
      for (let k = 1; k < l.length; k++) { const a = l[k - 1] * 3, b = l[k] * 3, u0 = g.pos[a + d], L = g.pos[b + d] - u0; if (L > SIZE / FAR.n * FAR.root + 0.01 || L < 1e-6) continue; let over = -1, dry = true; for (let e = 0; e <= 8; e++) { const u = u0 + L * e / 8, x = c ? u : v, z = c ? v : u; if (e && e < 8 && s.sd(x, z) > 0.05) dry = false; over = Math.max(over, g.pos[a + 1] + (g.pos[b + 1] - g.pos[a + 1]) * e / 8 - s.top(x, z)); } if (!dry || over < -0.02) continue;
        const o = n + pos.length / 3, h = over + 0.15; for (const [p, dy] of [[a, 0], [b, 0], [a, h], [b, h]]) { pos.push(g.pos[p], g.pos[p + 1] - dy, g.pos[p + 2]); low = Math.min(low, g.pos[p + 1] - dy); for (let e = 0; e < 4; e++) nor.push(g.nor[p / 3 * 4 + e]); } if (turn > 0) idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); else idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    if (!idx.length) return g; const o = { ...g, pos: new Float32Array(g.pos.length + pos.length), nor: new Int8Array(g.nor.length + nor.length), idx: new Uint16Array(g.idx.length + idx.length), y0: low }; o.pos.set(g.pos); o.pos.set(pos, g.pos.length); o.nor.set(g.nor); o.nor.set(nor, g.nor.length); o.idx.set(g.idx); o.idx.set(idx, g.idx.length); return o;
  }
  // The coast of land s as closed lines of [x, z], the land always on the same side: what cliffs(), hanging() and the lip in nature.js want. The very corners of the ground in the tiles.
  function* rim(s) {
    const I0 = Math.floor(s.x0 / F) - 1, I1 = Math.ceil(s.x1 / F) + 1, J0 = Math.floor(s.z0 / F) - 1, J1 = Math.ceil(s.z1 / F) + 1, W = I1 - I0 + 1, next = new Map(), place = new Map(); let up = new Float32Array(W), row = new Float32Array(W); const fill = (a, J) => { for (let i = 0; i < W; i++) a[i] = s.sd((I0 + i) * F, J * F); }; fill(up, J0);
    const E = (I, J, down) => { const k = ((J - J0) * W + I - I0) * 2 + (down ? 1 : 0); if (!place.has(k)) { cross(s, F, I, J, down); place.set(k, [Math.fround(spot[0]), Math.fround(spot[1])]); } return k; };
    for (let J = J0; J < J1; J++) { fill(row, J + 1); for (let i = 0; i < W - 1; i++) { const a = up[i] < 0, b = row[i] < 0, c = row[i + 1] < 0, d = up[i + 1] < 0; if (a === b && b === c && c === d) continue; const I = I0 + i, l = []; if (a !== b) l.push([E(I, J, true), a]); if (b !== c) l.push([E(I, J + 1, false), b]); if (c !== d) l.push([E(I + 1, J, true), c]); if (d !== a) l.push([E(I, J, false), d]); for (let k = 0; k < l.length; k++) if (l[k][1]) next.set(l[k][0], l[(k + 1) % l.length][0]); } [up, row] = [row, up]; yield; }
    const loops = []; while (next.size) { const l = []; let v = next.keys().next().value; while (next.has(v)) { l.push(place.get(v)); const w = next.get(v); next.delete(v); v = w; } if (l.length > 5) loops.push(l); } return loops;
  }
  return { T, lands: wide, tiles: all, has: (i, j) => tiles.has(key(i, j)), make, far, rim, about: (i, j) => { const t = tiles.get(key(i, j)); return t && about(t); } };
}
// what a tile weighs on the graphics card; a pebble is one place (76 bytes) of a model that is there already
export function weigh(o) { let n = 0; for (const p of [o.ground, o.grass, o.flowers, o.slabs, o.slabs_lo]) if (p) for (const k in p) if (ArrayBuffer.isView(p[k]) && k !== 'edge') n += p[k].byteLength; return n + (o.stones ? o.stones.kind.length * 76 : 0); }
