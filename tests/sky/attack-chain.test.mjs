// THE NORMAL ATTACK (rt_chain.js): every weapon its own row, a calm tap a little better than hammering, a held blow, other first blows, and no more power than before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { BEAT, CHAINS, GATHER, OUT, fullOf, wayOfBlow } from '../../web/sky/combat/rt_chain.js';
import { createTape, decodeTape } from '../../web/sky/combat/profile_codec.js';

import { FORMS, rowsOf } from '../../web/sky/combat/view_chain.js';
import { packEvent, unpackEvent } from '../../web/sky/echo/mates_say.js';
import { stance, WIDE } from '../../web/sky/combat/view_stance.js';

const world = (family = 'sword', o = {}, at = {}) => {
  const far = { bow: 5, staff: 4.5, book: 4, wand: 4.5 }[family] || 1.7, F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true, ...at }, floor: () => 0, seed: 5, stats: { family, crit: 0, hp: 1e6, ...o }, enemies: [{ id: 'a', species: 'vonkel', level: 1, x: 0, y: 0, z: far, yaw: Math.PI }] });
  const e = F.primary; e.hp = e.max = 1e7; e.rest = 1e9; return F;
};
// how: press(F, i) -> what the thumb does in this step
function play(F, n, press) { const all = []; for (let i = 0; i < n; i++) { const e = F.primary; e.rest = 1e9; e.stagger = 0; e.stun = 0; e.x = 0; if (e.home) e.hp = Math.max(e.hp, 5e6); F.hero.hp = F.hero.max; F.step(press(F, i) || {}); for (const v of F.events) all.push({ ...v, i }); } return all; }
const calm = () => { let due = 0; return (F, i) => { const a = F.hero.action; if (!a && i >= due) { due = i + 3; return { attack: true }; } return a && a.pulses && !F.hero.beat?.presses && !F.hero.pending ? { attack: true } : {}; }; };
const wild = every => (F, i) => ({ attack: i % every === 0 }), hold = full => (F, i) => ({ attack: !i, press: i > 12 && (!full || (F.hero.gather || 0) < fullOf(F)) });
const worth = (all, s) => all.filter(v => v.type === 'hit' && v.combo).reduce((t, v) => t + v.amount, 0) / s;

test('every weapon has a row of its own, and its last blow is clearly the strongest', () => {
  const seen = new Set();
  for (const [family, l] of Object.entries(CHAINS)) {
    const b = l.slice(1); assert.equal(b.at(-1).as, 3); assert.ok(b.slice(0, -1).every(q => q.as < 3)); assert.ok(b.at(-1).power > 1.5 * Math.max(...b.slice(0, -1).map(q => q.power)), family);
    assert.ok(Math.abs(b.reduce((t, q) => t + q.share, 0) - 1) < 1e-9, family); assert.ok(b.every(q => q.hit > .05 && q.hit < q.time)); seen.add(b.map(q => q.time).join());
  }
  assert.ok(seen.size >= Object.keys(CHAINS).length - 1);
});

test('as much in a second as before: hammering never less, calm a little more, holding never more', () => {
  const was = {}, rows = [];
  for (const family of [...Object.keys(CHAINS), 'wand']) {
    const of = f => worth(play(world(family), 2400, f), 40), q = { calm: of(calm()), wild: of(wild(6)), hold: of(hold(0)), let_: of(hold(1)) }; rows.push([family, q]);
  }
  for (const [family, q] of rows) { const base = rows[0][1].calm; console.log('#', family.padEnd(11), Object.entries(q).map(([k, v]) => `${k} ${v.toFixed(1)}`).join('  ')); void base; was[family] = q; }
  const mid = (was.sword.calm + was.sword.wild) / 2;
  for (const [family, q] of rows) { assert.ok(q.wild < q.calm * .99, family + ' calm is worth a little more'); assert.ok(q.calm < mid * 1.13 && q.wild > mid * .93, family + ' hammering'); assert.ok(q.hold < q.calm * .95 && q.hold > q.calm * .62, family + ' holding'); assert.ok(q.let_ < q.calm * 1.03, family + ' let go in time'); }
});

test('one press for a blow is calm, two are hasty, and a whole calm row ends in a stronger last blow', () => {
  const swings = f => play(world('sword'), 200, f).filter(v => v.type === 'swing').map(v => v.pace || '');
  assert.deepEqual(swings(calm()).slice(0, 4), ['', 'calm', 'calm', 'whole']); assert.ok(swings(wild(5)).slice(1, 5).every(p => p === 'hasty')); assert.ok(BEAT.last < 1.15 && BEAT.hasty > .9);
});

test('kept pressed: one blow, then you gather, and it comes when you let go; a short press gathers nothing; a dodge drops it', () => {
  let F = world(), all = play(F, 90, (F, i) => ({ attack: !i, press: i > 12 && i < 68 })).filter(v => v.type === 'swing'); assert.deepEqual(all.map(v => v.form || ''), ['', 'held']); assert.equal(all[1].combo, 3); assert.ok(all[1].i > 68);
  all = play(world(), 90, (F, i) => ({ attack: !i, press: i > 12 && i < 30 })).filter(v => v.type === 'swing'); assert.equal(all.length, 1);
  F = world(); all = play(F, 120, (F, i) => ({ attack: !i, press: i > 12 && i < 50, dodge: i === 50 })).filter(v => v.type === 'swing'); assert.equal(all.length, 1); assert.equal(F.hero.gather, 0);
  const power = ms => play(world(), 130, (F, i) => ({ attack: !i, press: i > 12 && i < 20 + ms * .06 })).filter(v => v.type === 'hit')[1].amount; assert.ok(power(750) > power(550) * 1.2); assert.ok(GATHER.least > .3);
});

test('out of a run, the air and a dodge the first blow is another one', () => {
  const first = (F, before = () => {}) => { before(F); return play(F, 20, (F, i) => ({ attack: !i })).find(v => v.type === 'swing'); };
  assert.equal(first(world('sword', {}, { vz: 6 })).form, 'rush'); assert.equal(first(world('sword', {}, { ground: null })).form, 'fall');
  const F = world(), all = play(F, 60, (F, i) => ({ dodge: !i, move: Math.PI / 2, attack: i === 14 })); assert.equal(all.find(v => v.type === 'swing').form, 'step');
  const still = first(world()); assert.equal(still.form, undefined);
});

test('a small one is not held still by it, nobody gets life back, and the recording carries the held button', () => {
  const F = world(); F.hero.hp = 50; const e = F.primary; let n = 0; for (let i = 0; i < 400; i++) { e.rest = 1e9; F.step({ attack: !i, press: i > 12 }); n = Math.max(n, e.stun || 0); assert.ok(!F.events.some(v => v.type === 'heal' && !v.tick), 'only the slow breath of every fight (rt_breath.js)'); }
  const T = createTape(), put = []; for (let i = 0; i < 90; i++) put.push(T.push({ attack: !i, press: i > 12 && i < 70 })); assert.deepEqual([...decodeTape(T.encode())], put); assert.ok(put[20].press && !put[80].press);
});

test('the same hands give the same fight, to the last digit', () => {
  const run = () => { const F = world('hammer'); return play(F, 600, (F, i) => ({ attack: i % 41 === 0, press: i % 200 > 120, dodge: i % 170 === 90, move: i % 100 > 50 ? 1 : undefined })).filter(v => v.type === 'hit').map(v => v.amount); }; assert.deepEqual(run(), run());
});

test('every blow has a body of its own, and friends are told which one; a message of an older page still counts', () => {
  for (const [family, l] of Object.entries(CHAINS)) for (const form of [...l.slice(1).map(b => b.form), 'held', 'rush', 'fall', 'step']) if (form) {
    assert.ok(FORMS.includes(form)); if (form === 'cross') continue; const rows = rowsOf(form, stance(family), family, true); assert.ok(rows.length > 3 && rows.every(r => r.length === WIDE && r.every(Number.isFinite)) && rows.some(r => r[0] === 1), family + ' ' + form);
  }
  const l = packEvent('swing', 5, -1, { combo: 3, yaw: 1, heavy: 1, duration: 480, contact: 170, form: FORMS.indexOf('held') }); assert.equal(FORMS[unpackEvent(l).form], 'held'); assert.equal(unpackEvent(l.slice(0, -1)).form, 0);
});
// Both were wrong at first, and a post that stands still did not show it: measured in real fights (vesper.test.mjs).
test('the blow out of a dodge lands no sooner and reaches no further than an ordinary one', () => { // sooner it fell while you still slid away, further it took the place of the leap to your enemy: half of them missed
  assert.ok(OUT.hit >= 1); assert.equal(wayOfBlow('step'), null); for (const l of Object.values(CHAINS)) for (const b of l.slice(1)) assert.ok(!b.wide || b.wide >= 2.55, 'no blow is narrower than it was');
});
test('at one, two and 3.3 taps a second every weapon is worth what the one attack before was, and keeping the thumb down 6 to 13 % less than calm taps', () => { // the lead, 1-1-2027
  // WAS: life a second of the old attack (the same with every weapon but the wand) at every 60, 30 and 18 steps, measured in the same way on the commit before the rows (925d0bbe0)
  const dps = (family, press) => { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, enemies: [{ id: 't', species: 'vonkel', x: 0, y: 0, z: 1.6, dummy: true }], stats: { crit: 0, skills: [1], family }, floor: () => 0 }); Object.assign(F.primary, { rest: 9999, max: 1e9, hp: 1e9 });
    for (let i = 0; i < 7200; i++) { const e = F.primary; e.stun = 0; e.x = 0; e.z = F.player.z + 1.6; F.player.x = 0; F.hero.hp = F.hero.max; F.step({ aim: 0, ...press(F, i) }); } return (1e9 - F.primary.hp) / 120; };
  const tap = n => (F, i) => ({ attack: i % n === 0, press: i % n === 0 }), calm = () => { let saw = null; return F => { const a = F.hero.action, go = a ? a !== saw && a.t >= Math.max(a.contact + .02, a.duration - .07) : F.frame % 30 === 0; if (go && a) saw = a; return { attack: go, press: go }; }; };
  const WAS = { all: [11.53, 23.78, 29.86], wand: [13.94, 28.16, 29.84] };
  for (const family of [...Object.keys(CHAINS), 'wand']) { const was = family === 'wand' ? WAS.wand : WAS.all;
    [60, 30, 18].forEach((n, k) => { const v = dps(family, tap(n)) / was[k]; assert.ok(v > .915 && v < 1.135, `${family}, a tap every ${n} steps: ${v.toFixed(3)} of before`); });
    const h = dps(family, (F, i) => ({ attack: !i, press: true })) / dps(family, calm()); assert.ok(h > .865 && h < .945, `${family} holding: ${h.toFixed(3)} of calm taps`); }
});
test('who holds the button and dodges all the time still strikes: what you gathered stays', () => {
  const s = every => worth(play(world('sword'), 2400, (F, i) => ({ attack: !i, press: i > 12, dodge: i % every === every - 1 })), 40), still = s(1e9); for (const every of [60, 67, 90]) assert.ok(s(every) > still * .5, `a dodge every ${every}: ${s(every).toFixed(1)} of ${still.toFixed(1)}`);
});
