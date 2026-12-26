// The first hunt: what you see is what hurts, the first blow is the animal's own, one early press is kept,
// and the companions help while the last blow stays yours.
import test from 'node:test';
import assert from 'node:assert/strict';
// drill: its long moves in a fixed order; what it chooses by itself is in realtime-brain.test.mjs
import { createCombat, contains, TIMING } from '../../web/sky/combat/rules.js';
import { SHOULDER } from '../../web/sky/combat/rt_threats.js';
import { POUR } from '../../web/sky/combat/rt_assist.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const make = ({ z = 4.8, x = 0, enemy, ...q } = {}) => createCombat({
  player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
  enemies: [{ species: 'vonkel', id: 'one', x, y: 0, z, drill: true, ...enemy }], floor: () => 0, stats: { skills: [1, 6, 7, 23] }, ...q,
});
const gap = F => Math.hypot(F.primary.x - F.player.x, F.primary.z - F.player.z);
const side = F => Math.atan2(F.primary.x - F.player.x, F.primary.z - F.player.z) + Math.PI / 2;
// Until the line of the first charge stands still. The distance is the one at that moment.
function locked(F) {
  for (let i = 0; i < 400; i++) { F.step(); if (F.warnings[0]?.locked) return F.warnings[0]; }
  assert.fail('no charge came');
}

test('thirty rushes at three distances: never hurt before the shoulder is there, never in its wake', () => {
  let hurts = 0, clears = 0;
  for (const z of [2, 4.8, 7]) for (let n = 0; n < 30; n++) {
    const F = make({ z, seed: n * 7 + 1 }), s = locked(F), yaw = s.yaw, off = (n % 10 - 4.5) * .25;
    // stand somewhere across the line, at the distance you had
    F.player.x += Math.cos(yaw) * off; F.player.z -= Math.sin(yaw) * off;
    const inside = Math.abs(off) <= s.width / 2 && contains(s, F.player), last = { ...F.primary };
    let hit = 0;
    for (let i = 0; i < 90 && F.primary.cue; i++) {
      Object.assign(last, { x: F.primary.x, z: F.primary.z });
      F.step();
      assert.equal(s.yaw, yaw, 'the line may not turn any more');
      for (const e of F.events) if (e.type === 'hurt') {
        hit++;
        // the body, one step further than its last place, has reached you along its line
        const along = (F.player.x - last.x) * Math.sin(yaw) + (F.player.z - last.z) * Math.cos(yaw);
        assert.ok(along >= 0 && along <= 23 / 60 + SHOULDER + 1e-6, 'hurt ahead of the shoulder: ' + along);
      }
    }
    assert.equal(hit, inside ? 1 : 0, z + ' m, ' + off);
    if (inside) hurts++; else clears++;
  }
  assert.ok(hurts >= 40 && clears >= 20, hurts + ' / ' + clears);
});

test('walking back into the wake is safe, a wall or the edge of a bridge stops the run', () => {
  const F = make(), s = locked(F), at = { x: F.player.x, z: F.player.z };
  F.player.x = 3; // away in time
  while (!s.route || s.route.range > .6) F.step();
  F.player.x = at.x; F.player.z = at.z;
  for (let i = 0; i < 20; i++) F.step();
  assert.equal(F.hero.hp, F.hero.max);
  // a wall between: nothing passes it
  let wall = false;
  const W = make({ visible: (a, b) => !wall || (a.z > 1.5) === (b.z > 1.5) }); locked(W); wall = true;
  for (let i = 0; i < 60; i++) W.step();
  assert.equal(W.hero.hp, W.hero.max); assert.ok(W.primary.z > 1.4);
  // a bridge of two metres, nothing beside it
  const B = make({ floor: x => Math.abs(x) < 1 ? 0 : -Infinity });
  for (let i = 0; i < 300; i++) { B.step(); assert.ok(Math.abs(B.primary.x) < 1 && B.primary.y === 0); }
});

test('a perfect dodge agrees with the crossing, an early step aside is safe without it', () => {
  const press = n => {
    const F = make({ z: 4 }), s = locked(F), dir = side(F); let got = 'clear', hurtAt = 0;
    for (let i = 0; i < 80; i++) {
      F.step({ dodge: i === n, move: dir });
      for (const e of F.events) if (['hurt', 'perfect'].includes(e.type) && got === 'clear') { got = e.type; hurtAt = i; }
    }
    assert.ok(s.locked);
    return { got, hurtAt };
  };
  const cross = press(-1); assert.equal(cross.got, 'hurt');
  assert.ok(cross.hurtAt > 24, 'more than 24 ticks between the paw and the shoulder');
  for (let n = 0; n < cross.hurtAt - 12; n++) assert.equal(press(n).got, 'clear', 'at ' + n);
  let perfect = 0;
  for (let n = cross.hurtAt - 12; n <= cross.hurtAt; n++) if (press(n).got === 'perfect') perfect++;
  assert.ok(perfect >= 7 && perfect <= 10, perfect + ' ticks');
});

test('Vonkel shows its flank for 42 ticks after the run', () => {
  const F = make({ z: 4 }); locked(F);
  while (F.primary.cue) F.step();
  const yaw = F.primary.yaw; let n = 0;
  while (F.primary.yaw === yaw && n < 100) { F.step(); n++; }
  assert.ok(n >= 42 && n < 50, String(n)); assert.ok(!F.warnings.length);
});

test('nineteen kinds open with their own tell, from where it can reach you, and none of them with the common rush', () => {
  const first = new Map();
  for (const s of SPECIES.filter(s => s.id)) {
    const F = make({ z: 6, enemy: { species: s.id } });
    let id = null;
    for (let i = 0; i < 400 && !id; i++) { F.step(); if (F.primary.cue) id = F.primary.cue; }
    assert.ok(id?.own, s.id); assert.notEqual(id.id, 'rush', s.id);
    first.set(s.id, id.id);
    // it means you: standing still you are inside the mark, or the mark is on its way to you
    assert.ok(id.marks.some(m => contains(m, F.player)) || id.move === 'wave', s.id + ' ' + gap(F).toFixed(1));
  }
  assert.ok(first.size >= 19); assert.equal(first.get('vonkel'), 'wick'); assert.equal(first.get('porsela'), 'snap');
});

test('one press too early: a blow is kept, a dodge in its pause is none (the owner, 25-12); never two', () => {
  const run = keys => {
    const F = make({ z: 2, enemy: { max: 2000 } }); F.primary.rest = 60; const got = [];
    for (let i = 0; i < 160; i++) { F.step(keys[i]); for (const e of F.events) if (['dodge', 'swing'].includes(e.type)) got.push([i, e.type]); }
    return got;
  };
  const D = { dodge: true, move: 1.5 }, A = { attack: true }, cd = Math.round(TIMING.dodgeCd * 60);
  // a second dodge only when the pause is over, not a moment before it
  for (const early of [1, 6, 10, 14]) assert.deepEqual(run({ 0: D, [cd - early]: D }).filter(e => e[1] === 'dodge').length, 1, 'early ' + early);
  assert.equal(run({ 0: D, [cd + 1]: D }).length, 2);
  assert.equal(run({ 0: D, 20: D }).length, 1, 'much too early is not a surprise later');
  // a blow in the last quarter second of the heavy one
  const three = { 0: A, 12: A, 30: A }, base = run(three); assert.equal(base.length, 3);
  const end = base[2][0] + Math.round((.48 - .166) * 60);
  for (const early of [2, 8, 13]) assert.equal(run({ ...three, [end - early]: A }).length, 4, 'blow ' + early);
  // a dodge in the pause does not come later in place of the blow after it
  const both = run({ 0: D, [cd - 8]: D, [cd - 4]: A }); assert.deepEqual(both.map(e => e[1]), ['dodge', 'swing']);
});

const pet = { id: 'p', species: 'porsela', family: 'tide', level: 5 };
function dodged({ seed = 1, companions = [pet], z = 4, visible, early = 14, dir = 0 } = {}) {
  const F = make({ z, seed, companions, ...(visible ? { visible } : {}) }), s = locked(F), move = side(F) + dir, log = [];
  for (let i = 0; i < early; i++) F.step();
  const old = { ...F.player };
  F.step({ dodge: true, move }); log.push(...F.events);
  return { F, s, old, log, go(n) { for (let i = 0; i < n; i++) { F.step(); log.push(...F.events.map(e => ({ ...e, tick: F.frame }))); } return log; } };
}

test('Porsela in front answers a sideways dodge: twelve crossings wet, twelve near misses dry', () => {
  for (let n = 0; n < 12; n++) {
    const q = dodged({ seed: n + 1, early: 8 + n }), { F, old } = q, log = q.go(60);
    const pour = log.filter(e => e.type === 'pour'), wet = log.filter(e => e.type === 'splash');
    assert.equal(pour.length, 1); assert.equal(pour[0].from.id, 'p');
    assert.ok(Math.hypot(pour[0].x - old.x, pour[0].z - old.z) < 1e-6, 'over the old place');
    assert.equal(wet.length, 1, 'crossing ' + n); assert.equal(F.hero.hp, F.hero.max);
    assert.ok(!log.some(e => e.type === 'hit'), 'water does not hurt');
  }
  for (let n = 0; n < 12; n++) {
    // it stops short, or goes round
    const q = dodged({ seed: n + 1 }), { F, old } = q; F.step();
    if (F.primary.cue) { F.warnings.length = 0; F.primary.cue = null; }
    F.primary.rest = 60; F.primary.stationary = true;
    const r = 1.05 + n * .05;
    for (let i = 0; i < 130; i++) {
      if (n % 2) { const a = i * .05; F.primary.x = old.x + Math.sin(a) * r; F.primary.z = old.z + Math.cos(a) * r; }
      F.step();
    }
    assert.ok(!(F.primary.wet > 0), 'near miss ' + n);
  }
});

test('wet then lightning: more damage and a surge; the water dries after two seconds and does not go through a wall', () => {
  const zap = companions => {
    const q = dodged({ companions }), { F } = q; q.go(40);
    F.player.yaw = side(F) - Math.PI / 2; const hp = F.primary.hp; F.primary.rest = 60; F.primary.open = 0;
    const log = []; F.step({ skill: 1, held: 1, aim: F.player.yaw }); for (let i = 0; i < 8; i++) { F.step({ held: 1, aim: F.player.yaw }); log.push(...F.events); }
    return { lost: hp - F.primary.hp, surge: log.some(e => e.name === 'surge') };
  };
  const wet = zap([pet]), dry = zap([]);
  assert.ok(wet.surge && !dry.surge && wet.lost > dry.lost, JSON.stringify([wet, dry]));
  const late = dodged(); late.F.step(); late.F.warnings.length = 0; late.F.primary.cue = null; late.F.primary.rest = 60; late.F.primary.stationary = true;
  for (let i = 0; i < 125; i++) late.F.step();
  Object.assign(late.F.primary, { x: late.old.x - .5, z: late.old.z }); late.F.step(); late.F.primary.x += .4; late.F.step();
  assert.ok(!(late.F.primary.wet > 0)); assert.equal(late.F.fields.length, 0);
});

test('straight back, too soon again or in the second place: no answer; the opening without a companion is the same', () => {
  assert.ok(!dodged({ dir: Math.PI / 2 }).go(30).some(e => e.type === 'pour'), 'back');
  assert.ok(!dodged({ companions: [{ id: 'v', species: 'vonkel' }, pet] }).go(30).some(e => e.type === 'pour'), 'second place');
  const q = dodged(); q.go(20); assert.ok(q.F.companions[0].ready > q.F.t + POUR.cd - 1);
  const track = companions => { const d = dodged({ companions }), out = []; for (let i = 0; i < 80; i++) { d.F.step(); out.push([d.F.primary.x, d.F.primary.z, d.F.primary.yaw, d.F.primary.open]); } return out; };
  assert.deepEqual(track([pet]), track([]));
});

test('companions help to the end, also with the last blow, and it is won once', () => {
  const F = make({ z: 2, companions: [{ id: 'v', species: 'vonkel' }, pet, { id: 'l', species: 'lumi' }] });
  F.primary.rest = 60; F.primary.stationary = true;
  const from = []; for (let i = 0; i < 400; i++) { F.step(); for (const e of F.events) if (e.type === 'arc') from.push(e.by?.id); }
  assert.ok(from.length && from.every(id => id === 'v'), 'the picture knows who it was');
  F.primary.hp = 5; let deaths = 0, by; for (let i = 0; i < 900; i++) { F.step(); for (const e of F.events) if (e.type === 'death') { deaths++; assert.equal(F.result, 'win'); } else if (e.type === 'arc') by = e.by.id; }
  assert.equal(deaths, 1); assert.equal(by, 'v'); assert.equal(F.primary.hp, 0); assert.ok(!F.warnings.length);
});

test('with a wall between you the animal comes round it, always the same way for the same seed', () => {
  // a wall of four metres across, half a metre thick, open at both ends
  const inWall = (x, z) => Math.abs(x) < 2 && Math.abs(z - 2) < .25;
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .05); for (let i = 0; i <= n; i++) if (inWall(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  const run = seed => {
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: (x, z) => inWall(x, z) ? NaN : 0, visible: clear, seed, enemies: [{ species: 'vonkel', id: 'a', x: 0, y: 0, z: 3.4, max: 400 }] });
    let n = 0; for (; n < 900 && !F.primary.cue; n++) { F.step({}); assert.ok(!inWall(F.primary.x, F.primary.z)); }
    return [n, F.primary.x, F.primary.z];
  };
  for (let seed = 1; seed < 9; seed++) { const a = run(seed); assert.ok(a[0] < 480, `seed ${seed}: ${a}`); assert.deepEqual(run(seed), a); }
});
