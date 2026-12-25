// Both hands on a two-handed weapon, for everybody you can play: in every picture of standing, walking, running, dodging and the
// three blows the hollow of each fist lies on the shaft, and the weapon stays above the ground and out of hair and umbrella. Real bones and real shapes, no screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';

const real = globalThis.fetch;
globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(String(u).split('?')[0]))) : real(u));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { createPeople, PEOPLE } = await import('../../web/sky/people.js'), { armory } = await import('../../web/sky/combat/view_carry.js'), { createPose } = await import('../../web/sky/combat/view_pose.js');
const { AT, both, HAND } = await import('../../web/sky/combat/view_hold.js'), { stance } = await import('../../web/sky/combat/view_stance.js'), { weapon } = await import('../../web/sky/combat/view_gear.js');
const V = (...a) => new T.Vector3(...a), mat = () => { const m = new T.MeshBasicMaterial(), c = m.clone.bind(m); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new T.Vector4() } } }; return q; }; return m; };
const P = await createPeople(new T.Scene(), { toon: mat, tier: 'low', U: { wind: { value: V(1, 0, .3) } } }), CUT = [null, [.083, .32], [.1, .34], [.166, .48]], dt = 1 / 60;

async function film(who, kind, see) {
  const c = P.make(who + kind, { who }, { me: true }); for (let k = 0; k < 3; k++) await Promise.all(c.pics.map(p => p.ready));
  const gear = armory(c), pose = createPose(), X = {}, stats = { family: kind, shield: false, tint: '#45c7e0', shieldTint: '#d86a4a' }, hero = { dodge: 0, action: null, flight: null }; let t = 1;
  const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: { kind: 'box', cy: 0 } }, F = { player: p, hero, target: { x: 0, y: 0, z: 2, hp: 9 }, enemies: [] };
  const go = name => { X.yaw = 0; pose.pose(F, X, dt, { stats }); P.pose(c, p, p.x, p.y, p.z, 0, dt, t += dt, X); const m = gear.update(F, { stats }, t, dt); p.z += p.vz * dt; if (name) { c.root.updateMatrixWorld(true); see(name, c, m, hero); } };
  for (let i = 0; i < 40; i++) go(); for (let i = 0; i < 6; i++) go('stands');
  for (const [v, n] of [[1.7, 'walks'], [6, 'runs']]) { p.vz = v; for (let i = 0; i < 40; i++) go(i > 15 && n); } p.vz = 0; for (let i = 0; i < 20; i++) go();
  for (let k = 1; k <= 3; k++) { const [contact, duration] = CUT[k], a = hero.action = { kind: 'swing', combo: k, t: 0, contact, duration, yaw: 0 }; while (a.t < duration - .002) { a.t = a.t < contact - 1e-6 ? Math.min(contact, a.t + dt) : Math.min(duration - .001, a.t + dt); go(`blow ${k}`); } }
  hero.action = null; for (let i = 0; i < 9; i++) { hero.dodge = .28 - i * dt; hero.direction = 0; p.vz = 7; go('dodges'); }
  gear.dispose();
}

test('two hands on every two-handed weapon, in every picture, for men and women, short and tall', async () => {
  let n = 0; const mine = ['r', 'l'].map(s => [s, V(s === 'r' ? -.026 : .026, -.0655, -.001)]);
  for (const who of Object.keys(PEOPLE)) for (const kind of Object.keys(AT)) {
    const g = weapon(kind, '#45c7e0').geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox, a = V(), b = V(), q = V(), h = V(), L = new T.Line3();
    await film(who, kind, (name, c, m) => {
      L.set(a.set(0, min.y, 0).applyMatrix4(m.matrixWorld), b.set(0, max.y, 0).applyMatrix4(m.matrixWorld)); n++;
      for (const [s, hollow] of mine) { L.closestPointToPoint(h.copy(hollow).applyMatrix4(c.bones['hand_' + s].matrixWorld), true, q); const d = q.distanceTo(h); assert.ok(d < .02, `${who} ${kind} ${name}: hand ${s} is ${(d * 100).toFixed(1)} cm beside the grip`); }
      assert.ok(Math.min(a.y, b.y) - c.root.position.y > .005, `${who} ${kind} ${name}: through the ground`);
      for (const o of [c.hair, c.umb]) { if (!o?.isMesh || !o.visible) continue; if (o.isSkinnedMesh) o.skeleton.update(); let in_ = 0; for (let v = 0, P = o.geometry.attributes.position; v < P.count; v += 2) { o.getVertexPosition(v, h).applyMatrix4(o.matrixWorld); L.closestPointToPoint(h, true, q); in_ += q.distanceTo(h) < .01; } assert.ok(in_ < (o === c.hair ? 10 : 1), `${who} ${kind} ${name}: through ${o.name}, ${in_} points`); } // one loose lock that swings against it (long hair, 1 to 2 % of it) is allowed, the umbrella never
    });
  }
  assert.ok(n > 3000, `${n} pictures`);
});
test('one hand stays one hand: a sword, two swords and a fist take no second hand on the same grip', () => { for (const k of ['sword', 'dual', 'gauntlets', 'bow', 'book', 'shield']) assert.equal(both(k), false, k); for (const k of Object.keys(AT)) assert.ok(HAND[k], k); });
test('every blow lands at the moment of the rules, and comes back to rest', () => {
  for (const [k, sh] of [['sword'], ['sword', true], ['greatsword'], ['katana'], ['hammer'], ['staff'], ['spear'], ['dual'], ['gauntlets']]) {
    const s = stance(k, sh); const blows = s.cuts.filter(Boolean); assert.equal(blows.length, 3, k);
    for (const c of blows) { assert.ok(c.some(r => r[0] === 1), `${k}: no row at the contact`); assert.equal(c[c.length - 1][0], 3.6, k); for (let i = 1; i < c.length; i++) assert.ok(c[i][0] > c[i - 1][0], k); for (const r of c) assert.ok(r.every(Number.isFinite), k); }
  }
});
test('the picture of a weapon stays light, and a bow still ends with its string', () => {
  for (const k of ['sword', 'katana', 'greatsword', 'dual', 'spear', 'staff', 'hammer', 'bow', 'gauntlets', 'shield', 'book']) { const m = weapon(k, '#45c7e0'), P = m.geometry.attributes.position; assert.ok(P.count / 3 < 1500, `${k} ${P.count / 3}`); assert.ok(P.array.every(Number.isFinite), k); if (k === 'bow') for (let i = P.count - 18; i < P.count; i++) assert.ok(Math.abs(P.getZ(i) + .19) < .02 && Math.abs(P.getX(i)) < .02, 'string'); }
});
