// WOLKENTUIN: what is thin and tall opens before the one you fight too. world.js opens a post when it stands between the lens and YOU (`opens`, `covers`);
// a tree, a pole or a gate that stood before the animal stayed shut (a play test, 27-12-2026). So while you fight and one of these posts stands before the
// one you look at, STAND goes to the line between the lens and you, as if something stood there. The rest is the opening that was there already.
//   const front = createFront(w, things, posts)   things: what gets the hole (a mesh or a group); posts: [{ x, y, z }], they may move
//   front.step(camera, me)                        every picture, before the world is drawn
export function createFront(w, things, posts) {
  const STAND = { x: 0, y: -99, z: 0 }; w.opens?.(things, [...posts, STAND]);
  return { STAND, step(camera, me) {
    STAND.y = -99; const q = w.cam?.view?.focus; if (!q) return; const e = camera.position, dx = q.x - e.x, dz = q.z - e.z, l = Math.hypot(dx, dz) || 1;
    for (const p of posts) { const a = ((p.x - e.x) * dx + (p.z - e.z) * dz) / l; if (a > 0.3 && a < l - 0.3 && Math.abs(p.y - me.y) < 3 && Math.abs((p.x - e.x) * dz - (p.z - e.z) * dx) / l < 0.85 * Math.max(0.5, a / l)) { STAND.x = (e.x + me.x) / 2; STAND.y = me.y; STAND.z = (e.z + me.z) / 2; return; } }
  } };
}
