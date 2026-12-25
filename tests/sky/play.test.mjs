// CLOUD GARDEN: the play layer. The camera, the hands, the ghost, medals and words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera, heading, follow1, spring, clear, turn, AHEAD, SHAPE } from '../../web/sky/camera.js';
import { stickOf, RING, FULL, DEAD } from '../../web/sky/input.js';
import { texts, KEYS } from '../../web/sky/texts.js';
import { createProfile, MOVES } from '../../web/sky/profile.js';
import { makeCourse } from '../../web/sky/places.js';
import { makeCourse as makeIsles } from '../../web/sky/places/isles.js';
import { createKit } from '../../web/sky/kit.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { ICONS } from '../../web/sky/icons.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wishOf, createWay, nearest, FIRST } from '../../web/sky/echo/guide.js';
import { createFaces } from '../../web/sky/echo/faces.js';
import { foesAt } from '../../web/sky/echo/stone.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { emptyState } from '../../web/sky/echo/rules/core.js';
import { readFileSync, readdirSync } from 'node:fs';

const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} is not ${b}`);
const fake = (aspect = 0.55) => { const c = { aspect, fov: 50, updateProjectionMatrix() {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, at: {}, lookAt(x, y, z) { this.at = { x, y, z }; } }; return c; };
const man = (o = {}) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: { look: 'grass' }, ...o });
const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
// a flat field, and one with a wall behind you
function field(more = () => {}) { const K = createKit({ seed: 3, level: 1 }); const a = K.land({ x: 0, y: 0, z: 0, blobs: [[0, 0, 40]], h: 6, ragged: 0 }); K.checkpoint(a, 2, { hx: 4, hz: 4 }); more(K); return K.seal({ finish: { x: 0, y: 0, z: -30 }, sea: () => -20, zones: [] }); }

test('the stick is read from the camera: up is away from you, right stays right', () => {
  const o = {}; heading(AHEAD, 0, -1, o); near(o.x, 0); near(o.z, -1); // looking along the way: up runs along the way
  heading(AHEAD, 1, 0, o); near(o.x, 1); near(o.z, 0);
  heading(AHEAD / 2, 0, -1, o); near(o.x, 1); near(o.z, 0); // looking to +x
  heading(AHEAD / 2, 1, 0, o); near(o.x, 0); near(o.z, 1);
  for (let a = -3; a < 3; a += 0.37) { heading(a, 0.6, -0.8, o); near(Math.hypot(o.x, o.z), 1, 1e-9); const c = { x: Math.sin(a), z: Math.cos(a) }; near(o.x * c.x + o.z * c.z, 0.8, 1e-9); }
});

test('the stick: still in the middle, full before the edge, no jump in between', () => {
  const o = {}; stickOf(DEAD - 1, 0, o); assert.equal(o.x, 0); stickOf(FULL, 0, o); near(o.x, 1); stickOf(0, -RING * 3, o); near(o.z, -1);
  let last = 0; for (let d = 0; d <= RING; d += 0.5) { stickOf(d, 0, o); assert.ok(o.x >= last - 1e-9 && o.x - last < 0.05); last = o.x; }
});

test('a spring never goes past where it wants to be, at 20 and at 120 pictures a second', () => {
  for (const dt of [1 / 20, 1 / 60, 1 / 120]) { const s = spring(0); let last = 0; for (let t = 0; t < 2; t += dt) { follow1(s, 1, 8, dt); assert.ok(s.x >= last - 1e-9 && s.x <= 1 + 1e-9); last = s.x; } near(s.x, 1, 1e-3); }
  const a = spring(0), b = spring(0); for (let i = 0; i < 30; i++) follow1(a, 1, 5, 1 / 60); for (let i = 0; i < 60; i++) follow1(b, 1, 5, 1 / 120); near(a.x, b.x, 1e-9); // the same after half a second
});

test('the camera stands behind you, and stays there while you run', () => {
  for (const aspect of [0.5, 1.8]) {
    const c = fake(aspect), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); assert.ok(c.position.z > 4 && Math.abs(c.position.x) < 1e-6 && c.position.y > 1);
    let far = 0; for (let i = 0; i < 240; i++) { p.vz = -7; p.z += p.vz * DT; k.follow(p, DT, {}); if (i > 90) far = Math.max(far, Math.abs(c.position.z - p.z)); } assert.ok(far < 11, 'does not fall behind: ' + far); near(c.position.x, 0, 1e-6);
  }
});

test('the picture is steady: a jump does not move the camera up and down', () => {
  const c = fake(), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); const y = c.position.y; let lo = y, hi = y; p.vy = 10.3; p.ground = null;
  for (let i = 0; i < 60; i++) { p.vy -= 27 * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; p.ground = { look: 'grass' }; } k.follow(p, DT, {}); lo = Math.min(lo, c.position.y); hi = Math.max(hi, c.position.y); } assert.ok(hi - lo < 0.05, `moved ${hi - lo}`);
});

test('no sudden move, whatever happens: running, turning, a fall, a step up', () => {
  const C = field(), c = fake(), k = createCamera(c), p = man({ x: 0, z: 10 }); k.follow(p, DT, { snap: true, C }); let q = { ...c.position }, most = 0;
  for (let i = 0; i < 1200; i++) { const a = i * 0.013, v = i % 300 < 200 ? 7 : 0; p.vx = Math.sin(a) * v; p.vz = -Math.cos(a * 0.7) * v; p.x += p.vx * DT; p.z += p.vz * DT; if (i % 170 === 60) { p.y += 0.6; } if (i % 170 === 100) p.y -= 0.6; k.follow(p, DT, { C }); const d = Math.hypot(c.position.x - q.x, c.position.y - q.y, c.position.z - q.z); most = Math.max(most, d); q = { ...c.position }; } assert.ok(most < 0.32, `${most} m in one picture`);
});

test('your own turn stays, comes back slowly while you run on, and not when you run back', () => {
  const c = fake(), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); for (let i = 0; i < 20; i++) k.follow(p, DT, { lookX: 14 }); const yaw = k.yaw; assert.ok(Math.abs(turn(yaw - AHEAD)) > 1);
  for (let i = 0; i < 300; i++) k.follow(p, DT, {}); near(k.yaw, yaw, 1e-9, 'standing still'); // nothing by itself
  p.vz = 6; for (let i = 0; i < 300; i++) k.follow(p, DT, {}); near(k.yaw, yaw, 1e-9, 'running back');
  p.vz = -6; for (let i = 0; i < 60; i++) { const w = k.yaw; k.follow(p, DT, {}); assert.ok(Math.abs(turn(k.yaw - w)) / DT < 1.6, 'not too quick'); } for (let i = 0; i < 900; i++) k.follow(p, DT, {}); near(turn(k.yaw - AHEAD), 0, 0.02);
});

test('the camera follows the way by itself: you never have to turn it', () => {
  const C = makeCourse({ level: 2 }), line = C.nodes.filter(n => !n.side), c = fake(), k = createCamera(c), p = man({ x: line[0].x, y: line[0].y, z: line[0].z }), off = []; k.follow(p, DT, { snap: true, C }); let i = 1, last = k.yaw;
  for (let t = 0; t < 7200 && i < line.length; t++) { const q = line[i], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 0.6) { i++; continue; } p.vx = dx / d * 7; p.vz = dz / d * 7; p.x += p.vx * DT; p.z += p.vz * DT; p.y += (q.y - p.y) * Math.min(1, 7 * DT / d); k.follow(p, DT, { C }); assert.ok(Math.abs(turn(k.yaw - last)) / DT < 1.6, 'calm'); last = k.yaw; off.push(Math.abs(turn(Math.atan2(p.vx, p.vz) - k.yaw))); }
  assert.equal(i, line.length); off.sort((a, b) => a - b); assert.ok(off[off.length >> 1] < 0.25 && off[Math.floor(off.length * 0.9)] < 0.55, `behind you: ${off[off.length >> 1]} ${off[Math.floor(off.length * 0.9)]}`);
});

test('the open world: it comes round behind you wherever you run, calmly, and keeps a friend in sight', () => {
  const C = { open: true, near: () => [] }, c = fake(), k = createCamera(c), p = man({ yaw: 0 }); k.yaw = 0.4; k.follow(p, DT, { snap: true, C }); near(k.yaw, 0.4, 1e-9, 'a cut keeps the view');
  for (const to of [0, 2.2, -1.9, 3.1]) { p.vx = Math.sin(to) * 6; p.vz = Math.cos(to) * 6; let last = k.yaw; for (let i = 0; i < 700; i++) { p.x += p.vx * DT; p.z += p.vz * DT; k.follow(p, DT, { C }); assert.ok(Math.abs(turn(k.yaw - last)) / DT < 1, 'calm'); last = k.yaw; } near(turn(k.yaw - to), 0, 0.1, 'behind you'); }
  { const to = turn(k.yaw + Math.PI); p.vx = Math.sin(to) * 6; p.vz = Math.cos(to) * 6; const yaw = k.yaw; for (let i = 0; i < 120; i++) k.follow(p, DT, { C }); assert.ok(Math.abs(turn(k.yaw - yaw)) < 0.2, 'towards you: it waits'); k.round = true; for (let i = 0; i < 240; i++) k.follow(p, DT, { C }); near(turn(k.yaw - to), 0, 0.12, 'and comes round when asked'); k.round = false; }
  p.vx = p.vz = 0; k.near = { x: p.x + Math.sin(k.yaw) * 2, z: p.z + Math.cos(k.yaw) * 2 }; for (let i = 0; i < 300; i++) k.follow(p, DT, { C }); const b = Math.abs(turn(Math.atan2(k.near.x - p.x, k.near.z - p.z) - k.yaw)); assert.ok(b > 0.6 && b < 0.9, 'next to you, not behind you ' + b);
});

test('who holds the stick up never runs in circles while the camera comes back', () => {
  const c = fake(), k = createCamera(c), p = man(), o = {}; k.follow(p, DT, { snap: true }); for (let i = 0; i < 20; i++) k.follow(p, DT, { lookX: 20 }); let sum = 0, last = null;
  for (let i = 0; i < 1200; i++) { heading(k.yaw, 0, -1, o); p.vx = o.x * 7; p.vz = o.z * 7; p.x += p.vx * DT; p.z += p.vz * DT; k.follow(p, DT, {}); const a = Math.atan2(p.vx, p.vz); if (last != null) sum += turn(a - last); last = a; } assert.ok(Math.abs(sum) < Math.PI, `turned ${sum}`);
});

test('the camera never ends up behind a wall or in the ground', () => {
  const C = field(K => K.box(0, 5, 4, 8, 0.6, { h: 5, look: 'wall' })), c = fake(), k = createCamera(c), p = man({ z: 1 }); k.follow(p, DT, { snap: true, C }); assert.ok(c.position.z < 3.4, 'before the wall: ' + c.position.z);
  assert.equal(clear(C, 0, 1, 2, 0, 1, -8), 1); assert.ok(clear(C, 0, 1, 2, 0, 1, 12) < 0.2);
  for (let i = 0; i < 400; i++) { k.follow(p, DT, { C, lookY: i < 100 ? -6 : i < 200 ? 6 : 0, lookX: 4 }); assert.ok(c.position.y > floorAt(C, c.position.x, c.position.z, 4) + 0.1, 'above the grass'); }
});

test('a hard landing: a small dip, once, and nothing when it is switched off', () => {
  for (const on of [true, false]) { const c = fake(), k = createCamera(c), p = man(); k.shake = on; k.follow(p, DT, { snap: true }); const y = c.position.y; k.kick(24); let d = 0; for (let i = 0; i < 90; i++) { k.follow(p, DT, {}); d = Math.max(d, Math.abs(c.position.y - y)); } if (on) assert.ok(d > 0.01 && d < 0.2, 'dip ' + d); else assert.equal(d, 0); near(c.position.y, y, 1e-3); }
});

test('a lying and a standing screen each have their own view', () => { assert.ok(SHAPE.tall.dist > SHAPE.wide.dist && SHAPE.tall.fov > SHAPE.wide.fov); });

test('every word in English and in Chinese; another language gets English', () => {
  const nl = texts('nl'), zh = texts('zh'), en = texts('en'); assert.equal(nl('name'), 'Echo Isles'); assert.equal(zh('name'), '云上花园'); assert.equal(en('play'), nl('play')); assert.equal(texts('zh-CN').lang, 'zh');
  for (const k of KEYS) { assert.ok(nl(k) && zh(k), k); if (!/^key\.|^who\.xin$/.test(k)) assert.match(zh(k), /[\u4e00-\u9fff]/, k); assert.deepEqual(nl(k).match(/\{\w+\}/g), zh(k).match(/\{\w+\}/g), k); assert.ok(!/[—–]/.test(nl(k)), k); }
  for (const m of MOVES) assert.ok(nl.has('hint.' + m), m); assert.ok(ICONS.includes('jump') && ICONS.includes('glide'));
});

const ISLES = makeIsles();
test('every word and every picture the game asks for is there', () => {
  const dir = new URL('../../web/sky/', import.meta.url), nl = texts('nl'), mine = ['main.js', 'ui.js', 'echo/guide.js', 'echo/book.js', 'echo/stone.js', 'echo/photo.js', 'echo/faces.js', 'echo/duel.js', 'echo/duel_ui.js']; assert.ok(readdirSync(dir).length > 5);
  for (const f of mine) {
    const src = readFileSync(new URL(f, dir), 'utf8'); for (const m of src.matchAll(/(?<![\w.$])t\('([\w.]+)'/g)) assert.ok(nl.has(m[1]) || m[1].endsWith('.') || m[1].endsWith('_'), `${f}: ${m[1]}`);
    for (const m of src.matchAll(/(?<![\w.])icon\('(\w+)'\)/g)) assert.ok(ICONS.includes(m[1]), `${f}: picture ${m[1]}`);
  }
  const C = ISLES; for (const a of C.areas) assert.ok(nl.has('area.' + a.key), a.key); for (const k of ['morning', 'noon', 'dusk', 'night']) assert.ok(nl.has('time.' + k), k);
  for (const k of [...new Set(SPECIES.flatMap(q => [...Object.keys(q.times || {}).map(x => 'time.' + x), ...Object.keys(q.weather || {}).map(x => 'weather.' + x), ...Object.keys(q.homes || {}).map(x => 'area.' + x)]))]) assert.ok(nl.has(k), k);
});

test('what stays on this phone: only good values, per person, and it works without a store', () => {
  const m = store(), a = createProfile('a', m); a.setLook({ who: 'bo', palette: 99 }); assert.deepEqual(a.look, { who: 'bo', palette: 7, umbrella: 0, head: '', face: '', back: '' }); a.set({ sfx: 7, quality: 'ultra', shake: false }); assert.equal(a.settings.sfx, 1); assert.equal(a.settings.quality, 'auto'); assert.equal(a.settings.shake, false);
  assert.equal(a.visit('camp'), true); assert.equal(a.visit('camp'), false); a.learn('jump'); a.tell('x'); a.stand('isles', { x: 1.234, y: 2, z: 3, yaw: 0.5 }, 9);
  const b = createProfile('a', m); assert.deepEqual(b.areas, ['camp']); assert.equal(b.knows('jump'), 1); assert.ok(b.told('x')); assert.equal(b.at.x, 1.23); assert.equal(b.look.who, 'bo'); assert.deepEqual(createProfile('b', m).areas, []); assert.ok([...m.m.keys()].every(k => k.startsWith('sky.')));
  m.setItem('sky.save.c', '{"look":7,"best":"x","known":[],"areas":{"a":1},"at":{"x":"no"}}'); const c = createProfile('c', m); assert.equal(c.look.who, 'lan'); c.setLook({ who: 'xin' }); assert.equal(createProfile('c', m).look.who, 'xin'); c.setLook({ who: 'nobody' }); assert.equal(c.look.who, 'lan'); assert.equal(c.at, null); const none = createProfile('d', { getItem() { throw 1; }, setItem() { throw 1; } }); none.visit('camp'); assert.deepEqual(none.areas, ['camp']);
});

// ---- the isles: what you have, what you could do next
const isles = async (m = store(), clock = () => 1.8e12) => { const C = ISLES, S = createStore({ id: 'p', store: m, C, clock }); await S.do('hello'); return { C, S, m }; };

test('the first friend, and everything is still there when you come back', async () => {
  const { C, S, m } = await isles(); assert.equal(S.state.creatures.length, 0); await S.do('start', { species: FIRST[1] }); assert.equal(S.state.creatures[0].species, FIRST[1]); assert.deepEqual(S.state.team.walk, [S.state.creatures[0].id]);
  await S.do('gather', { ids: C.finds.filter(f => f.kind === 'crystal').slice(0, 2).map(f => f.id) }); const had = S.state.bag.crystals, again = (await isles(m)).S; assert.equal(again.state.creatures.length, 1); assert.equal(again.state.bag.crystals, had);
});

test('no connection: what can wait is done at once and sent later, in the same order', async () => {
  const m = store(), C = ISLES, calls = []; let up = true; const inner = (await isles()).S; await inner.do('start', { species: FIRST[0] });
  const call = async (action, args) => { if (!up) throw Object.assign(new Error('network'), { code: 'network' }); calls.push(action); return inner.do(action, args); };
  const S = createStore({ call, id: 'q', store: m, C, clock: () => 1.8e12, patience: [5, 5] }), said = []; S.on((s, w) => { if ('offline' in w) said.push(w.offline); }); await S.do('hello').catch(() => {}); up = false;
  const wait = S.do('gather', { ids: [C.finds.find(f => f.kind === 'crystal').id] }).catch(() => {}); await new Promise(r => setTimeout(r, 30)); assert.equal(S.offline, true); assert.ok(S.waiting > 0); up = true; await wait; await new Promise(r => setTimeout(r, 30)); assert.equal(S.offline, false); assert.ok(calls.includes('gather')); assert.deepEqual(said.slice(-2), [true, false]);
});

test('no connection: when the line is back the game notices it by itself, also with nothing left to send', async () => {
  const inner = (await isles()).S; await inner.do('start', { species: FIRST[0] }); let up = true, asked = 0;
  const call = async (action, args) => { asked++; if (!up) throw Object.assign(new Error('network'), { code: 'network' }); return inner.do(action, args); };
  const S = createStore({ call, id: 'q2', store: store(), C: ISLES, clock: () => 1.8e12, patience: [5, 5] }); await S.do('hello'); up = false;
  await assert.rejects(S.do('fight', { wild: 'x' }), e => e.code === 'network'); assert.equal(S.offline, true); up = true; for (let i = 0; i < 40 && S.offline; i++) await new Promise(r => setTimeout(r, 5)); assert.equal(S.offline, false);
  S.close(); const n = asked; await new Promise(r => setTimeout(r, 40)); assert.equal(asked, n);
});

test('a text that is not there gives nothing, never its key', () => { const w = console.warn, said = []; console.warn = q => said.push(q); try { const t = texts('nl'); assert.equal(t('no.such.text'), ''); t('no.such.text'); assert.equal(said.length, 1); } finally { console.warn = w; } });

test('there is always one small wish: first a friend, then more, then the stone, then the way', () => {
  const C = ISLES, s = structuredClone(emptyState()), o = { at: { x: 0, y: 2, z: 10 }, C, wilds: [], now: 0, areas: ['camp'], told: () => false, area: a => a.key, zh: false }, nl = texts('nl'), zh = texts('zh'), say = w => { assert.ok(nl.has(w.text[0]) && zh.has(w.text[0]), w.text[0]); assert.ok(ICONS.includes(w.icon), w.icon); return w.key; };
  assert.equal(say(wishOf(s, o)), 'choose'); const one = (id, species) => ({ id, species, stage: 0, level: 3, xp: 0, temper: 'brave', hue: 'plain', hearts: 0 }); s.creatures = [one('c1', FIRST[0])]; s.book = { [FIRST[0]]: 1 };
  const wild = { id: 'w1', species: SPECIES.find(q => q.rarity === 'common' && q.id !== FIRST[0]).id, x: 9, y: 2, z: 9 }; assert.equal(say(wishOf(s, { ...o, wilds: [wild] })), 'friend.w1'); s.bag.crystals = 0; s.bag.stones = { reed: 2, quartz: 1 }; s.bag.lanterns = {}; assert.equal(say(wishOf(s, { ...o, wilds: [wild] })), 'friend.w1', 'nobody is sent for a lantern or a crystal');
  s.pages = { [wild.species]: 1 }; assert.match(say(wishOf(s, { ...o, wilds: [wild] })), /^area\./, 'you know this one: with two friends or fewer the wish goes on, never a dead end'); s.pages = {};
  s.creatures.push(one('c2', FIRST[1]), one('c3', FIRST[2])); assert.equal(say(wishOf(s, o)), 'stone'); s.keepers = { camp1: 1 }; assert.match(say(wishOf(s, o)), /^area\./); assert.equal(say(wishOf(s, { ...o, goal: 'falls' })), 'goal.falls');
});

test('the way to every part of the isles: each next point is near, and you get there', () => {
  const C = ISLES, way = createWay(C); for (const a of C.areas.filter(q => q.key !== 'moon')) { const p = { x: C.start.x, y: C.start.y, z: C.start.z }, to = {}; let n = 0; while (Math.hypot(p.x - a.x, p.z - a.z) > 3 && n++ < 400) { way.next(p, a, to); const d = Math.hypot(to.x - p.x, to.z - p.z); assert.ok(d > 0.01 && Number.isFinite(d), a.key); const k = Math.min(1, 3 / d); p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k; p.y += (to.y - p.y) * k; } assert.ok(n < 400, a.key); }
  assert.equal(nearest([{ x: 5, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }], { x: 0, y: 0, z: 0 }).x, 1);
});

test('portraits asked for before the creatures are there are made when they come', () => {
  let crowd = null, asked = 0; const F = createFaces({ w: { camera: {}, renderer: { domElement: {} } }, C: ISLES, crowd: () => { asked++; return crowd; }, sky: () => null }), q = { dataset: { face: 'vonkel.0.plain' } }, root = { isConnected: true, on: true, querySelectorAll: () => [q], querySelector() { return this.on ? q : null; } };
  F.fill(root); assert.equal(F.busy, true); assert.equal(asked, 0); crowd = { ready: () => false, load: async () => {} }; F.pump(false); assert.ok(asked > 0); assert.equal(F.busy, true, 'he waits until the creature is loaded'); root.on = false; F.pump(false); assert.equal(F.busy, false, 'scrolled away before he was painted: nobody is loaded for it');
});

test('a portrait leaves the camera of the game where it was: behind the card after a battle you still see the field', async () => {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), had = globalThis.document; let shades = 0, seen = null;
  const pen = { drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(9000).map(() => (shades += 37)) }) }; globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  try {
    const cam = new THREE.PerspectiveCamera(38, 2, 0.1, 500), look = { post: true, follow() {}, render() { seen = cam.position.y; } }; cam.position.set(-0.4, 4.1, 13.1); cam.lookAt(-7, 2, 13); cam.setViewOffset(800, 400, 10, 0, 800, 400);
    const was = [cam.position.toArray(), cam.quaternion.toArray(), cam.fov, { ...cam.view }], scene = new THREE.Scene(), F = createFaces({ w: { camera: cam, scene, look, renderer: { domElement: { width: 800, height: 400 } }, pieces: { has: () => true, make: () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)) } }, C: ISLES, crowd: () => null, sky: () => null });
    const e = { dataset: { face: 'a_box' }, hidden: true, getContext: () => pen }, root = { isConnected: true, querySelectorAll: () => [e], querySelector: () => e };
    F.fill(root); assert.equal(F.pump(false), true); assert.equal(e.hidden, false, 'the portrait is there'); assert.ok(seen > 100, 'it was painted high in the air'); assert.deepEqual([cam.position.toArray(), cam.quaternion.toArray(), cam.fov, { ...cam.view }], was); F.dispose();
  } finally { if (had === undefined) delete globalThis.document; else globalThis.document = had; }
});

test('the keepers of a stone: one after the other', () => {
  for (const a of ['meadow', 'grove', 'falls']) { const L = foesAt(a, {}); assert.equal(L.length, 3, a); assert.deepEqual(L.map(q => q.open), [true, false, false], a); assert.deepEqual(foesAt(a, { [L[0].k.id]: 1 }).map(q => q.open), [true, true, false], a); }
  assert.ok(foesAt('camp', {}).every(q => q.open)); assert.ok(foesAt('camp', {}).length > 0);
});

test('the camera stays calm over the whole way: no jerk, never in the ground, never close', () => {
  const C = makeCourse({ level: 2 });
  for (const aspect of [0.5, 2]) {
    const lens = { aspect, fov: 50, updateProjectionMatrix() {}, lookAt() {}, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } }, cam = createCamera(lens);
    const p = newRunner('b', { bot: { skill: 0.9 } }), W = createRace({ course: C, runners: [p], level: 2, countdown: 0 }), at = [0, 0, 0], v = [0, 0, 0]; p.x = 0; p.z = 2;
    let worst = 0, where = '', near = 99, under = 0, still = 0;
    for (let t = 0; t < 7200 && !p.done; t++) {
      W.step({}); if (W.ev.some(e => e.type === 'respawn')) still = 0; W.ev.length = 0; if (p.dead > 0) { still = 0; continue; }
      cam.follow(p, DT, { C, snap: !still }); const q = lens.position, now = [q.x, q.y, q.z], w = now.map((n, i) => (n - at[i]) / DT);
      if (still > 1) { const a = Math.hypot(...w.map((n, i) => (n - v[i]) / DT)); if (a > worst) { worst = a; where = `z ${p.z.toFixed(1)}`; } }
      near = Math.min(near, Math.hypot(q.x - p.x, q.y - p.y - 1, q.z - p.z)); if (floorAt(C, q.x, q.z, q.y + 0.5) > q.y) under++;
      for (let i = 0; i < 3; i++) { at[i] = now[i]; v[i] = w[i]; } still++;
    }
    assert.ok(p.done, 'the runner gets there'); assert.ok(worst < 200, `jerk of ${worst.toFixed(0)} m/s2 at ${where}`); assert.ok(near > 4, `${near.toFixed(1)} m close`); assert.equal(under, 0);
  }
});
test('the wheel of the mouse: nearer, further, never through you and never lost, and it stays as you left it', () => {
  const far = z => { const c = fake(), k = createCamera(c), p = man(); k.follow(p, DT, { snap: true }); k.follow(p, DT, { zoom: z }); let last = null, most = 0; for (let i = 0; i < 240; i++) { k.follow(p, DT, {}); const q = c.position, d = Math.hypot(q.x - p.x, q.y - p.y - 1.3, q.z - p.z); if (last !== null) most = Math.max(most, Math.abs(d - last)); last = d; } assert.ok(most < 0.25, 'no jump: ' + most); return [last, k]; };
  const [same] = far(0), [near] = far(-3), [away] = far(3), [close] = far(-400), [out, k] = far(400); assert.ok(near < same - 1 && away > same + 1, `${near} ${same} ${away}`); assert.ok(close > 1.8 && out < same * 2.2, `${close} ${out}`);
  const c = fake(), p = man(); k.follow(p, DT, { snap: true }); assert.ok(k.zoom > 1.5);
});
