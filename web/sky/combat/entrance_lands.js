// How six giants come into a fight: each rests in its own way, notices you, rises and roars. Warlord Ashyoke, Empress Ithrassa, Bellhart, Pearl Croaker,
// Maple Plough, Skerrok. Only what they do: poses in the channels of echo/beasts/_move.js and moments in seconds. Nothing here is a rule, nobody is hurt by it.
//   rest    a clip that goes round while it is alone
//   wake    one clip from that rest to its own feet, with the roar in it. Its first pose is the rest, its last is nothing (the fight takes over)
//   quick   the same roar alone, for who has seen the long one already
//   voice   its roar (entrance_words.js, `voiced`)      sees, up, roar, end: seconds in `wake` it opens its eyes, stands, roars and is done
//   does    [[second, what, ...], ...] what else happens at that moment (entrance_words.js knows the words)
import { compile } from '../echo/beasts/_move.js';
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; };
const REST = {
  // on his knees, his fists on the slag, his horns nearly on it too; the furnace only glimmers when he breathes
  ashyoke: { y: -.24, pitch: 14, bend: 30, np: 34, hp: 30, ap: 34, as: 16, ae: 14, glow: -.5 },
  // sunk into her floor up to the waist, her back to you, both blades closed round her
  empress: { up: -.36, spin: 180, bend: 34, np: 30, hp: 24, w: -30, wt: 40, as: -10, ap: 40, ae: 60, glow: -.4 },
  // folded up beside its water, its nose along its flank
  bellhart: { y: -.3, np: 26, hp: 22, ny: 34, hy: 16, fz: .12, hz: .08 },
  // all of it flat in the water; only its back and two shut eyes stand out
  croaker: { y: -.16, sq: -.14, np: 8, lid: 1 },
  // on its side in the leaves, all four feet out
  plough: { y: -.17, roll: 34, np: 4, hp: 6, fx: .05, fz: .12, hz: .1, lid: 1 },
  // on her knees with her back to you, mending something that is not there
  uninvited: { spin: 160, y: -.285, hz: -.27, hfp: 72, pitch: 6, bend: 22, np: 20, hp: 14, alp: 26, arp: 26, ale: 62, are: 62, als: -4, ars: -4 },
  // flat on the sand, a rock among the rocks, its tail round it
  skerrok: { y: -.18, np: 12, hp: 2, ny: 26, hy: 14, tail: -12, taily: 34, fx: .04, hx: .04 },
};
const breathe = (id, dur, there, slow = .5) => ({ dur: dur + 1, loop: [1, dur + 1], blend: .5, mood: 'closed', slow, keys: [[1, { ...zero([[0, there]]), ...REST[id] }, 'io'], [1 + dur * .45, there, 'io'], [1 + dur, { ...zero([[0, there]]), ...REST[id] }, 'io']] });
// A channel moves only between two keys that name it. So one that is named for the first time at some second would creep there from second 0 (a leap became a slow
// drift upward, a mouth stood half open long before the roar): it is held as it was until the key before.
const held = keys => { const out = keys.map(([t, p, e]) => [t, { ...p }, e]), known = { ...out[0][1] }; for (let i = 1; i < out.length; i++) for (const c in keys[i][1]) { if (i > 1 && !out.slice(1, i).some(k => c in k[1])) out[i - 1][1][c] = known[c] || 0; } return out; };
// Asleep, then awake: the clip starts in the rest (second 0) and ends in nothing.
const wake = (id, dur, keys) => ({ dur, blend: .12, mood: 'keen', keys: [...held([[0, REST[id]], ...keys]), [dur, { ...zero(keys), ...zero([[0, REST[id]]]) }, 'io']] });
const quick = (keys, dur = 1.5) => ({ dur, blend: .16, mood: 'keen', keys: [...held([[0, {}], ...keys]), [dur, zero(keys), 'io']] });

const ALL = {
  // The ox sleeps, awakens and roars. Slow: one fist, the other fist, and then all that weight goes up.
  ashyoke: {
    rest: breathe('ashyoke', 5.2, { y: -.225, bend: 25, np: 29, sq: .03, glow: -.15 }), sees: .5, up: 3, roar: 3.6, end: 5.6, voice: 'ashyoke',
    wake: wake('ashyoke', 5.6, [
      [.5, { np: 30, hp: 26, glow: -.2 }, 'io'], [.9, { np: 14, hp: 2, glow: .5 }, 'out'], // a light goes on behind his ribs, and he looks up from under his horns
      [1.25, { alp: 86, als: 30, twist: -12, arp: 34, ars: 16, pitch: 14 }, 'io'], [1.45, { alp: 30, als: 20, twist: 4, bend: 32, np: 18 }, 'in'], // the first fist
      [1.85, { arp: 88, ars: 30, twist: 14, y: -.2, pitch: 14, alp: 30 }, 'io'], [2.05, { arp: 30, ars: 20, twist: 0, y: -.21, bend: 34, np: 20 }, 'in'], // the second
      [2.5, { y: -.15, bend: 34, glow: .7 }, 'io'], [3, { y: .02, pitch: 0, bend: 4, np: 2, hp: 4, ap: 14, as: 14, ae: 18 }, 'out'],
      [3.4, { y: -.05, bend: 18, np: 16, hp: 8, ap: 34, ae: 54, sq: -.02, glow: 1.2 }, 'io'], // he draws breath
      [3.66, { y: .03, bend: -22, np: -18, hp: -14, ap: -14, as: 58, ae: 22, sq: .09, glow: 2.4 }, 'out'], [4.05, { hr: 7, bend: -20 }], [4.4, { hr: -7, bend: -23 }], [4.75, { hr: 5 }], [5.05, { hr: 0, bend: -16, np: -12, as: 46, glow: 1.6 }]]),
    quick: quick([[.3, { bend: 14, np: 12, ap: 30, ae: 50, y: -.04, glow: .8 }, 'io'], [.5, { bend: -21, np: -17, hp: -13, ap: -12, as: 54, ae: 22, y: .02, sq: .08, glow: 2.2 }, 'out'], [.8, { hr: 6 }], [1.1, { hr: -6 }]]), at: .42,
    does: [[.5, 'own', 'snort', 1], [.55, 'smoke'], [1.45, 'slam', 'pl3', .7], [2.05, 'slam', 'pr3', .8], [2.45, 'own', 'scrape', 1], [3, 'slam', 'hl3', .5], [3.6, 'sparks'], [3.62, 'shake', 1]],
  },
  // She rests with her back to you. A turn, and she winds herself out of the stone until she stands high above you.
  empress: {
    rest: breathe('empress', 5.6, { bend: 30, np: 26, w: -26, sq: .02 }), sees: .4, up: 2.5, roar: 3.3, end: 5.2, voice: 'empress',
    wake: wake('empress', 5.2, [
      [.4, { hr: 0 }], [.75, { hr: 20, np: 6, hp: 0, glow: .3 }, 'out'], [1.05, { spin: 176, up: -.36, as: -10, ae: 60, ap: 40, w: -34, wt: 40, bend: 38 }, 'io'], // her head tips to one side: she has heard you
      [2.1, { spin: 0, up: -.02, bend: 6, hr: -8, as: 24, ae: 20, ap: 10 }, 'io'], [2.5, { up: .04, y: .05, bend: -10, np: -4, hp: 12, w: 10, wt: -10, hr: 10 }, 'out'], // turning, out of the floor
      [3.05, { up: 0, y: -.05, bend: 24, np: 18, hp: 6, w: -30, wt: 30, as: -10, ap: 40, ae: 60, hr: 0, glow: .6 }, 'io'], // closed again, like a fan
      [3.32, { up: .03, y: .08, bend: -26, np: -20, hp: -14, w: 50, wt: -30, as: 66, ap: 0, ae: 8, glow: 1.6 }, 'out'], [3.6, { hr: 5, w: 44 }], [3.8, { hr: -5, w: 52 }], [4, { hr: 5, w: 44 }], [4.2, { hr: -4, w: 50 }], [4.6, { hr: 0, w: 34, bend: -14, glow: .8 }]]),
    quick: quick([[.28, { bend: 18, np: 14, w: -24, wt: 20, as: -8, y: -.04 }, 'io'], [.46, { bend: -24, np: -18, hp: -12, w: 46, wt: -28, as: 60, y: .07, glow: 1.4 }, 'out'], [.75, { hr: 6, w: 40 }], [1, { hr: -5, w: 47 }]]), at: .4,
    does: [[.4, 'say', 'patter', .4, .8], [1.1, 'burst', 2.2], [1.15, 'say', 'patter', .9, .7], [1.6, 'burst', 3], [2.5, 'say', 'blade', .6, .8], [3.34, 'shake', .7]],
  },
  // Eight seconds. She mends; the thread snaps; she listens, turns her head, gets up as somebody old gets up, turns round, sees that there is no chair for her either, and opens both needles.
  uninvited: {
    rest: { ...breathe('uninvited', 5, { arp: 40, are: 50, bend: 20, sq: .015 }, .8), mood: 'closed' }, sees: 1.5, up: 4.7, roar: 6, end: 8, voice: 'uninvited',
    wake: wake('uninvited', 8, [
      [.5, { arp: 42, are: 48 }, 'io'], [.95, { arp: 24, are: 66 }, 'io'], [1.15, { arp: 50, are: 38, ars: 6, bend: 18 }, 'snap'], // the thread snaps
      [1.6, { np: 6, hp: -2, hy: 0, arp: 34, are: 52 }, 'out'], [2.3, { hy: 34, ny: 14, hr: -8, np: 0 }, 'io'], [2.7, { hy: 36, hr: -4 }], // she has heard you
      [3.4, { spin: 160, y: -.2, hz: -.17, hfp: 44, pitch: 8, bend: 30, hy: 10, ny: 0, alp: 44, arp: 44, ale: 14, are: 14, als: 10, ars: 10 }, 'io'], [4.1, { spin: 90, y: -.07, hz: -.05, hfp: 12, bend: 20 }, 'io'], [4.7, { spin: 0, y: 0, hz: 0, hfp: 0, pitch: 0, bend: 6, hy: 0, hr: 0, alp: 10, arp: 10, ale: 14, are: 14 }, 'io'], // up, leaning on both needles, and round
      [5.2, { hy: -16, np: 8, hp: 10 }, 'io'], [5.7, { hy: 0, np: 14, hp: 12, bend: 22, alp: 40, arp: 40, ale: 60, are: 60, als: -8, ars: -8, y: -.05, glow: .6 }, 'io'], // beside her: no chair. She folds up
      [6.05, { bend: -20, np: -16, hp: -10, alp: 40, arp: 40, ale: 6, are: 6, als: 66, ars: 66, y: .04, glow: 2.2 }, 'out'], [6.4, { hr: 5, als: 60, ars: 60 }], [6.8, { hr: -5, als: 66, ars: 66 }], [7.2, { hr: 0, bend: -12, als: 44, ars: 44, glow: 1 }]]),
    quick: quick([[.3, { bend: 20, np: 14, hp: 10, ap: 34, ae: 56, y: -.04 }, 'io'], [.5, { bend: -20, np: -16, hp: -10, ap: 40, ae: 6, as: 62, y: .04, glow: 2 }, 'out'], [.8, { hr: 5 }], [1.1, { hr: -5 }]]), at: .42,
    does: [[1.15, 'threads', 3], [1.17, 'say', 'swish', .6, 1.7], [3.4, 'say', 'clank', .35, 1.5], [4.7, 'dust', 'hl3', 5], [6, 'threads', 14], [6.03, 'say', 'clank', .9, .5], [6.05, 'shake', .7]],
  },
  // Its ears first, then its head and the bells, then it stands up as deer do: behind first. It rears, and comes down on the last stroke.
  bellhart: {
    rest: breathe('bellhart', 5, { np: 23, sq: .02, y: -.292 }), sees: .5, up: 2.3, roar: 3.1, end: 5.2, voice: 'bellhart',
    wake: wake('bellhart', 5.2, [
      [.2, { earl: 30 }, 'out'], [.4, { earl: 0, earr: 30 }, 'out'], [.55, { np: 20 }], [.6, { earr: 0, y: -.29, fz: .12, hz: .08, ny: 30, hy: 14 }], [1.05, { np: -14, hp: -4, ny: 0, hy: 0, ear: 18 }, 'out'], // the bells swing
      [1.65, { y: -.1, pitch: 15, np: 4, hz: 0, fz: .1 }, 'io'], [2.25, { y: .01, pitch: -3, np: -14, hp: -6, fz: 0 }, 'out'], [2.45, { fry: .12, frz: .06, frp: 34 }, 'out'], [2.7, { fry: 0, frz: -.04, frp: 0 }, 'in'], // one hoof on the ground
      [2.95, { y: -.07, pitch: 4, np: 14, hp: 10, frz: 0, sq: -.03 }, 'io'], [3.3, { y: .05, pitch: -34, fy: .3, fz: .08, fp: 60, np: -8, hp: -18, sq: .05, glow: .9, tail: 26, ear: -20 }, 'out'], [3.65, { flz: .16, frz: .0, hr: 8 }], [4, { flz: 0, frz: .16, hr: -8 }], [4.25, { pitch: -32, fy: .28, fz: .06, fp: 50, hr: 4 }],
      [4.5, { y: -.08, pitch: 7, fy: 0, fz: 0, fp: 0, np: 12, hp: 8, hr: 0, sq: -.04 }, 'in'], [4.8, { y: 0, pitch: 0, np: -8, sq: 0, glow: .3 }, 'out']]),
    quick: quick([[.25, { y: -.05, np: 16, hp: 10, sq: -.03 }, 'io'], [.48, { y: .05, pitch: -15, np: -26, hp: -22, sq: .05, glow: .8, tail: 28, ear: -20 }, 'out'], [.8, { hr: 9 }], [1.1, { hr: -8 }]]), at: .4,
    does: [[.95, 'ring', .8], [1, 'say', 'clank', .5, 1.2], [2.7, 'say', 'hoof', .7, .9], [2.7, 'dust', 'fr3', 5], [3.15, 'ring', 1.2], [3.2, 'leaves'], [4.5, 'slam', 'fl3', .8], [4.5, 'say', 'toll', .9, .8], [4.5, 'ring', 1.4]],
  },
  // Two eyes open in the water. Its throat goes full, once, twice. Then it is in the air, and the whole pond with it. It roars as frogs do, with its mouth shut: all of it is throat.
  croaker: {
    rest: breathe('croaker', 4.4, { sq: -.09, y: -.15 }, .6), sees: .4, up: 2.7, roar: 3.3, end: 5, voice: 'croaker',
    wake: wake('croaker', 5, [
      [.4, { lid: 1 }], [.52, { lid: 0 }, 'snap'], [1, { np: 2, sq: -.04, y: -.12 }, 'io'], [1.2, { sq: -.1 }], [1.6, { sq: .02, y: -.1 }, 'io'], [2, { y: -.17, sq: -.17, np: 6, pitch: 2 }, 'io'], // twice full, then down
      [2.3, { up: 1.05, y: .02, sq: .14, pitch: -16, np: -10, hy: 0, fz: .1, hz: -.16, hfy: -.06 }, 'out'], [2.46, { up: 1.1 }], [2.74, { up: 0, y: -.15, sq: -.17, pitch: 4, np: 8, fz: 0, hz: 0, hfy: 0 }, 'in'], [3.02, { y: 0, sq: .05, pitch: 0, np: 0 }, 'back'],
      [3.2, { y: -.06, sq: -.07, np: 8 }, 'io'], [3.4, { y: .06, pitch: -13, np: -16, hp: -14, sq: .1, glow: .8 }, 'out'], [3.7, { sq: .03, hr: 5 }], [3.95, { sq: .1, hr: -4 }], [4.2, { sq: .03 }], [4.45, { sq: .09, hr: 0 }]]),
    quick: quick([[.25, { y: -.07, np: 8, sq: -.08 }, 'io'], [.45, { y: .05, pitch: -11, np: -15, hp: -12, sq: .09, glow: .8 }, 'out'], [.75, { sq: .03, hr: 5 }], [1, { sq: .09, hr: -5 }]]), at: .38,
    does: [[.55, 'say', 'plop', .5, .8], [.9, 'throat', .7], [.95, 'say', 'gulp', .7, .8], [1.2, 'throat', .3], [1.5, 'throat', 1], [1.55, 'say', 'gulp', .9, .65], [2.1, 'throat', .4], [2.1, 'splash', 2.2], [2.74, 'splash', 4.4], [2.74, 'shake', .9], [3.2, 'throat', 1], [3.36, 'shake', .5], [4.6, 'throat', 0]],
  },
  // It snores on its side, kicks itself up, shakes the wood out of its hide and only then sees who woke it.
  plough: {
    rest: breathe('plough', 4, { sq: .05, np: 7 }, .6), sees: .5, up: 1.6, roar: 3.4, end: 5, voice: 'plough',
    wake: wake('plough', 5, [
      [.3, { np: 8, hr: 6 }], [.5, { np: -4, hr: -4, lid: 1 }, 'out'], [.6, { roll: 34, y: -.17, fx: .05, hz: .1, flz: .12, hlz: .1 }], [.62, { lid: 0 }, 'snap'], [.95, { roll: 42, y: -.17, flz: .2, hlz: .02 }, 'io'], // it swings its feet, and is up
      [1.35, { roll: -6, y: .03, np: -6, fx: 0, fz: 0, hz: 0 }, 'out'], [1.6, { roll: 0, y: -.03, np: 4 }, 'io'],
      [1.72, { lean: 11, hr: 16, twist: 6 }], [1.86, { lean: -11, hr: -16, twist: -6 }], [2, { lean: 11, hr: 16, twist: 6 }], [2.14, { lean: -10, hr: -14, twist: -5 }], [2.28, { lean: 6, hr: 8, twist: 3 }], [2.42, { lean: 0, hr: 0, twist: 0, np: 8, hp: 6 }, 'out'],
      [2.6, { frz: .08, fry: .06 }], [2.78, { frz: -.1, fry: 0, np: 18, hp: 10 }, 'in'], [2.95, { frz: .08, fry: .06 }], [3.12, { frz: -.1, fry: 0, np: 22, hp: 12, y: -.05 }, 'in'], // and scrapes
      [3.45, { y: .04, pitch: -9, np: -26, hp: -14, frz: 0, open: 1.3, sq: .05, glow: .7 }, 'out'], [3.7, { hr: 11, open: 1 }], [3.95, { hr: -11, open: 1.3 }], [4.2, { hr: 8, open: 1 }], [4.45, { hr: 0, open: 1.1 }]]),
    quick: quick([[.25, { np: 14, y: -.05, sq: -.04 }, 'io'], [.45, { np: -22, hp: -13, pitch: -7, open: 1.3, y: .03, sq: .05, glow: .6 }, 'out'], [.75, { hr: 9, open: 1 }], [1.05, { hr: -9, open: 1.2 }]]), at: .38,
    does: [[.45, 'say', 'snort', .8, 1], [1.35, 'dust', 'chest', 9], [1.6, 'slam', 'fl3', .3], [1.72, 'leaves'], [1.95, 'leaves'], [2.2, 'leaves'], [1.72, 'bristles', .3, 1], [2.75, 'say', 'scrape', .6, .9], [2.78, 'dust', 'fr3', 6], [3.1, 'say', 'scrape', .7, .8], [3.12, 'dust', 'fr3', 7], [3.4, 'bristles', 1, 1], [3.45, 'shake', .6]],
  },
  // A rock opens an eye. Its tail comes down on the sand; then the chest goes up, slowly, as if the shore itself stood up, and the longest roar of all.
  skerrok: {
    rest: breathe('skerrok', 6, { y: -.165, np: 10, sq: .03, glow: .15 }), sees: .4, up: 2.6, roar: 3.2, end: 5.8, voice: 'skerrok',
    wake: wake('skerrok', 5.8, [
      [.5, { glow: .5 }, 'io'], [.95, { tail: 26, taily: 10 }, 'io'], [1.15, { tail: -20, taily: -6, np: 8, y: -.175, ny: 24, hy: 12, fx: .04, hx: .04 }, 'in'], [1.7, { tail: 0, taily: -14, ny: 8, hy: 4, y: -.16 }, 'io'], // the tail
      [2.6, { y: .04, pitch: -7, np: -8, hp: 0, ny: 0, hy: -10, taily: 12, fx: 0, hx: 0, sq: .02 }, 'io'], [2.95, { y: -.06, pitch: 2, np: 12, hp: 6, hy: 0, sq: -.03 }, 'io'],
      [3.4, { y: .06, pitch: -14, np: -22, hp: -22, open: 1.5, sq: .05, glow: 1.4, tail: 16, ear: 30, earo: 24 }, 'out'], [3.95, { hy: 12, taily: -14 }], [4.55, { hy: -12, taily: 14, open: 1.35 }], [5, { hy: 0, taily: 0, open: 1.5, np: -20 }], [5.25, { open: 0, np: 4, hp: 2, pitch: 2 }, 'in']]),
    quick: quick([[.28, { y: -.07, np: 14, hp: 8, sq: -.03 }, 'io'], [.52, { y: .05, pitch: -11, np: -20, hp: -20, open: 1.5, sq: .04, glow: 1.2, ear: 30, earo: 24, tail: 14 }, 'out'], [.85, { hy: 9, taily: -10 }], [1.2, { hy: -7, taily: 10, open: 1.2 }]]), at: .42,
    does: [[1.25, 'slam', 'tail4', .8], [1.25, 'say', 'land', .8, .8], [1.8, 'sand'], [2.3, 'sand'], [2.6, 'slam', 'fl3', .5], [3.3, 'shake', 1], [3.4, 'surf'], [5.25, 'say', 'jaw', .9, .8]],
  },
};
export const ENTRANCE = ALL;
// A body B lies down as this giant does, and stays so until somebody else says what it does.
export function repose(B, id) { const A = B.body?.form.acts, E = ALL[id]; if (!A || !E) return false; A.repose ||= compile(E.rest); B.do('repose'); return true; }
