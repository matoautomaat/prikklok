// WOLKENTUIN: the one quiet button. One order for the whole game (web/sky/echo/button.js), played with the real lines of main.js (look) in a pretended world: one line per case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AFTER, FINGER, GAP, HOLD, createButton, friendly, nearer, rank } from '../../web/sky/echo/button.js';

const main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), from = main.indexOf('  let offer = null, button = null;'), to = main.indexOf('  // ------------------------------------------------------------ one small wish', from);
assert.ok(from > 0 && to > from); const code = main.slice(from, to).replace(/import\('\.\/echo\/button\.js'\)\.then\([^\n]*?\}, \(\) => \{\}\);/, 'button = Object.assign(createButton({ now: () => clock.t }), { rank });'); assert.ok(code.includes('clock.t'), 'the button is put in by the test');
const press = /press\(on\) \{ button\?\.press\(on\); \}, act\(\) \{[^\n]*?G\.lookT2 = 0; \} \}/.exec(main)[0];

const tr = Object.assign(k => ({ 'do.pet': 'Pet', 'do.fight': 'Fight', 'do.carry': 'Carry', 'do.down': 'Set down', 'tl.talk': 'Talk' })[k] || k, { has: () => false, of: q => q });
// who is near: near('carry', …) gives that part an offer. foe: a red one near. arms: somebody in your arms
function world() {
  const did = [], W = { did, clock: { t: 10 }, near: {}, foe: false, arms: false, boss: null, second: null, shown: null, stays: 0, wild: null };
  const part = k => ({ get near() { return W.near[k] || null; }, list: new Map(), stay() { W.stays++; } }), parts = {}; for (const k of ['tales', 'guest', 'snow', 'habitat', 'craft', 'light', 'wonders', 'travel', 'village', 'alive', 'finds', 'trials', 'mirror', 'discover', 'temples', 'home', 'resto', 'wild']) parts[k] = part(k);
  parts.friends = { get near() { return W.near.friends || null; }, get joins() { return /^(pack|along)\./.test(W.near.friends?.id || ''); }, busy: q => W.fought === q.home };
  parts.pack = { at: () => W.pet || null, going: () => false, stay() { W.stays++; } };
  parts.carry = { get near() { return W.arms ? null : W.near.carry || null; }, offer: () => (W.arms ? { icon: 'hand', label: 'Set down', do: () => did.push('down') } : null), second(o) { W.second = o; } };
  parts.combat = { waits: k => W.foe && friendly(k), challenge: () => W.boss, mood: () => (W.red ? 'red' : 'yellow') };
  const env = { parts, clock: W.clock, createButton, rank, t: tr, zh: false, store: { state: { started: true, creatures: [{ id: 7, species: 'a' }], bag: {}, team: { walk: [7] } } }, play: () => true, p: { x: 0, y: 0, z: 0, vx: 0, vz: 0, dead: 0, ground: {} }, G: { still: 9, playAt: -1e6 }, ui: { root: { classList: { contains: () => false } }, act: (k, o) => { W.shown = k && o; } }, C: { live: false }, away: new Set(), nameOf: () => 'n', FAMILIES: { f: {} }, BY_ID: { a: { family: 'f' } }, isFoe: () => false, shy: () => false, real: 0, lights: { near: () => null }, starters: [], face() {}, pet: () => did.push('pet'), feed() {}, hunt: o => did.push('hunt'), guard: (k, f) => (parts[k] ? f(parts[k]) : undefined), audio: {} };
  const R = new Function(...Object.keys(env), `${code}\nconst on = { ${press} }; return { look, on };`)(...Object.values(env));
  W.near_ = (k, id, d, more = {}) => { W.near[k] = { id, d, x: d, y: 0, z: 0, icon: 'hand', label: id, name: '', use: () => did.push(k + '.' + id), ...more }; return W; };
  W.look = (s = 0) => { for (let e = W.clock.t + s; ;) { R.look(); if (W.clock.t >= e - 1e-9) break; W.clock.t = Math.min(e, W.clock.t + 0.1); } return W.shown?.key ?? null; }; W.on = R.on; W.tap = () => { W.on.press(true); W.on.act(); return did.at(-1); };
  return W;
}
const everybody = W => { W.near_('carry', 'apple', 0.5, { label: 'Carry' }).near_('guest', 'apple', 0.5, { label: 'Talk' }).near_('snow', 'talk_e', 0.4, { label: 'Talk', soft: true }).near_('tales', 'sea.talk', 0.4, { label: 'Talk' }).near_('village', 'wave.3', 1.6); W.pet = { species: 'a', root: { position: { x: 1, y: 0, z: 0 } } }; W.near.wild = { d: 1, wild: { id: 'grove6.0.1.7', home: 'grove6', species: 'a' }, B: { root: { position: { x: 1, y: 0, z: 0 } } } }; return W; };

// everybody who may walk with you or stand there is within reach, and still:
const CASES = [
  ['Attack: near a red one no Carry, Talk, Pet', W => { W.foe = true; W.near.village = null; }, null],
  ['near a red one a friend can still be helped', W => { W.foe = true; W.near_('friends', 'along.x', 1); }, 'along.x'],
  ['Fight along before Carry, Talk and Pet', W => W.near_('friends', 'along.x', 1), 'along.x'],
  ['Join at a giant before Carry, Talk and Pet', W => W.near_('friends', 'pack.nian', 1), 'pack.nian'],
  ['the great fight of the isles as well', W => { W.boss = { id: 'raijin', name: 'R', x: 1, z: 1 }; }, 'raijin'],
  ['Give, with a plate in your hands', W => W.near_('resto', 'act.give', 0.2), 'resto.act.give'],
  ['the hatch, with a plate in your hands', W => W.near_('resto', 'act.pass', 1.1), 'resto.act.pass'],
  ['a place to cook', W => W.near_('resto', 'act.tea', 0.6), 'resto.act.tea'],
  ['a free chair', W => W.near_('resto', 's12', 1.3, { kind: 'sit' }), 'resto.s12'],
  ['a wave of a friend goes before nobody', W => W.near_('friends', 'wave.b', 2.5), 'carry.apple'],
  ['nothing of all that: the one who walks with you', () => {}, 'carry.apple'],
];
for (const [name, set, want] of CASES) test('order: ' + name, () => { const W = everybody(world()); set(W); assert.equal(W.look(1), want); assert.equal(W.stays, 0, 'your animal is not told to wait for your hand'); });

test('in the restaurant itself: a place to cook goes before waving at a guest who stands nearer, Give before both, then a chair', () => {
  const wave = { id: 'hello', d: 0.3 }, tea = { id: 'act.tea', d: 0.6 }, give = { id: 'act.give', d: 0.9 }, chair = { id: 's1', kind: 'sit', d: 1 };
  for (const [a, b] of [[tea, wave], [give, tea], [give, wave], [chair, wave], [tea, chair]]) { assert.equal(nearer(a, b), true, a.id + ' before ' + b.id); assert.equal(nearer(b, a), false); }
  assert.equal(nearer(wave, { id: 'swing', d: 0.5 }), true, 'of two others the nearest'); assert.match(readFileSync(new URL('../../web/sky/echo/resto.js', import.meta.url), 'utf8'), /nearer\(a, b\)/);
});
test('an animal of the pack a friend is fighting wants no pat, also when you cannot join yet', () => {
  const W = world(); everybody(W); W.near.carry = W.near.guest = W.near.snow = W.near.tales = W.near.village = W.pet = null; assert.equal(W.look(1), 'wild.grove6.0.1.7pet'); W.fought = 'grove6'; assert.equal(W.look(1), null);
});
test('somebody in your arms: Set down; a friend you can help goes first, and Set down is the small one beside it', () => {
  const W = everybody(world()); W.arms = true; W.near.friends = null; W.near.snow = null; assert.equal(W.look(1), 'carry.down'); assert.equal(W.second, null);
  W.near_('friends', 'wave.b', 1); assert.equal(W.look(1), 'carry.down', 'a wave does not'); W.near_('friends', 'pack.nian', 1); assert.equal(W.look(1), 'pack.nian'); assert.equal(W.second.label, 'Set down'); W.second.use(); assert.equal(W.did.at(-1), 'down'); assert.equal(W.tap(), 'friends.pack.nian');
  const V = everybody(world()); V.arms = true; V.foe = true; assert.equal(V.look(1), 'carry.down', 'and it stays beside Attack');
});
test('somebody in your arms and nobody to help: Talk to who stands before you is the small one, never to her who you carry', () => {
  const W = world(); W.arms = true; W.near_('snow', 'talk_t', 1.2, { label: 'Talk', soft: true }); assert.equal(W.look(1), 'carry.down'); W.second.use(); assert.equal(W.did.at(-1), 'snow.talk_t'); W.near.snow.d = 0.3; W.look(1); assert.equal(W.second, null);
});
test('nothing changes under your finger: what stood there stays half a second while something else already goes first', () => {
  const W = world(); W.near_('guest', 'apple', 1); assert.equal(W.look(), 'guest.apple', 'the first thing comes at once'); W.look(2);
  W.near_('resto', 'act.tea', 0.5); assert.equal(W.look(), 'guest.apple'); assert.equal(W.look(HOLD - 0.15), 'guest.apple'); assert.equal(W.look(0.3), 'resto.act.tea');
});
test('is it gone, then the place is empty for a moment, and nothing else sits under the finger that was on its way', () => {
  const W = world(); W.near_('resto', 'act.tea', 0.5); W.look(1); W.near.resto = null; W.near_('village', 'wave.3', 1.6); assert.equal(W.look(), null); W.on.act(); assert.deepEqual(W.did, []); assert.equal(W.look(GAP - 0.12), null); assert.equal(W.look(0.2), 'village.wave.3');
});
test('a finger that is down does what the button said when it came down, whoever walks past', () => {
  const W = world(); W.near_('resto', 'act.tea', 0.5); W.look(1); W.on.press(true); W.near.resto = null; W.near_('village', 'wave.3', 0.2); assert.equal(W.look(0.8), 'resto.act.tea'); W.on.act(); assert.deepEqual(W.did, ['resto.act.tea']);
  W.on.press(true); W.look(FINGER + 0.5); assert.equal(W.look(1), 'village.wave.3', 'a finger that stays for good does not hold it for good');
});
test('a tale that hands out the same object for somebody else in the meantime: still the one you pressed', () => {
  const W = world(); W.near_('tales', 'sea.talk', 0.4); W.look(1); W.on.press(true); Object.assign(W.near.tales, { id: 'apple.talk', use: () => W.did.push('other') }); W.on.act(); assert.deepEqual(W.did, ['tales.sea.talk']);
});
test('after your own press the next thing comes at once', () => {
  const W = world(); W.near_('resto', 's1', 0.5, { kind: 'sit' }); W.look(1); W.tap(); W.on.press(false); W.near_('resto', 'out.up', 0); W.clock.t += AFTER / 2; assert.equal(W.look(), 'resto.out.up');
});
test('two things that change places all the time do not make the button blink', () => {
  const B = createButton({ now: () => T }); let T = 0, turns = 0, was = 'a'; const a = { key: 'a' }, b = { key: 'b' }; B.pick(a); for (let i = 0; i < 200; i++) { T += 0.1; const best = i % 2 ? a : b, k = B.pick(best, B.key === 'a' ? a : b).key; if (k !== was) { turns++; was = k; } } assert.equal(turns, 0);
});
test('every kind stands in the table once', () => { assert.deepEqual(['pack.nian', 'raijin', 'resto.act.give', 'resto.act.tea', 'resto.hello', 'resto.cow.pair', 'chest.1', 'carry.apple', 'pet.0', 'village.wave.3', 'resto.hall.sea', 'snow.song', 'snow.hear'].map(k => rank(k)), [0, 0, 1, 2, 7, 4, 6, 7, 7, 7, 7, 5, 5]); assert.equal(rank('resto.s1', 'sit'), 3); });
const mine = d => ['carry', 'apple', d, { label: 'Carry', q: { kind: 'guest' } }];
test('she who walks with you always stands within reach: what you walked up to goes before her, and without it she is there again', () => {
  for (const [k, id] of [['discover', 'bench.sit'], ['trials', 'push'], ['temples', 't1'], ['finds', 'f1'], ['craft', 'bench'], ['travel', 'ship'], ['wonders', 'w1'], ['mirror', 'm'], ['resto', 'out'], ['village', 'sit.2']]) {
    const W = world(); W.near_(k, id, 1.9); const key = W.look(1); assert.ok(key, k); W.near_(...mine(0.3)); assert.equal(W.look(3), key, k + ' stays'); W.near[k] = null; assert.equal(W.look(1), 'carry.apple', k + ' gone: Carry');
  }
  const W = world(); W.near_(...mine(0.3)); W.near_('village', 'wave.3', 0.2); W.near_('resto', 'hello', 0.2); assert.equal(W.look(1), 'carry.apple', 'waving waits');
});
test('somebody else you walked up to goes before the one who walks with you; she herself keeps Carry with Talk beside it', () => {
  for (const [k, id] of [['tales', 'sea.talk'], ['habitat', 'h1.ask'], ['snow', 'cage']]) { const W = world(); W.near_(...mine(0.3)); W.near_(k, id, 1.6, { label: 'Talk' }); assert.equal(W.look(1).endsWith(id), true, k); }
  const W = world(); W.near_(...mine(0.3)); W.near_('tales', 'apple.talk', 0.3, { label: 'Talk' }); assert.equal(W.look(1), 'carry.apple'); assert.equal(W.second.label, 'Talk');
});
test('the drill master of a camp is a place you walked up to: nearer than the puzzle stone beside her she goes first; small talk waits for her and for the sign of the ring race', () => { assert.equal(rank('camp.master'), rank('stone.s1')); for (const k of ['camp.master', 'resto.skyrace']) assert.ok(rank(k) < rank('small.village.v04'), k); });
test('an animal you helped that asks to come along goes before Pet of a wild one running past and before Carry', () => { assert.ok(rank('habitat.dakko.join') < rank('wild.meadow9.0.1.5pet')); assert.ok(rank('habitat.dakko.join') < rank('carry.ice')); assert.equal(rank('habitat.dakko.think'), rank('pet.a'), 'the help itself as it was'); });
test('at the ship "Sail along" goes before "Carry" of the princess beside you', () => { assert.ok(rank('travel.ship') < rank('carry.ice')); assert.ok(rank('travel.ship') < rank('pet.a')); assert.ok(rank('pack.nian') < rank('travel.ship'), 'a fight of a friend still first'); });
test('alone at the two rocks with a princess: your animal at the second rock goes first, however near she stands', () => {
  const W = world(); W.near_('resto', 'cow.pair', 1.9); assert.equal(W.look(1), 'resto.cow.pair'); W.near_('carry', 'apple', 0.4); assert.equal(W.look(1), 'resto.cow.pair'); assert.equal(W.look(3), 'resto.cow.pair'); W.near.resto = null; assert.equal(W.look(1), 'carry.apple');
});
