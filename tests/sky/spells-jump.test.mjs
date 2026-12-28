// A spell pressed in a jump works as on the ground. Three of them silently did nothing: a line over the ground was drawn from your own height and ended where it began.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { SPELLS } from '../../web/sky/echo/rules/spells.js';

const SPOILT = [16, 19, 23, 25, 42]; // these need something more than one press before they hurt
function cast(id, jump, rank = 2) { // jump: seconds in the air when you press; null: on the ground
  const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, F = createCombat({ player: p, floor: () => 0, enemies: [{ species: 'dakko', id: 'e', level: 24, x: 0, y: 0, z: 2.6, yaw: Math.PI, stationary: true }], stats: { hp: 1000, crit: 0, level: 24, skills: [id], ranks: { [id]: rank }, family: 'sword' }, seed: 3 }), e = F.primary;
  e.hp = e.max = 9e4; e.rest = 1e6; F.hero.charge[id] = 99; let harm = 0, why = '', begun = false;
  for (let i = 0; i < 420; i++) { if (jump !== null && !F.hero.hover) { const t = i / 60 + jump; p.y = Math.max(0, 10.3 * t - 13.5 * t * t); p.ground = p.y <= 0; } const was = e.hp; F.step({ skill: i ? 0 : id }); harm += was - e.hp; begun ||= F.hero.action?.skill === id; why ||= F.events.find(v => v.type === 'short')?.why || ''; }
  return { harm, why, begun };
}
test('a spell that hurts on the ground hurts in a jump as well, or says at once that it cannot come', () => {
  for (const id of Object.keys(SPELLS).map(Number)) if (!SPOILT.includes(id)) {
    const flat = cast(id, null); if (!flat.harm) continue;
    for (const jump of [.02, .2, .38, .55]) { const air = cast(id, jump); if (SPELLS[id].whole) assert.equal(air.why, 'air', `spell ${id}`); else { assert.ok(air.begun, `spell ${id} begins`); assert.ok(air.harm > flat.harm * .4, `spell ${id}, ${jump} s after the jump: ${air.harm.toFixed(0)} of ${flat.harm.toFixed(0)}`); } }
  }
});
