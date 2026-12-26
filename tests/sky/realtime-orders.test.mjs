// Your animals never fight: there is no key, no pad button and no line for them in a fight. And the other small things of the controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD } from '../../web/sky/combat/controller.js';
import { readFileSync } from 'node:fs';
import { dodged } from '../../web/sky/combat/interface.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { HELP, HOLD } from '../../web/sky/combat/rt_nature.js';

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

test('no key and no button asks an animal of yours for anything in a fight', () => {
  for (const f of ['interface.js', 'controller.js', '../echo/settings.js']) assert.doesNotMatch(readFileSync(new URL('../../web/sky/combat/' + f, import.meta.url), 'utf8'), /data-rt-key=.?mate|KeyE: 'mate'|Vriend helpt|Vrienden wachten/, f);
  assert.ok(!('mate' in PAD));
  const s = setup(); s.wait(5); s.key('KeyE'); const got = s.run(40); s.key('KeyE', false); got.push(...s.run(5));
  assert.deepEqual(got.filter(n => [HELP, HOLD, 'hold', 'nohelp'].includes(n)), []);
});

test('a pause or another window while E is down asks for nothing', () => {
  const s = setup();
  s.key('KeyE'); s.state.paused = true; s.c.read(); s.state.paused = false; s.key('KeyE', false); assert.deepEqual(s.run(5), []);
  s.key('KeyE'); s.c.reset(); s.key('KeyE', false); assert.deepEqual(s.run(5), []);
});

test('what the line says, in both languages', () => {
  assert.equal(dodged({ part: 1, left: 2 }, nl), 'First one dodged, more to go: 2'); assert.equal(dodged({ part: 1, left: 2 }, zh), '躲开第一个，还有两个');
  assert.equal(dodged({ part: 3, left: 0 }, nl), 'Perfect dodge'); assert.equal(dodged({}, zh), '完美闪避'); assert.equal(dodged({ part: 2, left: 1 }, nl), 'Dodged again, more to go: 1');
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
