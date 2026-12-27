// The lens of the fifteen ultimates with a giant right before you (combat/lens_free.js, spell_scene.js, scene.js): never in its body, you in the picture, no jump. Real bodies, the real fight, lying and upright.
// node --test tests/sky/spell-lens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
globalThis.fetch = async url => { try { return new Response(readFileSync(new URL(url))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; // the same idle moves every time
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createShape } = await import('../../web/sky/combat/giant_shape.js'), { createCombat } = await import('../../web/sky/combat/rules.js'), { createCamera } = await import('../../web/sky/camera.js');
const { giantLens } = await import('../../web/sky/combat/view_giant_cam.js'), { combatFraming, steer } = await import('../../web/sky/combat/framing.js'), { FILM, createFilm } = await import('../../web/sky/combat/spell_scene.js'), { createScene, worth } = await import('../../web/sky/combat/scene.js');
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look), world = new THREE.Scene(), DT = 1 / 60, C = { solids: [], near: () => [], walls: {} };
const ALL = [8, 37, 40, 47, 48, 49, 53, 55, 57, 58, 59, 60, 61, 64, 65], OTHER = [59, 61]; // 59 and 61 look at the machine and at the figure for a while: there you may be out of the picture
const el = () => ({ classList: { add() {}, remove() {} }, style: { setProperty() {}, removeProperty() {} }, dataset: {}, firstChild: {}, lastChild: {}, append() {}, remove() {} }), root = { ...el(), ownerDocument: { createElement: el, defaultView: null }, addEventListener() {}, removeEventListener() {} };
// sub: steps of the fight in one picture. More than one is a slow phone: ten pictures a second, and the lens moves before the body does, so it is asked a second time right before the picture (main.js, integration.js: outside)
function cast(B, skill, d, aspect, body = true, sub = 1) {
  seed = 7 + Math.round(d * 10); const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [{ species: 'nian', boss: 'nian', id: 'e0', level: 20, x: 0, y: 0, z: d, yaw: Math.PI }], stats: { hp: 1e5, crit: 0, skills: [skill], ranks: { [skill]: 2 } } }), e = F.enemies[0], p = F.player; e.hp = e.max = 9e6; e.rest = 9999; F.hero.charge[skill] = 400;
  const camera = new THREE.PerspectiveCamera(50, aspect, .2, 900), cam = createCamera(camera), lens = giantLens(camera, cam), view = combatFraming(), shape = createShape(), film = createFilm({ camera, C: null, cam, body: () => body && shape.balls(B) }), scene = createScene({ root, camera, giant: () => true, memory: { told: () => true } }), v = new THREE.Vector3(), S = { n: 0, air: 99, out: 0, step: 0, most: 0, end: false }; const D = DT * sub, place = () => { B.place(e.x, 0, e.z, e.yaw); beasts.update(D, now += D, camera); world.updateMatrixWorld(true); return shape.balls(B); }; let spin = 0, last = null, now = 0; cam.yaw = 0; cam.pitch = .3;
  for (let i = 0; i < 520; i += sub) {
    for (let j = 0; j < sub; j++) if (!scene.on) { F.step({ skill: i + j >= 90 && i + j < 100 ? skill : 0 }); for (const ev of F.events) if (worth(ev) && !FILM[ev.skill]) scene.begin(ev.skill, skill === 55 ? { x: 1.2, y: 0, z: -.6 } : null); }
    let balls = sub > 1 ? shape.balls(B) : place(); const dd = Math.hypot(e.x - p.x, e.z - p.z);
    lens.round(view, D, C, p, Math.atan2(e.x - p.x, e.z - p.z), Math.max(dd, d), false, balls); const t = steer({ e, me: p, yaw: cam.yaw - lens.side, now: cam.now, fov: 50, aspect, tight: true }); spin += (Math.max(-3, Math.min(3, t * 4)) - spin) * (1 - Math.exp(-8 * D)); cam.yaw += spin * D; lens.aim(view, D, dd, 7, false, p); cam.view = view; cam.follow({ ...p, ground: {} }, D, { C, still: true });
    film.step(F, D, false); scene.step(D); scene.lens(p); if (sub > 1) { balls = place(); film.settle?.(F, () => body && shape.balls(B)); } camera.updateMatrixWorld(true); S.end = !film.on; if (!film.on && !scene.on) { last = null; continue; }
    S.n++; const E = camera.position; if (!film.hidden.has('e0')) for (const b of balls) S.air = Math.min(S.air, Math.hypot(b.x - E.x, b.y - E.y, b.z - E.z) - b.r);
    v.set(p.x, p.y + 1, p.z).project(camera); if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) S.out++; if (last && !scene.on) S.step = Math.max(S.step, E.distanceTo(last)); last = E.clone(); S.most = Math.max(S.most, Math.abs(film.aside || 0));
  }
  return S;
}
for (const id of ['nian', 'ashyoke', 'vhorrak']) test(id + ' right before you: the lens of all fifteen stands outside it, sees you and never jumps', async () => {
  await beasts.load(id); const B = beasts.make(id, 1, { hue: 'plain' }); world.add(B.root); for (let i = 0; i < 300 && !B.body; i++) { beasts.update(1 / 30, i / 30, new THREE.PerspectiveCamera()); await new Promise(r => setTimeout(r, 5)); } assert.ok(B.body, 'no body'); const bad = [];
  for (const s of ALL) for (const d of [2.6, 3.6, 4.8, 6.5]) for (const [name, aspect] of [['lying', 844 / 390], ['upright', 390 / 844]]) { const q = cast(B, s, d, aspect), at = `${s}, ${d} m, ${name}: `; assert.ok(q.n > 30, at + 'no film'); assert.ok(q.end, at + 'the lens never comes home');
    if (q.air < .2) bad.push(at + `the lens is ${q.air.toFixed(2)} m from its skin`); if (!OTHER.includes(s) && q.out > q.n * .04) bad.push(at + `you are out of the picture ${q.out} of ${q.n}`); if (q.step > 5) bad.push(at + `it jumps ${q.step.toFixed(1)} m in one picture`); }
  for (const s of ALL) for (const d of [2.6, 3.6, 4.8, 6.5]) for (const [name, aspect] of [['lying', 844 / 390], ['upright', 390 / 844]]) { const q = cast(B, s, d, aspect, true, 6), at = `ten pictures a second, ${s}, ${d} m, ${name}: `; assert.ok(q.end, at + 'the lens never comes home'); if (q.air < 0) bad.push(at + `the lens is ${-q.air.toFixed(2)} m in its body`); if (!OTHER.includes(s) && q.out > q.n * .08) bad.push(at + `you are out of the picture ${q.out} of ${q.n}`); } // a slow phone
  B.root.removeFromParent(); assert.deepEqual(bad, []);
});
test('nobody big before you: the film stands exactly where it always stood', async () => {
  await beasts.load('nian'); const B = beasts.make('nian', 1, { hue: 'plain' }); for (let i = 0; i < 300 && !B.body; i++) { beasts.update(1 / 30, i / 30, new THREE.PerspectiveCamera()); await new Promise(r => setTimeout(r, 5)); } assert.equal(cast(B, 64, 4.8, 844 / 390, false).most, 0);
});
test('no name is made twice inside the fight: the second one would silently take the place of the first', () => {
  const n = {}; for (const [, k] of readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8').matchAll(/^  (?:async )?function (\w+)\(/gm)) n[k] = (n[k] || 0) + 1; assert.deepEqual(Object.keys(n).filter(k => n[k] > 1), []);
});
test('the fight gives the film the bodies of its giants, and the lens looks again right before the picture', () => { assert.match(readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), /guard\('beasts'[^]*combat\?\.outside\?\.\(\);[^\n]*w\.render\(dt\)/); assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /createFilm\(\{[^\n]*body: e => view\.giants\.body\(e\)/); });
