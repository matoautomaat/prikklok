import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD } from '../../web/sky/combat/controller.js';

import { createCombat } from '../../web/sky/combat/rules.js';

function setup() {
  const root = new EventTarget(), win = new EventTarget(), state = { active: true, paused: false, taps: 0 };
  root.ownerDocument = { defaultView: win };
  root.classList = { toggle() {}, remove() {} };
  const fight = createCombat({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, max: 1000 }],
    stats: { skills: [1, 7, 6, 8] }, floor: () => 0,
  });
  fight.primary.rest = 10;
  const cam = { yaw: 0 }, settings = { assist: .5, pad: { ...PAD } };
  win.navigator = {};
  const c = createController({
    root, settings, cam, skills: () => [1, 7, 6, 8], input: { tick() {} },
    fight: () => state.active ? fight : null, available: () => !state.active,
    paused: () => state.paused, start() { state.active = true; }, capture() { state.taps++; },
    menu(k) { state.tab = k; }, back() { state.paused = !state.paused; },
  });
  const fire = (on, type, more) => on.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));
  const key = (code, down = true, repeat = false) => fire(win, down ? 'keydown' : 'keyup', { code, repeat });
  const pointer = (type, key, x = 0, id = 4) => {
    const on = ['pointerdown', 'pointermove'].includes(type) ? root : win;
    root.closest = () => ({ dataset: { rtKey: key } });
    fire(on, type, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 0 });
  };
  return { c, win, key, pointer, settings, state, cam, fight };
}

test('two completed taps before one update survive as distinct strokes, with no keyboard auto-repeat', () => {
  const { c, key } = setup();
  for (let i = 0; i < 2; i++) { key('KeyJ'); key('KeyJ', true, true); key('KeyJ', false); }
  assert.ok(c.read().attack); assert.ok(c.read().attack); assert.ok(!c.read().attack);
  key('Digit1');
  assert.equal(c.read().skill, 1);
  for (let i = 0; i < 18; i++) { const v = c.read(); assert.equal(v.held, 1); assert.ok(!v.skill); }
  assert.equal(c.preview, null);
  key('Digit1', false); assert.equal(c.read().held, 0);
  c.dispose(); key('KeyJ'); assert.ok(!c.read().attack);
});

test('release aims in camera space, dragging out or losing capture spends nothing', () => {
  const { c, pointer, fight } = setup();
  pointer('pointerdown', 'skill3'); pointer('pointermove', 'skill3', 40);
  const drag = c.read();
  assert.ok(!drag.skill);
  fight.step(drag);
  assert.deepEqual(c.preview, fight.preview(8, -Math.PI / 2));
  pointer('pointerup', 'skill3', 40);
  const a = c.read(); assert.equal(a.skill, 8); assert.equal(a.aim, -Math.PI / 2);
  assert.equal(c.preview, null);
  pointer('pointerdown', 'skill0'); pointer('pointercancel', 'skill0');
  assert.ok(!c.read().skill);
  for (const [x, type] of [[160, 'pointerup'], [40, 'pointercancel'], [40, 'lostpointercapture']]) {
    pointer('pointerdown', 'skill3'); pointer('pointermove', 'skill3', x); pointer(type, 'skill3');
    assert.ok(!c.read().skill);
  }
  c.dispose();
});

test('held flight controls cannot block dodge, attack or a second finger, and blur clears everything', () => {
  const { c, win, pointer, key } = setup();
  pointer('pointerdown', 'jump');
  pointer('pointerdown', 'dodge', 0, 5);
  const a = c.read(); assert.ok(a.jump && a.dodge);
  pointer('pointerup', 'jump'); pointer('pointerup', 'dodge', 0, 5);
  key('KeyC'); key('KeyJ');
  const b = c.read(); assert.ok(b.down && b.attack);
  key('ShiftLeft'); win.dispatchEvent(new Event('blur'));
  assert.deepEqual(c.read(), { assist: .5, held: 0 });
  c.dispose();
});

test('controller remaps follow assigned buttons, release when unplugged and tolerate blocked access', () => {
  const { c, win, settings, state, key } = setup();
  const g = { connected: true, buttons: [] };
  win.navigator.getGamepads = () => [null, g];
  Object.assign(settings.pad, { skill2: 3, capture: 6 });
  g.buttons[3] = { pressed: true };
  assert.equal(c.read().skill, 6); assert.equal(c.read().held, 6);
  g.connected = false; assert.equal(c.read().held, 0);
  g.connected = true; g.buttons[6] = { pressed: true };
  c.read(); c.read(); assert.equal(state.taps, 1);
  win.navigator.getGamepads = () => { throw new Error('Denied'); };
  assert.equal(c.read().held, 0);
  state.paused = true; key('KeyE'); key('KeyJ'); assert.equal(state.taps, 1); assert.ok(!c.read().attack);
  key('Escape'); assert.equal(state.paused, false);
  state.active = false; key('KeyK'); assert.equal(state.tab, 'skills');
  key('KeyJ'); assert.ok(state.active); assert.ok(!c.read().attack);
  c.dispose();
});

test('a held stick follows a second thumb turning the visible camera, then locks on release', () => {
  const { c, pointer, cam, fight } = setup();
  pointer('pointerdown', 'attack'); pointer('pointermove', 'attack', 42);
  assert.equal(c.read().aim, -Math.PI / 2);
  // No new pointermove. The desired yaw and the visible smoothed yaw differ.
  cam.yaw = Math.PI; cam.now = { yaw: Math.PI / 2 };
  const drag = c.read();
  assert.ok(Math.abs(drag.aim) < 1e-8);
  fight.step(drag);
  assert.ok(Math.abs(c.preview.yaw) < 1e-8);
  cam.now.yaw = Math.PI;
  pointer('pointerup', 'attack', 42);
  cam.now.yaw = 0;
  const shot = c.read();
  assert.ok(shot.attack && Math.abs(shot.aim - Math.PI / 2) < 1e-8);
  assert.equal(c.preview, null);
  c.dispose();
});

test('a rapid double tap cannot block an evade or consume a second action in the same step', () => {
  const { c, key } = setup();
  for (const k of ['KeyJ', 'KeyJ', 'Digit2', 'ShiftLeft']) { key(k); key(k, false); }
  const a = c.read(), b = c.read(), d = c.read();
  assert.ok(a.dodge && a.attack && !a.skill);
  assert.ok(b.attack && !b.skill);
  assert.equal(d.skill, 7);
  for (let i = 0; i < 10; i++) { key('KeyJ'); key('KeyJ', false); }
  key('ShiftLeft'); assert.ok(c.read().dodge);
  c.dispose();
});

test('dragging a channel off the edge before its first tick spends nothing, even on a reused pointer', () => {
  const { c, pointer, state } = setup();
  pointer('pointerdown', 'skill0'); pointer('pointerup', 'skill0');
  pointer('pointerdown', 'skill0'); pointer('pointermove', 'skill0', 180);
  assert.equal(c.read().skill, 1);
  assert.ok(!c.read().skill);
  pointer('pointerup', 'skill0', 180);
  pointer('pointerdown', 'skill0'); pointer('pointermove', 'skill0', 172);
  const none = c.read(); assert.ok(!none.skill && !none.held);
  pointer('pointercancel', 'skill0');
  pointer('pointerdown', 'attack'); pointer('pointerup', 'attack');
  state.paused = true; assert.ok(!c.read().attack);
  state.paused = false; assert.ok(!c.read().attack);
  c.dispose();
});

test('the guide agrees with the next contact through lock, assist, and the heavy finisher', () => {
  for (const [lock, yaw, combo] of [[true, 0, 2], [false, 1.17, 3]]) {
    const { c, pointer, cam, fight } = setup();
    fight.locked = lock;
    fight.hero.combo = combo; fight.hero.comboTime = .8;
    cam.now = { yaw };
    pointer('pointerdown', 'attack'); pointer('pointermove', 'attack', 42);
    const input = c.read();
    fight.step(input);
    const guide = c.preview;
    assert.notEqual(guide.yaw, input.aim);
    assert.equal(guide.angle, combo === 2 ? 3.5 : 2.55);
    pointer('pointerup', 'attack', 42);
    fight.step(c.read());
    for (let i = 0; i < 14 && !fight.hero.action.pulses; i++) fight.step(c.read());
    const hit = fight.events.find(e => e.type === 'swing');
    assert.equal(hit.shape.yaw, guide.yaw);
    assert.equal(hit.shape.angle, guide.angle);
    c.dispose();
  }
});
