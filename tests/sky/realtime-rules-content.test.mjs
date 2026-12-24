import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, SKILLS, REACTIONS, contains } from '../../web/sky/combat/rules.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { GIANTS } from '../../web/sky/echo/rules/giants.js';

const dummy = { id: 'target', species: 'vonkel', x: 0, y: 0, z: 2, max: 2000, stationary: true };
function trial(skills, stats = {}, target = {}, options = {}) {
  const F = createCombat({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true },
    enemies: [{ ...dummy, ...target }], stats: { crit: 0, skills, ...stats }, floor: () => 0, ...options,
  });
  F.primary.rest = 60;
  return F;
}
function play(F, ticks, input = () => ({})) {
  const events = [];
  for (let t = 0; t < ticks; t++) {
    F.step(input(t));
    events.push(...F.events);
    for (const p of [F.player, ...F.enemies]) assert.ok(Number.isFinite(p.x + p.y + p.z + p.yaw));
  }
  return events;
}
const cast = id => t => ({ skill: t ? 0 : id, held: id });
const hits = events => events.filter(e => e.type === 'hit');
const combo = t => ({ attack: [0, 20, 42].includes(t) });

test('all 37 cooldowns start once, and each cast changes the encounter as described', () => {
  const utility = {
    4: F => F.hero.overcharge > 0 && F.hero.speed > 1, 7: F => F.hero.fire,
    16: F => F.hero.clones, 19: F => F.hero.hover && F.player.y > 1,
    20: F => F.hero.flight === 'glide' && F.hero.speed > 1,
    23: F => F.hero.shield === 35, 24: F => F.hero.counter,
    25: F => F.hero.hp > 50, 26: F => F.hero.reflect,
    28: F => F.hero.hover && F.hero.shield,
    29: F => F.hero.shield && F.primary.z > 3, 33: F => F.player.z > 5,
    34: F => F.hero.clones && F.hero.double, 35: F => F.hero.absorb,
  };
  assert.equal(Object.keys(SKILLS).length, 37);
  for (const { id, name, zh, info, text } of Object.values(SKILLS)) {
    assert.ok(name && zh && info && text);
    const F = trial([id]);
    F.hero.hp = 50;
    const early = play(F, 20, cast(id));
    if (utility[id]) assert.ok(utility[id](F), name);
    const late = play(F, 152, cast(id));
    const events = early.concat(late);
    assert.equal(events.filter(e => e.type === 'cast').length, 1, name);
    if (!utility[id]) assert.ok(hits(events).some(e => e.skill === id && e.amount > 0), name);
    assert.ok(F.hero.cd[id] > 0);
    const done = play(F, SKILLS[id].cd * 60 - 170);
    assert.equal(done.filter(e => e.type === 'ready').length, 1, name);
    assert.equal(F.hero.cd[id], 0);
    assert.equal(F.fields.length, 0, name);
  }
  const F = trial([1, 6, 7, 19]);
  assert.ok(!play(F, 60, cast(37)).length);
});

test('release, stagger and loss of line of sight interrupt channels and a timed counter returns a hit', () => {
  const flames = trial([6]);
  const short = play(flames, 55, i => ({ skill: i === 0 ? 6 : 0, held: i < 13 ? 6 : 0 }));
  assert.equal(short.filter(e => e.type === 'impact' && e.skill === 6).length, 1);
  assert.ok(flames.primary.burn > 0 && !flames.hero.action);
  for (const [id, species] of [[6, 'vonkel'], [23, 'vonkel'], [24, 'vonkel'], [26, 'theepo'], [35, 'vonkel']]) {
    const F = trial([id], {}, { species });
    F.primary.rest = 0;
    if (id === 26) F.primary.sequence = 1; // Theepo's comet, a reflectable bolt.
    F.hero.hp = 50; F.step();
    const s = F.warnings[0]; assert.ok(s);
    const press = Math.ceil(s.at * 60) - 6;
    const log = play(F, press + 14, i => ({ skill: i === press ? id : 0, held: id }));
    if (id === 6) { assert.ok(F.hero.hp < 50); assert.equal(F.hero.action, null); }
    if (id === 23) { assert.equal(F.hero.hp, 50); assert.ok(F.hero.shield < 35); }
    if (id === 24 || id === 26) { assert.equal(F.hero.hp, 50); assert.ok(hits(log).some(e => e.skill === id)); }
    if (id === 35) assert.ok(F.hero.hp > 50);
  }
});

test('fire, ice, lightning, wind, metal, shadow and gravity combine in twelve bounded reactions', () => {
  const got = new Set();
  for (const [a, b] of [[1, 6], [11, 1], [6, 21], [1, 21], [17, 8], [15, 6], [17, 18], [13, 0]]) {
    const F = trial([a, b], {}, { metal: true }, { companions: [{ species: 'lumi' }, { species: 'porsela' }] });
    const log = play(F, 185, t => ({ skill: t === 0 ? a : t === 26 ? b : 0, attack: !b && [26, 46, 67].includes(t) }));
    const triggers = log.filter(e => e.type === 'reaction');
    assert.ok(triggers.length < 20, 'recursive fields');
    for (const e of triggers) got.add(e.name);
  }
  const F = trial([6], {}, { species: 'inkra' });
  F.primary.sequence = 1; F.primary.rest = 0;
  play(F, 80); assert.ok(F.primary.poison);
  const event = play(F, 12, cast(6)).find(e => e.name === 'ignite');
  assert.ok(event); got.add(event.name);
  assert.deepEqual([...got].sort(), Object.keys(REACTIONS).sort());
});

test('all signature perks trigger in combat, echoes cannot repeat themselves', () => {
  for (const perk of ['infernal', 'thunder', 'winter', 'void', 'phoenix', 'moon', 'storm', 'blood', 'celestial', 'echo']) {
    const F = trial([], { perk, crit: perk === 'winter' ? 1 : 0 });
    F.hero.hp = perk === 'phoenix' ? 1 : 60;
    if (perk === 'phoenix') F.primary.rest = 0;
    if (perk === 'celestial') F.player.ground = null;
    if (perk === 'void') F.enemies.push({ ...trial([]).primary, id: 'weak', hp: 1, z: 1.65, x: .3, index: 1 });
    const log = play(F, 124, t => perk === 'storm' ? { dodge: !t } : perk === 'phoenix' ? {} : combo(t));
    switch (perk) {
      case 'infernal': assert.ok(hits(log).length > 3 && F.primary.burn); break;
      case 'thunder': assert.ok(log.some(e => e.type === 'arc')); break;
      case 'winter': assert.ok(hits(log).some(e => e.element === 'ice') && log.some(e => e.name === 'shatter')); break;
      case 'void': assert.ok(hits(log).some(e => e.element === 'gravity')); break;
      case 'phoenix': assert.ok(F.hero.revived && F.hero.hp === 40); break;
      case 'moon': assert.ok(hits(log).some(e => e.element === 'wind')); break;
      case 'storm': assert.ok(hits(log).some(e => e.element === 'lightning')); break;
      case 'blood': assert.ok(F.hero.hp > 60); break;
      case 'celestial': assert.ok(hits(log).some(e => e.element === 'wind')); break;
      case 'echo': assert.equal(hits(log).filter(e => e.element === 'shadow').length, 3); break;
    }
  }
});

test('a set of four equips safely, mastery earns forks, and the bow can reach where a blade cannot', () => {
  const foes = Array.from({ length: 5 }, (_, i) => ({ ...dummy, id: i, z: 2 + i * 2 }));
  for (const [rank, count] of [[0, 3], [2, 4], [4, 5]]) {
    const F = trial([1, 6, 7, 19], { mastery: { 1: rank } }, {}, { enemies: foes });
    assert.equal(play(F, 10, cast(1)).filter(e => e.type === 'arc').length, count);
  }
  for (const family of ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets', 'staff', 'book', 'bow']) {
    const F = trial([], { family }, { z: 6.5 });
    assert.equal(hits(play(F, 17, combo)).length, ['staff', 'book', 'bow'].includes(family) ? 1 : 0, family);
  }
});

test('all species and seven boss rotations warn before impact, staggered marks never hit outside', () => {
  const patterns = new Set();
  const bosses = [...GIANTS.map(g => g.id), 'raijin', 'sovereign'];
  for (const id of [...SPECIES.map(s => s.id), ...bosses]) {
    const boss = bosses.includes(id) ? id : null;
    for (const phase of boss ? [1, 2, 3] : [1]) {
      const F = trial([], { hp: 10000 }, { boss, species: id, hp: [0, 2000, 1150, 460][phase] });
      F.primary.rest = 0;
      const announced = new Set();
      for (let i = 0; i < 1600; i++) {
        F.step();
        for (const s of F.warnings) {
          announced.add(s);
          if (s.source === F.primary) patterns.add(F.primary.cue.id);
          assert.ok(s.progress >= 0 && s.progress <= 1);
        }
        for (const e of F.events.filter(e => e.type === 'hurt')) {
          assert.ok(announced.has(e.shape), id);
          assert.ok(e.shape.locked && contains(e.shape, F.player), id);
        }
        for (const e of F.enemies) assert.ok(Number.isFinite(e.x + e.y + e.z + e.yaw), id);
      }
      assert.equal(F.primary.phase, phase);
      if (boss === 'raijin' && phase === 2) assert.equal(F.enemies.length, 3);
    }
  }
  assert.equal(patterns.size, 54);
});

test('a level-one defensive kit can defeat all seven bosses, while attacking in place is risky', async () => {
  const { heroOf, statsOf } = await import('../../web/sky/echo/rules/hero.js');
  const h = heroOf({}); h.skills = [1, 6, 7, 23]; h.gear.weapon = 'bow0'; h.gear.offhand = 'offhand0';
  let losses = 0;
  for (const { id, level } of [...GIANTS, { id: 'raijin', level: 12 }, { id: 'sovereign', level: 25 }]) {
    for (const evade of [true, false]) {
      const F = createCombat({
        player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
        seed: 321, stats: statsOf(h), enemies: [{ boss: id, level, species: id, x: 0, y: 0, z: 2 }],
        floor: () => 0, companions: [{ species: 'porsela' }],
      });
      const phases = [], moves = [];
      while (!F.result && F.frame < 3600) {
        const s = F.warnings[0], p = F.player, e = F.primary, a = F.hero;
        const dodge = evade && s && s.progress > .89 && !a.dodgeCd && !s.started;
        const skill = a.action || a.dodge ? 0 : [1, 23, 7].find(id => !a.cd[id]) || 0;
        F.step({ attack: F.frame % 7 === 0, skill, held: 1, dodge, move: Math.atan2(e.x - p.x, e.z - p.z) + Math.PI / 2 });
        for (const event of F.events) {
          if (event.type === 'phase') phases.push(event.phase);
          if (event.type === 'warn') moves.push(event.shape.move);
        }
      }
      if (!evade) { if (F.result === 'lose') losses++; continue; }
      assert.equal(F.result, 'win', id);
      assert.deepEqual(phases, [2, 3], id);
      assert.ok(moves.length > 4 && F.frame > 60 * 12, id);
      if (id === 'raijin') assert.ok(moves.includes('wave'));
    }
  }
  assert.ok(losses > 0);
});

test('Raijin focuses a widening beam, leaves a wet patch and electrifies its locked position', () => {
  const F = trial([], { hp: 10000 }, { boss: 'raijin' });
  F.primary.rest = 0; F.step();
  const width = F.warnings[0].width;
  play(F, 35);
  assert.ok(F.warnings[0].width > width && F.warnings[0].locked);
  F.primary.hp = Math.floor(F.primary.max * .65);
  let puddle, charged;
  for (let i = 0; i < 900 && !charged; i++) {
    F.step();
    if (!puddle && F.primary.puddle) {
      puddle = F.primary.puddle;
      F.player.x += 3;
    }
    if (puddle) charged = F.warnings.find(s => s.move === 'pool' && s.element === 'lightning' && s.locked);
  }
  assert.ok(puddle && charged);
  assert.equal(charged.x, puddle.x);
  assert.equal(charged.z, puddle.z);
  assert.ok(!contains(charged, F.player));
});

test('one continuous body simulation on the falls terrain: attacks, evasions, landing, victory', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js');
  const { newRunner, createRace } = await import('../../web/sky/sim.js');
  const { heroOf, statsOf } = await import('../../web/sky/echo/rules/hero.js');
  const { combatGround } = await import('../../web/sky/combat/profile_ground.js');
  const C = makeCourse(); C.late?.();
  const ground = combatGround(C), p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 });
  Object.assign(p, { x: 54, z: -13.6, y: ground.floor(54, -13.6, 2.4), yaw: Math.PI });
  const e = { id: 'raijin', species: 'inkra', boss: 'raijin', x: 54, z: -20, y: ground.floor(54, -20, 2.4), level: 12 };
  const h = heroOf({}); h.skills = [1, 23, 7, 19]; h.gear.offhand = 'offhand0';
  const F = createCombat({ ...ground, seed: 321, stats: statsOf(h), player: p, enemies: [e], companions: [{ species: 'porsela' }] });
  let contact = 0, dodges = 0, landed = false;
  while (!F.result && F.frame < 3600) {
    const s = F.warnings[0], e = F.primary, a = F.hero;
    const d = Math.hypot(p.x - e.x, p.z - e.z), dir = Math.atan2(e.x - p.x, e.z - p.z);
    const moving = d > 2.1 && !a.dodge;
    const dodge = s && s.progress > .89 && !a.dodgeCd && !s.started;
    const skill = F.frame === 0 ? 19 : a.action || a.dodge ? 0 : [1, 23, 7].find(id => !a.cd[id]) || 0;
    W.step({ me: { x: moving ? Math.sin(dir) : 0, z: moving ? Math.cos(dir) : 0, runScale: a.speed } });
    F.step({ attack: F.frame % 7 === 0, skill, held: 1, dodge, move: dir + Math.PI / 2 });
    assert.ok(!p.dead && Number.isFinite(p.x + p.y + p.z));
    if (F.frame === 90) assert.ok(a.hover > 0 && p.y > 3);
    if (F.frame > 370 && p.ground && !a.hover) landed = true;
    for (const event of F.events) {
      if (event.type === 'hit' && event.combo) contact++;
      if (event.type === 'dodge') dodges++;
    }
  }
  assert.ok(landed && contact > 4 && dodges > 3);
  assert.equal(F.result, 'win');
});
