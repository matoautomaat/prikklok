// The posts of a stall stay in every simpler form in which they are still about a dot wide (web/sky/echo/posts.js)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { posts, mend, WIDE } from '../../web/sky/echo/posts.js'; import { thin, request } from '../../web/sky/echo/thin.js';

const stall = () => { const P = [], N = [], I = []; let foot = 0; const put = (w, h, d, x, y, z, s = 1) => { const g = new THREE.BoxGeometry(w, h, d, s, s, s), o = P.length / 3; g.translate(x, y, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); I.push(...[...g.index.array].map(i => i + o)); };
  for (const x of [-1.31, 1.33]) for (const z of [-.7, .72]) put(.12, 2.2, .12, x, 1.1, z); foot = P.length / 3; put(3, .2, 1.8, 0, 2.4, 0, 9); put(2.6, .7, .1, 0, .4, .6, 6); put(.03, .04, .03, 0, 1.2, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return { g, foot }; };
const skin = (g, l, foot) => { const a = new THREE.Vector3(), b = a.clone(), c = a.clone(), P = g.attributes.position, t = new THREE.Triangle(a, b, c); let s = 0; for (let i = 0; i < l.length; i += 3) if (l[i] < foot) { a.fromBufferAttribute(P, l[i]); b.fromBufferAttribute(P, l[i + 1]); c.fromBufferAttribute(P, l[i + 2]); s += t.getArea(); } return s; };

test('the posts keep at least half of their skin while they are a dot wide, and the rest gets simpler', () => {
  const { g, foot } = stall(), all = skin(g, [...g.index.array], foot), cells = [.1, .2, .3, .34]; const q = request(g, cells, {}), run = thin(q.pos, q.idx, q.extra, q.cells); let r = run.next(); while (!r.done) r = run.next(); const l = r.value.map(f => ({ cell: f.cell, list: f.idx }));
  assert.ok(l.length); for (const f of l) { assert.ok(.12 > WIDE * f.cell); assert.ok(skin(g, f.list, foot) >= all * .5 - 1e-6, `${f.cell}: ${skin(g, f.list, foot)} of ${all}`); } assert.ok(l.at(-1).list.length < g.index.count * .5, 'still simpler');
});
test('what is far thinner than a dot may go, a large part is not kept whole, and a part that is still there is left alone', () => {
  const { g, foot } = stall(), pos = Float32Array.from(g.attributes.position.array), idx = Uint32Array.from(g.index.array), kept = posts(pos, idx), none = new Uint32Array(0); assert.equal(kept(.1, idx), null, 'nothing is gone'); assert.equal(kept(2, none), null, 'too coarse for all of it');
  const k = kept(.2, none); for (let i = 0; i < foot; i++) assert.ok(k(i)); assert.ok(!k(foot), 'the roof has its own form'); assert.ok(!k(pos.length / 3 - 1), 'a nail is not a post'); const l = mend(idx, none, k); assert.equal(l.length, 4 * 12 * 3); assert.equal(mend(idx, idx, k).length, idx.length, 'nothing twice');
});
