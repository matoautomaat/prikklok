// ECHO ISLES: the wonders. Each one a surprise, none a duty.
//   giant    swims round the world once every day of the isles; you land on its back, walk there and ride along
//   sleeper  a hill that breathes; play its three notes on the bells and one eye opens
//   upfall   the water that flows up (nature.js draws it, a lift in C carries you); here only its thanks
//   star     falls at night, glows ten minutes
//   trail    paws of light that run ahead of you
//   choir    five stones: sing their tune after them and a gate of light opens
//   under    the forest that hangs upside down beneath the crags
// createWonders({ W, C, w, look, fx, audio, me, store }) -> { update(dt, t), near, ground(x, z, y), dispose() }
// The shapes come from assets/wonders.pack (art/sky/wonders.py). What you stand on is made of solids, like everything else.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { DAY, starAt, tuneOf, skyAt } from './rules/clock.js';
import { floorAt } from '../sim.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const BIG = 28;    // how long the giant is, m
const ROUND = 240;        // points of its way
const TONES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]; // the five notes, one scale

// ------------------------------------------------------------ the giant: where it is
// Its way is a closed line through w.pts, always just as fast. Where it would touch an isle it swims round it, and
// over the hidden isle it goes high enough: from its back you can let yourself drop there.
export function giantWay(C) {
  const w = (C.wonders || []).find(q => q.kind === 'giant'); if (!w) return null; if (w.way) return w.way;
  const P = w.pts, n = P.length, L = [[], [], []], q = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const lands = C.solids.filter(s => s.kind === 'land' && s.y > -30), GAP = 12;
  for (let i = 0; i < ROUND; i++) { const u = i / ROUND * n, k = Math.floor(u), t = u - k; for (let c = 0; c < 3; c++) L[c].push(q(P[(k + n - 1) % n][c], P[k][c], P[(k + 1) % n][c], P[(k + 2) % n][c], t)); }
  const [X, Y, Z] = L, soft = (A, m) => { for (; m > 0; m--) { let a = A[ROUND - 1], f = A[0]; for (let i = 0; i < ROUND; i++) { const b = A[i], c = i + 1 < ROUND ? A[i + 1] : f; A[i] = (a + 2 * b + c) / 4; a = b; } } };
  for (let round = 0; round < 14; round++) {
    for (let i = 0; i < ROUND; i++) for (const s of lands) {
      if (Math.hypot(X[i] - s.x, Z[i] - s.z) > 70) continue; const d = s.sd(X[i], Z[i]); if (d > 34) continue;
      if (s.area === 'moon') { Y[i] = Math.max(Y[i], s.y + 18.5 - Math.max(0, d - 12) * 0.36); continue; }
      if (d > GAP || Math.abs(Y[i] - s.y) > 17) continue; let a = s.sd(X[i] + 0.4, Z[i]) - s.sd(X[i] - 0.4, Z[i]), b = s.sd(X[i], Z[i] + 0.4) - s.sd(X[i], Z[i] - 0.4); const l = Math.hypot(a, b) || 1; a /= l; b /= l; X[i] += a * (GAP - d); Z[i] += b * (GAP - d);
    }
    soft(X, 2); soft(Z, 2); soft(Y, 2);
  }
  const far = [0]; for (let i = 0; i < ROUND; i++) { const j = (i + 1) % ROUND; far.push(far[i] + Math.hypot(X[j] - X[i], Y[j] - Y[i], Z[j] - Z[i])); } // the same steps everywhere
  const all = far[ROUND], E = [[], [], []]; for (let i = 0, k = 0; i < ROUND; i++) { const d = i / ROUND * all; while (far[k + 1] < d) k++; const t = (d - far[k]) / (far[k + 1] - far[k] || 1), j = (k + 1) % ROUND; L.forEach((A, c) => E[c].push(A[k] + (A[j] - A[k]) * t)); }
  const [x, y, z] = E, dq = (a, b, c, d, t) => 0.5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t * t), period = w.period || 1440;
  return (w.way = { length: all, period, at(t, o) {
    const u = (((t / period) % 1) + 1) % 1 * ROUND, i = Math.floor(u) % ROUND, f = u - Math.floor(u), a = (i + ROUND - 1) % ROUND, c = (i + 1) % ROUND, d = (i + 2) % ROUND;
    o.x = q(x[a], x[i], x[c], x[d], f); o.y = q(y[a], y[i], y[c], y[d], f) + Math.sin(t * 0.21) * 0.45; o.z = q(z[a], z[i], z[c], z[d], f); o.yaw = Math.atan2(dq(x[a], x[i], x[c], x[d], f), dq(z[a], z[i], z[c], z[d], f)); return o; } });
}

// ------------------------------------------------------------ the giant: what you stand on
// back: { size: [nx, nz], from_, to, top } the height of its back on a grid (in the pack). Adds an isle that moves (kind 'land') and its head
// to the course: C.movers knows them, and C.near answers with them wherever the giant is.
const EDGE = { x: 0.262, z: 0.318, mid: -0.035 }; // the oval of its shell
export function solids(C, back) {
  const way = giantWay(C); if (!way || !back) return null; if (C.giant) return C.giant;
  const [nx, nz] = back.size, T = Float32Array.from(back.top, v => v / 2000 * BIG), ax = (nx - 1) / (back.to[0] - back.from_[0]) / BIG, az = (nz - 1) / (back.to[1] - back.from_[1]) / BIG, o = { x: 0, y: 0, z: 0, yaw: 0 }, blank = {}; for (const k in C.solids[0]) blank[k] = undefined;
  const make = (id, q) => { const s = Object.assign({ ...blank }, { id: 90000 + id, look: 'grass', surf: 'normal', yaw: 0, cyaw: 0, pyaw: 0, x: 0, y: 0, z: 0, cx: 0, cy: 0, cz: 0, px: 0, py: 0, pz: 0, gone: false, show: 1, ragged: 0, zone: 0, giant: true, c: 1, n: 0 }, q); return s; };
  const high = (lx, lz) => { const u = clamp((lx / BIG - back.from_[0]) * BIG * ax, 0, nx - 1.001), v = clamp((lz / BIG - back.from_[1]) * BIG * az, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * nx + i; return (T[k] * (1 - f) + T[k + 1] * f) * (1 - g) + (T[k + nx] * (1 - f) + T[k + nx + 1] * f) * g; };
  const body = make(0, { kind: 'land', h: 7, hx: BIG * 0.36, hz: BIG * 0.36,
    sd(x, z) { const dx = x - body.cx, dz = z - body.cz, lx = (dx * body.c - dz * body.n) / (EDGE.x * BIG), lz = ((dx * body.n + dz * body.c) / BIG - EDGE.mid) / EDGE.z; return (Math.hypot(lx, lz) - 1) * EDGE.x * BIG; },
    top(x, z) { const dx = x - body.cx, dz = z - body.cz; return body.cy + high(dx * body.c - dz * body.n, dx * body.n + dz * body.c); },
    move(t, r) { way.at(t, o); r.x = o.x; r.y = o.y; r.z = o.z; body.cyaw = o.yaw; body.c = Math.cos(o.yaw); body.n = Math.sin(o.yaw); body.x0 = o.x - 11; body.x1 = o.x + 11; body.z0 = o.z - 11; body.z1 = o.z + 11; body.y = o.y; } });
  const bit = (id, lz, y, r) => { const s = make(id, { kind: 'cyl', r, h: 4, look: 'rock_a', move(t, q) { way.at(t, o); q.x = o.x + Math.sin(o.yaw) * lz * BIG; q.z = o.z + Math.cos(o.yaw) * lz * BIG; q.y = o.y + y * BIG; s.cyaw = o.yaw; } }); return s; };
  const list = [body, bit(1, 0.345, -0.072, 1.9), bit(2, 0.42, -0.062, 2.3)]; for (const s of list) for (let k = 0; k < 2; k++) { const r = { x: 0, y: 0, z: 0 }; s.move(0, r); s.px = s.cx = r.x; s.py = s.cy = r.y; s.pz = s.cz = r.z; s.pyaw = s.cyaw; }
  // The grid of the course is made for what stays where it is. So the way in is wrapped: near the giant its solids come with the answer.
  // Somebody else may wrap C.near too (nav.js does): keep() looks now and then whether we are still in the chain.
  let asked = false; const wrap = under => { const both = new Map(); return (x, z) => { asked = true; const l = under(x, z), dx = x - body.cx, dz = z - body.cz; if (dx > 16 || dx < -16 || dz > 16 || dz < -16) return l; let m = both.get(l); if (!m || m.length !== l.length + list.length) both.set(l, m = [...l, ...list]); return m; }; };
  const keep = () => { asked = false; C.near(5000, 5000); if (!asked) C.near = wrap(C.near); };
  keep(); C.movers.push(...list); return (C.giant = { body, list, way, keep, on: s => !!s && s.giant === true });
}
// a thing that never moves, in the lists of the grid that are there already
function stay(C, x, y, z, r, h) {
  const s = {}; for (const k in C.solids[0]) s[k] = undefined; Object.assign(s, { id: 91000 + C.solids.length, kind: 'cyl', look: 'none', surf: 'normal', x, y, z, r, h, yaw: 0, cx: x, cy: y, cz: z, px: x, py: y, pz: z, cyaw: 0, pyaw: 0, gone: false, ragged: 0 }); const none = C.near(5000, 5000);
  for (let i = Math.floor((x - r - 2) / 6); i <= Math.floor((x + r + 2) / 6); i++) for (let j = Math.floor((z - r - 2) / 6); j <= Math.floor((z + r + 2) / 6); j++) { const l = C.near(i * 6 + 3, j * 6 + 3); if (l !== none && !l.includes(s)) l.push(s); } return s;
}

// ------------------------------------------------------------ a tune that is sung to you and that you walk after it
// pads: [{ x, y, z }] in the order of the notes 0..4. ring(i, k): it sounds and lights up. done(tune). Step on them: no button, no hurry, a wrong one only begins again.
export function createTune({ pads, touch, tune, ring, done, wrong }) {
  let mode = 'rest', t = 0, i = 0, on = -1, air = false, miss = 0, T = null; const got = [];
  return {
    get mode() { return mode; }, get next() { return mode === 'ear' && miss > 1 && T ? T[got.length] : -1; }, get got() { return got.length; },
    sing() { T = tune(); mode = 'sing'; t = 0.35; i = 0; got.length = 0; }, rest() { mode = 'rest'; got.length = 0; },
    update(dt, me) {
      let at = -1; for (let k = 0; k < pads.length; k++) { const p = pads[k]; if (Math.hypot(me.x - p.x, me.z - p.z) < touch && Math.abs(me.y - p.y) < 2.2) { at = k; break; } }
      if (mode === 'sing') { if ((t -= dt) < 0) { if (i < T.length) { ring(T[i++], 1); t = 0.62; } else mode = 'ear'; } on = at; air = !me.ground; return; }
      const down = air && me.ground; air = !me.ground; if (mode === 'ear' && at >= 0 && (at !== on || down)) {
        ring(at, 1); if (at === T[got.length]) { got.push(at); if (got.length === T.length) { mode = 'rest'; miss = 0; done(got.slice()); } } else { miss++; got.length = 0; wrong?.(at); mode = 'sing'; i = 0; t = 1.3; }
      } on = at;
    },
  };
}
