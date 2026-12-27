// WOLKENTUIN, the palace of ice: the paint and the shapes that the outside (castle.js) and the inside (castle_inside.js) share.
import { mix, clamp } from './shapes.js';
import { AXIS, GATE, LEVEL } from './castle_plan.js';
const { sin, cos, PI, abs, min, max, hypot, floor } = Math; export const TAU = PI * 2, D = PI / 180, SIDES = [-1, 1];
// ---------------------------------------------------------------- paint, as you see it at noon (0..1). Deep sea blue in the foot, jade in the middle, milk and a breath of rose above
const row = (...l) => t => { t = clamp(t) * (l.length - 1); const i = min(l.length - 2, floor(t)); return l[i].map((v, k) => mix(v, l[i + 1][k], t - i)); };
const WALL = row([.24, .53, .76], [.50, .77, .90], [.74, .89, .96], [.90, .95, .99]), ROCK = row([.13, .36, .64], [.34, .63, .84], [.72, .90, .97]);
const wave = (x, y, z) => .03 * sin(x * 1.7 + y * .9) * sin(z * 1.3 + y * .4);
export const FINE = (x, y, z, ny) => { const c = WALL(y / 34 + .12 + ny * .10), w = wave(x, y, z); return [c[0] + w + .03 * clamp((y - 12) / 20), c[1] + w, c[2] + w]; }; // walls, posts, rails
export const PALE = (x, y, z, ny) => { const c = WALL(.62 + ny * .28 + y / 120), w = wave(x, y, z); return [c[0] + w, c[1] + w, c[2] + w]; };   // what is thin and catches the light: ridges, edges, petals
export const RAW = (x, y, z, ny) => { const c = ROCK(y / 34 + .1 + max(0, ny) * .55), w = wave(x, y, z) * 1.5; return [c[0] + w, c[1] + w, c[2] + w]; }; // glacier as it broke out
export const FLOOR = (x, y, z) => { const c = WALL(.55 + y / 80), w = wave(x, y, z); return [c[0] + w, c[1] + w, c[2] + w]; };
export const WARM = () => [.95, .80, .56], GOLD = () => [.90, .66, .34];

// a floor or a ceiling with a round hole r at (x, z) in a square x0..x1, z0..z1. up: it looks up
export function holed(m, cx, cz, r, [x0, z0, x1, z1], y, { n = 32, nv = 3, up = true } = {}) {
  const c = [[x1, z1], [x1, z0], [x0, z0], [x0, z1]], arc = c.map(([x, z]) => Math.atan2(x - cx, z - cz)); // corners, the angle growing
  m.grid(n, nv, (u, w) => { const e = min(3, floor(u * 4 + 1e-6)), f = u * 4 - e, a0 = arc[(e + 3) % 4], P = c[(e + 3) % 4], Q = c[e]; let a1 = arc[e]; while (a1 < a0) a1 += TAU; const a = mix(a0, a1, f), ox = mix(P[0], Q[0], f), oz = mix(P[1], Q[1], f); return [mix(cx + sin(a) * r, ox, w), y, mix(cz + cos(a) * r, oz, w)]; }, { flip: up });
}
// a wall in the plane z with the round gate in it, from the ring to the edge
export const gateWall = (m, z, x1, y1, nu, nv, flip) => { const P = PI - Math.asin(2.1 / GATE.r), y0 = LEVEL.hall; m.grid(nu, nv, (u, w) => { const f = (u * 2 - 1) * P, s = u < .25 ? [-x1, mix(y0, y1, u * 4)] : u > .75 ? [x1, mix(y1, y0, (u - .75) * 4)] : [mix(-x1, x1, (u - .25) * 2), y1]; return [mix(sin(f) * GATE.r, s[0], w), mix(GATE.y + cos(f) * GATE.r, s[1], w), z]; }, { flip }); };
// a petal of ice: from its foot outward and up; fx b = how far it opens
export function lotus(m, name, x, y, z, r, n, l, { r0 = 0, r1 = 1, turn = 0, open = false, inward = .5, time = null } = {}) {
  for (let i = 0; i < n; i++) { const a = turn + i / n * TAU, s = sin(a), c = cos(a); m.piece(name, mix(r0, r1, i / n), [x + s * r, y, z + c * r], time); m.open = open;
    m.grid(2, 3, (u, w) => { const k = (u - .5) * 2, h = l * .34 * sin(PI * min(.98, w * .8 + .12)) * k, o = r - inward * l * w * w + .22 * l * sin(w * PI) + .1 * k * k * l * (1 - w), up = y + l * (w * .95) - .08 * l * k * k; return [x + s * o + c * h, up, z + c * o - s * h]; }, { both: true }); m.open = false; }
}
// 24 small breath lanterns between the great ones
export function lanterns(m, where) { m.ink(WARM).fx(1, 0); const L = where === 'hall' ? [...SIDES.flatMap(s => [4, -.6, -5.2].map(z => [s * 6.6, 8.5, z])), ...[-4.6, 0, 4.6].map(x => [x, 8.5, -8.2]), ...SIDES.flatMap(s => [3, -6].map(z => [s * 8.6, 12.6, z]))] : [...SIDES.flatMap(s => [[s * 11.6, 13.7, 8.6], [s * 6.4, 13, 9.3], [s * 11.9, 13, -1.5], [s * 4.6, 8.7, 8.6]]), ...Array.from({ length: 3 }, (_, i) => { const a = (i * 60 - 60) * D; return [6 * sin(a), 24, AXIS.z + 6 * cos(a)]; })]; L.forEach(([x, y, z], i) => { m.piece(where === 'hall' ? 'lamps' : 'eaves', where === 'hall' ? i / L.length : 1, [x, y + .3, z]); m.lathe(x, z, 5, [[0, y - .3], [.2, y - .05], [.14, y + .18], [0, y + .3]], { flat: true }); }); }


// ---------------------------------------------------------------- the outside: roofs, towers, windows
export const ROOF = { top: PALE, edge: PALE, under: (x, y, z) => { const c = WALL(.05 + y / 140); return c; }, warm: .26 }; // the lamps below colour the underside a little
const turned = (x, z, a) => [cos(a), sin(a), x, z]; // a place on a side that looks to angle a: along (u), up (y), out (o)
export const side = (x, z, a) => { const [c, s] = turned(x, z, a); return (u, y, o) => [x + s * o + c * u, y, z + c * o - s * u]; };
// a deep window: a frame that stands out, lattice behind it, a lamp behind that. at: side(...); o: where the wall is
export function windowed(m, id, r, at, u, y, w, h, o, { deep = .22, thick = .13, glow = 1 } = {}) {
  const a = w / 2, b = h / 2, q = (x, z, d) => at(u + x, y + z, o + d); m.ink(WARM).fx(glow, .3, 'lattice').piece(id, r, at(u, y - b, o)); m.quad(q(-a, -b, .03), q(a, -b, .03), q(a, b, .03), q(-a, b, .03));
  m.ink(PALE).fx(.24, 0); const O = [[-a, -b], [a, -b], [a, b], [-a, b]], big = [[-a - thick, -b - thick], [a + thick, -b - thick], [a + thick, b + thick], [-a - thick, b + thick]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(q(...big[i], deep), q(...big[j], deep), q(...O[j], deep), q(...O[i], deep), { flat: true }); m.quad(q(...O[i], deep), q(...O[j], deep), q(...O[j], .02), q(...O[i], .02), { flat: true }); m.quad(q(...big[j], deep), q(...big[i], deep), q(...big[i], 0), q(...big[j], 0), { flat: true }); }
}
// a tower in tiers: body, windows, roof, and again, slimmer. tiers: [foot y, top y, radius, how far the roof reaches]; o.from..o.to: the share of the time of its part
export function pagoda(m, id, x, z, c, tiers, { from = 0, to = 1, turn = PI / c, ink = FINE, deep = .85, n = 2, lift = .6, windows = true, feathers = true, fl = .6, lit = 1 } = {}) {
  const N = tiers.length; tiers.forEach(([y0, y1, r, R], i) => { const t = k => mix(from, to, (i + k) / N), top = tiers[i + 1], r2 = r * .93, P = (j, y, q) => { const a = turn + j / c * TAU; return [x + sin(a) * q, y, z + cos(a) * q]; };
    m.ink(ink); for (let j = 0; j < c; j++) { m.piece(id, t(.02 + j / c * .15), P(j + .5, y0 - .3, r * .8)); m.fx(.04, deep); m.face(P(j, y0, r), P(j + 1, y0, r), P(j + 1, y1, r2), P(j, y1, r2), deep, .05); }
    if (windows) for (let j = 0; j < c; j++) { const a = turn + (j + .5) / c * TAU, f = cos(PI / c), w = 2 * r * sin(PI / c) * .50, h = min((y1 - y0) * .52, w * 2.6); windowed(m, id, t(.35), side(x, z, a), 0, mix(y0, y1, .5), w, h, r * .965 * f, { deep: .12 * min(1, r), thick: .09 * min(1.2, r), glow: lit }); }
    m.roof = ROOF; m.round(id, { x, z, c, ri: top ? top[2] * .96 : r * .30, ro: R, y0: y1 - .15, y1: y1 + (R - r) * (top ? .62 : .95) + .2, lift: lift * R / 3, n, r0: t(.4), r1: t(.9), turn, feathers, fl: fl * R / 3, thick: .1 + .03 * R }); m.roof = null; });
  return m;
}
