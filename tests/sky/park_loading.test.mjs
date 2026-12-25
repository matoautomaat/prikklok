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

test('the boarding prompt waits for the visible quay and ship, and the park asks for nothing of the isles', async () => {
  const { createTravel } = await import('../../web/sky/echo/travel.js');
  const { createPieces } = await import('../../web/sky/pieces.js');
  const { makeCourse } = await import('../../web/sky/places/park.js');
  const pending = new Set(), scene = new THREE.Scene(), w = { scene, camera:new THREE.PerspectiveCamera() };
  const shown = (root, on) => { on ? pending.delete(root) : pending.add(root); root.traverse(o => { if (o.material) o.layers.mask = on ? 1 : 0; }); }; // look.js takes the layers of what is still being made
  const look = {
    U:{}, glsl:{ uniforms:{}, pars:'', end:'' }, tier:'low', toon:() => new THREE.MeshBasicMaterial({ side:THREE.DoubleSide }), outline() {},
    meet() { for (const root of scene.children) if (root.userData.first) shown(root, false); },
    isWaiting: root => pending.has(root),
  };
  const saved = { fetch:globalThis.fetch, Image:globalThis.Image, document:globalThis.document, Path2D:globalThis.Path2D };
  // the names on the signs are painted on a canvas: here one that takes everything and paints nothing
  const paint = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 40 }) : () => paint, set: (o, k, v) => { o[k] = v; return true; } });
  let travel, pieces;
  const requests = [];
  try {
    globalThis.fetch = async url => {
      requests.push(String(url).split('?')[0]);
      return new Response(await readFile(new URL(String(url).split('?')[0])));
    };
    globalThis.Image = class {
      set src(v) { requests.push(String(v).split('?')[0]); if (v) queueMicrotask(() => this.onload()); }
      async decode() {}
    };
    globalThis.Path2D = class {};
    globalThis.document = { createElement: () => ({ width:1, height:1, style:{}, getContext:() => paint }), getElementById: () => ({}) };
    pieces = await createPieces(look, { preloadIsles: false });
    const { needs } = await import('../../web/sky/pieces.js'), C = makeCourse(); await pieces.need(needs(C)); await pieces.rest();
    const H = C.harbour, me = { x:H.x, y:H.y, z:H.z, yaw:0 };
    travel = await createTravel({ here:'park', from:'isles', back:null, C, w, me, X:{...me}, p:{}, root:{}, save:{}, ui:{}, look, pieces });
    for (let i = 0; i < 400 && !travel.boat.port; i++) await new Promise(r => setTimeout(r, 10));
    assert.ok(travel.boat.port, 'the ship is there');
    assert.deepEqual(requests.filter(url => /\/assets\/(isles(_s)?|home|more|garden)\.(pack|webp)$/.test(url)), []);
    const quay = travel.boat.port.group, hull = travel.boat.group;
    assert.ok(pending.has(quay) && pending.has(hull));
    travel.update(0.016, 0); assert.equal(travel.near, null);
    shown(quay, true); travel.update(0.016, 0.016); assert.equal(travel.near, null);
    shown(hull, true); for (let i = 0; i < 40; i++) travel.update(0.016, 0.032 + i * 0.016); /* it stands there for half a second first */ assert.equal(travel.near.id, 'boat');
  } finally { travel?.dispose(); pieces?.dispose?.(); await new Promise(r => setTimeout(r, 50)); Object.assign(globalThis, saved); }
});
