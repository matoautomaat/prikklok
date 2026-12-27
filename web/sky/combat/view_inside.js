// A big animal and the lens: when it stands or falls so close that the lens is inside it, it is a thin shape until it is past, as with the giants (view_giant.js). Pure numbers.
// With me: also while it stands between the lens and you, so that you always see yourself (three guards round you, the phone upright). Beside or behind you it stays whole.
//   thinFor(e, B, eye, me?) -> how much of it you see: 1, down to SEEN     e, me: { x, y, z } at the feet, B: { r, h } in metres, eye: { x, y, z }
export const SEEN = .3, TALL = 1.7; // small ones never fill the picture
const part = x => Math.min(1, Math.max(0, x)), soft = k => k * k * (3 - 2 * k);
export function thinFor(e, B, eye, me = null) {
  if (!(B.h > TALL)) return 1; const cover = me ? before(e, B, eye, me) : 0, all = 1 - (1 - SEEN) * cover, r = Math.max(B.r, B.h * .28), high = eye.y - (e.y || 0); if (high < -.3 || high > B.h * 1.25 + .4) return all;
  return Math.min(all, SEEN + (1 - SEEN) * soft(part((Math.hypot(eye.x - e.x, eye.z - e.z) - r - .15) / .75)));
}
function before(e, B, eye, me) { // 0: it hides nothing of you, 1: it stands right before you
  const x = me.x - eye.x, z = me.z - eye.z, l = Math.hypot(x, z); if (l < .5) return 0; const a = ((e.x - eye.x) * x + (e.z - eye.z) * z) / l; if (a <= 0 || a >= l) return 0;
  const side = Math.abs((e.x - eye.x) * z - (e.z - eye.z) * x) / l, high = eye.y + (me.y + 1.1 - eye.y) * a / l - (e.y || 0); // how far beside the line to you, and how high that line runs over its feet
  return soft(part((B.r * .8 + .5 - side) / .6)) * soft(part((l - a - .3) / .6)) * part((B.h - high) / .4) * part((high + .6) / .4);
}
