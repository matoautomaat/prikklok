// CHEN'S GARDEN: while you sit at a table no animal stands before you or your plate. Pure numbers, no three.js: tests/sky/seat_clear.test.mjs.
//   w.seated = { x, y, z, px, pz } or null       the chair (y: the floor) and the middle of your plate, metres of the world; resto_play.js sets it
//   hides(w.seated, eye, { x, y, z, r, h }) -> 0..1      how much a body at that place is before you or your plate, seen from eye { x, y, z }
// pack.js (your own animals: they also walk aside) and mates_walk.js (those of a friend) ask it.
const clamp = v => Math.max(0, Math.min(1, v));
const HEAD = 1.05, PLATE = 0.80; // how high above the floor the two points are that you must see
function before(eye, x, y, z, b) {
  const dx = x - eye.x, dz = z - eye.z, l = Math.hypot(dx, dz) || 1, u = ((b.x - eye.x) * dx + (b.z - eye.z) * dz) / l; if (u < -b.r || u > l + b.r * 0.6) return 0;
  const k = clamp(u / l), line = eye.y + (y - eye.y) * k; if (b.y + b.h < line - 0.12) return 0; // you look over it
  return clamp((b.r + 0.32 - Math.abs((b.x - eye.x) * dz - (b.z - eye.z) * dx) / l) / 0.3);
}
export const hides = (s, eye, b) => (s ? Math.max(before(eye, s.x, s.y + HEAD, s.z, b), before(eye, s.px, s.y + PLATE, s.pz, b)) : 0);
