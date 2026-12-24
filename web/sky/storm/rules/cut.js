// Stormbreak Isle · a clean cut through a run. At a cut nothing hangs in the air, so all that is left is plain data: it can
// be written down, kept by the server and taken up again. The phone makes the same cut in its own run, at the same step,
// or the two would no longer be the same.
import { rng, hash } from '../../echo/rules/rand.js';
import { DT } from '../../combat/rt_space.js';
import { still, NOBODY } from './field.js';

const plain = v => v == null || ['number', 'string', 'boolean'].includes(typeof v);
const flat = o => Object.fromEntries(Object.entries(o).filter(([, v]) => plain(v)));
const copy = v => JSON.parse(JSON.stringify(v));
const RUNNER = ['name', 'bot', 'look', 'remote'];

// Makes the run quiet and gives what is needed to go on. `more` is what the run itself wants to keep (beacons, upgrades, loot).
export function cut(F, W, more = null) {
  still(F);
  const h = F.hero, p = F.player;
  Object.assign(h, { action: null, pending: null, escaped: null, left: null, evade: 0, dodge: 0 });
  for (const e of F.enemies) { e.shove = null; e.detour = null; }
  if (F.target && !F.enemies.includes(F.target)) F.target = null;
  const state = {
    v: 1, seed: F.seed, frame: F.frame, cuts: ++F.cuts, born: F.born, clock: W.t, calm: F.calm, last: F.last ?? null, aim: F.aim, locked: F.locked,
    most: F.most, gap: F.gap, room: F.room, lane: F.lane && copy(F.lane), hold: F.hold ?? false, quiet: F.quiet ?? 0, stats: copy(F.stats),
    player: { ...flat(p), ground: p.ground?.id ?? null }, hero: copy(h), target: F.enemies.indexOf(F.target),
    enemies: F.enemies.map(e => copy({ ...e, cue: null, puddle: null })), lines: copy(F.lines), companions: F.companions.map(c => copy(c)), more: more && copy(more),
  };
  for (const k of RUNNER) delete state.player[k];
  resume(F, W, state);
  return state;
}

export function resume(F, W, s) {
  const p = F.player, own = p.ground;
  W.t = s.clock; W.R = rng(hash(s.seed, s.cuts, 7)); // after a fall chance decides where you land
  for (const [k, v] of Object.entries(p)) if (!plain(v) && !RUNNER.includes(k)) p[k] = null;
  Object.assign(p, s.player);
  p.ground = s.player.ground == null ? null : own?.id === s.player.ground ? own : W.C.solids.find(o => o.id === s.player.ground) ?? null;
  // the same objects where the picture already holds them
  const old = new Map(F.enemies.map(e => [e.id, e]));
  F.enemies = s.enemies.map(e => Object.assign(old.get(e.id) || {}, copy(e)));
  Object.assign(F.hero, copy(s.hero)); Object.assign(F.stats, copy(s.stats));
  const lines = new Map(F.lines.map(l => [l.id, l]));
  F.lines = s.lines.map(l => Object.assign(lines.get(l.id) || {}, copy(l)));
  F.companions = s.companions.map((c, i) => Object.assign(F.companions[i] || {}, copy(c)));
  Object.assign(F, { frame: s.frame, t: s.frame * DT, cuts: s.cuts, born: s.born, calm: s.calm, last: s.last ?? undefined, aim: s.aim, locked: s.locked,
    most: s.most, gap: s.gap, room: s.room, lane: s.lane && copy(s.lane), hold: s.hold, quiet: s.quiet, late: [], result: null, primary: F.enemies.find(e => e.rank > 1) || NOBODY,
    target: F.enemies[s.target] || null, rand: rng(hash(s.seed, s.cuts)) });
  F.warnings.length = F.fields.length = F.events.length = 0;
  return s.more;
}
