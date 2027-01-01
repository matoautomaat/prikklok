// THE LONG ROAD to Warlord Ashyoke: can you walk and jump it, do the rocks open the gates, and can nobody get stuck. node --test tests/sky/cow_road.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRace, newRunner, floorAt } from '../../web/sky/sim.js'; import { makeCourse } from '../../web/sky/places/peak.js'; import { homeCourse, YARD } from './bull_home.mjs'; import { nextOnRoad } from '../../web/sky/places/peak_road.js'; import { moor } from '../../web/sky/places/wharf.js';
import { MOVED, FORE, BACK, LIFT, LAVA } from '../../web/sky/places/peak_road.js'; import { createRocks, placeOf, behind, HALF, createCall } from '../../web/sky/echo/peak_road_rules.js';
const { hypot, sin, cos, sign, abs, min } = Math, course = () => { const C = makeCourse({ level: 1 }); C.late(); moor(C); return homeCourse(C); }; // in the numbers of home
const world = (C, x, y, z) => { const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }); Object.assign(u, { x, y, z, last: { x, y, z } }); W.t = 10; W.step({ me: { x: 0, z: 0, jump: false } }); return { u, W, step(dx = 0, dz = 0, jump = false) { C.tend(u); W.step({ me: { x: dx, z: dz, jump } }); } }; };

test('everything of the yard moved by the same step, and the start lies where the old yard was', () => {
  const C = course(), g = C.guards.find(q => q.id === 'ashyoke'); assert.deepEqual([YARD.x - FORE.x, YARD.z - FORE.z], MOVED); assert.deepEqual([g.x, g.z], [YARD.x, YARD.z]);
  for (const [x, z] of [[FORE.x, FORE.z], [BACK.x, BACK.z], [LIFT.low.x, LIFT.low.z], [LIFT.high.x, LIFT.high.z], [YARD.x, YARD.z]]) assert.ok(abs(floorAt(C, x, z, 1)) < .1, `no ground at ${x},${z}`);
});
const open = C => { for (const r of C.cow.rocks) r.at = r.to; for (const g of C.cow.gates) g.s.gone = true; }, SHOW = process.argv.includes('--show') || process.env.SHOW;
test('from the old yard to the last bridge: every step and every jump works, and is not a matter of luck', async () => {
  const { walk, C } = await import('./castle_walker.mjs?land=peak'); open(C);
  for (const late of [0, 2.3, 5.9]) { const r = walk(C.cow.way, [FORE.x - 6, .1, FORE.z], late, late > 0); if (SHOW) for (const q of r.rows) console.log(late, q.n, C.cow.way[q.n].part, q.look, q.ok.toFixed(2), q.note || ''); assert.equal(r.stop, null, `begun at ${late}: stuck at ${r.stop} (${C.cow.way[r.stop]?.part}) ${r.rows.at(-1)?.note}`); if (!late) for (const q of r.rows) assert.ok(q.ok >= .6, `step ${q.n}, ${C.cow.way[q.n].part}: ${q.ok}`); }
});
// somebody with real rules pushes rock r on (or back), walking round it first. others: who else is in the picture
const near = (a, b) => hypot(a.x - b.x, a.z - b.z);
function player(C, x, z) { const w = world(C, x, .05, z), stick = { x: 0, z: 0 }; return { ...w, stick, go(tx, tz, R, sec = 9, o = {}) { for (let i = 0; i < sec * 60; i++) { const d = hypot(tx - w.u.x, tz - w.u.z); if (d < .25) { stick.x = stick.z = 0; return true; } const k = Math.min(1, d / .5); stick.x = (tx - w.u.x) / d * k; stick.z = (tz - w.u.z) / d * k; w.step(stick.x, stick.z); R?.update(1 / 60, w.u, { stick, ...o }); } return false; },
  push(r, R, sec, o = {}, back = false) { const s = (back ? -1 : 1) * sign(r.to), dx = r.ax === 'x' ? s : 0, dz = r.ax === 'z' ? s : 0; let n = 0; for (let i = 0; i < sec * 60; i++) { const c = placeOf(r), side = r.ax === 'x' ? c.z - w.u.z : c.x - w.u.x; stick.x = dx || Math.max(-.3, Math.min(.3, side)); stick.z = dz || Math.max(-.3, Math.min(.3, side)); w.step(stick.x, stick.z); R.update(1 / 60, w.u, { stick, ...(typeof o === 'function' ? o() : o) }); n++; if (r.lock || back && r.at === 0) break; } stick.x = stick.z = 0; return n / 60; } }; }
test('alone: A and B lie behind another rock, C goes home, then B, then A, and the gate opens; about half a minute of pushing', () => {
  const C = course(), R = createRocks(C.cow), P = player(C, -183, 32), [c, b, a] = ['c', 'b', 'a'].map(k => R.rocks.find(r => r.id === k)); assert.ok(!C.cow.gates[0].s.gone && !C.cow.gates[1].s.gone);
  assert.ok(P.go(-193, 28.4, R)); P.push(a, R, 3); assert.ok(a.at > .5 && a.at < 4, 'A lies against B: ' + a.at); assert.ok(R.heard.some(h => h.k === 'block')); P.go(-196, 30, R); assert.ok(P.go(-196, 36, R)); P.push(b, R, 6); assert.ok(b.at > 6 && b.at < 8, 'B lies against C: ' + b.at);
  assert.ok(P.go(-189, 32, R)); assert.ok(P.go(-183, 33, R)); let t = P.push(c, R, 9); assert.ok(c.lock); assert.ok(P.go(-187.8, 33.4, R), 'round the rock'); assert.ok(P.go(-188.6, 36, R)); t += P.push(b, R, 12); assert.ok(b.lock); assert.ok(!R.done[0]); P.go(-189, 32, R); P.go(-193, 29.5, R); t += P.push(a, R, 12); assert.ok(a.lock && R.done[0] && C.cow.gates[0].s.gone); assert.ok(t > 9 && t < 25, 'seconds of pushing: ' + t); assert.ok(!R.done[1]);
  assert.ok(P.go(-196.6, 33, R)); assert.ok(P.go(-204, 35, R), 'through the open gate'); for (const g of C.cow.gates) g.s.gone = true;
});
test('nobody gets a rock stuck: from every way the three can lie, C, B and A can still go home', () => {
  const C = course(); for (const ca of [0, .3, 1, 3, 6.6]) for (const ba of [0, 2, 7.6, 9, 14.6]) for (const aa of [0, 1, 3.3, 8]) { const R = createRocks(C.cow), [c, b, a] = ['c', 'b', 'a'].map(k => R.rocks.find(r => r.id === k)), hit = (p, q) => { const u = placeOf(p), v = placeOf(q); return abs(u.x - v.x) < 2 * HALF && abs(u.z - v.z) < 2 * HALF; }; c.at = ca; b.at = ba; a.at = aa; if (hit(a, b) || hit(b, c) || hit(a, c)) continue;
    for (const r of [c, b, a]) { for (let i = 0; i < 900 && !r.lock; i++) { const q = behind(r); R.update(1 / 60, { ...q, y: 0 }, { stick: { x: r.ax === 'x' ? 1 : 0, z: r.ax === 'z' ? 1 : 0 } }); } } assert.ok(R.done[0], `${ca} ${ba} ${aa}`); R.free(); }
});
test('walk away and after a while they stand where they stood; what is open stays open', () => {
  const C = course(), R = createRocks(C.cow), c = R.rocks[0]; c.at = 3; for (let i = 0; i < 60; i++) R.update(1, { x: 0, y: 0, z: 0 }, {}); assert.equal(c.at, 0); R.open(0, true); assert.equal(c.at, c.to); for (let i = 0; i < 60; i++) R.update(1, { x: 0, y: 0, z: 0 }, {}); assert.equal(c.at, c.to); assert.ok(R.done[0]); R.free();
});
test('two: alone a rock stops before the middle and rolls back; with two on two phones the gate opens on both, also over a slow line', () => {
  const C = course(), R = createRocks(C.cow, { WITH: 'friend' }), s = R.rocks[3], P = player(C, -200, -24.6); P.push(s, R, 6, { pet: true }); assert.ok(R.share(s) > .4 && R.share(s) < .5, String(R.share(s))); assert.ok(!R.done[1]); P.go(-197, -24.6, R); for (let i = 0; i < 400; i++) R.update(1 / 60, P.u, {}); assert.equal(s.at, 0); R.free();
  for (const late of [.1, .35, .8]) { // two phones: each has its own course and its own clock, and sees the other one `late` seconds ago
    const X = [course(), course()], Q = X.map(c => createRocks(c.cow)), U = X.map((c, i) => player(c, -200 + i * .7, i ? -35.4 : -24.6)), past = [[], []], own = i => Q[i].rocks[3 + i]; let t = 0, at = [0, 0];
    for (; t < 30 && !(Q[0].done[1] && Q[1].done[1]); t += 1 / 60) for (const i of [0, 1]) { past[i].push({ x: U[i].u.x, y: U[i].u.y, z: U[i].u.z }); const o = past[1 - i].at(-1 - Math.round(late * 60)) || past[1 - i][0], start = i ? 2 : 0; const go = t > start ? -1 : 0; U[i].stick.x = go; U[i].stick.z = 0; U[i].step(go, 0); Q[i].update(1 / 60, U[i].u, { stick: U[i].stick, others: o ? [o] : [] }); if (Q[i].done[1] && !at[i]) at[i] = t; void own; }
    assert.ok(Q[0].done[1] && Q[1].done[1], `line ${late}: ${Q.map(q => q.rocks.slice(3).map(r => q.share(r).toFixed(2)))}`); assert.ok(at[0] < 16 && at[1] < 16, String(at)); Q.forEach(q => q.free());
  }
});
test('two on a bad line: it comes in jerks, stands still for two seconds, shoots past and comes back; one of them lets go half way. The gate opens on both', () => {
  for (const [who, hole] of [[0, 0], [1, 0], [0, 2], [1, 2], [0, 3.2], [1, 3.2]]) {
    const X = [course(), course()], Q = X.map(c => createRocks(c.cow, { WITH: 'friend' })), U = X.map((c, i) => player(c, -200, i ? -35.4 : -24.6)), seen = [0, 1].map(i => ({ id: 'f' + i, x: U[i].u.x, y: 0, z: U[i].u.z, v: 0, at: 0, px: U[i].u.x })); let t = 0;
    for (; t < 45 && !(Q[0].done[1] && Q[1].done[1]); t += 1 / 60) for (const i of [0, 1]) {
      const rest = i === who && t > 4 && t < 6.5, u = U[i].u, f = seen[i], still = hole && t > 3 && t < 3 + hole; if (!still && t - f.at > .3) { f.v = (u.x - f.px) / (t - f.at); f.px = u.x; f.at = t; f.x = u.x; f.z = u.z; } else if (t - f.at < .6) f.x += f.v / 60; // what the other sees: five words a second, and in between it guesses on
      const go = rest || Q[i].done[1] ? 0 : -1; U[i].stick.x = go; U[i].stick.z = 0; U[i].step(go, 0); Q[i].update(1 / 60, u, { stick: U[i].stick, others: [seen[1 - i]] }); }
    assert.ok(Q[0].done[1] && Q[1].done[1], `lets go: ${who}, hole ${hole}: ${Q.map(q => q.rocks.slice(3).map(r => q.share(r).toFixed(2)))}`); assert.ok(t < 24, 'seconds: ' + t); Q.forEach(q => q.free());
  }
});
test('two: somebody drops out half way: nothing breaks, the rocks roll back, and your animal can take the place', () => {
  const C = course(), R = createRocks(C.cow), P = player(C, -200, -24.6), s = R.rocks[3], n = R.rocks[4], o = { x: -200.4, y: 0, z: -35.4 }; P.push(s, R, 2.6, () => { o.x -= 1.8 / 60; return { others: [o] }; }); assert.ok(R.share(n) > .15 && R.share(s) > .3, `${R.share(s)} ${R.share(n)}`);
  P.push(s, R, 8); assert.ok(!R.done[1]); assert.ok(R.share(n) < .05 && R.share(s) < .55); const t = P.push(s, R, 30, { pet: true }); assert.ok(R.done[1], 'with your animal'); assert.ok(t > 4 && t < 14, 'seconds with your animal: ' + t); R.free();
});
test('shut gates: with two jumps and the umbrella nobody comes past them, and nobody flies from the mountain into the yard', () => {
  const C = course(); createRocks(C.cow); const past = [p => p.x < -200.5 && p.z > -18 || p.x < -198 && p.z < -10, p => p.x < -220]; const spots = [[], []]; for (const { what, s } of C.cow.parts) { if (['wall', 'ridge', 'middle', 'gate', 'rock', 'press', 'heap', 'cart', 'road', 'bridge'].includes(what)) continue; const k = s.x < -200.5 ? 1 : 0; if (k && s.x < -220) continue; const e = s.kind === 'cyl' ? [s.r * .9, s.r * .9] : [s.hx * .94, s.hz * .94]; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]]) spots[k].push([s.x + a * e[0], s.y, s.z + b * e[1]]); }
  spots[0].push([-143, .1, 10], [-107, .1, -37], [-112, .1, -36], [YARD.x + 190, .1, -26]); let n = 0; const bad = [];
  spots.forEach((l, k) => { for (const [x, y, z] of l) for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, w = world(C, x, y + .05, z); for (let j = 0; j < 8; j++) w.step(); if (!w.u.ground) break; n++; for (let j = 0; j < 260; j++) { w.step(sin(a), cos(a), j > 2 && j < 22 || j > 30); if (w.u.dead > 0) break; if (w.u.ground && j > 40 && past[k](w.u)) { bad.push([k, x, z, i * 15, +w.u.x.toFixed(1), +w.u.z.toFixed(1)]); break; } } } });
  assert.ok(n > 1500, String(n)); assert.deepEqual(bad.slice(0, 10), [], bad.length + ' ways past'); for (const g of C.cow.gates) g.s.gone = true;
});
test('who falls comes back to where he last stood, in under two seconds, and never to the foot of the mountain', () => {
  const C = course(); createRocks(C.cow).free(); for (const [x, y, z] of [[-154, .9, 13], [-165.6, 1.3, 13.2], [-207, .6, 24.4], [-207, .9, 2.4], [-226, .1, -30], [-141, .1, 9]]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = world(C, x, y, z); let t = 0, fell = 0; for (let j = 0; j < 300 && !w.u.dead; j++) w.step(dx, dz, false); if (!(w.u.dead > 0)) continue; fell = 1; for (; t < 240 && !(w.u.ground && !w.u.dead); t++) w.step(0, 0); assert.ok(fell && t < 120, 'too long: ' + t); assert.ok(hypot(w.u.x - x, w.u.z - z) < 32 && w.u.y > -1, `${x},${z} to ${w.u.x},${w.u.z}`); }
  const w = world(C, -172, 1.05, 13.8); w.u.last = null; Object.assign(w.u, { x: -172, y: -2, z: 20, ground: null }); for (let i = 0; i < 200; i++) w.step(); assert.ok(w.u.x < -150 && w.u.y > 0 && w.u.ground, 'opened above the lava: the nearest firm place'); assert.ok(LAVA < -2);
});
test('a crooked thumb: thirty degrees off you still stay behind the rock and bring it home', () => {
  for (const off of [-.5, .5]) { const C = course(), R = createRocks(C.cow), P = player(C, -183, 34.6), c = R.rocks[0]; let t = 0; for (; t < 9 && !c.lock; t += 1 / 60) { P.stick.x = sin(off); P.stick.z = cos(off); P.step(P.stick.x, P.stick.z); R.update(1 / 60, P.u, { stick: P.stick }); } assert.ok(c.lock, `${off}: ${c.at} ${P.u.x}`); R.free(); }
});
test('the marker goes from stone to stone: every point it shows lies on ground, and the next one is a jump away, never the whole gulf', () => {
  const C = course(); open(C); C.move?.(0); const me = { x: -132, z: 2.6 }; let n = 0, was = null; for (; n < 60; n++) { const q = nextOnRoad(me); if (!q) break; assert.ok(!was || was.x !== q.x || was.z !== q.z, `it stays at ${q.x},${q.z}`); const d = hypot(q.x - me.x, q.z - me.z); assert.ok(d < 13, `${d} m from ${me.x},${me.z}`); assert.ok(floorAt(C, q.x, q.z, 3) > -.5, `no ground at ${q.x},${q.z}`); was = q; me.x = q.x - (/^g/.test(q.at) ? 1.5 : 0); me.z = q.z; }
  assert.ok(n > 18 && n < 30, String(n)); assert.equal(nextOnRoad(me), null);
});
test('a marker that follows nextOnRoad leads over the road, gate after gate, never past a gate that is before you', () => {
  const seen = [], me = { x: -46, z: 21 }; for (let i = 0; i < 400; i++) { const q = nextOnRoad(me); if (!q) break; if (seen.at(-1) !== q.at) seen.push(q.at); const d = hypot(q.x - me.x, q.z - me.z) || 1, k = min(1, 3 / d); me.x += (q.x - me.x) * k - (d < 3 ? .9 : 0); me.z += (q.z - me.z) * k; }
  assert.deepEqual(seen, ['fore', 'road', 'stone', 'g2', 'forge', 'g3']); assert.ok(me.x < -219); assert.equal(nextOnRoad({ x: YARD.x, z: YARD.z }), null); assert.equal(nextOnRoad({ x: 0, z: 0 }, true).at, 'lift');
});

test('a rock or the low wall of the hall never pushes the lens onto your head: only what is high or can crush you stops it', () => {
  const C = course(), rocks = C.cow.parts.filter(q => q.what === 'rock' || q.what === 'middle').map(q => q.s); assert.equal(rocks.length, 6); assert.ok(C.cow.lens.length > 10); assert.ok(rocks.every(s => !C.cow.lens.includes(s)));
});

test('nobody is ever locked in: from the inside each gate opens, from the outside it asks for its rocks', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../../web/sky/echo/peak_road.js', import.meta.url), 'utf8'), within = new Function('return ' + /export const within = (.*?); \/\//.exec(src)[1])(); // the file itself needs a browser
  const G = course().cow.gates, open = (x, z) => [0, 1].map(i => within(i, { x, z }, G));
  assert.deepEqual(open(-68, -14), [false, false]); assert.deepEqual(open(-196.6, 35), [false, false], 'the court of the three rocks'); assert.deepEqual(open(-207, 24), [true, false], 'the forge'); assert.deepEqual(open(-199.2, -24.6), [true, false], 'behind a rock of the hall');
  assert.deepEqual(open(-215, -30), [true, false], 'before the last gate'); assert.deepEqual(open(-222, -30), [true, true], 'where a lost fight puts you'); assert.deepEqual(open(-248, -30), [true, true]);
});

test('leaning on a rock from its side is heard, and it stays where it is', () => {
  const C = course(), R = createRocks(C.cow);
  for (const r of C.cow.rocks) { const c = placeOf(r), side = r.ax === 'x' ? { x: c.x, z: c.z + HALF + .4 } : { x: c.x + HALF + .4, z: c.z }, stick = r.ax === 'x' ? { x: 0, z: -1 } : { x: -1, z: 0 }; R.heard.length = 0;
    for (let i = 0; i < 60; i++) R.update(1 / 60, { ...side, y: 0, ground: true }, { stick }); assert.equal(R.heard.filter(h => h.k === 'side').length, 1, 'once, not sixty times'); assert.equal(R.heard[0].rock, r); assert.ok(abs(r.at) < 1e-9);
    R.heard.length = 0; for (let i = 0; i < 120; i++) R.update(1 / 60, { ...behind(r), y: 0, ground: true }, { stick: r.ax === 'x' ? { x: sign(r.to), z: 0 } : { x: 0, z: sign(r.to) } }); assert.ok(!R.heard.some(h => h.k === 'side'), 'pushing it on is no push from the side'); }
});
test('on the long road the picture never turns by itself for the animal beside you; elsewhere it does', async () => {
  const { beside } = await import('../../web/sky/echo/reach.js'), C = course().raw, turned = h => { const x = 340 - h /* in the world */, cam = { yaw: 0, hands: 0 }, p = { x, y: 0, z: 0, vx: 0, vz: 0, ground: true }; for (let i = 0; i < 90; i++) beside(cam, p, 1 / 60, { x: x + .3, z: 2 }, { C }); return abs(cam.yaw); };
  assert.equal(turned(-207), 0); assert.equal(turned(-100), 0); assert.ok(turned(-60) > .2);
});
test('from the old yard onto the road the marker never points back, also not in the metre between them', () => {
  for (let x = -76; x > -90; x -= .1) { const z = -14 - (x < -83 ? (-83 - x) * .34 : 0), q = nextOnRoad({ x, z }); assert.ok(q.x < x, `${x.toFixed(1)} -> ${q.x} ${q.at}`); }
});
test('the two rocks: asked while your animal is still on its way back, it goes as soon as it can, and the button does not hang', () => {
  let ready = false, went = 0, tries = 0; const c = createCall(() => { tries++; if (ready) went++; return ready; });
  c.ask(); assert.equal(c.waits, true); for (let i = 0; i < 20; i++) c.update(.1, true); assert.equal(went, 0); ready = true; c.update(.1, true); assert.equal(went, 1); assert.equal(c.waits, false); c.update(.1, true); assert.equal(went, 1, 'once');
  ready = false; c.ask(); c.update(.1, false); assert.equal(c.waits, false, 'you walked away'); c.ask(); for (let i = 0; i < 70; i++) c.update(.1, true); assert.equal(c.waits, false, 'and not for ever'); const n = tries; c.update(.1, true); assert.equal(tries, n);
  ready = true; c.ask(); assert.equal(went, 2); assert.equal(c.waits, false);
});
