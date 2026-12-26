// 55 Mirror Self after the fight: the three stay until their time is over and join the next one with what is left. The real rules, the real store and service.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { carryIn, carryOut, mirrorIn, staying } from '../../web/sky/combat/rt_carry.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import { createWalk } from '../../web/sky/combat/mirror_walk.js';
import { createTeller, createTale, meet, hear, threeOf, cleanThree } from '../../web/sky/echo/mates_say.js';

const T0 = 1760000000000, LASTS = SPELLS[55].lasts[0] / 60;
const stats = (skills = [55], more = {}) => ({ level: 9, attack: 14, hp: 9000, defense: 5, crit: 0, haste: 0, cdr: 0, family: 'sword', skills, ranks: {}, ...more });
const foe = (hp = 90000) => ({ id: 'a', species: 'mosso', x: 0, y: 0, z: 4, yaw: Math.PI, level: 5, hp, max: hp, dummy: true });
const fight = (o = {}) => createCombat({ player: { id: 'me', x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: {} }, enemies: [foe(o.hp)], stats: o.stats || stats(), seed: 3, floor: () => 0, visible: () => true, at: o.at ?? T0, charge: o.charge || null });
const run = (F, s, press = () => ({})) => { for (let i = 0; i < s * 60 && !F.result; i++) F.step(press(i)); return F; };

test('what is left goes along as one moment in the time of the world, and the next fight begins with exactly that', () => {
  const F = fight(); F.hero.charge[55] = 400 /* full, whatever a spell needs */; run(F, 1.2, i => i === 1 ? { skill: 55 } : {}); assert.ok(F.hero.mirror, 'they are there');
  run(F, 3); const left = staying(F), out = carryOut(F); assert.ok(left > LASTS - 5 && left < LASTS); assert.equal(out.mirror, Math.round(T0 + (F.t + left) * 1000));
  const at = Math.round(T0 + F.t * 1000) + 4000, G = fight({ at, charge: JSON.parse(JSON.stringify(out)) }); assert.equal(G.hero.mirror.all.length, 3); assert.ok(Math.abs(staying(G) - (left - 4)) < .002);
  assert.equal(carryOut(G).mirror, out.mirror, 'nothing happened yet: the same moment, so nothing to tell');
  const seen = []; for (let i = 0; i < 60; i++) { G.step({}); for (const e of G.events) if (e.type === 'spell' && e.skill === 55) seen.push(e); } assert.deepEqual(seen.filter(e => e.stage === 'start').map(e => [e.copy, e.again]).sort(), [[0, true], [1, true], [2, true]]);
  run(G, left); assert.equal(G.hero.mirror, null); assert.equal(carryOut(G).mirror, 0);
});
test('they fight along in the next one, and end on their moment', () => {
  const F = fight({ charge: { mirror: T0 + 6000 } }), hp = F.enemies[0].hp; let end = 0; for (let i = 0; i < 600; i++) { F.step({}); if (F.events.some(e => e.type === 'spell' && e.skill === 55 && e.stage === 'end')) end ||= F.t; }
  assert.ok(F.enemies[0].hp < hp); assert.ok(Math.abs(end - 6) < .05, String(end));
});
test('nothing to gain: never longer than the spell, never six, not without the spell, not after a defeat, not from a strange number', () => {
  assert.ok(staying(fight({ charge: { mirror: T0 + 9e6 } })) <= LASTS); for (const mirror of [T0 - 1, T0 + 200, 0, -5, 'x', null, NaN, Infinity]) assert.equal(fight({ charge: { mirror } }).hero.mirror ?? null, null, String(mirror));
  assert.equal(fight({ charge: { mirror: T0 + 9000 }, stats: stats([1]) }).hero.mirror ?? null, null); assert.equal('mirror' in carryOut(fight({ stats: stats([1]) })), false);
  const F = fight({ charge: { mirror: T0 + 9000 } }), all = F.hero.mirror.all, until = all[0].pool.until; F.hero.charge[55] = 400 /* full, whatever a spell needs */; run(F, 2, i => ({ skill: i % 7 ? 0 : 55 })); assert.equal(F.hero.mirror.all, all); assert.equal(all[0].pool.until, until, 'casting again does not renew them');
  F.result = 'lose'; assert.equal(carryOut(F).mirror, 0); assert.equal(mirrorIn({ mirror: T0 }, undefined), 0); assert.deepEqual(carryIn(stats(), { mirror: 5 }), {});
});
test('a fight without a moment (the endless rooms, the straw) neither takes nor changes it', () => { const F = createCombat({ player: { id: 'me', x: 0, y: 0, z: 0, yaw: 0, ground: {} }, enemies: [foe()], stats: stats(), seed: 3, floor: () => 0, visible: () => true, charge: { mirror: T0 + 9000 } }); assert.equal(F.hero.mirror ?? null, null); assert.equal('mirror' in carryOut(F), false); });

// ---- walking along
const you = (x = 0, z = 0, y = 0) => ({ x, y, z, yaw: 0 }), GR = { look: 'grass' };
test('they run with you, each on its own side, jump where you jumped and stand still when you do', () => {
  const W = createWalk({ floor: () => 0, visible: () => true }), me = you(), p = { vx: 0, vy: 0, vz: 6, ground: GR }; W.begin(null, 1); let high = 0;
  for (let i = 0; i < 180; i++) { me.z += .1; const u = (i - 90) / 30; me.y = u > 0 && u < 1 ? 4 * u * (1 - u) : 0; p.ground = me.y ? null : GR; W.step(1 / 60, me, p); if (i > 60) for (const q of W.all) { assert.ok(Math.hypot(q.x - me.x, q.z - me.z) < 5); assert.ok(Math.hypot(q.x - me.x, q.z - me.z) > .6); } high = Math.max(high, ...W.all.map(q => q.y)); }
  assert.ok(high > .7, 'jumped ' + high); assert.ok(W.all.every(q => q.p.vz > 4)); p.vz = 0; for (let i = 0; i < 120; i++) W.step(1 / 60, me, p);
  assert.ok(W.all.every(q => Math.hypot(q.p.vx, q.p.vz) < .05 && Math.abs(q.y) < .01)); for (const a of W.all) for (const b of W.all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .8);
});
test('over a narrow bridge they come one behind the other and nobody walks in the air', () => {
  const floor = x => Math.abs(x) < .6 ? 0 : -Infinity, W = createWalk({ floor, visible: () => true }), me = you(), p = { vx: 0, vy: 0, vz: 5, ground: GR }; W.begin(null, 1);
  for (let i = 0; i < 300; i++) { me.z += 5 / 60; W.step(1 / 60, me, p); if (i > 60) for (const q of W.all) assert.ok(Math.abs(q.x) < .6 && Math.abs(q.y) < .05, `${i} ${q.n} ${q.x} ${q.y}`); }
  const z = W.all.map(q => me.z - q.z).sort((a, b) => a - b); assert.ok(z[0] > .7 && z[1] - z[0] > .5 && z[2] - z[1] > .5, String(z));
});
test('put somewhere else, they are there as well; hidden, they come back at your side', () => {
  const W = createWalk({ floor: () => 0, visible: () => true }), me = you(), p = { vx: 0, vy: 0, vz: 0, ground: GR }; W.begin([you(1), you(-1), you(0, -1)], 1); W.step(1 / 60, me, p); assert.ok(W.all.every(q => !q.fresh));
  me.x = 80; W.step(1 / 60, me, p); assert.ok(W.all.every(q => q.fresh && Math.hypot(q.x - 80, q.z) < 2.2)); W.step(1 / 60, me, p, { hidden: true }); me.x = 0; W.step(1 / 60, me, p); assert.ok(W.all.every(q => Math.hypot(q.x, q.z) < 2.2)); W.end(); assert.equal(W.on, false);
});

test('put on an edge or a narrow spot without a path: each on its own free place on the ground, or not seen; never three in one, never in the air', () => {
  for (const floor of [x => x < .3 ? 0 : -Infinity, (x, z) => Math.abs(x) < .3 ? 0 : -Infinity, (x, z) => Math.hypot(x, z) < .5 ? 0 : -Infinity]) { const W = createWalk({ floor, visible: () => true }), me = you(0, 0, 1.2), p = { vx: 0, vy: 0, vz: 0, ground: null }; W.begin(null, 1);
    for (let i = 0; i < 120; i++) { me.y = Math.max(0, 1.2 - i / 30); p.ground = me.y ? null : GR; W.step(1 / 60, me, p); } const l = W.all.filter(q => !q.none); for (const a of l) { assert.ok(Math.abs(a.y) < .05 && Number.isFinite(floor(a.x, a.z)), JSON.stringify([a.x, a.y, a.z])); for (const b of l) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .6); } }
});

// ---- friends
test('friends hear from when until when, once, also who comes later; an older page says nothing', () => {
  let t = 1000; const S = createTeller(), P = { track: { when: 0 } }; S.start(() => t); assert.equal(S.hi().c, undefined); S.mirror(8000); assert.ok(S.waits); const m = S.show(); S.sent(); assert.deepEqual(m.c, [1000, 9000]); assert.equal(S.show().c, undefined);
  meet(P, {}); assert.equal(threeOf(P), 0); hear(P, m, 0); P.track.when = 900; assert.equal(threeOf(P), 0); P.track.when = 2000; assert.equal(threeOf(P), 7000); const Q = { track: { when: 2000 } }; meet(Q, S.hi()); assert.equal(threeOf(Q), 7000);
  t = 4000; S.mirror(0); hear(P, S.show(), 0); assert.equal(threeOf(P), 7000, 'as you see him now they still walk'); P.track.when = 4001; assert.equal(threeOf(P), 0);
  for (const v of [null, 3, [1], [0, 1e9], ['a', 2], [NaN, 1]]) assert.equal(cleanThree(v), null); assert.ok(createTale());
});
