// WOLKENTUIN, the dark mountain: the way along the west side, to who lives on the Moulting Terrace. From the camp a road of its own along the west foot and out over the edge (the path goes on round the back), with lamps,
// signs, and the shells she shed: small ones first, the last so large that you walk through it. Data only; the picture is in echo/peak_way.js.
//   empressWay(C, K, { top, post })    -> C.empressWay = { pts, signs: [{ x, y, z, yaw, side }], shells: [[x, y, z, yaw, size]], gate: { x, y, z, yaw, size } }
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
const { atan2, sin, cos } = Math;
export const WAY = [[-0.4, 53], [-6.4, 52.2], [-12.6, 48.4], [-20, 44.6], [-29.4, 38.6], [-36.4, 30.8], [-41, 22], [-44.6, 13], [-47, 5], [-48.6, -2.4], [-50, -9.6], [-53.4, -13], [-60, -14]];
export const BACK = [[-49, -8], [-49.2, -12], [-48.8, -20.6], [-47.6, -28.6], [-45, -36], [-41, -43.4], [-34.6, -50.4], [-26.4, -56.4], [-17.6, -60.6], [-9.4, -62.8], [0, -63.4]]; // and on, round the back of the mountain
export const GATE = { x: -53.2, z: -13.4, yaw: Math.PI / 2, size: 8.4 }; // open to who comes from the mountain; its feet stand 4.6 m to either side
const SIGNS = [[-2.5, 48.2, 0, 1.2], [-31.8, 41.4, 4, .8], [-46.6, 9.4, 7, .8]]; // beside the road: x, z, which piece of WAY it points along, and how far it is turned from you, so that its point goes the way you go
const LAMPS = [[-14.2, 50.2], [-24, 45], [-43.4, 23.6], [-45.6, -4.6], [-49.6, -30.6], [-30.4, -57], [-12.6, -65]];
const SHELLS = [[-14.2, 45.2, .7], [-25.4, 38.6, .8], [-39.8, 28.8, .9], [-41.6, 11.8, 1], [-49.6, 12.6, 1.1], [-44, 3.4, 1.3], [-51.6, 1.6, 1.5], [-45, -10, 1.7]];
export function empressWay(C, K, { top, post }) {
  K.path(2.2, ...WAY); K.path(1.6, ...BACK); for (const [x, z] of LAMPS) post(x, z, x * .3 + z);
  const signs = SIGNS.map(([x, z, i, turn]) => { const a = WAY[i], b = WAY[i + 1], go = atan2(b[0] - a[0], b[1] - a[1]); return { x, y: top(x, z), z, yaw: go + Math.PI - turn, go }; });
  for (const q of signs) K.cyl(q.x, q.y + 2, q.z, .16, { look: 'none', h: 2.2 });
  for (const s of [-1, 1]) { const x = GATE.x + s * .56 * GATE.size * cos(GATE.yaw), z = GATE.z - s * .56 * GATE.size * sin(GATE.yaw); K.cyl(x, top(x, z) + 2.4, z, .55, { look: 'none', h: 3 }); }
  C.empressWay = { pts: WAY, signs, shells: SHELLS.map(([x, z, s], i) => [x, top(x, z), z, i * 2.1, s]), gate: { ...GATE, y: top(GATE.x, GATE.z) } }; return C.empressWay;
}
