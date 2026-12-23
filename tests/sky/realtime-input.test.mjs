import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD } from '../../web/sky/combat/controller.js';

function setup() {
  const root = new EventTarget(), win = new EventTarget(), state = { active: true, paused: false, taps: 0 };
  root.ownerDocument = { defaultView: win };
  root.classList = { toggle() {}, remove() {} };
  const fight = { aim: Math.PI, preview: (id, aim) => ({ id, aim }) };
  const settings = { assist: .5, pad: { ...PAD } };
  win.navigator = {};
  const c = createController({
    root, settings, cam: { yaw: 0 }, skills: () => [1, 7, 6, 8], input: { tick() {} },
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
  return { c, win, key, pointer, settings, state };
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
  const { c, pointer } = setup();
  pointer('pointerdown', 'skill3'); pointer('pointermove', 'skill3', 40);
  assert.ok(!c.read().skill);
  assert.deepEqual(c.preview, { id: 8, aim: -Math.PI / 2 });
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
