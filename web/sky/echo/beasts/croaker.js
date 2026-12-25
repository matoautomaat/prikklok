// ECHO ISLES: Pearl Croaker, the old frog of the Pearl Marsh. What is special about it; all numbers: _move.js (channels). Its shape: art/sky/beasts/croaker.py.
// Its throat is no part of the body (croaker_throat.js). Heavy and lazy: it sits, it blinks, and then it is suddenly in the air.
// The clips of the fight are in combat/view_giant_toad.js; here is what it does when it is alone, and what every animal can do.
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; }, back = (t, keys) => [...keys, [t, zero(keys), 'io']];
const down = { y: -.07, sq: -.03, np: 3 }; // it sits deep in the water
const sit = { dur: 6.2, loop: [.8, 6.2], blend: .5, mood: 'calm', slow: .8, keys: [[.8, down, 'io'], [2.2, { y: -.055, sq: -.01, np: 0 }], [3.6, { y: -.075, sq: -.035, hr: 3 }], [4.9, { y: -.055, sq: -.01, hr: -2 }], [6.2, { ...down, hr: 0 }]] };
const bow = { dur: 2.6, hold: true, blend: .5, mood: 'closed', slow: .5, keys: [[.6, { np: -8, y: .01 }, 'out'], [1.6, { y: -.13, pitch: 5, np: 10, hp: 8, sq: -.06 }, 'io'], [2.6, { y: -.15, pitch: 4, np: 13, hp: 12, sq: -.07 }, 'io']] };
const alert = { dur: 1.3, hold: true, blend: .16, mood: 'keen', keys: [[.3, { y: .03, pitch: -7, np: -10, sq: .04 }, 'back'], [.7, { y: .02, pitch: -6, np: -8, hr: 5 }], [1.3, { hr: 0, sq: .02 }]] };
const roar = { dur: 1.8, at: .6, mood: 'keen', keys: back(1.8, [[.35, { y: -.07, np: 8, sq: -.07 }, 'io'], [.62, { y: .04, pitch: -10, np: -14, hp: -12, open: 1.1, sq: .08, glow: .8 }, 'out'], [.95, { hr: 6, open: .8 }], [1.25, { hr: -6, open: 1 }], [1.45, { hr: 0, open: .3 }]]) };
const do_ = {
  sit, alert, roar, bow, faint: bow, sleep: bow,
  hit: { dur: .55, mood: 'worried', keys: [[.08, { fwd: -.03, sq: -.07, hr: 8, glow: .5 }, 'snap'], [.25, { sq: .03, hr: -4 }], [.55, { fwd: 0, hr: 0, sq: 0, glow: 0 }, 'out']] },
  broken: { dur: 1.2, mood: 'worried', keys: [[.14, { fwd: -.05, np: -12, hr: 14, lean: 6 }, 'snap'], [.45, { y: -.12, lean: 8, np: 14, hr: -8, sq: -.06 }, 'in'], [1.2, { y: -.1, lean: 5, np: 11, hr: 4 }]] },
  open: { dur: 2, loop: [.7, 2], blend: .2, mood: 'worried', keys: [[.3, { y: -.05, pitch: -5, np: -9, hp: -7, open: .7, sq: -.03, glow: .6 }, 'in'], [.7, { y: -.06 }], [1.35, { y: -.03, np: -12, open: 1, sq: .01, hr: 4 }], [2, { y: -.06, np: -9, open: .7, sq: -.03, hr: 0 }]] },
  shut: { dur: .6, mood: 'keen', keys: [[.25, { y: .03, np: 4, sq: .05 }, 'out'], [.6, { y: 0, pitch: 0, np: 0, hp: 0, hr: 0, open: 0, sq: 0, glow: 0, lean: 0 }]] },
  attack: { dur: 1.1, at: .5, mood: 'keen', keys: back(1.1, [[.3, { fwd: -.06, np: -10, sq: -.05 }, 'io'], [.5, { fwd: .1, np: 6, open: 1.2, sq: .03 }, 'in'], [.7, { open: .4 }, 'out']]) },
  special: { dur: 1.3, at: .7, mood: 'keen', keys: back(1.3, [[.35, { y: -.1, sq: -.1 }, 'io'], [.55, { up: .3, sq: .1 }, 'out'], [.7, { up: 0, y: -.1, sq: -.12 }, 'in']]) },
  call: roar, happy: { dur: 1.6, at: .6, mood: 'happy', keys: back(1.6, [[.4, { np: -8, hr: 7, sq: .04 }], [.9, { hr: -7, sq: -.02 }], [1.3, { hr: 4 }]]) },
  hop: { dur: .9, at: .5, keys: [[.25, { y: -.08, sq: -.07 }], [.45, { up: .2, sq: .07 }, 'out'], [.6, { up: 0, y: -.07, sq: -.08 }, 'in'], [.9, { y: 0, sq: 0 }]] },
};
const blink = { dur: 1.6, keys: back(1.6, [[.3, { lid: 1, sq: -.02 }], [.7, { lid: 1 }], [.95, { lid: 0, np: -3 }]]) };
export default {
  glow: .3, flicker: .12, breath: .2, puff: 1.2,
  grown: { gait: { type: 'quad', stride: .85, bob: 1.1, bound: false, lift: 1 }, stance: { lid: .16 }, face: { gaze: .1, line: .05, dark: '#18343A' }, do: do_, idles: { sniff: null, shake: null, scratch: null, blink } },
};
