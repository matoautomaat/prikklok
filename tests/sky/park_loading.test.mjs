import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { renderRatio } from '../../web/sky/world.js';
import { fetchLand } from '../../web/sky/echo/travel.js';
import { createNature } from '../../web/sky/nature.js';

test('adaptive resolution reduces work at native DPR and bounds dense portrait screens', () => {
  for (const tier of ['low','medium','high']) {
    for (const dpr of [1, 1.5, 2, 3]) {
      const first = renderRatio(tier, 390, 844, dpr);
      assert.ok(first <= dpr);
      assert.equal(renderRatio(tier, 390, 844, dpr, 0.72), first * 0.72);
      assert.equal(renderRatio(tier, 844, 390, dpr), first);
    }
  }
  assert.equal(renderRatio('low', 640, 360, 1), 1);
  assert.ok(renderRatio('low', 1024, 1366, 3) ** 2 * 1024 * 1366 <= 1200001);
});

test('park boarding needs no extra model pack and low-tier terrain stays within its mesh budget', async () => {
  const saved = { fetch: globalThis.fetch, Image: globalThis.Image };
  const assets = [];
  try {
    globalThis.fetch = async url => {
      assets.push(url);
      return new Response(await readFile(new URL(url)));
    };
    globalThis.Image = class {
      set src(v) { if (v) queueMicrotask(() => this.onload()); }
      async decode() {}
    };
    const place = await fetchLand('park');
    assert.deepEqual(assets, []);
    const C = place.makeCourse(), land = C.park.ground, sd = land.sd;
    let samples = 0;
    land.sd = (x,z) => { samples++; return sd(x,z); };
    const look = { U:{}, tier:'low', shades:new Set(), toon:() => new THREE.MeshBasicMaterial() };
    const nature = await createNature(look), scene = new THREE.Scene();
    nature.build(C, scene);
    assert.ok(samples < 1000000, 'avoid tracing the underside in half-metre steps');
    for (const name of ['land', 'cliff', 'path_lo']) {
      const g = scene.getObjectByName(name).geometry;
      assert.ok(g.index.count > 0);
      assert.ok(g.attributes.position.array.every(Number.isFinite), name);
    }
    nature.dispose();
  } finally { Object.assign(globalThis, saved); }
});

test('the boarding prompt waits for the visible dock and hull at the angled home mooring', async () => {
  const { createTravel, HOME } = await import('../../web/sky/echo/travel.js');
  const { createPieces } = await import('../../web/sky/pieces.js');
  const pending = new Set(), scene = new THREE.Scene(), w = { scene, camera:new THREE.PerspectiveCamera() };
  const look = {
    U:{}, tier:'low', toon:() => new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }), outline() {},
    meet() { for (const root of scene.children) if (root.userData.first) pending.add(root); },
    isWaiting: root => pending.has(root),
  };
  const saved = { fetch:globalThis.fetch, Image:globalThis.Image };
  let travel, pieces;
  const requests = [];
  try {
    globalThis.fetch = async url => {
      requests.push(String(url));
      return new Response(await readFile(new URL(url)));
    };
    globalThis.Image = class {
      set src(v) { requests.push(String(v)); if (v) queueMicrotask(() => this.onload()); }
      async decode() {}
    };
    pieces = await createPieces(look, { preloadIsles: false });
    const me = { x:22, y:0, z:42, yaw:-0.2 };
    travel = await createTravel({ here:'park', C:{start:HOME, jetty:HOME}, w, me, X:{...me}, p:{}, root:{}, save:{}, ui:{}, look, pieces });
    assert.equal(requests.some(url => /\/isles(?:_s)?\.(pack|webp)$/.test(url)), false);
    const dock = travel.dock.group, hull = travel.boat.group;
    assert.deepEqual([...pending], [dock, hull]);
    dock.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(me.x, 5, me.z), new THREE.Vector3(0, -1, 0));
    assert.ok(ray.intersectObject(dock).some(hit => Math.abs(hit.point.y) < 0.02));
    travel.update(0.016, 0); assert.equal(travel.near, null);
    pending.delete(dock); travel.update(0.016, 0.016); assert.equal(travel.near, null);
    pending.delete(hull); travel.update(0.016, 0.032); assert.equal(travel.near.id, 'boat');
  } finally { travel?.dispose(); pieces?.dispose?.(); Object.assign(globalThis, saved); }
});
