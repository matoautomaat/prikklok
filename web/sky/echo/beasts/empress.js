// ECHO ISLES: Empress Ithrassa, the centipede empress of the dark mountain. What is special about her; all numbers: _move.js (channels), _acts.js.
// Her shape: art/sky/beasts/empress.py. b1..b7 = the long body below her waist, it follows her in a wave; pl/pr = her hands, wl/wr = the two blades
// (`w` lifts them, `wt` swings them forward). Her fight has clips of its own (combat/view_giant_empress.js); her loose rings: empress_links.js.
const silk = (stiff, max) => ({ stiff, drag: .1, g: .1, wind: .45, max });
const loose = { x_hair1: silk(1.6, 24), x_hair2: silk(1.2, 34), x_silk_l: silk(1.5, 24), x_silkl2: silk(1, 40), x_silk_r: silk(1.5, 24), x_silkr2: silk(1, 40), wl2: false, wr2: false };
for (let i = 1; i <= 7; i++) loose[`b${i}`] = { stiff: 2.6, drag: .2, g: 0, wind: 0, max: 9 }; // the end comes a moment later than the front
const bow = { dur: 3, hold: true, blend: .4, mood: 'closed', slow: .5, keys: [[.6, { np: -8, w: 14, as: 20 }, 'out'], [1.6, { bend: 26, np: 16, hp: 14, w: -10, wt: 16, y: -.03 }, 'io'], [2.4, { bend: 40, np: 20, hp: 20, y: -.05, as: 8 }, 'io'], [3, { bend: 38, np: 20 }]] };
const do_ = {
  bow, faint: bow, sleep: bow,
  // on her terrace, alone: she runs one blade along the other and listens to who comes up the path
  sit: { dur: 7, loop: [0, 7], blend: .5, mood: 'calm', keys: [[1.2, { hy: 16, np: 4, w: 4 }, 'io'], [2.4, { hy: 18, wt: 10, w: -5, bend: 3 }], [3.4, { hy: -14, wt: -4, w: 5 }, 'io'], [4.8, { hy: -18, hr: 5, bend: -2, ap: 10 }], [6, { hy: 0, wt: 0, ap: 0 }, 'io'], [7, { hy: 0, hr: 0, np: 0, w: 0, bend: 0 }]] },
  alert: { dur: 1.6, hold: true, blend: .2, mood: 'keen', keys: [[.3, { np: -8, bend: -10, y: .03 }, 'out'], [.8, { w: 24, wt: -14, as: 24, hp: 8 }, 'io'], [1.6, { w: 20, wt: -10, as: 18, bend: -8, hp: 10 }]] },
  roar: { dur: 2.1, at: .6, mood: 'keen', keys: [[.4, { bend: 14, np: 14, w: -14, as: -8, y: -.04 }, 'io'], [.7, { bend: -22, np: -14, hp: -10, w: 38, wt: -26, as: 46, y: .06, glow: 1.2 }, 'out'], [1.1, { hr: 6, w: 34 }], [1.4, { hr: -5, w: 39 }], [2.1, { bend: 0, np: 0, hp: 0, hr: 0, w: 0, wt: 0, as: 0, y: 0, glow: 0 }]] },
  hit: { dur: .6, mood: 'worried', keys: [[.08, { bend: -10, hr: 10, hy: 8, w: 9, twist: -6, glow: .5 }, 'snap'], [.25, { hr: -5, bend: 4 }], [.6, { bend: 0, hr: 0, hy: 0, w: 0, twist: 0, glow: 0 }, 'out']] },
  attack: { dur: 1.2, at: .55, mood: 'keen', keys: [[.36, { twist: -26, w: 26, wt: -30, bend: -8 }, 'io'], [.55, { twist: 24, w: -6, wt: 52, bend: 20 }, 'snap'], [1.2, { twist: 0, w: 0, wt: 0, bend: 0 }]] },
  special: { dur: 1.7, at: .9, mood: 'keen', keys: [[.6, { bend: -20, np: -14, as: 40, w: 30, glow: .8 }, 'io'], [.9, { bend: 24, np: 10, as: 10, w: 0, glow: 1.2 }, 'in'], [1.7, { bend: 0, np: 0, as: 0, w: 0, glow: 0 }]] },
  broken: { dur: 1.3, mood: 'worried', keys: [[.12, { bend: -16, lean: 9, hr: 16, w: 26, as: 30 }, 'snap'], [.45, { lean: -10, bend: 20, hr: -12, w: -12, wt: 14, twist: 10 }, 'in'], [.8, { lean: 5, bend: 10 }], [1.3, { lean: 0, bend: 0, hr: 0, w: 0, wt: 0, as: 0, twist: 0 }]] },
  // she lies open: bent low over the floor, both blades down, breathing hard
  open: { dur: 2.3, loop: [.9, 2.3], blend: .2, mood: 'worried', keys: [[.3, { bend: 26, np: 10, w: -16, wt: 22, as: 14 }, 'out'], [.9, { bend: 44, np: 14, hp: 8, w: -22, wt: 26, y: -.05, as: 8 }, 'io'], [1.6, { bend: 40, w: -19, sq: .02 }], [2.3, { bend: 44, np: 14, hp: 8, w: -22, wt: 26, y: -.05, as: 8, sq: 0 }]] },
  shut: { dur: .7, mood: 'keen', keys: [[.3, { bend: -10, w: 14, y: .02 }, 'out'], [.7, { bend: 0, w: 0, y: 0 }]] },
  call: { dur: 1.8, at: .6, mood: 'keen', keys: [[.6, { np: -14, as: 34, w: 16 }, 'io'], [1.2, { np: -12, hr: 5 }], [1.8, { np: 0, hr: 0, as: 0, w: 0 }]] },
  happy: bow, hop: { dur: .8, at: .4, keys: [[.4, { y: .03, w: 8 }], [.8, { y: 0, w: 0 }]] },
};
const watch = { dur: 5, keys: [[1, { hy: 26, hr: -4 }, 'out'], [2, { ny: 10, bend: -3 }], [3, { hy: -26, hr: 4 }, 'out'], [5, { hy: 0, hr: 0, ny: 0, bend: 0 }]] };
export default {
  glow: .5, flicker: .08, breath: .22, puff: 1.6, loose,
  grown: { gait: { type: 'serpent', wave: .42 }, face: { gaze: .05, line: .05, dark: '#120818' }, do: do_, idles: { sniff: null, shake: null, scratch: null, watch } },
};
