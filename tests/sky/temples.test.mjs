// ECHO ISLES: the six temples: where they stand, who is there, what they say, what is fetched and when, and whether they can be won with every kind.
//   node --test tests/sky/temples.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { makeCourse } from '../../web/sky/places/isles.js';
import { floorAt } from '../../web/sky/sim.js';
import { TEMPLES, TRAINERS, TRAINER, EASE, trainerTeam } from '../../web/sky/echo/rules/temples.js';
import { SPECIES, BY_ID } from '../../web/sky/echo/rules/species.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import { DAY } from '../../web/sky/echo/rules/clock.js';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createTemples, whoIs, whyNot, lit, faced } from '../../web/sky/echo/temples.js';
import { templeList } from '../../web/sky/echo/book_finds.js';
import { read } from '../../web/sky/echo/crowd_pack.js';
import { texts, KEYS } from '../../web/sky/texts.js';

const C = makeCourse(), T0 = Date.parse('2026-08-03T10:00:00Z'), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), asset = n => new URL('../../web/sky/assets/' + n, import.meta.url);
const HOME = TEMPLES.filter(q => q.id !== 'crown').map(q => q.id), json = n => { const b = gunzipSync(readFileSync(asset(n))); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

test('six temples, each in its own zone, on open ground beside the road, and in nobody\'s way', () => {
  assert.deepEqual(C.temples.map(q => q.id), HOME); const road = q => Math.min(...C.trails.flatMap(t => t.pts.slice(1).map((b, i) => { const a = t.pts[i], u = b[0] - a[0], v = b[2] - a[2], k = Math.max(0, Math.min(1, ((q.x - a[0]) * u + (q.z - a[2]) * v) / (u * u + v * v || 1))); return Math.hypot(q.x - a[0] - u * k, q.z - a[2] - v * k); })));
  for (const q of C.temples) {
    assert.equal(C.areaAt(q.x, q.z).key, q.id); if (q.id !== 'moon') assert.ok(road(q) > 3 && road(q) < 16, `${q.id}: ${road(q).toFixed(1)} m from the road`); // the moon has no road at all
    for (const s of C.stones) assert.ok(far(q, { x: s.rx, z: s.rz }) > s.r + 2.6, `${q.id} stands in the round of ${s.id}`); for (const h of C.homes) assert.ok(far(q, h) > h.r + 2.4, `${q.id} stands on ${h.id}`); for (const o of C.temples) assert.ok(o === q || far(q, o) > 30, `${q.id} and ${o.id} stand side by side`); for (const p of C.pads) assert.ok(far(q, p) > 5.5, `${q.id} stands beside the jumping pad at ${p.x}, ${p.z}`); for (const f of [...C.finds, ...C.cats, ...C.treasures, ...C.spots]) assert.ok(far(q, f) > 2.8, `${q.id} stands on ${f.id}`);
    for (const [i, s] of q.stands.entries()) { const y = floorAt(C, s.x, s.z, s.y + 0.3); assert.ok(Math.abs(y - s.y) < 0.06, `${q.id} ${i}: ${y} and not ${s.y}`); assert.ok(Math.abs(s.y - q.y) < 0.4); for (const p of q.stands) if (p !== s) assert.ok(far(p, s) > 2); }
    assert.ok(Math.abs(floorAt(C, q.ring.x, q.ring.z, q.ring.y + 0.5) - q.ring.y) < 0.4, q.id + ' has no field');
  }
});

test('the houses and the people: everybody is in the packs, light enough, and nothing is fetched before you come near', async () => {
  const house = json('temples.pack').nodes[0].extras.pieces; for (const k of HOME) for (const n of [`t_${k}`, `t_${k}_lo`]) { const l = house[n]; assert.ok(l, n); assert.ok(l.length <= 5, `${n}: ${l.length} drawings`); assert.ok(l.some(p => p[0] === 'glow'), n + ' has no lanterns'); assert.ok(l.reduce((a, p) => a + p[2] / 3, 0) < (n.endsWith('_lo') ? 3000 : 9000), n); }
  for (const n of ['temples.pack', 'trainers.pack', 'trainers.webp']) assert.ok(statSync(asset(n)).size < 400000, n);
  const { extras, parts } = read(new Uint8Array(gunzipSync(readFileSync(asset('trainers.pack'))))); assert.ok(Object.keys(parts).length); for (let z = 1; z < 7; z++) for (let r = 1; r < 4; r++) assert.ok(extras.people[`t${z}${r}`], `t${z}${r}`);
  let asked = 0; const me = { x: 1, y: 0, z: 12 }, w = { camera: { matrixWorld: { elements: new Array(16).fill(0) } }, scene: { add() {} }, look: {}, pieces: { add: async () => { asked++; throw new Error('offline'); } } }, store = { state: { temples: {}, roads: ['meadow'] }, now: () => T0 };
  const M = await createTemples({ w, C, me, store, t: texts('nl'), ui: {}, play_: () => null }); const nap = () => new Promise(r => setTimeout(r, 1)); M.update(0.1, { x: 1, y: 3, z: 200 }); await nap(); assert.equal(asked, 0); for (let i = 0; i < 20; i++) M.update(0.1, { x: 1, y: 3, z: 12 }); await nap(); assert.equal(asked, 0, 'not in the first seconds at the start');
  for (let i = 0; i < 20; i++) { M.update(0.1, { x: -20, y: 3, z: 0 }); await nap(); } assert.ok(asked > 1 && asked <= 4, 'without a connection it tries a few times and then leaves you in peace'); assert.equal(M.near, null); M.dispose();
  assert.equal(await createTemples({ w, C: { temples: [] }, me, store }), null);
});

test('the lanterns come up only while the temple is really on the screen', () => {
  const c = new THREE.PerspectiveCamera(50, 390 / 844); const at = deg => { c.position.set(0, 2, 0); c.rotation.set(0, deg / 57.2958, 0); c.updateMatrixWorld(); return faced(c, 0, 2, -8); };
  assert.equal(at(0), true); assert.equal(at(10), true); for (const d of [15, 45, 90, 180, -45]) assert.equal(at(d), false, d + ' degrees'); assert.equal(faced(null, 0, 0, 0), true);
});
test('who plays now, and one true line from who does not', () => {
  const s = { temples: {}, roads: ['meadow'] }, nl = texts('nl'), zh = texts('zh'), is = (area, now = T0) => Object.fromEntries(whoIs(s, now, area).map(q => [q.rank, q])), line = (q, t = nl) => whyNot(t, q.id, q.is);
  assert.equal(is('meadow').easy.is.there, true); assert.equal(line(is('meadow').hard), 'Play with Shepherd Timo first.'); assert.equal(line(is('meadow').hard, zh), '先和牧人小田玩一局吧。'); assert.match(line(is('grove').easy), /Temple of the Open Door/); assert.match(line(is('grove').easy, zh), /开门亭/);
  s.temples['meadow.easy'] = { n: 1, at: T0 }; assert.equal(line(is('meadow').easy), nl('temple.rest')); assert.equal(is('meadow').hard.is.there, true); assert.equal(is('meadow', T0 + DAY).easy.is.there, true); assert.equal(lit(s, 'meadow'), false);
  s.temples['meadow.hard'] = { n: 1, at: T0 }; assert.equal(lit(s, 'meadow'), true); const L = templeList(s, T0); assert.deepEqual(L.map(q => q.id), HOME); assert.deepEqual([L[0].n, L[0].lit, L[1].n, L[1].lit], [2, true, 0, false]); assert.equal(lit({}, 'meadow'), false);
  for (const k of KEYS.filter(k => /^temple/.test(k))) for (const x of [nl(k), zh(k)]) assert.ok(x && !/[!！]/.test(x), k);
  for (const q of TRAINERS) for (const x of [...q.name, ...q.before, ...q.after]) assert.ok(x && !/[!！]/.test(x), `${q.id}: ${x}`);
  for (const q of TRAINERS.filter(q => q.rank === 'hard')) assert.ok(!/gate|bridge is|门开|桥是给/.test(q.after.join()), `${q.id} promises a road that was open all the time`);
});

test('all nineteen kinds can win: the easy one mostly, the master about half the time, and everybody within a few tries', () => {
  let r = 5; const R = () => (r = r * 16807 % 2147483647) / 2147483647, mean = t => t.team.reduce((n, c) => n + c[2], 0) / t.team.length, TEMPER = ['calm', 'playful', 'brave', 'shy', 'proud'], kinds = {}; assert.equal(SPECIES.length, 19);
  const team = (l, level) => l.map((s, i) => ({ id: 'm' + i, species: s.id, stage: level >= BY_ID[s.id].grows.level ? 1 : 0, level, temper: TEMPER[i % 5], hue: 'plain' })), won = (t, mine, seed, lost) => { const F = createField({ seed, mine, theirs: trainerTeam(t, lost), kind: 'trainer', skill: t.skill }); while (!F.done) F.act(F.advice()); return F.result.won; };
  for (const t of TRAINERS.filter(q => q.area !== 'crown')) {
    const n = 80; let first = 0, most = 0; for (let k = 0; k < n; k++) { const l = [...SPECIES].sort(() => R() - 0.5).slice(0, Math.max(3, t.team.length)), mine = team(l, Math.round(mean(t))); let tries = 1; while (!won(t, mine, k * 91 + tries * 7, Math.min(EASE, tries - 1)) && tries < 12) tries++; first += tries === 1; most = Math.max(most, tries); for (const s of l) { const q = kinds[s.id] ||= [0, 0]; q[0] += tries === 1; q[1]++; } }
    assert.ok(most <= EASE, `${t.id}: ${most} tries`); if (t.rank === 'easy') assert.ok(first / n > 0.45, `${t.id} ${first} of ${n}`); if (t.rank === 'hard') assert.ok(first / n > 0.3 && first / n < 0.97, `${t.id} ${first} of ${n}`);
  }
  const p = Object.entries(kinds).map(([k, [a, b]]) => [k, a / b]), all = p.reduce((a, q) => a + q[1], 0) / p.length; assert.equal(p.length, 19); for (const [k, v] of p) assert.ok(v > all * 0.55 && v < all * 1.5, `${k}: ${v.toFixed(2)} beside ${all.toFixed(2)}`); // no kind is a mistake to bring, and none wins by itself
});
