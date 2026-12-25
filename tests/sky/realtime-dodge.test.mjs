import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, TIMING } from '../../web/sky/combat/rules.js';
import { ANSWER, hurt } from '../../web/sky/combat/rt_hits.js';
import { createReader, READ } from '../../web/sky/combat/dodge_read.js';
import { manner } from '../../web/sky/combat/view_manner.js';
import { createController, PAD } from '../../web/sky/combat/controller.js';

const DT = 1 / 60, HALF = Math.PI / 2;
function fight({ floor = () => 0, stats = {}, at = { x: 0, z: 2 } } = {}) {
  const F = createCombat({ player: { x: 0, y: floor(0, 0, 0), z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
    enemies: [{ id: 'target', species: 'vonkel', y: 0, max: 1000, ...at }], stats: { skills: [1, 16, 38, 23], ...stats }, floor });
  F.primary.rest = 30; return F;
}
function run(F, n, buttons = {}) { const seen = []; for (let i = 0; i < n; i++) { F.step(buttons[i]); for (const e of F.events) seen.push({ ...e, at: i }); } return seen; }
const blow = (F, more = {}) => ({ kind: 'disc', x: F.player.x, y: 0, z: F.player.z, range: 3, yaw: 0, damage: 12, element: 'physical', source: F.primary, ...more });
const of = (l, type) => l.filter(e => e.type === type);
// a perfect dodge to the right, away from the animal
function perfect(F) { F.step({ dodge: true, move: HALF }); F.step(); assert.ok(hurt(F, blow(F))); assert.ok(F.events.some(e => e.type === 'perfect')); }

test('a dodge begins in the very step you press it and goes where you point', () => {
  for (const move of [0, HALF, Math.PI, -2.4]) {
    const F = fight({ at: { x: 0, z: 6 } }); F.step({ dodge: true, move });
    const { x, z } = F.player; assert.ok(Math.hypot(x, z) > .2);
    assert.ok(Math.abs(Math.atan2(x, z) - move) < 1e-6 || Math.abs(Math.abs(move) - Math.PI) < 1e-6);
    run(F, 20); const d = Math.hypot(F.player.x, F.player.z); assert.ok(d > 2.7 && d < 3.3, 'about three metres: ' + d);
  }
});

test('never through a wall, however thin: straight on it stops in front, at a slant it glides along', () => {
  for (const thick of [.3, 1, 9]) for (const move of [HALF, 1, 2.1, .5]) {
    const F = fight({ floor: x => x > 1 && x < 1 + thick ? NaN : 0, at: { x: -3, z: 5 } });
    for (let i = 0; i < 30; i++) { F.step(i ? { move } : { dodge: true, move }); assert.ok(F.player.x <= 1 && Number.isFinite(F.player.y)); }
  }
  const F = fight({ floor: x => x > .6 ? NaN : 0, at: { x: -3, z: 5 } }); run(F, 20, { 0: { dodge: true, move: 1 } });
  assert.ok(F.player.z > 1.2 && F.player.x < .6, 'along the wall: ' + F.player.z);
});

test('without a direction it goes back from the animal, and with no room behind you to the side with room', () => {
  const open = fight(); run(open, 20, { 0: { dodge: true } }); assert.ok(open.player.z < -2.5 && Math.abs(open.player.x) < .01);
  const edge = fight({ floor: (x, z) => z < -.7 ? NaN : 0 }); run(edge, 20, { 0: { dodge: true } }); assert.ok(edge.player.x > 2.5);
  const wall = fight({ floor: (x, z) => x > .7 || z < -.7 ? NaN : 0 }); run(wall, 20, { 0: { dodge: true } }); assert.ok(wall.player.x < -2.5);
});

test('up and down a slope the feet stay on the ground, and no step off a cliff', () => {
  for (const move of [HALF, -HALF]) {
    const F = fight({ floor: x => x * .6 }); F.step({ dodge: true, move });
    for (let i = 0; i < 20; i++) { F.step(); assert.ok(Math.abs(F.player.y - F.player.x * .6) < 1e-6); }
    assert.ok(Math.abs(F.player.x) > 2);
  }
  const F = fight({ floor: x => x > 1 ? -9 : 0 }); run(F, 20, { 0: { dodge: true, move: HALF } }); assert.ok(F.player.x <= 1 && F.player.y === 0);
});

test('kept the stick that way, the real walker runs again soon after a dodge; let go, he stands', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js'), { createRace, newRunner } = await import('../../web/sky/sim.js'), { combatGround } = await import('../../web/sky/combat/profile_ground.js');
  const C = makeCourse(); C.late?.(); const { floor } = combatGround(C);
  const after = keep => {
    const player = Object.assign(newRunner('me'), { x: 54, z: -15.8, y: floor(54, -15.8, 2.4), yaw: 0 }), I = { x: 0, z: 0 }, W = createRace({ course: C, runners: [player], countdown: 0 });
    const F = createCombat({ player, enemies: [{ id: 'a', species: 'porsela', x: 54, z: -20, y: player.y }], seed: 3, floor });
    F.step({ dodge: true, move: Math.PI / 2 }); let n = 0;
    while (F.hero.dodge && n++ < 60) F.step({ move: keep ? Math.PI / 2 : undefined });
    for (n = 0; n < 60 && Math.hypot(player.vx, player.vz) < 4; n++) { I.x = keep ? 1 : 0; W.step({ me: I }); W.ev.length = 0; F.step({ move: keep ? Math.PI / 2 : undefined }); }
    return n;
  };
  const n = after(true); assert.ok(n <= 15, 'steps until he runs: ' + n);
  assert.equal(after(false), 60, 'nobody slides on by himself');
});
test('the first blow after a perfect dodge is the strong one, reaches the animal again, and there is only one', () => {
  const F = fight(); perfect(F); assert.equal(F.hero.answer, ANSWER.open);
  while (F.hero.dodge) F.step();
  assert.ok(Math.hypot(F.player.x, F.player.z - 2) > 3, 'out of reach of a plain blow');
  const seen = run(F, 90, { 0: { attack: true }, 30: { attack: true } }), swings = of(seen, 'swing'), hits = of(seen, 'hit');
  assert.deepEqual(swings.map(e => [e.combo, !!e.answer]), [[3, true], [1, false]]);
  assert.ok(hits[0].answer && hits[0].tier === 'heavy' && hits[0].at * DT >= ANSWER.contact - DT); assert.ok(!hits[1]?.answer); assert.equal(F.hero.answer, 0);
});

test('a dodge that was not perfect gives no answer, and an unused answer goes out', () => {
  const plain = fight(); run(plain, 20, { 0: { dodge: true, move: HALF } }); assert.equal(plain.hero.answer, 0);
  const F = fight(); perfect(F); run(F, Math.ceil(ANSWER.open / DT) + 1); assert.equal(F.hero.answer, 0);
  assert.equal(of(run(F, 20, { 0: { attack: true } }), 'swing')[0].combo, 1);
});

test('breaking off an answer keeps it, and never gives a free place in the string', () => {
  const F = fight(); perfect(F); while (F.hero.dodge) F.step(); while (F.hero.dodgeCd) F.step();
  F.step({ attack: true }); assert.equal(F.hero.action.combo, 3); F.step({ dodge: true, move: 0 });
  assert.ok(!F.hero.action && F.hero.answer > 0 && F.hero.combo === 0);
});

test('what you press after a dodge that still waits comes out of it, once; a dodge pressed later still wipes an old blow', () => {
  // a heavy blow holds the dodge back; the press after it used to be lost
  const F = fight({ at: { x: 0, z: 2 } }), a = { attack: true }, seen = run(F, 130, { 0: a, 20: a, 42: a, 46: { dodge: true, move: HALF }, 49: { skill: 1 } });
  assert.equal(of(seen, 'dodge').length, 1); const cast = of(seen, 'spell').filter(e => e.at > of(seen, 'dodge')[0].at); assert.ok(cast.length >= 1);
  const G = fight(), late = run(G, 60, { 0: a, 2: a, 3: { dodge: true, move: HALF } }); assert.equal(of(late, 'dodge').length, 1); assert.equal(of(late, 'swing').length, 0);
});

test('a dodge pressed too soon says so and does not come later by itself', () => {
  const F = fight(), seen = run(F, 80, { 0: { dodge: true, move: HALF }, 20: { dodge: true, move: HALF } });
  assert.equal(of(seen, 'dodge').length, 1); assert.deepEqual(of(seen, 'spent').map(e => e.at), [20]);
});

test('too early, right, perfect and too late are told apart, and the words come seldom', () => {
  const p = { x: 0, y: 0, z: 0 }, F = { player: p, hero: { left: { x: 0, y: 0, z: 0 } } }, from = {}, shape = { kind: 'disc', x: 0, z: 0, range: 1 };
  const go = (...steps) => { const r = createReader(); let out; p.x = 0; for (const [dt, ev, x] of steps) { if (x != null) p.x = x; out = r.read(F, ev ? [{ from, ...ev }] : [], dt) || out; } return out; };
  const dodge = { type: 'dodge', to: p };
  assert.equal(go([1, dodge], [.3, { type: 'hurt' }, 3]), 'early'); assert.equal(go([1, dodge], [READ.early + .1, { type: 'hurt' }]), undefined);
  assert.equal(go([1, { type: 'hurt' }], [.1, dodge]), 'late'); assert.equal(go([1, { type: 'hurt' }], [READ.late + .1, dodge]), undefined);
  assert.equal(go([1, dodge], [.3, { type: 'impact', shape }, 3]), 'clear'); assert.equal(go([1, dodge], [.1, { type: 'perfect' }]), 'perfect');
  assert.equal(go([1, dodge], [.3, { type: 'impact', shape: { ...shape, x: 9 } }, 3]), undefined);
  const r = createReader(); r.read(F, [], 1); assert.ok(r.word('early')[1]); assert.equal(r.word('late'), null); r.read(F, [], 7); assert.ok(r.word('late')); assert.equal(r.word('clear'), null);
});

test('every weapon moves in its own way, and every key time stays that of the blow', () => {
  const early = [.34, .61, 1, 1.68, 2.42, 3.6], rows = [[.4, -1.2, .6, -1, -.1, .4, -.6, .1, .1, 0, .1, 0, .2, -.1, .5], [1, .1, -.1, .2, .1, 1, .2, .3, 0, 0, .1, .1, 1.3, -.3, .4]], kinds = ['sword', 'katana', 'greatsword', 'hammer', 'dual', 'gauntlets', 'spear'];
  for (const c of [1, 2, 3]) {
    const all = kinds.map(k => manner(k, c, rows)); assert.equal(new Set(all.map(o => JSON.stringify(o))).size, kinds.length);
    for (const out of all) { assert.deepEqual(out.map(r => r[0]), out.length === 6 ? early : [.4, 1]); assert.ok(out.every(r => r.length === 15 && r.every(Number.isFinite))); }
  }
  for (const k of ['greatsword', 'sword']) assert.ok(Math.max(...manner(k, 3, rows).map(r => Math.abs(r[7]))) > Math.max(...manner(k, 1, rows).map(r => Math.abs(r[7]))));
});

// Fingers and keys at random, also on a phone that draws 15 pictures a second: one press is one command, never two, never one later.
test('random fingers: no doubled press, nothing after letting go of everything', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const each of [1, 2, 4]) for (let round = 0; round < 12; round++) {
    const root = new EventTarget(), win = new EventTarget(); root.ownerDocument = { defaultView: win }; root.classList = { toggle() {}, remove() {} }; root.closest = () => null; win.navigator = {};
    const F = fight(), c = createController({ root, settings: { assist: .5, pad: { ...PAD } }, cam: { yaw: 0 }, skills: () => [1, 16, 38, 23], input: { tick() {} }, fight: () => F, available: () => false, paused: () => false, start() {}, menu() {}, back() {} });
    let ms = 0; const fire = (on, type, more) => { const e = Object.assign(new Event(type, { cancelable: true }), more); Object.defineProperty(e, 'timeStamp', { value: ms }); on.dispatchEvent(e); };
    const down = new Map(), pressed = { attack: 0, dodge: 0 }, got = { attack: 0, dodge: 0 }, codes = { KeyJ: 'attack', ShiftLeft: 'dodge' };
    const read = () => { const v = c.read(); if (v.attack) got.attack++; if (v.dodge) got.dodge++; F.step(v); assert.ok(got.attack <= pressed.attack && got.dodge <= pressed.dodge); };
    for (let i = 0; i < 90; i++) {
      ms += each * 1000 / 60;
      for (const code in codes) if (rnd() < .2 || ms - (down.get(code) ?? ms) > 330) { // a tap; the weapon kept pressed goes on by itself (realtime-input)
        if (down.has(code)) { down.delete(code); fire(win, 'keyup', { code }); } else { down.set(code, ms); pressed[codes[code]]++; fire(win, 'keydown', { code, repeat: false }); } }
      for (let k = 0; k < each; k++) read();
    }
    for (const code of down.keys()) fire(win, 'keyup', { code });
    for (let k = 0; k < 12; k++) read(); // whatever still stood in the row
    assert.deepEqual(got, pressed);
    fire(win, 'keydown', { code: 'KeyJ', repeat: false }); fire(win, 'blur'); for (let k = 0; k < 8; k++) assert.ok(!c.read().attack);
    c.dispose();
  }
});

test('back from the animal you keep your face to it, sideways you turn into the step', () => {
  const F = fight(); F.step({ dodge: true, move: Math.PI }); for (let i = 0; i < 8; i++) { assert.ok(Math.cos(F.player.yaw) > .99); F.step({ move: Math.PI }); } assert.ok(F.player.z < -1.5);
  const G = fight(); G.step({ dodge: true, move: HALF }); assert.ok(Math.abs(G.player.yaw - HALF) < 1e-6);
});
