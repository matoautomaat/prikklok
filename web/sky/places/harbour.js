// WOLKENTUIN: where the great ship lies in every land. Data only (the maps read it too): C.harbour = { x, y, z, yaw, gate, signs, ship }.
//   x, y, z, yaw: the quay, +z of it is the way out over the rim, x along it; y: its planks. Square to the world (yaw 0, PI / 2, PI, -PI / 2)
//   gate: the red gate over the way to it, its face to who comes; signs: signposts [x, z, yaw], the face looks that way (none: to where you start) and the arrow finds the gate by itself.
//     The first one stands about 7 m before you where you start and 2.5 m beside the way: nearer or wider and a phone held upright does not show it. Look that no lamp hangs before it
//   ship: the middle of the ship
// One more land: one more line here, and harbour(C, 'key') in its place. The ship needs 26 m along the rim and 14 m out, free of rock. echo/ship.js, echo/harbour.js
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and at the service

export const OFF = [-3.9, 6.7], RISE = 0.9; // the ship seen from the quay, and how much higher its deck lies
export const HARBOUR = {
  isles: { x: 11.4, y: 0.85, z: -37.35, yaw: Math.PI, gate: [8.2, -34.9, -1.07], signs: [[3.5, 6], [3.9, -0.6], [3.6, -27.4], [6.6, 24.4, 0.3]] }, // the open bay beside the road north: you see the sails from where you start
  castle: { x: 0, y: 0, z: 74.2, yaw: 0, gate: [0, 71.2, Math.PI], signs: [[2.4, 57.4, -0.41], [3.4, 41.6, Math.PI]] },
  haunt: { x: 0, y: 0, z: 53, yaw: 0, gate: [0, 50, Math.PI], signs: [[2.5, 33], [-3.4, 20.6, Math.PI]] },
  fair: { x: 0, y: 0, z: 53.2, yaw: 0, gate: [0, 50.2, Math.PI], signs: [[2.5, 34.9], [4.8, 16, Math.PI]] },
  peak: { x: 0, y: 0, z: 74.2, yaw: 0, gate: [0, 71.2, Math.PI], signs: [[2.5, 56, -0.34], [6.8, 43.6, 2.69]] },
  park: { x: 0, y: 0, z: 215.8, yaw: 0, gate: [0, 212.8, Math.PI], signs: [[2.6, 197.5, -0.36], [7.4, 191, 2.9]] },
  bellwater: { x: 0, y: 0, z: 51.8, yaw: 0, gate: [0, 48.8, Math.PI], signs: [[2.5, 33], [3.4, 22.4, Math.PI]] },
  skerry: { x: 0, y: 0, z: 51.8, yaw: 0, gate: [0, 48.8, Math.PI], signs: [[2.5, 33, -0.34], [-79, -29, 0.6]] }, // the wharf lies elsewhere now: places/skerry.js moves all of it (MOVE.wharf)
};
// a land without a line above gets its harbour straight behind its jetty
const plain = ({ jetty: j, start: q }) => ({ x: j.x, y: j.y, z: j.z + 1.8, yaw: 0, gate: [j.x, j.z - 1.2, Math.PI], signs: [[q.x + 2.5, q.z - 7]] });
export function harbour(C, key) { const h = HARBOUR[key] || plain(C), s = Math.sin(h.yaw), c = Math.cos(h.yaw); C.harbour = { ...h, gate: { x: h.gate[0], z: h.gate[1], yaw: h.gate[2] }, signs: h.signs.map(([x, z, yaw]) => ({ x, z, yaw: yaw ?? Math.atan2(C.start.x - x, C.start.z - z) })), ship: { x: h.x + OFF[0] * c + OFF[1] * s, z: h.z + OFF[1] * c - OFF[0] * s } }; return C.harbour; }
