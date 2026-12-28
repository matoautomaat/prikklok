// A lord comes to you. Ozmarel used to grab into the air from the middle of his court, eleven times in a row, while you stood twelve metres off: he counted how long you were away also
// while he grabbed and while he rested, so there was no time left to walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { strong } from '../../web/sky/combat/rt_keep.js';
import { statsOf, heroOf } from '../../web/sky/echo/rules/hero.js';

const floor = (x, z) => Math.abs(x) <= 12.4 && Math.abs(z) <= 12.4 ? 0 : -Infinity;
test('you stand still at the edge of the court: every lord walks up to you, again and again', () => {
  for (const who of ['knell', 'ozmarel', 'vhorrak', 'vesper']) for (const seed of [1, 2, 3, 4]) {
    const p = { x: 0, y: 0, z: 11.5, yaw: Math.PI, ground: true, vx: 0, vz: 0 }, boss = strong({ species: who, id: who }, 30);
    const F = createCombat({ player: p, enemies: [{ ...boss, x: 0, y: 0, z: -3, yaw: 0 }], stats: { ...statsOf(heroOf({})), hp: 1e6 }, seed, floor, keep: { at: { x: 0, y: 0, z: 0 }, half: 12, level: 30 } }), e = F.primary; let away = 0, most = 0;
    for (let i = 0; i < 75 * 60; i++) { F.hero.hp = F.hero.max; p.x = 0; p.z = 11.5; F.step({}); const d = Math.hypot(e.x - p.x, e.z - p.z); away = d > 9 ? away + 1 / 60 : 0; most = Math.max(most, away); if (F.result) break; }
    assert.ok(most < 14, `${who}, seed ${seed}: ${most.toFixed(1)} s further than 9 m away`);
  }
});
