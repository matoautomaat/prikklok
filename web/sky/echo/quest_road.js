// WOLKENTUIN: the road to where the quest is, for the little light that flies ahead of you. It looks for a way over the ground as it really is (nav.js: walls,
// water, edges), so round a palisade and over the bridge, in every land and also when a road moves. A little at a time, never more than a few ms of a picture.
//   const R = createRoad(C)    R.next(from, to, o, now) -> o: { x, y, z, far } where to go now and how far it still is; found: is there a road       R.path: [[x, y, z], ...]
//   Until it has found one, or when there is none, o is the place itself. Gates that open for you (C.horn) count as open.
import { createNav } from './nav.js';
import { createFar } from './quest_far.js';
import { inside } from '../sim.js';
const { abs, hypot, round, max, min } = Math, CELL = 1.2, BAND = 2.6, MOST = 16000, WIDE = 64000 /* a great land: five times the ground */, BODY = { r: .3, h: 1.6, wet: true }, FULL = { ...BODY, r: .44 } /* a great land has rock that narrows: as wide as you really are (sim.js: R) */, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

const wall = (C, x, y, z) => inside(C, x, y, z) || inside(C, x + .4, y, z) || inside(C, x - .4, y, z) || inside(C, x, y, z + .4) || inside(C, x, y, z - .4); // also one that is higher than anybody looks
export function* seek(C, from, to, body = C.big ? FULL : BODY, most = C.big ? WIDE : MOST) { // A*, over cells of 1.2 m; yields every 24 cells
  const nav = createNav(C), seen = new Map(), heap = [], gates = C.horn ? [...C.horn.leaves, from.x < C.horn.wicket.x && C.horn.wicket /* barred from the outside */].filter(Boolean) : [], roads = new Set(), id = (i, k, y) => `${i},${k},${round(y / BAND)}`;
  for (const q of C.paths || []) for (let i = 1; i < q.pts.length; i++) { const [a, b] = q.pts[i - 1], [c, d] = q.pts[i], n = max(1, round(hypot(c - a, d - b) / .8)); for (let j = 0; j <= n; j++) roads.add(`${round((a + (c - a) * j / n - from.x) / CELL)},${round((b + (d - b) * j / n - from.z) / CELL)}`); } // a drawn road is nicer to walk
  const push = q => { let i = heap.push(q) - 1; while (i) { const p = i - 1 >> 1; if (heap[p].f <= q.f) break; heap[i] = heap[p]; i = p; } heap[i] = q; };
  const pop = () => { const top = heap[0], q = heap.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= n) break; if (k + 1 < n && heap[k + 1].f < heap[k].f) k++; if (heap[k].f >= q.f) break; heap[i] = heap[k]; i = k; } heap[i] = q; } return top; };
  const beds = C.big ? (C.guards || []).filter(g => hypot(g.x - to.x, g.z - to.z) > g.r + 2) : [], bed = (x, y, z) => beds.some(g => abs(g.y - y) < 6 && hypot(g.x - x, g.z - z) < g.r - .8); // round a giant that sleeps there, not through its bed, unless it is where you go
  const rail = (x, y, z, X, Y, Z) => { for (let u = .1; u < .95; u += .1) if (nav.stands(x + (X - x) * u, z + (Z - z) * u, max(y, Y))) return true; return false; }; // a rail or a fence between two cells: thinner than a cell
  const left = (x, y, z) => hypot(x - to.x, z - to.z) + abs(y - to.y) * .5, X = i => from.x + i * CELL, Z = k => from.z + k * CELL;
  let best = { i: 0, k: 0, y: from.y, g: 0, h: left(from.x, from.y, from.z), up: null }, n = 0; best.f = best.h; seen.set(id(0, 0, from.y), best); push(best);
  const work = () => { for (let c = 0; c < 24 && heap.length; c++) {
    const q = pop(); if (q.shut) continue; q.shut = true; n++; if (q.h < best.h) best = q; if (q.h < (C.big ? 2.6 : 1.8)) return true; /* a goal close to a wall: near enough, not the whole land for ten centimetres */
    for (let d = 0; d < 8; d++) { const [a, b] = DIRS[d]; let step = 1, i, k, y = 0, ok = false; for (; step <= 3; step++) { i = q.i + a * step; k = q.k + b * step; ok = nav.free(X(i), q.y + .8, Z(k), body.r, body); y = nav.F; if (ok || d > 3 || nav.floor(X(i), Z(k), q.y + 9) > q.y - .6 || wall(C, X(i), q.y, Z(k))) break; } // over a gap you jump, never through something that stands there
      if (!ok || y < q.y - 4) continue; if (C.big && d > 3 && [.5, .25, .75].some(u => !(nav.floor(X(i - a * u), Z(k - b * u), max(q.y, y) + .5) > min(q.y, y) - 1.5))) continue; /* not slantwise over the corner of a gap */ const s = hypot(a, b) * step * CELL, g = q.g + s * (roads.has(`${i},${k}`) ? .75 : 1) + (step > 1 ? 5 : 0) + (y > q.y + .5 ? 3 : 0) + (y < q.y - 1 ? 4 : 0) + (beds.length && bed(X(i), y, Z(k)) ? s * 5 : 0), key = id(i, k, y), was = seen.get(key); if (was && was.g <= g + .01) continue; if (C.big && step === 1 && rail(X(q.i), q.y, Z(q.k), X(i), y, Z(k))) continue; if (was) was.shut = true;
      const h = left(X(i), y, Z(k)), o = { i, k, y, g, h, f: g + h * .75, up: q }; seen.set(key, o); push(o); }
  } return !heap.length || n > most; };
  for (;;) { const was = gates.map(s => s.gone); for (const s of gates) s.gone = true; let end; try { end = work(); } finally { gates.forEach((s, i) => { s.gone = was[i]; }); } if (end) break; yield; }
  const l = []; for (let q = best; q; q = q.up) l.unshift([X(q.i), q.y, Z(q.k)]); return { path: l, there: best.h < (C.big && !(nav.floor(to.x, to.z, to.y + 1.2) > to.y - 4) ? 14 : 5) /* the ship lies beside the land: as far as the quay */, cells: n };
}

export function createRoad(C) {
  const far_ = createFar(C); let whole = null, job = null, path = null, there = false, goal = null, again = 0, at = 0, been = -1;
  const nav = createNav(C), open = (a, b) => { const d = hypot(b[0] - a.x, b[2] - a.z), n = max(1, round(d / .3)), wide = C.big ? -1 : 0 /* a great land has ledges: as wide as you are, not one thin line */, sx = (b[2] - a.z) / (d || 1) * .3, sz = (a.x - b[0]) / (d || 1) * .3; for (let i = 1; i < n; i++) { const u = i / n, y = a.y + (b[1] - a.y) * u, x = a.x + (b[0] - a.x) * u, z = a.z + (b[2] - a.z) * u; for (let q = wide; q <= -wide; q++) if (!(nav.floor(x + sx * q, z + sz * q, y + 1.2) > y - .4)) return false; if (C.big && !nav.free(x, y + .8, z, FULL.r, FULL)) return false; } return true; }; // the light never cuts a corner over a hole or beside a boardwalk: straight on from you there is ground, as high as the road (lower than a step and you would have to jump up again)
  const clock = () => globalThis.performance.now();
  function ask(from, to, now) { job = seek(C, { x: from.x, y: from.y, z: from.z }, to, undefined, MOST); goal = { x: to.x, y: to.y, z: to.z }; again = now + 6; }
  return {
    get path() { return there ? path : null; }, get busy() { return !!job; },
    work(ms = 2) { if (!job) return; const t = clock(); do { const r = job.next(); if (r.done) { job = null; path = r.value.path; there = r.value.there; at = 0; been = -1; return; } } while (clock() - t < ms); },
    next(from, to, o, now = 0) { // a great land: along its roads, a stage at a time
      const s = far_?.(from, to, !!path && !there && !job), same = !!far_ && !!whole && hypot(whole.x - to.x, whole.z - to.z) < 2; if (far_ && !same) whole = { x: to.x, z: to.z }; this.go(from, s || to, o, now, same); if (s) o.far += s.rest; return o;
    },
    go(from, to, o, now, keep) {
      o.x = to.x; o.y = to.y; o.z = to.z; o.far = hypot(to.x - from.x, to.z - from.z); o.found = false; if (!goal || hypot(goal.x - to.x, goal.z - to.z) > 2) { if (!keep || !there) { path = null; there = false; } ask(from, to, now); if (!path) return o; } /* the next stage: the old road stays till the new one is there */ if (!there || !path) { if (!job && now > again && from.ground !== false) ask(from, to, now); return o; }
      let k = 0, m = 1e9; for (let i = 0; i < path.length; i++) { const q = path[i], d = hypot(q[0] - from.x, q[2] - from.z) + abs(q[1] - from.y) * .8 + (i < at - 3 ? 2 : 0); if (d < m) { m = d; k = i; } } if (m > 5 && !job && now > again && from.ground !== false) ask(from, to, now); // you went another way: a new road from here
      if (C.big && k < been && been - k < 3) k = been; /* never back to a bend you have been at */ at = k; let far = 0, j = k; for (let i = k + 1; i < path.length; i++) { const l = hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]); far += l; if (far <= 6.5 && j === i - 1 && (i === k + 1 || open(from, path[i]))) j = i; } if (far < 2) return o; if (C.big) { if (hypot(path[k][0] - from.x, path[k][2] - from.z) < .6) been = max(been, k); if (k > been) { if (j > k + 1 || open(from, path[j])) been = k; else j = k; } } /* on a narrow ledge: first to its bend, then round it */ [o.x, o.y, o.z] = path[j]; if (C.big) for (let i = max(1, k - 1); i < path.length && i < k + 3; i++) { const [x, y, z] = path[i], b = path[i - 1]; if (b[1] - y < 1 || from.y - y < 1 || hypot(x - from.x, z - from.z) > 1.5) continue; const l = hypot(x - b[0], z - b[2]) || 1, X = x + (x - b[0]) / l * .9, Z = z + (z - b[2]) / l * .9; if (abs(nav.floor(X, Z, y + 1.2) - y) < 1.5) { o.x = X; o.y = y; o.z = Z; } break; } /* you stand on an edge, the road goes down: on over the edge, not to the spot under your feet */ o.far = far + min(m, 9); o.found = true; return o;
    },
  };
}
