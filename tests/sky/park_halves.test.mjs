// The park draws half a block and half a pole, turned to you (echo/park/halves.js). Can you ever see a side that is not there? node --test tests/sky/park_halves.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { halves, SAFE, BOTH } from '../../web/sky/echo/park/halves.js'; import { lean } from '../../web/sky/echo/park/craft.js';
const turned = (n, rows) => { const g = new T.LatheGeometry(rows.map(p => new T.Vector2(...p)), n); return lean(g); }, BELL = [[0, 0], [.96, 0], [1, .035], [.97, .09], [.78, .14], [.62, .24], [.46, .39], [.31, .57], [.19, .76], [.09, .97], [0, 1]], TURRET = [[0, 0], [1, 0], [.98, .12], [.93, .16], [.88, .8], [.9, .85], [.97, .9], [.97, 1], [0, 1]]; // as in craft.js
const FORMS = { bell: [turned(16, BELL), 16, true], 'far bell': [turned(10, BELL), 10, true], turret: [turned(16, TURRET), 16, true], 'far turret': [turned(10, TURRET), 10, true], box: [new T.BoxGeometry(), 0], post: [new T.CylinderGeometry(1, 1, 1, 9), 9], 'far post': [new T.CylinderGeometry(1, 1, 1, 5), 5], pole: [new T.CylinderGeometry(1, 1, 1, 6, 1, true), 6], 'pole of a phone': [new T.CylinderGeometry(1, 1, 1, 5, 1, true), 5], 'far pole': [new T.CylinderGeometry(1.04, 1.04, 1, 4, 1, true), 4] };
let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
// the triangles of a form that stands somewhere, as they lie in the world
const tris = (g, M, l = []) => { const p = g.attributes.position, i = g.index.array; for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(p, i[k + j]).applyMatrix4(M)), m = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); l.push({ a, b, c, m, d: m.dot(a), mid: a.clone().add(b).add(c).divideScalar(3) }); } return l; };
const covers = (q, v) => Math.abs(q.m.dot(v) - q.d) < .004 && [[q.a, q.b], [q.b, q.c], [q.c, q.a]].every(([a, b]) => b.clone().sub(a).cross(v.clone().sub(a)).dot(q.m) > -.004 * b.distanceTo(a)), has = (l, q) => l.some(r => r.m.dot(q.m) > .9995 && covers(r, q.mid));
for (const [name, [g, n, lathe]] of Object.entries(FORMS)) test(name + ': from everywhere, and until the next look, every side you can see is there, once, and looks outward', () => {
  const H = halves(g, n, lathe); assert.ok(H.count <= g.index.count / 3 * .62, `${H.count} of ${g.index.count / 3}`); let two = 0; const N = lathe ? 300 : 1500;
  for (let i = 0; i < N; i++) {
    const thin = lathe ? rnd(.5, 5) : rnd(.03, .4), M = new T.Matrix4().compose(new T.Vector3(rnd(-60, 60), rnd(0, 20), rnd(-60, 60)), new T.Quaternion().setFromEuler(new T.Euler(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3))), n ? new T.Vector3(thin, rnd(.1, 9), thin) : new T.Vector3(rnd(.05, 12), rnd(.05, 12), rnd(.05, 12)));
    const eye = new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 90)).add(new T.Vector3().setFromMatrixPosition(M)), t = H.turn(M, eye), to = new Float32Array(32), end = H.write(M, t, to, 0), there = []; assert.equal(end, t & BOTH ? 32 : 16); if (end > 16) two++;
    for (let k = 0; k < end; k += 16) { const Q = new T.Matrix4().fromArray(to, k); assert.ok(Q.determinant() > 0, 'no mirror'); tris(H.g, Q, there); }
    const next = eye.clone().add(new T.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(SAFE * .98)), whole = tris(g, M);
    for (const q of whole) if ([eye, next].some(e => q.m.dot(e) - q.d > 1e-3)) assert.ok(has(there, q), `${name}: a side is gone`);
    // the picture goes along: every corner that is there has the place on the sheet that the whole form has there
    if (lathe && i < 200) for (let k = 0, turn = t; k < end; k += 16, turn = H.other(turn & 63)) { const Q = new T.Matrix4().fromArray(to, k).premultiply(M.clone().invert()), p = H.g.attributes.position, uv = H.g.attributes.uv, v = new T.Vector3(); for (const j of H.g.index.array) { v.fromBufferAttribute(p, j).applyMatrix4(Q); if (Math.hypot(v.x, v.z) < .01) continue; const u = uv.getX(j) + H.slide(turn), at = Math.atan2(v.x, v.z) / 2 / Math.PI; assert.ok(Math.abs((((u - at) % 1) + 1.5) % 1 - .5) < 1e-4, `${name}: ${u} ${at}`); } }
    for (const r of there) assert.ok(has(whole, r), 'a side that the whole form does not have');
  }
  console.log(name, H.count, 'of', g.index.count / 3, 'triangles;', Math.round(two / N * 100) + ' % whole');
});
