// LIFE: what a pack does before you come (echo/herd_life.js), on the real ground of every land: is there room for the habit of its kind, do two phones see the same,
// does nobody leave its field, and does the watch call first when it notices you. No picture; how it looks: tests/sky/tools/packs-life.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createHerds } from '../../web/sky/echo/herd.js';
import { createLife, HABIT, habitOf, awakeOf } from '../../web/sky/echo/herd_life.js';
import { createWild, bodyOf } from '../../web/sky/echo/wild.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createOff } from '../../web/sky/echo/bands_show.js';
import { poseCourse } from '../../web/sky/kit.js';
import { moor } from '../../web/sky/places/wharf.js';

const T0 = 1.8e12, KEYS = ['isles', 'haunt', 'peak', 'bellwater', 'skerry'], LONG = { hop: .62, call: 1.5, happy: 1.35, eat: 2.2, look: 1.7, play: 2.5, wake: 1.5 };
const land = async k => { const C = (await import(`../../web/sky/places/${k}.js`)).makeCourse({}); if (k !== 'isles') moor(C); C.late?.(); poseCourse(C, 0); return C; };
const clear = { phase: 'morning', weather: 'clear' };

test('where: most packs have room for their habit, inside their field, the same on every phone', async t => {
  const n = {}; let water = 0;
  for (const k of KEYS) { const C = await land(k), H = new Map(C.homes.map(h => [h.id, h])), two = [0, 1].map(() => { const nav = createNav(C), herds = createHerds({ nav, off: createOff(C, nav), sky: () => clear }); return { nav, herds, life: createLife({ nav, clock: () => 0, sound() {} }) }; });
    for (let i = 0; i < 30; i++) { const now = T0 + i * 211000; for (const w of wildsAt(now, C.homes)) { if (!w.chief || !HABIT[w.species]) continue; const h = H.get(w.home), o = { wild: w, home: h, b: null }, r = bodyOf(w.species, w.stage).r, at = two.map(p => { const G = p.herds.plan(w, h, now); p.herds.spot(o, now); return HABIT[w.species] === G.act ? p.life.stage(G, r, h) : undefined; });
      if (at[0] === undefined) continue; assert.deepEqual(at[0], at[1]); const q = n[G0(w)] ||= [0, 0]; q[0]++; if (at[0]) { q[1]++; if (at[0].water) water++; assert.ok(Math.hypot(at[0].x - h.x, at[0].z - h.z) <= (at[0].water ? 10 : h.r * 1.7 + 6), w.home); } } } }
  t.diagnostic(`${JSON.stringify(n)}, of the rows ${water} to real water`); for (const k in n) assert.ok(n[k][1] > n[k][0] * .6, `${k}: ${n[k]}`);
});
const G0 = w => HABIT[w.species];

// one pack in the real field, without a picture
async function field(kind, want, me, { phase = 'morning', key = kind === 'sleet' ? 'skerry' : 'isles', least = 3, fps = 30, off = 0 } = {}) {
  if (['zijdra', 'theepo', 'geodor', 'mosso', 'bambas'].includes(kind)) least = 2; // never more of these in the isles
  const C = await land(key), sky = { phase, weather: 'clear' }; let found = null; const probe = createNav(C), herds = createHerds({ nav: probe, off: createOff(C, probe), sky: () => sky });
  for (let i = 0; i < 4000 && !found; i++) { const now = T0 + i * 4000; for (const w of wildsAt(now, C.homes)) if (w.species === kind && w.chief && w.herd >= least && w.until - now > 60000) { const h = C.homes.find(o => o.id === w.home), G = herds.plan(w, h, now); herds.spot({ wild: w, home: h, b: null }, now); if (G.act === want && (want !== 'row' || G.turn % 4 === 1 /* the way out */) && (now + G.seed % 16000) % 16000 < 4200 /* at its beginning */ && (want === 'sleep' || createLife({ nav: probe, clock: () => now, sound() {} }).stage(G, bodyOf(kind, w.stage).r, h))) { found = { now, w, h, G }; break; } } }
  assert.ok(found, `no ${kind} that does ${want}`); let T = 0; const said = [], beasts = { ready: () => true, load: async () => {}, free() {}, make: () => ({ r: .32, h: .55, until: 0, did: [], get busy() { return T < this.until; }, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do(n, o) { this.did.push([T, n]); this.until = T + (LONG[n] || 0); o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }) };
  const folk = [], you = { x: found.h.x + me, y: found.h.y, z: found.h.z, vx: 0, vz: 0 }, wild = createWild({ C, beasts, me: you, W: { ev: [], t: 0 }, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav: createNav(C), sky: () => sky, say: (kind, o) => said.push([T, kind, o]), same: { with: true, folk, now: () => found.now + T * 1000 + off } });
  const all = wildsAt(found.now, C.homes).filter(w => w.home === found.w.home); wild.set(all); const run = s => { const to = T + s; while (T < to) { T += 1 / fps; wild.update(1 / fps, T); } }, pack = () => [...wild.list.values()].filter(o => o.B);
  return { ...found, run, pack, you, folk, said, at: () => T };
}
for (const kind in HABIT) test(`${kind}: they do it (${HABIT[kind]})`, async t => {
  const F = await field(kind, HABIT[kind], 25); F.run(3); const l = F.pack(); assert.equal(l.length, F.w.herd); const way = new Map(l.map(o => [o, 0])), was = new Map(l.map(o => [o, { x: o.b.x, z: o.b.z }])); let far = 0;
  for (let i = 0; i < 24; i++) { F.run(.5); for (const o of l) { const p = was.get(o); way.set(o, way.get(o) + Math.hypot(o.b.x - p.x, o.b.z - p.z)); was.set(o, { x: o.b.x, z: o.b.z }); far = Math.max(far, Math.hypot(o.b.x - F.h.x, o.b.z - F.h.z)); } }
  const did = o => new Set(o.B.did.map(q => q[1])), by = l.sort((a, b) => a.wild.slot - b.wild.slot); t.diagnostic(by.map(o => `${o.wild.slot}: ${way.get(o).toFixed(1)} m, ${[...did(o)].join(' ')}`).join(' | ') + `; farthest ${far.toFixed(1)} m of a field of ${F.h.r}`);
  assert.ok(far < 14, 'they stay where a fight may begin'); if (HABIT[kind] === 'tussle') assert.ok((l.length > 2 ? [1, 2] : [0, 1]).every(i => way.get(by[i]) > 2)); if (HABIT[kind] === 'wheel') { assert.ok(by.every(o => way.get(o) > 6)); assert.ok(by.every(o => o.b.lift < 1)); const c = F.G.lead; assert.ok(c); } if (HABIT[kind] === 'guard') { assert.ok(did(by[0]).has('look') && !did(by[0]).has('eat')); assert.ok(by.slice(1).every(o => did(o).has('eat'))); } if (HABIT[kind] === 'row') assert.ok(by.every(o => way.get(o) > 1.5));
});
test('asleep: one stays awake', async () => { const F = await field('trommo', 'sleep', 25, { phase: 'night' }); F.run(9); const l = F.pack(), up = l.filter(o => o.pose !== 'sleep').map(o => o.wild.slot); assert.deepEqual(up, [awakeOf(F.G)]); });
test('the sign: the watch calls once, then the rest look', async () => {
  const F = await field('trommo', 'guard', 25); F.run(6); const l = F.pack(), first = l.find(o => o.wild.chief), call = () => F.said.filter(q => q[1] === 'call').length; assert.equal(call(), 0);
  F.you.y = first.b.y; for (let i = 0; i < 40 && !call(); i++) { F.you.x = first.b.x + Math.cos(i * .4) * 10; F.you.z = first.b.z + Math.sin(i * .4) * 10; F.run(.25); }
  assert.equal(call(), 1); const T = F.at(); assert.ok(l.filter(o => !o.wild.chief).every(o => !(o.et > 0)), 'the rest not yet'); F.run(1.9); assert.ok(l.filter(o => o.et > 0).length >= l.length - 1, 'then all of them'); F.run(8); assert.equal(call(), 1, 'only once'); assert.ok(F.at() > T);
});
test('the sign: a new turn of the pack does not end it', async () => {
  const F = await field('trommo', 'guard', 25), n = (F.now + F.G.seed % 16000) % 16000; F.run((16000 - n) / 1000 + (n > 9000 ? 16 : 0) - 1.6); const first = F.pack().find(o => o.wild.chief); F.you.x = first.b.x; F.you.y = first.b.y; F.you.z = first.b.z + 9; F.run(3); // the turn changes in these seconds
  assert.equal(F.said.filter(q => q[1] === 'call').length, 1); assert.ok(Math.abs(Math.atan2(Math.sin(first.b.yaw), Math.cos(first.b.yaw))) < .5, `it looks at you, not away: ${first.b.yaw}`);
});
test('a habit is for good weather and daylight', () => { for (let i = 0; i < 200; i++) { assert.equal(habitOf('vonkel', 77, i, { phase: 'night', weather: 'clear' }), null); assert.equal(habitOf('kwaki', 77, i, { phase: 'morning', weather: 'rain' }), null); } assert.equal(habitOf('inkra', 77, 1, clear), null); });

test('two players: the same pack does the same on two phones, at other picture speeds and a clock a little off', async t => {
  for (const kind of ['vonkel', 'trommo', 'kwaki', 'vliero']) { const a = await field(kind, HABIT[kind], 25), b = await field(kind, HABIT[kind], 24, { fps: 21, off: 150 }), l = []; for (let i = 0; i < 90; i++) { a.run(.5); b.run(.5); if (i < 12) continue; for (const o of a.pack()) { const q = b.pack().find(q => q.wild.id === o.wild.id); if (q) l.push(Math.hypot(o.b.x - q.b.x, o.b.z - q.b.z)); } }
    l.sort((x, y) => x - y); t.diagnostic(`${kind}: middle ${l[l.length >> 1].toFixed(2)} m apart, nine of ten within ${l[Math.floor(l.length * .9)].toFixed(2)} m`); assert.ok(l.length > 150); assert.ok(l[l.length >> 1] < .7, `${kind} ${l[l.length >> 1]}`); }
});
test('two players: when one comes near, both see the watch call and look at that one', async () => {
  const a = await field('trommo', 'guard', 25), b = await field('trommo', 'guard', 24, { fps: 21, off: 150 }); a.run(6); b.run(6); const c = a.pack().find(o => o.wild.chief).b, come = { x: c.x, y: c.y, z: c.z + 9 }, calls = F => F.said.filter(q => q[1] === 'call').length;
  Object.assign(a.you, come); b.folk.push({ ...come, vx: 0, vz: 0, pace: 0, still: 9 }); a.run(3); b.run(3); assert.equal(calls(a), 1); assert.equal(calls(b), 1); const yaw = F => F.pack().find(o => o.wild.chief).b.yaw; assert.ok(Math.abs(yaw(a)) < .5 && Math.abs(yaw(b)) < .5, `${yaw(a)} ${yaw(b)}`);
});
