// WOLKENTUIN: the battle and the growing up as a show. The real rules and the real creatures (as stand-ins, without their packs)
// play in a world without a picture: what is shown must be what the rules said, nothing may hang, and everything is gone afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '/home/user/prikklok-kin/web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '/home/user/prikklok-kin/web/sky/echo/beasts.js';
import { createBattle } from '/home/user/prikklok-kin/web/sky/echo/rules/battle.js';
import { levelled } from '/home/user/prikklok-kin/web/sky/echo/rules/grow.js';
import { SPECIES, BY_ID } from '/home/user/prikklok-kin/web/sky/echo/rules/species.js';
import { createArena } from '/home/user/prikklok-kin/web/sky/echo/arena.js';
import { createRise } from '/home/user/prikklok-kin/web/sky/echo/rise.js';

const warned = []; console.warn = (...a) => { if (!String(a[0]).startsWith('beasts:')) warned.push(a); };
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} };
const beasts = await createBeasts(look); await Promise.all(SPECIES.map(s => beasts.load(s.id)));
const world = () => ({ scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(40, 844 / 390, 0.1, 400) });
const cr = (id, i, o = {}) => ({ id: 'c' + i, species: id, stage: 1, level: 10, xp: 0, temper: 'brave', hue: 'plain', ...o }), even = l => l.map(c => levelled(c, 10));
const STONE = { id: 's1', area: 'camp', x: 10, y: 2, z: -5, yaw: 0.4, r: 9 }, names = SPECIES.map(s => s.id).filter(i => !(process.env.NO||'').split(',').includes(i));
const pause = () => new Promise(r => setImmediate(r));
// let it run at so many pictures a second; what: a hand that may tap
async function run(o, p, { fps = 30, most = 120, hand = null, w } = {}) { let r = null, t = 0; p.then(v => { r = v; }); await pause(); while (!r && t < most) { t += 1 / fps; o.update(1 / fps, t); beasts.update(1 / fps * (o.pace ?? 1), t, w.camera); hand?.(t); if (!o.on) await pause(); } await pause(); return { r, t }; }

test('three against three: what you see is what the rules say, in 20 to 45 seconds, and nothing stays behind', async () => {
  const times = [];
  for (let n = 0; n < 60; n++) {
    const w = world(), arena = createArena({ w, beasts }), a = even([0, 1, 2].map(i => cr(names[(n * 5 + i * 3) % names.length], i))), b = even([0, 1, 2].map(i => cr(names[(n * 7 + 1 + i * 4) % names.length], 3 + i, { stage: i % 2 }))), was = w.scene.children.length, seen = new Set();
    const { r, t } = await run(arena, arena.play({ stone: STONE, a, b, seed: 100 + n }), { w, hand: () => { for (const x of arena.actors) { seen.add(x.c.id); for (const v of [x.x, x.y, x.z, x.yaw, x.kx]) assert.ok(Number.isFinite(v), `${x.c.species} stands nowhere`); assert.ok(Math.hypot(x.x - STONE.x, x.z - STONE.z) < 16, `${x.c.species} ran off`); } } });
    assert.ok(r, `battle ${n} never ends`); times.push(t); const B = createBattle({ seed: 100 + n, a, b }); while (!B.over) B.step(); assert.equal(r.winner, B.winner); assert.equal(r.acts.length, 0); assert.equal(seen.size, 6);
    assert.equal(arena.on, false); arena.dispose(); assert.ok(w.scene.children.length <= was + 2, 'something stays behind'); assert.equal(w.scene.children.filter(c => c.name.startsWith('beast')).length, 0);
  }
  times.sort((x, y) => x - y); console.log('MED', process.env.NO||'', times[30].toFixed(1), times[0].toFixed(0), times[59].toFixed(0));
});

test('your touch counts: the acts of the show give the same battle again on the server', async () => {
  const w = world(), arena = createArena({ w, beasts }), a = even([cr('vonkel', 0), cr('porsela', 1), cr('bambas', 2)]), b = even([cr('dakko', 3), cr('lumi', 4), cr('vliero', 5)]); let good = 0, tapped = 0;
  const { r } = await run(arena, arena.play({ stone: STONE, a, b, seed: 7 }), { w, hand: () => { const B = arena.battle; if (arena.phase !== 'fight') return; for (let i = 0; i < 3; i++) { const u = B.unit(0, i); if (u.full >= 0 && !u.tap && B.t - u.full >= 9) { const k = arena.tap(i); if (k) tapped++; if (k === 2) good++; } } } });
  assert.ok(tapped >= 1, 'there was nothing to tap'); assert.ok(good >= tapped - 1); const B = createBattle({ seed: 7, a, b }), acts = r.acts.slice(); let n = 0; while (!B.over) { for (const x of acts) if (x[0] === B.t) B.act(0, x[1]); B.step(); if (++n > 9000) break; } assert.equal(B.winner, r.winner); arena.dispose();
});

test('a spar one against one uses the bodies that stand there and leaves them alone', async () => {
  const w = world(), arena = createArena({ w, beasts }), a = [cr('mosso', 0)], b = [cr('zijdra', 1, { stage: 0 })], B0 = beasts.make('mosso', 1), B1 = beasts.make('zijdra', 0); for (const [B, x] of [[B0, 0], [B1, 3]]) { w.scene.add(B.root); B.place(x, 0, 0, 0); }
  const { r, t } = await run(arena, arena.play({ stone: { id: null, area: 'camp', x: 1.5, y: 0, z: 0, yaw: 0, r: 9 }, a, b, seed: 3, bodies: { c0: B0, c1: B1 } }), { w }); assert.ok(r && t < 50, `${t}`);
  assert.equal(B0.root.parent, w.scene); assert.equal(B1.root.parent, w.scene); arena.dispose();
});

test('skip shows only the end, stop is at once, and a second battle starts clean', async () => {
  const w = world(), arena = createArena({ w, beasts }), a = even(['theepo', 'inkra', 'tingel'].map(cr)), b = even(['geodor', 'lumi', 'mosso'].map((s, i) => cr(s, i + 3))); let did = false;
  const one = await run(arena, arena.play({ stone: STONE, a, b, seed: 9 }), { w, hand: t => { if (t > 6 && !did) { did = true; arena.skip(); } } }); const B = createBattle({ seed: 9, a, b }); while (!B.over) B.step(); assert.equal(one.r.winner, B.winner); assert.ok(one.t < 14, `${one.t}`);
  let gone = false; const two = await run(arena, arena.play({ stone: STONE, a, b, seed: 10 }), { w, hand: t => { if (t > 8 && !gone) { gone = true; arena.stop(); } } }); assert.equal(two.r.stopped, true); assert.equal(two.r.winner, null); assert.ok(two.t < 9);
  const three = await run(arena, arena.play({ stone: STONE, a, b, seed: 10 }), { w }); assert.ok(three.r.winner === 0 || three.r.winner === 1); arena.dispose();
});

test('every special move of every kind plays without a fault', async () => {
  for (const s of SPECIES) { const w = world(), arena = createArena({ w, beasts }), o = names.filter(k => k !== s.id), a = even([cr(s.id, 0), cr(s.id, 1), cr(s.id, 2)]), b = even([cr(o[3], 3), cr(o[6], 4), cr(o[9], 5)]); const { r } = await run(arena, arena.play({ stone: STONE, a, b, seed: 21 }), { w, fps: 20 }); assert.ok(r, s.id); arena.dispose(); }
  assert.deepEqual(warned, []);
});

test('growing up: the new shape stands there after about 8 seconds, can be skipped, and the old body is left as it was', async () => {
  for (const s of SPECIES) {
    const w = world(), rise = createRise({ w, beasts }), B = beasts.make(s.id, 0); w.scene.add(B.root); B.place(3, 1, 4, 0.5); let big = 0;
    const { t } = await run(rise, rise.play({ creature: cr(s.id, 0, { stage: 0 }), B, x: 3, y: 1, z: 4 }).then(() => ({})), { w, most: 30, hand: () => { big = Math.max(big, ...w.scene.children.filter(c => c.userData.beast && c.userData.beast !== B && c.visible).map(c => c.userData.beast.stage), 0); } });
    assert.ok(t > 6.5 && t < 11, `${s.id}: ${t.toFixed(1)} s`); assert.equal(big, 1, `${s.id}: no new shape`); assert.equal(B.root.parent, w.scene); assert.equal(rise.on, false); beasts.free(B); rise.dispose(); assert.equal(w.scene.children.filter(c => c.userData.beast).length, 0);
  }
  const w = world(), rise = createRise({ w, beasts }); let did = false; const { t } = await run(rise, rise.play({ creature: cr('lumi', 0, { stage: 0 }), B: null, x: 0, y: 0, z: 0 }).then(() => ({})), { w, most: 30, hand: t => { if (t > 1.5 && !did) { did = true; rise.skip(); } } }); assert.ok(t < 4.5, `skipped in ${t.toFixed(1)}`); rise.dispose(); assert.ok(BY_ID.lumi); assert.deepEqual(warned, []);
});
