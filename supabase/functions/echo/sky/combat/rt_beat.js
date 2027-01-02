// What a blow is worth at this moment, and how a fight changes on the way. All numbers of that stand here.
//   answer    the one blow after a dodge at the last moment is the strongest there is, and it takes the animal out of balance
//   opening   its whole string missed you: as long as it stands open every blow counts for more
//   armour    while it winds up a heavy blow, ordinary cuts do little (magic comes through); a third blow in the last half breaks it off
//   bar       cuts alone fill it slowly, those three fill it fast
//   half way  once, at half its life, a wild animal changes: wild, tired or sly (MOOD)
// Nobody has to dodge to win. No clock and no chance of its own: the same calls replay on the server.
import { HERD3, shelled } from './rt_slagherd.js'; // HIS HERD
import { Math } from './rt_exact.js';
import { DT, emit } from './rt_space.js';
import { KEEN, forceOn } from './rt_keen.js';
import { theirs, plainBy } from './rt_gap.js'; // GAP
import { FLINCH, flinch } from './rt_flinch.js'; // FLINCH

export const ANSWERED = { power: 2, force: 30, most: 2.2, stop: .3, open: .4 }; // most: together with what your boots add (rt_tricks.js)
export const OPENING = { power: 1.4, force: 1.8, longer: 1.35 };
export const ARMOUR = { power: .5, force: .3 };
export const PLAIN = .6; // how much of the old weight an ordinary cut still has on the bar
export const TORN = 24; // on the bar for breaking off a heavy blow
export const HASTE = 1.3; // seconds: a dodge so soon after one that dodged nothing is a dodge without looking. It saves you, its answer is an ordinary blow

const wild = e => !e.boss && !e.helper && !e.dummy && !e.drill;
export const openNow = e => wild(e) && e.open > 0 && !!e.soft;
// In a string only: practice animals that go through a fixed list, and helpers, have none.
export const armoured = e => { const q = e.cue; return wild(e) && !!e.string && !!q && !q.light && q.t < q.duration && !(e.stun > 0); };

// Asked by hit() for every blow. kind: 'answer' | 'open' | 'armour' | ''. k: how hard it lands. bar: how much of its weight counts.
export function worthNow(F, e, { secondary, answer, combo }, strong, boots) {
  if (e.summoned && shelled(F, e)) return { kind: 'armour', k: HERD3.shell, bar: ARMOUR.force, plus: 0 }; // HIS HERD
  if (secondary) return { kind: '', k: 1, bar: 1, plus: 0 };
  if (answer && !F.hero.hasty) return { kind: 'answer', k: Math.min(ANSWERED.power, ANSWERED.most / boots), bar: 1, plus: ANSWERED.force };
  if (openNow(e)) return { kind: 'open', k: OPENING.power, bar: OPENING.force, plus: 0 };
  if (combo && !strong && armoured(e)) return { kind: 'armour', k: ARMOUR.power, bar: ARMOUR.force, plus: 0 };
  return { kind: '', k: 1, bar: wild(e) ? PLAIN : 1, plus: 0 };
}
// The answer has landed: the rest of its string does not come any more, and it stands open for a moment.
export function answered(F, e) {
  if (!wild(e) || F.hero.hasty || !(e.hp > 0) || !e.string && !e.cue || e.cue && !e.cue.light) return;
  if (!flinch(F, e, ANSWERED.stop)) e.stun = Math.max(e.stun, DT); /* FLINCH: its string is over, it does not stand still again */ e.open = Math.max(e.open, ANSWERED.open); e.soft = true; e.shaken = false; e.held = 0;
}
// Asked by evade(): did the last one dodge nothing, a moment ago?
export function dodged(F) {
  const h = F.hero; h.hasty = h.rolled !== undefined && F.t - h.rolled < HASTE && !h.saved;
  h.rolled = F.t; h.saved = false;
}

// How hard a wild animal hits you, on top of what stands in rt_threats.js. Soft for who begins; harder when it is of a higher level than you.
const FULL = [4, 8], MORE = 1.08, ABOVE = .05, TOP = 8;
// HARDER (the owner, 25-12: "way too easy"): from level 8 to 32 a wild animal comes to hit so much harder, and the giants too. Lantern Deep has its own measure (depths.js). EASIER (the owner, 27-12: "a bit too hard"): half of that for wild animals, less for each level above you, and one blow takes at most .42 to .5 of your life (KEEN.blow).
export const HARDER = { from: 8, to: 32, wild: .45, pack: .5, giant: { nian: [.4, 1.35, 5.2], krakel: [1.2, 1.9, 2.6], diepbek: [1.15, 2.25, 3.05], donderwiek: [.35, 1.95, 5.3], holle: [1.6, 2.75, 3.6], bellhart: [1.5, 1.78, 1.85], plough: [1.02, 1.09, 1.2], empress: [3.05, 4.1, 4.8], ashyoke: [.3, 1.5, 2.2], uninvited: [.7, 2.05, 2.55], croaker: [.7, 3.05, 5.1], skerrok: [2.1, 3.85, 4.2], sivarre: [1.05, 2.45, 3.9] /* DUEL: the first act teaches */ } };
// One blow of these giants never takes a greater share of your life than this, whatever you wear: the fight is lost by many mistakes, not by one.
export const MOST = { nian: .34, donderwiek: .34, ashyoke: .34, uninvited: .4, croaker: .25, skerrok: .34, bellhart: .35, diepbek: .41, holle: .41, empress: .32, sivarre: .32 };
// STORY FORM (echo/rules/story_form.js: who still needs the key of the snow story meets him and his guards two levels above the own level). One number for each act:
// his blows times `blow`, and no blow of his takes a greater share of your life than `most`; his life times `life`. guards: the same two for each of his five guards.
// (Here and not there: the first picture has a fixed number of scripts, tests/sky/files.test.mjs.)
export const SOFTER = { blow: [1, .3, 1.2], most: [.34, .1, .4], life: .8, guards: { blow: .65, life: .85 }, uninvited: { blow: [.95, .98, 1.1], most: [.3, .35, .4], life: 1, young: .7 } }; // a giant with a story of its own: its own three. young: its life at level 8 and lower, growing to the full one at 15
export const softLife = (boss, level) => { const s = SOFTER[boss] || SOFTER, k = Math.max(0, Math.min(1, (level - 8) / 7)); return s.life * (s.young ? s.young + (1 - s.young) * k : 1); };
export const mostBy = (F, e) => e.life === undefined && MOST[e.boss] ? (e.story ? (SOFTER[e.boss] || SOFTER).most[e.phase - 1] : MOST[e.boss]) * F.hero.max : inYard(F, e) ? (plain(e) ? YARD.least : YARD.most) * F.hero.max : Infinity;
// The small ones of Lantern Deep fight with the same new blows (rt_mountain.js), and take as much of you as they did before.
const SMALL = { krakel: .55, diepbek: .55, holle: .6 }; // MOUNTAIN
export const LORDS = { knell: 1.22, ozmarel: .87, vhorrak: .5, vesper: .8 }; // in the open, without the gifts of a run, as hard as the other giants (measured with one and the same clumsy player)
// The yards of the demon castle, by level: [level, so many times the life of a small one, of a big one, so many times as hard]. Between two of them it goes evenly. Not for who a lord calls.
export const YARD = { at: [[9, 30, 4, 9.5], [13, 26, 5, 10], [17, 20, 6, 7.8], [19, 17, 5, 6.5], [21, 18, 5.2, 6.8], [24, 18, 5, 7], [26, 16, 4.5, 6.5], [28, 15, 4.5, 6.2], [31, 13, 4.5, 6.2], [35, 10, 4.8, 7], [39, 9, 6.5, 9], [45, 8, 4, 5]], most: .35, plain: .145, called: .19, least: .09 }; // most: one blow of a yard never takes a greater share of your life, least: a normal one. plain, called: a normal attack nobody can dodge counts for so much in a yard, and of who a lord calls
export function yardOf(level) {
  const l = YARD.at, n = Math.max(1, l.findIndex(q => level <= q[0])), i = level > l.at(-1)[0] ? l.length - 1 : n, a = l[i - 1], b = l[i], k = Math.max(0, Math.min(1, (level - a[0]) / (b[0] - a[0])));
  return { small: a[1] + (b[1] - a[1]) * k, big: a[2] + (b[2] - a[2]) * k, hard: a[3] + (b[3] - a[3]) * k };
}
const plain = e => !!(e.cue || e.blow)?.plain; // the normal attacks: nobody can dodge them, so they never hurt much
const inYard = (F, e) => e.demon && F.horde?.keep && !F.horde.boss;
export const weightOf = (F, e) => heft(F, e) * (e.bared > 0 ? e.boss ? FLINCH.soft : FLINCH.mild : 1); // FLINCH: its guard is broken, so its blows are soft
function heft(F, e) {
  if (e.demon) return F.horde?.keep ? theirs(F, e) * (inYard(F, e) ? yardOf(F.horde.level).hard : LORDS[e.species] || 1) * (plain(e) ? (inYard(F, e) ? YARD.plain : YARD.called) : 1) : 1; // WICKS; in the open castle your level counts
  const deep = e.life !== undefined; // a room of Lantern Deep
  if (e.boss && !deep) { const k = HARDER.giant[e.boss] || 1; return (Array.isArray(k) ? k[e.phase - 1] : k) * theirs(F, e) * (e.story ? (SOFTER[e.boss] || SOFTER).blow[e.phase - 1] : 1); } // PERIL: one number, or one for each act: the first teaches
  if (e.boss) return SMALL[e.boss] || 1; // MOUNTAIN
  if (!wild(e)) return 1;
  if (plain(e) && plainBy(F, e) < e.level) e = { ...e, level: plainBy(F, e) }; // GAP: far above you only its abilities hurt more
  const l = Math.max(0, Math.min(1, (e.level - FULL[0]) / (FULL[1] - FULL[0])));
  const far = deep ? 0 : HARDER.wild * (e.pack ? HARDER.pack : 1) * Math.max(0, Math.min(1, (e.level - HARDER.from) / (HARDER.to - HARDER.from)));
  return (1 + (MORE - 1) * l + far) * (1 + ABOVE * l * Math.max(0, Math.min(TOP, e.level - F.stats.level))) * forceOn(F, e) * (deep ? 1 : KEEN.mild(e, F.stats.level)) * theirs(F, e) * (e.story ? SOFTER.guards.blow : 1) * (e.slag && !e.story ? HERD3.blow : 1); // KEEN, GAP, HIS HERD
}

// A heavy blow that reaches you breaks your row of cuts: the strong third one starts again from the first. Quick blows do not.
export function shaken(F, e) { const h = F.hero; if (e.cue && !e.cue.light && !(h.action && !h.action.pulses)) h.combo = 0; }

// Half way. wild: comes again sooner, and a string that misses leaves it open longer · tired: waits longer and pants after every string ·
// sly: holds the first blow of a string back, so who counts dodges too soon.
export const MOOD = {
  wild: { rest: .55, open: 1.3 }, tired: { rest: 1.25, open: 1.6 }, sly: { rest: .9, open: 1.15, hold: 9 },
};
export const MOODS = {
  vonkel: 'wild', bambas: 'wild', snippo: 'wild', dakko: 'wild', vliero: 'wild', kwaki: 'wild', trommo: 'wild', mooguard: 'wild', brinehound: 'wild', leafreaper: 'wild', wreckclaw: 'tired', reedwraith: 'sly', thornboar: 'wild', eavesfang: 'tired', shroudwing: 'sly', weirfang: 'sly', shearlynx: 'wild', hollowmount: 'wild', hornlance: 'wild', ironyoke: 'tired', horncaptain: 'wild',
  mosso: 'tired', geodor: 'tired', theepo: 'tired', zegella: 'tired', lotil: 'tired', porsela: 'tired',
  tingel: 'sly', lumi: 'sly', inkra: 'sly', oeli: 'sly', sleet: 'sly', lampio: 'sly', zijdra: 'sly',
};
export const HALF = { level: 4, time: .6 }; // not for the very first animals; so long it stands there and shows it
// Once a step, after the animals. Reads what they did in this step.
export function rhythm(F) {
  if (F.result) return;
  for (const e of F.enemies) {
    if (!(e.hp > 0) || !wild(e) || e.index || F.pack) continue;
    const was = e.was, ends = was && !e.string && e.open > 0; e.was = e.string; // its string of the step before
    if (ends && e.soft) { const k = OPENING.longer * (e.mood ? MOOD[e.mood].open : 1); e.open *= k; e.rest = Math.max(e.rest, e.open); }
    if (!e.mood) {
      if (e.level >= HALF.level && e.hp <= e.max / 2 && MOODS[e.species] && !e.cue && !e.string && !e.habit && !(e.open > 0) && !(e.stun > 0) && !(e.lift > 0)) {
        e.mood = MOODS[e.species]; e.rest = Math.max(e.rest, HALF.time);
        emit(F, 'mood', e, { from: e, mood: e.mood, time: HALF.time });
      }
      continue;
    }
    const m = MOOD[e.mood];
    if (ends) e.rest = Math.max(e.open, e.rest * m.rest); else if (m.hold && !was && e.string && e.cue && e.cue.t <= DT * 1.5) { // and it begins one
      const q = e.cue, n = m.hold * DT; q.duration += n; q.held = n; for (const s of q.marks) s.at += n;
    }
  }
}
