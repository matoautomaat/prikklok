// WOLKENTUIN, the hundred-year night, film 2: the light on Elowen's figure. Her paint is that of the game (look.js) and lives in the dusk of the haunted garden; on this stage it is a summer morning.
//   const L = createLight(look, scene)     L.on() just before the stage is drawn, L.off() right after it: the light of the game has never been away
import { THREE } from './wood_paint.js';
const MORNING = { sunDir: [-.30, .55, .78], sunCol: [1.05, .93, .76], shade: [.34, .39, .74], fogCol: [.624, .768, .888], up: [.397, .578, 1], down: [.485, .571, .27], rim: [1, .896, .672], glow: [1, .761, .434], fogN: [40, 620, -14, -46], fogNear: 40, fogFar: 620, dark: 0, eve: 0, night: 0, rain: 0, sunny: 1, moon: 0, mine: [0, -999, 0, 0] }; // a summer morning at .42 of the day, measured in look.js; the sun a little to the side of the lens
export function createLight(look, scene) {
  const U = look.U, sun = new THREE.DirectionalLight(0xffffff, 2.552), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.5), kept = {}, lamps = U.lamps.value.map(() => 0); let on = false; sun.color.setRGB(1, .815, .552); hemi.color.setRGB(.397, .578, 1); hemi.groundColor.setRGB(.485, .571, .27); sun.position.set(...MORNING.sunDir).multiplyScalar(40); scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog('#cde', 40, 620);
  return { sun, hemi,
    on() { if (on) return; on = true; for (const k in MORNING) { const u = U[k], v = MORNING[k]; if (!u) continue; if (typeof v === 'number') { kept[k] = u.value; u.value = v; } else { (kept[k] ||= u.value.clone()).copy(u.value); u.value.isColor ? u.value.setRGB(...v) : u.value.set(...v); } } U.lamps.value.forEach((l, i) => { lamps[i] = l.w; l.w = 0; }); },
    off() { if (!on) return; on = false; for (const k in MORNING) { const u = U[k]; if (!u) continue; if (typeof MORNING[k] === 'number') u.value = kept[k]; else u.value.copy(kept[k]); } U.lamps.value.forEach((l, i) => { l.w = lamps[i]; }); },
    dispose() { this.off(); sun.removeFromParent(); hemi.removeFromParent(); sun.target.removeFromParent(); } };
}
