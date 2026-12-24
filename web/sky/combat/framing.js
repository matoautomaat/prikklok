// Adapt the island's existing foreground dissolve to the *drawn* combatants.
// A thin ray to the runner misses the blade and can leave the other fighter
// behind a column. Never rotate the controls or change the physical camera.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

export function combatFraming() {
  const centre = new Vector3(), other = new Vector3();
  const view = { dist: 8, focus: null, boss: false, clearance };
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
