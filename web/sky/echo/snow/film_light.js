// WOLKENTUIN, the snow quest, the light of the film: night blue, and from the moment the doors open a golden pink sunrise. It does not ask what time it is in the game.
//   const L = createLight(K)   L.on(T, lens, face)  just before a picture is drawn   L.off()  right after it: the light of the game has never been away
//   SUN, MOON: where they stand. keyOf(T): from where her own soft light comes
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { min, max } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = k => (k = clamp(k)) * k * (3 - 2 * k), V = (...a) => new THREE.Vector3(...a);
export const SUN = V(.545, .10, -.832).normalize(), MOON = V(-.13, .255, -.963).normalize();
// one row for each light. pow: how bright the sun or moon falls on things
const ROWS = {
  night: { sun: '#a9bcf2', pow: .56, shade: '#2a3a78', up: '#33488c', down: '#1b2748', rim: '#a8c4ff', top: '#02050f', mid: '#081433', low: '#1d3468', fog: '#0f1c42', glow: '#3e538a', cl: '#33426c', cm: '#182342', cs: '#0a1026', ce: '#7c92c8', stars: 1, moon: 1, sunny: 0, rays: 0, dark: 1, eve: 0, night: 1, expo: 1.10, wet0: '#030a1c', wet1: '#0d2550' },
  dawn: { sun: '#e9bcc6', pow: .62, shade: '#46508f', up: '#6470b6', down: '#4c4668', rim: '#ffc9cf', top: '#0f1c50', mid: '#53569a', low: '#e39aa4', fog: '#6a659c', glow: '#efa79a', cl: '#c39ab4', cm: '#64609c', cs: '#2a3068', ce: '#f6c6bc', stars: .3, moon: .3, sunny: 0, rays: .2, dark: .55, eve: 0, night: .5, expo: 1.04, wet0: '#081434', wet1: '#4a5a94' },
  rise: { sun: '#ffd0a0', pow: .98, shade: '#7a7cc4', up: '#9a9ce0', down: '#a88894', rim: '#ffe0c0', top: '#3a5cb0', mid: '#b79acb', low: '#ffbf98', fog: '#d0a8bc', glow: '#ffbd86', cl: '#ffd2bc', cm: '#d3a2be', cs: '#7a72b0', ce: '#ffe6bc', stars: 0, moon: 0, sunny: 1, rays: .8, dark: .16, eve: 0, night: .08, expo: .95, wet0: '#1c3670', wet1: '#c88fa6' },
};
const HUES = ['sun', 'shade', 'up', 'down', 'rim', 'top', 'mid', 'low', 'fog', 'glow', 'cl', 'cm', 'cs', 'ce', 'wet0', 'wet1'], TO = { shade: 'shade', up: 'up', down: 'down', rim: 'rim', top: 'skyTop', mid: 'skyMid', low: 'skyLow', fog: 'fogCol', glow: 'glow', cl: 'cloudLit', cm: 'cloudMid', cs: 'cloudShade', ce: 'cloudEdge' }, NUM = ['stars', 'moon', 'sunny', 'rays', 'dark', 'eve', 'night'];
for (const r of Object.values(ROWS)) for (const h of HUES) r[h] = new THREE.Color(r[h]);
// 0 night, 1 dawn, 2 the sun is there
export const stageOf = T => soft((T - 65.8) / 7) * .55 + soft((T - 76) / 4) * .45 + soft((T - 82) / 3.2);
// her own light: beside the lens and a little above it, in every shot that is near her. [from, to, how far to the side, how high, colour, how much of it]
const COLD = [1.0, 1.06, 1.22], GOLD = [1.22, 1.04, .88], FACE = [[9, 20, -.6, .38, COLD, .95], [33.5, 41, -.6, .55, COLD, .75], [41, 46.9, -.5, .6, COLD, .55], [46.9, 49.5, .5, .8, COLD, .6], [49.5, 50.4, .7, .32, COLD, .95], [55, 58, .3, .6, COLD, .5], [60.4, 62.4, .6, .5, COLD, .85], [62.4, 64.4, .6, .5, COLD, .9], [64.4, 65.6, .45, .36, COLD, 1.05], [72, 77.6, .55, .3, GOLD, .92], [77.6, 81, .6, .75, [1.0, .84, .92], .72], [88.6, 90.6, .6, .3, GOLD, .92]];
export const keyOf = T => FACE.find(q => T >= q[0] && T < q[1]) || null;
export function createLight(K) {
  const look = K.w.look, U = look.U, R = K.w.renderer, scene = K.w.scene, kept = new Map(), row = { ...ROWS.night }; for (const h of HUES) row[h] = row[h].clone();
  const wet = { deep: { value: row.wet0 }, sheen: { value: row.wet1 }, lamp: { value: MOON.clone() }, shine: { value: new THREE.Color() }, pow: { value: .5 } }, d = V(), side = V(); let on = false, expo = 1; const at = { sun: V(), aim: V(), near: 0, far: 0, fog: new THREE.Color(), power: 0 };
  const save = (k, u) => { const v = u.value; if (typeof v === 'number') kept.set(k, v); else { const c = kept.get(k); if (c?.copy) c.copy(v); else kept.set(k, v.clone()); } };
  return { wet, row,
    on(T, lens, face, w = 1) { // w: 1 the light of the film, 0 that of the game
      if (on || !U?.skyTop) return; on = true; const s = stageOf(T), a = s < 1 ? ROWS.night : ROWS.dawn, b = s < 1 ? ROWS.dawn : ROWS.rise, k = s < 1 ? s : s - 1; for (const h of HUES) row[h].copy(a[h]).lerp(b[h], k); for (const n of [...NUM, 'pow', 'expo']) row[n] = a[n] + (b[n] - a[n]) * k;
      for (const h in TO) { save(TO[h], U[TO[h]]); U[TO[h]].value.lerp(row[h], w); } for (const n of NUM) if (U[n]) { save(n, U[n]); U[n].value += (row[n] - U[n].value) * w; } for (const n of ['sunCol', 'sunDir', 'disc', 'moonAt', 'moonSun', 'fogNear', 'fogFar', 'fogN', 'rain']) if (U[n]) save(n, U[n]);
      U.moonAt.value.copy(MOON); U.moonSun.value.set(0, 1, 1); U.disc.value.copy(SUN); U.rain.value *= 1 - w; const q = keyOf(T), sky = soft((s - .5) / 1.1); d.copy(MOON).setY(.62).normalize().lerp(side.set(.74, .46, .5), sky).normalize(); // wide: from the moon, later from the side of the sun and a little to us
      const c = U.sunCol.value; at.power = 0; if (q) { d.copy(lens).sub(face).setY(0).normalize(); side.set(d.z, 0, -d.x); d.addScaledVector(side, q[2]).setY(q[3]).normalize(); c.setRGB(...q[4]).multiplyScalar(q[5]); } else { c.copy(row.sun).multiplyScalar(row.pow); if (T >= 86.4 && T < 88.6) c.setRGB(.70, .82, .98); } /* the highest terrace: cold ice, so that the lamps are what is warm */ U.sunDir.value.copy(d);
      U.fogNear.value = 60; U.fogFar.value = 640; U.fogN.value.x = 60; U.fogN.value.y = 640; at.fog.copy(scene.fog.color); at.near = scene.fog.near; at.far = scene.fog.far; scene.fog.color.copy(row.fog); scene.fog.near = 60; scene.fog.far = 640; expo = R.toneMappingExposure; R.toneMappingExposure = expo + (row.expo - expo) * w;
      const L = look.sun; if (L) { at.sun.copy(L.position); at.aim.copy(L.target.position); L.target.position.set(face.x, face.y - .6, face.z); L.position.copy(L.target.position).addScaledVector(d, 70); L.updateMatrixWorld(); L.target.updateMatrixWorld(); }
      wet.lamp.value.copy(MOON).lerp(SUN, soft((s - .9) / .6)).normalize(); wet.pow.value = row.pow * .72; wet.shine.value.copy(row.sun).multiplyScalar(.5 + .9 * row.sunny + .5 * row.moon);
    },
    off() { if (!on) return; on = false; for (const [k, v] of kept) { if (typeof v === 'number') U[k].value = v; else U[k].value.copy(v); } R.toneMappingExposure = expo; scene.fog.color.copy(at.fog); scene.fog.near = at.near; scene.fog.far = at.far; const L = look.sun; if (L) { L.position.copy(at.sun); L.target.position.copy(at.aim); L.updateMatrixWorld(); L.target.updateMatrixWorld(); } },
  };
}
