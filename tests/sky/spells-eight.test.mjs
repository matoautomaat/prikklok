// The eight spells of combat/rt_does_two.js: what each of them promises. That they end, cost one use and are the same on the server: spells-more.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';
import '../../web/sky/combat/sound_spells.js';
import { POSE, BONES } from '../../web/sky/combat/spell_pose.js';
import { PICTURES } from '../../web/sky/combat/view_spells_more.js';
import { SOUNDS } from '../../web/sky/combat/sound_spells_more.js';
import { MORE_ART } from '../../web/sky/combat/glyph_spells_more.js';

const world = ({ id, rank = 1, at = [[0, 2.4], [1.4, 3], [-1.6, 3.4]], stats = {}, floor = () => 0, visible, make = createCombat, boss, still }) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible,
    enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss && { boss }), ...(still && { stationary: true }) })),
    stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank }, shield: SPELLS[id].gear === 'shield', ...stats } });
  for (const e of F.enemies) { e.hp = e.max = 9000; e.rest = 999; } F.hero.charge[id] = 99; return F;
};
const play = (F, id, n, each = () => {}, more = {}) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id, ...more }); all.push(...F.events); each(F, i); } return all; };
const told = (all, id, stage) => all.filter(e => e.type === 'spell' && e.skill === id && e.stage === stage), lost = e => 9000 - e.hp;

test('47 Sky Hand lifts everybody at once, holds them and puts every one of them down again', () => {
  const F = world({ id: 47 }), high = [0, 0, 0], all = play(F, 47, 240, F => F.enemies.forEach((e, i) => { high[i] = Math.max(high[i], e.lift || 0); }));
  assert.ok(high.every(h => h > 2.4), 'up: ' + high); assert.ok(F.enemies.every(e => !(e.lift > 0))); assert.equal(told(all, 47, 'land').length, 3); assert.ok(F.enemies.every(e => lost(e) > 0));
  const scene = SPELLS[47].slam / 60; assert.ok(scene >= 1 && scene <= 2);
});
test('48 Tide Dragon goes once round you before it goes through all of them', () => {
  const F = world({ id: 48 }); let round = 0, was = null; const all = play(F, 48, 400, F => { const q = F.fields.find(f => f.kind2 === 'dragon'); if (!q || q.beat > q.coil) return; const a = Math.atan2(q.x - F.player.x, q.z - F.player.z); if (was !== null) round += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; });
  assert.ok(round > 5.5, 'round ' + round); assert.equal(new Set(told(all, 48, 'land').map(e => e.targets[0])).size, 3); assert.equal(told(all, 48, 'end').length, 1); assert.ok(!F.fields.length);
});
test('49 Cold Lines: eight strokes, all of them open at once, about four seconds', () => {
  const F = world({ id: 49 }), all = play(F, 49, 300), s = SPELLS[49];
  assert.equal(told(all, 49, 'pulse').length, 8); assert.equal(told(all, 49, 'peak').length, 1); assert.ok(F.enemies.every(e => lost(e) > 0)); assert.ok(s.busy / 60 > 3.5 && s.busy / 60 < 4.3);
});
test('the greatest three cannot be broken off or hurt you, and are not wasted where nobody stands', () => {
  for (const id of [47, 48, 49]) {
    const F = world({ id }), n = SPELLS[id].free - 8; let hurt = 0; play(F, id, n, (F, i) => { if (F.hero.action?.paid) { const was = F.hero.hp; hurt += was - F.hero.hp; assert.ok(F.hero.safe > 0, id + ' at ' + i); } }, { x: 1 }); play(F, 0, 2, () => {}, { dodge: true, x: 1 });
    assert.equal(F.hero.action?.skill, id, 'a dodge does not end it'); const E = world({ id, at: [[0, 40]] }), none = play(E, id, 60); assert.ok(!none.some(e => e.type === 'cast'), id + ' for nobody'); assert.equal(E.hero.charge[id], 99);
  }
});
test('a wall stops them all: who stands behind it feels nothing', () => {
  const wall = (a, b) => (a.z < 1.5) === (b.z < 1.5);
  for (const id of [48, 50, 51, 53, 54]) { const F = world({ id, visible: wall }); play(F, id, 420); assert.ok(F.enemies.every(e => lost(e) === 0), 'spell ' + id); }
});
test('49 and 54 never carry you over an edge', () => {
  for (const id of [49, 54]) { const F = world({ id, floor: (x, z) => z > 1.2 ? NaN : 0 }); play(F, id, 300); assert.ok(F.player.z <= 1.3, id + ' z ' + F.player.z); assert.ok(Number.isFinite(F.player.y)); }
});
test('50 needs a shield, bounces with your rank and comes back; 51 and 52 need a weapon you hit with yourself', () => {
  for (const rank of [1, 4]) { const F = world({ id: 50, rank }), all = play(F, 50, 300); assert.equal(told(all, 50, 'pulse').length, Math.min(3, SPELLS[50].targets[rank - 1])); assert.equal(told(all, 50, 'land').length, 1); assert.equal(F.hero.thrown, false); }
  for (const [id, stats] of [[50, { shield: false }], [51, { family: 'staff' }], [51, { family: 'bow' }], [52, { family: 'book' }]]) { const F = world({ id, stats }), all = play(F, id, 30); assert.ok(!all.some(e => e.type === 'cast'), id + JSON.stringify(stats)); assert.equal(F.hero.charge[id], 99); }
});
test('51 lets you walk on while you turn', () => { const F = world({ id: 51, at: [[0, 9]] }); play(F, 51, 90, () => {}, { x: 1, z: 0 }); const G = world({ id: 47, at: [[0, 3]] }); play(G, 47, 90, () => {}, { x: 1, z: 0 }); assert.equal(paceOfAction(F) > .5, true); assert.equal(paceOfAction(G) < .1, true); });
const paceOfAction = F => F.hero.action?.pace ?? 1;
test('52 makes your blows longer and stronger, and is over by itself', () => {
  const far = [[0, 3.6]], hit = on => { const F = world({ id: 52, at: far, still: true }); play(F, 52, 40, () => {}, on ? {} : { skill: 0 }); const was = F.enemies[0].hp; for (let i = 0; i < 40; i++) F.step({ attack: i === 0, assist: 0, move: Math.PI /* no leap (rt_reach.js): only the length of the blade */ }); return [was - F.enemies[0].hp, F]; };
  const [n, F] = hit(true); assert.ok(n > 0, 'reaches 3.6 m'); assert.equal(hit(false)[0], 0); for (let i = 0; i < 600; i++) F.step({}); assert.equal(F.hero.edge, null);
});
test('53 goes through everybody on its road and not through who stands beside it', () => { const F = world({ id: 53, at: [[0, 3], [0, 7], [6, 3]], still: true }); play(F, 53, 140); assert.ok(lost(F.enemies[0]) > 0 && lost(F.enemies[1]) > 0); assert.equal(lost(F.enemies[2]), 0); });
test('54 brings you to the one you look at and bursts there', () => { const F = world({ id: 54, at: [[0, 7], [1.5, 7.5], [0, -6]] }), all = play(F, 54, 120); assert.equal(told(all, 54, 'peak').length, 1); assert.ok(F.player.z > 4); assert.ok(lost(F.enemies[0]) > lost(F.enemies[1]) && lost(F.enemies[1]) > 0); assert.equal(lost(F.enemies[2]), 0); });
test('no spell of these gives another way on the server, also while you walk, dodge and hit', () => {
  for (let id = 47; id <= 54; id++) { const run = make => { const F = world({ id, rank: 3, make }); for (let i = 0; i < 700; i++) F.step({ skill: i % 260 ? 0 : id, attack: i % 31 === 0, dodge: i % 97 === 0, x: Math.round(i / 50) % 3 - 1, z: Math.round(i / 70) % 3 - 1 }); return JSON.stringify([F.hero.hp, F.hero.charge, F.player, F.enemies.map(e => [e.hp, e.x, e.y, e.z, e.lift])]); }; assert.equal(run(createCombat), run(server.createCombat), 'spell ' + id); }
});
test('each of the eight has a picture, a pose, a sound and a sign of its own', () => {
  const seen = PICTURES.flatMap(p => p.ids), heard = SOUNDS.flatMap(s => s.ids);
  for (let id = 47; id <= 54; id++) assert.ok(seen.includes(id) && heard.includes(id) && POSE[id] && MORE_ART[id]?.length === 2, 'spell ' + id); assert.ok(BONES[47] && BONES[49] && BONES[51]);
});
