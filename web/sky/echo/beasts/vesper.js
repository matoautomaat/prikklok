// THE HUNDRED WICKS: Pale Vesper, the priest who wears the faces of who came before. Its shape: art/sky/beasts/wick_vesper.py. It moves as body B does
// (_priest.js), slower and higher: it hangs, very still, and only the head turns. The blows
// carry the names of docs/wicks/DESIGN.md 6.6; 0 the sign begins, 1 it lands, after that seconds.
import priest from './_priest.js';
const P = priest.grown;
const lunge = { dur: 2.2, at: 1, mood: 'keen', keys: [[.3, { y: .06, bend: -16, pitch: -10, ap: 60, as: 60, ae: 50, hp: -20, glow: 1 }, 'out'], [.86, { y: .1, bend: -26, pitch: -14, z: -.14, ap: 120, as: 66, ae: 60, glow: 1.3 }, 'io'], [1, { y: -.06, z: .24, bend: 32, pitch: 26, ap: 84, as: -6, ae: 4, np: -20, hp: -26, glow: 1.6 }, 'in'], [1.3, { ap: 60, glow: .3 }, 'out'], [2.2, {}, 'io']] };
const claw = { dur: 1.9, at: 1, mood: 'keen', keys: [[.4, { yaw: -30, twist: -28, arp: 30, ars: 80, are: 40, bend: 8, glow: .7 }, 'out'], [.86, { yaw: -40, twist: -38, arp: 40, ars: 96, are: 30, z: -.06, glow: 1.6 }, 'io'], [1, { yaw: 30, twist: 36, arp: 88, ars: -20, are: 0, bend: 24, z: .14, glow: 1.2 }, 'in'], [1.16, { yaw: 40, twist: 42, arp: 70, glow: .3 }, 'out'], [1.9, {}, 'io']] };
// The vigil: it lifts the lantern away from its breast, higher and higher; the light goes out of everything else.
const vigil = { dur: 6, at: 1, mood: 'keen', keys: [[.15, { y: -.03, bend: 30, np: 16, hp: 14, ap: 50, as: -6, ae: 60, glow: .8 }, 'out'], [.5, { y: .14, bend: -12, np: -16, hp: -18, ap: 110, as: 10, ae: 40, glow: 1.3 }, 'io'], [.95, { y: .24, bend: -20, ap: 150, as: 34, ae: 14, glow: 1.7 }, 'io'], [1, { y: .26, bend: -26, as: 60, glow: 1.9 }, 'in'], [1.6, { y: -.05, bend: 26, np: 20, hp: 24, ap: 10, as: 10, ae: 0, glow: -.2 }, 'io'], [3.4, { y: -.05, bend: 28, np: 22, hp: 26 }, 'io'], [6, {}, 'io']] };
// The spiral: arms wide, still as a statue, for as long as the arms of balls turn. Away: it folds up; the rules let it down.
const spin = { dur: 6, at: 1, mood: 'keen', keys: [[.4, { ap: 20, as: 40, ae: 60, bend: 16, glow: .8 }, 'out'], [1, { y: .14, ap: 40, as: 96, ae: 6, bend: -16, np: -14, hp: -16, glow: 1.7 }, 'io'], [4.8, { y: .14, ap: 44, as: 100, ae: 6, bend: -18, np: -16, hp: -18, glow: 1.7 }], [6, {}, 'io']] };
const sink = { dur: 1.4, at: 1, mood: 'closed', keys: [[.22, { bend: 34, hp: 30, np: 20, ap: 30, as: -10, ae: 90, glow: .2 }, 'in'], [.86, { bend: 34, hp: 30, np: 20, ap: 30, as: -10, ae: 90, glow: .2 }], [1, { bend: -10, hp: -14, as: 40, glow: 1.4 }, 'out'], [1.4, {}, 'io']] };
export default {
  both: true,
  grown: {
    ...P, gait: { beat: .4, bob: .5 }, stance: { ...P.stance, bend: 5, hp: -4, ap: 20, as: 16, ae: 20 }, glow: .8, flicker: .3, breath: .6,
    loose: { ...P.loose, x_robe: { stiff: 1.1, drag: .3, wind: .4, max: 22 }, x_faces: { stiff: .9, drag: .2, weight: .3, wind: .2, max: 26 }, x_pray: { stiff: 4, drag: .05, wind: 0, max: 6 }, x_tail_l: { stiff: .7, drag: .35, wind: .7, max: 48 }, x_tail_r: { stiff: .7, drag: .35, wind: .7, max: 48 } },
    do: { ...P.do, blow_lunge: lunge, blow_claw: claw, blow_vigil: vigil, blow_roots: P.do.blow_raise, blow_balls: P.do.blow_ball,
      blow_balls1: P.do.blow_ball, blow_balls2: P.do.blow_ball, blow_clawp: claw, blow_lunge1: lunge, blow_lunge2: lunge, blow_lunge3: lunge, blow_raise4: P.do.blow_raise, blow_three: P.do.blow_raise, blow_thorns: P.do.blow_raise, blow_spiral: spin, blow_gone: sink, blow_gone3: sink },
  },
};
