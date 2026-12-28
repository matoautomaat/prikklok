// WOLKENTUIN: the animal, the group and the giant that a friend is fighting, on your screen (echo/mates_foes.js). Real fights of combat/rules.js told by mates_say.js,
// the real animals of the isles and real bodies, on a pretend clock and without a graphics card. How it looks is not judged here, and nothing online is touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { floorAt } from '../../web/sky/sim.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createTeller, fightOf, meet, hear, packEvent } from '../../web/sky/echo/mates_say.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { statsOf } from '../../web/sky/echo/rules/hero.js';
import { texts } from '../../web/sky/texts.js';
import { createAlong } from '../../web/sky/echo/mates_along.js';

globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js'), { createFoes, FAR, REST } = await import('../../web/sky/echo/mates_foes.js');
function toon() { const m = new T.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new T.Vector4() } } }; m.clone = toon; return m; }
const NOW = 1.8e12, HERO = { level: 12, xp: 0, gear: { weapon: 'katana3', offhand: 'offhand2', chest: 'chest1' }, skills: [1, 16, 38, 23], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false };
const pen = () => new Proxy({ measureText: s => ({ width: s.length * 20 }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true }), doc = { createElement: () => ({ getContext: pen, width: 0, height: 0 }) };

// your screen, and a friend who fights somewhere on it. fight(L, kind): the animals of the fight
async function rig({ tier = 'high', along = null } = {}) {
  const C = makeCourse({}); poseCourse(C, 0); const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 1.8, 0.1, 500), w = { tier, camera, scene, fx: { burst() {} }, look: {}, renderer: { domElement: { ownerDocument: doc, clientHeight: 800 } } };
  const beasts = await createBeasts({ toon, tier: 'high' }), all = wildsAt(NOW, C.homes); await Promise.all([...new Set([...all.map(q => q.species), 'vonkel', 'mosso', 'geodor', 'inkra', 'nian', 'krakel', 'diepbek', 'donderwiek', 'holle'])].map(s => beasts.load(s)));
  const h = C.homes.find(q => q.area !== 'camp' && all.some(o => o.home === q.id)), me = { x: h.x + 16, y: h.y, z: h.z, vx: 0, vz: 0 }, R = { C, w, me, beasts, scene, camera, t: 0, F: null, kind: 'wild', on: true, show: true, lent: [] };
  const same = { with: true, on: true, folk: [], now: () => NOW + R.t * 1000 }; R.same = same; R.wild = createWild({ C, beasts, me, W: { ev: [], t: 0 }, w, nav: createNav(C), sky: () => ({ phase: 'noon', weather: 'clear' }), same }); R.wild.set(all); same.folk.push({ ...me, pace: 0, still: 9 });
  const S = R.S = createTeller(), P = R.P = { id: 'p1', name: 'An', track: { when: 0 } }; S.wear({ hero: HERO }); S.start(() => R.t * 1000); meet(P, S.hi());
  R.M = createFoes({ along, w, C, me, crowd: () => beasts, wild: () => R.wild, lair: () => ({ lend: (id, on) => R.lent.push([id, on]) }), same, tagged: () => !!R.tagged, ours: id => (R.ours === id ? { at: { x: me.x, y: me.y, z: me.z } } : null) }); R.o = { x: me.x, y: me.y, z: me.z };
  R.fight = (enemies, kind = 'wild', stats = {}) => { R.p = { x: enemies[0].x - 1.5, y: enemies[0].y, z: enemies[0].z, yaw: PI / 2, vx: 0, vz: 0, ground: {} }; R.kind = kind; R.F = createCombat({ player: R.p, enemies, stats: { ...statsOf(HERO), hp: 1e6, ...stats }, seed: 5, floor: (x, z, y) => { const g = floorAt(C, x, z, y + 0.7); return g > -1e8 ? g : y; }, visible: () => true }); R.n = 0; };
  R.step = (dt = 1 / 30) => {
    R.t += dt; const F = R.F; if (F) { for (let k = 0; k < 2 && !F.result; k++) { R.n++; const e = F.target || F.primary, d = Math.hypot(e.x - R.p.x, e.z - R.p.z), far = Math.min(0.1, d - 1.7); if (far > 0) { R.p.x += (e.x - R.p.x) / d * far; R.p.z += (e.z - R.p.z) / d * far; } /* the animals step back now: he walks after them */ F.step({ attack: R.n % 14 === 0, aim: F.target ? Math.atan2(F.target.x - R.p.x, F.target.z - R.p.z) : 0 }); S.watch({ F, kind: R.kind, on: true }); } Object.assign(R.o, { x: R.p.x, y: R.p.y, z: R.p.z }); } else S.watch(null);
    S.tick(250); if (R.on && S.waits && R.t - (R.said || 0) > 0.24) { R.said = R.t; const m = JSON.parse(JSON.stringify(S.show())); S.sent(); hear(P, m, R.t * 1000, 250); }
    P.track.when = R.t * 1000 - 450; const f = R.seen = fightOf(P, R.t * 1000); R.M.see(P, f, R.o); along?.hear(P.id, P.name, f); along?.own(R.mine || null); R.M.draw(dt, R.show, !!R.own); R.wild.update(dt, R.t); beasts.update(dt, R.t, camera); scene.updateMatrixWorld(); for (const b of beasts.live) if (b.body) assert.ok(b.body.frame.boneMatrices.every(Number.isFinite), b.id); return f;
  };
  R.go = (s, look = () => {}) => { for (let i = 0; i < s * 30; i++) { const f = R.step(); if (look(f) === true) return i / 30; } return null; };
  R.one = () => [...R.M.all.values()][0]?.L[0]; R.near = () => { let best = null, d = 1e9; for (const o of R.wild.list.values()) if (o.B?.body && o.fade > 0.9) { const l = Math.hypot(o.b.x - me.x, o.b.z - me.z); if (l < d) { d = l; best = o; } } return best; };
  camera.position.set(me.x, me.y + 4, me.z - 8); camera.lookAt(h.x, h.y, h.z); camera.updateMatrixWorld(); return R;
}
const { PI } = Math, foeOf = o => ({ id: o.wild.id, species: o.wild.species, stage: 0, level: 12, x: o.b.x, y: o.b.y, z: o.b.z, yaw: 0 });
const slow = { attack: 0.01, crit: 0 };

test('the animal of a friend leaves its own life on your screen, winds up, is hit, loses life and dies; it stays away as long as it is away for him, and comes back when he goes', async () => {
  const R = await rig(); R.go(20); const o = R.near(); assert.ok(o, 'an animal in the picture'); const count = R.beasts.count, was = { x: o.b.x, z: o.b.z }; R.fight([foeOf(o)], 'wild', { attack: statsOf(HERO).attack / 2.5 }); // it lasts a little
  assert.ok(R.go(6, () => R.one()?.B?.body && R.one().lent) !== null || R.one()?.lent); assert.ok(o.held && o.lent, 'yours waits'); let q = R.one(); const first = Math.hypot(q.B.root.position.x - was.x, q.B.root.position.z - was.z); assert.ok(first < 2.5, 'it steps out from where it stood: ' + first); assert.equal(q.B.hue, o.wild.hue); assert.equal(q.B.id, o.wild.species);
  const did = new Set(), life = [], apart = [], lunge = []; let both = 0, dying = 0, bars = 0; const real = [];
  R.go(120, f => { q = R.one() || q; if (R.F) real.push({ t: R.t, x: R.F.primary.x, z: R.F.primary.z }); if (!f) return true; if (q.B) { did.add(q.B.what); if (q.B.over) did.add('hit'); if (!q.dead) { life.push(q.bar.life); if (!f.over && !q.off) (q.E.strike ? lunge : apart).push(Math.min(...real.filter(r => r.t > R.t - 1.2).map(r => Math.hypot(r.x - q.B.root.position.x, r.z - q.B.root.position.z)))); } if (q.bar.s.visible) bars++; if (q.dead && R.M.deaths.active) dying++; } if (o.B && o.fade > 0.1 && q.B && !q.off) both++; return false; });
  assert.equal(R.F.result, 'win'); assert.ok(did.has('anticipate'), [...did].join()); assert.ok(did.has('hit')); assert.ok(bars > 30); assert.ok(life[0] > 30 && life.at(-1) < life[0] / 2, life[0] + ' to ' + life.at(-1)); assert.ok(life.every((v, i) => !i || v <= life[i - 1]), 'its life only goes down'); assert.ok(dying > 10, 'it dies: ' + dying); assert.equal(both, 0, 'never two of them'); assert.ok(apart.length > 30 && Math.max(...apart) < 0.5, 'where it stands for him: ' + Math.max(...apart)); assert.ok(lunge.length > 5 && Math.max(...lunge) < 1.2, 'its normal attack steps in, no further: ' + Math.max(...lunge));
  R.F = null; R.go(6); assert.equal(R.M.all.size, 0); assert.ok(R.M.away.has(o.wild.id)); assert.ok(o.lent && !(o.fade > 0.01), 'gone for you too'); assert.ok(R.beasts.count <= count + 2, 'the body is given back'); assert.ok(!R.M.ink || !R.scene.getObjectByName('mate-bar'), 'no bar is left');
  R.M.leave(R.P); R.go(3); assert.ok(!o.lent && !o.held && o.fade > 0.9, 'and it is yours to fight again'); R.M.dispose(); assert.ok(!R.scene.getObjectByName('combat-ribbons'));
});

test('his win did not count and he fights the same one again: you see that fight, and when he walks away it is yours', async () => {
  const R = await rig(); R.go(20); const o = R.near(), f = foeOf(o); R.fight([f]); assert.notEqual(R.go(90, f => f?.over === 'win'), null); R.F = null; R.go(5); assert.ok(o.lent && R.M.away.has(o.wild.id));
  R.fight([f], 'wild', slow); R.go(5); assert.ok(R.one()?.B?.body && !R.one().dead && R.one().bar.s.visible); assert.ok(o.lent && !(o.fade > 0.01), 'never two'); assert.equal(R.M.away.size, 0); R.F = null; R.go(6); assert.ok(!o.lent && !o.held && o.fade > 0.9); R.M.dispose();
});

test('it is away for as long as its visit lasts, and not a second time', async () => {
  const R = await rig(); R.go(20); const o = R.near(); R.fight([foeOf(o)]); assert.notEqual(R.go(90, f => f?.over === 'win'), null); R.F = null; R.go(5); assert.ok(o.lent); const v = R.M.away.get(o.wild.id); assert.ok(v.until > R.same.now() && v.until <= R.same.now() + 7 * 60000 + 6000); R.t += 7.2 * 60; R.go(2); assert.equal(R.M.away.size, 0); assert.ok(!o.lent); R.M.dispose();
});

test('he loses, walks away or falls silent: it goes on living where his stood', async () => {
  for (const how of ['away', 'silent', 'leaves', 'off']) {
    const R = await rig(); R.go(20); const o = R.near(); R.fight([foeOf(o)], 'wild', slow); R.go(8); const q = R.one(); assert.ok(q.B && o.lent, how); const at = { x: q.E.x, z: q.E.z }; if (how === 'away') R.F = null; else if (how === 'silent') R.on = false; else if (how === 'leaves') R.M.leave(R.P); else R.M.clear();
    if (how === 'leaves' || how === 'off') { assert.ok(!o.lent); assert.ok(Math.hypot(o.b.x - at.x, o.b.z - at.z) < 0.3, 'on that spot'); assert.ok(o.fade > 0.9, 'without a gap'); assert.equal(R.M.count, 0); } else { const s = R.go(20, () => !o.lent); assert.ok(s !== null && s < (how === 'silent' ? 14 : 6), how + ' ' + s); R.go(1); assert.ok(!o.held && o.fade > 0.9); } assert.equal(R.M.away.size, 0); R.M.dispose();
  }
});

test('what you have beaten yourself, a group and its strongest: the friend shows them anyway', async () => {
  const R = await rig(); R.go(20); const L = [...R.wild.list.values()].filter(o => o.B), o = L[0], f = foeOf(o); R.wild.take?.(o.wild.id); R.wild.set(wildsAt(NOW, R.C.homes).filter(q => q.id !== o.wild.id)); R.go(3); assert.ok(!R.wild.list.get(o.wild.id)?.B);
  R.fight([{ ...f, pack: 3 }, { ...f, id: 'x.1.7', species: 'mosso', x: f.x + 1.5, pack: 3 }, { ...f, id: 'echo', species: 'geodor', x: f.x + 3, pack: 3 }], 'wild', slow); R.go(4); const S = [...R.M.all.values()][0]; assert.equal(S.L.length, 3); assert.ok(S.L.every(q => q.B?.body)); assert.equal(S.L[0].B.hue, o.wild.hue, 'in its own colour'); assert.ok(S.L[2].B.size < S.L[2].B.tall, 'the Echo is smaller'); assert.ok(S.L.every(q => q.bar.s.visible)); assert.deepEqual(S.L.map(q => q.bar.named), [true, false, false], 'the name stands there once'); R.own = true; R.go(0.2); assert.deepEqual(S.L.map(q => q.bar.s.visible), [true, false, false]); assert.ok(S.L[0].bar.s.material.opacity < 0.5, 'thin while you fight yourself'); R.own = false; R.go(0.2); assert.ok(S.L.every(q => q.bar.s.visible)); R.M.dispose();
});

test('two bars of a group never lie over each other, and his name is not said twice when he stands beside it himself', async () => {
  const R = await rig(); R.go(20); const L = [...R.wild.list.values()].filter(o => o.B), f = foeOf(L[0]); R.camera.position.set(f.x, f.y + 3, f.z - 9); R.camera.lookAt(f.x, f.y, f.z); R.camera.updateMatrixWorld();
  R.fight([{ ...f, pack: 3 }, { ...f, id: 'x.1.7', x: f.x + 0.2, z: f.z + 1.2, pack: 3 }, { ...f, id: 'echo', x: f.x - 0.2, z: f.z + 2.4, pack: 3 }], 'wild', slow); let seen = 0, over = 0, first = 0;
  R.go(14, () => { const S = [...R.M.all.values()][0]; if (!S || S.L.some(q => !q.bar.s.visible)) return; if (++first < 30) return; seen++; R.camera.updateMatrixWorld(); const inv = R.camera.matrixWorldInverse.copy(R.camera.matrixWorld).invert(), l = S.L.map(q => { const v = q.bar.s.position.clone().applyMatrix4(inv), d = -v.z; return { x: v.x / d, y: v.y / d, w: q.bar.s.scale.x / d, h: q.bar.s.scale.y / d }; }); for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) if (Math.abs(l[i].x - l[j].x) < 0.6 * l[i].w && Math.abs(l[i].y - l[j].y) < 0.12 * l[i].h) over++; });
  assert.ok(seen > 60, 'all three in the picture: ' + seen); assert.ok(over < seen * 0.12, over + ' times over each other in ' + seen); /* they glide past each other, so now and then for a moment */
  const S = [...R.M.all.values()][0]; assert.equal(S.L.filter(q => q.bar.named).length, 1); R.tagged = true; R.go(0.2); assert.equal(S.L.filter(q => q.bar.named).length, 0, 'he stands beside it with his name'); R.tagged = false; R.go(0.2); assert.equal(S.L.filter(q => q.bar.named).length, 1); R.M.dispose();
});

test('you can not hit it and it can not hit you: only a name, and the word in both languages', async () => {
  const R = await rig(); R.go(20); const o = R.near(); R.fight([foeOf(o)], 'wild', slow); R.go(5); const E = R.one().E, before = JSON.stringify(R.me), hp = R.F.primary.hp; assert.equal(R.M.near({ x: E.x + 1, y: E.y, z: E.z }, 2), 'An'); assert.equal(R.M.near({ x: E.x + 9, y: E.y, z: E.z }, 2), null); assert.equal(R.M.near({ x: E.x, y: E.y + 9, z: E.z }, 2), null); R.go(5); assert.equal(JSON.stringify(R.me), before); assert.equal(typeof hp, 'number');
  for (const f of ['damage', 'store', 'save', 'rules.js', 'sendMessage']) assert.ok(!readFileSync(new URL('../../web/sky/echo/mates_foes.js', import.meta.url), 'utf8').split('\n').filter(l => /^import/.test(l)).join().includes('combat/' + f), f);
  for (const l of ['nl', 'zh']) assert.ok(texts(l)('together.fights', { n: 'An' }).includes('An')); R.M.dispose();
});

test('the one that you are fighting yourself is not drawn twice, and far away or in a film nothing is there', async () => {
  const R = await rig(); R.go(20); const o = R.near(); o.inCombat = true; R.fight([foeOf(o)], 'wild', slow); R.go(5); assert.ok(!R.one().B); assert.ok(!o.lent); o.inCombat = false; R.go(2); assert.ok(R.one().B && o.lent);
  R.show = false; R.go(0.2); assert.ok(!R.one().B.root.visible && !R.one().bar.s.visible); R.show = true; R.go(0.2); assert.ok(R.one().B.root.visible); R.me.x += FAR + 30; R.go(1); assert.ok(!R.one().B, 'too far'); assert.equal(R.M.count, 0); R.M.dispose();
});

test('the five giants and the boss of the isles: move, are hit, and lie down at the end; yours waits and comes back', async () => {
  for (const id of ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'raijin']) {
    const R = await rig(), giant = id !== 'raijin'; R.go(1); const at = { x: R.me.x - 6, z: R.me.z }, y = floorAt(R.C, at.x, at.z, R.me.y + 4); R.fight([{ id, boss: id, species: giant ? id : 'inkra', stage: 1, level: 12, ...at, y, yaw: 0 }], giant ? 'giant' : 'boss', { attack: statsOf(HERO).attack / (giant ? .6 : 1.2) }) /* strong enough to be done within the two minutes of a fight */; const did = new Set(); let low = 40, after = 0, began = 0, white = 0;
    const s = R.go(235, f => { const q = R.one(); if (q?.B?.body) { did.add(q.B.what || ''); if (!q.dead && q.bar.life >= 0) low = Math.min(low, q.bar.life); if (q.dead) after++; else white = Math.max(white, q.B.flash); } began ||= f ? 1 : 0; return began && !f && R.F.result && !R.M.count; }); assert.ok(s !== null, id + ' ends'); assert.equal(R.F.result, 'win', id); assert.ok([...did].some(k => k === 'anticipate' || k.startsWith('g-')), id + ' ' + [...did].join()); assert.ok(low < 20, id + ' ' + low); if (giant) assert.ok(white > 0.05 && white < 0.3, id + ' lights up at a blow, but never as one grey shape: ' + white); assert.ok(after > 20, id + ' lies down: ' + after);
    if (giant) { assert.ok(did.has('g-end'), id); assert.deepEqual([R.lent[0], R.lent.at(-1)], [[id, true], [id, false]]); assert.ok(after > 30 * 3.6, id + ' takes its time: ' + after); } assert.equal(R.M.away.size, 0); R.F = null; R.go(4); assert.equal(R.M.count, 0); R.M.dispose();
  }
});

test('somebody who says that he wins a thousand fights, or fights animals that he does not stand near, does not empty the land for you', async () => {
  const R = await rig(); R.go(20); const ids = [...R.wild.list.keys()], own = [...R.wild.list.values()].filter(o => o.B), kids = R.scene.children.length, most = [0, 0]; let n = 0, seen = 0;
  for (let i = 0; i < 90 * 30; i++) { // two animals of yours and four that do not exist, beaten every third of a second
    R.step(); if (i % 9) continue; n++; const t = R.t * 1000, L = Array.from({ length: 6 }, (_, j) => (j < 2 ? ids[(2 * n + j) % ids.length] : `no.${n}.${j}`)); hear(R.P, { f: [{ n, k: 0, b: [t - 20, L.map(id => [id, 'vonkel', 0, 50, 0])], e: L.map((id, j) => [t - 20, j, R.o.x + j, R.o.y, R.o.z + 5, 0, 0, 100, 0]), v: L.map((id, j) => packEvent('death', t - 18, j, { yaw: 0, force: 1 })), z: [t - 16, 0] }] }, t, 250);
    seen += R.M.all.size; most[0] = Math.max(most[0], R.M.away.size); most[1] = Math.max(most[1], own.filter(o => R.wild.list.get(o.wild.id)?.lent).length);
  }
  assert.ok(n > 290 && seen > 100, 'they are heard: ' + seen); assert.ok(most[0] <= REST, 'not without end: ' + most[0]); const lent = [...R.wild.list.values()].filter(o => o.lent).length; assert.ok(lent <= REST, `${lent} of ${ids.length} are away`); R.go(12); assert.ok(R.scene.children.length <= kids + 3, 'nothing is left lying about'); R.M.leave(R.P); R.go(3); assert.equal([...R.wild.list.values()].filter(o => o.lent || o.held).length, 0, 'he goes: all are back');
  R.o.x = R.me.x + 300; for (let i = 0; i < 6 * 30; i++) { R.step(); if (i % 8 === 0) { const t = R.t * 1000, L = [...R.wild.list.values()].filter(o => o.B).slice(0, 6); hear(R.P, { f: [{ n: 5000, k: 0, b: [t, L.map(o => [o.wild.id, o.wild.species, 0, 5, 0])], e: L.map((o, j) => [t, j, o.b.x, o.b.y, o.b.z, 0, 0, 100, 0]) }] }, t, 250); } } assert.equal([...R.M.all.values()][0].L.length, 6); assert.equal([...R.wild.list.values()].filter(o => o.lent).length, 0, 'he stands 300 m away'); assert.equal(R.M.near(R.me, 5), null, 'and he does not keep you from your own fight'); R.M.dispose();
});

test('he beats it, fights the same one again while you are far away or before its picture is there, and goes: it always comes back to you', async () => {
  for (const how of ['far', 'crowded', 'at once']) {
    const R = await rig(); R.go(20); const o = R.near(), f = foeOf(o); R.fight([f]); assert.notEqual(R.go(90, f => f?.over === 'win'), null); R.F = null; R.go(5); assert.ok(o.lent && R.M.away.has(o.wild.id), how);
    const x = R.me.x, make = R.beasts.make; if (how === 'far') R.me.x += FAR + 20; if (how === 'crowded') R.beasts.ready = () => false; const again = R.wild.list.get(o.wild.id); R.fight([f], 'wild', slow); R.go(how === 'at once' ? 0.6 : 4); R.F = null; R.go(6); assert.equal(R.M.away.size, 0, how); R.me.x = x; R.beasts.make = make; assert.ok(!again.lent && !again.held, how + ': not kept away for ever'); R.M.dispose();
  }
});

test('fighting along: one body for both; whoever beats it, nobody sees it stand there any more', async () => {
  for (const who of ['you', 'he']) {
    const along = createAlong({}), R = await rig({ along }); R.go(20); const o = R.near(), id = o.wild.id; R.fight([foeOf(o)], 'wild', slow); R.go(3); assert.ok(R.one().B && o.lent, 'you look on');
    const e = { id, hp: 100, max: 100, x: o.b.x, y: o.b.y, z: o.b.z }; R.mine = { enemies: [e], primary: e }; o.inCombat = true; R.M.F = R.mine; R.go(1); assert.ok(!R.one().B, 'you see your own, never two'); assert.equal(along.bar(e).max, 100);
    const all = along.bar(e).hp; e.hp = 50; R.go(0.3); assert.ok(along.bar(e).hp < all - 30, 'one bar');
    if (who === 'you') { e.hp = 0; R.M.fell(id); for (let i = 0; i < 10; i++) { R.go(.3); assert.ok(!R.one()?.B?.body || R.one().dead, 'his page has not heard it yet, and still nothing stands there'); } }
    else { R.F.primary.hp = 1; assert.notEqual(R.go(20, () => along.of(id)[0]?.done === true), null); e.hp = 0; R.M.fell(id); /* what integration.js does in that step */ R.go(1); assert.ok(!R.one()?.B); }
    R.mine = null; R.M.dispose();
  }
});

test('the blows of a friend\'s giant are drawn: nothing wipes the brush between the giant and the picture', async () => {
  const R = await rig(); R.go(1); const at = { x: R.me.x - 6, z: R.me.z }, y = floorAt(R.C, at.x, at.z, R.me.y + 4); R.fight([{ id: 'nian', boss: 'nian', species: 'nian', stage: 1, level: 12, ...at, y, yaw: 0 }], 'giant', { attack: 0.01, crit: 0 }); assert.notEqual(R.go(20, () => !!R.M.ink && !!R.one()?.B?.body), null);
  const ink = R.M.ink; let drawn = 0, wiped = 0, all = 0; for (const k of ['stroke', 'loop', 'quad', 'bolt']) { const f = ink[k]; ink[k] = (...a) => { drawn++; return f(...a); }; } const { start } = ink; ink.start = low => { if (drawn) wiped++; drawn = 0; start(low); }; const { finish } = ink; ink.finish = dt => { all += drawn; drawn = 0; finish(dt); };
  R.go(25); assert.equal(wiped, 0); assert.ok(all > 300, all + ' strokes in 25 seconds'); R.M.dispose();
});

test('the long film of a friend: his giant is asked for as it is now, also when its body came later, and no bar hangs in the picture', async () => {
  const R = await rig(); R.go(1); const at = { x: R.me.x - 6, z: R.me.z }, y = floorAt(R.C, at.x, at.z, R.me.y + 4); R.fight([{ id: 'nian', boss: 'nian', species: 'nian', stage: 1, level: 12, ...at, y, yaw: 0 }], 'giant', { attack: 0.01, crit: 0 }); let o = null; assert.notEqual(R.go(20, () => !!(o = R.M.body(R.P, 0))), null);
  assert.notEqual(R.go(20, () => !!R.one()?.B?.body && R.one().bar.s.visible), null); assert.equal(o.B, R.one().B, 'the body that it has now'); R.M.draw(1 / 30, true, false, true); assert.equal(R.one().bar.s.visible, false); assert.ok(R.one().B.root.visible); R.M.draw(1 / 30, true, false); assert.ok(R.one().bar.s.visible); R.M.dispose();
});

test('a lord of the demon castle that a friend fights: told and drawn without a fault, until it lies down', async () => { // it is no giant of the lake, so nothing of view_giant.js may be asked for it
  const R = await rig(), h = R.me; for (const id of ['knell', 'vesper']) {
    await R.beasts.load(id); R.fight([{ id, species: id, boss: id, level: 13, stage: 0, x: h.x + 5, y: h.y, z: h.z, yaw: 0 }], 'giant'); let blows = 0, seen = false; R.go(20, () => { const q = R.one(); if (q?.B?.body) seen = true; if (q?.E.cue) blows++; assert.ok(!q || q.giant && !q.big, id); }); assert.ok(seen, id + ' is drawn'); assert.ok(blows > 0, id + ' strikes');
    const e = R.F.enemies[0]; e.hp = 1; R.go(20, () => R.F.result === 'win'); assert.equal(R.F.result, 'win'); R.go(1); R.F = null; R.go(6); assert.equal(R.M.all.size, 0, id + ' is gone');
  } R.M.dispose();
});
test('a blow that begins without a mark on the ground is told like any other', () => {
  const A = createTeller(), e = { id: 'knell', species: 'knell', boss: 'knell', level: 13, x: 1, y: 0, z: 2, yaw: 0, hp: 5, max: 9, cue: { id: 'toll', move: 'wave', element: 'physical', duration: 1, t: 0, yaw: 0, marks: [] } };
  const F = { t: 0, frame: 1, enemies: [e], companions: [], primary: e, target: e, events: [], player: { x: 0, y: 0, z: 0 }, hero: { hp: 5, max: 9, shield: 0 } }; A.start(() => 1000); A.watch({ F, kind: 'giant', on: true }); assert.ok(A.show().f.at(-1).v.some(v => v.includes('toll')));
});

test('he beats it while you still fight it too, and then you go down: it is beaten for you as well, so the Horned Gate does not wait for it', async () => {
  const R = await rig(); R.go(20); const o = R.near(), f = foeOf(o); o.inCombat = true; R.fight([f]); assert.notEqual(R.go(90, f => f?.over === 'win'), null); R.F = null; R.go(2); assert.ok(R.M.away.has(o.wild.id) && !o.lent, 'yours goes on while you fight');
  o.inCombat = false; R.go(3); assert.ok(o.lent && !(o.fade > .01), 'gone for you too'); assert.ok(o.won, 'and it counts as fallen (peak_gate.js looks at that)'); R.M.leave(R.P); R.go(3); assert.ok(!o.lent && !o.won, 'he goes: it is yours again'); R.M.dispose();
});

test('a friend fights demons: you see the demons themselves, not a stand-in (their only form is the grown one)', async () => {
  const { DEMON_KINDS } = await import('../../web/sky/echo/rules/giants.js'), kinds = DEMON_KINDS.filter(k => k.id.startsWith('wick')).map(k => k.id); assert.equal(kinds.length, 12);
  for (const id of kinds) {
    const R = await rig(); await R.beasts.load(id); const { me } = R; let seen = null; R.fight([{ id: 'keep.x.0', species: id, stage: 0, level: 12, x: me.x + 4, y: me.y, z: me.z, yaw: 0 }]);
    R.go(6, () => { seen = R.one()?.B || seen; return !!seen; }); assert.ok(seen, id + ' is shown'); assert.equal(seen.stage, 1, id + ' in its own form');
  }
});
test('the Echo of an animal that lives grown in the wild: your friend sees it as grown as you do, never as its young', async () => {
  const R = await rig(); await R.beasts.load('sleet'); const { me } = R; let seen = null; R.fight([{ id: 'echo', echo: true, species: 'sleet', stage: 0, level: 12, x: me.x + 4, y: me.y, z: me.z, yaw: 0 }]);
  R.go(6, () => { seen = R.one()?.B || seen; return !!seen; }); assert.ok(seen); assert.equal(seen.stage, 1);
});

test('who came to help the giant of a friend: you see them when you watch, and not while you fight that giant yourself', async () => {
  const R = await rig(); R.go(1); const at = { x: R.me.x - 6, z: R.me.z }, y = floorAt(R.C, at.x, at.z, R.me.y + 4), cow = i => ({ id: 'cow-' + i, species: 'vonkel', stage: 0, level: 12, x: at.x + 3, y, z: at.z + 2 * i, yaw: 0 });
  R.fight([{ id: 'nian', boss: 'nian', species: 'nian', stage: 1, level: 12, ...at, y, yaw: 0 }, cow(1), cow(2)], 'giant', { attack: 0.01, crit: 0 }); const L = () => [...R.M.all.values()][0]?.L || [], drawn = () => L().filter(q => q.B?.body && q.B.root.visible).length;
  assert.notEqual(R.go(20, () => drawn() === 3), null, 'you watch: all three'); R.ours = 'nian'; R.go(1); assert.equal(drawn(), 0, 'your own giant: his is not drawn, and his helpers neither'); assert.ok(L().every(q => !q.bar.s.visible)); R.ours = 'krakel'; assert.notEqual(R.go(8, () => drawn() === 3), null, 'another giant, or yours is done: there they are again'); R.M.dispose();
});

test('who holds a hidden princess\'s door stands before each of you: he beats his, and yours is back at once, not only at the next visit', async () => {
  const { LIST } = await import('../../web/sky/echo/rules/tale_foes.js'); assert.ok(Object.keys(LIST).length > 10 && Object.keys(LIST).every(id => id.startsWith('t_') && LIST[id].life === undefined)); // how mates_foes.js knows them
  const R = await rig(); R.go(20); const near = R.near(), { life, ...w } = near.wild, tale = { ...w, id: 't_test1.0', tale: true, since: 0, until: 9e15, place: { ...near.home } }; R.wild.set([...[...R.wild.list.values()].map(o => o.wild).filter(q => q.id !== w.id), tale]); assert.ok(R.go(60, () => { const o = R.wild.list.get(tale.id); return !!o?.B?.body && o.fade > 0.9; }) !== null, 'it stands there');
  const o = R.wild.list.get(tale.id); R.fight([foeOf(o)]); assert.notEqual(R.go(90, f => f?.over === 'win'), null); R.F = null; assert.ok(o.lent, 'his is the one you saw fall'); const s = R.go(60, () => !o.lent && o.B?.body && o.fade > 0.9); assert.ok(s !== null && s < 45, 'yours: ' + s); assert.equal(R.M.away.size, 0); R.M.dispose();
});
