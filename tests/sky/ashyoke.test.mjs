// 牛肉面 in his Slag Yard: the book, his signs, a way out of every blow on foot, his borders, the road to him, and how strong he is as a whole.
// node --test tests/sky/ashyoke.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { ACTS } from '../../web/sky/combat/rt_peril.js';
import { MOST } from '../../web/sky/combat/rt_beat.js';
import { GIANTS as KITS } from '../../web/sky/combat/rt_kits.js';
import { reached } from '../../web/sky/combat/rt_evade.js';
import { DT, dist } from '../../web/sky/combat/rt_space.js';
import { ID, KEEPS, SIGN, marksOf } from '../../web/sky/combat/rt_ashyoke.js';
import { WILD_GIANTS, GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { YARD } from '../../web/sky/places/peak.js'; import { FORE, LINE, BACK } from '../../web/sky/places/peak_road.js'; import { out } from '../../web/sky/places/peak_turn.js'; import { ROADS } from '../../web/sky/places/bull_land.js';
import { createRace, newRunner } from '../../web/sky/sim.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { PLACES } from '../../web/sky/echo/snow/places.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';

const R = await load(), OWN = ['hook', 'brunt', 'stamp', 'cracks', 'chains', 'about', 'tread'], SPEED = 5, SEES = .3;
const many = (n, kind, watch, more = {}) => Array.from({ length: n }, (_, i) => R.fight(ID, kind, { seed: i + 1, watch, live: true, ...more }));

test('he is in the book as one of the wild ones, in English and Chinese, and the service lets him be hunted', () => {
  const G = WILD_GIANTS.find(g => g.id === ID); assert.ok(G && GIANT[ID] === G); assert.ok(!GIANTS.some(g => g.id === ID)); assert.ok(OPEN_GIANTS.includes(ID)); assert.equal(G.level, 43) /* the giants stand higher since 26-12 (GIANT in echo/rules/giants.js) */; assert.equal(G.land, 'peak');
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); assert.ok(g.wild && g.giant); assert.deepEqual(g.team, [[ID, G.level]]); for (const l of [G.name, G.hint, G.note, ...G.hints]) { assert.equal(l.length, 2); assert.match(l[1], /[一-龥]/); }
});

test('three acts: the first only teaches four blows, the floor and the chains come with the second, the great blow with the third', () => {
  const by = [new Set(), new Set(), new Set()]; many(4, 'good', F => { const c = F.primary.cue; if (c && !c.light) by[F.primary.phase - 1].add(c.id); });
  assert.deepEqual([...by[0]].sort(), ['about', 'brunt', 'hook', 'stamp']); for (const k of ['cracks', 'chains', 'tread']) assert.ok(by[1].has(k), k); assert.ok(by[2].has('anvil') && !by[1].has('anvil')); assert.equal(KITS[ID].length, 3); assert.equal(ACTS[ID].great.id, 'anvil');
});

test('every heavy mark is seen long enough before it lands, never more than two dangers lie there at once, and after his great blow he stands open', () => {
  let n = 0, cue = null, born = new Map(), opened = 0, anvils = 0;
  many(10, 'good', F => {
    const e = F.primary; for (const v of F.events) if (v.type === 'impact' && v.from === e && v.shape && !v.shape.lies && !cue?.light && v.shape.range > .2) { const seen = F.t - (born.get(v.shape.at) ?? F.t); assert.ok(seen >= .8 - 2 * DT, `${cue?.id}: ${seen.toFixed(2)} s`); n++; }
    if (e.cue && e.cue !== cue) { cue = e.cue; born = new Map(); if (cue.id === 'anvil') anvils++; } for (const s of e.cue?.marks || []) if (s.range > .2 && !born.has(s.at)) born.set(s.at, F.t);
    if (cue?.id === 'anvil' && !e.cue) { cue = null; if (e.open >= 1.2) opened++; }
    assert.ok(new Set((e.lies || []).map(s => s.group)).size <= 2);
  });
  assert.ok(n > 150, n + ' marks'); assert.ok(anvils > 5 && opened >= anvils - 6, `${opened} of ${anvils}`);
});

test('from a thousand places there is a way out of every blow of his, on foot, for who looks up ' + SEES + ' s late', () => {
  // The rules themselves, one blow at a time; you never roll and never strike, you only walk at 5 m/s, and you know only what is on the floor.
  const count = {}, caught = {}; let n = 0;
  for (let seed = 1; n < 1000 && seed < 120; seed++) {
    const known = new Map(); let way = null, till = 0;
    // one fight, driven by hand
    const W = R.walk(ID, seed); const { D } = W, F = D.F, e = F.primary; let last = null, from = null;
    for (let i = 0; i < 60 * 150 && n < 1000; i++) {
      F.hero.hp = F.hero.max; F.hero.safe = 0; F.hero.spared = F.hero.winded = F.hero.unburnt = 0; F.hero.hurled = F.hero.lashed = null; e.summoned ||= { left: 0 }; /* one blow at a time: no breath lost, and his herd stays away */ if (i === 60 * 30 || i === 60 * 90) e.hp = Math.round(e.max * (i === 60 * 30 ? .67 : .33));
      const p = F.player, c = e.cue; if (c && c !== last) { last = c; if (OWN.includes(c.id) || c.id === 'anvil') { n++; count[c.id] = (count[c.id] || 0) + 1; } from = c.light ? null : c.id; }
      for (const s of F.warnings) if (!known.has(s) && s.range > .2) known.set(s, F.t);
      const live = F.warnings.filter(s => !s.done && s.range > .2 && s.tagged !== -1 && F.t - known.get(s) >= SEES && true), soon = s => (s.lies ? (s.started ? 0 : s.at - s.t) : s.at - (s.source.cue?.t ?? 0));
      const wet = (at, t) => live.some(s => s.lies && t >= soon(s) - .15 && reached(s, at, .15)), bad = (at, t) => live.some(s => !s.lies && Math.abs(t - soon(s)) < .07 && reached(s, at, .15));
      const ground = q => { const y = F.floor(q.x, q.z, p.y); return Number.isFinite(y) && Math.abs(y - p.y) < .6 && dist(q, e.home) < 14; };
      if (F.t >= till) { // looks for the nearest place where nothing of this comes down, and that it can reach before
        till = F.t + .05; const kept = way && { a: way.a, len: Math.max(0, way.len - SPEED * 4 * DT) }; way = null; const home = Math.atan2(e.home.x - p.x, e.home.z - p.z); let best = 1e9;
        const ends = live.map(soon), longest = Math.max(.2, ...ends) + .2;
        const run = (a, len) => { let dry = false, q = p; for (let t = .05; t <= longest; t += .05) { const l = Math.min(len, t * SPEED); q = { x: p.x + Math.sin(a) * l, y: p.y, z: p.z + Math.cos(a) * l }; if (l < len && Math.round(t / .05) % 4 === 0 && !ground(q) || bad(q, t)) return false; if (!wet(q, t)) dry = true; else if (dry) return false; } return dry && ground({ x: p.x + Math.sin(a) * len, y: p.y, z: p.z + Math.cos(a) * len }); };
        if (run(0, 0)); else if (kept && run(kept.a, kept.len)) way = kept; /* who has chosen goes on */ else for (let k = 0; k < 20; k++) { const a = home + k * Math.PI / 10; for (let len = .5; len < 9; len += .5) { if (len >= best) break; if (run(a, len)) { best = len; way = { a, len }; break; } } }
        if (!live.length) { const a = seed * 2.4 + Math.floor(F.t / 3) * 1.9, x = e.home.x + Math.sin(a) * 6 - p.x, z = e.home.z + Math.cos(a) * 6 - p.z; if (Math.hypot(x, z) > .6) way = { a: Math.atan2(x, z), len: Math.hypot(x, z) }; } // another place before the next
      }
      W.step(way ? way.a : null, SPEED);
      for (const v of F.events) if (v.type === 'hurt' && true) { if (!v.shape?.lies && !from) continue; /* a quick blow you roll out of */ const k = v.shape.id && v.shape.lies ? 'lies ' + v.shape.id : from; caught[k] = (caught[k] || 0) + 1; }
      if (F.result) break;
    }
  }
  assert.ok(n >= 1000, n + ' blows'); for (const k of OWN) assert.ok(count[k] > 12 /* RHYTHM: was 20 in a shorter fight; fewer blows and longer rests */, k + ' ' + count[k]);
  const floor = Object.keys(caught).filter(k => k.startsWith('lies')).reduce((a, k) => { const v = caught[k]; delete caught[k]; return a + v; }, 0); // his body may push you onto the lava: a small burn, less than once in a hundred blows
  assert.deepEqual(caught, {}, JSON.stringify({ caught, count })); assert.ok(floor < n / 100, floor + ' times on the lava');
});

test('he never leaves his yard, and his run stops before its edge', () => {
  let far = 0; for (const k of ['good', 'careless']) many(6, k, F => { far = Math.max(far, dist(F.primary, F.primary.home)); }); assert.ok(far <= KEEPS + 1, far.toFixed(1)); assert.ok(far < YARD.r - 1);
});

test('a friend who looks on can lay the same marks from a few numbers', () => {
  const seen = new Set(); many(6, 'good', F => { const c = F.primary.cue; if (!c?.set || c.id === 'herdcall' || seen.has(c)) return; seen.add(c); const q = c.ring || F.primary, l = marksOf(c.id, { x: q.x, y: q.y, z: q.z, yaw: c.ring ? c.ring.gap : c.yaw, first: c.first, phase: F.primary.phase, duration: c.duration });
    assert.equal(l.length, c.marks.length, c.id); l.forEach((s, i) => { const o = { ...c.marks[i], ...c.marks[i].full }; for (const k of ['x', 'z', 'range', 'at']) assert.ok(Math.abs(s[k] - o[k]) < .3, c.id + ' ' + k); }); }); assert.ok(seen.size > 20);
});

test('without one jump you walk from the first gate of his kingdom over the lava, through the Horned Gate onto the long road, and from the last gate over the bridge into his yard', () => {
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID), walk = (from, to) => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); Object.assign(p, { x: from[0], y: from[2] ?? .5, z: from[1] }); p.last = { x: p.x, y: p.y, z: p.z };
    for (const [x1, z1] of to) { let t = 0; for (; Math.hypot(x1 - p.x, z1 - p.z) > .6 && t < 12; t += DT) { const x = x1 - p.x, z = z1 - p.z, l = Math.hypot(x, z); W.step({ me: { x: x / l, z: z / l, jump: false, slide: false, use: false } }); } assert.ok(t < 12, `stops at ${[p.x, p.y, p.z].map(v => v.toFixed(1))}`); } return p; };
  const a = walk([272, 37.4, 9], [...ROADS.main.pts, ...[[-61, 28], [-60, 11.5], [-57.2, 1.4], [-60, -5], [FORE.x, FORE.z], ...LINE].map(q => out(...q))]); assert.ok(a.ground); const b = walk(out(BACK.x, BACK.z), [[g.stand.x, g.stand.z]]); assert.ok(b.ground && Math.abs(b.y - g.stand.y) < .3);
});

test('the whole fight stays in its target, everybody sees the second act, and no single blow decides it', () => {
  let worst = 0; const watch = F => { for (const v of F.events) if (v.type === 'hurt') worst = Math.max(worst, v.amount / F.hero.max); }, of = (kind, n) => { const l = many(n, kind, watch), w = l.filter(q => q.result === 'win'); return { l, share: w.length / n, middle: w.map(q => q.seconds).sort((a, b) => a - b)[w.length >> 1] }; };
  const good = of('good', 32), normal = of('normal', 32), careless = of('careless', 16), all = `good ${good.share}, normal ${normal.share}, careless ${careless.share}, ${normal.middle} s`;
  assert.ok(good.share >= .65 && good.share >= normal.share, all); assert.ok(normal.share >= .35 && normal.share <= .8, all); assert.ok(careless.share <= .3 && careless.share < normal.share, all); assert.ok(normal.middle > 140 && normal.middle < 210 /* the longer fight of 27-12: two and a half to three and a half minutes */, all);
  assert.ok(careless.l.every(q => q.phase[1] > 0)); assert.ok(worst > .4 && worst <= .66 /* the owner, 27-12: his specials punish (rt_wrath.js); never from full to dead */, worst.toFixed(2)); assert.ok(MOST[ID] <= .35);
});

async function account(level) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 301000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'yoke-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); }); return s;
}
async function begin(s) {
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); await s.do('lair', { id: ID }); const a = await s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: [ID] });
  return beginOpen(s, { C, player: Object.assign(newRunner('me'), { x: g.stand.x, y: 0, z: g.stand.z, yaw: g.stand.yaw, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id: ID, ...lairSpot(g) }], at: s.t });
}
test('a win counts once and the service plays the same fight; losing takes nothing', async () => {
  const s = await account(38), before = s.state.hero.dust || 0; let d, F, i = 0; do { d = await begin(s); F = d.F; R.fight(ID, 'good', { seed: ++i, given: d }); if (F.result !== 'win') await d.finish(); } while (F.result !== 'win' && i < 12); assert.equal(F.result, 'win', 'nobody won'); 
  const t0 = performance.now(), a = await d.finish(), sent = s.last, ms = performance.now() - t0; assert.ok(ms < 2000, `the service took ${ms | 0} ms`); assert.ok(a.won && a.first, JSON.stringify(a)); assert.equal(a.core, Math.round(GIANT[ID].core * F.primary.level / GIANT[ID].level), 'the heart of him as strong as he was (rules/story_form.js)'); assert.equal(s.state.giants[ID].n, 1); assert.ok(s.state.hero.dust >= before + a.core);
  const dust = s.state.hero.dust; assert.ok((await s.do('huntEnd', { ...sent, rid: 'again-1' })).again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[ID].n, 1);
  const w = await account(1), bag = JSON.stringify(w.state.bag), e = await begin(w); for (let k = 0; k < 9000 && !e.F.result; k++) e.advance({}); assert.equal(e.F.result, 'lose'); const b = await e.finish(); assert.ok(!b.won && !b.loot); assert.equal(JSON.stringify(w.state.bag), bag); assert.equal(w.state.giants[ID].lost, 1); assert.ok(!w.state.tales?.snow?.key, 'no key for who loses');
  // the ice key of the snow quest (rules/snow.js) falls with him, once, and opens the cage above his yard
  assert.equal(a.key, 1); assert.equal(s.state.tales.snow.key, 1); await assert.rejects(s.do('snow', { do: 'open', at: [0, 0] }), q => q.code === 'far'); await s.do('snow', { do: 'open', at: [PLACES.ledge.x, PLACES.ledge.z] }); assert.equal(s.state.tales.snow.e, 1); assert.equal(s.state.tales.snow.key, 0);
});
