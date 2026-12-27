// The eight spells of combat/rt_does_two.js: what each of them promises. That they end, cost one use and are the same on the server: spells-more.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { preview } from '../../web/sky/combat/rt_hero.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, CHARGE, needOf, storeOf, opensAt, ownsSpell, playSet } from '../../web/sky/echo/rules/spells.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import '../../web/sky/combat/sound_spells.js';
import { POSE, BONES } from '../../web/sky/combat/spell_pose.js';
import { PICTURES } from '../../web/sky/combat/view_spells_more.js';
import { SOUNDS } from '../../web/sky/combat/sound_spells_more.js';
import { MORE_ART } from '../../web/sky/combat/glyph_spells_more.js';

const world = ({ id, rank = 1, at = [[0, 2.4], [1.4, 3], [-1.6, 3.4]], stats = {}, floor = () => 0, visible, make = createCombat, boss, still }) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible,
    enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss && { boss }), ...(still && { stationary: true }) })),
    stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank }, shield: SPELLS[id].gear === 'shield', ...stats } });
  for (const e of F.enemies) { e.hp = e.max = 9000; e.rest = 999; } F.hero.charge[id] = 400; return F;
};
const play = (F, id, n, each = () => {}, more = {}) => { const all = []; for (let i = 0; i < n; i++) { F.step({ skill: i ? 0 : id, ...more }); all.push(...F.events); each(F, i); } return all; };
const told = (all, id, stage) => all.filter(e => e.type === 'spell' && e.skill === id && e.stage === stage), lost = e => 9000 - e.hp;

test('47 Sky Hand lifts everybody at once, holds them and puts every one of them down again', () => {
  const F = world({ id: 47 }), high = [0, 0, 0], all = play(F, 47, 240, F => F.enemies.forEach((e, i) => { high[i] = Math.max(high[i], e.lift || 0); }));
  assert.ok(high.every(h => h > 2.4), 'up: ' + high); assert.ok(F.enemies.every(e => !(e.lift > 0))); assert.equal(told(all, 47, 'land').length, 3); assert.ok(F.enemies.every(e => lost(e) > 0));
  const scene = SPELLS[47].slam / 60; assert.ok(scene >= 1 && scene <= 2);
});
test('48 Tide Dragon goes once round you before it goes through all of them', () => {
  const F = world({ id: 48 }); let round = 0, was = null; const all = play(F, 48, 400, F => { const q = F.fields.find(f => f.kind2 === 'dragon'); if (!q || q.beat > q.coil) return; const a = Math.atan2(q.x - F.player.x, q.z - F.player.z); if (was !== null) round += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; });
  assert.ok(round > 5.5, 'round ' + round); assert.equal(new Set(told(all, 48, 'land').map(e => e.targets[0])).size, 3); assert.equal(told(all, 48, 'end').length, 1); assert.ok(!F.fields.length);
});
test('49 Cold Lines: eight strokes, all of them open at once, about four seconds', () => {
  const F = world({ id: 49 }), all = play(F, 49, 300), s = SPELLS[49];
  assert.equal(told(all, 49, 'pulse').length, 8); assert.equal(told(all, 49, 'peak').length, 1); assert.ok(F.enemies.every(e => lost(e) > 0)); assert.ok(s.busy / 60 > 3.5 && s.busy / 60 < 4.3);
});
test('the greatest four cannot be broken off or hurt you, and are not wasted where nobody stands', () => {
  for (const id of [47, 48, 49, 53]) {
    const F = world({ id }), n = SPELLS[id].free - 8; let hurt = 0; play(F, id, n, (F, i) => { if (F.hero.action?.paid) { const was = F.hero.hp; hurt += was - F.hero.hp; assert.ok(F.hero.safe > 0, id + ' at ' + i); } }, { x: 1 }); play(F, 0, 2, () => {}, { dodge: true, x: 1 });
    assert.equal(F.hero.action?.skill, id, 'a dodge does not end it'); const E = world({ id, at: [[0, 40]] }), none = play(E, id, 60); assert.ok(!none.some(e => e.type === 'cast'), id + ' for nobody'); assert.equal(E.hero.charge[id], 400);
  }
});
test('a wall stops them all: who stands behind it feels nothing', () => {
  const wall = (a, b) => (a.z < 1.5) === (b.z < 1.5);
  for (const id of [48, 50, 51, 53, 54]) { const F = world({ id, visible: wall }); play(F, id, 420); assert.ok(F.enemies.every(e => lost(e) === 0), 'spell ' + id); }
});
test('49 and 54 never carry you over an edge', () => {
  for (const id of [49, 54]) { const F = world({ id, floor: (x, z) => z > 1.2 ? NaN : 0 }); play(F, id, 300); assert.ok(F.player.z <= 1.3, id + ' z ' + F.player.z); assert.ok(Number.isFinite(F.player.y)); }
});
test('50 needs no shield, bounces with your rank and comes back; 51 needs a weapon you hit with yourself', () => {
  for (const rank of [1, 4]) { const F = world({ id: 50, rank }), all = play(F, 50, 300); assert.equal(told(all, 50, 'pulse').length, Math.min(3, SPELLS[50].targets[rank - 1])); assert.equal(told(all, 50, 'land').length, 1); assert.equal(F.hero.thrown, false); }
  for (const [id, stats] of [[51, { family: 'staff' }], [51, { family: 'bow' }], [51, { family: 'book' }]]) { const F = world({ id, stats }), all = play(F, id, 30); assert.ok(!all.some(e => e.type === 'cast'), id + JSON.stringify(stats)); assert.equal(F.hero.charge[id], 400); }
  assert.ok(play(world({ id: 50, stats: { shield: false } }), 50, 30).some(e => e.type === 'cast'), 'it is made of light: everybody throws it');
});
test('51 lets you walk on while you turn', () => { const F = world({ id: 51, at: [[0, 9]] }); play(F, 51, 90, () => {}, { x: 1, z: 0 }); const G = world({ id: 47, at: [[0, 3]] }); play(G, 47, 90, () => {}, { x: 1, z: 0 }); assert.equal(paceOfAction(F) > .5, true); assert.equal(paceOfAction(G) < .1, true); });
const paceOfAction = F => F.hero.action?.pace ?? 1;
test('52 makes your blows longer and stronger, and is over by itself', () => {
  const far = [[0, 3.6]], hit = on => { const F = world({ id: 52, at: far, still: true }); play(F, 52, 40, () => {}, on ? {} : { skill: 0 }); const was = F.enemies[0].hp; for (let i = 0; i < 40; i++) F.step({ attack: i === 0, assist: 0, move: Math.PI /* no leap (rt_reach.js): only the length of the blade */ }); return [was - F.enemies[0].hp, F]; };
  const [n, F] = hit(true); assert.ok(n > 0, 'reaches 3.6 m'); assert.equal(hit(false)[0], 0); for (let i = 0; i < 600; i++) F.step({}); assert.equal(F.hero.edge, null);
});
test('52 is for every weapon: the four that shoot reach 1.5 m further and their line stays as narrow', () => {
  for (const [family, reach] of [['bow', 10], ['staff', 8], ['book', 7], ['wand', 8]]) {
    const F = world({ id: 52, stats: { family }, at: [[0, 3], [0, reach + 1.2], [1.6, 3]], still: true }), all = play(F, 52, 40); assert.ok(all.some(e => e.type === 'cast' && e.skill === 52), family); assert.ok(F.hero.edge, family);
    const long = preview(F, 0, 0, 1); F.hero.edge = null; const was = preview(F, 0, 0, 1); assert.equal(+(long.range - was.range).toFixed(3), 1.5, family); assert.equal(long.width, was.width, family); assert.equal(was.range, reach);
  }
});
const KIND = ['sword', 'greatsword', 'katana', 'dual', 'spear', 'hammer', 'gauntlets', 'staff', 'wand', 'book', 'bow'];
const wears = family => statsOf({ level: 30, xp: 0, gear: { weapon: family + '3' }, skills: [52, 1, 16], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false });
const work = (stats, at, rank = 1, aim = 0, plain = false) => { // what the whole time of the spell does to each of them, blow after blow, everybody held in place
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed: 7, enemies: at.map(([x, z], i) => ({ species: 'geodor', id: 'e' + i, level: 30, x, y: 0, z, yaw: Math.PI, stationary: true })), stats: { ...stats, crit: 0, perk: null, hp: 1e6, ranks: { 52: rank } } });
  const hold = () => { F.enemies.forEach((e, i) => { [e.x, e.z] = at[i]; e.vx = e.vz = 0; e.stun = 9; e.action = null; }); F.player.x = F.player.z = F.player.vx = F.player.vz = 0; }, lock = () => { F.target = F.enemies[aim]; };
  for (const e of F.enemies) e.hp = e.max = 1e7; F.hero.charge[52] = 9999; for (let i = 0; !F.hero.edge && i < 60; i++) { F.step({ skill: i ? 0 : 52, aim: 0 }); hold(); } assert.ok(F.hero.edge); if (plain) F.hero.edge.harder = 1; // the very same blows, only not stronger
  const was = F.enemies.map(e => e.hp); for (let i = 0; i < SPELLS[52].lasts[rank - 1] - 1; i++) { lock(); F.step({ attack: true, aim: 0 }); hold(); } return F.enemies.map((e, i) => was[i] - e.hp);
};
test('52 does as much to one single foe with every weapon in its whole time, to about a tenth', () => {
  for (const rank of [1, 2, 3, 4]) { const all = KIND.map(k => work(wears(k), [[0, 2]], rank)[0]), mean = all.reduce((a, b) => a + b) / all.length; for (const [i, v] of all.entries()) assert.ok(Math.abs(v / mean - 1) < .13 /* twin blades are 8 to 12 % above it: they strike faster, also without the spell */, `${KIND[i]} ${v} against ${mean}`);
    for (const k of KIND) { const x = work(wears(k), [[0, 2]], rank)[0] / work(wears(k), [[0, 2]], rank, 0, true)[0], full = SPELLS[52].harder[rank - 1]; assert.ok(x <= full + .02 && x > full - (k === 'staff' ? .25 /* its own spark is not doubled */ : .02), `${k}: ${x} times, not ${full}`); } }
});
test('52 with every weapon: the one you aim at gets it all, also behind another, and everybody else a plain blow of that weapon, never less', () => {
  const part = Math.max(SPELLS[52].others, 1 / SPELLS[52].harder[0]); for (const family of KIND) for (const aim of [0, 1]) { if (aim && !['bow', 'staff', 'book', 'wand'].includes(family)) continue;
    const got = work({ ...wears('sword'), family }, [[0, 2], [.3, 3]], 1, aim), plain = work({ ...wears('sword'), family }, [[0, 2], [.3, 3]], 1, aim, true), k = got[1 - aim] / got[aim]; for (const i of [0, 1]) assert.ok(got[i] >= plain[i] * .99, `${family} ${aim}: ${got} is weaker than without the spell, ${plain}`); if (family === 'wand') assert.ok(k > 0 && k <= part + .01, `${family} ${got}`); /* only its great bolt goes through */ else if (family === 'staff') assert.ok(k > part - .02 && k < part + .12, `${family} ${got}`); /* and its own spark that jumps over, as without the spell */ else assert.ok(Math.abs(k - part) < .02, `${family} ${aim}: ${got}`); }
});
test('53 Blue River goes through everybody on its road and not through who stands beside it', () => {
  const F = world({ id: 53, at: [[0, 3], [0, 7], [6, 3]], still: true }), all = play(F, 53, 140);
  assert.ok(lost(F.enemies[0]) > 0 && lost(F.enemies[1]) > 0); assert.equal(lost(F.enemies[2]), 0); assert.equal(told(all, 53, 'pulse').length, 5); assert.equal(told(all, 53, 'peak').length, 1);
});
test('53 carries them along and puts them down again', () => {
  const F = world({ id: 53, at: [[0, 3]] }); let high = 0, at = null; const all = play(F, 53, 140, F => { const e = F.enemies[0]; high = Math.max(high, e.lift || 0); if (e.lift > 0 && at === null) at = Math.hypot(e.x, e.z); }), e = F.enemies[0];
  assert.ok(Math.hypot(e.x, e.z) - at > 1.8, 'carried ' + (Math.hypot(e.x, e.z) - at)); assert.ok(high > .4 && !(e.lift > 0), 'up and down again'); assert.equal(told(all, 53, 'land').length, 1);
});
test('53 is an ultimate like the others: three can wait, as many points as they, as strong for one body; it never runs past the one you mean, takes nobody over an edge and moves no giant', () => {
  const s = SPELLS[53]; assert.equal(s.class, 'ultimate'); assert.equal(needOf(53), CHARGE.ultimate.need); assert.equal(storeOf(53), 3); assert.ok(s.busy / 60 > 1.8 && s.busy / 60 < 2.4);
  for (let r = 0; r < 4; r++) { const all = s.power[r] * (s.beats - 1) + s.last[r]; assert.ok(Math.abs(all - SPELLS[47].power[r]) < 2, 'rank ' + (r + 1) + ' ' + all); }
  const B = world({ id: 53, at: [[3, -4]] }); play(B, 53, 140); assert.ok(lost(B.enemies[0]) > 0, 'it turns to who is there');
  const E = world({ id: 53, at: [[0, 3]], floor: (x, z) => z > 4 ? NaN : 0 }); play(E, 53, 140); assert.ok(E.enemies[0].z <= 4 && Number.isFinite(E.enemies[0].y)); assert.ok(lost(E.enemies[0]) > 0);
  const G = world({ id: 53, at: [[0, 4]], boss: 'nian', still: true }), z = G.enemies[0].z; play(G, 53, 140); assert.ok(lost(G.enemies[0]) > 0); assert.equal(G.enemies[0].z, z); assert.ok(!(G.enemies[0].lift > 0) && !G.enemies[0].down);
});
test('53 was no ultimate before: who has it keeps it, in the hand and in every saved set, and what was charged still counts; beside an ultimate that stands before it another spell plays, and it stays yours', () => {
  assert.equal(opensAt(53), 5); assert.ok(ownsSpell({ level: 5 }, 53)); assert.ok(!ownsSpell({ level: 4 }, 53));
  assert.deepEqual(playSet([53, 38, 1, 16], 5), [53, 38, 1, 16]); { const out = playSet([47, 53, 38, 1], 12); assert.equal(out[0], 47); assert.ok(!out.includes(53) && out.length === 4); } // at most one ultimate: one-ultimate.test.mjs
  const h = heroOf({}); Object.assign(h, { level: 12, skills: [53, 47, 38, 1], uses: { 53: 20 } }); assert.equal(statsOf(h).skills[0], 53); assert.ok(!statsOf(h).skills.includes(47)); assert.deepEqual(h.skills, [53, 47, 38, 1]); assert.equal(statsOf(h).ranks[53], 4);
  for (const [had, now] of [[1, CHARGE.ultimate.need], [.5, CHARGE.ultimate.need / 2], [0, 0]]) { const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, ground: true }, floor: () => 0, enemies: [{ species: 'dakko', id: 'e', level: 1, x: 0, y: 0, z: 3 }], stats: { skills: [53], ranks: {} }, charge: { 53: had } }); assert.ok(Math.abs(F.hero.charge[53] - now) < .01, had + ' ' + F.hero.charge[53]); }
});
test('54 brings you to the one you look at and bursts there', () => { const F = world({ id: 54, at: [[0, 7], [1.5, 7.5], [0, -6]] }), all = play(F, 54, 120); assert.equal(told(all, 54, 'peak').length, 1); assert.ok(F.player.z > 4); assert.ok(lost(F.enemies[0]) > lost(F.enemies[1]) && lost(F.enemies[1]) > 0); assert.equal(lost(F.enemies[2]), 0); });
test('no spell of these gives another way on the server, also while you walk, dodge and hit', () => {
  for (let id = 47; id <= 54; id++) { const run = make => { const F = world({ id, rank: 3, make }); for (let i = 0; i < 700; i++) F.step({ skill: i % 260 ? 0 : id, attack: i % 31 === 0, dodge: i % 97 === 0, x: Math.round(i / 50) % 3 - 1, z: Math.round(i / 70) % 3 - 1 }); return JSON.stringify([F.hero.hp, F.hero.charge, F.player, F.enemies.map(e => [e.hp, e.x, e.y, e.z, e.lift])]); }; assert.equal(run(createCombat), run(server.createCombat), 'spell ' + id); }
});
test('each of the eight has a picture, a pose, a sound and a sign of its own', () => {
  const seen = PICTURES.flatMap(p => p.ids), heard = SOUNDS.flatMap(s => s.ids);
  for (let id = 47; id <= 54; id++) assert.ok(seen.includes(id) && heard.includes(id) && POSE[id] && MORE_ART[id]?.length === 2, 'spell ' + id); assert.ok(BONES[47] && BONES[49] && BONES[51]);
});
test('53 sounds as recorded once the file is there, and as made before that or without it', async () => {
  const { createSpellSound } = await import('../../web/sky/combat/sound_spells.js');
  for (const good of [true, false]) {
    const heard = [], knob = () => ({ value: 1, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
    const part = () => new Proxy({ connect() {}, disconnect() {}, start() { heard.push(this.buffer); }, stop() {} }, { get: (o, k) => k in o ? o[k] : (o[k] = knob()) });
    const ctx = { currentTime: 0, sampleRate: 32000, destination: {}, createGain: part, createBufferSource: part, createDynamicsCompressor: part, createBiquadFilter: part, createStereoPanner: part,
      createBuffer: (c, n) => { const d = new Float32Array(n); return { made: true, duration: n / 32000, getChannelData: () => d }; }, decodeAudioData: async () => ({ taken: true, duration: 3 }) };
    const urls = [], sound = createSpellSound({ tap: { ctx, loud: true, out: part(), bus: part(), master: part() } }, { get: async u => { urls.push(u); if (!good) throw new Error('no line'); return new ArrayBuffer(8); } });
    const F = { stats: { skills: [53] }, hero: { action: null, hp: 9 }, player: { x: 0, y: 0, z: 0 }, enemies: [], events: [] }, cast = { type: 'spell', skill: 53, stage: 'start' };
    for (let i = 0; i < 6; i++) { sound.update(F, .016, []); await new Promise(r => setTimeout(r)); }
    sound.update(F, .016, [cast]); assert.equal(heard.length, 1); assert.ok(good ? heard[0].taken : heard[0].made); assert.ok(urls.every(u => u.endsWith('assets/spell/river.mp3'))); assert.ok(urls.length >= 1);
  }
});
