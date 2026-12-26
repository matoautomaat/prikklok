// ECHO ISLES: Maple Plough, the boar of the maple grove. What is special about it; all numbers: _move.js (channels). Its shape: art/sky/beasts/plough.py.
// Heavy in front, light behind, and always busy: alone it turns the ground over with its snout. Its bristles are no part of the body (plough_bristles.js).
// The clips of the fight are in combat/view_giant_boar.js; here is what it does when it is alone, and what every animal can do.
const zero = keys => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return o; }, back = (t, keys) => [...keys, [t, zero(keys), 'io']];
const nose = { np: 22, hp: 10, pitch: 4, y: -.02 }; // its snout in the ground
const root = { dur: 5.4, loop: [.9, 5.4], blend: .5, mood: 'calm', slow: .9, keys: [[.9, nose, 'io'], [1.5, { fwd: .03, hr: 5, np: 24 }], [2.1, { fwd: -.01, hr: -5, np: 20, hp: 4 }, 'out'], [2.8, { fwd: .03, hr: 4, np: 24, hp: 11 }, 'io'], [3.6, { hr: -4, np: 15, hp: -2 }, 'out'], [4.3, { np: 14, hr: 0 }], [5.4, { ...nose, fwd: 0, hr: 0 }, 'io']] };
const bow = { dur: 2.6, hold: true, blend: .5, mood: 'closed', slow: .5, keys: [[.6, { np: -10, y: .01 }, 'out'], [1.6, { y: -.1, pitch: 6, np: 12, hp: 8, sq: -.04 }, 'io'], [2.6, { y: -.13, pitch: 5, np: 16, hp: 12, sq: -.05 }, 'io']] };
const alert = { dur: 1.3, hold: true, blend: .16, mood: 'keen', keys: [[.3, { y: .02, pitch: -4, np: -14, hp: -4, sq: .03 }, 'back'], [.7, { np: -11, hr: 6 }], [1.3, { hr: 0, np: -9, sq: .01 }]] };
const roar = { dur: 1.8, at: .6, mood: 'keen', keys: back(1.8, [[.35, { np: 12, y: -.05, sq: -.04 }, 'io'], [.62, { np: -20, hp: -12, open: 1.2, y: .02, sq: .05, glow: .6 }, 'out'], [.95, { hr: 8, open: .9 }], [1.25, { hr: -8, open: 1.1 }], [1.45, { hr: 0, open: .3 }]]) };
const do_ = {
  root, alert, roar, bow, faint: bow, sleep: bow,
  hit: { dur: .5, mood: 'worried', keys: [[.08, { fwd: -.03, sq: -.05, hr: 8, glow: .4 }, 'snap'], [.25, { sq: .02, hr: -4 }], [.5, { fwd: 0, hr: 0, sq: 0, glow: 0 }, 'out']] },
  broken: { dur: 1.2, mood: 'worried', keys: [[.14, { fwd: -.05, np: -12, hr: 14, lean: 6 }, 'snap'], [.45, { y: -.1, lean: 9, np: 14, hr: -8, sq: -.05 }, 'in'], [1.2, { y: -.09, lean: 6, np: 11, hr: 4 }]] },
  open: { dur: 1.6, loop: [.5, 1.6], blend: .2, mood: 'worried', keys: [[.25, { y: -.04, np: 10, hr: 10, lean: 6, open: .5, glow: .5 }, 'in'], [.5, { hr: 12 }], [.8, { hr: -9, fwd: -.03 }], [1.1, { hr: 10, fwd: .01 }], [1.6, { hr: 12, fwd: 0 }]] },
  shut: { dur: .6, mood: 'keen', keys: [[.25, { y: .03, np: -6, sq: .04 }, 'out'], [.6, { y: 0, pitch: 0, np: 0, hp: 0, hr: 0, open: 0, sq: 0, glow: 0, lean: 0, fwd: 0 }]] },
  attack: { dur: 1.1, at: .5, mood: 'keen', keys: back(1.1, [[.3, { np: 16, hp: 8, y: -.04 }, 'io'], [.5, { np: -20, hp: -10, y: .02, fwd: .05 }, 'in'], [.7, { np: -14 }, 'out']]) },
  special: { dur: 1.3, at: .7, mood: 'keen', keys: back(1.3, [[.4, { pitch: -14, y: .06, np: -6 }, 'io'], [.6, { pitch: -16 }], [.7, { pitch: 4, y: -.08, np: 8, sq: -.05 }, 'in']]) },
  call: roar, happy: { dur: 1.6, at: .6, mood: 'happy', keys: back(1.6, [[.4, { np: -8, hr: 7, sq: .04 }], [.9, { hr: -7, sq: -.02 }], [1.3, { hr: 4 }]]) },
  hop: { dur: .9, at: .5, keys: [[.25, { y: -.05, sq: -.04 }], [.45, { up: .12, sq: .04 }, 'out'], [.6, { up: 0, y: -.05, sq: -.05 }, 'in'], [.9, { y: 0, sq: 0 }]] },
};
const snort = { dur: 1.4, keys: back(1.4, [[.3, { np: -8, hr: 6 }], [.55, { np: 6, hr: -6, open: .3 }], [.9, { hr: 3 }]]) };
export default {
  glow: .25, flicker: .1, breath: .14, puff: 1.1,
  grown: { gait: { type: 'quad', stride: .95, bob: .9, bound: false, lift: 1 }, stance: { np: 3 }, face: { gaze: .1, line: .05, dark: '#2A171A' }, do: do_, idles: { sniff: null, shake: null, scratch: null, snort } },
};
