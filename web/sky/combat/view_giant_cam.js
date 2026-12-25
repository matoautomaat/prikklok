// The lens in a fight with a giant: it stays behind you, a little higher, and goes so far back and looks so far up that your feet and
// its head are both in the picture. It only leans on the view of the player: whoever turns it himself is left alone (integration.js, quiet).
const { atan2, tan, sin, cos, min, max, exp, PI } = Math;
// near .. far: how far it may go back; feet, head: where these two may come, from the middle (0) to the edge (1) of the picture
export const LENS = { wide: { near: 10, far: 14, pitch: .27, feet: .8, head: .66 }, tall: { near: 11, far: 16, pitch: .33, feet: .62, head: .74 } };
// PHONE: a rock behind you used to lift the lens until it hung over your own head, and the giant was out of the picture. No steeper than this: what is left brings it closer.
export const STEEP = .7;
// Its snout shot past you towards the lens: does this point of its body (as wide as r) stand between the eye and you? 0: no .. 1: right before you.
export function before(at, eye, me, r) {
  const x = me.x - eye.x, y = me.y + .9 - eye.y, z = me.z - eye.z, l = x * x + y * y + z * z || 1, ax = at.x - eye.x, ay = at.y - eye.y, az = at.z - eye.z, u = (ax * x + ay * y + az * z) / l;
  if (u < -.1 || u > .95) return 0; const dx = ax - x * u, dy = ay - y * u, dz = az - z * u, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / r;
  return max(0, min(1, (1.35 - d) / .5)) * min(1, (.95 - u) / .12);
}
export function giantLens(camera, cam) {
  let high = 0, on = 0, back_ = 0, aim_ = null;
  return {
    // top: how high the giant reaches above the ground you stand on (half as much again when it flies: you read the dive from its head and talons. Your feet always win);
    // d: how far away it stands. Changes what cam.view wants: dist and look.
    aim(view, dt, d, top, quiet) {
      const L = camera.aspect < .85 ? LENS.tall : LENS.wide, zoom = max(.8, min(1.35, cam.zoom || 1)), half = (camera.fov || 50) * PI / 360; high ||= top; high += (top - high) * (1 - exp(-(top > high ? 2.6 : 1.6) * dt));
      if (!quiet) cam.pitch += (L.pitch - cam.pitch) * (1 - exp(-3 * dt));
      let dist = L.near, feet, head, back, rise; // step back until both fit
      for (;; dist += .5) { rise = sin(L.pitch) * dist; back = cos(L.pitch) * dist; feet = atan2(1.45 + rise, back - .5); head = atan2(high * 1.03 - 1.35 - rise, back + d); if (feet + head < half * (L.feet + L.head) || dist >= L.far) break; }
      back_ ||= dist; back_ += (dist - back_) * (1 - exp(-3.2 * dt));
      const now = cam.now || { dist: back_, pitch: L.pitch }, P = max(.03, now.pitch), D = now.dist || back_; rise = sin(P) * D; back = cos(P) * D; feet = atan2(1.45 + rise, back); head = atan2(high * 1.03 - 1.35 - rise, back + d); // as the lens stands this moment, also when a rock keeps it close
      const middle = max(feet - half * L.feet, min(feet - half * .3, half * L.head - head)); // your own feet are never given up: then its crest may touch the edge
      const look = rise + tan(min(P, 1.3)) * 3 - tan(middle) * (back + 3) - .7; aim_ = aim_ === null ? look : aim_ + (look - aim_) * (1 - exp(-7 * dt)); on = min(1, on + dt * 1.6);
      view.steep = STEEP; view.dist = back_ * zoom; view.look = on * on * (3 - 2 * on) * aim_ * max(0, min(1, (1.35 - P) / .3)); /* CAMERA: right over your head, with a rock beside you, it only looks at you; looking up from there turned the whole picture over */ return view;
    },
    reset() { high = on = back_ = 0; aim_ = null; },
  };
}
