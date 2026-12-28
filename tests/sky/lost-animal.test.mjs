// BACK (combat/rt_back.js): a fight in the haunted house never ends unwon because an animal lost its way behind a door. The real rooms, walking and rules, played by a program (tools/lost-fights.mjs; 200 fights in each room: run that one).
import '../../web/sky/combat/rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rooms } from './tools/lost-fights.mjs';

const fight = await rooms(), unseen = q => q.result === 'escape' && q.blind > 8.9;
const play = (room, n, how, look) => { const l = []; for (let i = 1; i <= n; i++) { const q = fight(room, { seed: i, size: 2 + i % 2, each: look, ...how }); if (q) l.push(q); } return l; };
for (const room of ['vault', 'jars', 'back_hall']) for (const walk of [false, true]) test(room + ': ' + (walk ? 'you walk about' : 'you stand still') + ' and strike, and none of them stays behind a door until the fight is over without a win', () => {
  let most = 0; const l = play(room, 90, { walk }, F => { for (const e of F.enemies) most = Math.max(most, e.trod?.path.length || 0); }), lost = l.filter(unseen);
  assert.ok(l.length > 50, 'fights: ' + l.length); assert.deepEqual(lost.map(q => q.seed), []); assert.ok(l.filter(q => q.result === 'win').length > l.length * .75); assert.ok(most > 3 && most <= 200, 'steps kept: ' + most);
});
test('who runs away for good still gets away', () => { const l = play('vault', 60, { leave: true }); assert.ok(l.length > 40); assert.ok(l.filter(q => q.result === 'escape').length > l.length * .6); assert.equal(l.filter(q => q.result === 'time').length, 0); });
test('the same fight twice is the same fight', () => { for (const seed of [33, 128, 145]) { const o = { seed, size: 3, walk: true }; assert.deepEqual(fight('vault', o), fight('vault', o)); } });
test('nothing in it that one machine reckons differently from another', () => { const s = readFileSync(new URL('../../web/sky/combat/rt_back.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(s, /\*\*|Math\.(?!min|max)|Date|performance|random/); });
