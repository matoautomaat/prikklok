// ECHO ISLES: the creatures. Every pack that is there keeps to the budget and fits its bones; every creature (its own shape or the
// stand-in) can do everything it is asked, tells when it is done, keeps its feet on the ground and never breaks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';

globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } }; globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
const { createBeasts, readPack } = await import('../../web/sky/echo/beasts.js'), { SPECIES } = await import('../../web/sky/echo/rules/species.js');
const look = { U: {}, Q: {}, toon: () => new THREE.MeshToonMaterial() }, ACTS = ['hop', 'call', 'happy', 'eat', 'sleep', 'sit', 'look', 'play', 'attack', 'special', 'hit', 'faint', 'wake', 'grow'], packOf = id => new URL(`../../web/sky/assets/beasts/${id}.pack`, import.meta.url);

for (const { id } of SPECIES) if (existsSync(packOf(id))) test(`${id}: the pack keeps to the budget`, () => {
  const raw = readFileSync(packOf(id)); assert.ok(raw.length <= 205000, `${raw.length} bytes`); const forms = readPack(new Uint8Array(gunzipSync(raw))); assert.equal(forms.length, 2);
  forms.forEach((f, k) => { assert.ok(f, `form ${k} is there`); const { P, UV, J, W, I, ranges } = f.geo, n = P.length / 3; assert.ok(ranges[0][1] <= 21000 && ranges.at(-1)[1] <= 3700, `triangles ${ranges.map(r => r[1] / 3)}`); assert.ok(f.bones.length <= 26 && f.bones.every((b, i) => b[1] < i), 'bones, parents first'); assert.ok(f.bones.some(b => b[0] === 'hips') && f.bones.some(b => b[0] === 'head'), 'hips and head');
    let low = 9, high = -9; for (let i = 0; i < n; i++) { low = Math.min(low, P[i * 3 + 1]); high = Math.max(high, P[i * 3 + 1]); assert.equal(W[i * 4] + W[i * 4 + 1] + W[i * 4 + 2], 255); for (let a = 0; a < 3; a++) assert.ok(J[i * 4 + a] < f.bones.length); } assert.ok(I.every(i => i < n) && I.length === ranges.reduce((s, r) => s + r[1], 0)); assert.ok(Math.abs(low) < 0.01 && Math.abs(high - f.h) < 0.02, `stands on the ground: ${low} to ${high}`);
    assert.equal(String.fromCharCode(...f.web.slice(0, 4), ...f.web.slice(8, 12)), 'RIFFWEBP'); assert.ok(f.face.eyes?.length === 2 && f.face.eyes.every(e => Math.abs(Math.hypot(...e.n) - 1) < 0.01 && e.w > 0.003 && e.h > 0.003), 'two eyes'); assert.ok(UV.length === n * 2); });
});

test('every creature does everything, and says when it is done', async () => {
  const beasts = await createBeasts(look), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 2, 0.1, 200); cam.position.set(0, 1, 4); cam.lookAt(0, 0.5, 0); cam.updateMatrixWorld(); let t = 0; const step = s => { for (let i = 0; i < s * 30; i++) beasts.update(1 / 30, t += 1 / 30, cam); }, fine = b => b.body.frame.boneMatrices.subarray(0, b.body.form.rig.n * 16).every(Number.isFinite) && b.body.mesh.matrix.elements.every(Number.isFinite);
  for (const { id, stages } of SPECIES) { await beasts.load(id); assert.ok(beasts.ready(id)); assert.equal(!!beasts.make(id, 0).body.form.stand, !existsSync(packOf(id)), `${id}: its own shape`); beasts.free(beasts.live.at(-1));
    for (const stage of [0, 1]) { const b = beasts.make(id, stage, { hue: 'dawn' }), what = `${id} ${stage}`; scene.add(b.root); b.place(0, 0, 0, 0.4); assert.ok(b.r >= stages[stage].r && b.h >= stages[stage].size); step(0.3); assert.ok(fine(b), what);
      for (const a of ACTS) { let then = 0, at = 0; b.do(a, { then: () => then++, at: () => at++ }); step(3.2); assert.ok(fine(b), `${what} ${a}`); assert.deepEqual([then, at], [1, 1], `${what} ${a}: told once`); b.do('idle'); }
      for (const v of [0.4, 1.4, 4]) { let z = 0; b.mood('happy').lookAt(2, 1, 9); for (let i = 0; i < 40; i++) { z += v / 30; b.place(0, 0, z, 0).walk(v); beasts.update(1 / 30, t += 1 / 30, cam); } assert.ok(fine(b), `${what} walks ${v}`); }
      b.walk(0).lookAt(null).mood('calm').glow(1).fade(0.5).scale(1.2); step(0.5); assert.ok(fine(b)); beasts.free(b); } }
  assert.equal(beasts.count, 0); beasts.dispose();
});

test('feet stay where they stand while the creature walks', async () => {
  const beasts = await createBeasts(look), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 2, 0.1, 200); cam.position.set(1, 0.6, 2); cam.updateMatrixWorld(); await beasts.load('bambas'); const b = beasts.make('bambas', 1), v = 1.2; scene.add(b.root); let z = 0, worst = 0, last = null;
  for (let i = 0; i < 240; i++) { z += v / 60; b.place(0, 0, z, 0).walk(v); beasts.update(1 / 60, i / 60, cam); const M = b.body.move, now = M.feet.map((f, k) => f.sw < 0 ? z + M.legs[k].pad[2] + f.z : null); if (last && i > 90) now.forEach((q, k) => { if (q !== null && last[k] !== null) worst = Math.max(worst, Math.abs(q - last[k])); }); last = now; }
  assert.ok(worst < 0.004, `a standing foot slides ${worst} m`); beasts.dispose();
});

test('fourteen creatures cost little time', async () => {
  const beasts = await createBeasts(look), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 2, 0.1, 200); cam.position.set(0, 2, 6); cam.updateMatrixWorld(); for (const id of ['bambas', 'porsela']) await beasts.load(id); for (let i = 0; i < 14; i++) { const b = beasts.make(i & 1 ? 'porsela' : 'bambas', i >> 1 & 1); scene.add(b.root); b.place((i - 7) * 1.2, 0, -i, 0).walk(0.8); }
  for (let i = 0; i < 200; i++) beasts.update(1 / 60, i / 60, cam); const a = performance.now(); for (let i = 0; i < 600; i++) beasts.update(1 / 60, i / 60, cam); const ms = (performance.now() - a) / 600; console.log(`   ${ms.toFixed(3)} ms a picture for 14`); assert.ok(ms < 1.5, `${ms} ms`); beasts.dispose();
});
