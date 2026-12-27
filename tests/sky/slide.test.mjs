// Every slide in the game: you sit down by yourself, go faster, stay down until you have glided out, and never come up it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRunner, createRace, P, floorAt } from '../../web/sky/sim.js';
import { createSlide, RIDE } from '../../web/sky/echo/slide.js';
import { place } from '../../web/sky/echo/snow/castle_plan.js';
import { H } from '../../web/sky/echo/snow/places.js';
import { solids as bridge } from '../../web/sky/echo/snow/bridge_plan.js';

const load = async n => (await import(`../../web/sky/places/${n}.js`)).makeCourse({ level: 2 }), palace = await load('skerry'), bell = await load('bellwater'), peak = await load('peak'); bell.late(); /* the road round the rock */ [...place(H), ...bridge()].map(s => palace.more(s)); /* the floe under the slide comes with them, as in run.js */
const ramps = C => C.solids.filter(s => s.surf === 'slide' && s.kind === 'ramp' && !s.gone), top = s => (s.y1 > s.y0 ? 1 : -1), named = (C, n) => ramps(C).filter(s => s.name === n).sort((a, b) => Math.max(b.y0, b.y1) - Math.max(a.y0, a.y1));
const pal = palace.near(H.x + 11.5, H.z - 6).find(s => s.surf === 'slide'); // it is put there later
const SLIDES = [['the palace', palace, pal, .5], ['the bell tower', bell, named(bell, 'chute')[0], 6.4], ['the hole in the rock', bell, named(bell, 'tunnel')[0], 16.3], ['the first water slide', peak, ramps(peak)[0], null], ['the second water slide', peak, ramps(peak)[1], null]];

function ride(C, s, hand = () => ({}), { n = 1500, at = .8, o = {}, end = true } = {}) {
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), S = createSlide(C), I = { x: 0, z: 0, jump: false, slide: false, use: false }, k = top(s) * at, y = (s.y0 + s.y1) / 2 + (s.y1 - s.y0) / 2 * k; W.online = true;
  Object.assign(p, { x: s.cx + s.ux * s.lhz * k, z: s.cz + s.uz * s.lhz * k, y: y + .02 }); const L = [], d = [-s.ux * top(s), -s.uz * top(s)]; let out = 0;
  for (let i = 0; i < n; i++) { Object.assign(I, { x: 0, z: 0, jump: false, slide: false, runScale: 1 }, hand(d, i, p, S)); S.before(p, I, o); W.step({ me: I }); S.after(p); L.push({ x: p.x, y: p.y, z: p.z, v: Math.hypot(p.vx, p.vz), low: p.slide > 0, on: S.on, g: p.ground?.surf === 'slide', air: !p.ground, dead: p.dead }); if (end && L.length > 60 && !S.on && !S.out && p.ground) { if (out++ > 30) break; } }
  return { L, p, S, d, y0: y, down: L.findIndex((q, i) => i > 30 && !q.on && !q.air) };
}

for (const [name, C, s, bottom] of SLIDES) {
  test(`${name}: you sit down, go faster, glide out and stand`, () => {
    const r = ride(C, s), on = r.L.filter((q, i) => q.g && r.L[i - 1]?.g), most = Math.max(...r.L.map(q => q.v)); assert.ok(on.length > 20, 'on it');
    assert.ok(on.every(q => q.low), 'never on your feet'); assert.ok(most > 9.5 && most <= RIDE.most + .3, 'speed ' + most.toFixed(1)); assert.ok(r.L.every(q => !(q.dead > 0)), 'alive');
    let jerk = 0; for (let i = 5; i < r.L.length; i++) if (r.L[i].g && r.L[i - 1].g) jerk = Math.max(jerk, Math.abs(r.L[i].v - r.L[i - 1].v)); assert.ok(jerk < (C === peak ? .8 : .6) /* there you brush past a rock */, 'no blow in the speed: ' + jerk.toFixed(2));
    assert.ok(r.down > 0, 'off it at the end'); const a = r.L[r.down], b = r.L.slice(r.down).find(q => !q.low) || r.L.at(-1), far = Math.hypot(b.x - a.x, b.z - a.z); if (name === 'the hole in the rock') assert.ok(r.p.ground.name === 'spire' && Math.abs(r.p.y - 16.1) < .1, 'on the road below it, and not over its edge'); else assert.ok(far > 1.5 && far < 9, `glides out ${far.toFixed(1)} m`); assert.equal(r.p.slide > 0, false, 'and stands'); if (bottom !== null) assert.ok(r.p.y < bottom, 'all the way down: ' + r.p.y.toFixed(1));
  });
  test(`${name}: running down is sliding too, and nobody runs up`, () => {
    const r = ride(C, s, d => ({ x: d[0], z: d[1] })); assert.ok(r.L.filter((q, i) => q.g && r.L[i - 1]?.g).every(q => q.low));
    const up = ride(C, s, d => ({ x: -d[0], z: -d[1] }), { at: -.5, n: 240 }), high = Math.max(...up.L.map(q => q.y)); assert.ok(high < up.y0 + .5, `came up ${(high - up.y0).toFixed(1)} m`);
    const run = ride(C, s, (d, i, p) => { if (i === 0) { p.vx = -d[0] * P.RUN; p.vz = -d[1] * P.RUN; } return { x: -d[0], z: -d[1] }; }, { at: -.8, n: 200 }); assert.ok(Math.max(...run.L.map(q => q.y)) < run.y0 + 2.6, 'with a run you come a little up, and slide back');
  });
}
test('the stick bends you a little aside, and jump gets you off', () => {
  const [, C, s] = SLIDES[1], n = [-s.uz, s.ux], side = q => (q.x - s.cx) * n[0] + (q.z - s.cz) * n[1], a = ride(C, s, () => ({ x: n[0], z: n[1] }), { n: 50 }), b = ride(C, s, () => ({}), { n: 50 }); assert.ok(Math.abs(side(a.L.at(-1)) - side(b.L.at(-1))) > .5);
  const j = ride(C, s, (d, i) => ({ jump: i > 40 && i < 60 }), { n: 56 }); assert.ok(j.L.at(-1).air && j.p.vy > 0 && !j.S.on, 'off it');
});
test('on an animal you slide down on its feet, a fight and a scene leave you alone', () => {
  const [, C, s] = SLIDES[0], r = ride(C, s, () => ({}), { o: { ride: true } }); assert.ok(r.L.every(q => !q.low)); assert.ok(r.L.some(q => q.v > 9)); assert.ok(r.p.y < 1);
  const f = ride(C, s, () => ({}), { o: { off: true }, n: 90 }); assert.ok(f.L.every(q => !q.on));
});
test('stairs stay stairs, and no race course has a slide of this kind', async () => {
  const { makeCourse } = await import('../../web/sky/places.js'); for (let seed = 1; seed < 9; seed++) for (const level of [1, 2, 3]) assert.ok(!makeCourse({ seed, level }).solids.some(s => s.surf === 'slide'));
  const p = newRunner('me'), I = { x: 1, z: 0 }, S = createSlide(palace); p.ground = { kind: 'ramp', surf: 'normal' }; S.before(p, I); assert.deepEqual(I, { x: 1, z: 0 }); assert.ok(!(p.slide > 0));
});
test('where the palace slide lets you out a wide floe carries you', () => {
  for (const x of [28, 31, 34, 37, 40, 43]) for (const z of [0, 4.1]) { const y = floorAt(palace, H.x + x, H.z + z, 3); assert.ok(y > -.3 && y < .2, `${x},${z}: ${y}`); }
});
test('two steps in one picture are the same as one each: your hands stay yours', () => {
  const p = newRunner('me'), S = createSlide(palace), I = { x: .3, z: -.2, slide: true }; p.ground = pal; p.vx = 5; S.before(p, I); assert.notEqual(I.x, .3); S.after(p); assert.deepEqual([I.x, I.z, I.slide], [.3, -.2, true]);
});
test('the page asks it before every step, and the service does not know it', () => { const f = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'); assert.match(f, /slide\?\.before\(p, I, .*\n\s*W\.step\(hands\)/); assert.ok(!/slide\.js/.test(readFileSync(new URL('../../web/sky/sim.js', import.meta.url), 'utf8'))); });
