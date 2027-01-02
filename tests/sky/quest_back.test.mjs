// WOLKENTUIN: the way home from hard places (web/sky/echo/quest_place.js, quest_road.js, quest_way.js) and what Eira asks when she is out of her cage (web/sky/echo/quest_ask.js).
// From every stone in the lava of the demon castle the light leads to the next stone, never over the open lava; and that way back can be jumped with the real rules of sim.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPlace, placeOf } from '../../web/sky/courses.js';
import { floorAt } from '../../web/sky/sim.js';
import { createRoad } from '../../web/sky/echo/quest_road.js';
import { spotOf } from '../../web/sky/echo/quest_place.js';
import { QUESTS } from '../../web/sky/echo/rules/quests.js';
import { questAt, TAKE } from '../../web/sky/echo/quest_ask.js';
import { walk, C as K } from './castle_walker.mjs';

const { hypot, max, min } = Math, open = async k => { const C = (await openPlace(placeOf(k))).makeCourse({ level: 2 }); C.late?.(); return C; }, away = { id: 'snow', n: 0, steps: [{ id: 'seek' }] }; // the mountain: from another land that is the ship
const light = (C, here, me, v = away) => { const r = createRoad(C), o = { x: 0, y: 0, z: 0, far: 0 }, L = spotOf(v, C, here, me); for (let t = 0; t < 8; t += .7) { r.next(me, L.way || L, o, t); for (let k = 0; r.busy && k < 4000; k++) r.work(2); } return o; };

test('from every stone in the lava the light leads over the stones, never over the open lava', async () => {
  const C = await open('castle'), D = C.demon, bad = []; let n = 0;
  for (const { what, s } of D.parts) { if (/rock|post|rotor/.test(what) || s.x > D.gate.x - 3) continue; n++; const me = { x: s.x, y: s.y, z: s.z, ground: s }, o = light(C, 'castle', me), l = hypot(o.x - me.x, o.z - me.z); let gap = 0, most = 0; for (let d = 0; d <= l; d += .3) { const f = floorAt(C, me.x + (o.x - me.x) * d / (l || 1), me.z + (o.z - me.z) * d / (l || 1), max(me.y, o.y) + 2); gap = f > -5 ? 0 : gap + .3; most = max(most, gap); } if (most > 5) bad.push([what, me.x, me.z, most]); }
  assert.ok(n > 80, String(n)); assert.deepEqual(bad, []);
});
test('whoever follows the light from any stone comes out at the gate, and from no low rock it points at the throne', async () => {
  const C = await open('castle'), D = C.demon, bad = []; let n = 0, rocks = 0;
  const under = (x, z, y) => { let b = null; for (const { s } of D.parts) { if (s.gone) continue; const c = s.turns ? Math.cos(s.cyaw) : 1, w = s.turns ? Math.sin(s.cyaw) : 0, dx = x - s.cx, dz = z - s.cz; if ((s.kind === 'cyl' ? hypot(dx, dz) <= s.r : Math.abs(dx * c - dz * w) <= s.hx && Math.abs(dx * w + dz * c) <= s.hz) && s.cy <= y + 2.6 && (!b || s.cy > b.cy)) b = s; } return b; };
  for (const { what, s } of D.parts) { if (s.x > D.gate.x - 3 || /post|rotor/.test(what)) continue; let me = { x: s.cx, y: s.cy, z: s.cz, ground: s };
    if (/rock/.test(what)) { rocks++; const g = spotOf(away, C, 'castle', me).way; if (g.y > s.cy + 15) bad.push(['to the throne', s.cx, s.cz]); continue; }
    n++; let i = 0; for (; i < 700 && me.x <= D.gate.x - 2.5; i++) { const g = spotOf(away, C, 'castle', me).way, dx = g.x - me.x, dz = g.z - me.z, l = hypot(dx, dz) || 1, k = min(.6, l), x = me.x + dx / l * k, z = me.z + dz / l * k, q = under(x, z, max(me.y, g.y)); me = { x, z, y: q ? q.cy : me.y + (g.y - me.y) * k / l, ground: q }; } if (i >= 700) bad.push([what, s.cx, s.cz]); }
  assert.ok(n > 80 && rocks > 20, `${n} ${rocks}`); assert.deepEqual(bad, []);
});
test('on a hop of the lava it keeps leading; on the turtle beside the lake, and for what lies in the lake itself, nothing changes', async () => {
  const C = await open('castle'), s = C.demon.parts.find(q => q.what === 'court').s, me = { x: s.x, y: s.y, z: s.z, ground: s }, a = spotOf(away, C, 'castle', me); assert.ok(a.way && hypot(a.way.x - me.x, a.way.z - me.z) < 20);
  const b = spotOf(away, C, 'castle', { ...me, y: -5, ground: null }); assert.ok(hypot(b.way.x - me.x, b.way.z - me.z) < 20, 'in the air');
  const c = spotOf(away, C, 'castle', { x: -70, y: 0, z: 44, ground: {} }); assert.equal(c.way.x, C.harbour.gate.x); assert.equal(c.way.z, C.harbour.gate.z);
  const v = { id: 'embers', n: 0, steps: [{ id: 'vesper' }] }, q = spotOf(v, C, 'castle', me); assert.ok(q.way && !(q.way.x > me.x + 20), 'on to the throne, not home');
});
test('the way back over the stones can be jumped: every step of it, outside the keep', () => {
  const W = K.demon.way, end = W.findIndex(g => /keep/.test(g.part)); assert.ok(end > 25);
  for (let i = end; i > 0; i--) { const a = [].concat(W[i].s)[0], b = [].concat(W[i - 1].s)[0], x = a.x ?? a.cx, z = a.z ?? a.cz, X = b.x ?? b.cx, Z = b.z ?? b.cz; if (a === b) continue; const aim = b.r ? undefined : [max(X - b.hx + .8, min(X + b.hx - .8, x)), max(Z - b.hz + .8, min(Z + b.hz - .8, z))];
    let ok = false, note = ''; for (const late of [0, 1.7, 4.3]) for (const goal of [{ s: W[i - 1].s, timed: true }, ...(aim ? [{ s: W[i - 1].s, timed: true, aim }] : [])]) { if (ok) break; const r = walk([goal], [x, a.y + .3, z], late, true); ok = r.stop === null; note = r.rows.at(-1)?.note; } assert.ok(ok, `${i} to ${i - 1}, ${W[i].part}: ${note}`); }
});
test('from a high ledge without a path the light goes over the edge where there is ground, not round your own feet', async () => {
  for (const [land, x, z, top] of [['bellwater', 142, -112, 20], ['skerry', 204, -5.5, 8]]) { const C = await open(land), me = { x, y: floorAt(C, x, z, top), z, ground: {} }, v = { id: 'snow', n: 0, steps: [{ id: 'seek' }] }, o = light(C, land, me, v); assert.equal(o.found, true, land); assert.ok(hypot(o.x - x, o.z - z) > 1.5, `${land}: ${o.x} ${o.z}`); assert.ok(floorAt(C, o.x, o.z, o.y + 1.5) > -3, land); }
});
test('out of her cage she asks for her home, and the line says so; the stones come when she is there, or you go there first', () => {
  const T = 1e12, c = (snow, areas = []) => ({ s: { started: true, giants: {}, tales: { snow } }, now: T, told: () => false, areas, level: 45 }), at = (s, a) => { const v = questAt(QUESTS[0], c(s, a)); return v.steps[v.n]; };
  const o = at({ e: 1, el: 400 }); assert.equal(o.id, 'home'); assert.deepEqual(o.text, TAKE); assert.equal(o.now, true); assert.equal(o.sub.length, 2); assert.match(TAKE[0], /^[\x20-\x7e]+$/); assert.match(TAKE[1], /[\u4e00-\u9fff]/); assert.doesNotMatch(TAKE.join(), /Eira|霜澜/);
  assert.deepEqual(at({ e: 1, el: 400, b: 1 }).text, TAKE, 'the snowman is awake already'); assert.equal(at({ e: 1, el: 400 }, ['sk_snow']).id, 'home', 'you know the place from an earlier round');
  assert.equal(at({ e: 2, b: 0 }, ['sk_snow']).id, 'pal', 'she is at home: now her little friend'); assert.notDeepEqual(at({ e: 2, b: 2 }).text, TAKE); assert.equal(at({ key: 1 }).id, 'cage');
  const v = questAt(QUESTS[0], c({ e: 1, el: 400 })); assert.equal(v.steps.filter(s => s.now).length, 1); assert.equal(v.steps.find(s => s.id === 'pal').done, false); assert.equal(v.steps.find(s => s.id === 'pal').sub, null);
  for (const q of QUESTS.slice(1)) assert.ok(questAt(q, c({ e: 1, el: 400 })) !== undefined);
});
test('on a roof or the wall of the Horned Kingdom the light leads down to the street, not round your own feet, and never into the lava', async () => {
  const C = await open('peak'), v = { id: 'embers', n: 0, steps: [{ id: 'gate' }] }; for (const [x, y, z] of [[279.3, 15, 46.3], [285.3, 11.4, 21.4], [308.3, 11.4, 15.7], [299.3, 14.5, 56.8], [288, 11.4, 56.3]]) { const me = { x, y: floorAt(C, x, z, y + 1), z, ground: {} }; assert.ok(Math.abs(me.y - y) < .5, 'the roof is there'); const o = light(C, 'peak', me, v); assert.equal(o.found, true, `${x} ${z}`); assert.ok(hypot(o.x - x, o.z - z) > 1, `${x} ${z}: ${o.x} ${o.z}`); assert.ok(!C.king.hot({ x: o.x, y: 0, z: o.z }), 'the lava'); }
});
