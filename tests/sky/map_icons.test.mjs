// What stands out on the maps (web/sky/echo/map_icons.js): the travel ship and the animals you can tame. node --test tests/sky/map_icons.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { statSync, readFileSync } from 'node:fs';
import { SPECIES } from '../../web/sky/echo/rules/species.js'; import { HABITAT } from '../../web/sky/echo/rules/habitat.js'; import { hasIcon, animalIcon, animalsOf, homeAt, SHIP } from '../../web/sky/echo/map_icons.js';
const LANDS = ['isles', 'castle', 'haunt', 'fair', 'peak', 'bellwater', 'skerry', 'park'];
test('every animal you can tame has a head of its own, and a place on the map of its land', () => {
  const at = new Set(); for (const q of SPECIES) { if (!HABITAT[q.id]) continue; assert.ok(hasIcon(q.id), q.id); assert.ok(homeAt(q.id), q.id); at.add(animalIcon(q.id)); } assert.equal(at.size, Object.keys(HABITAT).length, 'no two with the same picture');
  const all = LANDS.flatMap(k => animalsOf(k, {})); assert.equal(all.length, Object.keys(HABITAT).length); for (const q of all) assert.ok(Number.isFinite(q.x + q.z) && !q.mine, q.id);
  assert.ok(statSync('web/sky/assets/animal_icons.webp').size < 90e3); assert.match(readFileSync('web/sky/sky.css', 'utf8'), /animal_icons\.webp\) 0 0 \/ 500% 400%/);
});
test('an animal that is yours counts as yours, whichever way the save says it', () => {
  const mine = s => animalsOf('isles', s).filter(q => q.mine).map(q => q.id); assert.deepEqual(mine({ creatures: [{ species: 'mosso' }] }), ['mosso']); assert.deepEqual(mine({ homes: { dakko: { n: 1 } } }), ['dakko']); assert.deepEqual(mine({ homes: { dakko: { s: 2 } } }), [], 'half way is not yet'); assert.deepEqual(mine(undefined), []);
});
test('the ship is a drawing of its own', () => { assert.ok(SHIP.includes('<svg') && (SHIP.match(/<path/g) || []).length >= 4); });
test('every giant of every land is on the map, each once and with its level; the lady of the haunted house is not', async () => {
  const { bossesOf, BOSS } = await import('../../web/sky/echo/map_icons.js'), { GIANT } = await import('../../web/sky/echo/rules/giants.js'), C = { key: 'skerry', guards: [{ id: 'haunt_butler', name: ['x', 'x'] }, { id: 'sivarre', giant: true, x: 182, z: -113, name: GIANT.sivarre.name, team: [['sivarre', 40]] }] };
  assert.deepEqual(bossesOf(C), [{ id: 'sivarre', x: 182, z: -113, name: ['Sivarre', '熙瓦'], level: 40 }]); assert.deepEqual(bossesOf({ ...C, key: 'haunt' }), []); assert.deepEqual(bossesOf({ key: 'isles' }), []); assert.ok(BOSS.includes('<svg'));
});
test('the map is wide enough for every giant of every land', async () => {
  const { createMap } = await import('../../web/sky/echo/map.js'), { bossesOf } = await import('../../web/sky/echo/map_icons.js');
  let n = 0; for (const k of LANDS) { const C = Object.assign((await import(`../../web/sky/places/${k}.js`)).makeCourse(), { key: k }), [x, z, w, h] = createMap(C).box; n += bossesOf(C).length; for (const q of bossesOf(C)) assert.ok(q.x > x && q.x < x + w && q.z > z && q.z < z + h, k + ' ' + q.id); } assert.ok(n >= 16, 'all of them: ' + n);
});
