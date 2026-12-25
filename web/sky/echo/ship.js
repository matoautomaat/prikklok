// WOLKENTUIN, the great travel ship: what it looks like (assets/ship.pack, art/sky/ship.py), where it lies and what you feel of it.
//   berth(H)            H = the harbour { x, y, z, yaw }: the quay lies there, +z of it is the way to the ship. Gives the place of the ship { x, y, z, yaw }
//   DECK(H)             everything you stand on or bump into, as solids for C.more (places/wharf.js): quay, gangway, deck with two steps, rail, masts, wheel, crane, captain
//   createShip({ look, pieces, tier })  ->  { group, wheel, wings, sails, at(SEAT) , update(dt, t, eye), night, calm, beat, steer, mast, dispose }
// Ship: x to starboard, y up, the bow at -z, y = 0 the main deck. The numbers of the outline are the same as in ship.py.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';
import { WHEEL, MASTS } from '../places/wharf.js';

const { sin, cos, min, max, abs, PI, hypot, sqrt } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, here = p => new URL(p, import.meta.url).href;
export { BOW, STERN, WIDE, UP2, GATE, QUAY, RUN, SEAT, CAPTAIN, WHEEL, MASTS, width, floorOf, outline, berth, onShip, DECK } from '../places/wharf.js'; // the wood as numbers, also for the service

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
  // a mast right before the lens would fill the picture: then its triangles are folded up in the index (nothing extra to draw)
  const folds = MASTS.map(() => []); let hid = 0; for (const g of new Set(body.children.map(m => m.geometry))) { const X = g.index, P = g.attributes.position; if (!X) continue; for (let i = 0; i < X.count; i += 3) { const k = [0, 1, 2].map(j => X.getX(i + j)), n = MASTS.findIndex(([z, r]) => k.every(v => hypot(P.getX(v), P.getZ(v) - z) < r + 0.16 && P.getY(v) > -0.05)); if (n >= 0) folds[n].push([X, i, k]); } }
  const fold = (n, v) => { for (const [X, i, k] of folds[n] || []) { X.setX(i + 1, v ? k[0] : k[1]); X.setX(i + 2, v ? k[0] : k[2]); X.needsUpdate = true; } };
  pose(0); return {
    set mast(m) { if (m !== hid) folds.forEach((q, n) => { if ((m ^ hid) >> n & 1) fold(n, m >> n & 1); }); hid = m; }, get mast() { return hid; }, // which masts are away, one bit each: from far behind there can be two in a row
    group, near, body, sails, wheel, wings, make, M, rock, parts: n => pieces.parts(n), get turn() { return turn; }, get far() { return low.visible; },
    set calm(v) { still = v; }, set beat(v) { beat = v; }, set open(v) { open = v; }, get open() { return open; }, set steer(v) { want = v; }, set night(v) { if (abs(v - light) > 0.01) { light = v; M.glow.glow = 0.62 + 0.75 * v; } }, set reach(v) { off = v; },
    at([x, y, z]) { near.updateWorldMatrix(true, false); return near.localToWorld(seat.set(x, y, z)); }, // a place on board, in the world
    update(dt, t, c) { turn += clamp(want - turn, -1.6 * dt, 1.6 * dt); pose(t); if (c) { group.getWorldPosition(eye); const d = hypot(eye.x - c.x, eye.z - c.z), v = d > off + (low.visible ? 0 : 6); low.visible = v; near.visible = !v; } },
    dispose() { fold(hid, false); group.removeFromParent(); wood.dispose(); cloth.dispose(); M.glow.dispose?.(); },
  };
}
