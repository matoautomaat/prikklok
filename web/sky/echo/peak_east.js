// WOLKENTUIN, the mountain of the giants: the Daughter's Back comes to life. All numbers come from places/peak_east.js, so you always stand on what you see.
// Everything that stands still is one drawing for each paint (echo/cells.js), with only the squares you see.
//   const E = createEast(X)     E.update(dt, room) once a picture; room: '' outside      E.dispose()
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { carrier, createCells } from './cells.js';
import { createPinery } from './pinery.js';
import { maker } from './skerry/build.js';
import * as E from '../places/peak_east.js';
import { farRidge, rockMat, splitPeak, stones } from './peak_east/rock.js';
import { iceMat, frozenFall } from './peak_east/ice.js';
import { createLive, layLive } from './peak_east/live.js';
import { createFinds, layFinds } from './peak_east/finds.js';
import { tuck } from './peak_east/shell.js';
import { layPines } from './peak_east/wood.js';

export function createEast(X, tools) {
  const { C, w } = X, me = X.me, low = w.tier === 'low', look = w.look, root = new T.Group(), g = E.heightOf; root.name = 'east'; w.scene.add(root);
  const all = createCells({ w, root, name: 'pe' }), stone = rockMat(look), flat = look.toon({ kind: 'plain', vertexColors: true }), ice = iceMat(look), paints = new Map();
  const part = (m, far, f, shade = true) => { const M = maker(low ? 5 : 7); f(M); if (!M.count) return; const l = paints.get(m) || []; paints.set(m, l); l.push([M.done(), { far, shade }]); }, K = { C, w, low, g, E, part, stone, flat, ice, all };
  const pines = createPinery({ w, all, low });
  const spare = { ...K, low: w.tier !== 'high' }; splitPeak(spare); stones(K); frozenFall(spare); /* the wall and the fall in their light form on every phone: 200,000 triangles is the ceiling on medium */ layPines(K, pines); layLive(K); layFinds(K);
  const carriers = [carrier(w, 'turtle', { medium: true, wide: true }), carrier(w, 'turtle_young', { medium: true, wide: true })]; let undo = null; for (const [m, l] of paints) { for (const [q, o] of l) all.add(q, w.tier === 'high' ? o : { ...o, wide: m === flat ? [.7, low ? 70 : 90] : [low ? 1.7 : 2.6, low ? 85 : 105] }); all.done(m, m === stone ? 'stone' : m === ice ? 'ice' : 'things'); } pines.done();
  const behind = e => { const X = 334, Z = -17, dx = X - e.x, dz = Z - e.z, l = Math.hypot(dx, dz) || 1, t = (-e.x * dx + (-12 - e.z) * dz) / l; return t > 0 && t < l && Math.abs(-e.x * dz - (-12 - e.z) * dx) / l < 36.6 && e.y < 12; }; // the old mountain stands between the lens and the daughter's head
  const far = look.glsl && farRidge(look); if (far) root.add(far.o);
  // on medium: the drawn lines round the ship rest from 24 m, where nobody can see them (12,000 triangles)
  let ship = null, lines = [], drawn = true; const spot = new T.Vector3(), inked = on => { if (on === drawn) return; drawn = on; for (const m of lines) m.layers.mask = on ? 1 : 0; };
  const ink = e => { if (w.tier !== 'medium') { inked(true); return; } if (!ship?.parent) { inked(true); ship = w.scene.getObjectByName('boat'); lines = []; ship?.getObjectByName('ship')?.traverse(m => { if (m.isMesh && m.name === 'line') lines.push(m); }); if (!lines.length) { ship = null; return; } } const d = ship.getWorldPosition(spot).distanceTo(e); inked(d < (drawn ? 26 : 24)); };
  const live = createLive(X, { ...K, root, look }, tools), finds = createFinds(X, { ...K, root, look }, tools);
  return {
    root, live, finds, offers: f => { live.offers(f); finds.offers(f); }, lights: () => [...live.lights(), ...finds.lights()], update(dt, room) { look.thin = w.tier === 'medium' ? 14 : 0; ink(w.camera.position); root.visible = !room; if (room) return; live.update(dt); finds.update(dt); far?.update(me.x); if (w.nature?.guest && w.tier !== 'high') Object.assign(w.nature.guest, { last: low ? 110 : 80, meadow: low ? 1 : .8 }); /* on medium the blades reach 26 m, not 33; two lands behind each other: the coarsest squares begin sooner */ undo ||= tuck(w.scene, [{ sd: C.lawn, top: C.old }, { sd: C.east.sd, top: C.east.top }], E.NECKS); if (undo) { carriers[0].update(); carriers[1].update(behind(w.camera.position)); } pines.update(me); all.update(me); },
    dispose() { look.thin = 0; inked(true); root.removeFromParent(); live.dispose(); finds.dispose(); far?.dispose(); for (const q of carriers) q.dispose(); undo?.(); all.dispose(); pines.dispose(); ice.dispose(); stone.dispose(); },
  };
}
