// "I feel like they instantly get one shot at the monsters": no single blow fells a fresh wild animal, not even its faint Echo, whatever you wear and whatever you learned,
// while it is near your own level. Far below you three or four are enough, never one (the owner, 27-12: "i dont want one shot mechanic when overlevled"): tests/sky/realtime-gap.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAP } from '../../web/sky/combat/rt_gap.js';
import { isUltimate } from '../../web/sky/echo/rules/spells.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { heroOf, statsOf, ITEMS } from '../../web/sky/echo/rules/hero.js';

const GEAR = { weapon: 'staff4', offhand: 'offhand4', helmet: 'helmet4', chest: 'chest4', gloves: 'gloves4', boots: 'boots4', necklace: 'necklace4', ring: 'ring4', ring2: 'ring3', artifact: 'artifact4', cloak: 'cloak4' };
const IDS = [1, 38, 39, 37, 8, 21, 43, 29], WITH = { 21: 'greatsword4', 29: 'sword4' }; // these ask for a weapon of their own
const TREE = { spark: 3, staff: 3, hand: 3, swing: 3, wrist: 3, eye: 3, gap: 3 };
for (const [level, foe] of [[8, 8], [25, 25], [25, 19], [37, 37]]) test(`level ${level} in the best things against level ${foe}: at least two blows for everybody`, () => {
  for (const id of Object.values(GEAR)) assert.ok(ITEMS[id], id);
  for (const id of IDS) for (const species of ['vonkel', 'geodor', 'lumi']) {
    const h = heroOf({}); Object.assign(h, { level, spec: 1, sovereign: true, gear: { ...GEAR, weapon: WITH[id] || GEAR.weapon }, tree: TREE, skills: [id, ...[1, 8, 38].filter(k => k !== id)], uses: Object.fromEntries(IDS.map(i => [i, 20])) });
    const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 7, stats: { ...statsOf(h), crit: 1 },
      enemies: [{ id: 'one', species, level: foe, x: 0, y: 0, z: 2.4, yaw: Math.PI }, { id: 'echo', species, level: foe, x: .8, y: 0, z: 3, yaw: Math.PI }] });
    F.hero.charge[id] = 400; for (const e of F.enemies) e.rest = 999; let hits = 0;
    for (let i = 0; i < 260 && !F.result; i++) { F.step({ skill: i ? 0 : id, held: id }); for (const e of F.events) if (e.type === 'hit') { hits++; assert.ok(e.amount <= Math.ceil(e.to.max * (isUltimate(id) ? GAP.ultimate.alone : .5)) /* FORCE: an ultimate may take two thirds, still two blows */, `${id} ${species} ${e.to.id} ${e.amount} of ${e.to.max}`); } }
    assert.ok(hits, id + ' touches somebody');
  }
});
