// WOLKENTUIN, the dark mountain: the Horned Gate 牛角关, the way into the kingdom of Warlord Ashyoke. A black palisade along the road closes off his yard. Who
// wants in goes round: off the road, between two bull posts, through the outer camp (two Mooguards), a turn to the left, and there it stands, with three of them
// before it. Data and ground only; the picture, the leaves and the bell are in echo/peak_gate.js. The yard itself (YARD in peak.js) and its path stay as they are.
//   hornedGate(C, K) -> C.horn = { leaves: [left, right], wicket, ...HORN }      leaves and wicket stand open until echo/peak_gate.js shuts them: without its picture nothing is locked
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
import { atHome, outAt } from './peak_turn.js'; // where it lies in the world: the numbers here are those of home
const { sin, cos, atan2, sqrt, PI } = Math;
const YAW = -.27, GX = -57.2, GZ = 1.4, S = sin(YAW), O = cos(YAW);
// a place as seen from the threshold: so far to the right (as you see it when you look back out of the gate: +x of the model), so far to the front
export const beside = (r, f) => [GX + O * r + S * f, GZ - S * r + O * f];
export const GATE = { x: GX, z: GZ, yaw: YAW, wide: 2.68 };
// round floors of black cinder that hang beside the lawn: x, z, r. The first two are where they fight; the last four close a crack along the palisade where you fell through
export const FLOORS = [[-62, 28, 8.6], [-60, 11.5, 9.5], [-54.4, 24.6, 4.2], [-55.6, -1.2, 4.6], [-59.8, 1.2, 3.2], [-63, 1.4, 2.6], [-54, 19.4, 2.7], [-56.9, 20.7, 1.6], [-53.7, -7.4, 2], [-54.7, -21.2, 2.4]];
export const POSTS = [[-1.2, 4.2], [1.2, 4.2], [0, 1.9]].map(([r, f]) => { const [x, z] = beside(r, f); return [x, z, YAW]; }); // left and right of the way in, their poles crossed between them, and the third behind the cross, with his back to the door
export const CAMP = { x: -61.2, z: 28, r: 2.6 }, WICKET = { x: -52.25, z: -12.75, yaw: PI / 2 };
// the palisade, from the bull posts along the road to the south end of the yard: runs of [from, to]
const RUNS = [[[-52.7, 20.9], [-52.35, 3.3]], [[-52.15, 2.7], [-52.2, -11.4]], [[-52.25, -14.1], [-52.9, -19.9]], [[-52.9, -19.9], [-55.9, -25]], [[-53.2, 28.4], [-55.4, 34]], [[-61.9, .1], [-64.6, -1]]];
export const FENCE = RUNS.flatMap(([[ax, az], [bx, bz]]) => { const dx = bx - ax, dz = bz - az, l = sqrt(dx * dx + dz * dz), n = Math.max(1, Math.round(l / 3)); return Array.from({ length: n }, (_, i) => [ax + dx * (i + .5) / n, az + dz * (i + .5) / n, atan2(-dz, dx), l / n / 3]); }); // x, z, how it is turned, how much longer than its own 3 m
// low stakes where these floors end in the sky, so that nobody runs off the world here: which floor, from and to which angle. As solid as you see them: a run ends there, two jumps go over. The last ones stand on the lawn, on both sides from the palisade to where the hedge begins
const ENDS = [[0, 206, 412], [1, 210, 328], [2, 18, 46], [5, 258, 320]];
export const STAKES = ENDS.flatMap(([i, a, b]) => { const [x, z, r0] = FLOORS[i], r = r0 - .35, n = Math.max(1, Math.round((b - a) * PI / 180 * r / 2.9)), at = k => { const u = (a + (b - a) * k / n) * PI / 180; return [x + r * sin(u), z + r * cos(u)]; }; return Array.from({ length: n }, (_, k) => { const [p, q] = at(k), [u, v] = at(k + 1), dx = u - p, dz = v - q; return [(p + u) / 2, (q + v) / 2, atan2(-dz, dx), sqrt(dx * dx + dz * dz) / 3]; }); }).concat([[-50.80, 27.00, -0.111, 0.60], [-49.60, 29.15, -1.425, 1.38], [-49.07, 32.60, -1.411, 0.95], [-48.62, 35.40, -1.411, 0.95], [-51.45, -15.20, 0.440, 0.63], [-50.43, -17.00, 1.452, 0.94], [-50.10, -19.80, 1.452, 0.94], [-49.77, -22.60, 1.452, 0.94], [-49.35, -25.25, 1.373, 0.85], [-48.85, -27.75, 1.373, 0.85], [-48.80, -31.25, 1.659, 1.51]]); // x, z, how it is turned, how long next to 3 m
export const LOW = .42; // how high next to the palisade
export const THINGS = { // name: [[x, z, yaw], ...]; what stands about, against the edges, so that the middle stays free
  outpost: [[-52.9, 22, PI / 2], [-52.9, 27.4, PI / 2]],
  platform: [[-67.2, 31.6, 2.3]],
  rack: [[-61.4, 35.3, PI], [-68, 12.6, 1.6]],
  heap: [[-68.3, 25, .7], [-66, 5.6, 2.2]],
  banner: [[-66.7, 19.9, .5], [-55.2, 18.7, -.5], [-51.3, -11, PI / 2], [-51.3, -14.9, PI / 2]],
  brazier: [[...beside(-5, 3.4), 0], [...beside(4.6, 3), 0], [-56.6, 32.6, 0], [-64.6, 20.4, 0]],
  stone: [[-50.3, 20.6, 2.1]],
};
const WALL = 1.32, TOP = 10; // nobody gets over it with two jumps and an umbrella: the wall goes on above the points of the palisade
const SOLID = { outpost: [.55, 5], rack: [1.1, 2], heap: [1.15, 1.2], banner: [.2, 5], brazier: [.6, 1.4], stone: [1, 3.2] }; // round: how wide, how high
export function hornedGate(world, kit) {
  const { C, K } = atHome(world, kit);
  for (const [x, z, r] of FLOORS) K.cyl(x, 0, z, r, { look: 'none', h: 2.6 });
  const wall = (x, z, yaw, half, thick, o = {}) => K.box(x, TOP, z, half, thick, { look: 'none', h: TOP + .4, yaw, turns: true, ...o });
  for (const [x, z, yaw, k] of FENCE) wall(x, z, yaw, 1.5 * k, .3);
  for (const [x, z, yaw, k] of STAKES) K.box(x, 1.45, z, Math.max(WALL, 1.5 * k + .1) /* a shorter one is no wall in a fight */, .16, { look: 'none', h: 4, yaw, turns: true });
  for (const s of [-1, 1]) { const [x, z] = beside(s * 3.6, 0); K.box(x, TOP, z, .92, .8, { look: 'none', h: TOP + .4, yaw: YAW, turns: true }); wall(...beside(s * 4.01, 0), YAW, WALL, .3, { lens: false }); }
  for (const k in SOLID) for (const [x, z] of THINGS[k]) K.cyl(x, SOLID[k][1], z, SOLID[k][0], { look: 'none', h: SOLID[k][1] + .3 });
  for (const [x, z, yaw] of THINGS.platform) K.box(x, 3.3, z, 1.7, 1.6, { look: 'none', h: 3.6, yaw, turns: true });
  // In a fight only what is wider than 1.3 counts as a wall (camera.js: big). So the leaves are, and beside each pier stands a wall as thin as the palisade: nobody walks or strikes
  // through the shut gate. Whether it was shut goes along with the fight (profile_record.js: shut), so the service plays it with the same walls.
  const shut = o => ({ look: 'none', h: TOP + .2, turns: true, gone: true, lens: false, name: 'horn', ...o }), leaf = s => { const [x, z] = beside(s * 1.34, -.2); return K.box(x, TOP, z, WALL, .22, shut({ yaw: YAW })); };
  const leaves = [leaf(-1), leaf(1)], wicket = K.box(WICKET.x, TOP, WICKET.z, WALL, .25, shut({ yaw: WICKET.yaw }));
  const live = (id, x, z, r, slots, more) => C.homes.push({ id, area: 'crags', x, y: 0, z, r, slots, kind: 'grass', herd: 'mooguard', fierce: true, ...more }); // own names: nobody else is counted again
  live('pk_horncamp', CAMP.x, CAMP.z, CAMP.r, 2); { const [x, z] = beside(0, 4.2); live('pk_horngate', x, z, 3, 3, { posts: POSTS }); }
  return world.horn = { gate: outAt(GATE), leaves: leaves.map(s => s.raw), wicket: wicket.raw };
}
