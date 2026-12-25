// ECHO ISLES: Bellhart, the stag of Bellwater Reach. What is special about it; all numbers: _move.js (channels). Its shape: art/sky/beasts/bellhart.py.
// Its two bells are no part of the body (bellhart_bells.js), so that one can fall. It is slow and proud: the head says everything before the feet do.
// The clips of the fight are in combat/view_giant_hart.js; here is what it does when it is alone, and what every animal can do.
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; }, back = (t, keys) => [...keys, [t, zero(keys), 'io']];
const down = { np: 74, hp: 12, y: -.13, pitch: 15, fz: .1, fx: .05 }; // its mouth at the water
const sip = (l, r) => ({ dur: 7.4, loop: [1.4, 7.4], blend: .5, mood: 'calm', slow: .8, keys: [[1.4, { ...down, open: .1, earl: l, earr: r }, 'io'], [2.6, { np: 72, open: .22 }], [3.4, { np: 75, open: .06, tail: 12 }], [4.2, { hr: 3, taily: 14, tail: 6 }], [5.2, { hr: -2, taily: -10, np: 73 }], [6.2, { open: .2, taily: 0 }], [7.4, { ...down, hr: 0, open: .1, tail: 0, earl: l, earr: r }]] });
const bow = { dur: 2.8, hold: true, blend: .5, mood: 'closed', slow: .5, keys: [[.7, { np: 14, hp: 10, y: -.03 }], [1.7, { y: -.2, pitch: 12, np: 40, hp: 20, fz: .08, fy: .02 }, 'io'], [2.8, { y: -.27, pitch: 9, np: 50, hp: 26, hz: .05, fz: .12, tail: -14, sq: -.03 }, 'io']] };
const alert = { dur: 1.5, hold: true, blend: .18, mood: 'keen', keys: [[.35, { np: -16, hp: -8, y: .02, ear: 20, earo: -8 }, 'out'], [.7, { np: -19, fry: .1, frz: .03, frp: 34, tail: 26 }], [.95, { fry: 0, frp: 0 }, 'in'], [1.5, { np: -17, hp: -6, ear: 22, tail: 18 }]] };
const roar = { dur: 1.9, at: .6, mood: 'keen', keys: back(1.9, [[.35, { y: -.05, np: 16, hp: 10, sq: -.03 }, 'io'], [.62, { y: .05, pitch: -13, np: -26, hp: -22, open: 1.3, sq: .05, glow: .8, tail: 28, ear: -20 }, 'out'], [.9, { hr: 9, np: -24 }], [1.15, { hr: -9 }], [1.4, { hr: 6, open: .8 }]]) };
const do_ = {
  drink: sip(0, 0), drinkl: sip(34, -10), drinkr: sip(-10, 34), alert, roar, bow, faint: bow, sit: bow, sleep: bow,
  hit: { dur: .6, mood: 'worried', keys: [[.08, { fwd: -.04, hr: 13, np: -8, hp: 6, sq: -.03, glow: .5 }, 'snap'], [.26, { hr: -5, np: 3 }], [.6, { fwd: 0, hr: 0, np: 0, hp: 0, sq: 0, glow: 0 }, 'out']] },
  broken: { dur: 1.3, mood: 'worried', keys: [[.14, { fwd: -.06, np: -14, hr: 18, lean: 6 }, 'snap'], [.45, { y: -.16, pitch: 15, lean: 9, np: 22, hr: -10, flz: -.12, flp: -50, sq: -.03 }, 'in'], [1.3, { y: -.13, pitch: 13, lean: 7, np: 20, hr: 4, flz: -.12, flp: -50 }]] },
  open: { dur: 2.2, loop: [.8, 2.2], blend: .2, mood: 'worried', keys: [[.35, { y: -.17, pitch: 16, lean: 9, np: 26, hp: 6, hr: 10, flz: -.13, flp: -56, open: .5, ear: -26, glow: .6 }, 'in'], [.8, { y: -.15 }], [1.5, { y: -.13, np: 22, open: .7, sq: .02 }], [2.2, { y: -.15, np: 26, open: .5, sq: 0 }]] },
  shut: { dur: .7, mood: 'keen', keys: [[.3, { y: .03, pitch: -5, np: -16, hp: -6, lean: 0, flz: 0, flp: 0 }, 'out'], [.7, { y: 0, pitch: 0, np: 0, hp: 0, hr: 0, open: 0, ear: 0, glow: 0, lean: 0 }]] },
  attack: { dur: 1.2, at: .55, mood: 'keen', keys: back(1.2, [[.3, { np: 30, hp: 18, ny: 24, hr: 24, y: -.04 }, 'io'], [.55, { ny: -30, np: 34, fwd: .08, hr: 0 }, 'in'], [.75, { ny: -34 }, 'out']]) },
  special: { dur: 1.5, at: .8, mood: 'keen', keys: back(1.5, [[.5, { pitch: -14, fry: .34, frz: .12, frp: 50, np: -10 }, 'io'], [.8, { pitch: 6, fry: 0, frz: .1, frp: 0, np: 14, y: -.05 }, 'in']]) },
  call: roar, happy: { dur: 2, at: .7, mood: 'happy', keys: back(2, [[.5, { np: 12, hr: 8 }], [1, { hr: -8, tail: 26, taily: 16 }], [1.5, { hr: 5, taily: -16 }]]) },
  hop: { dur: .9, at: .5, keys: [[.25, { y: -.06 }], [.45, { up: .08, fy: .03 }, 'out'], [.6, { up: 0, y: -.05, fy: 0 }, 'in'], [.9, { y: 0 }]] },
};
const scan = { dur: 5.2, keys: [[1.2, { hy: 24, ny: 12, np: -6, earl: 24 }], [2.1, { hy: 26 }], [3.5, { hy: -24, ny: -12, earl: 0, earr: 24 }], [4.3, { hy: -26 }], [5.2, { hy: 0, ny: 0, np: 0, earr: 0 }]] };
const paw = { dur: 2.4, keys: back(2.4, [[.5, { np: 14, fry: .12, frz: .06, frp: 30 }], [.8, { fry: 0, frz: -.1 }, 'in'], [1.3, { fry: .1, frz: .05 }], [1.6, { fry: 0, frz: -.1 }, 'in']]) };
export default {
  glow: .35, flicker: .1, breath: .16, puff: 1.6, loose: { x_neck: false, tail1: { stiff: 2.6, drag: .16, g: .03, max: 24 } },
  grown: { gait: { type: 'quad', stride: 1.05, bob: 1.3, bound: false, lift: 1.5, wag: .4 }, face: { gaze: .08, line: .045, dark: '#241812' }, do: do_, idles: { sniff: null, shake: null, scratch: null, scan, paw } },
};
