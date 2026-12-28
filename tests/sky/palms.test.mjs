// Summon Enlightenment (61): safe until the first palm, one heavy, eight light, one that ends it; the same on the service; the picture and the sound keep the same moments; the figure is never a target.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { stub } from './great-spells.test.mjs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, classOf } from '../../web/sky/echo/rules/spells.js';
import { short, LONG, state, palms, PALMS, landsAt, WHEEL, armAt } from '../../web/sky/combat/palms_when.js';
import { at as lens, SHOTS, film } from '../../web/sky/combat/palms_film.js';
import picture from '../../web/sky/combat/view_more_palms.js';
import { PACKS } from '../../web/sky/combat/palm_figure.js';
import { FILM, BIG, roomy } from '../../web/sky/combat/spell_scene.js';
import '../../web/sky/combat/sound_spells.js';
import { createPalms } from '../../web/sky/echo/mates_palms.js';
import { createNumbers } from '../../web/sky/combat/view_numbers.js';
import sound from '../../web/sky/combat/sound_more_palms.js';

const FULL = 400; // two of them and a bit: the spell itself. With all three it is its film (finale-full.test.mjs)
const S = SPELLS[61], B = short(S);
const world = (at = [[0, 5], [2, 6], [-2, 5], [0, 25]], rank = 2, make = createCombat, more = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [61], ranks: { 61: rank } }, ...more });
  for (const e of F.enemies) { e.hp = e.max = 9e4; e.rest = 9999; } F.hero.charge[61] = FULL; return F;
};
const play = (F, each = () => {}, n = 420) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : 61 }); for (const e of F.events) if (e.type === 'spell' && e.skill === 61) all.push({ i, stage: e.stage, n: e.n, targets: e.targets }); each(F, i); } return all; };
const lost = e => 9e4 - e.hp;

test('one heavy palm, eight of the storm, one that ends it; the target takes most, who stands near it half, who is far away nothing', () => {
  assert.equal(classOf(61), 'ultimate'); for (let r = 0; r < 4; r++) { const F = world(undefined, r + 1), all = play(F), whole = S.power[r] + S.each[r] * S.beats + S.end[r]; assert.ok(whole >= 160 && whole <= 225, 'in all ' + whole);
    assert.deepEqual(all.filter(e => e.stage === 'pulse').map(e => e.n), [0, 1, 2, 3, 4, 5, 6, 7, 8]); for (const s of ['start', 'peak', 'land', 'end']) assert.equal(all.filter(e => e.stage === s).length, 1, s);
    assert.ok(Math.abs(lost(F.enemies[1]) / lost(F.enemies[0]) - S.others) < .04); assert.equal(lost(F.enemies[3]), 0); assert.equal(F.hero.action, null); assert.equal(F.fields.length, 0); }
});
test('nothing hurts you and you stand still until just after the first palm; then you walk while the storm goes on', () => {
  let bad = 0; const F = world(), all = play(F, (F, i) => { const a = F.hero.action; if (a?.paid && a.t * 60 < S.free - 3 && !(F.hero.safe > 0)) bad++; }); assert.equal(bad, 0); const when = s => all.find(e => e.stage === s).i;
  assert.equal(when('peak') - when('start'), S.first - S.wind); assert.equal(when('land') - when('peak'), S.last - S.first); assert.ok(S.free < S.first + S.wait); assert.ok(when('peak') / 60 > 2.7 && when('peak') / 60 < 3.3, 'about three seconds');
});
test('nobody near, or a wall between: it costs nothing', () => {
  const F = world([[0, 30]]); play(F, undefined, 60); assert.equal(F.hero.charge[61], FULL); const G = world([[0, 5]], 2, createCombat, { visible: (a, b) => (a.z < 2) === (b.z < 2) }); play(G, undefined, 60); assert.equal(G.hero.charge[61], FULL);
});
test('the storm follows its target, and goes on beside it when the target is gone', () => {
  const F = world(); play(F, (F, i) => { if (i > S.first) F.enemies[0].x = 6; }); assert.ok(lost(F.enemies[0]) > 1.8 * lost(F.enemies[2])); const G = world(); const all = play(G, (F, i) => { if (i === S.first + 30) F.enemies[0].hp = 0; }); assert.equal(all.filter(e => e.stage === 'land').length, 1); assert.ok(lost(G.enemies[1]) > 0);
});
test('the service plays the same fight, tick for tick', () => {
  const run = make => { const F = world(undefined, 4, make), l = []; play(F, F => l.push(F.enemies.map(e => [e.hp, e.x, e.z, e.stun]))); return JSON.stringify([l, F.hero.hp, F.player]); }; assert.equal(run(createCombat), run(server.createCombat));
});
test('both time tables run in order, and the storm is a hundred palms, faster and faster', () => {
  for (const b of [B, LONG]) { const l = [b.join, b.sky, b.open, ...b.arms, b.hush, b.first, ...b.rain, b.all, b.end]; for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1], 'beat ' + i); assert.ok(b.first - b.hush > .3, 'a breath of silence');
    assert.equal(palms.length, 100); for (let i = 2; i < PALMS; i++) assert.ok(landsAt(b, i) - landsAt(b, i - 1) <= landsAt(b, i - 1) - landsAt(b, i - 2) + 1e-9); assert.deepEqual(state(b.first, b), state(b.first, b)); assert.equal(state(b.end + .1, b).k, 0); }
  assert.ok(LONG.end >= 10 && LONG.end <= 12.5); assert.ok(Math.abs(B.first * 60 - S.first) < 1e-6 && Math.abs(B.all * 60 - S.last) < 1e-6 && Math.abs(B.rain[1] * 60 - (S.first + S.wait + (S.beats - 1) * S.every)) < 1e-6);
  assert.equal(WHEEL.length, 98, 'and two joined'); for (let i = 0; i < WHEEL.length; i += 2) assert.equal(WHEEL[i].turn, WHEEL[i + 1].turn, 'in pairs'); assert.ok(WHEEL.every(q => armAt(q, B.arms[1] + .01, B, {}).long === 1), 'all open in time');
});
const kits = extra => { const cam = new T.PerspectiveCamera(50, .5, .1, 500); cam.position.set(0, 3, 9); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); return stub({ T, as() { return this; }, camera: cam, dt: 1 / 60, back: new T.Vector3(0, 0, 1), right: new T.Vector3(1, 0, 0), up: new T.Vector3(0, 1, 0), look: { dark: [], eclipse(k) { this.dark.push(k); } }, ...extra }); };
test('the picture: the day goes, the figure stands behind you and never where the blows are, and nothing stays', () => {
  for (const [low, reduced] of [[true, false], [false, true]]) { const F = world(), kit = kits({ low, reduced, chest: (a, e) => a.set(e.x, .8, e.z), byId: id => F.enemies.find(e => e.id === id) }), P = picture.make(kit); kit.F = F; let most = 0, arms = 0, fell = 0; const G = P.figure; G.load = () => {}; const arm = G.arm, palm = G.palm; G.arm = m => { arms++; assert.ok(m.elements.every(Number.isFinite)); }; G.palm = m => { fell++; assert.ok(m.elements.every(Number.isFinite)); };
    for (let i = 0; i < 480; i++) { F.step({ skill: i ? 0 : 61 }); kit.p = F.player; const was = kit.marks; for (const e of F.events) if (e.type === 'spell') P.event(e, F); P.step(F, 1 / 60, F.hero); most = Math.max(most, kit.marks - was); if (P.on && G.z !== undefined) assert.ok(G.z < -10 && F.enemies.every(e => e.z > G.z + 10), 'behind you, and nobody it strikes is near it'); }
    assert.ok(arms > 98 * 100 && fell > 2000); assert.ok(most < 520, 'marks ' + most); assert.ok(Math.max(...kit.look.dark) > .6); assert.equal(P.on, null); assert.equal(kit.kicks.length, reduced ? 0 : 1); const was = kit.marks; P.step(F, 1 / 60, F.hero); assert.equal(kit.marks, was); G.arm = arm; G.palm = palm; P.clear(); P.dispose(); }
});
test('the finale has its own clock and lens, and can be looked at out of order', () => {
  const kit = kits({ low: true }), P = picture.make(kit), F = { t: 0, stats: {}, player: { x: 0, y: 0, z: 0, yaw: 0 }, hero: {}, enemies: [] }, eye = new T.Vector3(), look = new T.Vector3(), seen = new Set(); P.figure.load = () => {}; assert.equal(P.lens(eye, look), -1); const long = P.finale({ me: F.player, foe: { x: 0, y: 0, z: 6 } }); assert.ok(long >= 10 && long <= 12.7);
  for (let i = 0; i < long * 30; i++) { P.step(F, 1 / 30, F.hero); if (!P.on) break; seen.add(P.lens(eye, look)); assert.ok([...eye.toArray(), ...look.toArray()].every(Number.isFinite)); assert.ok(eye.y > .3); } assert.equal(seen.size, SHOTS.length); P.step(F, 1, F.hero); assert.equal(P.on, null);
  const a = new T.Vector3(), b = new T.Vector3(), at = { x: 1, y: 2, z: 3, yaw: .7, far: 6 }; lens(5, at, 2, a, b); lens(9, at, 2, a, b); lens(5, at, 2, eye, look); lens(5, at, 2, a, b); assert.deepEqual(a, eye); assert.ok(film.length > LONG.end); P.dispose();
});
test('before a giant the lens is free: it is not drawn while the figure rises, and it is back before the first palm', async () => {
  const { createFilm } = await import('../../web/sky/combat/spell_scene.js'), cam = new T.PerspectiveCamera(50, 844 / 390), film = createFilm({ camera: cam, C: null, cam: {} }), a = { skill: 61, paid: true, yaw: 0, t: 0 }, F = { player: { x: 0, y: 0, z: 0 }, hero: { action: a, dodge: 0 }, enemies: [{ id: 7, boss: 'nian', hp: 10, x: 0, y: 0, z: 6, yaw: Math.PI }] }; cam.position.set(0, 4, -8);
  let gone = 0; for (; a.t < B.first; a.t += 1 / 60) { film.step(F, 1 / 60, false); if (film.hidden.has(7)) { gone++; assert.ok(a.t < B.first - .1, 'back in time'); } } assert.ok(gone > 60); assert.equal(film.hidden.size, 0); film.step(F, 1 / 60, false); film.clear(); assert.equal(film.hidden.size, 0);
});
test('the films end, and the model is small and only fetched by who carries the spell', () => {
  for (const f of [FILM[61], BIG[61]]) { assert.equal(f.at(-1)[1], null); for (let i = 1; i < f.length; i++) assert.ok(f[i][0] > f[i - 1][0]); } for (const u of PACKS) assert.ok(existsSync(new URL(u)), u); assert.ok(PACKS.reduce((n, u) => n + statSync(new URL(u)).size, 0) < 420e3);
  let asked = 0; const P = picture.make(kits()), F = { stats: { skills: [1] }, hero: {}, player: {} }; P.figure.load = () => asked++; P.step(F, .1, F.hero); assert.equal(asked, 0); F.stats.skills = [61]; P.step(F, .1, F.hero); assert.equal(asked, 1); P.dispose();
});
test('every sound is whole, and it is silent before the first palm, short and long', () => {
  const long = {}; for (const [k, make] of Object.entries(sound.make[61])) { const d = make(); assert.ok(d.every(Number.isFinite), k); assert.ok(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) <= 1, k); long[k] = d.length / 32000; }
  const ends = []; sound.cue({ skill: 61, stage: 'start' }, {}, { play: (i, n, v, { lag = 0 } = {}) => ends.push(S.wind / 60 + lag + long[n]) }); assert.ok(Math.max(...ends) <= B.hush + .06, Math.max(...ends) + ' ' + B.hush);
  for (const [t, n, , r] of sound.finale) if (t < LONG.first) assert.ok(t + long[n] / r <= LONG.hush + .1, `${n} ${t + long[n] / r}`);
});
test('a friend sees the same figure behind you, without the dark; it goes with the spell, and stays away when you are out of sight', () => {
  const w = { scene: new T.Scene(), camera: new T.PerspectiveCamera() }, ink = { n: 0, loop() { this.n++; } }, D = createPalms(w, ink), F = { fight: {} }, seen = []; const ev = (stage, z = 0) => ({ stage, skill: 61, rank: 2, x: 0, y: 0, z, yaw: 0 }); D.event(F, ev('pulse')); assert.equal(D.on, null);
  D.event(F, ev('wind')); const G = D.figure; let arms = 0, fell = 0; G.arm = m => { arms++; assert.ok(m.elements.every(Number.isFinite)); }; G.palm = m => { fell++; assert.ok(m.elements.every(Number.isFinite)); }; const show = G.show; G.show = o => { seen.push(o); show(o); };
  D.event(F, ev('start')); for (let i = 0; i < 480; i++) { const n = i + S.wind; if (n === S.quiet) D.event(F, ev('pulse', 5)); if (n === S.first) D.event(F, ev('peak', 5)); if (n === S.last) D.event(F, ev('land', 5)); D.draw(1 / 60, () => true, () => 0x55aaff); }
  assert.ok(seen.every(o => o.sky === 0 && o.z < -5)); assert.ok(arms > 5000 && fell > 500 && ink.n > 100); assert.equal(D.on, null); D.event(F, ev('start')); D.draw(1 / 60, () => false); D.drop(F); assert.equal(D.on, null); D.dispose(); assert.equal(w.scene.children.length, 0);
});
test('a hundred palms are one number, and it jumps out big at the last', () => {
  const was = globalThis.document, made = []; let now = 0; globalThis.document = { createElement: () => ({ style: {}, hidden: false }) };
  try { const camera = new T.PerspectiveCamera(50, 2, .1, 100); camera.position.set(0, 3, 8); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); const N = createNumbers({ field: { append: el => made.push(el) }, camera, settings: {}, clock: () => now }), hit = (amount, tier, id = 'a') => ({ type: 'hit', skill: 61, amount, tier, x: 0, y: 0, z: 0, to: { id, species: 'dakko', stage: 0, hp: 5 } });
    N.add(hit(60, 'heavy')); N.add(hit(30, 'heavy', 'b')); for (let i = 0; i < 8; i++) { now += i ? 167 : 366; N.add(hit(7, 'tick')); N.draw(844, 390); } now += 400; N.add(hit(80, 'heavy')); assert.equal(made.length, 2); assert.equal(+made[0].textContent, 60 + 56 + 80); assert.match(made[0].className, /heavy/); N.draw(844, 390); assert.equal(made[0].hidden, false);
  } finally { globalThis.document = was; }
});
test('the lens of the falling palms goes to the side that has room', () => {
  const b = FILM[61].map(f => f[1]).find(q => q?.sides), p = { x: 0, y: 0, z: 0 }; assert.ok(b); assert.equal(roomy(null, p, 0, b), b.sides[0]); assert.ok(b.sides.includes(b.yaw));
});
test('the long film: its shots follow each other without a gap, and every sound it plays is made', async () => {
  const { default: D } = await import('../../web/sky/combat/finale_61.js'), { default: M } = await import('../../web/sky/combat/sound_more_palms.js'); assert.equal(D.id, 61); assert.ok(D.long >= 7 && D.long <= 13); assert.equal(D.shots[0].from, 0); assert.equal(D.shots.at(-1).to, D.long);
  D.shots.forEach((s, i) => { if (i) assert.equal(s.from, D.shots[i - 1].to); assert.equal(s.keys[0][0], s.from); assert.ok(Math.abs(s.keys.at(-1)[0] - s.to) < 1e-9); }); assert.ok(D.late < LONG.first && D.late > LONG.hush);
  for (const [, name, , r] of M.finale) { const d = D.sounds[name + Math.round(r * 100)]?.(); assert.ok(d?.length > 3000 && d.every(Number.isFinite), name); }
});

test('on a weak phone the long film draws only the nearest hands of light with their real fingers, and none is lost', () => {
  const s = readFileSync(new URL('../../web/sky/combat/palm_figure.js', import.meta.url), 'utf8'), body = s.match(/nearest = \(\) => \{([\s\S]*?)\n  \};/)[1], MOST = 128, NEAREST = +s.match(/NEAREST = (\d+)/)[1], p = 50, I = new Float32Array(MOST * 16), A = new Float32Array(MOST * 3), got = [];
  for (let i = 0; i < p; i++) { I[i * 16 + 12] = (i * 37) % p + 1; A[i * 3] = i; } const rays = { instanceMatrix: { array: I }, geometry: { attributes: { more: { array: A } } } };
  const n = new Function('rays', 'p', 'far', 'order', 'one', 'v', 'kit', 'lay', 'close', 'NEAREST', body)(rays, p, new Float32Array(MOST), [], new T.Matrix4(), new T.Vector3(), { camera: { position: new T.Vector3() } }, (m, k, M, x) => got.push([M.elements[12], x]), {}, NEAREST);
  assert.equal(n, NEAREST); assert.deepEqual(got.map(q => q[0]).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i + 1)); const all = [...got.map(q => q[1]), ...Array.from({ length: p - n }, (_, i) => A[i * 3])].sort((a, b) => a - b); assert.deepEqual(all, Array.from({ length: p }, (_, i) => i)); for (let i = 0; i < p - n; i++) assert.equal(I[i * 16 + 12], (A[i * 3] * 37) % p + 1, 'each keeps its own place');
});
