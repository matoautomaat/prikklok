// The finale: who gets the long film is decided by the rules, once, and nothing about the fight changes by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { hall } from './demons_hall.mjs';
import { BLOWS, trial } from '../../web/sky/combat/rt_finale.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { border } from '../../web/sky/combat/rt_demon_boss.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { busyWith } from '../../web/sky/combat/rt_spells.js';
import { carryOut } from '../../web/sky/combat/rt_carry.js';
import { newRunner } from '../../web/sky/sim.js';
import { SPELLS, FULL_COSTS, classOf, needOf } from '../../web/sky/echo/rules/spells.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';

const numbers = (id, rank) => Object.fromEntries(Object.entries(SPELLS[id]).map(([k, v]) => [k, Array.isArray(v) ? v[Math.min(rank, v.length) - 1] : v]));
const GREAT = Object.keys(SPELLS).map(Number).filter(id => classOf(id) === 'ultimate'), AT = 1760000000000, R = await load();
// A real fight with the ticket of the service: a strong hero, so that it is short, and one great spell that is full at the start.
function begin(giant, id, { seed = 3, attack = 1.6, up = 12 } = {}) {
  const { C, land } = R.C(giant), g = C.guards.find(q => q.id === giant), level = g.team[0][1], s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = 9 / d, stats = R.stats(level + up, 3); let sent = null;
  Object.assign(stats, { skills: [id], attack: stats.attack * attack, hp: stats.hp * 6, crit: .2 });
  const setup = { version: HUNT_VERSION, map: C.seed, land, seed: seed * 7919 + 11, stats, charge: { [id]: needOf(id, stats.cdr) }, animals: [{ id: giant, species: giant, boss: giant, level, family: undefined }] };
  const p = Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, z: s.z + (g.stand.z - s.z) * k, y: g.stand.y, yaw: g.stand.yaw, ground: true });
  const D = beginOpen({ do: async (what, a) => { sent = a; return {}; } }, { C, player: p, ticket: { hunt: 'h', at: AT, setup }, animals: [{ id: giant, ...s }], at: AT });
  return { D, F: D.F, setup, sent: () => sent };
}
const seen = F => { const l = []; return { l, watch: f => { for (const e of f.events) if (['finale', 'death', 'cast'].includes(e.type)) l.push({ type: e.type, skill: e.skill, late: e.late, at: f.frame, result: f.result, left: f.primary.hp }); } }; };
// The program keeps its great spell until the giant is nearly down, as a player would.
function play(giant, id, o) {
  const q = begin(giant, id, o), { F, D } = q, s = seen(F), step = D.advance; let kept = null;
  D.advance = I => { const e = F.primary; if (I.skill === id && !(e.phase === 3 && e.hp < e.max * (o?.under ?? .04))) { I.skill = 0; I.held = 0; I.attack = true; } kept = F.finale; step(I); if (kept) assert.ok(!F.finale, 'one step after the film it is over'); };
  const out = R.fight(giant, 'good', { given: D, seed: o?.seed || 3, watch: s.watch }); return { ...q, out, l: s.l };
}
test('a great spell that ends it: told at the cast, one step later the giant falls, once; the service comes to the same end', async () => {
  let films = 0; for (const id of [53, 47, 60, 58, 49, 48, 57, 37, 8]) {
    const q = play('nian', id), f = q.l.filter(e => e.type === 'finale'), dead = q.l.filter(e => e.type === 'death'); assert.equal(q.out.result, 'win', 'spell ' + id); assert.ok(f.length <= 1, 'once'); assert.equal(dead.length, 1);
    if (f.length) { films++; assert.equal(f[0].skill, id); assert.equal(dead[0].at, f[0].at + 1); assert.equal(dead[0].skill, id); assert.ok(f[0].left > 0, 'it stands during the film'); if (!f[0].late) assert.equal(q.l.filter(e => e.type === 'cast' && e.at === dead[0].at).length, 1, 'paid when it strikes'); }
    await q.D.finish(); const a = q.sent(), r = await serverEngine.open(q.setup, a.open, a.tape, 10800); assert.equal(r.result ?? r.how ?? (r.won ? 'win' : ''), 'win', JSON.stringify(r).slice(0, 200));
  }
  assert.ok(films >= 7, films + ' of 9 ended with the film');
});
test('the spells that last keep their film for the blow that ends it', () => {
  const q = play('nian', 40, { under: .3 }), f = q.l.filter(e => e.type === 'finale'); assert.equal(q.out.result, 'win'); assert.equal(f.length, 1); assert.equal(f[0].late, true); assert.equal(f[0].skill, 40);
  for (const id of [55, 59, 53]) { const { F } = begin('nian', id); for (let i = 0; i < 60; i++) F.step({}); const e = F.primary; e.phase = 3; e.hp = 9; assert.equal(hit(F, e, 500, 'wind', id, { secondary: id === 55 }), false); assert.equal(e.hp, 9, 'held back'); assert.equal(F.finale.skill, id); assert.equal(F.finale.late, true); hit(F, e, 500, 'fire'); assert.equal(e.hp, 9, 'nobody else ends it meanwhile'); F.hero.hp = 1; F.step({ escape: true }); assert.equal(F.result, 'win'); assert.equal(e.hp, 0); }
  const { F } = begin('nian', 53); F.step({}); F.primary.phase = 3; F.primary.hp = 1; hit(F, F.primary, 500, 'fire'); assert.equal(F.result, 'win', 'an ordinary blow ends it at once'); assert.ok(!F.finale);
});
test('looking whether it would end it changes nothing at all', () => {
  const { F } = begin('nian', 53); for (let i = 0; i < 200; i++) F.step({}); F.primary.phase = 3; F.primary.hp = 40; F.primary.wet = 3; const flat = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && typeof v === 'object' ? Object.entries(v).filter(([, x]) => typeof x !== 'object') : v])), say = () => JSON.stringify([flat(F.primary), flat(F.hero), F.events.length, F.fields.length, F.enemies.length, F.result]), was = say(), dice = F.rand;
  for (const id of GREAT) if (BLOWS[id]) assert.equal(trial(F, F.primary, id, numbers(id, 1)), true, 'spell ' + id); assert.equal(say(), was); assert.equal(F.rand, dice);
  F.primary.hp = F.primary.max; assert.equal(trial(F, F.primary, 53, numbers(53, 1)), false); F.primary.hp = F.primary.max * .36; F.primary.phase = 2; F.primary.hp = 5; assert.equal(trial(F, F.primary, 53, numbers(53, 1)), false, 'not before its last part');
});
test('every great spell is either foreseen or late, and no other spell ever has a film', () => { for (const id in BLOWS) assert.ok(GREAT.includes(+id)); for (const id of GREAT) if (![40, 55, 59].includes(id)) assert.ok(BLOWS[id], id + ' has no row in BLOWS (allowed, but then its film always begins at the strike)'); });
test('a lord of the castle: only in its last part', () => { const F = hall([{ species: 'knell', z: 5 }]), e = F.enemies[0]; F.stats.ranks = {}; F.run(1); e.demon = true; F.horde.border = (q, n) => border(F, q, n); e.hp = 5; assert.equal(trial(F, e, 53, numbers(53, 1)), false, 'its border holds it'); e.reign.phase = 2; const was = JSON.stringify(e); assert.equal(trial(F, e, 53, numbers(53, 1)), true); assert.equal(JSON.stringify(e), was); });
test('an ordinary animal has no film while not all three are full (with all three it has: finale-full.test.mjs)', () => { const p = Object.assign(newRunner('me'), { ground: true }), F = createCombat({ player: p, enemies: [{ id: 'a', species: 'mosso', level: 1, x: 0, y: 0, z: 3 }], stats: { skills: [53], attack: 50 }, charge: { 53: 2 } }); let n = 0; for (let i = 0; i < 300 && !F.result; i++) { F.step({ skill: i === 2 ? 53 : 0 }); n += F.events.filter(e => e.type === 'finale').length; } assert.equal(F.result, 'win'); assert.equal(n, 0); });
test('after a finishing film with all three full: those are paid once, and nothing holds the next one back in the next fight', () => {
  for (const id of GREAT.filter(id => BLOWS[id])) {
    const make = charge => createCombat({ player: Object.assign(newRunner('me'), { ground: true }), floor: () => 0, enemies: [{ id: 'g', species: 'nian', boss: 'nian', level: 30, x: 0, y: 0, z: 3 }], stats: { skills: [id, 1, 23], level: 30, attack: 50, hp: 1e7, crit: 0 }, charge });
    const F = make({ [id]: 3 }), count = (F, t) => F.events.filter(q => q.type === t && q.skill === id).length; F.step({}); const e = F.enemies[0]; e.phase = 3; e.hp = 5; let films = 0, casts = 0;
    for (let i = 0; i < 90 && !films; i++) { F.step({ skill: i % 2 ? 0 : id }); films += count(F, 'finale'); casts += count(F, 'cast'); } assert.equal(films, 1, 'film of ' + id);
    F.step({}); casts += count(F, 'cast'); assert.equal(casts, 1, id + ' paid once'); assert.equal(e.hp, 0); assert.equal(F.result, 'win'); assert.ok(!busyWith(F, id), id + ' is over with its film (a hall can go on)');
    const kept = carryOut(F); assert.ok(kept[id] >= 3 - FULL_COSTS && kept[id] < 3.5 - FULL_COSTS, `${id} kept ${kept[id]}`); const G = make({ [id]: 1 }); let next = 0; for (let i = 0; i < 90 && !next; i++) { G.step({ skill: i % 2 ? id : 0 }); next += count(G, 'cast'); } assert.equal(next, 1, id + ' at once in the next fight');
  }
});
