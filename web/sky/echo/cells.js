// WOLKENTUIN, the lands: what stands still in a land, in as few drawings as there are paints. All pieces of one paint are one drawing, cut in squares; the
// list of triangles holds only the squares you see. One more drawing, that you never see yourself, throws the shadows: only what stands near you.
//   const S = createCells({ w, root, name })   S.add(geometry, { shade: does it throw a shadow, far: from how many metres it is not drawn, from: nearer than this it is not drawn either, whole: its box, when it may not be cut }) for every piece of one paint
//   S.done(material)                          once per paint, after its pieces           S.update(me)  once a picture       S.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { whole } from './lighter.js';
const SIDE = 12, PAD = 3, KEYS = ['position', 'normal', 'color'], WIDE = { uv: 2 }; /* a paint with a cloth: every piece of it has uv too */ // PAD: metres round a square; the lens may turn a little before the list is made again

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
    const g = new THREE.BufferGeometry(), a = new (big ? Uint32Array : Uint16Array)(list.reduce((s, c) => s + c.l.length, 0)), index = new THREE.BufferAttribute(a, 1).setUsage(THREE.DynamicDrawUsage); for (const k in attributes) g.setAttribute(k, attributes[k]); g.setIndex(index); g.setDrawRange(0, 0); own.push(g);
    const o = new THREE.Mesh(g, m); o.name = n; o.receiveShadow = true; o.matrixAutoUpdate = o.frustumCulled = false; o.visible = false; root.add(o); return { o, index, list, n: 0 };
  }
  function fill(q, see) { // true: it holds something
    let same = true; for (const c of q.list) { const on = see(c); if (on !== c.on) { c.on = on; same = false; } } if (same) return q.n > 0;
    let n = 0; for (const c of q.list) if (c.on) { q.index.array.set(c.l, n); n += c.l.length; } q.index.clearUpdateRanges(); q.index.addUpdateRange(0, n); q.index.needsUpdate = true; q.o.geometry.setDrawRange(0, n); q.n = n; return n > 0;
  }
  return {
    sets, add(geometry, { shade = true, far = 1e9, from = 0, whole = null, wide = null } = {}) { wait.push({ geometry, shade, far, from, whole, wide }); }, // wide: [metres of the net, from how far]: seen from there with fewer triangles
    done(material, n = material.name) {
      const count = wait.reduce((s, q) => s + q.geometry.attributes.position.count, 0), at = {}, lit = [], dark = []; let o = 0; const keys = wait[0]?.geometry.attributes.uv && material.map ? [...KEYS, 'uv'] : KEYS; for (const k of keys) at[k] = new Float32Array(count * (WIDE[k] || 3));
      for (const q of wait) { const A = q.geometry.attributes, I = q.geometry.index.array, idx = new Uint32Array(I.length); for (const k of keys) at[k].set(A[k].array, o * (WIDE[k] || 3)); for (let i = 0; i < I.length; i++) idx[i] = I[i] + o; o += A.position.count;
        const l = q.whole ? [{ l: [...idx], box: q.whole.clone(), on: false }] : squares(at.position, idx, 0, idx.length); for (const c of l) { c.far = q.far; c.from = q.from; if (q.shade) dark.push({ ...c, box: c.box.clone(), on: false }); c.box.expandByScalar(PAD); lit.push(c); } if (q.wide && q.wide[1] < q.far) { const P = at.position, of = new Map(); l.forEach((c, n) => { for (const v of c.l) { const k = spot(P, v), was = of.get(k); of.set(k, was === undefined || was === n ? n : -1); } }); for (const c of l) { const few = coarse(P, c.l, q.wide[0], v => of.get(spot(P, v)) === -1); if (few.length > c.l.length * .8) continue; c.far = q.wide[1]; lit.push({ l: few, box: c.box, on: false, from: q.wide[1], far: q.far }); } } q.geometry.dispose(); }
      wait = []; const attributes = Object.fromEntries(keys.map(k => [k, new THREE.BufferAttribute(at[k], WIDE[k] || 3)])), big = count > 65535, s = { lit: make(attributes, lit, material, `${name}-${n}`, big), dark: null };
      if (dark.length) { s.dark = make(attributes, dark, material, `${name}-${n} shade`, big); s.dark.o.castShadow = true; s.dark.o.count = 0; look.shades?.add(s.dark.o); } sets.push(s); return s;
    },
    update(me) {
      const c = w.camera, near = look.sun?.shadow?.camera?.right || 21; eye.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
      for (const s of sets) { s.lit.o.visible = fill(s.lit, q => { const d = away(q.box, me); return d < q.far && d >= q.from && eye.intersectsBox(q.box); }); if (s.dark) { s.dark.o.count = fill(s.dark, q => away(q.box, me) < near + Math.min(9, Math.max(0, q.box.max.y - me.y) * .5)) ? 1 : 0; } } // what is high throws its shadow further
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
// the same skin with a wider net, for far away: points that lie within one cube of `size` become one of them. The same points, so it moves along. -> corners
// stay(i): this point stays where it is (the border with the next piece, so there is never a gap between two pieces)
const spot = (pos, i) => pos[i * 3] + ',' + pos[i * 3 + 1] + ',' + pos[i * 3 + 2];
// uv, patch: points whose places on the painted sheet lie further apart than that (0..1) stay two: joined across a seam of the sheet, the paint in between would be drawn out into stripes
export function coarse(pos, idx, size, stay = null, uv = null, patch = 0.04) {
  const first = new Map(), to = new Map(), out = []; for (const i of idx) { if (to.has(i)) continue; if (stay?.(i)) { to.set(i, i); continue; } const k = Math.round(pos[i * 3] / size) + ',' + Math.round(pos[i * 3 + 1] / size) + ',' + Math.round(pos[i * 3 + 2] / size) + (uv ? ',' + Math.round(uv[i * 2] / patch) + ',' + Math.round(uv[i * 2 + 1] / patch) : ''); if (!first.has(k)) first.set(k, i); to.set(i, first.get(k)); }
  const seen = new Set(); for (let i = 0; i < idx.length; i += 3) { const a = to.get(idx[i]), b = to.get(idx[i + 1]), c = to.get(idx[i + 2]); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (!seen.has(k)) { seen.add(k); out.push(a, b, c); } } return out;
}
// The great turtle that carries the land, seen from the land, for the weakest phones: of its shell only the squares you see are drawn, and far away shell and head
// take the wider net. Its legs hang under the land, a paw now and then past the edge: they always have the wider net. Nothing is left out. Stronger phones: all as it was.
//   const T = carrier(w)     T.update()  once a picture     T.dispose()  all as it was
const NET = 2.2, OWNNET = 1.8, HEADNET = 3, LEGNET = 5, FARNET = 24, HEADFAR = 240, LASTNET = 3.4, EDGE = [0.64, 0.70]; // metres; a great land is so large that its own head can be HEADFAR away: then the net LASTNET; EDGE: how far out of the middle (1: the rim) the stone one gets its whole skin, going in and going out
const FACE = [[5, 30]], PAWS = [13, 17, 21, 25].flatMap(i => [[i, 22], [i + 2, 30]]), REACH = 62; // which bones of it (stone_body.js), and how many metres round them. REACH: what is further off lies behind the land, for who stands on it
export function carrier(w, mine = 'turtle', { medium = false, wide: far = false } = {}) { // mine: the name of its group (the mountain of the giants has two). wide: a third, coarser net from 130 m, only for the mountain. medium: stronger phones too take the wider net, but only from much further off (two whole turtles in one look)
  let legs = null, head = null, shell = null, o = null, looked = 0, out = false; const ball = new THREE.Sphere(), beside = new Set(); const others = new Map(); const eye = new THREE.Frustum(), pv = new THREE.Matrix4(), p = new THREE.Vector3(), low = w.tier === 'low', close = low ? FARNET : 80;
  const near = q => { for (; q; q = q.parent) if (/^turtle/.test(q.name)) return true; return false; }; // one that carries this land, not one far out
  const swap = (m, index) => { const g = m.geometry, n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere; return { m, old: g, mine: n }; };
  const sheet = g => (o?.userData.stone ? g.attributes.uv.array : null); // only the stone one is painted so finely that it shows
  const extras = []; function find() {
    const t = w.scene.getObjectByName(mine); if (!t) return; o = t; t.updateWorldMatrix(true, true);
    if (far) for (const [n, net] of [['lt_growth', NET * 1.8], ['lt_mane', 5]]) t.getObjectByName(n)?.traverse(q => { if (!q.isMesh || !q.geometry.index) return; const g = q.geometry; g.boundingSphere || g.computeBoundingSphere(); extras.push(swap(q, q.name === 'leaf' ? [] /* fringes of a hand wide */ : coarse(g.attributes.position.array, g.index.array, net / (n === 'lt_growth' ? q.matrixWorld.getMaxScaleOnAxis() : 1)))); }); // what grows on its shell, and its mane: from very far they need little
    const l = t.getObjectByName('lt_limbs'); if (l?.geometry.index) { const g = l.geometry; legs = swap(l, coarse(g.attributes.position.array, whole(g), LEGNET, null, sheet(g))); l.geometry = legs.mine; }
    const h = t.getObjectByName('lt_head'); if (h?.geometry.index) { const g = h.geometry; head = swap(h, coarse(g.attributes.position.array, whole(g), OWNNET, null, sheet(g))); head.tiny = swap(h, coarse(g.attributes.position.array, whole(g), far ? HEADNET : LASTNET)).mine; }
    const s = t.getObjectByName('lt_shell')?.children.find(q => q.isMesh && q.geometry.index && !q.isInstancedMesh); if (s) { const g = s.geometry, P = g.attributes.position.array, k = s.matrixWorld.getMaxScaleOnAxis(), side = SIDE / k;
      const near = squares(P, whole(g), 0, whole(g).length, side), of = new Map(); near.forEach((c, n) => { for (const v of c.l) { const q = spot(P, v), was = of.get(q); of.set(q, was === undefined || was === n ? n : -1); } }); let all = 0;
      const cells = near.flatMap(c => { const b = c.box.applyMatrix4(s.matrixWorld), at = { box: b, x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }, l = coarse(P, c.l, NET / k, v => of.get(spot(P, v)) === -1, sheet(g)); all += Math.max(l.length, c.l.length); if (!far) return [{ ...at, l: c.l, from: 0, to: close }, { ...at, l, from: close, to: 1e9 }]; const wide = coarse(P, c.l, NET * (low ? 3.2 : 5) / k, v => of.get(spot(P, v)) === -1); return [{ ...at, l: c.l, from: 0, to: close }, { ...at, l, from: close, to: 130 }, { ...at, l: wide.length < l.length ? wide : l, from: 130, to: 1e9 }]; });
      shell = swap(s, new THREE.BufferAttribute(new Uint32Array(all), 1).setUsage(THREE.DynamicDrawUsage)); shell.cells = cells; s.geometry = shell.mine; }
  }
  return {
    update(hidden = false) { // hidden: a mountain stands before its head
      if (!low && !(medium && w.tier === 'medium')) return; if (!o) { find(); if (!o) return; } const c = w.camera, e = c.position;
      if ((low || far) && ++looked % 60 === 1) w.scene.traverse(q => { if (q.name === 'lt_head' && !q.geometry.userData.spots && q !== head?.m && !(far && near(q)) && !others.has(q) && q.geometry.index) { const g = q.geometry, n = swap(q, coarse(g.attributes.position.array, whole(g), HEADNET)); others.set(q, n); q.geometry = n.mine; } }); // the turtles far out, a few dots high
      let full = false; if (o.userData.stone && legs) { p.copy(e); o.worldToLocal(p); const q = Math.hypot(p.x / 84, p.z / 64); out = q > (out ? EDGE[0] : EDGE[1]); full = out; if (full) eye.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const sees = (m, l) => l.some(([i, r]) => { ball.center.setFromMatrixPosition(m.skeleton.bones[i].matrixWorld); ball.radius = r; const d = ball.center.distanceTo(e) - REACH - r; if (d < 0) beside.add(i); else if (d > 8) beside.delete(i); /* a margin here too: she breathes */ return (q > 1.1 || beside.has(i)) && eye.intersectsSphere(ball); }), g = full && sees(legs.m, PAWS) ? legs.old : legs.mine; if (legs.m.geometry !== g) legs.m.geometry = g; full &&= sees(legs.m, FACE); } // the stone one: near the rim and beyond it you see its paws and its face, then its whole skin, as long as one of them is in the picture (it changes beside it, where nobody sees that). By where the lens is, with a margin, so it never changes while you stand still
      if (head) { p.setFromMatrixPosition(head.m.skeleton.bones[5].matrixWorld); const d = p.distanceTo(e), g = !full && d > (far ? 135 : HEADFAR) ? head.tiny : !full && (o.userData.stone || d > close + 14) ? head.mine : head.old; if (head.m.geometry !== g) head.m.geometry = g; head.m.visible = !hidden; }
      for (const q of extras) { if (q.m.isSkinnedMesh) p.setFromMatrixPosition(head.m.skeleton.bones[5].matrixWorld); else p.copy(q.old.boundingSphere.center).applyMatrix4(q.m.matrixWorld); const g = p.distanceTo(e) > 145 ? q.mine : q.old; if (q.m.geometry !== g) q.m.geometry = g; }
      if (shell) { eye.setFromProjectionMatrix(pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); let same = true, n = 0; for (const q of shell.cells) { const d = Math.hypot(q.x - e.x, q.z - e.z), on = d >= q.from && d < q.to && !hidden && eye.intersectsBox(q.box); if (on !== q.on) { q.on = on; same = false; } } if (same) return;
        const I = shell.mine.index; for (const q of shell.cells) if (q.on) { I.array.set(q.l, n); n += q.l.length; } I.clearUpdateRanges(); I.addUpdateRange(0, n); I.needsUpdate = true; shell.mine.setDrawRange(0, n); shell.m.visible = n > 0; }
    },
    dispose() { if (head?.tiny) { head.tiny.setIndex(null); head.tiny.dispose(); } for (const q of [legs, head, shell, ...extras, ...others.values()]) if (q) { q.m.geometry = q.old; q.m.visible = true; q.mine.setIndex(null); q.mine.dispose(); q.last?.setIndex(null); q.last?.dispose(); } },
  };
}

export const restful = (d, low = false) => (low ? (d > 20 ? 2 : d > 15 ? 1.5 : d > 10 ? 1 : 0) : d > 42 ? 2 : d > 30 ? 1.5 : d > 22 ? 1 : 0); // metres
