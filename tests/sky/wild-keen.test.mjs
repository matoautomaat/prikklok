// Ordinary animals ask something of you, red ones much (the owner, 26-12-2026). Scripted players, not people: tools/wild-lands.mjs. The numbers live in rt_keen.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, sum } from './tools/wild-lands.mjs';
import { KEEN, TEMPER, LEAVE, START, behind, forceOn, heavyOf, keen, mostOn, paceOf, roomFor, turned } from '../../web/sky/combat/rt_keen.js';
import { placeOpen } from '../../web/sky/combat/profile_open.js';
import { SPACE, clash } from '../../web/sky/combat/rt_brain.js';
import { weightOf } from '../../web/sky/combat/rt_beat.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { newRunner, floorAt } from '../../web/sky/sim.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';
import { SPECIES, isFoe } from '../../web/sky/echo/rules/species.js';

const R = await load(), all = [...new Set(Object.values(R.LIVES).flatMap(Object.keys))].filter(s => !isFoe(s)); // THE HERD has its own measure: horned-gate.test.mjs
const row = (kind, levels, above, n = 4) => sum(levels.flatMap(level => all.flatMap(s => Array.from({ length: n }, (_, i) => R.fight(s, kind, { level, above, seed: i + 1 })))));
const F = (level, hp = 1000, left = 1, foe = 1) => ({ stats: { level }, hero: { max: hp, hp: hp * left }, enemies: [{ max: 100, hp: 100 * foe }] });

test('it grows with the level; not for the first ones, giants, helpers, practice and Lantern Deep', () => {
  for (const e of [{ level: 1 }, { level: 2 }]) { assert.equal(forceOn(F(1), e), 1); assert.equal(paceOf(F(1), e), 1); assert.equal(heavyOf(F(1), e), 1); }
  for (const more of [{ boss: 'nian' }, { helper: true }, { dummy: true }, { drill: true }, { life: 1 }]) { const e = { level: 20, ...more }; assert.equal(keen(F(20), e), null); assert.equal(forceOn(F(20), e), 1); assert.equal(mostOn(F(20), e), Infinity); }
  const at = (mine, foe, more) => forceOn(F(mine), { level: foe, species: 'bambas', ...more });
  assert.ok(at(8, 8) > at(5, 5) && at(12, 12) > at(8, 8)); for (const light of [true, false]) { const w = up => weightOf(F(12), { level: 12 + up, species: 'bambas', cue: { light } }); assert.ok(w(5) > w(2) && w(2) > w(0), 'the redder the harder, all of it together'); } assert.ok(at(12, 12, { pack: 3 }) < at(12, 12)); assert.ok(at(12, 5) >= 1);
  assert.ok(at(12, 17, { cue: { light: false } }) > at(12, 17, { cue: { light: true } }), 'the clear, heavy blow is the one to watch');
  for (const id in TEMPER) assert.ok(SPECIES.some(s => s.id === id), id);
});
test('one blow never takes your whole life, also not of a red one', () => {
  assert.equal(mostOn(F(20), { level: 20 }), KEEN.blow[0] * 1000); assert.ok(mostOn(F(20), { level: 60 }) <= 601);
  for (const above of [0, 5, 8]) { const s = row('careless', [6, 24], above, 2); assert.ok(s.most <= 61, `+${above}: ${s.most}% in one blow`); }
});
test('an animal of your own level: won if you mind the signs, but it costs you something', () => {
  const first = row('normal', [3], 0), n = row('normal', [12, 20, 32], 0), g = row('good', [12, 20, 32], 0);
  assert.ok(first.wins === 100 && first.left > 85, JSON.stringify(first)); assert.ok(n.wins >= 93 && n.left <= 80 && n.left >= 66 /* was 52 to 70: the owner, 26-12-2026, wants an animal of your own level to cost you a fifth to a third; measured 75 */, JSON.stringify(n)); assert.ok(g.wins >= 98 && g.left > n.left, JSON.stringify(g)); assert.ok(n.sec >= 10 && n.sec <= 20, JSON.stringify(n));
});
test('a red one, five levels above you: hard, not hopeless; careless players mostly lose', () => {
  const n = row('normal', [14, 20, 32], 5), g = row('good', [14, 20, 32], 5), c = row('careless', [14, 20, 32], 5), young = row('careless', [6, 9], 5);
  assert.ok(n.wins >= 50 && n.wins <= 96, /* W31, the owner 29-12: your blows stay normal whatever its level (was at most 80) */ JSON.stringify(n)); assert.ok(g.wins >= 85, JSON.stringify(g)); assert.ok(c.wins <= 60 /* W31: was 35, when your blows did less to it */, JSON.stringify(c)); assert.ok(young.wins <= 85, 'up to level 10 it still gives air: ' + JSON.stringify(young));
});
test('whoever is losing gets air; whoever is ahead meets the whole animal', () => {
  const e = { level: 20, species: 'bambas', cue: { light: false } }, whole = forceOn(F(20), e), wait = paceOf(F(20), e);
  for (const [left, foe] of [[1, 1], [.8, .7], [.75, .2], [.45, .1]]) { const G = F(20, 1000, left, foe); assert.equal(behind(G, e), 0, left + ' ' + foe); assert.equal(forceOn(G, e), whole); assert.equal(paceOf(G, e), wait); }
  const some = F(20, 1000, .7, .8), far = F(20, 1000, .35, .7); assert.ok(forceOn(some, e) < whole && forceOn(far, e) < forceOn(some, e) && paceOf(far, e) > paceOf(some, e) && paceOf(some, e) > wait); assert.ok(forceOn(far, e) > .3);
  for (const more of [{ boss: 'nian' }, { life: 1 }, { dummy: true }]) { const x = { ...e, ...more }; assert.equal(behind(F(20, 1000, .2, 1), x), 0); assert.equal(paceOf(F(20, 1000, .2, 1), x), 1); }
});
test('a clumsy player with weak gear and hardly a spell still wins at home, and up to level 10 now and then from a red one', () => {
  const a = row('clumsy', [1, 3, 6, 9], 0, 2), b = row('clumsy', [20, 30, 38], 0, 2), red = row('clumsy', [3, 6, 9], 5, 2);
  assert.ok(a.wins >= 85, JSON.stringify(a)); assert.ok(b.wins >= 75, JSON.stringify(b)); assert.ok(red.wins >= 35 && red.wins <= 90 /* W31: normal blows (was at most 75) */, JSON.stringify(red));
});
test('red stays red: from level 16 on no air against five levels more, less and less from 10, still all of it at your own level', () => {
  const at = (mine, up) => behind(F(mine, 1000, .4, .8), { level: mine + up, species: 'bambas' });
  assert.ok(at(9, 5) > .9 && at(10, 5) > .9 && at(12, 5) > .8 && at(13, 5) > .65 && at(14, 5) < .6 && at(15, 5) < .35); for (const mine of [16, 20, 40]) { assert.equal(at(mine, 5), 0); assert.equal(at(mine, 9), 0); assert.ok(at(mine, 0) > .9 && at(mine, -3) > .9); }
});
test('and you can always walk away from it: at once, or with not half your life left, also clumsy', () => {
  for (const leave of [2, .45]) { let n = 0, off = 0; for (const level of [9, 20, 35]) for (const s of all) for (const seed of [1, 2]) { const f = R.fight(s, 'clumsy', { level, above: 5, seed, leave }); if (f.at === undefined) continue; n++; if (f.result === 'escape') { off++; assert.ok(f.seconds - f.at < 15, s); } } assert.ok(n > 40 && off >= n * (leave > 1 ? 1 : .85), `${leave}: ${off} of ${n}`); }
});
test('the real animals of a land, as the ticket gives them, are as hard as that: which visit it is (life) never makes one a room of Lantern Deep', () => {
  const C = peak(), at = 1760000000000; let n = 0; C.late?.();
  for (const w of wildsAt(at, C.homes)) {
    const h = C.homes.find(q => q.id === w.home); if (w.level < 12) continue; assert.ok(w.life >= 0, 'the land gives it a life'); let made = null;
    for (let i = 0; i < 12 && !made; i++) { const x = h.x + Math.sin(i / 2) * 3, z = h.z + Math.cos(i / 2) * 3, y = floorAt(C, x, z, h.y + 1); try { made = placeOpen(C, { animals: [w], stats: { level: w.level }, land: 'peak' }, { at, start: { x, y, z, yaw: 0 }, animals: [{ id: w.id, x: h.x, y: h.y, z: h.z, yaw: 0 }] }); } catch { /* a wall between */ } }
    if (!made) continue; const e = made.enemies[0], f = F(w.level); n++; assert.equal(e.life, undefined); assert.equal(e.id, w.id); assert.ok(keen(f, e).k > 0 && weightOf(f, e) > 1.1, w.species);
  }
  assert.ok(n > 20, String(n));
});
test('walking away in a room: the stick away from it for four seconds without a blow; past it to the door only costs a little; a blow starts it again', () => {
  const room = () => ({ stats: { level: 9 }, player: { x: 0, z: 0 }, hero: { hp: 100, max: 100 }, primary: { species: 'bambas', level: 14 }, enemies: [{ x: 0, z: 2, hp: 50, max: 50, species: 'bambas', level: 14 }] });
  const go = (f, z, secs, more = {}) => { for (let i = 0; i < secs * 60; i++) if (turned(f, { x: 0, z, ...more })) return true; return false; };
  const a = room(); assert.equal(go(a, -1, LEAVE - .1), false); assert.equal(go(a, -1, .2), true);
  const b = room(); go(b, -1, 3); go(b, 1, 1); assert.equal(go(b, -1, 1.3), false); assert.equal(go(b, -1, .4), true);
  const c = room(); go(c, -1, 3.8); turned(c, { x: 0, z: -1, attack: true }); assert.equal(go(c, -1, 3.8), false);
  const d = room(); assert.equal(go(d, 0, 20), false, 'standing still is not leaving'); assert.equal(go({ ...room(), primary: { boss: 'nian', level: 14 } }, -1, 20), false, 'a giant has its own way');
});
test('a red one and its Echo do not end you before you saw what you met: no blow above 60 %, room between their big blows, nobody down in the first seconds', () => {
  for (const level of [17, 25, 45]) assert.ok(mostOn({ ...F(level - 5), t: 9 }, { level }) <= 601); assert.ok(mostOn({ ...F(20, 1000, .2), t: 1 }, { level: 40 }) < 200, 'early it always leaves something'); assert.ok(mostOn({ ...F(20, 1000, .2), t: START + .1 }, { level: 40 }) > 200);
  const a = { level: 25, hp: 9 }, b = { level: 25, hp: 9 }, G = big => ({ ...F(20), t: 5, warnings: [], blow: { e: b, t: 5, big } }); assert.ok(roomFor(F(20), a) >= .79); assert.equal(roomFor(F(20), { level: 20 }), 0); assert.equal(roomFor(F(20), { level: 25, life: 1 }), 0);
  assert.equal(clash(G(false), a, [1]), false, 'two quick ones as always'); for (const [was, now] of [[true, false], [false, true]]) { assert.equal(clash(G(was), a, [1.1], now), true); assert.equal(clash(G(was), a, [1.25], now), false); }
  assert.equal(clash(G(true), { level: 20, hp: 9 }, [SPACE + .1], true), false, 'at your own level nothing changes');
  let lost = 0; for (const s of all) for (const level of [13, 20, 30]) for (const seed of [1, 2]) { const r = R.fight(s, 'clumsy', { level, above: 5, seed }); if (r.result === 'lose') { lost++; assert.ok(r.seconds >= START - .1, `${s} ${level}: ${r.seconds}`); } } assert.ok(lost > 20);
});
test('a blow never gets softer when the level of the monster goes up: from three below you to eight above, alone and in a group, normal and red', async () => {
  const { weightOf } = await import('../../web/sky/combat/rt_beat.js'), { grown } = await import('../../web/sky/combat/rt_plain.js'), { forceOf } = await import('../../web/sky/combat/rt_nature.js');
  for (const mine of [5, 14, 22, 25, 38]) for (const pack of [undefined, 3]) for (const plain of [true, false]) { let was = 0; for (let up = -3; up <= 8; up++) {
    const level = mine + up, e = { level, pack, species: 'bambas', cue: plain ? { light: true, plain } : { light: false } }, F = { t: 9, stats: { level: mine }, hero: { max: 1000, hp: 1000 }, enemies: [{ max: 1, hp: 1 }] };
    const now = weightOf(F, e) * forceOf(level) * (plain ? grown(e) * (1 + .014 * (level - 1)) : 1); assert.ok(now >= was, `you ${mine}, it ${up}, ${pack || 1}, ${plain ? 'normal' : 'red'}: ${now.toFixed(2)} after ${was.toFixed(2)}`); was = now; } }
});
