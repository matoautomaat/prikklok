// The clock of a fight in the open says so: one minute before the end with a giant, and when time is up (combat/time_up.js). The real rules run here to the end.
//   node --test tests/sky/time_up.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createCombat, GIANT_STEPS, LORD_STEPS, MAX_STEPS, stepsOf } from '../../web/sky/combat/rules.js';
import { awayLine, gotAway } from '../../web/sky/combat/got_away.js';
import { LEFT, MINUTE, TIRED, minuteLeft, timeUp } from '../../web/sky/combat/time_up.js';

const IDLE = { x: 0, z: 0, held: false, dodgeHeld: false, attack: false, dodge: false, skills: [] }, name = e => e.boss || e.species;
const make = (l, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { hp: 1e9, crit: 0, skills: [], level: 20 }, enemies: l.map((q, i) => ({ id: 'e' + i, level: 20, x: i, y: 0, z: 4, hp: 1e6, max: 1e6, ...q })), ...o });
const run = (F, each = () => {}) => { const said = []; while (!F.result) { F.hero.hp = F.hero.max; each(F); F.step(IDLE); const m = minuteLeft(F); if (m) said.push([F.frame, m]); assert.ok(F.frame <= MAX_STEPS + 5); } return said; };

test('a giant: one line when a minute is left, once, and one line when time is up; never also "you got away"', () => {
  for (const [boss, line] of [['nian', LEFT], ['ashyoke', TIRED.ashyoke]]) {
    const F = make([{ species: boss, boss }]), said = run(F, F => { const e = F.primary; if (Math.hypot(F.player.x - e.x, F.player.z - e.z) > 9) Object.assign(F.player, { x: e.x, z: e.z + 4 }); /* a throw of his: here is no yard that stops you */ }); assert.equal(F.result, 'escape'); assert.equal(F.frame, stepsOf(F)); assert.deepEqual(said, [[GIANT_STEPS - MINUTE, line]]);
    const end = timeUp({ F, name }); assert.equal(end.length, 2); for (const s of end) assert.ok(s.includes(boss), s); assert.match(end[0], /lose nothing/); assert.equal(gotAway({ F }), false);
  }
});
test('animals have two minutes: no line at one minute, but one at the end; several are "they"', () => {
  for (const n of [1, 2]) { const F = make(Array.from({ length: n }, () => ({ species: 'mosso' }))), said = run(F); assert.equal(F.result, 'escape'); assert.equal(F.frame, stepsOf(F)); assert.deepEqual(said, []); assert.match(timeUp({ F, name })[0], n > 1 ? /They walk away/ : /mosso walks away/); }
});
test('not when you left, ran away, won or lost, at practice or in a castle', () => {
  const F = make([{ species: 'nian', boss: 'nian' }]); for (let i = 0; i < 40; i++) F.step(IDLE); F.player.z = -40; while (!F.result) F.step(IDLE); assert.equal(timeUp({ F, name }), null); assert.ok(gotAway({ F }) && awayLine(F));
  const G = { result: 'escape', frame: MAX_STEPS, primary: { boss: 'nian' }, enemies: [{ boss: 'nian', hp: 5 }] }; assert.ok(timeUp({ F: G, name })); assert.equal(timeUp({ F: G, own: true, name }), null);
  for (const o of [{ result: 'win' }, { result: 'lose' }, { result: null }, { practice: true }, { horde: {} }, { enemies: [{ hp: 0 }] }]) assert.equal(timeUp({ F: { ...G, ...o }, name }), null, JSON.stringify(o));
  for (const o of [{ practice: true }, { result: 'win' }]) assert.equal(minuteLeft({ ...G, result: null, frame: MAX_STEPS - MINUTE, ...o }), null);
});
test('a lord of the castle has his own time, and his line comes a minute before that', () => {
  const F = { result: null, frame: LORD_STEPS - MINUTE, horde: { keep: true, boss: { hp: 5 } }, primary: { boss: 'nobody' }, enemies: [] }; assert.equal(stepsOf(F), LORD_STEPS); assert.deepEqual(minuteLeft(F), LEFT); assert.equal(minuteLeft({ ...F, frame: GIANT_STEPS - MINUTE }), null);
});
test('in the page: both ends of a fight in the open say it', () => {
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'); assert.equal(s.split('timeUp({ F, own: own === F, name: hud.name })').length, 3); assert.equal(s.split('minuteLeft(F)').length, 2);
  assert.match(s, /word\(\.\.\.minute\), 3600, 2400\)/); assert.match(s, /'还有二十秒，它就要走了'\), 2600, 1800\)/); // both hold their place: praise for a dodge in the same picture took it away
});
