// ECHO ISLES: Skerrok, the oldest animal of Ebbstone Coast. What is special about it; all numbers: _move.js (channels). Its shape: art/sky/beasts/skerrok.py.
// It is heavy and close to the ground: the belly drags, the head swings from side to side, the tail comes a moment later. The clips of the fight are in
// combat/view_giant_sker.js; here is what it does when it is alone, and what every animal can do.
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; }, back = (t, keys) => [...keys, [t, zero(keys), 'io']];
const LOW = { y: -.17, np: 16, hp: 4, tail: -6, fx: .03, hx: .03 }; // flat on the shore, its chin on the sand
const sleep = { dur: 6.4, loop: [1.2, 6.4], blend: .5, mood: 'closed', slow: .6, keys: [[1.2, { ...LOW, taily: 10, ny: -5 }, 'io'], [3, { y: -.145, np: 14, sq: .03, open: .1, glow: .25 }], [4.4, { y: -.16, np: 16, sq: .01, glow: .1 }], [6.4, { ...LOW, taily: 10, ny: -5, sq: 0, open: 0, glow: 0 }]] };
const wake = { dur: 2.1, hold: true, blend: .2, mood: 'keen', keys: [[.5, { y: -.15, np: 8, hp: -4, glow: .4 }, 'io'], [1.2, { y: .03, pitch: -5, np: -12, hp: -6, hy: 12, tail: 10, taily: -16, open: .4, sq: .03 }, 'out'], [1.6, { hy: -8, taily: 14, open: .2 }], [2.1, { y: .02, pitch: -3, np: -9, hp: -2, hy: 0, taily: 6, sq: 0, glow: .5 }]] };
const roar = { dur: 3, loop: [1, 3], at: .9, blend: .22, mood: 'keen', keys: [[.4, { y: -.08, np: 14, hp: 8, sq: -.03 }, 'io'], [1, { y: .05, pitch: -11, np: -20, hp: -20, open: 1.5, sq: .04, glow: 1.2, tail: 14, taily: 10, ear: 30, earo: 24 }, 'out'], [1.7, { hy: 9, taily: -10, open: 1.3 }], [2.4, { hy: -9, taily: 12 }], [3, { hy: 0, taily: 10, open: 1.5 }]] };
const faint = { dur: 2.8, hold: true, blend: .5, mood: 'closed', slow: .5, keys: [[.8, { np: -4, hp: 4, y: -.03, lean: 4 }], [1.8, { y: -.16, np: 16, hp: 6, lean: 3, tail: -8, open: .3 }, 'io'], [2.8, { ...LOW, lean: 0, open: 0, taily: 14 }, 'io']] };
const do_ = {
  sleep, alert: wake, roar, call: roar, bow: faint, faint, sit: faint,
  hit: { dur: .6, mood: 'worried', keys: [[.08, { fwd: -.02, hy: 10, hp: -6, sq: -.02, glow: .5 }, 'snap'], [.26, { hy: -4, hp: 2 }], [.6, { fwd: 0, hy: 0, hp: 0, sq: 0, glow: 0 }, 'out']] },
  broken: { dur: 1.3, mood: 'worried', keys: [[.16, { np: -14, hp: -14, open: 1.1, lean: 5 }, 'snap'], [.5, { y: -.16, np: 12, hp: 2, lean: 7, hr: 12, open: .5, sq: -.03 }, 'in'], [1.3, { y: -.15, np: 13, lean: 6, hr: 8, open: .6 }]] },
  open: { dur: 2.2, loop: [.8, 2.2], blend: .22, mood: 'worried', keys: [[.4, { y: -.06, pitch: -4, np: -18, hp: -16, open: 1, glow: 1.1, ear: 20 }, 'out'], [.8, { y: -.07 }], [1.5, { y: -.04, np: -20, open: .6, sq: .03 }], [2.2, { y: -.07, np: -18, open: 1, sq: 0 }]] },
  shut: { dur: .7, mood: 'keen', keys: [[.3, { y: -.03, np: 6, hp: 4, open: 0, pitch: 0 }, 'out'], [.7, { y: 0, np: 0, hp: 0, ear: 0, glow: 0, lean: 0 }]] },
  attack: { dur: 1.2, at: .55, mood: 'keen', keys: back(1.2, [[.3, { np: -8, hp: -10, open: 1.2, fwd: -.02 }, 'io'], [.55, { np: 10, hp: 6, open: 0, fwd: .08 }, 'in'], [.75, { fwd: .06 }, 'out']]) },
  special: { dur: 1.7, at: .9, mood: 'keen', keys: back(1.7, [[.6, { y: .06, pitch: -8, np: -10 }, 'io'], [.9, { y: -.14, pitch: 2, np: 8, sq: -.05 }, 'in'], [1.1, { y: -.1 }, 'out']]) },
  happy: { dur: 2, at: .7, mood: 'happy', keys: back(2, [[.5, { hy: 10, taily: -14, open: .4 }], [1, { hy: -10, taily: 14 }], [1.5, { hy: 6, taily: -8 }]]) },
  hop: { dur: .9, at: .5, keys: [[.25, { y: -.05 }], [.45, { up: .03 }, 'out'], [.6, { up: 0, y: -.05 }, 'in'], [.9, { y: 0 }]] },
};
const scan = { dur: 5.6, keys: [[1.4, { ny: 12, hy: 16, np: -4, taily: -10 }], [2.4, { hy: 18 }], [4, { ny: -12, hy: -16, taily: 10 }], [5.6, { ny: 0, hy: 0, np: 0, taily: 0 }]] };
export default {
  glow: .35, flicker: .14, breath: .2, puff: 1.7, loose: { x_sac: { stiff: 7, drag: .1, g: .02, max: 12 }, x_beard: { stiff: 1.6, drag: .3, g: .12, max: 34 }, x_weed_l: { stiff: 1.8, drag: .3, g: .12, max: 30 }, x_weed_r: { stiff: 1.8, drag: .3, g: .12, max: 30 }, tail1: { stiff: 3, drag: .14, g: 0, max: 16 } },
  grown: { gait: { type: 'quad', stride: .82, bob: .7, bound: false, lift: .8, wag: 1.5 }, face: { gaze: .06, line: .04, dark: '#1B1210' }, do: do_, idles: { sniff: null, shake: null, scratch: null, scan } },
};
