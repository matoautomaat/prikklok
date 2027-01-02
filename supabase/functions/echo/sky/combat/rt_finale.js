// THE FINALE: an ultimate that deals the last blow to a giant, a boss or a lord of the castle plays its long film. Whether it does is decided here, by the rules, the
// same on every phone and when the service plays the fight again; the film itself (finale.js, finale_<id>.js) is only a picture.
//   At the cast    trial(): the blows of that spell on a copy of the one before you, with dice of their own. Does the copy fall, then F.finale is set, `finale` is told, and
//                  from that tick nothing moves any more: no blow can come in between. The page plays the film and takes no step meanwhile (so nothing is recorded either).
//   After the film the next step pays for the spell and deals what is left of its life as one blow (end()): death, reward and the winning scene go the usual way, once.
//   full           pressed with all arcs full: always its film, against anybody, whether he falls or not (rt_full.js).
//   late           a spell that works for a long time (40 the bear, 55 the mirror, 59 the courier, a last burn), or one the trial did not foresee: the same, but at the blow
//                  that would have killed. That blow is held back; F.finale.late tells the film to begin at its strike.
// A film needs nothing here. A NEW ultimate gets one row in BLOWS (without it, it is always `late`). No picture, no clock.
import { Math } from './rt_exact.js'; // the same last digit on every phone
import { classOf } from '../echo/rules/spells.js';
import { rng } from '../echo/rules/rand.js';
import { SKILLS } from './rt_skills.js';
import { DT, emit, disc } from './rt_space.js';
import { hit } from './rt_hits.js';
import { foretell, settle } from './rt_full.js'; // FULL

const HEAVY = { heavy: true }, more = (n, power, flags = {}) => Array.from({ length: n }, () => [power, flags]);
// What one body gets of it when it stands in all of it: [strength, flags], as in rt_does_*.js. s: the numbers of its rank.
export const BLOWS = {
  8: s => [[s.power, HEAVY]], 37: s => [[s.power, HEAVY]], 47: s => [[s.power, HEAVY]], 48: s => [[s.power, HEAVY]],
  49: s => [...more(s.strokes, s.power), [s.last, HEAVY]],
  53: s => [...more(s.beats - 1, s.power), [s.last, HEAVY]],
  57: s => [...more(2, s.slam, HEAVY), ...more(2, s.power), [s.power, HEAVY], ...more(s.burns, s.burn, { secondary: true })],
  58: s => [[s.power, HEAVY], ...more(s.beats, s.after)],
  60: s => [...more(s.strokes, s.power), [s.last, HEAVY]],
  61: s => [[s.power, HEAVY], ...more(s.beats, s.each, { secondary: true }), [s.end, HEAVY]],
  64: s => [[s.power, HEAVY]],
  65: s => [[s.each, {}], ...more(s.beats - 1, s.each, { secondary: true }), [s.end, HEAVY]],
  66: s => [[s.each, {}], ...more(s.beats - 1, s.each, { secondary: true }), [s.end, HEAVY]],
  67: s => [[s.power, HEAVY]],
};
const KNEELS = new Set(['uninvited']); // she does not die: no film ends her, she sinks on her knees (view_giant_uninvited.js). With all arcs full the film still plays, and she lives on after it
const great = e => !!e?.boss && !KNEELS.has(e.boss) && e.hp > 0 && !e.peaceful && !e.under && !(e.born > 0);
export const may = F => !F.finale && !F.trial && !F.settling && !F.nonlethal && !F.result; // FULL: also at the practice figures
const plays = F => may(F) && !F.practice;
const lastPart = (F, e) => e.demon ? true : !(e.phase < 3); // a giant in its first two parts cannot fall yet; the lords of the castle: horde.border knows
// Would this spell, cast now, be the end of e? Only looks: every thing that a blow writes in is a copy.
export function trial(F, e, id, s) {
  const list = BLOWS[id]?.(s); if (!list || !great(e) || !lastPart(F, e)) return false;
  const copy = o => o && typeof o === 'object' && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype ? { ...o } : Array.isArray(o) ? o.slice() : o, twin = o => { const q = {}; for (const k in o) q[k] = copy(o[k]); return q; };
  const f = twin(e), hero = twin(F.hero), G = { ...F, trial: true, hero, stats: F.stats, player: { ...F.player }, events: [], fields: [], warnings: [], aids: [], rand: rng((F.seed ^ Math.imul(F.frame, 2654435761)) >>> 0),
    enemies: F.enemies.map(q => q === e ? f : twin(q)), primary: null, target: null, horde: F.horde ? { ...F.horde, felled() {} } : F.horde };
  const of = q => { const i = F.enemies.indexOf(q); return i < 0 ? q : G.enemies[i]; }; G.primary = of(F.primary); G.target = of(F.target); if (f.cue) f.cue = null;
  const from = { x: F.player.x, y: F.player.y, z: F.player.z };
  for (const [power, flags] of list) { hit(G, f, power, SKILLS[id].element, id, { ...flags, from: flags.heavy ? G.player : from }); if (!(f.hp > 0)) return true; }
  return false;
}
function begin(F, e, id, a, late, more = null) {
  const p = F.player, yaw = Math.atan2(e.x - p.x, e.z - p.z);
  F.finale = { skill: id, e, a, late, rank: a?.rank || F.stats.ranks?.[id] || 1, yaw, at: F.frame, ...more }; F.hero.safe = Math.max(F.hero.safe, 4 * DT);
  emit(F, 'finale', e, { skill: id, late, rank: F.finale.rank, yaw, from: p, ...(more && { full: true, live: !more.kills, ends: more.ends }) });
}
// Right after a great spell was begun (openSpell): a = the action, s = its numbers, within = who stands in a shape.
export function foresee(F, a, s, within) {
  if (!plays(F) || classOf(a.skill) !== 'ultimate' || !BLOWS[a.skill]) return;
  const at = a.at && s.blast ? disc(a.at, s.blast) : disc(F.player, s.reach || 0), list = within(F, at, 9), e = great(F.target) && list.includes(F.target) && !a.aimed ? F.target : list.find(great);
  if (e && trial(F, e, a.skill, s)) begin(F, e, a.skill, a, false);
}
// FULL: the same moment, with all arcs full. e: the star. -> whether its film plays
export function whole(F, a, e, T) {
  const h = F.hero; (h.filmed ||= {})[a.skill] = true; const more = foretell(F, a, e, T, trial(F, e, a.skill, a.s)); if (!more) { h.filmed[a.skill] = false; return false; } // before it looks ahead: its blows count for all that it takes (worthOf)
  begin(F, e, a.skill, a, false, more); return true;
}
// In hit(): this blow would end it. Is it one of a great spell, then it waits for the film.
export function holds(F, e, skill, from) {
  const h = F.hero; if (F.spared === e) return true; /* FULL: the film showed it alive */ if (!plays(F) || !e.boss || KNEELS.has(e.boss)) return false; const id = classOf(skill) === 'ultimate' ? skill : h.copy ? 55 : h.rage && from === F.player ? 40 : 0;
  if (!id || h.filmed?.[id]) return false; /* FULL: one use, one film */ begin(F, e, id, null, true); return true;
}
// The first thing of the step after the film: works = pay for it (rt_spells.js).
export function end(F, works, T) {
  const q = F.finale, h = F.hero; F.finale = null; F.finished = q.skill; h.safe = Math.max(h.safe, 30 * DT);
  if (q.full) return settle(F, q, T); // FULL
  if (!q.late && h.action === q.a) { works(F, q.a); h.action = null; }
  h.great = null; // GREAT: with the film this use has completely ended, so a saved one can follow at once
  hit(F, q.e, 1, SKILLS[q.skill].element, q.skill, { heavy: true, end: true, from: { x: F.player.x, y: F.player.y, z: F.player.z } });
}
