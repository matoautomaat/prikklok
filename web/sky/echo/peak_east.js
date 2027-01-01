// WOLKENTUIN, the mountain of the giants: the Daughter's Back comes to life. All numbers come from places/peak_east.js, so you always stand on what you see.
// Everything that stands still is one drawing for each paint (echo/cells.js), with only the squares you see.
//   const E = createEast(X)     E.update(dt, room) once a picture; room: '' outside      E.dispose()
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { carrier, createCells, nearby } from './cells.js';
import { createPinery } from './pinery.js';
import { maker } from './skerry/shapes.js';
import * as E from '../places/peak_east.js';
import { farRidge, rockMat, splitPeak, stones } from './peak_east/rock.js';
import { iceMat, frozenFall } from './peak_east/ice.js';
import { createLive, layLive } from './peak_east/live.js';
import { createFinds, layFinds } from './peak_east/finds.js';
import { tuck } from './peak_east/shell.js';
import { layPines } from './peak_east/wood.js';

export function createEast(X, tools) {
  const { C, w } = X, me = X.me, low = w.tier === 'low', look = w.look, root = new T.Group(), g = E.heightOf; root.name = 'east'; w.scene.add(root);
  const how = (m, o) => (w.tier === 'high' ? o : { ...o, wide: m === flat ? [.7, low ? 70 : 90] : [low ? 1.7 : 2.6, low ? 85 : 105] });
  const all = createCells({ w, root, name: 'pe' }), stone = rockMat(look), flat = look.toon({ kind: 'plain', vertexColors: true }), ice = iceMat(look), paints = new Map();
  const west = !!C.big && (C.arrive || C.start).x < 45; /* SPEED: you arrive before the old mountain: all of this country comes while you play, piece by piece */
  const later = new Map(), put = (m, job) => { const l = later.get(m) || []; later.set(m, l); l.push(job); }, part = (m, far, f, shade = true, spots = null) => { if (west && !spots) return put(m, function* () { const M = maker(low ? 5 : 7); f(M, null); yield; return M.count ? { geometry: M.done(), ...how(m, { far, shade }) } : null; }); const M = maker(low ? 5 : 7), near = spots && (west ? () => false : nearby(C, far)); f(M, near ? spots.filter(near) : spots); if (M.count) { const l = paints.get(m) || []; paints.set(m, l); l.push([M.done(), { far, shade }]); }
    if (!near) return; const rest = spots.filter(q => !near(q)), late = { push: f => put(m, f) }; if (rest.length) late.push(function* () { const M = maker(low ? 5 : 7); for (let i = 0; i < rest.length; i += 2) { f(M, rest.slice(i, i + 2)); yield; } return M.count ? { geometry: M.done(), ...how(m, { far, shade }) } : null; }); /* what stands out of sight from where you arrive comes a moment later */ }, K = { C, w, low, g, E, part, stone, flat, ice, all };
  const pines = createPinery({ w, all, low, soon: west ? () => false : nearby(C, low ? 130 : 175) });
  const spare = { ...K, low: w.tier !== 'high' }; splitPeak(spare); stones(K); if (west) { put(stone, function* () { frozenFall(spare); yield; return null; }); later.set(ice, []); } else frozenFall(spare); /* the wall and the fall in their light form on every phone: 200,000 triangles is the ceiling on medium */ layPines(K, pines); layLive(K); layFinds(K);
  for (const m of later.keys()) if (!paints.has(m)) paints.set(m, []);
  const carriers = [carrier(w, 'turtle', { medium: true, wide: true, slow: true }), carrier(w, 'turtle_young', { medium: true, wide: true, slow: true })]; let undo = null; for (const [m, l] of paints) { for (const [q, o] of l) all.add(q, how(m, o)); const name = m === stone ? 'stone' : m === ice ? 'ice' : 'things'; if (l.length) all.done(m, name); all.later(later.get(m) || [], m, l.length ? name + '2' : name); } pines.done();
  const behind = e => { const X = 334, Z = -17, dx = X - e.x, dz = Z - e.z, l = Math.hypot(dx, dz) || 1, t = (-e.x * dx + (-12 - e.z) * dz) / l; return t > 0 && t < l && Math.abs(-e.x * dz - (-12 - e.z) * dx) / l < 36.6 && e.y < 12; }; // the old mountain stands between the lens and the daughter's head
  const far = look.glsl && farRidge(look); if (far) root.add(far.o);
  // on medium: the drawn lines round the ship rest from 24 m, where nobody can see them (12,000 triangles)
  let ship = null, lines = [], drawn = true; const spot = new T.Vector3(), inked = on => { if (on === drawn) return; drawn = on; for (const m of lines) m.layers.mask = on ? 1 : 0; };
  const ink = e => { if (w.tier !== 'medium') { inked(true); return; } if (!ship?.parent) { inked(true); ship = w.scene.getObjectByName('boat'); lines = []; ship?.getObjectByName('ship')?.traverse(m => { if (m.isMesh && m.name === 'line') lines.push(m); }); if (!lines.length) { ship = null; return; } } const d = ship.getWorldPosition(spot).distanceTo(e); inked(d < (drawn ? 26 : 24)); };
  const live = createLive(X, { ...K, root, look }, tools), finds = createFinds(X, { ...K, root, look }, tools);
  return {
    /* out of sight for who arrives before the old mountain: all but the great pieces, the wood, the wall itself and the sign by the camp */ later: () => (all.update(me), me.x > 45 ? root.children.filter(o => !o.visible) : [...root.children.filter(o => !o.visible || !/^pe-(stone|things|bough|sign)/.test(o.name)), ...['turtle_young', 'water'].map(n => w.scene.getObjectByName(n)).filter(Boolean) /* the daughter herself and her lake: the old mountain stands before them */]),
    root, live, finds, offers: f => { live.offers(f); finds.offers(f); }, lights: () => [...live.lights(), ...finds.lights()], update(dt, room) { look.thin = w.tier === 'medium' ? 14 : 0; ink(w.camera.position); root.visible = !room; if (room) return; live.update(dt); finds.update(dt); far?.update(me.x); if (w.nature?.guest && w.tier !== 'high') Object.assign(w.nature.guest, { last: low ? 110 : 80, meadow: low ? 1 : .8 }); /* on medium the blades reach 26 m, not 33; two lands behind each other: the coarsest squares begin sooner */ undo ||= tuck(w.scene, [{ sd: C.lawn, top: C.old }, { sd: C.east.sd, top: C.east.top }], E.NECKS); if (undo) { carriers[0].update(); carriers[1].update(behind(w.camera.position)); } pines.update(me); all.update(me); },
    dispose() { look.thin = 0; inked(true); root.removeFromParent(); live.dispose(); finds.dispose(); far?.dispose(); for (const q of carriers) q.dispose(); undo?.(); all.dispose(); pines.dispose(); ice.dispose(); stone.dispose(); },
  };
}
