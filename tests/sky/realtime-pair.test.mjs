// An animal and its Echo, and who walks with you: one warning at a time, room to breathe, never from behind without waiting; the two orders.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, contains } from '../../web/sky/combat/rules.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { HELP, HOLD } from '../../web/sky/combat/rt_nature.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { statsOf, heroOf } from '../../web/sky/echo/rules/hero.js';

const DT = 1 / 60, yaw = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pair = (species, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: o.seed || 17, companions: o.companions || [], stats: { ...statsOf(heroOf({})), skills: [1, 6, 7, 23], crit: 0, ...o.stats },
  enemies: [{ id: 'one', species, level: 8, temper: 'calm', x: 0, y: 0, z: 4.8, yaw: Math.PI, max: 60000, drill: true }, { id: 'echo', species, level: 8, temper: 'calm', x: 2.1, y: 0, z: 3.1, yaw: Math.PI, max: 60000, drill: true }] });
const saw = (F, type) => F.events.filter(e => e.type === type);
const pet = { id: 'p', species: 'porsela', x: .8, y: 0, z: -.6 }, fox = { id: 'v', species: 'vonkel', x: -.8, y: 0, z: -.6 };

test('never two warnings at once, 33 ticks between two attacks, the Echo in front of you unless it waited long', () => {
  let warnings = 0, echo = 0, behind = 0;
  for (const { id } of SPECIES) for (let way = 0; way < 3; way++) {
    const F = pair(id, { stats: { hp: 90000 }, seed: way + 3 }), p = F.player; let ended = -999, busy = null;
    for (let i = 0; i < 1500; i++) {
      const yawTo = yaw(p, F.primary), d = far(p, F.primary);
      if (way === 1 && d > 1.8) { p.x += Math.sin(yawTo) * 3.3 * DT; p.z += Math.cos(yawTo) * 3.3 * DT; }
      if (way === 2) { p.x += Math.sin(yawTo + 1.4) * 5 * DT; p.z += Math.cos(yawTo + 1.4) * 5 * DT; } // round and round
      p.yaw = yaw(p, F.primary); const waited = F.enemies[1].rest;
      F.step({ attack: way > 0 && i % 9 === 0 });
      assert.ok(F.enemies.filter(e => e.cue).length <= 1 && new Set(F.warnings.map(s => s.source)).size <= 1, id);
      for (const v of saw(F, 'warn')) {
        warnings++; assert.ok(F.frame - ended >= 33, `${id} ${F.frame - ended}`);
        if (v.from !== F.enemies[1]) continue;
        echo++; if (F.target !== v.from && far(p, v.from) > .05 /* on the very spot where you stand there is no behind */ && Math.abs(turn(yaw(p, v.from) - yaw(p, F.target || F.primary))) >= 1.4) { behind++; assert.ok(waited < -2.45, id + ' waited ' + waited); }
      }
      const now = F.enemies.find(e => e.cue)?.cue || null;
      if (busy && !now && busy.t >= busy.duration) ended = F.frame;
      busy = now;
    }
  }
  assert.ok(warnings > 500 && echo > 150, `${warnings} ${echo}`); assert.ok(behind / echo < .1, `${behind} of ${echo}`);
});

test('when the Echo falls the first one looks aside once, half a second', () => {
  const run = fall => {
    const F = pair('vonkel', { stats: { hp: 90000 } }), glances = [], open = []; F.enemies[1].rest = 99;
    if (fall) { F.enemies[1].hp = 1; hit(F, F.enemies[1], 50); }
    for (let i = 0; i < 1500; i++) { const was = F.primary.cue; F.step({}); glances.push(...saw(F, 'glance')); if (was && !F.primary.cue) open.push(F.primary.open); }
    return [glances.length, open];
  };
  const [one, first] = run(true), [none, plain] = run(false);
  assert.equal(one, 1); assert.equal(none, 0); assert.ok(first.length > 2); assert.ok(Math.abs(first[0] - plain[0] - .5) < 1e-9); assert.equal(first[1], plain[1]);
});

test('a dead Echo does nothing any more, whatever it was busy with', () => {
  let killed = 0;
  for (const { id } of SPECIES) for (let at = 6; at < 100; at += 12) {
    const F = pair(id, { stats: { hp: 90000 } }), e = F.enemies[1]; F.primary.rest = 99; e.rest = 0; F.target = e;
    let n = 0; while (!e.cue && n++ < 400) F.step({}); if (!e.cue) continue;
    for (let i = 0; i < at && e.cue; i++) F.step({}); if (!e.cue) continue;
    e.hp = 1; hit(F, e, 50); assert.equal(e.hp, 0); killed++; F.events.length = 0;
    for (let i = 0; i < 150; i++) { F.step({}); assert.ok(!saw(F, 'hurt').some(v => v.from === e), id + ' ' + at); assert.ok(!F.warnings.some(s => s.source === e)); if (!i) assert.equal(F.target, F.primary, 'the next one is chosen at once'); }
  }
  assert.ok(killed > 100, String(killed));
});

test('Help now: one press, one companion, also when you hold them back; nobody ready costs nothing', () => {
  const F = pair('mosso', { companions: [fox, pet] }); F.enemies.forEach(e => { e.rest = 99; e.stationary = true; }); F.primary.z = 3;
  const act = input => { F.step(input); return F.events.filter(e => ['help', 'nohelp', 'hold', 'arc', 'splash'].includes(e.type)).map(e => e.type); };
  assert.deepEqual(act({ skill: HOLD }), ['hold']); assert.equal(F.hold, true);
  for (let i = 0; i < 800; i++) assert.deepEqual(act({}), [], 'they wait');
  assert.deepEqual(act({ skill: HELP }), ['help', 'arc']); assert.deepEqual(act({ skill: HELP }), ['help', 'splash', 'splash']);
  const next = F.companions.map(c => c.next); assert.deepEqual(act({ skill: HELP }), ['nohelp']); assert.deepEqual(F.companions.map(c => c.next), next);
  const wait = saw(F, 'nohelp')[0].wait; assert.ok(wait > 4 && wait < 5.1, String(wait));
  assert.equal(F.hero.action, null); assert.equal(F.hero.mp, F.hero.maxMp ?? F.hero.mp);
  assert.deepEqual(act({ skill: HOLD }), ['hold']); assert.equal(F.hold, false); let own = 0; for (let i = 0; i < 500; i++) own += act({}).length; assert.ok(own > 1, 'and by themselves again');
  const alone = pair('mosso'); alone.step({ skill: HELP }); assert.equal(saw(alone, 'nohelp')[0].wait, null); alone.step({ skill: HOLD }); assert.equal(alone.hold, false);
  const away = pair('mosso', { companions: [fox] }); away.companions[0].next = 0; away.enemies.forEach(e => { e.z = 15; e.stationary = true; }); away.step({ skill: HELP }); assert.equal(saw(away, 'nohelp')[0].wait, 0); assert.equal(away.companions[0].next, 0);
});

test('a net of places round a running body: only the strip it runs through hurts, never before, behind or beside it, never through a wall', () => {
  let places = 0, struck = 0;
  for (const wall of [null, 1]) for (const [species, slot] of [['vonkel', 0], ['vliero', 0], ['dakko', 0], ['geodor', 0], ['mosso', 1]]) for (const d of [2, 4, 7]) for (let k = 0; k < 20; k += 3) for (const al of [-1.2, -.45, .1, .44, .8, 2]) for (const la of [-1.2, -.6, 0, .6, 1.2]) {
    const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }; let shut = false;
    const F = createCombat({ player: p, floor: () => 0, seed: 17, stats: { ...statsOf(heroOf({})), hp: 9000 }, visible: (a, b) => wall === null || !shut || (a.z - wall) * (b.z - wall) > 0, enemies: [{ id: 'one', species, level: 8, temper: 'calm', x: 0, y: 0, z: d, yaw: Math.PI, drill: true }] });
    const e = F.primary; e.rest = 0; e.sequence = 12 + slot; let q = null, run = 0;
    for (let i = 0; i < 200 && run < k; i++) { F.step({}); q ||= e.cue; if (q && !e.cue) break; if (q && q.t >= q.duration * .4) shut = true; if (q && q.t >= q.duration - DT * 1.5) p.x = 6; if (q && q.t >= q.duration) run++; }
    if (!q || e.cue !== q || q.move !== 'charge') continue;
    const u = Math.sin(q.yaw), v = Math.cos(q.yaw), old = { x: e.x, z: e.z };
    Object.assign(p, { x: e.x + u * al + v * la, z: e.z + v * al - u * la }); F.step({}); places++;
    if (wall !== null) assert.ok(e.z > wall - 1e-6 || d < wall, species + ' through the wall');
    if (!saw(F, 'hurt').length) continue;
    const gone = (e.x - old.x) * u + (e.z - old.z) * v; struck++;
    assert.ok(al <= gone + .45 + 1e-6 && al >= -1e-6 && Math.abs(la) <= q.size / 2 + 1e-6, [species, d, k, al, la].join(' '));
    assert.ok(wall === null || p.z > wall, 'not through a wall');
  }
  assert.ok(places > 2500 && struck > 150, `${places} ${struck}`);
});
