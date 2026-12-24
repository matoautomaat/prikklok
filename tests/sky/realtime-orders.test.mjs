// The order to who walks with you (E, or a controller; no button on the glass): a tap is help now, held down it is wait (or go on again). With the real rules behind it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD, LONG } from '../../web/sky/combat/controller.js';
import { readiness, signOf } from '../../web/sky/combat/orders.js';
import { dodged } from '../../web/sky/combat/interface.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { HELP, HOLD } from '../../web/sky/combat/rt_nature.js';
import { readFileSync } from 'node:fs';
import { createTape } from '../../web/sky/combat/profile_codec.js';

const nl = a => a, zh = (a, b) => b;
function setup(companions = [{ id: 'a', species: 'vonkel' }, { id: 'b', species: 'dakko' }]) {
  const root = new EventTarget(), win = new EventTarget(), state = { paused: false }, pads = [];
  root.ownerDocument = { defaultView: win }; root.classList = { toggle() {}, remove() {} };
  win.navigator = { getGamepads: () => pads };
  const fight = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, companions,
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2 }], stats: { skills: [1, 21, 8, 23] }, floor: () => 0 });
  Object.assign(fight.primary, { rest: 60, max: 5000, hp: 5000 });
  const settings = { assist: .5, pad: { ...PAD } };
  const c = createController({ root, settings, cam: { yaw: 0 }, skills: () => [1, 21, 8, 23], input: { tick() {} }, fight: () => fight,
    available: () => false, paused: () => state.paused, start() {}, menu() {}, back() {} });
  const fire = (on, type, more) => on.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));
  const key = (code, down = true) => fire(win, down ? 'keydown' : 'keyup', { code });
  const pointer = (type, x = 0, id = 4, k = 'mate') => {
    root.closest = () => ({ dataset: { rtKey: k } });
    fire(['pointerdown', 'pointermove'].includes(type) ? root : win, type, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 0 });
  };
  const run = n => { const out = []; for (let i = 0; i < n; i++) { const a = c.read(); fight.step(a); out.push(a.skill || 0, ...fight.events.filter(e => ['help', 'nohelp', 'hold'].includes(e.type)).map(e => e.type)); } return out.filter(Boolean); };
  const wait = s => { for (let i = 0; i < s * 60; i++) fight.step({}); };
  return { c, key, pointer, run, wait, fight, state, pads };
}

test('a tap asks one companion for help, on glass, on the keyboard and on a controller', () => {
  for (const how of ['glass', 'key', 'pad']) {
    const s = setup(); s.wait(5);
    s.fight.companions[0].next = s.fight.companions[1].next = s.fight.t;
    if (how === 'glass') { s.pointer('pointerdown'); assert.deepEqual(s.run(5), []); s.pointer('pointerup'); }
    else if (how === 'key') { s.key('KeyE'); assert.deepEqual(s.run(5).filter(n => n === HELP), []); s.key('KeyE', false); }
    else { s.pads[0] = { connected: true, buttons: Object.assign([], { [PAD.mate]: { pressed: true } }) }; s.run(5); s.pads[0].buttons[PAD.mate].pressed = false; }
    const got = s.run(3);
    assert.equal(got.filter(n => n === HELP).length, 1, how);
    assert.equal(got.filter(n => n === 'help' || n === 'nohelp').length, 1, how);
  }
});

test('kept down it is wait, once, and letting go adds nothing; again and they go on', () => {
  const s = setup(); s.pointer('pointerdown');
  assert.deepEqual(s.run(Math.floor(LONG * 60) - 1), []);
  assert.deepEqual(s.run(40), [HOLD, 'hold']); assert.equal(s.fight.hold, true);
  s.pointer('pointerup'); assert.deepEqual(s.run(5), []);
  s.key('KeyE'); assert.deepEqual(s.run(30), [HOLD, 'hold']); s.key('KeyE', false); assert.equal(s.fight.hold, false);
});

test('while they wait nobody helps by itself, and a tap still does', () => {
  const s = setup(); s.pointer('pointerdown'); s.run(30); s.pointer('pointerup');
  const helped = []; for (let i = 0; i < 900; i++) { s.fight.step({}); helped.push(...s.fight.events.filter(e => e.by).map(e => e.type)); }
  assert.deepEqual(helped, []);
  s.pointer('pointerdown'); s.run(3); s.pointer('pointerup'); assert.ok(s.run(3).includes('help'));
});

test('a finger that slides off the button, a pause or another app asks for nothing', () => {
  const s = setup();
  s.pointer('pointerdown'); s.pointer('pointermove', 90); s.run(40); s.pointer('pointerup'); assert.deepEqual(s.run(5), []);
  s.pointer('pointerdown'); s.pointer('pointercancel'); assert.deepEqual(s.run(5), []);
  s.pointer('pointerdown'); s.state.paused = true; s.c.read(); s.state.paused = false; s.pointer('pointerup'); assert.deepEqual(s.run(5), []);
});

test('an order goes along with a strike and never takes the place of a skill', () => {
  const s = setup(); s.key('KeyE'); s.c.read(); s.key('KeyE', false); s.key('KeyJ'); s.key('KeyJ', false); s.key('Digit2'); s.key('Digit2', false);
  const a = s.c.read(), b = s.c.read(), c = s.c.read();
  assert.equal(a.skill, HELP); assert.ok(a.attack); assert.equal([b, c].filter(i => i.skill === 21).length, 1);
  const tape = createTape(); for (const i of [a, b, c]) assert.equal(tape.push({ ...i, x: 0, z: 0 }).skill || 0, i.skill || 0);
});

test('the ring: whoever is ready first, evenly for every kind, empty right after a help', () => {
  const s = setup([{ id: 'a', species: 'vonkel' }]), spans = new WeakMap(), at = () => readiness(s.fight, spans);
  const first = at(); assert.equal(first.part, 1); assert.equal(first.ready, 0);
  s.wait(1); const half = at(); assert.ok(half.part > .4 && half.part < .6, String(half.part));
  s.fight.companions[0].next = s.fight.t; assert.deepEqual([at().ready, at().part], [1, 0]);
  s.key('KeyE'); s.c.read(); s.key('KeyE', false); s.run(2);
  const after = at(); assert.equal(after.ready, 0); assert.ok(after.part > .98);
});

test('what the small sign says, in both languages', () => {
  assert.equal(signOf({ type: 'nohelp', wait: 2.2 }, nl), 'Nog 3 tellen'); assert.equal(signOf({ type: 'nohelp', wait: .4 }, nl), 'Nog 1 tel');
  assert.equal(signOf({ type: 'nohelp', wait: 2.2 }, zh), '还要 3 秒'); assert.equal(signOf({ type: 'nohelp', wait: 0 }, nl), 'Nog te ver weg');
  assert.equal(signOf({ type: 'nohelp', wait: null }, nl), 'Er loopt niemand mee'); assert.equal(signOf({ type: 'hit' }, nl), '');
  assert.equal(dodged({ part: 1, left: 2 }, nl), 'Eerste ontweken, nog 2'); assert.equal(dodged({ part: 1, left: 2 }, zh), '躲开第一个，还有两个');
  assert.equal(dodged({ part: 3, left: 0 }, nl), 'Perfect ontweken'); assert.equal(dodged({}, zh), '完美闪避'); assert.equal(dodged({ part: 2, left: 1 }, nl), 'Weer ontweken, nog 1');
});

test('there is no button for it on the glass', () => {
  assert.doesNotMatch(readFileSync(new URL('../../web/sky/combat/interface.js', import.meta.url), 'utf8') + readFileSync(new URL('../../web/sky/combat/diamond.js', import.meta.url), 'utf8'), /data-rt-key="?mate|buttons\('mate'/);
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
