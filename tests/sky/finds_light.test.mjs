// What lies about to be found costs few drawings: nothing for what is behind you, a closed chest further off is two, and nobody ever misses a thing that is in the picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createLights, plainer, within } from '../../web/sky/echo/lights.js';

const map = new T.Texture(), cloth = new T.Texture(), U = { fogNear: { value: 40 }, fogFar: { value: 600 }, time: { value: 0 } };
const part = (name, x, y, z, at, m = map) => { const g = new T.BoxGeometry(x, y, z).translate(...at), k = new T.MeshLambertMaterial({ map: m }); k.name = name; return { geometry: g, material: k }; };
const MODEL = { chest: [part('metal', .6, .08, .4, [0, .24, 0]), part('metal', 1, .44, .7, [0, .23, 0]), part('roof', .1, .1, .02, [0, .36, .37]), part('cloth', .8, .2, .5, [0, .28, 0], cloth), part('wood', .98, .4, .68, [0, .22, 0])], chest_lid: [part('metal', 1, .3, .7, [0, .13, .33]), part('wood', .9, .2, .6, [0, .1, .33])], f_crystal: [part('roof', .3, .4, .3, [0, 0, 0])] };
function setup(finds, tier = 'low') {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 844 / 390, .1, 900), w = { scene, camera, tier, look: { U, toon: () => new T.MeshLambertMaterial() }, pieces: { has: n => !!MODEL[n], parts: n => MODEL[n] || [] }, renderer: { getDrawingBufferSize: v => v.set(844, 390) } };
  const L = createLights({ w, C: { finds, areas: [], stones: [], solids: [] } }), look = yaw => { camera.position.set(0, 3, 0); camera.rotation.set(0, yaw, 0, 'YXZ'); camera.updateMatrixWorld(true); }, tick = (n = 60) => { for (let i = 0; i < n; i++) L.update(1 / 30, i / 30, { x: 0, y: 0, z: 0 }); };
  const drawn = () => { const l = []; scene.traverse(o => { if (o.isInstancedMesh && o.visible && o.count) l.push(o); }); return l; }; look(0); return { L, w, look, tick, drawn };
}
const chest = (id, x, z) => ({ id, kind: 'chest', area: 'a', x, y: 0, z, yaw: 0 }), crystal = (id, x, z) => ({ id, kind: 'crystal', area: 'a', x, y: 0, z });

test('a closed chest is five drawings close by and two further off; what lies in it only shows when it opens', () => {
  assert.deepEqual(MODEL.chest.map(within), [true, false, false, true, false]);
  const near = setup([chest('c', 0, -6)]); near.tick(); assert.equal(near.drawn().length, 5); near.L.take(near.L.things[0]); near.tick(5); assert.equal(near.drawn().length, 7); near.tick(); assert.equal(near.drawn().length, 7, 'an open chest stays full');
  const far = setup([chest('c', 0, -25)]); far.tick(); assert.equal(far.drawn().length, 2); far.w.tier = 'high'; far.tick(1); assert.equal(far.drawn().length, 5);
});
test('the plain chest has the same shape and stands where the other stood', () => {
  const at = [0, .44, -.33], box = l => { const b = new T.Box3(); for (const p of l) { p.geometry.computeBoundingBox(); b.union(p.geometry.boundingBox); } return b; }, lid = MODEL.chest_lid.map(p => ({ geometry: p.geometry.clone().translate(...at) }));
  const out = MODEL.chest.filter(p => !within(p)), a = plainer([...out.map(p => [p]), ...MODEL.chest_lid.map(p => [p, at])]), b = box([...out, ...lid]), c = box(a);
  assert.ok(b.min.distanceTo(c.min) < 1e-5 && b.max.distanceTo(c.max) < 1e-5); assert.equal(a.reduce((n, p) => n + p.geometry.index.count, 0), [...out, ...lid].reduce((n, p) => n + p.geometry.index.count, 0)); assert.equal(plainer(MODEL.chest.map(p => [p])), null, 'two pictures: left as it is');
});
test('all round: whatever is in the picture is drawn, what lies behind you is not, and close by always', () => {
  const ring = Array.from({ length: 24 }, (_, i) => (i % 2 ? chest : crystal)('q' + i, Math.sin(i / 24 * 6.2832) * 30, Math.cos(i / 24 * 6.2832) * 30)), s = setup([...ring, crystal('near', 0, 5)]), m = new T.Matrix4(), v = new T.Vector3(), F = new T.Frustum(); let least = 99;
  for (let k = 0; k < 24; k++) { s.look(k / 24 * 6.2832); s.tick(k ? 1 : 60); const c = s.w.camera; F.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const at = new Set(); for (const o of s.drawn()) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); at.add(Math.round(v.x) + ',' + Math.round(v.z)); }
    for (const f of ring) if (F.intersectsSphere(new T.Sphere(v.set(f.x, .5, f.z), 1))) assert.ok(at.has(Math.round(f.x) + ',' + Math.round(f.z)), `${f.id} is in the picture`); assert.ok(at.has('0,5'), 'right behind you'); least = Math.min(least, at.size); }
  assert.ok(least < 17, 'and the ones behind you cost nothing: ' + least);
});
