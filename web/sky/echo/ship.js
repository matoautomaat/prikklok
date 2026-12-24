// WOLKENTUIN, the great travel ship: what it looks like (assets/ship.pack, art/sky/ship.py), where it lies and what you feel of it.
//   berth(H)            H = the harbour { x, y, z, yaw }: the quay lies there, +z of it is the way to the ship. Gives the place of the ship { x, y, z, yaw }
//   DECK(H)             everything you stand on or bump into, as solids for C.more: quay, gangway, deck with two steps, rail, masts, wheel, crane, captain
//   createShip({ look, pieces, tier })  ->  { group, wheel, wings, sails, at(SEAT) , update(dt, t, eye), night, calm, beat, steer, dispose }
// Ship: x to starboard, y up, the bow at -z, y = 0 the main deck. The numbers of the outline are the same as in ship.py.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';
import { OFF, RISE } from '../places/harbour.js';

const { sin, cos, min, max, abs, PI, hypot, sqrt } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, here = p => new URL(p, import.meta.url).href;
export const BOW = 10.6, STERN = 9.6, WIDE = 3, UP2 = 0.7, GATE = [3, 4.8], QUAY = [-2.2, 5, -1.5, 1.5], RUN = 2.35; // UP2: how high the aft deck; GATE: the opening in the rail, starboard
export const SEAT = [1.45, UP2, 6.3], CAPTAIN = [0, UP2, 7.0], WHEEL = [0, UP2 + 1.05, 6.55], MASTS = [[-5.7, 0.26, 10.6], [-0.6, 0.31, 14.6], [8.95, 0.2, 7.3]];
export const width = z => (z < 0 ? WIDE * sqrt(max(0, 1 - (-z / BOW) ** 2.4)) : WIDE - 0.8 * (z / STERN) ** 2);
export const floorOf = z => (z < 5 ? 0 : z < 5.5 ? UP2 / 2 : UP2);
const rim = z => 0.65 + 1.75 * clamp(-z / BOW) ** 3.4 + (UP2 + 0.02) * clamp((z - 5) / 0.9);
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

export async function createShip({ look, pieces, tier = 'medium', far = 78 }) {
  const pic = async f => { const s = sheet(here(`../assets/${f}.webp`), tier === 'low' ? 'low' : 'high', look.lean), t = new THREE.Texture(await picture(s.url)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = tier === 'low' ? 1 : 4; once(t).needsUpdate = true; return t; };
  const [wood, cloth] = await Promise.all([pic('ship_wood'), pic('ship_sail'), pieces.add('ship', {}, false)]); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const paint = look.toon({ kind: 'plain', vertexColors: true, rim: 0.7 }), lamp = look.toon({ kind: 'cloth', vertexColors: true, glow: 0.85, rim: 0.3 }).clone?.() || null, M = { wood: look.toon({ kind: 'wood', map: wood, vertexColors: true }), paint, rib: paint, sail: look.toon({ kind: 'cloth', map: cloth, vertexColors: true, glow: 0.16 }), glow: lamp || look.toon({ kind: 'cloth', vertexColors: true, glow: 0.85 }) };
  const make = (name, { line = 0, shadow = false } = {}) => { const g = new THREE.Group(); g.name = name; for (const p of pieces.parts(name)) { const m = new THREE.Mesh(p.geometry, M[p.name] || paint); m.name = p.name; m.castShadow = shadow && (shadow === true ? p.name !== 'glow' : shadow.includes(p.name)); m.receiveShadow = true; g.add(m); if (line && (p.name === 'wood' || p.name === 'paint')) look.outline?.(m, line); } return g; };
  const group = new THREE.Group(), near = new THREE.Group(), body = make('ship', { line: 1, shadow: ['wood'] }), sails = make('ship_sails', { shadow: true }), wheel = make('ship_wheel'), low = make('ship_far'); group.name = 'boat'; near.add(body, sails, wheel); wheel.position.set(...WHEEL); group.add(low, near); /* the far one first: look.js makes them ready in this order, and it is what you see from the start */ low.visible = false; group.rotation.order = near.rotation.order = 'YXZ';
  const wings = [1, -1].map(s => { const w = make('ship_wing'); w.position.set(s * 2.98, -0.42, -2.6); w.scale.x = s; w.rotation.order = 'YZX'; near.add(w); return w; });
  let still = 0, beat = 0, open = 0, turn = 0, want = 0, light = 0, off = far; const eye = new THREE.Vector3(), seat = new THREE.Vector3(), rock = { y: 0, x: 0, z: 0 };
  const pose = t => {
    const f = 1 - still, up = 0.075 * sin(t * 0.8) + 0.03 * sin(t * 1.7 + 1); rock.y = up * f; rock.z = 0.016 * f * sin(t * 0.62); rock.x = 0.009 * f * sin(t * 0.51 + 1); for (const g of [near, low]) { g.position.y = rock.y; g.rotation.z = rock.z; g.rotation.x = rock.x; } sails.rotation.y = 0.018 * sin(t * 0.7);
    const a = sin(t * (1.1 + beat * 2.1)), k = open * open * (3 - 2 * open); wings.forEach((w, i) => { const s = i ? -1 : 1, out = Math.min(1, open * 7); w.visible = out > 0.02; w.scale.set(s * out, 1, out); w.rotation.y = s * mix(-1.36, -0.12, k); w.rotation.z = s * (mix(0, 0.30 + (0.10 + beat * 0.34) * a, k)); w.rotation.x = mix(1.0, 0, k); }); wheel.rotation.z = turn;
  };
  pose(0); return {
    group, near, body, sails, wheel, wings, make, M, rock, parts: n => pieces.parts(n), get turn() { return turn; }, get far() { return low.visible; },
    set calm(v) { still = v; }, set beat(v) { beat = v; }, set open(v) { open = v; }, get open() { return open; }, set steer(v) { want = v; }, set night(v) { if (abs(v - light) > 0.01) { light = v; M.glow.glow = 0.62 + 0.75 * v; } }, set reach(v) { off = v; },
    at([x, y, z]) { near.updateWorldMatrix(true, false); return near.localToWorld(seat.set(x, y, z)); }, // a place on board, in the world
    update(dt, t, c) { turn += clamp(want - turn, -1.6 * dt, 1.6 * dt); pose(t); if (c) { group.getWorldPosition(eye); const d = hypot(eye.x - c.x, eye.z - c.z), v = d > off + (low.visible ? 0 : 6); low.visible = v; near.visible = !v; } },
    dispose() { group.removeFromParent(); wood.dispose(); cloth.dispose(); M.glow.dispose?.(); },
  };
}
