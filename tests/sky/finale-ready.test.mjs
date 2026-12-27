// A long film may not stand still at its start: what it needs is made before, or quickly.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { plan, skin, blood, redSheet, pools } from '../../web/sky/combat/finale_57_gore.js'; import { readPack } from '../../web/sky/echo/beasts.js'; import { shapeOf } from '../../web/sky/echo/beasts/_skin.js';
test('the giant of film 57 is divided once for every shape, and the size comes with each film', () => {
  const o = readPack(new Uint8Array(gunzipSync(readFileSync(new URL('../../web/sky/assets/beasts/nian.pack', import.meta.url))))).at(-1), names = o.bones.map(b => Array.isArray(b) ? b[0] : b.name), par = o.bones.map(b => { const p = Array.isArray(b) ? b[1] : b.parent; return typeof p === 'number' ? p : names.indexOf(p); });
  o.rig = { names, par, by: Object.fromEntries(names.map((q, i) => [q, i])) }; o.geometry = shapeOf({ ...o.geo, h: o.h, r: o.r }); o.ranges = o.geometry.userData.ranges; const body = big => ({ form: o, mesh: { matrixWorld: { getMaxScaleOnAxis: () => big } } }), a = plan(body(2), 1), b = plan(body(3), .5);
  assert.equal(a.list, b.list); assert.equal(a.s, 2); assert.equal(b.s, 6); assert.equal(a.out.length, o.ranges[0][1]); assert.ok(new Set(a.list.map(q => q[1])).size >= 8);
});
test('the paint made during the fight is the paint of the film, with the numbers of the film', () => {
  const p = skin(1, null), q = skin(2, 'picture', p.mesh.material); assert.equal(q.mesh.material, p.mesh.material); assert.equal(q.U.k.value, 2); assert.equal(q.U.map.value, 'picture'); assert.equal(q.mesh.material.uniforms.at.value, q.at);
  const b = blood(true, 0, 1), c = blood(true, 5, 2, b.mesh.material); c.step(3); assert.equal(c.mesh.material.uniforms.t.value, 3); assert.equal(c.mesh.material.uniforms.floor.value, 5); assert.equal(c.mesh.material.uniforms.G.value, 34);
  const r = redSheet(0, new T.Vector3(), 1), s = redSheet(4, new T.Vector3(1, 2, 3), 2, undefined, r.mesh.material); s.set(.5, 1, 0); assert.equal(s.mesh.material, r.mesh.material); assert.equal(s.mesh.material.uniforms.mid.value.y, 4); assert.equal(s.mesh.material.uniforms.k.value, .5);
  const l = pools(1), m = pools(2, [l.pool.material, l.lens.material]); m.set(3, 1); m.spat(.4, 1, 2); assert.equal(m.pool.material.uniforms.r.value, 3); assert.equal(m.lens.material, l.lens.material); assert.equal(m.lens.material.uniforms.k.value, .4);
});
