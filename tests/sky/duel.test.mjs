// WOLKENTUIN: the fight in turns as a show (echo/duel.js). The real rules and the real creatures play in a world without a picture:
// what is shown must be what the rules said, nothing may hang, everything is gone afterwards, and the server gets the same fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '../../web/sky/echo/beasts.js';
import { createDuel } from '../../web/sky/echo/duel.js';
import { playField } from '../../web/sky/echo/rules/field.js';
import { MOVES, movesOf, learnt } from '../../web/sky/echo/rules/moves.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const warned = []; console.warn = (...a) => { if (!String(a[0]).startsWith('beasts:')) warned.push(a); };
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} };
const beasts = await createBeasts(look); await Promise.all(SPECIES.map(s => beasts.load(s.id))); const kinds = SPECIES.map(s => s.id);
const world = () => ({ scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400) });
const cr = (species, i, o = {}) => ({ id: 'c' + i, species, stage: 0, level: 8, xp: 0, temper: 'calm', hue: 'plain', ...o }), AT = { x: 4, y: 1, z: -3 };
const t = Object.assign(k => k, { of: a => (Array.isArray(a) ? a[0] : a) }), pause = () => new Promise(r => setImmediate(r));
const make = (w, o = {}) => createDuel({ w, beasts, t, p: { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 }, ...o });

// play it at 30 pictures a second; hand(F, duel) -> the choice when it is your turn
async function run(d, w, promise, hand, most = 600) {
  let r, over = false, s = 0, asks = 0, slow = 0; promise.then(v => { r = v; over = true; }); await pause();
  while (!over && s < most) { s += 1 / 30; d.update(1 / 30, s); beasts.update(d.pace / 30, s, w.camera); if (d.phase === 'ask') { asks++; slow = 0; assert.ok(d.pick(hand(d.field, d)), 'the choice is not taken'); } else slow += 1 / 30; assert.ok(slow < 25, 'it hangs in ' + d.phase); for (const a of d.actors) for (const k of ['x', 'y', 'z', 'yaw', 'kx', 'tip']) assert.ok(Number.isFinite(a[k]), `${a.s.id} ${k}`); for (const v of w.camera.position.toArray()) assert.ok(Number.isFinite(v), 'the camera is nowhere'); await pause(); }
  assert.ok(over, 'the fight never ends'); return { r, s, asks };
}
const same = (F, seen) => { for (const a of seen) assert.equal(Math.round(a.left * 100), Math.round(a.f.hp / a.f.max * 100), 'the bar tells something else'); };
const empty = (w, was) => { assert.ok(w.scene.children.length <= was + 6, 'something stays behind: ' + w.scene.children.map(c => c.name || c.type).join()); assert.equal(w.scene.children.filter(c => /^beast|duel_lantern/.test(c.name)).length, 0); };

test('a whole fight with every kind: ends, shows what is true, and the server says the same', async () => {
  const pace = [];
  for (let n = 0; n < kinds.length; n++) {
    const w = world(), d = make(w), was = w.scene.children.length, mine = [cr(kinds[n], 0)], theirs = [cr(kinds[(n * 5 + 3) % kinds.length], 9, { stage: n % 2, level: 7 })];
    const { r, s, asks } = await run(d, w, d.play({ seed: 11 + n, mine, theirs, at: AT }), F => { same(F, d.actors); return F.advice(); });
    assert.ok(r, 'no answer'); assert.equal(r.result.how === 'beaten' || r.result.how === 'lost', true); assert.deepEqual(playField({ seed: 11 + n, mine, theirs, kind: 'wild', choices: r.choices }).result, r.result); pace.push(s / asks); d.dispose(); empty(w, was);
  }
  pace.sort((a, b) => a - b); console.log('seconds for a turn of both:', pace.map(v => v.toFixed(1)).join(' ')); assert.ok(pace[0] > 2.5 && pace[pace.length >> 1] < 8.5 && pace.at(-1) < 14); // who meets whom shifts with every new kind. All pairs counted: half of them take 7 s, one in twenty more than 11 (a fight of two or three turns, its beginning and end count along), the slowest 13.6, with twelve kinds as with nineteen
});

test('every move of every kind can be shown', async () => {
  const seen = new Set();
  for (const id of kinds) { const all = learnt(cr(id, 0, { level: 99, stage: 1 })); for (let i = 0; i < all.length; i += 4) {
    const w = world(), d = make(w), moves = all.slice(i, i + 4), left = moves.slice(); await run(d, w, d.play({ seed: 3 + i, mine: [cr(id, 0, { moves, level: 20, stage: 1 })], theirs: [cr('mosso', 9, { level: 30, stage: 1 })], at: AT }), F => { const m = left.shift(); if (!m || !F.preview(m).ok) return left.length ? F.advice() : { leave: true }; seen.add(m); return { move: m, style: ['normal', 'quick', 'strong'][seen.size % 3] }; }); d.dispose(); } }
  console.log('moves shown:', seen.size, 'of', Object.keys(MOVES).length); assert.ok(seen.size > Object.keys(MOVES).length * 0.8, 'many moves were never shown');
});

test('a party of three against a trainer: changing by choice and because the first is tired', async () => {
  const w = world(), d = make(w), was = w.scene.children.length, mine = [cr('vonkel', 0, { level: 5 }), cr('mosso', 1, { level: 9 }), cr('tingel', 2, { level: 9 })], theirs = [cr('porsela', 8, { level: 8 }), cr('dakko', 9, { level: 8 })]; let forced = 0, n = 0; const who = new Set();
  const { r } = await run(d, w, d.play({ seed: 5, mine, theirs, kind: 'trainer', skill: 'hard', at: AT }), F => { who.add(F.me.id); if (F.need === 'change') { forced++; return F.choices().find(c => c.change !== undefined); } return n++ === 1 && F.previewChange(1).ok ? { change: 1 } : F.advice(); });
  assert.ok(r.result); assert.ok(who.size > 1, 'nobody came in'); assert.deepEqual(playField({ seed: 5, mine, theirs, kind: 'trainer', skill: 'hard', choices: r.choices }).result, r.result); d.dispose(); empty(w, was);
});

test('the lantern: springs open, or keeps the animal; and walking away always works', async () => {
  for (const chance of [0, 1]) {
    const w = world(), d = make(w), bag = { paper: 2 }, catching = () => chance; let lamps = 0;
    const { r } = await run(d, w, d.play({ seed: 2, mine: [cr('lumi', 0)], theirs: [cr('bambas', 9)], at: AT, catching, bag }), F => { if (lamps < 2) { lamps++; return { lantern: 'paper' }; } return { leave: true }; });
    assert.equal(r.result.how, chance ? 'caught' : 'left'); assert.equal(lamps, chance ? 1 : 2); assert.equal(bag.paper, 2, 'the bag of the save is not mine to change'); d.dispose(); empty(w, 0);
  }
});

test('the bodies that stand in the field already take part and stay whole; stopping halfway leaves nothing', async () => {
  const w = world(), B = beasts.make('mosso', 0), A = beasts.make('vonkel', 0); for (const [b, x] of [[B, 3], [A, 0.5]]) { w.scene.add(b.root); b.place(x, 1, 0, 0); } A.root.visible = false; A.fade(0.2); // it was only just coming
  const pack = { at: id => (id === 'c0' ? A : null), nav: {} }, d = make(w, { pack: () => pack }), p = d.play({ seed: 4, mine: [cr('vonkel', 0)], theirs: [cr('mosso', 9)], foe: { id: 'c9', B, x: 3, y: 1, z: 0 } }); let r = 'none'; p.then(v => { r = v; }); await pause();
  for (let i = 0; i < 200; i++) { d.update(1 / 30, i / 30); if (d.phase === 'ask') d.pick({ move: d.field.me.moves[0].id }); await pause(); } assert.ok(A.root.visible && A.veil === 1, 'yours is not to be seen'); assert.ok(pack.nav.song, 'the others do not make room');
  d.stop(); await pause(); assert.equal(r, null); assert.equal(d.on, false); assert.ok(A.root.parent && B.root.parent && B.veil === 1); assert.equal(pack.nav.song, null); d.dispose(); beasts.free(A); beasts.free(B);
});

test('meet asks the server, plays, tells it, and a beaten one may still come along', async () => {
  for (const [last, ok, how] of [[{ leave: true }, false, 'beaten'], [{ lantern: 'paper' }, true, 'caught'], [{ lantern: 'paper' }, false, 'beaten']]) {
    const w = world(), was = w.scene.children.length, told = [], wild = { id: 'w1', species: 'theepo', level: 3, x: 3, y: 1, z: 0 }, held = [], taken = [], a = { fight: 'f1', seed: 8, kind: 'wild', mine: [cr('dakko', 0, { level: 9 })], theirs: [cr('theepo', 9, { level: 3 })], luck: {}, vs: 'w1' }, bag = { paper: 1 };
    const store = { state: { bag: { lanterns: bag } }, do: async (n, q) => { told.push([n, q]); return n === 'fight' ? a : n === 'catch' ? { ok, sways: ok ? 3 : 2 } : { won: true, xp: [{ id: 'c0', n: 9, ups: 1, level: 10 }], learned: [] }; } }, d = make(w, { store, wild: () => ({ at: () => null, hold: (id, v) => held.push(v), take: id => taken.push(id), list: new Map() }) });
    const { r } = await run(d, w, d.meet({ wild }), F => (F.done ? last : F.advice())); assert.equal(r.how, how); assert.deepEqual(told.map(q => q[0]), last.lantern ? ['fight', 'fightEnd', 'catch'] : ['fight', 'fightEnd']); if (last.lantern) assert.deepEqual(told[2][1], { wild: 'w1', lantern: 'paper' });
    assert.equal(told[1][1].fight, 'f1'); assert.ok(told[1][1].choices.length); assert.deepEqual(held, [true, false]); assert.deepEqual(taken, ok ? ['w1'] : []); assert.equal(bag.paper, 1, 'the bag of the store is not ours to change'); d.dispose(); empty(w, was);
  }
});

test('meet as the button in the game does it: { wild, B, d } from wild.near, and a lens that is always somewhere', async () => {
  for (const hurt of [false, true]) { // hurt: even when a place is no number, the picture stays
    const w = world(), B = beasts.make('theepo', 0), wild = { id: 'w1', species: 'theepo', level: 3, x: 3, y: 1, z: 0 }, a = { fight: 'f1', seed: 8, kind: 'wild', mine: [cr('dakko', 0, { level: 9 })], theirs: [cr('theepo', 9, { level: 3 })], luck: {}, vs: 'w1' }; w.scene.add(B.root); B.place(3, 1, 0, 0); if (hurt) { B.root.position.x = NaN; wild.x = undefined; }
    const store = { state: { bag: { lanterns: {} } }, do: async n => (n === 'fight' ? a : { won: true, xp: [], learned: [] }) }, d = make(w, { store, wild: () => ({ at: () => (hurt ? null : B), hold() {}, take() {}, list: new Map() }) });
    const { r, asks } = await run(d, w, d.meet({ wild, B, d: 1.4 }), F => { for (const k of ['x', 'z', 'a', 'px', 'pz']) assert.ok(Number.isFinite(d.site[k]), 'the field is nowhere: ' + k); return F.advice(); }); assert.equal(r.how, 'beaten'); assert.ok(asks > 0); d.dispose(); w.scene.remove(B.root); if (!hurt) beasts.free(B);
  }
});

test('trainer and guard: the lens is always somewhere, also when nobody told where they stand', async () => {
  const theirs = [cr('theepo', 9, { level: 3 })], fight = { fight: 'f1', seed: 8, mine: [cr('dakko', 0, { level: 9 })], theirs }, store = { state: { bag: { lanterns: {} } }, do: async n => (n === 'fight' ? { ...fight } : { won: true, xp: [], learned: [] }) };
  for (const [n, kind] of [[{ trainer: 'meadow.easy', x: 4, y: 1, z: 6 }, 'trainer'], [{ trainer: 'meadow.easy' }, 'trainer'], [{ guard: 'castle.gate', x: 4, y: 1, z: 6, ring: { x: 5, y: 1, z: 2 } }, 'trainer'], [{ guard: 'castle.gate', x: 4, y: undefined, z: 6 }, 'trainer']]) {
    fight.kind = kind; const w = world(), d = make(w, { store, wild: () => null }); const { r } = await run(d, w, d.meet(n), F => { for (const k of ['x', 'z', 'a', 'px', 'pz']) assert.ok(Number.isFinite(d.site[k]), 'the field is nowhere: ' + k); return F.advice(); }); assert.equal(r.how, 'beaten'); d.dispose();
  }
});

test('nothing stumbled on the way', () => { assert.deepEqual(warned.map(a => a.map(String).join(' ').slice(0, 200)), []); assert.ok(movesOf(cr('lumi', 0)).length); });
