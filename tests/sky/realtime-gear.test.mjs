// How weapons and shields sit on the body, measured on the shipping figures as they are drawn (skin included), for all of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { armory } from '../../web/sky/combat/view_carry.js';
import { createPose } from '../../web/sky/combat/view_pose.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createPeople, PEOPLE } = await import('../../web/sky/people.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const actors = await createPeople(new T.Scene(), { toon, tier: 'low', U: { wind: { value: new T.Vector3() } } });
const V = (...a) => new T.Vector3(...a);
const families = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book', 'wand'];
const cuts = [null, .083, .1, .166];

async function person(who) {
  const c = actors.make('gear-' + who, { who }, { me: true });
  for (let i = 0; i < 3; i++) await Promise.all(c.pics.map(p => p.ready));
  assert.equal(c.who, who); return c;
}
function stand(c, stats, fight = false) {
  const gear = armory(c), pose = createPose(), extra = { yaw: 0 }, dt = 1 / 60;
  const player = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: { kind: 'box', cy: 0 } }, hero = { dodge: 0, action: null };
  const F = fight ? { player, hero, target: { x: 0, y: 0, z: 2, hp: 50 } } : null; let t = 1, main;
  const tick = (n = 1, each) => { for (let i = 0; i < n; i++) { extra.yaw = 0; pose.pose(F, extra, dt, { stats }); actors.pose(c, player, player.x, player.y, player.z, 0, dt, t += dt, extra); main = gear.update(F, { stats }, t); player.z += player.vz * dt; c.root.updateMatrixWorld(true); each?.(main); } return main; };
  return { tick, player, hero, extra, gear };
}
// Skinned points of the body, with the bone that moves each most, in the axes of `frame`
function skin(c, frame, keep) {
  const inv = frame.matrixWorld.clone().invert(), m = c.body, g = m.geometry.attributes, out = []; m.skeleton.update();
  for (let i = 0; i < g.position.count; i++) {
    let k = 0; for (let q = 1; q < 4; q++) if (g.skinWeight.getComponent(i, q) > g.skinWeight.getComponent(i, k)) k = q;
    const name = m.skeleton.bones[g.skinIndex.getComponent(i, k)].name; if (keep.test(name)) out.push(m.getVertexPosition(i, V()).applyMatrix4(m.matrixWorld).applyMatrix4(inv));
  }
  return out;
}
const vertices = (m, frame) => { const M = frame.matrixWorld.clone().invert().multiply(m.matrixWorld), a = m.geometry.attributes.position, out = []; for (let i = 0; i < a.count; i++) out.push(V().fromBufferAttribute(a, i).applyMatrix4(M)); return out; };
const named = (c, name) => { const out = []; c.root.traverse(o => { if (o.name === 'combat-' + name && o.visible) out.push(o); }); return out; };
const axis = (m, x, y, z) => V(x, y, z).transformDirection(m.matrixWorld);

for (const who of Object.keys(PEOPLE)) {
  test(who + ' · in guard the shield is on the forearm, outside it, facing away from the body', async () => {
    const c = await person(who), s = stand(c, { family: 'sword', shield: true }, true); s.tick(50);
    const [m] = named(c, 'shield'); assert.equal(m.parent, c.bones.forearm_l);
    const face = axis(m, 0, 0, 1), at = m.getWorldPosition(V()), chest = c.bones.chest.getWorldPosition(V());
    assert.ok(face.z > .8, 'looks forward: ' + face.z); assert.ok(face.dot(at.clone().sub(chest)) > .15, 'away from the chest');
    assert.ok(at.y > chest.y - .3 && at.y < chest.y + .25 && Math.abs(at.x) < .3, 'before the body: ' + at.toArray());
    const along = axis(c.bones.forearm_l, .6428, -.766, 0); assert.ok(Math.abs(face.dot(along)) < 1e-4, 'flat along the forearm');
    // no part of the forearm comes through the painted side
    const through = skin(c, m, /^(forearm|hand)_l$/).filter(p => Math.abs(p.x) < .2 && Math.abs(p.y) < .2 && p.z > .045);
    assert.equal(through.length, 0); s.gear.dispose();
  });

  test(who + ' · the grip lies in the closed fist, the edge goes first', async () => {
    const c = await person(who);
    for (const family of ['sword', 'katana', 'greatsword', 'dual', 'hammer', 'spear', 'staff', 'wand']) {
      const s = stand(c, { family }, true); s.tick(50);
      for (const m of named(c, family)) {
        // the middle between the curled fingers and the line of the hand is where a handle can lie
        const side = m.parent.name.slice(-1), hand = m.parent; assert.equal(hand, c.bones['hand_' + side]);
        const P = skin(c, hand, new RegExp('^fingers_' + side)), f = P.reduce((a, p) => a.add(p), V()).divideScalar(P.length), d = V(side === 'l' ? .6428 : -.6428, -.766, 0);
        const hollow = f.clone().add(d.clone().multiplyScalar(f.dot(d))).multiplyScalar(.5), line = V(0, 1, 0).applyQuaternion(m.quaternion), off = hollow.sub(m.position); off.addScaledVector(line, -off.dot(line));
        assert.ok(off.length() < .02, `${family} ${side}: ${off.length()}`);
      }
      if (family === 'sword' || family === 'katana') for (let combo = 1; combo <= 3; combo++) {
        s.hero.action = { kind: 'swing', combo, t: 0, contact: cuts[combo], duration: .4, yaw: 0 }; let was, best = -1;
        for (let i = 0; i < 14; i++) { s.hero.action.t += 1 / 60; const m = s.tick(), tip = V(0, 1, 0).applyMatrix4(m.matrixWorld), Y = axis(m, 0, 1, 0);
          if (was && Math.abs(s.hero.action.t - cuts[combo]) < .02) { const v = tip.clone().sub(was); v.addScaledVector(Y, -v.dot(Y)).normalize(); best = Math.max(best, v.dot(axis(m, 1, 0, 0))); } was = tip; }
        assert.ok(best > .7, `${family} ${combo}: ${best}`); s.hero.action = null; s.tick(30);
      }
      s.gear.dispose();
    }
  });

  test(who + ' · at rest everything lies outside torso and thighs', async () => {
    const c = await person(who), hips = c.bones.hips, chest = c.bones.chest;
    for (const family of families) for (const vz of [0, 1.7]) {
      const s = stand(c, { family, shield: true }); s.player.vz = vz; s.tick(70);
      const body = { h: skin(c, hips, /^(hips|spine|chest|thigh_[lr])$/), c: skin(c, chest, /^(hips|spine|chest|thigh_[lr])$/) };
      const outside = (m, back) => { let worst = 9; for (const v of vertices(m, back ? chest : hips)) for (const p of body[back ? 'c' : 'h']) {
        if (Math.abs(p.y - v.y) > .025) continue;
        if (back) { if (Math.abs(p.x - v.x) < .025) worst = Math.min(worst, p.z - v.z); } else if (Math.abs(p.z - v.z) < .025 && p.x * v.x > 0) worst = Math.min(worst, Math.abs(v.x) - Math.abs(p.x)); } return worst; };
      const items = family === 'gauntlets' ? [] : ['greatsword', 'spear', 'staff', 'hammer', 'bow'].includes(family) ? named(c, family) : family === 'book' ? named(c, 'book-shut') : [...named(c, family), ...named(c, 'scabbard')];
      if (family !== 'gauntlets') assert.ok(items.length, family);
      for (const m of items) { const d = outside(m, m.parent === chest); assert.ok(d > -.012, `${family} ${m.name} ${m.parent.name} speed ${vz}: ${d}`); }
      if (family === 'dual') { assert.equal(named(c, 'dual').length, 2); assert.equal(named(c, 'shield').length, 0); }
      else if (family !== 'gauntlets') { const [m] = named(c, 'shield'); assert.equal(m.parent, chest, 'on the back, not on the arm (the owner, 25-12)'); assert.ok(axis(m, 0, 0, 1).z < -.7, 'looks backwards: ' + axis(m, 0, 0, 1).z); assert.ok(axis(m, 0, 1, 0).y > .75 && Math.abs(axis(m, 0, 1, 0).x) < .15, 'upright'); assert.ok(outside(m, true) > -.012, 'shield ' + outside(m, true)); }
      s.gear.dispose();
    }
  });

  test(who + ' · on a seat nothing sticks out, and it comes back', async () => {
    const c = await person(who), s = stand(c, { family: 'sword', shield: true }); s.tick(20); assert.equal(named(c, 'sword').length, 1);
    const pose = s.extra; pose.anim = 'sit'; for (let i = 0; i < 40; i++) { pose.anim = 'sit'; s.tick(); }
    for (const n of ['sword', 'scabbard', 'shield']) assert.equal(named(c, n).length, 0, n);
    delete pose.anim; s.tick(60); for (const n of ['sword', 'scabbard', 'shield']) assert.equal(named(c, n).length, 1, n);
    s.gear.dispose(); assert.equal(named(c, 'sword').length + named(c, 'scabbard').length + named(c, 'shield').length, 0);
  });
}
