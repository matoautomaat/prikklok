// WOLKENTUIN: the wood of a harbour (quay, gangway, the great ship, gate and signs) as things you stand on and bump into. No picture here: echo/ship.js and echo/harbour.js.
// The service plays a fight again on a ground of its own (combat/profile_replay.js), and the first animals live beside the quay. So both put the same wood down: moor(C).
//   moor(C)     once, after the picture of the land is made (nature.js would take the deck for an island)
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and at the service
import { HARBOUR, OFF, RISE } from './harbour.js';

const { sin, cos, min, max, abs, PI, sqrt, atan2 } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export const BOW = 10.6, STERN = 9.6, WIDE = 3, UP2 = 0.7, GATE = [3, 4.8], QUAY = [-2.2, 5, -1.5, 1.5], RUN = 2.35; // UP2: how high the aft deck; GATE: the opening in the rail, starboard
export const SEAT = [1.45, UP2, 6.3], CAPTAIN = [0, UP2, 7.0], WHEEL = [0, UP2 + 1.05, 6.55], MASTS = [[-5.7, 0.26, 10.6], [-0.6, 0.31, 14.6], [8.95, 0.2, 7.3]];
const pow = (a, n) => Math.round(a ** n * 1e6) / 1e6; // a power is not the same everywhere in its last digit, to a thousandth of a millimetre it is
export const width = z => (z < 0 ? WIDE * sqrt(max(0, 1 - pow(-z / BOW, 2.4))) : WIDE - 0.8 * (z / STERN) * (z / STERN));
export const floorOf = z => (z < 5 ? 0 : z < 5.5 ? UP2 / 2 : UP2);
const rim = z => 0.65 + 1.75 * pow(clamp(-z / BOW), 3.4) + (UP2 + 0.02) * clamp((z - 5) / 0.9);
// how far (x, z) is outside the hull, seen from above; below 0: on board. Good near the edge, that is where it is used
export const outline = (x, z) => { const a = abs(x), u = clamp(z, -BOW + 0.4, STERN), w = width(u), s = (width(u + 0.05) - width(u - 0.05)) / 0.1, side = (a - w) / sqrt(1 + min(9, s * s)); return max(z > STERN - 0.6 ? max(side, z - STERN) : side, -BOW - z + 0.25); };
const spin = (yaw, x, z) => [x * cos(yaw) + z * sin(yaw), z * cos(yaw) - x * sin(yaw)]; // from the own frame of something to the world
export const berth = H => { const [x, z] = spin(H.yaw, OFF[0], OFF[1]); return { x: H.x + x, y: H.y + RISE, z: H.z + z, yaw: H.yaw + PI / 2 }; };
export const onShip = (B, x, z) => spin(-B.yaw, x - B.x, z - B.z); // a place in the world as the ship sees it

export function DECK(H) {
  const B = berth(H), out = [], q = o => { out.push({ look: 'none', ...o }); return o; }, quarter = abs(sin(H.yaw)) > 0.5; // (a harbour lies square to the world, so boxes fit)
  const box = (F, y0, x, z, hx, hz, top, h, o) => { const [a, b] = spin(F.yaw, x, z), t = abs(sin(F.yaw)) > 0.5; return q({ kind: 'box', x: F.x + a, y: y0 + top, z: F.z + b, hx: t ? hz : hx, hz: t ? hx : hz, h, ...o }); };
  const quay = (x, z, hx, hz, top, h, o) => box(H, H.y, x, z, hx, hz, top, h, o), ship = (x, z, hx, hz, top, h, o) => box(B, B.y, x, z, hx, hz, top, h, o), post = (x, z, r, top, h, o) => { const [a, b] = spin(B.yaw, x, z); return q({ kind: 'cyl', x: B.x + a, y: B.y + top, z: B.z + b, r, h, ...o }); };
  const [x0, x1, z0, z1] = QUAY; quay((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, 0.36, { name: 'quay' });
  { const [a, b] = spin(H.yaw, 0, z1 + RUN / 2), [ux, uz] = spin(H.yaw, 0, 1); q({ kind: 'ramp', x: H.x + a, y: H.y + RISE, z: H.z + b, hx: quarter ? RUN / 2 : 0.88, hz: quarter ? 0.88 : RUN / 2, h: 0.4, y0: H.y, y1: H.y + RISE, ux, uz, lhx: 0.88, lhz: RUN / 2, name: 'gangway' }); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) quay(s * 0.98, z1 + RUN * (i + 0.5) / 3 - 0.08, 0.05, RUN / 6, 0.8 + RISE * (i + 0.5) / 3, 1.1, { rope: true }); // the ropes: along the gangway, along the side of the ship, at both ends
  for (const [a, b] of [[x0 + 0.05, -1.05], [1.05, x1 - 0.05]]) quay((a + b) / 2, z1 - 0.12, (b - a) / 2, 0.06, 0.8, 0.8, { rope: true }); for (const x of [x0 + 0.12, x1 - 0.12]) quay(x, 0.8, 0.06, 0.62, 0.8, 0.8, { rope: true });
  const big = BOW + 0.8, land = o => q({ kind: 'land', x: B.x, z: B.z, y: B.y, hx: big, hz: big, x0: B.x - big, x1: B.x + big, z0: B.z - big, z1: B.z + big, ...o }), own = f => (x, z) => { const [a, b] = onShip(B, x, z); return f(a, b); };
  land({ h: 2.6, name: 'deck', sd: own((x, z) => outline(x, z)), top: own((x, z) => B.y + floorOf(z)) });
  land({ h: 0.9, name: 'rail', wall: true, sd: own((x, z) => { const d = abs(outline(x, z) + 0.17) - 0.11; return x > 0 && z > GATE[0] - 0.6 && z < GATE[1] + 0.6 ? max(d, 0.02 + min(z - GATE[0], GATE[1] - z)) : d; }), top: own((x, z) => B.y + rim(z)) });
  for (const [z, r, h] of MASTS) post(0, z, r, h, h + 0.4, { name: 'mast' }); post(0, -10.2, 0.45, 4.4, 5, { name: 'crane' }); ship(0, -3.3, 0.85, 0.8, 0.33, 0.33, { name: 'hatch' }); ship(0, WHEEL[2] - 0.12, 0.56, 0.24, UP2 + 1.62, 1.62, { name: 'wheel' }); post(0, CAPTAIN[2] + 0.02, 0.36, UP2 + 1.75, 1.75, { name: 'captain' });
  return out;
}

const ROOM = [1.78, 2.96, 4.14, -1.62, 2.37, 3.55, 4.73, -1.0]; // where the signs stand along the quay; the second four in a row before it
export const spots = (H, n = Object.keys(HARBOUR).length - 1) => ROOM.slice(0, n).map((a, i) => { const s = sin(H.yaw), c = cos(H.yaw), b = i < 4 ? 1.12 : -1.28; return { i, x: H.x + a * c + b * s, y: H.y, z: H.z + b * c - a * s, yaw: H.yaw + PI, fx: H.x + a * c + (b - 0.8) * s, fz: H.z + (b - 0.8) * c - a * s }; }); // one for every other land; fx, fz: where you stand to read it
export const floor = (C, x, z) => { let y = -1e9; for (const s of C.solids) if (s.kind === 'land' && abs(x - s.x) < s.hx + 1 && abs(z - s.z) < s.hz + 1 && !s.wall && s.sd(x, z) < 0) y = max(y, s.top(x, z)); return y > -1e8 ? y : 0; };
export const signed = key => key !== 'isles'; // W31: no picture signs of the other lands on the quay of the home isles (the owner); the button on the quay and on board opens the map there
export const posts = C => { const g = C.harbour.gate; return C.harbour.signs.map(s => { const y = floor(C, s.x, s.z), to = atan2(g.x - s.x, g.z - s.z); return { ...s, y, turn: wrap(s.yaw + PI - to) }; }); }; // turn: 0 = straight on for who reads it, above 0 = to the right, about PI = behind you

export function harbourWood(C) {
  const H = C.harbour, g = H.gate, gy = floor(C, g.x, g.z), out = DECK(H), q = o => out.push({ look: 'none', kind: 'cyl', ...o });
  for (const s of [-1, 1]) q({ x: g.x + s * 1.75 * cos(g.yaw), y: gy + 3.6, z: g.z - s * 1.75 * sin(g.yaw), r: 0.24, h: 3.9, name: 'gate' });
  for (const p of posts(C)) q({ x: p.x, y: p.y + 2.5, z: p.z, r: 0.17, h: 2.7, name: 'post' }); if (signed(H.key)) for (const p of spots(H)) q({ x: p.x, y: p.y + 1.7, z: p.z, r: 0.34, h: 1.75, name: 'plate' });
  return out;
}

export const moor = C => { if (C.harbour && !C.harbour.wood) C.harbour.wood = [...harbourWood(C), ...(C.hedge?.() || [])].map(q => C.more(q)); };
