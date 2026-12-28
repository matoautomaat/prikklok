// A long film may not stand still at its start: what it needs is made before, or quickly.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { plan, skin, blood, redSheet, pools } from '../../web/sky/combat/finale_57_gore.js'; import { readPack } from '../../web/sky/echo/beasts.js'; import { shapeOf } from '../../web/sky/echo/beasts/_skin.js';
test('the giant of film 57 is divided once for every shape, and the size comes with each film', () => {
  const o = readPack(new Uint8Array(gunzipSync(readFileSync(new URL('../../web/sky/assets/beasts/nian.pack', import.meta.url))))).at(-1), names = o.bones.map(b => Array.isArray(b) ? b[0] : b.name), par = o.bones.map(b => { const p = Array.isArray(b) ? b[1] : b.parent; return typeof p === 'number' ? p : names.indexOf(p); });
  o.rig = { names, par, by: Object.fromEntries(names.map((q, i) => [q, i])) }; o.geometry = shapeOf({ ...o.geo, h: o.h, r: o.r }); o.ranges = o.geometry.userData.ranges; const body = big => ({ form: o, mesh: { matrixWorld: { getMaxScaleOnAxis: () => big } } }), a = plan(body(2), 1), b = plan(body(3), .5);
  assert.equal(a.list, b.list); assert.equal(a.s, 2); assert.equal(b.s, 6); assert.equal(a.out.length, o.ranges[0][1]); assert.ok(new Set(a.list.map(q => q[1])).size >= 8);
});
test('the paint made during the fight is the paint of the film, with the numbers of the film', () => {
  const p = skin(1, null), q = skin(2, 'picture', p.mesh.material); assert.equal(q.mesh.material, p.mesh.material); assert.equal(q.U.k.value, 2); assert.equal(q.U.map.value, 'picture'); assert.equal(q.mesh.material.uniforms.at.value, q.at);
  const b = blood(true, 0, 1), c = blood(true, 5, 2, b.mesh.material); c.step(3); assert.equal(c.mesh.material.uniforms.t.value, 3); assert.equal(c.mesh.material.uniforms.floor.value, 5); assert.equal(c.mesh.material.uniforms.G.value, 34);
  const r = redSheet(0, new T.Vector3(), 1), s = redSheet(4, new T.Vector3(1, 2, 3), 2, undefined, r.mesh.material); s.set(.5, 1, 0); assert.equal(s.mesh.material, r.mesh.material); assert.equal(s.mesh.material.uniforms.mid.value.y, 4); assert.equal(s.mesh.material.uniforms.k.value, .5);
  const l = pools(1), m = pools(2, [l.pool.material, l.lens.material]); m.set(3, 1); m.spat(.4, 1, 2); assert.equal(m.pool.material.uniforms.r.value, 3); assert.equal(m.lens.material, l.lens.material); assert.equal(m.lens.material.uniforms.k.value, .4);
});
import { keeper, standIn } from '../../web/sky/combat/finale_spare.js'; import { paints, skies, galaxies, starburst, sphere, silk, lamps } from '../../web/sky/combat/finale_64_look.js';
test('the paint of films 64 and 65 is made on stand-ins of one triangle, and stays for the film that takes it', () => {
  const space = new T.Group(), k = keeper(), gone = [], thing = name => { const m = new T.ShaderMaterial(); m.addEventListener('dispose', () => gone.push(name)); return new T.Mesh(new T.SphereGeometry(5, 30, 30), m); };
  const off = k.make(space, () => [thing('a'), thing('b')]); assert.equal(space.children.length, 2); assert.equal(space.children[0].geometry.attributes.position.count, 3); off(); assert.deepEqual(gone, ['a', 'b']); assert.equal(space.children.length, 0); assert.equal(k.take(), null);
  gone.length = 0; const off2 = k.make(space, () => [thing('c')]), end = k.take(); off2(); assert.deepEqual(gone, [], 'the film has it now'); end(); assert.deepEqual(gone, ['c']);
});
test('film 64: what is made during the fight is what three.js will ask for in the film', () => {
  const key = o => [o.type, !!o.isInstancedMesh, !!o.geometry.attributes.normal, o.material.side, JSON.stringify(o.material.defines || {}), o.material.vertexShader, o.material.fragmentShader].join('|'), had = new Set(paints().map(standIn).map(key));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 1.4, .1, .1, 1.4, 0, 0, 1.4, -.1], 3)); const s = silk({ head: { geometry: g } }, { eyeY: 1.4 }, lamps()), sky = skies();
  for (const o of [s.band, s.tails, galaxies(11), starburst(20), sphere(), ...Object.values(sky.mats).map(m => new T.Mesh(sky.ball.geometry, m))]) assert.ok(had.has(key(o)), o.type + ' ' + o.material.fragmentShader.slice(0, 80));
});
test('film 65: the mirror in the water asks for no second program of what it shows: drawn straight to the screen it takes the colours of the screen, and the water turns them back', async () => {
  const T = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { water } = await import('../../web/sky/combat/finale_65_stage.js'), pond = water(true), cam = new T.PerspectiveCamera(50, 2, .1, 900), seen = []; cam.position.set(0, 3, 9); cam.updateMatrixWorld(); let now = null;
  const r = { outputColorSpace: T.SRGBColorSpace, autoClear: true, info: { autoReset: true }, shadowMap: { autoUpdate: true }, xr: { enabled: false }, state: { buffers: { depth: { setMask() {} } } }, getRenderTarget: () => now, setRenderTarget(q) { now = q; }, getDrawingBufferSize: v => v.set(200, 100), clear() {}, render() { seen.push([now.isXRRenderTarget, now.texture.colorSpace, pond.U.raw.value]); } };
  pond.mesh.onBeforeRender(r, null, cam); assert.equal(now, null); const post = now = new T.WebGLRenderTarget(8, 8); pond.mesh.onBeforeRender(r, null, cam); assert.equal(now, post); assert.deepEqual(seen, [[true, T.SRGBColorSpace, 1], [false, T.NoColorSpace, 0]]); pond.dispose();
});
test('a friend says which films with paint of their own he carries, and whoever fights beside him makes that paint too', async () => {
  const fs = await import('node:fs'), { PAINTED, painted, theirs } = await import('../../web/sky/combat/finale_early.js'), { createTeller, meet } = await import('../../web/sky/echo/mates_say.js'), dir = new URL('../../web/sky/combat/', import.meta.url);
  assert.deepEqual(fs.readdirSync(dir).filter(f => /^finale_\d+\.js$/.test(f) && /^ {2}spare\b/m.test(fs.readFileSync(new URL(f, dir), 'utf8'))).map(f => +f.match(/\d+/)[0]).sort((a, b) => a - b), PAINTED, 'the list is the films that have a spare');
  const S = createTeller(), P = {}; S.wear({ hero: { skills: [65, 1, 23] } }); const was = S.dress; meet(P, JSON.parse(JSON.stringify(S.hi()))); assert.deepEqual(P.great, [65]); S.wear({ hero: { skills: [1, 23] } }); assert.notEqual(S.dress, was, 'another choice is told again'); assert.equal('g' in S.hi(), false); meet(P, S.hi()); assert.deepEqual(P.great, []);
  for (const bad of [null, 'x', { 0: 65 }, [1e9, '65', null, {}]]) assert.deepEqual(painted(bad), []);
  const at = (x, ...great) => ({ x, y: 0, z: 0, great }), me = { x: 0, z: 0 }; assert.deepEqual(theirs([at(20, 64), at(3, 65), at(90, 57), { x: 1, z: 0 }], me), [65, 64]); assert.deepEqual(theirs([at(3, 65)], me, [65]), []); assert.equal(theirs([at(3, 57, 64, 65)], me).length, 2);
});
test('films 8, 37, 40, 47, 48, 49, 53, 55, 59 and 60: the paint that is made unseen during the fight is the paint that the film asks for, and it goes away again', async () => {
  const g = new T.Group(), key = o => [!!o.isInstancedMesh, !!o.isSkinnedMesh, !!o.geometry.attributes.normal, o.material.type, o.material.toneMapped, o.material.side, o.material.vertexShader, o.material.fragmentShader].join('|'); for (const [id, most] of [[8, 3], [37, 8], [40, 6], [47, 7], [48, 6], [49, 7], [53, 3], [55, 8], [59, 10], [60, 4]]) {
    const def = (await import(`../../web/sky/combat/finale_${id}.js`)).default; let off = null, asked = 0; while (!off && asked++ < 3) off = def.spare(g, null, true); assert.ok(off, 'at the latest the second time'); assert.equal(g.children.length, most); assert.equal(new Set(g.children.map(key)).size, most, 'nothing twice');
    assert.ok(g.children.every(o => o.geometry.attributes.position.count === 3), 'one triangle each'); const gone = []; for (const o of g.children) o.material.addEventListener('dispose', () => gone.push(1)); off(); assert.equal(gone.length, most); assert.equal(g.children.length, 0);
    const src = readFileSync(new URL(`../../web/sky/combat/finale_${id}.js`, import.meta.url), 'utf8'), make = src.slice(src.indexOf('  make(S) {')); assert.doesNotMatch(make, /new T\.(Shader|Mesh\w+)Material/, 'no paint in the film that the fight does not know'); assert.match(make, /early = keep\.take\(\)/); assert.match(make, /early\?\.\(\)/);
  }
});
import { createTurns, FIRST, EACH, AFTER, HELD } from '../../web/sky/combat/finale_spare.js';
test('one by one: the paint of a film gets into the world with a pause between two, and not while the giant has only just come', () => {
  let t = 100; const R = createTurns(() => t), g = new T.Group(), all = [1, 2, 3].map(() => new T.Mesh()); R.step(); assert.equal(R.free, false); t += FIRST; R.step(); assert.equal(R.free, true); g.add(...all); R.add(g); assert.equal(g.children.length, 0); assert.equal(R.free, false, 'the film of a friend waits for yours');
  R.step(); R.step(); assert.deepEqual(g.children, [all[0]]); t += EACH + .01; R.step(); assert.equal(g.children.length, 2); R.drop(g); assert.equal(g.children.length, 3, 'a film that begins early gets all of it back, so nothing is left behind'); assert.equal(R.waiting, 0); R.rest(); assert.equal(R.free, false, 'and the next fight counts anew');
});
test('the paint of a film waits for a calm moment: not during a spell or right after it, not while something else is being made, and never for ever', () => {
  let t = 100; const R = createTurns(() => t), g = new T.Group(), n = () => g.children.length; g.add(...[1, 2, 3, 4].map(() => new T.Mesh())); R.step(); R.add(g);
  R.cast(); R.step(); assert.equal(n(), 0, 'a spell begins'); t += AFTER - .1; R.step(); assert.equal(n(), 0); t += .2; R.step(true); assert.equal(n(), 0, 'its paint is not ready yet'); R.step(); assert.equal(n(), 1);
  t += EACH + .01; for (let i = 0; i < HELD * 10 - 2; i++) { R.cast(); R.step(true); t += .1; } assert.equal(n(), 1); t += .5; R.cast(); R.step(true); assert.equal(n(), 2, 'who never stops gets it all the same'); t += EACH + .01; R.cast(); R.step(true); assert.equal(n(), 2, 'and then it waits again');
});
import { headOff } from '../../web/sky/combat/finale_64_look.js'; import { strawBody, Straw } from '../../web/sky/combat/practice.js';
test('film 64 also plays on the practice field: a straw figure has no head to take off, and that stops nothing', () => {
  const straw = new Straw(strawBody(), new T.MeshBasicMaterial(), { x: 0, y: 0, z: 0, yaw: 0, k: 1 }); assert.equal(straw.body, null); assert.equal(headOff(straw, 'straw-1'), null); assert.equal(headOff(null, ''), null);
  const o = readPack(new Uint8Array(gunzipSync(readFileSync(new URL('../../web/sky/assets/beasts/nian.pack', import.meta.url))))).at(-1), bones = o.bones.map(b => Array.isArray(b) ? b : [b.name, b.parent ?? -1, 0, 0, 0]), n = bones.map(() => new T.Bone());
  const mesh = new T.SkinnedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial()); mesh.bind(new T.Skeleton(n)); const cut = headOff({ body: { form: { bones, h: 1 }, mesh, frame: { boneMatrices: new Float32Array(bones.length * 16) } } }, 'nian'); assert.ok(cut.head.isSkinnedMesh && cut.body.isSkinnedMesh, 'who has bones is divided as before');
});
