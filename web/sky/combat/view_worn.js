// WORN: the helmet and the armour somebody has on, on his own bones, so they go along in every move. All of it is one shape and
// one paint a person: one call more (two where figures have a line round them). It is built when it is put on, and only then.
//   const W = wornOn(you)       W.show(stats)  every picture; stats.worn, or stats.gear of a friend: { helmet, chest, gloves, boots }
//   W.dispose()                 as if it never was
//   you.frame() and you.helmet() come from people.js and wear.js
// Whoever wears the suit of the storm, or became an animal, shows nothing of it. The shapes: worn_shapes.js
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { wornOf } from '../echo/helm.js';

let S = null, coming = null; const shapes = () => coming ||= import('./worn_shapes.js').then(m => { S = m; }).catch(e => { coming = null; console.warn('sky: without armour', e?.message); });
const kept = new Map(), MOST = 8, plain = a => { const n = a.itemSize, o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) o[i * n + j] = a.getComponent(i, j); return o; };
const arrays = g => ({ position: plain(g.attributes.position), skinIndex: plain(g.attributes.skinIndex), skinWeight: plain(g.attributes.skinWeight) }), bodies = new WeakMap();

const people = new WeakMap();
export function wornOn(you) { // one for a person, however many ask: the book has a fight of its own to show, with the same you
  let W = people.get(you); if (!W) people.set(you, W = { users: 0, ...make(you) }); W.users++; let on = true;
  return { show: W.show, get mesh() { return W.get_(); }, dispose() { if (!on) return; on = false; if (--W.users < 1) { W.off(); people.delete(you); } } };
}
function make(you) {
  let key = '', mesh = null, held = null, model = null, body = null, flats = null, wait = '', seen = 0;
  const press = id => { const made = new Map(); const f = (g, far) => { if (!g?.attributes?.skinWeight) return g; let q = made.get(g); if (!q) { const a = S.flat(body, arrays(g), id, far ? () => true : null); q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute('position', new T.BufferAttribute(a.position, 3)); q.setAttribute('skinIndex', new T.BufferAttribute(a.skinIndex, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(a.skinWeight, 4)); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; made.set(g, q); } return q; }; f.dispose = () => made.forEach(q => q.dispose()); return f; };
  function off() { if (mesh) { mesh.removeFromParent(); you.armour = null; } if (held) held.users--; if (flats) { you.helmet?.(null); flats.dispose(); } mesh = held = model = body = flats = null; key = wait = ''; for (const [k, q] of kept) if (kept.size > MOST && q.users < 1) { q.g.dispose(); kept.delete(k); } }
  function on(now) {
    const G = you.body.geometry, H = you.head.geometry, of = you.frame?.(); if (!of) return false; const [helmet, chest, gloves, boots] = now.split(','), id = `${G.uuid}|${H.uuid}|${now}`;
    body = bodies.get(G); if (!body || body.of !== H) { body = S.bodyOf({ bones: of.bones, eye: of.eye, body: arrays(G), head: plain(H.attributes.position) }); body.of = H; bodies.set(G, body); }
    held = kept.get(id); if (!held) { const s = S.build(body, { helmet, chest, gloves, boots }), g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['skinIndex', 4], ['skinWeight', 4]]) g.setAttribute(k, new T.BufferAttribute(s[k], n)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2); kept.set(id, held = { g, users: 0 }); } held.users++;
    mesh = new T.SkinnedMesh(held.g, of.paint); mesh.name = 'worn'; mesh.bind(you.skeleton, new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; you.model.add(mesh); const l = of.outline?.(mesh, 0.8); if (l) mesh.userData.edge = l; you.armour = mesh; of.far();
    wait = helmet; seen = 0; model = you.model; mesh.userData.of = [G, H]; key = now; return true;
  }
  return {
    get_: () => mesh, off,
    show(stats, own = true) {
      const now = you.mist || !you.body || you.before ? '' : wornOf(stats, own);
      if (mesh && (now !== key || model !== you.model || mesh.userData.of[0] !== you.body.geometry || mesh.userData.of[1] !== you.head.geometry)) off();
      if (now && !mesh) { if (S) on(now); else shapes(); }
      if (mesh) mesh.visible = !!(you.isFar ? you.away : you.body).layers.mask; // armour without somebody in it, while his own paint is still being made: no
      if (wait && ++seen > 2 && !you.frame().waiting()) { flats = press(wait); you.helmet?.(flats); wait = ''; } // the hair goes flat when the helmet is there to see, not before
    },
  };
}
