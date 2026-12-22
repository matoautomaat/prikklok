// WOK WARS without a picture: does every course work, and is it the same course
// on every phone? Run: node --test tests/wok/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/wok/course.js';
import { createRace, newRunner } from '../../web/wok/sim.js';

const race = (seed, level, n = 8) => {
  const rs = Array.from({ length: n }, (_, i) => newRunner('b' + i, { bot: { skill: 0.35 + i * 0.08 } })), W = createRace({ seed, level, runners: rs, countdown: 0 });
  while (W.clock < 300 && rs.some(p => !p.done)) { W.step({}); W.ev.length = 0; }
  return rs;
};
for (const level of [1, 2, 3]) test(`level ${level}: every computer chef reaches the gong`, () => {
  for (const seed of [11, 4100 + level]) for (const p of race(seed, level)) assert.ok(p.done > 30 && p.done < 260, `seed ${seed} ${p.id}: ${p.done}, at ${p.x | 0},${p.z | 0} cp ${p.cp}`);
});
test('one seed gives one course and one race, everywhere', () => {
  const a = makeCourse({ seed: 77, level: 2 }), b = makeCourse({ seed: 77, level: 2 }), c = makeCourse({ seed: 78, level: 2 });
  const print = C => JSON.stringify([C.length, C.solids.map(s => [s.kind, s.look, s.cx, s.cy, s.cz]), C.items.map(i => [i.x, i.z]), C.finish.x]);
  assert.equal(print(a), print(b)); assert.notEqual(print(a), print(c));
  assert.deepEqual(race(5, 1, 3).map(p => p.done), race(5, 1, 3).map(p => p.done));
});
test('six zones in order, with checkpoints that only go forward', () => {
  for (const level of [1, 2, 3]) for (let seed = 1; seed < 30; seed++) {
    const C = makeCourse({ seed, level }), z = C.checkpoints.map(k => k.zone);
    assert.deepEqual([...new Set(z)], [0, 1, 2, 3, 4, 5]); assert.ok(z.every((k, i) => !i || k >= z[i - 1]));
    assert.ok(C.checkpoints.every((k, i) => !i || k.s > C.checkpoints[i - 1].s)); assert.ok(C.finish.s > C.checkpoints.at(-1).s);
  }
});
test('a player who does nothing stays put, and one who runs gets somewhere', () => {
  const p = newRunner('me'), W = createRace({ seed: 3, level: 1, runners: [p], countdown: 0 }), x = p.x;
  for (let i = 0; i < 120; i++) W.step({}); assert.ok(Math.abs(p.x - x) < 0.1 && p.falls === 0);
  const z = p.z; for (let i = 0; i < 60; i++) W.step({ me: { x: 0, z: -1 } }); assert.ok(z - p.z > 4);
});
test('one straight climb: always the same way, never down, the finish on the top', () => {
  for (const level of [1, 2, 3]) for (let seed = 1; seed < 40; seed++) {
    const C = makeCourse({ seed, level }), K = C.checkpoints;
    assert.ok(K.every((k, i) => k.fx === 0 && k.fz === -1 && (!i || (k.z < K[i - 1].z && k.y >= K[i - 1].y))));
    assert.ok(C.finish.y > 85 && C.finish.y >= Math.max(...K.map(k => k.y)), `top ${C.finish.y}`);
    assert.ok(C.solids.every(s => Math.abs(s.x) + (s.kind === 'cyl' ? s.r : s.hx) < 14), 'inside the gorge');
    for (let z = 10; z > C.finish.z; z -= 1) assert.ok(C.level(z - 1) >= C.level(z) - 1e-9);
  }
});
test('when people play together the host decides who gets an ingredient', () => {
  const p = newRunner('me'), W = createRace({ seed: 3, level: 1, runners: [p], countdown: 0 }); W.online = true;
  const it = W.C.items[0]; Object.assign(p, { x: it.x, y: it.y - 0.6, z: it.z }); W.step({});
  assert.equal(p.power, null); assert.ok(W.ev.some(e => e.type === 'claim' && e.i === 0));
});
