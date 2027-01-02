import test from 'node:test';
import assert from 'node:assert/strict';
import { needOf } from '../../web/sky/combat/rt_spells.js';
import { createCombat, contains, TIMING } from '../../web/sky/combat/rules.js';

const make = (q = {}) => createCombat({
  player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
  enemies: [{ species: 'vonkel', id: 'one', x: 0, y: 0, z: 2, drill: true }], // its long moves in a fixed order
  floor: () => 0, ...q,
});
const steps = (F, n, input = {}) => {
  const events = [];
  for (let i = 0; i < n; i++) {
    F.step(typeof input === 'function' ? input(i) : input);
    events.push(...F.events);
  }
  return events;
};

test('a buffered tap chains all four strokes of the sword, a dodge cancels the follow-through', () => {
  const F = make();
  const events = steps(F, 83, i => ({ attack: [0, 15, 36, 55].includes(i), dodge: i === 77, move: Math.PI / 2 }));
  assert.deepEqual(events.filter(e => e.type === 'hit').map(e => e.combo), [1, 2, 1, 3]);
  assert.ok(F.hero.dodge > 0 && !F.hero.action && F.player.x > 0);
  assert.ok(events.some(e => e.type === 'dodge'));
  assert.ok(TIMING.buffer >= 5 / 60 && TIMING.protection >= .15);
});

test('one frame outside any outline is safe, including the middle of a ring', () => {
  const at = (s, x, z) => contains({ x: 0, z: 0, yaw: 0, range: 4, ...s }, { x, z });
  assert.equal(at({ kind: 'lane', width: 2 }, 1.01, 2), false);
  assert.equal(at({ kind: 'lane', width: 2 }, .99, 2), true);
  assert.equal(at({ kind: 'lane', width: 2 }, 0, -.01), false);
  assert.equal(at({ kind: 'cone', angle: Math.PI / 2 }, 2.01, 2), false);
  assert.equal(at({ kind: 'cone', angle: Math.PI / 2 }, 1.99, 2), true);
  assert.equal(at({ kind: 'disc' }, 4.01, 0), false);
  assert.equal(at({ kind: 'disc' }, 3.99, 0), true);
  assert.equal(at({ kind: 'ring', inner: 3 }, 2.99, 0), false);
  assert.equal(at({ kind: 'ring', inner: 3 }, 3.01, 0), true);
});

test('a charge locks early, misses just outside, rewards a last-instant dodge and stops at walls', () => {
  for (const what of ['stand', 'move', 'dodge', 'wall']) {
    let wall = false;
    const F = make({ visible: () => !wall });
    steps(F, 85);
    const s = F.warnings[0];
    assert.ok(s.locked && contains(s, F.player));
    const yaw = s.yaw;
    if (what === 'move') { F.player.x = Math.cos(yaw) * (s.width / 2 + .01); F.player.z = -Math.sin(yaw) * (s.width / 2 + .01); }
    if (what === 'wall') wall = true;
    const events = steps(F, 27, i => ({ dodge: !i && what === 'dodge', move: Math.PI / 2 }));
    assert.equal(s.yaw, yaw);
    assert.equal(F.hero.hp === F.hero.max, what !== 'stand', what);
    assert.equal(events.some(e => e.type === 'perfect'), what === 'dodge');
  }
});

test('Cloud walk lasts a while and no dodge on it carries you over an edge', () => {
  const F = make({ floor: x => x >= 2 ? -Infinity : 0 });
  F.stats.skills = [19]; F.hero.charge[19] = 400; F.step({ skill: 19 }); steps(F, 12); assert.ok(F.hero.cloud);
  steps(F, 120, i => { assert.ok(F.player.x < 2 && F.player.y === 0); return { dodge: i % 20 === 0, move: Math.PI / 2 }; });
  steps(F, 600); assert.equal(F.hero.cloud, null); assert.equal(F.player.y, 0);
});

test('an ally wets a group, water carries the lightning further, no repeats, a wall stops the bolts', () => {
  let clear = true;
  const F = make({ visible: () => clear, stats: { ranks: { 1: 3 } }, companions: [{ species: 'lumi' }, { species: 'porsela' }],
    enemies: [2, 9.5, 3, 5].map((z, i) => ({ id: i, species: 'vonkel', x: 0, y: 0, z, max: 1000 })) });
  const a = steps(F, 12, i => ({ skill: i ? 0 : 1, held: 1 }));
  assert.equal(a.filter(e => e.type === 'splash').length, 3);
  assert.deepEqual(a.filter(e => e.type === 'arc').map(e => e.to.id), [0, 2, 3]); // the fourth is a jump too many for rank III
  assert.ok(a.find(e => e.name === 'surge'));
  clear = false;
  assert.ok(!steps(F, 12, { held: 1 }).some(e => e.type === 'arc'));
});

test('a fight is only a fight: burns and delayed copies win it, nothing holds the animal back or asks to catch it', () => {
  // also when an older page or a made-up recording asks for it
  for (const nonlethal of [undefined, false, true]) {
    const F = make({ nonlethal, stats: { perk: 'echo' }, enemies: [{ species: 'vonkel', id: 'one', x: 0, y: 0, z: 2, capturable: true }] });
    F.primary.hp = 5;
    F.stats.skills = [39]; F.step({ skill: 39 }); const hits = steps(F, 155, i => ({ attack: i === 33 }));
    assert.equal(F.result, 'win'); assert.equal(F.primary.hp, 0);
    assert.equal(hits.filter(e => e.type === 'death').length, 1);
    assert.ok(!hits.some(e => e.type === 'protected'));
    assert.equal(F.capture, undefined); assert.ok(!F.primary.canCapture);
    const at = F.frame; assert.equal(F.step({ attack: true }), 'win'); assert.equal(F.frame, at);
  }
});

test('30, 60 and 120 Hz draws agree on input, lock, contact, defeat and restart ticks', () => {
  const edges = new Map([[84, { dodge: true }], [110, { skill: 1 }], [180, { skill: 23 }]]);
  function trace(hz) {
    const F = make(), log = [];
    let clock = 0, pending, locked = false;
    for (let frame = 0; frame < hz * 60 && !F.result; frame++) {
      // Preserve button edges on 120 Hz frames without a step. Consume each only once
      // when two simulation ticks share a 30 Hz frame.
      pending ||= edges.get(frame * 60 / hz);
      clock += 60;
      while (clock >= hz && !F.result) {
        clock -= hz;
        F.step({ ...pending, ...(pending?.dodge && { move: F.aim + Math.PI / 2 }), held: F.frame >= 110 && F.frame < 168 ? 1 : 0 });
        pending = null;
        if (!locked && F.warnings[0]?.locked) { log.push([F.frame, 'lock']); locked = true; }
        for (const e of F.events) log.push([F.frame, e.type]);
      }
    }
    assert.equal(F.result, 'lose');
    assert.equal(F.fields.length + F.warnings.length, 0);
    return log;
  }
  const baseline = trace(60);
  assert.deepEqual(baseline.slice(0, 5), [[32, 'warn'], [63, 'lock'], [85, 'dodge'], [86, 'dash'], [90, 'impact']]);
  assert.ok(baseline.some(([tick, type]) => tick === 117 && type === 'arc'));
  for (const hz of [30, 60, 120]) assert.deepEqual(trace(hz), baseline);
});

test('a press just before it is charged waits for it, never fires twice, and a spell comes straight out of a dodge', () => {
  const F = make();
  F.hero.charge[16] = needOf(16, 0) - .5;
  F.step({ attack: true }); F.step({ skill: 16 }); // the cut under way fills it
  const queued = steps(F, 20);
  assert.equal(queued.filter(e => e.type === 'cast').length, 1);
  assert.ok(F.hero.prime[16]);
  F.hero.charge[1] = 400; F.step({ dodge: true });
  const response = steps(F, 22, i => ({ skill: i === 9 ? 1 : 0 }));
  assert.ok(response.some(e => e.type === 'arc'));
});

test('steering, explicit target cycling, visibility and peaceful bystanders', () => {
  const enemies = [0, 1, 2, 3].map(i => ({ species: 'vonkel', id: i, x: i * 2, y: 0, z: 2, peaceful: i === 1 }));
  let blocked = 3;
  const F = make({ enemies, visible: (a, b) => b.id !== blocked });
  F.step({ cycle: true });
  assert.equal(F.target.id, 2);
  assert.ok(F.locked);
  F.step({ cycle: true }); assert.equal(F.target.id, 0);
  F.step({ lock: true, aim: Math.atan2(4, 2) }); assert.equal(F.target.id, 2);
  blocked = 2;
  F.step(); assert.notEqual(F.target.id, 2);
  const hp = F.enemies[1].hp;
  steps(F, 120, i => ({ attack: [0, 20, 40].includes(i), skill: i === 75 ? 1 : 0 }));
  assert.equal(F.enemies[1].hp, hp);
});

test('no ledge pull from a sprint, no crossing a hole via blink or a wall via dash', () => {
  for (const id of [0, 2, 15, 21, 33]) for (const kind of ['hole', 'wall']) {
    const F = make({
      enemies: [{ species: 'vonkel', id: 'enemy', x: 0, y: 0, z: 3.2, yaw: Math.PI }],
      stats: { skills: [id] },
      floor: (x, z) => kind === 'hole' && z > .15 && z < .9 ? -Infinity : 0,
      visible: (a, b) => kind !== 'wall' || (a.z > .15) === (b.z > .15),
    });
    F.player.vz = 6;
    F.step({ attack: !id, skill: id }); steps(F, 22);
    assert.ok(F.player.z <= .15 && Number.isFinite(F.player.y));
  }
});

test('two active minutes bound the recording, five with a giant that fights in three acts, four with a lord of the castle', async () => {
  const { SHORT, GIANT_STEPS, LORD_STEPS, MAX_STEPS, stepsOf } = await import('../../web/sky/combat/rules.js');
  const F = make({ stats: { hp: 100000 } });
  assert.equal(SHORT, 7200); assert.equal(LORD_STEPS, 14400); assert.equal(GIANT_STEPS, 18000); assert.equal(MAX_STEPS, GIANT_STEPS, 'the longest of them'); assert.equal(stepsOf({ horde: { keep: true, boss: true }, primary: {} }), LORD_STEPS); assert.equal(stepsOf(F), SHORT); assert.equal(stepsOf({ primary: { boss: 'nian' } }), GIANT_STEPS); assert.equal(stepsOf({ primary: { boss: 'nian', life: 900 } }), SHORT, 'a room of Lantern Deep keeps its own measure');
  for (let i = 0; i < SHORT - 1; i++) F.step();
  assert.equal(F.result, null);
  assert.equal(F.step(), 'escape');
  assert.equal(F.warnings.length + F.fields.length, 0);
});
