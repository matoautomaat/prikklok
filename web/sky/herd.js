// CLOUD GARDEN: everything that stands in the garden more than once, in as few strokes as possible.
// All models of one material are one object for the graphics card. For every picture I only say which ones
// it has to draw: the full model near by, the light one far away and for the shadows, nothing out of sight.
//   const H = createHerds(group, { dress, holed })      dress(material): the same material, made for this; holed(material): with a hole around you
//   const P = H.add(parts, n, { lo, cast, solid })      n places for one model; P.set(i, matrix) at any time
//   H.finish()                                          after the last add()
//   H.cull(o)                                           once a picture; see there
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

// what one object draws: which models (starts, counts) at which places (ids)
class List {
  constructor(n) { const w = Math.ceil(Math.sqrt(n)); this.starts = new Int32Array(n); this.counts = new Int32Array(n); this.ids = new Uint32Array(w * w); this.tex = new THREE.DataTexture(this.ids, w, w, THREE.RedIntegerFormat, THREE.UnsignedIntType); this.tex.needsUpdate = true; this.n = 0; this.new = false; }
  put(i, r) { const n = this.n++; this.starts[n] = r.start; this.counts[n] = r.count; if (this.ids[n] !== i) { this.ids[n] = i; this.new = true; } }
  done() { if (this.new) { this.tex.needsUpdate = true; this.new = false; } return this.n; }
}
// Normals and colours in bytes instead of whole numbers with a comma: 11 bytes a corner in place of 24, and nobody sees it.
export const bright = g => { const c = g.attributes.color; if (!(c?.array instanceof Float32Array)) return !!c && !c.normalized; if (c.itemSize !== 3) return true; for (const v of c.array) if (v > 1.001) return true; return false; }; // more than white, or alpha: then all of that batch keeps its numbers
export function slim(g, wide) {
  const { normal: n, color: c } = g.attributes; if (!(n?.array instanceof Float32Array) && !(c?.array instanceof Float32Array)) return g; const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index);
  if (n?.array instanceof Float32Array) { const a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) { a[i * 4] = n.getX(i) * 127; a[i * 4 + 1] = n.getY(i) * 127; a[i * 4 + 2] = n.getZ(i) * 127; } o.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); }
  if (c?.array instanceof Float32Array && !wide) { const a = new Uint8Array(c.count * 3); for (let i = 0; i < a.length; i++) a[i] = Math.min(255, Math.round(c.array[i] * 255)); o.setAttribute('color', new THREE.BufferAttribute(a, 3, true)); }
  return o;
}
// What stands still never changes any more: once the graphics card has it, the page lets go of its own copy. (A lost card? Then the whole game is built again.)
const letGo = a => a.onUpload(function () { this.array = new this.array.constructor(0); });
export const handOver = (g, list) => { for (const a of [...Object.values(g.attributes), list ? null : g.index]) if (a) letGo(a); return g; }; // list: its list of triangles stays here for now
// three's batch with my own list instead of its own count of everything, and another list for the shadows
class Herd extends THREE.BatchedMesh {
  use(l) { this._multiDrawStarts = l.starts; this._multiDrawCounts = l.counts; this._multiDrawCount = l.n; this._indirectTexture = l.tex; }
  onBeforeRender() { this.use(this.lit); }
  onBeforeShadow() { this.use(this.dark); }
}
// The land, the rock, the paths, the water: what stands still. One object for each paint, and of every piece only the squares in view are drawn.
//   chop(pos, idx, S, pad)   puts the triangles in order, square after square of S metres -> [{ from, count, box }]
//   new Field(material, [{ geo, cuts, on }])   on: may it be drawn at all (near or far form), isle: not while this one is far; F.cull(planes, every) once a picture
export function chop(pos, idx, S, pad = 0.6) {
  const by = new Map(), n = idx.length; for (let i = 0; i < n; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, k = Math.floor((pos[a] + pos[b] + pos[c]) / 3 / S) * 4096 + Math.floor((pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3 / S); let l = by.get(k); if (!l) by.set(k, l = []); l.push(idx[i], idx[i + 1], idx[i + 2]); }
  const cuts = []; let at = 0; for (const k of [...by.keys()].sort((a, b) => a - b)) { const l = by.get(k); cuts.push({ from: at, count: l.length, box: boxOf(pos, l, 0, l.length, pad) }); for (const v of l) idx[at++] = v; } return cuts;
}
export function boxOf(pos, idx, from, to, pad) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = from; i < to; i++) for (let c = 0; c < 3; c++) { const v = pos[idx[i] * 3 + c]; if (v < b[c]) b[c] = v; if (v > b[c + 3]) b[c + 3] = v; } for (let c = 0; c < 3; c++) { b[c] -= pad; b[c + 3] += pad; } return new Float32Array(b); }
export const ROOM = 1.7; // so much longer the list may become: for the simpler forms that come later (echo/thin.js)
export class Field extends THREE.BatchedMesh {
  constructor(m, list) {
    const full = list.reduce((a, q) => a + q.geo.index.count, 0), later = list.some(q => q.raw); super(1, list.reduce((a, q) => a + q.geo.attributes.position.count, 0), Math.ceil(full * (later ? 1 + ROOM : 1)), m); this.list = list; let n = 0;
    for (const q of list) { const i = this._geometryInfo[this.addGeometry(q.geo)]; q.at = i.start; q.base = i.vertexStart; n += q.cuts.length; q.geo = null; } this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n); this._multiDrawCount = 0; this.wide = this.geometry.index.array.BYTES_PER_ELEMENT; this.frustumCulled = false; this.matrixAutoUpdate = false; this.visible = false;
    this.full = full; this.held = later ? this.geometry.index.array : null; this.gone = false; if (later) for (const q of list) { q.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const c of q.cuts) for (let k = 0; k < 3; k++) { q.box[k] = Math.min(q.box[k], c.box[k]); q.box[k + 3] = Math.max(q.box[k + 3], c.box[k + 3]); } }
    handOver(this.geometry, later);
  }
  longer(to) { const i = this.geometry.index; this.held = null; if (to > this.full) { i.addUpdateRange(this.full, to - this.full); i.needsUpdate = true; } letGo(i); if (to === this.full) i.array = new i.array.constructor(0); } // thin.js has written the simpler forms behind the list: only those go to the card
  cull(planes, every, skip, veil, eye = null, dot = 0) { // isle.to and from: up to and from how many metres its squares are drawn (eye: the lens), 0: all; those are always whole; // veil(box): is it behind something large; skip: a box, what is wholly in it is out of sight anyway; neighbours in the list that are both in view go in one stroke; eye, dot: how coarse a piece may be, in metres, for each metre it is away
    let n = 0, end = -1; const A = this._multiDrawStarts, B = this._multiDrawCounts, w = this.wide;
    for (const q of this.list) { if ((!q.on || q.isle?.far) && !every) continue; const to = eye && q.isle?.to || 1e9, least = eye && q.from || 0, part = to < 1e9 || least > 0; let f = null; if (q.forms && dot && eye && !every && !part) { const most = away(q.box, eye) * dot; for (const o of q.forms) if (o.cell <= most) f = o; }
      if (f) { if (!within(planes, q.box) || skip && holds(skip, q.box) || veil && veil(q.box)) continue; if (f.from === end) B[n - 1] += f.count; else { A[n] = f.from * w; B[n++] = f.count; } end = f.from + f.count; continue; }
      for (const c of q.cuts) { if (!every && (part && (away2(c.box, eye) > to * to || away2(c.box, eye) < least * least) || !within(planes, c.box) || skip && holds(skip, c.box) || veil && veil(c.box))) continue; const from = q.at + c.from; if (from === end) B[n - 1] += c.count; else { A[n] = from * w; B[n++] = c.count; } end = from + c.count; } }
    this._multiDrawCount = n; this.visible = n > 0;
  }
  dispose() { this.gone = true; this.held = null; return super.dispose(); }
  onBeforeRender() {} onBeforeShadow() {}
}

// The meadow: every square of grass kept its own drawing, twenty to thirty in one picture. Now the squares you see lie one after the other in one row
// and go in one stroke, one row for each form a blade has (full, seven blades, four blades). A square: { n, count, on, light, d, ball, A, B, D }.
export class Meadow {
  constructor(group, name, mat, shape, cuts) {
    this.cells = []; this.rows = [0, 1, 2].map(k => { const g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'color', 'uv']) if (shape[n]) g.setAttribute(n, shape[n].clone()); g.setIndex(shape.index.clone()); /* of its own: a row that gets longer gives everything back */ g.setDrawRange(cuts[k * 2], cuts[k * 2 + 1]); g.instanceCount = 0;
      const o = new THREE.Mesh(g, mat); o.name = name; o.receiveShadow = true; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; group.add(o); return { o, g, l: [], room: 0, sum: -1 }; });
  }
  room(r, n) { // more than there was ever room for: a longer row. The old one is given back
    let k = r.room || 1024; while (k < n) k *= 2; if (k === r.room) return; if (r.room) r.g.dispose(); r.room = k; for (const [name, T, norm] of [['aA', Float32Array, false], ['aB', Uint8Array, true], ['aC', this.cells[0].D.constructor, true]]) r.g.setAttribute(name, new THREE.InstancedBufferAttribute(new T(k * 4), 4, norm).setUsage(THREE.DynamicDrawUsage)); r.sum = -1;
  }
  cull(planes, every) {
    for (const r of this.rows) r.l.length = 0; for (const c of this.cells) if (c.on && (every || inside(planes, c.ball))) this.rows[c.light].l.push(c);
    for (const r of this.rows) { let n = 0, sum = 7; for (const c of r.l) { n += c.count; sum = (Math.imul(sum, 31) + c.id * 4099 + c.count) | 0; } r.o.visible = n > 0; if (!n || sum === r.sum) continue; this.room(r, n); r.sum = sum; // the same squares as in the last picture: nothing to do
      const { aA, aB, aC } = r.g.attributes; let at = 0; r.l.sort((a, b) => a.d - b.d); /* the nearest first: what is behind it costs nothing */ for (const c of r.l) { const m = c.count * 4; aA.array.set(m < c.A.length ? c.A.subarray(0, m) : c.A, at); aB.array.set(m < c.B.length ? c.B.subarray(0, m) : c.B, at); aC.array.set(m < c.D.length ? c.D.subarray(0, m) : c.D, at); at += m; }
      for (const a of [aA, aB, aC]) { a.clearUpdateRanges(); a.addUpdateRange(0, at); a.needsUpdate = true; } r.g.instanceCount = n; }
  }
  dispose() { for (const r of this.rows) r.g.dispose(); this.cells.length = 0; }
}
const inside = (P, b) => { for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * b[0] + n.y * b[1] + n.z * b[2] + p.constant < -b[3]) return false; } return true; };
const holds = (a, b) => b[0] >= a[0] && b[1] >= a[1] && b[2] >= a[2] && b[3] <= a[3] && b[4] <= a[4] && b[5] <= a[5];
const away2 = (b, e) => { const x = Math.max(b[0] - e.x, 0, e.x - b[3]), z = Math.max(b[2] - e.z, 0, e.z - b[5]); return x * x + z * z; };
const away = (b, e) => { const x = Math.max(b[0] - e.x, 0, e.x - b[3]), y = Math.max(b[1] - e.y, 0, e.y - b[4]), z = Math.max(b[2] - e.z, 0, e.z - b[5]); return Math.sqrt(x * x + y * y + z * z); };
const within = (P, b) => { for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * (n.x > 0 ? b[3] : b[0]) + n.y * (n.y > 0 ? b[4] : b[1]) + n.z * (n.z > 0 ? b[5] : b[2]) + p.constant < 0) return false; } return true; };
const tris = l => l.reduce((a, p) => a + (p.geometry.index?.count || p.geometry.attributes.position.count) / 3, 0);

// Far away even the light model has more corners than dots on the screen: a tent at 80 metres. So every model gets a few coarser forms of itself (its own corners, a shorter list), and cull() takes the coarsest that stays under so many dots
export const DOT = { low: 2.6, medium: 1.8, high: .5 };
export const FORMS = [.11, .2, .3, .6, 1], LEAST = 200; // metres; triangles from which it is worth it
function formed(g, m) { // the same model with those forms behind its list
  const l = m.alphaTest || m.transparent ? [] : coarse(g, FORMS, !!m.map, LEAST); if (!l.length) return null; const n = g.index.count, all = new Uint32Array(l.reduce((a, q) => a + q.list.length, n)); all.set(g.index.array.subarray(0, n)); let at = n; for (const q of l) { all.set(q.list, at); q.start = at; q.count = q.list.length; q.list = null; at += q.count; }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(all, 1)); o.forms = l; return o;
}
// A house you stand under is mostly beside and behind you, and was drawn whole all the same. A large heavy model gets its triangles in order, room after room (halved three times along its longest side), so that only the rooms in view are drawn. Not one dot of it changes.
export const ROOMS = { r: 5, least: 1500, most: 6, deep: 3 }; // metres across the middle; triangles; more places than this: never
export function rooms(g, deep = ROOMS.deep) {
  const P = g.attributes.position, n = g.index.count, src = g.index.array.slice(0, n), all = new Uint32Array(n), out = []; let at = 0; const mid = [0, 1, 2].map(k => { const a = new Float32Array(n / 3); for (let i = 0; i < a.length; i++) a[i] = (P.getComponent(src[i * 3], k) + P.getComponent(src[i * 3 + 1], k) + P.getComponent(src[i * 3 + 2], k)) / 3; return a; });
  (function half(l, d) {
    if (d && l.length > 200) { let k = 0, w = -1; for (let j = 0; j < 3; j++) { let a = 1e9, b = -1e9; for (const t of l) { a = Math.min(a, mid[j][t]); b = Math.max(b, mid[j][t]); } if (b - a > w) { w = b - a; k = j; } } const by = Float32Array.from(l, t => mid[k][t]).sort()[l.length >> 1], a = l.filter(t => mid[k][t] < by), b = l.filter(t => mid[k][t] >= by); if (a.length && b.length) { half(a, d - 1); half(b, d - 1); return; } }
    const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], from = at; for (const t of l) for (let c = 0; c < 3; c++) { const v = all[at++] = src[t * 3 + c]; for (let j = 0; j < 3; j++) { const q = P.getComponent(v, j); box[j] = Math.min(box[j], q); box[j + 3] = Math.max(box[j + 3], q); } }
    out.push({ start: from, count: at - from, x: (box[0] + box[3]) / 2, y: (box[1] + box[4]) / 2, z: (box[2] + box[5]) / 2, a: (box[3] - box[0]) / 2, b: (box[4] - box[1]) / 2, c: (box[5] - box[2]) / 2 });
  })([...Array(n / 3).keys()], deep);
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(all, 1)); return { g: o, rooms: out };
}
// one more number for every corner: which paint of its batch it wears (look.js: mixed)
export function painted(g, k) { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(g.index); o.setAttribute('paint', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(k), 1)); return o; }
//   kin(material), mixed(materials): which paints go together and what they are then; without them every paint is a batch of its own
export function createHerds(group, { dress, holed, kin = () => null, mixed = null, most = 16 }) {
  const flock = new Map(), all = []; let N = 0, M = null, data = new Float32Array(16 * 256);
  const home = new Map(), kins = new Map(); // of every paint: its batch, and which number it has there
  const bucket = m => { let h = home.get(m); if (h) return h; const k = kin(m), at = k === null ? null : kins.get(k); if (at && at.paints.length < most) { at.paints.push(m); home.set(m, h = { b: at, k: at.paints.length - 1, has: new Map() }); return h; }
    const b = { m, paints: [m], geo: new Map(), verts: 0, idx: 0, most: 0, near: null, veil: null }; flock.set(m, b); if (k !== null) kins.set(k, b); home.set(m, h = { b, k: 0, has: new Map() }); return h; };
  const range = p => { // where this model is in the big one
    const { b, k, has } = bucket(p.material), g = p.geometry; let r = has.get(g); if (!r) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); let as = g; if (b.geo.has(g)) { as = new THREE.BufferGeometry(); for (const n in g.attributes) as.setAttribute(n, g.attributes[n]); as.setIndex(g.index); } /* the same shape in another paint */ has.set(g, r = { b, k, start: 0, count: g.index.count }); b.geo.set(as, r); b.verts += g.attributes.position.count; b.idx += g.index.count; } return r;
  };
  function add(parts, n, { cast = true, lo = null, solid = false, whole = false } = {}) { // whole: never a simpler form of it (a piece of something: its border has to fit)
    const box = new THREE.Box3(); for (const p of parts) { p.geometry.boundingBox || p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox); }
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), r = size.length() / 2, at = N; N += n; if (N * 16 > data.length) { const d = new Float32Array(N * 32); d.set(data); data = d; }
    const near = parts.map(range), far = lo ? lo.map(range) : null; for (const l of [near, far]) if (l) for (const q of l) { q.b.most += n; if (l === far || !far && !whole) q.away = true; } if (r >= ROOMS.r && n <= ROOMS.most && !whole) for (const q of near) if (!q.away && q.count >= ROOMS.least * 3) { q.split = true; q.b.most += n * (2 ** ROOMS.deep - 1); } // away: the one that is seen from afar
    // a heavy model may change to the light one sooner than a light one
    const P = { n, at, near, far, cast, solid, r, sph: new Float32Array(n * 4), half: size.multiplyScalar(0.5), heavy: Math.min(2.4, Math.max(0.6, Math.sqrt(tris(parts) / 1500))) };
    P.set = (i, m) => {
      const e = m.elements, k = i * 4, s = P.sph; (M ? M.image.data : data).set(e, (at + i) * 16); if (M) M.fresh = true;
      s[k] = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; s[k + 1] = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; s[k + 2] = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      s[k + 3] = r * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
    };
    all.push(P); return P;
  }
  function finish() {
    const w = Math.max(4, Math.ceil(Math.sqrt(N * 4) / 4) * 4), d = new Float32Array(w * w * 4); d.set(data.subarray(0, N * 16)); M = new THREE.DataTexture(d, w, w, THREE.RGBAFormat, THREE.FloatType); M.needsUpdate = true; data = null;
    for (const b of flock.values()) { let later = 0;
      for (const [g, r] of b.geo) { const o = r.away ? formed(g, b.m) : null; if (o) { r.with = o; r.forms = o.forms; b.idx += o.index.count - g.index.count; } if (r.split && !r.away && !b.m.transparent) { const q = rooms(g); r.with = q.g; r.rooms = q.rooms; } if (r.away && !b.m.alphaTest && !b.m.transparent) later += g.index.count * ROOM; } b.full = b.idx; b.idx += Math.ceil(later); // later: room for the finer steps that echo/thin.js makes
      const make = (m, src) => { const h = new Herd(1, src ? 1 : b.verts, src ? 1 : b.idx, m); if (src) h.geometry = src.geometry; h._matricesTexture = M; h.frustumCulled = false; h.receiveShadow = true; h.visible = false; group.add(h); return h; };
      const many = b.paints.length > 1, h = b.near = make(dress(many ? mixed(b.paints) : b.m)); h.name = 'herd'; h.castShadow = true;
      const wide = [...b.geo.keys()].some(bright); for (const [g, r] of b.geo) { const info = h._geometryInfo[h.addGeometry(many ? painted(slim(r.with || g, wide), r.k) : slim(r.with || g, wide))]; r.start = info.start; r.base = info.vertexStart; if (r.rooms) for (const q of r.rooms) q.start += r.start; if (r.forms) for (const f of r.forms) f.start += r.start; r.with = null; } handOver(h.geometry, later > 0); if (later) { const I = h.geometry.index; b.held = I.array; b.longer = to => { b.held = null; if (to > b.full) { I.addUpdateRange(b.full, to - b.full); I.needsUpdate = true; } letGo(I); if (to === b.full) I.array = new I.array.constructor(0); }; } const bytes = h.geometry.index.array.BYTES_PER_ELEMENT; for (const r of b.geo.values()) { r.start *= bytes; if (r.rooms) for (const q of r.rooms) q.start *= bytes; r.wide = bytes; if (r.forms) for (const f of r.forms) f.start *= bytes; }
      h.lit = new List(b.most); h.dark = new List(b.most); const v = b.veil = make(holed(h.material), h); v.name = 'veil'; v.lit = v.dark = new List(b.most);
    }
  }
  // Between the lens e and you? Measured to the box round the thing, so a long wall counts only where it is. What you stand on never is.
  // 0: no, 1: about, 2: it really covers you (a wall you slide along is beside you, not before you)
  function between(P, i, e, me) {
    const { sph, half, at } = P, src = M.image.data, q = i * 4, o = (at + i) * 16, lx = me.x - e.x, ly = me.y + 0.9 - e.y, lz = me.z - e.z, L = len(lx, ly, lz), far = len(sph[q] - e.x, sph[q + 1] - e.y, sph[q + 2] - e.z); if (far > L + sph[q + 3]) return 0; let found = 0; const r = sph[q + 3];
    if (sph[q + 1] < me.y) { let on = true; for (let k = 0; k < 3; k += 2) { const a = src[o + k * 4], c = src[o + k * 4 + 2], l = len(a, c, src[o + k * 4 + 1]) || 1; if (Math.abs(a * (me.x - sph[q]) + c * (me.z - sph[q + 2])) / l > (k ? half.z : half.x) * l + 0.5) on = false; } if (on) return 0; }
    for (let u = 0.03; u < 0.9; u += 0.12) { let d = 0, c0 = 0; const x = e.x + lx * u - sph[q], y = e.y + ly * u - sph[q + 1], z = e.z + lz * u - sph[q + 2]; for (let k = 0; k < 3; k++) { const a = src[o + k * 4], b = src[o + k * 4 + 1], c = src[o + k * 4 + 2], l = Math.sqrt(a * a + b * b + c * c) || 1, w = Math.abs(a * x + b * y + c * z) / l - (k ? k === 1 ? half.y : half.z : half.x) * l, v = Math.max(0, w), s = Math.max(0, k === 1 ? w - 0.7 : r > 1.2 ? w + 0.4 : w); /* eaves stick out: the thing itself is smaller than its box */ d += v * v; c0 += s * s; } if (c0 < 0.07) return 2; if (d < 1.7) found = 1; }
    return found;
  }
  // e: the lens. me: you. seen(x, y, z, r): is it in the picture. T: { tiny, far, near, sees, thin: an old tree (P.tree) that goes thin before the lens has its light form too }. dot: how many metres a model may be coarse, for each metre it is away (DOT points of the screen). open: may things open up around you. every: all of it, once, to warm up
  const len = (a, b, c) => Math.sqrt(a * a + b * b + c * c); // Math.hypot is slow and leaves garbage, and this runs a few hundred times a picture
  function cull(o) {
    const { e, me, seen, T, open, every, planes } = o; o.hid = false; // hid: something really covers you
    if (!M) return; if (M.fresh) { M.fresh = false; M.needsUpdate = true; } for (const b of flock.values()) { b.near.lit.n = b.near.dark.n = b.veil.lit.n = 0; }
    for (const P of all) {
      const { sph, near, far, at, n } = P, dark = P.cast && T.near, lod = T.far * P.heavy;
      for (let i = 0; i < n; i++) {
        const q = i * 4, x = sph[q], y = sph[q + 1], z = sph[q + 2], r = sph[q + 3]; if (every) { if (i) break; for (const l of [near, far]) if (l) for (const p of l) { p.b.near.lit.put(at, p); p.b.near.dark.put(at, p); p.b.veil.lit.put(at, p); } break; }
        const d = len(x - e.x, y - e.y, z - e.z); if (r < 0.002 || r < T.tiny * d || r < 9 && d > T.sees) continue;
        if (dark && len(x - me.x, 0, z - me.z) < T.near + r) for (const p of far || near) p.b.near.dark.put(at + i, p);
        if (!seen(x, y, z, r)) continue; const hid = open && !P.solid ? between(P, i, e, me) || (o.other && between(P, i, e, o.other)) : 0, veil = hid > 0 || open && !P.solid && d - r < (r < 2.5 ? 3.6 : 1.4); /* CLEAR: a lamp or a post right before the lens goes thin, also beside the line to you */ if (hid === 2) o.hid = true;
        for (const p of (!veil || T.thin && P.tree) && far && r < lod * d && (!T.keep || d - r > T.keep || r < T.base * P.heavy * d) ? far : near) { let f = p; if (!veil && p.forms && o.dot && d > 9) { const most = (d - r) * o.dot * P.r / r; for (const c of p.forms) if (c.cell <= most) f = c; } const L = (veil ? p.b.veil : p.b.near).lit; if (f === p && p.rooms && planes) inRooms(L, at + i, p, planes); else L.put(at + i, f); }
      }
    }
    for (const b of flock.values()) { const h = b.near; h.dark.done(); h.visible = h.lit.done() + h.dark.n > 0; h.castShadow = h.dark.n > 0; b.veil.visible = b.veil.lit.done() > 0; }
  }
  const run = { start: 0, count: 0 };
  const inView = (P, m, o, q) => { const x = m[o] * q.x + m[o + 4] * q.y + m[o + 8] * q.z + m[o + 12], y = m[o + 1] * q.x + m[o + 5] * q.y + m[o + 9] * q.z + m[o + 13], z = m[o + 2] * q.x + m[o + 6] * q.y + m[o + 10] * q.z + m[o + 14]; for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -.05 - Math.abs(n.x * m[o] + n.y * m[o + 1] + n.z * m[o + 2]) * q.a - Math.abs(n.x * m[o + 4] + n.y * m[o + 5] + n.z * m[o + 6]) * q.b - Math.abs(n.x * m[o + 8] + n.y * m[o + 9] + n.z * m[o + 10]) * q.c) return false; } return true; };
  function inRooms(L, i, p, planes) { // the rooms in view, those that lie one after the other in one go
    const m = M.image.data; run.count = 0;
    for (const q of p.rooms) { if (!inView(planes, m, i * 16, q)) continue; if (run.count && run.start + run.count * p.wide === q.start) run.count += q.count; else { if (run.count) L.put(i, run); run.start = q.start; run.count = q.count; } }
    if (run.count) L.put(i, run);
  }
  function dispose() { H.gone = true; for (const b of flock.values()) for (const h of [b.near, b.veil]) if (h) { h.removeFromParent(); h.lit.tex.dispose(); h.dark.tex.dispose(); h.geometry.dispose(); h.material.dispose(); } M?.dispose(); flock.clear(); all.length = 0; }
  const H = { add, finish, cull, dispose, all, flock, gone: false }; return H;
}

// ---------------------------------------------------------------- the simpler form of a model, also for echo/lighter.js (which says what it is for)
// painted: it wears a picture. Then only corners that also lie close together in that picture become one, or a leaf would get the colour of a stone
export const BIN = 32; // parts of the picture, each way
// The work itself, with numbers only and in small pieces -> [{ cell, list, ends }], each at least a fifth shorter than the one before. ends: where each of its owner's pieces ends
export function* coarser(g, cells, painted, step, parts) {
  const T = painted ? g.attributes.uv : null, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, n = P.count, I = g.index, full = I ? I.count : n - n % 3, out = []; if (!cells.length) return out;
  const look = new Int32Array(n), pos = new Float32Array(n * 3), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9], bin = v => Math.floor((v - Math.floor(v)) * BIN); let size = 16; while (size < n * 2) size *= 2; const own = new Int32Array(n), near = new Float32Array(n), A = new Int32Array(n), first = new Int32Array(n);
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { const v = pos[i * 3 + c] = P.getComponent(i, c); if (v < low[c]) low[c] = v; if (v > high[c]) high[c] = v; }
    let q = 0; if (N) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); q = b >= a && b >= c ? (y > 0 ? 0 : 1) : a >= c ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5; } if (C) q += 6 * ((C.getX(i) > .5 ? 4 : 0) + (C.getY(i) > .5 ? 2 : 0) + (C.getZ(i) > .5 ? 1 : 0)); if (T) q += 48 * (bin(T.getX(i)) * BIN + bin(T.getY(i))); look[i] = q; if (i % step === step - 1) yield; }
  let before = full; for (const cell of cells) {
    const x0 = Math.floor(low[0] / cell), y0 = Math.floor(low[1] / cell), z0 = Math.floor(low[2] / cell), nx = Math.floor(high[0] / cell) - x0 + 1, ny = Math.floor(high[1] / cell) - y0 + 1, nz = Math.floor(high[2] / cell) - z0 + 1; if (nx * ny * nz > 2e9) continue; const table = new Int32Array(size);
    for (let i = 0; i < n; i++) { const x = pos[i * 3] / cell, y = pos[i * 3 + 1] / cell, z = pos[i * 3 + 2] / cell, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), k = A[i] = a - x0 + nx * (b - y0 + ny * (c - z0)), d = (x - a - .5) ** 2 + (y - b - .5) ** 2 + (z - c - .5) ** 2;
      let h = Math.imul(k, 0x9E3779B1) ^ Math.imul(look[i] + 1, 0x85EBCA6B); h = (h ^ h >>> 15) & size - 1; for (;;) { const j = table[h] - 1; if (j < 0) { table[h] = i + 1; first[i] = i; near[i] = d; own[i] = i; break; } if (A[j] === k && look[j] === look[i]) { first[i] = j; if (d < near[j]) { near[j] = d; own[j] = i; } break; } h = h + 1 & size - 1; } // the corner nearest to the middle stands for all of them
      if (i % step === step - 1) yield; }
    const list = [], had = new Set(), ends = []; let next = parts ? parts[0] : full, sec = 0;
    for (let i = 0; i < full; i += 3) { while (parts && i >= next && sec < parts.length - 1) { ends.push(list.length); had.clear(); next += parts[++sec]; }
      const a = own[first[I ? I.getX(i) : i]], b = own[first[I ? I.getX(i + 1) : i + 1]], c = own[first[I ? I.getX(i + 2) : i + 2]]; if (a !== b && b !== c && a !== c) { const k = a < b && a < c ? (a * n + b) * n + c : b < c ? (b * n + c) * n + a : (c * n + a) * n + b; if (!had.has(k)) { had.add(k); list.push(a, b, c); } } if (i % (step * 3) === 0) yield; }
    while (parts && ends.length < parts.length) ends.push(list.length); if (list.length < before * .8) { out.push({ cell, list, ends }); before = list.length; }
  }
  return out;
}
// at once: for the models of the herds (herd.js), made while a land is being built
export function coarse(g, cells, painted = false, least = 90) {
  if ((g.index?.count || g.attributes.position.count) / 3 < least || !g.attributes.position.array?.length || painted && !g.attributes.uv) return []; const run = coarser(g, cells, painted, 1e9); let r = run.next(); while (!r.done) r = run.next(); return r.value;
}

// ---------------------------------------------------------------- the light on the ground under a lantern, as few triangles as it takes. It lay there whole under every lantern that burns, also behind you and beyond the mist.
// A cloth (world.js: drape) is a middle and RINGS rings of SEGS corners. How bright a dot is comes from where it is in the circle, not from the corners: on flat ground three rings less look the same.
//   const list = fewer(pos, i)              the triangles of cloth i with only the third ring, the edge, and every other corner, or null: there the ground is not flat enough
export const RINGS = 5, SEGS = 18, FLAT = .03, CLOSE = 12; // metres it may lie lower or higher than the whole one (that lies .045 above the ground); nearer than CLOSE it is always whole
export function fewer(pos, i, rings = RINGS, segs = SEGS) {
  const n = 1 + rings * segs, o = i * n, mid = 3, y = (r, s) => pos[(r ? o + 1 + (r - 1) * segs + (s + segs) % segs : o) * 3 + 1];
  const want = (r, s) => { const [a, b] = r <= mid ? [0, mid] : [mid, rings], k = (r - a) / (b - a), at = q => y(a, q) * (1 - k) + y(b, q) * k; return s % 2 ? (at(s - 1) + at(s + 1)) / 2 : at(s); };
  for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) if (Math.abs(want(r, s) - y(r, s)) > FLAT) return null;
  const l = [], c = (r, s) => o + 1 + (r - 1) * segs + s % segs; for (let s = 0; s < segs; s += 2) { const t = s + 2; l.push(o, c(mid, t), c(mid, s), c(mid, s), c(mid, t), c(rings, s), c(rings, s), c(mid, t), c(rings, t)); } return l;
}
