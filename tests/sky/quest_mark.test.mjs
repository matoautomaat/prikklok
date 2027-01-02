// WOLKENTUIN: you can always see where the quest is (web/sky/echo/quest_mark.js, quest_place.js): every step of every quest has a place, on ground that
// its land really has; in another land the marker is the travel ship; far away it stays on the rim and points there; near it fades. And she shows the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTS, lineOf, questAt } from '../../web/sky/echo/rules/quests.js';
import { POINTS, WHERE, shipOf, spotOf } from '../../web/sky/echo/quest_place.js';
import { FULL, NEAR, aside, besides, createQuestMark, fade, onScreen } from '../../web/sky/echo/quest_mark.js';
import { routeOf } from '../../web/sky/echo/quest_way.js';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse as isles } from '../../web/sky/places/isles.js';
import { clearOf } from '../../web/sky/echo/tales/clear.js';
import { floorAt } from '../../web/sky/sim.js';
import { createRoad, seek } from '../../web/sky/echo/quest_road.js';
import { FORE, LIFT, WEST, backOnRoad, nextOnRoad } from '../../web/sky/places/peak_road.js'; import { out, outAt } from '../../web/sky/places/peak_turn.js'; import { homeCourse } from './bull_home.mjs';
import { createNav } from '../../web/sky/echo/nav.js'; import { createKit } from '../../web/sky/kit.js';
import { FENCE } from '../../web/sky/places/peak_gate.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';

const land = {}; for (const k of LANDS) land[k] = k === 'isles' ? isles() : (await openPlace(placeOf(k))).makeCourse({ level: 2 });
const view = (q, n) => ({ id: q.id, n, steps: q.steps });

test('every step of every quest has a place, and its land has ground there', () => {
  for (const q of QUESTS) q.steps.forEach((s, n) => {
    const w = WHERE[q.id]?.[s.id]; assert.ok(w, `${q.id}.${s.id}: no place in echo/quest_place.js`); assert.ok(LANDS.includes(w.land), w.land);
    const o = spotOf(view(q, n), land[w.land], w.land), p = s.id === 'diepbek' ? land.peak.guards.find(g => g.id === 'diepbek').stand /* he lies in the water: the ground is where you stand before him */ : o, f = floorAt(land[w.land], p.x, p.z, p.y + 2); assert.equal(o.away, false); assert.ok(f > -100 && Math.abs(f - o.y) < 4 || s.id === 'cage', `${s.id}: ground ${f}, place ${o.y}`);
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
    for (let i = 0; i < 400; i++) { const u = Math.sin(i * 1.3) * i / 20, v = Math.cos(i * 2.1) * i / 20, back = i % 3 === 0, s = onScreen(u, v, back, W, H, box, map); assert.ok(s.x >= (s.rim ? box[0] - .01 : 0) && s.x <= W - box[2] + .01 && s.y <= (!back && Math.abs(u) < 1 && v > -1 ? H * .72 : H - box[3]) + .01, JSON.stringify(s)); assert.ok(!(s.x < map[0] && s.y < map[1]), JSON.stringify([s, W])); if (back) { assert.ok(s.rim); assert.ok(Math.abs(s.x - W / 2) > W * .25, 'never beside your own figure'); } }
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
  // the long road of the Peak: the road itself gives the points. Every point has ground under it; you walk to it, and only where it says so you jump, never further than 13 m; from the last one you walk on to the place
  const legs = (C, S, to) => { const gone = C.cow.gates.map(g => g.s.gone); let me = { x: S.x, y: S.y, z: S.z }, n = 0, jumps = 0; for (const g of C.cow.gates) g.s.gone = true;
    for (; n < 80; n++) { const q = nextOnRoad(me); if (!q) break; const y = floorAt(C, q.x, q.z, 3), d = Math.hypot(q.x - me.x, q.z - me.z); assert.ok(y > -.6, `no ground under ${q.at} ${q.x},${q.z}`); if (q.at === 'stone' || q.at === 'forge') { jumps++; assert.ok(d < 13, `${d} m to ${q.at} ${q.x},${q.z}`); } else assert.ok(find(C, me, { x: q.x, y, z: q.z }).there, `no road from ${me.x},${me.z} to ${q.at} ${q.x},${q.z}`); me = { x: q.x - (/^g/.test(q.at) ? 1.5 : 0), y, z: q.z }; }
    assert.ok(n < 80 && jumps > 12 && jumps < 25, `${n} points, ${jumps} jumps`); assert.ok(find(C, me, to).there, `from the last gate to ${to.x},${to.z}`); C.cow.gates.forEach((g, i) => { g.s.gone = gone[i]; }); };
  const stroll = (C, S, to) => { const R = createRoad(C), o = {}, me = { x: S.x, y: S.y, z: S.z }; let i = 0; for (; i < 3000 && Math.hypot(me.x - to.x, me.z - to.z) > 5; i++) { R.next(me, to, o, i); const d = Math.hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; me.y = o.y; while (R.busy) R.work(5); } return i; }; // behind the light, all the way
  for (const k of LANDS) { const C = land[k], S = C.start; for (const w of new Set(QUESTS.flatMap(q => q.steps.map((s, n) => { const o = spotOf(view(q, n), C, k), t = o.way || o; return `${t.x},${t.y},${t.z}`; })))) {
    const [x, y, z] = w.split(',').map(Number); if (C.cow?.beyond({ x, y, z })) { const H = homeCourse(C), [a, b] = out(x, z), f = outAt(FORE); H.cow = C.cow; legs(H, { ...FORE, y: 0 }, { x: a, y, z: b }); assert.ok(stroll(C, S, { x: f.x, y: 0, z: f.z }) < 3000, 'from the ship to where the long road begins'); continue; } const r = find(C, S, { x, y, z }); assert.ok(r.there, `${k} to ${w}: ends at ${r.path.at(-1)} after ${r.cells} cells`); for (let i = 1; i < r.path.length; i++) { const [a, b] = [r.path[i - 1], r.path[i]]; assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) < 3.7 && b[1] - a[1] < 1.4, 'steps a person can take'); }
  } }
  const h = spotOf(view(QUESTS[0], 3), land.isles, 'isles'); for (const [x, y, z] of [[-36, 3, 5], [-20, .3, 8], [-41, 0, 1]]) assert.ok(find(land.isles, { x, y, z }, h).there, `from ${x}, ${z}`);
});
test('the road is looked for in small pieces, and the light goes along it', () => {
  const C = land.peak, R = createRoad(C), o = {}, me = { ...C.start }, to = { ...outAt(FORE), y: 0 } /* from there the long road itself says where to go */; R.next(me, to, o, 0); assert.equal(o.found, false); let n = 0; while (R.busy && n++ < 5000) R.work(0); assert.ok(n > 5, 'more than one piece');
  let i = 0; for (; i < 1800 && Math.hypot(me.x - to.x, me.z - to.z) > 5; i++) { R.next(me, to, o, i); const d = Math.hypot(o.x - me.x, o.z - me.z) || 1; me.x += (o.x - me.x) / d * .5; me.z += (o.z - me.z) / d * .5; me.y = o.y; while (R.busy) R.work(5); } assert.ok(i < 1800, `${me.x} ${me.z}`);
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
test('the marker never lies over the name and the button of who stands before you, nor over a balloon', () => {
  for (const [W, H, act] of [[844, 390, { left: 737, top: 198, right: 831, bottom: 272 }], [390, 844, { left: 282, top: 655, right: 377, bottom: 730 }]]) for (const boxes of [[act], [act, { left: act.left - 170, top: act.top - 70, right: act.right - 40, bottom: act.top - 8 }], [act, { left: W / 2 - 100, top: 18, right: W / 2 + 100, bottom: 60 }], [{ left: 15, top: 10, right: 103, bottom: 98 }, { left: 10, top: 109, right: 190, bottom: 162 }, { left: 40, top: 170, right: 340, bottom: 228 }]]) for (const half of [26, 85]) for (let x = half; x < W; x += 11) for (let y = 60; y < H; y += 9) {
    const o = aside(x, y, half, 50, 0, boxes, 8); for (const b of boxes) assert.ok(o.x + half <= b.left || o.x - half >= b.right || o.y <= b.top || o.y - 50 >= b.bottom, `${W} ${half}: ${x}, ${y} -> ${o.x}, ${o.y}`); assert.ok(o.y - 50 >= 8 && o.x > 0);
  }
  const o = aside(200, 150, 30, 50, 0, []); assert.deepEqual([o.x, o.y], [200, 150]);
});
test('after Vesper three people stand before you: the marker stays away as long as the hall is calm', async () => {
  const { readFileSync } = await import('node:fs'), main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), i = main.indexOf("need_('questmark'"), hide = main.slice(main.indexOf('hide: () => ', i) + 12, main.indexOf(' }); // QUEST MARK', i)).replace(/\/\*.*?\*\//g, '');
  const say = new Function('parts', 'waits', 'state', 'indoors', `return ${hide};`), at = hall => say({ resto: { keep: { hall } } }, () => false, 'play', () => false); assert.equal(at({ calm: true }), true); assert.equal(at({ calm: false }), false); assert.equal(at(null), false); assert.equal(say({}, () => false, 'play', () => false), false);
});
test('right behind you it keeps its side, and a longer quest line does not throw it across the screen', () => {
  for (const [W, H] of [[844, 390], [390, 844]]) { const box = [54, H > W ? 118 : 56, 54, H > W ? H * .42 : H * .57]; let side = 0, flips = 0, last = 0; for (let i = 0; i < 60; i++) { const s = onScreen((i % 2 ? .012 : -.012), .3, true, W, H, box, null, side); side = s.side; if (last && Math.sign(s.x - W / 2) !== last) flips++; last = Math.sign(s.x - W / 2); } assert.equal(flips, 0); }
  const box = [54, 56, 54, 390 * .57]; for (const line of [100, 134, 162, 178]) { const s = onScreen(.9, .5, true, 844, 390, box, [235, line + 30], 0); assert.equal(s.x, 54); assert.ok(s.y >= line + 30); }
});
test('the drop waits until the quest line stands with its metres, and a line without metres does not keep it away', () => {
  const src = readFileSync(new URL('../../web/sky/echo/quest_mark.js', import.meta.url), 'utf8').match(/function settle\(\) \{.*\}/)[0], line = { hidden: true, bottom: 150, text: '', getBoundingClientRect: () => ({ bottom: line.bottom }), lastChild: { lastChild: { get textContent() { return line.text; } } } };
  const go = new Function('root', `let low = 0, same = 9; ${src} return () => { settle(); return same > 3; };`)({ querySelector: () => line }), bare = new Function('root', `let low = 0, same = 9; ${src} return () => { settle(); return same > 3; };`)({ querySelector: () => null });
  assert.equal(bare(), true); assert.equal(go(), false); line.hidden = false; assert.equal(go(), false); line.text = '59 m'; line.bottom = 165; assert.equal(go(), false, 'it just grew'); assert.equal(go(), true); line.bottom = 180; assert.equal(go(), true, 'it never blinks for a longer text');
  line.hidden = true; go(); line.hidden = false; line.text = ''; const l = []; for (let i = 0; i < 7; i++) l.push(go()); assert.equal(l[0], false); assert.equal(l[6], true);
});
test('a place you see straight ahead keeps its drop, also low in the picture; the thumbs keep their corners', () => {
  for (const [W, H] of [[844, 390], [390, 844]]) { const box = [54, H > W ? 118 : 56, 54, H > W ? H * .42 : H * .57], at = (px, py) => onScreen(px / W * 2 - 1, 1 - 2 * py / H, false, W, H, box, null, 0);
    for (const px of [.35, .5, .6]) for (const py of [.4, .45, .5, .6, .7]) { const s = at(W * px, H * py); assert.ok(Math.abs(s.x - W * px) < .01 && Math.abs(s.y - H * py) < .01 && !s.rim, `${W}x${H} ${px} ${py} ${JSON.stringify(s)}`); }
    let was = null; for (let px = 60; px < W - 60; px += 2) { const s = at(px, H * .7); if (W > H && (px < 125 || px > W - 200)) assert.ok(s.y <= H - box[3] + .01, 'over the thumbs'); assert.ok(Math.abs(s.x - px) < .01); if (was) assert.ok(Math.abs(s.y - was) < 6, 'it slides, it does not jump'); was = s.y; } }
});
test('at the right edge the drop and its metres stay off the small buttons there: friends online, chat, dance', () => {
  const src = readFileSync(new URL('../../web/sky/echo/quest_mark.js', import.meta.url), 'utf8').match(/EDGE = '([^']*)'/)[1]; for (const k of ['.sky-tools button', '.rt-mini', '.on-btn', '.ch-btn.is-on', '.da-btn']) assert.ok(src.split(', ').includes(k), k);
  const at = (W, top) => ({ left: W - 54, right: W - 14, top, bottom: top + 40 });
  for (const [W, H] of [[844, 390], [390, 844]]) for (const tops of [[58], [58, 104], [58, 104, 150], [58, 150]]) { const boxes = tops.map(y => at(W, y)), box = [54, H > W ? 118 : 56, 54, H > W ? H * .42 : H * .57]; for (let v = -1.5; v < 1.5; v += .02) { const s = onScreen(1.8, v, false, W, H, box, null, 0), o = aside(s.x, s.y, 30, 25, 25, boxes, 8); assert.ok(s.rim); for (const b of boxes) assert.ok(o.y + 25 <= b.top || o.y - 25 >= b.bottom || o.x + 30 <= b.left, `${W} ${tops}: ${s.y} -> ${o.y}`); assert.ok(o.y - 25 >= 8 && o.y + 25 < (W > H ? 287 : H * .7) /* the jump button */, `${W} ${tops}: ${o.y}`); }
    for (let x = 90; x < W - 20; x += 5) for (let y = 60; y < H * .5; y += 6) { const to = besides(x, y, 85, 50, boxes, W); if (!to) { assert.ok(x + 20 >= W - 56, 'only a drop that touches the buttons itself makes way'); continue; } for (const b of boxes) assert.ok(Math.min(x + 85, to) <= b.left || y <= b.top || y - 50 >= b.bottom, `${W} ${tops}: ${x}, ${y}`); } }
});
test('a cage high above you or a place deep below, behind you to the left, has its drop at the left, wherever it stood before', () => {
  const f = 1.7; for (const [W, H] of [[844, 390], [390, 844]]) { const box = [54, H > W ? 118 : 56, 54, H > W ? H * .42 : H * .57]; for (const y of [-14, -3, 0, 3, 14]) for (const deg of [35, 50, 80, 89, 91, 100, 130, 145]) for (const s of [-1, 1]) for (const was of [-1, 0, 1]) { const a = deg / 57.296, X = Math.sin(a) * 12 * s, Z = Math.cos(a) * 12, back = Z < 0, q = onScreen(X / Z * f * H / W, y / Z * f, back, W, H, box, null, was); if (!q.rim) continue; assert.equal(Math.sign(q.x - W / 2), s, `${W} ${y} ${deg} ${s} ${was}: ${q.x}`); } }
});

test('home from the bull: behind the last gate the marker hangs over the chain lift, not over the lava, and the light gets there', () => {
  const C = land.peak, ship = shipOf(C), bridge = { x: -222, y: 0, z: -30 }, to = backOnRoad(bridge, ship, true); assert.equal(to.at, 'lift'); assert.deepEqual([to.x, to.z], [LIFT.high.x, LIFT.high.z]);
  const j = seek(C, bridge, { x: to.x, y: 0, z: to.z }); let q; while (!(q = j.next()).done); assert.ok(q.value.there, 'a road on foot to the lift');
  assert.equal(backOnRoad(bridge, ship, false), null, 'the lift does not run for you yet'); assert.equal(backOnRoad(LIFT.low, ship, true), null, 'ridden down: straight to the ship'); assert.equal(backOnRoad(bridge, { x: -240, z: -30 }, true), null, 'what lies in his yard: go there'); assert.equal(backOnRoad({ x: -188, z: 35 }, ship, true), null, 'before the last gate: not through a wall'); assert.ok(LIFT.low.x > WEST && LIFT.high.x < WEST);
});
// LIFT: the cells of the search begin at your feet; from some spots they all fell just beside a narrow way, or the crack before you was not jumped, and there was no light home
const way = (C, a, b) => { const j = seek(C, a, b); let q; while (!(q = j.next()).done); return q.value; }, wide = { r: .44, h: 1.6, wet: true };
test('from the chain lift, the yard and the camp before the gate the light gets to the lower town: through the Horned Gate or its small door, through no fence, as wide as you are; and on to the ship', () => {
  const C = land.peak, town = { x: 384, y: 0, z: -23 }, nav = createNav(C); let n = 0; const spots = [[-53.9, 24], [-55.4, 27], [-55.8, 17.6], [-56.9, 13.4], [-55.8, -4.6], [-59.4, -6], [-65, -20], [-68.8, -15.8]]; for (let a = -2; a <= 2; a++) for (let b = 0; b <= 4; b += 2) spots.push([LIFT.low.x + a * .45, LIFT.low.z + b * .45]); // as at home: peak_turn.js
  for (const [hx, hz] of spots) { const [x, z] = out(hx, hz), y = nav.floor(x, z, 2); if (!nav.free(x, y + .8, z, .44, wide)) continue; n++;
    const q = way(C, { x, y, z }, town), l = q.path, at = `from ${hx.toFixed(2)}, ${hz.toFixed(2)} at home`; assert.ok(q.there, `no way ${at}`); assert.ok(Math.hypot(l[0][0] - x, l[0][2] - z) < .01, 'it begins where you stand');
    if (hz < 0) assert.ok(l.some(p => [C.horn.gate, C.horn.wicket].some(g => Math.hypot(p[0] - g.x, p[2] - g.z) < 3)), `not through the gate or its door ${at}`);
    for (let i = 1; i < l.length; i++) for (let k = 0; k < 8; k++) { const X = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, Z = l[i - 1][2] + (l[i][2] - l[i - 1][2]) * k / 8, [HX, HZ] = out(X, Z); assert.ok(!nav.stands(X, Z, Math.max(l[i - 1][1], l[i][1])), `through something at ${X.toFixed(1)}, ${Z.toFixed(1)} ${at}`);
      for (const [fx, fz, yaw, w] of FENCE) { const dx = HX - fx, dz = HZ - fz, u = dx * Math.cos(yaw) - dz * Math.sin(yaw), v = dx * Math.sin(yaw) + dz * Math.cos(yaw); assert.ok(Math.abs(u) > 1.5 * w || Math.abs(v) > .3, `through the palisade at ${X.toFixed(1)}, ${Z.toFixed(1)} ${at}`); } } }
  assert.ok(n > 15, `${n} spots`); const ship = spotOf(view(QUESTS.find(q => WHERE[q.id][q.steps[0].id].land !== 'peak'), 0), C, 'peak').way; // the red gate on the quay
  for (const [hx, hz] of [[LIFT.low.x, LIFT.low.z], [-55.8, 17.6], [-65, -20]]) { const [x, z] = out(hx, hz), me = { x, y: 0, z }, R = createRoad(C), o = {}; let i = 0; for (; i < 3000 && Math.hypot(me.x - ship.x, me.z - ship.z) > 6; i++) { while (R.busy) R.work(50); R.next(me, ship, o, i); const d = Math.hypot(o.x - me.x, o.z - me.z); if (!o.found || d < .05) continue; const q = Math.min(.5, d); me.x += (o.x - me.x) / d * q; me.z += (o.z - me.z) / d * q; const y = nav.floor(me.x, me.z, me.y + 1.3); if (y > me.y - 4) me.y = y; } assert.ok(i < 3000, `from ${hx}, ${hz} no further than ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`); }
});
const ground = make => { const K = createKit({ seed: 1, level: 2 }), { C } = K; make(K); K.checkpoint?.(-6, 0, 0); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 60, zones: [] }); C.big = true; return C; };
test('a narrow way in a great land is found from wherever you stand, and the road through it is as wide as you are', () => {
  const C = ground(K => { K.box(0, 0, 0, 12, 7, { h: 2 }); for (const s of [-1, 1]) K.box(0, 9, s * 4.4, 2, 3.65, { h: 9 }); }), nav = createNav(C); // a wall 4 m thick with a slit of 1.5 m
  for (let z = -3; z <= 3; z += .1) { const q = way(C, { x: -7, y: 0, z }, { x: 8, y: 0, z: 0 }); assert.ok(q.there, `no way from ${z.toFixed(1)}`); for (const [x, y, w] of q.path) assert.ok(nav.free(x, y + .8, w, .44, wide), `too narrow at ${x}, ${w}`); }
});
test('ground far below a crack does not stop the light: where it hops over, it still does when there is land deep below', () => {
  const two = K => { for (const s of [-1, 1]) K.box(s * 6, 0, 0, 5.7, 7, { h: 2 }); }, A = ground(two), B = ground(K => { two(K); K.box(0, -26.8, 0, 14, 12, { h: 2 }); }), nav = createNav(B), to = { x: 8, y: 0, z: 0 }; assert.ok(nav.free(0, .8, 0, .44, wide) && nav.F < -20, 'there is ground down there'); let n = 0;
  for (let x = -9; x < -3; x += .25) { const a = way(A, { x, y: 0, z: 0 }, to), b = way(B, { x, y: 0, z: 0 }, to); assert.equal(b.there, a.there, `from ${x}`); n += b.there; assert.ok(b.path.every(p => p[1] > -1)); } assert.ok(n > 8, `${n} ways`);
});
test('over the river of lava in the Horned Kingdom the light keeps to the middle of the bridge, there and back', () => {
  const C = land.peak, nav = createNav(C), west = { x: 322, y: 6, z: -8 }; west.y = nav.floor(west.x, west.z, 9); let n = 0;
  for (let i = 0; i < 24; i++) { const x = 352 + i * .31, z = -24 + i * 1.27, a = { x, y: nav.floor(x, z, 3), z }; if (!nav.free(x, a.y + .8, z, .44, wide)) continue;
    for (const [p, q] of [[a, west], [west, a]]) { const w = way(C, p, q); assert.ok(w.there); n++; for (const [X, Y, Z] of w.path) if (Math.abs(X - 334) < 3) for (const d of [-.8, .8]) assert.ok(nav.floor(X, Z + d, Y + .5) > Y - 1, `at the edge: ${X.toFixed(1)}, ${Z.toFixed(1)} from ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
  assert.ok(n > 30, `${n} ways`);
});
test('the marker itself: the way home from the bull stays set, nothing after it writes over it; and Elowen is where you put her down', () => {
  const run = (C, here, quest, parts) => { // only what it asks before it draws: hidden, so no picture is needed
    let tick; const el = () => ({ style: {}, append() {}, remove() {}, querySelector: el, get firstChild() { return el(); } }), doc = { defaultView: {}, createElement: el, head: el() };
    const m = createQuestMark({ C, here, parts, quest: () => quest, hide: () => true, me: { x: 0, y: 0, z: 0 }, w: { camera: { position: { clone: () => ({}) } } }, ui: { layer: el, each: f => { tick = f; return () => {}; } }, root: { ownerDocument: doc, querySelector: () => null }, t: { lang: 'en', of: l => l[0] } }); tick(.3); return m.spot; };
  const other = QUESTS.find(q => WHERE[q.id][q.steps[0].id].land !== 'peak'), lift = { x: LIFT.high.x, z: LIFT.high.z, at: 'lift' };
  const s = run(land.peak, 'peak', view(other, 0), { resto: { road: { back: () => lift, next: { x: 1, z: 1 }, door: () => null } } }); assert.equal(s.stage, lift); assert.deepEqual([s.way.x, s.way.z], [lift.x, lift.z]);
  const near = QUESTS.find(q => WHERE[q.id][q.steps[0].id].land === 'peak'), h = run(land.peak, 'peak', view(near, 0), { resto: { road: { back: () => lift, next: null, door: () => null } } }); assert.equal(h.away, false); assert.equal(h.stage, lift, 'also for a place in this land');
  const rose = QUESTS.find(q => q.id === 'rose'), n = rose.steps.findIndex(q => WHERE.rose[q.id].land === 'haunt'), r = run(land.haunt, 'haunt', view(rose, n), { rose: { conductor: { spot: () => ({ x: 3, y: 4, z: 5 }) } } }); assert.deepEqual([r.x, r.y, r.z], [3, 4, 5]);
});

test('where no road over the ground goes, the light follows the route of the land itself, step by step to the foe; also when you start half way', () => {
  let n = 0; for (const q of QUESTS) q.steps.forEach((s, i) => { const w = WHERE[q.id][s.id]; if (!w?.road) return; n++; const C = land[w.land], g = C.guards.find(o => o.id === w.guard), end = spotOf(view(q, i), C, w.land); assert.ok(g && end.x === g.x, s.id);
    const L = routeOf(C, w.road, end); assert.ok(L.length > 9, s.id); for (let k = 1; k < L.length; k++) assert.ok(Math.hypot(...L[k].map((v, j) => v - L[k - 1][j])) < 3.1, `${s.id}: a hole in the route`);
    for (const from of [C.start, ...[.3, .7].map(k => { const [x, y, z] = L[Math.floor(L.length * k)]; return { x: x + 1, y, z: z - 1 }; })]) { const me = { x: from.x, y: from.y, z: from.z }; let k = 0, o; for (; k < 900 && (o = spotOf(view(q, i), C, w.land, me)).way; k++) { const t = o.way, d = Math.hypot(t.x - me.x, t.y - me.y, t.z - me.z) || 1; for (const a of ['x', 'y', 'z']) me[a] += (t[a] - me[a]) * Math.min(1, 1 / d); }
      assert.ok(k < 900, `${s.id}: goes round and round`); assert.ok(Math.hypot(me.x - g.x, me.z - g.z) < 24 && Math.abs(me.y - g.y) < 11, `${s.id}: ends at ${[me.x, me.y, me.z].map(Math.round)}`); }
  }); assert.equal(n, 10);
});
test('the gate in the cliff is the way to the seven small beds as soon as its bar is lifted; until then the line names the road round', () => {
  const C = land.bellwater, q = QUESTS.find(o => o.id === 'hidden'), v = view(q, q.steps.findIndex(s => s.id === 'apple')), at = me => spotOf(v, C, 'bellwater', me), gate = C.discover.find(d => d.id === 'bw_gate_orchard'), was = gate.door.gone;
  try {
    gate.door.gone = false; const shut = at(C.start); assert.equal(shut.way, undefined); assert.equal(shut.long, true); assert.equal(shut.by[0], 'by Terrace Village');
    gate.door.gone = true; const open = at(C.start); assert.equal(open.by[0], 'Orchard gate'); assert.ok(open.way && !open.long); assert.equal(at({ x: -150, y: 15, z: -160 }).way, undefined, 'from the village the road goes on'); assert.equal(at({ x: -60, y: 8, z: -100 }).by, undefined, 'up there it has done its work');
    const walk = (a, b) => { const it = seek(C, a, b); let r, d = 0; while (!(r = it.next()).done); r.value.path.forEach((p, i, l) => { if (i) d += Math.hypot(p[0] - l[i - 1][0], p[2] - l[i - 1][2]); }); assert.ok(r.value.there); return d; };
    let me = { ...C.start }, far = 0, n = 0; for (let o; n < 40 && (o = at(me)).way; n++) { far += walk(me, o.way); me = { ...o.way }; } far += walk(me, at(me)); assert.ok(far < 300, `through the gate it is ${Math.round(far)} m`); // round it is 670
  } finally { gate.door.gone = was; }
});
test('a princess who moves on takes the marker with her, wherever the land put its spire', () => {
  const C = land.bellwater, T = C.spire.princess, q = QUESTS.find(o => o.id === 'hidden'), i = q.steps.findIndex(s => s.id === 'carpet'), at = stage => spotOf({ id: 'hidden', n: i, steps: q.steps.map((s, k) => ({ id: s.id, ...(k === i ? { stage } : {}) })) }, C, 'bellwater');
  assert.ok(at(1).x === at(0).x && at(0).y < 9); const top = at(2); assert.deepEqual([top.x, top.y, top.z], [T.x, T.y, T.z]); assert.ok(top.way && top.way.y < 6, 'the road up begins at the foot');
  const c = { s: { started: 1, tales: { carpet: 2 }, giants: {}, guards: {} }, now: 0, told: () => false, areas: [], level: 30, land: 'bellwater', area: 'bw_wharf' }, [quest, v] = lineOf(QUESTS.map(o => [o, questAt(o, c)]).filter(o => o[1]), c); assert.equal(quest.id, 'hidden'); assert.equal(v.steps[v.n].stage, 2);
});
