// The lens of a fight between walls (the haunted house). The room is small, so the lens cannot stand as far back as outside: it goes up under the ceiling
// and looks down over you, and it does not look straight ahead but at the middle between you and the one you fight, so both stay in the picture.
//   const R = createRoom({ C })
//   R.feel(me, most)                once a picture: how far back there is room, a few directions at a time
//   R.back(yaw, out)                how far behind you (out.back) and how high (out.rise) the lens can stand if it looks that way
//   aim(eye, me, list, fov, aspect, out)   where it looks from there: out.yaw, out.pitch. list: whom you fight first, then the others, they count when they fit
//   see(eye, a, x, y, z, fov, aspect, out) where a point is in that picture: x and y from -1 to 1, z the metres before the lens
// Only numbers, no three.js. fight_lens.js chooses the side with it, echo/haunt_lens.js puts the real camera there. Measured with tests/sky/tools/house.mjs.
import { turn } from '../camera.js';
import { lensAt } from '../lens.js';
import { BY_ID } from '../echo/rules/species.js';

const { sin, cos, tan, atan, atan2, hypot, min, max, abs, floor, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const ROOMY = { wide: 4.4, tall: 5, rise: 2.3, up: 1.32, fov: { wide: 60, tall: 80 }, soft: 7, haste: 3.6, wall: 1, keen: 2, before: 2, clear: 2, turn: .15, stay: .8, edge: .8, near: 5.5 }; // metres back, metres above your head, how wide it looks, how quickly it follows, how quickly it turns when somebody is out of the picture, what a wall right behind you costs, how near the edge you may come yourself, how far away the others count
const N = 24, WAY = 2 * PI / N;
export function createRoom({ C }) {
  const free = new Float32Array(N).fill(4), high = new Float32Array(N).fill(ROOMY.rise), walls = [], O = {}; let next = 0, x = 1e9, z = 1e9, cold = true;
  return {
    feel(me, most) {
      if (hypot(me.x - x, me.z - z) > 1) { x = me.x; z = me.z; walls.length = 0; for (const s of C.solids) if ((s.wall || s.lens) && abs(s.cx - x) < (s.r || s.hx) + 6 && abs(s.cz - z) < (s.r || s.hz) + 6) walls.push(s); }
      for (let i = cold ? N : 3; i--; next = (next + 1) % N) { lensAt(walls, me.x, me.y + ROOMY.up, me.z, next * WAY, ROOMY.rise, most, O); free[next] = O.back; high[next] = O.rise; } cold = false; // the same question the house lens asks itself (echo/haunt_lens.js): walls, beams and the sloping roof of the attic
    },
    back(yaw, out) { const s = ((yaw / WAY) % N + N) % N, i = floor(s) % N, j = (i + 1) % N, k = s - floor(s); out.back = free[i] * (1 - k) + free[j] * k; out.rise = high[i] * (1 - k) + high[j] * k; return out; },
    clear() { cold = true; x = z = 1e9; },
  };
}
const tallOf = q => (BY_ID[q.species]?.stages[0].size || .8) * 1.35;
export function aim(eye, me, list, fov, aspect, out = {}) {
  const V = fov * PI / 360, H = atan(tan(V) * aspect), look = (p, y) => atan2(p.y + y - eye.y, max(.4, hypot(p.x - eye.x, p.z - eye.z))), yaw = atan2(me.x - eye.x, me.z - eye.z);
  let l = 0, r = 0, lo = look(me, .2), hi = look(me, 1.6);
  for (let i = 0; i < list.length; i++) { const q = list[i], a = turn(atan2(q.x - eye.x, q.z - eye.z) - yaw), u = min(lo, look(q, .1)), v = max(hi, look(q, tallOf(q) * .8)), l2 = min(l, a), r2 = max(r, a); if (i && (r2 - l2 > H * 1.6 || v - u > V * 1.6)) continue; l = l2; r = r2; lo = u; hi = v; }
  const most = H * ROOMY.edge; out.yaw = turn(yaw + clamp((l + r) / 2, -most, most)); out.pitch = clamp((lo + hi) / 2 - .06 * V, look(me, .9) - V * .72, look(me, .9) + V * .6); return out; // a little above the middle: under it are your thumbs
}
export function see(eye, a, x, y, z, fov, aspect, out = {}) {
  const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, fx = sin(a.yaw), fz = cos(a.yaw), f = dx * fx + dz * fz, r = -dx * fz + dz * fx, c = cos(a.pitch), s = sin(a.pitch), T = tan(fov * PI / 360), deep = f * c + dy * s, high = dy * c - f * s;
  out.z = deep; out.x = deep > .1 ? r / deep / T / aspect : 9 * (Math.sign(r) || 1); out.y = deep > .1 ? high / deep / T : -9; return out;
}
