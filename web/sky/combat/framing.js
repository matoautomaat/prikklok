// Adapt the island's existing foreground dissolve to the *drawn* combatants.
// A thin ray to the runner misses the blade and can leave the other fighter
// behind a column. Never rotate the controls or change the physical camera.
// Order: you, the limb that is going to hit, the ground you can step to.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

export function combatFraming() {
  const centre = new Vector3(), other = new Vector3();
  const view = { dist: 8, focus: null, boss: false, calm: true, clearance, watch, clear() { view.focus = null; } }, eye = new Vector3();
  // Whose blow is on its way: that one is held open, before the one you chose. The opening slides over in .12 s, it never jumps.
  function watch(at, yaw, reach, boss, dt) {
    if (!at) { view.focus = null; return; }
    const x = at.x + Math.sin(yaw) * reach, z = at.z + Math.cos(yaw) * reach, k = view.focus ? 1 - Math.exp(-14 * dt) : 1;
    eye.set(eye.x + (x - eye.x) * k, eye.y + (at.y - eye.y) * k, eye.z + (z - eye.z) * k);
    view.focus = eye; view.boss = boss;
  }
  function clearance(camera, hole, size) {
    // The world has already projected the runner. hole.w is its distance
    // less 70 cm. Keep the floor and anything behind the actors intact.
    const focal = .5 * size.y * camera.projectionMatrix.elements[5];
    const depth = hole.w + .7;
    const px = focal / Math.max(1, depth);
    const guard = px * 2.45;
    hole.z = guard;
    if (!view.focus) return null;
    other.copy(view.focus);
    centre.copy(other); centre.y += view.boss ? 1.45 : .8;
    centre.applyMatrix4(camera.matrixWorldInverse);
    const ahead = -centre.z;
    if (ahead <= 1) return null;
    centre.applyMatrix4(camera.projectionMatrix);
    if (Math.abs(centre.x) > 1 || Math.abs(centre.y) > 1 || centre.z > 1) return null;

    // Enclose the player's reach and the target's silhouette in one ellipse.
    // Bound the offset during manual looks so a distant target cannot erase
    // the scenery. The built-in dither softens the outer 16 percent.
    const dx = (centre.x + 1) * size.x * .5 - hole.x;
    const dy = (centre.y + 1) * size.y * .5 - hole.y;
    const span = Math.hypot(dx, dy * .8);
    const pad = Math.min(guard, focal / ahead * (view.boss ? 2.28 : 1.38));
    const shift = Math.min(px * 1.55, Math.max(0, (span + pad - guard) * .5));
    const u = shift / Math.max(1, span);
    hole.x += dx * u; hole.y += dy * u;
    hole.z = guard + shift;
    // Do not open up distant walls beyond the two principals.
    hole.w = Math.max(hole.w, Math.min(depth + 2.6, ahead - .55));
    return other;
  }
  return view;
}

// The animal whose blow lands first, of those that can reach you. A blow that has fallen does not count any more.
export function threat(F, near = 12) {
  let best = null, soon = Infinity;
  for (const e of F.enemies) {
    const q = e.cue; if (!q || e.hp <= 0 || !(q.duration > q.t)) continue;
    const left = q.duration - q.t, d = Math.hypot(e.x - F.player.x, e.z - F.player.z);
    if (d < near && left < soon) { soon = left; best = e; }
  }
  return best;
}
// How far to turn for it (radians). delta: to the one you chose, other: to the one that strikes, edge and keep: how far beside your line each of them is still in the picture.
// Just enough to have it in the picture, and never so far that the one you chose leaves it.
export function glance(delta, other, edge, keep = edge) {
  const want = Math.sign(other) * Math.max(0, Math.abs(other) - edge);
  return Math.max(delta - keep, Math.min(delta + keep, want));
}
// How far beside your line (radians, seen from you) something at d metres may stand and still be in the picture. The lens is back metres
// behind you and sees half radians to each side: what is close to you stays in view much longer than what is far.
export function room(d, back, half) {
  const s = back * Math.sin(half);
  return Math.min(d > back * .55 ? 2.2 : Math.PI, d <= s ? Math.PI : half + Math.asin(s / d));
}
// How much the picture has to turn, from yaw. o: { e, d: the one you chose and how far, danger, me, yaw, now: the lens as it is, fov, aspect, tight: keep it right before you }
export function steer({ e, d, danger, me, yaw, now, fov, aspect, tight }) {
  const to = q => { const a = Math.atan2(q.x - me.x, q.z - me.z) - yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
  const delta = to(e); if (tight) return delta;
  // Keep a close boss near our forward line. A wide dead zone can leave the lens behind the temple spire after a charge crosses us.
  let slack = e.boss ? .22 : aspect < .85 ? .4 : .85; if (!danger) return Math.sign(delta) * Math.max(0, Math.abs(delta) - slack);
  // A blow is on its way: turn just far enough to see who gives it.
  const half = Math.atan(Math.tan(fov * Math.PI / 360) * aspect) * .8, back = Math.max(2, now.dist * Math.cos(now.pitch)), keep = room(d, back, half);
  slack = Math.min(slack, keep); if (danger === e) return Math.sign(delta) * Math.max(0, Math.abs(delta) - slack);
  const o = to(danger), edge = room(Math.hypot(danger.x - me.x, danger.z - me.z), back, half);
  return Math.abs(o) > edge ? glance(delta, o, edge, keep) : Math.sign(delta) * Math.max(0, Math.abs(delta) - slack);
}
