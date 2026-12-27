// WORN: the helmet and the armour somebody has on, on his own bones, so they go along in every move. All of it is one shape and
// one paint a person: one call more (two where figures have a line round them). It is built when it is put on, and only then.
//   const W = wornOn(you)       W.show(stats)  every picture; stats.worn, or stats.gear of a friend: { helmet, chest, gloves, boots, cloak }
//   W.dispose()                 as if it never was
//   you.frame() and you.helmet() come from people.js and wear.js
// CLOAK: something you chose for your back yourself (the wings of a trophy, a basket, a drum ...) goes before it: then the cloak stays away, and still counts.
// It hides the folded umbrella, the Mask King's own cape, and the lid on a back. Its cloth: worn_cloak.js.
// Whoever wears the suit of the storm, or became an animal, shows nothing of it. The shapes: worn_shapes.js
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { wornOf } from '../echo/helm.js';
import { whole } from '../echo/lighter.js';

let S = null, C = null, coming = null; const shapes = () => coming ||= Promise.all([import('./worn_shapes.js'), import('./worn_cloak.js')]).then(m => { [S, C] = m; }).catch(e => { coming = null; console.warn('sky: without armour', e?.message); });
const kept = new Map(), MOST = 8, AWAY = 12, plain = a => { const n = a.itemSize, o = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) o[i * n + j] = a.getComponent(i, j); return o; };
export const arrays = g => ({ position: plain(g.attributes.position), skinIndex: plain(g.attributes.skinIndex), skinWeight: plain(g.attributes.skinWeight), index: g.index && whole(g) }), bodies = new WeakMap();

// the joints of the cloth come right behind the bones of the body itself: what people.js adds after those (the loose ends of clothes) nothing here hangs on
export const clothed = (T, sk, cloth, n) => new T.Skeleton([...sk.bones.slice(0, n), ...cloth.bones], [...sk.boneInverses.slice(0, n), ...cloth.inverses]);
const people = new WeakMap(), CAPE = ['x_cl1', 'x_cm1', 'x_cr1', 'x_sl1', 'x_sr1', 'x_sb1']; // what hangs on a back already: the cape of the Mask King, the ends of a sash
export function wornOn(you) { // one for a person, however many ask: the book has a fight of its own to show, with the same you
  let W = people.get(you); if (!W) people.set(you, W = { users: 0, ...make(you) }); W.users++; let on = true;
  return { show: W.show, get mesh() { return W.get_(); }, dispose() { if (!on) return; on = false; if (--W.users < 1) { W.off(); people.delete(you); } } };
}
function make(you) {
  let key = '', mesh = null, held = null, model = null, body = null, flats = null, wait = '', seen = 0, cloth = null, bones = null, then = 0;
  const press = id => { const made = new Map(); const f = (g, far) => { if (!g?.attributes?.skinWeight) return g; let q = made.get(g); if (!q) { const a = S.flat(body, arrays(g), id, far ? () => true : null); q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute('position', new T.BufferAttribute(a.position, 3)); q.setAttribute('skinIndex', new T.BufferAttribute(a.skinIndex, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(a.skinWeight, 4)); q.setIndex(g.userData.lite && g.index ? new T.BufferAttribute(whole(g), 1) : g.index); q.boundingSphere = g.boundingSphere; made.set(g, q); } return q; }; f.dispose = () => made.forEach(q => q.dispose()); return f; };
  function own(on) { if (you.bones?.x_lid && !you.aside) you.bones.x_lid.scale.setScalar(on ? 0.0001 : 1); if (!!you.caped === on) return; you.caped = on; for (const k of CAPE) you.bones?.[k]?.scale.setScalar(on ? 0.0001 : 1); if (!on && you.umb && !you.before) you.umb.visible = true; } // people.js shows the umbrella only in the hand while you.caped
  const shaped = s => { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['skinIndex', 4], ['skinWeight', 4]]) g.setAttribute(k, new T.BufferAttribute(s[k], n)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2); return g; };
  // LIGHT: gloves and boots with few triangles, for who is further than AWAY metres from the lens, and on a phone for every shadow (look.js). Made after the real ones, one hand or foot a picture
  function light() {
    const [helmet, chest, gloves, boots, cloak] = key.split(','), u = mesh.userData; if (!gloves && !boots) return;
    if (!u.light) { if (!held.light) { if (S.warm(body, { gloves, boots }, true)) return; held.light = shaped(S.build(body, { helmet, chest, gloves, boots, cloak }, { far: true })); } u.light = held.light; u.full = held.g; }
    const far = you.eye > AWAY + (mesh.geometry === u.light ? -0.6 : 0.6), g = far ? u.light : u.full; if (mesh.geometry !== g) { mesh.geometry = g; if (u.edge) u.edge.geometry = g; }
  }
  function off() { own(false); if (cloth) { bones.boneTexture?.dispose(); cloth = bones = null; } if (mesh) { mesh.removeFromParent(); you.armour = null; } if (held) held.users--; if (flats) { you.helmet?.(null); flats.dispose(); } mesh = held = model = body = flats = null; key = wait = ''; for (const [k, q] of kept) if (kept.size > MOST && q.users < 1) { q.g.dispose(); q.light?.dispose(); kept.delete(k); } }
  function on(now) {
    const G = you.body.geometry, H = you.head.geometry, of = you.frame?.(); if (!of) return false; const [helmet, chest, gloves, boots, cloak] = now.split(','), id = `${G.uuid}|${H.uuid}|${now}`;
    body = bodies.get(G); if (!body || body.of !== H) { body = S.bodyOf({ bones: of.bones, eye: of.eye, body: arrays(G), head: plain(H.attributes.position) }); body.of = H; bodies.set(G, body); if (gloves || boots) return false; }
    if (S.warm(body, { gloves, boots })) return false; // the next picture goes on with it
    held = kept.get(id); if (!held) { const s = S.build(body, { helmet, chest, gloves, boots, cloak }), g = shaped(s); kept.set(id, held = { g, rig: s.rig, users: 0 }); } held.users++;
    mesh = new T.SkinnedMesh(held.g, of.paint); mesh.name = 'worn'; const rig = held.rig; if (rig) { own(true); cloth = C.hang(you, rig); bones = clothed(T, you.skeleton, cloth, rig.from); then = 0; } mesh.bind(bones || you.skeleton, new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; you.model.add(mesh); const l = of.outline?.(mesh, 0.8); if (l) mesh.userData.edge = l; you.armour = mesh; of.far();
    wait = helmet; seen = 0; model = you.model; mesh.userData.of = [G, H]; key = now; return true;
  }
  return {
    get_: () => mesh, off,
    show(stats, own = true, dt = 0) {
      let now = you.mist || !you.body || you.before ? '' : wornOf(stats, own); if (now && you.aside) now = now.split(',').slice(0, 4).join().replace(/^,,,$/, '');
      if (mesh && now && now !== key && model === you.model && mesh.userData.of[0] === you.body.geometry && mesh.userData.of[1] === you.head.geometry) { const [, , gloves, boots] = now.split(','); if (S.warm(body, { gloves, boots })) now = key; } // the old ones stay on until the new ones are made
      if (mesh && (now !== key || model !== you.model || mesh.userData.of[0] !== you.body.geometry || mesh.userData.of[1] !== you.head.geometry)) off();
      if (now && !mesh) { if (S) on(now); else shapes(); }
      if (mesh) mesh.visible = !!(you.isFar ? you.away : you.body).layers.mask; // armour without somebody in it, while his own paint is still being made: no
      if (mesh?.visible) light();
      if (cloth) { const t = performance.now(), d = dt || (then ? (t - then) / 1000 : 1 / 60); then = t; cloth.step(d > 0.5 ? (cloth.again(), 1 / 60) : Math.min(d, 1 / 24)); }
      if (wait && ++seen > 2 && !you.frame().waiting()) { flats = press(wait); you.helmet?.(flats); wait = ''; } // the hair goes flat when the helmet is there to see, not before
    },
  };
}
