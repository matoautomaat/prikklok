// The companions help by themselves; there is no button for it on the screen. On a keyboard E is help now, and kept down it is wait (or go on again). With the real rules behind it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD, LONG } from '../../web/sky/combat/controller.js';
import { readFileSync } from 'node:fs';
import { dodged, orderNote } from '../../web/sky/combat/interface.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { HELP, HOLD } from '../../web/sky/combat/rt_nature.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';

const nl = a => a, zh = (a, b) => b;
function setup(companions = [{ id: 'a', species: 'vonkel' }, { id: 'b', species: 'dakko' }]) {
  const root = new EventTarget(), win = new EventTarget(), state = { paused: false }, pads = [];
  root.ownerDocument = { defaultView: win }; root.classList = { toggle() {}, remove() {} };
  win.navigator = { getGamepads: () => pads };
  const fight = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, companions,
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, max: 5000 }], stats: { skills: [1, 7, 6, 8] }, floor: () => 0 });
  fight.primary.rest = 60;
  const settings = { assist: .5, pad: { ...PAD } };
  const c = createController({ root, settings, cam: { yaw: 0 }, skills: () => [1, 7, 6, 8], input: { tick() {} }, fight: () => fight,
    available: () => false, paused: () => state.paused, start() {}, menu() {}, back() {} });
  const fire = (on, type, more) => on.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));
  const key = (code, down = true) => fire(win, down ? 'keydown' : 'keyup', { code });
  const run = n => { const out = []; for (let i = 0; i < n; i++) { const a = c.read(); fight.step(a); out.push(a.skill || 0, ...fight.events.filter(e => ['help', 'nohelp', 'hold'].includes(e.type)).map(e => e.type)); } return out.filter(Boolean); };
  const wait = s => { for (let i = 0; i < s * 60; i++) fight.step({}); };
  return { c, key, run, wait, fight, state, pads };
}

test('E asks one companion for help when you let go', () => {
  const s = setup(); s.wait(5); s.fight.companions[0].next = s.fight.companions[1].next = s.fight.t;
  s.key('KeyE'); assert.deepEqual(s.run(5).filter(n => n === HELP), []); s.key('KeyE', false);
  const got = s.run(3); assert.equal(got.filter(n => n === HELP).length, 1); assert.equal(got.filter(n => n === 'help' || n === 'nohelp').length, 1);
});

test('nothing for it on the glass or on a controller: they help by themselves', () => {
  assert.ok(!('mate' in PAD)); assert.doesNotMatch(readFileSync(new URL('../../web/sky/combat/interface.js', import.meta.url), 'utf8'), /buttons\('mate'/);
  const s = setup(), helped = []; for (let i = 0; i < 900; i++) { s.fight.step(s.c.read()); helped.push(...s.fight.events.filter(e => e.by).map(e => e.type)); }
  assert.ok(helped.length > 0); assert.equal(s.fight.hold, false);
});

test('kept down it is wait, once, and letting go adds nothing; again and they go on', () => {
  const s = setup(); s.key('KeyE');
  assert.deepEqual(s.run(Math.floor(LONG * 60) - 1), []);
  assert.deepEqual(s.run(40), [HOLD, 'hold']); assert.equal(s.fight.hold, true);
  s.key('KeyE', false); assert.deepEqual(s.run(5), []);
  s.key('KeyE'); assert.deepEqual(s.run(30), [HOLD, 'hold']); s.key('KeyE', false); assert.equal(s.fight.hold, false);
});

test('while they wait nobody helps by itself, and a tap still does', () => {
  const s = setup(); s.key('KeyE'); s.run(30); s.key('KeyE', false);
  const helped = []; for (let i = 0; i < 900; i++) { s.fight.step({}); helped.push(...s.fight.events.filter(e => e.by).map(e => e.type)); }
  assert.deepEqual(helped, []);
  s.key('KeyE'); s.run(3); s.key('KeyE', false); assert.ok(s.run(3).includes('help'));
});

test('a pause or another window while E is down asks for nothing', () => {
  const s = setup();
  s.key('KeyE'); s.state.paused = true; s.c.read(); s.state.paused = false; s.key('KeyE', false); assert.deepEqual(s.run(5), []);
  s.key('KeyE'); s.c.reset(); s.key('KeyE', false); assert.deepEqual(s.run(5), []);
});

test('an order goes along with a strike and never takes the place of a skill', () => {
  const s = setup(); s.key('KeyE'); s.c.read(); s.key('KeyE', false); s.key('KeyJ'); s.key('KeyJ', false); s.key('Digit2'); s.key('Digit2', false);
  const a = s.c.read(), b = s.c.read(), c = s.c.read();
  assert.equal(a.skill, HELP); assert.ok(a.attack); assert.equal([b, c].filter(i => i.skill === 7).length, 1);
  const tape = createTape(); for (const i of [a, b, c]) assert.equal(tape.push({ ...i, x: 0, z: 0 }).skill || 0, i.skill || 0);
});

test('what the line says, in both languages', () => {
  assert.equal(orderNote({ type: 'nohelp', wait: 2.2 }, nl), 'Je vriend kan over 3 tellen weer helpen'); assert.equal(orderNote({ type: 'nohelp', wait: .4 }, nl), 'Je vriend kan over 1 tel weer helpen');
  assert.equal(orderNote({ type: 'nohelp', wait: 2.2 }, zh), '伙伴还要 3 秒'); assert.equal(orderNote({ type: 'nohelp', wait: 0 }, nl), 'Nog te ver weg');
  assert.equal(orderNote({ type: 'nohelp', wait: null }, nl), 'Er loopt niemand mee'); assert.equal(orderNote({ type: 'hit' }, nl), '');
  assert.equal(dodged({ part: 1, left: 2 }, nl), 'Eerste ontweken, nog 2'); assert.equal(dodged({ part: 1, left: 2 }, zh), '躲开第一个，还有两个');
  assert.equal(dodged({ part: 3, left: 0 }, nl), 'Perfect ontweken'); assert.equal(dodged({}, zh), '完美闪避'); assert.equal(dodged({ part: 2, left: 1 }, nl), 'Weer ontweken, nog 1');
});

test('fallen far below the animal: after six seconds down there you walk on, a jump or a ledge does not count', async () => {
  const { apart, APART } = await import('../../web/sky/combat/integration.js');
  const F = { primary: { hp: 10, y: 9 }, player: { y: 0, ground: {} }, target: null }, run = (n, was = 0) => { for (let i = 0; i < n; i++) was = apart(F, was); return was; };
  assert.equal(APART, 360); assert.equal(run(360), 360);
  F.player.y = 5; assert.equal(run(360), 0); F.player.y = 0; F.target = F.primary; assert.equal(run(360), 0);
  F.target = null; F.player.ground = null; assert.equal(apart(F, 100), 0); F.player.ground = {}; F.primary.hp = 0; assert.equal(run(360), 0);
});

test('taps while the fight is still being made ready: only the last one counts', () => {
  const s = setup(); for (const k of ['KeyJ', 'KeyJ', 'KeyJ', 'ShiftLeft']) { s.key(k); s.key(k, false); }
  s.c.latest(); const a = s.c.read(), b = s.c.read(); assert.ok(a.dodge); assert.ok(!a.attack && !b.attack);
});
