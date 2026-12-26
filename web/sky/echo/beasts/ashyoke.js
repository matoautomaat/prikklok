// ECHO ISLES: Warlord Ashyoke, the lava ox of the Slag Yard: horns in chains, a furnace behind his ribs. What is special about him; all numbers: _move.js
// (channels), _acts.js. His shape: art/sky/beasts/ashyoke.py. pl/pr = his arms, x_ = the rags at his horns and his loin cloth. His fight has clips of its own
// (combat/view_giant_ashyoke.js).
const cloth = (stiff, max) => ({ stiff, drag: .12, g: .1, wind: .35, max }), loose = { x_rag_l: cloth(2, 26), x_rag_r: cloth(2, 26), x_loin: cloth(2.4, 20) };
const kneel = { dur: 3, hold: true, blend: .4, mood: 'closed', slow: .5, keys: [[.7, { np: -8, hp: -6, as: 12 }, 'out'], [1.8, { y: -.1, pitch: 12, bend: 14, np: 14, hp: 12, ap: 20, ae: 20 }, 'io'], [3, { y: -.13, pitch: 16, bend: 18, np: 20, hp: 18, ap: 30, ae: 16, glow: -.2 }, 'io']] };
const do_ = {
  bow: kneel, faint: kneel,
  sleep: { dur: 2, hold: true, blend: .5, mood: 'closed', slow: .5, keys: [[2, { np: 16, hp: 14, bend: 8, glow: -.3 }, 'io']] },
  // alone in his yard: he looks along his arms, closes a fist, and breathes out sparks
  sit: { dur: 7, loop: [0, 7], blend: .5, mood: 'calm', keys: [[1.2, { np: 6, hy: 12, arp: 22, are: 40 }, 'io'], [2.4, { np: 8, hy: 14, arp: 26, are: 58 }], [3.6, { np: 0, hy: -10, arp: 0, are: 0, sq: .03, glow: .4 }, 'io'], [4.8, { hy: -14, hr: 5, sq: 0, glow: 0 }], [7, { np: 0, hy: 0, hr: 0 }]] },
  alert: { dur: 1.6, hold: true, blend: .2, mood: 'keen', keys: [[.3, { np: -8, bend: -8, sq: .04 }, 'out'], [.8, { np: 10, hp: 12, as: 18, ae: 26, glow: .6 }, 'io'], [1.6, { np: 8, hp: 10, as: 14, ae: 22, glow: .4 }]] },
  roar: { dur: 2.1, at: .6, mood: 'keen', keys: [[.4, { bend: 14, np: 12, ap: 30, ae: 50, y: -.03 }, 'io'], [.7, { bend: -20, np: -16, hp: -12, ap: -10, as: 52, ae: 24, sq: .08, glow: 1.6 }, 'out'], [1.1, { hr: 6 }], [1.4, { hr: -6 }], [2.1, { bend: 0, np: 0, hp: 0, hr: 0, ap: 0, as: 0, ae: 0, sq: 0, y: 0, glow: 0 }]] },
  hit: { dur: .6, mood: 'worried', keys: [[.08, { bend: -8, hr: 9, hy: 7, twist: -5, glow: .6 }, 'snap'], [.25, { hr: -4, bend: 3 }], [.6, { bend: 0, hr: 0, hy: 0, twist: 0, glow: 0 }, 'out']] },
  attack: { dur: 1.2, at: .55, mood: 'keen', keys: [[.36, { twist: -24, arp: -30, are: 60, ars: 20, bend: -6 }, 'io'], [.55, { twist: 22, arp: 78, are: 8, ars: 4, bend: 16 }, 'snap'], [1.2, { twist: 0, arp: 0, are: 0, ars: 0, bend: 0 }]] },
  special: { dur: 1.7, at: .9, mood: 'keen', keys: [[.6, { bend: -18, ap: 150, ae: 24, glow: .8 }, 'io'], [.9, { bend: 28, ap: 48, ae: 4, y: -.05, glow: 1.4 }, 'in'], [1.7, { bend: 0, ap: 0, ae: 0, y: 0, glow: 0 }]] },
  broken: { dur: 1.3, mood: 'worried', keys: [[.12, { bend: -14, lean: 8, hr: 15, as: 36 }, 'snap'], [.45, { lean: -9, bend: 18, hr: -12, as: 10, twist: 9 }, 'in'], [.8, { lean: 4, bend: 8 }], [1.3, { lean: 0, bend: 0, hr: 0, as: 0, twist: 0 }]] },
  // he stands open: bent over, hands on his knees, the furnace bare
  open: { dur: 2.3, loop: [.9, 2.3], blend: .2, mood: 'worried', keys: [[.3, { bend: 12, np: 8, as: 16 }, 'out'], [.9, { bend: 26, np: -8, ap: 34, ae: 10, as: 14, y: -.05, glow: 1.2 }, 'io'], [1.6, { bend: 23, sq: .03, glow: .8 }], [2.3, { bend: 26, np: -8, ap: 34, ae: 10, as: 14, y: -.05, sq: 0, glow: 1.2 }, 'io']] },
  shut: { dur: .7, mood: 'keen', keys: [[.3, { bend: -8, y: .01 }, 'out'], [.7, { bend: 0, y: 0 }]] },
  call: { dur: 1.8, at: .6, mood: 'keen', keys: [[.6, { np: -14, hp: -8, as: 24, glow: .6 }, 'io'], [1.2, { np: -12, hr: 5 }], [1.8, { np: 0, hp: 0, hr: 0, as: 0, glow: 0 }]] },
  happy: { dur: 1.6, at: .5, mood: 'happy', keys: [[.5, { ap: 60, ae: 70, np: -6 }, 'io'], [1.6, { ap: 0, ae: 0, np: 0 }]] }, hop: { dur: .8, at: .4, keys: [[.4, { sq: .05 }], [.8, { sq: 0 }]] },
};
const watch = { dur: 5, keys: [[1, { hy: 22, hr: -4 }, 'out'], [2, { ny: 8 }], [3, { hy: -22, hr: 4 }, 'out'], [5, { hy: 0, hr: 0, ny: 0 }]] };
export default {
  glow: .7, flicker: .16, breath: .2, puff: 1.8, loose,
  grown: { gait: { type: 'two', stride: .8, bob: 1.1, lean: 1.2, arms: .6 }, face: { gaze: .04, line: .05, dark: '#1a0d08' }, do: do_, idles: { sniff: null, shake: null, scratch: null, roll: null, stretch: null, watch } },
};
