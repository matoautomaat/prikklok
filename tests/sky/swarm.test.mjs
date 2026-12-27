// SWARM: three real neighbours come at you together (web/sky/combat/rt_keen.js). Programs, not people.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/spell-force.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { aside, swarm, SWARM } from '../../web/sky/combat/rt_keen.js';
import { free } from '../../web/sky/combat/rt_brain.js';

const make = (n, level, more = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, floor: () => 0, seed: 5, stats: { level },
  enemies: Array.from({ length: n }, (_, i) => ({ id: 'w' + i, species: 'mosso', level, ...(n > 1 && { pack: n }), x: i * 2 - 2, y: 0, z: 4, yaw: Math.PI, ...more })) });

test('only a real group of three or more, and never in the first levels or in Lantern Deep', () => {
  for (const [n, level, more, want] of [[1, 20, {}, 0], [2, 20, {}, 0], [3, 2, {}, 0], [3, 20, {}, 1], [3, 20, { life: 100 }, 0]]) { const F = make(n, level, more); assert.equal(swarm(F, F.enemies[0]), want, n + ' at level ' + level); }
});
test('three may strike at a time and two of them close by, never two heavy ones', () => {
  const near = { from: 0, to: 2, steps: [{}] }, big = { from: 0, to: 2, steps: [{ heavy: true }] }, F = make(3, 20), [a, b, c] = F.enemies;
  a.string = near; assert.ok(free(F, b, near)); b.string = near; assert.equal(free(F, c, near), false); a.string = big; b.string = null; assert.equal(free(F, b, big), false);
  const G = make(2, 20); G.enemies[0].string = near; assert.equal(free(G, G.enemies[1], near), false, 'two of them: one close by, as before');
});
test('a sweep hurts everybody and staggers whom you aim at', () => {
  const F = make(3, 20), [a, b] = F.enemies; F.target = a; assert.equal(aside(F, a), 0); assert.equal(aside(F, b), SWARM.calm);
  const was = [a.hp, b.hp]; F.rand = () => .9; for (const e of [a, b]) hit(F, e, 10, 'physical', 0, { combo: 1 });
  assert.equal(was[0] - a.hp, was[1] - b.hp); assert.ok(b.stagger < a.stagger * .5);
});
test('three of your own level are a danger, not a wall', async () => { // since 27-12-2026 (the owner: "a bit too hard") beginner about 88 %, normal about 92 %
  const R = await load(); let a = 0, b = 0; for (const l of [10, 20, 30]) { const s = R.statsAt(l, 0); a += R.mean(s, l, 'beginner', { n: 1, group: 3 }).win / 3; b += R.mean(s, l, 'normal', { n: 1, group: 3 }).win / 3; }
  assert.ok(a > .58 && a < .96, 'beginner ' + a); assert.ok(b > .78 && b < .99 && b > a, 'normal ' + b);
});
