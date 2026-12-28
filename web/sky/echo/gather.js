// WOLKENTUIN: loose pieces that share one paint, drawn in one stroke. (web only)
// The homes of the animals are made of some forty loose pieces (a drum, a reed, a flag, a lamp), because each can turn, bounce or be carried; the far isles of two or three each.
// They all have the same paint, or paints that differ in a few numbers only (look.js: kin), and still the phone drew them one by one, and once more for their shadow. Here they become one object for each paint, like the houses in herd.js:
// the same shapes at the same places. A piece stays its owner's: he moves, shows and hides it as before, and here that is followed in every picture. Does he give it another paint
// or shape, then it is drawn by itself again.
// Many of one thing (an InstancedMesh with a few places) go in as so many pieces. What is far gets a simpler form of itself, as in the herds.
// const A = createGather({ scene, renderer, camera, dress, kin, mixed, most, dot });   A.step(dt) once a picture;   A.clear() when the land goes;   A.off = true: by themselves again (for measuring)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { handOver, slim, bright, painted, coarser, FORMS } from '../herd.js'; import { request, HERD } from './thin.js'; import { whole } from '../look.js';
// a shape that is drawn all of it. Simpler forms may lie behind its list already (lighter.js: then its own part is a range); a piece its owner shows bit by bit is not for us
const entire = g => { const r = g.drawRange, l = g.userData.lite; return r.start === 0 && !g.userData.sections && !(l?.all && g.index && g.index.count !== l.all) /* another list was laid in it: lighter.js, ours */ && (r.count === Infinity || l?.full > 0 && r.count === l.full); };
const bare = g => { const I = whole(g); if (I === g.index) return g; const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); return o.setIndex(I); }, ready_ = g => (g.userData.lite?.forms || []).map(f => ({ cell: f.cell, list: g.index.array.slice(f.start, f.start + f.count) }));

const lean = (g, shared) => { if (!shared || !Object.keys(g.attributes).some(k => IDLE.has(k))) return g; const o = new THREE.BufferGeometry(); for (const k in g.attributes) if (!IDLE.has(k)) o.setAttribute(k, g.attributes[k]); return o.setIndex(g.index); };

const TRY = 1 << 30; // the layer in which look.js draws something new for the first time, into one dot. Then nothing is left out behind a wall: else that first drawing was empty, and the real one came when you walked round the corner
export const LEAST = 4, EVERY = 2.5, HEAVY = 2600, FEW = 64, COARSE = 240, ISLE = 25; // so many of one paint before it is worth it · seconds between two looks for new ones · triangles from which a piece stays by itself · places of one thing at most · triangles from which it gets simpler forms · metres: a whole isle stands large in the picture however far it is, so its outline may be half as coarse
const kind = a => a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : '');
const IDLE = new Set(['arm']); // numbers in a shape that no shared paint reads (only the waving cats do, and they stay by themselves): not a reason to be drawn apart
// the paint and the make of a piece, or null: it stays by itself
export function paintOf(o, kin = () => null, shade = true) { // shade: are there shadows at all
  if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.layers.mask || o.customDepthMaterial || Object.hasOwn(o, 'onBeforeRender')) return null; if (o.isInstancedMesh ? o.instanceColor || o.morphTexture || o.instanceMatrix.count > FEW || kin(o.material) === null : !o.frustumCulled) return null;
  const m = o.material, g = o.geometry; if (Array.isArray(m) || m.transparent || m.isShaderMaterial || g.isInstancedBufferGeometry || !g.index || !g.attributes.position?.array.length || !g.index.array.length || Object.keys(g.morphAttributes).length || !entire(g)) return null;
  if (whole(g).count / 3 >= HEAVY && !m.alphaTest && (!m.map || g.attributes.uv)) return null; // a heavy one does better alone: from afar it gets a simpler form, and behind a hill it is left out (unseen.js)
  for (const a of Object.values(g.attributes)) if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || !a.array.length) return null;
  const w = kin(m); // who throws no shadow goes along with who does: only the pass of the shadows leaves him out (Gathered)
  return [w ?? m.uuid, w === null && shade && o.castShadow ? 1 : 0, shade && o.receiveShadow ? 1 : 0, o.renderOrder, ...Object.keys(g.attributes).filter(k => w === null || !IDLE.has(k)).sort().map(k => k + kind(g.attributes[k]))].join('|');
}
class Gathered extends THREE.BatchedMesh {
  onBeforeRender(...a) { this.follow?.(a[2]); super.onBeforeRender(...a); }
  onBeforeShadow(...a) { // three asks onBeforeRender here too: so first all that stands, also behind the walls of your room, and then who throws no shadow (pale) out
    if (!this.items) return super.onBeforeShadow(...a); const f = this.follow, I = this._instanceInfo; f(null); if (this.pale) for (const i of this.items) I[i.id].visible = i.on && i.o.castShadow; this.follow = null; try { super.onBeforeShadow(...a); } finally { this.follow = f; if (this.pale) for (const i of this.items) I[i.id].visible = i.on; }
  }
}

export function createGather({ scene, renderer, camera, dress, kin = () => null, mixed = null, most = 16, dot = () => 0, shades = () => true, waiting = null, ask = () => null, past = null }) {
  const all = []; let wait = EVERY, off = false, closed = false;
  const shown = o => { let n = o; for (; n && n !== scene; n = n.parent) if (!n.visible) return false; return !!n; };
  const inside = o => { let n = o; while (n && n !== scene) n = n.parent; return !!n; };
  const places = l => l.reduce((n, o) => n + (o.isInstancedMesh ? o.instanceMatrix.count : 1), 0), M = new THREE.Matrix4(), S = new THREE.Sphere(), V = new THREE.Vector3(), eye = new THREE.Vector3(); let job = null, making = [], dark = () => (renderer.shadowMap?.enabled ?? true) && shades(), shade = dark(); /* does a light cast shadows at all? On a simple phone none does, and then it is no difference between two pieces */
  const bin = new Map(), number = new Map(); // of every kin: its paints, so many at a time
  const keyOf = o => { const k = paintOf(o, kin, shade); if (!k) return null; const w = kin(o.material); if (w === null) return k; let n = number.get(o.material); if (n === undefined) { n = bin.get(w) || 0; bin.set(w, n + 1); number.set(o.material, n); } return k + '#' + Math.floor(n / most); };
  const had = new WeakMap(); function* asked(g, map) { let r = had.get(g); if (!r) { had.set(g, r = { l: null }); ask().ask(request(g, HERD, { painted: map })).then(l => { r.l = l.map(f => ({ cell: f.cell, list: f.idx })); }); } while (!r.l) yield true; return r.l.map(f => ({ ...f })); } // made beside the game (thin.js); true: come back later
  function* make(list, key, old = null) { // old: the one it takes over from, that goes on until this one is there
    const maskOf = o => o.layers.mask || old?.items.find(i => i.o === o && !i.gone)?.mask || 0; // in small pieces: the simpler forms take a moment
    const was = list.map(o => [o.geometry, o.geometry.index, o.geometry.attributes.position, o.material, o.isInstancedMesh ? o.instanceMatrix : null]), same = () => list.every((o, i) => { const w = was[i], g = o.geometry; return g === w[0] && g.index === w[1] && g.attributes.position === w[2] && o.material === w[3] && (!o.isInstancedMesh || o.instanceMatrix === w[4]); }); // another part may change a model in the meantime (unseen.js puts simpler forms behind it): then it no longer fits, and we begin again
    const shapes = new Map(), paints = []; let verts = 0, idx = 0; for (const o of list) { let k = paints.indexOf(o.material); if (k < 0) k = paints.push(o.material) - 1; let by = shapes.get(o.geometry); if (!by) shapes.set(o.geometry, by = new Map()); if (by.has(k)) continue; by.set(k, null); }
    const forms = new Map(); for (const [g, by] of shapes) { const n = whole(g).count, l = n / 3 < COARSE || list[0].material.alphaTest || list[0].material.map && !g.attributes.uv ? [] : g.userData.lite?.forms.length ? ready_(g) : ask() ? yield* asked(g, !!list[0].material.map) : yield* coarser(g, FORMS, !!list[0].material.map, 1500); forms.set(g, l); verts += g.attributes.position.count * by.size; idx += (n + l.reduce((a, q) => a + q.list.length, 0)) * by.size; yield; }
    if (closed || !same() || !list.every(o => inside(o) && maskOf(o) && o.geometry.index?.array.length)) return; const first = list[0], many = paints.length > 1, wide = [...shapes.keys()].some(bright), n = places(list), b = new Gathered(n, verts, idx, dress(many ? mixed(paints) : first.material)); b.name = 'gathered'; b.sortObjects = false; b.frustumCulled = false; b.matrixAutoUpdate = false;
    b.castShadow = list.some(o => o.castShadow); b.receiveShadow = first.receiveShadow; b.renderOrder = first.renderOrder; for (const [g, by] of shapes) { const G = lean(bare(g), kin(first.material) !== null), s = many || wide ? null : slim(G, wide); for (const k of by.keys()) { const t = s || slim(G, wide), l = forms.get(g), put = x => { const id = b.addGeometry(x); b.getBoundingSphereAt(id, S); return id; }; const whole = put(many ? painted(t, k) : t), info = b._geometryInfo[whole], ids = [];
        for (const q of l) ids.push({ cell: q.cell, list: q.list }); by.set(k, { whole, ids, info }); } }
    // a simpler form is another piece of the list over the same corners
    const I = b.geometry.index.array; for (const by of shapes.values()) for (const r of by.values()) for (const q of r.ids) { const at = b._nextIndexStart, { info } = r; for (let i = 0; i < q.list.length; i++) I[at + i] = q.list[i] + info.vertexStart; b._nextIndexStart = at + q.list.length; q.id = b._geometryCount++; b._geometryInfo.push({ ...info, start: at, count: q.list.length, reservedIndexCount: q.list.length }); q.list = null; }
    const items = []; for (const o of list) { const r = shapes.get(o.geometry).get(paints.indexOf(o.material)), c = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); for (let k = 0; k < (o.isInstancedMesh ? o.instanceMatrix.count : 1); k++) { const id = b.addInstance(r.whole); b.setMatrixAt(id, o.matrixWorld); items.push({ o, id, k: o.isInstancedMesh ? k : -1, r, c, form: r.whole, own: new THREE.Matrix4(), m: o.matrixWorld.clone(), at: o.instanceMatrix || null, on: true, mask: maskOf(o), material: o.material, geometry: o.geometry }); } }
    handOver(b.geometry); b.visible = false; const q = { b, items, key, live: false, met: -1, old }; all.push(q);
    b.items = items; { const l = b.castShadow ? items.filter(i => !i.o.castShadow) : []; b.pale = l.length > 0; } b.follow = lens => { const T = dot(), veil = past && lens === camera && !(lens.layers.mask & TRY); if (T) eye.setFromMatrixPosition(camera.matrixWorld); let last = null, vis = false; for (const i of items) { const o = i.o; if (o !== last) { last = o; vis = !i.gone && shown(o); } const on = vis && (i.k < 0 || i.k < o.count); if (!on) { if (i.on) b.setVisibleAt(i.id, i.on = false); continue; }
        let w = o.matrixWorld; if (i.k >= 0) w = M.fromArray(i.at.array, i.k * 16).premultiply(o.matrixWorld); if (!i.m.equals(w)) b.setMatrixAt(i.id, i.m.copy(w));
        const s = i.m.getMaxScaleOnAxis(); V.copy(i.c.center).applyMatrix4(i.m); const open = !(veil && past(V.x, V.y, V.z, i.c.radius * s)); /* behind the walls of the room you are in: not drawn, but its shadow is */ if (open !== i.on) b.setVisibleAt(i.id, i.on = open); if (!open || !T || !i.r.ids.length) continue; const d = V.distanceTo(eye) - i.c.radius * s; let f = i.r.whole; if (d > 9) for (const q of i.r.ids) if (q.cell * s <= d * T * (i.c.radius * s > ISLE ? .5 : 1)) f = q.id; if (f !== i.form) b.setGeometryIdAt(i.id, i.form = f); } };
    // its paint is made ready behind your back; until then every piece still draws itself. waiting: does the garden still hold it back (look.js)? Twice the same picture is no harm, a hole is
    scene.add(b); const ready = () => { if (closed || !all.includes(q)) return; if (waiting) { q.met = 0; b.visible = !off; } else begin(q); }; b.visible = true; const p = renderer.compileAsync ? renderer.compileAsync(b, camera, scene) : Promise.resolve(); b.visible = false; p.then(ready, ready);
  }
  function begin(q) { const o = q.old; q.old = null; if (o && all.includes(o)) { o.live = false; turn(o); drop(o); } q.live = true; turn(q); }
  function turn(q) { const on = q.live && !off; q.b.visible = on || q.met >= 0 && !q.live && !off; for (const i of q.items) if (!i.gone) i.o.layers.mask = on ? 0 : i.mask; }
  function look() { // new pieces of one paint: together
    const by = new Map(), busy = new Set(), known = new Map(); for (const q of all) { known.set(q.key, q); for (const i of q.items) if (!i.gone) busy.add(i.o); } scene.traverse(o => { if (busy.has(o) || bad.has(o)) return; const k = keyOf(o); if (k) by.get(k)?.push(o) ?? by.set(k, [o]); });
    for (const [k, l] of by) { const q = known.get(k); if (q && !q.live) continue; if (q) { const kept = [...new Set(q.items.filter(i => !i.gone && inside(i.o) && entire(i.o.geometry)).map(i => i.o))]; job = make(making = [...kept, ...l], k, q); return true; } if (l.length >= LEAST || l.length > 2 && kin(l[0].material) !== null) { job = make(making = l, k); return true; } } return false; // one paint at a time: never a long stop
  }
  function drop(q) { q.b.removeFromParent(); q.b.dispose(); q.b.material.dispose(); all.splice(all.indexOf(q), 1); }
  const bad = new Set(), begun = () => { const end = performance.now() + 1.2; do { let r; try { r = job.next(); } catch (e) { for (const o of making) bad.add(o); job = null; console.warn('sky: these stay by themselves', e?.message); return; } /* never at the cost of the picture */ if (r.done) { job = null; return; } if (r.value) return; } while (performance.now() < end); }; // a moment of work
  return {
    get count() { return all.reduce((n, q) => n + q.items.filter(i => !i.gone).length, 0); }, get strokes() { return all.length; }, get waiting() { return !!job || all.some(q => !q.live); },
    get off() { return off; }, set off(v) { off = v; for (const q of all) turn(q); },
    step(dt, quiet = true) { // quiet: nothing is going on, so there is time to look for new ones
      for (const q of all) if (q.met >= 0 && !q.live && !off && ++q.met > 3 && !waiting(q.b) && q.b.layers.mask) begin(q);
      for (const q of all) if (q.live) for (const i of q.items) if (!i.gone && (i.o.material !== i.material || i.o.geometry !== i.geometry || i.at && i.o.instanceMatrix !== i.at || !entire(i.geometry))) { i.gone = true; i.o.layers.mask = i.mask; }
      const lit = dark(); if (lit !== shade) { this.clear(); shade = lit; } if (!quiet) return; if (job) { begun(); return; } if ((wait -= dt) > 0) return; wait = EVERY; for (const q of [...all]) if (q.items.every(i => i.gone || !inside(i.o))) drop(q); if (look()) { wait = .1; begun(); }
    },
    clear() { job = null; bin.clear(); number.clear(); for (const q of [...all]) { q.live = false; turn(q); drop(q); } wait = EVERY; }, dispose() { this.clear(); closed = true; },
  };
}
