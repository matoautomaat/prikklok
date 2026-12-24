// A plain stand-in for the storm island, only for tests of the engine: the shape and the five beacons of the plan, hills,
// rocks and trunks. The real land is web/sky/places/storm.js.
import { createKit } from '../../web/sky/kit.js';
export const BEACONS = [[-32, 10], [-28, -11], [0, -24], [29, -17], [33, 9]].map(([x, z]) => ({ x, y: 0, z }));
export const PATHS = [[[-14, 34], [-24, 22]], [[-46, -16], [-36, -8]], [[-12, -40], [-6, -30]], [[44, -26], [35, -20]], [[46, 16], [38, 12]], [[6, 36], [4, 22]]];
export const WAYS = { '0-2': [[-24, -2], [-10, -10]], '2-4': [[12, -14], [22, -2]], '0-4': [[-10, 14], [12, 12]] };
export function makeGround() {
  const K = createKit({ seed: 71, level: 2 }), { C } = K;
  const L = K.land({ x: 0, y: 2, z: 0, h: 9, blobs: [[0, 0, 32], [-30, 2, 20], [30, 0, 20], [-14, -22, 18], [16, -20, 18], [10, 20, 16], [-14, 20, 16]],
    hills: [[-16, -8, 9, 1.6], [14, 8, 10, 1.4], [-4, 16, 8, 1.1], [22, -8, 7, 1.2]] });
  for (const [x, z] of [[-14, -26], [-7, -29], [24, -28], [40, -4], [-42, 4], [10, 27], [18, 22]]) K.box(x, L.top(x, z) + 2.4, z, 1.7, 1.4, { look: 'none', h: 3 });
  for (let i = 0; i < 42; i++) { const a = i * 2.4, r = 14 + (i * 7.3) % 28, x = Math.cos(a) * r, z = Math.sin(a) * r * .8;
    if (L.sd(x, z) < -2 && !BEACONS.some(b => Math.hypot(b.x - x, b.z - z) < 5)) K.cyl(x, L.top(x, z) + 3.4, z, .4, { look: 'none', h: 3.7 }); }
  for (let i = 0; i < 6; i++) K.box(-52 - i * 3, 2, 10, 1.6, 1.8, { look: 'walk', h: .4 });
  K.checkpoint({ x: -58, y: 2, z: 10, hx: 2, hz: 2 });
  K.seal({ finish: { x: 0, y: 2, z: -60 }, sea: () => -8 });
  C.seed = 71; C.start = { x: -58, y: 2, z: 10, yaw: Math.PI / 2 };
  for (const b of BEACONS) b.y = L.top(b.x, b.z);
  return C;
}
