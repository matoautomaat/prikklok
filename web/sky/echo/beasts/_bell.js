// THE HUNDRED WICKS: how body C moves, the brute with the bell on its chest: Old Knell and the Bronze Toller. blow_<id>: 0 the sign begins,
// 1 it lands, after that seconds (rt_demons.js, rt_demon_boss.js). Heavy: it winds up slowly, hangs, and comes down in one tenth.
const hang = { hp: -10, np: -6 };
const swing = (l, r) => ({ dur: 1.9, at: 1, mood: 'keen', keys: [ // one fist from far behind, the whole body turns with it
  [.4, { y: -.06, yaw: 30 * l, twist: 26 * l, lean: 6 * l, [`a${r}p`]: -50, [`a${r}s`]: 40, [`a${r}e`]: 60, [`a${l > 0 ? 'l' : 'r'}p`]: 30, ...hang, glow: .5 }, 'out'], [.82, { yaw: 40 * l, twist: 36 * l, [`a${r}p`]: -64, [`a${r}s`]: 62, [`a${r}e`]: 84, z: -.05, glow: 1.2 }, 'io'],
  [1, { yaw: -26 * l, twist: -34 * l, lean: -8 * l, [`a${r}p`]: 78, [`a${r}s`]: -20, [`a${r}e`]: 6, z: .12, y: -.09, pitch: 14, glow: .9 }, 'in'], [1.12, { yaw: -34 * l, twist: -40 * l, [`a${r}p`]: 60, [`a${r}s`]: -34, glow: .3 }, 'out'], [1.9, {}, 'io']] });
const both = (high, down) => ({ dur: 2.5, at: 1, mood: 'keen', keys: [ // both fists over its head, and down
  [.35, { y: -.1, pitch: -6, bend: 14, ap: 40, ae: 60, sq: -.03 }, 'out'], [.72, { y: .05, pitch: -16, bend: -18, ap: high, as: 12, ae: 30, np: -14, hp: -14, fy: 0, glow: 1.3, z: -.05, sq: .04 }, 'out'], [.9, { ap: high + 8, bend: -22, glow: 1.6 }, 'io'],
  [1, { y: -.16, pitch: 24, bend: 30, ap: 46, as: -6, ae: 4, np: -16, hp: -20, z: .08, sq: -.06, glow: 1.4 }, 'in'], [1.1, { y: -.19, sq: -.08 }, 'out'], [1.7, { y: -.17, bend: 34, ap: 34, hp: 6, glow: 0, sq: -.02 }, 'io'], [2.5, {}, 'io']] });
export default {
  grown: {
    gait: { stride: .82, lean: .7, arms: .7, bob: 1.6 }, stance: { y: -.02, bend: 5, as: 7, ae: 10, ap: 6 }, glow: .5, flicker: .25, breath: 1.7,
    loose: { x_bell: { stiff: 1.1, drag: .1, weight: .5, wind: 0, max: 42 }, x_apron: { stiff: 2, drag: .2, wind: .1, max: 34 } },
    do: {
      blow_fistl: swing(1, 'l'), blow_fistr: swing(-1, 'r'), blow_slam: both(150), blow_slam2: both(150), blow_slamring: both(158), blow_toll: both(152), blow_step1: both(140), blow_step2: both(140), blow_step3: both(152),
      // The Death Knell: it lifts its own bell with one hand, high, everything still; the other fist goes back; then it strikes it.
      blow_knell: { dur: 3.4, at: 1, mood: 'keen', keys: [[.12, { y: -.1, bend: 16, alp: 40, ale: 70, arp: 10 }, 'out'], [.3, { y: .03, bend: -14, pitch: -8, alp: 104, als: 4, ale: 34, arp: -30, ars: 50, are: 50, np: -18, hp: -22, glow: .8 }, 'out'], [.6, { alp: 116, arp: -52, ars: 74, are: 74, twist: -24, yaw: -12, glow: 1.4 }, 'io'], [.93, { alp: 122, arp: -62, ars: 84, twist: -32, yaw: -18, bend: -18, glow: 2.1 }, 'lin'],
        [1, { arp: 104, ars: -26, are: 26, twist: 20, yaw: 10, bend: 4, y: -.06, glow: 2.6 }, 'in'], [1.05, { arp: 92, ars: -10, glow: 2 }, 'out'], [1.6, { alp: 60, arp: 40, bend: 22, y: -.14, np: 12, hp: 14, twist: 0, yaw: 0, glow: .4 }, 'io'], [2.8, { bend: 26, y: -.16, ap: 24, ae: 10 }, 'io'], [3.4, {}, 'io']] },
      // The shoulder: low, one side in front; it stays like that as long as it runs.
      blow_rush: { dur: 2.2, at: 1, mood: 'keen', keys: [[.35, { y: -.12, yaw: -20, bend: 24, pitch: 10, z: -.1, alp: 60, ale: 96, arp: -40, np: -14, hp: -18, glow: .6 }, 'out'], [.85, { y: -.18, yaw: -34, bend: 32, pitch: 16, z: -.16, glow: 1.4 }, 'io'], [1, { z: .1, yaw: -40, pitch: 26, bend: 34, y: -.12, alp: 76, ale: 104, arp: -52, glow: 1.2 }, 'in'], [1.7, { z: .08, yaw: -38, pitch: 24, bend: 32 }, 'lin'], [2.2, {}, 'io']] },
      // The bell on its chain: it leans out and lets it go round in front.
      blow_swing: { dur: 2.2, at: 1, mood: 'keen', keys: [[.4, { yaw: 44, twist: 34, lean: 10, ap: 60, as: 30, ae: 20, y: -.08, glow: .7 }, 'out'], [.86, { yaw: 60, twist: 44, lean: 14, ap: 70, glow: 1.4 }, 'io'], [1, { yaw: -30, twist: -30, lean: -12, ap: 84, as: -6, ae: 0, y: -.1, z: .08, glow: 1 }, 'in'], [1.18, { yaw: -70, twist: -46, ap: 76, glow: .4 }, 'out'], [2.2, {}, 'io']] },
      // The whirl: the bell on its chain, twice round. The body turns under it, leaning away from the weight (WHIRL, rt_demon_last.js).
      blow_whirl: { dur: 4.4, at: 1, mood: 'keen', keys: [[.4, { yaw: -40, twist: -30, y: -.1, bend: 10, arp: 50, ars: 40, alp: 30, als: 30, glow: .8 }, 'out'], [.85, { yaw: -56, twist: -44, y: -.14, bend: 16, arp: 66, ars: 60, glow: 1.6 }, 'io'], [1, { yaw: 0, twist: 10, bend: -8, pitch: -6, y: -.1, arp: 88, ars: 4, are: 0, alp: 80, als: 8, glow: 1.4 }, 'in'], [3.417, { yaw: 720, twist: 10, bend: -8, pitch: -6, y: -.1, arp: 88, ars: 4, alp: 80, glow: 1.4 }, 'lin'], [3.7, { yaw: 740, twist: 26, bend: 18, y: -.12, arp: 50, glow: .2 }, 'out'], [4.4, { yaw: 720 }, 'io']] },
      // Both hands on the bell: it rings it against its own belly.
      blow_farring: { dur: 2.1, at: 1, mood: 'keen', keys: [[.4, { y: -.05, bend: -16, pitch: -8, ap: 70, ae: 70, as: 20, np: -10, glow: .8 }, 'out'], [.88, { bend: -22, ap: 84, ae: 60, y: .02, glow: 1.6 }, 'io'], [1, { bend: 26, y: -.14, ap: 40, ae: 96, as: -10, hp: -18, sq: -.05, glow: 1.6 }, 'in'], [1.5, { bend: 18, y: -.1, glow: .2 }, 'io'], [2.1, {}, 'io']] },
      hit: { dur: .3, mood: 'keen', keys: [[.05, { bend: -5, hp: 8, twist: 5, glow: .5 }, 'snap'], [.3, {}, 'out']] },
      call: { dur: 1.9, at: .6, keys: [[.4, { y: -.1, bend: 22, np: 10, ap: -20 }, 'out'], [.7, { y: .04, bend: -26, pitch: -8, np: -24, hp: -26, ap: -40, as: 66, ae: 30, glow: 2 }, 'snap'], [1.35, { bend: -28, as: 70, hr: 6, glow: 1.6 }, 'io'], [1.9, {}, 'io']] },
      sit: { dur: .6, hold: true, blend: .15, keys: [[.25, { y: -.3, hz: .12, bend: 24, pitch: 8, ap: 46, ae: 6, np: 10, hp: 14 }, 'in'], [.6, { y: -.27, bend: 28, hp: 20, glow: -.2 }, 'out']] },
      faint: { dur: 2.4, hold: true, blend: .15, mood: 'closed', keys: [[.3, { pitch: -14, bend: -20, ap: 60, as: 70, np: -20, hp: -20, glow: 2.4 }, 'out'], [.9, { y: -.26, pitch: -4, bend: 10, ap: 30, as: 30, glow: 1.6 }, 'in'], [1.5, { y: -.28, bend: 20, np: 14, hp: 20 }, 'io'], [2.1, { y: -.4, pitch: 58, bend: 26, ap: 60, as: 30, np: 0, hp: 0, z: .1, glow: 0 }, 'in'], [2.4, { y: -.42, pitch: 64, sq: -.08, glow: -.5 }, 'out']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
