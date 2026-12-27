// THE HERD: the Mooguard. Heavy hooves, a cleaver on a pole, and a face that never softens. Its shape: art/sky/forge/mooguard.py.
// blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_threats.js). `stay`: so many seconds after the blow nothing else may take its body over:
// the blade sticks in the ground, and that is your moment. clx cly clz: the pole in its right hand (_move.js).
// A channel that a key does not name runs on to the next key that does. So what must stay still says all of itself.
const HIGH = { y: .045, pitch: -14, bend: -16, twist: -8, arp: 152, ars: -8, are: 14, alp: 128, als: -22, ale: 30, clx: -14, cly: 90, np: 12, hp: 8, hrz: -.1, hlz: .08, hrp: 0 };
const STUCK = { y: -.12, pitch: 24, bend: 18, twist: 5, arp: 62, ars: 0, are: 4, alp: 34, als: -16, ale: 34, clx: 76, cly: 90, np: -20, hp: -14, z: .07, hrz: -.1, hlz: .12, hr: 0, open: 0, glow: 0, sq: 0 };
const DRAWN = { y: -.13, yaw: -34, twist: -42, bend: 10, lean: -7, hy: 54, ny: 12, arp: 6, ars: 24, are: 10, alp: -8, als: 26, ale: 16, clx: 102, clz: 20, cly: 180, hrz: -.1, hlz: .1 };
const ROUND = { yaw: 46, twist: 48, lean: 8, hy: -48, ny: -8, arp: 34, ars: -8, are: 0, clx: 100, clz: -6 };
const RUN = { y: -.05, pitch: 30, bend: 15, np: 14, hp: -18, z: .06, alp: -24, als: 14, ale: 6, arp: -30, are: 20, clx: 38 /* more, and the blade goes through the ground */, cly: 90, hrz: 0, hry: 0, hrp: 0, glow: 0, open: 0 };
// The two before the door hold their poles across it: a plain X between them, the blades up. l: tipped to its own left, r: to its own right.
const CROSS_L = { y: -.05, yaw: 18, twist: 25, hy: -30, ny: -10, bend: 10, np: 0, hp: -4, arp: 20, ars: -39, are: 0, alp: 14, als: 14, ale: 26, clx: 52, clz: -24, cly: 0, hrz: -.06, hlz: .06, glow: .6 };
const CROSS_R = { ...CROSS_L, yaw: 8, twist: 5, hy: -8, ny: -4, arp: 25, ars: -12, are: 4, clx: -30, clz: 39 };
const none = p => Object.fromEntries(Object.keys(p).map(k => [k, 0]));
export default {
  both: true, pole: true, stern: true, many: true,
  grown: {
    gait: { type: 'two', stride: .74, lean: .5, arms: .3, bob: 1.35 }, breath: .34, puff: 1.8, loose: { x_club: false, x_bell: { stiff: 1.6, drag: .06, weight: .3, wind: .05, max: 24 } },
    stance: { y: -.03, bend: 5, np: -3, arp: 14, ars: 6, are: 20, alp: 12, als: 10, ale: 26, clx: 4 },
    do: {
      // It draws the pole up over its horns with its whole back, stands there, and then everything comes down in one line. The blade stays in the ground; it tugs twice.
      blow_cleave: { dur: 2.75, at: 1, stay: 2.3, mood: 'keen', keys: [
        [.16, { y: -.05, pitch: 8, bend: 6, arp: 20, are: 40, cly: 60, clx: 10, glow: .3 }, 'out'],
        [.44, { ...HIGH, glow: .8 }, 'out'], [.86, { ...HIGH, bend: -19, pitch: -16, arp: 160, clx: -26, glow: 1.2 }, 'io'],
        [1, { ...STUCK, pitch: 26, bend: 20, open: .6, sq: -.03, glow: .8 }, 'in'], [1.1, { ...STUCK, open: .3, glow: .3 }, 'out'], [1.5, STUCK],
        [1.66, { ...STUCK, pitch: 14, bend: 10, arp: 74, clx: 88, y: -.09, hr: 6 }, 'out'], [1.78, STUCK, 'in'], // it tugs
        [2.0, { ...STUCK, pitch: 11, bend: 8, arp: 78, clx: 90, y: -.08, hr: -7 }, 'out'], [2.12, STUCK, 'in'], [2.32, { ...none(STUCK), pitch: -6, bend: -6, arp: 70, are: 30, clx: 20, cly: 40, np: 4, open: .4 }, 'back'], [2.75, {}, 'io'] ] },
      // The pole goes far out behind its right side, low; then a half circle. It turns on after it.
      blow_reap: { dur: 2.2, at: 1, stay: 1.75, mood: 'keen', keys: [
        [.18, { y: -.06, twist: -8, arp: 10, ars: 16, are: 20, cly: 120, clx: 50, clz: 10, glow: .3 }, 'out'], [.46, { ...DRAWN, glow: .8 }, 'out'], [.88, { ...DRAWN, yaw: -40, twist: -48, glow: 1.2 }, 'io'],
        [1, { ...DRAWN, yaw: 14, twist: 16, lean: 0, hy: -8, ny: 0, arp: 26, ars: 14, clx: 100, clz: 8, open: .5, glow: .9 }, 'lin'],
        [1.12, { ...DRAWN, ...ROUND, open: .2, glow: .3 }, 'out'], [1.45, { ...DRAWN, ...ROUND, yaw: 42, twist: 42 }], [2.2, {}, 'io'] ] },
      // One hoof scrapes the ground three times, the head goes down behind the horns, the pole lies along its side. Then it runs.
      blow_stampede: { dur: 3.1, at: 1, stay: 1.2, mood: 'keen', keys: [
        [.1, { y: -.05, pitch: 10, np: 6, hrz: .08, hry: .06, arp: -18, are: 24, clx: 50, cly: 90, glow: .3 }, 'out'], [.2, { hrz: -.2, hry: .01, hrp: 24, pitch: 15, y: -.08 }, 'in'],
        [.3, { hrz: .08, hry: .07, hrp: 0, pitch: 12 }, 'out'], [.4, { hrz: -.21, hry: .01, hrp: 26, pitch: 18, y: -.1, glow: .7 }, 'in'], [.5, { hrz: .08, hry: .07, hrp: 0, pitch: 15 }, 'out'], [.6, { hrz: -.22, hry: 0, hrp: 26, pitch: 23, y: -.13 }, 'in'],
        [.7, { ...RUN, hrz: -.12, y: -.16, z: -.06, pitch: 27, glow: 1.1 }, 'out'], [.94, { ...RUN, hrz: -.12, y: -.17, z: -.08, pitch: 28, glow: 1.2 }],
        [1, { ...RUN, open: .6, glow: 1 }, 'in'], [1.9, { ...RUN, open: .4, glow: .6 }], [2.3, { ...none(RUN), pitch: -8, y: -.1, clx: 10, cly: 20, arp: 10 }, 'out'], [3.1, {}, 'io'] ] },
      // Close by: the horns first; with the shaft of the pole the other way.
      blow_shove: { dur: 1.75, at: 1, mood: 'keen', keys: [[.5, { y: -.08, pitch: -7, bend: -8, np: 20, hp: 14, z: -.1, glow: .3 }, 'out'], [.82, { y: -.09, pitch: -8, bend: -9, np: 22, hp: 15, z: -.12 }], [1, { y: -.04, pitch: 24, bend: 14, np: 14, hp: -30, hr: 14, z: .16, open: .4 }, 'in'], [1.14, { pitch: 14, np: 0, hp: -6, hr: 0, z: .08 }, 'out'], [1.75, {}, 'io']] },
      blow_back: { dur: 1.75, at: 1, mood: 'keen', keys: [[.5, { twist: 34, yaw: 14, bend: 6, hy: -36, arp: 70, ars: -18, are: 60, clx: -20, clz: -30, cly: 50, y: -.06, glow: .3 }, 'out'], [.82, { twist: 38, yaw: 16, bend: 6, hy: -40, arp: 72, ars: -18, are: 64, clx: -22, clz: -34, cly: 50, y: -.07 }], [1, { twist: -30, yaw: -16, hy: 36, arp: 60, ars: 40, are: 10, clx: 26, clz: 50, cly: 90, lean: -5, open: .3 }, 'in'], [1.16, { twist: -38, yaw: -18, hy: 40, ars: 44, clz: 56 }, 'out'], [1.75, {}, 'io']] },
      // Its run hit nothing: over its own hooves, arms wide, nearly down.
      stumble: { dur: 1.5, blend: .06, mood: 'keen', keys: [[.12, { y: -.1, pitch: 34, bend: 18, lean: 10, np: -24, alp: 70, als: 50, arp: 40, ars: 44, clx: 30, clz: 24, hrz: .16, open: .7, z: .06 }, 'snap'], [.32, { y: -.2, pitch: 38, lean: -14, bend: 22, hrz: -.06, hlz: .16, np: -20, alp: 60, arp: 58, clx: 50 }, 'out'], [.56, { y: -.24, pitch: 30, lean: 12, bend: 20, hlz: .04, np: -12, hr: 12, arp: 52, clx: 12, clz: 4, ars: 10 }, 'io'], [.85, { y: -.22, pitch: 26, lean: 4, bend: 20, np: -10, hr: 0, alp: 30, als: 10 }, 'io'], [1.12, { hr: 16, y: -.14, pitch: 14 }, 'out'], [1.24, { hr: -14 }, 'io'], [1.5, {}, 'io']] },
      // Out of breath after a string. It leans on its pole and steams; the eyes do not let you go.
      rest: { dur: 3, blend: .16, mood: 'keen', keys: [[.2, { y: -.09, pitch: 12, bend: 14, np: -12, hp: -4, arp: 34, are: 40, clx: -10, open: .5 }, 'out'], ...[0, 1, 2, 3, 4].map(i => [.55 + i * .42, { bend: i % 2 ? 15 : 9, open: i % 2 ? .55 : .15, y: i % 2 ? -.1 : -.07, np: i % 2 ? -14 : -8 }, 'io']), [3, {}, 'io']] },
      // One of the herd fell: the head goes up and it roars, the pole beats the ground.
      moo: { dur: 1.35, at: .4, mood: 'keen', keys: [[.16, { y: -.08, bend: 12, np: 16, hp: 10, arp: 40, are: 40 }, 'out'], [.42, { y: .03, bend: -16, pitch: -8, np: -24, hp: -16, open: 1.5, alp: 30, als: 52, ale: 40, arp: 76, ars: 20, are: 40, glow: 1.4 }, 'out'], [.8, { hr: 5, np: -25, open: 1.4, bend: -17 }], [.98, { y: -.08, bend: 10, np: 0, hp: 0, hr: 0, arp: 24, open: .2, alp: 14, als: 20 }, 'in'], [1.35, {}, 'io']] },
      // Guards of the Horned Gate: up with the poles, and down across the door: an X that stays (bar_l to its own left, bar_r to its right). The one behind the cross stamps his pole and keeps it upright, so the X stays clear.
      ...Object.fromEntries([['bar_l', CROSS_L], ['bar_r', CROSS_R]].map(([k, X]) => [k, { dur: 1.1, at: .62, hold: true, blend: .14, mood: 'keen', keys: [
        [.34, { y: -.02, bend: -4, arp: 62, ars: 10, are: 34, alp: 30, ale: 40, clx: -16, np: 4 }, 'out'], [.62, { ...X, y: -.07, glow: .9 }, 'in'], [.8, { ...X, clz: X.clz * .94, glow: .8 }, 'out'], [1.1, X, 'io']] }])),
      bar_m: { dur: 1.1, at: .4, hold: true, blend: .14, mood: 'keen', keys: [[.2, { y: .01, arp: 34, are: 34, clx: -10, np: 4 }, 'out'], [.4, { y: -.07, bend: 6, arp: 10, np: 10, hp: -6, clx: -8, glow: .9 }, 'in'], [1.1, { y: -.04, bend: 3, arp: 12, np: 9, hp: -6, alp: 24, als: 8, ale: 44, clx: -9, glow: .7 }, 'io']] },
      call: { dur: 1.2, at: .35, mood: 'keen', keys: [[.35, { np: -16, hp: -10, bend: -8, open: 1.1, als: 14 }, 'out'], [.75, { np: -17, open: .9, hr: 4 }], [1.2, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -9, bend: -10, twist: -13, np: 6, hr: 8, alp: 24, als: 20, clx: -12 }, 'snap'], [.42, {}, 'out']] },
      sit: { dur: .5, hold: true, mood: 'keen', keys: [[.5, { y: -.22, pitch: 16, bend: 22, np: -8, arp: 48, are: 40, alp: 26, ale: 40, hrz: -.1, clx: -14 }, 'out']] }, // on one knee, hanging on its pole
      faint: { dur: 1.15, hold: true, blend: .06, mood: 'closed', keys: [[.16, { pitch: -16, bend: -14, np: -20, open: 1, arp: 60, ars: 40, alp: 60, als: 50, clx: -20, clz: 20 }, 'snap'], [.5, { y: -.2, pitch: 8, bend: 14, np: 10, open: .5, arp: 40, ars: 60, clz: 50 }, 'io'], [.85, { y: -.36, pitch: 40, bend: 24, np: 14, hp: 10, alp: 70, als: 30, arp: 20, ars: 40, clz: 98, clx: 0, cly: 0, open: .1, glow: -1.6 }, 'in'], /* the pole comes to lie on the ground, not in it */ [1.15, { y: -.35, pitch: 38, open: 0, glow: -2 }, 'out']] },
      look: { dur: 1.7, mood: 'keen', keys: [[.4, { hy: 24, ny: 8, ear: 10 }], [.8, { hy: 24, hr: -4 }], [1.3, { hy: -24, ny: -8, hr: 4 }], [1.7, {}]] },
    },
    idles: { shake: { dur: .9, mood: 'keen', keys: [[.12, { np: 8 }], [.24, { hr: 15 }], [.36, { hr: -15 }], [.48, { hr: 12 }], [.6, { hr: -8 }], [.9, {}]] }, stretch: null, tap: { dur: 1.3, mood: 'keen', keys: [[.25, { arp: 26, y: .01 }, 'out'], [.4, { arp: 0, y: -.02 }, 'in'], [.7, { arp: 26 }, 'out'], [.85, { arp: 0, y: -.02 }, 'in'], [1.3, {}]] } },
  },
};
