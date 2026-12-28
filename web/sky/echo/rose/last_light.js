// WOLKENTUIN, the hundred-year night, film 3: the light of that room on everybody the paint of the game draws (you, her, the guests). Exactly as wood_light.js does it for film 2:
//   const L = createLight(look, scene)   L.set({ lamp: Vector3, k, warm })   L.on() just before the stage is drawn, L.off() right after it: the light of the game has never been away
import { THREE } from './last_room.js';
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// night: a thin cold moon from the window, one lamp. gold: the party of a hundred years ago
const NIGHT = { sunDir: [-.35, .6, .72], sunCol: [.105, .125, .20], shade: [.055, .060, .115], fogCol: [.004, .005, .012], up: [.10, .13, .26], down: [.12, .07, .05], rim: [.22, .32, .62], glow: [.02, .02, .04], fogN: [9, 60, -14, -46], fogNear: 9, fogFar: 60, dark: .30, eve: 1, night: .55, rain: 0, sunny: 0, moon: 0 };
const GOLD = { ...NIGHT, sunDir: [-.25, .55, .8], sunCol: [1.0, .74, .42], shade: [.50, .30, .24], up: [.9, .62, .38], down: [.7, .36, .22], rim: [1, .82, .5], fogCol: [.20, .09, .03], night: 0, dark: 0 };
export function createLight(look, scene) {
  const U = look.U, kept = {}, lamps = U.lamps.value.map(() => 0), sun = new THREE.DirectionalLight(0xffffff, 2.5), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.2), mine = new THREE.Vector4(0, -99, 0, 0); let on = false, warm = 0, box = null; sun.position.set(-3, 8, 6); scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog('#000', 9, 60);
  const put = (k, v) => { const u = U[k]; if (!u) return; if (typeof v === 'number') { if (!(k in kept)) kept[k] = u.value; u.value = v; } else { if (!(k in kept)) kept[k] = u.value.clone(); if (u.value.isColor) u.value.setRGB(...v); else u.value.set(...v); } };
  return { sun, hemi,
    set({ lamp, k = 1, warm: q = 0 }) { mine.set(lamp.x, lamp.y, lamp.z, k); warm = q; },
    on() { if (on) return; on = true; for (const k in NIGHT) put(k, typeof NIGHT[k] === 'number' ? NIGHT[k] + (GOLD[k] - NIGHT[k]) * warm : mix(NIGHT[k], GOLD[k], warm)); put('mine', mine.toArray()); if (U.glowBox) put('glowBox', [9e3, 9e3, 1e-4, 1e-4]); U.lamps.value.forEach((l, i) => { lamps[i] = l.w; l.w = 0; }); },
    off() { if (!on) return; on = false; for (const k in kept) { const u = U[k]; if (typeof kept[k] === 'number') u.value = kept[k]; else u.value.copy(kept[k]); delete kept[k]; } U.lamps.value.forEach((l, i) => { l.w = lamps[i]; }); },
    dispose() { this.off(); sun.removeFromParent(); hemi.removeFromParent(); sun.target.removeFromParent(); } };
}
