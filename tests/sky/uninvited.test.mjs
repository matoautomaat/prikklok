// The Uninvited behind the haunted house: her signs, a way out of every blow from a thousand places, the walls you cut, the chair that keeps you safe,
// her story form a little above your own level, friends who lay the same marks, the ticket and the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './tools/hunt-giants.mjs';
import { ACTS } from '../../web/sky/combat/rt_peril.js';
import { GIANTS as KITS } from '../../web/sky/combat/rt_kits.js';
import { reached } from '../../web/sky/combat/rt_evade.js';
import { DT, dist } from '../../web/sky/combat/rt_space.js';
import { ID, KEEPS, UNRAVEL, WEAVE, marksOf, walls } from '../../web/sky/combat/rt_uninvited.js';
import { tellSet } from '../../web/sky/echo/mates_wild.js';
import { WILD_GIANTS, GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { needsNow, standsAt } from '../../web/sky/echo/rules/story_form.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';

const R = await load(), OWN = ['prick', 'hem', 'weave', 'dial', 'hours', 'tacks', 'briars'], SPEED = 5, SEES = .3, EARLY = .9;
const many = (n, kind, watch, more = {}) => Array.from({ length: n }, (_, i) => R.fight(ID, kind, { seed: i + 1, watch, ...more }));
const share = l => l.filter(r => r.result === 'win').length / l.length;

test('she is in the book as one of the wild ones, of level 36, in the land of the haunted house, and friends may join', () => {
  const G = WILD_GIANTS.find(g => g.id === ID); assert.ok(G && GIANT[ID] === G); assert.ok(!GIANTS.some(g => g.id === ID)); assert.ok(OPEN_GIANTS.includes(ID)); assert.equal(G.level, 36); assert.equal(G.land, 'haunt');
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); assert.ok(g.wild && g.giant); assert.deepEqual(g.team, [[ID, G.level]]); for (const l of [G.name, G.hint, G.note, ...G.hints]) { assert.equal(l.length, 2); assert.match(l[1], /[一-龥]/); }
});

test('three acts, each with an order of its own, and all her own blows come in them', () => {
  assert.equal(KITS[ID].length, 3); const all = new Set(); many(8, 'good', F => { if (F.primary.cue) all.add(F.primary.cue.id); }); for (const k of [...OWN, ACTS[ID].great.id]) assert.ok(all.has(k), k);
});

test('every blow of hers is seen at least ' + EARLY + ' s before it lands, on the floor and at its own place', () => {
  let n = 0, cue = null, born = new Map(); // marks that land together were there together: known by the moment they land
  many(6, 'good', F => {
    const e = F.primary; for (const v of F.events) if (v.type === 'impact' && !e.cue?.light && v.from === e && v.shape && v.shape.tagged !== -1 && !v.shape.lies && v.shape.range > .2) { if (cue?.light) continue; const seen = F.t - (born.get(v.shape.at) ?? F.t); assert.ok(seen >= EARLY - 2 * DT, `${cue?.id}: ${seen.toFixed(2)} s`); n++; }
    if (e.cue && e.cue !== cue) { cue = e.cue; born = new Map(); } for (const s of e.cue?.marks || []) if (s.range > .2 && !born.has(s.at)) born.set(s.at, F.t);
  });
  assert.ok(n > 300, n + ' marks');
});

test('from a thousand places there is a way out on foot in 98 of 100, for who looks up ' + SEES + ' s late', () => {
  // The rules themselves, one blow at a time; you never roll and never strike, you only walk at 5 m/s, and you know only what is on the floor.
  const count = {}, caught = {}; let n = 0;
  for (let seed = 1; n < 1000 && seed < 120; seed++) {
    const known = new Map(); let way = null, till = 0;
    // one fight, driven by hand
    const W = R.walk(ID, seed); const { D } = W, F = D.F, e = F.primary; let last = null, from = null;
    for (let i = 0; i < 60 * 80 && n < 1000; i++) {
      F.hero.hp = F.hero.max; F.hero.safe = 0; if (i === 60 * 20 || i === 60 * 45) e.hp = Math.round(e.max * (i === 60 * 20 ? .67 : .33));
      const p = F.player, c = e.cue; if (c && c !== last) { last = c; if (OWN.includes(c.id) || c.id === 'unravel') { n++; count[c.id] = (count[c.id] || 0) + 1; } from = c.light ? null : c.id; }
      for (const s of F.warnings) if (!known.has(s) && s.range > .2) known.set(s, s.id === 'wall' ? -9 /* you saw it come up */ : F.t);
      const live = F.warnings.filter(s => !s.done && s.range > .2 && s.tagged !== -1 && F.t - known.get(s) >= SEES), soon = s => (s.lies ? (s.started ? 0 : s.at - s.t) : s.at - (s.source.cue?.t ?? 0));
      const wet = (at, t) => live.some(s => s.lies && t >= soon(s) - .15 && reached(s, at, Math.min(.15, t * .4))), bad = (at, t) => live.some(s => !s.lies && Math.abs(t - soon(s)) < .07 && reached(s, at, .15));
      const ground = q => { const y = F.floor(q.x, q.z, p.y); return Number.isFinite(y) && Math.abs(y - p.y) < .6 && dist(q, e.home) < 14; };
      if (F.t >= till) { // looks for the nearest place where nothing of this comes down, and that it can reach before
        till = F.t + .05; const kept = way && { a: way.a, len: Math.max(0, way.len - SPEED * 4 * DT) }; way = null; const home = Math.atan2(e.home.x - p.x, e.home.z - p.z); let best = 1e9;
        const ends = live.map(soon), longest = Math.max(.2, ...ends) + .2;
        const run = (a, len) => { let dry = !live.some(s => s.lies && reached(s, p, 0)), q = p; for (let t = .05; t <= longest; t += .05) { const l = Math.min(len, t * SPEED); q = { x: p.x + Math.sin(a) * l, y: p.y, z: p.z + Math.cos(a) * l }; if (l < len && Math.round(t / .05) % 4 === 0 && !ground(q) || bad(q, t)) return false; if (!wet(q, t)) dry = true; else if (dry) return false; } return dry && ground({ x: p.x + Math.sin(a) * len, y: p.y, z: p.z + Math.cos(a) * len }); };
        if (run(0, 0)); else if (kept && run(kept.a, kept.len)) way = kept; /* who has chosen goes on */ else for (let k = 0; k < 20; k++) { const a = home + k * Math.PI / 10; for (let len = .5; len < 9; len += .5) { if (len >= best) break; if (run(a, len)) { best = len; way = { a, len }; break; } } }
        if (!live.length) { const a = seed * 2.4 + Math.floor(F.t / 3) * 1.9, x = e.home.x + Math.sin(a) * 6 - p.x, z = e.home.z + Math.cos(a) * 6 - p.z; if (Math.hypot(x, z) > .6) way = { a: Math.atan2(x, z), len: Math.hypot(x, z) }; } // another place before the next
      }
      W.step(way ? way.a : null, SPEED); 
      for (const v of F.events) if (v.type === 'hurt') { if (!v.shape?.lies && !from) continue; /* a quick blow you roll out of */ const k = v.shape.lies ? 'lies ' + v.shape.id : from; caught[k] = (caught[k] || 0) + 1; }
      if (F.result) break;
    }
  }
  assert.ok(n >= 1000, n + ' blows'); for (const k of OWN) assert.ok(count[k] > 15, k + ' ' + count[k]);
  const hits = Object.values(caught).reduce((a, b) => a + b, 0); assert.ok(hits <= n / 50, JSON.stringify({ caught, count })); // between two walls the way out may be shut: that one you cut open or roll out of
});

test('nothing of hers holds, stuns or slows you', () => {
  many(4, 'careless', F => { assert.ok(!F.primary.holds); assert.ok(!(F.hero.stun > 0) && !(F.hero.slow > 0)); });
});

test('walls of thread: two blows near one and it is gone, and she tears her own; who leaves them alone is rid of them after ' + WEAVE.stay + ' s', () => {
  let cut = 0, stood = 0; const born = new Map();
  many(8, 'careless', F => { for (const v of F.events) { if (v.type === 'cut' && v.left === 0) { cut++; assert.ok(!F.warnings.includes(v.shape)); } if (v.type === 'lies' && v.shape.id === 'wall') { stood++; born.set(v.shape, F.t); } } const l = walls(F.primary); assert.ok(l.length <= WEAVE.most, l.length); for (const s of l) assert.ok(F.t - born.get(s) < WEAVE.stay + .2); });
  assert.ok(stood > 20 && cut > 5, [stood, cut].join());
});

test('when everything comes loose the last time, only close to the chair it is safe', () => {
  let n = 0; many(8, 'good', F => { const c = F.primary.cue; if (c?.id !== 'unravel') return; const s = c.marks.at(-1), q = s.full || s; assert.ok(dist(q, F.primary.home) < .01); assert.equal(q.inner, UNRAVEL.chair); n++; }); assert.ok(n > 60, n);
});

test('a friend who looks on lays the same marks', () => {
  let n = 0, last = null; many(6, 'good', F => { const e = F.primary, c = e.cue; if (!c || c === last || !['weave', 'dial', 'hours', 'tacks', 'briars', 'unravel'].includes(c.id)) return; last = c; n++;
    const l = marksOf(c.id, { ...tellSet(e, c), duration: c.duration }); assert.equal(l.length, c.marks.length, c.id); l.forEach((s, i) => { const q = { ...c.marks[i], ...c.marks[i].full }; for (const k of ['x', 'z', 'range', 'at']) assert.ok(Math.abs(s[k] - q[k]) < .02, c.id + ' ' + k); if (q.yaw !== undefined) assert.ok(Math.abs(Math.sin(s.yaw - q.yaw)) < .01, c.id); if (q.gap) assert.ok(Math.abs(Math.sin(s.gap.yaw - q.gap.yaw)) < .01); }); });
  assert.ok(n > 40, n);
});

test('a border of an act cannot be skipped, she stays on her own floor, and everything of her is a number', () => {
  let far = 0; const seen = new Set(); many(4, 'normal', F => { const e = F.primary; far = Math.max(far, dist(e, e.home)); seen.add(e.phase); assert.ok(Number.isFinite(e.x + e.z + e.yaw + e.hp)); });
  assert.deepEqual([...seen].sort(), [1, 2, 3]); assert.ok(far <= 14 && KEEPS < 14, far);
});

test('the first time she stands two levels above you, never above her own 36; after a win she is herself', () => {
  const s = (level, n) => ({ hero: { level }, giants: n ? { [ID]: { n } } : {} }); assert.equal(standsAt(ID, 36, s(10), 0), 12); assert.equal(standsAt(ID, 36, s(35), 0), 36); assert.equal(standsAt(ID, 36, s(50), 0), 36); assert.equal(standsAt(ID, 36, s(10, 1), 0), 36);
  assert.equal(needsNow({ id: ID }, s(10), 0), true); assert.equal(needsNow({ id: ID }, s(10, 2), 0), false);
});

test('the first time: about six of ten careful players win, a good one nearly always, who only strikes hardly ever; two and a half minutes or more', () => {
  const at = as => k => many(k === 'normal' ? 60 : 30, k, undefined, { as, above: -2, story: true, live: true }), all = { normal: [], good: [], careless: [] }; for (const as of [15, 29]) for (const k in all) all[k].push(...at(as)(k));
  const n = share(all.normal), g = share(all.good), c = share(all.careless), t = all.normal.filter(r => r.result === 'win').map(r => r.seconds).sort((a, b) => a - b); assert.ok(n > .45 && n < .72, 'normal ' + n); assert.ok(g > .8, 'good ' + g); assert.ok(c <= .08, 'careless ' + c); assert.ok(t[t.length >> 1] > 140 && t.at(-1) < 240, t.join());
});

test('no single blow takes more than half of a life of her own level', () => {
  let worst = 0, what = ''; many(10, 'careless', F => { for (const v of F.events) if (v.type === 'hurt' && v.amount / F.hero.max > worst) { worst = v.amount / F.hero.max; what = v.shape?.id || F.primary.cue?.id; } }); assert.ok(worst > .1 && worst <= .5, worst.toFixed(2) + ' ' + what);
});

async function account(level) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 241000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'guest-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); }); return s;
}
async function begin(s) {
  const { C } = R.C(ID), g = C.guards.find(q => q.id === ID); await s.do('lair', { id: ID }); const a = await s.do('hunt', { ready: true, land: 'haunt', version: HUNT_VERSION, map: C.seed, ids: [ID] });
  return beginOpen(s, { C, player: Object.assign(newRunner('me'), { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: g.stand.yaw, ground: true }), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id: ID, ...lairSpot(g) }], at: s.t });
}
test('a win counts once and the service plays the same fight, in the story form the first time; losing takes nothing', async () => {
  const s = await account(30); let d, F, i = 0, cut = 0; do { cut = 0; d = await begin(s); F = d.F; assert.equal(F.primary.level, 32); assert.ok(F.primary.story); R.fight(ID, 'good', { seed: ++i, given: d, watch: f => { cut += f.events.filter(v => v.type === 'cut').length; } }); if (F.result !== 'win') await d.finish(); } while (F.result !== 'win' && i < 12); assert.equal(F.result, 'win', 'nobody won');
  const before = s.state.hero.dust || 0, a = await d.finish(), sent = s.last; assert.ok(a.won && a.first, JSON.stringify(a)); assert.equal(a.core, Math.round(GIANT[ID].core * 32 / 36), 'as strong as she was (rules/story_form.js)'); assert.equal(s.state.giants[ID].n, 1); assert.ok(s.state.hero.dust >= before + a.core);
  const dust = s.state.hero.dust; assert.ok((await s.do('huntEnd', { ...sent, rid: 'again-1' })).again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[ID].n, 1); assert.equal((await begin(s)).F.primary.level, 36);
  const w = await account(3), bag = JSON.stringify(w.state.bag), e = await begin(w); for (let k = 0; k < 12000 && !e.F.result; k++) e.advance({}); assert.equal(e.F.result, 'lose'); const b = await e.finish(); assert.ok(!b.won && !b.loot); assert.equal(JSON.stringify(w.state.bag), bag); assert.equal(w.state.giants[ID].lost, 1);
});
test('she has one sweet line for each new act, in both languages, and one when she wakes', async () => {
  const { WORDS } = await import('../../web/sky/combat/giant_lines.js'), { SAYS } = await import('../../web/sky/combat/entrance_peak.js');
  for (const [en, zh] of [WORDS[ID].act2.slice(1), WORDS[ID].act3.slice(1), SAYS[ID]]) { assert.match(en, /^[\x20-\x7e]+$/); assert.match(zh, /[\u4e00-\u9fff]/); } assert.ok(!WORDS[ID].start && !WORDS[ID].great);
});
