// WOLKENTUIN: the things to discover, set down in a land with one line. What they are and how they feel: docs/echo-isles/DISCOVER.md.
//   import { lay } from './discover.js';
//   lay(K, C, 'cave', { id: 'sk_cave', x: -30, z: 12, yaw: 1.2, size: 1, hue: 'basalt', level: 26 });
// After `C.ground = at`, before `K.seal(...)`. Yaw 0: the front looks to +z. Then: node tests/sky/lands.test.mjs --write; node tests/echo/copy.mjs.
// Here is only what stands in your way (also for the service, that walks a fight again). The picture and the life: echo/discover.js, the
// models: art/sky/discover.py; the measures below are those of the models. The gifts: echo/rules/treasures.js.
import { Math } from '../combat/rt_exact.js';

const { sin, cos, tan, PI, min } = Math, TAU = PI * 2;
export const HUES = { basalt: [.62, .62, .74], moss: [1, 1, 1], sand: [1.12, 1, .84] }; // the colour of its stone
export const ROOM = { bench: 3, nest: 3, flock: 6, cave: 11, wreck: 9, harp: 5, ruin: 8, spring: 5, gate: 5.5, tree: 7, den: 10.5, shrine: 10 }; // metres round it that must be free and about level (the nest has a track of 14 m in front besides)
export const TREE = { steps: 8, y0: .85, rise: .80, turn: .62, a0: .98 }; // the stair of the hollow tree
export const WRECK = { yard: i => ({ r: 1.78, a: i * PI / 2 + .6, y: 2.95 + i * 1.30 }), deck: z => .45 + (5.2 - z) / 10.4 * 1.9 };
export const DEN = { front: 0, back: 2.15, niche: 4.10, boat: [1.2, -.9, .4] }; // where its two doors and its curtain are
export const SHRINE = { rings: [[5.9, 4.8, 2.8], [4.8, 3.7, 1.9], [3.7, 2.6, 1.0]], floor: .1, bells: [[PI, 5.35, 2.8], [.95, 3.15, 1.0], [4.55, 2.0, .1]], water: [2.35, 1.45, .55, -.3] }; // rings: out, in, top
const steps = [[0, 3.5], [1.6, 3], [3.6, 2.6], [6, 2.15], [8.5, 1.8]];
const thick = y => { for (let i = 1; i < steps.length; i++) if (y <= steps[i][0]) { const [a, r] = steps[i - 1], [b, q] = steps[i]; return r + (q - r) * (y - a) / (b - a); } return 1.8; };
export const stair = i => ({ a: TREE.a0 + i * TREE.turn, y: TREE.y0 + i * TREE.rise, r: thick(TREE.y0 + i * TREE.rise) + .72 });

// L: { cyl, box, ramp } in the measures of the model: x to the right, z to the front, y the top
const BUILD = {
  bench(L) { L.box(0, .485, 0, .97, .31, .5); L.cyl(1.4, 2.4, -.15, .13, 2.9); L.cyl(-1.42, .44, .05, .24, .8); },
  nest(L) { L.cyl(0, .22, 0, 1.18, .6); for (let i = 0; i < 7; i++) { const a = PI * .46 + i / 6 * PI * 1.08; L.cyl(sin(a) * 1.74, .72, cos(a) * 1.74, .40, 1.2); } },
  flock() {},
  cave(L) {
    for (let i = 0; i < 13; i++) { const a = .74 + i / 12 * (TAU - 1.48); L.cyl(sin(a) * 6.95, 4.2, cos(a) * 6.95, 1.6, 5.2); }
    for (const s of [-1, 1]) L.cyl(s * 3.15, 3.6, 6.3, .95, 4.4, { lens: true });
    for (let i = 0; i < 9; i++) { const a = .2 + i / 9 * TAU; L.cyl(sin(a) * 4.7, 5.85, cos(a) * 4.7, 1.85, 1); }
    for (let i = 0; i < 6; i++) { const a = .5 + i / 6 * TAU; L.cyl(sin(a) * 2.6, 6.45, cos(a) * 2.6, 1.3, .8); }
    for (const a of [2.05, PI, 4.23]) L.cyl(sin(a) * 4.2, 1.2, cos(a) * 4.2, .72, 1.6);
  },
  wreck(L) {
    const d = WRECK.deck; L.ramp(0, -1.7, 1.9, 3.5, d(1.8), d(-5.2), 1.6); L.ramp(0, 3.5, 1.45, 1.7, d(5.2), d(1.8), 1.2); L.box(0, .95, 6.0, .75, .8, 1.6);
    for (const s of [-1, 1]) { L.ramp(s * 2.0, -2.2, .13, 4, d(1.8) + .46, d(-6.2) + .46, 2); L.ramp(s * 1.6, 3.5, .15, 1.7, d(5.2) + .5, d(1.8) + .46, 1.4); }
    L.box(0, 3.52, -5.15, 1.75, 1.15, 1.6); L.box(1.35, 2.97, -3.75, .36, .25, .9); L.box(-1.05, 3.95, -5.5, .31, .21, .5);
    L.box(0, 7.7, -1.55, 1.9, .35, 3.1, { lens: true }).gone = true; /* the sail: only for the lens, or it would hang between you and the wheel */ L.cyl(0, 9.7, -1, .22, 9.5); for (let i = 0; i < 4; i++) { const q = WRECK.yard(i); L.box(sin(q.a) * q.r, q.y, cos(q.a) * q.r - 1, .475, .475, .12); } L.cyl(0, 8.15, -1, 1.12, .3); L.box(0, 8.47, -1.45, .26, .17, .3);
    for (const [x, y, z, r] of [[2.6, .7, -1.5, .9], [2.3, .8, -4.6, 1.1], [-2, .8, -4.2, 1.0], [.9, .8, -7.0, 1.0], [1.8, .6, 6.6, .6]]) L.cyl(x, y, z, r, 1.6);
  },
  harp(L) { for (const s of [-1, 1]) { L.cyl(s * 2.6, 3, 0, .5, 3.6); L.cyl(s * 2.6, .30, .5, .42, .8); } },
  ruin(L) {
    for (const [a, b, y, h] of [[-5, -1.12, 1.74, 2.4], [-4.28, -1.12, 2.52, .8], [-3.48, -1.12, 3.3, .8], [1.12, 5, 1.74, 2.4], [1.12, 3.87, 2.52, .8], [1.12, 2.62, 3.3, .8]]) L.box((a + b) / 2, y, -3.2, (b - a) / 2, .45, h);
    L.box(0, 4.13, -3.2, 1.8, .52, .82); for (const s of [-1, 1]) L.box(s * 1.75, 3, -5, .3, 1.45, 3.6); L.box(0, 2.45, -6.45, 2.05, .3, 3); L.cyl(0, .8, -5.35, .42, 1.2);
    for (const x of [-2.7, 0, 2.7]) { L.cyl(x, .12, .6, .9, .6); L.cyl(x, 1.9, .6, .6, 1.9); }
    for (const [x, z, r, y] of [[-4.6, -1.6, .65, .6], [4.9, -1.5, .75, .7], [4, 2.6, .42, .4], [-4.2, 2.9, .36, .35], [3.6, 1.2, .42, .55], [4.6, .7, .42, .55]]) L.cyl(x, y, z, r, 1);
    return { door: L.box(0, 3.31, -3.2, 1.12, .22, 3.7, { lens: true }) };
  },
  spring(L) {
    for (let i = 0; i < 11; i++) { const a = .62 + i / 10 * (TAU - 1.24), b = -cos(a) > 0 ? cos(a) * cos(a) : 0; L.cyl(sin(a) * 2.95, .5 + .5 * b, cos(a) * 2.95, .5, 1); }
    L.cyl(0, .2, 2.75, .5, .6); L.cyl(.2, 1.5, -3.4, .95, 2); L.cyl(1.6, 1, -3.3, .7, 1.6); L.cyl(2.95, 1.34, 1.35, .28, 1.8); L.box(-2.75, .335, 1.55, .47, .23, .5);
  },
  gate(L) {
    for (const s of [-1, 1]) { L.box(s * 1.45, 4.08, 0, .32, .52, 4.6); for (const [a, b, y, h] of [[1.5, 4.2, 1.74, 2.4], [1.5, 3.7, 2.46, .74]]) L.box(s * (a + b) / 2, y, 0, (b - a) / 2, .42, h); L.cyl(s * 4.3, .85, .1, .6, 1.4); }
    L.box(0, 4.95, 0, 2.7, .7, 1.1); return { door: L.box(0, 3.5, 0, 1.13, .1, 3.9, { lens: true }) };
  },
  tree(L) {
    for (let i = 0; i < 14; i++) { const a = .76 + i / 13 * (TAU - 1.52); L.cyl(sin(a) * 2.88, 3.3, cos(a) * 2.88, .62, 4, { lens: true }); }
    L.cyl(0, 5.4, 0, 2.5, 2.2); L.cyl(0, 8, 0, 2.0, 2.6); L.cyl(0, 11, 0, 1.6, 3); L.cyl(0, .5, 0, .5, .6);
    for (let i = 0; i < TREE.steps; i++) { const q = stair(i); L.cyl(sin(q.a) * q.r, q.y, cos(q.a) * q.r, .9, .3); }
    const a = TREE.a0 + TREE.steps * TREE.turn + .12, y = TREE.y0 + TREE.steps * TREE.rise, B = L.at(sin(a) * 3.05, cos(a) * 3.05, a);
    B.box(0, y, -.08, 1.65, 1.45, .2); B.box(0, y + .3, .95, .65, .21, .3); B.box(0, y + .92, 1.42, 1.65, .06, .92); B.box(1.68, y + .92, .33, .06, 1.05, .92);
  },
  den(L) {
    const S = DEN.niche, nx = sin(S) * 6.75, nz = cos(S) * 6.75;
    for (const a of [.62, .96, 1.30, 1.65, 2.65, 2.97, 3.28, 3.60, 4.60, 4.96, 5.32, 5.66]) L.cyl(sin(a) * 6.65, 3.5, cos(a) * 6.65, 1.3, 4.5, { lens: true });
    for (let i = 0; i < 9; i++) { const a = .2 + i / 9 * TAU; L.cyl(sin(a) * 4.9, 5.0, cos(a) * 4.9, 1.8, 1); } for (let i = 0; i < 6; i++) { const a = .5 + i / 6 * TAU; L.cyl(sin(a) * 2.7, 5.9, cos(a) * 2.7, 1.5, .9); } L.cyl(0, 6.2, 0, 1.6, .9);
    for (const u of [0, .8, -.8, 1.5, -1.5]) L.cyl(nx + sin(S + u) * 2.7, 3.4, nz + cos(S + u) * 2.7, .85, 4.4, { lens: true }); L.cyl(nx, 4.0, nz, 2.2, .7); L.at(sin(S) * 7.75, cos(S) * 7.75, S).box(0, 1.2, 0, .65, .2, 1.6);
    for (const [x, top, z, w, v] of [[.55, .86, -4.25, .43, .1], [-.42, .85, -4.45, .42, -.2], [.1, 1.64, -4.35, .39, .35], [3.75, .76, .95, .38, .5]]) L.at(x, z, v).box(0, top, 0, w, w, w * 2); for (const [x, z, k] of [[1.75, -4.25, 1], [3.95, 2, .9], [-4.15, 1.4, 1.05], [-3.5, 2.55, .85]]) L.cyl(x, k, z, .43 * k, k + .3);
    const [x, z, v] = DEN.boat, door = L.at(x, z, v).box(0, .78, 0, 1.25, .48, 1); door.gone = true; return { door }; // the boat hangs in the air at first
  },
  shrine(L) {
    for (const [i, [o, n, top]] of SHRINE.rings.entries()) { const m = [14, 12, 12][i], r = (o + n) / 2; for (let j = 0; j < m; j++) { const a = (j + .5) / m * TAU; L.at(sin(a) * r, cos(a) * r, a).box(0, top, 0, tan(PI / m) * o + .02, (o - n) / 2, top + .8); } }
    L.cyl(0, SHRINE.floor, 0, 2.8, .8); L.ramp(0, 7.9, 1.62, 1.98, 0, 2.8, 1); for (const s of [-1, 1]) { L.cyl(s * 2, 4.6, 5.75, .25, 1.9); L.ramp(s * 1.98, 7.9, .17, 1.98, .3, 3.1, 1.2); }
    for (const [a, h] of [[1.25, 1.5], [2.2, .7], [4.1, 1.7], [5.05, .5]]) L.cyl(sin(a) * 5.4, 2.8 + h, cos(a) * 5.4, .3, h + .2); for (const [a, r, y] of SHRINE.bells) L.at(sin(a) * r, cos(a) * r, a).box(0, y + 1.68, 0, .6, .1, 1.7); L.cyl(0, .62, 0, 1.3, .7);
    return { door: L.cyl(0, 1.9, 0, 3.75, .85), below: L.cyl(0, 1.0, 0, 2.65, .85) }; // under the water, as long as it stands: you wade, you never drown
  },
};
export const KINDS = Object.keys(BUILD);

export function lay(K, C, kind, { id, x, z, y = C.ground(x, z), yaw = 0, size = 1, hue = 'moss', level = 1, ...more }) {
  if (!BUILD[kind]) throw new Error('nothing to discover is called ' + kind);
  if (!id || C.discover?.some(q => q.id === id)) throw new Error('needs an id of its own: ' + kind + ' ' + id);
  const from = (X, Z, w) => { const c = cos(w), s = sin(w), O = { look: 'none', name: 'discover' }, p = (a, b) => [X + (a * c + b * s) * size, Z + (b * c - a * s) * size]; return {
    cyl(a, top, b, r, h, o) { const [q, u] = p(a, b); return K.cyl(q, y + top * size, u, r * size, { ...O, h: h * size, ...o }); },
    box(a, top, b, hx, hz, h, o) { const [q, u] = p(a, b); return K.box(q, y + top * size, u, hx * size, hz * size, { ...O, h: h * size, yaw: w, turns: true, ...o }); },
    ramp(a, b, hx, hz, y0, y1, h, o) { const [q, u] = p(a, b); return K.ramp(q, u, hx * size, hz * size, y + y0 * size, y + y1 * size, { ...O, h: h * size, yaw: w, turns: true, ...o }); },
    at(a, b, v) { const [q, u] = p(a, b); return from(q, u, w + v); },
  }; };
  const r = min(ROOM[kind], 9) * size, q = { id, kind, x, y, z, yaw, size, hue: HUES[hue] ?? hue, level, ...more, ...BUILD[kind](from(x, z, yaw)) };
  q.bare = kind === 'flock' ? [] : [{ x, z, r: (kind === 'cave' ? 7.4 : kind === 'den' ? 7.2 : kind === 'shrine' ? 6.4 : kind === 'wreck' ? 3.4 : kind === 'ruin' ? 5 : kind === 'tree' ? 4 : kind === 'spring' ? 3.2 : r * .55) * size }]; // no tall grass through its floor (nature.js)
  (C.discover ||= []).push(q); return q;
}
