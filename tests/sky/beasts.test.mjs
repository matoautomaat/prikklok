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

test('a wheel keeps turning: at its own pace, with every metre, faster when an action says so, slower asleep', async () => {
  const { CH, compile, createMover, rigOf, sample } = await import('../../web/sky/echo/beasts/_move.js'), bones = [['hips', -1, 0, 0.5, 0], ['chest', 0, 0, 0.5, 0.2], ['head', 1, 0, 0.8, 0.4], ['tail1', 0, 0, 0.7, -0.3], ['x_wheel', 3, 0, 1, -0.5], ['x_tas', 4, 0, 1.3, -0.5]];
  const form = { bones, size: 1, h: 1.1, turn: { x_wheel: ['z', 90, 180] }, loose: {} }, rig = rigOf(form), W = rig.loose.findIndex(l => l.axis), e = (dz, told = 0) => ({ dt: 1 / 50, told, turn: 0, dx: 0, dz, dyaw: 0, see: 1, q: new Float64Array([0, 0, 0, 1]), jump: false, simple: false, mx: 0, my: 0, mz: dz, wx: 1, wz: 0, wk: 1 });
  assert.equal(rig.names[rig.loose[W].i], 'x_wheel'); const run = (M, s, dz = 0, act = null) => { const a = M.spun[W]; let sum = 0, was = a; for (let i = 0; i < s * 50; i++) { M.act.fill(0); if (act) sample(act, i / 50, M.act); M.step(1 / 50, e(dz)); sum += (M.spun[W] - was + 540) % 360 - 180; was = M.spun[W]; } return sum; };
  let M = createMover(form, rig, 3); assert.ok(Math.abs(run(M, 2) - 180) < 0.01, 'two seconds: half a round'); const walked = run(M, 3, 1 / 50); assert.ok(walked > 270 + 500 && walked < 270 + 545, `three metres in three seconds ${walked}`); run(M, 1); const back = run(M, 3, -1 / 50); assert.ok(back < 270 - 500, `backwards it turns back ${back}`); run(M, 1);
  const race = compile({ dur: 2, keys: [[0.5, { race: 2 }], [1.5, { race: 2 }], [2, { race: 0 }]] }), fast = run(M, 2, 0, race); assert.ok(Math.abs(fast - 180 - 360 * 3) < 20, `an action makes it race ${fast}`); M.calmness = 0.5; assert.ok(Math.abs(run(M, 2) - 90) < 0.5, 'asleep: half as fast');
  // it turns round its own axis, stays on the tail that swings, and what hangs on it comes along
  M = createMover(form, rig, 3); const at = i => [...M.gp.subarray(i * 3, i * 3 + 3)], far = (a, b) => Math.hypot(...a.map((x, k) => x - b[k])); let worst = 0; for (let i = 0; i < 200; i++) { M.step(1 / 50, { ...e(0), dyaw: 0.05 }); worst = Math.max(worst, Math.abs(far(at(3), at(4)) - Math.hypot(0.3, 0.2)), Math.abs(far(at(4), at(5)) - 0.3)); } assert.ok(worst < 1e-6, `the wheel leaves its place ${worst}`);
  assert.ok(CH.includes('race')); const none = createMover({ ...form, turn: undefined }, rigOf({ ...form, turn: undefined }), 3); assert.ok(rigOf({ ...form, turn: undefined }).loose.every(l => !l.axis)); none.step(1 / 50, e(0));
});

test('every bone that turns is there', async () => {
  for (const { id } of SPECIES) if (existsSync(packOf(id))) { const own = (await import(`../../web/sky/echo/beasts/${id}.js`)).default, forms = readPack(new Uint8Array(gunzipSync(readFileSync(packOf(id))))); ['young', 'grown'].forEach((g, k) => { for (const b in { ...own.turn, ...own[g]?.turn }) assert.ok(forms[k].bones.some(x => x[0] === b), `${id} ${g}: no bone ${b}`); }); }
});

test('a long list of kinds: only the ones used last stay in memory, and one that was let go comes back when it is asked for', async () => {
  let t = 0; const beasts = await createBeasts(look, { hold: 4, now: () => t }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 2, 0.1, 200), run = s => { for (let i = 0; i < s * 60; i++) { t += 1000 / 60; beasts.update(1 / 60, t / 1000, cam); } }, ids = SPECIES.slice(0, 9).map(s => s.id), freed = [];
  for (const id of ids) { await beasts.load(id); t += 10; } const mine = beasts.make(ids[0], 0), other = beasts.make(ids[1], 1); scene.add(mine.root, other.root); beasts.free(other); assert.equal(beasts.held.length, 9); const g = mine.body.form; g.geometry.addEventListener('dispose', () => freed.push('mine')); g.picture.addEventListener('dispose', () => freed.push('mine'));
  const near = ids[2]; for (let i = 0; i < 15; i++) { run(1); assert.ok(beasts.ready(near)); } assert.equal(beasts.held.length, 9, 'nothing goes while it was just needed');
  for (let i = 0; i < 20; i++) { run(1); assert.ok(beasts.ready(near)); } assert.equal(beasts.held.length, 4); assert.ok(beasts.held.includes(ids[0]) && beasts.held.includes(near), 'who is about, and who is asked for, stays'); assert.deepEqual(freed, []); assert.ok(mine.body && mine.body.form === g);
  const away = ids[3]; assert.ok(!beasts.held.includes(away)); assert.equal(beasts.real(away), existsSync(packOf(away)), 'known to have its own model, also when it is gone'); assert.equal(beasts.ready(away), false); await beasts.load(away); assert.ok(beasts.ready(away)); const b = beasts.make(away, 1); assert.ok(b.body); scene.add(b.root); run(1);
  const late = beasts.make(ids[4], 0); assert.equal(late.body, null); await beasts.load(ids[4]); assert.ok(late.body, 'made while its kind was gone: it comes a moment later'); run(60); assert.equal(beasts.held.length, 4); assert.ok(late.body && b.body && mine.body);
  for (const id of [...ids, ...ids]) { t += 1600; await beasts.load(id); assert.ok(beasts.held.length <= 7, 'fast through the whole book: ' + beasts.held.length); } assert.ok(late.body && b.body && mine.body);
  const wait = beasts.load(ids[6]); beasts.dispose(); await wait; assert.deepEqual(beasts.held, []); assert.deepEqual(freed, ['mine', 'mine']);
});
