// The same map queries for targeting, movement and the replay of a fight. A fight asks thousands of times a second whether there is
// floor and whether somebody can be seen, so here is a quick way to the very same answers as floorAt (sim.js) and clear (camera.js):
// what can never block is left out beforehand, heights are asked before outlines, and nothing is worked out that is not used.
// tests/sky/combat-ground.test.mjs holds the two ways next to each other. Changing one of those two: change this one too.
import { Math } from './rt_exact.js';
import { big, inside } from '../camera.js';
import { P } from '../sim.js';

const PAD = 0.32, WIDE = PAD + 1e-6, { sqrt, abs, ceil, max, min, cos, sin } = Math, STEP = P.STEP, floorOf = Math.floor;
const reach = s => s.kind === 'cyl' ? s.r : s.turns ? s.hx + s.hz : max(s.hx, s.hz); // from the middle, never less than it is

// A rail or a short piece of wall is a wall in a fight too, also when it is too short to be in the way of the lens (big): a dash took you through it, out over the edge or into the next room. At least 1.8 m long, at most .7 thick, at least 1 high.
export const wall = s => s.kind === 'box' && max(s.hx, s.hz) >= .9 - 1e-9 && min(s.hx, s.hz) <= .35 + 1e-9 && s.h >= 1;

export function combatGround(C) {
  const can = [], free = []; let count = 0; // free: up to which step of this line a rock is known to be out of the way
  // what could stand between two points as far as this square of the map knows
  function choose(list, ax, ay, az, x0, x1, y0, y1, z0, z1) {
    count = 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.gone && !s.lens || s.rail || s.through?.on && !s.wall) continue;
      if (s.kind === 'land') { if (x1 < s.x0 || x0 > s.x1 || z1 < s.z0 || z0 > s.z1 || y0 > s.top.hi + WIDE || y1 < s.top.lo - s.h - WIDE) continue; } // a top that does not say how high it is (undefined) is never left out
      else {
        const r = reach(s) + WIDE; if (x1 < s.cx - r || x0 > s.cx + r || z1 < s.cz - r || z0 > s.cz + r) continue;
        const ramp = s.kind === 'ramp', hi = ramp ? max(s.y0, s.y1) : s.cy, lo = ramp ? min(s.y0, s.y1) : s.cy;
        if (y0 > hi + WIDE || y1 < lo - s.h - WIDE || !big(s) && !wall(s)) continue;
      }
      if (inside(s, ax, ay, az)) continue; // you stand in it
      free[count] = 0; can[count++] = s;
    }
  }
  // Is this point really in it, without the room that is kept round everything?
  function core(s, x, y, z) {
    let dx = x - s.cx, dz = z - s.cz, top = s.cy;
    if (s.kind === 'land') { top = s.top(x, z); return y < top && y > top - s.h && (s.face ? s.sd(x, z, y) : s.sd(x, z)) < 0; }
    if (s.kind === 'cyl') return y < top && y > top - s.h && sqrt(dx * dx + dz * dz) < s.r;
    if (s.turns) { const co = cos(s.cyaw), si = sin(s.cyaw), q = dx * co - dz * si; dz = dx * si + dz * co; dx = q; }
    if (abs(dx) >= s.hx || abs(dz) >= s.hz) return false;
    if (s.kind === 'ramp') { const u = (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5; top = s.y0 + (s.y1 - s.y0) * (u < 0 ? 0 : u > 1 ? 1 : u); }
    return y < top && y > top - s.h;
  }
  // eyes: somebody looks at b. Then the room that is kept round a wall does not hide who leans against that wall: an animal could
  // never see or touch you there, and stood waiting for ever. (Without eyes, for walking: nobody goes that close to a wall.)
  function visible(a, b, eyes = false) {
    const ax = a.x, ay = a.y + 1, az = a.z, bx = b.x, by = b.y + 1, bz = b.z, dx = bx - ax, dy = by - ay, dz = bz - az;
    const l = sqrt(dx * dx + dy * dy + dz * dz), n = ceil(l / 0.3), step = sqrt(dx * dx + dz * dz) / n + 1e-9;
    const x0 = min(ax, bx) - 1e-6, x1 = max(ax, bx) + 1e-6, y0 = min(ay, by), y1 = max(ay, by), z0 = min(az, bz) - 1e-6, z1 = max(az, bz) + 1e-6;
    let list = null; count = 0;
    for (let i = 1; i <= n; i++) {
      const u = i / n, x = ax + dx * u, y = ay + dy * u, z = az + dz * u, near = C.near(x, z);
      if (near !== list) { list = near; choose(list, ax, ay, az, x0, x1, y0, y1, z0, z1); }
      for (let k = 0; k < count; k++) {
        const s = can[k];
        // s.even: its sd never changes faster than you go. So far from the rock, the next steps cannot be in it either
        if (s.even) { if (i < free[k]) continue; const d = s.sd(x, z); if (d >= PAD) { free[k] = i + max(1, floorOf((d - WIDE) / step)); continue; } }
        if (inside(s, x, y, z) && !(eyes && inside(s, bx, by, bz) && !core(s, x, y, z))) return false;
      }
    }
    return true;
  }
  function floor(x, z, y) {
    const list = C.near(x, z), most = y + 0.15 + STEP; let top = -Infinity;
    for (let i = 0; i < list.length; i++) {
      const s = list[i]; if (s.gone) continue;
      if (s.kind === 'land') { if (s.top.lo > most + 1e-6 || s.top.hi < top - 1e-6) continue; const h = s.top(x, z); if (h <= most && h > top && (s.face ? s.sd(x, z, y) : s.sd(x, z)) <= 0) top = h; continue; }
      let dx = x - s.cx, dz = z - s.cz;
      if (s.kind === 'cyl') { if (s.cy <= most && s.cy > top && sqrt(dx * dx + dz * dz) <= s.r) top = s.cy; continue; }
      if (s.turns) { const co = cos(s.cyaw), si = sin(s.cyaw); if (si) { const q = dx * co - dz * si; dz = dx * si + dz * co; dx = q; } }
      if (abs(dx) > s.hx || abs(dz) > s.hz) continue;
      let h = s.cy; if (s.kind === 'ramp') { const u = (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5; h = s.y0 + (s.y1 - s.y0) * (u < 0 ? 0 : u > 1 ? 1 : u); }
      if (h <= most && h > top) top = h;
    }
    return top;
  }
  return { floor, visible };
}
