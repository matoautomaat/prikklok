// WOLKENTUIN, the mountain of the giants: the Daughter's Back comes to life. All numbers come from places/peak_east.js, so you always stand on what you see.
// Everything that stands still is one drawing for each paint (echo/cells.js), with only the squares you see.
//   const E = createEast(X)     E.update(dt, room) once a picture; room: '' outside      E.dispose()
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { carrier, createCells } from './cells.js';
import { createPinery } from './pinery.js';
import { maker } from './skerry/build.js';
import * as E from '../places/peak_east.js';
import { rockMat, splitPeak, stones } from './peak_east/rock.js';
import { iceMat, frozenFall } from './peak_east/ice.js';
import { tuck } from './peak_east/shell.js';
import { layPines } from './peak_east/wood.js';

export function createEast(X) {
  const { C, w } = X, me = X.me, low = w.tier === 'low', look = w.look, root = new T.Group(), g = E.heightOf; root.name = 'east'; w.scene.add(root);
  const all = createCells({ w, root, name: 'pe' }), stone = rockMat(look), flat = look.toon({ kind: 'plain', vertexColors: true }), ice = iceMat(look), paints = new Map();
  const part = (m, far, f, shade = true) => { const M = maker(low ? 5 : 7); f(M); if (!M.count) return; const l = paints.get(m) || []; paints.set(m, l); l.push([M.done(), { far, shade }]); }, K = { C, w, low, g, E, part, stone, flat, ice, all };
  const pines = createPinery({ w, all, low });
  splitPeak(K); stones(K); frozenFall(K); layPines(K, pines);
  const carriers = [carrier(w), carrier(w, 'turtle_young')]; let undo = null; for (const [m, l] of paints) { for (const [q, o] of l) all.add(q, o); all.done(m, m === stone ? 'stone' : m === ice ? 'ice' : 'things'); } pines.done();
  return {
    root, update(dt, room) { root.visible = !room; if (room) return; undo ||= tuck(w.scene, [{ sd: C.lawn, top: C.old }, { sd: C.east.sd, top: C.east.top }], E.NECKS); if (undo) for (const q of carriers) q.update(); pines.update(me); all.update(me); },
    dispose() { root.removeFromParent(); for (const q of carriers) q.dispose(); undo?.(); all.dispose(); pines.dispose(); ice.dispose(); stone.dispose(); },
  };
}
