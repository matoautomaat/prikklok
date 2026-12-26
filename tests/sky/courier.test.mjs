// 59 Iron Courier: one van that stands up, fights beside you for a while with its cannon, and drives off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, classOf } from '../../web/sky/echo/rules/spells.js';
import { paceOf } from '../../web/sky/combat/rt_spells.js';
import { WHEN, CLICKS } from '../../web/sky/combat/courier_body.js';
import { between } from '../../web/sky/combat/fight_lens.js';
import { under } from '../../web/sky/combat/rt_does_courier.js';
import { createCouriers, LONGEST } from '../../web/sky/echo/mates_courier.js';

const S = SPELLS[59], ALL = 1500;
const world = ({ rank = 1, at = [[0, 4]], make = createCombat, floor = () => 0, visible, boss, hp = 5e4 } = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss ? { boss: 'nian', species: 'nian' } : {}) })),
    stats: { hp: 1000, crit: 0, skills: [59], ranks: { 59: rank } } });
  for (const e of F.enemies) { e.hp = e.max = hp; e.rest = 9999; } F.hero.hp = 600; F.hero.charge[59] = 400; return F;
};
const play = (F, n = ALL, input = i => ({ skill: i ? 0 : 59 }), each = () => {}) => { const all = []; for (let i = 0; i < n; i++) { F.step(input(i)); all.push(...F.events.filter(e => e.type === 'spell' && e.skill === 59).map(e => ({ ...e, tick: i }))); each(F, i); } return all; };

test('an ultimate for everybody: one machine at a time, 12 to 16.5 seconds of fighting, three shells to end with, and then it goes', () => {
  assert.equal(classOf(59), 'ultimate'); 
  for (const rank of [1, 2, 3, 4]) {
    const F = world({ rank }), all = play(F, ALL, i => ({ skill: 59 }), F => { F.hero.charge[59] = F.hero.courier ? 400 : 0; });
    assert.equal(all.filter(e => e.stage === 'start').length, 1, 'only one'); const end = all.find(e => e.stage === 'end'), free = all[0].tick + S.free;
    const long = (end.tick - free) / 60; assert.ok(long >= S.lasts[rank - 1] / 60 - .2 && long <= S.lasts[rank - 1] / 60 + 2.4, 'rank ' + rank + ': ' + long);
    assert.equal(F.hero.courier, null); const fired = all.filter(e => e.stage === 'pulse' && e.n); assert.equal(fired.filter(e => e.n < 0).length, 3); assert.ok(fired.length >= 3 + S.lasts[rank - 1] / S.every - 3, fired.length + ' shots');
    assert.equal(all.filter(e => e.stage === 'land').length, fired.length, 'every shell comes down');
  }
});
test('it stands in no list of the fight, nothing of it touches you, and you are free after the scene', () => {
  const F = world({ at: [[0, 3], [1.5, 4], [-2, 4]] }), n = F.enemies.length, c = F.companions.length, hp = F.hero.hp; let still = 0;
  play(F, ALL, i => ({ skill: i ? 0 : 59, x: i > 260 ? .8 : 0, z: 0, move: i > 260 ? Math.PI / 2 : undefined }), (F, i) => { assert.equal(F.enemies.length, n); assert.equal(F.companions.length, c); if (i === S.busy + 4) assert.ok(!F.hero.action); if (i > 300 && i < 360) still = Math.max(still, paceOf(F.hero)); });
  assert.ok(F.hero.hp >= hp, 'no blow for you'); assert.equal(still, 1, 'you walk on: ' + still);
});
test('who stands on its road is pushed aside once, the roar makes them reel, and it never leaves the ground or goes through a wall', () => {
  const floor = (x, z) => x > 9 ? NaN : x * .2, F = world({ at: [[0, 3.4], [1, 4]], floor, visible: (a, b) => a.x < 9 && b.x < 9 }); let far = 0;
  const all = play(F, ALL, undefined, (F, i) => { const p = F.hero.courier?.p; if (p && i > S.post + 9) { assert.ok(Number.isFinite(p.y)); far = Math.max(far, p.x); assert.ok(Math.abs(p.y - p.x * .2) < .6, 'on the slope ' + p.y + ' ' + p.x * .2); } });
  assert.ok(far <= 9.1, 'not through the wall: ' + far); assert.ok(all.find(e => e.what === 'roar').targets.length >= 1);
});
test('beaten in the middle of it: no more shells and nothing moves on; the picture lets it drive off by itself', () => {
  const F = world({ hp: 40 }), all = play(F, 900); assert.equal(F.result, 'win'); const last = all.at(-1)?.tick ?? 0; assert.ok(last < 700); assert.ok(!F.hero.courier || !F.hero.courier.gone);
});
test('the service plays exactly the same fight', () => {
  for (const o of [{}, { rank: 4, at: [[0, 3], [2, 5], [-3, 6]] }, { boss: true, at: [[0, 6]] }]) { const run = make => { const F = world({ ...o, make }), all = play(F); return JSON.stringify([all.map(e => [e.tick, e.stage, e.n, e.what, e.at, e.targets]), F.enemies.map(e => [e.hp, e.x, e.z])]); }; assert.equal(run(createCombat), run(server.createCombat)); }
});
test('every part has its own time, from the ground up, and arrives; small enough for a phone', () => {
  const l = Object.values(WHEN); for (const [a, b] of l) assert.ok(a >= 0 && b > a && b <= 1); assert.ok(new Set(l.map(w => w[0])).size > 9, 'not all at once'); assert.ok(WHEN.foot[1] < WHEN.head[0], 'feet before the head'); assert.ok(CLICKS.length > 8);
  assert.ok(statSync(new URL('../../web/sky/assets/courier.pack', import.meta.url)).size <= 150000);
});
test('the lens counts it when it stands before you, and not when it stands beside or behind what you see', () => {
  const eye = { x: 0, y: 4, z: -7 }, me = { x: 0, y: 0, z: 0 }; assert.ok(between(eye, me, { x: 0, y: 0, z: -3 }) > .9); assert.equal(between(eye, me, { x: 4, y: 0, z: -3 }), 0); assert.equal(between(eye, me, { x: 0, y: 0, z: 3 }), 0);
});
test('a friend sees it come, fight and go, two at most, and nothing stays', () => {
  const made = [], fake = () => { const B = { warm() {}, show(s) { B.s = s; for (const k in s) if (typeof s[k] === 'number') assert.ok(Number.isFinite(s[k]), k); return true; }, hide() { B.s = null; }, at: (n, o, x = 0, y = 0, z = 0) => o.set(x, y + 2, z), dispose() { B.gone = true; } }; made.push(B); return B; };
  const ink = { stroke() {}, loop() {} }, M = createCouriers({ camera: { position: { x: 0, y: 3, z: -20 } } }, ink, fake), friends = [1, 2, 3].map(() => ({ fight: { over: false } })), foe = { x: 0, y: 0, z: 4 };
  const F = world({ at: [[0, 4], [2, 5]] }); let most = 0, forms = new Set();
  for (let i = 0; i < 1400; i++) { F.step({ skill: i ? 0 : 59 }); for (const e of F.events) if (e.type === 'spell' && e.skill === 59) for (const f of friends) M.event(f, { stage: e.stage, yaw: e.yaw, x: (e.at || e).x, y: (e.at || e).y, z: (e.at || e).z, targets: e.targets.length }, foe); M.draw(1 / 60, () => true, true); most = Math.max(most, M.all.size); const s = made[0]?.s; if (s) forms.add(s.form === 0 ? 'van' : s.form === 1 ? 'figure' : 'between'); }
  assert.equal(most, 2); assert.equal(forms.size, 3); assert.equal(M.all.size, 0, 'gone'); assert.ok(made.every(B => B.gone));
  M.event(friends[0], { stage: 'start', yaw: 0, x: 0, y: 0, z: 0, targets: 0 }, foe); for (let i = 0; i < (LONGEST + 4) * 60; i++) M.draw(1 / 60, () => true, true); assert.equal(M.all.size, 0, 'also when nobody told us');
});
test('in a cave, a passage of three metres: it stays between the walls, still fires, and leaves in time', () => {
  const inside = (x, z) => Math.abs(x) < 1.5 && z > -5 && z < 14, floor = (x, z) => inside(x, z) ? 0 : NaN;
  const F = world({ at: [[0, 4], [.6, 6]], floor, visible: (a, b) => inside(a.x, a.z) && inside(b.x, b.z) }); let out = 0;
  const all = play(F, ALL, undefined, F => { const m = F.hero.courier; if (m && !(inside(m.p.x, m.p.z) && Number.isFinite(m.p.y))) out++; });
  assert.equal(out, 0, 'never in the rock'); assert.ok(all.filter(e => e.stage === 'land').length >= 4, 'it still helps'); assert.ok(all.some(e => e.stage === 'end')); assert.equal(F.hero.courier, null);
});
test('beside Mirror Self: your copy never calls a second machine, and nothing of yours is done twice', () => {
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [{ species: 'dakko', id: 'e', level: 1, x: 0, y: 0, z: 4, yaw: Math.PI }], stats: { hp: 1000, crit: 0, skills: [55, 59], ranks: { 55: 4, 59: 1 } } });
  const e = F.enemies[0]; e.hp = e.max = 5e4; e.rest = 9999; F.hero.charge[55] = F.hero.charge[59] = 400; let starts = 0, ends = 0, twice = 0, both = 0;
  for (let i = 0; i < 1700; i++) { F.step({ skill: i === 0 ? 55 : i > 70 && !starts ? 59 : 0 }); if (F.hero.mirror && F.hero.courier) both++; for (const q of F.events) { const v = q.type === 'mirror' ? q.ev : q; if (v?.type !== 'spell' || v.skill !== 59) continue; if (q.type === 'mirror') twice++; if (v.stage === 'start') starts++; if (v.stage === 'end') ends++; } }
  assert.ok(both > 60, 'they are there together'); assert.equal(starts, 1); assert.equal(ends, 1); assert.equal(twice, 0);
});
test('the change and the roar: seen whole and from the front, with nobody between the lens and the machine, beside a giant and in a group', async () => {
  const { shot, gap, FILM, BIG } = await import('../../web/sky/combat/spell_scene.js'), { road } = await import('../../web/sky/combat/rt_does_courier.js');
  assert.ok(BIG[59].at(-1)[0] === FILM[59].at(-1)[0]); const TAU = Math.PI * 2; 
  const stand = list => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: list.map(([species, x, z], i) => ({ species, id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(species === 'nian' ? { boss: 'nian' } : {}) })), stats: { hp: 1000, crit: 0, skills: [59], ranks: { 59: 1 } } });
  const look = (F, yaw, aspect, giant) => { const r = road(F, yaw), v = shot(F, r, null, [], 50, aspect), ex = r.post.x + Math.sin(v.w) * v.far, ez = r.post.z + Math.cos(v.w) * v.far, half = Math.tan(25 * Math.PI / 180), size = giant ? 1.3 : 1, near = v.far - 1.1 * size;
    assert.ok(v.at / near < half * .98 && (4.6 * size - v.at) / near < half * .8, 'feet and head'); assert.ok(4 * size / 2 / near < half * aspect, 'and its width'); const off = Math.abs(Math.atan2(Math.sin(v.w - r.face), Math.cos(v.w - r.face))); return { off, r }; };
  for (const aspect of [844 / 390, 390 / 844]) {
    for (const d of [3, 4, 5.5]) { const F = stand([['nian', 0, d]]), { off, r } = look(F, 0, aspect, true); assert.ok(r.big && Math.hypot(r.post.x, r.post.z - d) > 4.4, 'out of the reach of its body'); assert.ok(off < 1.4, 'its front half, and it turns its face there itself: ' + off); }
    for (let k = 0; k < 8; k++) { const F = stand([0, 1, 2, 3].map(i => ['dakko', Math.sin(k + i * TAU / 4) * 3, Math.cos(k + i * TAU / 4) * 3])); assert.ok(look(F, 0, aspect, false).off < 1.4); }
  }
  // who still comes between them is not drawn while it lasts, and always comes back
  const { createFilm } = await import('../../web/sky/combat/spell_scene.js'), { PerspectiveCamera } = await import('../../web/vendor/three-0.188.0/three-wok.min.js'); let away = 0;
  for (const boss of [true, false]) {
    const F = stand(boss ? [['nian', 0, 4]] : [['dakko', 0, 3], ['dakko', 2, 5]]), camera = new PerspectiveCamera(50, 844 / 390), film = createFilm({ camera, C: null, cam: {} }), e = F.enemies[0]; for (const q of F.enemies) { q.hp = q.max = 5e4; q.rest = 9999; } F.hero.charge[59] = 400;
    for (let i = 0; i < 420; i++) { F.step({ skill: i ? 0 : 59 }); camera.position.set(0, 4, -8); camera.lookAt(0, 1, 0); const m = F.hero.courier; if (m && i > 110 && i < 160) { e.x = m.road.post.x + Math.sin(film.stage) * 4; e.z = m.road.post.z + Math.cos(film.stage) * 4; } // it walks right before the lens
      film.step(F, 1 / 60, false); if (i > 125 && i < 195) { assert.ok(film.hidden.has(e.id), 'gone at ' + i); away++; } if (i < 60 || i > 300) assert.equal(film.hidden.size, 0, 'there at ' + i); }
    assert.equal(film.stage, null);
  }
  assert.ok(away > 100);
});
test('it drives over the one you fight: one clear hit for everybody in its lane, nobody beside it, and nobody of the giants moves', () => {
  const hits = (F, n = S.post + 6) => { const l = []; for (let i = 0; i < n; i++) { const was = F.enemies.map(e => ({ x: e.x, z: e.z })); F.step({ skill: i ? 0 : 59 }); for (const e of F.events) { if (e.type === 'hit' && e.skill === 59) l.push({ i, id: e.to.id, amount: e.amount, tier: e.tier, was: was[F.enemies.indexOf(e.to)], van: { ...F.hero.courier.p } }); if (e.type === 'spell' && e.what === 'bump') l.push({ i, bump: e.targets[0] }); } } return l; };
  for (const at of [[0, 1.6], [0, 4], [3, 3], [-4, 1], [0, 7.5], [0, -4]]) { // one, wherever it stands
    const F = world({ at: [at] }), l = hits(F), h = l.filter(q => q.id); assert.equal(h.length, 1, at.join()); assert.equal(l.filter(q => q.bump).length, 1); assert.equal(h[0].tier, 'heavy', 'a number you see'); assert.equal(h[0].i, l.find(q => q.bump).i); assert.ok(h[0].i > S.in && h[0].i < S.post);
    assert.ok(Math.hypot(h[0].van.x - h[0].was.x, h[0].van.z - h[0].was.z) < 3, 'when it is there'); assert.ok(F.enemies[0].down > 0 || F.enemies[0].fly, 'down'); }
  const P = world({ at: [[0, 3], [1.4, 3.8], [-1.6, 4.2]] }), pack = hits(P).filter(q => q.id); assert.equal(pack.length, 3); assert.equal(new Set(pack.map(q => q.id)).size, 3, 'each once'); assert.ok(pack.find(q => q.id === P.hero.courier.road.prey.id).amount > pack.find(q => q.id !== P.hero.courier.road.prey.id).amount);
  const B = world({ at: [[0, 4], [9, -6], [-9, -7]] }); assert.deepEqual([...new Set(hits(B).filter(q => q.id).map(q => q.id))], ['e0'], 'who stands beside the lane is not touched');
  for (const z of [4, 5.5, 8]) { const G = world({ at: [[0, z]], boss: true }), e = G.enemies[0], h = hits(G).filter(q => q.id); assert.equal(h.length, 1, 'giant at ' + z); assert.ok(e.stagger >= 16, 'it reels: ' + e.stagger); assert.ok(!e.fly && !e.shove && !(e.down > 0), 'it is not thrown'); }
});
test('its lane is the van you see', () => {
  const p = { x: 0, z: 0 }; assert.ok(under(p, 0, { x: 1.3, z: 0 })); assert.ok(!under(p, 0, { x: 1.7, z: 0 })); assert.ok(under(p, 0, { x: 0, z: 2.1 })); assert.ok(!under(p, 0, { x: 0, z: 2.5 })); assert.ok(under(p, Math.PI / 2, { x: 2.1, z: 0 }));
});
test('a friend sees it drive over the one he fights', () => {
  const near = [], made = () => ({ warm() {}, show(s) { if (s.form === 0) near.push([Math.hypot(s.x - 0, s.z - 4), s.y]); return true; }, hide() {}, at: (n, o) => o.set(0, 2, 0), dispose() {} }), ink = { stroke() {}, loop() {} }, M = createCouriers({ camera: { position: { x: 0, y: 3, z: -20 } } }, ink, made), f = { fight: { over: false } }, F = world();
  for (let i = 0; i < S.post + 4; i++) { F.step({ skill: i ? 0 : 59 }); for (const e of F.events) if (e.type === 'spell' && e.skill === 59) M.event(f, { stage: e.stage, yaw: e.yaw, x: e.at.x, y: e.at.y, z: e.at.z, targets: e.targets.length }, { x: 0, y: 0, z: 4 }); M.draw(1 / 60, () => true, true); }
  assert.ok(Math.min(...near.map(q => q[0])) < .8, 'over it'); assert.ok(Math.max(...near.map(q => q[1])) > .2, 'and it jumps up');
});
