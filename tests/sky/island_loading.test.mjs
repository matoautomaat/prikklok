import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createNature } from '../../web/sky/nature.js';
import { createPieces } from '../../web/sky/pieces.js';
import { forgetPacks, loadPack } from '../../web/sky/look.js';

test('a cold visit overlaps both scenery packs, joins the destination request and reuses their phone textures', async () => {
  const saved = { fetch: globalThis.fetch, Image: globalThis.Image };
  let pieces, release;
  const requests = [], garden = new Promise(resolve => { release = resolve; });
  try {
    forgetPacks();
    globalThis.Image = class {
      set src(v) { if (v) queueMicrotask(() => this.onload()); }
      async decode() {}
    };
    globalThis.fetch = async url => {
      const file = new URL(url).pathname.split('/').pop();
      requests.push(file);
      if (file === 'garden.pack') await garden;
      return new Response(await readFile(new URL(url)));
    };
    const destination = loadPack('fair');
    const building = createPieces({ tier: 'low', toon: () => new THREE.MeshBasicMaterial() });
    // Withhold the garden until both other requests have had a chance to start.
    await new Promise(resolve => setImmediate(resolve));
    const inflight = requests.slice();
    release();
    pieces = await building;
    await Promise.all([destination, pieces.add('fair', {}, false), pieces.add('isles')]);
    assert.ok(pieces.has('fair_arch') && pieces.has('echostone'));
    for (const file of ['garden.pack','isles.pack','fair.pack','garden_s.webp','isles_s.webp']) {
      assert.ok(inflight.includes(file), file);
      assert.equal(requests.filter(f => f === file).length, 1, file);
    }
  } finally {
    release();
    pieces?.dispose();
    forgetPacks();
    Object.assign(globalThis, saved);
  }
});

test('building the phone shoreline avoids sampling land heights over the entire river bounding square', async () => {
  const saved = { fetch: globalThis.fetch, Image: globalThis.Image };
  let nature;
  try {
    globalThis.fetch = async url => new Response(await readFile(new URL(url)));
    globalThis.Image = class {
      set src(v) { if (v) queueMicrotask(() => this.onload()); }
      async decode() {}
    };
    const C = makeCourse(), scene = new THREE.Scene();
    let samples = 0;
    for (const land of C.solids.filter(s => s.kind === 'land')) {
      const top = land.top;
      land.top = (x, z) => { samples++; return top(x, z); };
    }
    nature = await createNature({ U: {}, tier:'low', shades:new Set(), toon:() => new THREE.MeshBasicMaterial() });
    nature.build(C, scene);
    const river = scene.getObjectByName('water');
    assert.ok(river?.geometry.attributes.position.count > 0);
    assert.ok(river.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(samples < 1500000, 'height samples ' + samples);
  } finally {
    nature?.dispose();
    Object.assign(globalThis, saved);
  }
});
