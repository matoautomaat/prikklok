// Coral Beach is glad about the princess: what they say and do while her palace stands, when it has melted, when it is a friend's, and when she walks with you.
//   node --test tests/sky/beach_joy.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { LINES, TIME, createPlan, linesOf, stateOf } from '../../web/sky/echo/beach/joy_plan.js';

const TABLE = [ // your palace, a friend's, she beside you -> what they talk of
  [{ own: true }, 'mine'], [{ own: true, her: true }, 'her'], [{ own: true, friend: true }, 'mine'], [{ friend: true }, 'friend'], [{ friend: true, her: true }, 'friend'], [{}, ''], [{ her: true }, ''],
];
const run = (P, sec, s) => { const l = []; for (let i = 0; i < sec * 20; i++) { const w = P.step(.05, s); if (w) l.push([w, +(i / 20).toFixed(1)]); } return l; }, plan = () => { const kept = new Set(); return { kept, P: createPlan({ told: k => kept.has(k), tell: k => kept.add(k), rnd: () => .5 }) }; };

test('stands, melted, a friend, with her: one table', () => { for (const [q, want] of TABLE) assert.equal(stateOf(q), want, JSON.stringify(q)); });
test('every line is short, in English and Chinese, and nobody says of a friend\'s palace that you brought her home', () => {
  assert.ok(linesOf('mine', 'cheer').length + linesOf('mine', 'chat').length >= 12); for (const l of LINES) { assert.equal(l.say.length, 2); assert.ok(l.say[0].length <= 46, l.say[0]); assert.match(l.say[1], /[\u4e00-\u9fff]/); assert.ok(l.say[1].length <= 18, l.say[1]); assert.equal(l.say[0].includes('{name}'), l.say[1].includes('{name}')); }
  for (const l of LINES.filter(q => q.when === 'friend')) assert.doesNotMatch(l.say[0], /princess|you brought|home/i); assert.deepEqual(linesOf('', 'chat'), []); assert.ok(linesOf('her', 'greet').length >= 3); assert.equal(linesOf('mine', 'greet').length, 0);
});
test('the first time they cheer together, after that they chat', () => {
  const { P, kept } = plan(), l = run(P, 60, { state: 'mine', key: 'sn.1.beach', near: true }); assert.equal(l[0][0], 'big'); assert.ok(l[0][1] < 1); assert.ok(kept.has('sn.1.beach')); const c = l.slice(1); assert.ok(c.length >= 4 && c.every(q => q[0] === 'chat')); assert.ok(c[0][1] > TIME.big); for (let i = 1; i < c.length; i++) assert.ok(c[i][1] - c[i - 1][1] >= TIME.chat[0]);
});
test('a game or a fight: not a word, and the cheering waits until it is over', () => {
  const { P } = plan(); assert.deepEqual(run(P, 40, { state: 'mine', key: 'k', near: true, quiet: true }), []); assert.equal(run(P, 2, { state: 'mine', key: 'k', near: true })[0][0], 'big');
});
test('with your back to them nothing is spent: they cheer when you see them', () => {
  const { P, kept } = plan(), s = { state: 'mine', key: 'k', near: true }; assert.deepEqual(run(P, 40, { ...s, sees: false }), []); assert.equal(kept.size, 0); assert.equal(run(P, 1, { ...s, sees: true })[0][0], 'big');
});
test('when you come back they cheer a little, but not again within some minutes', () => {
  const { P } = plan(), s = { state: 'mine', key: 'k' }; run(P, 5, { ...s, near: true }); run(P, 30, s); assert.ok(!run(P, 5, { ...s, near: true }).some(q => q[0] === 'small'), 'too soon'); run(P, TIME.again, s); assert.equal(run(P, 2, { ...s, near: true })[0][0], 'small'); run(P, TIME.again, { ...s, near: true }); assert.ok(!run(P, 60, { ...s, near: true }).some(q => q[0] !== 'chat'), 'who stays hears no new cheer');
});
test('the moment the palace has melted it is over, once, and the next palace is cheered again', () => {
  const { P } = plan(); run(P, 20, { state: 'mine', key: 'sn.1.beach', near: true }); const l = run(P, 60, { near: true }); assert.deepEqual(l, [['end', 0]]); assert.equal(run(P, 2, { state: 'mine', key: 'sn.2.beach', near: true })[0][0], 'big');
});
test('every line comes by before one comes back', () => { const { P } = plan(), n = linesOf('mine', 'chat').length, l = new Set(); for (let i = 0; i < n; i++) l.add(P.line('mine', 'chat')); assert.equal(l.size, n); assert.ok(P.line('mine', 'chat')); assert.equal(P.line('', 'chat'), null); });
test('sounds that a file adds later are known: the crowd', async () => {
  const { bake, createLandSound } = await import('../../web/sky/echo/lands_sound.js'); await import('../../web/sky/echo/beach/joy_sound.js'); const S = createLandSound(() => null, { key: 'skerry' });
  for (const k of ['joy_big', 'joy_small', 'joy_hey']) { assert.ok(S.has(k), k); const it = bake(k); let r; do r = it.next(); while (!r.done); let top = 0, end = 0; for (const v of r.value) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } end = Math.abs(r.value.at(-1)); assert.ok(top > .5 && top <= 1, k); assert.ok(end < .05, k + ' ends softly'); } assert.ok(!S.has('nothing')); S.dispose();
});
test('quiet in every fight, a ball game, at the food and when you sit: no cheer begins, and one that is on stops', async () => {
  const { createJoy } = await import('../../web/sky/echo/beach/joy.js'), one = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const make = () => { // the beach without a picture: four people before the lens, your palace stands
    const parts = {}, crowd = { list: [0, 1, 2, 3].map(i => ({ x: -60 + i, z: 52, yaw: 0, home: [0, 0, 0], a: { seen: true, y: 0, move: 'idle', end: false, play() {}, at: () => ({ x: i - 1.5, y: 0, z: -10 }) } })) }, s = { n: 1, e: 2, b: 2, t0: 1, base: 1, until: 9e15 }, X = { parts, me: { x: -60, y: 0, z: 52 }, C: { ground: () => 0 }, store: { now: () => 5e12, state: { tales: { snow: s } } }, w: { camera: { aspect: 2, matrixWorldInverse: { elements: one }, projectionMatrix: { elements: [.1, 0, 0, 0, 0, .1] } } } };
    const o = { fighting: false, eats: '' }, J = createJoy({ X, crowd: () => crowd, busy: () => o.eats }), go = sec => { let was = ''; for (let i = 0; i < sec * 20; i++) { J.update(.05, { fighting: o.fighting }); was ||= J.cheering; } return was; }; return { X, parts, crowd, o, J, go };
  };
  assert.equal(make().go(8), 'big', 'without any of it they do cheer');
  const WHY = { 'a fight': b => { b.parts.combat = { on: true }; }, 'the sea beast': b => { b.o.fighting = true; }, 'food': b => { b.o.eats = 'beach.eat'; }, 'a seat': b => { b.X.sit = {}; }, 'a match': b => { b.crowd.match = { live: true }; }, 'a ball game': b => { b.crowd.game = { inside: true }; } };
  for (const [name, f] of Object.entries(WHY)) { const a = make(); f(a); assert.equal(a.go(20), '', name + ': none begins'); const b = make(); for (let i = 0; i < 200 && !b.J.cheering; i++) b.go(.05); assert.equal(b.J.cheering, 'big'); f(b); b.go(.1); assert.equal(b.J.cheering, '', name + ': it stops'); assert.equal(b.crowd.hush, false, name); }
});
