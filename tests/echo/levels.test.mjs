// LEVELS: what a level costs, what an animal is worth, and the one time that everybody above level 10 starts again at 10 (rules/mood.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { SHOWN, isShown } from '../../supabase/functions/echo/server.js';
import { heroOf, statsOf, fullFrom, mendHero, gain, reward, changeHero, nextXP, ITEMS, setFor, titleOf } from '../../web/sky/echo/rules/hero.js';
import { SPELLS, opensAt, ownsSpell, costOf, freeOf } from '../../web/sky/echo/rules/spells.js';
import { worthOf, animalsFor, heldOf, reachOf, undoRebase, rebase, shownOf, FREE, START, TOP_LEVEL } from '../../web/sky/echo/rules/mood.js';

const old = (level, more = {}) => { // a made up save from before, as an older service wrote it
  const h = heroOf({}); delete h.lv; const ids = Object.keys(ITEMS).filter(id => !['titan'].includes(id));
  return Object.assign(h, { level, xp: 33, next: 1, bag: ids.slice(), found: ids.slice(), dust: 77, wins: 210, catches: 3, friends: 9, plus: { sword6: 3, chest5: 2 }, uses: { 38: 20, 8: 11 }, mastery: { 38: 5 }, bosses: { nian: 2 }, discoveries: ['a'],
    gear: { weapon: 'sword6', chest: 'chest5', helmet: 'helmet4', boots: 'boots3', cloak: 'cloak1' }, tree: level > 10 ? { tough: 3, hand: 3, eye: 2, gap: 3 } : { tough: 1 }, who: 'xin',
    per: { lan: { skills: [1, 38, 23, 16], sets: [[1, 38, 23, 16]], kind: 'sword', tree: level > 10 ? { spark: 3, skin: 3 } : { spark: 1 } }, bo: { skills: [1, 38, 23, 16], sets: [], kind: 'sword' } }, ...more });
};
const KEPT = ['bag', 'found', 'dust', 'wins', 'catches', 'friends', 'plus', 'uses', 'mastery', 'bosses', 'discoveries', 'gear', 'skills', 'sets', 'kits', 'who', 'spec', 'quest', 'sovereign', 'open', 'favorites'];

for (const level of [1, 4, 10]) test(`a save of level ${level} stays as it is`, () => {
  const h = old(level), was = structuredClone(h); mendHero(h);
  assert.equal(h.level, level); assert.equal(h.xp, 33); assert.equal(h.before, undefined); assert.deepEqual(h.tree, was.tree); assert.deepEqual(h.per, was.per); assert.equal(h.next, nextXP(level)); for (const k of KEPT) assert.deepEqual(h[k], was[k], k);
});
for (const level of [11, 37, 40, 60]) test(`a save of level ${level} starts again at level 10 and keeps everything; a second time changes nothing; it can be put back`, () => {
  const h = old(level, level === 40 ? { open: true } : {}), was = structuredClone(h); mendHero(h);
  assert.equal(h.level, START); assert.equal(h.xp, 0); assert.equal(h.next, nextXP(10)); for (const k of KEPT) assert.deepEqual(h[k], was[k], k);
  assert.equal(costOf(h), 0); assert.equal(freeOf(h), 10); for (const q of Object.values(h.per)) assert.equal(costOf(h, q.tree || {}), 0); assert.deepEqual(h.per.lan.skills, was.per.lan.skills);
  assert.equal(h.before.level, level); assert.equal(h.before.xp, 33);
  for (const id of Object.keys(SPELLS).map(Number)) assert.equal(ownsSpell(h, id), !!h.open || level >= opensAt(id), 'spell ' + id);
  const once = structuredClone(h); mendHero(h); mendHero(h); assert.deepEqual(h, once);
  const s = JSON.parse(JSON.stringify(h)); mendHero(s); assert.deepEqual(s, once, 'and through the store');
  undoRebase(s); assert.equal(s.undone.level, START); delete s.undone; mendHero(s); assert.equal(s.level, level); assert.equal(s.xp, 33); assert.deepEqual(s.tree, was.tree); assert.deepEqual(s.per, was.per); assert.equal(s.before, undefined);
});
test('who climbs again after it is never set back, and nothing is given twice', () => {
  const h = old(37); mendHero(h); const dust = h.dust; let opened = [], gained = [];
  for (let i = 0; i < 40; i++) { const o = gain(h, h.next); opened.push(...o.opened || []); gained.push(...(o.gained || []).map(g => g.level)); mendHero(h); }
  assert.equal(h.level, 50); assert.ok(opened.every(id => opensAt(id) > 37)); assert.deepEqual(gained, [40, 50]); assert.equal(h.dust - dust, ['cloak4', 'cloak5'].reduce((n, id) => n + ITEMS[id].rarity + 1, 0));
  const fresh = heroOf({}); for (let i = 0; i < 20; i++) gain(fresh, fresh.next); mendHero(fresh); assert.equal(fresh.level, 21); assert.equal(fresh.before, undefined, 'began after it');
});
test('who had opened everything, or beat the last one, keeps that', () => {
  const h = old(44, { sovereign: true, quest: 3, form: true }); mendHero(h); assert.ok(ownsSpell(h, 8) && h.form && h.sovereign); assert.equal(titleOf(h)[0], 'Iron Sovereign'); const g = old(60); mendHero(g); assert.equal(titleOf(g)[0], 'Sky Master'); assert.equal(reachOf(g), 60); assert.equal(rebase(null), false);
});
test('a tree of ten points can be made at once, one of eleven not', () => {
  const h = old(37); mendHero(h); changeHero(h, { tree: { tough: 3, eye: 3, spark: 3, feet: 1 } }); assert.equal(freeOf(h), 0); assert.throws(() => changeHero(h, { tree: { tough: 3, eye: 3, spark: 3, feet: 2 } }));
});
test('worn things above your level work partly: nobody naked, nobody as strong as before', () => {
  const h = old(37), strong = statsOf(h); mendHero(h); const now = statsOf(h), bare = statsOf({ ...h, gear: { weapon: 'sword0' } });
  assert.ok(now.hp > bare.hp && now.attack > bare.attack && now.defence > bare.defence); assert.ok(now.attack < strong.attack && now.hp < strong.hp);
  const at = (level, gear) => statsOf({ ...h, level, tree: {}, gear }), set = g => ({ weapon: 'sword' + g, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + g])) }), all = (l, g) => at(l, set(g)).attack;
  assert.deepEqual(heldOf(FREE, { attack: 9 }), {}); assert.deepEqual(heldOf(10, { attack: .4, hp: 50 }), {}); assert.ok(all(10, 6) >= all(10, 5) && all(10, 5) >= all(10, 4), 'the better one stays the better one');
  assert.ok(fullFrom(h) > 10 && fullFrom(h) <= FREE); assert.equal(fullFrom({ ...h, gear: { weapon: 'sword0' } }), 10); assert.ok(statsOf({ ...h, level: 1 }).attack > 1);
});
test('so many animals of your own level: about 6 from 5, 10 from 10, 18 from 20, 31 from 35, always more (the owner, 28-12-2026: a bit more from monsters)', () => {
  for (const [l, n] of [[5, 5.6], [10, 10.4], [20, 18.4], [35, 31.2]]) { const got = nextXP(l) / worthOf({ level: l, mine: l }); assert.ok(Math.abs(got - n) < .6, l + ': ' + got); }
  for (let l = 1; l < TOP_LEVEL - 1; l++) { assert.ok(nextXP(l + 1) > nextXP(l)); assert.ok(animalsFor(l + 1) > animalsFor(l)); } assert.equal(nextXP(TOP_LEVEL), 0);
});
test('far below you: next to nothing. A giant of your level: most of a level (the owner, 28-12-2026: bosses much more). Nobody jumps through half the game', () => {
  for (let l = 13; l < 60; l++) assert.ok(worthOf({ level: l - 12, mine: l }) <= 4); for (let l = 2; l < 59; l++) for (let w = 1; w < 59; w++) assert.ok(worthOf({ level: w + 1, mine: l }) >= worthOf({ level: w, mine: l }), l + ' ' + w);
  for (const l of [5, 10, 20, 30, 45]) assert.ok(Math.abs(worthOf({ level: l, mine: l, boss: 'nian' }) / nextXP(l) - .8) < .01);
  for (const l of [1, 5, 10, 20]) { const h = heroOf({}); h.level = l; h.next = nextXP(l); reward(h, { level: 45, boss: 'empress', casts: [], reactions: [] }, () => .5); assert.ok(h.level - l <= (l < 5 ? 5 : 2), l + ' -> ' + h.level); }
});
test('with the flag of the service: 40 becomes 12, the screen goes on from 40; without it 40 becomes 10 and nothing is added', async () => {
  const game = async flag => { const db = memoryDb(), core = createCore(db); let now = 1.8e12, n = 0; const run = (action, args = {}, shown = flag) => core.run({ staff: 'me', shown, action, args: { rid: `shown-${n++}`, ...args }, now: now += 5000, roll: () => .4 });
    await run('start', { species: 'vonkel' }); await db.tx('me', async t => { const p = await t.player(); p.hero = old(40); await t.savePlayer(p); }); return { run, db }; };
  const A = await game(true), h = (await A.run('hello')).hero; assert.equal(h.level, 12); assert.equal(h.xp, 0); assert.equal(shownOf(h), 40); assert.equal(h.before.level, 40); assert.equal(costOf(h), 0); assert.equal(freeOf(h), 12);
  const was = old(40); for (const k of KEPT) assert.deepEqual(h[k], was[k], k); assert.deepEqual((await A.run('hello')).hero, h, 'a second time changes nothing'); assert.deepEqual((await A.run('hello', {}, false)).hero, h);
  const up = structuredClone(h); gain(up, up.next); mendHero(up, true); assert.equal(up.level, 13); assert.equal(shownOf(up), 41); undoRebase(up); assert.equal(up.level, 40); assert.equal(shownOf(up), 40); assert.equal(up.ahead, undefined);
  const B = await game(false), o = (await B.run('hello')).hero; assert.equal(o.level, 10); assert.equal(o.ahead, undefined); assert.equal(shownOf(o), 10);
  for (const level of [4, 10, 12]) { const q = old(level); mendHero(q, true); assert.equal(q.level, level); assert.equal(q.ahead, undefined); }
  assert.equal(SHOWN.length, 1); assert.match(SHOWN[0], /^[0-9a-f]{64}$/); assert.equal(await isShown('00000000-0000-0000-0000-000000000000'), false);
});
test('the number on the screen never reaches a rule', () => {
  const h = old(40); mendHero(h, true); const plain = structuredClone(h); delete plain.ahead; assert.deepEqual(statsOf(h), statsOf(plain)); assert.deepEqual([freeOf(h), reachOf(h), fullFrom(h), titleOf(h)], [freeOf(plain), reachOf(plain), fullFrom(plain), titleOf(plain)]);
  const a = structuredClone(h), b = structuredClone(plain); for (const q of [a, b]) reward(q, { level: 12, casts: [], reactions: [] }, () => .5); assert.equal(a.xp, b.xp); assert.equal(a.level, b.level);
  const all = d => readdirSync(new URL(d, import.meta.url)).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(d + f, import.meta.url), 'utf8')]);
  for (const [f, text] of all('../../web/sky/echo/rules/')) if (f !== 'mood.js') assert.ok(!/\bshownOf\b|\.ahead\b/.test(text), f); for (const [f, text] of all('../../web/sky/combat/')) if (/^(rt_|profile)/.test(f)) assert.ok(!/\bshownOf\b|\bh\.ahead\b|\bhero\??\.ahead\b|\bstats\.ahead\b/.test(text), f);
});

test('the number on the screen goes up with the level, is never below it, and at 60 both are 60', () => {
  for (const from of [13, 20, 40, 41, 59, 60]) { const h = old(from); mendHero(h, true); let was = 0; assert.equal(shownOf(h), Math.min(59, from)); assert.ok(shownOf(h, 13) > shownOf(h, 12) || from >= 59);
    for (let l = 12; l <= TOP_LEVEL; l++) { const n = shownOf(h, l); assert.ok(n >= was && n >= l && n <= TOP_LEVEL, `${from}: ${l} says ${n}`); if (l < TOP_LEVEL) assert.ok(n < TOP_LEVEL); was = n; } assert.equal(shownOf(h, TOP_LEVEL), TOP_LEVEL); assert.equal(shownOf(h, 61), 61); }
});
test('put back after another character was chosen: everybody the own points of before, nobody loses any, and what stood there is kept', () => {
  for (const next of ['lan', 'bo', 'own']) { // one with points of before, one without, one never played
    const h = old(37), was = structuredClone(h); mendHero(h); assert.equal(h.before.who, 'xin'); changeHero(h, { tree: { feet: 2 } }); changeHero(h, { who: next }); const own = structuredClone(h.tree);
    const now = structuredClone(h); assert.ok(undoRebase(h)); assert.equal(h.who, next); assert.equal(h.level, 37); assert.equal(h.xp, 33);
    assert.deepEqual(h.per.xin.tree, was.tree, next); assert.deepEqual(next === 'lan' ? h.tree : h.per.lan.tree, was.per.lan.tree, next); if (next !== 'lan') assert.deepEqual(h.tree, own, next);
    assert.equal(h.undone.level, 10); assert.equal(h.undone.who, next); assert.deepEqual(h.undone.per.xin, { feet: 2 }); assert.deepEqual(h.undone.tree, now.tree); assert.equal(h.before, undefined); for (const q of [h.tree, ...Object.values(h.per).map(p => p.tree || {})]) assert.ok(costOf(h, q) <= 37);
    changeHero(h, { who: 'xin' }); assert.deepEqual(h.tree, was.tree); const once = structuredClone(h); mendHero(h); assert.deepEqual(h, once); assert.equal(undoRebase(h), false);
  }
});
test('put back when somebody has climbed past the old level: the new level and the new points stay', () => {
  const h = old(13), was = structuredClone(h); mendHero(h); for (let i = 0; i < 5; i++) gain(h, h.next); h.xp = 7; changeHero(h, { tree: { feet: 2 } }); assert.equal(h.level, 15);
  undoRebase(h); assert.equal(h.level, 15); assert.equal(h.xp, 7); assert.equal(h.next, nextXP(15)); assert.deepEqual(h.tree, { feet: 2 }); assert.deepEqual(h.per.lan.tree, was.per.lan.tree, 'who has given out nothing since gets the own ones back');
});
test('an animal 12 levels below you gives nothing better than green and one dust, also an old or a strong one', () => {
  for (const [level, wild] of [[60, 48], [60, 18], [37, 20], [29, 17]]) for (let i = 0; i < 60; i++) { const h = heroOf({}); h.level = level; h.next = nextXP(level); h.wins = 9; let n = i; const dust = h.dust;
    const out = reward(h, { level: wild, hard: true, casts: [], reactions: [], more: 3 }, () => (n = (n * 7919 + 13) % 997) / 997); for (const g of out.gained || []) assert.ok(ITEMS[g.id].rarity <= 1, g.id); assert.equal(h.dust - dust, 1 + (out.gained || []).reduce((s, g) => s + (g.dust || 0), 0)); }
  let blue = 0; for (let i = 0; i < 60; i++) { const h = heroOf({}); h.level = 28; h.wins = 9; let n = i; const out = reward(h, { level: 17, hard: true, casts: [], reactions: [] }, () => (n = (n * 7919 + 13) % 997) / 997); blue += (out.gained || []).filter(g => ITEMS[g.id].rarity > 1).length; } assert.ok(blue > 0, 'eleven below: as it was');
});
