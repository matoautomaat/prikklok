// The thumb that begins a fight stays on the sword ("Tap or hold: strike"). At the beginning the hands are wiped (controller.reset()): he struck once and then stood still,
// and after ten seconds the others went home, for nobody seemed to hold the phone. Seen in the demon castle, dc4 and Knell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createController, PAD } from '../../web/sky/combat/controller.js';
import { createCombat } from '../../web/sky/combat/rules.js';

function setup({ mine = true } = {}) {
  const root = new EventTarget(), win = new EventTarget(), state = { on: false, paused: false, asked: 0 };
  root.ownerDocument = { defaultView: win }; root.classList = { toggle() {}, remove() {}, contains: () => false }; win.navigator = {};
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, enemies: [{ id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, dummy: true }], stats: { skills: [1, 21, 8, 23] }, floor: () => 0 });
  Object.assign(F.primary, { rest: 99, max: 1e6, hp: 1e6 }); F.frame = 60;
  const c = createController({ root, settings: { assist: .5, pad: { ...PAD } }, cam: { yaw: 0 }, skills: () => [1, 21, 8, 23], input: { tick() {} }, fight: () => state.on ? F : null, available: () => !state.on, paused: () => state.paused, start() { state.asked++; }, menu() {}, back() {}, roll() {} });
  const clock = { ms: 0 }, fire = (on, type, more) => { const e = Object.assign(new Event(type, { cancelable: true }), more); Object.defineProperty(e, 'timeStamp', { value: clock.ms }); on.dispatchEvent(e); };
  const finger = (type, x = 0, id = 4) => { root.closest = q => q === '[data-rt-key]' ? { dataset: { rtKey: 'attack' } } : null; fire(['pointerdown', 'pointermove'].includes(type) ? root : win, type, { pointerType: 'touch', pointerId: id, clientX: x, clientY: 0 }); };
  const key = (code, down) => fire(win, down ? 'keydown' : 'keyup', { code, repeat: false });
  const begin = () => { state.on = true; c.reset(); if (mine) c.strike(); }, end = () => { state.on = false; c.reset(); }; // as combat/integration.js does it
  // blows that really come in the fight: a button that stays down gathers one great blow after the other since 1-2027 (rt_chain.js), it is no longer a row of taps
  const strikes = s => { let n = 0; for (let i = 0; i < s * 60; i++) { clock.ms += 1000 / 60; const input = c.read(); if (!state.on) continue; F.step(input); for (const e of F.events) if (e.type === 'swing') n++; } return n; };
  return { c, win, state, finger, key, begin, end, strikes, fire };
}

test('the thumb or the key that began the fight and stays down goes on striking, and is a hand on the game', () => {
  for (const [down, up] of [[f => f.finger('pointerdown'), f => f.finger('pointerup')], [f => f.key('KeyJ', true), f => f.key('KeyJ', false)]]) {
    const f = setup(); down(f); assert.equal(f.state.asked, 1); f.strikes(.5); f.begin();
    const n = f.strikes(5); assert.ok(n >= 4 && n <= 6, `${n} blows in five seconds`); assert.equal(f.c.holding, true);
    up(f); assert.ok(f.strikes(.5) <= 1, 'what you gathered comes when you let go'); assert.equal(f.c.holding, false); assert.equal(f.strikes(3), 0, 'lifted: he stops'); f.c.dispose();
  }
});

test('others begin the fight while the thumb already lies on the sword: it strikes too', () => {
  const f = setup({ mine: false }); f.finger('pointerdown'); f.begin(); assert.ok(f.strikes(3) >= 2); f.c.dispose();
});

test('a tap that began the fight is one blow, also when the finger was gone before it began', () => {
  const f = setup(); f.finger('pointerdown'); f.finger('pointerup'); f.begin(); assert.equal(f.strikes(4), 1); assert.equal(f.c.holding, false); f.c.dispose();
});

test('a finger the phone took away, a window that lost its focus and a thumb of an earlier fight strike nobody', () => {
  const a = setup(); a.finger('pointerdown'); a.finger('pointercancel'); a.begin(); assert.equal(a.strikes(3), 1);
  const b = setup(); b.finger('pointerdown'); b.fire(b.win, 'blur'); b.begin(); assert.equal(b.strikes(3), 1);
  const c = setup(); c.finger('pointerdown'); c.begin(); c.strikes(2); c.finger('pointerup'); c.end(); c.begin(); assert.equal(c.strikes(3), 1);
});
