// The sides of a table that look away from you are not handed to the graphics card (web/sky/echo/sides.js): never one that you can see, and enough of them to be worth it
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { sided, away, runs, N as WAYS } from '../../web/sky/echo/sides.js';
import { simplify } from '../../web/sky/echo/lighter.js';
let seed = 5; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
// a room full of boxes, a few of them a little askew, and balls
function room(n) { const pos = [], idx = [], M = new THREE.Matrix4(), V = new THREE.Vector3(); for (let i = 0; i < n; i++) { const g = i % 6 === 5 ? new THREE.SphereGeometry(rnd(.1, .4), 8, 6) : new THREE.BoxGeometry(rnd(.1, 1.5), rnd(.1, 1), rnd(.1, 1.5)); M.makeRotationY(i % 4 === 0 ? rnd(-.15, .15) : 0).setPosition(rnd(-6, 6), rnd(0, 2.5), rnd(-6, 6)); const P = g.attributes.position, at = pos.length / 3; for (let j = 0; j < P.count; j++) { V.fromBufferAttribute(P, j).applyMatrix4(M); pos.push(V.x, V.y, V.z); } for (const k of g.index.array) idx.push(at + k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; }
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), looks = (P, l, i, e) => { A.fromBufferAttribute(P, l[i]); B.fromBufferAttribute(P, l[i + 1]); C.fromBufferAttribute(P, l[i + 2]); N.copy(B).sub(A).cross(C.sub(A)); return N.dot(A.sub(e).negate()); };
const furthest = (b, e) => Math.hypot(Math.max(e.x - b.min.x, b.max.x - e.x), Math.max(e.y - b.min.y, b.max.y - e.y), Math.max(e.z - b.min.z, b.max.z - e.z));

test('nothing that looks at you is ever left out, from two thousand places; and it saves a good part', () => {
  const g = room(240); for (const _ of simplify(g, [], 1e4)); const P = g.attributes.position, l = g.index.array, cuts = g.userData.lite.cuts; assert.ok(cuts.length > 4); assert.ok(cuts.some(c => c.side[0])); let gone = 0, back = 0, all = 0; const e = new THREE.Vector3();
  for (let t = 0; t < 2000; t++) { e.set(rnd(-9, 9), rnd(-1, 4), rnd(-9, 9)); const c = cuts[t % cuts.length], q = c.side[0], n = c.count[0]; if (!q) continue; assert.equal(q.at[WAYS + 1], n); const off = c.box.distanceToPoint(e) > 4; if (off) all += n / 3; for (let i = 0; i < n; i += 3) if (looks(P, l, c.from[0] + i, e) < 0 && off) back++;
    const drawn = new Uint8Array(n); let last = -1; runs(q, e, furthest(c.box, e), 0, (a, b) => { assert.ok(a > last && b > a); last = b; drawn.fill(1, a, b); }); for (let i = 0; i < n; i += 3) assert.ok(drawn[i] || looks(P, l, c.from[0] + i, e) <= 1e-7, 'left out but in sight');
    for (let k = 0; k < WAYS; k++) if (q.at[k + 1] > q.at[k] && away(q, k, e, furthest(c.box, e))) for (let i = q.at[k]; i < q.at[k + 1]; i += 3) { if (off) gone++; assert.ok(looks(P, l, c.from[0] + i, e) <= 1e-7, `side ${k} from ${e.toArray()}`); } }
  assert.ok(gone > all * .14, `${(gone / all * 100).toFixed(0)}% left out from four metres and further, ${(back / all * 100).toFixed(0)}% looks away`);
});
test('every triangle is still there once, in the same turn of its corners', () => {
  const key = (l, i) => { const t = [l[i], l[i + 1], l[i + 2]], m = t.indexOf(Math.min(...t)); return [t[m], t[(m + 1) % 3], t[(m + 2) % 3]].join(); }, of = l => { const o = []; for (let i = 0; i < l.length; i += 3) o.push(key(l, i)); return o.sort(); };
  const g = room(60), l = [...g.index.array], was = of(l), q = sided(l, g.attributes.position); assert.ok(q); assert.deepEqual(of(l), was); const few = [0, 1, 2]; assert.equal(sided(few, g.attributes.position), null, 'one triangle is not worth it'); assert.deepEqual(few, [0, 1, 2]);
});
