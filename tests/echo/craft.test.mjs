// ECHO ISLES: what a lantern is made of. Where it lies, how far you walk for it, how many throws an animal takes, and the page to make them.
//   node --test tests/echo/craft.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { floorAt, P } from '../../web/sky/sim.js';
import { LODES, LANTERNS, MATERIALS, catchChance, canMake, make, needs } from '../../web/sky/echo/rules/catch.js';
import { LAY, BENCHES, landOf, lodesOf, benchesOf } from '../../web/sky/echo/lodes.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { rng } from '../../web/sky/echo/rules/rand.js';
import { MIN } from '../../web/sky/echo/rules/clock.js';
import { HOMES, FINDS } from '../../web/sky/echo/rules/homes.js';
import { orderOf, mayMake, createMake, KINDS } from '../../web/sky/echo/book_make.js';
import { helper } from '../../web/sky/echo/craft.js';
import { stoneShape, lanternShape, benchShape } from '../../web/sky/echo/craft_shapes.js';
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

// ------------------------------------------------------------------------------------------------ how many throws
test('throws: an ordinary one in one or two; a rare one asks for a better lantern and for coming from behind', () => {
  const R = rng(5), mean = o => { let n = 0; for (let i = 0; i < 4000; i++) { let trust = 0; for (let k = 1; ; k++) { if (R() < catchChance({ level: 6, best: 6, ...o, unseen: o.unseen && k === 1, trust }).chance) { n += k; break; } trust = Math.min(0.5, trust + 0.1); } } return n / 4000; }, rows = {};
  for (const rarity of ['common', 'uncommon', 'rare', 'mythic']) for (const lantern of KINDS) rows[`${rarity} ${lantern}`] = [mean({ rarity, lantern }), mean({ rarity, lantern, unseen: true })]; console.log('throws on average, seen / from behind: ' + Object.entries(rows).map(([k, [a, b]]) => `${k} ${a.toFixed(1)}/${b.toFixed(1)}`).join(', '));
  assert.ok(rows['common paper'][0] < 1.6 && rows['common paper'][1] < 1.2); assert.ok(rows['uncommon paper'][0] < 2.4); assert.ok(rows['rare paper'][0] > 3 && rows['rare gold'][1] < 1.6); assert.ok(rows['mythic paper'][0] > 6 && rows['mythic sky'][1] < 3); for (const r of ['common', 'uncommon', 'rare', 'mythic']) for (let i = 1; i < KINDS.length; i++) assert.ok(rows[`${r} ${KINDS[i]}`][0] <= rows[`${r} ${KINDS[i - 1]}`][0] + 0.05);
});
async function life(seed, minutes, sneaks) { // somebody who walks about the first isles, picks up what lies there, makes lanterns and throws them
  const db = memoryDb(), R = rng(seed), core = createCore(db, { HOMES, FINDS }), S = { state: emptyState(), now: 1.76e12 + seed * 7 * MIN }, run = async (action, args = {}, ms = 0) => { S.now += ms; const a = await core.run({ staff: 'me', action, args, now: S.now, roll: R }); S.state = applyAnswer(S.state, a); return a; };
  await run('hello'); await run('start', { species: 'vonkel' }); const end = S.now + minutes * MIN, first = [], out = { throws: 0, dry: 0, made: 0, got: 0 }; const near = LODES.filter(l => ['camp', 'meadow'].includes(l.area));
  while (S.now < end) {
    const lie = near.filter(l => !(S.state.back[l.id] > S.now)); for (let i = 0; i < 2 && lie.length; i++) await run('gather', { ids: [lie.splice(Math.floor(R() * lie.length), 1)[0].id] }, 16000); // two of them on your way
    const n = canMake('paper', S.state.bag); if (n) { await run('craft', { make: 'paper', n: Math.min(n, 3) }, 5000); out.made += Math.min(n, 3); }
    const w = wildsAt(S.now, HOMES).filter(q => q.area === 'meadow' && !S.state.gone.includes(q.id)).sort((a, b) => a.level - b.level)[0]; S.now += 20000; if (!w) continue; if (!(S.state.bag.lanterns.paper > 0)) { out.dry++; continue; }
    for (let k = 0; k < 4 && S.state.bag.lanterns.paper > 0; k++) { let a; try { a = await run('catch', { wild: w.id, lantern: 'paper', unseen: sneaks && !k }, 9000); } catch (e) { if (e.code === 'gone') break; throw e; } out.throws++; if (first.length < 3) first.push(a.chance); if (a.ok) { out.got++; break; } }
  }
  return { ...out, first, left: S.state.bag };
}
test('ten minutes of a new player: the first three friends come almost by themselves, and there is always a lantern again', async () => {
  const L = []; for (let s = 1; s <= 24; s++) L.push(await life(s, 10, s % 2)); const sum = k => L.reduce((n, q) => n + q[k], 0) / L.length; console.log(`in ten minutes: ${sum('throws').toFixed(1)} throws, ${sum('got').toFixed(1)} friends, ${sum('made').toFixed(1)} lanterns made, ${sum('dry').toFixed(1)} times without one`);
  for (const q of L) assert.deepEqual(q.first.filter(c => c < 0.95 && c !== 0.22 && c > 0.3), [], 'the first throws'); assert.ok(sum('got') > 5); assert.ok(sum('dry') < 1); assert.ok(sum('throws') / sum('got') < 2.2, 'about one or two a friend');
});
test('nobody is ever stuck: with nothing at all there is still a way to a lantern, wherever you are', () => {
  for (const [k, C] of Object.entries(LANDS)) { const L = lodesOf(C); assert.ok(L.filter(l => l.kind === 'reed').length * MATERIALS.reed.n >= 2 && L.some(l => l.kind === 'quartz'), k); }
  for (const kind of ['jade', 'amber', 'star']) assert.ok(LODES.filter(l => l.kind === kind).length >= 2, kind); assert.ok(MATERIALS.reed.back <= 6 * MIN && MATERIALS.quartz.back <= 6 * MIN);
});

// ------------------------------------------------------------------------------------------------ the page
const bagWith = (o = {}) => ({ crystals: 0, dumplings: 0, shards: {}, ...o, stones: { reed: 0, quartz: 0, jade: 0, amber: 0, star: 0, ...o.stones }, lanterns: { paper: 0, jade: 0, gold: 0, sky: 0, ...o.lanterns } });
test('the page: what you can make stands first, in words and numbers, and never more than fits', () => {
  assert.deepEqual(orderOf(bagWith()), KINDS); assert.deepEqual(orderOf(bagWith({ stones: { jade: 2 }, lanterns: { paper: 1 } })), ['jade', 'paper', 'gold', 'sky']); assert.equal(mayMake('paper', bagWith({ stones: { reed: 300, quartz: 300 } })), 20); assert.equal(mayMake('paper', bagWith({ stones: { reed: 9, quartz: 9 }, lanterns: { paper: 97 } })), 2); assert.equal(mayMake('sky', bagWith()), 0);
  const ago = globalThis.navigator; for (const lang of ['nl', 'zh']) { const t = texts(lang), sent = [], store = { state: { bag: bagWith({ stones: { reed: 4, quartz: 1 }, crystals: 2 }) }, do(q, a) { sent.push([q, a]); store.state = { bag: make(a.make, store.state.bag, a.n) }; return Promise.resolve({}); } }, m = createMake({ store, t, icon: () => '', audio: {} }); m.open();
    const plain = h => h.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]*>/g, ' '), html = m.html(); assert.equal(m.kind, 'paper'); assert.match(plain(html), /4\/2/); assert.match(plain(html), /1\/1/); assert.doesNotMatch(html, /undefined|NaN|\[object/); if (lang === 'zh') assert.doesNotMatch(plain(html), /[a-z]{3}/i);
    m.tap({ make: 'paper' }); assert.deepEqual(sent, [['craft', { make: 'paper', n: 1 }]]); m.tap({ make: 'paper' }); assert.equal(sent.length, 2, 'the second of two crystals'); m.tap({ make: 'paper' }); assert.equal(sent.length, 2, 'and then there is nothing left to make it of'); assert.match(plain(m.html()), lang === 'nl' ? /Je mist nog 1× kwarts/ : /还缺石英×1/); m.tap({ make: 'gold' }); assert.match(plain(m.html()), lang === 'nl' ? /1× jade lantaarn, 2× barnsteen/ : /玉灯笼×1、琥珀×2/); assert.equal(m.kind, 'gold');
    for (const k of [...Object.keys(MATERIALS), 'crystal']) { m.tap({ stuff: k }); assert.ok(plain(m.html()).includes(k === 'crystal' ? t('make.crystal.of') : t('make.at.' + k)), k); } m.leave(); } assert.equal(globalThis.navigator, ago);
});
test('who walks along may bring one more, when he knows the material', () => {
  const of = f => SPECIES.find(s => s.family === f).id, s = { team: { walk: ['a', 'b'] }, creatures: [{ id: 'a', species: of('ember') }, { id: 'b', species: of('bloom') }, { id: 'c', species: of('stone') }] }; assert.equal(helper('reed', s), 'b'); assert.equal(helper('amber', s), 'a'); assert.equal(helper('quartz', s), undefined, 'he is at home'); assert.equal(helper('reed', { team: { walk: ['x'] }, creatures: [] }), undefined);
});
test('the shapes: whole, light enough for a small phone, a lantern is half a metre', () => {
  for (const [name, g, most] of [...Object.keys(MATERIALS).map(k => [k, stoneShape(k), 1500]), ...KINDS.map(k => [k, lanternShape(k), 1200]), ['bench', benchShape(), 2500]]) { for (const a of ['position', 'normal', 'color']) for (const v of g.attributes[a].array) if (!Number.isFinite(v)) assert.fail(`${name}: ${a}`); assert.ok(g.index.count / 3 <= most, `${name}: ${g.index.count / 3}`); g.computeBoundingBox(); const b = g.boundingBox; if (KINDS.includes(name) && g.name.startsWith('lamp')) assert.ok(b.max.y > 0.47 && b.max.y < 0.53 && b.min.y > -0.05, `${name} ${b.min.y}..${b.max.y}`); }
  assert.equal(stoneShape('reed'), stoneShape('reed'), 'made once'); for (const k of KINDS) assert.match(lampArt(k), /^<svg[^]*<\/svg>$/); for (const k of [...Object.keys(MATERIALS), 'crystal']) assert.match(stoneArt(k), /^<svg[^]*<\/svg>$/); assert.doesNotMatch(KINDS.map(lampArt).join('') + Object.keys(MATERIALS).map(stoneArt).join(''), /NaN|undefined|https?:|id="/); assert.equal(needs('jade', bagWith()).length, 2);
});
