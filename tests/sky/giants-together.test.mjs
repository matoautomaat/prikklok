// A giant together (web/sky/echo/mates_pack.js): the shared bar, who counts in it, what a friend's page can not do, and joining by choice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPack, gather, SHIFT, MOST } from '../../web/sky/echo/mates_pack.js';
import { readFileSync } from 'node:fs';
import { createLair, JOIN } from '../../web/sky/combat/lair.js';

const fight = (life, o = {}) => ({ kind: 'giant', n: 1, over: null, foes: [{ id: 'nian', boss: true, seen: true, life, x: 10, z: 0 }], events: [], ...o });
const mine = (hp = 1000) => ({ id: 'nian', boss: 'nian', hp, max: 1000 });

test('two people: the life of one giant, every blow counts for both; alone there is no shared bar', () => {
  const P = createPack(); P.update(mine()); assert.equal(P.bar(mine()), null);
  P.hear('a', 'An', fight(.5)); P.update(mine(800)); const b = P.bar(mine(800)); assert.deepEqual([b.max, b.people], [1000, 2]); assert.ok(b.hp > 0 && b.hp <= 500); assert.match(b.line, /An/); assert.ok(P.bar(mine(700)).hp < b.hp);
  const Q = createPack(); Q.hear('b', 'Bo', fight(.8)); assert.ok(Math.abs(Q.bar(mine(500)).hp - b.hp) < 1e-9, 'the same on his screen');
  P.hear('c', 'Cy', fight(1)); assert.equal(P.bar(mine(800)).people, 3); P.hear('d', 'Di', { ...fight(1), foes: [{ ...fight(1).foes[0], id: 'holle' }] }); assert.equal(P.bar(mine(800)).people, 3, 'another giant is another fight'); P.hear('e', 'Ed', { ...fight(1), kind: 'wild' }); assert.equal(P.bar(mine(800)).people, 3);
});
test('who falls or goes takes the part along; who wins fells it for you too, and both hear it', () => {
  const told = [], P = createPack({ tell: s => told.push(s) }), hunt = 'open-7'; P.hear('a', 'An', fight(.4, { hunt })); P.hear('c', 'Cy', fight(.6)); P.update(mine(500));
  P.hear('c', 'Cy', fight(.6, { over: 'lose' })); assert.equal(P.bar(mine(500)).people, 2); assert.ok(!P.of('nian')[0].done);
  P.hear('a', 'An', fight(.1, { over: 'win', hunt })); P.update(mine(500)); assert.deepEqual(P.of('nian').map(q => [q.who, q.done, q.hunt]), [['a', true, hunt]]); assert.equal(P.bar(mine(500)).hp, 0);
  P.hear('a', 'An', null); P.update(mine(0)); P.update(null); assert.deepEqual(told, ['Down together! An and you']); assert.equal(P.parts.size, 0); P.update(null); assert.equal(told.length, 1);
  const u = [], Q = createPack({ tell: s => u.push(s) }); Q.hear('a', 'An', fight(.4)); Q.update(mine(5)); Q.update(null); Q.hear('a', 'An', fight(0, { over: 'win' })); Q.update(null); assert.deepEqual(u, [], 'you walked off: nothing to celebrate');
});
test('a win from before your own fight began fells nothing of yours; one that you missed because his line was away does', () => {
  const P = createPack(), won = fight(0, { over: 'win', hunt: 'open-8', n: 4 }); P.hear('a', 'An', won); P.update(mine()); P.hear('a', 'An', won); P.update(mine()); assert.equal(P.of('nian').length, 0, 'the giant that he beat before'); P.hear('a', 'An', fight(0, { over: 'win', hunt: 'open-9', n: 5 })); assert.ok(P.of('nian')[0].done, 'another one, while you fight');
  const Q = createPack(); Q.hear('a', 'An', fight(.4, { hunt: 'open-9' })); Q.update(mine()); Q.beat('a', 'nian', 'open-1'); Q.beat('a', 'nian', ''); Q.beat('x', 'nian', 'open-9'); assert.ok(!Q.of('nian')[0].done); Q.beat('a', 'nian', 'open-9'); assert.ok(Q.of('nian')[0].done);
});
test('whatever a friend\'s page says, your own giant stays as it was', () => {
  const P = createPack(), e = Object.freeze(mine(700));
  for (const life of [-5, 0, 1e9, NaN, Infinity, undefined]) { P.hear('a', 'An', fight(life)); P.update(e); const b = P.bar(e); if (b) { assert.ok(b.hp >= 0 && b.hp <= 1000 && b.max === 1000, String(life)); } }
  for (let i = 0; i < 40; i++) P.hear('x' + i, 'X', fight(1)); assert.ok(P.parts.size <= MOST);
  assert.deepEqual(e, mine(700));
});
test('a friend is put around your giant as he stands around his, never further than allowed', () => {
  const F = { o: { x: 12, z: 0 }, fight: fight(1) }, at = { x: 14, z: 3 }; for (let i = 0; i < 200; i++) { F.o = { x: 12, z: 0 }; F.fight = fight(1); gather(F, at, 1 / 30); }
  assert.ok(Math.hypot(F.o.x - at.x - 2, F.o.z - at.z) < .05); assert.ok(Math.hypot(F.fight.foes[0].x - at.x, F.fight.foes[0].z - at.z) < .05);
  for (let i = 0; i < 200; i++) { F.o = { x: 12, z: 0 }; F.fight = fight(1); gather(F, { x: 90, z: 90 }, 1 / 30); } assert.ok(Math.hypot(F.o.x - 12, F.o.z) <= SHIFT + .01);
  for (let i = 0; i < 200; i++) { F.o = { x: 12, z: 0, ground: true }; F.fight = fight(1); gather(F, { x: 90, z: 0 }, 1 / 30, x => x < 15); } assert.ok(F.o.x < 15 && F.o.x > 12, 'not over an edge');
  for (let i = 0; i < 300; i++) { F.o = { x: 12, z: 0 }; F.fight = null; gather(F, null, 1 / 30); } assert.deepEqual(F.o, { x: 12, z: 0 });
});
test('a friend\'s giant never begins with you by itself; a blow or the button does', () => {
  const g = { id: 'nian', giant: true, x: 0, y: 0, z: 0, yaw: 0, stand: { x: 0, y: 0, z: 9, yaw: 0 }, r: 12, team: [['nian', 20]] }; let lent = true, noticed = 0; const p = { x: 0, y: 0, z: 0 };
  const land = { body: () => (lent ? null : {}), lent: () => (lent ? {} : null), bowed: () => false, awake: () => true, heard: () => true, notice() { noticed++; }, calm() {} };
  const L = createLair({ C: { guards: [g] }, p, land: () => land, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: 30 }), sees: () => true, reach: () => 3, clock: () => 0 }); Object.assign(p, { x: L.all[0].at.x, z: L.all[0].at.z + 4 });
  for (let i = 0; i < 100; i++) assert.equal(L.update(.1, true), null); assert.equal(noticed, 0); assert.equal(L.near(), null); assert.ok(L.near(true)); assert.ok(L.hand());
  lent = false; let begun = null; for (let i = 0; i < 100 && !begun; i++) begun = L.update(.1, true); assert.ok(begun); assert.equal(noticed, 1);
});
test('a friend has drawn the giant away: your blow counts where you see it, a kept one too; without a friend only at its own place', () => {
  const g = { id: 'nian', giant: true, x: 0, y: 0, z: 0, yaw: 0, stand: { x: 0, y: 0, z: 9, yaw: 0 }, r: 12, team: [['nian', 20]] }, p = { x: 0, y: 0, z: 0 }, his = { id: 'nian', x: 0, z: 0 }; let lent = true;
  const land = { body: () => (lent ? null : {}), lent: () => (lent ? {} : null), bowed: () => false, awake: () => true, heard: () => true, notice() {}, calm() {} };
  const L = createLair({ C: { guards: [g] }, p, land: () => land, tickets: { why: () => '', get: () => ({}), want() {} }, hero: () => ({ level: 30 }), sees: () => false, reach: () => 3, clock: () => 0, friend: (r, id) => id === his.id && Math.hypot(his.x - p.x, his.z - p.z) < r });
  const at = L.all[0].at; Object.assign(his, { x: at.x + 10, z: at.z }); Object.assign(p, { x: at.x + 12, z: at.z }); assert.ok(L.hand(), 'he fights it ten metres from its place'); assert.equal(L.span(g), JOIN);
  his.x = at.x + 1; assert.equal(L.hand(), null, 'it is not where you strike'); assert.equal(L.span(g), L.arm(g)); his.x = p.x = at.x + JOIN + 1; assert.equal(L.hand(), null, 'too far to begin'); Object.assign(p, { x: at.x + 12 }); his.x = p.x; lent = false; assert.equal(L.hand(), null);
});
test('a blow at the giant of a friend begins at once, its entrance is only for who wakes it', () => {
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), f = s.slice(s.indexOf('  function enter(n, mine) {')), first = f.slice(0, f.indexOf('return rouse(n, mine);')); assert.match(first, /lair\?\.lent\?\.\(g\.id\)/); assert.ok(!/take\(/.test(first), 'asked before its body is taken');
});
