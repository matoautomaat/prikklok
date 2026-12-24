// WOLKENTUIN, the home world: the great lion turtle under all the isles (assets/homeshell.pack, art/sky/homeshell.py). A bowl of great plates deep
// below you, its rim far out, and beyond that a head that looks round and blinks, four paws that paddle very slowly, and a tail.
//   const H = await createHomeShell({ T, look, pieces, at }) -> { group, face, update(dt, t, me), look(turn, nod, seconds), close(s), gaze, rise(k), dispose }
// at: 1 = it is there, 0 = it comes up out of the clouds. T: createTurtles (turtles.js), for its paint and its living body. It carries the isles as they are: nothing of it can be stood on or bumped into, and all of it lies
// deeper than the height where you are lost (-30) as far as you can fall. Six things to draw: the shell, the head, the limbs (one skin that bends), the mane, the eyes and the clouds round its paws.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

const S = 8, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = u => u * u * (3 - 2 * u);
// its plates wear the paint of the great shell (scute.webp). The middle in the world, the way it looks (0 = +x), half its length and width: the same numbers as in homeshell.py
export const PLACE = { x: 20, y: 0, z: -8, yaw: -Math.PI / 2 + 0.1, hl: 182, hw: 152 };
const BACK = 1.05; // how far it can turn its face to you
export const NECK = { x: 178, y: -50, z: 0, k: 2.1, lift: 0.36 }; // where the neck comes out, the size of the head, and how it is held up
export const LEGS = [[126, -66.5, 134, -0.98, 0.32, 2.4, 1], [126, -66.5, -134, 0.98, 0.32, 2.4, -1], [-132, -57, 130, -2.2, 0.28, 2.05, 1], [-132, -57, -130, 2.2, 0.28, 2.05, -1]]; // shoulder, yaw, roll, size, side
const TAIL = [-181, -61, 0, 2.6];

// which way its face goes to see somebody there: they are always behind it, so it looks over the shoulder on their side
export function glance(me, p = PLACE) { const dx = me.x - p.x, dz = me.z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = dx * c - dz * s - NECK.x, z = dx * s + dz * c, a = Math.atan2(-z, x); return clamp(a, -BACK, BACK); }

export async function createHomeShell({ T, look, pieces, at = 0 }) {
  await pieces.add('homeshell', {}, false); if (!pieces.has('hs_shell')) throw new Error('homeshell: empty');
  const group = new THREE.Group(); group.name = 'homeshell'; group.position.set(PLACE.x, PLACE.y, PLACE.z); group.rotation.y = PLACE.yaw;
  const hazeOf = { id: 'home', value: { value: new THREE.Vector4(60, 900, -21, -88) } };
  const shell = new THREE.Mesh(pieces.parts('hs_shell')[0].geometry, T.haze(T.M.scute || T.M.shell, hazeOf)); shell.scale.setScalar(S * 2); shell.name = 'shell'; group.add(shell);
  // the animal: the same living body as the other turtles (turtle_body.js), more than twice as large and even slower
  const body = T.B.make({ level: 'm', veil: hazeOf, puffs: true, seed: 5, spec: { brush: false, neck: [NECK.x, NECK.y, NECK.z, NECK.k, NECK.lift], legs: LEGS, tail: TAIL, pace: 0.34, turn: BACK, trunk: false } }); group.add(body.group);

  let up = at ? 1 : 0, sunk = 0, until = 5, gone = false;
  const api = { group, shell, body, size: 2, bones: body.bones, place: PLACE, face: { x: PLACE.x + Math.cos(PLACE.yaw) * 238, y: -14, z: PLACE.z - Math.sin(PLACE.yaw) * 238 }, get up() { return up; }, get gaze() { return body.gaze; }, rise(k) { up = k; }, close(s = 2) { body.close(s); }, open(s) { body.open(s); }, get calling() { return body.calling; },
    look(a, b, s = 4) { body.look(clamp(a, -BACK, BACK), clamp(b, -0.2, 0.25), s); until = 9 + s; },
    update(dt, t, me) {
      if (up < 1) up = Math.min(1, up + dt / 9); const k0 = soft(up); if (k0 !== sunk) look.sink?.(sunk = k0); group.position.y = PLACE.y - 90 * (1 - up) ** 3; const f = look.U?.fogN?.value; if (f) { hazeOf.value.value.x = f.x * 1.4; hazeOf.value.value.y = f.y * 1.35; }
      if ((until -= dt) < 0) api.look(me && Math.random() < 0.6 ? glance(me) * (0.8 + 0.2 * Math.random()) : (Math.random() - 0.5) * 1.1, (Math.random() - 0.4) * 0.22, 4 + Math.random() * 2.5); // now and then at you, over its shoulder
      body.update(dt, t, me); const breath = Math.sin(t * 0.42); shell.position.y = body.group.position.y = 0.35 * breath; body.group.position.x = 1.2 * Math.sin(t * 0.34 + 1);
    },
    dispose() { if (gone) return; gone = true; look.sink?.(0); body.dispose(); group.removeFromParent(); } };
  return api;
}
