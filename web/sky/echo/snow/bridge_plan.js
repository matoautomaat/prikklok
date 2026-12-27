// WOLKENTUIN, the palace of ice: the long bridge over the sea, from the snow of the shore to the feathers before her stair. Its line, how wide and how high it is,
// what you stand on, and where you come back when you fell. World metres. The picture follows these numbers (bridge.js). It is there as long as the palace is.
import { H, SHORE } from './places.js';
import { LEVEL } from '../../places/skerry_bay.js';
const { sin, cos, PI, abs, min, max, hypot, sqrt } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const Z0 = SHORE.z + 20.9, Z1 = H.z + 20.3, L = Z0 - Z1, W = 2.9, TOP = 8.8, BOW = 18, RAIL = .95; // from the snow in the south to the palace in the north; half its width, its highest point, how far it swings out to the west
export const STOPS = [{ t: .23, r: 5, kind: 'look' }, { t: .55, r: 6, kind: 'pavilion' }, { t: .83, r: 5, kind: 'look' }].map(s => ({ ...s, z: Z0 - s.t * L })); // round places to stand still
export const at = z => (Z0 - z) / L; // 0 at the shore, 1 at the palace
export const midOf = z => SHORE.x + (H.x - SHORE.x) * clamp(at(z)) - BOW * sin(PI * clamp(at(z)));
export const highOf = z => { const t = at(z); return .16 + TOP * soft(.02, .52, t) * (1 - soft(.6, .945, t)); };
export const wideOf = z => { let w = W * hypot(1, (midOf(z - .5) - midOf(z + .5))); /* measured along x: where it runs askew that is more */ for (const s of STOPS) { const d = abs(z - s.z); if (d < s.r) w = max(w, sqrt(s.r * s.r - d * d)); } return w; };
const edge = (z, s, more = 0) => midOf(z) + s * (wideOf(z) + more), off = (x, z, s, more) => { const e = edge(z, s, more), k = (edge(z + .1, s, more) - edge(z - .1, s, more)) / .2; return (x - e) * s / hypot(1, k); }; // metres outside its side s
const deck = (x, z) => max(off(x, z, 1), off(x, z, -1), Z1 - z, z - Z0);
export const onBridge = (x, z, room = 0) => z > Z1 - room && z < Z0 + room && abs(x - midOf(z)) < wideOf(z) + room;
// where the slide comes out: a wide floe beside the palace, and a low way over the ice from there back to the end of the bridge. Local metres of the palace
export const FLOE = { x: 36.3, z: 4.1, r: 9.6, y: .05 }, BACK = { w: 1.7, y: .12, pts: [[33, 8], [28, 17], [19.5, 23], [9.5, 25.2], [0, 24.6]] };
const near = (x, z) => { let d = 1e9; for (let i = 1; i < BACK.pts.length; i++) { const [a, b] = BACK.pts[i - 1], [c, e] = BACK.pts[i], X = c - a, Z = e - b, k = clamp(((x - a) * X + (z - b) * Z) / (X * X + Z * Z)); d = min(d, hypot(x - a - X * k, z - b - Z * k)); } return d; };
export const GATE = H.z + 28; // the way back comes in here, on the east side: no railing from here on
export function solids() {
  const X0 = min(SHORE.x, H.x) - BOW - 8, X1 = max(SHORE.x, H.x) + 7, land = (z0, z1, o) => ({ kind: 'land', x: (X0 + X1) / 2, z: (z0 + z1) / 2, hx: (X1 - X0) / 2, hz: (z1 - z0) / 2, x0: X0, x1: X1, z0, z1, ...o }), high = (x, z) => highOf(z), out = [];
  out.push(land(Z1, Z0, { name: 'long bridge', y: TOP + .2, h: .8, sd: deck, top: high }));
  for (const s of [1, -1]) { const a = s > 0 ? GATE : Z1 + .3, b = Z0 - 1.2; out.push(land(a, b, { name: 'high', y: TOP + RAIL, h: RAIL + .4, sd: (x, z) => max(abs(off(x, z, s, .14)) - .13, a - z, z - b), top: (x, z) => highOf(z) + RAIL })); } // 'high': nobody pulls himself up on it (sim.js)
  { const s = STOPS[1], x = midOf(s.z), y = highOf(s.z); for (let i = 0; i < 6; i++) { const a = (i + .5) * PI / 3; out.push({ kind: 'cyl', name: 'pavilion', x: x + 5.1 * sin(a), z: s.z + 5.1 * cos(a), y: y + 3.6, r: .2, h: 4 }); } }
  out.push({ kind: 'cyl', name: 'floe', x: H.x + FLOE.x, z: H.z + FLOE.z, y: FLOE.y, r: FLOE.r, h: 1.6 });
  { const P = BACK.pts, x0 = H.x + min(...P.map(p => p[0])) - 2, x1 = H.x + max(...P.map(p => p[0])) + 2, z0 = H.z + min(...P.map(p => p[1])) - 2, z1 = H.z + max(...P.map(p => p[1])) + 2; out.push({ kind: 'land', name: 'way back', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, x0, x1, z0, z1, y: BACK.y, h: 1.2, sd: (x, z) => near(x - H.x, z - H.z) - BACK.w, top: () => BACK.y }); }
  return out;
}
// you fell in the water: where you stand again. The bridge itself at the height of your fall, or the floe, or before her stair
export function backTo(x, z) {
  const lx = x - H.x, lz = z - H.z; if (lx > 14 && lz < 20) return { x: H.x + FLOE.x, y: FLOE.y, z: H.z + FLOE.z, yaw: 0 };
  const q = clamp(z, Z1 + 1.5, Z0 - 2); return { x: midOf(q), y: highOf(q), z: q, yaw: PI };
}
export const nearIt = (x, z) => z < Z0 + 1 && z > H.z - 60 && abs(x - midOf(clamp(z, Z1, Z0))) < 60; // the water you can fall into from the bridge or from the palace
export const SEA = LEVEL;
