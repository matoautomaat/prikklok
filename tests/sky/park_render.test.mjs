import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { kit } from '../../web/sky/echo/park/kit.js';
import { frameMode } from '../../web/sky/device.js';

// A block may stand there as one half, turned to you, or as two halves back to back (park/halves.js). So many blocks, and never the same half twice
const blocks = m => {
  const l = new Map(); for (let i = 0; i < m.count; i++) { const a = [...m.instanceMatrix.array.slice(i * 16, i * 16 + 16)].map(v => +v.toFixed(3) + 0), at = a.slice(12, 15).join(); l.set(at, [...l.get(at) || [], a]); }
  for (const c of l.values()) { assert.ok(c.length <= 2); if (c.length === 2) for (const row of [0, 1, 2]) { const [p, q] = c.map(a => [0, 4, 8].map(k => a[k + row]).reduce((u, v) => u + v)); assert.ok(Math.abs(p + q) < 1e-3, 'two halves that do not look away from each other'); } }
  return l.size;
};

function setup() {
  const camera = new T.PerspectiveCamera(57, 390/760, .1, 1800);
  camera.position.y = 1;
  const scene = new T.Scene();
  const k = kit({ w: { scene, camera, tier: 'low', look: { toon: () => new T.MeshBasicMaterial() } } });
  return { camera, scene, k };
}

test('turning in place updates nearby scenery without uploading identical batches again', () => {
  const { k, camera, scene } = setup();
  for (const z of [-45, 45, -180]) k.box(0x446699, 0, 1, z, 1, 1, 1);
  k.refresh(0, 0, camera);
  const [m] = k.root.children, version = m.instanceMatrix.version;
  assert.equal(blocks(m), 1);
  assert.equal(m.instanceMatrix.array[14], -45);
  camera.lookAt(3, 1, -45);
  k.refresh(0, 0, camera);
  assert.equal(m.instanceMatrix.version, version);
  camera.lookAt(0, 1, 45);
  k.refresh(0, 0, camera);
  assert.equal(blocks(m), 1);
  assert.equal(m.instanceMatrix.array[14], 45);
  assert.equal(m.instanceMatrix.version, version + 1);
  k.dispose();
  assert.equal(scene.children.length, 0);
});

test('long diagonal beams remain visible when only their ends are in view', () => {
  const { k, camera } = setup();
  k.beam(0x446699, [0, 1, -15], [90, 2, -25], .12);
  k.refresh(0, 0, camera);
  const [beam] = k.root.children;
  assert.equal(beam.count, 1);
  camera.lookAt(0, 1, 30);
  k.refresh(0, 0, camera);
  assert.equal(beam.visible, false);
  k.dispose();
});

test('idle pacing never cuts a moving ride or boat to half rate', () => {
  assert.equal(frameMode(false, 'play', false, 4, 0, 5), 1);
  assert.equal(frameMode(false, 'play', false, 4, .9, 5), 0);
  assert.equal(frameMode(false, 'play', true, 4, 0, 5), 0);
  assert.equal(frameMode(true, 'play', true, 4, 0, 5), 2);
  assert.equal(frameMode(false, 'book', false, 0), 1);
});
