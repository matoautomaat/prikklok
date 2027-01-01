// FULL: with all three saved an ultimate always plays its whole film, whoever stands there; the rules say so, the service comes to the same end, and it takes all three.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { star } from '../../web/sky/combat/rt_full.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { busyWith, gemsNow, usesNow, OVER } from '../../web/sky/combat/rt_spells.js';
import { partsOf } from '../../web/sky/combat/rt_joints.js';
import { herded } from '../../web/sky/combat/rt_herd.js';
import { newRunner } from '../../web/sky/sim.js';
import { SPELLS, CHARGES, FULL_COSTS, isUltimate, needOf, worthOf } from '../../web/sky/echo/rules/spells.js';
import * as server from '../../supabase/functions/echo/rules/spells.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';

const GREAT = Object.keys(SPELLS).map(Number).filter(isUltimate), STAYS = [40, 55, 59], R = await load(), AT = 1760000000000;
const fight = (id, enemies, { had = 3, attack = 1, hp = 1e6, seed = 3, crit = .2, yaw = 0, floor = () => 0 } = {}) => createCombat({ player: Object.assign(newRunner('me'), { x: 0, y: 0, z: 0, yaw, ground: true }), floor, seed, enemies, stats: { hp, skills: [id, 1, 23], level: 30, attack, crit }, charge: { [id]: had } });
const giant = (more = {}) => ({ id: 'g', species: 'nian', boss: 'nian', level: 30, x: 0, y: 0, z: 4, ...more }), beast = (more = {}) => ({ id: 'a', species: 'mosso', level: 30, x: 0, y: 0, z: 3, max: 1e5, hp: 1e5, ...more });
const press = (F, id) => { F.step({}); F.step({ skill: id }); return F.events.find(e => e.type === 'finale') || null; };
const places = F => F.enemies.map(e => [e.x, e.y, e.z, e.yaw].join()), count = (F, type, id) => F.events.filter(e => e.type === type && e.skill === id).length;

test('all three full: every ultimate plays its film before a giant and before an ordinary animal that lives on; everybody stands where he stood', () => {
  for (const id of GREAT) for (const who of [giant(), beast()]) {
    const F = fight(id, [who]), f = press(F, id), e = F.enemies[0], tag = `${id} ${who.id}`; assert.ok(f, tag + ' has its film'); assert.equal(f.skill, id); assert.equal(f.full, true); assert.equal(f.live, true, tag + ' lives'); assert.equal(f.ends, false); assert.equal(f.late, false); assert.equal(f.to, e);
    assert.equal(F.finale.skill, id); assert.equal(gemsNow(F, id), 3, 'not paid yet'); const was = places(F), me = [F.player.x, F.player.y, F.player.z, F.player.yaw].join(), life = F.hero.hp, left = e.hp; F.hero.safe = 0;
    F.step({}); assert.equal(count(F, 'cast', id), 1, tag + ' pays once'); assert.equal(usesNow(F, id), 3 - FULL_COSTS); assert.ok(!F.finale); assert.ok(e.hp > 0); assert.equal(F.result, null); if (!STAYS.includes(id)) assert.ok(e.hp < left, tag + ' hurts it');
    if (!who.boss) { const q = was[0].split(',').map(Number); assert.ok(Math.hypot(e.x - q[0], e.z - q[2]) < .15, tag + ' stands where it stood'); } assert.ok(!e.fly && !(e.lift > 0) && !(e.down > 0)); if (who.boss) assert.ok(!(e.stun > 0), 'no giant is stunned');
    assert.equal([F.player.x, F.player.y, F.player.z, F.player.yaw].join(), me); assert.ok(F.hero.hp >= life, 'nobody hurt you'); assert.ok(F.hero.safe > .3, 'and not at once after it');
    assert.ok(F.events.filter(q => q.type === 'hit' && q.to === e && q.skill === id).length <= 1, 'one number'); let films = 0; for (let i = 0; i < 200; i++) { F.step({}); films += F.events.filter(q => q.type === 'finale').length; } assert.equal(films, 0, 'never two');
  }
});
test('it takes three and gives three: the blows of the same spell without a film, three times', () => {
  for (const id of GREAT.filter(id => !STAYS.includes(id))) {
    const row = () => [0, 1, 2].map(i => ({ id: 'd' + i, species: 'porsela', level: 60, x: i - 1, y: 0, z: 4, hp: 1e8, max: 1e8, stationary: true, dummy: true })), took = had => { const F = fight(id, row(), { had, crit: 0 }); let n = 0, films = 0; for (let i = 0; i < 700; i++) { F.step({ skill: i === 1 ? id : 0 }); for (const e of F.events) { if (e.type === 'hit') n += e.amount; if (e.type === 'finale') films++; } } return [n, films]; };
    const [plain, none] = took(2), [film, one] = took(3); assert.equal(none, 0); assert.equal(one, 1); assert.ok(Math.abs(film / plain - FULL_COSTS) < .12 * FULL_COSTS, `${id}: ${plain} without, ${film} with its film`);
  }
});
test('one or two saved: no film for who lives on, as it was', () => {
  for (const id of GREAT) for (const had of [1, 2, 2.9]) { const F = fight(id, [giant()], { had }); assert.equal(press(F, id), null, `${id} with ${had}`); assert.ok(F.hero.action || STAYS.includes(id)); }
});
test('it falls: the film knows it, the fight is won in the step after it, once; a giant on its last legs too', () => {
  for (const id of GREAT) for (const who of [giant(), beast({ hp: 5 })]) {
    if (STAYS.includes(id) && id !== 59) continue; const F = fight(id, [who], { attack: 60 }); F.step({}); const e = F.enemies[0]; if (who.boss) { e.phase = 3; e.hp = 5; }
    F.step({ skill: id }); const f = F.events.find(q => q.type === 'finale'); assert.ok(f, `${id} ${who.id}`); if (id === 59 && f.live) continue; assert.equal(f.live, false, `${id} ${who.id} falls`); assert.equal(f.ends, true); assert.ok(e.hp > 0, 'it stands during the film');
    F.step({}); assert.equal(e.hp, 0); assert.equal(F.result, 'win'); assert.equal(count(F, 'cast', id), 1); assert.equal(F.events.filter(q => q.type === 'death' && q.to === e).length, 1); assert.equal(usesNow(F, id), 3 - FULL_COSTS);
  }
});
test('what stays with you begins after the film, for as long as ever, and has no second film; the next use has its own', () => {
  const F = fight(40, [giant()]); press(F, 40); F.step({}); assert.ok(F.hero.rage); assert.ok(Math.abs(F.hero.rage.until - F.t - F.hero.rage.most) < .3); const e = F.enemies[0]; e.phase = 3; e.hp = 5; hit(F, e, 500, 'physical', 0, { combo: 1 }); assert.equal(F.result, 'win'); assert.ok(!F.finale);
  const G = fight(55, [giant()]); press(G, 55); G.step({}); assert.equal(G.hero.mirror.all.length, 3); assert.ok(Math.abs(G.hero.mirror.until - G.t - SPELLS[55].lasts[0] / 60) < .4 || !Array.isArray(SPELLS[55].lasts));
  const H = fight(59, [giant()]); press(H, 59); H.step({}); assert.ok(H.hero.courier && !H.hero.courier.gone);
});
test('of several the strongest near you is the star; nobody near: no film', () => {
  const pack = ['a', 'b', 'c'].map((id, i) => ({ id, species: 'mosso', level: 30 + i, x: i * 2 - 2, y: 0, z: 3 })), F = fight(53, pack.map(e => ({ ...e, pack: 3 }))); F.step({}); const most = F.enemies.reduce((a, b) => !!b.leads > !!a.leads || !!b.leads === !!a.leads && b.max > a.max ? b : a); assert.equal(star(F), most); F.step({ skill: 53 }); assert.equal(F.finale.e, most);
  const G = fight(53, [{ id: 'a', species: 'mosso', level: 60, x: 0, y: 0, z: 2 }, giant({ z: 6 })].map(e => ({ ...e, pack: 2 }))); G.step({}); assert.equal(star(G).boss, 'nian'); const H = fight(40, [beast({ z: 17 })]); H.step({}); assert.equal(star(H), null); H.step({ skill: 40 }); assert.ok(!H.finale);
});
test('one of a pack falls and the others live: the film shows its end, the fight goes on', () => {
  const F = fight(37, [{ id: 'a', z: 2 }, { id: 'b', x: 1, z: 2 }, { id: 'c', x: 13, z: 0 }].map(e => ({ species: 'mosso', level: 30, y: 0, ...e, pack: 3 }))); F.step({}); const s = star(F); s.hp = 1; for (const e of F.enemies) if (e !== s) e.hp = 1e6;
  F.step({ skill: 37 }); assert.equal(F.finale.ends, false); F.step({}); assert.equal(F.result, null); assert.equal(count(F, 'cast', 37), 1);
});
test('a tap too much never spends the next one: it waits as long as ever', () => {
  for (const id of GREAT.filter(id => !STAYS.includes(id))) { const F = fight(id, [giant()]); press(F, id); F.step({}); assert.ok(F.hero.charge[id] < needOf(id) * .01, id + ' took all three'); F.hero.charge[id] = needOf(id) * 2; let n = 1; for (let i = 0; i < SPELLS[id].wind + OVER[id] - 3; i++) { F.step({ skill: i % 3 ? 0 : id }); n += count(F, 'cast', id); } assert.equal(n, 1, String(id)); assert.ok(busyWith(F, id) || F.hero.action?.skill === id); assert.ok(F.hero.charge[id] > needOf(id) * 1.99); }
});
test('looking ahead changes nothing, and what it costs is one switch, the same on the server', () => {
  assert.equal(FULL_COSTS, CHARGES, "the owner: it takes all three"); assert.equal(server.FULL_COSTS, FULL_COSTS);
  for (const id of GREAT) { const F = fight(id, [giant(), beast({ x: 1.5 })].map(e => ({ ...e, pack: 2 }))); for (let i = 0; i < 90; i++) F.step({}); const dice = F.rand, say = () => JSON.stringify(F.enemies.map(e => [e.hp, e.x, e.z, e.yaw, e.stagger, e.burn, e.wet, e.frost, e.stun, e.reacts, e.cue?.t])), G = fight(id, [giant(), beast({ x: 1.5 })].map(e => ({ ...e, pack: 2 }))); for (let i = 0; i < 90; i++) G.step({}); assert.equal(say(), JSON.stringify(G.enemies.map(e => [e.hp, e.x, e.z, e.yaw, e.stagger, e.burn, e.wet, e.frost, e.stun, e.reacts, e.cue?.t]))); const was = say(); if (!star(F)) continue; F.step({ skill: id }); if (F.finale) { assert.equal(say(), was, String(id)); assert.equal(F.rand, dice); assert.equal(F.fields.length + F.enemies.filter(e => e.hp <= 0).length, G.fields.length); } }
});

// A real fight with the ticket of the service, played by a program; every ultimate pressed with three saved in the middle of it.
function begin(id, seed) {
  const { C, land } = R.C('nian'), g = C.guards.find(q => q.id === 'nian'), level = g.team[0][1], s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = 9 / d, stats = R.stats(level + 12, 3); let sent = null;
  Object.assign(stats, { skills: [id], attack: stats.attack * 1.6, hp: stats.hp * 6, crit: .2 });
  const setup = { version: HUNT_VERSION, map: C.seed, land, seed: seed * 7919 + 11, stats, charge: { [id]: 3 }, animals: [{ id: 'nian', species: 'nian', boss: 'nian', level, family: undefined }] };
  const p = Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, z: s.z + (g.stand.z - s.z) * k, y: g.stand.y, yaw: g.stand.yaw, ground: true });
  const D = beginOpen({ do: async (what, a) => { sent = a; return {}; } }, { C, player: p, ticket: { hunt: 'h', at: AT, setup, charge: { id: 'before', at: AT, v: { [id]: 3 } } }, animals: [{ id: 'nian', ...s }], at: AT }); return { D, setup, sent: () => sent };
}
test('the service plays it again and comes to the same end, for every ultimate', async () => {
  for (const id of GREAT) {
    const q = begin(id, 5), films = [], out = R.fight('nian', 'good', { given: q.D, seed: 5, watch: f => { for (const e of f.events) if (e.type === 'finale') films.push(e); } }); assert.equal(out.result, 'win', 'spell ' + id); assert.ok(films.some(e => e.full), id + ' had a film with three saved');
    await q.D.finish(); const a = q.sent(), r = await serverEngine.open(q.setup, a.open, a.tape, 10800), F = q.D.F; assert.equal(r.result ?? (r.won ? 'win' : ''), 'win', JSON.stringify(r).slice(0, 200)); assert.equal(r.tick, F.frame, 'the same moment'); assert.ok(r.casts.includes(id)); assert.ok(films.filter(e => e.full).length >= 1); assert.ok(Math.abs(r.charge[id] - F.hero.charge[id] / needOf(id, F.stats.cdr)) < 1e-3, 'the same charges are left');
  }
});
// ---- three uses, three times the blow (the owner's lead, 27-12-2026): never less than three presses, never a giant in one press
test('what stays with you is worth three as well: the courier and the mirrors over their whole time, the bear for three times as long', () => {
  const took = (id, had) => { const F = fight(id, [{ id: 'd', species: 'porsela', level: 60, x: 0, y: 0, z: 4, hp: 1e8, max: 1e8, stationary: true, dummy: true }], { had, attack: 100, crit: 0 }); let n = 0, rage = 0; for (let i = 0; i < 2600; i++) { F.step({ skill: i === 1 ? id : 0 }); rage = Math.max(rage, F.hero.rage?.most || 0); for (const e of F.events) if (e.type === 'hit') n += e.amount; } return { n, rage }; };
  for (const id of [55, 59]) { const k = took(id, 3).n / took(id, 2).n; assert.ok(Math.abs(k - FULL_COSTS) < .15, `${id}: ${k}`); } assert.ok(Math.abs(took(40, 3).rage / took(40, 2).rage - FULL_COSTS) < 1e-6);
});
test('one press never ends more than one act of a giant, however strong you are; in his last act it may end him', () => {
  for (const id of GREAT.filter(id => !STAYS.includes(id))) {
    const F = fight(id, [giant()], { attack: 1e4 }); press(F, id); F.step({}); const e = F.enemies[0]; assert.equal(F.result, null, id + ' first act'); assert.ok(e.hp > e.max * partsOf(e)[1] /* over its border, never over the next: rt_border.js (1-1-2027) */, `${id}: ${e.hp} of ${e.max}`);
  }
});
test('of a pack near your level it still takes no more than half of each, the bound for one great spell; no blow takes more of a lone one than before', () => {
  for (const id of GREAT.filter(id => !STAYS.includes(id))) {
    const F = fight(id, ['a', 'b', 'c'].map((id, i) => ({ id, species: 'mosso', level: 30, x: i - 1, y: 0, z: 3, pack: 3, herd: 3 })), { attack: 1e4 }); F.step({}); const all = F.enemies.slice(); assert.ok(all.every(herded), 'a pack'); F.step({ skill: id }); assert.ok(F.finale); F.step({});
    for (const e of all) assert.ok(e.hp >= e.max * .48 /* the last blows still scratch: one point each */, `${id}: ${e.hp} of ${e.max}`); assert.ok(all.some(e => e.hp < e.max), id + ' hurts them');
  }
  for (const id of [37, 47, 48, 64]) { const F = fight(id, [{ id: 'a', species: 'mosso', level: 30, x: 0, y: 0, z: 3 }], { attack: 1e4 }); press(F, id); F.step({}); const e = F.enemies[0]; assert.ok(e.hp > e.max * .3, `${id}, one blow: ${e.hp} of ${e.max}`); }
});
test('the next use counts for one again, and so does everything that is no such spell', () => {
  const G = fight(53, [giant()]); press(G, 53); G.step({}); assert.equal(worthOf(G.hero, 53), FULL_COSTS); for (let i = 0; i < 400; i++) G.step({}); G.hero.charge[53] = needOf(53); G.step({ skill: 53 }); assert.ok(G.hero.action); assert.equal(worthOf(G.hero, 53), 1); assert.equal(worthOf(G.hero, 1), 1); assert.equal(worthOf(G.hero, 0), 1);
});
