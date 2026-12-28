// How the five giants of the dark mountain come into a fight. The same words as entrance_lands.js: rest, wake, quick, at, sees, up, roar, end, voice, does.
// HONOR: one that has bowed for you lies there in peace; it rises, nods to you as to somebody it knows, and only then it fights.
// SAYS: the one line it thinks or says when it notices you, English and Chinese, for all eleven.
import { compile } from '../echo/beasts/_move.js';
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; };
const REST = {
  // curled up round its own heat like a cat of stone, its nose at its tail; the coal under its crust is nearly out
  nian: { y: -.225, pitch: 3, bend: 5, np: 17, hp: 10, ny: 30, hy: 18, fz: .16, hz: .05, tail: -14, taily: 40, sq: -.03, glow: -.42, lid: 1 },
  // folded shut, sunk into the floor: an old roof that somebody left lying there
  krakel: { up: -.2, pitch: 10, bend: 66, np: 26, hp: 8, ear: -12, earo: 16, glow: -.55, sq: -.04 },
  // under the black water. Only a kind little light stands above it
  diepbek: { up: -.5, y: -.12, pitch: -6, open: -1, as: -16, glow: .1 },
  // shut in its own wings, like a black egg in the nest
  donderwiek: { y: -.27, pitch: 10, np: 40, hp: 30, wf: .42, tail: -10, sq: -.03, glow: -.12, lid: 1 },
  // a statue on the steps, bent over, without any light
  holle: { pitch: 26, bend: 12, np: 16, hp: 12, y: -.1, ap: 8, as: 2, tail: 10, wf: .1, glow: -.9 },
};
const breathe = (id, dur, there, slow = .4) => ({ dur: dur + 1, loop: [1, dur + 1], blend: .5, mood: 'closed', slow, keys: [[1, { ...zero([[0, there]]), ...REST[id] }, 'io'], [1 + dur * .45, there, 'io'], [1 + dur, { ...zero([[0, there]]), ...REST[id] }, 'io']] });
const from = (pose, dur, keys) => ({ dur, blend: .12, mood: 'keen', keys: [[0, pose], ...keys, [dur, { ...zero(keys), ...zero([[0, pose]]) }, 'io']] });
const quick = (keys, dur = 1.5) => ({ dur, blend: .16, mood: 'keen', keys: [...keys, [dur, zero(keys), 'io']] });

export const PEAK = {
  // The coal comes up, one eye, one paw as big as a cart, the other paw. Then the slabs on its chest fall open and the whole fire is behind the roar.
  nian: {
    rest: breathe('nian', 5.4, { y: -.215, sq: .02, glow: -.12, np: 15 }), sees: .55, up: 2.9, roar: 3.5, end: 5.6, voice: 'nian', rate: .72,
    wake: from(REST.nian, 5.6, [
      [.5, { glow: .1, lid: 1, sq: .01 }, 'io'], [.62, { lid: 0 }, 'snap'], [.7, { ny: 30, hy: 18, np: 17, hp: 10 }], [1.15, { ny: 4, hy: 0, np: 8, hp: -8, glow: .5, taily: 30 }, 'io'], // the head comes round and looks at you
      [1.3, { y: -.225, pitch: 3, fz: .16, lean: 0 }], [1.6, { frz: .24, fry: .2, frp: 24, lean: 7, y: -.19 }, 'io'], [1.8, { frz: .2, fry: 0, frp: 0, lean: 2, y: -.17, pitch: 0 }, 'in'], // the first paw
      [2.1, { flz: .22, fly: .18, flp: 24, lean: -7, y: -.13 }, 'io'], [2.32, { flz: .1, fly: 0, flp: 0, lean: -1, y: -.1, sq: -.05 }, 'in'], [2.9, { y: .03, lean: 0, frz: 0, flz: 0, hz: 0, bend: 0, np: -4, hp: 0, sq: .02, tail: 12, taily: 0 }, 'io'],
      [3.3, { y: -.08, np: 17, hp: 10, bend: 6, sq: -.05, open: 0, wf: .1, glow: .9 }, 'io'], [3.56, { y: .06, fwd: .08, pitch: -13, np: -14, hp: -16, open: 1.65, sq: .08, wf: 1, glow: 2.3, bend: -9, tail: 28, fx: .04 }, 'out'],
      [3.8, { hr: 6 }], [4.05, { hr: -6, open: 1.5 }], [4.3, { hr: 6, open: 1.65 }], [4.55, { hr: -5, glow: 1.9 }], [4.85, { hr: 0, open: 1.2, wf: .7, pitch: -8, np: -8 }]]),
    quick: quick([[.26, { y: -.07, np: 15, hp: 9, sq: -.05, bend: 5, wf: .1 }, 'io'], [.46, { y: .05, pitch: -11, np: -13, hp: -14, open: 1.6, sq: .07, wf: .9, glow: 2, tail: 24 }, 'out'], [.75, { hr: 6 }], [1.05, { hr: -6, open: 1.4 }]]), at: .4,
    does: [[.3, 'say', 'snort', .8, .5], [.5, 'smoke'], [1, 'embers', 5], [1.8, 'slam', 'fr3', .8], [2.32, 'slam', 'fl3', 1], [2.9, 'say', 'step', .8, .7], [3.3, 'smoke'], [3.52, 'sparks'], [3.6, 'embers', 16], [4.1, 'sparks']],
  },
  // Tile after tile ticks; the roof lifts itself out of the floor, and has a gate for a head. The hooks beat together before it roars.
  krakel: {
    rest: breathe('krakel', 6, { bend: 63, np: 24, sq: 0, glow: -.4 }, .3), sees: .7, up: 2.7, roar: 3.5, end: 5.3, voice: 'krakel', rate: .95,
    wake: from(REST.krakel, 5.3, [
      [.35, { yaw: 2, lean: 2 }, 'snap'], [.5, { yaw: -2, lean: -2 }, 'snap'], [.65, { yaw: 2, lean: 1 }, 'snap'], [.8, { yaw: 0, lean: 0, glow: .1, bend: 66, up: -.2 }, 'snap'], // it ticks
      [1.35, { bend: 50, np: 10, hp: -44, up: -.16, ear: 14, earo: 8 }, 'io'], [1.55, { hr: 24, hy: 8 }, 'out'], [1.75, { hr: 24, bend: 48 }], // the gate comes up on its own, and tips to one side: you
      [2.7, { up: .02, pitch: -8, bend: -14, np: 6, hp: 8, hr: 0, hy: 0, earo: -34, ear: 0, sq: .04, glow: .5 }, 'io'], [2.86, { earo: 14 }, 'snap'], [3.02, { earo: -30 }, 'out'], [3.14, { earo: 14 }, 'snap'], // the hooks, twice
      [3.36, { up: 0, bend: 12, np: 18, hp: 6, pitch: 4, sq: -.05 }, 'io'], [3.58, { bend: -14, pitch: -7, fwd: .1, np: -6, hp: -14, earo: -50, open: 1.7, sq: .08, glow: 1.8, alp: 70, arp: -70, taily: 12 }, 'out'],
      [3.78, { earo: -32, hr: 7 }], [3.98, { earo: -50, hr: -7 }], [4.18, { earo: -32, hr: 7 }], [4.38, { earo: -50, hr: -5 }], [4.65, { earo: -30, hr: 0, open: 1.2, alp: 30, arp: -30, glow: 1 }]]),
    quick: quick([[.24, { bend: 10, np: 16, hp: 6, earo: 12, sq: -.04 }, 'io'], [.44, { bend: -13, pitch: -6, np: -5, hp: -14, earo: -48, open: 1.6, sq: .07, glow: 1.6, alp: 60, arp: -60 }, 'out'], [.65, { earo: -30, hr: 6 }], [.85, { earo: -48, hr: -6 }], [1.05, { earo: -32, hr: 4 }]]), at: .38,
    does: [[.35, 'say', 'patter', .5, 1.3], [.36, 'tiles', 2], [.8, 'say', 'patter', .7, 1.1], [1.35, 'tiles', 4], [1.36, 'say', 'crack', .5, .8], [2.1, 'burst', 2.6], [2.86, 'say', 'jaw', .8, 1.3], [3.14, 'say', 'jaw', .9, 1.2], [3.15, 'tiles', 5], [3.56, 'light', 10], [4, 'tiles', 6]],
  },
  // So pretty a light that you look. It goes out. Then the lake stands up.
  diepbek: {
    rest: breathe('diepbek', 5, { up: -.485, glow: .35, y: -.11 }, .5), sees: 1, up: 2.6, roar: 3.4, end: 5.5, voice: 'diepbek', rate: .58,
    wake: from(REST.diepbek, 5.5, [
      [.6, { glow: .5 }, 'io'], [.95, { glow: .5 }], [1.05, { glow: -.6 }, 'snap'], [1.4, { up: -.56, y: -.12, glow: -.6, pitch: -6 }, 'io'], // out
      [2.25, { up: .15, y: .04, pitch: -17, hp: -10, open: .2, as: 44, sq: .08, glow: .9 }, 'out'], [2.6, { up: 0, y: -.1, pitch: 4, hp: 4, as: 8, sq: -.07, open: -.4 }, 'in'], [2.95, { y: .02, pitch: -2, sq: .02, as: 4 }, 'back'],
      [3.2, { y: -.07, open: -.9, hp: 8, sq: -.05, as: -10 }, 'io'], [3.5, { y: .07, fwd: .08, pitch: -16, hp: -17, open: 1, sq: .09, wf: .6, as: 46, glow: 1.8, tail: 12 }, 'out'], [3.8, { hr: 5 }], [4.1, { hr: -5, as: 34 }], [4.4, { hr: 5, as: 46 }], [4.7, { hr: 0, open: .8, wf: .3, glow: 1.1 }]]),
    quick: quick([[.26, { y: -.08, open: -.8, hp: 7, sq: -.05, as: -8 }, 'io'], [.5, { y: .06, pitch: -14, hp: -16, open: .98, sq: .08, wf: .5, as: 40, glow: 1.6 }, 'out'], [.8, { hr: 5 }], [1.1, { hr: -5, as: 30 }]]), at: .42,
    does: [[.2, 'say', 'plop', .5, 1.2], [1.05, 'say', 'plop', .8, .6], [1.5, 'splash', 2.4], [1.75, 'say', 'surf', .6, .9], [1.95, 'splash', 4.4], [2.6, 'splash', 5], [2.6, 'shake', 1], [3.45, 'splash', 3], [4, 'light', 8]],
  },
  // The egg opens: it is a bird. Out of its wings comes a head, then the wings themselves, from wall to wall, and the storm in its chest.
  donderwiek: {
    rest: breathe('donderwiek', 5.8, { sq: .02, y: -.26, np: 38, wf: .36 }), sees: .8, up: 2.8, roar: 3.4, end: 5.5, voice: 'donderwiek', rate: 1.1,
    wake: from(REST.donderwiek, 5.5, [
      [.35, { yaw: 3, wf: .3 }], [.5, { yaw: -3 }], [.65, { yaw: 2 }], [.75, { yaw: 0, lid: 1, np: 40, hp: 30 }], [.85, { lid: 0 }, 'snap'], [1.35, { np: 2, hp: 4, wf: .2, glow: .1, y: -.24 }, 'io'], [1.6, { hr: 34 }, 'out'], [1.95, { hr: 34 }], [2.15, { hr: -20 }, 'out'], // a head out of the feathers, on one side, on the other
      [2.35, { wf: .3, y: -.22, pitch: 12, np: 10 }, 'io'], [2.8, { y: .02, pitch: -8, wf: -1.1, w: 34, wt: -8, np: -4, hr: 0, tail: 6, glow: .5, sq: .03 }, 'back'], // open
      [3.2, { y: -.09, pitch: 10, np: 18, hp: 6, wf: -.5, w: -14, wt: 14, sq: -.03 }, 'io'], [3.46, { y: .04, pitch: -20, np: -8, hp: 4, open: 1.7, jaw: 16, wf: -1.25, w: 38, wt: -6, glow: 2.2, sq: .05 }, 'out'], [3.65, { hr: 4, w: 30 }], [3.85, { hr: -4, w: 38 }], [4.05, { hr: 4, w: 30 }], [4.25, { hr: -4, w: 38 }], [4.6, { hr: 0, open: 1.3, w: 24, wf: -1, glow: 1.3 }]]),
    quick: quick([[.26, { y: -.08, np: 15, hp: 6, pitch: 8, wf: .2 }, 'io'], [.48, { y: .03, pitch: -17, np: -7, hp: 5, open: 1.6, jaw: 16, wf: -1.2, w: 32, glow: 1.8 }, 'out'], [.75, { hr: 4, w: 26 }], [1.05, { hr: -4, w: 32 }]]), at: .4,
    does: [[.35, 'say', 'swish', .4, .9], [.4, 'feathers', 3], [1.35, 'feathers', 3], [2.4, 'say', 'wing', 1, .7], [2.7, 'feathers', 12], [2.75, 'gust', 1], [2.8, 'shake', .5], [3.44, 'say', 'thunder', .9, .9], [3.5, 'feathers', 10], [3.5, 'light', 8]],
  },
  // It remembers that it is an emperor: a light goes on where nobody is, the helmet snaps round, plate after plate it stands up. Last the doors of its breast.
  holle: {
    rest: breathe('holle', 7, { glow: -.8, np: 15 }, .2), sees: .6, up: 3, roar: 3.7, end: 5.8, voice: 'holle', rate: .66,
    wake: from(REST.holle, 5.8, [
      [.6, { glow: -.2 }, 'io'], [.9, { np: 16, hp: 12, hr: 0, hy: 0 }], [1, { np: 2, hp: -12, hr: 14, hy: 16, glow: .3 }, 'snap'], [1.35, { hr: 14, hy: 16, pitch: 26, bend: 12, y: -.1, ap: 8 }], [1.7, { pitch: 32, y: -.07, alp: 74, als: 24, hr: 0, hy: 0 }, 'io'], // one hand on the floor
      [2.4, { pitch: 14, bend: 6, y: 0, arp: 58, ars: 30, alp: 40, tail: 0 }, 'io'], [3, { pitch: -9, bend: 0, np: 0, hp: 16, as: 26, ap: 0, wf: .1, y: .05, glow: .5 }, 'io'],
      [3.45, { y: -.03, pitch: 13, hp: 10, ap: 22, ae: 64, as: 8, wf: 0 }, 'io'], [3.72, { y: .07, pitch: -14, np: 2, hp: 8, open: 1.7, jaw: 14, as: 80, ap: 20, ae: 24, wf: 1.05, tail: -9, glow: 2.2 }, 'out'], [3.9, { hr: 4 }], [4.08, { hr: -4 }], [4.26, { hr: 4 }], [4.44, { hr: -4 }], [4.9, { hr: 0, open: 1.3, wf: .8, as: 66, glow: 1.5 }]]),
    quick: quick([[.28, { y: -.03, pitch: 12, hp: 9, ap: 18, ae: 56 }, 'io'], [.5, { y: .05, pitch: -12, np: 3, hp: 10, open: 1.6, jaw: 14, as: 70, ap: 24, ae: 28, wf: .8, glow: 1.9 }, 'out'], [.75, { hr: 4 }], [1, { hr: -4 }]]), at: .42,
    does: [[.6, 'light', 6], [1, 'say', 'clank', .7, .8], [1.7, 'slam', 'pl3', .5], [1.7, 'say', 'clank', .5, .6], [2.4, 'slam', 'pr3', .6], [2.42, 'say', 'clank', .6, .5], [3, 'light', 10], [3, 'shake', .3], [3.68, 'say', 'open', .8, .5], [3.72, 'light', 18]],
  },
};
// ---- lying for you (the last pose of `bow` in echo/beasts/<id>.js), up, a nod, and only then its voice, lower than for a stranger
const LIES = {
  nian: { y: -.225, pitch: 3, bend: 5, np: 15, hp: 8, hr: 4, fz: .2, hz: .05, tail: -16, taily: 24, sq: -.03, glow: -.15 }, krakel: { pitch: 8, bend: 55, np: 8, hp: -65, hr: 6, fwd: .12, ear: -12, glow: -.2, sq: -.03 },
  diepbek: { y: -.21, pitch: 11, hp: 4, hr: 3, open: -1.05, as: -16, glow: -.1, sq: -.03 }, donderwiek: { y: -.31, pitch: 20, np: 30, hp: -2, wf: -.75, w: -26, wt: 10, tail: -6, lid: .42, glow: -.1 },
  holle: { pitch: 62, bend: 14, np: -22, hp: -26, fwd: .02, y: .02, ap: 78, as: 18, ae: 14, tail: 46, taily: 6, glow: -.15 },
};
const still = o => Object.fromEntries(Object.keys(o).map(k => [k, 0]));
export const HONOR = Object.fromEntries(Object.keys(LIES).map(id => [id, { sees: .2, up: 1.6, roar: 2.75, end: 4, voice: id, rate: PEAK[id].rate * .9, does: [[.3, 'say', 'snort', .7, .5], [1.55, 'shake', .3]],
  wake: from(LIES[id], 4, [[.3, { hr: 0 }, 'io'], [1.6, still(LIES[id]), 'io'], [1.75, { hp: 0, bend: 0, np: 0 }], [2.05, { np: 13, hp: 15, bend: 9 }, 'io'], [2.2, { np: 13, hp: 15, bend: 9 }], [2.5, { np: 2, hp: 2, bend: 0 }, 'io'], [2.85, { np: -8, hp: -10, open: id === 'diepbek' ? .6 : 1.1, glow: 1, y: .03 }, 'out'], [3.4, { open: id === 'diepbek' ? .5 : .8, np: -6 }]]) }]));

export const SAYS = {
  any: ['A challenger.', '挑战者来了。'], nian: ['You woke the coals.', '你惊醒了余烬。'], krakel: ['Footsteps, on my roof.', '有人踩在我的屋瓦上。'], diepbek: ['Come closer to the light.', '靠近那盏灯吧。'], donderwiek: ['A challenger.', '挑战者来了。'], holle: ['Who enters my hall?', '何人踏入朕的殿堂？'],
  ashyoke: null /* a bull says nothing: he snorts and roars (the owner, 27-12) */, empress: ['Something warm walks above.', '上面有活物的气息。'], bellhart: ['The bells know you are here.', '铃声知道你来了。'], croaker: ['Who stirs my pond?', '谁搅动了我的池水？'], plough: ['Who woke me?!', '谁把我吵醒了？！'], skerrok: ['The rock opens an eye.', '礁石睁开了眼睛。'], uninvited: ['Is there a place left for an old lady?', '还有位子留给一个老太太吗？'],
};
export const HONOR_SAYS = { nian: ['The coals remember you.', '余烬还记得你。'], krakel: ['The gate knows your step.', '大门认得你的脚步。'], diepbek: ['The light has waited for you.', '那盏灯一直在等你。'], donderwiek: ['You again. Good.', '又是你，很好。'], holle: ['Rise with me, old friend.', '与朕同起，老朋友。'] };

// A body B rests as this giant does, and stays so until somebody else says what it does.
export function rest(B, id) { const A = B.body?.form.acts, E = PEAK[id]; if (!A || !E) return false; A.repose ||= compile(E.rest); B.do('repose'); return true; }
