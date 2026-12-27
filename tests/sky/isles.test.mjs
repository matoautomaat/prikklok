// ECHO ISLES: the open world. A walker made of small moves goes everywhere in it with the real rules of sim.js:
// every road in both directions without one jump, and then to every home, stone, spot, wonder and find.
//   node tests/sky/isles.test.mjs --write      writes web/sky/echo/rules/homes.js: the facts of the world, for the server
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { makeCourse, SIZE, WORLD } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js';
import { KEEPS } from '../../web/sky/echo/rules/treasures.js';

const C = makeCourse(), lands = C.solids.filter(s => s.kind === 'land'), HOMES = new URL('../../web/sky/echo/rules/homes.js', import.meta.url);
const at = (x, z) => `at ${x.toFixed(1)}, ${z.toFixed(1)}`, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ------------------------------------------------------------ the facts for the server
const n2 = v => +v.toFixed(2);
function facts() {
  const row = o => '  { ' + Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : typeof v === 'number' ? n2(v) : JSON.stringify(v)}`).join(', ') + ' },', list = (name, l) => `export const ${name} = [\n${l.map(row).join('\n')}\n];`;
  return ['// ECHO ISLES: the homes, finds, stones, places and wonders of the world as plain data, for the server (it cannot load the world itself).',
    '// Written by `node tests/sky/isles.test.mjs --write` from places/isles.js: change it there, never here.', `export const VERSION = ${WORLD};`,
    list('HOMES', C.homes.map(({ id, area, x, y, z, r, slots, kind, busy }) => ({ id, area, x, y, z, r, slots, kind, ...(busy ? { busy } : {}) }))), list('FINDS', C.finds.map(({ id, area, kind, x, y, z }) => ({ id, area, kind, x, y, z }))),
    list('STONES', C.stones.map(({ id, area, x, y, z }) => ({ id, area, x, y, z }))), list('SPOTS', C.spots.map(({ id, size }) => ({ id, size }))), list('WONDERS', C.wonders.map(({ id, kind, area, x, y, z }) => ({ id, kind, area, x, y, z }))),
    list('DISCOVER', C.discover.filter(q => KEEPS.includes(q.kind)).map(({ id, kind, level }) => ({ id, kind, level }))), ''].join('\n'); // the things to discover that the service keeps
}
if (process.argv.includes('--write')) { writeFileSync(HOMES, facts()); console.log('written', HOMES.pathname); }

// ------------------------------------------------------------ what stands there
// how far a solid is, and how high it is there
function probe(s, x, z) {
  if (s.kind === 'land') return [s.sd(x, z), s.top(x, z)]; const dx = x - s.x, dz = z - s.z; if (s.kind === 'cyl') return [Math.hypot(dx, dz) - s.r, s.y];
  const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz, d = ex < 0 && ez < 0 ? Math.max(ex, ez) : Math.hypot(Math.max(0, ex), Math.max(0, ez));
  return [d, s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5)) : s.y];
}
const room = (x, z, y, r = 0.42) => !C.near(x, z).some(s => { const [d, t] = probe(s, x, z); return d < r && t > y + 0.42 && t - s.h < y + 1.35; }); // does somebody fit there
const under = (x, z, y) => { const f = floorAt(C, x, z, y); return f; };

// ------------------------------------------------------------ a map of steps, made from the ground itself
const PI = Math.PI, G = 0.8, nodes = [], cell = new Map(), ck = (i, j) => i * 100003 + j;
const node = (i, j, y) => { const l = cell.get(ck(i, j)) || cell.set(ck(i, j), []).get(ck(i, j)); let n = l.find(q => Math.abs(q.y - y) < 0.35); if (!n) { n = { id: nodes.length, i, j, x: i * G, z: j * G, y, out: [] }; nodes.push(n); l.push(n); } return n; };
function step(x, y, z, x2, z2) { for (let k = 1; k <= 4; k++) { const a = x + (x2 - x) * k / 4, b = z + (z2 - z) * k / 4, f = under(a, b, y); if (f < y - 0.6 || !room(a, b, f)) return null; y = f; } return y; }
const AROUND = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], FAR = []; for (const d of [2, 3, 4, 5]) for (let a = 0; a < 12; a++) FAR.push([Math.round(Math.cos(a / 12 * Math.PI * 2) * d), Math.round(Math.sin(a / 12 * Math.PI * 2) * d), d * G]);
function spread(n) { // everything you can do from here
  let edge = false; for (const [di, dj] of AROUND) { const y = step(n.x, n.y, n.z, (n.i + di) * G, (n.j + dj) * G); if (y == null) { edge = true; continue; } n.out.push(['walk', node(n.i + di, n.j + dj, y), G * Math.hypot(di, dj)]); }
  if (!edge) return;
  for (const [di, dj, d] of FAR) { const x = (n.i + di) * G, z = (n.j + dj) * G, mid = under((n.x + x) / 2, (n.z + z) / 2, n.y + 1.2); for (const up of [2.6, 0.9, -1.2]) { const f = under(x, z, n.y + up - 0.42); if (f > n.y - 9.6 && room(x, z, f) && mid < n.y + 1.7) { n.out.push([f > n.y + 1.5 ? 'two' : 'hop', node(n.i + di, n.j + dj, f), d * 2 + 6 + (f > n.y + 1.5 ? 8 : 0)]); break; } } }
}
// long flights: [from, columns of wind on the way, to]
const FLIGHTS = [
  { from: [75, -83, 20.4], via: [[83, -87, 11]], to: [90, -102, -12.3] }, { from: [89, -101, -12.8], via: [[88, -98.4, 31]], to: [72, -81, 20.4] }, // to the moon isle, and back
  { from: [57, -31, 2.4], via: [[58, -39.6, 12]], to: [61, -47, 8.4] }, { from: [3, -84, 4.6], via: [[2.8, -86.6, 13]], to: [-3, -90, 10.4] }, { from: [80, 34, 3.1], via: [[82.4, 36.4, 11]], to: [79, 43, 6] },
  { from: [22, -80, 6], via: [[25, -82, 29.5]], to: [32, -87, 25.4] }, { from: [30, -86, 25.4], via: [], to: [12, -79, 4.7] }, { from: [64, -58, 8.8], via: [[64, -62, 23]], to: [75.6, -57.6, 14] }, { from: [64, -58, 8.8], via: [[64, -62, 24]], to: [81, -50, 17.4] }, // up the upside down fall; the rocks of the crags
  // from the pads (C.pads) to where they bring you, and to the tea terrace and the needle in the open sky
  ...C.pads.filter(p => p.area !== 'resto').map(p => { const a = Math.atan2(p.to[0] - p.x, p.to[2] - p.z); let from = null; for (const k of [PI, PI + 0.6, PI - 0.6, PI / 2, -PI / 2, 0]) for (const d of [3, 3.6, 2.6]) { const x = p.x + Math.sin(a + k) * d, z = p.z + Math.cos(a + k) * d, y = floorAt(C, x, z, p.y + 1.4); if (!from && y > p.y - 1.6 && room(x, z, y)) from = [x, z, y]; } return { from, via: [], pad: p, to: [p.to[0], p.to[2], p.to[1]] }; }),
  { from: [60, -87.4, 4], via: [[56, -88, 24.4]], to: [50, -89.4, 22] }, { from: [71.4, -71, 28.4], via: [], to: [51, -66, 23.4] }, { from: [47, -88, 22], via: [], to: [40, -72, 16.6] }, { from: [49.6, -65, 23.4], via: [], to: [44, -60, 14.6] },
  { from: [66, -71, 20.4], via: [[67.4, -68.4, 31]], to: [71.4, -71, 28.4] }, { from: [59, -80, 20.4], via: [[56, -88, 8]], to: [62.4, -87, 4] }, { from: [60, -87.4, 4], via: [[56, -88, 24]], to: [62, -78, 20.4] }, // under the highest one, and back
];
function map() {
  const s = C.start, first = node(Math.round(s.x / G), Math.round(s.z / G), s.y); let k = 0;
  const grow = () => { for (; k < nodes.length; k++) spread(nodes[k]); }; grow();
  for (let turn = 0; turn < 3; turn++) for (const f of FLIGHTS) { if (f.done) continue; const a = nearest(f.from), y = under(f.to[0], f.to[1], f.to[2] + 0.5); if (!a) continue; assert.ok(y > -30, `nothing to land on ${at(f.to[0], f.to[1])}`); f.done = true; a.out.push(['fly', node(Math.round(f.to[0] / G), Math.round(f.to[1] / G), y), 40, f]); grow(); }
  return first;
}
function nearest([x, z, y], r = 1.6) { let best = null, v = r; for (let i = Math.floor((x - r) / G); i <= Math.ceil((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.ceil((z + r) / G); j++) for (const n of cell.get(ck(i, j)) || []) { const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 0.6; if (Math.abs(n.y - y) < 1.2 && d < v) { v = d; best = n; } } return best; }
function reach(from) { // the shortest way from here to everywhere
  const D = new Float64Array(nodes.length).fill(1e9), by = new Array(nodes.length), heap = [[0, from]]; D[from.id] = 0;
  const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  while (heap.length) { const [d, n] = pop(); if (d > D[n.id]) continue; for (const e of n.out) { if (e.bad) continue; const v = d + e[2]; if (v < D[e[1].id]) { D[e[1].id] = v; by[e[1].id] = [n, e]; push([v, e[1]]); } } }
  return { D, way(to) { const l = []; let n = to; while (n !== from) { const b = by[n.id]; if (!b) return null; l.push(b[1]); n = b[0]; } return l.reverse(); } };
}

// ------------------------------------------------------------ hands
const full = (p, x, z, k = 1) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1; return { x: dx / l * k, z: dz / l * k }; };
const to = (p, x, z) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), m = Math.min(1, l / 0.6); return l < 0.05 ? { x: 0, z: 0 } : { x: dx / l * m, z: dz / l * m }; };
const by = (p, x, z, r) => Math.hypot(x - p.x, z - p.z) < r;
function walker(x, y, z) {
  const me = newRunner('me'), W = createRace({ course: C, runners: [me], level: 2, countdown: 0 }); W.online = true; Object.assign(me, { x, y: y + 0.05, z, ground: null }); W.jumps = 0;
  const go = (v, why) => { W.step({ me: { x: 0, z: 0, ...v } }); for (const e of W.ev) if (e.type === 'jump' || e.type === 'jump2') W.jumps++; W.ev = []; if (me.dead > 0) throw new Error(`fell ${why} ${at(me.x, me.z)}, ${me.y.toFixed(1)} high`); };
  const until = (f, v, why, max = 9) => { const t = W.t; while (!f()) { go(v(), why); if (W.t - t > max) throw new Error(`stuck ${why} ${at(me.x, me.z)}, ${me.y.toFixed(1)} high`); } };
  const press = (x, z) => { if (me.held) go(full(me, x, z), 'jump'); go({ ...full(me, x, z), jump: true }, 'jump'); go({ ...full(me, x, z), jump: true }, 'jump'); };
  const land = (x, z, why) => until(() => me.ground, () => to(me, x, z), why);
  return { me, W, go, until,
    walk: (x, z, r = 0.7, why = `on the way to ${at(x, z).slice(3)}`) => until(() => by(me, x, z, r), () => full(me, x, z, flat(me, { x, z }) < 1.2 ? 0.5 : 1), why, 14),
    hop(x, z, two) { press(x, z); until(() => me.vy <= 1 || me.ground, () => ({ ...to(me, x, z), jump: true }), 'jump'); if (two && !me.ground) { go(to(me, x, z), 'jump'); press(x, z); } until(() => me.ground, () => ({ ...to(me, x, z), jump: me.vy > 1 }), 'jump'); },
    pad({ pad, to: [X, Z] }) { // onto the pad; in the air towards the place, a second jump on top, the umbrella for the rest
      press(pad.x, pad.z); until(() => me.sprung === pad.id, () => to(me, pad.x, pad.z), 'onto the pad', 3); until(() => me.vy < 1.5 || me.ground, () => to(me, X, Z), 'up'); if (!me.ground) press(X, Z);
      until(() => me.ground, () => ({ ...to(me, X, Z), jump: me.vy > 1 || Math.hypot(X - me.x, Z - me.z) > 1.2 }), `from the pad to ${X}, ${Z}`, 9); },
    fly({ via, to: [X, Z] }) { // from column to column: up in the wind, then the umbrella
      for (const [x, z, y] of via) { const l = C.lifts.find(q => Math.hypot(q.x - x, q.z - z) < 1); if (me.ground && !by(me, x, z, l.r)) { if (by(me, x, z, 5) && l.y0 < me.y + 1) this.walk(x, z, 0.8); else press(x, z); }
        until(() => me.lift || me.y < l.y0 - 1, () => ({ ...to(me, x, z), jump: !me.ground && me.vy < 2 }), 'glide to the wind', 14); until(() => me.y > y, () => to(me, x, z), 'in the wind', 14); }
      if (!via.length) press(X, Z); go(to(me, X, Z), 'glide'); until(() => me.ground, () => ({ ...to(me, X, Z), jump: me.vy < 2 && Math.hypot(X - me.x, Z - me.z) > 1 }), `glide to ${X}, ${Z}`, 14); },
    land };
}

test('the contract: every field, and enough of everything', () => {
  assert.equal(C.open, true); const keys = ['camp', 'meadow', 'grove', 'falls', 'ember', 'crags', 'moon', 'resto']; assert.deepEqual(C.areas.map(a => a.key), keys); for (const a of C.areas) { for (const k of ['x', 'z', 'r', 'y']) assert.ok(Number.isFinite(a[k]), `${a.key}.${k}`); assert.equal(typeof a.mood, 'string'); }
  assert.ok(C.homes.length >= 34); for (const k of ['grass', 'water', 'ledge', 'air', 'wood']) assert.ok(C.homes.filter(h => h.kind === k).length >= 3, k); for (const k of keys.slice(1, 7)) assert.ok(C.homes.filter(h => h.area === k).length >= (k === 'moon' ? 2 : 6), k);
  assert.ok(C.finds.length >= 55); assert.deepEqual(C.stones.map(s => s.area).sort(), keys.slice(0, 6).sort()); assert.ok(C.perches.length >= 14); for (const k of ['nest', 'grass', 'water', 'rock', 'branch']) assert.ok(C.perches.some(p => p.kind === k), k);
  assert.equal(C.spots.length, 8); for (const k of ['giant', 'sleeper', 'upfall', 'under', 'choir', 'trail']) assert.ok(C.wonders.some(w => w.kind === k), k); assert.ok(!C.wonders.some(w => w.kind === 'star') && C.finds.every(f => ['crystal', 'chest', 'dish', 'feast'].includes(f.kind)), 'no star to find'); assert.ok(C.trails.length >= 5);
  for (const l of [C.homes, C.finds, C.stones, C.spots, C.wonders]) assert.equal(new Set(l.map(q => q.id)).size, l.length, 'an id twice'); assert.ok(C.lanterns.length <= 64, 'the picture has room for 64 lanterns'); assert.ok(C.checkpoints.length <= 64);
  for (const l of [C.homes, C.finds, C.stones]) for (const q of l) { const a = C.areaAt(q.x, q.z); assert.equal(a.key, q.area, `${q.id} ${at(q.x, q.z)}`); }
});
test('homes and rounds are open and flat', () => {
  const ring = (q, r, f) => { for (let i = 0; i < 16; i++) for (const k of [0.5, 1]) { const x = q.x + Math.cos(i / 16 * Math.PI * 2) * r * k, z = q.z + Math.sin(i / 16 * Math.PI * 2) * r * k; f(x, z, k); } }, bad = [];
  for (const h of C.homes) ring(h, h.r, (x, z, k) => { const y = under(x, z, h.y + 0.8); if (!(Math.abs(y - h.y) < 0.95 * k + 0.1) || !room(x, z, y, 0.3)) bad.push(`${h.id} (${h.kind}) ${at(x, z)} ${y.toFixed(1)}`); });
  for (const s of C.stones) { const q = { x: s.rx, z: s.rz, y: under(s.rx, s.rz, s.y + 0.8) }; assert.ok(s.r >= 9); assert.ok(flat(q, s) < s.r + 3, s.id + ' stands beside its round'); ring(q, s.r, (x, z) => { const y = under(x, z, q.y + 0.6); if (!(Math.abs(y - q.y) < 0.6) || !room(x, z, y, 0.3)) bad.push(`${s.id} ${at(x, z)} ${y.toFixed(1)}`); }); }
  assert.deepEqual(bad, []);
});
test('nothing floats and nothing is buried', () => {
  const bad = [], FREE = /islet_far|kite|lantern_float|lotus/; for (const d of C.decor) if (!FREE.test(d.name) && !d.free) { const f = Math.max(...[[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([a, b]) => under(d.x + a, d.z + b, d.y + 0.2))); if (Math.abs(f - d.y) > 0.75) bad.push(`${d.name} ${at(d.x, d.z)} ${d.y.toFixed(1)} on ${f.toFixed(1)}`); }
  for (const l of [...C.lanterns, ...C.spots, ...C.checkpoints]) { const f = under(l.x, l.z, l.y); if (Math.abs(f - l.y) > 0.3) bad.push(`${l.id ?? 'rest'} ${at(l.x, l.z)}`); } assert.deepEqual(bad, []);
});

test('every road, both ways: only walking', () => {
  for (const t of C.trails) for (const pts of [t.pts, t.pts.slice().reverse()]) { const w = walker(...pts[0]); w.land(pts[0][0], pts[0][2], 'at the start'); for (const [x, , z] of pts.slice(1)) w.walk(x, z, 0.8, `on the road from ${t.from} to ${t.to}, to ${x}, ${z}`); assert.equal(w.W.jumps, 0); }
});
test('to every home, stone, spot, wonder, find, lucky cat and treasure, one after another', { timeout: 300000 }, () => {
  const first = map(), goals = [...C.homes.map(h => [h.id, h, h.r]), ...C.temples.map(q => ['temple ' + q.id, q.ring, 1.6]), ...C.stones.map(s => [s.id, { x: s.rx, y: s.y, z: s.rz }, 2]), ...C.spots.map(s => [s.id, s, 2.4]), ...C.checkpoints.map((k, i) => ['rest ' + i, k, 1.5]), ...C.finds.map(f => [f.id, f, 1.4]), ...[...C.cats, ...C.treasures.map(t => ({ ...t, x: t.x + Math.sin(t.yaw) * 1.3, z: t.z + Math.cos(t.yaw) * 1.3 }))].filter(q => floorAt(C, q.x, q.z, q.y + 0.3) > q.y - 0.8).map(q => [q.id, q, 1.6]), ...C.wonders.filter(w => w.kind !== 'giant').map(w => [w.id, w.ledge ? { x: w.ledge[0], y: w.ledge[1], z: w.ledge[2] } : w, w.r + 1])];
  const w = walker(C.start.x, C.start.y, C.start.z), { me } = w; w.land(C.start.x, C.start.z, 'start'); let here = first, left = goals.map(([id, q, r]) => ({ id, n: nearest([q.x, q.z, q.y], r), q })), why = [];
  assert.deepEqual(left.filter(g => !g.n).map(g => `${g.id} ${at(g.q.x, g.q.z)}`), [], 'no ground you can come to'); let tries = 0;
  while (left.length) {
    const R = reach(here); left.sort((a, b) => R.D[a.n.id] - R.D[b.n.id]); const g = left[0]; if (R.D[g.n.id] > 1e8) { why.push(`no way from ${at(here.x, here.z)}, ${here.y.toFixed(1)} high, to`, ...left.map(q => q.id + ' ' + at(q.n.x, q.n.z))); break; }
    let e = null; try { const way = R.way(g.n); for (let i = 0; i < way.length; i++) { e = way[i]; const n = e[1]; if (e[0] === 'walk') { if (way[i + 1]?.[0] === 'walk' && i % 2) continue; w.walk(n.x, n.z, way[i + 1]?.[0] === 'walk' ? 0.6 : 0.3); } else { if (e[3]?.pad) w.pad(e[3]); else if (e[0] === 'fly') w.fly(e[3]); else w.hop(n.x, n.z, e[0] === 'two'); if (Math.abs(me.y - n.y) > 0.8 || !by(me, n.x, n.z, 2.5)) throw new Error(`${e[0]} to ${at(n.x, n.z)} ${n.y.toFixed(1)}: ended ${at(me.x, me.z)} ${me.y.toFixed(1)}`); } } left.shift(); here = g.n; }
    catch (err) { e.bad = true; if (++tries > 60) { why.push(err.message); break; } here = nearest([me.x, me.z, me.y], 2.5) || first; if (me.dead > 0 || !me.ground) { Object.assign(me, { x: here.x, y: here.y + 0.1, z: here.z, vx: 0, vy: 0, vz: 0, dead: 0, ground: null }); w.land(here.x, here.z, 'again'); } if (process.env.SAY) console.log(err.message); }
  }
  assert.deepEqual(why, []); if (process.env.SAY) console.log(nodes.length, 'places,', w.W.t.toFixed(0), 's of walking,', tries, 'wrong steps');
});
test('the facts for the server are those of the world', () => { assert.equal(readFileSync(HOMES, 'utf8'), facts(), 'run: node tests/sky/isles.test.mjs --write'); });
test('the sizes are those of the models', async () => { const { PIECES } = await import('../../web/sky/pieces.js'); for (const [k, s] of Object.entries(SIZE)) { const p = PIECES[k]; assert.ok(p, k); assert.deepEqual(s.length === 3 ? [p.hx, p.hz, p.h] : [p.r, p.h], s, k); } });
test('every model has a name somebody made', async () => { const { PIECES } = await import('../../web/sky/pieces.js'), { NATURE } = await import('../../web/sky/nature.js'), bad = new Set([...C.decor.map(d => d.name), ...C.solids.map(s => s.look)].filter(n => n !== 'none' && n !== 'grass' && !PIECES[n] && !NATURE.includes(n))); assert.deepEqual([...bad], []); });
