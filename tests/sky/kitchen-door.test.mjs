// THE KITCHEN GAME, the door (web/sky/echo/kitchen/door.js) and how the cooks are drawn between the ticks (index.js): the button is there in the kitchen and nowhere else,
// a table of a friend makes it "Cook together", nothing is fetched before somebody asks, and a cook never jumps on the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDoor } from '../../web/sky/echo/kitchen/door.js';
import { createDrawn } from '../../web/sky/echo/kitchen/index.js';
import { create, step } from '../../web/sky/echo/kitchen/rules.js';

const world = () => { const me = { x: -19.6, y: 0.15, z: 0 }, o = { room: 'kitchen', kitchen: {} }, D = createDoor({ me, t: k => k, place: { part: n => (n === 'kitchen' ? o.kitchen : null), site: p => p, come() {}, get room() { return o.room; }, hop() {}, play: () => true, parts: {} } }); return { me, o, D }; };
const line = me => { const L = { me, f: null, list: () => [], send: () => true, hear(f) { L.f = f; return () => { L.f = null; }; } }; return L; };
const says = (id, ...a) => ({ k: 'q', id, d: JSON.stringify(a) });

test('the button: in the kitchen, nearer at the middle table, gone when the kitchen is gone', () => {
  const { me, o, D } = world(), at = D.near; assert.equal(at.id, 'cook'); assert.equal(at.label, 'do.cook'); assert.equal(at.d, 1.2); me.x = -24; assert.ok(D.near.d > at.d); o.room = 'hall'; assert.equal(D.near, null); o.room = 'kitchen'; o.kitchen = null; assert.equal(D.near, null); assert.equal(D.busy, ''); assert.equal(D.menuOpen, false);
});
test('a table of a friend: "Cook together" while it waits, not when it is full, not for one that is somebody else\'s, gone when it begins', () => {
  const { D } = world(), L = line('me1'), label = () => D.near.label; D.join(L); const P = { id: 'an', name: 'An' }; L.f(P, says('abcdefgh', 'open', 1, 0, ['an'], [1])); assert.equal(label(), 'do.cook.join');
  L.f(P, says('abcdefgh', 'go', 1, 0, 5, 9e12, ['an', 'bo'])); assert.equal(label(), 'do.cook'); L.f(P, says('abcdefgh', 'open', 1, 0, ['bo'], [1])); assert.equal(label(), 'do.cook'); L.f(P, says('abcdefgh', 'open', 1, 0, ['an', 'b', 'c', 'd'], [1])); assert.equal(label(), 'do.cook');
  for (const d of ['{}', 'null', '[', '[]', '["open"]', '["open",1,0,"an"]']) L.f(P, { k: 'q', id: 'abcdefgh', d }); assert.equal(label(), 'do.cook'); L.f(P, { k: 'in', id: 'abcdefgh' });
  L.f(P, says('abcdefgh', 'open', 1, 0, ['an'], [1])); D.join(null); assert.equal(L.f, null); assert.equal(label(), 'do.cook'); D.join(L); assert.ok(L.f); D.dispose(); assert.equal(L.f, null); assert.equal(D.near, null); D.dispose();
});
test('the door is small and brings nothing with it', () => {
  const s = readFileSync(new URL('../../web/sky/echo/kitchen/door.js', import.meta.url), 'utf8'); assert.ok(s.length < 6000); assert.ok(!/^import /m.test(s)); assert.deepEqual([...s.matchAll(/import\('([^']+)'\)/g)].map(m => m[1]), ['./index.js']);
});
test('a cook glides on the screen: also with uneven pictures, a press that comes early, and a sudden stop', () => {
  const S = create({ shift: 0, people: 1, seed: 4 }), D = createDrawn(); while (S.ph === 'count') step(S, [{ mx: 0, mz: 0 }]); D.reset(S); let acc = 0, t = 0, far = 0, was = null, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, DT = 0.05;
  const one = q => { D.before(S); step(S, [q]); D.after(S, acc); acc -= DT; };
  for (let i = 0; i < 900; i++) {
    const dt = 0.008 + rnd() * 0.03, a = Math.floor(t / 0.7), q = { mx: [1, -1, 0, 0, 0.7][a % 5], mz: [0, 0, 1, -1, 0][a % 5] }; t += dt; acc += dt; if (i % 37 === 0 && acc > 0 && acc < DT) one(q); let n = 0; while (acc >= DT && n++ < 4) one(q);
    const c = D.draw(dt, acc)[0]; if (was) far = Math.max(far, Math.hypot(c.x - was.x, c.z - was.z) / dt); was = { x: c.x, z: c.z }; assert.ok(Math.hypot(c.x - S.cooks[0].x, c.z - S.cooks[0].z) < 0.5);
  }
  assert.ok(far < 9, 'fastest ' + far.toFixed(1) + ' m/s on the screen');
});
