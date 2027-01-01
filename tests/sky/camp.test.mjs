// The training camps (echo/camp/): flat free ground near the ship in every land, figures that never fall, one that slides, one that strikes back
// without ever beating you, and every spell you own once.   node --test tests/sky/camp.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, floorAt, newRunner } from '../../web/sky/sim.js';
import { beginPractice, createCount, placeOf as now } from '../../web/sky/combat/practice.js';
import { createYards, SOON } from '../../web/sky/echo/camp/yards.js';
import { CAMPS, CLEAR, FIGURES, MASTER, RADIUS, THINGS, campOf, place, spotsOf } from '../../web/sky/echo/camp/plan.js';
import { setsOf, statsWith } from '../../web/sky/echo/camp/sets.js';
import { ROOM } from '../../web/sky/kit.js';
import { SAND } from '../../web/sky/echo/habitat/ground.js';
import { LINES } from '../../web/sky/echo/camp/words.js';
import { LANDS as HOMES } from '../../web/sky/echo/rules/lands.js';
import { HOMES as ISLES } from '../../web/sky/echo/rules/homes.js';
import { heroOf } from '../../web/sky/echo/rules/hero.js';
import { SPELLS, isUltimate, ownsSpell } from '../../web/sky/echo/rules/spells.js';

const courses = {}; const course = async k => courses[k] ||= k === 'isles' ? makeCourse({ level: 2 }) : (await openPlace(placeOf(k))).makeCourse({ level: 2 });
const figures = C => (x, z) => floorAt(C, x, z, 30);

test('every camp lies on flat ground with nothing standing in it, close to where the ship lets you out', async () => {
  for (const land of Object.keys(CAMPS)) {
    const C = await course(land), c = campOf(land), y = floorAt(C, ...c.at, 30), ship = C.arrive || C.harbour?.arrive || C.start;
    assert.ok(y > -50, land); assert.ok(LANDS.includes(land), land);
    for (let a = 0; a < 24; a++) for (const r of [1.5, 3, 4.5, 6]) { const x = c.at[0] + Math.sin(a / 24 * 6.283) * r, z = c.at[1] + Math.cos(a / 24 * 6.283) * r, h = floorAt(C, x, z, 30); assert.ok(Math.abs(h - y) < .3, `${land}: ${x.toFixed(1)}, ${z.toFixed(1)} is ${(h - y).toFixed(2)} higher`); }
    if (ship) assert.ok(Math.hypot(ship.x - c.at[0], ship.z - c.at[1]) < 48, land + ' is far from the ship');
  }
});
test('a camp and what you can discover (the parks with the stone tables are as wide as a camp) do not lie in each other', async () => { for (const land of Object.keys(CAMPS)) { const C = await course(land); for (const o of C.discover || []) { if (o.kind === 'flock') continue; /* birds fly up */ const d = Math.hypot(o.x - CAMPS[land].at[0], o.z - CAMPS[land].at[1]), r = RADIUS + (ROOM[o.kind] ?? 3); assert.ok(d > r, `${land}: ${o.id} is ${d.toFixed(1)} m away, not ${r.toFixed(1)}`); } } });
test('the balloon of the drill master and of the captain is never over a page of the book', async () => {
  const { balloonCss } = await import('../../web/sky/echo/captain.js'), s = {}; balloonCss({ getElementById: () => null, createElement: () => s, head: { append() {} }, documentElement: { append() {} } });
  assert.match(s.textContent, /\[data-view=book\] \.sky-cap\{visibility:hidden\}/); assert.match(s.textContent, /\.sky-cap\.on\{opacity:1\}/);
});
test('she speaks while you train: the quiet screen of a fight is no film', async () => {
  const { coverOf } = await import('../../web/sky/echo/camp.js');
  assert.doesNotMatch(coverOf(true), /is-quiet/); assert.match(coverOf(true), /\.sky\.rt-film/); assert.match(coverOf(false), /\.sky\.is-quiet/);
  for (const f of [true, false]) for (const k of ['.qu-card', '.sky-book.is-on', '.on-pop:not([hidden])']) assert.ok(coverOf(f).includes(k), k);
});
test('the grass stays away from every camp', () => { assert.deepEqual(SAND, Object.fromEntries(Object.entries(CAMPS).map(([k, c]) => [k, c.at])), 'echo/habitat/ground.js has the same spots'); });
test('no wild animal lives in a camp', () => {
  let n = 0; for (const land of Object.keys(CAMPS)) { const homes = land === 'isles' ? ISLES : HOMES[land].HOMES; assert.ok(Array.isArray(homes) || homes, land); for (const h of Object.values(homes)) { n++; const d = Math.hypot(h.x - CAMPS[land].at[0], h.z - CAMPS[land].at[1]); assert.ok(d > CLEAR - 4, `${land}: ${h.id} is ${d.toFixed(1)} m away`); } }
  assert.ok(n > 100, 'really looked at: ' + n);
});
test('the things of a camp do not stand in each other, and the ring of the one that strikes stays off the others', () => {
  const all = [...FIGURES.flatMap(f => f.move ? [[f.x - f.move[0], f.z, .5], [f.x, f.z, .5], [f.x + f.move[0], f.z, .5]] : [[f.x, f.z, .5]]), [MASTER.x, MASTER.z, .4]];
  for (const [x, z, r] of all) { assert.ok(Math.hypot(x, z) + r < RADIUS); for (const [a, b, q] of THINGS) assert.ok(Math.hypot(x - a, z - b) > r + q, `${x}, ${z} in ${a}, ${b}`); }
  const d = FIGURES.find(f => f.drill); for (const f of FIGURES) if (f !== d && !f.move) assert.ok(Math.hypot(f.x - d.x, f.z - d.z) > 3.9 + 1);
});

const C = makeCourse({ level: 1 }), camp = campOf('isles'), spots = spotsOf(camp, figures(C));
function stand(x, z, level = 40, set = null) {
  const p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 }), [X, Z] = place(camp, x, z), h = { ...heroOf({}), level };
  Object.assign(p, { x: X, y: floorAt(C, X, Z, 30), z: Z, yaw: camp.yaw + Math.PI }); return { p, h, d: beginPractice({ C, W, player: p, spots, quick: SOON, clock: 3, stats: set ? statsWith(h, set) : statsWith(h, h.skills) }) };
}
test('the one in the red ring warns, strikes, can be dodged, and never beats you', () => {
  const { d, p } = stand(3.1, 2.4), F = d.F, e = F.enemies.find(q => q.drill); let warns = 0, hurts = 0, low = 1;
  for (let i = 0; i < 60 * 60; i++) { d.step({ x: 0, z: 0 }); assert.equal(e.dummy, true, 'for who looks on it is a straw figure'); for (const v of F.events) { if (v.type === 'warn') warns++; if (v.type === 'hurt') { hurts++; assert.ok(v.amount <= Math.ceil(F.hero.max * .06) + 1, 'a scratch: ' + v.amount); } } low = Math.min(low, F.hero.hp / F.hero.max); }
  assert.ok(warns > 10 && hurts > 8, `${warns} ${hurts}`); assert.equal(F.result, null); assert.ok(low >= .29); assert.ok(Math.hypot(e.x - spots[3].x, e.z - spots[3].z) < .01, 'it stays on its post');
  const two = stand(3.1, 2.4), G = two.d.F, q = G.enemies.find(v => v.drill); let perfect = 0, hit = 0;
  for (let i = 0; i < 20 * 60; i++) { const c = q.cue; two.d.step({ x: 0, z: 0, dodge: !!c && c.t > .5 && c.duration - c.t < .15 && c.duration - c.t > .12 }); Object.assign(two.p, (([x, z]) => ({ x, z }))(place(camp, 3.1, 2.4))); for (const v of G.events) { if (v.type === 'perfect') perfect++; if (v.type === 'hurt') hit++; } }
  assert.ok(perfect >= 5, 'dodged in time: ' + perfect); assert.ok(hit <= 1, 'and then it does not hurt: ' + hit);
});
test('it leaves you alone while you train at another figure', () => {
  const { d } = stand(-2.5, 2.4), F = d.F; for (let i = 0; i < 30 * 60; i++) { d.step({ x: 0, z: 0, attack: i % 24 === 0 }); for (const v of F.events) assert.ok(v.type !== 'warn' && v.type !== 'hurt', v.type); } assert.equal(F.result, null); assert.ok(d.count().ten >= d.count().second);
});
test('walk up to the drill master and the practice is over, so you can ask for other spells; from further off you may go on shooting', () => {
  const C2 = C, p = newRunner('me'), W = createRace({ course: C2, runners: [p], countdown: 0 }), [x, z] = place(camp, 1.1, 3.4); Object.assign(p, { x, y: floorAt(C, x, z, 30), z, yaw: camp.yaw }); const d = beginPractice({ C: C2, W, player: p, spots, leave: 3.7, stats: statsWith(heroOf({}), heroOf({}).skills) });
  let n = 0; while (!d.F.result && n++ < 400) d.step({ x: 0, z: 0 }); assert.equal(d.F.result, 'escape'); assert.ok(n > 120 && n < 200, 'after ' + n);
});
test('the one on the rail goes to and fro, in the fight as well', () => {
  const r = spots.find(q => q.move), { d } = stand(-.3, -.9), e = d.F.enemies.find(q => q.id === r.id); let a = 1e9, b = -1e9;
  for (let i = 0; i < 360; i++) { d.step({ x: 0, z: 0 }); const q = now(r, 3 + d.F.t); assert.ok(Math.hypot(e.x - q.x, e.z - q.z) < 1e-6); const s = Math.hypot(e.x - r.x, e.z - r.z); a = Math.min(a, s); b = Math.max(b, s); } assert.ok(a < .1 && b > 1.85);
});
test('no blow is worth anything: no reward, and nobody falls, whatever you cast', () => {
  const h = { ...heroOf({}), level: 60 };
  for (const set of setsOf(h)) { const { d } = stand(3.1, 2.2, 60, set), F = d.F; for (let i = 0; i < 420 && !F.result; i++) d.step({ x: 0, z: 0, ...(i % 70 === 20 ? { skill: set[Math.floor(i / 70) % set.length], held: 0 } : {}) }); assert.equal(F.result, null, set.join()); assert.ok(F.enemies.every(e => e.hp === e.max)); }
});
test('every spell you own comes by once, with your own three first and never two great ones together', () => {
  for (const level of [1, 5, 12, 40, 60]) { const h = { ...heroOf({}), level }, l = setsOf(h), mine = Object.keys(SPELLS).map(Number).filter(id => ownsSpell(h, id)); const held = new Set(l.flat()); for (const id of mine) if (id !== 29 && id !== 21 && id !== 51) assert.ok(held.has(id), `level ${level}: ${id}`);
    for (const s of l) { assert.equal(s.length, 3); assert.equal(new Set(s).size, 3); assert.ok(s.filter(isUltimate).length <= 1); assert.deepEqual([...statsWith(h, s).skills].sort(), [...s].sort(), 'it plays as it is handed out'); } }
  const h = { ...heroOf({}), level: 40 }, was = JSON.stringify(h); setsOf(h).forEach(s => statsWith(h, s)); assert.equal(JSON.stringify(h), was, 'your save stays as it is');
});
test('ten seconds of blows', () => {
  const c = createCount(); for (let i = 0; i <= 20; i++) c.add(i, 10); assert.equal(c.read(20).ten, 110); c.add(26, 7); assert.equal(c.read(26).ten, 57); c.add(40, 5); assert.equal(c.read(40).ten, 5);
});
test('the picture of the yards: begin, hit and walk round without a fault, the tent keeps you out, a counted fight is left alone', () => {
  const scene = new T.Scene(), floor = (x, z, y) => floorAt(C, x, z, y + .15), Y = createYards({ land: 'isles', C, w: { scene }, floor, settings: {} }); assert.equal(Y.list.length, 2); const p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 }), [x, z] = place(camp, -2.5, 2);
  Object.assign(p, { x, y: floorAt(C, x, z, 30), z, yaw: camp.yaw + Math.PI }); for (let i = 0; i < 60; i++) Y.frame(1 / 60, [], p); assert.equal(Y.near(p, 2.75)?.id, 'camp-1'); const d = Y.begin({ W, player: p, stats: statsWith(heroOf({}), heroOf({}).skills) }); for (const e of d.F.enemies) assert.ok(Y.body(e.id).root);
  for (let i = 0; i < 120; i++) { d.step({ x: 0, z: 0, attack: i % 30 === 0 }); Y.frame(1 / 60, d.F.events, p); Y.push(p, true); } assert.ok(d.count().hit > 0);
  const [tx, tz] = place(camp, -4.1, -3.7), q = { x: tx, y: p.y, z: tz }, r = { ...q }; Y.push(q, false); assert.deepEqual(q, r); Y.push(q, true); assert.ok(Math.hypot(q.x - tx, q.z - tz) > 1); Y.dispose(); assert.equal(createYards({ land: 'nowhere', C, w: { scene }, floor, settings: {} }), null);
});
test('all lines stand there in both languages', () => { for (const l of Object.values(LINES).flat()) { assert.equal(l.length, 2); assert.match(l[1], /[\u4e00-\u9fff]/); } });
test('the marked ground and the figures that come with the land lie where the real ones will stand, and then make room', async () => {
  const { layCamp } = await import('../../web/sky/echo/camp/first.js'), w = { scene: new T.Scene(), tier: 'low', look: { toon: () => new T.MeshBasicMaterial() } };
  for (const land of Object.keys(CAMPS)) {
    const C = await course(land), L = layCamp({ land, w, C }), m = new T.Matrix4(), v = new T.Vector3(), box = new T.Box3().setFromObject(L.root.children[0]), c = campOf(land);
    spotsOf(c, figures(C)).forEach((q, i) => { L.stand.getMatrixAt(i, m); v.setFromMatrixPosition(m); assert.ok(Math.hypot(v.x - q.x, v.y - q.y, v.z - q.z) < 1e-4, land + ' ' + q.id); });
    assert.ok(Math.abs((box.min.x + box.max.x) / 2 - c.at[0]) < .1 && Math.abs((box.min.z + box.max.z) / 2 - c.at[1]) < .1 && box.max.y - floorAt(C, ...c.at, 30) < .9, land); L.away(); assert.equal(L.root.children.length, 1); L.dispose();
  }
  assert.equal(w.scene.children.length, 0); assert.equal(layCamp({ land: 'nowhere', w, C: null }), null);
});
test('the camp of the mountain keeps its full distance from every home: at (11, 58) one lay 13.6 m away', () => { for (const h of Object.values(HOMES.peak.HOMES)) { const d = Math.hypot(h.x - CAMPS.peak.at[0], h.z - CAMPS.peak.at[1]); assert.ok(d >= CLEAR, `${h.id} lives ${d.toFixed(1)} m away, not ${CLEAR}`); } });
test('the camp of the mountain: no tent or dummy among the birds, and nothing of it before the gate of the ship', async () => {
  const C = await course('peak'), b = C.discover.find(q => q.id === 'pk_birds'), c = campOf('peak'), rope = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (.34 + 1.32 * i / 10); return [Math.sin(a) * RADIUS, Math.cos(a) * RADIUS, .1]; }); // the posts of build.js
  for (const [x, z, r] of [...THINGS, ...FIGURES.map(f => [f.x, f.z, .5])]) { const [X, Z] = place(c, x, z), d = Math.hypot(X - b.x, Z - b.z) - r; assert.ok(d > 2, `${X.toFixed(1)}, ${Z.toFixed(1)} is ${d.toFixed(1)} m from their middle`); }
  for (const [x, z, r] of [...THINGS, ...rope, [-4.35, 4.25, .2], [4.35, 4.25, .2]]) { const [X, Z] = place(c, x, z); assert.ok(X - r > 2.6, `${X.toFixed(1)}, ${Z.toFixed(1)} stands on the way to the ship`); }
});
