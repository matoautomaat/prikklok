// LOST: what a friend beat in a yard of the demon castle is beaten on your page too, also when a word about it got lost or came late, your page stood still, or he left right after it;
// and a mark ("a friend is fighting it") never outlives its fight (echo/mates_foes.js, mates_say.js). His page runs on while yours may stand still.   node --test tests/sky/beaten_told.test.mjs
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
const { foesAt, YARDS } = await import('../../web/sky/echo/rules/keep.js'), Q1 = YARDS.find(y => y.id === 'dc1'), five = () => { for (let t = 20000 * 86400000; ; t += 90000) { const l = foesAt(t, 'castle').filter(q => q.home === 'dc1'); if (l.length === 5) return l[0].since; } };
const NOW = five(), HERO = { level: 12, xp: 0, gear: { weapon: 'katana3', offhand: 'offhand2', chest: 'chest1' }, skills: [1, 16, 38, 23], spec: 0, form: false, mastery: {}, uses: {}, sovereign: false };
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


const { createAlongside } = await import('../../web/sky/combat/along.js');
const dice = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
async function play(o) { // o: { lose(i, m, T), busy: [from, to] after the fight began, leave, reload, seed, tries, mine }
  const along = createAlong({}), R = await rig({ along }); { for (const q of R.wild.list.values()) q.home; } const h = R.C.homes.find(q => q.kind !== 'air' && q.kind !== 'water'), place = { id: 'dc1', area: 'keep', x: h.x, y: h.y, z: h.z, r: 2.4, kind: 'grass', busy: 1, fierce: true, half: Q1.half }; const mineGone = new Set(), set = () => R.wild.set(foesAt(R.same.now(), 'castle').filter(w => w.home === 'dc1' && !mineGone.has(w.id)).map(q => ({ ...q, stage: 1, place }))); await Promise.all([...new Set([0, 1, 2, 3].flatMap(k => foesAt(NOW + k * 90000, 'castle').filter(w => w.home === 'dc1').map(w => w.species)))].map(s => R.beasts.load(s))); R.wild.set([]); R.me.x = h.x + 12; R.me.y = h.y; R.me.z = h.z; const go0 = R.go; for (let i = 0; i < 20; i++) { set(); go0(1); } const D = dice(o.seed || 1), near = [...R.wild.list.values()].filter(q => q.B?.body && q.fade > .9).filter(q => q.wild.home === 'dc1').slice(0, o.n || 5), ids = near.map(q => q.wild.id), spot = { x: near[0].b.x, y: near[0].b.y, z: near[0].b.z }, box = []; let k = 0, own = null, most = 0, first = null, early = 0, marked = 0, wonAt = null, hits = 0;
  R.fight(near.map(foeOf), 'wild', slow); const t0 = R.t, side = createAlongside({ p: R.me, wilds: () => R.wild, friends: () => ({ foes: R.M }), tickets: { want() {} }, now: () => NOW, floor: (x, z, y) => y }); let left = false; const log = [];
  for (let i = 0; i < 30 * (o.long || 45); i++) { // his page always runs; mine may stand still
    R.t += 1 / 30; const T = R.t - t0, F = R.F; if (F) { for (let j = 0; j < 2 && !F.result; j++) { F.step({ attack: false }); if (!F.done_) F.result = null; } for (const [j, e] of F.enemies.entries()) if (T > (o.dies || 4) + j * (o.gap ?? .7) && e.hp > 0) e.hp = 0, F.events?.push?.({ type: 'death', to: e }); if (F.enemies.every(e => e.hp <= 0) && wonAt == null) wonAt = T; if (wonAt != null && T > wonAt + .1 && !F.done_) { F.done_ = 1; if (F.result) early++; F.result = 'win'; F.frame++; } R.S.watch({ F, kind: 'wild', on: true }); if (wonAt != null && T > wonAt + .5) R.F = null; } else R.S.watch(null);
    R.S.tick(250); if (!left && R.S.waits && R.t - (R.said || 0) > .24) { R.said = R.t; const m = JSON.parse(JSON.stringify(R.S.show())); R.S.sent(); if (!o.lose?.(k++, m, T, D, wonAt)) box.push([R.t + (o.late?.(T, D) || 0), m]); }
    if (o.leave != null && wonAt != null && T > wonAt + o.leave && !left) { left = true; R.gone = T; }
    if (o.busy && T > o.busy[0] && T < o.busy[1]) continue;
    const woke = o.busy && T >= o.busy[1] && (!R.woke || T < o.busy[1] + (o.slow || 0)); if (woke) R.woke = true; // the first pictures after it come before the words that wait
    if (!woke) for (let j = 0; j < box.length;) if (box[j][0] <= R.t) hear(R.P, box.splice(j, 1)[0][1], R.t * 1000, 250); else j++;
    if (left && T > R.gone + (o.lost ?? 12) && !R.left) { R.left = true; R.M.leave(R.P); along.leave(R.P.id); }
    const last = near.at(-1); if (!R.left) { R.P.track.when = R.t * 1000 - 450; const f = fightOf(R.P, R.t * 1000); R.M.see(R.P, f, spot); along.hear(R.P.id, R.P.name, f); }
    along.own(own); R.M.draw(1 / 30, true, !!own); R.wild.update(1 / 30, R.t); R.beasts.update(1 / 30, R.t, R.camera);
    if (i % 30 === 0) set(); if (wonAt != null && T > wonAt + 12) { let n = 0, m = 0; for (const q of R.wild.list.values()) if (q.wild.home === 'dc1') { if (q.B && !q.bye && !q.lent) n++; if (q.lent && !q.won) m++; } if (n > most) most = n; if (n) first ??= T - wonAt; if (m) marked += 1 / 30; }
    if (o.tries && T > o.tries[0] && T < o.tries[1] && i % 9 === 0 && !own) { const h = side.hit(60), w = h && side.ready(h); if (w) { hits++; if (D() < (o.begins ?? 0)) { own = { enemies: w.list.map(q => ({ id: q.wild.id, hp: 100, max: 100, x: q.b.x, y: q.b.y, z: q.b.z })) }; own.primary = own.enemies[0]; for (const q of w.list) { R.wild.hold(q.wild.id); q.inCombat = true; } own.until = T + D() * 5; own.list = w.list; } } }
    if (own && T > own.until) { for (const q of own.list) { q.inCombat = q.held = false; } own = null; }
  }
  const out = near.map((q, j) => { const w = R.wild.find(ids[j]); return !w ? 'gone' : w.lent && !w.won ? 'MARKED' : w.lent && w.won ? 'beaten' : w.B && !w.bye ? 'STANDS' : 'away'; }); R.M.dispose(); return { most, first, marked, out, hits, wonAt, marks: [...R.M.away.keys()].length };
}
const T_ = 3.5, none = (o, why) => { assert.equal(o.most, 0, `${why}: ${o.out} stand there again after ${o.first?.toFixed(0)} s`); assert.ok(o.marked < 1, `${why}: marked for ${o.marked} s`); };
test('your page stands still for some seconds while he wins, or hears it late: they are beaten all the same', async () => {
  none(await play({}), 'all arrives'); for (const [a, s] of [[3.8, 3], [3.8, 6], [3.8, 10], [3.8, 20], [5.2, 6], [5.2, 12]]) none(await play({ busy: [a, a + s] }), `still for ${s} s from ${a}`); none(await play({ busy: [3.8, 13.8], slow: 3 }), 'and slow to wake up'); none(await play({ late: T => T > T_ ? 4 : 0 }), 'four seconds late');
});
test('the word that one fell got lost: that he won says enough', async () => {
  none(await play({ lose: (i, m, T) => T > T_ && T < 6.8 }), 'three seconds of nothing'); for (const seed of [1, 3, 4, 5, 6]) none(await play({ seed, tries: [1, 9], begins: .2, lose: (i, m, T, D) => D() < .5, busy: [4 + seed / 4, 7 + seed / 4] }), 'half of it lost, ' + seed);
});
test('he leaves after his win: the yard stays empty', async () => { for (const leave of [1, 5]) none(await play({ leave }), `${leave} s after it`); });
test('a fight that is really still going keeps its mark, however long it takes', async () => { const r = await play({ dies: 99, long: 20 }); assert.ok(r.out.every(q => q === 'MARKED'), String(r.out)); });
test('a mark without a fight: after ten seconds it is yours again, or beaten when somebody said so', async () => {
  const R = await rig(); R.go(20); const [a, b] = [...R.wild.list.values()].filter(q => q.B?.body && q.fade > .9), A = a.wild.id, B = b.wild.id; R.wild.lend(A, true); R.wild.lend(B, true); R.M.away.set(B, { P: R.P, until: Infinity }); b.lent = true; b.won = false; R.go(5); assert.ok(R.wild.find(A).lent, 'not at once'); R.go(8); assert.ok(!a.lent && !a.held, 'yours again'); assert.ok(b.won, 'beaten'); R.M.dispose();
});
