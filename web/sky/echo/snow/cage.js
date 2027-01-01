// WOLKENTUIN, the snow quest: the cage above the Slag Yard on Giants' Mountain, the ice key, and the eight old ox shields that lead up to it.
// Two great horns of iron stand on the rim behind the yard; between their tips hangs a lantern of sixteen bars. Ribs of iron go round the south side, each
// holds a shield high up until the giant has fallen. Everything is made here; positions in the world are the ones of the plan (K.places.cage, .yard).
//   const G = createCage(K)   G.set({ held, key, open })   G.swing(k)   G.way(on)   await G.unlock()   G.near   G.at (where she sits)   G.update(dt)   G.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, spot, box, pole, ball, turned, lights, gem, hex, blend, ease, clamp, O } from '../tales/shapes.js';
import { bench } from '../habitat/shapes_a.js';
import { FORE, MOVED } from '../../places/peak_road.js';
import { out } from '../../places/peak_turn.js'; // and turned half round with his whole land
const { sin, cos, PI, min, max, hypot, abs, atan2, sqrt } = Math, TAU = PI * 2, RAD = PI / 180;

const there = (x, z) => out(x + MOVED[0], z + MOVED[1]), [X0, Z0] = there(FORE.x, FORE.z), [LX, LZ] = there(-77.58, -8.4), [CX, CZ] = there(-76.27, -7.54); // the middle of his yard; everything here was measured round the old one and went along with it
// what you stand on while the key is yours: [x, z, top, r]. All of iron and leather, .35 thick; the last one is the ledge at her door.
export const SHIELDS = [[-61.58, -23.17, 1.25, 1.50], [-64.99, -24.79, 2.51, 1.50], [-68.75, -25.18, 3.76, 1.45], [-72.42, -24.29, 5.02, 1.45], [-75.59, -22.24, 6.28, 1.40], [-77.89, -19.25, 7.53, 1.40], [-79.08, -15.66, 8.79, 1.35], [-79.00, -11.88, 10.05, 1.35]].map(([x, z, y, r]) => [...there(x, z), y, r]), N = SHIELDS.length;
export const LEDGE = { x: LX, z: LZ, y: 11.3, half: 1.1 }, FLOOR = { x: CX, y: 11.5, z: CZ, r: 1.25, h: 2.9, ring: 15.5 };
export const wayUp = () => [...SHIELDS.map(([x, z, y, r]) => ({ kind: 'cyl', look: 'none', name: 'ox shield', x, z, y, r, h: .35 })), { kind: 'cyl', look: 'none', name: 'cage ledge', x: LEDGE.x, z: LEDGE.z, y: LEDGE.y, r: LEDGE.half * 1.18, h: .35 }];

// the cage hangs to the left of the bull as you come in, so he never stands before her. Cage, horns and ledge are one group, turned TURN round the yard; off: from the cage's middle
const TURN = 218 * Math.PI / 180, off = (x, y, z) => [FLOOR.x + x * Math.cos(TURN) + z * Math.sin(TURN), y, FLOOR.z - x * Math.sin(TURN) + z * Math.cos(TURN)];
const IRON = hex('#565b68'), DARK = hex('#2b2d38'), COLD = hex('#9fb4c8'), RUST = hex('#7a4a36'), FROST = hex('#e8f6ff'), ICE = hex('#8fd0ee'), LEATHER = hex('#7d4b31'), HIDE = hex('#a8704a'), BONE = hex('#d9c8a4');
const GILT = (x, y, z) => blend(hex('#b79a5e'), hex('#e6d7a8'), .5 + .5 * sin(x * 9 + z * 7 + y * 3)), GLOW = new THREE.Color(2.6, .62, .1); // the ember seam inside the rim

const forged = (x, y, z, q) => blend(blend(DARK, IRON, .5 + .32 * sin(x * 2.3 + y * 3.1) * sin(z * 2.7 - y * 1.7)), RUST, max(0, .42 * sin(y * 1.9 + x * 1.3) * sin(z * 1.4 + y * .8) - .1));
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// a tube along points with its own thickness everywhere: r(k), k 0..1; rings: how much it swells
function tube(m, pts, r, paint, { seg = 14, n = 8 } = {}) {
  const q = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), pos = [], idx = [], up = V(0, 1, 0), s = V(), t = V();
  for (let i = 0; i <= seg; i++) { const k = i / seg, c = q.getPoint(k), d = q.getTangent(k); s.crossVectors(d, abs(d.y) > .95 ? V(1, 0, 0) : up).normalize(); t.crossVectors(s, d); const R = r(k); for (let j = 0; j < n; j++) { const a = j / n * TAU; pos.push(c.x + (s.x * cos(a) + t.x * sin(a)) * R, c.y + (s.y * cos(a) + t.y * sin(a)) * R, c.z + (s.z * cos(a) + t.z * sin(a)) * R); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); m.add(g, paint); return q;
}
// a chain that hangs from a to b: flat links, one turned from the next
function chain(m, a, b, { size = .3, sag = 0, col = IRON, sides = 5 } = {}) {
  const A = V(...a), B = V(...b), l = A.distanceTo(B), n = max(2, Math.round(l / (size * 1.75))), d = B.clone().sub(A).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), p = V();
  for (let i = 0; i < n; i++) { const k = (i + .5) / n; p.lerpVectors(A, B, k); p.y -= sag * 4 * k * (1 - k); const g = new THREE.TorusGeometry(size * .42, size * (sides === 4 ? .085 : .1), 3, sides); g.scale(1, 2.1, 1); g.rotateY(i % 2 * PI / 2); g.applyQuaternion(q); m.add(g, (x, y, z) => blend(col, DARK, .3 + .3 * sin(i * 2.1)), { at: [p.x, p.y, p.z] }); }
}
const HORNS = [103, 153]; // where on the rim the two horns stand. They are over two metres thick: from the yard they can stand between you and the lens, then their iron opens round you (world.js, opens)
export const inTheWay = () => HORNS.flatMap(d => { const a = d * RAD; return [15.2, 16.8].map(q => ({ x: X0 + q * sin(a), y: 0, z: Z0 + q * cos(a) })); });
const horn = (m, deg, tip, low) => { // its foot on the rim, bowed outward, its tip leaning in over the cage
  const a = deg * RAD, fx = X0 + 15.2 * sin(a), fz = Z0 + 15.2 * cos(a), ox = sin(a), oz = cos(a), S = O;
  const line = [[fx, -.8, fz], [fx + ox * 1.5, 3.4, fz + oz * 1.9], [fx + ox * 2.1, 8, fz + oz * 2.7], [fx + ox * 1.1, 12.6, fz + oz * 1.7], tip];
  const q = tube(m, line, k => (1.2 * (1 - k) ** .8 + .1) * (1 + (k < .55 ? .075 * max(0, sin(k * 62)) : 0)), (x, y, z) => blend(forged(x, y, z), COLD, clamp((y - 11) / 8) * .55), { seg: 13, n: 6 });
  for (const k of [.03, .3, .56]) { const c = q.getPoint(k), d = q.getTangent(k), r = 1.2 * (1 - k) ** .8 + .1; for (let i = 0; i < 5; i++) { const w = i / 5 * TAU, u = V().crossVectors(d, V(0, 0, 1)).normalize(), v = V().crossVectors(d, u); ball(m, S, COLD.getStyle(), [c.x + (u.x * cos(w) + v.x * sin(w)) * r * 1.08, c.y + (u.y * cos(w) + v.y * sin(w)) * r * 1.08, c.z + (u.z * cos(w) + v.z * sin(w)) * r * 1.08], .13, { n: 5 }); } }
  for (let i = 0; i < 4; i++) { const w = i * 1.6 + deg; m.add(new THREE.DodecahedronGeometry(1, 0), (x, y, z) => blend(DARK, hex('#4a4148'), .5 + .4 * sin(x * 3 + z)), { at: [fx + sin(w) * 1.25, .1, fz + cos(w) * 1.25], size: [.9, .75, .8], turn: [w, w * 2, 0] }); }
};
// the hooks the shields hang on: a rib of iron from the rim over the place of the shield. gives where the chain begins
const HOOK = i => { const [x, z, y] = SHIELDS[i]; return [x, y + 5.6 + i * .12, z]; };
function rib(m, i, low) {
  const [x, z] = SHIELDS[i], a = atan2(x - X0, z - Z0), h = HOOK(i), fx = X0 + 15.7 * sin(a), fz = Z0 + 15.7 * cos(a), o = [sin(a), cos(a)], T = h[1] + .7;
  tube(m, [[fx, -.6, fz], [fx + o[0] * 1.1, T * .45, fz + o[1] * 1.1], [fx + o[0] * .4, T * .86, fz + o[1] * .4], [(fx + x) / 2, T + .25, (fz + z) / 2], [x, h[1] + .1, z]], k => .34 * (1 - k) + .1 + (k < .06 ? .14 : 0), forged, { seg: 9, n: 5 });
}

function ironOf(low) {
  const m = maker(); HORNS.forEach((d, i) => horn(m, d, off(-1.3, 17, i ? 1.6 : -1.6), low)); for (let i = 0; i < N; i++) rib(m, i, low);
  for (const s of [-1, 1]) chain(m, off(-1.25, 16.75, s * 1.7), off(0, FLOOR.ring, s * .1), { size: .34 });
  // the ledge: three thick planks in a frame of iron, on chains of its own from the south horn
  const S = spot([LEDGE.x, LEDGE.z], TURN, LEDGE.y); for (let i = 0; i < 4; i++) box(m, S, i % 2 ? '#5d4436' : '#6d5040', [-.675 + i * .45, -.13, 0], [.42, .2, 1.72]); for (const s of [-1, 1]) { box(m, S, '#4b505e', [0, -.17, s * .84], [1.86, .26, .13]); box(m, S, '#4b505e', [s * .88, -.17, 0], [.13, .26, 1.8]); } for (const s of [-1, 1]) chain(m, S.at(s * .84, 0, -.84), off(-1.5, 16.4, -1.9), { size: .24 });
  return m;
}
// the lantern itself, its floor at y 0: sixteen bars bowed outward, those of the door left out (they hang in the door)
const DOOR = atan2(LEDGE.x - FLOOR.x, LEDGE.z - FLOOR.z), BARS = 16, bow = k => 1.25 + .5 * sin(PI * min(1, k * 1.08)) ** 1.1 - .22 * k * k, inDoor = i => abs(atan2(sin(i / BARS * TAU - DOOR), cos(i / BARS * TAU - DOOR))) < .62;
const creep = (a, k) => clamp((.42 + .24 * sin(a * 3 + 1) + .16 * sin(a * 5) - k) * 4) + clamp((k - .86 - .05 * sin(a * 4)) * 8); // how far the ice has climbed: 0 bare iron, 1 all ice
const bar = (m, a, low, at = [0, 0, 0], paint = null) => tube(m, Array.from({ length: 6 }, (_, i) => { const k = i / 5, r = bow(k); return [sin(a) * r + at[0], .08 + k * 2.42 + at[1], cos(a) * r + at[2]]; }), k => .05 + .02 * abs(sin(k * PI * 2)) + .035 * creep(a, k), paint ?? ((x, y, z) => { const c = creep(a, clamp((y - .08) / 2.42)); return blend(blend(blend(DARK, IRON, .75), COLD, .3 + .25 * sin(y * 5 + a * 3)), blend(ICE, FROST, .5 + .4 * sin(y * 7 + a)), c * .92); }), { seg: 6, n: 4 });
const flower = (m, a, k, s) => { const r = bow(k) + .03, p = [sin(a) * r, .08 + k * 2.42, cos(a) * r]; for (let i = 0; i < 6; i++) m.add(gem(.17, 4), (x, y, z, q) => blend(ICE, FROST, .25 + q.y), { at: p, size: [s, s * (i % 2 ? .75 : 1.1), s], turn: [0, 0, 0].map((_, j) => (j === 0 ? cos(a) * (.9 + .3 * sin(i)) + sin(i * TAU / 6) * .9 : j === 2 ? -sin(a) * (.9 + .3 * sin(i)) + cos(i * TAU / 6) * .9 : 0)) }); };
function lanternOf(low) {
  const m = maker(), S = O, n = 16, met = (x, y, z) => blend(forged(x * 3, y * 3, z * 3), COLD, .16);
  m.add(new THREE.LatheGeometry([[0, -.62], [.16, -.6], [.24, -.4], [.7, -.34], [1.36, -.2], [1.46, -.08], [1.4, 0], [0, .02]].map(p => new THREE.Vector2(...p)), n), met); // the floor, a bowl with a weight under it
  m.add(new THREE.LatheGeometry([[1.62, 2.42], [1.78, 2.62], [1.5, 2.66], [1.05, 2.86], [.62, 3.12], [.3, 3.4], [.16, 3.6], [.2, 3.72], [0, 3.8]].map(p => new THREE.Vector2(...p)), n), met); // its roof, the eave turned up a little
  m.add(new THREE.CylinderGeometry(1.62, 1.5, .06, n, 1, true), met, { at: [0, 2.42, 0] }); for (const [r, y] of [[1.76, 2.62], [1.46, -.04]]) { const g = new THREE.TorusGeometry(r, .035, 3, n); g.rotateX(PI / 2); m.add(g, GILT, { at: [0, y, 0] }); } m.add(gem(.16, 5), GILT, { at: [0, 3.72, 0], size: [1, 1.2, 1] }); m.add(new THREE.TorusGeometry(.22, .06, 5, 10), '#8fa2b6', { at: [0, 3.95, 0] });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; m.add(gem(.13, 4), met, { at: [sin(a) * 1.72, 2.6, cos(a) * 1.72], size: [.8, .42, .8], turn: [cos(a) * .9, 0, -sin(a) * .9] }); m.add(gem(.1, 4), (x, y, z, q) => blend(ICE, FROST, q.y * 1.4), { at: [sin(a) * 1.76, 2.5, cos(a) * 1.76], size: [.7, 2.2 + .8 * sin(i * 2.3), .7], turn: [PI, 0, 0] }); ball(m, S, '#a9bccd', [sin(a) * 1.4, -.09, cos(a) * 1.4], .065, { n: 5 }); }
  for (let i = 0; i < BARS; i++) if (!inDoor(i)) bar(m, i / BARS * TAU, low);
  const arc = (k, w) => { const r = bow(k) + .01, g = new THREE.TorusGeometry(r, .05, 4, low ? 16 : 20, TAU - 1.36); g.rotateX(PI / 2); g.rotateY(DOOR + .68 - PI / 2); m.add(g, met, { at: [0, .08 + k * 2.42, 0] }); void w; }; arc(.5); arc(.86);
  for (const [i, k, s] of [[1, .32, .34], [2, .55, .26], [4, .42, .3], [5, .2, .22], [6, .6, .24], [13, .3, .28], [14, .52, .34], [15, .66, .22], [3, .72, .18]]) if (!inDoor(i)) flower(m, i / BARS * TAU, k, s);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.38; m.add(gem(.2, 5), (x, y, z, q) => blend(ICE, FROST, 1 - q.y), { at: [sin(a) * r, -.18, cos(a) * r], size: [.35, .4 + .35 * sin(i * 1.7) ** 2, .35], turn: [PI, 0, 0] }); } // icicles under the floor
  return m;
}
// the door hangs on its west side; its own middle is the hinge
const HINGE = DOOR + .66, hinge = [sin(HINGE) * 1.42, 0, cos(HINGE) * 1.42];
function doorOf(low) { const m = maker(), at = [-hinge[0], 0, -hinge[2]]; for (let i = 0; i < BARS; i++) if (inDoor(i)) bar(m, i / BARS * TAU, low, at); for (const s of [-.6, .6]) bar(m, DOOR + s, low, at); for (const k of [.06, .5, .95]) { const g = new THREE.TorusGeometry(bow(k), .05, 4, 8, 1.2); g.rotateX(PI / 2); g.rotateY(DOOR + .6 - PI / 2); m.add(g, forged, { at: [at[0], .08 + k * 2.42, at[2]] }); } return m; }
// the lock: a bull's nose ring of ice. and the key: the same ring, broken, with two small horns for its bit
const icy = (x, y, z, q) => blend(blend(hex('#4fa9d8'), ICE, .5 + .5 * sin(x * 9 + y * 7)), FROST, clamp(.35 + q.y * 1.1));
function ringOf(m, s, at = [0, 0, 0], open = .9) { const g = new THREE.TorusGeometry(.2 * s, .055 * s, 6, 16, TAU - open); g.rotateZ(PI / 2 + open / 2); m.add(g, icy, { at }); for (const k of [-1, 1]) m.add(new THREE.SphereGeometry(.075 * s, 7, 5), icy, { at: [at[0] + k * sin(open / 2) * .2 * s, at[1] + cos(open / 2) * .2 * s, at[2]] }); return m; }
const keyOf = () => { const m = ringOf(maker(), 1.5, [0, .75, 0], .8); m.add(new THREE.CylinderGeometry(.05, .065, .78, 6), icy, { at: [0, .08, 0] }); for (const s of [-1, 1]) { m.add(new THREE.ConeGeometry(.06, .3, 5), icy, { at: [s * .15, -.18, 0], turn: [0, 0, -s * 1.1] }); m.add(new THREE.ConeGeometry(.045, .2, 5), icy, { at: [s * .11, 0, 0], turn: [0, 0, -s * 1.1] }); } m.add(gem(.1, 6), icy, { at: [0, -.32, 0], size: [1.4, .3, 1.4], turn: [PI, 0, 0] }); return m; };
// an old ox shield, one metre in radius, its top at y 0: leather on an iron rim, a bull's head worn into both sides; its three chains and the long one up
function shieldOf(low) {
  const m = maker(), n = 16, bull = (x, z) => { const X = abs(x), face = X < .24 - .1 * max(0, z) && z > -.42 && z < .56, h = hypot(X - .3, z + .3), hr = h < .42 && h > .27 && z < -.12 && X > .2, eye = hypot(X - .13, z + .05) < .055, nose = z > .3 && z < .47 && X > .05 && X < .12; return eye || nose ? 0 : face || hr ? 1 : -1; };
  const skin = (x, y, z, q) => { const r = hypot(q.x, q.y), b = bull(q.x / .92, -q.y / .92), w = .5 + .3 * sin(q.x * 7 + q.y * 3) * sin(q.y * 9); const spoke = abs(sin(Math.atan2(q.y, q.x) * 2)) < .16 && r > .55; return r > .9 ? blend(IRON, COLD, .25) : spoke ? blend(IRON, DARK, .35) : b > 0 ? blend(BONE, HIDE, .25 + .4 * w) : b === 0 ? hex('#2a1a16') : blend(LEATHER, hex('#5a3324'), w); };
  const face = (y, up) => { const g = new THREE.RingGeometry(0, .93, n, up ? 5 : 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const r = hypot(P.getX(i), P.getY(i)); P.setZ(i, up ? -.05 * (1 - r) : .16 * (1 - r * r)); } g.computeVertexNormals(); m.add(g, skin, { at: [0, y, 0], turn: [up ? -PI / 2 : PI / 2, 0, 0] }); }; face(-.02, true); face(-.24, false);
  m.add(new THREE.LatheGeometry([[.88, -.27], [1, -.24], [1.03, -.12], [1, 0], [.9, 0]].map(p => new THREE.Vector2(...p)), n), (x, y, z, q) => (hypot(q.x, q.z) < .91 ? GLOW : blend(blend(IRON, DARK, .3), COLD, .2 + .3 * sin(Math.atan2(q.x, q.z) * 6) ** 2))); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; m.add(new THREE.OctahedronGeometry(.07, 0), '#a4b4c4', { at: [sin(a) * .95, .005, cos(a) * .95] }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; chain(m, [sin(a) * .97, 0, cos(a) * .97], [0, 2.5, 0], { size: .42, sides: 4 }); } chain(m, [0, 2.5, 0], [0, 5.6, 0], { size: .46, sides: 4 }); return m;
}

const LOOK = 1.4; // metres, at three metres before the lens (cam.view.look): with more you no longer see yourself
export function createCage(K) {
  const { w, look, low } = K, yard = K.places?.yard ?? { x: X0, z: Z0 }, me = K.me, B = bench({ row: { id: 'cage' }, look, ground: () => 0 }), G = B.G; G.name = 'snow cage';
  const iron = look.toon({ kind: 'stone', vertexColors: true, gloss: 3, side: THREE.DoubleSide }), plain = look.toon({ kind: 'plain', vertexColors: true, gloss: 2, side: THREE.DoubleSide }), cold = look.toon({ kind: 'plain', vertexColors: true, gloss: 6, glow: .5, side: THREE.DoubleSide });
  const st = { held: true, key: 0, open: false }, sway = new THREE.Group(), door = new THREE.Group(); sway.position.set(FLOOR.x, FLOOR.ring, FLOOR.z); sway.name = 'cage sway'; G.add(sway);
  { const o = B.still(B.mesh(ironOf(low), { mat: iron, name: 'cage iron', shadow: false })); w.opens?.(o, inTheWay()); } const hang = (m, mat, name, up) => { const o = B.mesh(m, { mat, name, shadow: false }); up.add(o); return o; };
  const lamp = hang(lanternOf(low), iron, 'cage lantern', sway); lamp.position.y = FLOOR.y - FLOOR.ring; door.position.set(hinge[0], FLOOR.y - FLOOR.ring, hinge[2]); sway.add(door); hang(doorOf(low), iron, 'cage door', door);
  const lock = hang(ringOf(maker(), 1.5), cold, 'cage lock', sway); { const a = DOOR - .5, r = bow(.42) + .08; lock.position.set(sin(a) * r, FLOOR.y - FLOOR.ring + 1.1, cos(a) * r); lock.rotation.y = a; }
  const key = B.mesh(keyOf(), { mat: cold, name: 'ice key', shadow: false }); key.visible = false;
  const shields = B.many(shieldOf(low), N, { mat: plain, name: 'ox shields', shadow: false }); w.opens?.(shields); /* their chains hang right before the lens while you stand at her door */ { const a = [0, 1, 2].map(i => SHIELDS.map(s => [s[0], s[2], s[1]][i])), lo = a.map(v => min(...v)), hi = a.map(v => max(...v)); shields.boundingSphere = new THREE.Sphere(new THREE.Vector3(...lo.map((v, i) => (v + hi[i]) / 2)), Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2 + 5); shields.frustumCulled = true; } /* 6,500 triangles you did not see from the court of the Horned Gate */ { const c = new THREE.Color(); for (let i = 0; i < N; i++) shields.setColorAt(i, c.setRGB(1, 1, 1).lerp(new THREE.Color(.62, 1.05, 1.45), clamp((i - 3) / 4))); } const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), Z = V();
  let count = 0, ride = null, dust = 0; const L = lights(B, look.U, 53); L.mesh.name = 'cage light'; w.scene.add(G);

  const down = new Float32Array(N), tip = new Float32Array(N), nod = new Float32Array(N); let solid = null, up_ = 0, T = 0, sw = 0, swT = 0, falling = -1, drop = null, gate = 0, gateTo = 0, bloom = 0, took = false, wayOn = false, spark = 0, turned_ = null, dead = false, at = { x: FLOOR.x, y: FLOOR.y + .05, z: FLOOR.z, yaw: 1.73 - PI, tilt: 0 };
  const sound = (n, o) => K.audio?.play?.(n, o), solids = on => { if (on && solid === null) solid = K.solids.add(wayUp()) ?? true; else if (!on && solid !== null) { K.solids.drop(solid); solid = null; } };
  const onto = () => { let n = -1; SHIELDS.forEach(([x, z, y, r], i) => { if (hypot(me.x - x, me.z - z) < r + .3 && abs(me.y - y) < .5) n = i; }); if (n < 0 && abs(me.x - LEDGE.x) < 1.2 && abs(me.z - LEDGE.z) < 1.2 && abs(me.y - LEDGE.y) < .6) n = N; return n; };
  let was = -1, best = -1;

  const A = {
    at, calls: 0, tris: 0, group: G, DOOR, get next() { return wayOn && !st.open ? min(N, (was >= 0 ? was : -1) + 1) : -1; }, // the shield to jump to (N: the ledge), for the camera
    get goal() { const n = A.next, s = n < N ? SHIELDS[n] : [LEDGE.x, LEDGE.z, LEDGE.y]; return n < 0 ? null : { x: s[0], y: s[2], z: s[1] }; }, // where that is, for the light that shows the way (quest_mark.js)
    get view() { return up_ > .004 ? { look: up_ } : null; }, // the same for close by, where the ground behind you stops the lens: tilt it (cam.view = cage.view, not in a fight)
    get sky() { const d = hypot(me.x - yard.x, me.z - yard.z); return st.held && !st.open && !wayOn && me.y < 4 && me.y > -2 ? .6 * clamp((52 - d) / 14) * clamp((d - 5) / 3) * clamp((30 + me.x - yard.x) / 3 /* not in the hall of the two rocks: there you look at the rocks */) : 0; }, // how far the camera should look up to see her (for cam.sky, not in a fight)
    set(s) {
      const before = st.key; if (s.held !== undefined) st.held = !!s.held; if (s.key !== undefined) st.key = +s.key || 0; if (s.open !== undefined) { st.open = !!s.open; gateTo = st.open ? 1 : 0; if (st.open) { gate = 1; bloom = 1; } else bloom = 0; }
      if (st.key === 1 && before !== 1 && !drop && !wayOn) { A.way(true); down.fill(1); took = true; } if (st.key !== 1) { A.way(false); drop = null; key.visible = false; took = false; } lock.visible = !st.open && st.key !== 1; return A;
    },
    swing(k) { sw = max(sw, clamp(k)); return A; },
    // he has fallen: the ring breaks and the key flies to its place before the player. from: [x, y, z] of his nose
    fall(from = [yard.x, 5, yard.z]) { const a = me.yaw ?? 0; let x = me.x + sin(a) * 2.5, z = me.z + cos(a) * 2.5; const d = hypot(x - yard.x, z - yard.z); if (d > 12) { x = yard.x + (x - yard.x) * 12 / d; z = yard.z + (z - yard.z) * 12 / d; } drop = { t: 0, from, to: [x, 1.05, z] }; key.visible = true; took = false; if (!wayOn) A.way(true); return A; },
    way(on) { if (on === wayOn) return A; wayOn = on; if (on) { falling = 0; down.fill(0); } else { falling = -1; } solids(on); return A; },
    // the key turns, the lock becomes frost, the door swings; done when she can step out
    unlock() { return new Promise(done => { if (st.open || turned_) return done(); turned_ = { t: 0, done }; key.visible = true; lock.visible = true; sound('perfect', { vol: .5 }); }); },
    // the snow takes both down to the middle of the yard in 1.2 s. While it runs A.down = { x, y, z, k } is where the player is to be (she: one step beside); done on the ground
    carry(from = me) { return new Promise(done => { if (ride) ride.done(); ride = { t: 0, done, from: [from.x, from.y, from.z] }; A.down = { x: from.x, y: from.y, z: from.z, k: 0 }; sound('gem', { vol: .4, pitch: .8 }); }); }, down: null,
    get near() { if (st.open || turned_ || st.key !== 1) return null; return hypot(me.x - LEDGE.x, me.z - LEDGE.z) < 1.5 && abs(me.y - LEDGE.y) < .8 ? { id: 'open', at: { x: FLOOR.x + sin(DOOR) * 1.3, y: FLOOR.y + 1.2, z: FLOOR.z + cos(DOOR) * 1.3 } } : null; },
    update(dt) {
      if (dead) return; T += dt; swT += dt; const d = hypot(me.x - yard.x, me.z - yard.z); G.visible = d < 95; if (!G.visible) { A.calls = A.tris = 0; return; }
      { const want = st.held && !st.open && !wayOn && me.y < 4 && me.y > -2 ? LOOK * clamp((30 - d) / 10) : 0; up_ += (want - up_) * (1 - Math.exp(-2.4 * dt)); } sw = max(0, sw - dt * .45); const still = K.still ? .3 : 1, a1 = still * (.6 * sin(T * .7) + 4 * sw * sin(swT * 3.1)) * RAD, a2 = still * (.4 * sin(T * .53 + 1) + 2.2 * sw * sin(swT * 2.7 + .6)) * RAD; sway.rotation.set(a2, 0, a1);
      gate += clamp(gateTo - gate, -dt * .8, dt * .8); door.rotation.y = ease(gate) * 1.9; { P.set(0, FLOOR.y - FLOOR.ring + .05, 0).applyEuler(sway.rotation); at.x = FLOOR.x + P.x; at.y = FLOOR.ring + P.y; at.z = FLOOR.z + P.z; at.tilt = a1; at.lean = a2; }
      // the key
      if (drop) { drop.t += dt; const k = min(1, drop.t / 1.25), [x0, y0, z0] = drop.from, [x1, y1, z1] = drop.to, h = y0 + (y1 - y0) * k + 4 * 2.2 * k * (1 - k); key.position.set(x0 + (x1 - x0) * k, h + (k === 1 ? .08 * sin(T * 2) : 0), z0 + (z1 - z0) * k); key.rotation.set(0, T * 2.2, k < 1 ? drop.t * 5 : 0); key.scale.setScalar(1); if (k === 1 && !drop.rang) { drop.rang = true; sound('check', { vol: .8 }); } if (k === 1 && hypot(me.x - x1, me.z - z1) < 1.1 && abs(me.y - y1 + 1) < 2) { drop = null; took = true; key.visible = false; spark = 1; K.w.fx?.burst?.('sparkle', x1, y1, z1); sound('pop', { vol: .5 }); } }
      // the shields: from under their hooks down to their place, each .35 s after the one before
      if (wayOn && falling >= 0) { falling += dt; for (let i = 0; i < N; i++) { const k = clamp((falling - i * .35) / .7); if (down[i] < 1 && k >= 1) { tip[i] = 1; sound('gong', { vol: .35, pitch: .8 + i * .06 }); } down[i] = max(down[i], k); } if (falling > 4.5) falling = -1; } else if (!wayOn) for (let i = 0; i < N; i++) down[i] = max(0, down[i] - dt * .5);
      const on = wayOn ? onto() : -1; if (on !== was) { if (on >= 0 && on < N) { tip[on] = 1; nod[on] = atan2(me.x - SHIELDS[on][0], me.z - SHIELDS[on][1]); } if (on >= 0) best = max(best, on); was = on; }
      for (let i = 0; i < N; i++) { const [x, z, y, r] = SHIELDS[i], k = down[i], b = k < 1 ? 1 - (1 - k) ** 2 : 1, up = (1 - b) * 3.4, h = y + up; tip[i] = max(0, tip[i] - dt * .55); const s = still * (3 * tip[i] * cos(T * 5.2 + i) + .5 * sin(T * .8 + i * 1.9)) * RAD; E.set(cos(nod[i]) * s, atan2(x - yard.x, z - yard.z) + PI, -sin(nod[i]) * s); P.set(x, h, z); shields.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), Z.set(r, 1 - up / (5.6 + i * .12), r))); } shields.instanceMatrix.needsUpdate = true;
      // opening
      if (turned_) { const q = turned_; q.t += dt; const k = q.t; key.position.copy(lock.getWorldPosition(P)); key.position.x += sin(DOOR) * .3; key.position.z += cos(DOOR) * .3; key.scale.setScalar(.55); key.rotation.set(PI / 2, 0, 0); key.rotation.set(0, DOOR, ease((k - .3) / .9) * PI); if (k > 1.3 && key.visible) { key.visible = lock.visible = false; bloom = .001; sound('gem', { vol: .7 }); gateTo = 1; } if (k > 2.6) { st.open = true; turned_ = null; q.done(); } } if (bloom > 0 && bloom < 1) bloom = min(1, bloom + dt * .35);
      // light: her pale glow, the rim of the next shield, the key, the frost that was the lock
      const night = look.U?.night?.value ?? 0, her = st.held && !(st.open && !turned_) ? 1 : .28; let j = 0; const put = q => L.set(j++, q); P.set(0, FLOOR.y - FLOOR.ring + 1.1, 0).applyEuler(sway.rotation).add(sway.position);
      put({ x: P.x, y: P.y, z: P.z, s: 4.6, c: '#bfe6ff', kind: 0, a: (.3 + .2 * night) * her }); put({ x: P.x, y: P.y + .1, z: P.z, s: 1.9, c: '#eef9ff', kind: 0, a: .34 * her });
      // straight behind the giant from the way in: a wide cold halo that comes past his shoulders, and two soft shafts beside him
      put({ x: P.x + .6, y: P.y - 1.6, z: P.z, s: 8.5, c: '#9fd4f6', kind: 0, a: (.5 + .15 * night) * her }); for (const q of [-1, 1]) put({ x: P.x, y: 6.2, z: P.z + q * 3.6, s: 6, w: 1.5, c: '#bfe6ff', kind: 1, yaw: PI / 2, a: (.5 + .08 * sin(T * .6 + q)) * her });
      const n = A.next, go = wayOn && n >= 0 && !turned_; const [nx, nz, ny, nr] = n >= 0 && n < N ? SHIELDS[n] : [LEDGE.x, LEDGE.z, LEDGE.y, 1]; const beat = .75 + .25 * sin(T * 3.4), dn = n >= 0 && n < N ? down[n] : 1;
      put({ x: nx, y: ny + .06, z: nz, s: nr * 1.5, c: '#a8e4ff', kind: 2, a: go ? .85 * beat * dn : 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + T * .5; put({ x: nx + sin(a) * nr * 1.03, y: ny + .02 + .12 * abs(sin(T * 2 + i)), z: nz + cos(a) * nr * 1.03, s: .3, c: '#d6f3ff', kind: 0, a: go ? .9 * beat * dn : 0 }); }
      put({ x: key.position.x, y: key.position.y + .3, z: key.position.z, s: 1.4, c: '#bfeaff', kind: 0, a: key.visible ? .7 : 0 }); put({ x: key.position.x, y: .08, z: key.position.z, s: 1.2, c: '#a8e4ff', kind: 2, a: drop && drop.t > 1.25 ? .7 : 0 });
      if (ride) { ride.t += dt; const k = min(1, ride.t / 1.2), e = ease(k), [x, y, z] = ride.from; A.down.x = x + (yard.x - x) * e; A.down.z = z + (yard.z - z) * e; A.down.y = y * (1 - k * k * (3 - 2 * k)) + 1.2 * sin(PI * k) * (1 - k); A.down.k = k; dust = 1; if (k === 1) { const q = ride; ride = null; q.done(); } } else dust = max(0, dust - dt * .8);
      for (let i = 0; i < 24; i++) { const o = A.down, u = (i / 24 + T * .5) % 1, a = i * 2.4 + T * 5, r = .7 + .9 * u + (1 - dust) * 1.6; put({ x: (o?.x ?? 0) + sin(a) * r, y: (o?.y ?? 0) + u * 2.4 * dust + .1, z: (o?.z ?? 0) + cos(a) * r, s: .22 + .14 * (i % 3), c: '#eaf7ff', kind: 0, a: dust * .85 * sin(PI * min(1, u + .15)) }); }
      lock.getWorldPosition(P); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = bloom * 1.5; put({ x: P.x + sin(a) * r * .6, y: P.y + cos(a) * r - bloom * bloom * .8, z: P.z + cos(a * 2) * r * .4, s: .34 * (1 - bloom * .5), c: '#e9f8ff', kind: 0, a: bloom > 0 && bloom < 1 ? sin(PI * bloom) : 0 }); }
      if (count-- > 0) return; count = 20; let c = 0, t = 0; G.traverseVisible(o => { if (o.isMesh) { const x = o.geometry.index?.count ?? 0; c++; t += x / 3 * (o.isInstancedMesh ? o.count : o.geometry.instanceCount && o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1); } }); A.calls = c; A.tris = t;
    },
    dispose() { if (dead) return; dead = true; solids(false); if (turned_) { turned_.done(); turned_ = null; } if (ride) { ride.done(); ride = null; } shields.dispose(); L.mesh.dispose?.(); G.removeFromParent(); B.dispose(); },
  };
  A.update(0); return A;
}
