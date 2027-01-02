// The mountain from far down the long road (echo/peak_away.js): in the fight with Ashyoke it stood in the picture with 44,000 triangles. It has simpler forms now, as all land has.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { AWAY, createAway } from '../../web/sky/echo/peak_away.js';
import { Field, chop, DOT } from '../../web/sky/herd.js';
import { createThinner } from '../../web/sky/echo/thin.js';

const wall = () => { const n = 40, P = [], N = [], A = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { P.push(40 + Math.sin(i * 1.7) * Math.cos(j * 1.3) * .12, i * 2, j * 2 - 40); N.push(1, 0, 0); A.push(.5, .5, 0, 0); if (i < n && j < n) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return { geo: g, cuts: chop(g.attributes.position.array, g.index.array, 18, .1), on: true }; };
const all = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(n => new THREE.Plane(new THREE.Vector3(...n), 1e6)), drawn = (f, x, dot) => { f.cull(all, false, null, null, new THREE.Vector3(x, 2, 0), dot); let n = 0; for (let i = 0; i < f._multiDrawCount; i++) n += f._multiDrawCounts[i]; return n / 3; };
const made = async thinner => { const m = new THREE.MeshBasicMaterial(), group = new THREE.Group(), face = new Field(m, [wall()]); let guest = null; const A = createAway({ face, list: [0], bake: wall, paint: m, group, guest: f => { guest = f; }, thinner: () => thinner }); for (let i = 0; i < 1500 && !A.on; i++) A.update(450) /* he lies in the east since 2027 */; assert.ok(A.on); assert.equal(guest, A.field); for (let i = 0; i < 4000 && thinner && !A.field.list[0].forms; i++) { thinner.step([], 5); await new Promise(r => setImmediate(r)); } return A; };
const dot = DOT.low * 2 * Math.tan(25 * Math.PI / 180) / 390;

test('far down the road the mountain is drawn in a simpler form, nearer it gets finer, and close by it is whole', async () => {
  const T = createThinner({ spawn: () => null }), A = await made(T), f = A.field, whole = f.full / 3; assert.ok(f.list[0].forms.length > 1); assert.ok(drawn(f, 400, dot) < whole / 3, drawn(f, 400, dot) + ' of ' + whole);
  assert.ok(drawn(f, 400, dot) <= drawn(f, 165, dot)); assert.equal(drawn(f, 41, dot), whole); assert.equal(drawn(f, 400, 0), whole, 'on a strong machine nothing changes'); for (const q of f.list[0].forms) assert.ok(AWAY.cells.some(c => q.cell <= c)); A.dispose(); T.dispose();
});
test('without somebody who makes simpler forms it is there whole, as before', async () => { const A = await made(null); assert.equal(drawn(A.field, 400, dot), A.field.full / 3); A.dispose(); });
