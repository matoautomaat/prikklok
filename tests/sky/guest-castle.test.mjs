// Who walks with you is seen at the demon castle too; the people of the island far behind you are not drawn there (demon/way.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { people } from '../../web/sky/echo/tales/looks.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { createWay } from '../../web/sky/echo/demon/way.js';

test('at the castle the people of the island are not drawn, but who walks with you is', async () => {
  const C = makeCourse(), { gate } = C.demon, scene = new THREE.Scene(), me = { x: gate.x - 60, y: gate.y, z: gate.z, vx: 0, vz: 0 }, look = { tier: 'low', toon: () => new THREE.MeshBasicMaterial(), U: {} };
  const createFolk = async () => { const group = new THREE.Group(), m = new THREE.Mesh(new THREE.BufferGeometry()); group.name = m.name = 'folk'; group.add(m); scene.add(group); return { group, m, make() {}, update() {}, dispose() {} }; };
  const mask = async along => (await people({ createFolk, w: {}, look, kinds: ['sable'], along })).all[0].m.layers, far = await mask(false), mine = await mask(true);
  const W = await createWay({ C, w: { scene, look, fx: {}, tier: 'low' }, p: me, me, t: k => k, save: { told: () => false, tell() {} }, ui: { say() {} }, store: { state: {} } }); for (let i = 0; i < 200; i++) W.update(1 / 60, i / 60);
  assert.equal(far.mask, 0); assert.equal(mine.mask, 1); W.dispose(); assert.equal(far.mask, 1);
});
test('the one who walks with you, or with a friend, is made that way', () => {
  assert.match(fs.readFileSync(new URL('../../web/sky/echo/tales/figure.js', import.meta.url), 'utf8'), /kinds: \[kind\], along: true/);
});
