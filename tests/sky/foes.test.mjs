// ONLY TO FIGHT: the kinds of places/foes.js. That they are nobody's friend, where their packs stand (away from everything quiet), that two phones see the same ones, how each notices you, and that
// every heavy blow shows itself long enough, rests in between and never fells you at once. The Mooguards, who came first, have mooguard.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, SPECIES, isFoe } from '../../web/sky/echo/rules/species.js';
import { FOE_KINDS } from '../../web/sky/echo/rules/giants.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
import { HOMES } from '../../web/sky/echo/rules/homes.js';
import { HABITATS } from '../../web/sky/echo/rules/habitat.js'; import { land as whole, world } from './tools/whole.mjs'; import { campOf } from '../../web/sky/echo/camp/plan.js'; import { CORNERS } from '../../web/sky/echo/habitat/ground.js';
import { PACK_MOST, WINDOW, bandOf, wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { HOMES as TALES } from '../../web/sky/echo/rules/tale_foes.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';
import { createCombat } from '../../web/sky/combat/rules.js';
import { createAggro } from '../../web/sky/combat/aggro.js';

const DO = { brinehound: ['saltleap', 'brinebreath'], wreckclaw: ['anchorfall', 'hulldrop'], reedwraith: ['reedspear', 'reedrise'], leafreaper: ['reaping', 'leafdive'], thornboar: ['bramblerun', 'thornburst'], eavesfang: ['stonefall', 'gutterjet'], shroudwing: ['shroudsweep', 'duskdust'], weirfang: ['weirlunge', 'lampshock'], shearlynx: ['shearcross', 'hedgepounce'], hollowmount: ['carousel', 'lampbreath'] };
const KINDS = FOE_KINDS.map(k => k.id).filter(id => !['mooguard', 'hornlance', 'ironyoke', 'horncaptain'].includes(id)) /* the herd of the Horned Kingdom: mooguard.test.mjs, bull_guard.test.mjs */, T0 = 20000 * 86400000, LAND = { bellwater: 28, skerry: 20, haunt: 6, castle: 1, peak: 10 }, // FREE: what others lay there, on branches of their own (the duel court of Ebbstone, the parks with stone tables, the Dancing Ladle): x, z and how far a pack stays from it
  FREE = { bellwater: [[16, 46, 20], [53, 38, 30]], skerry: [[180, -107, 40]], haunt: [[30, 40, 20]], castle: [[-10, 29, 20]], peak: [[11, 58, 20], [-24, 56, 20]] }; for (const land in LAND) FREE[land].push([...campOf(land).at, 20]); /* the training camp, wherever it lies */ // how many packs at least
const course = {}; for (const land of Object.keys(LAND)) { course[land] = (await import(`../../web/sky/places/${land}.js`)).makeCourse(); course[land].late?.(); }
const homes = land => LANDS[land].HOMES, packs = land => homes(land).filter(h => KINDS.includes(h.herd)), far = (a, b) => Math.hypot((a.cx ?? a.x) - (b.cx ?? b.x), (a.cz ?? a.z) - (b.cz ?? b.z));

test('only to fight: no friend, no page in the book, nothing to gather them with', () => {
  assert.ok(KINDS.length >= 10); for (const id of KINDS) { assert.ok(isFoe(id), id); assert.ok(!SPECIES.some(s => s.id === id), id + ' stands among the friendly kinds'); assert.ok(!HABITATS[id], id + ' has a home you can build');  }
});

test('packs of one to five, always there, each grown and of the level of its place; the same ones on every phone', () => {
  for (const land of Object.keys(LAND)) { const all = homes(land), mine = packs(land); assert.ok(mine.length >= LAND[land], land);
    for (let n = 0; n < 60; n++) { const t = T0 + n * WINDOW / 2, l = wildsAt(t, all), again = wildsAt(t, all.slice()); assert.deepEqual(l.map(w => [w.id, w.species, w.level]), again.map(w => [w.id, w.species, w.level]));
      for (const h of mine) { const here = l.filter(w => w.home === h.id), [lo, hi] = bandOf(h.id); assert.ok(h.slots >= 1 && h.slots <= PACK_MOST); assert.equal(here.length, h.slots, h.id); for (const w of here) { assert.equal(w.species, h.herd); assert.ok(w.level >= lo && w.level <= hi, `${h.id} ${w.level}`); } } } }
  for (const [name, list] of [['isles', HOMES], ...Object.entries(LANDS).filter(([k]) => !LAND[k]).map(([k, l]) => [k, l.HOMES])]) assert.ok(!list.some(h => KINDS.includes(h.herd)), name);
});

test('the friendly animals did not move house for them', () => {
  for (const land of Object.keys(LAND)) { const all = homes(land), rest = all.filter(h => !KINDS.includes(h.herd)), key = l => l.filter(w => !KINDS.includes(w.species)).map(w => [w.id, w.species, w.level, w.temper].join()).sort();
    for (let n = 0; n < 40; n++) { const t = T0 + n * WINDOW / 2; assert.deepEqual(key(wildsAt(t, all)), key(wildsAt(t, rest))); } }
});

test('a walk apart, and away from every quiet place: where you arrive, the people, the resting places, the homes of the others, the animals of the tales', () => {
  for (const land of Object.keys(LAND)) { const C = course[land], mine = packs(land), quiet = [['the start', C.start, 30], ...(C.checkpoints || []).map(o => ['a stone', o, 8.5]), ...C.homes.filter(h => !KINDS.includes(h.herd)).map(h => ['home ' + h.id, h, 12]), ...Object.values(TALES).filter(q => q.land === land).map(q => ['tale ' + q.id, q, 30]),
    ...Object.values(HABITATS).filter(q => q.land === land).map(q => ['the home you build for ' + q.id, { x: q.at[0], z: q.at[1] }, 15]), ...(C.discover || []).map(o => ['to discover ' + o.id, o, 9]), ...(CORNERS[land] || []).map(([x, z, r]) => ['the corner of a princess', { x, z }, r + 10]), ...FREE[land].map(([x, z, r]) => ['what others lay at ' + x + ' ' + z, { x, z }, r]), ...(land === 'peak' ? C.guards.filter(g => g.giant && g.y > -4).map(g => ['the giant ' + g.id, g, 52]) : [])];
    for (const h of mine) { for (const [what, o, least] of quiet) assert.ok(far(h, o) >= least, `${h.id} is ${far(h, o).toFixed(1)} m from ${what}`); for (const o of mine) if (o !== h) assert.ok(far(h, o) > 24, `${h.id} and ${o.id}`); } }
});

test('on the lightest setting a whole pack is there within half a minute when you come near, each on ground you can stand on', async () => {
  for (const land of Object.keys(LAND)) { const C = await whole(land), l = wildsAt(T0, C.homes); for (const h of C.homes.filter(h => h.roam)) { const q = l.filter(w => w.home === h.id), X = world(C, l, { x: h.x + 8.5, y: h.y, z: h.z + 8.5 }), there = () => q.every(w => X.wild.list.get(w.id)?.B); let s = 0; while (s < 30 && !there()) s += X.step(h); assert.ok(there(), `${h.id}: ${q.filter(w => X.wild.list.get(w.id)?.B).length} of ${q.length}`); } }
});

test('each notices you in its own way: the quick one from afar, the hidden ones only close by but on every side', () => {
  const see = (id, d, side) => { const o = { wild: { id: 'a', species: id, temper: 'brave', level: 30, stage: 1, area: 'grove' }, home: { id: 'h', x: 0, y: 0, z: 0, r: 4, area: 'grove' }, b: { x: 0, y: 0, z: 0, yaw: side ? Math.PI : 0, run: 4, walk: 1, stuck: 0 }, B: { busy: false, do() {}, mood() {}, lookAt() {}, walk() {} }, here: true, fade: 1, q: [], temper: { bold: 0 } };
    const wilds = { list: new Map([['a', o]]), hold() {}, nav: { go() {}, stop() {}, turn() {} } }, p = { x: 0, y: 0, z: d, vx: 0, vz: 0, ground: {} }, A = createAggro({ C: { start: { x: 200, y: 0, z: 200 } }, p, wilds: () => wilds, hero: () => ({ level: 5, wins: 9 }), sees: () => true });
    for (let t = 0; t < 14; t += 1 / 30) { A.update(1 / 30, true); if (o.anger) return true; } return false; };
  for (const id of KINDS) { const s = BY_ID[id]; assert.ok(s.sees >= 3.5 && s.sees <= 7, id); assert.ok(see(id, s.sees - .3, false), id + ' does not see you before it'); assert.ok(!see(id, s.sees + .6, false), id + ' sees too far'); assert.equal(see(id, s.sees - .3, true), !!s.hides, id + ' from behind'); }
});

test('at most two heavy blows, each with a second to see it, a rest, no life taken back and never the whole of your life', () => {
  for (const id of KINDS) { assert.deepEqual(KITS[id].strings.map(q => q.line.replace('!', '')), DO[id]); for (const q of KITS[id].strings) assert.ok(q.cool >= 8, q.line + ' has no rest');
    const level = 12, pack = id === 'wreckclaw' ? 2 : 3, F = createCombat({ player: { x: 0, y: 0, z: 2.4, yaw: Math.PI, vx: 0, vz: 0, ground: true }, floor: () => 0, stats: { skills: [], level }, seed: 7, enemies: Array.from({ length: pack }, (_, i) => ({ species: id, id: 'e' + i, stage: 1, level: level + 3, x: i - 1, y: 0, z: 0 })) });
    let was = F.hero.hp, worst = 0; const last = {}, signs = {}; for (let t = 0; t < 40 && F.hero.hp > 0; t += 1 / 60) { const full = F.enemies.map(e => e.hp); F.step(1 / 60, {}); worst = Math.max(worst, was - F.hero.hp); was = F.hero.hp;
      F.enemies.forEach((e, i) => { assert.ok(e.hp <= full[i] + 1e-6, id + ' takes life back'); const k = e.cue?.id; if (DO[id].includes(k) && last[i] !== e.cue) signs[k] ??= e.cue; last[i] = e.cue; }); }
    assert.ok(worst > 0, id + ' never hits'); assert.ok(worst < F.hero.max * .6, `${id} takes ${Math.round(100 * worst / F.hero.max)}% at once`); assert.ok(Object.keys(signs).length, id + ' shows nothing'); for (const k in signs) assert.ok(signs[k].duration >= 1, `${k} shows itself ${signs[k].duration} s`); }
});
