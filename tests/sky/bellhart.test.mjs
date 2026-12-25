// Bellhart, the stag of Bellwater Reach: its rules one by one, the ticket, the prize that comes once, and leaving its ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { GIANTS, GIANT } from '../../web/sky/echo/rules/giants.js';
import { makeCourse, STAG } from '../../web/sky/places/bellwater.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
import { createLair } from '../../web/sky/combat/lair.js';
import { serverEngine as engine } from '../../web/sky/combat/profile_server.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { OPEN_GIANTS } from '../../supabase/functions/echo/server.js';
import { GONE, KNEE, SILENT, TOLL } from '../../web/sky/combat/rt_bellhart.js';
import { contains } from '../../web/sky/combat/rt_space.js';

const id = 'bellhart', C = makeCourse(), g = C.guards.find(q => q.id === id), code = c => e => e.code === c;
const at = (away = 0) => { const s = lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = away ? away / d : 1; return Object.assign(newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, y: g.stand.y, z: s.z + (g.stand.z - s.z) * k, yaw: g.stand.yaw, ground: true }); };
async function account({ level = 25, team = false } = {}) {
  const db = memoryDb(), core = createCore(db, undefined, async () => ({ ...engine })); let n = 0;
  const s = { t: 1760000000000, state: emptyState(), db, async do(action, args = {}) {
    s.t += action === 'huntEnd' ? 121000 : 50; s.last = JSON.parse(JSON.stringify({ rid: 'hart-' + ++n, ...args }));
    const out = await core.run({ staff: 'me', action, args: s.last, now: s.t, roll: .1 }); s.state = applyAnswer(s.state, out); return out;
  } };
  await s.do('start', { species: 'porsela' }); await s.do('hero', { enter: true });
  await db.tx('me', async q => { const o = await q.player(); o.hero.level = level; await q.savePlayer(o); });
  return s;
}
const ask = (s, land = 'bellwater', ids = [id]) => s.do('hunt', { ready: true, land, version: HUNT_VERSION, map: C.seed, ids });
async function begin(s, away = 7) { await s.do('lair', { id }); const a = await ask(s); s.setup = a.setup; return beginOpen(s, { C, player: at(away), ticket: { hunt: a.hunt, at: a.at, setup: a.setup }, animals: [{ id, ...lairSpot(g) }], at: s.t }); }
// A simple program, not a person: walks up, steps out of what comes, and cuts. see(F): looked at after every step.
export function play(d, { fight = true, careful = .86, every = 16, skills = false, see = () => {}, max = 7300 } = {}) {
  for (let i = 0; i < max && !d.F.result; i++) {
    const F = d.F, { player: p, primary: e, warnings, hero } = F, to = Math.atan2(e.x - p.x, e.z - p.z), near = warnings.filter(w => !w.started && contains(w, p)), soon = fight && !hero.dodgeCd && near.some(w => w.progress > careful);
    const side = [Math.PI / 2, -Math.PI / 2, Math.PI].map(a => to + a).find(a => { const q = { x: p.x + Math.sin(a) * 4, y: p.y, z: p.z + Math.cos(a) * 4 }; return Number.isFinite(F.floor(q.x, q.z, p.y)) && !near.some(w => contains(w, q)) && Math.hypot(q.x - e.home.x, q.z - e.home.z) < 16; }) ?? to + Math.PI / 2;
    const out = fight && near.length, way = out ? side : to, go = fight && (out || Math.hypot(p.x - e.x, p.z - e.z) > 3.1) && Number.isFinite(F.floor(p.x + Math.sin(way), p.z + Math.cos(way), p.y));
    d.advance({ x: go ? Math.sin(way) : 0, z: go ? Math.cos(way) : 0, dodge: soon, move: way, attack: fight && !out && i % every === 0, ...(skills && fight && i % 240 === 0 && F.stats.skills?.length ? { skill: F.stats.skills[(i / 240) % F.stats.skills.length | 0] } : {}) }); see(F);
  }
  return d.F;
}

test('it is no part of the five of the dark mountain, and it only fights in real time', async () => {
  assert.ok(!GIANTS.some(q => q.id === id)); assert.equal(GIANT[id].level, 25); assert.ok(OPEN_GIANTS.includes(id));
  const s = await account(); await assert.rejects(ask(s), code('far')); await s.do('lair', { id });
  await assert.rejects(ask(s, 'peak'), code('bad')); await assert.rejects(s.do('fight', { giant: id })); assert.ok((await ask(s)).ready);
  assert.deepEqual((await ask(s)).setup.companions || [], []); // only you fight
});

test('a win: the service sees the same fight, the core of the bell comes with every win, the prize once', async () => {
  const s = await account(), before = s.state.hero.dust || 0, d = await begin(s), F = play(d); assert.equal(F.result, 'win', JSON.stringify([F.frame, F.primary.hp, F.hero.hp, F.primary.phase]));
  const a = await d.finish(), sent = s.last; assert.ok(a.won && a.first && a.loot, JSON.stringify(a)); assert.equal(a.core, GIANT[id].core); assert.ok(a.dust >= a.core); assert.equal(s.state.giants[id].n, 1); assert.ok((s.state.hero.dust || 0) >= before + a.core);
  const dust = s.state.hero.dust, again = await s.do('huntEnd', { ...sent, rid: 'once-more' }); assert.ok(again.again); assert.equal(s.state.hero.dust, dust); assert.equal(s.state.giants[id].n, 1);
});
