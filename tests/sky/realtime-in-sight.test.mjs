// Who steps out of the picture in a fight, and that you never do yourself; and the second animal of a group on an upright phone.
// node --test tests/sky/realtime-in-sight.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { inTheWay } from '../../web/sky/aside.js';
import { createCamera } from '../../web/sky/camera.js';
import { combatFraming } from '../../web/sky/combat/framing.js';
import { createFightLens } from '../../web/sky/combat/fight_lens.js';
import { play, rulesOf, GROUPS } from './tools/hunt-brain.mjs';

test('you yourself stay in the picture, however far ahead your opponent stands', () => {
  const me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 4, z: -8 };
  for (const d of [1, 2, 3, 5, 8, 14]) for (const x of [-2, 0, 2]) for (const was of [false, true]) assert.equal(inTheWay({ ...me }, eye, me, { x, y: 0, z: d }, was), false, `${d} m, ${x}`);
  assert.equal(inTheWay({ x: .1, y: .8, z: .1 }, eye, me, { x: 0, y: 0, z: 5 }), false, 'also in a jump');
});
test('somebody else in that line does step out, also behind you', () => {
  const me = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 4, z: -8 }, foe = { x: 0, y: 0, z: 5 };
  assert.ok(inTheWay({ x: 0, y: 0, z: -3 }, eye, me, null)); assert.ok(inTheWay({ x: .2, y: 0, z: 2 }, eye, me, foe)); assert.ok(!inTheWay({ x: 4, y: 0, z: 2 }, eye, me, foe));
});
test('two animals and a phone held upright: the second one is in the picture nearly all the time, and the first always', () => {
  const DT = 1 / 60; let one = 0, two = 0, n = 0;
  for (let seed = 0; seed < 24; seed++) {
    let r = seed * 7919 + 1; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, C = { near: () => [], ground: () => 0 }, camera = new PerspectiveCamera(50, 390 / 844, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
    const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, E = [0, 1].map(i => ({ id: 'e' + i, species: 'mosso', hp: 1, y: 0, yaw: 0, a: rnd() * 6.28, d: 1.6 + rnd() * 2.6, w: (rnd() - .5) * .7, x: 0, z: 0 })), F = { player: me, enemies: E, primary: E[0], target: E[0] };
    const walk = () => { for (const e of E) { e.a += e.w * DT; e.x = Math.sin(e.a) * e.d; e.z = Math.cos(e.a) * e.d; } }; walk(); cam.yaw = E[0].a; cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = E[0].a; lens.begin(0);
    for (let i = 0; i < 420; i++) { walk(); lens.step(DT, { me, F, turned: false, touch: true }); cam.view = view; cam.follow(me, DT, { C, still: true }); if (i < 90) continue; camera.updateMatrixWorld(true); n++; const at = e => { const v = new Vector3(e.x, .5, e.z).project(camera); return Math.abs(v.x) < .95 && Math.abs(v.y) < .95; }; one += at(E[0]); two += at(E[1]); }
  }
  assert.ok(one / n > .985, 'the one you fight: ' + (one / n).toFixed(3)); assert.ok(two / n > .94, 'the second: ' + (two / n).toFixed(3)); // it was .79
});
test('whole fights with groups by the real rules, a phone held upright: the others are in the picture, above all who strikes', async () => {
  // a program plays, not a person; no land in the way. Before: the others 56 %, who strikes 67 % (24 fights). The one you fight: 97.2 % before the smart dodge, 96.9 % with it (it goes to the side more often). Six rows of fights, the same limits: one row alone moves by a hundredth. The walking animals of the scene above are far too kind.
  const DT = 1 / 60, R = { ...await rulesOf() }, v = new Vector3(), sum = { it: [0, 0], rest: [0, 0], blow: [0, 0], turn: [0, 0] }, add = (k, x) => { sum[k][0] += x; sum[k][1]++; }, create = R.createCombat;
  R.createCombat = o => {
    const F = create(o), step = F.step.bind(F), me = F.player, C = { near: () => [], ground: () => 0 }, camera = new PerspectiveCamera(50, 390 / 844, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
    cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = 0; cam.pitch = .3; lens.begin(0); let was = 0;
    F.step = I => {
      const r = step(I); lens.step(DT, { me, F, turned: false, touch: true }); cam.view = view; cam.follow(me, DT, { C, still: true }); camera.updateMatrixWorld(true); add('turn', Math.abs(Math.atan2(Math.sin(cam.yaw - was), Math.cos(cam.yaw - was))) * 60); was = cam.yaw;
      const t = F.target?.hp > 0 ? F.target : F.enemies.find(e => e.hp > 0);
      for (const e of F.enemies) if (e.hp > 0) { v.set(e.x, .5, e.z).project(camera); const ok = +(Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && v.z < 1); if (e === t) add('it', ok); else { if (Math.hypot(e.x - me.x, e.z - me.z) < 7) add('rest', ok); if (e.cue && e.cue.t < e.cue.duration) add('blow', ok); } }
      return r;
    }; return F;
  };
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const n of [2, 3]) for (const l of GROUPS[n]) play(R, l, seed, { team: false, group: true, dodge: .5 });
  const part = k => sum[k][0] / sum[k][1], say = JSON.stringify(Object.fromEntries(Object.keys(sum).map(k => [k, +part(k).toFixed(3)])));
  assert.ok(part('it') > .965, say); assert.ok(part('rest') > .8, say); assert.ok(part('blow') > .9, say); assert.ok(part('turn') < .6, say); // and it does not turn more than it did
});
test('the lens stands aside for a group only, and goes back without a jerk when you walk away from it', () => {
  const DT = 1 / 60, C = { near: () => [], ground: () => 0 }, camera = new PerspectiveCamera(50, 390 / 844, .2, 900), cam = createCamera(camera), view = combatFraming(), lens = createFightLens({ C, cam, camera, view });
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: {}, yaw: 0 }, one = (id, x, z) => ({ id, species: 'mosso', hp: 1, x, y: 0, z, yaw: 0 }), a = one('a', 0, 3), b = one('b', 3, 1), F = { player: me, enemies: [a, b], primary: a, target: a };
  const go = n => { for (let i = 0; i < n; i++) { lens.step(DT, { me, F, turned: true, touch: true }); cam.view = view; cam.follow(me, DT, { C, still: true }); } };
  cam.follow(me, DT, { C, snap: true, still: true }); cam.yaw = 0; lens.begin(0); go(1); for (let i = 0; i < 200; i++) { cam.yaw = 0; go(1); }
  // turned by hand: it waits, also with the step aside
  let most = 0; for (let i = 0; i < 400; i++) { lens.step(DT, { me, F, turned: false, touch: true }); cam.follow(me, DT, { C, still: true }); most = Math.max(most, Math.abs(cam.now.side)); }
  assert.ok(most > .3 && most < 1.2, 'aside: ' + most); let was = cam.now.side, jump = 0; cam.view = null;
  for (let i = 0; i < 120; i++) { cam.follow(me, DT, { C, still: true }); jump = Math.max(jump, Math.abs(cam.now.side - was)); was = cam.now.side; }
  assert.ok(jump < .06, 'a jerk of ' + jump); assert.ok(Math.abs(was) < .01); lens.begin(0); assert.equal(view.slide, 0, 'nothing is left for the next fight');
});
test('what opens by itself lives with the first one, never opens under your feet, and costs nothing when nothing is near', () => {
  const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), w = read('world.js');
  assert.match(w, /h\.sk\.u = m\.sk\.u/, 'the lamps on the quay follow the evening of the ship'); assert.match(w, /h\.color = m\.color/, 'a straw figure still takes a colour');
  assert.match(w, /thin\(dissolve\(h, false, veiled\), '2\.2', '4\.6', veiled, true\)/); assert.match(w, /above \? ' && uFloor\.x \+ hn \*/, 'only what is above the floor');
  assert.match(w, /loose\.clear\(\)/, 'gone with the land'); assert.match(read('herd.js'), /open && !P\.solid && d - r < \(r < 2\.5 \? 3\.6 : 1\.4\)/); assert.match(read('echo/berth.js'), /w\.opens\?\.\(port\.group, port\.signs\)/);
});
