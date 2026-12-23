import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { kit } from '../../web/sky/echo/park/kit.js';
import { frameMode } from '../../web/sky/device.js';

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
  assert.equal(m.count, 1);
  assert.equal(m.instanceMatrix.array[14], -45);
  camera.lookAt(3, 1, -45);
  k.refresh(0, 0, camera);
  assert.equal(m.instanceMatrix.version, version);
  camera.lookAt(0, 1, 45);
  k.refresh(0, 0, camera);
  assert.equal(m.count, 1);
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
