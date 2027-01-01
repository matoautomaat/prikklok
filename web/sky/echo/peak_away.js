// WOLKENTUIN, the dark mountain seen from far down the long road (echo/peak_road.js): you only ever see its east side. What faces away from every place on that road
// (half of its 50,000 triangles) is left out, so nothing is missing from the picture. What is left gets simpler forms, as all land does (thin.js): in the fight with Ashyoke this wall
// stood 200 metres away in the picture with 44,000 triangles, a third of all that a phone may draw. It is made only when you walk that way, in small pieces, a moment of work a picture.
//   const A = createAway({ face, list, bake, paint, group, guest })      list: what the face is made of; bake(it) -> { geo, cuts }; thinner(): who makes simpler forms, or nothing; guest(field): this one is drawn from now on      A.update(x, dt)      A.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { Field, chop } from '../herd.js';

export const AWAY = { make: 236, on: 300, off: 294, from: [250, -8, -85, 720, 45, 90], cells: [.15, .4, 1, 2] }; // where you are, metres east; from: the box in which the lens can be then; cells: metres a simpler form may differ (herd.js picks by how far it is: about two and a half dots of the screen)
// of a list of triangles those that may show their front to somebody in the box b
export function* facing(P, I, b, step = 1500) {
  const out = [], v = i => [P.getX(i), P.getY(i), P.getZ(i)];
  for (let i = 0; i < I.count; i += 3) {
    const k = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], [p, q, r] = k.map(v), a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    let most = 0; for (let j = 0; j < 3; j++) most += n[j] * (b[n[j] > 0 ? j + 3 : j] - p[j]); if (most > 0) out.push(...k); if (i % (step * 3) === 0) yield; // the corner of the box that lies furthest before it
  }
  return out;
}
// only the corners that a list still uses
export function packed(g, list) {
  const to = new Int32Array(g.attributes.position.count).fill(-1), from = [], idx = new Uint32Array(list.length); for (let i = 0; i < list.length; i++) { const v = list[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } idx[i] = to[v]; }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], m = a.itemSize, A = new a.array.constructor(from.length * m); from.forEach((v, i) => { for (let c = 0; c < m; c++) A[i * m + c] = a.array[v * m + c]; }); o.setAttribute(k, new THREE.BufferAttribute(A, m, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(idx, 1)); return o;
}
export function createAway({ face, list, bake, paint, group, guest, thinner = () => null }) {
  let field = null, job = null, on = false, gone = false, late = null, rest = 9;
  function* make() {
    const out = [], T = thinner(); for (const q of list) { const { geo } = bake(q); yield; const l = yield* facing(geo.attributes.position, geo.index, AWAY.from); if (!l.length) continue; const g = packed(geo, l); yield; out.push({ geo: g, cuts: chop(g.attributes.position.array, g.index.array, 18, .1), on: true, ...T?.ground && { raw: T.request(g, AWAY.cells) } }); yield; }
    field = new Field(paint, out); field.name = 'face away'; group.add(field); if (field.held) T.ground(field);
  }
  return {
    get on() { return on; }, get field() { return field; },
    update(x, dt = .016) {
      let ms = 1.2 * Math.min(5, Math.max(1, dt * 60)); // a slow phone has fewer pictures a second: then a little more in each
      if (gone) return; if (late === null) { late = x > AWAY.on; if (late) face.removeFromParent(); } if (late) { ms = 5; if (field && (rest -= dt) < 0) { late = false; group.add(face); } } /* you begin down here (a saved place): quickly then, and the mountain comes a few seconds later, when the rest has got its lighter forms */ if (!field && (job || x > AWAY.make)) { job ||= make(); const end = performance.now() + ms; do { if (job.next().done) { job = null; break; } } while (performance.now() < end); }
      const want = !!field && !late && x > (on ? AWAY.off : AWAY.on); if (want === on) return; on = want; (on ? face : field).visible = false; guest(on ? field : face);
    },
    dispose() { gone = true; if (field) { field.removeFromParent(); field.dispose(); } },
  };
}
