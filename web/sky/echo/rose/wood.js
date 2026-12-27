// WOLKENTUIN, the hundred-year night, film 2: the forest transforms. The stage, the front of colour and the list of shots. Every picture is a function of the moment T alone (T: the clock of the song; wood_cuts.js says which second of which shot belongs to it).
//   const F = createWood({ low })     F.pose(T, camera)  puts everything in the state of T     F.scene     F.shot(T)     F.END     F.dispose()
import { THREE, V, U, clamp, ease, mix, backdrop, floats, shafts } from './wood_paint.js';
import { NEAR } from './wood_near.js';
import { FAR } from './wood_far.js';
import { END, CUTS, cutAt } from './wood_cuts.js';
export { END, CUTS };
const GOES = ['drop', 'elowen']; // with less movement the lens stands still in every shot, but goes along with these two
export const SHOTS = [...NEAR, ...FAR]; const BY = Object.fromEntries(SHOTS.map(s => [s.id, s]));
export function createWood({ low = false, kit = {}, still = false } = {}) {
  const scene = new THREE.Scene(), sky = backdrop(), float = floats(48, { order: 20 }), star = floats(90, { order: 32 }), near = floats(44, { add: false, order: 40 }), rays = shafts(), made = new Map(); scene.add(sky, float, star, near, rays); scene.matrixWorldAutoUpdate = true; let flash = 0, beam = 0;
  const F = {
    scene, END, float, star, near, low, kit, k(v) { U.uK.value = v; if (v === 0) U.uFront.value.w = -1; }, front(x, y, z, r, edge = .8) { U.uK.value = 0; U.uFront.value.set(x, y, z, r); U.uEdge.value = edge; }, at(p) { const f = U.uFront.value; return Math.max(U.uK.value, ease((f.w - Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z)) / U.uEdge.value)); }, soft(v) { U.uSoft.value = v; }, fog(a, b) { U.uFog.value.set(a, b); }, sun(x, y, z) { U.uSun.value.set(x, y, z).normalize(); }, flash(v) { flash = v; }, back(v) { U.uBack.value = v; }, cloth(v) { U.uCloth.value = v; }, turn(a) { sky.turn(a); }, rays(v) { beam = v; }, shade(v) { U.uShade.value = v; }, open(v) { U.uWide.value = v; },
    shot: T => BY[cutAt(T).id],
    stage(s) { let S = made.get(s.id); if (!S) { const G = new THREE.Group(); S = { low, kit, G, add: (...l) => G.add(...l) }; s.make(S, F); scene.add(G); made.set(s.id, S); } return S; },
    pose(song, cam) { F.song = song = clamp(song, 0, END); const cut = cutAt(song), T = cut.own, s = BY[cut.id], S = F.stage(s), t = T - s.from; F.other = !!cut.more.other; const k = clamp(t / (s.to - s.from)); for (const [id, q] of made) q.G.visible = id === s.id; U.uTime.value = F.T = T; F.asp = cam.aspect; flash = 0; F.k(0); F.back(-1); F.open(0); F.shade(0); beam = 0; F.soft(0); F.cloth(9); F.sun(-.45, .62, -.64); sky.turn(0); sky.visible = true; for (const f of [float, star, near]) f.begin(); let c = null; if (still && !GOES.includes(s.id)) { const h = mix(cut.a, cut.b, .55) - s.from; c = s.step(clamp(h / (s.to - s.from)), h, F, S, s.from + h, cam.aspect < .85); for (const f of [float, star, near]) f.begin(); } const c2 = s.step(k, t, F, S, T, cam.aspect < .85); c ||= c2; if (cut.more.white === false) flash = 0; if (cut.more.day) { U.uK.value = U.uBack.value = 1; } if (still) flash = Math.min(flash, .3); for (const f of [float, star, near]) f.end(); U.uBlaze.value = flash; const tall = cam.aspect < .85;
      cam.fov = c.f * (tall ? c.tall || 1.45 : 1); cam.near = c.n || .05; cam.far = 400; cam.up.set(Math.sin(c.r || 0), Math.cos(c.r || 0), c.u ? -1 : 0); if (c.u) cam.up.set(Math.sin(c.r || 0), 0, -Math.cos(c.r || 0)); cam.position.set(...c.e); cam.lookAt(...c.l); cam.up.set(0, 1, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); rays.on(beam, cam); },
    whole(v) { for (const q of made.values()) q.G.visible = v; if (kit.garden) v ? scene.add(kit.garden) : kit.garden.removeFromParent(); }, dip: T => { const s = cutAt(T); return 1 - clamp(Math.min(T - s.from, s.to - T) / .35); }, // whole: everything at once, only to make the programs. dip: a short dark between two shots, for less movement
    dispose() { scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); made.clear(); kit.garden = null; },
  }; return F;
}
