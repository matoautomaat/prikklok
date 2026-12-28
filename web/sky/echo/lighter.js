// CLOUD GARDEN: a simpler form for what stands far away, made by itself. A pond of 9000 triangles is 67 dots wide at 48 metres: nobody sees those triangles, but a phone draws them.
// Corners that lie in the same small box (and look the same way, in the same colour) become one. The corners themselves stay where they are: only the list of
// triangles gets a few shorter lists behind it, so it costs no second model and whoever made the thing notices nothing.
//   for (const _ of simplify(geometry)) ...     in small pieces, a moment of work each        geometry.userData.lite = { full, forms: [{ cell, start, count }] } when it is done
//   geometry.userData.sections = [3000, 600, ...]: its owner draws only some of these pieces of the list at a time (by drawRange); each gets its own simpler forms, and only the slicer (below) draws them
//   pick(geometry, size)     the form for boxes of at most this size (metres of the model), or null: the whole thing
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createCovered, shut } from './covered.js'; import { coarser } from '../herd.js'; export { coarse, BIN } from '../herd.js'; // there, because the herds need it for the first picture
import { createWalls } from './walls.js'; import { sided, runs } from './sides.js';

export const CELLS = [.06, .14, .3], WORTH = 500; // metres; fewer triangles than this: leave it alone
export const whole = g => { const I = g.index.array, n = g.userData.lite?.full; return n > 0 && n < I.length ? I.subarray(0, n) : I; }; // the triangles without the simpler forms behind them: for who makes something new out of a shape that is already drawn
export const keep = g => { const n = g.userData.lite?.full, r = g.drawRange; if (n > 0 && g.index?.count > n /* one without a list of corners has no simpler form */ && r.start < n && r.start + r.count > n) r.count = n - r.start; }; // whoever owns the shape says again "draw all of it": that is the whole form, not the simpler ones behind it as well. Not while they are still being made: simplify() would think that somebody changed the shape
// The simpler forms belong to one list of triangles. An owner may lay another list in his shape (somebody who sits down, a grotto from afar), and a copy of a shape shares the notes of the first: then
// they point behind the end of the list that is there now, and the graphics card draws nothing at all. So before each drawing: are they about this list? Else those of this list, or none
const about = new WeakMap(), swaps = new WeakMap(), OFTEN = 3;
export function ours(g) {
  const l = g.userData.lite, I = g.index; if (!I || l && (!l.all || I.count === l.all)) return; let now = about.get(I), k = 0; if (!now) { if (!l) return; swaps.set(g, k = (swaps.get(g) || 0) + 1); if (k > OFTEN) now = { full: I.count, all: I.count, forms: [] }; } // changed again and again: then it stays as it is
  g.userData = { ...g.userData, lite: now }; const r = g.drawRange; if (!g.userData.sections && r.start === 0 && (r.count === l?.full || r.count === Infinity)) r.count = now ? now.full : Infinity;
}
export const fit = g => !g.userData.lite && !g.isInstancedBufferGeometry && !g.groups.length && !Object.keys(g.morphAttributes).length && (g.userData.sections || g.drawRange.start === 0 && g.drawRange.count === Infinity) && g.attributes.position?.array?.length > 0
  && (!g.index || g.index.array.length > 0) && (g.index?.count || g.attributes.position.count) / 3 >= WORTH;

export const FINE = [.012, .03, .06, .09, .14, .2, .3, .45, .7, 1.1, 1.6, 4]; // metres, for the forms that thin.js makes
export function* simplify(g, cells = CELLS, step = 1500, painted = false, scale = 1, given = null) { // given: the simpler forms, made elsewhere (thin.js)
  const P = g.attributes.position, n = P.count, old = g.index, full = old ? old.count : n - n % 3, parts = g.userData.sections, changed = () => g.index !== old || !parts && g.drawRange.count !== Infinity;
  g.userData.lite = { full, all: full, forms: [] }; // it has its turn: nobody begins a second time
  const lists = given || (yield* coarser(g, cells, painted, step, parts)), forms = lists.map(q => ({ cell: q.cell, start: 0, count: q.list.length, ends: q.ends, squares: q.squares }));
  const cut = wide(g, scale); if (!forms.length && !cut || changed()) return; // nothing gained, or somebody changed it meanwhile
  const all = new (n > 65535 ? Uint32Array : Uint16Array)(full + lists.reduce((s, l) => s + l.list.length, 0)); for (let i = 0; i < full; i++) all[i] = old ? old.getX(i) : i; let o = full; lists.forEach((l, i) => { all.set(l.list, o); forms[i].start = o; o += l.list.length; });
  let cuts = null; if (cut) { cuts = []; let at0 = 0; for (let k = 0; k < (parts || [full]).length; k++) { const n = parts ? parts[k] : full; if (n) cuts.push(...yield* sort(all, [{ start: at0, count: n }, ...forms.map(f => { const a = parts && k ? f.ends[k - 1] : 0, count = (parts ? f.ends[k] : f.count) - a; return { start: f.start + a, count, squares: f.squares?.subarray(a / 3, (a + count) / 3) }; })], P, scale)); at0 += n; } if (changed()) return; } else if (parts) return; // something wide: only the squares in view (slices.js)
  g.setIndex(new THREE.BufferAttribute(all, 1)); if (!parts) g.setDrawRange(0, full); g.userData.lite.all = all.length; about.set(g.index, g.userData.lite); g.userData.lite.forms = forms; for (const f of forms) f.squares = null; if (cuts?.length > 1 || parts) g.userData.lite.cuts = cuts;
}
export function pick(g, size) { const l = g.userData.lite; if (!l || !l.forms.length || g.userData.sections || g.drawRange.start !== 0 || g.drawRange.count !== l.full) return null; let f = null; for (const q of l.forms) if (q.cell <= size) f = q; return f; }

// ------------------------------------------------------------ in squares
// CLOUD GARDEN: of something wide only the part you look at is drawn. A garden of 24,000 triangles is one thing for the graphics card: one leaf in the picture and all of it is worked out.
// The triangles are put in order, square after square; for every picture we say which squares are in view, and how coarse each may be. It stays one drawing with one paint.
//   sort(all, lists, P)      (in small pieces) lists: [{ start, count }] in `all`, the whole form first, then the simpler ones (lighter.js) -> squares [{ box, from: [], count: [] }]
//   createSlicer(renderer)   .view(camera) .draw(object, geometry, unit, whole, () => the ordinary drawing)     unit: how many metres one dot is, for each metre away; 0: always the whole form
export const WIDE = 9, HEAVY = 1200, ROWS = 10, PAD = .8, GAP = 240, NEAR = 6, COVERED = 900, MOST = 4096; // metres across and triangles from which it is worth it; squares each way at most; metres round a square, for what sways; corners that may be drawn for nothing if that saves a stroke; metres in which nothing gets a simpler form; triangles in view from which it is worth asking which squares are hidden; pieces in one drawing at most
export const wide = (g, scale = 1) => { const n = (g.index?.count || g.attributes.position.count) / 3; if (n < HEAVY) return false; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * 2 * scale > WIDE; }; // scale: metres in one unit of the model

// in which square each triangle lies: there and back again, so neighbours lie next to each other
// Something heavy that you stand in the middle of (the bar, the garden) gets smaller ones: a wall hides a small square sooner than a large one
export const DENSE = { from: 6000, each: 10, rows: 16, side: 1.6 }; // triangles, so many on a square metre (open land has fewer, and needs wide squares to become simple), squares each way, metres of a square at least
export const grid = (count, b, scale = 1) => { const x = (b.max.x - b.min.x) * scale, z = (b.max.z - b.min.z) * scale, n = count / 3, fine = n >= DENSE.from && n >= DENSE.each * x * z, rows = fine ? DENSE.rows : ROWS; return { rows, side: Math.max(fine ? DENSE.side : 3, x / rows, z / rows) / scale }; };
export function squares(all, start, count, P, scale = 1, box = null, size = null) { // size: that of the whole form, for the simpler ones of the same thing
  const b = box || new THREE.Box3(), v = new THREE.Vector3(); if (!box) for (let i = start; i < start + count; i++) b.expandByPoint(v.fromBufferAttribute(P, all[i]));
  const { rows: R, side: S } = size || grid(count, b, scale), x0 = b.min.x, z0 = b.min.z, out = new Uint16Array(count / 3); for (let i = 0; i < out.length; i++) { const p = all[start + i * 3], q = all[start + i * 3 + 1], r = all[start + i * 3 + 2], x = Math.min(R - 1, Math.max(0, Math.floor(((P.getX(p) + P.getX(q) + P.getX(r)) / 3 - x0) / S))), z = Math.min(R - 1, Math.max(0, Math.floor(((P.getZ(p) + P.getZ(q) + P.getZ(r)) / 3 - z0) / S))); out[i] = z * R + (z & 1 ? R - 1 - x : x); } return out;
}
// lists: { start, count, squares }: a simpler form made square by square (thin.js) says itself where each of its triangles belongs. A large one would else end up with its neighbour, and there may stand another form: a hole
export function* sort(all, lists, P, scale = 1, step = 2000) {
  const b = new THREE.Box3(), v = new THREE.Vector3(), full = lists[0]; for (let i = full.start; i < full.start + full.count; i++) { b.expandByPoint(v.fromBufferAttribute(P, all[i])); if (i % (step * 3) === 0) yield; }
  const by = new Map(), size = grid(full.count, b, scale); for (const l of lists) { l.squares ||= squares(all, l.start, l.count, P, scale, b, size); yield; }
  for (let l = 0; l < lists.length; l++) for (let i = lists[l].start, e = i + lists[l].count; i < e; i += 3) {
    const p = all[i], q = all[i + 1], r = all[i + 2], k = lists[l].squares[(i - lists[l].start) / 3];
    let c = by.get(k); if (!c) by.set(k, c = { k, box: new THREE.Box3(), l: lists.map(() => []), from: [], count: [] }); c.l[l].push(p, q, r); c.box.expandByPoint(v.fromBufferAttribute(P, p)).expandByPoint(v.fromBufferAttribute(P, q)).expandByPoint(v.fromBufferAttribute(P, r)); if (i % (step * 3) < 3) yield;
  }
  const out = [...by.values()].sort((a, c) => a.k - c.k); for (let l = 0; l < lists.length; l++) { let at = lists[l].start; for (const c of out) { (c.side ||= [])[l] = sided(c.l[l], P); c.from[l] = at; c.count[l] = c.l[l].length; all.set(c.l[l], at); at += c.l[l].length; yield; } yield; } for (const c of out) c.l = null; return out;
}

// In a room with solid walls you see the rest of the world only through its door and windows. room: { box: [x0, y0, z0, x1, y1, z1], holes: [the same, flat in the wall, or in the roof] }, in metres of the world.
// Or a list of rooms: the one the lens is in counts, and a hole that is in the list of two rooms (the same array) leads from one into the other: there you look on through the holes of that one.
//   look(room, eye) -> is the lens in that room      sees(box) may one point of a box outside it be seen through one of the holes
const DEEP = 3; // so many holes in a row; after that everything behind the last one counts as seen
export function createHoles() {
  const R = new THREE.Box3(), mid = new THREE.Vector3(), q = [0, 1, 2, 3].map(() => new THREE.Vector3()), near = (p, b) => { const n = p.normal; return n.x * (n.x > 0 ? b.max.x : b.min.x) + n.y * (n.y > 0 ? b.max.y : b.min.y) + n.z * (n.z > 0 ? b.max.z : b.min.z) + p.constant >= 0; }, inside = (b, e) => e.x >= b[0] && e.x <= b[3] && e.y >= b[1] && e.y <= b[4] && e.z >= b[2] && e.z <= b[5];
  const boxes = new WeakMap(), boxOf_ = (b, more) => { let o = boxes.get(b); if (!o) { boxes.set(b, o = new THREE.Box3()); o.min.set(b[0], b[1], b[2]); o.max.set(b[3], b[4], b[5]); o.expandByScalar(more); } return o; }; // the numbers of a room never change
  const ways = [], cone = (c, h, b, eye) => { // the sight through one hole; c: four planes
    const H = boxOf_(h, .3), flat = h[0] === h[3], over = h[1] === h[4], p = (i, a, y) => (over ? q[i].set(a, h[1], y) : flat ? q[i].set(h[0], y, a) : q[i].set(a, y, h[2])), a0 = flat ? H.min.z : H.min.x, a1 = flat ? H.max.z : H.max.x, b0 = over ? H.min.z : H.min.y, b1 = over ? H.max.z : H.max.y;
    if (H.distanceToPoint(eye) < .6) { const m = over ? 'y' : flat ? 'x' : 'z', k = over ? 1 : flat ? 0 : 2, v = h[k], u = v > (b[k] + b[k + 3]) / 2 ? 1 : -1; for (const w of c) { w.normal.set(0, 0, 0)[m] = u; w.constant = -v * u + .3; } return; } // you stand in it: all that lies beyond this wall
    p(0, a0, b0); p(1, a1, b0); p(2, a1, b1); p(3, a0, b1); H.getCenter(mid); for (let i = 0; i < 4; i++) { c[i].setFromCoplanarPoints(eye, q[i], q[(i + 1) % 4]); if (c[i].distanceToPoint(mid) < 0) c[i].negate(); }
  }; let n = 0, on = false;
  const through = (way, k, b) => { for (let i = 0; i < k; i++) for (const p of way.cones[i]) if (!near(p, b)) return false; return true; };
  function walk(room, rooms, eye, from, deep) { // from: the way so far
    for (const h of room.holes) {
      if (from) { let used = false; for (let i = 0; i < deep; i++) used ||= from.holes[i] === h; if (used || !through(from, deep, boxOf_(h, .3))) continue; }
      const way = ways[n++] ||= { cones: Array.from({ length: DEEP }, () => [0, 1, 2, 3].map(() => new THREE.Plane())), holes: [], deep: 0, box: null }; for (let i = 0; i < deep; i++) { way.holes[i] = from.holes[i]; for (let j = 0; j < 4; j++) way.cones[i][j].copy(from.cones[i][j]); }
      way.holes[deep] = h; way.deep = deep + 1; cone(way.cones[deep], h, room.box, eye); const next = deep + 1 < DEEP && rooms?.find(r => r !== room && r.holes.includes(h)); way.box = next ? boxOf_(next.box, .5) : null; if (next) walk(next, rooms, eye, way, deep + 1);
    }
  }
  return {
    look(room, eye) {
      on = false; const rooms = Array.isArray(room) ? room : null; if (rooms) room = rooms.find(r => inside(r.box, eye)); if (!room || !inside(room.box, eye)) return false;
      n = 0; walk(room, rooms, eye, null, 0); R.copy(boxOf_(room.box, .5)); return on = true;
    },
    get on() { return on; }, get ways() { return n; },
    sees(b) { if (!on || R.intersectsBox(b)) return true; for (let i = 0; i < n; i++) { const w = ways[i]; if ((!w.box || w.box.intersectsBox(b)) && through(w, w.deep, b)) return true; } return false; },
  };
}

export function createSlicer(renderer) {
  const gl = renderer.getContext(), old = gl.drawElements, own = Object.prototype.hasOwnProperty.call(gl, 'drawElements'), many = gl.getExtension?.('WEBGL_multi_draw'), starts = new Int32Array(MOST), counts = new Int32Array(MOST), starts2 = new Int32Array(MOST), counts2 = new Int32Array(MOST), VP = new THREE.Matrix4(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), F = new THREE.Frustum(), eye = new THREE.Vector3(), e = new THREE.Vector3(), B = new THREE.Box3(); let n = 0, on = false, n2 = 0, mem = null, paint = null, depth = false;
  if (!old) return null; const C = gl.createQuery ? createCovered(gl) : null;
  gl.drawElements = function (mode, count, type, offset) { // three.js has put everything ready and asks for the whole list: it gets the pieces
    if (!on) return old.call(gl, mode, count, type, offset); const w = type === gl.UNSIGNED_INT ? 4 : 2;
    const lot = (S, N, n) => { if (many && n > 1) { for (let i = 0; i < n; i++) S[i] *= w; many.multiDrawElementsWEBGL(mode, N, 0, type, S, 0, n); } else for (let i = 0; i < n; i++) old.call(gl, mode, N[i], type, S[i] * w); };
    if (n) lot(starts, counts, n); if (n2) { const blind = mem.blind; if (blind) shut(gl); C.ask(mem); try { lot(starts2, counts2, n2); } finally { C.asked(); if (blind) shut(gl, paint); } } // last: what stands before it is there already
  };
  const holes = createHoles(), lines = createWalls(), W = new THREE.Box3(), inside = b => { for (let i = 0; i < 4; i++) { const p = F.planes[i], a = p.normal; if (a.x * (a.x > 0 ? b.min.x : b.max.x) + a.y * (a.y > 0 ? b.min.y : b.max.y) + a.z * (a.z > 0 ? b.min.z : b.max.z) + p.constant < 0) return false; } return true; }; // wholly in the picture
  const CURVE = .62, curved = new WeakMap(), bent = (c, o, l) => { // does this square hold a round hole: a circle of few corners is an angular one, and you see that sooner than a bottle that is a little too simple
    let k = curved.get(c); if (!k || k.l !== l) { W.copy(c.box).applyMatrix4(o.matrixWorld); curved.set(c, k = { l, yes: l.some(h => W.min.x <= h[3] + .3 && W.max.x >= h[0] - .3 && W.min.y <= h[4] && W.max.y >= h[1] && W.min.z <= h[5] + .3 && W.max.z >= h[2] - .3) }); } return k.yes;
  }, SWAY = .5, LEAN = .15, FIRM = /^(room|glass$|hang$|house:|dishes$)/, known = new WeakMap(), behind = (c, o, more = 0) => { // a square wholly behind the walls (walls.js). Leaves sway, a wall does not. Standing still it is looked up
    if (!lines.on) return false; let k = known.get(c); if (!k) known.set(c, k = { n: -1, no: false }); if (k.n !== lines.turn) { k.n = lines.turn; k.no = lines.hides(W.copy(c.box).applyMatrix4(o.matrixWorld), more || (FIRM.test(o.name) ? 0 : SWAY)); } return k.no; };
  return {
    room: null, // the room you are in, if its walls hide the rest (createHoles)
    walled(at, r, h = r) { if (!holes.on) return false; W.min.copy(at).subScalar(r); W.max.copy(at).addScalar(r); W.min.y = at.y - h; W.max.y = at.y + h; return !holes.sees(W) || lines.hides(W); }, // a ball in the world, wholly behind those walls
    under(o, g) { const l = g.userData.lite?.cuts; if (!l || !lines.on) return false; let low = 1e9; for (const c of l) low = Math.min(low, W.copy(c.box).applyMatrix4(o.matrixWorld).min.y); if (low > eye.y - 20) return false; for (const c of l) if (!behind(c, o, 4)) return false; return true; }, // the turtle that carries the land you are on: all of its squares behind walls and floor, with room to spare, for it breathes. Not one that flies by the window: that turns its head, and then we do not know where it is
    cover: C, // squares behind a wall (covered.js)
    look(c) { eye.setFromMatrixPosition(c.matrixWorld); const r = c.isPerspectiveCamera ? this.room : null, on = holes.look(r, eye); lines.look(Array.isArray(r) ? r : null, eye); return on; }, // the holes and the lines as this lens stands, before the picture
    boxed(b) { W.min.set(b[0], b[1], b[2]); W.max.set(b[3], b[4], b[5]); return holes.on && (!holes.sees(W) || lines.hides(W)); }, // six numbers
    view(c) { VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); eye.setFromMatrixPosition(c.matrixWorld); depth = !!c.isPerspectiveCamera; const r = depth ? this.room : null; holes.look(r, eye); lines.look(Array.isArray(r) ? r : null, eye); },
    // pure but for the lists it fills: how many corners it will be
    pick(o, g, unit, whole = 0, m = null) { // m: what we know of its hidden squares
      const l = g.userData.lite, cut = l.cuts, scale = o.matrixWorld.getMaxScaleOnAxis() || 1; F.setFromProjectionMatrix(M.multiplyMatrices(VP, o.matrixWorld)); e.copy(eye).applyMatrix4(I.copy(o.matrixWorld).invert()); n = n2 = 0; let end = -1, end2 = -1, sum = 0; const front = many && depth && o.material?.side === THREE.FrontSide && o.matrixWorld.determinant() > 0, put = (from, count) => { sum += count; if (from >= end && from - end <= (many ? 30 : GAP) && end >= 0) { counts[n - 1] += from - end + count; sum += from - end; } else { starts[n] = from; counts[n++] = count; } end = from + count; };
      const from0 = g.drawRange.start, to0 = from0 + g.drawRange.count; if (m) { m.inView.length = 0; let k = 0; cut.forEach((c, i) => { if (c.from[0] < from0 || c.from[0] >= to0) return; B.copy(c.box).expandByScalar(PAD / scale); if (!F.intersectsBox(B) || behind(c, o)) return; m.dist[i] = B.distanceToPoint(e) * scale; if (m.dist[i] > 1) { m.part(i, !inside(B)); m.inView.push(i); k += c.count[0]; } }); C.plan(m, k > COVERED * 3); }
      const round = this.room?.round; for (let j = 0; j < cut.length; j++) { const c = cut[j];
        if (c.from[0] < from0 || c.from[0] >= to0) continue; // a piece its owner does not draw now
        B.copy(c.box).expandByScalar(PAD / scale); if (!F.intersectsBox(B) || holes.on && !holes.sees(W.copy(B).applyMatrix4(o.matrixWorld)) || behind(c, o)) continue; let f = 0; if (whole) { for (let i = 0; i < l.forms.length; i++) if (l.forms[i].cell <= whole) f = i + 1; } else if (unit) { const d = B.distanceToPoint(e) * scale; if (d > NEAR) { const u = d * unit * (round && FIRM.test(o.name) && bent(c, o, round) ? CURVE : 1); for (let i = 0; i < l.forms.length; i++) if (l.forms[i].cell * scale <= u) f = i + 1; } }
        if (m?.blind && m.turn(j)) f = l.forms.length; const from = c.from[f], count = c.count[f]; if (!count) continue; if (m) { if (m.turn(j)) { sum += count; if (from === end2) counts2[n2 - 1] += count; else { starts2[n2] = from; counts2[n2++] = count; } end2 = from + count; continue; } if (m.hidden(j, B.distanceToPoint(e) * scale)) continue; } const q = front && c.side?.[f]; if (!q) { put(from, count); continue; } const far = Math.hypot(Math.max(e.x - c.box.min.x, c.box.max.x - e.x), Math.max(e.y - c.box.min.y, c.box.max.y - e.y), Math.max(e.z - c.box.min.z, c.box.max.z - e.z)), slack = FIRM.test(o.name) ? 0 : LEAN; // the sides that look away from you are left out (sides.js)
        runs(q, e, far, slack, (a, b) => put(from + a, b - a));
      }
      return sum;
    },
    draw(o, g, unit, whole, plain, ask = false) { mem = ask && C ? C.of(o, g.userData.lite.cuts) : null; paint = o.material; const sum = this.pick(o, g, unit, whole, mem); if (!sum) return; const r = renderer.info?.render, all = Math.min(g.drawRange.count, g.index.count - g.drawRange.start); on = true; try { plain(); } finally { on = false; } if (r) { r.triangles -= (all - sum) / 3; if (n && n2) r.calls++; } },
    get list() { return Array.from({ length: n }, (_, i) => [starts[i], counts[i]]); },
    dispose() { C?.dispose(); if (own) gl.drawElements = old; else delete gl.drawElements; },
  };
}
