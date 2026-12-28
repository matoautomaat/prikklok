// THE SPECIALS PUNISH (the owner, 27-12-2026: "I want his special attacks to actually damage. If you get hit by it, you should actually get punished ... later on, especially
// last phase, you should be punished more heavily"). For now Warlord Ashyoke: his run, the cracks, the chains, the hoof with its ring, and his great blow with three hammers.
//   share    what one of them takes of all your life, by act, at your own level in usual gear; great: his great blow. Good armour takes a little off, bad armour adds a little.
//            Far above his level you feel it less, as every blow of a giant (rt_gap.js). Never more than `most`: nobody who stands there whole falls to one blow.
//   once     one attack punishes you once, however many parts it has, and for `spare` seconds nothing else of this kind can: there is always a way out in between.
//   thrown   it throws you back; and for a moment you are out of breath: slow, no blow and no spell. As soon as you stand again you can dodge.
//   floor    what the glowing ground takes at most each time: it moves you on, it does not punish (it was the heaviest thing of his last act before). It spares you too just after a special.
//   cool     and so many seconds after any heavy blow it does not burn you at all: you lie there or are getting up, that is no mistake of yours.
//   heavy    a plain blow of his that took so much of your life counts too: for `spare` seconds after any heavy blow, special or not, a plain one takes at most `sting`
//            (in his last act two fists came .7 s after each other, for 40% each) and a special passes you by.
//   quick    a big blow has a warning you can answer: what lands sooner than so many seconds after you could see it takes at most so much (his two fists: under half a second).
//   tale     his story form (rt_beat.js SOFTER): its own shares, his great blow too (.64 was the last blow in half of the lost fights; he stands two levels above you there, so it is .54 in usual gear); and after two hits in a row (each more than `hard` of your life, within so many seconds) nothing of his
//            reaches you for `rest` seconds. The glowing ground twice and then the horns took 72 % in 2.3 s, and nobody could do anything about the third.
//   breath   what you get back of your life when he goes into his next act.
// His plain blows (fists, horns) stay as they were (rt_beat.js). Part of what the service plays again: no clock, no chance.
import { Math } from './rt_exact.js';
import { DT, dist, emit, trace, yawTo } from './rt_space.js';
import { theirs } from './rt_gap.js';
import { stopSpell } from './rt_spells.js'; // SPELLS

export const WRATH = {
  ashyoke: { of: ['brunt', 'veer', 'cracks', 'chains', 'stamp', 'about', 'tread'], great: 'anvil', share: [.19, .355, .53], hammers: .64, most: .65, spare: 1.5, floor: .16, cool: 2.4, breath: .18, heavy: .2, sting: .1, quick: [.9, .18], tale: { share: [.19, .315, .465], hammers: .51, hard: .1, within: 2.6, rest: 1.8 } },
};
export const THROW = { far: [2.4, 3, 3.6], great: 4.4, time: .36, breath: [.55, .65, .75], gasp: .95, slow: .5 }; // metres and seconds of the throw · seconds out of breath, by act and after the great blow · how fast you walk then
const USUAL = .09, ARMOUR = [.8, 1.1]; // what the usual gear of every level keeps off, and how much more or less yours can do
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Is this mark one of his specials? -> { share, great } or null
export function wrath(F, e, s) {
  const W = WRATH[e.boss], q = e.cue; if (!W || !q || s.lies || s.plain || e.life !== undefined || !q.marks.includes(s)) return null;
  const great = q.id === W.great; if (!great && !W.of.includes(q.id)) return null;
  const k = clamp((1 - F.stats.defence) / (1 - USUAL), ...ARMOUR) * Math.min(1.1, theirs(F, e));
  return { share: Math.min(W.most, (T => (great ? T.hammers : T.share[e.phase - 1]))(e.story && W.tale || W) * k), great, q };
}
// It punished you a moment ago: this one passes you by.
export const spared = (F, e, w) => F.hero.lashed === w.q || F.t < (F.hero.spared || 0);
export function lash(F, e, w) { F.hero.lashed = w.q; F.hero.spared = F.t + WRATH[e.boss].spare; F.hero.unburnt = F.t + WRATH[e.boss].cool; }
// What lies on his ground, and his plain blows. -> the most it may take now
export function scorch(F, e, s) {
  const W = WRATH[e.boss], h = F.hero, soon = F.t < (h.spared || 0); if (!W || e.life !== undefined) return Infinity;
  return s.lies ? (soon || h.hurled || h.winded > 0 || F.t < (h.unburnt || 0) ? 0 : W.floor * h.max) : soon ? W.sting * h.max : s.at < W.quick[0] ? W.quick[1] * h.max : Infinity;
}
export function sore(F, e, took) { const W = WRATH[e.boss]; if (W && e.life === undefined && took >= W.heavy * F.hero.max) { F.hero.spared = F.t + W.spare; F.hero.unburnt = F.t + W.cool; } }
// The story form counts: the second hit in a row gives you a moment in which nothing of his lands.
export const passed = (F, e) => e.story === true && e.life === undefined && F.t < (F.hero.passed || 0);
export function twice(F, e, took) {
  const T = e.story && e.life === undefined && WRATH[e.boss]?.tale, h = F.hero; if (!T || took < T.hard * h.max) return;
  if (F.t - (h.struck ?? -9) < T.within) { h.passed = F.t + T.rest; h.struck = -9; } else h.struck = F.t;
}
// It took life of yours: back you go.
export function thrown(F, e, w) {
  const h = F.hero, p = F.player, i = e.phase - 1; if (!(h.hp > 0) || h.flight || h.hidden > 0) return;
  if (h.action?.skill) { if (!h.action.s?.whole) stopSpell(F); } else h.action = null;
  h.pending = null; h.dodge = 0; h.combo = 0; h.comboTime = 0;
  const yaw = dist(e, p) > .3 ? yawTo(e, p) : e.yaw, far = w.great ? THROW.great : THROW.far[i], breath = w.great ? THROW.gasp : THROW.breath[i];
  h.hurled = { yaw, left: far, t: THROW.time }; h.winded = breath;
  emit(F, 'knock', p, { from: e, yaw, far, time: THROW.time, breath, great: w.great, act: e.phase, share: w.share });
}
// Once a step, before your own hands. -> what is left of what you pressed
export function gasping(F, input) {
  const h = F.hero, p = F.player, t = h.hurled;
  if (t) {
    const k = Math.min(1, DT / t.t), n = t.left * (1 - (1 - k) * (1 - k)), q = trace(F, p, t.yaw, n);
    p.x = q.x; p.z = q.z; if (p.ground) p.y = q.y; t.left -= n; t.t -= DT; if (t.t < 1e-8 || !(h.hp > 0)) h.hurled = null;
  }
  if (!(h.winded > 0)) return input;
  h.winded = Math.max(0, h.winded - DT); if (!h.hurled && input.dodge) { h.winded = 0; return { ...input, attack: false, skill: 0 }; }
  return { ...input, attack: false, skill: 0, dodge: false };
}
export const gait = h => (h.hurled ? .1 : h.winded > 0 ? THROW.slow : 1); // for the next step on the ground
