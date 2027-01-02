import { ACTS } from '../../web/sky/combat/rt_peril.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, REACTIONS, contains } from '../../web/sky/combat/rules.js';
import { usesNow } from '../../web/sky/combat/rt_spells.js';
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
const combo = t => ({ attack: [0, 20, 42, 62].includes(t) });

test('fire, ice, lightning, wind, metal, shadow and gravity combine in twelve bounded reactions', () => {
  const got = new Set();
  // The spells themselves: realtime-spells.test.mjs. Here only what two elements do together.
  for (const [a, b, perk] of [[1, 39], [39, 29], [1, 21], [37, 8], [43, 39], [37, 43], [1, 0, 'winter']]) {
    const F = trial(b ? [a, b] : [a], { hp: 1000, crit: perk ? 1 : 0, perk }, { metal: true }, { companions: [{ species: 'lumi' }, { species: 'porsela' }] });
    const fill = () => { for (const id of F.stats.skills) F.hero.charge[id] = 400; }; fill();
    const log = play(F, 300, t => { if (t === 100) fill(); return { skill: t === 0 ? a : t === 100 ? b : perk && t === 200 ? a : 0, held: t < 30 || perk && t > 200 ? a : t > 100 ? b : 0, attack: !b && [46, 66, 87, 130].includes(t) }; });
    const triggers = log.filter(e => e.type === 'reaction');
    assert.ok(triggers.length < 20, 'recursive fields');
    for (const e of triggers) got.add(e.name);
  }
  const F = trial([39], { hp: 9000 }, { species: 'inkra' });
  F.primary.poison = 6; F.hero.charge[39] = 400; // as its own pool leaves it
  const event = play(F, 12, cast(39)).find(e => e.name === 'ignite');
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
      case 'blood': { const plain = trial([], { perk: null, crit: 0 }); plain.hero.hp = 60; assert.ok(F.hero.hp <= 60 && F.primary.hp < plain.primary.hp && hits(log).length > hits(play(plain, 124, combo)).length); break; } // cuts twice, heals nothing
      case 'celestial': assert.ok(hits(log).some(e => e.element === 'wind')); break;
      case 'echo': assert.equal(hits(log).filter(e => e.element === 'shadow').length, 4); break;
    }
  }
});

test('a rank makes the lightning jump once more, and the bow can reach where a blade cannot', () => {
  const foes = Array.from({ length: 5 }, (_, i) => ({ ...dummy, id: i, z: 2 + i * 2 }));
  for (const rank of [1, 2, 3, 4]) {
    const F = trial([1, 16, 38, 23], { ranks: { 1: rank } }, {}, { enemies: foes });
    assert.equal(play(F, 10, cast(1)).filter(e => e.type === 'arc').length, rank);
  }
  for (const family of ['sword', 'greatsword', 'dual', 'katana', 'spear', 'hammer', 'gauntlets', 'staff', 'book', 'bow', 'wand']) {
    const F = trial([], { family }, { z: 6.5 });
    assert.equal(hits(play(F, 17, combo)).length, ['staff', 'book', 'bow', 'wand'].includes(family) ? 1 : 0, family);
  }
});

test('all species and seven boss rotations warn before impact, staggered marks never hit outside', () => {
  const patterns = new Set();
  const bosses = [...GIANTS.map(g => g.id), 'raijin', 'sovereign'];
  for (const id of [...SPECIES.map(s => s.id), ...bosses]) {
    const boss = bosses.includes(id) ? id : null;
    for (const phase of boss ? [1, 2, 3] : [1]) {
      const F = trial([], { hp: 10000 }, { boss, species: id, drill: true, hp: [0, 2000, 1150, 460][phase] }); // drill: the long moves, one after the other
      F.primary.rest = 0;
      const announced = new Set();
      for (let i = 0; i < 1600; i++) {
        const was = { ...F.player }; F.step(); // a giant moves you out of its middle right after the blow, so where you stood counts too
        for (const s of F.warnings) {
          announced.add(s);
          if (s.source === F.primary) if (!s.lies) patterns.add(F.primary.cue.id); // PERIL: floor stays dangerous after its blow
          assert.ok(s.progress >= 0 && s.progress <= 1);
        }
        for (const e of F.events.filter(e => e.type === 'hurt')) {
          assert.ok(announced.has(e.shape), id);
          assert.ok(e.shape.locked && (contains(e.shape, F.player) || contains(e.shape, was)), id);
        }
        for (const e of F.enemies) assert.ok(Number.isFinite(e.x + e.y + e.z + e.yaw), id);
      }
      assert.equal(F.primary.phase, phase);
      if (boss === 'raijin' && phase === 2) assert.equal(F.enemies.length, 3);
    }
  }
  assert.equal(patterns.size, 57);
});

test('a simple defensive kit of its own level (GAP: at level one a giant is out of reach since 26-12-2026) can defeat the old bosses, a giant in three acts asks more (the owner, 26-12-2026), while attacking in place is risky', async () => {
  const { heroOf, statsOf } = await import('../../web/sky/echo/rules/hero.js');
  const h = heroOf({}); h.skills = [1, 16, 38, 23]; h.gear.weapon = 'bow0'; h.gear.offhand = 'offhand0';
  let losses = 0;
  for (const { id, level } of [...GIANTS, { id: 'raijin', level: 12 }, { id: 'sovereign', level: 25 }]) {
    for (const evade of [true, false]) {
      const F = createCombat({
        player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true },
        seed: 3, stats: ACTS[id] && evade ? { ...statsOf({ ...h, level: 45 }), hp: 20000 } : statsOf({ ...h, level }) /* PERIL: this program walks through fire; here only that it can be beaten and what it does */, enemies: [{ boss: id, level, species: id, x: 0, y: 0, z: 2 }],
        floor: () => 0, companions: [{ species: 'porsela' }],
      });
      const phases = [], moves = [];
      while (!F.result && F.frame < 10800) {
        const s = F.warnings.find(w => !w.lies), p = F.player, e = F.primary, a = F.hero;
        const dodge = evade && s && s.progress > .89 && !a.dodgeCd && !s.started;
        const skill = a.action || a.dodge ? 0 : [1, 16].find(id => usesNow(F, id) > 0) || 0;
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
  const h = heroOf({}); h.skills = [1, 19, 16, 23]; h.gear.offhand = 'offhand0';
  const F = createCombat({ ...ground, seed: 321, stats: statsOf({ ...h, level: 12 }), player: p, enemies: [e], companions: [{ species: 'porsela' }] });
  let contact = 0, dodges = 0, clouds = 0, landed = false;
  while (!F.result && F.frame < 7200) {
    const s = F.warnings[0], e = F.primary, a = F.hero;
    const d = Math.hypot(p.x - e.x, p.z - e.z), dir = Math.atan2(e.x - p.x, e.z - p.z);
    const moving = d > 2.1 && !a.dodge && Number.isFinite(ground.floor(p.x + Math.sin(dir) * 1.2, p.z + Math.cos(dir) * 1.2, p.y)); // not over the edge
    const dodge = s && s.progress > .89 && !a.dodgeCd && !s.started;
    const skill = a.action || a.dodge ? 0 : [19, 1, 16].find(id => usesNow(F, id) > 0) || 0;
    W.step({ me: { x: moving ? Math.sin(dir) : 0, z: moving ? Math.cos(dir) : 0, runScale: a.speed } });
    F.step({ attack: F.frame % 7 === 0, skill, held: 1, dodge, move: dir + Math.PI / 2 });
    assert.ok(!p.dead && Number.isFinite(p.x + p.y + p.z));
    if (a.cloud) clouds++;
    if (F.frame > 370 && p.ground && !a.cloud) landed = true;
    for (const event of F.events) {
      if (event.type === 'hit' && event.combo) contact++;
      if (event.type === 'dodge') dodges++;
    }
  }
  assert.ok(clouds > 60 && landed && contact > 4 && dodges > 3);
  assert.equal(F.result, 'win');
});
