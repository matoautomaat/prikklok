// The iron gate of the demon castle: whoever is at it already when its picture arrives finds the bars up, not down behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { createWay } from '../../web/sky/echo/demon/way.js';

const C = makeCourse(), { gate } = C.demon;
async function bars(from, to, secs) {
  const scene = new THREE.Scene(), me = { ...from, vx: 0, vz: 0 }, look = { tier: 'low', toon: () => new THREE.MeshBasicMaterial(), U: {} };
  const W = await createWay({ C, w: { scene, look, fx: {}, tier: 'low' }, p: me, me, t: k => k, save: { told: () => false, tell() {} }, ui: { say() {} }, store: { state: {} } });
  for (let i = 0; i < 400; i++) W.update(1 / 60, i / 60); Object.assign(me, to); for (let i = 0; i < secs * 60; i++) W.update(1 / 60, 7 + i / 60);
  let leaf = null; scene.traverse(o => { if (o.name === 'keep-gate') leaf = o; }); const y = leaf?.position.y; W.dispose(); return y - gate.y;
}
test('the bars go up, from wherever you come', async () => {
  const lawn = { x: -30, y: 6, z: -8 }, at = d => ({ x: gate.x + d, y: gate.y, z: gate.z });
  assert.ok(await bars(lawn, lawn, 1) < .1, 'down from afar'); assert.ok(await bars(lawn, at(8), 2) > 5, 'walked up to it');
  assert.ok(await bars(at(8), at(8), 0) > 5, 'at the gate when it came'); assert.ok(await bars(at(-9), at(-9), 0) > 5, 'behind the gate when it came');
});
