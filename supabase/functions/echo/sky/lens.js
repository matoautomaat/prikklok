// WOLKENTUIN: the lens between walls. It never leaves the room and never comes closer than MARGIN to a wall, a ceiling or a high
// cupboard, so nothing has to be cut open. Pure numbers, no three.js: tests/sky/lens.test.mjs walks through the whole house with it.
//   const at = lensAt(walls, x, y, z, yaw, rise, back, out)
// walls: solids of the course (kit.js) with .wall; x, y, z: what it looks at, about your head; yaw: where you look; back: how far behind you
// it wants to be over the ground, rise: how much higher than that point. out: { back, rise, hard, cap, lean } where it can be.
// Coming round a corner a straight look back would jump from far to near. So it asks in a fan of directions: what is still a bit aside
// already brings it closer, the sooner the nearer it is (SLOPE metres for every radian), and the way it goes has no steps in it.
import { Math } from './combat/rt_exact.js'; // SPEED: the same last digit on every phone
export const MARGIN = 0.25;
const SLOPE = 2.6, STEP = 0.05, FAN = 26, NEAREST = 1.3, ROUGH = 0.35, hypot = Math.hypot;

// How far from (x, z) in the direction (dx, dz) until you are m from this solid: 0..far. What you already stand too close to only stops the way in.
export function hit(s, x, z, dx, dz, far, m = MARGIN, y = 0, y2 = y) {
  if (s.kind === 'cyl') { const ox = x - s.cx, oz = z - s.cz, d = hypot(ox, oz), r = Math.min(s.r + m, d - 0.01); if (r <= 0) return far; const b = ox * dx + oz * dz, c = d * d - r * r, q = b * b - c; if (b >= 0 || q < 0) return far; return Math.min(far, Math.max(0, -b - Math.sqrt(q))); }
  if (s.face) { m += ROUGH; const at = (a, b) => Math.min(s.sd(a, b, y), s.sd(a, b, y2)), a = at(x, z), k = Math.min(m, a - 0.05); /* under a brow of rock a < 0: then only further in is closed */ for (let t = 0, i = 0; i < 48; i++) { const d = at(x + dx * t, z + dz * t) - k; if (d < 0.02) return t; t += d * 0.7; if (t >= far) return far; } return far; } // the mountain itself: another outline at every height (y: your head, y2: the lens), and the picture is a bit rougher than that
  if (s.kind === 'land') { const a = s.sd(x, z), k = Math.min(m, a - 0.03); if (a <= 0) return far; for (let t = 0, i = 0; i < 40; i++) { const d = s.sd(x + dx * t, z + dz * t) - k; if (d < 0.012) return t; t += d; if (t >= far) return far; } return far; } // rock with an outline of its own (places/peak.js): step by step, never further than it is free
  const ox = x - s.cx, oz = z - s.cz, gap = hypot(Math.max(0, Math.abs(ox) - s.hx), Math.max(0, Math.abs(oz) - s.hz)); if (gap <= 0) return far; const e = Math.min(m, Math.max(Math.abs(ox) - s.hx, Math.abs(oz) - s.hz) - 0.01), hx = s.hx + Math.max(0, e), hz = s.hz + Math.max(0, e);
  let a = 0, b = far; // between the two pairs of sides
  if (Math.abs(dx) < 1e-9) { if (Math.abs(ox) >= hx) return far; } else { const u = (-hx - ox) / dx, v = (hx - ox) / dx; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  if (Math.abs(dz) < 1e-9) { if (Math.abs(oz) >= hz) return far; } else { const u = (-hz - oz) / dz, v = (hz - oz) / dz; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  return a < b ? a : far;
}

const close = [], over = [];
export function lensAt(walls, x, y, z, yaw, rise, back, out = {}) {
  close.length = over.length = 0; const top = y + Math.max(rise, NEAREST) + MARGIN;
  for (const s of walls) {
    if (s.gone && !s.lens) continue; const r = s.kind === 'cyl' ? s.r : 0, ex = Math.abs(x - s.cx) - (r || s.hx), ez = Math.abs(z - s.cz) - (r || s.hz); if (ex > back + MARGIN || ez > back + MARGIN) continue;
    if (s.cy - s.h > y + 0.35 && !s.face && !s.rim) over.push(s); // a ceiling, the beam over a door: it stays under that
    else if (s.cy > y + 0.12 && s.cy - s.h < top) close.push(s); // what is lower than your head it looks over
  }
  // the fan: straight behind you counts as it is, further aside less and less
  const free = a => { const dx = -Math.sin(yaw + a), dz = -Math.cos(yaw + a); let d = back; for (const s of close) { const h = hit(s, x, z, dx, dz, d, MARGIN, y, y + rise); d = s.rim && s.cy < y + 2 ? h + (d - h) * (1 - (s.cy - y - 0.12) / 1.88) : Math.min(d, h); } return d; }; // rim: an edge you fall past: the wall comes in step by step
  const hard = free(0); let d = hard, left = back, right = back; for (let i = 1; i <= FAN; i++) { const a = i * STEP, q = SLOPE * a; if (q >= d && i > 8) break; const l = free(-a), r = free(a); if (i <= 8) { left = Math.min(left, l); right = Math.min(right, r); } d = Math.min(d, l + q, r + q); }
  // right behind you there is no room: then it goes up, and looks down over your shoulder
  let cap = 99; const up = Math.max(rise, Math.sqrt(Math.max(0, NEAREST * NEAREST - d * d))); const bx = x - Math.sin(yaw) * d, bz = z - Math.cos(yaw) * d;
  for (const s of over) { if (s.kind === 'land' && s.sd(x, z) > MARGIN && s.sd(bx, bz) > MARGIN && s.sd((x + bx) / 2, (z + bz) / 2) > MARGIN) continue; /* only what really hangs over you or over the lens */ const r = s.kind === 'cyl' ? s.r : 0; if (Math.min(x, bx) - MARGIN < s.cx + (r || s.hx) && Math.max(x, bx) + MARGIN > s.cx - (r || s.hx) && Math.min(z, bz) - MARGIN < s.cz + (r || s.hz) && Math.max(z, bz) + MARGIN > s.cz - (r || s.hz)) cap = Math.min(cap, s.cy - s.h - MARGIN - y); }
  out.back = d; out.hard = hard; out.rise = Math.min(up, cap); out.cap = cap; out.lean = right - left; return out; // lean: on which side there is more room
}

// Is this point far enough from everything (for the tests)?
export function clearOf(walls, x, y, z, m = MARGIN) { let d = 9; for (const s of walls) { if (s.gone && !s.lens) continue; const h = s.kind === 'land' ? Math.max(0, s.face ? s.sd(x, z, y) : s.sd(x, z)) : s.kind === 'cyl' ? Math.max(0, hypot(x - s.cx, z - s.cz) - s.r) : hypot(Math.max(0, Math.abs(x - s.cx) - s.hx), Math.max(0, Math.abs(z - s.cz) - s.hz)), v = Math.max(0, y - s.cy, s.cy - s.h - y); d = Math.min(d, hypot(h, v)); } return d - m; }
