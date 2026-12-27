// WOLKENTUIN: she sees that your hands are full. While you cook, carry a plate or have only just given it, her small stories and her pointing wait; and right in front of the lens she is thin.
//   const H = createHands(() => parts.resto)     H.full(dt) -> true: not now     H.begins: this picture you began to cook (what she was just saying goes)
//   beside(lens, x, y, z, h) -> 0..1             how much of somebody is drawn who stands there (feet at y, so tall): nothing right before the lens, all from a good metre on
const { hypot, max } = Math;
export const WAIT = 4, GONE = .65, WHOLE = 1.25;
export function createHands(resto) {
  let left = 0, was = false; const H = { begins: false, full(dt) { const R = resto(), cooks = !!R?.busy; H.begins = cooks && !was; was = cooks; left = cooks || R?.part?.('acts')?.has ? WAIT : max(0, left - dt); return left > 0; } }; return H;
}
export function beside(e, x, y, z, h = 1.6) { // e: the matrix of the lens (elements)
  if (!e) return 1; const d = hypot(e[12] - x, e[14] - z, max(0, y - e[13], e[13] - y - h)), k = (d - GONE) / (WHOLE - GONE); return k <= 0 ? 0 : k >= 1 ? 1 : k;
}
