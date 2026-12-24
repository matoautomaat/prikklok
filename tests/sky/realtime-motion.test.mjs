// Exercise the actual character hierarchy, terrain adjustment and action layer.
// Measure the blade and the soles after skin transforms instead of testing key data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { SHAFT } from '../../web/sky/moves.js';
import { createPose } from '../../web/sky/combat/view_pose.js';
import { TIMING } from '../../web/sky/combat/rt_hero.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width:4, height:4, close() {} });
const { createPeople, PEOPLE } = await import('../../web/sky/people.js');
function toon() {
  const m = new T.MeshBasicMaterial();
  m.sk = { u:{ skQ:{ value:new T.Vector4() } } };
  m.clone = toon;
  return m;
}
const actors = await createPeople(new T.Scene(), { toon, tier:'low', U:{ wind:{ value:new T.Vector3() } } });
const tip = new T.Vector3(...SHAFT.dir).normalize().add(new T.Vector3(...SHAFT.at));
const cuts = [null, [.083,.32], [.1,.34], [.166,.48]];

async function fighter(who = 'lan') {
  const c = actors.make('courier', { who }, { me:true });
  for (let i=0; i<3; i++) await Promise.all(c.pics.map(p => p.ready));
  assert.equal(c.who, who);
  const player = { x:0, y:0, z:0, yaw:0, vx:0, vy:0, vz:0, ground:{kind:'box', cy:0} };
  const pose = createPose(), extra = {}, hero = { dodge:0, action:null };
  const f = { player, hero, target:{ x:0, y:0, z:2, hp:50 } };
  let t = 0;
  function tick(dt = 1/60, alpha = 1) {
    extra.yaw = player.yaw;
    pose.pose(f, extra, dt, { stats:{ family:'sword' }, alpha });
    actors.pose(c, player, 0, 0, 0, extra.yaw, dt, t += dt, extra);
    const at = k => c.bones[k].getWorldPosition(new T.Vector3());
    return {
      point:tip.clone().applyMatrix4(c.bones.hand_r.matrixWorld),
      l:at('toe_l'), r:at('toe_r'), waist:at('hips'), palm:at('hand_l'), yaw:extra.yaw,
    };
  }
  function attack(combo, speed = 1) {
    const [contact,duration] = cuts[combo];
    hero.action = { kind:'swing', combo, t:0, duration:duration/speed, contact:contact/speed, yaw:0 };
    return hero.action;
  }
  for (let i=0; i<30; i++) tick();
  return { tick, pose, attack, hero, player, extra, dispose() {
    pose.pose(null, extra, 1/60);
    assert.ok(!extra.body && !extra.look);
    actors.remove('courier');
  } };
}

for (const who of Object.keys(PEOPLE)) test(who + ' · planted combo carries each cut into the next with no hit-stop jump', async () => {
  const { tick, pose, attack, hero, dispose } = await fighter(who);
  let prev = tick(), largestStep = 0;
  const stance = prev;
  for (const combo of [1,2,3]) {
    const a = attack(combo);
    let impact = false;
    while ((a.t += 1/60) < a.duration) {
      const cur = tick();
      largestStep = Math.max(largestStep, prev.point.distanceTo(cur.point));
      for (const foot of ['l','r']) {
        assert.ok(Math.abs(cur[foot].y - stance[foot].y) < .024, 'ankles keep terrain contact');
        assert.ok(cur[foot].distanceTo(stance[foot]) < .058, 'feet stay under the stroke');
      }
      if (!impact && a.t + 1e-8 >= a.contact) {
        assert.ok(Math.abs(cur.point.x) < .23 && cur.point.z > 1.48, 'strike reaches the centre at contact');
        pose.hit(); impact = true;
      }
      if (combo === 3 && a.t > .089 && a.t < .105) assert.ok(cur.point.y > 2.2, 'overhead wind-up');
      if (combo === 3 && a.t > .24 && a.t < .26) assert.ok(cur.waist.y < stance.waist.y - .1, 'knees absorb the landing');
      prev = cur;
    }
    if (combo < 3) assert.ok((combo === 1 ? 1 : -1) * prev.point.x > .74, 'recover on opposite side');
    hero.action = null;
    prev = tick();
  }
  assert.ok(largestStep < 1.05, 'maximum 60 Hz blade displacement was ' + largestStep);
  dispose();
});

test('interpolates between simulation ticks and honours accelerated contact', async () => {
  const { tick, attack, dispose } = await fighter();
  const a = attack(1, 1.245);
  a.t = 3/60;
  const x = tick(1/120, 0), y = tick(1/120, .5), z = tick(1/120, 1);
  assert.ok(y.point.x > x.point.x + .05 && y.point.x < z.point.x - .05);
  a.t = a.contact;
  const cur = tick();
  assert.ok(Math.abs(cur.point.x) < .2 && cur.point.z > 1.5);
  dispose();
});

test('a dodge cancel blends into a low slide, turns through the short arc and releases into a cast', async () => {
  const { tick, hero, player, pose, attack, dispose } = await fighter();
  const stance = tick(), a = attack(1);
  for (let i=0; i<6; i++) { a.t += 1/60; tick(); }
  hero.action = null;
  hero.direction = player.yaw = -Math.PI * .83;
  let previous = 0, lowest = Infinity;
  for (let i=0; i<17; i++) {
    hero.dodge = TIMING.dodge - i/60;
    const frame = tick();
    assert.ok(Math.abs(frame.yaw-previous) <= .31);
    previous = frame.yaw;
    lowest = Math.min(lowest,frame.waist.y);
  }
  assert.ok(Math.abs(previous-player.yaw) < .08);
  assert.ok(lowest < stance.waist.y - .16);
  hero.action = { kind:'channel', skill:1, duration:1, contact:.11, t:0, yaw:hero.direction };
  hero.dodge = 0;
  for (let i=0; i<9; i++) { hero.action.t += 1/60; tick(); }
  const held = tick().palm;
  pose.hurt();
  let bend = 0;
  for (let i=0; i<18; i++) bend = Math.max(bend, tick().palm.distanceTo(held));
  assert.ok(bend > .04);
  assert.ok(tick().palm.distanceTo(held) < .035);
  dispose();
});

test('damage and the blade meet on the same picture even just after a step boundary', async () => {
  const { tick, attack, dispose } = await fighter();
  const a = attack(1);
  for (let i=1; i<=5; i++) {
    a.t = i/60; a.pulses = i === 5 ? 1 : 0;
    const { point } = tick(1/60, .01);
    if (i === 5) assert.ok(Math.abs(point.x) < .23 && point.z > 1.48);
  }
  dispose();
});
