import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD } from '../../web/sky/combat/controller.js';

import { readFileSync } from 'node:fs';
import { sizes } from '../../web/sky/combat/diamond.js';
import { createCombat } from '../../web/sky/combat/rules.js';

function setup() {
  const root = new EventTarget(), win = new EventTarget(), state = { active: true, paused: false };
  root.ownerDocument = { defaultView: win };
  root.classList = { toggle() {}, remove() {}, contains: () => false };
  const fight = createCombat({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
    enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, dummy: true }],
    stats: { skills: [1, 21, 8, 23] }, floor: () => 0,
  });
  Object.assign(fight.primary, { rest: 10, max: 1000, hp: 1000 }); fight.frame = 60; // well past the first moment
  const cam = { yaw: 0 }, settings = { assist: .5, pad: { ...PAD } };
  win.navigator = {};
  const c = createController({
    root, settings, cam, skills: () => [1, 21, 8, 23], input: { tick() {} },
    fight: () => state.active ? fight : null, available: () => !state.active,
    paused: () => state.paused, start() { state.active = true; },
    menu(k) { state.tab = k; }, back() { state.paused = !state.paused; },
  });
  const clock = { ms: 0 };
  const fire = (on, type, more) => { const e = Object.assign(new Event(type, { cancelable: true }), more); Object.defineProperty(e, 'timeStamp', { value: clock.ms }); return on.dispatchEvent(e); };
  const key = (code, down = true, repeat = false) => fire(win, down ? 'keydown' : 'keyup', { code, repeat });
  const pointer = (type, key, x = 0, id = 4) => {
    const on = ['pointerdown', 'pointermove'].includes(type) ? root : win;
    root.closest = q => q === '[data-rt-key]' ? { dataset: { rtKey: key } } : null;
    fire(on, type, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 0 });
  };
  // the free glass: no button under the finger
  const glass = (type, x, y, id = 9, mouse = false, button = 0) => {
    root.closest = q => q === '.sky-pad' ? {} : null; root.clientWidth = 844;
    return fire(type === 'pointerdown' || type === 'pointermove' ? root : win, type, { pointerType: mouse ? 'mouse' : 'touch', pointerId: id, clientX: x, clientY: y, button });
  };
  return { c, win, key, pointer, glass, clock, settings, state, cam, fight };
}

test('two completed taps before one update survive as distinct strokes, with no keyboard auto-repeat', () => {
  const { c, key } = setup();
  for (let i = 0; i < 2; i++) { key('KeyJ'); key('KeyJ', true, true); key('KeyJ', false); }
  assert.ok(c.read().attack); assert.ok(c.read().attack); assert.ok(!c.read().attack);
  key('Digit1');
  assert.equal(c.read().skill, 1);
  for (let i = 0; i < 18; i++) { const v = c.read(); assert.equal(v.held, 0, 'nothing is held any more'); assert.ok(!v.skill); }
  assert.equal(c.preview, null);
  key('Digit1', false); assert.equal(c.read().held, 0);
  c.dispose(); key('KeyJ'); assert.ok(!c.read().attack);
});

test('release aims in camera space, dragging out or losing capture spends nothing', () => {
  const { c, pointer, fight } = setup();
  pointer('pointerdown', 'skill2'); pointer('pointermove', 'skill2', 40);
  const drag = c.read();
  assert.ok(!drag.skill);
  fight.step(drag);
  assert.deepEqual(c.preview, fight.preview(8, -Math.PI / 2));
  pointer('pointerup', 'skill2', 40);
  const a = c.read(); assert.equal(a.skill, 8); assert.equal(a.aim, -Math.PI / 2);
  assert.equal(c.preview, null);
  pointer('pointerdown', 'skill0'); pointer('pointercancel', 'skill0');
  assert.ok(!c.read().skill);
  for (const [x, type] of [[160, 'pointerup'], [40, 'pointercancel'], [40, 'lostpointercapture']]) {
    pointer('pointerdown', 'skill2'); pointer('pointermove', 'skill2', x); pointer(type, 'skill2');
    assert.ok(!c.read().skill);
  }
  c.dispose();
});

test('held flight controls cannot block dodge, attack or a second finger, and blur clears everything', () => {
  const { c, win, key, fight } = setup();
  key('Space'); assert.ok(c.read().attack, 'the space bar is the big button: the weapon'); key('Space', false); fight.hero.hover = 1;
  key('Space'); key('ShiftLeft');
  const a = c.read(); assert.ok(a.jump && a.dodge);
  key('Space', false); key('ShiftLeft', false);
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
  Object.assign(settings.pad, { skill0: 13, capture: 6, skill3: 6 }); // saved when there were more buttons
  g.buttons[13] = { pressed: true };
  assert.equal(c.read().skill, 1); assert.ok(!c.read().skill, 'once');
  g.connected = false; assert.equal(c.read().held, 0);
  g.connected = true; g.buttons = []; g.buttons[6] = { pressed: true };
  assert.deepEqual(c.read(), { assist: .5, held: 0 });
  win.navigator.getGamepads = () => { throw new Error('Denied'); };
  assert.equal(c.read().held, 0);
  state.paused = true; key('KeyE'); key('KeyJ'); assert.ok(!c.read().attack);
  key('Escape'); assert.equal(state.paused, false);
  state.active = false; key('KeyK'); assert.equal(state.tab, 'skills');
  key('KeyJ'); assert.ok(state.active); assert.ok(!c.read().attack);
  c.dispose();
});

test('a held stick follows a second thumb turning the visible camera, then locks on release', () => {
  const { c, pointer, cam, fight, clock } = setup();
  pointer('pointerdown', 'attack'); pointer('pointermove', 'attack', 42);
  assert.equal(c.read().aim, undefined, 'it may still be a swipe');
  for (let i = 0; i < 12; i++) c.read();
  clock.ms += 220;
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
  assert.equal(d.skill, 21);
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
    const { c, pointer, cam, fight, clock } = setup();
    fight.locked = lock;
    fight.hero.combo = combo; fight.hero.comboTime = .8;
    cam.now = { yaw };
    pointer('pointerdown', 'attack'); pointer('pointermove', 'attack', 42);
    for (let i = 0; i < 12; i++) c.read(); // the first blow is spent here; this one is about the drag
    clock.ms += 220;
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

// ------------------------------------------------------------ the hands of 24-12: a swipe is a dodge, nothing else is
test('a quick swipe on free glass is one dodge, towards the finger as the camera sees it; the camera does not turn', () => {
  for (const [dx, dy, x, z] of [[60, 0, 1, 0], [-50, 0, -1, 0], [0, -40, 0, -1], [30, 30, Math.SQRT1_2, Math.SQRT1_2]]) {
    const s = setup(), stick = { x: 0, z: 0 };
    s.glass('pointerdown', 600, 200); s.clock.ms += 90; assert.equal(s.glass('pointermove', 600 + dx, 200 + dy), true);
    s.clock.ms += 20; s.glass('pointerup', 600 + dx, 200 + dy);
    const a = s.c.read(stick); assert.ok(a.dodge && !a.attack && !a.skill);
    assert.ok(Math.abs(stick.x - x) < 1e-9 && Math.abs(stick.z - z) < 1e-9);
    assert.ok(!s.c.read(stick).dodge); s.c.dispose();
  }
});

test('a second swipe up right after a dodge is a leap, a later one is a dodge again; in the air it climbs and sinks', () => {
  const s = setup(), swipe = (dx, dy) => { s.glass('pointerdown', 600, 200); s.clock.ms += 80; s.glass('pointermove', 600 + dx, 200 + dy); s.glass('pointerup', 600 + dx, 200 + dy); };
  swipe(50, 0); assert.ok(s.c.read().dodge); for (let i = 0; i < 8; i++) s.c.read();
  swipe(0, -50); const a = s.c.read(); assert.ok(a.jump && !a.dodge);
  for (let i = 0; i < 40; i++) s.c.read(); assert.ok(!s.c.read().jump);
  swipe(0, -50); assert.ok(s.c.read().dodge);
  for (let i = 0; i < 40; i++) s.c.read();
  s.fight.hero.hover = 3; swipe(0, 50); const b = s.c.read(); assert.ok(b.down && !b.dodge);
  s.fight.hero.hover = 3; for (let i = 0; i < 40; i++) s.c.read(); swipe(0, -50); assert.ok(s.c.read().jump);
});

test('swiping away from the weapon: the blow began at once and the dodge follows; a tap is only a blow', () => {
  const s = setup(), stick = { x: 0, z: 0 };
  s.pointer('pointerdown', 'attack'); assert.ok(s.c.read(stick).attack);
  s.clock.ms += 90; s.pointer('pointermove', 'attack', 44); s.pointer('pointerup', 'attack', 44);
  const a = s.c.read(stick); assert.ok(a.dodge && !a.attack); assert.equal(stick.x, 1);
  s.pointer('pointerdown', 'attack'); s.clock.ms += 60; s.pointer('pointermove', 'attack', 6); s.pointer('pointerup', 'attack', 6);
  const b = s.c.read(stick); assert.ok(b.attack && !b.dodge); assert.ok(!s.c.read().attack);
});

test('no spell stands where jump or slide stood: a thumb that still jumps when a fight begins strikes or dodges, it never casts', () => {
  const css = readFileSync(new URL('../../web/sky/combat/diamond.css', import.meta.url), 'utf8'), spot = q => { const m = css.match(new RegExp(q + ' \\{[^}]*?right:([^;]+);[^}]*?bottom:([^;}]+)')); assert.ok(m, q); return m.slice(1).map(v => v.trim()).join(' '); };
  assert.equal(spot('\\.sky\\.rt-arms \\.sky-tb-jump'), spot('\\.rt-diamond \\.rt-weapon')); // the same corner
  const { s, a } = sizes(390, 844), r = s * 1.85, at = { dodge: [.991, .134 * -1], left: [.891, .454], up: [.474, .88], right: [-.111, .994] };
  for (const [k, [x, y]] of Object.entries(at)) { assert.ok(r * Math.hypot(x, y) >= (s + a) / 2 - 1, k + ' off the big one'); if (k !== 'dodge') assert.ok(r * Math.hypot(x - at.dodge[0], y - at.dodge[1]) >= s, k + ' off dodge'); }
});

test('a mouse: right click is a dodge, a drag or a long press is only the camera; left strikes', () => {
  const s = setup();
  s.glass('pointerdown', 500, 200, 1, true, 2); s.clock.ms += 90; s.glass('pointerup', 502, 201, 1, true, 2); assert.ok(s.c.read().dodge);
  s.glass('pointerdown', 500, 200, 1, true, 2); s.clock.ms += 90; s.glass('pointerup', 540, 201, 1, true, 2); assert.ok(!s.c.read().dodge);
  s.glass('pointerdown', 500, 200, 1, true, 2); s.clock.ms += 400; s.glass('pointerup', 500, 200, 1, true, 2); assert.ok(!s.c.read().dodge);
  s.glass('pointerdown', 500, 200, 1, true, 0); s.glass('pointerup', 500, 200, 1, true, 0); assert.ok(s.c.read().attack);
});

test('in the open a mouse drag and a finger on free glass never begin a fight; a click and the weapon do', () => {
  const s = setup(); s.state.active = false;
  s.glass('pointerdown', 500, 200, 1, true, 0); s.clock.ms += 300; s.glass('pointerup', 700, 200, 1, true, 0); assert.ok(!s.state.active);
  s.glass('pointerdown', 600, 200); s.clock.ms += 60; s.glass('pointerup', 600, 200); assert.ok(!s.state.active);
  s.glass('pointerdown', 600, 200); s.clock.ms += 60; s.glass('pointerup', 680, 200); assert.ok(!s.state.active);
  s.pointer('pointerdown', 'attack'); assert.ok(s.state.active);
});

test('two hundred made-up fingers: no slow drag and no walking thumb is a dodge, no weapon tap is one, nothing strikes', () => {
  let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  let dodges = 0;
  for (let n = 0; n < 200; n++) {
    const s = setup(), kind = n % 4, x0 = kind === 1 ? rnd(20, 380) : rnd(400, 820), y0 = rnd(30, 360), way = rnd(0, 6.28);
    const ms = kind === 2 ? rnd(30, 160) : kind === 3 ? rnd(40, 165) : rnd(180, 1600), far = kind === 2 ? rnd(0, 20) : kind === 3 ? rnd(30, 160) : rnd(5, 260);
    const send = kind === 2 ? (t, x, y) => s.pointer(t, 'attack', x - x0) : (t, x, y) => s.glass(t, x, y);
    let strikes = 0, evades = 0; const look = () => { const a = s.c.read({ x: 0, z: 0 }); strikes += !!a.attack + !!a.skill; evades += !!a.dodge; };
    send('pointerdown', x0, y0); look();
    for (let t = 0; t < ms; t += 16) { const k = Math.min(1, t / ms); s.clock.ms += 16; send('pointermove', x0 + Math.sin(way) * far * k, y0 + Math.cos(way) * far * k); look(); }
    s.clock.ms = s.clock.ms - Math.ceil(ms / 16) * 16 + ms;
    send('pointerup', x0 + Math.sin(way) * far, y0 + Math.cos(way) * far); for (let i = 0; i < 3; i++) look();
    if (kind === 3) { dodges += evades; assert.equal(strikes, 0); }
    else { assert.equal(evades, 0, `path ${n}: ${kind} ${ms | 0} ms ${far | 0} px`); assert.equal(strikes, kind === 2 ? 1 : 0, `path ${n}`); }
    s.c.dispose();
  }
  assert.equal(dodges, 50);
});

test('the weapon kept pressed goes on striking calmly, and stops at once when it is let go or slid off', () => {
  for (const [down, up] of [[f => f.key('KeyJ'), f => f.key('KeyJ', false)], [f => f.pointer('pointerdown', 'attack'), f => f.pointer('pointerup', 'attack')]]) {
    const f = setup(), n = k => { let c = 0; for (let i = 0; i < k; i++) { f.clock.ms += 1000 / 60; if (f.c.read().attack) c++; } return c; };
    down(f); assert.equal(n(12), 1, 'a tap stays one blow');
    const more = n(120); assert.ok(more >= 3 && more <= 5, 'two seconds more: ' + more);
    up(f); assert.equal(n(60), 0);
  }
  const f = setup(); f.pointer('pointerdown', 'attack'); f.c.read(); f.pointer('pointermove', 'attack', 200);
  let c = 0; for (let i = 0; i < 120; i++) if (f.c.read().attack) c++;
  assert.equal(c, 0, 'slid far away: nothing more');
});

test('a finger that lies still on the weapon counts as a hand on the game, so nobody is sent home while striking', () => {
  for (const [down, up] of [[f => f.key('KeyJ'), f => f.key('KeyJ', false)], [f => f.pointer('pointerdown', 'attack'), f => f.pointer('pointerup', 'attack')]]) {
    const f = setup(); assert.equal(f.c.holding, false);
    down(f); for (let i = 0; i < 900; i++) { f.clock.ms += 1000 / 60; f.c.read(); } // fifteen seconds, longer than the ten after which an empty game ends the fight
    assert.equal(f.c.holding, true); up(f); f.c.read(); assert.equal(f.c.holding, false);
    down(f); f.c.reset(); assert.equal(f.c.holding, false, 'the window lost its focus');
    assert.equal(typeof f.c.escape, 'function'); f.c.dispose();
  }
  const f = setup(); f.pointer('pointerdown', 'attack'); f.pointer('pointermove', 'attack', 200); assert.equal(f.c.holding, false, 'slid far away');
});
