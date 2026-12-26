// WOLKENTUIN, the lands: what stands still in a land, in as few drawings as there are paints. All pieces of one paint are one drawing, cut in squares; the
// list of triangles holds only the squares you see. One more drawing, that you never see yourself, throws the shadows: only what stands near you.
//   const S = createCells({ w, root, name })   S.add(geometry, { shade: does it throw a shadow, far: from how many metres it is not drawn }) for every piece of one paint
//   S.done(material)                          once per paint, after its pieces           S.update(me)  once a picture       S.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const SIDE = 12, PAD = 3, KEYS = ['position', 'normal', 'color']; // PAD: metres round a square; the lens may turn a little before the list is made again

// the triangles of one piece, square by square: [{ l: corners, box }]
export function squares(pos, idx, from, to, side = SIDE) {
  const m = new Map(); for (let i = from; i < to; i += 3) { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += pos[idx[i + j] * 3]; z += pos[idx[i + j] * 3 + 2]; }
    const k = Math.floor(x / 3 / side) + ',' + Math.floor(z / 3 / side); let c = m.get(k); if (!c) m.set(k, c = { l: [], box: new THREE.Box3(), on: false }); for (let j = 0; j < 3; j++) { const v = idx[i + j]; c.l.push(v); c.box.expandByPoint(V.fromArray(pos, v * 3)); } }
  return [...m.values()];
}
const V = new THREE.Vector3(), away = (b, p) => Math.hypot(Math.max(b.min.x - p.x, 0, p.x - b.max.x), Math.max(b.min.z - p.z, 0, p.z - b.max.z));

export function createCells({ w, root, name }) {
  const look = w.look, sets = [], own = [], eye = new THREE.Frustum(), pv = new THREE.Matrix4(); let wait = [];
  function make(attributes, list, m, n, big) {
    const g = new THREE.BufferGeometry(), a = new (big ? Uint32Array : Uint16Array)(list.reduce((s, c) => s + c.l.length, 0)), index = new THREE.BufferAttribute(a, 1).setUsage(THREE.DynamicDrawUsage); for (const k of KEYS) g.setAttribute(k, attributes[k]); g.setIndex(index); g.setDrawRange(0, 0); own.push(g);
    const o = new THREE.Mesh(g, m); o.name = n; o.receiveShadow = true; o.matrixAutoUpdate = o.frustumCulled = false; o.visible = false; root.add(o); return { o, index, list, n: 0 };
  }
  function fill(q, see) { // true: it holds something
    let same = true; for (const c of q.list) { const on = see(c); if (on !== c.on) { c.on = on; same = false; } } if (same) return q.n > 0;
    let n = 0; for (const c of q.list) if (c.on) { q.index.array.set(c.l, n); n += c.l.length; } q.index.clearUpdateRanges(); q.index.addUpdateRange(0, n); q.index.needsUpdate = true; q.o.geometry.setDrawRange(0, n); q.n = n; return n > 0;
  }
  return {
    sets, add(geometry, { shade = true, far = 1e9 } = {}) { wait.push({ geometry, shade, far }); },
    done(material, n = material.name) {
      const count = wait.reduce((s, q) => s + q.geometry.attributes.position.count, 0), at = {}, lit = [], dark = []; let o = 0; for (const k of KEYS) at[k] = new Float32Array(count * 3);
      for (const q of wait) { const A = q.geometry.attributes, I = q.geometry.index.array, idx = new Uint32Array(I.length); for (const k of KEYS) at[k].set(A[k].array, o * 3); for (let i = 0; i < I.length; i++) idx[i] = I[i] + o; o += A.position.count;
        const l = squares(at.position, idx, 0, idx.length); for (const c of l) { c.far = q.far; if (q.shade) dark.push({ ...c, box: c.box.clone(), on: false }); c.box.expandByScalar(PAD); lit.push(c); } q.geometry.dispose(); }
      wait = []; const attributes = Object.fromEntries(KEYS.map(k => [k, new THREE.BufferAttribute(at[k], 3)])), big = count > 65535, s = { lit: make(attributes, lit, material, `${name}-${n}`, big), dark: null };
      if (dark.length) { s.dark = make(attributes, dark, material, `${name}-${n} shade`, big); s.dark.o.castShadow = true; s.dark.o.count = 0; look.shades?.add(s.dark.o); } sets.push(s); return s;
    },
    update(me) {
      const c = w.camera, near = look.sun?.shadow?.camera?.right || 21; eye.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      for (const s of sets) { s.lit.o.visible = fill(s.lit, q => away(q.box, me) < q.far && eye.intersectsBox(q.box)); if (s.dark) { s.dark.o.count = fill(s.dark, q => away(q.box, me) < near + Math.min(9, Math.max(0, q.box.max.y - me.y) * .5)) ? 1 : 0; } } // what is high throws its shadow further
    },
    dispose() { for (const s of sets) if (s.dark) look.shades?.delete(s.dark.o); for (const g of own) g.dispose(); },
  };
}

// A big one that rests far away, in its simple form: it is large, so for the shared rule (echo/beasts.js: how high in the picture) it stayed in its full one.
//   const undo = afar(S, () => number)     the least simple form it may take now: 0: as the rule says, 1: middle, 1.5: middle without its outline, 2: the simplest. Undo it before the body goes back
export function afar(S, least) {
  const o = S.body, m = o.mesh; if (!m) return () => {}; const old = m.onBeforeRender; m.onBeforeRender = function (...a) { const was = o.level, line = o.line, k = least(); o.level = Math.max(was, k | 0); if (k > 1) o.line = false; old.apply(this, a); o.level = was; o.line = line; };
  return () => { m.onBeforeRender = old; };
}
export const restful = d => (d > 42 ? 2 : d > 30 ? 1.5 : d > 22 ? 1 : 0); // metres
