// ONLY TO FIGHT: the Wreckclaw of Ebbstone. A crab that wears the ribs of a boat; a lamp still burns in it. As long as nobody comes near it lies in the sand and is a wreck.
// Its shape: art/sky/forge/made/wreckclaw.py. The left claw is the large one. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
const SUNK = { y: -.15, pitch: 9, alp: -26, als: -12, ale: 24, arp: -16, ars: -8, are: 18, glow: -.6 };
const UP = { y: .06, pitch: -15, lean: -5, alp: 62, als: 20, ale: 4, arp: 14, ars: 14 }; // straight up before its hull: higher, and the wreck hides it
const DOWN = { y: -.10, pitch: 13, lean: 5, alp: 6, als: -4, ale: 0, arp: -6, ars: 24 };
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'crab', stride: .8, bob: 1.2, lift: 1.3 }, arm: [1, 1], stance: { alp: 6, als: 6, ale: 10, arp: 4, ars: 8 }, breath: .3, glow: .8, flicker: .35, loose: { x_lamp: { stiff: 1.2, drag: .05, weight: .3, wind: .2, max: 32 } },
    do: {
      // The great claw goes up over the mast and hangs there, and everything behind it: then it falls in one line, and stays in the sand.
      blow_anchorfall: { dur: 2.75, at: 1, stay: 2.2, mood: 'keen', keys: [[.2, { y: -.05, pitch: 5, alp: -14, als: 24, glow: .4 }, 'out'], [.55, { ...UP, glow: 1 }, 'out'], [.88, { ...UP, alp: 68, pitch: -19, y: .09, glow: 1.6 }, 'io'], [1, { ...DOWN, sq: -.04, glow: .8 }, 'in'], [1.12, { ...DOWN, pitch: 11, glow: .2 }, 'out'], [1.5, DOWN],
        [1.64, { ...DOWN, pitch: 2, alp: 22, y: -.04, lean: 9 }, 'out'], [1.78, DOWN, 'in'], [1.98, { ...DOWN, pitch: 0, alp: 26, y: -.03, lean: -3 }, 'out'], [2.1, DOWN, 'in'], [2.34, { y: .02, pitch: -7, alp: 44, als: 8, lean: 0, arp: 0, ars: 6 }, 'back'], [2.75, {}, 'io']] },
      // All legs stretch and the whole wreck rises, creaks and hangs: then it drops its keel on you.
      blow_hulldrop: { dur: 2.3, at: 1, stay: 1.6, mood: 'keen', keys: [[.16, { y: -.10, sq: -.04, glow: .3 }, 'out'], [.5, { y: .17, pitch: -5, ap: 44, as: 30, sq: .05, glow: 1 }, 'out'], [.64, { y: .20, lean: 5 }], [.76, { y: .21, lean: -5, glow: 1.4 }], [.9, { y: .23, lean: 0, ap: 52, as: 36, glow: 1.8 }, 'io'],
        [1, { y: -.19, pitch: 0, ap: -14, as: 44, sq: -.10, glow: .6 }, 'in'], [1.15, { y: -.15, sq: -.02, glow: 0 }, 'out'], [1.7, { y: -.16, ap: -8, as: 30 }], [2.3, {}, 'io']] },
      sit: { dur: 1.4, hold: true, blend: .3, mood: 'closed', keys: [[.7, { ...SUNK, y: -.09, lean: 4 }, 'io'], [1.4, SUNK, 'io']] }, // a wreck in the sand
      wake: { dur: 1, at: .45, mood: 'keen', keys: [[.18, { ...SUNK, lean: 6, glow: .6 }, 'snap'], [.3, { ...SUNK, lean: -6, y: -.13 }, 'snap'], [.6, { y: .07, pitch: -10, ap: 50, as: 34, ale: 0, are: 0, lean: 0, glow: 1.6, sq: .03 }, 'back'], [1, {}, 'io']] },
      call: { dur: 1.3, at: .4, mood: 'keen', keys: [[.4, { y: .05, pitch: -12, alp: 56, als: 36, arp: 50, ars: 40, glow: 1.4 }, 'back'], [.56, { ale: 34, are: 40 }, 'snap'], [.68, { ale: 0, are: 0 }, 'snap'], [.82, { ale: 34, are: 40 }, 'snap'], [.94, { ale: 0, are: 0 }, 'snap'], [1.3, {}, 'io']] },
      look: { dur: 1.9, mood: 'keen', keys: [[.4, { yaw: 9, y: .02 }], [.9, { yaw: 9, lean: 2 }], [1.4, { yaw: -9 }], [1.9, {}, 'io']] },
      eat: { dur: 2, mood: 'keen', keys: [[.4, { arp: -10, ars: -14, pitch: 7 }, 'io'], [.7, { arp: 34, are: 50 }], [1, { arp: -8, are: 0 }], [1.3, { arp: 34, are: 50 }], [2, {}, 'io']] },
      hit: { dur: .4, mood: 'keen', keys: [[.05, { pitch: -6, lean: 7, y: -.05, alp: 26, als: 16, sq: -.03 }, 'snap'], [.4, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.15, { y: .07, pitch: -10, ap: 60, as: 40, glow: 1.4 }, 'snap'], [.5, { y: -.05, lean: 12, ap: 20, as: 50, glow: .2 }, 'io'], [.85, { y: -.19, lean: 15, pitch: 6, ap: -14, as: 46, sq: -.05, glow: -1 }, 'in'], [1.3, { y: -.18, lean: 14, glow: -2 }, 'out']] },
    },
    idles: { sniff: null, wave: null, polish: null, settle: { dur: 2.2, mood: 'keen', keys: [[.5, { y: -.05, lean: 3 }], [1.1, { y: .02, lean: -3 }], [2.2, {}, 'io']] } },
  },
};
