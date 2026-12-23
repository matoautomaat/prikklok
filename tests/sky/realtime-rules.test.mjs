import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, contains, TIMING } from '../../web/sky/combat/rules.js';

const make = (q = {}) => createCombat({
  player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
  enemies: [{ species: 'vonkel', id: 'one', x: 0, y: 0, z: 2 }],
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

test('a buffered tap chains all three strokes, a dodge cancels the follow-through', () => {
  const F = make();
  const events = steps(F, 63, i => ({ attack: [0, 15, 36].includes(i), dodge: i === 57, move: Math.PI / 2 }));
  assert.deepEqual(events.filter(e => e.type === 'hit').map(e => e.combo), [1, 2, 3]);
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
    steps(F, 84);
    const s = F.warnings[0];
    assert.ok(s.locked && contains(s, F.player));
    const yaw = s.yaw;
    if (what === 'move') F.player.x = s.width / 2 + .01;
    if (what === 'wall') wall = true;
    const events = steps(F, 27, i => ({ dodge: !i && what === 'dodge', move: Math.PI / 2 }));
    assert.equal(s.yaw, yaw);
    assert.equal(F.hero.hp === F.hero.max, what !== 'stand');
    assert.equal(events.some(e => e.type === 'perfect'), what === 'dodge');
  }
});

test('levitation has a finite landing and cannot bridge a gap', () => {
  const F = make({ floor: x => x >= 2 ? -Infinity : 0 });
  F.step({ skill: 19 }); steps(F, 60);
  assert.ok(F.player.y > 1.5 && F.hero.hover);
  F.player.x = 2.01; F.step();
  assert.ok(F.player.x < 2);
  steps(F, 310);
  assert.equal(F.player.y, 0); assert.equal(F.hero.hover, 0);
});

test('an ally wets a group, every chain prefers wet targets, no repeats, line of sight breaks the channel', () => {
  let clear = true;
  const F = make({ visible: () => clear, companions: [{ species: 'porsela' }],
    enemies: [2, 9.5, 3, 5].map((z, i) => ({ id: i, species: 'vonkel', x: 0, y: 0, z, max: 1000 })) });
  const a = steps(F, 12, i => ({ skill: i ? 0 : 1, held: 1 }));
  assert.equal(a.filter(e => e.type === 'splash').length, 3);
  assert.deepEqual(a.filter(e => e.type === 'arc').map(e => e.to.id), [0, 2, 3]);
  assert.ok(a.find(e => e.name === 'surge'));
  clear = false;
  assert.ok(!steps(F, 12, { held: 1 }).some(e => e.type === 'arc'));
  assert.equal(F.hero.action, null);
});

test('nonlethal takes precedence over burns, delayed copies and support, capture and defeat are exclusive', () => {
  const F = make({ stats: { perk: 'echo' }, companions: [{ species: 'vonkel' }] });
  F.primary.hp = 5;
  F.step({ skill: 6 }); const hits = steps(F, 155, i => ({ attack: i === 33 }));
  assert.equal(hits.filter(e => e.type === 'protected').length, 1);
  assert.equal(F.primary.hp, 1); assert.ok(F.primary.canCapture);
  F.capturing = true;
  const at = F.frame;
  steps(F, 60, { attack: true }); assert.equal(F.frame, at);
  assert.ok(F.capture(false)); assert.ok(F.hero.safe);
  assert.ok(F.capture(true)); assert.equal(F.result, 'capture');
  assert.equal(F.step({ attack: true }), 'capture');
  const G = make({ nonlethal: false });
  G.primary.hp = 1; G.step({ attack: true }); steps(G, 15);
  assert.equal(G.result, 'win'); assert.equal(G.capture(true), false);
});

test('same action trace at 30 and 60 pictures per second yields identical timings', () => {
  const trace = fps => {
    const F = make(), log = [];
    for (let frame = 0; frame < 5 * fps; frame++) for (let n = 0; n < 60 / fps; n++) {
      const t = F.frame;
      F.step({ skill: !t ? 7 : t === 119 ? 1 : 0, held: t >= 119 ? 1 : 0,
        dodge: t === 87, move: Math.PI / 2, attack: [31, 51, 72].includes(t) });
      for (const e of F.events) log.push([t, e.type, e.amount]);
    }
    return log;
  };
  assert.deepEqual(trace(30), trace(60));
});

test('release a tap in the last six ticks of cooldown, never fire twice, and recover immediately from a dodge', () => {
  const F = make();
  F.hero.cd[7] = .083;
  F.step({ skill: 7 });
  const queued = steps(F, 20);
  assert.equal(queued.filter(e => e.type === 'cast').length, 1);
  assert.ok(F.hero.fire > 7);
  F.step({ dodge: true });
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
