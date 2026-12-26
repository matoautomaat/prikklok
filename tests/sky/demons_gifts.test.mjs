// THE HUNDRED WICKS: every gift and union has its picture, also when its event names nobody (to: null, as rt_gifts.js sends it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS, createGifts } from '../../web/sky/echo/wicks/gifts.js';

test('a gift that names nobody is drawn, and nobody is looked up', () => {
  let drawn = 0; const batch = { put(...a) { drawn++; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v)); } };
  const beast = e => { assert.ok(e, 'looked up a body for nobody'); return { h: 1 }; };
  for (const id of Object.keys(LOOKS)) {
    const magic = createGifts({ hall: { sprites: batch, flats: batch }, floor: () => 0, beast }), F = { t: 1, frame: 60, enemies: [], fields: [], gifts: { candles: [] }, run: { gifts: {} }, player: { x: 0, y: 0, z: 0, yaw: 0 }, hero: { hp: 100 }, events: [] };
    for (const type of ['gift', 'union']) for (const to of [null, undefined]) magic.cue({ type, id, rank: 1, x: 1, y: 0, z: 1, to, shape: { x: 1, y: 0, z: 1, yaw: 0, range: 3 } });
    for (let i = 0; i < 20; i++) magic.draw(F, 1 / 30, { low: true, reduced: false }); magic.clear();
  }
  assert.ok(drawn > 100);
});
