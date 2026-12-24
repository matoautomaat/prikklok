// The skill tree, one hand or two, the shield and the four spells of every kind of weapon: the sums, old saves, invented requests,
// two phones at once, and that a fight counts the same on the phone and on the service. Every save here is made up.
//   node --test tests/echo/tree.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../supabase/functions/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { ITEMS, SLOTS, SPECS, heroOf, statsOf, changeHero, gain, reward } from '../../supabase/functions/echo/rules/hero.js';
import { BRANCHES, GIFTS, TOP, branchOf, costOf, earned, freeOf, judge, less, more, rankIn } from '../../supabase/functions/echo/rules/tree.js';
import { KINDS, HANDS, NEEDS, GROUP, canShield, fits, holds, playKit } from '../../supabase/functions/echo/rules/arms.js';
import { SPELLS, STARTER_SETS, ownsSpell, playSet } from '../../supabase/functions/echo/rules/spells.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';

const clone = o => JSON.parse(JSON.stringify(o)), code = c => e => { assert.equal(e.code, c, e.stack); return true; };
const roll = s => () => (s = s * 16807 % 2147483647) / 2147483647, r = roll(77), pick = l => l[Math.floor(r() * l.length)];
const ids = Object.keys(SPELLS).map(Number), items = Object.values(ITEMS), weapons = k => items.filter(i => i.slot === 'weapon' && i.family === k);
const older = (extra = {}) => { const h = heroOf({}); for (const k of ['tree', 'kits', 'v']) delete h[k]; return Object.assign(h, extra); }; // as every save was before the tree
const all = h => { h.bag = [...new Set([...h.bag, ...items.map(i => i.id)])]; h.found = h.bag.slice(); return h; };
const refuse = (h, a, c) => { const was = clone(h); assert.throws(() => changeHero(h, a), code(c), JSON.stringify(a)); assert.deepEqual(clone(h), was, 'a refusal changes nothing'); };
const random = () => { // somebody who played before: any level, things, sets, old spell numbers and wins
  const h = older(); h.level = 1 + Math.floor(r() * 60); h.sovereign = r() < .15; h.spec = Math.floor(r() * 6); h.bag = [...new Set([...h.bag, ...items.filter(() => r() < .3).map(q => q.id)])]; h.found = h.bag.slice();
  for (const s of Object.keys(SLOTS)) { const l = h.bag.map(id => ITEMS[id]).filter(q => q.slot === (s === 'ring2' ? 'ring' : s) && q.id !== h.gear.ring); if (l.length && r() < .8) h.gear[s] = pick(l).id; }
  const own = Array.from({ length: 46 }, (_, i) => i + 1).filter(id => ownsSpell(h, id)), four = () => own.map(id => [r(), id]).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]);
  h.skills = four(); h.sets = [four(), four(), four()]; for (const id of own) if (r() < .5) h.uses[id] = Math.floor(r() * 21); return h;
};

test('every spell hangs in one branch, every gift too, and nothing waits for something of another weapon', () => {
  assert.deepEqual(BRANCHES.flatMap(b => b.spells).sort((a, b) => a - b), ids.slice().sort((a, b) => a - b)); assert.deepEqual(BRANCHES.flatMap(b => b.gifts).sort(), Object.keys(GIFTS).sort());
  assert.deepEqual(BRANCHES.map(b => b.spec), SPECS.map((_, i) => i)); assert.equal(branchOf('21').id, 'dance'); assert.equal(branchOf('bond').id, 'life');
  const known = Object.keys(statsOf(heroOf({})));
  for (const [k, g] of Object.entries(GIFTS)) { const a = g.after && GIFTS[g.after]; assert.ok(!a || !a.shield && (!a.kinds || g.kinds?.every(q => a.kinds.includes(q))), k); assert.ok(!a || branchOf(k) === branchOf(g.after), k); for (const s in g.add) assert.ok(known.includes(s), `${k}: ${s}`); }
  for (const [id, need] of Object.entries(NEEDS)) assert.ok(ids.includes(+id) && GROUP[need].every(k => KINDS.includes(k)));
  assert.deepEqual(KINDS.filter(canShield), ['sword'], 'a shield only with the sword in one hand'); assert.deepEqual(Object.keys(HANDS).sort(), KINDS.slice().sort());
  assert.deepEqual([...new Set(items.filter(i => i.slot === 'weapon').map(i => i.family))].sort(), KINDS.slice().sort());
});

test('a beginner has four working spells with every kind of weapon, at every level', () => {
  for (const k of KINDS) for (let level = 1; level <= 60; level++) for (const set of STARTER_SETS) {
    const h = heroOf({}); h.level = level; h.gear.weapon = k + 0; h.skills = set.slice(); const st = statsOf(h);
    assert.equal(st.skills.length, 4); assert.ok(st.skills.every(id => ownsSpell(h, id) && fits(id, holds(h, ITEMS)))); assert.deepEqual(st.skills, playSet(set, level), 'the first sets go with everything');
  }
});

test('points: one for every level, counted and never saved; a rank you win later gives its point back', () => {
  const h = older({ level: 23 }); assert.equal(freeOf(h), 23, 'who was level 23 already finds 23 points');
  for (const k of ['hand', 'hand', 'hand', 'wrist', '1', '1']) changeHero(h, { tree: more(h, k) });
  assert.deepEqual(h.tree, { hand: 3, wrist: 1, 1: 3 }); assert.equal(costOf(h), 6); assert.equal(freeOf(h), 17); assert.equal(rankIn(h, 1), 3); assert.equal(statsOf(h).ranks[1], 3);
  h.uses[1] = 4; assert.equal(freeOf(h), 18); h.uses[1] = 10; assert.equal(freeOf(h), 19); assert.equal(rankIn(h, 1), 3); h.uses[1] = 20; assert.equal(rankIn(h, 1), 4);
  gain(h, 1e5); assert.equal(freeOf(h), h.level - 4); assert.equal(judge(h, h.tree), '');
  changeHero(h, { tree: less(h, 'hand') }); assert.equal(h.tree.hand, 2); assert.equal(h.tree.wrist, 1);
  h.tree = { hand: 1, wrist: 2, swing: 1 }; assert.deepEqual(less(h, 'hand'), {}, 'what hung on it goes along');
  changeHero(h, { tree: {} }); assert.equal(freeOf(h), h.level);
});

test('what you did with an older spell counts for the one that follows it, also in what a rank costs', () => {
  const h = older({ level: 9, uses: { 2: 10 } }); assert.equal(earned(h, 21), 3); assert.equal(earned(h, '21'), 3);
  changeHero(h, { tree: more(h, '21') }); assert.deepEqual(h.tree, { 21: 4 }); assert.equal(costOf(h), 1); assert.equal(rankIn(h, '21'), 4); assert.deepEqual(less(h, '21'), {});
});

test('two thousand walks of learning and taking back: never more than there is, and all back is all back', () => {
  const keys = [...ids.map(String), ...Object.keys(GIFTS)];
  for (let i = 0; i < 2000; i++) {
    const h = older({ level: 1 + Math.floor(r() * 60) });
    for (let j = 0; j < 50; j++) {
      const k = pick(keys), t = r() < .75 ? more(h, k) : less(h, k), why = judge(h, t); if (!why) changeHero(h, { tree: t }); else assert.throws(() => changeHero(h, { tree: t }), code(why));
      if (r() < .1) { const q = pick(ids); h.uses[q] = Math.min(20, (h.uses[q] || 0) + Math.floor(r() * 9)); }
      assert.ok(freeOf(h) >= 0); assert.equal(judge(h, h.tree || {}), '');
    }
    changeHero(h, { tree: {} }); assert.equal(freeOf(h), h.level);
  }
});

test('invented trees and sets are refused and change nothing', () => {
  const proto = JSON.parse('{"__proto__": 1}'), h = older();
  for (const t of [null, [], 5, 'hand', true, { hand: 0 }, { hand: -1 }, { hand: 4 }, { hand: 1.5 }, { hand: '1' }, { hand: null }, { hand: NaN }, { nope: 1 }, { constructor: 1 }, { toString: 2 }, proto, { 1: 1 }, { 1: 5 }, { '01': 2 }, { 2: 2 }, { 99: 2 }, Object.fromEntries(Array.from({ length: 61 }, (_, i) => ['k' + i, 1]))]) refuse(h, { tree: t }, 'bad');
  refuse(h, { tree: { 37: 2 } }, 'locked'); refuse(h, { tree: { wrist: 1 } }, 'locked'); refuse(h, { tree: { hand: 1, 1: 2 } }, 'not_ready'); refuse(h, { tree: { hand: 2 } }, 'not_ready');
  for (const a of [{ kit: 'offhand', skills: [1, 16, 38, 23] }, { kit: '__proto__', skills: [1, 16, 38, 23] }, { kit: 3, skills: [1, 16, 38, 23] }, { kit: 'staff' }, { kit: 'staff', skills: [1, 16, 38] }, { kit: 'staff', skills: [1, 1, 16, 38] }, { kit: 'staff', skills: 'abcd' }, {}]) refuse(h, a, 'bad');
  for (const skills of [[1, 16, 38, 37], [1, 16, 38, 21], [1, 16, 38, '23'], [1, 16, 38, 0], [1, 16, 38, null]]) refuse(h, { kit: 'staff', skills }, 'locked');
  h.level = 60; for (const [kit, id] of [['staff', 21], ['staff', 42], ['staff', 29], ['bow', 39], ['sword', 44], ['greatsword', 29], ['hammer', 41], ['book', 40]]) refuse(h, { kit, skills: [1, 16, 38, id] }, 'locked');
  refuse(h, { equip: 'greatsword6' }, 'not_yours');
});

test('the shield: only with a sword, waits by itself and comes back by itself, and its numbers with it', () => {
  const h = all(older({ level: 30 })); changeHero(h, { equip: 'offhand3' }); const sword = statsOf(h); assert.ok(sword.shield && sword.hands === 1);
  for (const k of KINDS.filter(k => k !== 'sword')) {
    changeHero(h, { equip: k + 3 }); const st = statsOf(h), bare = statsOf({ ...h, gear: { weapon: k + 3 } });
    assert.equal(h.gear.offhand, 'offhand3', 'it stays yours and stays chosen'); assert.ok(!st.shield && st.hands === 2, k); for (const s of ['defence', 'attack', 'elemental', 'resist', 'crit']) assert.equal(st[s], bare[s], `${k}: ${s}`);
    refuse(h, { salvage: 'offhand3', confirm: true }, 'locked');
  }
  changeHero(h, { equip: 'sword0' }); changeHero(h, { equip: 'sword0' }); assert.ok(statsOf(h).shield);
  const F = s => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, stats: s, floor: () => 0, enemies: [{ id: 'one', species: 'theepo', level: 3, x: 0, y: 0, z: 4, yaw: 0 }] }).hero;
  assert.equal(F(statsOf(h)).shield, 9); h.tree = { tough: 1, arm: 3, feet: 1, start: 3 }; assert.equal(F(statsOf(h)).shield, 18); assert.equal(F(statsOf(h)).breath, 60 + 3 * GIFTS.start.add.start);
  changeHero(h, { equip: 'staff0' }); assert.equal(F(statsOf(h)).shield, 0); assert.equal(statsOf(h).guard, 0, 'a gift for the shield rests with it'); assert.equal(costOf(h), 8);
});

test('four spells for every kind of weapon: the first time you keep yours, after that each kind has its own', () => {
  const h = all(older({ level: 12, skills: [40, 1, 41, 16] })), saved = clone(h.sets);
  changeHero(h, { equip: 'staff1' }); assert.deepEqual(h.skills, [40, 1, 41, 16], 'nothing is written over'); assert.deepEqual(statsOf(h).skills, [38, 1, 23, 16], 'a free one plays in its place');
  changeHero(h, { kit: 'staff', skills: [39, 44, 1, 8] }); assert.deepEqual(h.skills, [39, 44, 1, 8]); changeHero(h, { kit: 'bow', skills: [42, 8, 1, 16] }); assert.deepEqual(h.skills, [39, 44, 1, 8]);
  changeHero(h, { equip: 'staff2' }); assert.deepEqual(h.skills, [39, 44, 1, 8], 'the same kind: nothing moves');
  changeHero(h, { equip: 'bow1' }); assert.deepEqual(h.skills, [42, 8, 1, 16]); changeHero(h, { remove: 'weapon' }); assert.equal(h.gear.weapon, 'sword0'); assert.deepEqual(h.skills, [40, 1, 41, 16]);
  changeHero(h, { equip: 'staff1' }); assert.deepEqual(h.skills, [39, 44, 1, 8]); assert.ok(!('staff' in h.kits), 'only of kinds you do not hold'); assert.deepEqual(h.sets, saved);
  changeHero(h, { skills: [29, 37, 1, 16] }); assert.deepEqual(h.skills, [29, 37, 1, 16], 'an old page may still save anything you own'); assert.deepEqual(statsOf(h).skills, [38, 37, 1, 16]);
});

test('three thousand old saves: reading changes nothing, always four spells you own, and every weapon on and off gives the same save', () => {
  for (let i = 0; i < 3000; i++) {
    const h = random(), text = JSON.stringify(h), st = statsOf(h), held = holds(h, ITEMS); assert.equal(JSON.stringify(h), text);
    assert.equal(new Set(st.skills).size, 4); assert.ok(st.skills.every(id => ownsSpell(h, id) && fits(id, held))); for (const [k, v] of Object.entries(st)) assert.ok(typeof v !== 'number' || Number.isFinite(v), k);
    playSet(h.skills, h.level, h.sovereign).forEach((id, j) => { if (fits(id, held)) assert.equal(st.skills[j], id, 'what goes with the weapon stays in its place'); });
    const w = h.gear.weapon; for (const k of KINDS) { const q = weapons(k)[0].id; if (!h.bag.includes(q)) h.bag.push(q); changeHero(h, { equip: q }); assert.equal(statsOf(h).skills.length, 4); }
    changeHero(h, { equip: w }); const was = JSON.parse(text); for (const k in was) if (k !== 'bag') assert.deepEqual(clone(h[k]), was[k], k); assert.ok(was.bag.every(id => h.bag.includes(id)));
  }
});

// ---------------------------------------------------------------------------------------------- through the service
const C = makeCourse(), NOW = 1760000000000;
async function world() {
  const G = { now: NOW, db: memoryDb(), n: 0, state: emptyState() }, core = createCore(G.db, undefined, async () => serverEngine);
  G.raw = (action, args = {}, staff = 'me') => core.run({ staff, action, args: clone(args), now: G.now += 200, roll: .1 });
  G.do = async (action, args = {}, staff = 'me') => { const a = await G.raw(action, { rid: 'tree-' + ++G.n, ...args }, staff); G.state = applyAnswer(G.state, a); return a; };
  G.me = () => G.db.S.players.me; await G.do('start', { species: 'porsela' }); return G;
}
const animal = G => { const w = wildsAt(G.now, C.homes).find(q => q.area === 'meadow' && BY_ID[q.species].rarity === 'common' && !G.me().gone.includes(q.id)), { x, y, z } = C.homes.find(h => h.id === w.home); return { id: w.id, x, y, z, yaw: 0 }; };

test('twenty kinds of old saves come through the service whole, and coming in only says that it can learn', async () => {
  const shapes = { new: older(), staff: older({ gear: { weapon: 'staff0', offhand: 'offhand0' } }), bow: older({ gear: { weapon: 'bow0', offhand: 'offhand0' }, skills: [21, 6, 9, 3], level: 9 }), owner: older({ level: 9, skills: [9, 16, 1, 8], uses: { 8: 12, 9: 20 } }),
    'worn but not in the bag': older({ level: 40, gear: { weapon: 'greatsword5', offhand: 'offhand2', cloak: 'cloak4' } }), 'story done': older({ level: 60, next: 0, quest: 3, sovereign: true, form: true, skills: [37, 33, 29, 42] }), empty: older({ gear: { weapon: 'sword0' }, bag: ['sword0'], found: ['sword0'], uses: {} }) };
  while (Object.keys(shapes).length < 20) shapes['made up ' + Object.keys(shapes).length] = random();
  for (const [name, h] of Object.entries(shapes)) {
    const G = await world(); G.me().hero = clone(h); const a = await G.do('hero', { enter: true }); assert.deepEqual(clone(G.me().hero), clone({ ...h, v: 2 }), name); assert.equal(a.hero.v, 2);
    const t = more(G.me().hero, 'tough'); await G.do('hero', { tree: t }); assert.deepEqual(G.state.hero.tree, { tough: 1 }); await G.do('hero', { tree: {} }); assert.deepEqual(clone(G.me().hero), clone({ ...h, v: 2, tree: {} }), name);
  }
});

test('the service refuses what the rules refuse, and a request sent twice counts once', async () => {
  const G = await world(); await G.do('hero', { enter: true }); const was = clone(G.me().hero);
  await assert.rejects(G.do('hero', { tree: { hand: 2 } }), code('not_ready')); await assert.rejects(G.do('hero', { tree: { 37: 2 } }), code('locked')); await assert.rejects(G.do('hero', { tree: { x: 1 } }), code('bad')); await assert.rejects(G.do('hero', { kit: 'staff', skills: [1, 16, 38, 21] }), code('locked'));
  assert.deepEqual(clone(G.me().hero), was);
  for (let i = 0; i < 2; i++) await G.raw('hero', { rid: 'the-same-one', tree: { hand: 1 } }); assert.deepEqual(G.me().hero.tree, { hand: 1 }); assert.equal(freeOf(G.me().hero), 0);
  await assert.rejects(G.raw('hero', { tree: { hand: 1 }, points: 50, level: 60, rid: 'more-please' }).then(() => G.do('hero', { tree: { hand: 2 } })), code('not_ready')); assert.equal(G.me().hero.level, 1);
});

test('two phones at once: the whole tree of one of them, never both added up', async () => {
  for (let i = 0; i < 30; i++) {
    const G = await world(); await G.do('hero', { enter: true }); G.me().hero.level = 4; const a = { hand: 3, wrist: 1 }, b = { tough: 2, stand: 2 };
    await Promise.all([G.raw('hero', { rid: 'a' + i, tree: a }), G.raw('hero', { rid: 'b' + i, tree: b }), G.raw('hero', { rid: 'c' + i, equip: 'staff0' }), G.raw('hero', { rid: 'd' + i, kit: 'bow', skills: [19, 23, 1, 16] })].sort(() => r() - .5));
    const h = G.me().hero; assert.ok([a, b].some(t => JSON.stringify(t) === JSON.stringify(h.tree))); assert.equal(freeOf(h), 0); assert.equal(h.gear.weapon, 'staff0'); assert.deepEqual(h.kits.bow, [19, 23, 1, 16]); assert.deepEqual(h.kits.sword, [1, 16, 38, 23]);
  }
});

test('an old page on the new service: everything it knows works, and what it does not know stays', async () => {
  const G = await world(); G.me().hero = older({ level: 12 }); await G.do('hero', { enter: true }); await G.do('hero', { tree: { hand: 3, 16: 3 } }); await G.do('hero', { kit: 'staff', skills: [39, 44, 1, 16] });
  await G.do('hero', { equip: 'bow0' }); await G.do('hero', { skills: [42, 1, 16, 38] }); await G.do('hero', { save: 1 }); await G.do('hero', { load: 0 }); await G.do('hero', { spec: 2 }); await G.do('hero', { favorite: 'staff0' }); await G.do('hero', { equip: 'staff0' });
  const h = G.me().hero; assert.deepEqual(h.tree, { hand: 3, 16: 3 }); assert.deepEqual(h.skills, [39, 44, 1, 16]); assert.deepEqual(h.sets[1], [42, 1, 16, 38]); assert.equal(h.spec, 2);
  await assert.rejects(G.do('hunt', { land: 'isles', version: 'an-older-one', map: C.seed, player: newRunner('me'), enemies: [animal(G)] }), code('old'));
});

test('ranks, gifts and the staff count in the fight, the same on the phone and on the service', async () => {
  const G = await world(); G.me().hero = all(older({ level: 14 })); const tree = { spark: 3, staff: 3, eye: 1, feet: 1, start: 3, 39: 3 };
  await G.do('hero', { equip: 'staff2' }); await G.do('hero', { equip: 'offhand2' }); await G.do('hero', { kit: 'staff', skills: [39, 44, 1, 16] }); await G.do('hero', { tree });
  const e = animal(G), player = Object.assign(newRunner('me'), { x: e.x, y: e.y, z: e.z + 1.8, yaw: Math.PI, ground: true });
  const store = { now: () => G.now, do: (a, b) => G.do(a, b) }, fight = await beginCombat(store, { C, enemies: [e], player, W: undefined });
  assert.equal(fight.F.stats.ranks[39], 3); assert.equal(fight.F.hero.breath, 60 + 3 * GIFTS.start.add.start); assert.ok(!fight.F.stats.shield && fight.F.hero.shield === 0);
  await assert.doesNotReject(G.do('hero', { tree: {} }), 'the fight keeps what it began with');
  for (let i = 0; i < 7000 && !fight.F.result; i++) { const { player: p, primary: q } = fight.F, to = Math.atan2(q.x - p.x, q.z - p.z), far = Math.hypot(q.x - p.x, q.z - p.z) > 5; fight.advance({ x: far ? Math.sin(to) : 0, z: far ? Math.cos(to) : 0, aim: to, attack: i % 14 === 0, skill: i % 400 === 60 ? 39 : 0 }); }
  assert.equal(fight.F.result, 'win'); G.now += 121000; const a = await fight.finish(); assert.equal(a.result ?? a.outcome ?? 'win', 'win', JSON.stringify(a).slice(0, 300)); assert.ok(a.hero.uses[39] >= 1); assert.equal(a.hero.wins, 1);
});

test('a reward, a level and the end of the story leave the tree and the sets alone', () => {
  const h = older({ level: 5, quest: 1, tree: { hand: 3 }, kits: { staff: [1, 16, 38, 23] } }); reward(h, { boss: 'sovereign', level: 20, casts: [1], reactions: [] }, () => .4);
  assert.deepEqual(h.tree, { hand: 3 }); assert.deepEqual(h.kits, { staff: [1, 16, 38, 23] }); assert.ok(h.sovereign && freeOf(h) === h.level - 3); assert.equal(TOP.spell, 4); assert.equal(playKit([33, 37, 29, 42], h, { kind: 'dual', shield: false }).length, 4);
});
