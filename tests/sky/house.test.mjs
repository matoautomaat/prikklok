// The island with a house: the land itself, the models in their squares, the free places, and that the old making is out of sight without being lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLACES, LANDS } from '../../web/sky/courses.js';
import { GOODS, SHOP, MOST, ROOM, GARDEN, DOOR, PATH, newHouse, fits, span } from '../../web/sky/echo/rules/house.js';
import { MADE, model } from '../../web/sky/echo/house_things.js';
import { placeOf, freeNear } from '../../web/sky/echo/house.js';

const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('the house is a place of its own and hangs nowhere among the lands', async () => {
  const c = PLACES.find(q => q.key === 'house'); assert.ok(c); assert.ok(!c.land); assert.ok(!LANDS.some(l => (l.key ?? l) === 'house'));
  assert.ok(Object.keys(await c.load()).length);
});
test('every thing has a model, stays inside its squares and is light enough for a phone', () => {
  let all = 0, top = 0; for (const k in GOODS) {
    assert.ok(MADE.includes(k), k); const g = GOODS[k], m = model(k), n = m.I.length / 3; all += n; if (!g.of && !g.old) top = Math.max(top, n); assert.ok(n > 0 && n < 1400, `${k}: ${n}`); assert.ok([...m.P, ...m.N, ...m.C].every(Number.isFinite), k);
    if (g.at !== 'wall') for (let i = 0; i < m.P.length; i += 3) { assert.ok(Math.abs(m.P[i]) <= g.size[0] / 2 + 0.05, `${k} x ${m.P[i]}`); assert.ok(Math.abs(m.P[i + 2]) <= g.size[1] / 2 + 0.05, `${k} z ${m.P[i + 2]}`); }
  }
  assert.ok(all < 30000, String(all)); assert.ok(SHOP.length >= 30); assert.ok(top * MOST < 130000, `the fullest house: ${top * MOST}`); // the island itself is some 65000, a phone takes 220000
});
test('a thing out of the tray finds a free place that the rules allow, and never the door or the path', () => {
  const inside = (q, r) => { const s = span(q); return s.x < r.x1 && s.x + s.w > r.x0 && s.z < r.z1 && s.z + s.d > r.z0; };
  for (const k in GOODS) for (const zone of ['in', 'out']) {
    const g = GOODS[k]; if (zone === 'in' ? g.at === 'out' : g.at === 'in' || g.at === 'wall') continue; const put = newHouse({}).put, q = freeNear(put, k, zone, 0, zone === 'in' ? -2 : 3, 99); assert.ok(q, `${k} ${zone}`); assert.ok(fits(put, q), k);
    if (g.at !== 'wall' && !g.rug && g.h > 0) for (const r of [DOOR, PATH]) assert.ok(!inside(q, r), `${k} stands in the way`);
    const o = placeOf(q), A = zone === 'in' ? ROOM : GARDEN; assert.ok(o.x >= A.x0 && o.x <= A.x1 && o.z >= A.z0 && o.z <= A.z1, k);
  }
});
test('lantern making and the old home making are out of sight', () => {
  const book = read('echo/book.js'), tabs = book.slice(book.indexOf('TABS'), book.indexOf(']]', book.indexOf('TABS'))); assert.ok(!/'make'|'home'/.test(tabs));
  assert.ok(!read('main.js').includes("['craft', 'createCraft']")); assert.ok(!read('echo/guide.js').includes("'wish.thing'"));
});
test('Decorate stands beside the round friends button, not over it', async () => { const { readFile } = await import('node:fs/promises'), s = await readFile(new URL('../../web/sky/echo/house.js', import.meta.url), 'utf8'), o = await readFile(new URL('../../web/sky/echo/online.js', import.meta.url), 'utf8'), gap = +s.match(/\.hs-deco\{position:absolute;right:calc\(var\(--r\) \+ (\d+)px\)/)?.[1], wide = +o.match(/\.on-btn,[^{]*\{position:absolute;width:(\d+)px/)?.[1]; assert.ok(wide > 0 && gap >= wide + 5, `${gap} beside ${wide}`); });
