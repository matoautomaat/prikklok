// WOLKENTUIN, the dark mountain: the Slag Yard, a round floor of black cinder with fire in its joints at the end of the long road (peak_road.js), and who works there: Warlord
// Ashyoke. Fetched by echo/peak.js when you come near. Where the floor and the heaps stand: YARD in places/peak.js.
//   const T = createYard(X, { tell, told, play })    T.lair: what combat/lair.js asks for (bellwater/wilds.js)    T.update(dt, room)    T.fighting    T.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { YARD } from '../places/peak.js';
import { createBed } from './keep/lava.js';
import { stoneOf, STREAMS, aside } from './peak_yard_art.js';
import { createWild } from './bellwater/wilds.js';
import { fresh, isStanding } from './rules/snow.js';
const { sin, cos, hypot, min } = Math;
export function createYard(X, { tell, told, play }) {
  const { C, w, ui, t } = X, me = X.me, g = C.guards.find(q => q.id === 'ashyoke'), group = new THREE.Group(); group.position.set(YARD.x, 0, YARD.z); group.name = 'yard'; group.userData.first = 3; /* the ground of a fight is no scenery: look.js shows it before all else, also while he stands up */
  const geo = stoneOf(w.tier === 'low'), bed = createBed(w.look, { x: YARD.x, y: -.1, z: YARD.z, r: YARD.r - .2, rivers: STREAMS }), stone = new THREE.Mesh(geo, w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide })); stone.receiveShadow = true; w.opens?.(stone, YARD.slag.map(a => ({ x: YARD.x + 15 * sin(a), y: 0, z: YARD.z + 15 * cos(a) }))); /* the rim too, when it stands between you and the lens */ group.add(stone); { const m = stone.material, own = m.clone(); own.userData = m.userData; own.onBeforeCompile = m.onBeforeCompile; own.customProgramCacheKey = m.customProgramCacheKey; stone.material = own; } /* a paint of its own: the next line is for these stones only */ const clear = aside(stone.material); bed.mesh.position.set(-YARD.x, 0, -YARD.z); group.add(bed.mesh); w.scene.add(group);
  let T = 0, dim = 1;
  const lord = createWild(X, { id: 'ashyoke', g, key: 'yoke', make: () => ({ update() {}, reset() {}, dispose() {} }), hold: () => (X.parts?.snow ? X.parts.snow.holds() : fresh(X.store?.state.tales?.snow, X.store?.now() ?? 0).key === 1), // while you hold the key of the cage above his yard
    needed() { const now = X.store?.now?.() ?? 0, s = fresh(X.store?.state.tales?.snow, now); return !s.key && !s.e && !isStanding(s, now); }, // Eira is in her cage and you have no key: he is there for you, however short ago you beat him
    notice() { play('growl', { vol: .9, pitch: .6, at: [g.x, 4, g.z], reach: 30 }); },
    won(r) { ui.say(r ? t('pk.ashyoke', { n: r.core || 0 }) : t('pk.notyet'), { icon: r ? 'crystal' : 'offline', ms: 4200 }); X.parts?.snow?.fell(r); } });
  return {
    lair: lord.lair, get fighting() { return lord.fighting; }, get body() { return lord.body; }, group,
    update(dt, room) {
      const d = hypot(me.x - YARD.x, me.z - YARD.z); T += dt; if (group.userData.first && T > 2 && !w.look.isWaiting?.(group)) delete group.userData.first; group.visible = !room && d < 90; clear.now(lord.fighting, me, dt); dim += ((lord.fighting ? .3 : 1) - dim) * min(1, dt * 2); bed.update(T, dim); /* in a fight the only fire on the floor is the one that hurts */ lord.update(dt);
    },
    dispose() { lord.dispose(); group.removeFromParent(); geo.dispose(); bed.dispose(); stone.material.dispose?.(); },
  };
}
