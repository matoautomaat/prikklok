// Empress Ithrassa behind the dark mountain: her signs, a way out of every blow from a thousand places, the hold you roll out of, her small ones, her borders, the ticket and the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { ACTS } from '../../web/sky/combat/rt_peril.js';
import { GIANTS as KITS } from '../../web/sky/combat/rt_kits.js';
import { reached } from '../../web/sky/combat/rt_evade.js';
import { DT, dist } from '../../web/sky/combat/rt_space.js';
import { BROOD, BURROW, CLASP, COIL, ID, KEEPS, SIGN, SMALL } from '../../web/sky/combat/rt_empress.js';
import { WILD_GIANTS, GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';

const R = await load(), OWN = ['venom', 'shears', 'legs', 'burrow', 'coil', 'clasp', 'brood'], SPEED = 5, SEES = .3;
const many = (n, kind, watch, more = {}) => Array.from({ length: n }, (_, i) => R.fight(ID, kind, { seed: i + 1, watch, ...more }));

test('she is in the book as one of the wild ones, the service lets her be hunted, and she is of level 48', () => {
  const G = WILD_GIANTS.find(g => g.id === ID); assert.ok(G && GIANT[ID] === G); assert.ok(!GIANTS.some(g => g.id === ID)); assert.ok(OPEN_GIANTS.includes(ID)); assert.equal(G.level, 48) /* the giants stand higher since 26-12 (GIANT in echo/rules/giants.js) */; assert.equal(G.land, 'peak');
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); assert.ok(g.wild && g.giant); assert.deepEqual(g.team, [[ID, G.level]]); for (const l of [G.name, G.hint, G.note, ...G.hints]) { assert.equal(l.length, 2); assert.match(l[1], /[一-龥]/); }
});

test('three acts, each with an order of its own, and all her own blows come in them', () => {
  assert.equal(KITS[ID].length, 3); const all = new Set(); many(4, 'good', F => { if (F.primary.cue) all.add(F.primary.cue.id); }); for (const k of [...OWN, ACTS[ID].great.id]) assert.ok(all.has(k), k);
});

test('every blow of hers is seen at least ' + SIGN + ' s before it lands, on the floor and at its own place', () => {
  let n = 0, cue = null, born = new Map(); // marks that land together were there together: known by the moment they land
  many(6, 'good', F => {
    const e = F.primary; for (const v of F.events) if (v.type === 'impact' && v.from === e && v.shape && v.shape.tagged !== -1 && !v.shape.lies && v.shape.id !== 'squeeze' && v.shape.range > .2) { const seen = F.t - (born.get(v.shape.at) ?? F.t); assert.ok(seen >= .8 - 2 * DT, `${cue?.id}: ${seen.toFixed(2)} s`); n++; }
    if (e.cue && e.cue !== cue) { cue = e.cue; born = new Map(); } for (const s of e.cue?.marks || []) if (s.range > .2 && !born.has(s.at)) born.set(s.at, F.t);
  });
  assert.ok(n > 300, n + ' marks');
});

test('from a thousand places there is a way out of every blow, on foot, for who looks up ' + SEES + ' s late', () => {
  // The rules themselves, one blow at a time; you never roll and never strike, you only walk at 5 m/s, and you know only what is on the floor.
  const count = {}, caught = {}; let n = 0;
  for (let seed = 1; n < 1000 && seed < 120; seed++) {
    const known = new Map(); let way = null, till = 0;
    // one fight, driven by hand
    const W = R.walk(ID, seed); const { D } = W, F = D.F, e = F.primary; let last = null, from = null;
    for (let i = 0; i < 60 * 80 && n < 1000; i++) {
      F.hero.hp = F.hero.max; F.hero.safe = 0; if (i === 60 * 20 || i === 60 * 45) e.hp = Math.round(e.max * (i === 60 * 20 ? .67 : .33));
      const p = F.player, c = e.cue; if (c && c !== last) { last = c; if (OWN.includes(c.id) || c.id === 'hundred') { n++; count[c.id] = (count[c.id] || 0) + 1; } from = c.id; }
      for (const s of F.warnings) if (!known.has(s) && s.range > .2) known.set(s, F.t);
      const live = F.warnings.filter(s => !s.done && s.range > .2 && s.tagged !== -1 && F.t - known.get(s) >= SEES && s.source.species !== SMALL), soon = s => (s.lies ? (s.started ? 0 : s.at - s.t) : s.at - (s.source.cue?.t ?? 0));
      const wet = (at, t) => live.some(s => s.lies && t >= soon(s) - .15 && reached(s, at, .15)), bad = (at, t) => live.some(s => !s.lies && Math.abs(t - soon(s)) < .07 && reached(s, at, .15));
      const ground = q => { const y = F.floor(q.x, q.z, p.y); return Number.isFinite(y) && Math.abs(y - p.y) < .6 && dist(q, e.home) < 14; };
      if (F.t >= till) { // looks for the nearest place where nothing of this comes down, and that it can reach before
        till = F.t + .05; const kept = way && { a: way.a, len: Math.max(0, way.len - SPEED * 4 * DT) }; way = null; const home = Math.atan2(e.home.x - p.x, e.home.z - p.z); let best = 1e9;
        const ends = live.map(soon), longest = Math.max(.2, ...ends) + .2;
        const run = (a, len) => { let dry = false, q = p; for (let t = .05; t <= longest; t += .05) { const l = Math.min(len, t * SPEED); q = { x: p.x + Math.sin(a) * l, y: p.y, z: p.z + Math.cos(a) * l }; if (l < len && Math.round(t / .05) % 4 === 0 && !ground(q) || bad(q, t)) return false; if (!wet(q, t)) dry = true; else if (dry) return false; } return dry && ground({ x: p.x + Math.sin(a) * len, y: p.y, z: p.z + Math.cos(a) * len }); };
        if (run(0, 0)); else if (kept && run(kept.a, kept.len)) way = kept; /* who has chosen goes on */ else for (let k = 0; k < 20; k++) { const a = home + k * Math.PI / 10; for (let len = .5; len < 9; len += .5) { if (len >= best) break; if (run(a, len)) { best = len; way = { a, len }; break; } } }
        if (!live.length) { const a = seed * 2.4 + Math.floor(F.t / 3) * 1.9, x = e.home.x + Math.sin(a) * 6 - p.x, z = e.home.z + Math.cos(a) * 6 - p.z; if (Math.hypot(x, z) > .6) way = { a: Math.atan2(x, z), len: Math.hypot(x, z) }; } // another place before the next
      }
      W.step(way ? way.a : null, SPEED); if (e.holds) { caught.clasp = (caught.clasp || 0) + 1; e.holds = null; }
      for (const v of F.events) if (v.type === 'hurt' && v.shape?.source?.species !== SMALL && v.shape?.move !== 'charge') { const k = v.shape.id && v.shape.lies ? 'lies' : from; caught[k] = (caught[k] || 0) + 1; }
      if (F.result) break;
    }
  }
  assert.ok(n >= 1000, n + ' blows'); for (const k of OWN) assert.ok(count[k] > 20, k + ' ' + count[k]);
  assert.deepEqual(caught, {}, JSON.stringify({ caught, count }));
});

test('held: rolling always works at once and leaves her open; who does nothing is thrown off, alive and not held again at once', () => {
  let held = 0, free = 0, thrown = 0;
  for (const roll of [true, false]) for (let seed = 1; seed <= 6; seed++) {
    const W = R.walk(ID, seed), F = W.D.F, e = F.primary; let since = 0; F.hero.hp = F.hero.max; e.hp = Math.round(e.max * .6);
    for (let i = 0; i < 60 * 70 && !F.result; i++) {
      if (!e.holds) F.hero.hp = F.hero.max; const was = !!e.holds, hp = F.hero.hp; if (was) since += DT; else since = 0; W.step(null, 0, was && roll && since > .5 ? { dodge: true, move: 0 } : {});
      if (!was && e.holds) held++;
      const l = F.events.find(v => v.type === 'loose'); if (l) { if (l.how === 'dodge') { free++; assert.ok(roll); assert.ok(since < .5 + 3 * DT, 'at once: ' + since); assert.ok(e.open >= CLASP.open - .1); } else { thrown++; assert.ok(!roll); assert.ok(Math.abs(since - CLASP.hold) < .1); assert.ok(hp > F.hero.max * .25, 'one hold never kills who was whole: ' + hp); } }
    }
  }
  assert.ok(held > 6 && free > 3 && thrown > 3, [held, free, thrown].join());
});

test('under the floor nothing of her can be hit and the ridge stops ' + SIGN + ' s before she bursts out; then she lies open', () => {
  let n = 0, open = 0, stop = null, last = null; const at = [];
  let was = false; many(6, 'good', F => { const e = F.primary, r = F.events.find(v => v.type === 'rise'), deep = was && e.under; was = e.under; if (deep) assert.ok(!F.events.some(v => v.type === 'hit' && v.to === e), 'hit under the floor'); if (r) { n++; stop = { x: e.x, z: e.z, t: F.t }; } if (stop && e.cue?.id === 'burrow') { assert.ok(dist(stop, e) < .02, 'it stands still'); last = e.cue; } else if (stop) { at.push(F.t - stop.t); if (e.open > .8 || F.result || !e.hp || e.string) open++; stop = null; } });
  assert.ok(n > 15); assert.ok(open >= n - 1, `${open} of ${n}: open, or straight on in a pair`); for (const t of at) assert.ok(t > .8 && t < 1.2, t); assert.ok(last && BURROW.run > 1.5);
});

test('the ring always leaves a way out as wide as she promises, and it stays where it is', () => {
  let n = 0; many(6, 'good', F => { const c = F.primary.cue; if (c?.id !== 'coil') return; if (!c.first_) { c.first_ = c.marks[0].gap.yaw; n++; } for (const s of c.marks) { const g = (s.full || s).gap; assert.equal(g.yaw, c.first_); const r = Math.max(1.32, (s.full || s).inner + COIL.thick / 2); assert.ok(2 * r * Math.sin(g.angle / 2) > COIL.way - .3); } });
  assert.ok(n > 6, n);
});

test('never more than ' + BROOD + ' small ones; they strike only while nothing else comes, and end with her', () => {
  let most = 0, both = 0, came = 0; const l = many(6, 'good', F => { const s = F.enemies.filter(q => q.species === SMALL && q.hp > 0); most = Math.max(most, s.length); came += F.events.filter(v => v.type === 'brood').length; if (F.primary.cue && s.some(q => q.cue)) both++; });
  assert.ok(came > 3); assert.ok(most >= 1 && most <= BROOD, most); assert.equal(both, 0); for (const r of l) if (r.boss <= 0) assert.equal(r.result, 'win', 'the last blow on her ends it, whoever else is left');
});

test('a border of an act cannot be skipped, she stays on her own floor, and everything of her is a number', () => {
  const W = R.walk(ID, 3), F = W.D.F, e = F.primary; W.D.F.hero.hp = 1e6; let far = 0; const seen = new Set([1]);
  many(4, 'normal', F => { const e = F.primary; far = Math.max(far, dist(e, e.home)); seen.add(e.phase); assert.ok(Number.isFinite(e.x + e.z + e.yaw + e.hp)); }); assert.ok(e.phase === 1); assert.deepEqual([...seen].sort(), [1, 2, 3]); assert.ok(far <= 14 && KEEPS < 14, far); // the shells stand at 14.5
});

test('one player alone can win, within the time there is; who only strikes loses; she is harder than the Old Nian', () => {
  const good = many(16, 'good'), wild = many(8, 'careless'), wins = good.filter(r => r.result === 'win'); assert.ok(wins.length >= 11, wins.length + ' of 16'); assert.ok(wins.every(r => r.seconds < 200 /* RHYTHM: was 165, she rests */), wins.map(r => r.seconds | 0).join()); assert.ok(wild.filter(r => r.result === 'win').length <= 2);
  const normal = many(60, 'normal', undefined, { live: true }).filter(r => r.result === 'win').length, nian = Array.from({ length: 60 }, (_, i) => R.fight('nian', 'normal', { seed: i + 1, live: true })).filter(r => r.result === 'win').length; assert.ok(normal >= 13, 'possible: ' + normal); assert.ok(normal < nian + 12 /* 60 fights each and the same share as before (24 and 5): with 24 it was chance; both about half since 26-12: each at its own level */, `${normal} against ${nian}`);
});

test('no single blow takes more than three fifths of a life of her own level', () => {
  let worst = 0, what = ''; many(10, 'careless', F => { for (const v of F.events) if (v.type === 'hurt' && v.amount / F.hero.max > worst) { worst = v.amount / F.hero.max; what = v.shape?.id || F.primary.cue?.id; } }); assert.ok(worst > .1 && worst <= .6, worst.toFixed(2) + ' ' + what);
});

async function account(level) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 181000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'queen-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); }); return s;
}
async function begin(s) {
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); await s.do('lair', { id: ID }); const a = await s.do('hunt', { ready: true, land: 'peak', version: HUNT_VERSION, map: C.seed, ids: [ID] });
  return beginOpen(s, { C, player: Object.assign(newRunner('me'), { x: g.stand.x, y: 0, z: g.stand.z, yaw: g.stand.yaw, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id: ID, ...lairSpot(g) }], at: s.t });
}
test('a win counts once and the service plays the same fight, small ones and all; losing takes nothing', async () => {
  const s = await account(45), before = s.state.hero.dust || 0; let d, F, i = 0, small = 0; do { small = 0; d = await begin(s); F = d.F; R.fight(ID, 'good', { seed: ++i, given: d, watch: f => { small = Math.max(small, f.enemies.length - 1); } }); if (F.result !== 'win') await d.finish(); } while (F.result !== 'win' && i < 12); assert.equal(F.result, 'win', 'nobody won'); assert.ok(small > 1, 'no small ones');
  const a = await d.finish(), sent = s.last; assert.ok(a.won && a.first, JSON.stringify(a)); assert.equal(a.core, GIANT[ID].core); assert.equal(s.state.giants[ID].n, 1); assert.ok(s.state.hero.dust >= before + a.core);
  const dust = s.state.hero.dust; assert.ok((await s.do('huntEnd', { ...sent, rid: 'again-1' })).again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[ID].n, 1);
  const w = await account(1), bag = JSON.stringify(w.state.bag), e = await begin(w); for (let k = 0; k < 9000 && !e.F.result; k++) e.advance({}); assert.equal(e.F.result, 'lose'); const b = await e.finish(); assert.ok(!b.won && !b.loot); assert.equal(JSON.stringify(w.state.bag), bag); assert.equal(w.state.giants[ID].lost, 1);
});

test('the way to her terrace: from the camp to her floor over dry ground without one jump, with signs that point along it, a gate you fit through, and her page in the book', async () => {
  const { makeCourse, TERRACE } = await import('../../web/sky/places/peak.js'), { createRace } = await import('../../web/sky/sim.js'), { giantsOf } = await import('../../web/sky/echo/dex.js'), book = await import('../../web/sky/echo/rules/giants.js');
  const C = makeCourse({ level: 1 }); C.late(); const Y = C.empressWay, p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
  for (const back of [false, true]) {
    const pts = back ? Y.pts.slice().reverse() : Y.pts; Object.assign(p, newRunner('me'), { x: pts[0][0], y: 1, z: pts[0][1] }); p.last = { x: p.x, y: p.y, z: p.z }; let low = 9, t = 0;
    for (const [x, z] of pts.slice(1)) { let at = 0; while (Math.hypot(x - p.x, z - p.z) > 1) { const l = Math.hypot(x - p.x, z - p.z); I.x = (x - p.x) / l; I.z = (z - p.z) / l; W.step({ me: I }); W.ev.length = 0; C.tend(p); at += DT; low = Math.min(low, p.y); assert.ok(at < 6, `stuck at ${p.x.toFixed(1)} ${p.z.toFixed(1)} on the way to ${x} ${z}`); } t += at; }
    assert.ok(low > -.6, 'never off the edge'); assert.ok(t < 60, 'under a minute: ' + t);
  }
  assert.ok(Math.hypot(Y.pts.at(-1)[0] - TERRACE.x, Y.pts.at(-1)[1] - TERRACE.z) < TERRACE.r); assert.ok(Y.signs.length >= 3); /* the way is shorter since she sits on the west edge */
  for (const s of Y.signs) { const point = [-Math.cos(s.yaw), Math.sin(s.yaw)]; assert.ok(point[0] * Math.sin(s.go) + point[1] * Math.cos(s.go) > .6, 'the point of the board goes the way you go'); assert.ok(Y.pts.every(([x, z]) => Math.hypot(x - s.x, z - s.z) > 1.8)); }
  const L = giantsOf(book, { giants: { empress: { met: 1, n: 0 } } }), q = L.find(g => g.id === ID); assert.equal(L.length, GIANTS.length + WILD_GIANTS.length); assert.equal(q.state, 1); assert.deepEqual(q.name, GIANT[ID].name); assert.equal(giantsOf(book, {}).find(g => g.id === ID).state, 0);
});
