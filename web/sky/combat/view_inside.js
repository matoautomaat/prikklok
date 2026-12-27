// A big animal and the lens: when it stands or falls so close that the lens is inside it, it is a thin shape until it is past, as with the giants (view_giant.js). Pure numbers.
//   thinFor(e, B, eye) -> how much of it you see: 1, down to SEEN     e: { x, y, z }, B: { r, h } in metres, eye: { x, y, z }
export const SEEN = .3, TALL = 1.7; // small ones never fill the picture
export function thinFor(e, B, eye) {
  if (!(B.h > TALL)) return 1; const r = Math.max(B.r, B.h * .28), high = eye.y - (e.y || 0); if (high < -.3 || high > B.h * 1.25 + .4) return 1;
  const k = Math.min(1, Math.max(0, (Math.hypot(eye.x - e.x, eye.z - e.z) - r - .15) / .75)); return SEEN + (1 - SEEN) * k * k * (3 - 2 * k);
}
