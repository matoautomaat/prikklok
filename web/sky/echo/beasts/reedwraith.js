// ONLY TO FIGHT: the Reedwraith of the Reed Lakes. A wader in a coat of reed with a mask of bone. Nobody near: it stands with its bill straight up, one of the reeds, and sways with them.
// Its shape: art/sky/forge/made/reedwraith.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
const DRAWN = { y: -.05, pitch: -9, np: -38, hp: 34, z: -.05, w: 14 };
const SUNK = { y: -.10, z: .09, pitch: 21, np: 48, hp: -10, jaw: 0, w: -4 };
const REED = { y: .03, pitch: -13, np: -20, hp: -62, w: -10, glow: -1.2 };
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'two', stride: .8, bob: .7, lift: 1.5, peck: 5, lean: .5 }, stance: { np: 4, hp: -2 }, breath: .5, loose: { x_crest: { stiff: 1.8, drag: .08, weight: .1, wind: .5, max: 20 }, tail1: { stiff: 3, drag: .2, weight: .04, wind: .15, max: 12 } },
    do: {
      // The neck folds back like a spring, the crest stands up, it is quite still. Then the bill goes through you and into the ground, and it pulls.
      blow_reedspear: { dur: 2.5, at: 1, stay: 2, mood: 'keen', keys: [[.3, { y: -.03, np: -22, hp: 20, pitch: -6, glow: .5 }, 'out'], [.55, { ...DRAWN, glow: 1 }, 'out'], [.9, { ...DRAWN, np: -42, hp: 38, glow: 1.6 }, 'io'], [1, { ...SUNK, glow: 1 }, 'snap'], [1.5, { ...SUNK, glow: 0 }],
        [1.64, { ...SUNK, np: 38, pitch: 13, y: -.05, w: 24 }, 'out'], [1.76, { ...SUNK }, 'in'], [1.9, { ...SUNK, np: 36, pitch: 12, y: -.05, w: 26, lean: 5 }, 'out'], [2, { ...SUNK, lean: 0 }, 'in'], [2.16, { y: .02, pitch: -7, np: -24, hp: 4, z: -.03, w: 10 }, 'back'], [2.5, {}, 'io']] },
      // It spreads its coat and stamps, one leg and the other: where it looks the reeds come up out of the ground.
      blow_reedrise: { dur: 2.2, at: 1, mood: 'keen', keys: [[.25, { y: -.04, np: 16, hp: 8, w: 20, glow: .5 }, 'out'], [.5, { y: .02, np: -16, hp: -20, w: 64, hly: .16, hlp: 30, jaw: 14, glow: 1 }, 'out'], [.62, { hly: 0, hlp: 0, y: -.05, w: 46 }, 'in'], [.82, { y: .03, hry: .18, hrp: 30, w: 76, np: -22, hp: -26, jaw: 20, glow: 1.7 }, 'out'],
        [1, { hry: 0, hrp: 0, y: -.09, w: -16, np: 24, hp: 4, jaw: 24, glow: 1.2 }, 'in'], [1.3, { w: 12, y: -.05, np: 12, jaw: 8, glow: .6 }, 'out'], [1.6, { w: -6, np: 14, jaw: 4, glow: .2 }], [2.2, {}, 'io']] },
      sit: { dur: 1.3, hold: true, blend: .3, mood: 'closed', keys: [[.6, { ...REED, hp: -44, y: 0 }, 'io'], [1.3, REED, 'io']] }, // one of the reeds
      wake: { dur: .9, at: .3, mood: 'keen', keys: [[.12, { ...REED, hr: 16, glow: .8 }, 'snap'], [.36, { y: .03, pitch: 3, np: 24, hp: -14, w: 46, jaw: 18, glow: 1.6 }, 'snap'], [.6, { w: 26, jaw: 4 }], [.9, {}, 'io']] },
      call: { dur: 1.5, at: .35, mood: 'keen', keys: [[.3, { np: -12, hp: -26, w: 34, glow: 1 }, 'back'], ...[0, 1, 2, 3, 4, 5].map(i => [.42 + i * .12, { jaw: i % 2 ? 2 : 22, hr: i % 2 ? 7 : -7 }, 'snap']), [1.5, {}, 'io']] }, // it rattles its bill
      look: { dur: 2.2, mood: 'keen', keys: [[.3, { np: -8, hp: 4 }, 'snap'], [.6, { ny: 20, hy: 24, hr: -12 }, 'snap'], [1.2, { ny: 20, hy: 24, hr: -14 }], [1.4, { ny: -18, hy: -24, hr: 12 }, 'snap'], [1.9, { ny: -18, hr: 13 }], [2.2, {}, 'io']] },
      eat: { dur: 2.3, mood: 'keen', keys: [[.6, { np: 52, hp: 16, pitch: 16, y: -.05 }, 'io'], [1, { np: 48 }], [1.12, { np: 64, hp: 20, jaw: 12 }, 'snap'], [1.3, { np: 46, jaw: 0 }], [1.7, { np: -16, hp: -30, pitch: 0, y: 0, jaw: 8 }, 'io'], [2.3, {}, 'io']] },
      hit: { dur: .45, mood: 'keen', keys: [[.06, { pitch: -10, np: -22, hr: 18, w: 30, y: -.03, jaw: 12 }, 'snap'], [.45, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.16, { np: -34, hp: -28, w: 60, jaw: 24, glow: 1.4, y: .03 }, 'snap'], [.6, { y: -.24, pitch: 12, lean: 10, np: 16, w: 10, jaw: 8, glow: -.4 }, 'in'], [1, { y: -.43, pitch: 20, lean: 24, np: 54, hp: 20, hr: 16, w: -18, jaw: 0, glow: -1.6 }, 'in'], [1.3, { y: -.42, glow: -2 }, 'out']] },
    },
    idles: { ruffle: { dur: 1.3, mood: 'keen', keys: [[.2, { sq: .05, w: 24, np: 10 }], [.35, { lean: 5, w: 4, hr: 14 }], [.5, { lean: -5, w: 22, hr: -14 }], [.65, { lean: 4, w: 4, hr: 9 }], [1.3, {}, 'io']] }, sniff: null },
  },
};
