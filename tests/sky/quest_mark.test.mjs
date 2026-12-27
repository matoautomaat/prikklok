// WOLKENTUIN: you can always see where the quest is (web/sky/echo/quest_mark.js, quest_place.js): every step of every quest has a place, on ground that
// its land really has; in another land the marker is the travel ship; far away it stays on the rim and points there; near it fades. And she shows the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS } from '../../web/sky/echo/rules/quests.js';
import { POINTS, WHERE, roadsOf, shipOf, spotOf } from '../../web/sky/echo/quest_place.js';
import { FULL, NEAR, fade, onScreen } from '../../web/sky/echo/quest_mark.js';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';
import { createWay } from '../../web/sky/echo/guide.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';

const land = {}; for (const k of LANDS) land[k] = k === 'isles' ? isles() : (await openPlace(placeOf(k))).makeCourse({ level: 2 });
const view = (q, n) => ({ id: q.id, n, steps: q.steps });

test('every step of every quest has a place, and its land has ground there', () => {
  for (const q of QUESTS) q.steps.forEach((s, n) => {
    const w = WHERE[q.id]?.[s.id]; assert.ok(w, `${q.id}.${s.id}: no place in echo/quest_place.js`); assert.ok(LANDS.includes(w.land), w.land);
    const o = spotOf(view(q, n), land[w.land], w.land), f = floorAt(land[w.land], o.x, o.z, o.y + 2); assert.equal(o.away, false); assert.ok(f > -100 && Math.abs(f - o.y) < 4 || s.id === 'cage', `${s.id}: ground ${f}, place ${o.y}`);
  });
  for (const id in WHERE) for (const k in WHERE[id]) assert.ok(QUESTS.find(q => q.id === id)?.steps.some(s => s.id === k), `${id}.${k}: a place without a step`);
});
test('in every other land the marker is the travel ship and it knows the name of the land', () => {
  for (const q of QUESTS) q.steps.forEach((s, n) => { for (const k of LANDS) { const o = spotOf(view(q, n), land[k], k), to = WHERE[q.id][s.id].land; assert.equal(o.land, to); assert.equal(o.away, k !== to); if (o.away) { const h = shipOf(land[k]); assert.deepEqual([o.x, o.z], [h.x, h.z]); assert.equal(h.x, land[k].harbour.ship.x); } } });
});
test('the guard stands where his land puts him: a road that moves takes the marker with it', () => {
  const C = { guards: [{ id: 'ashyoke', x: 11, y: 3, z: -7 }] }, o = spotOf(view(QUESTS[0], 0), C, 'peak'); assert.deepEqual([o.x, o.y, o.z], [11, 3, -7]);
});
test('no quest, no step left, no ship: no marker', () => { assert.equal(spotOf(null, land.isles, 'isles'), null); assert.equal(spotOf(view(QUESTS[0], -1), land.isles, 'isles'), null); assert.equal(spotOf(view(QUESTS[0], 0), {}, 'isles'), null); });
test('it fades: whole from 11 m, gone at 7 m', () => { assert.equal(fade(FULL), 1); assert.equal(fade(200), 1); assert.equal(fade(NEAR), 0); assert.equal(fade(2), 0); assert.ok(fade(8) < .3); });
test('on the screen: over the place, else on the rim on the right side, never under the map or a thumb', () => {
  for (const [W, H, box, map] of [[844, 390, [54, 74, 54, 140], [250, 190]], [390, 844, [54, 118, 54, 287], [250, 220]]]) {
    const mid = onScreen(.2, 0, false, W, H, box, map); assert.equal(mid.rim, false); assert.ok(Math.abs(mid.x - .6 * W) < .01); assert.ok(onScreen(4, 0, false, W, H, box, map).x > W * .8); assert.ok(onScreen(-4, 0, false, W, H, box, map).x < W * .2);
    for (let i = 0; i < 400; i++) { const u = Math.sin(i * 1.3) * i / 20, v = Math.cos(i * 2.1) * i / 20, back = i % 3 === 0, s = onScreen(u, v, back, W, H, box, map); assert.ok(s.x >= (s.rim ? box[0] - .01 : 0) && s.x <= W - box[2] + .01 && s.y <= H - box[3] + .01, JSON.stringify(s)); assert.ok(!(s.x < map[0] && s.y < map[1]), JSON.stringify([s, W])); if (back) assert.ok(s.rim); }
  }
});
test('what she says is there for every step where she walks with you, in English and Chinese', () => {
  for (const k of ['pal', 'home', 'song', 'ship', 'any']) { const l = POINTS[k]; assert.equal(l.length, 2); assert.match(l[0], /^[\x20-\x7e]+$/); assert.match(l[1], /[\u4e00-\u9fff]/); assert.ok(l[0].length < 50); } assert.ok(POINTS.ship.every(s => s.includes('{land}')));
});
test('she turns to it, lifts her arm and goes on with you when you walk', () => {
  const C = land.isles, me = { x: C.start.x, y: C.start.y, z: C.start.z, yaw: C.start.yaw, vx: 0, vz: 0, ground: true }, played = [], f = { root: { position: { ...me } }, r: .3, h: 1.6, place(x, y, z, a) { f.x = x; f.z = z; f.yaw = a; return f; }, fade() { return f; }, lookAt(...a) { f.eyes = a; }, P: { play: (...a) => played.push(a) } };
  createNav(C); const F = createFollow({ C, me, w: null, fight: () => f.war }, f, { side: -1 }), go = n => { for (let i = 0; i < n; i++) F.update(1 / 60); }; F.start(); assert.equal(F.point({ x: 0, y: 0, z: 0 }), false, 'you only just came'); go(400);
  const q = { x: me.x - 60, y: me.y, z: me.z + 25 }; assert.equal(F.point(q, 3), true); assert.equal(played[0][0], 'show'); go(110); const a = Math.atan2(q.x - f.x, q.z - f.z) + .5; /* her arm goes half a radian to her right (folk_moves.js: show) */ assert.ok(Math.abs(Math.atan2(Math.sin(a - f.yaw), Math.cos(a - f.yaw))) < .2, `she looks ${f.yaw}, the place is at ${a}`); assert.equal(f.eyes[0], q.x);
  me.vx = 3; go(5); me.vx = 0; go(200); assert.notEqual(f.eyes[0], q.x, 'over'); f.war = true; go(3); assert.equal(F.point(q), false, 'never in a fight'); F.dispose();
});
test('the little light knows the road to every step and to the ship, over ground all the way', () => {
  for (const k of LANDS) { const C = land[k], W = createWay(roadsOf(C, floorAt)), S = C.start; for (const q of QUESTS) q.steps.forEach((s, n) => {
    const o = spotOf(view(q, n), C, k), to = o.way || o, p = { x: S.x, y: S.y, z: S.z }, a = {}; let i = 0, air = 0; for (; i < 400 && Math.hypot(to.x - p.x, to.z - p.z) > 6; i++) { W.next(p, to, a); const d = Math.hypot(a.x - p.x, a.z - p.z) || 1, m = Math.min(1, 3 / d); p.x += (a.x - p.x) * m; p.z += (a.z - p.z) * m; p.y += (a.y - p.y) * m; if (!(floorAt(C, p.x, p.z, p.y + 3) > -90)) air++; }
    assert.ok(i < 400, `${k} ${s.id}: it never comes there`); assert.ok(air < 5, `${k} ${s.id}: ${air} times over nothing`);
  }); }
});
