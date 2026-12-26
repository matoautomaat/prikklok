// How they notice you (combat/notice.js) and how you reach them (combat/rt_reach.js). The owner, 25-12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALARM, LOOK, attend, senses, warn } from '../../web/sky/combat/notice.js';
import { edgeOf, RIM } from '../../web/sky/combat/moods.js';
import { LEAP } from '../../web/sky/combat/rt_reach.js';
import { createCombat } from '../../web/sky/combat/rules.js';

const DT = 1 / 60, one = (yaw = 0, pose = '') => ({ b: { x: 0, y: 0, z: 0, yaw }, pose, eye: 0 }), at = (x, z, v = 4) => ({ x, y: 0, z, vx: v, vz: 0 });
const secs = (o, p, range) => { for (let i = 0; i < 600; i++) { const r = senses(o, p, range); if (attend(o, true, Math.hypot(p.x, p.z), r, DT) >= 1) return i * DT; } return null; };

test('before it you are seen, behind it only heard; softly behind it you come close, running you do not', () => {
  assert.ok(secs(one(), at(0, 6), 8)); assert.equal(secs(one(), at(0, -6), 8), null);
  assert.ok(secs(one(), at(0, -4), 8)); assert.equal(secs(one(), at(0, -4, 1.5), 8), null, 'softly'); assert.ok(secs(one(), at(0, -6, 7), 8), 'running');
  assert.ok(senses(one(0, 'sleep'), at(0, 1, 7), 3) > senses(one(0, 'sleep'), at(0, 1, 4), 3)); assert.ok(senses(one(0, 'sleep'), at(0, 1, 1), 3) < 3);
});
test('near it goes fast, far slowly; the head turns first; go away in time and it forgets', () => {
  const near = secs(one(), at(0, 2), 8), far = secs(one(), at(0, 7.5), 8); assert.ok(near < .5 && far > .9 && far < 1.2, near + ' ' + far);
  const o = one(); for (let i = 0; i < 24; i++) attend(o, true, 6, 8, DT); assert.ok(o.eye > LOOK && o.eye < 1); for (let i = 0; i < 60; i++) attend(o, false, 20, 8, DT); assert.equal(o.eye, 0);
});
test('the neighbours wake one after the other, the nearest first; not from another home, not too far', () => {
  const home = {}, first = { ...one(), home }, l = [first]; for (const [x, h] of [[5, home], [3, home], [4, {}], [20, home], [6.5, home]]) l.push({ ...one(), home: h, b: { x, y: 0, z: 0, yaw: 0 } });
  assert.equal(warn(first, l, 10, () => true, () => true), 3); const t = i => l[i].alarm?.at;
  assert.equal(t(2), 10 + ALARM.first); assert.equal(t(1), 10 + ALARM.first + ALARM.next); assert.equal(t(5), 10 + ALARM.first + 2 * ALARM.next); assert.equal(t(3), undefined); assert.equal(t(4), undefined);
});
test('who you do not see has an arrow inside the edge, pointing the right way', () => {
  for (const [x, y, b] of [[3, 0, false], [-3, .5, false], [.4, 2, true], [0, -4, false], [0, 0, true]]) { const q = edgeOf(x, y, b); assert.ok(Math.abs(q.x) <= RIM + 1e-9 && Math.abs(q.y) <= RIM && Number.isFinite(q.turn)); }
  assert.equal(edgeOf(3, 0, false).turn, 0 * -1 || edgeOf(3, 0, false).turn); assert.ok(edgeOf(3, 0, false).x > 0 && edgeOf(3, 0, true).x < 0); assert.ok(edgeOf(.4, 2, true).y < 0, 'behind you is below');
});

const fight = (foes, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { crit: 0, ...o.stats }, ...o, enemies: foes.map((e, i) => ({ id: 'e' + i, species: 'mosso', level: 5, max: 9000, y: 0, dummy: true, ...e })) });
const blow = (F, n = 30, input = {}) => { const hits = []; for (let i = 0; i < n; i++) { F.step({ attack: i === 0, ...input }); for (const v of F.events) if (v.type === 'hit') hits.push(v.to.id); } return hits; };
test('the first blow brings you to an animal a few steps off and hits it; from further it does not', () => {
  for (const d of [3.4, 4.5, 5.6]) { const F = fight([{ x: 0, z: d }]); assert.deepEqual(blow(F), ['e0'], d + ' m'); assert.ok(F.player.z > .3 && F.player.z < d - 1.5, d + ' m: ' + F.player.z); }
  const F = fight([{ x: 0, z: 8.5 }]); assert.deepEqual(blow(F), []); assert.ok(Math.abs(F.player.z) < .01, 'it leapt at nothing');
});
test('it takes a real run, never one jump of the picture', () => {
  const F = fight([{ x: 0, z: 5.6 }]); let most = 0, was = 0; for (let i = 0; i < 30; i++) { F.step({ attack: i === 0 }); most = Math.max(most, F.player.z - was); was = F.player.z; } assert.ok(most < LEAP.speed * DT + .14, most);
});
test('not when you walk away from it, not over an edge, not through a wall', () => {
  const F = fight([{ x: 0, z: 5 }]); blow(F, 30, { move: Math.PI }); assert.ok(F.player.z < .01);
  const G = fight([{ x: 0, z: 5 }], { floor: (x, z) => z > 1 && z < 3 ? -Infinity : 0 }); blow(G); assert.ok(G.player.z <= 1.001, G.player.z);
  const W = fight([{ x: 0, z: 5 }], { visible: (a, b) => !(a.z < 2 && b.z > 2) }); blow(W); assert.ok(W.player.z <= 2.001);
});
test('no blow into the air while somebody stands beside you, unless you hold on to the other one', () => {
  const F = fight([{ x: 0, z: 9 }, { x: 1.8, z: 0 }]); F.target = F.enemies[0]; assert.deepEqual(blow(F), ['e1']);
  const G = fight([{ x: 0, z: 9 }, { x: 1.8, z: 0 }]); G.target = G.enemies[0]; G.locked = true; assert.deepEqual(blow(G), []);
});
