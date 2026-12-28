// WOLKENTUIN: she floats beside you under her own umbrella: while you glide, and wherever there is no ground for her to stand on.
//   drift(q, me, dt, { down, side, wide, ahead, high, nav, fx }) -> true when her feet touch the ground again      q: { x, y, z, yaw, t } where she is, changed in place
//   down: you walk again, so she comes down      side: -1 | 1 on which side of you      wide, ahead, high: metres beside you, before you and above your feet
// Whoever loses her (a cannon, a lift, another land) has her beside him again in one picture, in a small puff.
export const FAR = 14; // the owner: she is never further from you than this
const open_ = w => w?.people?.list?.get?.('me')?.wings?.open || 0, narrow = w => (w?.camera?.aspect ?? 2) < .85;
export const wide = (w, riding) => { const o = open_(w), m = riding ? 2.1 : 1.6; return m + ((narrow(w) ? 2 : 3.5) - m) * o; }; // metres beside you: with wings open on your back (wings/wings.js, 2.5 m across, 2.7 the widest) there is room for both
export const ahead = w => .7 + (narrow(w) ? 2.8 : 0) * open_(w); // metres before you: a phone held upright does not see 3.5 m aside, so there she flies before the tip of your wing
const { hypot, sin, cos, min, max, abs, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
export function drift(q, me, dt, { down = false, side = 1, wide = 1.6, ahead = .7, high = .12, nav, fx = null } = {}) {
  const s = me.yaw, S = sin(s), O = cos(s), far = hypot(me.x - q.x, me.z - q.z); q.t = (q.t || 0) + dt;
  if (far > FAR || abs(me.y - q.y) > FAR) { q.x = me.x - O * wide * side; q.z = me.z + S * wide * side; q.y = me.y + 1; fx?.burst?.('puff', q.x, q.y + .8, q.z, { n: 4 }); }
  else if (!down) { q.x += (me.vx || 0) * dt * .85; q.z += (me.vz || 0) * dt * .85; } // she goes as fast as you go, on foot or on an animal
  const tx = me.x - O * wide * side + S * ahead, tz = me.z + S * wide * side + O * ahead, floor = nav.floor(q.x, q.z, q.y + .4), k = min(1, dt * (far > 3 ? 5 : 3.2)); let ty = me.y + high + .12 * sin(q.t * 1.7); if (down) ty = floor > -1e8 ? floor : me.y;
  q.x += (tx - q.x) * k; q.z += (tz - q.z) * k; q.y += max(-dt * 4.5, min(dt * 9, (ty - q.y) * (down ? 1 : k))); if (floor > -1e8 && q.y < floor) q.y = floor;
  q.yaw = wrap(q.yaw + wrap(s - q.yaw) * min(1, dt * 4)); if (!(down && floor > -1e8 && q.y - floor < .06)) return false; fx?.burst?.('puff', q.x, q.y + .05, q.z, { n: 3, scale: .6 }); return true;
}
