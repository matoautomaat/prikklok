// One ladder of levels over all lands: every area has one narrow band, further on is harder, and nobody of another level stands in between.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, areaOf, bandOf, landBand, wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { moodOf } from '../../web/sky/echo/rules/mood.js';
import { LIST } from '../../web/sky/echo/rules/tale_foes.js';
import { tintOf, createBands, createOff, lvText } from '../../web/sky/echo/bands_show.js';
import { createNav } from '../../web/sky/echo/nav.js';

const all = { isles: HOMES, ...Object.fromEntries(Object.entries(LANDS).map(([k, l]) => [k, l.HOMES])) }, T0 = Date.UTC(2026, 11, 26);
const course = async k => { const m = await import(`../../web/sky/places/${k}.js`), C = m.makeCourse({ level: 2 }); C.late?.(); return C; };
test('every home of every land has its area, every area has homes, and no name in the list is a mistake', () => {
  for (const land in all) for (const h of all[land]) assert.equal(areaOf(h.id)?.land, land, h.id);
  for (const land in BANDS) for (const key in BANDS[land]) { const [, , , homes] = BANDS[land][key], n = homes.split(' ').filter(h => !h.endsWith('*')).length, own = all[land].filter(h => areaOf(h.id).key === key).length; assert.ok(own > 0 && (homes.endsWith('*') || own === n), `${land} ${key}: ${own} of ${n}`); }
  assert.equal(bandOf('nobody'), null); assert.equal(landBand('fair'), null); assert.equal(areaOf('meadowlark'), null);
});
test('narrow bands, harder as you go on, a place for every level from 2 to 50 and never more than three lands at once', () => {
  for (const land in BANDS) { let was = 0; for (const [key, [lo, hi]] of Object.entries(BANDS[land])) { assert.equal(hi - lo, 2, key); assert.ok(lo >= was, `${land} ${key}`); was = lo; } }
  for (let l = 2; l <= 50; l++) { const n = Object.keys(BANDS).filter(k => Object.values(BANDS[k]).some(([lo, hi]) => lo <= l && l <= hi)).length; assert.ok(n >= 1 && n <= 3, `level ${l}: ${n} lands`); }
});
test('who really stands there has the level of the area, for two days, and the tale animals too', () => {
  for (const land in all) for (let i = 0; i < 240; i++) for (const w of wildsAt(T0 + i * 12 * 60000 + 7000, all[land])) { const [lo, hi] = bandOf(w.home); assert.ok(w.level >= lo && w.level <= hi, `${w.home} ${w.level}`); }
  const near = w => all[w.place.land].slice().sort((a, b) => Math.hypot(a.x - w.place.x, a.z - w.place.z) - Math.hypot(b.x - w.place.x, b.z - w.place.z)).find(h => Math.abs(h.y - w.place.y) < 3);
  for (const w of Object.values(LIST)) { const [lo, hi] = bandOf(near(w).id); assert.ok(w.level >= lo && w.level <= hi, `${w.id} ${w.level}, there ${lo}-${hi}`); }
});
test('groups stand apart from the groups of another area, and off the road and away from signs, temples and giants where there is ground for it', async () => {
  // no other ground: water that lies on the route, a ledge that is the only path, small rooms, the garden of the last kiln
  const TIGHT = new Set(['grove5', 'falls1', 'falls2', 'falls5', 'ember4', 'ember6', 'ember7', 'falls4', 'hn_kitchen']);
  for (const k of Object.keys(BANDS)) { const C = await course(k), off = createOff(C, createNav(C)), big = [...(C.stones || []), ...(C.temples || []), ...(C.guards || []).map(q => q.stand || q), C.start];
    for (const h of C.homes) {
      for (const g of C.homes) if (areaOf(g.id) !== areaOf(h.id)) assert.ok(Math.hypot(g.x - h.x, g.z - h.z) + Math.abs(g.y - h.y) * 2 > 8, `${h.id} beside ${g.id}`);
      if (TIGHT.has(h.id) || h.path || h.posts /* a patrol: the road is its home; a guard: it stands at the end of one */ || h.y > 20 || h.y < -3 && k === 'peak') continue; assert.ok(!off.on(h.x, h.y, h.z), `${h.id} on the road`); assert.ok(big.every(q => Math.hypot(q.x - h.x, q.z - h.z) + Math.abs((q.y ?? h.y) - h.y) > 8.5), h.id + ' beside a sign, a temple or a giant');
    } }
});
test('the way from the quay to the door of the Hundred Wicks stays open for a beginner', async () => {
  const C = await course('castle'), D = { x: 7.6, z: 25.6 }, H = new Map(C.homes.map(h => [h.id, h])); // the door at the gate: echo/cards/door.js
  for (const h of C.homes) assert.ok(Math.hypot(h.x - D.x, h.z - D.z) > 9, h.id + ' stands at the door');
  for (let i = 0; i < 120; i++) for (const w of wildsAt(T0 + i * 300000, C.homes)) { const h = H.get(w.home); let d = 99; for (let k = 0; k <= 20; k++) d = Math.min(d, Math.hypot(h.x - C.start.x - (D.x - C.start.x) * k / 20, h.z - C.start.z - (D.z - C.start.z) * k / 20)); if (d < 15) assert.equal(moodOf(w, h, { level: 3, wins: 3 }, C.start), 'yellow', w.home); }
});
test('for a player of level 10: enough of the right level not far from where you land, and nothing of level 20 or more that attacks first beside a road', async () => {
  for (const [k, far] of [['isles', 100], ['bellwater', 60 * 3] /* three times as long and wide since it became a country (turtle size 3) */, ['haunt', 40]]) { const C = await course(k), H = new Map(C.homes.map(h => [h.id, h])), hero = { level: 10, wins: 20 };
    const roads = [...(C.trails || []).map(t => t.pts.map(([x, y, z]) => [x, z, y])), ...(C.paths || []).map(q => q.pts)], road = h => { let d = 99; for (const p of roads) for (let i = 1; i < p.length; i++) { if (p[i][2] != null && Math.abs((p[i][2] + p[i - 1][2]) / 2 - h.y) > 4) continue; const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((h.x - ax) * dx + (h.z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(h.x - ax - t * dx, h.z - az - t * dz)); } return d; };
    const right = C.homes.filter(h => bandOf(h.id)[0] <= 11 && bandOf(h.id)[1] >= 9 && Math.hypot(h.x - C.start.x, h.z - C.start.z) < far).reduce((n, h) => n + h.slots, 0); assert.ok(right >= 6, `${k}: ${right} animals`);
    for (let i = 0; i < 120; i++) for (const w of wildsAt(T0 + i * 300000, C.homes)) { const h = H.get(w.home); if (w.level >= 20 && moodOf(w, h, hero, C.start) === 'red') assert.ok(road(h) > 10 && Math.hypot(h.x - C.start.x, h.z - C.start.z) > 40, `${w.home} ${w.level}, ${road(h).toFixed(1)} m from the road`); } }
});
test('the first 60 m of road from the landing of the mountain, Ebbstone and the castle: nobody of 20 or more attacks a player of 12 or lower first; from 13 on they do', async () => {
  let later = 0; for (const k of ['peak', 'skerry', 'castle']) { const C = await course(k), H = new Map(C.homes.map(h => [h.id, h])), near = [];
    for (const l of [...(C.trails || []).map(t => t.pts.map(([x, , z]) => [x, z])), ...(C.paths || []).map(q => q.pts)]) for (let i = 1; i < l.length; i++) for (let j = 0; j <= 8; j++) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * j / 8, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * j / 8; if (Math.hypot(x - C.start.x, z - C.start.z) <= 60) near.push([x, z]); } assert.ok(near.length > 5, k);
    for (let i = 0; i < 120; i++) for (const w of wildsAt(T0 + i * 300000, C.homes)) { const h = H.get(w.home); if (!near.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < 12)) continue; for (const level of [3, 10, 12]) assert.equal(moodOf(w, h, { level, wins: 20 }, C.start), 'yellow', `${w.home} ${w.level} for level ${level}`); if (moodOf(w, h, { level: 13, wins: 20 }, C.start) === 'red') later++; } }
  assert.ok(later > 100, String(later));
});
test('an animal does not stroll onto a road, and the same numbers give the same place', async () => {
  const C = await course('isles'), nav = createNav(C), off = createOff(C, nav); let a = 0, b = 0; const R = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const h of C.homes) for (let i = 1; i <= 40; i++) { const ask = [h.x, h.y, h.z, .4, 0, h.r * 1.7 + 1.5], p = nav.find(...ask, R(i * 77)); if (p && off.on(p.x, p.y, p.z)) a++; const q = off(...ask, R(i * 77)), x = q?.x; if (q && off.on(q.x, q.y, q.z)) b++; assert.equal(off(...ask, R(i * 77))?.x, x); } assert.ok(a > 60 && b < a / 6, `${a} -> ${b}`);
});
test('the picture: where you are, the marks on the map, and easy, right or hard for you', async () => {
  assert.equal(tintOf([5, 7], 1), 'hard'); assert.equal(tintOf([5, 7], 3), 'right'); assert.equal(tintOf([5, 7], 9), 'right'); assert.equal(tintOf([5, 7], 10), 'easy'); assert.equal(lvText([5, 7]), 'Lv 5-7');
  for (const k of Object.keys(BANDS)) { const C = await course(k), B = createBands(C, k), M = B.marks(0); assert.equal(M.length, Object.keys(BANDS[k]).length); for (const h of C.homes) assert.equal(createBands(C, k).at(h.x, h.y, h.z)?.key, areaOf(h.id).key, h.id); for (const m of M) assert.ok(m.a.name || C.areas.some(a => a.key === m.key), `${m.key} has no name`); }
  const C = await course('isles'); assert.equal(createBands(C, 'isles').at(C.start.x, C.start.y, C.start.z), null, 'the camp has no band'); assert.deepEqual(createBands({ homes: [] }, 'fair').marks(0), []);
});
