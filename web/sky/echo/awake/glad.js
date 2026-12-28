// WOLKENTUIN, the awake garden: two cheerful ghosts at the pond. The little one that liked to frighten you sits on a lily leaf and waves; a lantern takes a walk along the water.
// They want nothing, they do nothing to you, and they are gone when the garden sleeps.
//   createGlad({ imp, lamp, show, say, top }) -> { update(dt, me, on, thin) }      on: 0..1, how awake it is at the pond
import { POND } from '../../places/haunt.js';
const { sin, cos, hypot, atan2, PI, min, exp } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
export const LEAF = [POND.x + 3.4, POND.z + 2.3], WALK = POND.r + 1.7; // his leaf on the water; how far from the middle the lantern walks
export function createGlad({ imp, lamp, show, say, top }) {
  let T = 0, on = false, near = false, next = 6, yaw = .8, a = 2.4, wait = 0, face = 0, said = 0;
  return {
    get on() { return on; },
    update(dt, me, much) {
      const want = much > .5; if (want !== on) { on = want; for (const g of [imp, lamp]) { show(g, on); if (on) { g.mood('happy'); g.play('float'); } } } if (!on) return; T += dt; const k = min(1, (much - .5) * 4), turn = (from, to, v) => from + wrap(to - from) * (1 - exp(-v * dt));
      // on his leaf: he looks at you, waves when you come, and now and then he turns round for joy
      const [x, z] = LEAF, d = hypot(me.x - x, me.z - z); yaw = turn(yaw, d < 14 ? atan2(me.x - x, me.z - z) : .8 + .5 * sin(T * .2), 3); if (d < 9 && !near) { near = true; next = 9; imp.play('wave', { once: true, then: () => imp.play('float') }); if (!said) { said = 1; say(imp, 'haunt.b.morning', 3); } } else if (d > 12) near = false; if ((next -= dt) < 0) { next = 8 + 5 * sin(T) ** 2; imp.play(sin(T * 7) > 0 ? 'spin' : 'laugh', { once: true, then: () => imp.play('float') }); }
      imp.set(x, POND.y + .12 + .05 * sin(T * 1.3), z, yaw); imp.fade(k);
      // along the water, slowly; when you are close it stops and greets
      const lx = POND.x + sin(a) * WALK, lz = POND.z + cos(a) * WALK, e = hypot(me.x - lx, me.z - lz), way = sin(T * .05) > -.3 ? 1 : -1; if (e < 3 && wait <= 0) { wait = 14; lamp.play('wave', { once: true, then: () => lamp.play('float') }); } wait -= dt; if (!(e < 3.6)) a += way * dt * .42 / WALK; face = turn(face, e < 3.6 ? atan2(me.x - lx, me.z - lz) : a + way * PI / 2, 3); lamp.set(lx, top(lx, lz) + .42 + .10 * sin(T * 1.1), lz, face); lamp.fade(k);
    },
  };
}
