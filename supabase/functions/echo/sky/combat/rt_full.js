// FULL: an ultimate pressed while all its arcs are full (three saved) always plays its whole film, whoever stands before you; with one or two saved it plays as ever (rt_finale.js).
// The owner, 27-12-2026: "If I have 3 charges, play the ultimate cinematic." What it costs is one switch: FULL_COSTS in echo/rules/spells.js.
//   At the press   star(): the strongest one near you. foretell(): the very same spell, played to its end on a copy of the whole fight, so the film knows whether the star falls
//                  (F.finale.kills) and whether that ends the fight (F.finale.ends). Then F.finale is set and nothing moves until the film is over: the page takes no step.
//   After it       settle(): in one step the spell does everything it does, from its first tick to its last blow, once: the same steps, the same numbers. Nobody else moves meanwhile and nobody
//                  can touch you; then everybody stands where he stood. What stays with you (the bear 40, the mirrors 55, the courier 59) begins there.
// Both are the same calls with the same dice, so the copy, your phone and the service come to the same end. No picture, no clock.
import { Math } from './rt_exact.js'; // the same last digit on every phone
import { rng } from '../echo/rules/rand.js';
import { DT, dist, spot, trace, yawTo, soil } from './rt_space.js';
import { hit, runFields, tickStatuses } from './rt_hits.js';
import { SKILLS } from './rt_skills.js';
import { broad } from './rt_broad.js';

export const NEAR = 14; // metres: so near an enemy has to be
const STAYING = new Set([40, 55, 59]), TAIL = 8; // what these do at the press is no blow, so the film needs no blow either · some ticks after the last blow
const LIMIT = { hit: 30, burst: 3, chain: 2, react: 2 }; // the Wicks: so many in sixteen ticks (LIMIT in rt_horde.js counts by the frame, and here that stands still)
const MOVED = ['x', 'y', 'z', 'yaw'];
const foe = e => e.hp > 0 && !e.peaceful && !e.under && !(e.born > 0);

// The one the film is about: a giant or a lord before all, then the leader, then who has the most life; of equals the one you look at, then the nearest.
export function star(F) {
  const p = F.player, near = F.enemies.filter(e => foe(e) && dist(p, e) <= NEAR + broad(e) && Math.abs(e.y - p.y) < 3 && F.visible(p, e));
  return near.sort((a, b) => !!b.boss - !!a.boss || !!a.helper - !!b.helper || !!b.leads - !!a.leads || b.max - a.max || (b === F.target) - (a === F.target) || dist(p, a) - dist(p, b))[0] || null;
}

// A copy of everything that a blow may write in. Functions, the numbers of your things (stats) and what has a kind of its own stay shared: they are only read.
function copyOf(F) {
  const seen = new Map([[F.stats, F.stats]]), G = { ...F }; seen.set(F, G);
  const copy = o => {
    if (!o || typeof o !== 'object') return o; if (seen.has(o)) return seen.get(o);
    if (Array.isArray(o)) { const l = []; seen.set(o, l); for (const v of o) l.push(copy(v)); return l; }
    if (o instanceof Map) { const m = new Map(); seen.set(o, m); for (const [k, v] of o) m.set(copy(k), copy(v)); return m; }
    if (o instanceof Set) { const s = new Set(); seen.set(o, s); for (const v of o) s.add(copy(v)); return s; }
    const kind = Object.getPrototypeOf(o); if (kind !== Object.prototype && kind !== null) return o;
    const q = {}; seen.set(o, q); for (const k of Object.keys(o)) q[k] = copy(o[k]); return q;
  };
  for (const k of ['player', 'hero', 'enemies', 'warnings', 'companions', 'tricks']) G[k] = copy(F[k]);
  G.primary = copy(F.primary); G.target = copy(F.target); G.fields = []; G.aids = []; G.events = []; G.trial = true; G.preview = F.preview;
  if (F.horde) G.horde = { ...F.horde, felled() {} };
  return { G, of: copy };
}

// Plays the spell of q to its end. T: what rt_spells.js lends (cast, always, over).
function play(F, q, T, tale = null) {
  const h = F.hero, p = F.player, a = q.a, id = q.skill, e = q.e, most = a.s.wind + (T.over[id] || 0) + TAIL, frame = F.frame;
  const was = { t: F.t, rand: F.rand, fields: F.fields, may: F.horde?.may, safe: h.safe, aim: F.aim }, me = { ...p }, stood = F.enemies.map(b => [b, b.x, b.y, b.z, b.yaw]), n0 = F.events.length, before = e.hp;
  for (const b of F.enemies) if (b.reacts) for (const k in b.reacts) b.reacts[k] -= most * DT; // its clock begins so much earlier: whatever is written down ends at the right moment
  F.settling = true; F.fields = []; F.rand = rng((F.seed ^ Math.imul(q.at, 2654435761)) >>> 0); F.aim = yawTo(p, e);
  let i = 0, told = n0; const used = {}; if (F.horde) F.horde.may = what => { const w = i >> 4, u = used[what] ||= { w: -1, n: 0 }; if (u.w !== w) { u.w = w; u.n = 0; } return ++u.n <= (LIMIT[what] ?? 2); };
  if (q.close) { const at = trace(F, p, yawTo(p, e), Math.max(0, dist(p, e) - 2 - broad(e)), soil(F)); p.x = at.x; p.z = at.z; if (p.ground) p.y = at.y; } // it stood just out of its reach: the film brings you there and back
  for (; i <= most && !F.result; i++) {
    F.t = (frame - most + i) * DT; h.safe = 9;
    if (h.action === a) T.cast(F, {});
    for (const b of F.enemies) { if (b.fly) T.flying(F, b); if (b.hp > 0) tickStatuses(F, b); }
    T.always(F, id); runFields(F);
    if (tale) for (; told < F.events.length; told++) { const ev = F.events[told]; if (ev.type === 'spell' && ev.skill === id && !STAYING.has(id)) tale.push({ at: i * DT, ev: { ...ev, to: null, from: null, at: { ...(ev.at || { x: ev.x, y: ev.y, z: ev.z }) } } }); } // for a friend who sees no film
  }
  if (h.action === a) h.action = null;
  F.t = was.t; F.rand = was.rand; F.aim = was.aim; h.safe = Math.max(was.safe, 30 * DT); h.hidden = 0; if (F.horde) F.horde.may = was.may;
  F.fields = F.result ? [] : [...was.fields, ...F.fields.filter(s => s.skill !== id)]; F.settling = false; // what a blow woke (a pool, a storm) goes on by itself
  for (const k in me) p[k] = me[k]; for (const [b, ...at] of stood) { MOVED.forEach((k, n) => { b[k] = at[n]; }); b.fly = b.shove = null; if (b.hp > 0 && !b.aloft) b.lift = 0; b.down = 0; if (b.broken) b.broken = b.stagger = b.stun = 0; if (!b.boss) { b.stun = Math.min(b.stun || 0, .4); b.stagger = 0; } } // a daze from in the film is over with it: it stands on its feet again; only the bar of a giant keeps what the blows filled
  tidy(F, id, n0, stood); return before - e.hp;
}
// So many blows in one moment are one number, and the pictures of the spell are not needed any more: the film has shown them. What stays with you still says that it begins.
function tidy(F, id, from, stood) {
  const list = F.events.splice(from), sum = new Map(), at = new Map(stood.map(([b, x, y, z]) => [b, { x, y, z }]));
  for (const ev of list) {
    if (ev.type === 'spell' && ev.skill === id && !(STAYING.has(id) && (ev.stage === 'start' || ev.copy !== undefined))) continue;
    if (at.has(ev.to)) Object.assign(ev, at.get(ev.to));
    if (ev.type === 'hit') { const had = sum.get(ev.to); if (had) { had.amount += ev.amount; had.crit ||= ev.crit; had.heavy = true; had.tier = 'heavy'; continue; } sum.set(ev.to, ev); }
    F.events.push(ev);
  }
}

// Right after the spell was begun with all arcs full. foreseen: what rt_finale.js says of its blows alone, so that three saved are never less than one. -> what the film has to know, or null: no film.
export function foretell(F, a, e, T, foreseen) {
  const look = close => { const tale = [], { G, of } = copyOf(F), f = of(e), b = of(a), q = { skill: a.skill, e: f, a: b, at: F.frame, close }; G.hero.action = b; const took = play(G, q, T, tale); return { close, took, tale, paid: b.paid, kills: !(f.hp > 0), G, f }; };
  let l = look(false); if (!(l.took > 0) && !STAYING.has(a.skill)) l = look(true); // it stands just outside the spell
  if (!l.paid) return null;
  const kills = l.kills || foreseen, left = l.G.enemies.some(b => b !== l.f && b.hp > 0 && !b.helper && !b.called);
  return { full: true, close: l.close, tale: l.tale, kills, ends: kills && (l.G.result === 'win' || (F.horde ? !!e.boss || !!F.horde.keep && !F.horde.boss && !left : F.pack ? !left : e === F.primary)) };
}
export function settle(F, q, T) {
  const h = F.hero, e = q.e; F.spared = q.kills ? null : e; play(F, q, T); F.spared = null;
  h.great = q.ends ? null : { id: q.skill, until: F.t + (q.a.s.wind + (T.over[q.skill] || 0)) * DT }; // the next saved one waits as long as ever: a tap that skips the film never spends it
  if (q.kills && e.hp > 0 && !F.result) hit(F, e, 1, SKILLS[q.skill].element, q.skill, { heavy: true, end: true, from: spot(F.player, 0, 0) });
}
