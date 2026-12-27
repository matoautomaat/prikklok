// The lens of the finale of 61 Summon Enlightenment, as a function of time: at(t, place, aspect, eye, look) -> which shot. Nothing remembers anything, so a director can jump, wait or stop.
//   place: { x, y, z: who calls, yaw: the way he looks, far: metres to the one it comes down on }
// A shot: from (seconds), eye and look at its first and its last picture, in metres from him: [to his left, up, forward]. F counts from the one it comes down on instead of from him.
//   cut: the picture jumps (else it glides there from the shot before, in `glide` seconds) · tall: so much further off on an upright phone
import { LONG as B, span } from './palms_when.js';
const F = 'foe', mix = (a, b, k) => a + (b - a) * k;
export const SHOTS = [
  { from: 0, eye: [[1.1, 1.35, 2.3], [.7, 1.3, 1.9]], look: [[0, 1.25, 0], [0, 1.28, 0]] },                                              // his hands, quite near
  { from: 1.6, glide: 1.5, eye: [[2.2, .55, 9.5], [1.2, .5, 11.5]], look: [[0, 2.4, 0], [0, 8.2, 0]], tall: 1.12 },                       // low, he small, and the cloud opens behind him
  { from: 3.35, glide: 1.2, eye: [[1.5, 4.5, 13], [-1.5, 9.5, 15]], look: [[0, 9.6, -8], [0, 10, -8]], tall: 1.35 },                   // up into the air, the wheel of arms, pair by pair
  { from: 5.6, cut: true, eye: [[3.2, 13.6, 2.4], [1.7, 13.9, .2]], look: [[0, 14.5, -13], [0, 14.9, -13]], tall: 1.1 },                 // the face
  { from: B.hush - .05, cut: true, eye: [[10.5, 2.0, 7.5], [10.2, 2.0, 7.6]], look: [[0, 4.8, -1.2], [0, 4.4, -1.0]], of: F, tall: 1.35 }, // nothing moves; then the one palm
  { from: B.rain[0] - .15, glide: .7, eye: [[-9.5, 4.2, 11.5], [-12, 6.5, 13]], look: [[0, 4.0, -2], [0, 4.6, -2]], of: F, tall: 1.3 },    // the storm
  { from: B.all - .3, cut: true, eye: [[2.0, 10.5, 15], [0, 11, 17]], look: [[0, 9.4, -8], [0, 9.4, -8]], tall: 1.35 },                    // every arm open
  { from: B.all + .85, cut: true, eye: [[1.5, 19, 7], [.5, 23, 5]], look: [[0, 0, 0], [0, 0, 0]], of: F, tall: 1.35 },                     // from the air: a round crater, a ring of dust, and it is still
];
export const film = { length: B.end + .2, shots: SHOTS };
const p = [0, 0, 0], q = [0, 0, 0];
function where(s, u, key, place, slim, out) { const [a, b] = s[key], l = s.look, k = slim && s.tall || 1, X = Math.sin(place.yaw), Z = Math.cos(place.yaw), off = s.of === F ? place.far : 0; let r = mix(a[0], b[0], u), h = mix(a[1], b[1], u), f = mix(a[2], b[2], u);
  if (key === 'eye' && k !== 1) { const x = mix(l[0][0], l[1][0], u), y = mix(l[0][1], l[1][1], u), z = mix(l[0][2], l[1][2], u); r = x + (r - x) * k; h = Math.max(.5, y + (h - y) * k); f = z + (f - z) * k; } // upright: straight back
  f += off; out[0] = place.x + X * f + Z * r; out[1] = place.y + h; out[2] = place.z + Z * f - X * r; return out; }
export function at(t, place, aspect, eye, look) {
  let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].from) i++; const s = SHOTS[i], end = SHOTS[i + 1]?.from ?? film.length, u = Math.min(1, Math.max(0, (t - s.from) / (end - s.from))), slim = aspect < .85, g = s.glide && i ? span(t, s.from, s.from + s.glide) : 1;
  for (const [key, out] of [['eye', eye], ['look', look]]) { where(s, u, key, place, slim, p); if (g < 1) { where(SHOTS[i - 1], 1, key, place, slim, q); for (let j = 0; j < 3; j++) p[j] = mix(q[j], p[j], g); } out.set(p[0], p[1], p[2]); }
  return i;
}
