// ECHO ISLES: Donderwiek, the giant on top of the mountain: a black bird with a storm in its chest. All numbers: _move.js (channels);
// what a giant can be asked to do: rules/giants.js. Its shape: art/sky/beasts/donderwiek.py (wings wide open, 24 m).
// `wf` = its wings hang round it like a mantle (1, as it stands) .. wide open (0). Everything goes slowly: that is what makes it big.
const wing = (stiff, max) => ({ stiff, drag: 0.2, g: 0.01, wind: 0.05, max });
const flap = (t, w, up, more) => [t, { w, up, ...more }, 'io'];
const FLY = { wf: -1, wt: 30, pitch: 46, np: -16, hp: -26, hfy: 0.3, hz: -0.42, hfp: 40, tail: 16 };
const do_ = {
  // ---- the usual blows
  attack: { dur: 1.5, at: 0.62, mood: 'keen', keys: [[0.36, { y: -0.08, pitch: -12, wf: -0.9, w: 26, np: -10, hp: 10, open: 0.4 }, 'out'], [0.62, { fwd: 0.62, up: 0.12, y: 0, pitch: -20, w: -4, hz: 0.24, hfy: 0.16, hfp: -56, open: 1, np: 6 }, 'in'], [0.84, { fwd: 0.6, up: 0.02, w: 14, hz: 0.1, hfy: 0, hfp: 0 }, 'out'], [1.5, { fwd: 0, up: 0, pitch: 0, wf: 0, w: 0, hz: 0, np: 0, hp: 0, open: 0 }, 'io']] },
  special: { dur: 2.2, at: 1.1, mood: 'keen', keys: [[0.5, { wf: -1, w: 30, pitch: -10, y: -0.04, glow: 0.7 }, 'io'], [0.76, { w: -16, wt: 16, pitch: 10 }, 'in'], [1.0, { w: 32, wt: -6, pitch: -8, open: 0.8 }, 'out'], [1.2, { w: -20, wt: 20, pitch: 14, glow: 1.2 }, 'in'], [1.6, { w: 8, wt: 0, pitch: 0 }, 'out'], [2.2, { wf: 0, w: 0, y: 0, glow: 0, open: 0 }]] },
  // ---- the three signs: they hold until the blow
  sign_aim: { dur: 1.1, hold: true, blend: 0.25, mood: 'keen', slow: 0.6, keys: [[1.1, { y: -0.13, pitch: 24, np: 12, hp: -30, hr: 16, wf: -0.35, w: 16, wt: -14, tail: 26, open: 0.25, glow: 0.4 }, 'io']] },
  sign_wide: { dur: 1.3, hold: true, blend: 0.25, mood: 'keen', slow: 0.5, keys: [[0.4, { y: -0.05, np: 8, wf: 0.1 }, 'io'], [1.3, { y: 0.02, pitch: -14, np: 2, hp: 16, open: 1.1, jaw: 12, wf: -1, w: 6, glow: 1.2 }, 'io']] },
  sign_heavy: { dur: 1.7, hold: true, blend: 0.3, mood: 'keen', slow: 0.5, keys: [[0.5, { y: -0.1, w: -8 }, 'io'], [1.7, { y: 0.03, up: 0.05, pitch: -20, np: -4, hp: 34, wf: -1.15, w: 34, wt: -8, hly: 0.18, hlz: 0.14, hlp: -34, open: 0.5, tail: -14, glow: 0.9 }, 'io']] },
  // ---- the great blows: each lands at .55
  great_aim: { dur: 1.7, at: 0.55, mood: 'keen', keys: [[0.3, { up: 0.42, fwd: 0.05, pitch: -24, wf: -1, w: 40, hfy: 0.05 }, 'out'], [0.55, { up: 0.02, fwd: 0.95, pitch: 24, w: 10, wt: 24, hz: 0.3, hfy: 0.14, hfp: -60, np: 8, hp: -14, open: 1.2, jaw: 10, glow: 1.2 }, 'in'], [0.8, { up: 0, fwd: 0.9, y: -0.1, w: -6, hz: 0.06, hfy: 0, hfp: 0 }, 'out'], [1.7, { fwd: 0, y: 0, pitch: 0, wf: 0, w: 0, wt: 0, hz: 0, np: 0, hp: 0, open: 0, jaw: 0, glow: 0 }, 'io']] },
  great_wide: { dur: 1.7, at: 0.55, mood: 'keen', keys: [[0.28, { wf: -1.25, w: 26, pitch: -20, np: 0, hp: 12, open: 1.2, jaw: 12, glow: 1.4 }, 'out'], [0.55, { wf: 0.55, w: 4, pitch: 14, np: 10, y: -0.06, open: 1.5, jaw: 18, glow: 2.2 }, 'in'], [0.95, { wf: 0.4, pitch: 10, glow: 1.4 }], [1.7, { wf: 0, w: 0, pitch: 0, np: 0, y: 0, open: 0, jaw: 0, glow: 0 }, 'io']] },
  great_heavy: { dur: 1.9, at: 0.55, mood: 'keen', keys: [[0.28, { up: 0.34, wf: -1.2, w: 46, pitch: -22, hly: 0.14, glow: 1.2 }, 'out'], [0.55, { up: 0, y: -0.17, w: -22, pitch: 20, np: -8, hp: -8, hly: 0, open: 1.4, jaw: 14, glow: 2 }, 'in'], [0.75, { y: -0.1, w: -14, sq: -0.02 }, 'back'], [1.2, { y: -0.13 }], [1.9, { y: 0, sq: 0, wf: 0, w: 0, pitch: 0, np: 0, hp: 0, open: 0, jaw: 0, glow: 0 }, 'io']] },
  broken: { dur: 1.5, mood: 'worried', keys: [[0.18, { fwd: -0.14, pitch: -18, wf: -0.8, w: 26, hr: 22, np: -10, open: 0.9 }, 'out'], [0.55, { fwd: -0.24, y: -0.16, pitch: 10, lean: 12, w: -14, hr: -16, np: 14 }, 'in'], [0.95, { lean: -7, y: -0.08, hr: 10, w: 4 }], [1.5, { fwd: 0, y: 0, pitch: 0, lean: 0, w: 0, wf: 0, np: 0, hr: 0, open: 0 }]] },
  // ---- the weak place: the storm in its chest, between the wings
  open: { dur: 0.9, hold: true, blend: 0.2, mood: 'worried', slow: 1.6, keys: [[0.9, { wf: -1.1, w: -12, wt: -10, pitch: -18, np: 4, hp: 16, hr: 10, y: -0.04, open: 0.7, glow: 0.8 }, 'back']] },
  shut: { dur: 0.45, keys: [[0.0, {}], [0.2, { wf: 0.25, pitch: 6 }, 'out'], [0.45, { wf: 0, pitch: 0 }]] },
  roar: { dur: 2.0, at: 0.7, mood: 'keen', keys: [[0.4, { y: -0.09, np: 16, hp: 6, pitch: 8, wf: 0.25 }, 'io'], [0.75, { y: 0.03, pitch: -14, np: 0, hp: 14, open: 1.5, jaw: 16, wf: -1.15, w: 24, glow: 1.6 }, 'out'], [0.9, { hr: 3 }], [1.0, { hr: -3 }], [1.1, { hr: 3 }], [1.2, { hr: -3 }], [1.3, { hr: 2 }], [1.45, { hr: 0, open: 1.4, wf: -1.1, w: 20, glow: 1.4, np: 0, hp: 14, pitch: -12, y: 0.03 }], [2.0, { y: 0, pitch: 0, np: 0, hp: 0, open: 0, jaw: 0, wf: 0, w: 0, glow: 0 }, 'io']] },
  hit: { dur: 0.7, mood: 'worried', keys: [[0.1, { fwd: -0.05, pitch: -9, hp: 12, hr: 12, wf: -0.3, glow: 0.7 }, 'snap'], [0.32, { fwd: -0.06, hr: -7 }], [0.7, { fwd: 0, pitch: 0, hp: 0, hr: 0, wf: 0, glow: 0 }, 'out']] },
  // ---- it lies down, wings on the ground, head low before you
  bow: { dur: 2.6, hold: true, blend: 0.5, mood: 'calm', slow: 0.6, keys: [[0.7, { wf: -0.6, w: 6, pitch: -4, np: -6 }, 'io'], [2.6, { y: -0.31, pitch: 20, np: 30, hp: -2, wf: -0.75, w: -26, wt: 10, tail: -6, lid: 0.42, glow: -0.1 }, 'io']] },
  faint: { dur: 2.6, hold: true, blend: 0.5, mood: 'closed', slow: 0.5, keys: [[2.6, { y: -0.31, pitch: 20, np: 36, hp: 6, wf: -0.75, w: -26, wt: 10, lid: 0.8 }, 'io']] },
  sleep: { dur: 2.4, hold: true, blend: 0.5, mood: 'closed', slow: 0.5, keys: [[2.4, { y: -0.28, pitch: 12, np: 26, hp: 16, wf: 0.35, tail: -8 }]] },
  happy: { dur: 2.4, at: 0.8, mood: 'happy', keys: [[0.6, { hr: 16, np: 10, wf: -0.25, w: 6 }], [1.2, { hr: -14, np: 6, open: 0.3 }], [1.7, { hr: 8, wf: -0.1 }], [2.4, { hr: 0, np: 0, wf: 0, w: 0, open: 0 }]] },
  call: { dur: 1.8, at: 0.6, mood: 'keen', keys: [[0.4, { np: 12, y: -0.04 }], [0.7, { np: -18, hp: -10, open: 1.2, glow: 0.8, wf: -0.4 }, 'out'], [1.2, { np: -14, open: 0.9 }], [1.8, { np: 0, hp: 0, y: 0, open: 0, glow: 0, wf: 0 }]] },
  // ---- how it comes: beating high above you, falling out of the clouds, landing
  fly: { dur: 0.6, loop: [0.6, 2.2], blend: 0.3, mood: 'keen', keys: [[0.6, { ...FLY, w: 26, up: 0 }], flap(1.05, -26, 0.07), flap(1.5, -12, 0.06), flap(2.2, 26, 0)] },
  dive: { dur: 0.5, hold: true, blend: 0.2, mood: 'keen', keys: [[0.5, { ...FLY, wf: -0.5, wt: 40, w: -8, pitch: 66, np: -20, hp: -34 }]] },
  land: { dur: 1.7, at: 0.5, mood: 'keen', keys: [[0, { ...FLY, w: 20, pitch: 10, hz: 0.2, hfy: 0.05, hfp: -30 }], [0.5, { w: 36, wt: 0, wf: -1.1, pitch: -14, y: -0.02, np: 0, hp: 10, tail: 0, hfy: 0, hz: 0, hfp: 0 }, 'out'], [0.72, { y: -0.2, pitch: 12, w: 4 }, 'out'], [1.7, { y: 0, pitch: 0, w: 0, wf: 0, hp: 0 }]] },
};
// it does nothing but look, with its head slowly on one side; now and then its feathers stand up
const tilt = { dur: 4.6, mood: 'keen', keys: [[1.2, { hr: 38, hp: 4 }, 'io'], [2.6, { hr: 38 }], [3.0, { hr: -30 }, 'out'], [3.9, { hr: -30 }], [4.6, { hr: 0, hp: 0 }]] };
const ruffle = { dur: 2.4, keys: [[0.5, { wf: -0.3, w: 8, sq: 0.02, glow: 0.5 }, 'io'], [0.65, { yaw: 3 }], [0.8, { yaw: -3 }], [0.95, { yaw: 3 }], [1.1, { yaw: -2 }], [1.3, { yaw: 0 }], [2.4, { wf: 0, w: 0, sq: 0, glow: 0 }]] };
export default {
  acts: 'bird', glow: 0.12, breath: 0.17, puff: 2.6, flicker: 0.12, do: do_, idles: { roll: null, dip: null, sniff: null, scratch: null, tilt, ruffle },
  fold: [[0, -8, -6], [0, -62, -8], [0, -58, -48], [0, -14, -26]],
  grown: {
    gait: { type: 'two', bob: 0.8, stride: 1.0, lift: 1.5, lean: 0.4, wag: 0.3 }, stance: { wf: 1, lid: 0.12, pitch: 4, np: 4 }, line: 1.5, face: { gaze: 0.1, line: 0.1 },
    loose: { wl2: wing(5, 7), wr2: wing(5, 7), wl3: wing(4, 9), wr3: wing(4, 9), x_crest: { stiff: 4, drag: 0.2, wind: 0.2, max: 12 }, tail1: { stiff: 5, drag: 0.22, wind: 0.05, max: 8 } },
  },
};
