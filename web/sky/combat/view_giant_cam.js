// The lens in a fight with a giant: it stays behind you, a little higher and further off, and looks so far up that your feet and its
// head are both in the picture. It only leans on the view of the player: whoever turns it himself is left alone (integration.js, quiet).
const { atan2, tan, sin, cos, min, max, exp, PI } = Math;
export const LENS = { wide: { dist: 10.4, pitch: .33 }, tall: { dist: 11, pitch: .4 } };
export function giantLens(camera, cam) {
  let high = 0, on = 0;
  return {
    // top: how high the giant reaches above the ground you stand on; d: how far away it stands. Returns what cam.view wants.
    aim(view, dt, d, top, quiet) {
      const L = camera.aspect < .85 ? LENS.tall : LENS.wide, zoom = max(.8, min(1.35, cam.zoom || 1)); high ||= top; high += (top - high) * (1 - exp(-(top > high ? 3 : 1.6) * dt));
      if (!quiet) cam.pitch += (L.pitch - cam.pitch) * (1 - exp(-3 * dt));
      const dist = (L.dist + max(0, 4.5 - d) * .5) * zoom, rise = sin(L.pitch) * dist, back = cos(L.pitch) * dist, eye = 1.35 + rise, half = (camera.fov || 50) * PI / 360;
      const feet = atan2(eye + .1, back - .5), head = atan2(high * 1.04 - eye, back + d); // under and above the horizon of the lens
      const middle = min(feet - half * .86, max(feet - half * .9, (feet - head) / 2)); // your own feet are never given up: then its crest may touch the edge
      on = min(1, on + dt * 1.6);
      view.dist = dist; view.look = on * on * (3 - 2 * on) * (rise + tan(L.pitch) * 3 - tan(middle) * (back + 3) - .7); return view;
    },
    reset() { high = on = 0; },
  };
}
