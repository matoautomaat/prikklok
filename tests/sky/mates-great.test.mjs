// The great spells of a friend 8, 37, 47, 48, 49 and 53 as the others see them (echo/mates_great.js), without a screen. What he does comes out of the real rules and goes over the line as the real
// line does it (mates_say.js: a pulse at most every 200 ms), so what the line leaves out is left out here too.
//   node --test tests/sky/mates-great.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
const paper = new Proxy({}, { get: (o, k) => o[k] ?? (k === 'canvas' ? null : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: (o, k, v) => (o[k] = v, true) });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => paper }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }) };
const { createGreat, AT, WAIT } = await import('../../web/sky/echo/mates_great.js');
const { createCombat } = await import('../../web/sky/combat/rules.js');
const { SPELLS } = await import('../../web/sky/echo/rules/spells.js');
const { packEvent, unpackEvent } = await import('../../web/sky/echo/mates_say.js');
const K = 1 / 60, IDS = [8, 37, 47, 48, 49, 53], KEEP = new Set([8, 37, 48]);

function cast(id, rank = 2) { // -> [[tick, what he says]], and where his animals are on every tick
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, enemies: [[0, 2.4], [1.4, 3], [-1.6, 3.4]].map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI })), stats: { hp: 1000, crit: 0, skills: [id], ranks: { [id]: rank } } });
  for (const e of F.enemies) { e.hp = e.max = 9000; e.rest = 999; } F.hero.charge[id] = 400; const said = [], where = [], last = {};
  for (let i = 0; i < 300; i++) { F.step({ skill: i ? 0 : id }); for (const e of F.events) if (e.type === 'spell') { const key = e.skill + e.stage, now = i * 1000 / 60; if (now - (last[key] ?? -1e9) < (e.stage === 'pulse' ? 200 : 40)) continue; last[key] = now; const q = e.at || e; let m = 0; for (const t of e.targets || []) m |= 1 << +t.slice(1); said.push([i, unpackEvent(packEvent('spell', now, -1, { skill: id, rank: e.rank, stage: e.stage, yaw: e.yaw || 0, x: q.x, y: q.y, z: q.z, targets: m }))]); }
    where.push({ me: { x: F.player.x, y: F.player.y, z: F.player.z }, foes: F.enemies.map((e, i) => ({ i, id: e.species, boss: false, seen: true, life: 1, x: e.x, y: e.y, z: e.z, lift: e.lift || 0 })) }); }
  return { said, where };
}
function stage() {
  const camera = new T.PerspectiveCamera(50, 844 / 390, .1, 300), scene = new T.Scene(); camera.position.set(0, 4, -10); camera.lookAt(0, 1, 3); camera.updateMatrixWorld(); const G = createGreat({ scene, camera }, () => 0, () => true);
  const friend = () => ({ x: 0, y: 0, z: 0, X: { yaw: 0 }, fight: { foes: [], over: null }, c: { bones: null, root: { parent: { visible: true } } } });
  for (const k of ['on', 'body', 'kit']) Object.defineProperty(G, k, { get: () => G.all[0]?.[k] ?? null });
  return { G, scene, friend, marks: () => G.kit?.marks || 0, mesh: n => scene.children.some(m => m.name === n && m.visible),
    play(F, C, { from = 0, to = 300, skip = () => false, each = () => {} } = {}) { for (let i = from; i < to; i++) { const at = C.where[Math.min(i, C.where.length - 1)]; Object.assign(F, at.me); F.fight.foes = at.foes; for (const [n, e] of C.said) if (n === i && !skip(e)) G.event(F, e, at.foes, 'lan'); G.draw(K, () => true, true); each(i); } } };
}
for (const id of IDS) test(`${id}: from his call to its end the very picture he sees, and nothing is left behind`, () => {
  const s = stage(), F = s.friend(), C = cast(id), seen = [], body = [], blow = AT[id].at(-1)[1], own = { 8: 'spell-rocks', 37: 'spell-swords', 48: 'spell-dragon' }[id]; assert.ok(C.said.some(([, e]) => e.stage === 'peak' || e.stage === 'land'), 'the rules did nothing');
  s.play(F, C, { each: i => { seen[i] = s.marks(); if (own) body[i] = s.mesh(own); } }); assert.ok(Math.max(...seen.slice(5, blow)) > 10, 'nothing before the blow'); assert.ok(Math.max(...seen.slice(blow, blow + 20)) > 20, 'no blow'); if (own) assert.ok(body.filter(Boolean).length > 15, 'without its ' + own); assert.equal(!!own, KEEP.has(id));
  s.play(F, { said: [], where: C.where }, { from: 300, to: 540 }); assert.equal(s.G.on, null, 'it stands for ever'); assert.equal(s.scene.children.filter(m => m.visible).length, 0); s.G.dispose(); assert.equal(s.scene.children.length, 0, 'something stays behind');
});
test('48: the dragon goes once round him and then through every one of them, close to where the rules had it', () => {
  const s = stage(), F = s.friend(), C = cast(48), met = new Set(); let round = 0, was = null; s.play(F, C, { each: i => { const q = s.G.on?.field; if (!q) return; if (q.beat <= q.coil) { const a = Math.atan2(q.x - F.x, q.z - F.z); if (was !== null) round += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; } else for (const f of F.fight.foes) if (Math.hypot(f.x - q.x, f.z - q.z) < 1.3) met.add(f.i); } });
  assert.ok(round > 5.5, 'round him: ' + round); assert.equal(met.size, 3); s.G.dispose();
});
test('48: a wall in its way, or his last word lost: the dragon goes', () => {
  const C = cast(48), a = stage(), F = a.friend(); a.play(F, C, { skip: e => e.stage === 'end' }); a.play(F, { said: [], where: C.where }, { from: 300, to: 480 }); assert.equal(a.G.on, null); a.G.dispose();
  const camera = new T.PerspectiveCamera(50, 2, .1, 300), scene = new T.Scene(), G = createGreat({ scene, camera }, () => 0, (p, q) => q.z < 2), E = a.friend(); for (let i = 0; i < 130; i++) { for (const [n, e] of C.said) if (n === i && e.stage !== 'end') G.event(E, e, C.where[i].foes, 'lan'); E.fight.foes = C.where[i].foes; G.draw(K, () => true, true); } assert.equal(G.all[0].on.field, null, 'through the wall'); G.dispose();
});
test('49: all eight strokes, though the line says every second one; 47: every one of them comes down', () => {
  const s = stage(), F = s.friend(), C = cast(49); assert.ok(C.said.filter(([, e]) => e.stage === 'pulse').length < 8); let n = 0; s.play(F, C, { to: AT[49].at(-1)[1], each: () => { n = Math.max(n, s.G.on.n); } }); assert.ok(n >= 7 && n <= SPELLS[49].strokes, 'strokes: ' + n); s.G.dispose();
  const q = stage(), E = q.friend(), D = cast(47); assert.equal(D.said.filter(([, e]) => e.stage === 'land').length, 1); let marks = 0; q.play(E, D, { to: 125, each: i => { if (i === 119) marks = q.marks(); } }); assert.equal(q.G.body.enemies.length, 3); assert.ok(q.marks() > marks); q.G.dispose();
});
for (const id of IDS) test(`${id}: before a beat that counts it waits for him, and not for ever; broken off, beaten, too far or a film: it goes`, () => {
  const s = stage(), F = s.friend(), C = cast(id), blow = AT[id].at(-1), late = { skip: e => e.stage === blow[0] || e.stage === 'land' || e.stage === 'end' }; s.play(F, C, { ...late, to: blow[1] + 40 }); assert.ok(s.G.on && !s.G.on.blow, 'it struck before he did'); assert.ok((s.G.body.t - s.G.on.t0) / K < blow[1]);
  s.play(F, { said: [], where: C.where }, { to: WAIT * 60 + 5 }); assert.equal(s.G.on, null, 'it waits for ever'); const go = () => { s.play(F, C, { to: 12 }); assert.ok(s.G.on); };
  go(); s.G.event(F, { skill: id, rank: 2, stage: 'break', yaw: 0, x: 0, y: 0, z: 0, targets: 0 }, F.fight.foes, 'lan'); s.play(F, { said: [], where: C.where }, { to: 40 }); assert.equal(s.G.on, null, 'broken off');
  go(); F.fight.over = 'lose'; s.G.draw(K, () => true, true); assert.equal(s.G.on, null); F.fight.over = null; go(); s.G.draw(K, () => false, true); assert.equal(s.G.on, null); go(); F.film = {}; s.G.draw(K, () => true, true); assert.equal(s.G.on, null); F.film = null; go(); s.G.drop(F); assert.equal(s.G.on, null); assert.equal(s.scene.children.filter(m => m.visible).length, 0); s.G.dispose();
});
test('two friends at the same moment: both are seen, each its own; the third one gets the rings, and so does every other spell', () => {
  const s = stage(), F = s.friend(), E = s.friend(), H = s.friend(), A = cast(48), B = cast(8), e = (skill, stage) => ({ skill, stage, rank: 1, yaw: 0, x: 0, y: 0, z: 0, targets: 0 }); let both = 0;
  for (let i = 0; i < 300; i++) { for (const [q, C] of [[F, A], [E, B]]) { q.fight.foes = C.where[i].foes; for (const [n, e] of C.said) if (n === i) assert.equal(s.G.event(q, e, C.where[i].foes, 'lan'), true, 'lost ' + e.stage); } if (i === 20) { assert.equal(s.G.event(H, e(37, 'wind'), [], 'lan'), false); assert.equal(s.G.event(H, e(37, 'pulse'), [], 'lan'), false); assert.equal(s.G.count, 2); } s.G.draw(K, () => true, true); if (s.mesh('spell-dragon') && s.mesh('spell-rocks')) both++; }
  assert.ok(both > 5, 'never both: ' + both); assert.equal(s.G.event(H, e(9, 'start'), [], 'lan'), false); for (let i = 0; i < 240; i++) s.G.draw(K, () => true, true); assert.equal(s.G.count, 0); assert.equal(s.scene.children.filter(m => m.visible).length, 0); s.G.dispose(); assert.equal(s.scene.children.length, 0);
});
test('while a friend fills the whole field (64, 65) there is room for one, and who was already there goes on', () => {
  let room = 2; const G = createGreat({ scene: new T.Scene(), camera: new T.PerspectiveCamera(50, 2, .1, 300) }, () => 0, () => true, () => null, () => room), s = stage(), F = s.friend(), E = s.friend(), e = (skill, stage) => ({ skill, stage, rank: 1, yaw: 0, x: 0, y: 0, z: 0, targets: 0 });
  assert.equal(G.event(F, e(48, 'wind'), [], 'lan'), true); room = 1; assert.equal(G.event(E, e(8, 'wind'), [], 'lan'), false); assert.equal(G.event(F, e(48, 'pulse'), [], 'lan'), true); G.drop(F); assert.equal(G.event(E, e(8, 'wind'), [], 'lan'), true); G.dispose(); s.G.dispose();
});
