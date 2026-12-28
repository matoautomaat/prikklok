// The longer fight of Warlord Ashyoke (27-12-2026): the call of his three cows is a part of its own, the glowing ground leaves you alone while you get up, and the two new moves.
//   node --test tests/sky/ashyoke-herd.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs'; import { HERD3, herdOf, shelled } from '../../web/sky/combat/rt_slagherd.js'; import { WRATH, scorch } from '../../web/sky/combat/rt_wrath.js';
import { ABOUT, TREAD, STAMP, marksOf } from '../../web/sky/combat/rt_ashyoke.js'; import { contains } from '../../web/sky/combat/rt_space.js'; import { levelFor } from '../../web/sky/echo/rules/story_form.js';

const R = await load(), l = [];
for (const story of [true, false]) for (const kind of ['good', 'normal']) for (let seed = 1; seed <= 16; seed++) {
  const o = { story, called: null, act: 0, stood: 0, gone: 0, hard: [], free: [], burnt: 9, heavy: null, red: 0 }; let was = null, F0;
  o.end = R.fight('ashyoke', kind, { seed, live: true, ...(story ? { him: 24, above: -2, story } : {}), watch(F) {
    F0 = F; const e = F.primary, on = shelled(F, e); if (was !== null && e.hp > 0) for (const v of F.events) {
      if (v.type === 'hit' && v.to === e && v.combo && v.tier !== 'tick' && !v.answer) (on ? o.hard : o.free).push(v.amount / e.max);
      if (v.type === 'hurt' && v.from === e) { if (v.shape?.lies) { if (o.heavy !== null) o.burnt = Math.min(o.burnt, F.t - o.heavy); } else if (v.amount >= .2 * F.hero.max) o.heavy = F.t; } }
    for (const v of F.events) if (v.type === 'anvilcall') { o.called = e.hp / e.max; o.act = e.phase; }
    if (on) { o.stood++; if (e.phase > 2) o.red++; } was = e.hp;
  } }); o.F = F0; l.push(o);
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
test('he always calls in his second act, at half his life, however hard your blow was', () => { const c = l.filter(o => o.called !== null); assert.ok(c.length > 50, String(c.length)); for (const o of c) { assert.equal(o.act, 2); assert.ok(o.called > .4 && o.called <= HERD3.at, String(o.called)); } assert.ok(l.every(o => o.end.result !== 'win' || o.called !== null), 'nobody wins past the herd'); });
test('as long as one of them lives his hide is hard, and it is over when the last one falls', () => {
  const hard = mean(l.flatMap(o => o.hard)), free = mean(l.flatMap(o => o.free)); assert.ok(hard < .3 * free, `${hard} ${free}`);
  const w = l.filter(o => o.end.result === 'win'); assert.ok(w.length > 25); for (const o of w) assert.ok(o.stood > 60 * 12 && o.stood < 60 * 110, `${o.stood / 60} s`); assert.ok(mean(w.map(o => o.red / o.stood)) < .1, 'the last act begins without them');
  const F = { enemies: [{ slag: true, hp: 1 }] }, e = { summoned: { left: 0 } }; assert.ok(shelled(F, e)); F.enemies[0].hp = 0; assert.ok(!shelled(F, e)); assert.equal(herdOf(F).length, 0); assert.ok(!shelled(F, { summoned: null }));
});
test('no burn while you lie there or get up after a heavy blow', () => {
  assert.ok(Math.min(...l.map(o => o.burnt)) >= WRATH.ashyoke.cool - .02, String(Math.min(...l.map(o => o.burnt))));
  const e = { boss: 'ashyoke', phase: 2 }, s = { lies: true }, F = h => ({ t: 10, hero: { max: 100, ...h } }); assert.equal(scorch(F({ winded: .3 }), e, s), 0); assert.equal(scorch(F({ hurled: {} }), e, s), 0); assert.equal(scorch(F({ unburnt: 11 }), e, s), 0); assert.equal(scorch(F({}), e, s), 100 * WRATH.ashyoke.floor);
});
test('horns and kick: beside him you are safe from both; in, out, in: never everywhere at once, a second and more between them', () => {
  const o = { x: 0, y: 0, z: 0, yaw: 0, duration: 1.25 }, [a, b] = marksOf('about', o), at = (x, z) => ({ x, y: 0, z }); assert.ok(contains(a, at(0, 4)) && !contains(a, at(0, -4)) && contains(b, at(0, -4)) && !contains(b, at(0, 4))); for (const x of [-4, 4]) assert.ok(!contains(a, at(x, 0)) && !contains(b, at(x, 0))); assert.ok(Math.abs(b.at - a.at - ABOUT.every) < 1e-9);
  const t = marksOf('tread', o); assert.equal(t.length, 3); assert.deepEqual(t.map(s => contains(s, at(0, 2))), [false, true, false]); assert.deepEqual(t.map(s => contains(s, at(0, 7))), [true, false, true]); for (let i = 1; i < 3; i++) assert.ok(t[i].at - t[i - 1].at >= 1); assert.notEqual(TREAD.every, TREAD.last); assert.ok(STAMP.far > 7);
});
test('beside a friend he is never of a higher level than alone', () => { for (let a = 5; a <= 60; a += 5) for (let b = 5; b <= 60; b += 5) for (const needs of [true, false]) for (const his of [true, false]) assert.ok(levelFor(43, { level: a, needs }, his ? [b] : []) <= levelFor(43, { level: a, needs }), `${a} ${b}`); });
