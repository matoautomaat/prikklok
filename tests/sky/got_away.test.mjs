// A fight in the open that ends by itself says so, in one small line (combat/got_away.js). The real rules run here until they end it.
//   node --test tests/sky/got_away.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createCombat, stepsOf } from '../../web/sky/combat/rules.js';
import { GOT_AWAY, THEY_REST, awayLine, gotAway } from '../../web/sky/combat/got_away.js';

const IDLE = { x: 0, z: 0, held: false, dodgeHeld: false, attack: false, dodge: false, skills: [] };
const make = (boss, o = {}) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 3, stats: { hp: 1e7, crit: 0, skills: [], level: 20 },
  enemies: boss ? [{ id: 'g', species: 'nian', boss: 'nian', level: 20, x: 0, y: 0, z: 4, hp: 1e6, max: 1e6 }] : [0, 1].map(i => ({ id: 'e' + i, species: 'mosso', level: 5, x: i, y: 0, z: 4, hp: 1e6, max: 1e6 })), ...o });
const until = (F, each = () => {}, s = 20) => { for (let i = 0; i < s * 60 && !F.result; i++) { each(F, i); F.step(IDLE); } return F; };

test('you ran too far from a giant, or from animals: the line comes', () => {
  for (const boss of [true, false]) { const F = until(make(boss), (F, i) => { if (i > 30) F.player.z = -40; }); assert.equal(F.result, 'escape', boss ? 'giant' : 'animals'); assert.equal(gotAway({ F }), true); }
});
test('no animal saw you for nine seconds: the line comes', () => {
  const F = until(make(false, { visible: () => false })); assert.equal(F.result, 'escape'); assert.ok(F.blind > 9); assert.equal(gotAway({ F }), true);
});
test('a giant that only fails to reach you does not let you go: it stays a fight until you really walk away', () => {
  const F = until(make(true, { visible: () => false }), () => {}, 40); assert.equal(F.result, null); assert.ok(F.blind > 39);
  F.player.z = -40; until(F, () => {}, 1); assert.equal(F.result, 'escape', 'far away: over, as before'); assert.equal(gotAway({ F }), true);
});
test('the real yard: you stand behind the stones of the Warlord, he does not fit between them. He goes back to the middle and comes again, and strikes as soon as he sees you', async () => {
  const R = await (await import('./tools/hunt-giants.mjs')).load();
  for (const [dx, dz] of [[-3.6, -13.5], [11.1, -8.5], [11.1, 8.5]]) { // from the middle of his yard, wherever it lies: behind a heap of slag. The yard was turned half round with the wider mountain (open to the west), and these places with it
    let F = null; R.fight('ashyoke', 'good', { seed: 3, above: 0, gear: 1, live: true, most: 2, watch: f => { F = f; } });
    const e = F.primary, p = F.player, H = { ...e.home }, x = H.x + dx, z = H.z + dz, ex = H.x + dx * .7, ez = H.z + dz * .7; Object.assign(e, { x: ex, z: ez, y: F.floor(ex, ez, .5) }); F.hero.max = F.hero.hp = 1e9; const y = F.floor(x, z, .5); let near = 99, seen = 0, back = 0, off = false;
    until(F, () => { Object.assign(p, { x, y, z }); const d = Math.hypot(e.x - H.x, e.z - H.z); near = Math.min(near, d); if (d > 5) off = true; else if (off && d < 2) { back++; off = false; } }, 40);
    assert.equal(F.result, null, `${x}, ${z}: the fight ended by itself`); assert.ok(back >= 2 && near < 1.5, `${x}, ${z}: back in the middle ${back} times`);
    Object.assign(p, { x: H.x + 4, z: H.z, y: F.floor(H.x + 4, H.z, .5) }); F.hero.hp = 1e9; until(F, () => { Object.assign(p, { x: H.x + 4, z: H.z }); if (F.events.some(v => v.type === 'hurt')) seen++; }, 20); assert.ok(seen > 0, 'in the open he strikes again'); assert.equal(F.blind, 0);
  }
});
test('not when you left it yourself, its time was up, all fell, or you won or lost', () => {
  const F = make(false); F.step({ ...IDLE, escape: true }); assert.equal(F.result, 'escape'); assert.equal(gotAway({ F, own: true }), false);
  const e = [{ hp: 5 }], G = { result: 'escape', frame: 60, primary: {}, enemies: e }; assert.equal(gotAway({ F: G }), true);
  for (const o of [{ frame: stepsOf(G) }, { result: 'win' }, { result: 'lose' }, { result: null }, { practice: true }, { horde: {} }, { enemies: [{ hp: 0 }] }, { enemies: [{ hp: 5, gone: true }] }]) assert.equal(gotAway({ F: { ...G, ...o } }), false, JSON.stringify(o));
  assert.equal(gotAway({ F: null }), false);
});
test('in the page: both ends of a fight say it, and what you choose yourself does not', () => {
  const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'); assert.equal(GOT_AWAY.length, 2); assert.ok([...GOT_AWAY, ...THEY_REST].every(q => q.length > 6)); assert.equal(awayLine({ enemies: [{ hp: 5 }, { hp: 0 }] }), GOT_AWAY); assert.equal(awayLine({ enemies: [{ hp: 5 }, { hp: 3 }] }), THEY_REST);
  assert.equal(s.split('ui.say(word(...free)').length, 3); assert.equal(s.split('gotAway({ F, own: own === F }) && awayLine(F)').length, 3); assert.equal((s.match(/own = F; (open \? )?controller\.escape\(\)/g) || []).length, 2); assert.equal(s.split('controller.escape()').length, 3);
});
