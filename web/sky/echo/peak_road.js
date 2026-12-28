// WOLKENTUIN, the dark mountain: THE LONG ROAD to Warlord Ashyoke as you see it, and what you do there: the rocks, the gates, the chain lift. Fetched by echo/peak.js
// when you come near the Horned Gate, which belongs to it. Ground and measures: places/peak_road.js; how the rocks go: peak_road_rules.js.
//   const T = createRoad(X, { tell, told, play, ride, yard })      T.update(dt, room)   T.near (for the button)   T.group   T.R   T.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { FORE, LAVA, CART, overGulf, nextOnRoad, backOnRoad } from '../places/peak_road.js';
import { OLDSLAG } from '../places/peak.js';
import { doorTo } from './peak_door.js';
import { createLiftRide } from './peak_liftride.js';
import { createGround } from './peak_ground.js';
import { dressRoad } from './peak_road_look.js'; // his fortress far away, the sea of lava, the gates and every piece of the road
import { createRocks, behind, placeOf, SLOW, createCall } from './peak_road_rules.js';
import { createGate } from './peak_gate.js'; // THE HORNED GATE
import { fresh } from './rules/snow.js';
const { sin, cos, PI, hypot, max, min, abs, atan2, floor } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n));
// The rim of the turtle's shell stands up along the edge of the land. Where the old yard goes out over it, it lies lower (as behind the mountain: peak_terrace.js).
function lower(scene) {
  const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P) continue; const was = []; back.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const d = hypot(v.x - FORE.x, v.z - FORE.z), k = 1 - min(1, max(0, d - FORE.r - 1.5) / 6); if (!k || v.x > -52.5 || v.y < -1.6) continue; was.push(i, P.getX(i), P.getY(i), P.getZ(i)); v.y += (-1.6 - v.y) * k * k * (3 - 2 * k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    if (!was.length) continue; P.needsUpdate = true; own.push(() => { for (let i = 0; i < was.length; i += 4) P.setXYZ(was[i], was[i + 1], was[i + 2], was[i + 3]); P.needsUpdate = true; });
  }
  return own;
}
// ------------------------------------------------------------------ the picture. For now plain blocks; the look comes piece by piece, by the name of the part
const TINT = { pillar: 0x5a5660, rest: 0x6d6468, sink: 0x8a7a62, court: 0x57505a, hall: 0x57505a, wall: 0x37323c, ridge: 0x322d38, beam: 0x6a6670, plate: 0x6a6670, middle: 0x3b3640, bridge: 0x6d6468, heap: 0x3a3338, cart: 0x8a5f34, boat: 0x7a6a5a, press: 0x4a4450, rock: 0x8c8690, gate: 0x7d3a26 };
function builder() { const P = [], N = [], C = [], c = new THREE.Color(), M = new THREE.Matrix4(); return {
  add(g, x, y, z, yaw, col, dim = 1) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(M.makeRotationY(yaw).setPosition(x, y, z)); const p = g.attributes.position, n = g.attributes.normal; c.set(col).multiplyScalar(dim); for (let i = 0; i < p.count; i++) { const k = n.getY(i) > .7 ? 1.12 : .8; P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r * k, c.g * k, c.b * k); } g.dispose(); },
  get n() { return P.length / 3; }, done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; },
}; }
const shape = (s, h = s.h) => (s.kind === 'cyl' ? new THREE.CylinderGeometry(s.r, s.r * .94, h, s.r > 2.4 ? 14 : 9) : new THREE.BoxGeometry(s.hx * 2, h, s.hz * 2));
function dunes(road, B) { // the cinder road: squares of a metre and a half, its edge drawn in to where it ends
  const D = 1.5, col = [0x3f3940, 0x474045, 0x38333a, 0x4c4448], at = (x, z) => { let d = road.sd(x, z); if (d > 0) { const e = .05, gx = (road.sd(x + e, z) - road.sd(x - e, z)) / (2 * e), gz = (road.sd(x, z + e) - road.sd(x, z - e)) / (2 * e); x -= gx * d; z -= gz * d; } return [x, road.top(x, z), z]; }, P = [], N = [], C = [], c = new THREE.Color(), tri = (a, b, d, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1; if (l < 1e-3) return; c.set(k); for (const q of [a, b, d]) { P.push(...q); N.push(n[0] / l, n[1] / l, n[2] / l); C.push(c.r, c.g, c.b); } };
  for (let x = road.x0 - 1; x < road.x1 + 1; x += D) for (let z = road.z0 - 1; z < road.z1 + 1; z += D) { const q = [[x, z], [x, z + D], [x + D, z + D], [x + D, z]]; if (!q.some(p => road.sd(...p) < 0)) continue; if (q.some(p => road.sd(...p) > D * 1.5)) continue; const [a, b, d, e] = q.map(p => at(...p)), k = col[floor(some(x * 3.1 + z * 7.7) * 4)]; tri(a, b, d, k); tri(a, d, e, k); for (const [f, g] of [[a, b], [b, d], [d, e], [e, a]]) if (abs(road.sd(f[0], f[2])) < .12 && abs(road.sd(g[0], g[2])) < .12) { const F = [f[0], -2.4, f[2]], G = [g[0], -2.4, g[2]]; tri(f, F, G, 0x2a2528); tri(f, G, g, 0x2a2528); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); void B; return g;
}
export const within = (i, me, G) => me.x < G[i].x - .3 || i === 0 && me.x < -190 && me.z < -12; // behind gate 2 (the forge and the hall) or gate 3 (the last bridge and his yard)
export function createRoad(X, { tell, told, play, ride, yard = () => null }) {
  const { C, w, ui, t, store } = X, me = X.me, p = X.p, cow = C.cow, group = new THREE.Group(), own = []; group.name = 'cowroad'; const turn = () => { group.userData.first = me.x < -58 ? 1 : -.5; }; turn(); /* look.js: on the road what you stand on comes first; at the Horned Gate and in the camp the gate, the guards and the ground come first, and the road after everybody */ w.scene.add(group);
  const stone = w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide }); own.push(stone); const mesh = g => { const m = new THREE.Mesh(g, stone); m.receiveShadow = true; group.add(m); own.push(g); return m; };
  const cinder = createGround(w.look), ground = g => { const m = mesh(cinder.lay(g)); m.material = cinder.paint; return m; }; own.push(cinder); // what you walk on: ash, with cracks that glow
  const rim = lower(w.scene);
  const plain = []; // the plain blocks: they go when the look is there
  { const B = builder(); OLDSLAG.forEach(([q, i]) => { const h = 1.7 + .5 * sin(i * 2.7); B.add(new THREE.DodecahedronGeometry(1.45, 0), FORE.x + (FORE.r - .5) * sin(q), h - 1.1, FORE.z + (FORE.r - .5) * cos(q), i, TINT.heap); }); plain.push(mesh(B.done())); }
  { const B = builder(); B.add(new THREE.CylinderGeometry(FORE.r, FORE.r * .94, 1.6, 14), FORE.x, -.8, FORE.z, 0, 0x413a41); ground(B.done()); }
  ground(dunes(cow.road));
  // what stands still, a mesh for every stretch, so that what lies behind you is not drawn; what moves, each on its own
  const still = new Map(), movers = []; for (const { what, s } of cow.parts) { if (what === 'road') continue; if (s.move || what === 'gate') { const B = builder(); B.add(shape(s), 0, -s.h / 2, 0, 0, TINT[what]); const m = mesh(B.done()); m.name = what; m.castShadow = true; movers.push({ what, s, m }); continue; }
    const k = s.x > -145 ? 'road' : s.z > 24 && s.x > -200 ? 'court' : s.x > -196 ? 'cross' : s.z > -18 ? 'forge' : 'hall', B = still.get(k) || still.set(k, builder()).get(k); if (what === 'heap') B.add(new THREE.DodecahedronGeometry(1.4, 0), s.x, s.y - 1.05, s.z, s.x, TINT.heap); else B.add(shape(s), s.x, s.y - s.h / 2, s.z, 0, TINT[what]); }
  { const B = still.get('court'); for (const r of cow.rocks) { const b = r.gate ? still.get('hall') : B, l = abs(r.to) + 1.2, m = r.to / 2; b.add(new THREE.BoxGeometry(r.ax === 'x' ? l : .7, .04, r.ax === 'z' ? l : .7), r.x + (r.ax === 'x' ? m : 0), .02, r.z + (r.ax === 'z' ? m : 0), 0, 0x241f28); const e = r.to + (r.to < 0 ? -1.2 : 1.2); b.add(new THREE.BoxGeometry(2.7, .06, 2.7), r.x + (r.ax === 'x' ? e : 0), .03, r.z + (r.ax === 'z' ? e : 0), 0, 0xe0702a); } }
  for (const [k, B] of still) { const m = mesh(B.done()); m.name = 'cow ' + k; plain.push(m); }
  { const B = builder(); for (const h of C.hazards) if (h.cow) B.add(new THREE.BoxGeometry(1.6, 1.6, 1.6), h.x, h.y - h.L, h.z, 0, TINT.press); const v = cow.chain; B.add(new THREE.BoxGeometry(.3, v.L, .3), v.x, v.y - v.L / 2, v.z, 0, TINT.press); plain.push(mesh(B.done())); }
  const hot = new THREE.MeshBasicMaterial({ color: 0xd9541c }), pool = new THREE.PlaneGeometry(186, 132); pool.rotateX(-PI / 2); own.push(hot, pool); const lava = new THREE.Mesh(pool, hot); lava.position.set(-177, LAVA, -4); lava.name = 'cow lava'; group.add(lava);
  // ---- the look, piece by piece; until it is there, and if it never comes, the plain blocks stand
  let dress = null, since = 0; dressRoad(X, { cow, group, slag: OLDSLAG.map(([q, i]) => [FORE.x + (FORE.r - .5) * sin(q), 0, FORE.z + (FORE.r - .5) * cos(q), i]), pack: () => horn.pack }).then(q => { if (gone) return q.dispose(); dress = q; turn(); since = T; /* its paint is new: ground first, again */ lava.visible = false; for (const m of plain) m.visible = false; for (const { m } of movers) m.visible = false; }).catch(e => console.warn('sky: the look of the long road', e?.message));
  function pose(T, dt) {
    for (const { s, m, what } of movers) { m.position.set(s.cx ?? s.x, s.cy ?? s.y, s.cz ?? s.z); if (what === 'gate') { const g = cow.gates.find(q => q.s === s); g.k = min(1, max(0, (g.k ?? (s.gone ? 1 : 0)) + (s.gone ? .012 : -.05))); m.position.y = s.y - 9 * g.k * .92; m.visible = g.k < 1 && !dress; } }
    chairs?.mates(mates()); dress?.update(T, dt, R, chairs?.bowls, !!chairs?.on);
  }

  const chairs = ride ? createLiftRide({ p, lift: cow.lift, hop: ride, play }) : null; // the chain lift: a short ride (peak_liftride.js)
  // ------------------------------------------------------------ what you did, and who else is here
  const R = createRocks(cow), snow = () => fresh(store?.state?.tales?.snow, store?.now?.() ?? 0), mates = () => { const l = []; for (const F of X.friends?.()?.figs?.values?.() || []) if (F.o?.x != null) l.push({ id: F.P?.id, x: F.o.x, y: F.o.y, z: F.o.z }); return l; };
  const fights = () => !!yard()?.lair.lent() || !!X.friends?.()?.foes?.all?.some?.(f => f?.id === 'ashyoke' || f?.boss === 'ashyoke'); // a friend fights him: the way is open for you
  const guest = () => { const s = snow(); return s.key === 1 || s.e === 1; }; // who holds the key of the cage, or has her along, has been there already: nobody is locked in or out
  if (told('cow1')) R.open(0, true); if (told('cow2')) R.open(1, true); const lift = () => told('cow2') || guest() || fights();
  const horn = createGate(X, { tell, told, play, beaten: () => store?.state?.giants?.ashyoke?.n > 0, friend: fights, fighting: () => !!yard()?.fighting });
  const at = r => { const q = placeOf(r); return [q.x, 1, q.z]; }; let near = null, T = 0, quiet = 0, noise = 0, grip = null, named = false, was = p.dead > 0;
  function news() {
    for (const h of R.heard.splice(0)) {
      if (h.k === 'mouth') { play('land_stone', { vol: 1, at: at(h.rock), reach: 30 }); const q = placeOf(h.rock); w.fx?.burst?.('dust', q.x, .2, q.z, { n: 9, scale: 1.8 }); X.feel?.tick?.(24); }
      if (h.k === 'side' || h.k === 'block') { const q = placeOf(h.rock); play('land_stone', { vol: .5, pitch: .75, at: at(h.rock), reach: 20 }); w.fx?.burst?.('dust', q.x, .1, q.z, { n: 4, scale: 1 }); X.feel?.tick?.(12); }
      if (h.k === 'side' && T > quiet) { quiet = T + 6; ui.say(t('pk.rock.side'), { icon: 'paw', ms: 2600 }); }
      if (h.k === 'block' && T > quiet) { quiet = T + 6; ui.say(t(h.rock.duo ? 'pk.two.wait' : 'pk.rock.block'), { icon: 'paw', ms: 2600 }); }
      if (h.k === 'open') { play('hornleaf', { vol: 1, at: [cow.gates[h.gate].x, 2, cow.gates[h.gate].z], reach: 40 }); tell('cow' + (h.gate + 1)); ui.say(t(h.gate ? 'pk.gate3' : 'pk.gate2'), { icon: 'paw', ms: 3600 }); if (h.gate) { home(); setTimeout(() => { if (!gone) ui.say(t('pk.chain'), { icon: 'rope', ms: 4200 }); }, 5200); } }
    }
  }
  // ---- your animal at the other rock: it trots there and pushes as long as you stay
  let pal = null, gone = false; const first = () => X.pack?.()?.list?.find?.(o => o.B?.body && !o.taken) || null;
  function send() { const o = first(); if (!o) { ui.say(t('pk.two.friend'), { icon: 'paw', ms: 3600 }); return true; } if (!X.pack().ride(o.id)) return false; const q = o.B.root.position; pal = { o, x: q.x, z: q.z, yaw: 0, ready: false }; o.B.mood?.('happy'); return true; }
  const call = createCall(send); // pressed while it is still on its way back to you (you fell with it): it goes as soon as it can
  function home() { if (!pal) return; const { o } = pal; pal = null; o.B?.walk?.(0); X.pack?.()?.ride(); }
  function trot(dt) {
    if (!pal) return; const { o } = pal, far = hypot(me.x - cow.hall.x, me.z - cow.hall.z); if (!o.B?.root || far > 17 || me.y > 4 || R.done[1] || X.war?.()) return home();
    const two = R.rocks.filter(r => r.duo), mine = two.reduce((a, b) => (abs(placeOf(a).z - me.z) < abs(placeOf(b).z - me.z) ? a : b)), r = R.pet || two.find(q => q !== mine), b = behind(r, .55), side = (pal.z - cow.hall.z) * (r.z - cow.hall.z) > 0; // round the end of the wall in the middle
    const to = side ? b : pal.x < -198.9 ? { x: -197.6, z: pal.z } : { x: -197.6, z: r.z }, dx = to.x - pal.x, dz = to.z - pal.z, d = hypot(dx, dz), v = pal.ready ? SLOW * 1.4 : 4.6, k = min(d, v * dt); if (d > .02) { pal.x += dx / d * k; pal.z += dz / d * k; }
    if (side && d < .3) pal.ready = true; const push = pal.ready && r.on > 0, want = pal.ready ? (r.to < 0 ? -PI / 2 : PI / 2) : atan2(dx, dz); let a = want - pal.yaw; a -= TAU * Math.round(a / TAU); pal.yaw += a * min(1, dt * 8); o.B.place(pal.x, 0, pal.z, pal.yaw); o.B.walk(pal.ready ? (push ? .5 : 0) : 1, pal.ready ? SLOW : 4.6);
  }
  const offer = (id, q, r, icon, key, use, name) => { const d = hypot(p.x - q.x, p.z - q.z); if (d > r || abs(p.y - (q.y || 0)) > 2.4 || near && near.d < d) return; near = { id: 'cow.' + id, d, x: q.x, z: q.z, icon, label: t(key), name, use }; };
  const hint = (k, key, x, z, r, ms = 4200) => { if (!told(k) && hypot(me.x - x, me.z - z) < r) { tell(k); ui.say(t(key), { icon: 'paw', ms }); } };
  return {
    group, R, horn, get riding() { return !!chairs?.on; }, hands(r) { chairs?.hands(r); }, pose(o) { chairs?.pose(o); }, stop() { chairs?.stop(); }, get near() { return near; }, get pal() { return pal; }, get grip() { return grip; }, get open() { return R.done; }, lift,
    get next() { return nextOnRoad(me, lift()); }, door: to => doorTo(me, to, C.horn.wicket.gone), back: to => backOnRoad(me, to, lift()) || doorTo(me, to, C.horn.wicket.gone), // for a marker or a quest line
    update(dt, room) {
      T += dt; if (group.userData.first) { if (T > since + 2 && !w.look.isWaiting?.(group)) delete group.userData.first; else turn(); } horn.update(dt, room); group.visible = !room && me.x < 0; near = null; if (guest() || fights()) for (const g of cow.gates) g.s.gone = true; else cow.gates.forEach((g, i) => { if (R.done[i]) return; if (within(i, me, cow.gates)) g.s.gone = true; else if (g.s.gone && abs(me.x - g.x) > 3) g.s.gone = false; }); // from the inside a gate always opens: another phone does not know what you opened, and her time may run out on the way
      if (me.x < -160 && !room) { const l = mates(); R.update(dt, p, { stick: X.stick, others: l, pet: !!pal?.ready }); trot(dt); news(); grip = R.push; if (grip != null && R.rocks.some(r => r.duo && r.on > 0)) { const g = cow.gates[1], d = atan2(g.x - p.x, g.z - p.z) - grip; grip += max(-.3, min(.3, atan2(sin(d), cos(d)) * .7)); } /* upright the gate they open would lie beyond the edge of the picture */ const on = R.rocks.find(r => r.on); if (on && (noise -= dt) < 0) { noise = .55; play('land_stone', { vol: .35, pitch: .6, at: at(on), reach: 24 }); const q = placeOf(on); w.fx?.burst?.('dust', q.x, .08, q.z, { n: 3, scale: 1 }); }
        const alone = !R.done[1] && !pal && R.how === 'pet' && hypot(me.x - cow.hall.x, me.z - cow.hall.z) < 14 && !l.some(o => hypot(o.x - cow.hall.x, o.z - cow.hall.z) < 14); call.update(dt, alone); if (alone && p.ground && !pal && !call.waits) for (const r of R.rocks) if (r.duo) offer('pair', { ...behind(r) }, 2.6, 'paw', 'pk.two.pet', call.ask);
      } else { grip = null; if (pal) home(); }
      if (!chairs?.on && p.ground && lift() && ride) { const { low, high } = cow.lift, go = way => () => { if (chairs) chairs.go(way); }; offer('up', low, 2.2, 'rope', 'pk.chaingo', go('up')); offer('down', high, 2.2, 'rope', 'pk.chaingo', go('down')); }
      if (group.visible) pose(X.W?.t ?? T, dt);
      if (!named && !room && me.x < -88) { named = true; ui.place?.(t('pk.roadname')); }
      if (room || me.y > 8 || me.y < -1) return; hint('yard', 'pk.yard', FORE.x, FORE.z, 13); hint('road', 'pk.road', CART.x, CART.z, 9); if (!cow.gates[0].s.gone) hint('rocks', 'pk.rocks', cow.court.x, cow.court.z, 11); if (!cow.gates[1].s.gone) /* open already: nothing to explain */ hint('two', 'pk.two', cow.hall.x, cow.hall.z, 11);
      if (p.dead > 0 && !was && overGulf(p.x, p.z) && !told('lava')) { tell('lava'); ui.say(t('pk.lava'), { icon: 'paw', ms: 2600 }); } was = p.dead > 0;
    },
    dispose() { gone = true; home(); horn.dispose(); R.free(); dress?.dispose(); group.removeFromParent(); for (const o of own) o.dispose?.(); for (const f of rim) f(); },
  };
}
