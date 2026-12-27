// WOLKENTUIN: loose pieces that share one paint, drawn in one stroke. (web only)
// The homes of the animals are made of some forty loose pieces (a drum, a reed, a flag, a lamp), because each can turn, bounce or be carried; the far isles of two or three each.
// They all have the same paint, and still the phone drew them one by one, and once more for their shadow. Here they become one object for each paint, like the houses in herd.js:
// the same shapes at the same places. A piece stays its owner's: he moves, shows and hides it as before, and here that is followed in every picture. Does he give it another paint
// or shape, then it is drawn by itself again.
// const A = createGather({ scene, renderer, camera, dress });   A.step(dt) once a picture;   A.clear() when the land goes;   A.off = true: by themselves again (for measuring)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { handOver, slim, bright } from '../herd.js';

export const LEAST = 4, EVERY = 2.5, HEAVY = 1500; // so many of one paint before it is worth it · seconds between two looks for new ones · triangles from which a piece stays by itself
const kind = a => a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : '');
// the paint and the make of a piece, or null: it stays by itself
export function paintOf(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || !o.layers.mask || !o.frustumCulled || o.customDepthMaterial || Object.hasOwn(o, 'onBeforeRender')) return null;
  const m = o.material, g = o.geometry; if (Array.isArray(m) || m.transparent || m.isShaderMaterial || g.isInstancedBufferGeometry || !g.index || !g.attributes.position?.array.length || Object.keys(g.morphAttributes).length || g.drawRange.count !== Infinity) return null;
  if (g.index.count / 3 >= HEAVY && !m.alphaTest && (!m.map || g.attributes.uv)) return null; // a heavy one does better alone: from afar it gets a simpler form, and behind a hill it is left out (unseen.js)
  for (const a of Object.values(g.attributes)) if (a.isInterleavedBufferAttribute || !a.array.length) return null;
  return [m.uuid, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder, ...Object.keys(g.attributes).sort().map(k => k + kind(g.attributes[k]))].join('|');
}
class Gathered extends THREE.BatchedMesh {
  onBeforeRender(...a) { this.follow?.(); super.onBeforeRender(...a); }
}

export function createGather({ scene, renderer, camera, dress }) {
  const all = []; let wait = EVERY, off = false, closed = false;
  const shown = o => { let n = o; for (; n && n !== scene; n = n.parent) if (!n.visible) return false; return !!n; };
  const inside = o => { let n = o; while (n && n !== scene) n = n.parent; return !!n; };
  function make(list, key) {
    const shapes = new Map(); let verts = 0, idx = 0; for (const o of list) if (!shapes.has(o.geometry)) { shapes.set(o.geometry, 0); verts += o.geometry.attributes.position.count; idx += o.geometry.index.count; }
    const first = list[0], wide = [...shapes.keys()].some(bright), b = new Gathered(list.length, verts, idx, dress(first.material)), s = new THREE.Sphere(); b.name = 'gathered'; b.sortObjects = false; b.frustumCulled = false; b.matrixAutoUpdate = false;
    b.castShadow = first.castShadow; b.receiveShadow = first.receiveShadow; b.renderOrder = first.renderOrder; for (const g of shapes.keys()) { const id = b.addGeometry(slim(g, wide)); b.getBoundingSphereAt(id, s); shapes.set(g, id); }
    const items = list.map(o => { const id = b.addInstance(shapes.get(o.geometry)); b.setMatrixAt(id, o.matrixWorld); return { o, id, m: o.matrixWorld.clone(), on: true, mask: o.layers.mask, material: o.material, geometry: o.geometry }; });
    handOver(b.geometry); b.visible = false; const q = { b, items, key, live: false }; all.push(q);
    b.follow = () => { for (const i of items) { const o = i.o, on = !i.gone && shown(o); if (on !== i.on) b.setVisibleAt(i.id, i.on = on); if (on && !i.m.equals(o.matrixWorld)) b.setMatrixAt(i.id, i.m.copy(o.matrixWorld)); } };
    // its paint is made ready behind your back; until then every piece still draws itself
    scene.add(b); const ready = () => { if (!closed && all.includes(q)) { q.live = true; turn(q); } }; b.visible = true; const p = renderer.compileAsync ? renderer.compileAsync(b, camera, scene) : Promise.resolve(); b.visible = false; p.then(ready, ready);
  }
  function turn(q) { const on = q.live && !off; q.b.visible = on; for (const i of q.items) if (!i.gone) i.o.layers.mask = on ? 0 : i.mask; }
  function look() { // new pieces of one paint: together
    const by = new Map(), busy = new Set(), known = new Map(); for (const q of all) { known.set(q.key, q); for (const i of q.items) if (!i.gone) busy.add(i.o); } scene.traverse(o => { if (busy.has(o)) return; const k = paintOf(o); if (k) by.get(k)?.push(o) ?? by.set(k, [o]); });
    for (const [k, l] of by) { const q = known.get(k); if (q && !q.live) continue; if (q) { const kept = q.items.filter(i => !i.gone && inside(i.o)).map(i => i.o); q.live = false; turn(q); drop(q); make([...kept, ...l], k); return true; } if (l.length >= LEAST) { make(l, k); return true; } } return false; // one paint at a time: never a long stop
  }
  function drop(q) { q.b.removeFromParent(); q.b.dispose(); q.b.material.dispose(); all.splice(all.indexOf(q), 1); }
  return {
    get count() { return all.reduce((n, q) => n + q.items.filter(i => !i.gone).length, 0); }, get strokes() { return all.length; },
    get off() { return off; }, set off(v) { off = v; for (const q of all) turn(q); },
    step(dt, quiet = true) { // quiet: nothing is going on, so there is time to look for new ones
      for (const q of all) if (q.live) for (const i of q.items) if (!i.gone && (i.o.material !== i.material || i.o.geometry !== i.geometry)) { i.gone = true; i.o.layers.mask = i.mask; }
      if (!quiet || (wait -= dt) > 0) return; wait = EVERY; for (const q of [...all]) if (q.items.every(i => i.gone || !inside(i.o))) drop(q); if (look()) wait = .3;
    },
    clear() { for (const q of [...all]) { q.live = false; turn(q); drop(q); } wait = EVERY; }, dispose() { this.clear(); closed = true; },
  };
}
