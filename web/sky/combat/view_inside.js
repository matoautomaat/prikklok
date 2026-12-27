// A big animal and the lens: when it stands or falls so close that the lens is inside it, it is a thin shape until it is past, as with the giants (view_giant.js). Pure numbers.
// With me: also while it stands between the lens and you, so that you always see yourself (three guards round you, the phone upright). Beside or behind you it stays whole.
//   thinFor(e, B, eye, me?) -> how much of it you see: 1, down to SEEN     e, me: { x, y, z } at the feet, B: { r, h } in metres, eye: { x, y, z }
export const SEEN = .3, TALL = 1.7, LOW = .8, CLOSE = 4.3; // outside only the tall ones fill the picture; in a room the lens stands so close that one of a metre does too: then only within CLOSE metres of it
const part = x => Math.min(1, Math.max(0, x)), soft = k => k * k * (3 - 2 * k);
export function thinFor(e, B, eye, me = null) {
  const low = !(B.h > TALL); if (low) { if (!me || !eye || !(e.x - eye.x < CLOSE && eye.x - e.x < CLOSE)) return 1; B = drawn(B); if (!(B.h > LOW)) return 1; } const cover = me ? before(e, B, eye, me) * (low ? soft(part((CLOSE - Math.hypot(eye.x - e.x, eye.z - e.z)) / .7)) : 1) : 0, all = 1 - (1 - SEEN) * cover, r = Math.max(B.r, B.h * .28), high = eye.y - (e.y || 0); if (high < -.3 || high > B.h * 1.25 + .4) return all;
  return Math.min(all, SEEN + (1 - SEEN) * soft(part((Math.hypot(eye.x - e.x, eye.z - e.z) - r - .15) / .75)));
}
function before(e, B, eye, me) { // 0: it hides nothing of you, 1: it stands right before you
  const x = me.x - eye.x, z = me.z - eye.z, l = Math.hypot(x, z); if (l < .5) return 0; const a = ((e.x - eye.x) * x + (e.z - eye.z) * z) / l; if (a <= 0 || a >= l) return 0;
  const side = Math.abs((e.x - eye.x) * z - (e.z - eye.z) * x) / l, high = eye.y + (me.y + 1.1 - eye.y) * a / l - (e.y || 0); // how far beside the line to you, and how high that line runs over its feet
  return soft(part((B.r * .8 + .5 - side) / .6)) * soft(part((l - a - .3) / .6)) * part((B.h - high) / .4) * part((high + .6) / .4);
}
// As it is drawn: horns, a crest and a long tail stand out of the measures of the rules (a fish of 1.1 m that floats is almost two metres high in the picture).
const BODY = new WeakMap();
function drawn(B) {
  const m = B.body?.mesh, g = m?.geometry; if (!g) return B; let o = BODY.get(m); if (!o) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; BODY.set(m, o = { h: 0, r: 0, top: b.max.y, long: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) }); }
  o.h = Math.max(B.h, (o.top * .92 + m.matrix.elements[13]) * B.size); o.r = Math.max(B.r, o.long * .55 * B.size); return o;
}
