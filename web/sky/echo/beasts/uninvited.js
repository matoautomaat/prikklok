// ECHO ISLES: The Uninvited, of Elowen's hundred-year night: an old lady nobody gave a chair, grown into a giant of her own mending thread. What is special
// about her; all numbers: _move.js (channels), _acts.js. Her shape: art/sky/forge/uninvited.py. pl/pr = her arms (pl3, pr3 the needles, stiff), hl/hr = real legs
// under the skirt (the roots of the thorn hang on hl3, hr3: no feet to be seen), x_hair = the long end of her veil, x_ = shawl, hems and threads. Her fight has clips of its own (combat/view_giant_uninvited.js). She has no mouth that opens: nothing here opens it.
const thread = (stiff, max) => ({ stiff, drag: .1, g: .12, wind: .5, max });
const loose = { x_hair1: thread(1.8, 22), x_hair2: thread(1.2, 34), x_shawl_l: thread(1.8, 22), x_shawl_r: thread(1.8, 22), x_hem_f: thread(3, 9), x_hem_b: thread(2.4, 12), x_thread_l: thread(1.1, 46), x_thread_r: thread(1.1, 46) };
// down on both knees, the needles laid on the floor, her head low: she holds there and breathes
const DOWN = { y: -.285, hz: -.24, hfp: 0, pitch: 6, bend: 20, np: 18, hp: 10, ap: 34, as: 8, ae: 26 };
const kneel = { dur: 3.6, hold: true, blend: .4, mood: 'closed', slow: .5, keys: [[.6, { bend: -6, np: -8, as: 10 }, 'out'], [1.5, { y: -.12, hz: -.10, pitch: 4, bend: 10, np: 10, ap: 12, ae: 10 }, 'io'], [2.5, { ...DOWN, bend: 25, hp: 16 }, 'in'], [3.6, DOWN, 'io']] };
// from her knees up, and down on to the chair behind her (its seat .345 of her height above the floor); the needles in her lap
const SAT = { y: -.150, z: -.175, hz: .02, hfp: 0, pitch: -3, bend: 6, np: 10, hp: 6, ap: 14, as: -4, ae: 62, twist: 0 };
const chair = { dur: 4.4, hold: true, blend: .3, mood: 'calm', slow: .6, keys: [[0, DOWN], [1.3, { y: -.10, hz: -.10, hfp: 0, bend: 16, np: 10, ap: 10, ae: 20 }, 'io'], [2.1, { y: -.02, z: 0, hz: 0, hfp: 0, pitch: 2, bend: 2, np: -4, hp: -4, hy: -26, twist: -10, ap: 0, ae: 8 }, 'io'], [3.3, { ...SAT, y: -.16, hy: 0, bend: 14 }, 'in'], [4.4, SAT, 'io']] };
const do_ = {
  kneel, bow: kneel, faint: kneel, sleep: kneel, chair,
  // alone: she mends something that is not there, looks up, looks away
  sit: { dur: 7, loop: [0, 7], blend: .5, mood: 'calm', keys: [[0, { np: 8, hp: 8, ap: 20, ae: 58, as: -6 }], [.7, { arp: 32, are: 46, ars: 4 }, 'io'], [1.3, { arp: 20, are: 62, ars: -6 }], [2.0, { arp: 34, are: 44, ars: 5 }], [2.6, { arp: 20, are: 60, ars: -6, np: 8, hp: 8 }], [3.5, { np: -8, hp: -8, hy: 6, ap: 14, ae: 40 }, 'io'], [4.7, { np: -7, hp: -6, hy: 8 }], [5.8, { np: 6, hp: 6, hy: -24, hr: -5 }, 'io'], [7, { np: 8, hp: 8, hy: 0, hr: 0, ap: 20, ae: 58, as: -6 }, 'io']] },
  alert: { dur: 1.6, hold: true, blend: .2, mood: 'keen', keys: [[.4, { np: -12, hp: -8, bend: -8 }, 'out'], [.9, { as: 14, ae: 26, ap: 8, np: -2 }, 'io'], [1.6, { as: 11, ae: 22, bend: -5, hp: -2 }]] },
  roar: { dur: 2.3, at: .8, mood: 'keen', keys: [[.4, { bend: 14, np: 12, as: -4, y: -.02 }, 'io'], [.8, { bend: -16, np: -14, hp: -8, ap: 116, ae: 26, as: 26, y: .02, glow: 1.4 }, 'out'], [1.2, { hr: 5, as: 30 }], [1.6, { hr: -5, as: 26 }], [2.3, { bend: 0, np: 0, hp: 0, hr: 0, ap: 0, ae: 0, as: 0, y: 0, glow: 0 }, 'io']] },
  hit: { dur: .6, mood: 'worried', keys: [[.08, { bend: -10, hr: 10, hy: 8, twist: -6, glow: .7 }, 'snap'], [.25, { hr: -4, bend: 4 }], [.6, { bend: 0, hr: 0, hy: 0, twist: 0, glow: 0 }, 'out']] },
  attack: { dur: 1.3, at: .6, mood: 'keen', keys: [[.4, { twist: -24, arp: -26, are: 78, ars: 12, bend: -6 }, 'io'], [.6, { twist: 24, arp: 74, are: 4, ars: 2, bend: 18 }, 'snap'], [1.3, { twist: 0, arp: 0, are: 0, ars: 0, bend: 0 }]] },
  special: { dur: 1.8, at: .95, mood: 'keen', keys: [[.65, { bend: -18, np: -12, ap: 150, ae: 16, as: 8, glow: .9 }, 'io'], [.95, { bend: 30, np: 10, ap: 44, ae: 2, y: -.06, glow: 1.3 }, 'in'], [1.8, { bend: 0, np: 0, ap: 0, ae: 0, as: 0, y: 0, glow: 0 }]] },
  broken: { dur: 1.4, mood: 'worried', keys: [[.12, { bend: -16, lean: 8, hr: 14, as: 34, ae: 20 }, 'snap'], [.5, { lean: -9, bend: 20, hr: -12, as: 8, twist: 10 }, 'in'], [.9, { lean: 4, bend: 8 }], [1.4, { lean: 0, bend: 0, hr: 0, as: 0, ae: 0, twist: 0 }]] },
  open: { dur: 2.6, loop: [1, 2.6], blend: .2, mood: 'worried', keys: [[.3, { bend: 14, np: 10 }, 'out'], [1, { bend: 32, np: 16, hp: 10, ap: 30, ae: 4, as: 6, y: -.06, glow: 1.1 }, 'io'], [1.8, { bend: 28, sq: .02, glow: .7 }], [2.6, { bend: 32, np: 16, hp: 10, ap: 30, ae: 4, as: 6, y: -.06, sq: 0, glow: 1.1 }, 'io']] },
  shut: { dur: .8, mood: 'keen', keys: [[.3, { bend: -8, y: .01 }, 'out'], [.8, { bend: 0, y: 0 }]] },
  call: { dur: 1.9, at: .7, mood: 'keen', keys: [[.7, { np: -14, hp: -8, alp: 100, ale: 30, als: 10, glow: .6 }, 'io'], [1.3, { np: -12, hr: 5 }], [1.9, { np: 0, hp: 0, hr: 0, alp: 0, ale: 0, als: 0, glow: 0 }]] },
  // for the quest (rose/figure.js): both needles in one wide sweep; the walls of thread go up; her needles as the hands of a clock; she unravels
  sweep: { dur: 1.9, at: .95, mood: 'keen', keys: [[.7, { twist: -46, yaw: -10, as: 48, ap: 30, ae: 20, bend: 6 }, 'io'], [1.1, { twist: 44, yaw: 12, as: 58, ap: 46, ae: 6, bend: 16 }, 'in'], [1.9, { twist: 0, yaw: 0, as: 0, ap: 0, ae: 0, bend: 0 }]] },
  walls: { dur: 2.6, at: 1.3, mood: 'keen', keys: [[.6, { bend: 26, np: 12, ap: 34, ae: 4, as: 10, y: -.05 }, 'io'], [1.4, { bend: -14, np: -12, ap: 96, ae: 20, as: 56, y: .01, glow: .8 }, 'out'], [2.0, { as: 62, hr: 4 }], [2.6, { bend: 0, np: 0, ap: 0, ae: 0, as: 0, y: 0, hr: 0, glow: 0 }]] },
  clock: { dur: 5.2, loop: [1.2, 5.2], blend: .3, mood: 'keen', keys: [[1.2, { np: -8, arp: 168, are: 4, ars: 4, alp: 168, ale: 4, als: 4 }, 'io'], [2.2, { alp: 120, als: 40 }], [3.2, { alp: 40, als: 30, hy: 10 }], [4.2, { alp: 110, als: 52, hy: -6 }], [5.2, { alp: 168, als: 4, hy: 0 }]] },
  unravel: { dur: 6, loop: [1.4, 6], blend: .3, mood: 'sad', keys: [[.5, { bend: 24, np: 14, as: -4, ae: 40 }, 'io'], [1.4, { bend: -16, np: -16, hp: -6, as: 74, ap: 30, ae: 12, glow: 1.2 }, 'out'], [2.9, { twist: 24, as: 82, glow: 1.5, hr: 6 }], [4.5, { twist: -24, as: 68, glow: 1.0, hr: -6 }], [6, { twist: 0, as: 74, glow: 1.2, hr: 0 }]] },
  happy: { dur: 2, at: .8, mood: 'happy', keys: [[.8, { np: 10, hp: 6, ap: 16, ae: 50 }, 'io'], [2, { np: 0, hp: 0, ap: 0, ae: 0 }]] }, hop: { dur: .8, at: .4, keys: [[.4, { sq: .04 }], [.8, { sq: 0 }]] },
};
const watch = { dur: 6, keys: [[1.4, { hy: 24, hr: -4 }, 'io'], [2.6, { ny: 8, np: -4 }], [4, { hy: -24, hr: 4, np: 0 }, 'io'], [6, { hy: 0, hr: 0, ny: 0 }]] };
export default {
  glow: .5, flicker: .10, breath: .17, puff: 1.6, loose, both: true,
  grown: { gait: { type: 'two', stride: .62, bob: .4, lean: .7, arms: .35, lift: .16 }, face: { gaze: .04, line: .05, dark: '#1a1220' }, do: do_, idles: { sniff: null, shake: null, scratch: null, roll: null, stretch: null, watch } },
};
