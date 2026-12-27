// WOLKENTUIN, the dark mountain: the Slag Yard, a round floor of black cinder with fire in its joints that hangs over the west edge, and who works there: Warlord
// Ashyoke. Fetched by echo/peak.js when you come near. Where the floor and the heaps stand: YARD in places/peak.js.
//   const T = createYard(X, { tell, told, play })    T.lair: what combat/lair.js asks for (bellwater/wilds.js)    T.update(dt, room)    T.fighting    T.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { YARD } from '../places/peak.js';
import { createBed } from './keep/lava.js';
import { stoneOf, STREAMS } from './peak_yard_art.js';
import { createWild } from './bellwater/wilds.js';
import { createGate } from './peak_gate.js'; // THE HORNED GATE
import { fresh } from './rules/snow.js';
const { sin, cos, PI, hypot, max, min, floor } = Math, TAU = PI * 2, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n));
// The rim of the turtle's shell stands up along the edge of the land. Where the yard goes out over it, it lies lower (as behind the mountain: peak_terrace.js).
function lower(scene) {
  const own = [], v = new THREE.Vector3(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P) continue; const was = []; back.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const d = hypot(v.x - YARD.x, v.z - YARD.z), k = 1 - min(1, max(0, d - YARD.r - 1.5) / 6); if (!k || v.x > -52.5 || v.y < -1.6) continue; was.push(i, P.getX(i), P.getY(i), P.getZ(i)); v.y += (-1.6 - v.y) * k * k * (3 - 2 * k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    if (!was.length) continue; P.needsUpdate = true; own.push(() => { for (let i = 0; i < was.length; i += 4) P.setXYZ(was[i], was[i + 1], was[i + 2], was[i + 3]); P.needsUpdate = true; });
  }
  return own;
}
export function createYard(X, { tell, told, play }) {
  const { C, w, ui, t } = X, me = X.me, g = C.guards.find(q => q.id === 'ashyoke'), group = new THREE.Group(); group.position.set(YARD.x, 0, YARD.z); group.name = 'yard';
  const geo = stoneOf(w.tier === 'low'), bed = createBed(w.look, { x: YARD.x, y: -.1, z: YARD.z, r: YARD.r - .2, rivers: STREAMS }), stone = new THREE.Mesh(geo, w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide })); stone.receiveShadow = true; w.opens?.(stone, YARD.slag.map(a => ({ x: YARD.x + 15 * sin(a), y: 0, z: YARD.z + 15 * cos(a) }))); /* the rim too, when it stands between you and the lens */ group.add(stone); bed.mesh.position.set(-YARD.x, 0, -YARD.z); group.add(bed.mesh); w.scene.add(group);
  const rim = lower(w.scene); let T = 0, dim = 1;
  const lord = createWild(X, { id: 'ashyoke', g, key: 'yoke', make: () => ({ update() {}, reset() {}, dispose() {} }), hold: () => (X.parts?.snow ? X.parts.snow.holds() : fresh(X.store?.state.tales?.snow, X.store?.now() ?? 0).key === 1), // while you hold the key of the cage above his yard
    notice() { play('growl', { vol: .9, pitch: .6, at: [g.x, 4, g.z], reach: 30 }); },
    won(r) { ui.say(r ? t('pk.ashyoke', { n: r.core || 0 }) : t('pk.notyet'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); X.parts?.snow?.fell(r); } });
  const horn = createGate(X, { tell, told, play, beaten: () => X.store?.state?.giants?.ashyoke?.n > 0, friend: () => !!lord.lair.lent(), fighting: () => lord.fighting });
  return {
    horn, lair: lord.lair, get fighting() { return lord.fighting; }, get body() { return lord.body; }, group,
    update(dt, room) {
      const d = hypot(me.x - YARD.x, me.z - YARD.z); T += dt; group.visible = !room && d < 90; dim += ((lord.fighting ? .3 : 1) - dim) * min(1, dt * 2); bed.update(T, dim); /* in a fight the only fire on the floor is the one that hurts */ lord.update(dt); horn.update(dt, room);
      if (!told('yard') && !room && d < 22 && me.y < 4 && me.y > -1) { tell('yard'); ui.say(t('pk.yard'), { icon: 'paw', ms: 3600 }); }
    },
    dispose() { horn.dispose(); lord.dispose(); group.removeFromParent(); geo.dispose(); bed.dispose(); stone.material.dispose?.(); for (const f of rim) f(); },
  };
}
