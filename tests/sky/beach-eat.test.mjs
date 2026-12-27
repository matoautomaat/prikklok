// Eating at Coral Beach: every bite takes a real piece, a tap is one bite, holding eats on, nothing is eaten by itself, and a friend sees the same bites.
//   node --test tests/sky/beach-eat.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createCamera } from '../../web/sky/camera.js';
import * as E from '../../web/sky/echo/beach/eat.js';
import { cleanDoing } from '../../web/sky/echo/mates_say.js';
import { NAMES, bake } from '../../web/sky/echo/lands_sound.js';
const DT = 1 / 60;
function size(g) { // how much there is of it: the volume inside its skin
  const p = g.attributes.position, i = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let v = 0; for (let k = 0; k < i.length; k += 3) { a.fromBufferAttribute(p, i[k]); b.fromBufferAttribute(p, i[k + 1]); c.fromBufferAttribute(p, i[k + 2]); v += a.dot(b.cross(c)) / 6; } return v;
}
function stand(o = {}) { const heard = [], scene = new THREE.Group(), A = E.createEating({ scene, mat: new THREE.MeshBasicMaterial(), sound: n => heard.push(n), ...o }); return { A, scene, heard }; }

test('six to eight bites for a cone, one for each piece of the skewer, and each one really takes something away', () => {
  for (const k of E.FOODS) { const n = E.stepsOf(k); assert.ok(k === 'stick' ? n === 5 : n >= 6 && n <= 8); let was = Infinity, wide = 0; for (let i = 0; i < n; i++) { const g = E.shapeOf(k, i), v = size(g); assert.ok(g.index.count / 3 < 1300, `${k} ${i}: ${g.index.count / 3} triangles`); assert.ok([...g.attributes.position.array, ...g.attributes.normal.array].every(Number.isFinite)); assert.ok(v > 0, `${k} ${i} is inside out: ${v}`); assert.ok(v < was * .97, `${k} after ${i}: ${v} of ${was}`); was = v; wide = Math.max(wide, g.boundingSphere.radius); } assert.equal(E.shapeOf(k, n), null); assert.ok(wide < .3); }
});
test('the three flavours do not look the same', () => { const c = E.FOODS.slice(0, 3).map(k => { const a = E.shapeOf(k).attributes.color.array, s = [0, 0, 0]; for (let i = 0; i < a.length; i++) s[i % 3] += a[i] / (a.length / 3); return s; }); for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(Math.hypot(...c[a].map((v, i) => v - c[b][i])) > .15); });
test('one tap is one bite; tapping wildly does not eat faster than you can see; nothing goes by itself', () => {
  const { A, heard } = stand(), M = A.mouthful(); M.take('ice0'); for (let i = 0; i < 60 * 200; i++) M.step(DT); assert.equal(M.n, 0); assert.equal(M.left, 1);
  assert.equal(M.bite(), true); assert.equal(M.bite(), false); let at = 0; for (let i = 0; i < 60; i++) { M.step(DT); if (M.n && !at) at = i * DT; } assert.equal(M.n, 1); assert.ok(at > .25 && at < .5); assert.deepEqual(heard, ['lick']);
});
test('holding eats on to the end: the last bites crunch, hearts and sparkle once, and then the hands are empty', () => {
  for (const k of E.FOODS) { let ends = 0; const { A, heard, scene } = stand(), M = A.mouthful({ done: () => ends++ }); M.take(k); let t = 0; while (M.food && t < 20) { M.bite(true); M.step(DT); A.update(DT); t += DT; } assert.ok(t > 4 && t < 9, `${k} ${t}`); assert.equal(ends, 1); assert.equal(A.hearts.visible, true); assert.equal(heard.at(-1), 'yum'); assert.equal(heard.filter(n => n !== 'yum').length, E.stepsOf(k)); assert.equal(heard.includes('crunch'), k !== 'stick'); assert.ok(!scene.children.includes(M.mesh));
    for (let i = 0; i < 60; i++) { M.step(DT); A.update(DT); } assert.ok(A.many > 4, 'the cool sparkle'); for (let i = 0; i < 60 * 3; i++) { M.step(DT); A.update(DT); } assert.equal(A.many, 0); assert.equal(A.bits.visible || A.hearts.visible, false, 'nothing to draw any more'); assert.equal(M.face, ''); A.dispose(); }
});
test('it drips in the sun when you wait long, not at night, and never a skewer', () => {
  const drops = (k, sun) => { const { A } = stand({ sunny: () => sun }), M = A.mouthful(); M.take(k); let n = 0, was = 0; for (let i = 0; i < 60 * 40; i++) { M.step(DT); A.update(DT); if (i < E.WARM * 60 - 2) assert.equal(A.many, 0); if (A.many > was) n++; was = A.many; } assert.equal(M.n, 0, 'only a drop, you lose nothing'); return n; };
  assert.ok(drops('ice1', true) >= 5); assert.equal(drops('ice1', false), 0); assert.equal(drops('stick', true), 0);
});
test('the word for friends goes over the line and comes back the same; older words and nonsense do no harm', () => {
  for (const rest of ['', 'lie', 'sit']) for (const k of E.FOODS) for (let n = 0; n < E.stepsOf(k); n++) { const w = E.sayOf(rest, k, n); assert.equal(cleanDoing([w, '', 5]).what, w); assert.deepEqual(E.heardOf(w), { rest, food: k, n }); }
  assert.equal(E.sayOf('lie', '', 0), 'beach.lie'); assert.deepEqual(E.heardOf('beach.lie'), { rest: 'lie', food: '', n: 0 }); assert.equal(E.sayOf('', 'ice2', 0), 'beach.ice2'); assert.equal(E.heardOf('beach.stick.7').n, 4);
  for (const w of ['', undefined, 'bench', 'beach', 'beach.', 'beach.ice9', 'beach.ice1.99', 'beach.lie.x']) assert.deepEqual(E.heardOf(w), { rest: '', food: '', n: 0 }, String(w));
});
test('the food of somebody who went away does not stay hanging in the air', () => { const { A } = stand(), M = A.mouthful(); M.take('ice0'); M.mesh.visible = true; M.step(DT); A.update(DT); assert.ok(M.mesh.visible); for (let i = 0; i < 40; i++) A.update(DT); assert.equal(M.mesh.visible, false); });
test('the sounds are there, soft and short, and the words in both languages', () => {
  for (const n of ['lick', 'crunch', 'munch', 'yum']) { assert.ok(NAMES.includes(n)); const it = bake(n); let r; while (!(r = it.next()).done); assert.ok(r.value.length / 32000 < .8); assert.ok(r.value.every(Number.isFinite)); assert.ok(r.value.some(v => Math.abs(v) > .5)); }
  for (const k of ['eat', 'sit', 'yum', 'light']) assert.ok(E.WORDS[k][0] && /[\u4e00-\u9fff]/.test(E.WORDS[k][1]), k);
});
test('the lens comes near within 1.2 s while you eat, does not jump, leaves your turning alone, and is back 1.2 s after you walk', () => {
  for (const [aspect, sit] of [[844 / 390, false], [844 / 390, true], [390 / 844, false]]) {
    const cam = createCamera(new THREE.PerspectiveCamera(50, aspect, .1, 500)), N = E.createNear(), p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {} }, L = { C: null, snap: true }; let was = null, wasY = 0;
    const run = (sec, o) => { for (let i = 0; i < sec * 60; i++) { N.step(DT, { biting: false, food: true, sit, away: false, ...o }, cam.now.dist); cam.view = N.view; if (o.away) { p.vz = 3; p.z += p.vz * DT; } cam.follow(p, DT, L); L.snap = false; const d = cam.now.dist, y = cam.now.look; if (was !== null) { assert.ok(Math.abs(d - was) < .25, `a jump of ${d - was}`); assert.ok(Math.abs(y - wasY) < .08, `a jump up or down of ${y - wasY}`); } was = d; wasY = y; } return was; };
    const far = run(4, {}), yaw = cam.yaw; assert.equal(N.view, null, 'only holding it changes nothing'); assert.ok(far > 5);
    const in_ = run(1.2, { biting: true }); assert.ok(in_ < 2.7 + .05 * far, `after 1.2 s ${in_}`); assert.equal(cam.yaw, yaw);
    assert.ok(run(3, {}) < 2.8, 'between two bites it stays'); const out = run(1.2, { away: true }); assert.ok(out > far * .92, `walking ${out} of ${far}`); run(2, { away: true }); assert.equal(N.view, null);
    p.vz = 0; run(2, {}); run(2, { biting: true }); run(1.5, { food: false }); assert.ok(N.view?.dist, 'you see the Yum'); run(3, { food: false }); assert.equal(N.view, null, 'and then it goes back');
  }
});
