// THE HUNDRED WICKS: what the service keeps of a run, and what it is worth. The run itself: wicks.js; the halls are played again by
// combat/profile_wicks.js (engine.wick, engine.endWick). The service fetches this file only for who goes in.
//
//   p.wicks = { v, best: { depth, kills }, prizes, run, old }   old: the run of the Lantern Deep was closed      run = { id, got, tries, fight, ...what combat/profile_wicks.js after() gives }
//   wicks: { op: 'open' | 'hall' | 'stop', version }. A run waits as long as you like. What a hall gave is in your bag at once. Falling ends the run
//   and takes nothing away. A hall that was handed out and never came back may be begun again TRIES times in a run: closing the page is worth nothing.
import { heroOf, gain } from './hero.js';
import { newWicks } from './hunt.js';
import { newRun } from './wicks.js';

const no = code => { throw Object.assign(new Error(code), { code }); };
export const TRIES = 2, KEEP = 3 * 864e5, BROKEN = 2;
export const depthOf = run => (run.stage - 1) * 4 + run.hall - 1; // halls and bosses beaten
export const worthOf = ({ stage, hall }) => hall === 4 ? { xp: Math.min(90, 30 + 10 * stage), dust: Math.min(20, 4 + 2 * stage), crystals: Math.min(12, 3 + stage) } : { xp: Math.min(20, 8 + 2 * stage), dust: 1, crystals: 1 };
export const PRIZES = { 1: { dust: 12 }, 2: { lanterns: { jade: 3 } }, 3: { dust: 25 }, 4: { dust: 40 }, 5: { lanterns: { gold: 2 } }, 8: { dust: 60 }, 10: { lanterns: { sky: 1 } }, 15: { dust: 100 } }; // the first time the boss of this stage falls
const plain = ({ id: _, got: __, tries: ___, fight: ____, broken: _____, ...run }) => structuredClone(run); // what the rules of the fight know: a copy, a fight that does not count leaves the run as it was

export async function goWicks(x, engine) {
  const { p, now, args: { op, version } } = x; if (!engine?.wick) no('locked'); if (version !== engine.version) no('old');
  const d = p.wicks ??= newWicks(); x.part('wicks');
  if (op === 'open') { const before = d.old ? null : last(x, d); if (!d.run) { const seed = Math.floor(x.roll() * 4294967296) >>> 0; d.run = { id: seed.toString(36) + now.toString(36), got: { xp: 0, dust: 0, crystals: 0 }, tries: 0, fight: null, ...newRun(seed) }; } return before ? { before } : {}; }
  const run = d.run; if (!run) no('gone');
  if (op === 'stop') return { end: close(d) };
  if (op !== 'hall') no('bad');
  if (run.fight && run.fight.version === engine.version && ++run.tries > TRIES) return { end: close(d) };
  run.fight = { id: `wick-${run.id}-${run.stage}-${run.hall}-${now.toString(36)}`, at: now, version: engine.version };
  return { hunt: run.fight.id, ticket: engine.wick(plain(run)) };
}
// The Lantern Deep stood behind this door before. Its rooms paid at once, so an open run there only loses its place: it closes with OLD dust, once. Its record and gifts stay.
export const OLD = 10;
function last(x, d) {
  const { p } = x, o = p.depths, open = !!o?.run; d.old = true; if (!open && !o?.best) return null;
  if (open) { o.run = null; x.part('depths'); (p.hero ??= heroOf(p)).dust += OLD; x.part('hero'); } return { floor: o.best || 0, dust: open ? OLD : 0 };
}
// The run is over: what it was, for the last page.
function close(d) {
  const { run } = d, depth = depthOf(run), more = depth > d.best.depth || depth === d.best.depth && run.fallen > d.best.kills, end = { stage: run.stage, hall: run.hall, depth, kills: run.fallen, level: run.level, got: run.got, record: more && depth > 0, best: d.best.depth };
  if (more) d.best = { depth, kills: run.fallen }; d.run = null; return end;
}
export async function endWick(x, engine, { gather }) {
  const { p, now, args: { hunt, picks } } = x, d = p.wicks, run = d?.run, f = run?.fight; if (!engine?.endWick) no('locked'); if (!f || f.id !== hunt) no('gone'); x.part('wicks');
  if (x.args.retreat === true) return { hunt, won: false, how: 'left' };
  if (f.version !== engine.version) { run.fight = null; return { hunt, won: false, how: 'old' }; } // begun before an update: the same hall once more, nothing lost
  if (now - f.at > KEEP) no('gone');
  const tape = gather(f, x.args, now); if (typeof tape !== 'string') return { hunt, ...tape };
  let was; try { was = await engine.endWick(engine.wick(plain(run)), tape, picks, engine.practice ? Infinity : 60 + Math.floor((now - f.at) * .06)); }
  catch (e) { if ((run.broken = (run.broken || 0) + 1) > BROKEN) throw e; run.fight = null; return { hunt, won: false, how: 'again' }; } // never a run that cannot go on
  if (was.result !== 'win' && was.result !== 'lose') { delete f.parts; delete f.sent; return { hunt, won: false, how: 'left' }; } // walked away or out of time: the hall waits, and beginning it again counts
  if (was.result === 'lose') { run.fallen = was.run.fallen; run.level = was.run.level; return { hunt, won: false, how: 'lose', end: close(d) }; }
  const out = { hunt, won: true, how: 'win' }, hero = p.hero ??= heroOf(p), w = worthOf(run), beaten = run.hall === 4 ? run.stage : 0;
  Object.assign(out, gain(hero, w.xp)); out.heroXP = w.xp; hero.dust += w.dust; x.part('hero'); out.got = { ...x.give({ crystals: w.crystals }), dust: w.dust };
  run.got.xp += w.xp; run.got.dust += w.dust; run.got.crystals += w.crystals;
  if (beaten && PRIZES[beaten] && !d.prizes.includes(beaten)) { const g = PRIZES[beaten]; d.prizes.push(beaten); if (g.dust) hero.dust += g.dust; out.prize = { stage: beaten, ...x.give(g), ...(g.dust ? { dust: g.dust } : {}) }; }
  Object.assign(run, was.run); run.fight = null; run.broken = 0;
  if (depthOf(run) > d.best.depth) { d.best = { depth: depthOf(run), kills: run.fallen }; } // also when the page never comes back
  return out;
}
