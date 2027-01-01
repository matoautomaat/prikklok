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
  assert.equal(c.read().aim, undefined, 'it may still be a tap that slips');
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
    assert.equal(guide.angle, combo === 2 ? 2.55 : 3.5); // the sword: the third is the point, as wide as every light blow, the fourth the great one (rt_chain.js)
    pointer('pointerup', 'attack', 42);
    fight.step(c.read());
    for (let i = 0; i < 14 && !fight.hero.action.pulses; i++) fight.step(c.read());
    const hit = fight.events.find(e => e.type === 'swing');
    assert.equal(hit.shape.yaw, guide.yaw);
    assert.equal(hit.shape.angle, guide.angle);
    c.dispose();
  }
});

// ------------------------------------------------------------ the owner, 25-12: only the dodge button dodges, a swipe never does
const stroke = (s, x, y, dx, dy, ms, id = 9) => {
  const seen = [], n = Math.max(1, Math.round(ms / 16)); let through = true;
  s.glass('pointerdown', x, y, id); seen.push(s.c.read());
  for (let i = 1; i <= n; i++) { s.clock.ms += ms / n; through = s.glass('pointermove', x + dx * i / n, y + dy * i / n, id) && through; seen.push(s.c.read()); }
  s.glass('pointerup', x + dx, y + dy, id); for (let i = 0; i < 40; i++) seen.push(s.c.read());
  return { seen, through };
};
test('a fast swipe anywhere on the glass is no dodge, no leap and no blow, on the ground and in the air; the camera gets all of it', () => {
  for (let x = 20; x < 844; x += 103) for (let y = 20; y < 390; y += 90) for (const [dx, dy] of [[70, 0], [-70, 0], [0, -70], [0, 70], [50, -50]]) for (const hover of [0, 3]) {
    const s = setup(); s.fight.hero.hover = hover; const { seen, through } = stroke(s, x, y, dx, dy, 80);
    assert.ok(through, 'the camera or the stick gets it at once');
    for (const a of seen) assert.ok(!a.dodge && !a.jump && !a.down && !a.attack && !a.skill, `${x},${y} ${dx},${dy}`); s.c.dispose();
  }
});

test('a swipe that begins on the weapon is that one blow and nothing more', () => {
  const s = setup();
  s.pointer('pointerdown', 'attack'); assert.ok(s.c.read().attack);
  s.clock.ms += 90; s.pointer('pointermove', 'attack', 60); s.pointer('pointerup', 'attack', 60);
  for (let i = 0; i < 40; i++) { const a = s.c.read(); assert.ok(!a.dodge && !a.attack && !a.jump); }
});

test('the dodge button: one press is one dodge, a press in the pause is none, and none comes later by itself', () => {
  const s = setup(); let dodges = 0, spent = 0;
  const step = n => { for (let i = 0; i < n; i++) { s.fight.step(s.c.read()); for (const e of s.fight.events) { dodges += e.type === 'dodge'; spent += e.type === 'spent'; } } };
  const tap = () => { s.pointer('pointerdown', 'dodge'); step(3); s.pointer('pointerup', 'dodge'); };
  tap(); assert.equal(dodges, 1);
  let tries = 0; while (s.fight.hero.dodgeCd > .1) { tap(); tries++; } assert.ok(tries > 8); assert.equal(dodges, 1); assert.equal(spent, tries, 'each of them only gives the small sign');
  step(60); assert.equal(dodges, 1); tap(); assert.equal(dodges, 2);
});

test('the dodge button kept pressed: a high leap after the dodge, in the air up, and down when you are high; never out of a press in the pause', () => {
  const held = (set, n = 60) => { const s = setup(); set(s.fight.hero); s.pointer('pointerdown', 'dodge'); const out = { jump: 0, down: 0, dodge: 0 }; for (let i = 0; i < n; i++) { const a = s.c.read(); for (const k in out) out[k] += !!a[k]; } s.pointer('pointerup', 'dodge'); assert.ok(!s.c.read().jump); return out; };
  const g = held(() => {}); assert.equal(g.dodge, 1); assert.equal(g.jump, 14, 'one leap'); assert.equal(g.down, 0);
  assert.equal(held(() => {}, 15).jump, 0, 'a calm tap is only a dodge');
  const p = held(h => { h.dodgeCd = .7; }); assert.equal(p.jump + p.down, 0);
  const low = held(h => { h.hover = 5; h.height = 1; }); assert.ok(low.jump > 20 && !low.down);
  const high = held(h => { h.hover = 5; h.height = 3; }); assert.ok(high.down > 20 && !high.jump);
});

test('no spell stands where jump or slide stood: a thumb that still jumps when a fight begins strikes or dodges, it never casts', () => {
  const css = readFileSync(new URL('../../web/sky/combat/diamond.css', import.meta.url), 'utf8'), spot = q => { const m = css.match(new RegExp(q + ' \\{[^}]*?right:([^;]+);[^}]*?bottom:([^;}]+)')); assert.ok(m, q); return m.slice(1).map(v => v.trim()).join(' '); };
  assert.equal(spot('\\.sky\\.rt-arms \\.sky-tb-jump'), spot('\\.rt-diamond \\.rt-weapon')); // the same corner
  const { s, a } = sizes(390, 844), r = s * 1.85, at = { dodge: [.991, .134 * -1], left: [.891, .454], up: [.474, .88], right: [-.111, .994] };
  for (const [k, [x, y]] of Object.entries(at)) { assert.ok(r * Math.hypot(x, y) >= (s + a) / 2 - 1, k + ' off the big one'); if (k !== 'dodge') assert.ok(r * Math.hypot(x - at.dodge[0], y - at.dodge[1]) >= s, k + ' off dodge'); }
});

test('a mouse: the right button is only the camera, a short click too; left strikes', () => {
  const s = setup();
  s.glass('pointerdown', 500, 200, 1, true, 2); s.clock.ms += 90; s.glass('pointerup', 502, 201, 1, true, 2); assert.ok(!s.c.read().dodge);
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

test('two hundred made-up fingers: no drag, no swipe and no walking thumb is a dodge, no weapon tap is one, nothing strikes', () => {
  let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  for (let n = 0; n < 200; n++) {
    const s = setup(), kind = n % 4, x0 = kind === 1 ? rnd(20, 380) : rnd(400, 820), y0 = rnd(30, 360), way = rnd(0, 6.28);
    const ms = kind === 2 ? rnd(30, 160) : kind === 3 ? rnd(40, 165) : rnd(180, 1600), far = kind === 2 ? rnd(0, 20) : kind === 3 ? rnd(30, 160) : rnd(5, 260);
    const send = kind === 2 ? (t, x, y) => s.pointer(t, 'attack', x - x0) : (t, x, y) => s.glass(t, x, y);
    let strikes = 0, evades = 0; const look = () => { const a = s.c.read({ x: 0, z: 0 }); strikes += !!a.attack + !!a.skill; evades += !!a.dodge; };
    send('pointerdown', x0, y0); look();
    for (let t = 0; t < ms; t += 16) { const k = Math.min(1, t / ms); s.clock.ms += 16; send('pointermove', x0 + Math.sin(way) * far * k, y0 + Math.cos(way) * far * k); look(); }
    s.clock.ms = s.clock.ms - Math.ceil(ms / 16) * 16 + ms;
    send('pointerup', x0 + Math.sin(way) * far, y0 + Math.cos(way) * far); for (let i = 0; i < 3; i++) look();
    assert.equal(evades, 0, `path ${n}: ${kind} ${ms | 0} ms ${far | 0} px`); assert.equal(strikes, kind === 2 ? 1 : 0, `path ${n}`);
    s.c.dispose();
  }
});

test('the weapon kept pressed is one blow and then held, until it is let go or slid off', () => {
  for (const [down, up] of [[f => f.key('KeyJ'), f => f.key('KeyJ', false)], [f => f.pointer('pointerdown', 'attack'), f => f.pointer('pointerup', 'attack')]]) {
    const f = setup(), n = k => { let c = 0; for (let i = 0; i < k; i++) { f.clock.ms += 1000 / 60; if (f.c.read().attack) c++; } return c; };
    down(f); assert.equal(n(12), 1, 'a tap stays one blow');
    let held = 0; for (let i = 0; i < 60; i++) { f.clock.ms += 1000 / 60; const q = f.c.read(); assert.ok(!q.attack, 'no blow by itself from the thumb'); if (q.press) held++; } assert.ok(held > 50, 'held: ' + held);
    up(f); assert.equal(n(60), 0); assert.ok(!f.c.read().press);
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

test('while you type (the chat, a name) the letters i, k and j are letters: no bag, no skills, no blow, and the key is not eaten', () => {
  const { c, win, state } = setup(); state.active = false;
  const type = (code, field) => { const e = Object.assign(new Event('keydown', { cancelable: true }), { code, repeat: false }); Object.defineProperty(e, 'target', { value: { closest: q => (field && q.includes('input') ? {} : null) } }); win.dispatchEvent(e); return e.defaultPrevented; };
  for (const code of ['KeyI', 'KeyK', 'KeyJ']) assert.equal(type(code, true), false, code);
  assert.equal(state.tab, undefined); assert.equal(state.active, false, 'no fight begins');
  assert.equal(type('KeyI', false), true); assert.equal(state.tab, 'gear', 'outside a field they work as before');
  c.dispose?.();
});
