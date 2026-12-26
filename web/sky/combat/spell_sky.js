// The air of a great spell: far away it gets dark in one colour, near you nothing changes, so you and the animal stay as clear as they were.
// Three marks in the batch of spell_kit.js, nothing extra to draw. k: 0..1, low: colour just above the land, high: colour of the sky.
// Does something large show on the ground where it will land? Then what your own spell leaves there steps back, so the warning is read first.
export const warned = F => !!F.warnings?.some(s => s.source?.boss || s.source?.cue && !s.source.cue.light);
export function createAir(kit) {
  const a = kit.V(), b = kit.V(), c = kit.V(), d = kit.V(), f = kit.V(), r = kit.V();
  const wall = (far, foot, top, wide, f0, f1) => { const e = kit.camera.position; a.copy(e).addScaledVector(f, far).addScaledVector(r, -wide); b.copy(a).addScaledVector(r, wide * 2); a.y = b.y = foot; c.copy(b); d.copy(a); c.y = d.y = top; kit.quad('line', a, b, c, d, .4, .6, f0, f1, .49, .51); };
  return (k, low, high, x, y, z, r0, earth = 1) => {
    if (k < .01) return; f.copy(kit.back).negate(); f.y = 0; f.normalize(); r.set(-f.z, 0, f.x); const p = kit.p, e = kit.camera.position, far = Math.hypot(e.x - p.x, e.z - p.z) + 9;
    kit.style(high, high, .66 * k, 0); wall(far, p.y - .5, p.y + 5, 70, 0, .8); wall(far, p.y + 5, p.y + 60, 70, .8, 1);
    kit.style(low, low, .3 * k, .85); wall(far - 1, p.y - 1, p.y + 5, 70, 0, 1); wall(far - 1, p.y + 5, p.y + 22, 70, 1, 0);
    kit.style(high, high, .5 * k * earth, 0).flat('glow', x, y, z, r0 * 2, 0, .035); kit.flat('glow', x, y, z, r0 * 4.2, 1, .03); // the ground round them darkens, so that light on it shows
  };
}
