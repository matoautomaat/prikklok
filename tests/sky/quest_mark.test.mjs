// WOLKENTUIN: you can always see where the quest is (web/sky/echo/quest_mark.js, quest_place.js): every step of every quest has a place, on ground that
// its land really has; in another land the marker is the travel ship; far away it stays on the rim and points there; near it fades. And she shows the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS, lineOf } from '../../web/sky/echo/rules/quests.js';
import { routeOf } from '../../web/sky/echo/quest_way.js';
import { POINTS, WHERE, shipOf, spotOf } from '../../web/sky/echo/quest_place.js';
import { FULL, NEAR, fade, onScreen } from '../../web/sky/echo/quest_mark.js';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';
import { clearOf } from '../../web/sky/echo/tales/clear.js';
import { floorAt } from '../../web/sky/sim.js';
import { createRoad, seek } from '../../web/sky/echo/quest_road.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';

const land = {}; for (const k of LANDS) land[k] = k === 'isles' ? isles() : (await openPlace(placeOf(k))).makeCourse({ level: 2 });
const view = (q, n) => ({ id: q.id, n, steps: q.steps });

test('every step of every quest has a place, and its land has ground there', () => {
  for (const q of QUESTS) q.steps.forEach((s, n) => {
    const w = WHERE[q.id]?.[s.id]; if (w === null) return void assert.equal(s.id, 'choose', `${s.id}: only the choice in the book has no place in a land`); assert.ok(w, `${q.id}.${s.id}: no place in echo/quest_place.js`); assert.ok(LANDS.includes(w.land), w.land);
    const o = spotOf(view(q, n), land[w.land], w.land), p = s.id === 'diepbek' ? land.peak.guards.find(g => g.id === 'diepbek').stand /* he lies in the water: the ground is where you stand before him */ : o, f = floorAt(land[w.land], p.x, p.z, p.y + 2); assert.equal(o.away, false); assert.ok(f > -100 && Math.abs(f - o.y) < 4 || s.id === 'cage', `${s.id}: ground ${f}, place ${o.y}`);
  });
  for (const id in WHERE) for (const k in WHERE[id]) assert.ok(QUESTS.find(q => q.id === id)?.steps.some(s => s.id === k), `${id}.${k}: a place without a step`);
});
test('in every other land the marker is the travel ship and it knows the name of the land', () => {
  for (const q of QUESTS) q.steps.forEach((s, n) => { if (WHERE[q.id][s.id] === null) return void assert.equal(spotOf(view(q, n), land.isles, 'isles'), null); for (const k of LANDS) { const o = spotOf(view(q, n), land[k], k), to = WHERE[q.id][s.id].land; assert.equal(o.land, to); assert.equal(o.away, k !== to); if (o.away) { const h = shipOf(land[k]); assert.deepEqual([o.x, o.z], [h.x, h.z]); assert.equal(h.x, land[k].harbour.ship.x); } } });
});
test('the guard stands where his land puts him: a road that moves takes the marker with it', () => {
  const C = { guards: [{ id: 'ashyoke', x: 11, y: 3, z: -7 }] }, o = spotOf(view(QUESTS[0], 0), C, 'peak'); assert.deepEqual([o.x, o.y, o.z], [11, 3, -7]);
});
test('no quest, no step left, no ship: no marker', () => { assert.equal(spotOf(null, land.isles, 'isles'), null); assert.equal(spotOf(view(QUESTS[0], -1), land.isles, 'isles'), null); assert.equal(spotOf(view(QUESTS[0], 0), {}, 'isles'), null); });
test('it fades: whole from 11 m, gone at 7 m', () => { assert.equal(fade(FULL), 1); assert.equal(fade(200), 1); assert.equal(fade(NEAR), 0); assert.equal(fade(2), 0); assert.ok(fade(8) < .3); });
test('on the screen: over the place, else on the rim on the right side, never under the map or a thumb', () => {
  for (const [W, H, box, map] of [[844, 390, [54, 74, 54, 140], [250, 190]], [390, 844, [54, 118, 54, 287], [250, 220]]]) {
    const mid = onScreen(.2, 0, false, W, H, box, map); assert.equal(mid.rim, false); assert.ok(Math.abs(mid.x - .6 * W) < .01); assert.ok(onScreen(4, 0, false, W, H, box, map).x > W * .8); assert.ok(onScreen(-4, 0, false, W, H, box, map).x < W * .2);
    for (let i = 0; i < 400; i++) { const u = Math.sin(i * 1.3) * i / 20, v = Math.cos(i * 2.1) * i / 20, back = i % 3 === 0, s = onScreen(u, v, back, W, H, box, map); assert.ok(s.x >= (s.rim ? box[0] - .01 : 0) && s.x <= W - box[2] + .01 && s.y <= H - box[3] + .01, JSON.stringify(s)); assert.ok(!(s.x < map[0] && s.y < map[1]), JSON.stringify([s, W])); if (back) { assert.ok(s.rim); assert.ok(Math.abs(s.x - W / 2) > W * .25, 'never beside your own figure'); } }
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
test('the little light knows a road over the ground to every step and to the ship, and so also from where you got stuck', () => {
  const find = (C, a, b) => { const j = seek(C, a, b); let r; while (!(r = j.next()).done); return r.value; };
  for (const k of LANDS) { const C = land[k], S = C.start; for (const w of new Set(QUESTS.flatMap(q => q.steps.map((s, n) => n).filter(n => WHERE[q.id][q.steps[n].id]).map(n => { const o = spotOf(view(q, n), C, k), t = o.way || o; return `${t.x},${t.y},${t.z}`; })))) {
    const [x, y, z] = w.split(',').map(Number), r = find(C, S, { x, y, z }); assert.ok(r.there || C.cow && r.path.at(-1)[0] < -130 /* the long road of the Peak: on foot to the lava, then you jump and open gates (places/peak_road.js has its own tests) */, `${k} to ${w}: ends at ${r.path.at(-1)} after ${r.cells} cells`); for (let i = 1; i < r.path.length; i++) { const [a, b] = [r.path[i - 1], r.path[i]]; assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 3.7 && b[1] - a[1] < 1.4, 'steps a person can take'); }
  } }
  const h = spotOf(view(QUESTS[0], 3), land.isles, 'isles'); for (const [x, y, z] of [[-36, 3, 5], [-20, .3, 8], [-41, 0, 1]]) assert.ok(find(land.isles, { x, y, z }, h).there, `from ${x}, ${z}`);
});
test('the road is looked for in small pieces, and the light goes along it', () => {
  const C = land.peak, R = createRoad(C), o = {}, me = { ...C.start }, to = WHERE.snow.seek; R.next(me, to, o, 0); assert.equal(o.found, false); let n = 0; while (R.busy && n++ < 5000) R.work(0); assert.ok(n > 5, 'more than one piece');
  let i = 0; for (; i < 900 && Math.hypot(me.x - to.x, me.z - to.z) > 5; i++) { R.next(me, to, o, i); const d = Math.hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; me.y = o.y; while (R.busy) R.work(5); } assert.ok(i < 900, `${me.x} ${me.z}`);
});
test('the light does not cut a corner over the hole in the wood: from you to the light there is ground', () => {
  const C = land.isles, R = createRoad(C), o = {}, to = spotOf(view(QUESTS[0], 3), C, 'isles'), me = { x: -39, y: .3, z: 6 }; R.next(me, to, o, 0); while (R.busy) R.work(5); let holes = 0, n = 0;
  for (; n < 400 && Math.hypot(me.x - to.x, me.z - to.z) > 4; n++) { R.next(me, to, o, 0); const d = Math.hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .4; me.z += (o.z - me.z) / d * .4; const y = floorAt(C, me.x, me.z, me.y + 1.4); if (y > me.y - 3) me.y = y; else holes++; }
  assert.ok(n < 400, 'arrives'); assert.ok(holes < 3, `${holes} steps over nothing`);
});
test('a speech balloon never lies over the small map or the quest line, lying and upright', () => {
  for (const [W, H, line] of [[844, 390, { right: 195, bottom: 162 }], [390, 844, { right: 246, bottom: 166 }]]) for (let x = 0; x <= W; x += 13) for (let sy = 60; sy < H; sy += 17) {
    const half = 145, tall = 58, cx = Math.min(W - half - 8, Math.max(half + 8, x)), y = Math.min(H - 150, Math.max(tall + 56, sy - 12)), o = clearOf(cx, y, half, tall, line, W, sy);
    assert.ok(o.x - half >= line.right || o.y - tall >= line.bottom, `${W}: ${x}, ${sy}`); assert.ok(o.x + half <= W && o.x - half >= 0 && Math.abs(o.tail) < half); if (cx - half >= line.right) assert.deepEqual([o.x, o.y], [cx, y]);
  }
  assert.deepEqual(clearOf(100, 90, 90, 50, null, 390, 100), { x: 100, y: 90, tail: 0 });
});

test('where no road over the ground goes, the light follows the route of the land itself, step by step to the foe; also when you start half way', () => {
  let n = 0; for (const q of QUESTS) q.steps.forEach((s, i) => { const w = WHERE[q.id][s.id]; if (!w?.road) return; n++; const C = land[w.land], g = C.guards.find(o => o.id === w.guard), end = spotOf(view(q, i), C, w.land); assert.ok(g && end.x === g.x, s.id);
    const L = routeOf(C, w.road, end); assert.ok(L.length > 9, s.id); for (let k = 1; k < L.length; k++) assert.ok(Math.hypot(...L[k].map((v, j) => v - L[k - 1][j])) < 3.1, `${s.id}: a hole in the route`);
    for (const from of [C.start, ...[.3, .7].map(k => { const [x, y, z] = L[Math.floor(L.length * k)]; return { x: x + 1, y, z: z - 1 }; })]) { const me = { x: from.x, y: from.y, z: from.z }; let k = 0, o; for (; k < 900 && (o = spotOf(view(q, i), C, w.land, me)).way; k++) { const t = o.way, d = Math.hypot(t.x - me.x, t.y - me.y, t.z - me.z) || 1; for (const a of ['x', 'y', 'z']) me[a] += (t[a] - me[a]) * Math.min(1, 1 / d); }
      assert.ok(k < 900, `${s.id}: goes round and round`); assert.ok(Math.hypot(me.x - g.x, me.z - g.z) < 24 && Math.abs(me.y - g.y) < 11, `${s.id}: ends at ${[me.x, me.y, me.z].map(Math.round)}`); }
  }); assert.equal(n, 10);
});
test('a princess who moves on takes the marker with her', () => {
  const q = QUESTS.find(o => o.id === 'hidden'), i = q.steps.findIndex(s => s.id === 'carpet'), at = stage => spotOf({ id: 'hidden', n: i, steps: q.steps.map((s, k) => ({ id: s.id, ...(k === i ? { stage } : {}) })) }, land.bellwater, 'bellwater');
  assert.ok(at(0).z < 45 && at(1).x === at(0).x); const top = at(2); assert.ok(top.z > 85 && Math.abs(floorAt(land.bellwater, top.x, top.z, top.y + 2) - top.y) < 4); assert.ok(top.way && top.way.y < 6, 'the road up begins at the foot');
  const c = { s: { started: 1, tales: { carpet: 2 }, giants: {}, guards: {} }, now: 0, told: () => false, areas: [], level: 30, land: 'bellwater', area: 'bw_wharf' }; const [quest, v] = lineOf(c); assert.equal(quest.id, 'hidden'); assert.equal(v.steps[v.n].stage, 2);
});
