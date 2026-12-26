// ECHO ISLES: what a lantern is made of. Where it lies, how far you walk for it, the page to make them, and what one is for: a light that stands, and a light that shows the way.
//   node --test tests/echo/craft.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { floorAt, P } from '../../web/sky/sim.js';
import { LODES, LANTERNS, MATERIALS, canMake, make, needs, LAMPS } from '../../web/sky/echo/rules/catch.js';
import { LAY, BENCHES, landOf, lodesOf, benchesOf } from '../../web/sky/echo/lodes.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { MIN } from '../../web/sky/echo/rules/clock.js';
import { HOMES, FINDS } from '../../web/sky/echo/rules/homes.js';
import { orderOf, mayMake, KINDS } from '../../web/sky/echo/book_make.js';
import { createBag } from '../../web/sky/echo/bag.js';
import { say } from '../../web/sky/echo/words_you.js';
import { helper } from '../../web/sky/echo/craft.js';
import { spotOf, aheadOf, createLight } from '../../web/sky/echo/light.js';
import { readFileSync, readdirSync } from 'node:fs';
import { stoneShape, lanternShape, benchShape, poleShape, HOOK } from '../../web/sky/echo/craft_shapes.js';
import { lampArt, stoneArt } from '../../web/sky/echo/craft_art.js';
import { texts } from '../../web/sky/texts.js';

const hyp = Math.hypot, LANDS = Object.fromEntries(await Promise.all(Object.keys(LAY).map(async k => [k, (await import(`../../web/sky/places/${k}.js`)).makeCourse({ level: 2 })])));
const wet = (C, x, z, y) => (C.water || []).some(w => Math.abs(w.y - y) < 1.2 && w.y > y - 0.05 && w.blobs.some(([a, b, r]) => hyp(x - w.x - a, z - w.z - b) < r));

test('every place of the rules lies in exactly one land, on firm dry ground you can stand on', () => {
  const all = Object.values(LAY).flatMap(o => Object.keys(o)); assert.equal(new Set(all).size, all.length); assert.deepEqual(all.sort(), LODES.map(l => l.id).sort());
  for (const [k, C] of Object.entries(LANDS)) {
    assert.equal(landOf(C), k); const L = lodesOf(C); assert.equal(L.length, Object.keys(LAY[k]).length);
    for (const l of L) {
      assert.ok(Math.abs(l.y - LAY[k][l.id][2]) < 0.5, `${l.id} lies at ${l.y}`); assert.ok(!wet(C, l.x, l.z, l.y), l.id + ' lies in the water');
      let side = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, f = floorAt(C, l.x + Math.sin(a) * 0.9, l.z + Math.cos(a) * 0.9, l.y + 0.35); if (Math.abs(f - l.y) < 0.42) side++; } assert.ok(side >= 9, `${l.id}: only ${side} of 12 sides free`);
      for (const s of C.near(l.x, l.z)) if (!s.gone && s.kind !== 'land' && s.kind !== 'ramp' && s.cy > l.y + 0.3 && s.cy - s.h < l.y + 1.2) assert.ok(!(l.x > s.x0 - 0.2 && l.x < s.x1 + 0.2 && l.z > s.z0 - 0.2 && l.z < s.z1 + 0.2), l.id + ' stands in something');
    }
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) assert.ok(hyp(L[i].x - L[j].x, L[i].z - L[j].z) > 4 || Math.abs(L[i].y - L[j].y) > 3, `${L[i].id} and ${L[j].id} lie on top of each other`);
  }
});
test('not in the home of an animal, not on something else you can find; few enough to be glad of', () => {
  for (const [k, C] of Object.entries(LANDS)) {
    const L = lodesOf(C), off = (o, r) => { for (const l of L) if (o.y === undefined || Math.abs(o.y - l.y) < 3) assert.ok(hyp(o.x - l.x, o.z - l.z) > r, `${l.id} is ${hyp(o.x - l.x, o.z - l.z).toFixed(1)} m from ${o.id || o.key || 'something'}`); };
    for (const h of C.homes || []) off(h, Math.min(h.r ?? 1.5, 4)); for (const f of C.finds || []) off(f, 1.8); for (const c of [...(C.cats || []), ...(C.treasures || []), ...(C.pads || []), ...(C.stones || [])]) off(c, 1.6);
    assert.ok(L.length <= 52, k); if (k === 'isles') for (const a of C.areas.filter(a => a.key !== 'resto')) { const n = L.filter(l => l.area === a.key).length; assert.ok(n >= 4 && n <= 9, `${a.key}: ${n}`); }
  }
});
test('the workbenches: on level ground, room to stand before them, nothing in the way', () => {
  for (const [k, C] of Object.entries(LANDS)) { const B = benchesOf(C); assert.equal(B.length, BENCHES[k].length); assert.ok(B.length);
    for (const b of B) for (const [u, v] of [[0, 0], [-0.7, 0.35], [0.7, 0.35], [-0.7, -0.35], [0.7, -0.35], [0, 1.1], [0.5, 1.1], [-0.5, 1.1]]) { const x = b.x + u * Math.cos(b.yaw) + v * Math.sin(b.yaw), z = b.z - u * Math.sin(b.yaw) + v * Math.cos(b.yaw), f = floorAt(C, x, z, b.y + 0.4); assert.ok(Math.abs(f - b.y) < 0.25, `${k} ${b.id}: ${f} next to ${b.y} at ${u},${v}`); assert.ok(!wet(C, x, z, b.y), b.id); for (const l of lodesOf(C)) assert.ok(hyp(l.x - x, l.z - z) > 1.5, l.id); for (const h of C.homes || []) assert.ok(hyp(h.x - x, h.z - z) > 1.2 || Math.abs(h.y - b.y) > 3, `${b.id} stands in home ${h.id}`); } }
});

// how far it really is on foot: over the ground of the game, in steps of half a metre
function walk(C, from, far = 60) {
  const G = 0.5, best = new Map(), key = (i, j, y) => `${i},${j},${Math.round(y / 1.5)}`, s = [Math.round(from.x / G), Math.round(from.z / G), floorAt(C, from.x, from.z, from.y + 0.6), 0], open = Array.from({ length: far * 4 + 4 }, () => []); open[0].push(s); best.set(key(...s), 0); const seen = [];
  for (let b = 0; b < open.length; b++) for (let n; (n = open[b].pop());) { const [i, j, y, d] = n; if (best.get(key(i, j, y)) < d) continue; seen.push([i * G, j * G, y, d]);
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = floorAt(C, (i + a) * G, (j + c) * G, y + 0.42), e = d + G * hyp(a, c); if (!(f > y - 0.9) || e > far) continue; const k = key(i + a, j + c, f); if (best.get(k) <= e) continue; best.set(k, e); open[Math.round(e * 4)].push([i + a, j + c, f, e]); } }
  return o => seen.reduce((m, q) => (Math.abs(q[2] - o.y) < 1 && hyp(q[0] - o.x, q[1] - o.z) < 0.8 ? Math.min(m, q[3]) : m), Infinity);
}
test('a new player walks to the first lantern in well under two minutes', () => {
  const C = LANDS.isles, L = lodesOf(C), go = walk(C, C.start), pace = P.RUN * 0.6; // not in a straight line, and you look around
  const at = k => L.filter(l => l.kind === k).map(l => ({ l, d: go(l) })).sort((a, b) => a.d - b.d)[0], reed = at('reed'), quartz = at('quartz'); assert.ok(reed.d < Infinity && quartz.d < Infinity);
  const then = walk(C, reed.l)(quartz.l), sum = Math.min(reed.d, quartz.d) + then, s = sum / pace; console.log(`first reed ${reed.d.toFixed(0)} m, first quartz ${quartz.d.toFixed(0)} m, both ${sum.toFixed(0)} m: about ${s.toFixed(0)} s`); assert.ok(s < 60, `${s} s`);
  assert.equal(MATERIALS.reed.n * 1 >= LANTERNS.paper.of.stones.reed && MATERIALS.quartz.n >= LANTERNS.paper.of.stones.quartz, true, 'one tuft and one quartz are enough for one'); const bench = Math.min(...benchesOf(C).map(b => go({ ...b, x: b.x + Math.sin(b.yaw), z: b.z + Math.cos(b.yaw) }))); assert.ok(bench < 45, `the first bench at ${bench} m`);
});
test('all that lies on the isles where you begin can be walked to', () => {
  const C = LANDS.isles, go = walk(C, C.start, 130); for (const l of lodesOf(C).filter(l => l.area === 'camp' || l.area === 'meadow')) assert.ok(go(l) < 130, `${l.id}: ${go(l)}`);
});

// ------------------------------------------------------------------------------------------------ how many you have
async function life(seed, minutes) { // somebody who walks about the first isles, picks up what lies there, makes lanterns and puts them down
  const db = memoryDb(), R = rng(seed), core = createCore(db, { HOMES, FINDS }), S = { state: emptyState(), now: 1.76e12 + seed * 7 * MIN }, run = async (action, args = {}, ms = 0) => { S.now += ms; const a = await core.run({ staff: 'me', action, args, now: S.now, roll: R }); S.state = applyAnswer(S.state, a); return a; };
  await run('hello'); await run('start', { species: 'vonkel' }); const end = S.now + minutes * MIN, out = { made: 0, set: 0, lit: 0, dry: 0 }, near = LODES.filter(l => ['camp', 'meadow'].includes(l.area));
  while (S.now < end) {
    const lie = near.filter(l => !(S.state.back[l.id] > S.now)); for (let i = 0; i < 2 && lie.length; i++) await run('gather', { ids: [lie.splice(Math.floor(R() * lie.length), 1)[0].id] }, 16000); // two of them on your way
    const n = canMake('paper', S.state.bag); if (n) { await run('craft', { make: 'paper', n: Math.min(n, 3) }, 5000); out.made += Math.min(n, 3); } S.now += 20000;
    if (!(S.state.bag.lanterns.paper > 0)) { out.dry++; continue; } if (R() < 0.5) { await run('light', { lantern: 'paper', use: 'set', land: 'isles', at: [R() * 60, 0, R() * 60] }, 4000); out.set++; } else { await run('light', { lantern: 'paper', use: 'lead' }, 4000); out.lit++; }
  }
  return { ...out, lamps: S.state.lamps.length, left: S.state.bag.lanterns.paper };
}
test('ten minutes of a new player: there is always a lantern to put down or to follow', async () => {
  const L = []; for (let s = 1; s <= 24; s++) L.push(await life(s, 10)); const sum = k => L.reduce((n, q) => n + q[k], 0) / L.length; console.log(`in ten minutes: ${sum('made').toFixed(1)} lanterns made, ${sum('set').toFixed(1)} put down, ${sum('lit').toFixed(1)} followed, ${sum('dry').toFixed(1)} times without one, ${sum('left').toFixed(1)} left`);
  assert.ok(sum('made') > 5); assert.ok(sum('dry') < 1); for (const q of L) assert.ok(q.lamps <= LAMPS);
});
test('nobody is ever stuck: with nothing at all there is still a way to a lantern, wherever you are', () => {
  for (const [k, C] of Object.entries(LANDS)) { const L = lodesOf(C); assert.ok(L.filter(l => l.kind === 'reed').length * MATERIALS.reed.n >= 2 && L.some(l => l.kind === 'quartz'), k); }
  for (const kind of ['jade', 'amber', 'star']) assert.ok(LODES.filter(l => l.kind === kind).length >= 2, kind); assert.ok(MATERIALS.reed.back <= 6 * MIN && MATERIALS.quartz.back <= 6 * MIN);
});

// ------------------------------------------------------------------------------------------------ the page
const bagOf = (store, lang, light) => createBag({ store, t: Object.assign((k, o) => texts(lang)(k, o), { of: a => a[lang === 'nl' ? 0 : 1], lang }), zh: lang === 'zh', icon: () => '', audio: {}, hooks: { light }, save: { settings: {} }, again() {}, go() {}, C: { spots: [] }, hero: () => ({ dust: 0 }), say: (k, o) => say(lang === 'zh', k, o) });
const bagWith = (o = {}) => ({ crystals: 0, dumplings: 0, shards: {}, ...o, stones: { reed: 0, quartz: 0, jade: 0, amber: 0, star: 0, ...o.stones }, lanterns: { paper: 0, jade: 0, gold: 0, sky: 0, ...o.lanterns } });
test('the page: what you can make stands first, in words and numbers, and never more than fits', () => {
  assert.deepEqual(orderOf(bagWith()), KINDS); assert.deepEqual(orderOf(bagWith({ stones: { jade: 2 }, lanterns: { paper: 1 } })), ['jade', 'paper', 'gold', 'sky']); assert.equal(mayMake('paper', bagWith({ stones: { reed: 300, quartz: 300 } })), 20); assert.equal(mayMake('paper', bagWith({ stones: { reed: 9, quartz: 9 }, lanterns: { paper: 97 } })), 2); assert.equal(mayMake('sky', bagWith()), 0);
  const ago = globalThis.navigator, plain = h => h.replace(/<svg.*?<\/svg>/g, '').replace(/<canvas[^>]*><\/canvas>/g, '').replace(/<[^>]*>/g, ' ');
  for (const lang of ['nl', 'zh']) { const t = texts(lang);
    // making itself still works for who comes back to it: one tap, one lantern, and never more than there is
    const sent = [], store = { state: { creatures: [], things: [], spots: {}, coins: 7, bag: bagWith({ stones: { reed: 4, quartz: 1 }, crystals: 2 }) }, do(q, a) { sent.push([q, a]); store.state = { ...store.state, bag: make(a.make, store.state.bag, a.n) }; return Promise.resolve({}); } }, m = bagOf(store, lang), M = m.make; M.pick('paper');
    M.tap({ make: 'paper' }); assert.deepEqual(sent, [['craft', { make: 'paper', n: 1 }]]); M.tap({ make: 'paper' }); assert.equal(sent.length, 2, 'the second of two crystals'); M.tap({ make: 'paper' }); assert.equal(sent.length, 2, 'and then there is nothing left to make it of'); assert.match(M.note, lang === 'nl' ? /You still need 1× quartz/ : /还缺石英×1/); assert.match(M.less('gold'), lang === 'nl' ? /1× jade lantern, 2× amber/ : /玉灯笼×1、琥珀×2/);
    // the bag: what you have, never a button to make one (out of sight since everybody has a house)
    m.open({ shelf: 'use' }); let html = m.html(); assert.doesNotMatch(html, /data-make|data-plan|undefined|NaN|\[object/); assert.match(html, /data-kind="paper"/); assert.doesNotMatch(html, /data-kind="gold"/); if (lang === 'zh') assert.doesNotMatch(plain(html), /[a-z]{3}/i);
    m.tap({ shelf: 'stuff' }); for (const k of Object.keys(MATERIALS)) { m.tap({ kind: k }); assert.ok(plain(m.html()).includes(t('make.at.' + k)), k); } m.tap({ kind: 'coins' }); assert.ok(plain(m.html()).includes(say(lang === 'zh', 'bag.have', { n: 7 })));
    m.tap({ shelf: 'dear' }); assert.ok(m.html().includes(say(lang === 'zh', 'bag.nodear'))); store.state = { ...store.state, things: ['swing', 'koi'] }; html = m.html(); assert.match(html, /data-thing="swing"/); assert.match(html, /data-thing="koi"/); assert.ok(html.includes(say(lang === 'zh', 'bag.ready'))); m.leave();
  } assert.equal(globalThis.navigator, ago);
});
test('who walks along may bring one more, when he knows the material', () => {
  const of = f => SPECIES.find(s => s.family === f).id, s = { team: { walk: ['a', 'b'] }, creatures: [{ id: 'a', species: of('ember') }, { id: 'b', species: of('bloom') }, { id: 'c', species: of('stone') }] }; assert.equal(helper('reed', s), 'b'); assert.equal(helper('amber', s), 'a'); assert.equal(helper('quartz', s), undefined, 'he is at home'); assert.equal(helper('reed', { team: { walk: ['x'] }, creatures: [] }), undefined);
});
test('the shapes: whole, light enough for a small phone, a lantern is half a metre', () => {
  for (const [name, g, most] of [...Object.keys(MATERIALS).map(k => [k, stoneShape(k), 1500]), ...KINDS.map(k => [k, lanternShape(k), 1200]), ['bench', benchShape(), 2500], ['pole', poleShape(), 900]]) { for (const a of ['position', 'normal', 'color']) for (const v of g.attributes[a].array) if (!Number.isFinite(v)) assert.fail(`${name}: ${a}`); assert.ok(g.index.count / 3 <= most, `${name}: ${g.index.count / 3}`); g.computeBoundingBox(); const b = g.boundingBox; if (KINDS.includes(name) && g.name.startsWith('lamp')) assert.ok(b.max.y > 0.47 && b.max.y < 0.53 && b.min.y > -0.05, `${name} ${b.min.y}..${b.max.y}`); }
  assert.equal(stoneShape('reed'), stoneShape('reed'), 'made once'); for (const k of KINDS) assert.match(lampArt(k), /^<svg[^]*<\/svg>$/); for (const k of [...Object.keys(MATERIALS), 'crystal']) assert.match(stoneArt(k), /^<svg[^]*<\/svg>$/); assert.doesNotMatch(KINDS.map(lampArt).join('') + Object.keys(MATERIALS).map(stoneArt).join(''), /NaN|undefined|https?:|id="/); assert.equal(needs('jade', bagWith()).length, 2);
});

// ------------------------------------------------------------------------------------------------ what one is for
const still = (x, y, z, yaw = 0) => ({ x, y, z, yaw, vy: 0, dead: 0, ground: { cy: y } });
test('a lantern stands before you on firm ground, in every land, and never on top of another one', () => {
  let n = 0, no = 0; for (const [k, C] of Object.entries(LANDS)) for (const l of lodesOf(C)) for (const yaw of [0, 2, 4]) {
    const y = floorAt(C, l.x + 0.9, l.z, l.y + 0.35); if (!(Math.abs(y - l.y) < 0.42)) continue; const p = still(l.x + 0.9, y, l.z, yaw), a = spotOf(C, p, yaw); n++; if (!a) { no++; continue; }
    const d = hyp(a[0] - p.x, a[2] - p.z); assert.ok(d > 0.9 && d < 1.7, `${k} ${l.id}: ${d}`); assert.ok(Math.abs(a[1] - y) < 0.6); assert.ok(Math.abs(floorAt(C, a[0], a[2], a[1] + 0.3) - a[1]) < 0.01); const b = spotOf(C, p, yaw, [{ at: a }]); if (b) assert.ok(hyp(a[0] - b[0], a[2] - b[2]) >= 0.8);
  } console.log(`a place to put one down: ${n - no} of ${n}`); assert.ok(no / n < 0.03); assert.equal(spotOf(LANDS.isles, still(0, 400, 0), 0), null, 'not in the air');
});
test('the light that shows the way goes before you and never past the home', () => {
  const me = { x: 2, y: 0, z: 3 }; for (let i = 0; i < 50; i++) { const to = { x: 2 + Math.sin(i) * (i + 0.1), z: 3 + Math.cos(i) * (i + 0.1) }, a = aheadOf(me, to), d = hyp(a.x - me.x, a.z - me.z); assert.ok(d <= 4.6 + 1e-9); assert.ok(d <= Math.max(0, a.d - 0.9) + 1e-9); assert.ok(hyp(to.x - a.x, to.z - a.z) <= a.d + 1e-9); } assert.ok(Number.isFinite(aheadOf(me, me).x));
});
// the whole thing without a picture: put down, picked up, followed home
async function lamps(o = {}) {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), C = LANDS.isles, scene = new THREE.Scene(), l = lodesOf(C)[0], p = still(l.x + 0.9, floorAt(C, l.x + 0.9, l.z, l.y + 0.35), l.z), said = [], sent = [], t = texts('nl'), W = { scene, renderer: { getDrawingBufferSize: v => v.set(390, 844) }, camera: new THREE.PerspectiveCamera(), look: { U: { night: { value: 1 } }, toon: () => new THREE.MeshBasicMaterial() } }; W.camera.position.set(p.x, p.y + 3, p.z - 5); W.camera.lookAt(p.x, p.y, p.z);
  const run = { bag: bagWith({ lanterns: { paper: 3, jade: 1, sky: 1 } }), lamps: [] }, rules = await import('../../web/sky/echo/rules/catch.js'), store = { state: run, async do(a, x) { sent.push([a, x]); const r = x.take !== undefined ? rules.takeLamp(store.state, x.take) : x.use === 'set' ? rules.setLamp(store.state, x) : rules.leadLamp(store.state, x.lantern); if (typeof r === 'string') throw Object.assign(new Error(r), { code: r }); store.state = { ...store.state, bag: r.bag, lamps: r.lamps ?? store.state.lamps }; return {}; } }, lit = [], S = { to: null };
  const L = createLight({ w: W, C, me: p, p, t: Object.assign((k, q) => t(k, q), { of: a => a[0] }), store, audio: {}, ui: { say: x => said.push(x) }, home: () => S.to, night: () => ({ extra: a => { lit.push(a); } }), ...o }); return { L, p, said, sent, store, scene, S, lit, go: (sec, f) => { for (let i = 0; i < sec * 30; i++) { f?.(i / 30); L.update(1 / 30); } } };
}
test('put down, it lights the ground and you can take it back; and everything is tidied up', async () => {
  const G = await lamps(), was = G.scene.children.length; assert.equal(G.L.near, null); assert.equal(G.L.set('jade'), true); G.go(1); assert.equal(G.L.list.length, 1); assert.equal(G.lit.at(-1).length, 1); assert.equal(G.lit.at(-1)[0].r, LANTERNS.jade.wide); assert.equal(G.L.near.name, LANTERNS.jade.name[0]); assert.equal(G.store.state.bag.lanterns.jade, 0);
  G.L.near.use(); G.go(2); assert.equal(G.store.state.bag.lanterns.jade, 1); assert.equal(G.L.list.length, 0); assert.equal(G.L.near, null); assert.deepEqual(G.lit.at(-1), []); G.p.ground = null; assert.equal(G.L.set('jade'), false, 'not in the air'); assert.equal(G.sent.length, 2, 'and nothing is asked of the server'); assert.equal(G.said.length, 1);
  G.L.dispose(); assert.equal(G.scene.children.length, was - 1); const I = await lamps({ quiet: () => true }); assert.equal(I.L.set('paper'), false); I.L.dispose();
});
test('followed: it stays a few metres before you, brings you to the door, and is gone; without a home nothing is spent', async () => {
  const G = await lamps(); assert.equal(G.L.way(), null); assert.equal(G.L.lead('sky'), false); assert.equal(G.sent.length, 0); G.S.to = { id: 'nest', x: G.p.x + 40, y: G.p.y, z: G.p.z, name: 'het nest' }; assert.equal(G.L.lead('sky'), true); assert.match(G.said[0], /het nest/); let most = 0, least = 99;
  G.go(9, s => { G.p.x += 5 / 30 * (hyp(G.p.x - G.S.to.x, 0) > 2 ? 1 : 0); if (s > 1.5 && s < 6 && G.L.fly) { const d = G.L.fly.x - G.p.x; most = Math.max(most, d); least = Math.min(least, d); } }); console.log(`the light goes ${least.toFixed(1)} to ${most.toFixed(1)} m before somebody who runs`); assert.ok(least > 0.8 && most < 6); G.go(6); assert.equal(G.L.fly, null, 'you are there'); assert.equal(G.store.state.bag.lanterns.sky, 0); assert.equal(G.store.state.lamps.length, 0);
  G.p.x = G.S.to.x - 2000; assert.equal(G.L.lead('paper'), true); let far = 0; for (let i = 0; i < 3000 && G.L.fly && !G.L.fly.end; i++) { G.p.x += 0.4; far += 0.4; G.L.update(1 / 30); } assert.ok(Math.abs(far - LANTERNS.paper.lead) < 6, 'a simple one goes ' + far.toFixed(0) + ' m'); G.go(1); G.S.to = null; G.go(4); assert.equal(G.L.fly, null); G.L.dispose();
});
test('the page says what one is for, and shows the way only when there is one', () => {
  for (const lang of ['nl', 'zh']) {
    const t = texts(lang), did = []; let to = null; const store = { state: { creatures: [], things: [], spots: {}, bag: bagWith({ lanterns: { paper: 2, gold: 1 } }) }, do: () => Promise.resolve({}) }, m = bagOf(store, lang, () => ({ way: () => to, use: (h, k) => did.push([h, k]) })); m.open('paper');
    let h = m.html(); assert.ok(h.includes(t('light.set'))); assert.ok(!h.includes(t('light.lead'))); to = { x: 0, z: 0 }; h = m.html(); assert.ok(h.includes(t('light.lead'))); m.tap({ lamp: 'set' }); m.tap({ lamp: 'lead' }); assert.deepEqual(did, [['set', 'paper'], ['lead', 'paper']]); store.state = { ...store.state, bag: bagWith() }; assert.doesNotMatch(m.html(), /data-lamp/); m.leave();
  }
});
test('nobody speaks of catching any more: not in a text, not in a hint, not in the book, the guide or a picture', () => {
  const dir = new URL('../../web/sky/', import.meta.url), files = readdirSync(dir, { recursive: true }).filter(f => /\.js$/.test(f) && !f.includes('vendor')), bad = [], FINE = /Catch the parcels|I never catch anything/; for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[^]*?\*\/|(^|[\s;])\/\/.*$/gm, ''); for (const m of s.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) if (!FINE.test(m[2]) && /\b(catch|caught) (it|them|an?)\b|throw [^'"]*(lantern|lamp)|lantern[^'"]*throw|sneak|收服|捕捉|捕获|扔灯|抛灯|灯笼结交|水晶结交/i.test(m[2])) bad.push(f + ': ' + m[2].slice(0, 80)); } assert.deepEqual(bad, []);
  for (const f of files) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /\.do\('(catch|befriend)'/, f + ' asks for it');
});
