// The things to discover: what stands in your way is what you see, you can get in, up and through, and the service keeps a find once and for ever.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { createKit } from '../../web/sky/kit.js'; import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js'; import { clear } from '../../web/sky/camera.js';
import { DEN, HUES, KINDS, ROOM, TREE, WRECK, lay, stair } from '../../web/sky/places/discover.js'; import { KEEPS, answerOf, giftOf } from '../../web/sky/echo/rules/treasures.js';
import { STORY, WORDS } from '../../web/sky/echo/discover/words.js'; import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js'; import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js'; import { makeCourse as skerry } from '../../web/sky/places/skerry.js'; import { makeCourse as bellwater } from '../../web/sky/places/bellwater.js';
import { HABITATS } from '../../web/sky/echo/rules/habitat.js'; import { CORNERS } from '../../web/sky/echo/habitat/ground.js';
const { sin, cos, hypot, PI } = Math;

function land(kind, o = {}) { const K = createKit({ seed: 1, level: 2 }), { C } = K, g = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 60]], h: 5 }); C.ground = (x, z) => g.top(x, z); const q = lay(K, C, kind, { id: 'x_' + kind, x: 7, z: -5, yaw: .8, ...o }); K.checkpoint({ x: 0, y: 0, z: 40, hx: 3, hz: 3 }); K.seal({ finish: { x: 0, y: 1e9, z: -500 }, sea: () => -45, wide: 200, zones: [{ key: 'x', z1: 200, z0: -200 }] }); return { C, q, w: (x, y, z) => [q.x + (x * cos(q.yaw) + z * sin(q.yaw)) * q.size, q.y + y * q.size, q.z + (z * cos(q.yaw) - x * sin(q.yaw)) * q.size] }; }
// walks from a over the points (measures of the model); a third number with `up`: jumps when it gets there. -> how far from the last one it ends
function go({ C, q, w }, a, points, sec = 6) {
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; const s = w(...a); Object.assign(p, { x: s[0], y: s[1] + .05, z: s[2] }); let best = 99;
  for (const [x, y, z] of points) { const e = w(x, y, z); best = 99; let up = 0; for (let i = 0; i < sec / DT; i++) { const dx = e[0] - p.x, dz = e[2] - p.z, d = hypot(dx, dz) || 1, low = e[1] - p.y, high = low > .45, slow = hypot(p.vx, p.vz) < 1, m = d < .12 ? 0 : high && d < 1.1 ? -.6 : low > .1 && !p.ground && d < 1.35 ? 0 : Math.min(1, d / .7), jump = high && (p.ground ? (d < 2.1 && d > 1 || slow) && !up : p.vy < 1 && p.jumps < 2 && !up); up = jump ? 1 : 0; W.step({ me: { x: dx / d * m, z: dz / d * m, jump } }); const h = hypot(d, p.y - e[1]); if (h < best) best = h; if (p.ground && d < .3 && Math.abs(p.y - e[1]) < .3) break; } if (best > .7) return best; }
  return best;
}

test('every kind can be laid down, at any size and turn, and says what is wrong', () => {
  for (const kind of KINDS) for (const size of [.8, 1, 1.25]) { const { C, q } = land(kind, { size, hue: 'basalt' }); assert.equal(C.discover.length, 1); assert.equal(q.hue, HUES.basalt); assert.ok(ROOM[kind] > 0); for (const s of C.solids) if (s.name === 'discover') { assert.ok(Number.isFinite(s.x + s.y + s.z + s.h)); const r = hypot(s.x - q.x, s.z - q.z); assert.ok(r + (s.r || 0) < (ROOM[kind] + .6) * size, `${kind}: something stands ${r} m away`); } }
  assert.throws(() => land('castle')); assert.throws(() => land('cave', { id: '' })); assert.equal(KINDS.length, 13);
});
test('the cave, the hollow tree and the hot spring: you walk in at the front, not through the wall', () => {
  assert.ok(go(land('cave'), [0, 0, 11], [[0, 0, 1]]) < .4); assert.ok(go(land('cave'), [11, 0, 0], [[0, 0, 0]], 3) > 4); assert.ok(go(land('tree'), [0, 0, 8], [[0, 0, 1.3]]) < .4); assert.ok(go(land('tree'), [-8, 0, 0], [[0, 0, 0]], 3) > 2.4); assert.ok(go(land('spring'), [0, 0, 6], [[0, 0, 0]]) < .4);
});
test('the stair of the tree goes up to the bench among the leaves, also a small and a big tree', () => {
  const up = []; for (let i = 0; i < TREE.steps; i++) { const s = stair(i); up.push([sin(s.a) * s.r, s.y, cos(s.a) * s.r]); } const a = TREE.a0 + TREE.steps * TREE.turn + .12; up.push([sin(a) * 3.05, TREE.y0 + TREE.steps * TREE.rise, cos(a) * 3.05]);
  for (const size of [.8, 1, 1.25]) assert.ok(go(land('tree', { size }), [sin(TREE.a0) * 6.5, 0, cos(TREE.a0) * 6.5], up, 4) < .4, 'size ' + size);
});
test('the ship: over the bow, up the deck and up the yards to the crow\'s nest; and to the log on the stern', () => {
  const Y = [0, 1, 2, 3].map(i => { const q = WRECK.yard(i); return [sin(q.a) * q.r, q.y, cos(q.a) * q.r - 1]; }), deck = z => [0, WRECK.deck(z), z];
  assert.ok(go(land('wreck'), [0, 0, 10], [[0, .95, 6], deck(3.5), [1.2, WRECK.deck(0), 0], ...Y, [.5, 8.15, -.6]], 5) < .5); assert.ok(go(land('wreck'), [0, 0, 10], [[0, .95, 6], deck(3.5), [1.2, WRECK.deck(-2.6), -2.6], [1.35, 2.97, -3.75], [.3, 3.52, -5]], 5) < .5);
});
test('the smugglers\' cave: in at the front, out at the back, and through the wall that is a curtain', () => {
  const P = (a, r) => [sin(a) * r, 0, cos(a) * r]; for (const size of [.8, 1, 1.25]) { const L = land('den', { size }); assert.ok(L.q.door.gone, 'the boat hangs high');
    assert.ok(go(L, P(0, 11), [P(0, 3), [0, 0, 0], P(DEN.niche, 3.5), P(DEN.niche, 6.8)]) < .4, 'to the winch ' + size); assert.ok(go(L, P(0, 11), [P(0, 3), [0, 0, 1], P(DEN.back, 3.5), P(DEN.back, 9.5)]) < .4, 'out at the back ' + size);
    for (const a of [1.15, 3.1, 5.2]) assert.ok(go(L, P(a, 10.5), [P(a, 3)], 3) > 3, `through the wall at ${a}`); }
});
test('the sunken shrine: up the stair, wade first, and with every bell a step deeper; and out again', () => {
  for (const size of [.8, 1, 1.25]) { const L = land('shrine', { size });
    assert.ok(go(L, [0, 0, 11], [[0, 2.8, 5.35], [0, 1.9, 0]]) < .5, 'the water carries you'); assert.ok(go(L, [0, 0, 11], [[0, 2.8, 5.3], [0, 1.9, 4.2], [1.3, 1.9, -4.0], [1.6, 2.8, -5.1]]) < .5, 'to the first bell ' + size);
    L.q.door.gone = true; assert.ok(go(L, [0, 2.8, 5.35], [[0, 1.9, 4.2], [0, 1, 1]]) < .5, 'a step lower ' + size); L.q.below.gone = true; assert.ok(go(L, [0, 2.8, 5.35], [[0, 1.9, 4.2], [0, 1, 3.1], [0, .1, 2]]) < .5, 'to the bottom ' + size); assert.ok(go(L, [0, .1, 2], [[0, 1, 3.1], [0, 1.9, 4.2], [0, 2.8, 5.35], [0, 0, 11]]) < .5, 'and out ' + size); }
});
test('the ruin and the gate are shut until their door is gone', () => {
  for (const [kind, a, b] of [['ruin', [0, 0, -1.4], [0, 0, -4.4]], ['gate', [0, 0, 4], [0, 0, -4]]]) { const L = land(kind), n = go(L, a, [b], 2.5); assert.ok(n > 1, `${kind} ${n}`); L.q.door.gone = true; assert.ok(go(L, a, [b]) < .4, kind); }
});
test('the harp stands open, and in the cave and the tree the lens stays inside with you', () => {
  assert.ok(go(land('harp'), [0, 0, 4], [[0, 0, -4]]) < .4); for (const [kind, r] of [['cave', 5.4], ['tree', 2.4]]) { const { C, q } = land(kind), k = clear(C, q.x, q.y + 1.3, q.z, q.x + sin(q.yaw + PI) * 9, q.y + 2, q.z + cos(q.yaw + PI) * 9); assert.ok(k * 9 < r + .4, `${kind}: the lens goes ${(k * 9).toFixed(1)} m back`); }
});

test('found once, for ever, the same for everybody; a wrong answer opens nothing', async () => {
  const row = (kind, level = 26) => ({ id: 'x_' + kind, kind, level }), db = memoryDb(), core = createCore(db, { HOMES: [], DISCOVER: KEEPS.map(k => row(k)) }); let now = 1.76e12, state = emptyState(), n = 0; const run = async (action, args = {}) => { const a = await core.run({ staff: 'me', action, args: { rid: 'disc-' + n++, ...args }, now: now += 5000, roll: () => .5 }); state = applyAnswer(state, a); return a; };
  await run('hello'); await run('start', { species: 'bambas' }); assert.deepEqual(state.discovered, []); const bag = () => JSON.stringify([state.bag.crystals, state.bag.dumplings, state.bag.stones]);
  for (const k of KEEPS) { const id = 'x_' + k; if (k === 'ruin') { const b = bag(), A = answerOf(id); for (const answer of [undefined, 'x', [], [0, 0, 0], [...A, 1], { 0: A[0] }]) await assert.rejects(run('discover', { id, answer }), e => e.code === 'bad'); assert.equal(bag(), b); } const was = bag(), a = await run('discover', { id, answer: answerOf(id) }); assert.equal(!!a.got, !!giftOf(row(k))); assert.equal(bag() !== was, !!a.got); const b = bag(), again = await run('discover', { id, answer: answerOf(id) }); assert.ok(again.again && !again.got); assert.equal(bag(), b); }
  assert.deepEqual(state.discovered, KEEPS.map(k => 'x_' + k)); for (const id of ['x_bench', '', null, 'constructor', '__proto__']) await assert.rejects(run('discover', { id }), e => e.code === 'bad');
  await run('hello'); assert.equal(state.discovered.length, KEEPS.length); const p = db.S.players.me; delete p.discovered; await run('hello'); assert.deepEqual(state.discovered, [], 'a save from before'); 
});
test('a finer land gives a finer stone, never much; the answer of a ruin is never three the same', () => {
  for (const kind of KEEPS) for (const level of [1, 12, 40]) { const g = giftOf({ kind, level }); if (!g) continue; assert.ok((g.crystals || 0) <= 5 && (g.dumplings || 0) <= 3); assert.ok(Object.values(g.stones || {}).reduce((a, b) => a + b, 0) <= 3); }
  const seen = new Set(); for (let i = 0; i < 60; i++) { const a = answerOf('r' + i); assert.deepEqual([...a].sort(), [0, 1, 2]); seen.add(a.join()); } assert.equal(seen.size, 6);
});
test('words: English and Chinese, short', () => {
  for (const [k, l] of [...Object.entries(WORDS), ...Object.entries(STORY).flatMap(([k, l]) => l.map(q => [k, q]))]) { assert.equal(l.length, 2, k); assert.ok(l[0].length < 90, l[0]); assert.match(l[1], /[\u4e00-\u9fff]/); assert.equal((l[0].match(/\{\w+\}/g) || []).join(), (l[1].match(/\{\w+\}/g) || []).join()); }
});
test('light enough: near at most 15000 triangles in 8 drawings, the far one a single drawing', () => {
  for (const kind of KINDS) if (kind !== 'flock') {
    const f = new URL(`../../web/sky/assets/discover/${kind}.pack`, import.meta.url), b = gunzipSync(readFileSync(f)), P = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes[0].extras.pieces, tris = l => l.reduce((a, q) => a + q[2] / 3, 0), loose = { ruin: ['d_turn', 'd_door', 'd_mural_sun'], gate: ['d_leaf', 'd_leaf', 'd_bar'], nest: ['d_chick'], den: ['d_drape', 'd_dinghy'], shrine: ['d_bell', 'd_pool'] }[kind] ?? [], own = { nest: 1, cave: 2, harp: 1, spring: 1, den: 1 }[kind] ?? 0, times = { d_turn: 3, d_chick: 3, d_bell: 3 };
    assert.ok(statSync(f).size < 420000, `${kind} is ${statSync(f).size} bytes`); assert.equal(P[`d_${kind}_far`].length, 1); assert.ok(tris(P[`d_${kind}_far`]) < 4500);
    const calls = P['d_' + kind].length + loose.reduce((a, n) => a + P[n + '_lo'].length, 0) + own, all = tris(P['d_' + kind]) + loose.reduce((a, n) => a + tris(P[n + '_lo']) * (times[n] ?? 1), 0); assert.ok(calls <= 8, `${kind}: ${calls} calls`); assert.ok(all < 15000, `${kind}: ${all} triangles`);
  }
});
// what an independent look found (a second pair of eyes played all twelve by touch): each of these went wrong once
test('at the wheel of the ship you get the wheel, at the log the log', async () => {
  const { LIFE } = await import('../../web/sky/echo/discover/life.js'); let me = [0, 0]; const H = { had: () => false, spot: (o, x, y, z, r, q) => { const d = hypot(me[0] - x, me[1] - z); return d > r || y > 6 ? null : { d: d * .8, id: q.id }; } }, L = LIFE.wreck({ kind: 'wreck' }, H);
  for (const [at, id] of [[[0, -4.35], 'helm'], [[.4, -4.6], 'helm'], [[-.8, -5.0], 'log'], [[4, 4], undefined]]) { me = at; assert.equal(L.offer()?.id, id, at.join()); }
});
test('the sail stops the lens, not you', () => {
  const { C, w } = land('wreck'), a = w(0, 4.9, -4.35), b = w(0, 6.2, 1.5); assert.ok(clear(C, ...a, ...b) < .75, 'from the wheel you look past it'); assert.ok(C.solids.filter(s => s.name === 'discover' && s.gone && s.lens).length === 1);
});
test('sitting: no fight begins, no ride, one button; and a late line waits until a fight or a film is over', async () => {
  const main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'); for (const l of main.split('\n')) if (l.includes('parts.village?.busy')) assert.ok(l.includes('parts.discover?.busy') || l.includes("guard('village'"), l.slice(0, 160));
  const T = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createDiscover } = await import('../../web/sky/echo/discover.js'), said = [], cls = new Set(), p = { x: 0, y: 0, z: 0, vx: 0, vz: 0, ground: {} }, cam = new T.PerspectiveCamera(); cam.position.set(0, 3, 6);
  const { C } = land('tree', { x: 0, z: 0, yaw: 0 }), bench = lay({ box: () => ({}), cyl: () => ({}), ramp: () => ({}) }, C, 'bench', { id: 'x_b', x: 20, z: 0 }), state = { started: 1, rev: 1, discovered: [] };
  const D = await createDiscover({ C, p, me: p, X: {}, cam: {}, t: Object.assign((k, v) => k + (v?.w ?? v?.n ?? ''), { add() {}, of: l => l[0] }), w: { tier: 'low', scene: new T.Group(), camera: cam, pieces: { add: async () => true, make: () => new T.Group() }, look: { toon: () => new T.MeshBasicMaterial() } }, ui: { root: { classList: { contains: k => cls.has(k) }, dataset: {} }, say: m => said.push(m) }, store: { state, do: async () => ({ got: { stones: { star: 1 } } }) } });
  const run = async n => { for (let i = 0; i < n; i++) { D.update(.1, cam, 0); await null; } }, nap = () => new Promise(r => setTimeout(r, 5)); await run(3); await nap(); await run(3); D.near.use(); await nap(); assert.equal(said.length, 1); // the story at once
  cls.add('is-quiet'); await run(120); assert.equal(said.length, 1, 'nothing under a fight'); cls.clear(); cls.add('rt-film'); await run(20); assert.equal(said.length, 1, 'nothing under the long film of a friend'); cls.clear(); await run(1); assert.deepEqual(said.slice(1), ['ds.gotds.stone1']); await run(80); assert.equal(said.length, 2, 'once');
  p.x = 20; p.z = 1.2; cam.position.set(20, 3, 6); await run(3); await nap(); await run(3); assert.equal(D.near?.id, 'x_b.sit'); D.near.use(); await run(20); assert.ok(D.busy && D.view); assert.equal(D.near.id, 'up'); D.near.use(); await run(20); assert.ok(!D.busy);
  D.near.use(); await run(20); assert.ok(D.busy); p.x = 60; await run(1); assert.ok(!D.busy, 'carried away: you do not stay behind on the bench'); D.dispose();
});
// whoever lays things down in a land: enough room, a flat floor, and no monsters at a door that can open (the service walks a fight again with the door shut)
test('in the lands: each has its own id, stands on level ground, and the service knows it', async () => {
  const ids = new Set(), of = async k => (await import(`../../web/sky/places/${k}.js`)).makeCourse({ level: 2 }), HOME = await import('../../web/sky/echo/rules/homes.js');
  for (const [k, C] of Object.entries({ skerry: skerry(), bellwater: bellwater(), isles: await of('isles'), haunt: await of('haunt'), peak: await of('peak'), castle: await of('castle') })) {
    const l = C.discover ?? [], own = !C.ground, ground = C.ground ?? ((x, z, y) => floorAt(C, x, z, y + 1)); C.late?.(); if (own) assert.ok(l.length >= 6 && l.length <= 11, `${k}: ${l.length}`);
    for (const q of l) {
      assert.ok(!ids.has(q.id), q.id); ids.add(q.id); const path = q.id.startsWith('pk_') && q.y > 5; // on the way up the mountain there is only the width of the path: its own walk is below
      for (let i = 0; i < 12 && !path; i++) { const r = ROOM[q.kind] * q.size * (own ? .98 : .6), y = ground(q.x + sin(i * PI / 6) * r, q.z + cos(i * PI / 6) * r, q.y); assert.ok(Math.abs(y - q.y) < (own ? 1.05 : .8), `${q.id}: the ground beside it is ${(y - q.y).toFixed(2)} m off`); }
      const row = (k === 'isles' ? HOME : LANDS[k]).DISCOVER?.find(r => r.id === q.id); if (KEEPS.includes(q.kind)) assert.deepEqual(row, { id: q.id, kind: q.kind, level: q.level }, 'node tests/sky/lands.test.mjs --write, and isles.test.mjs --write'); if (q.door) for (const h of C.homes) assert.ok(hypot(h.x - q.x, h.z - q.z) > 14, `${q.id}: monsters live at its door (${h.id})`);
      if (!own) continue; const far = (h, r, what) => assert.ok(Math.abs((h.y ?? 0) - q.y) > 8 || hypot(h.x - q.x, h.z - q.z) > r, `${q.id} is in the way of ${what} ${h.id ?? ''}`), R = ROOM[q.kind] * q.size * (path ? .5 : 1);
      for (const h of C.homes) far(h, h.r + R, 'the monsters'); if (['tree', 'wreck'].includes(q.kind)) for (const h of C.homes) far(h, 14, 'your jump: near monsters its button is the sword,');  for (const h of C.guards ?? []) far(h, 9 + R, 'the fight with'); for (const h of HABITATS) if (h.land === k) for (const s of h.steps) for (const t of [...(s.marks ?? []), ...[...(s.parts ?? s.spots ?? s.things ?? []), ...(s.holes ?? [])].map(t => t.at)]) if (t) far({ id: h.id, x: t[0], z: t[1], y: h.y }, R, 'the search for');
      for (const w of C.lifts ?? []) if (w.y1 > q.y && w.y0 < q.y + 3) assert.ok(hypot(w.x - q.x, w.z - q.z) > w.r + R * .8, `${q.id} stands in the wind that carries you up`);
      for (const [x, z, r] of CORNERS[k] ?? []) far({ x, z }, r + R, 'a princess'); for (const n of ['finds', 'cats', 'treasures', 'stones', 'spots', 'temples', 'pads']) for (const h of C[n] ?? []) far({ id: h.id, x: h.x, z: h.z, y: Math.abs(h.y - q.y) < 3 ? h.y : 1e3 }, R * .8, n);
      assert.ok(l.filter(o => o !== q && Math.abs(o.y - q.y) < 12 && hypot(o.x - q.x, o.z - q.z) < 24.5).length <= 1, `${q.id}: three close together`);
    }
  }
});
