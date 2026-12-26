// Two hands (view_arms.js, view_carry.js), measured on the shipping figures as they are drawn: a hand that holds something is on its
// grip through the whole chain, both swords cut and reach on the moment the rules let them land, and a shield never lies in the body.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { armory, FIST } from '../../web/sky/combat/view_carry.js';
import { createPose } from '../../web/sky/combat/view_pose.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople, PEOPLE } = await import('../../web/sky/people.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const actors = await createPeople(new T.Scene(), { toon, tier: 'low', U: { wind: { value: new T.Vector3() } } }), V = (...a) => new T.Vector3(...a), CUT = [0, [.083, .32], [.1, .34], [.166, .48]];
async function person(who) { const c = actors.make('two-' + who, { who }, { me: true }); for (let i = 0; i < 3; i++) await Promise.all(c.pics.map(p => p.ready)); return c; }
function stand(c, stats) {
  const gear = armory(c), pose = createPose(), extra = { yaw: 0 }, dt = 1 / 60, player = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: { kind: 'box', cy: 0 } }, hero = { dodge: 0, action: null }, F = { player, hero, target: { x: 0, y: 0, z: 2, hp: 50 } }; let t = 1, main;
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { extra.yaw = 0; pose.pose(F, extra, dt, { stats }); actors.pose(c, player, 0, 0, player.z, extra.yaw, dt, t += dt, extra); main = gear.update(F, { stats }, t); player.z += player.vz * dt; c.root.updateMatrixWorld(true); } return main; };
  // one blow of the chain, a look at every picture; the contact always falls on a picture, as in the game
  const blow = (combo, look) => { const [contact, duration] = CUT[combo], a = hero.action = { kind: 'swing', combo, t: 0, contact, duration, yaw: 0 }; let done = false; for (let was = 0; was < duration - 1e-6;) { a.t = Math.min(duration, was + dt); const now = !done && a.t >= contact; if (now) { a.t = contact; done = true; } tick(); look?.(a, now, main); if (now) pose.hit(.05); was = a.t; } };
  return { tick, blow, player, hero, gear, pose, extra };
}
const mid = (c, s) => c.bones['hand_' + s].localToWorld(V(FIST.x * (s === 'r' ? 1 : -1), FIST.y, FIST.z)); // the hollow of the fist
const off = (m, p) => { const a = m.localToWorld(V(0, -.14, 0)), b = m.localToWorld(V(0, .1, 0)); return new T.Line3(a, b).closestPointToPoint(p, true, V()).distanceTo(p); }; // how far from the handle
const tip = m => m.localToWorld(V(0, m.userData.length, 0));

for (const who of Object.keys(PEOPLE)) {
  test(who + ' · two swords: right, left, both crosswise, both round; every hand on its grip, both blades reach on the moment of contact', async () => {
    const c = await person(who), s = stand(c, { family: 'dual' }); s.tick(50); let far = 0; const turned = [];
    for (const round of [0, 1]) for (const combo of [1, 2, 3]) {
      let most = 0, path = { r: 0, l: 0 }, was = null; s.blow(combo, (a, now, m) => {
        const two = m.userData.twin; assert.ok(two?.visible, 'the left sword is there'); far = Math.max(far, off(m, mid(c, 'r')), off(two, mid(c, 'l')));
        const R = tip(m), L = tip(two); if (was) { path.r += R.distanceTo(was[0]); path.l += L.distanceTo(was[1]); } was = [R, L]; most = Math.max(most, Math.abs(s.extra.yaw));
        if (now) { assert.equal(m.userData.cuts, combo === 1 ? 1 : combo === 2 ? 2 : 3);
          if (combo !== 2) assert.ok(Math.abs(R.x) < .25 && R.z > .9, `${combo} the right point is ahead: ${R.toArray()}`);
          if (combo === 2 || combo === 3 && !round) assert.ok(Math.abs(L.x) < .25 && L.z > .9, `${combo} the left point is ahead: ${L.toArray()}`); }
      });
      assert.ok(path.r > .9 && path.l > .9, `${combo}: neither arm stands still: ${path.r} ${path.l}`); if (combo === 3) turned.push(most);
    }
    assert.ok(far < .012, 'hand to grip: ' + far); assert.ok(turned[0] < .1 && turned[1] > 6, 'the second time round your own axis: ' + turned); s.gear.dispose();
  });

  test(who + ' · a shield in the fight: on the forearm, never in the body, the fist behind it, also in blows, running, sliding and gliding', async () => {
    const c = await person(who), s = stand(c, { family: 'sword', shield: true }); s.tick(50); const body = c.body, A = body.geometry.attributes, names = body.skeleton.bones, pts = []; let checks = 0;
    for (let i = 0; i < A.position.count; i++) { let k = 0; for (let q = 1; q < 4; q++) if (A.skinWeight.getComponent(i, q) > A.skinWeight.getComponent(i, k)) k = q; if (/^(hips|spine|chest|neck|head)$/.test(names[A.skinIndex.getComponent(i, k)].name)) pts.push(i); }
    const look = what => { let m; c.root.traverse(o => { if (o.name === 'combat-shield' && o.visible) m = o; }); assert.ok(m, what); assert.equal(m.parent, c.bones.forearm_l); checks++;
      const inv = m.matrixWorld.clone().invert(), hand = mid(c, 'l').applyMatrix4(inv); assert.ok(hand.z < .02 && Math.hypot(hand.x + .13, hand.y) < .16, `${what}: the fist is behind the shield, at its grip: ${hand.toArray()}`);
      body.skeleton.update(); let n = 0; for (const i of pts) { const p = body.getVertexPosition(i, V()).applyMatrix4(body.matrixWorld).applyMatrix4(inv); if (Math.abs(p.x) < .2 && p.y > -.18 && p.y < .2 && p.z > .02) n++; } assert.equal(n, 0, `${what}: ${n} points of the body are through it`); };
    look('guard'); for (const combo of [1, 2, 3]) s.blow(combo, a => look(`blow ${combo} at ${a.t.toFixed(2)}`)); s.hero.action = null; s.tick(20);
    s.player.vz = 5; for (let i = 0; i < 40; i++) { s.tick(); look('running'); } s.player.vz = 0; s.hero.direction = 0; s.hero.dodge = .26; for (let i = 0; i < 14; i++) { s.hero.dodge -= 1 / 60; s.tick(); look('sliding'); } s.hero.dodge = 0;
    s.player.ground = null; s.hero.flight = 'glide'; s.hero.hover = 2; for (let i = 0; i < 40; i++) { s.tick(); look('gliding'); } assert.ok(checks > 100); s.gear.dispose();
  });
}

test('with both hands on something else the shield stays on the back, and comes to the arm only to be thrown', async () => {
  const c = await person('lan'), where = () => { let m; c.root.traverse(o => { if (o.name === 'combat-shield' && o.visible) m = o; }); return m?.parent.name; };
  for (const family of ['greatsword', 'katana', 'hammer', 'spear', 'staff', 'bow']) { const s = stand(c, { family, shield: true }); s.tick(20); assert.equal(where(), 'chest', family); s.hero.action = { kind: 'cast', skill: 50, t: 0, contact: .3, duration: .7, yaw: 0 }; s.tick(3); assert.equal(where(), 'forearm_l', family); s.hero.action = null; s.hero.thrown = true; s.tick(3); assert.equal(where(), undefined, 'it is on its way'); s.hero.thrown = false; s.tick(3); assert.equal(where(), 'chest'); s.gear.dispose(); }
});
