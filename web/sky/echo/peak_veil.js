import { M } from '../places/peak.js';

// What stands behind the mountain nobody sees. Two solid cores in it, thinner than the thinnest rock of the picture at that height (measured, tests/sky/peak_path.test.mjs):
// [from, to, half as thick at height 0, thinner per metre]. A core is round and gets thinner upwards, so when all eight corners of a box lie in its shadow, the whole box does.
export const CORES = [[0, 66, 29.4, 0.16], [60, 120, 8.7, 0]];
export function hidden(e, b) {
  const ex = e.x - M[0], ez = e.z - M[1];
  next: for (const [y0, y1, r0, k] of CORES) { for (let i = 0; i < 8; i++) { const x = b[i & 1 ? 3 : 0] - M[0], y = b[i & 2 ? 4 : 1], z = b[i & 4 ? 5 : 2] - M[1], dx = x - ex, dz = z - ez, l = dx * dx + dz * dz, t = l ? -(ex * dx + ez * dz) / l : 0; if (t <= 0 || t >= 1) continue next; const px = ex + dx * t, pz = ez + dz * t, py = e.y + (y - e.y) * t, r = r0 - k * py; if (py < y0 || py > y1 || px * px + pz * pz > r * r) continue next; } return true; }
  return false;
}
