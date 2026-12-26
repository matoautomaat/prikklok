// CLOUD GARDEN: of something wide only the part you look at is drawn. A garden of 24,000 triangles is one thing for the graphics card: one leaf in the picture and all of it is worked out.
// The triangles are put in order, square after square; for every picture we say which squares are in view, and how coarse each may be. It stays one drawing with one paint.
//   sort(all, lists, P)      (in small pieces) lists: [{ start, count }] in `all`, the whole form first, then the simpler ones (lighter.js) -> squares [{ box, from: [], count: [] }]
//   createSlicer(renderer)   .view(camera) .draw(object, geometry, unit, whole, () => the ordinary drawing)     unit: how many metres one dot is, for each metre away; 0: always the whole form
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const WIDE = 9, HEAVY = 2400, ROWS = 8, PAD = .8, GAP = 240, NEAR = 6; // metres across and triangles from which it is worth it; squares each way at most; metres round a square, for what sways; corners that may be drawn for nothing if that saves a stroke; metres in which nothing gets a simpler form
export const wide = (g, scale = 1) => { const n = (g.index?.count || g.attributes.position.count) / 3; if (n < HEAVY) return false; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * 2 * scale > WIDE; }; // scale: metres in one unit of the model

export function* sort(all, lists, P, scale = 1, step = 2000) {
  const b = new THREE.Box3(), v = new THREE.Vector3(), full = lists[0]; for (let i = full.start; i < full.start + full.count; i++) { b.expandByPoint(v.fromBufferAttribute(P, all[i])); if (i % (step * 3) === 0) yield; }
  const S = Math.max(3 / scale, (b.max.x - b.min.x) / ROWS, (b.max.z - b.min.z) / ROWS), by = new Map(), x0 = b.min.x, z0 = b.min.z;
  for (let l = 0; l < lists.length; l++) for (let i = lists[l].start, e = i + lists[l].count; i < e; i += 3) {
    const p = all[i], q = all[i + 1], r = all[i + 2], x = Math.min(ROWS - 1, Math.floor(((P.getX(p) + P.getX(q) + P.getX(r)) / 3 - x0) / S)), z = Math.min(ROWS - 1, Math.floor(((P.getZ(p) + P.getZ(q) + P.getZ(r)) / 3 - z0) / S)), k = z * ROWS + (z & 1 ? ROWS - 1 - x : x); // there and back again: neighbours lie next to each other
    let c = by.get(k); if (!c) by.set(k, c = { k, box: new THREE.Box3(), l: lists.map(() => []), from: [], count: [] }); c.l[l].push(p, q, r); c.box.expandByPoint(v.fromBufferAttribute(P, p)).expandByPoint(v.fromBufferAttribute(P, q)).expandByPoint(v.fromBufferAttribute(P, r)); if (i % (step * 3) < 3) yield;
  }
  const out = [...by.values()].sort((a, c) => a.k - c.k); for (let l = 0; l < lists.length; l++) { let at = lists[l].start; for (const c of out) { c.from[l] = at; c.count[l] = c.l[l].length; all.set(c.l[l], at); at += c.l[l].length; } yield; } for (const c of out) c.l = null; return out;
}

export function createSlicer(renderer) {
  const gl = renderer.getContext(), old = gl.drawElements, own = Object.prototype.hasOwnProperty.call(gl, 'drawElements'), many = gl.getExtension?.('WEBGL_multi_draw'), starts = new Int32Array(ROWS * ROWS), counts = new Int32Array(ROWS * ROWS), VP = new THREE.Matrix4(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), F = new THREE.Frustum(), eye = new THREE.Vector3(), e = new THREE.Vector3(), B = new THREE.Box3(); let n = 0, on = false;
  if (!old) return null;
  gl.drawElements = function (mode, count, type, offset) { // three.js has put everything ready and asks for the whole list: it gets the pieces
    if (!on) return old.call(gl, mode, count, type, offset); const w = type === gl.UNSIGNED_INT ? 4 : 2;
    if (many && n > 1) { for (let i = 0; i < n; i++) starts[i] *= w; many.multiDrawElementsWEBGL(mode, counts, 0, type, starts, 0, n); } else for (let i = 0; i < n; i++) old.call(gl, mode, counts[i], type, starts[i] * w);
  };
  return {
    view(c) { VP.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); eye.setFromMatrixPosition(c.matrixWorld); },
    // pure but for the lists it fills: how many corners it will be
    pick(o, g, unit, whole = 0) {
      const l = g.userData.lite, cut = l.cuts, scale = o.matrixWorld.getMaxScaleOnAxis() || 1; F.setFromProjectionMatrix(M.multiplyMatrices(VP, o.matrixWorld)); e.copy(eye).applyMatrix4(I.copy(o.matrixWorld).invert()); n = 0; let end = -1, sum = 0;
      const from0 = g.drawRange.start, to0 = from0 + g.drawRange.count; for (const c of cut) {
        if (c.from[0] < from0 || c.from[0] >= to0) continue; // a piece its owner does not draw now
        B.copy(c.box).expandByScalar(PAD / scale); if (!F.intersectsBox(B)) continue; let f = 0; if (whole) { for (let i = 0; i < l.forms.length; i++) if (l.forms[i].cell <= whole) f = i + 1; } else if (unit) { const d = B.distanceToPoint(e) * scale; if (d > NEAR) for (let i = 0; i < l.forms.length; i++) if (l.forms[i].cell * scale <= d * unit) f = i + 1; }
        const from = c.from[f], count = c.count[f]; if (!count) continue; sum += count; if (from >= end && from - end <= GAP && end >= 0) { counts[n - 1] += from - end + count; sum += from - end; } else { starts[n] = from; counts[n++] = count; } end = from + count;
      }
      return sum;
    },
    draw(o, g, unit, whole, plain) { const sum = this.pick(o, g, unit, whole); if (!sum) return; const r = renderer.info?.render, all = Math.min(g.drawRange.count, g.index.count - g.drawRange.start); on = true; try { plain(); } finally { on = false; } if (r) r.triangles -= (all - sum) / 3; },
    get list() { return Array.from({ length: n }, (_, i) => [starts[i], counts[i]]); },
    dispose() { if (own) gl.drawElements = old; else delete gl.drawElements; },
  };
}
