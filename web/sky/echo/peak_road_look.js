// WOLKENTUIN, the dark mountain: how THE LONG ROAD to Warlord Ashyoke looks. Every piece lies on the part of the road with the same place (C.cow.parts, places/peak_road.js);
// what moves reads the live place of its part. The pieces: art/sky/forge/cowroad.py; the camps of the Mooguards are made of the pieces of the Horned Gate (horngate.py).
//   const D = await dressRoad(X, { cow, group, slag, pack })      D.update(t, dt, R)      D.dispose()          slag: heaps round the old yard; pack(): the pieces of the Horned Gate once they are there
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createFarFortress, roadPaint, HIS_PLACE } from './cowroad_far.js';
import { CART, LAVA, LINE } from '../places/peak_road.js';
import { together } from './peak_gate.js';
const { PI, abs, max, min, round, ceil, hypot, atan2 } = Math, ease = k => k * k * (3 - 2 * k), WALL = 5.8;
const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
const at = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => { O.position.set(x, y, z); O.rotation.set(0, yaw, 0); O.scale.set(sx, sy, sz); O.updateMatrix(); return O.matrix.clone(); };
const stretch = (x, z) => (x > -84 ? 'yard' : x > -145 ? 'road' : z > 24 && x > -200 ? 'court' : x > -196 ? 'cross' : z > -18 ? 'forge' : 'hall'); // one thing to draw for each: what lies behind you is not drawn

// A camp: [piece, along the road (which point of LINE), beside it, turn]. They stand where the heaps are, never in the way
const CAMPS = [['outpost', 0, 6.6, 0], ['outpost', 0, -6.6, 0], ['banner', 2, 5.4, PI], ['rack', 5, -5.6, 0], ['heap', 5.5, -5.6, 1], ['brazier', 4.6, -5.4, 0], ['banner', 6, 5.6, PI], ['brazier', 7.4, 5.4, 0], ['rack', 7, 5.8, PI]];
const HOLD = [['brazier', -179.4, 27.9, 0], ['brazier', -197, 42.6, 0], ['banner', -181.6, 27.4, 0], ['rack', -179, 30.6, -PI / 2], ['brazier', -197.4, -39.4, 0], ['brazier', -197.4, -20.6, 0], ['heap', -196.6, -30, 0], ['rack', -207, -40, 0]]; // along the walls of the court and the hall

const AWAY = ['yard', 'road', 'cross']; // the stretches that lie behind the walls of the hall when you are in his yard
// Everything here opens round you, and what comes right before the lens (a rock you walk round, a wall behind you) goes away wholly instead of staying as a ghost
const clear = (w, m) => { w.dissolve?.(m); w.thin?.(m, '3.0', '4.6', false, true); return m; };

export async function dressRoad(X, { cow, group, top = group, slag = [], pack = () => null }) {
  const { C, w } = X, me = X.me, low = w.tier === 'low', less = low || w.tier === 'medium', F = await createFarFortress(w.look, HIS_PLACE), G = F.models, paint = clear(w, roadPaint(G, LAVA)), own = [paint], geo = n => G.geo(n, low); top.add(F.group); /* this one stands in the places of the world */
  const lots = {}, lay = (n, x, y, z, ...m) => { (lots[stretch(x, z)] ||= []).push([n, at(x, y, z, ...m)]); };
  const solid = (g, p = paint) => { const m = new THREE.Mesh(g, p); m.castShadow = m.receiveShadow = true; group.add(m); if (p !== paint) w.opens?.(m); return m; };
  const many = (n, l) => { const m = new THREE.InstancedMesh(geo(n), paint, l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'cow ' + n; group.add(m); own.push(m); return m; };
  // ---- what stands still
  const inner = s => (s.z > 0 ? cow.court : cow.hall);
  for (const [i, { what, s }] of cow.parts.entries()) {
    if (what === 'pillar') lay('pillar', s.x, s.y, s.z, i * 1.3, s.r, 1, s.r);
    if (what === 'rest') s.r ? lay('rest', s.x, s.y, s.z, i, s.r, 1, s.r) : lay('rest', s.x, s.y, s.z, 0, s.hx * 1.08, 1, s.hz * 1.1);
    if (what === 'heap') lay('heap', s.x, s.y - 1.55, s.z, i * 2.1, .40 + .05 * (i % 3), .74, .42);
    if (what === 'cart') lay('cart', s.x, s.y - 1.3, s.z, CART.yaw);
    if (what === 'beam') lay('beam', s.x, s.y, s.z, 0, s.hx / 1.8, 1, s.hz / 4.4);
    if (what === 'plate') { lay('tile', s.x, s.y, s.z); lay('press_frame', s.x, s.y, s.z); }
    if (what === 'ridge') lay('ridge', s.x, s.y - 11, s.z, PI / 2 + (i % 2 ? PI : 0), 1.04, 1, 1.1);
    if (what === 'middle') { lay('middle', s.x, s.y - 2.6, s.z, 0, s.hx / 6.8, 1, 1); w.opens?.(new THREE.Group(), Array.from({ length: 9 }, (_, k) => ({ x: s.x + s.hx * (k / 4 - 1), y: 0, z: s.z }))); } // the lens goes past it: between the two of you it opens round you
    if (what === 'bridge') lay('bridge', s.x, s.y, s.z, 0, s.hx / 7.5, 1, 1);
    if (what === 'court' || what === 'hall') for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) lay('tile', s.x + s.hx * (a - 1.5) / 2, 0, s.z + s.hz * (b - 1) / 1.5, 0, s.hx / 8, 1, s.hz / 5.25);
    if (what === 'wall') { // the walls beside a gate are the gate itself
      const q = inner(s), side = s.hz > s.hx; if (side && s.x < q.x) continue; const L = 2 * max(s.hx, s.hz) + (side ? 0 : 1.2), n = max(1, round(L / WALL)), yaw = side ? (s.x > q.x ? -PI / 2 : PI / 2) : s.z > q.z ? PI : 0;
      for (let k = 0; k < n; k++) { const d = L * ((k + .5) / n - .5); lay('court_wall', s.x + (side ? 0 : d), s.y - 9, s.z + (side ? d : 0), yaw, L / n / WALL, 1, 1); } }
  }
  for (const [x, y, z, i] of slag) lay('heap', x, y, z, i * 1.7, .46, .8, .44);
  lay('court_wall', cow.court.x - cow.court.hx, 0, 26.6, PI / 2, .55, 1, 1); // from the corner to the second gate
  for (const r of cow.rocks) { const l = abs(r.to), n = ceil((l - 1.25) / 4), k = (l - 1.25) / n, d = r.to < 0 ? -1 : 1, x = r.ax === 'x' ? d : 0, z = r.ax === 'z' ? d : 0, yaw = atan2(x, z), up = .07 + .012 * (r.id === 'b') + .006 * (r.id === 'a'); // the track burns towards the goal
    for (let i = 0; i < n; i++) lay('groove', r.x + x * k * (i + .5), up, r.z + z * k * (i + .5), yaw, 1, 1, k / 4); lay('goal', r.x + x * l, .07, r.z + z * l, yaw);
    if (!r.gate) lay('mouth', r.x + x * (l + 2), 0, r.z + z * (l + 2), yaw + PI); }
  for (const h of C.hazards) if (h.cow) lay('hammer_frame', h.x, h.y - 8, h.z);
  const [g2, g3] = cow.gates; lay('gate2', g2.x, 0, g2.z, PI / 2); lay('gate3', g3.x, 0, g3.z, PI / 2);
  const SHADE = 30; /* metres: a shadow further away is not in the picture of the light */ const still = {}, afar = {}, whole = (k, light) => { const g = together(lots[k].map(([n, m]) => [G.geo(n, light), m])), m = solid(g); own.push(g); if (w.tier !== 'high') g.userData.shade = .4; /* unseen.js */ m.name = 'cow look ' + k + (light && !low ? ' afar' : ''); return m; };
  for (const k in lots) { still[k] = whole(k, low); if (low) continue; const m = whole(k, true); m.visible = false; m.geometry.computeBoundingBox(); afar[k] = { m, b: m.geometry.boundingBox, on: false }; } // a stretch you are not near is drawn in its light form
  // ---- what moves
  const hung = (n, g, [x, y, z], turn = 0) => { const m = solid(geo(n)), h = new THREE.Group(); h.position.set(g.x, 0, g.z); h.rotation.y = PI / 2; h.add(m); group.add(h); m.position.set(x, y, z); m.rotation.z = turn; return m; };
  const door = hung('gate2_door', g2, G.at.gate2_door), wheel = hung('gate2_wheel', g2, G.at.gate2_wheel), up = G.at.gate2_door[1], left = hung('gate3_door', g3, [-1.35, 0, -.4]), right = hung('gate3_door', g3, [1.35, 6, -.4], PI);
  const live = what => cow.parts.filter(q => q.what === what).map(q => q.s), sets = [['rock', live('rock'), s => at(s.cx ?? s.x, (s.cy ?? s.y) - 2.1, s.cz ?? s.z)], ['boat', live('boat'), s => at(s.cx ?? s.x, s.cy ?? s.y, s.cz ?? s.z)], ['sink', live('sink'), s => at(s.cx ?? s.x, s.cy ?? s.y, s.cz ?? s.z, s.x)], ['press', live('press'), s => at(s.cx ?? s.x, (s.cy ?? s.y) - s.h, s.cz ?? s.z)]].map(([n, l, f]) => ({ m: many(n, l), l, f }));
  const rams = C.hazards.filter(h => h.cow), ram = many('hammer', rams), v = cow.chain, chain = solid(geo('chain')); chain.position.set(v.x, v.y, v.z); chain.scale.y = v.L / 9.4;
  const lift = cow.lift, bowl = solid(geo('lift')); bowl.name = 'cow bowl'; const veil = { x: 0, y: -99, z: 0 }; w.opens?.(new THREE.Group(), [veil]); /* while you ride, a chain between the lens and you opens (world.js: posts) */ const swing = l => { const q = me.x < -140 ? l?.high || lift.high : l?.low || lift.low; bowl.position.set(q.x, (q.y || 0) + .1, q.z); bowl.rotation.y = q.turn || 0; bowl.visible = hypot(me.x - q.x, me.z - q.z) < 90; }; swing(); // the bowl on its chains: of the two you see the one on your side, and it moves when you ride (peak_liftride.js)
  // ---- the camps, as soon as the pieces of the Horned Gate are there
  let camp = false; const camped = {}; function camps() { const P = pack(); if (!P) return; camp = true; const by = {}; const put = (n, x, y, z, yaw) => (by[stretch(x, z)] ||= []).push([P.geo(n, true), at(x, y, z, yaw)]);
    for (const [n, i, side, turn] of CAMPS) { const a = LINE[Math.floor(i)], b = LINE[min(LINE.length - 1, Math.floor(i) + 1)], k = i % 1, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, q = [x + nx * side, z + nz * side]; put(n, q[0], cow.road.top(...q), q[1], atan2(-nx * side, -nz * side) + (turn === PI ? 0 : turn)); }
    for (const [n, x, z, yaw] of HOLD) put(n, x, 0, z, yaw);
    for (const k in by) { const g = together(by[k]), m = solid(g, P.paint); own.push(g); m.name = 'cow camp ' + k; camped[k] = m; if (rest[1] && AWAY.includes(k)) m.visible = false; } }
  // ---- the sky round him: the clouds before him bow down, and in his yard no land hangs beside his head
  const lands = w.scene.children.filter(o => /^far_/.test(o.name)); w.look.part?.([...lands, ...F.calm]); let lonely = false, turned = 0;
  // on a light phone what you cannot see from here is left out: the legs of the turtle lie under the sea of lava; from his yard its head, its shell and the first stretches lie behind the walls of the hall
  const beast = less ? ['lt_limbs', 'lt_head', 'lt_shell'].map(n => w.scene.getObjectByName('turtle')?.getObjectByName(n)) : [], rest = [false, false], hush = (i, on) => { if (on === rest[i]) return; rest[i] = on; for (const o of i ? beast.slice(1) : beast.slice(0, 1)) if (o) o.visible = !on; if (i) for (const k of AWAY) for (const m of [still[k], camped[k]]) if (m) m.visible = !on; };
  return {
    far: F, still,
    update(t, dt, R, bowls, riding = false) {
      swing(bowls); const eye = w.camera.position; veil.x = (eye.x + me.x) / 2; veil.z = (eye.z + me.z) / 2; veil.y = riding ? me.y : -99;
      F.update(t); if (!camp) camps(); const k = ease(g2.k ?? 0), q = ease(g3.k ?? 0); door.position.y = up + 5.6 * k; if (R.done[0]) turned += dt * .7; wheel.rotation.z = turned; // the lava turns the wheel, the wheel lifts the door
      left.position.x = -1.35 - 2.6 * q; right.position.x = 1.35 + 2.6 * q;
      for (const { m, l, f } of sets) { l.forEach((s, i) => m.setMatrixAt(i, f(s))); m.instanceMatrix.needsUpdate = true; m.visible = me.x < -120; }
      rams.forEach((h, i) => { O.position.set(h.x, h.y, h.z); O.rotation.set(0, 0, h.ang(t)); O.scale.set(1, 1, 1); O.updateMatrix(); ram.setMatrixAt(i, O.matrix); }); ram.instanceMatrix.needsUpdate = true; ram.visible = me.x < -150; chain.rotation.x = v.ang(t);
      const on = me.x < g3.x - .5; if (on !== lonely) { lonely = on; F.alone(lands, on); }
      if (less) { hush(0, me.x < -116); hush(1, me.x < g3.x - 3); }
      for (const k in afar) { const q = afar[k], d = hypot(max(q.b.min.x - me.x, 0, me.x - q.b.max.x), max(q.b.min.z - me.z, 0, me.z - q.b.max.z)), out = rest[1] && AWAY.includes(k) || less && k === 'hall' && d > (q.off ? 114 : 120); q.off = out; q.on = d > (q.on ? 5 : 7); still[k].visible = !out && !q.on; q.m.visible = !out && q.on; q.m.castShadow = d < SHADE; }
    },
    dispose() { hush(0, false); hush(1, false); if (lonely) F.alone(lands, false); w.look.part?.(lands); F.dispose(); for (const o of own) o.dispose?.(); },
  };
}
