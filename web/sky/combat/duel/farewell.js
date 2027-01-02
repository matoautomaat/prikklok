// THE END OF SIVARRE, the part that is the same wherever you see it: in your own fight, in the fight of a friend, and at home when you leave early. A crack runs over the mirror of the mask,
// the light goes out through the cracks, and the body goes down into its own reflection; the reflection stays a moment longer. t: seconds of the scene (END in table.js).
import { END } from './table.js';
const { min, max, random } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, part = ([a, b], t) => soft((t - a) / (b - a));
export function farewell(B, court, t, dt) { // -> 0 there, 1 gone
  const R = B.root.position, c = part(END.crack, t), l = part(END.light, t), g = part(END.fade, t), w = part(END.twin, t), M = B.rig.meshes; B.crack(c, l);
  for (const m of [M.body, M.blade, M.light]) if (m) m.userData.dim = 1 - w;
  if (g > 0) { B.gone = [court?.ground ?? R.y, 1.1]; B.fade(1 - g); if (court && random() < dt * 5 * (1 - g)) { const a = random() * 6.28, r = random() * 1.3; court.ripple(R.x + Math.sin(a) * r, R.z + Math.cos(a) * r, .3); } }
  return t >= END.over ? 1 : 0;
}
export function restore(B) { B.crack(0, 0); B.gone = null; for (const m of Object.values(B.rig.meshes)) if (m) m.userData.dim = 1; }
