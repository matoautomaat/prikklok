// How a wild body fights: every quick blow has its own pose, for every way a body is built (PLAN) and with what makes one kind itself
// (KIND). Also how it stands on guard, walks round you with its nose along its path, catches its breath and springs back.
// Only looks: when something hurts and where it stands is decided in rt_threats.js and rt_brain.js. DEATHS (view_impact.js) lays being hit on top.
//   poseOf(B, e)  the clip of its blow now, or null: then view_beast.js has a general one     recoverOf(B)  out of breath after a whole string
//   createMoves() -> { stand(B, e, F, dt) every picture, clear() }     notice(B), threat(B)  a red one in the open that has seen you
import { STANCE } from './view_foes.js';
import { CH, compile } from '../echo/beasts/_move.js';
import { createHabits, single } from './view_habits.js';
import { lungeAt, stepOf, strikeOf } from './view_strike.js'; // STRIKES

const { sin, cos, PI, min, max, abs, atan2, hypot } = Math, TAU = PI * 2;
const C = Object.fromEntries(CH.map((k, i) => [k, i]));
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), wrap = a => a - TAU * Math.round(a / TAU);
export const planOf = B => B.body.form.plan ||= (by => by.al1 !== undefined ? 'crab' : by.foot !== undefined ? 'slug' : by.fl1 !== undefined ? 'four' : by.hl1 === undefined ? 'air' : by.pl1 !== undefined ? 'two' : 'bird')(B.body.form.rig.by);

// ---- the quick blows. c: gathers itself (still at half of the sign), h: the moment it lands, f: what is left of it a tenth of a second later.
// All are written for its right side; the other side is the mirror. Degrees and sizes of the body: echo/beasts/_move.js.
const BASE = {
  nip: { c: { y: -.09, sq: -.09, pitch: 7, np: -20, hp: 13, ear: -28, fwd: -.14, open: .25, tail: 16, hr: 8 }, h: { fwd: .2, y: -.03, sq: .09, pitch: 9, np: 27, hp: -15, open: 1, tail: -8, hr: -6 }, f: { fwd: .1, open: 0, hp: 7, np: 15, hr: -15, sq: 0 } },
  claw: { c: { y: -.03, pitch: -9, twist: -20, yaw: -15, lean: -9, np: -8, hy: 14, ear: -22, tail: 12, taily: 24, fry: .32, frz: -.1, frp: 44, arp: 76, ars: 58, are: 44 }, h: { twist: 25, yaw: 18, lean: 9, pitch: 7, np: 9, hy: -12, fwd: .1, open: .6, taily: -26, fry: .05, frz: .3, frx: .16, frp: -20, arp: 46, ars: -16, are: 6 }, f: { twist: 17, yaw: 12, fry: 0, frz: .16, ars: -20, arp: 24, open: .1 } },
  shove: { c: { y: -.12, sq: -.13, yaw: -25, lean: -9, np: 19, hp: 13, fwd: -.17, ear: -30, tail: 20, fz: -.08 }, h: { fwd: .05, y: -.05, sq: .08, yaw: -31, lean: -15, pitch: 6, np: 14, open: .4 }, f: { yaw: -12, lean: -4, pitch: -11, y: -.1, sq: -.11, fz: .13, np: -4, tail: 30 }, run: .13 },
  dash: { c: { y: -.15, sq: -.12, pitch: 11, np: 21, hp: -12, fwd: -.2, ear: -36, tail: 26, hz: -.09 }, h: { y: -.03, sq: .11, pitch: 3, np: 15, hp: -10, ear: -44, fz: .16, hz: -.16, tail: 4, open: .5, fwd: .06 }, f: { pitch: -13, y: -.12, sq: -.1, fz: .19, hz: .05, np: -6, tail: 34, taily: 20 }, run: .27 },
  pounce: { c: { y: -.21, sq: -.17, pitch: -4, np: 8, hp: -12, hz: .08, ear: 16, tail: 22, taily: 14, ap: -20, w: 16 }, air: { y: 0, sq: .13, pitch: -21, np: 14, fz: .18, fy: .13, hz: -.2, hfy: .05, ear: -30, ap: 84, as: 26, w: 34, open: .6, tail: 8 }, h: { y: -.17, sq: -.17, pitch: 13, fz: .05, fy: 0, hz: .06, hfy: 0, ap: 26, w: -24, np: 10, tail: 34 }, f: { y: -.02, sq: .05, pitch: 0, np: -4, open: .1 } },
  spit: { c: { np: -23, hp: -15, sq: .09, pitch: -9, y: .02, fwd: -.07, wide: .3, ear: 12 }, h: { np: 24, hp: 5, open: 1, fwd: .12, sq: -.08, pitch: 10, ear: -26, wide: 0 }, f: { fwd: -.05, np: -5, hp: 4, open: .25, sq: .02, pitch: -3 }, early: .9 },
  puff: { c: { sq: .13, np: -17, hp: -6, pitch: -8, wide: .4, open: .3, w: 22, as: 24, ear: 14 }, h: { sq: -.11, np: 16, hp: -7, open: 1, fwd: .1, pitch: 9, w: -14, as: -6, ear: -28 }, f: { sq: -.08, hy: 13, open: .8, np: 12 } },
  line: { c: { np: 9, hp: 12, y: -.07, sq: -.04, ear: 24, lid: .4, glow: .9, tail: 14 }, h: { np: 2, hp: -8, lid: 0, wide: .6, glow: 1.7, open: .4, fwd: -.09, ear: -12 }, f: { fwd: -.03, glow: .3, wide: 0, y: 0 } },
  thump: { c: { y: .05, pitch: -25, fy: .28, fz: .1, np: -9, hp: 8, ap: 126, ae: 24, sq: .07, ear: 16, w: 40, tail: -8 }, h: { y: -.17, pitch: 11, fy: 0, fz: .05, np: 14, ap: 34, ae: 0, sq: -.17, ear: -18, w: -36, open: .7 }, f: { y: -.05, sq: .03, pitch: 2, np: 2, open: .2 } },
  lob: { c: { np: 29, hp: 17, y: -.09, sq: -.1, pitch: 7, arp: -34, are: 60, twist: -16, ear: 8 }, h: { np: -27, hp: -22, open: 1, sq: .11, pitch: -13, y: .03, arp: 142, are: 8, twist: 15, ear: -24, tail: 28 }, f: { np: -30, hp: -20, pitch: -15, y: .04, open: .3, sq: .03, arp: 60, tail: 16 }, early: .46 },
  ripple: { c: { pitch: 21, hfy: .25, y: .06, tail: 62, np: -9, sq: .06, as: 46, ear: 14 }, h: { pitch: -9, hfy: 0, y: -.18, tail: -30, sq: -.19, as: 16, np: -7, open: .5, ear: -22 }, f: { pitch: 0, y: -.06, sq: .04, tail: 14 } },
};
// How another build does the same.
const PLAN = {
  two: { nip: { c: { ap: -26, ae: 40 }, h: { ap: 38 } }, dash: { h: { ap: -46, pitch: 21 }, c: { pitch: 18, ap: -30 } }, shove: { h: { ars: 26, are: 90, arp: 20 }, c: { are: 90 } }, thump: { c: { pitch: -13, y: .02, up: .16 }, h: { up: 0, pitch: 24, ap: 26 } }, ripple: { c: { up: .24, hfy: .09, pitch: -4, tail: 20 }, h: { up: 0, pitch: 7 } }, puff: { c: { ap: 20 }, h: { ap: 62 } } },
  bird: { claw: { c: { hry: .24, hrz: -.12, hrp: 26, up: .04, w: 30, wf: -.5, pitch: -14 }, h: { hry: .13, hrz: .3, hrp: -34, w: -12, wf: -.6, up: .05, pitch: -20 }, f: { hry: 0, hrz: .08, up: 0, wf: 0 } }, puff: { c: { wf: -.75 }, h: { wf: -.5 } }, lob: { c: { wf: -.25 }, h: { wf: -.8, w: 26 } }, spit: { c: { w: 9 }, h: { w: -8, wf: -.2 } }, thump: { c: { up: .2, wf: -.8 }, h: { up: 0, wf: 0 } } },
  crab: { nip: { c: { arp: 58, ars: 40, are: 60, alp: 30, als: 34, ale: 50, np: 0, twist: -14 }, h: { arp: 92, ars: -8, are: 6, twist: 17, yaw: 9, np: 4 }, f: { arp: 60, are: 34, twist: 8 } }, dash: { c: { as: 30, ae: 74 }, h: { as: 6, ae: 24, ap: 66 } }, puff: { c: { pitch: 14, ap: 34, ae: 60 }, h: { pitch: 27, ap: 22 } }, spit: { c: { pitch: -14 }, h: { pitch: 26, ap: 30 } } },
  air: { claw: { c: { yaw: -36, roll: -17, w: 40, up: .08, twist: -8 }, h: { yaw: 33, roll: 19, w: -30, fwd: .24, up: -.05 }, f: { yaw: 20, roll: 8, w: 6, fwd: .1 } }, nip: { c: { up: .1, fwd: -.24, w: 34 }, h: { up: -.04, fwd: .3, w: -26 }, f: { w: 10 } }, dash: { c: { up: .13, fwd: -.28, w: 42, wf: -.2 }, h: { up: -.02, w: -26, wf: .5, pitch: 9 }, f: { up: .08, w: 40, wf: 0, pitch: -24 } }, spit: { c: { up: .06, w: 26 }, h: { w: -18 } }, puff: { c: { up: .07 }, h: { up: 0 } }, lob: { c: { up: -.07, w: -16 }, h: { up: .15, w: 34 } }, thump: { c: { up: .24 }, h: { up: -.03 } } },
  slug: { nip: { c: { sq: -.15, np: -24, ear: 22, z: -.05 }, h: { sq: .13, np: 31, hp: -12, z: .13, ear: -34 }, f: { z: .05, sq: .02 } }, dash: { c: { sq: -.19, np: -14 }, h: { sq: -.07 } }, shove: { c: { sq: -.17 } } },
};
// What makes one kind itself. k: how large it moves, w: how heavy (0 light, 1 heavy). guard: how it stands while it looks for its moment, sway: how it
// moves there [times a second, { channel: how much }]. bow: how far its body turns along the way it walks. The words of the blows: added to the base; spin and tip in whole turns stay whole.
const KIND = {
  vonkel: { k: 1.05, w: .2, guard: { y: -.06, np: 9, hp: -7, tail: 20, ear: -8, pitch: 5 }, sway: [2.1, { up: .035, taily: 16 }], nip: { c: { tail: 32, taily: 20 }, h: { tail: 40, glow: 1.1, up: .05 } }, claw: { h: { glow: .9 }, c: { tail: 34 } }, dash: { c: { glow: .7 }, h: { glow: 1.4, tail: 24 } } },
  theepo: { k: 1, w: .35, guard: { np: -6, sq: .03, wf: -.12, hp: 5 }, sway: [1.5, { hr: 6, lean: 3 }], spit: { c: { sq: .17, glow: .7, pitch: -17, wf: -.5, w: 16 }, h: { sq: -.14, glow: 1.2, pitch: 20, fwd: .17, wf: 0, w: 0 } }, puff: { c: { lean: 7, glow: .8, sq: -.2, y: -.1, pitch: 14, np: 10, wf: -.95, w: 66 }, h: { hy: -14, lean: -5 } }, lob: { c: { sq: -.17 }, h: { up: .12, sq: .16, glow: 1 }, f: { sq: .16, np: -34, wf: -.5, w: 34 } } },
  porsela: { k: 1, w: .5, guard: { ap: 24, as: 22, ae: 46, y: -.03 }, sway: [1.2, { alp: 9, arp: -9, lean: 2 }] },
  zijdra: { k: 1.1, w: .1, guard: { up: .04, w: 5, pitch: 4 }, sway: [.7, { roll: 7, up: .05, yaw: 6 }], spit: { c: { roll: 14 }, h: { roll: -8 } }, puff: { c: { w: 40, sq: .06 }, h: { w: -42, up: .05 } }, lob: { c: { pitch: 18 }, h: { pitch: -28, spin: 360 }, f: { spin: 360 } } },
  bambas: { k: 1.05, w: .25, guard: { y: -.07, pitch: 6, ear: -10, hp: -5 }, sway: [2.6, { up: .05, ear: 7 }], bow: 1.05, claw: { c: { pitch: -16, fly: .16 }, h: { up: .06, ear: -40 } }, back: { c: { yaw: -26, y: -.14, twist: -10, fry: 0, frz: 0, lean: 0 }, h: { spin: 180, up: .16, hry: .2, hrz: -.34, hrp: 30, fry: 0, frz: 0, twist: 0, yaw: 0, pitch: 14 }, f: { spin: 360, up: 0, hry: 0, hrz: 0, y: -.08 } }, pounce: { c: { ear: 26 }, air: { ear: -46 } } },
  mosso: { k: .95, w: 1, guard: { np: 8, hp: 4, y: -.02 }, sway: [.8, { lean: 5, hr: -5, x: .02 }], bow: .8, shove: { c: { y: -.15, np: 28 }, h: { np: 24, lean: -20 }, f: { np: 6 } }, thump: { c: { pitch: -34, fy: .36, open: .5 }, h: { sq: -.21 } }, ripple: { c: { pitch: -15, fy: .3, fz: .1, hfy: 0, tail: 24, np: 16, hp: 10, sq: .1 }, h: { sq: -.23, y: -.21, fy: 0 } }, dash: { h: { np: 28, open: .2 } } },
  vliero: { k: 1.1, w: .05, guard: { pitch: 6, w: 8 }, sway: [1.1, { roll: 11, up: .06 }], bow: 1.25, back: { c: { roll: -34, w: 48 }, h: { roll: 180, yaw: 6, w: 6, fwd: .26 }, f: { roll: 360, yaw: 0, w: 14 } }, nip: { c: { pitch: -20, up: .18 }, h: { pitch: 24 } }, spit: { c: { w: 44 }, h: { w: -36 } } },
  tingel: { k: .9, w: .4, guard: { np: 12, hp: 14, fly: .04, flp: 14 }, sway: [.9, { hr: 5, np: 4 }], line: { c: { np: 26, hp: 26, y: -.09, pitch: 5 }, h: { np: 8, hp: 2, up: .03 } }, thump: { c: { np: -20, pitch: -31, fy: .34 }, h: { np: 26, hp: 12 } }, lob: { c: { hr: 24, np: 36 }, h: { hr: -20, np: -34 } } },
  dakko: { k: .95, w: .8, guard: { np: 12, hp: 8, y: -.04, bend: 7 }, sway: [.9, { hy: 6, tail: 7 }], claw: { c: { bend: -8 }, h: { bend: 8 } }, shove: { c: { bend: 26, np: 34, hp: 24, lid: .7 }, h: { bend: 20, np: 34, hp: 26, lid: .7 }, f: { bend: 0, lid: 0 } }, dash: { c: { bend: 30, np: 42, hp: 30, tail: 0, lid: .8, fy: .07, hfy: .05, pitch: 0 }, h: { bend: 30, np: 42, hp: 30, tip: 20, up: .1, lid: 1, fz: -.06, hz: .06, sq: 0, tail: -20 }, f: { tip: 360, bend: 6, np: 8, hp: 4, up: 0, lid: 0, fy: 0, hfy: 0, pitch: -6 } } },
  geodor: { k: .95, w: .9, guard: { np: 18, hp: 16 }, sway: [.7, { hr: 4, np: 5, y: .012 }], claw: { c: { np: 28, hp: 20, hr: 26, fry: 0, frz: 0, frp: 0, pitch: 6, open: 0 }, h: { np: -14, hp: -16, hr: -34, frz: .05, frx: 0, frp: 0, pitch: -10, open: 0 }, f: { hr: -12, frz: 0 } }, dash: { c: { np: 34, hp: 24, fry: .13, frp: 30 }, h: { np: 40, hp: 26, open: 0, fry: 0, frp: 0 } }, shove: { c: { np: 34, hp: 20 }, h: { np: 32, hp: 22, lean: -6, yaw: -12, open: 0 } }, thump: { c: { np: 16 }, h: { np: 30, hp: 18 } }, ripple: { c: { np: 26, hp: 16, pitch: 24, hfy: .3 }, h: { sq: -.12 } } },
  lumi: { k: 1.05, w: .1, guard: { ap: 22, ae: 34, ear: 6 }, sway: [1.8, { up: .06, tail: 9 }], bow: 1.05, pounce: { c: { glow: .7 }, air: { hz: -.24, tip: -14, glow: 1 }, h: { tip: 0 } }, puff: { c: { up: .07, ap: 48, ae: 70 }, h: { ap: 86, ae: 10, up: .02 } }, line: { c: { ap: 60, ae: 90, ear: 34, tail: 30 }, h: { ap: 88, ae: 4, tail: -10 } } },
  inkra: { k: 1.1, w: .25, guard: { up: .05, np: -9, hp: 10, pitch: -5 }, sway: [.8, { side: .09, yaw: 13, up: .05 }], bow: 1, nip: { c: { np: -44, hp: 24, fwd: -.34, pitch: -30, roll: 16, up: .12 }, h: { fwd: .42, np: 20 } }, back: { c: { yaw: -30, up: .1, roll: -10 }, h: { spin: 180, yaw: 0, up: 0, roll: 12, twist: 0, fwd: .1 }, f: { spin: 360, yaw: 0, roll: 0 } }, dash: { c: { np: -20 }, h: { roll: 40, np: 4 }, f: { roll: 0 } }, spit: { c: { np: -34 }, h: { np: 26, ap: 50 } } },
  kwaki: { k: 1.05, w: .4, guard: { y: -.1, sq: -.04, np: -5 }, sway: [1.3, { sq: .03, np: 4 }], bow: 1, nip: { c: { np: -14, sq: -.13, open: 0 }, h: { np: 12, hp: 0, open: 1.1, fwd: .1 }, f: { open: 0, lid: 1, np: 2 } }, puff: { c: { sq: .2, open: 0, lid: .4 }, h: { sq: -.15, lid: 0 } }, spit: { c: { sq: -.06, np: -34, pitch: -34, ap: -40, z: -.12, open: 0 }, h: { sq: -.12, ap: 40 } }, ripple: { c: { up: 0, y: -.14, sq: -.22, ap: 130, as: 40, np: -14 }, h: { up: 0, ap: 20, sq: -.2 } }, thump: { c: { up: .32, pitch: -8, fy: .1, hfy: .08 }, h: { up: 0, hfy: 0, sq: -.22 } }, pounce: { air: { hz: -.3 }, h: { sq: -.22 } } },
  zegella: { k: 1, w: .8, guard: { np: 5, ear: 8 }, sway: [.7, { twist: 7, earl: 8, earr: -8 }], bow: .7, shove: { c: { np: -20, ear: 30, lid: .7 }, h: { lid: 1, np: -26, hp: 20, spin: 180, yaw: 0, lean: 0 }, f: { spin: 360, lid: 0, np: 4, yaw: 0, lean: 0 } }, dash: { c: { np: -24, ear: 36, lid: .8, spin: -40 }, h: { np: -28, hp: 22, spin: 120, lid: 1, sq: -.12, pitch: 0 }, f: { spin: 720, lid: 0, np: -2, pitch: 0 } }, spit: { c: { ear: 52, sq: .36, np: -48, hp: -22, pitch: -18, z: -.16, twist: 22 }, h: { ear: -36, sq: -.12 } } },
  lotil: { k: .95, w: .6, guard: { np: -5, sq: .02 }, sway: [.6, { taily: 16, lean: 3 }], bow: .75, claw: { c: { pitch: -15, fry: .3 }, h: { sq: -.05 } }, back: { c: { yaw: 34, taily: 50, tail: 20, fry: 0, frz: 0, twist: 12 }, h: { yaw: -46, taily: -68, tail: 26, fry: 0, frz: 0, frx: 0, twist: -22, spin: 0 }, f: { taily: -30, yaw: -20, twist: -6, frz: 0 } }, lob: { c: { y: -.2, sq: -.18, np: 32, pitch: 15, tail: 56, hp: 10 }, h: { glow: .8, tail: 40 } } },
  snippo: { k: 1.1, w: .2, guard: { hr: 0, y: -.04, tail: 24, np: 5 }, sway: [2.3, { hr: 13, up: .03, taily: 20 }], bow: 1, nip: { c: { open: .9, hr: 24, np: -34, y: -.13, tail: 50 }, h: { open: 1, hr: -14, up: .06 }, f: { open: 0, hr: 18 } }, dash: { c: { hr: 24, open: .8 }, h: { hr: -20, open: 1 }, f: { hr: 16 } }, spit: { c: { hr: -18, open: .2 }, h: { up: .07, glow: 1.2 } }, claw: { c: { pitch: -18, fry: .42, frz: .06, hr: 20, tail: 44 }, h: { hr: 18 } } },
  trommo: { k: 1, w: .7, guard: { ap: 26, ae: 54, y: -.03, np: 5 }, sway: [2, { alp: 15, arp: -15, y: .02 }], thump: { c: { alp: 34, arp: 148, are: 34, twist: -17, lean: -6, pitch: -7, up: .05 }, h: { arp: 34, are: 0, alp: 60, twist: 17, lean: 5, up: 0 }, f: { alp: 96 } }, dash: { h: { ap: 58, ae: 40 } }, ripple: { c: { up: .32, ap: 90 }, h: { ap: 20 } } },
  oeli: { k: 1, w: .3, guard: { hp: 6, wf: -.12, y: -.02 }, sway: [.55, { hr: 17, ny: 8 }], spit: { c: { jaw: 0, wf: -.75, w: 30, pitch: -20, sq: .15 }, h: { jaw: 20, wf: -.5, w: -30, pitch: 22, fwd: .2, up: .05 }, f: { up: 0, wf: 0, w: 0 } }, line: { c: { wide: .4, lid: 0, wf: -.6, hr: 0 }, h: { wide: 1, wf: -.9, w: 12 } }, puff: { c: { w: 38, wf: -.95 }, h: { w: -46, wf: -.9 } }, claw: { c: { up: .3, w: 34, wf: -.9, hly: .1 }, h: { up: .16, hly: .15, hlz: .28, hlp: -30, w: -20 }, f: { up: 0, hly: 0, hlz: 0 } } },
  sleet: { k: 1, w: .25, guard: { np: -8, hp: 10, wf: -.1 }, sway: [.6, { hy: 9, np: 5 }], nip: { c: { np: -36, hp: 28, fwd: -.12, pitch: -8, wf: -.35, w: 14 }, h: { np: 42, hp: -20, fwd: .3, pitch: 14, jaw: 8 }, f: { jaw: 0, wf: 0, w: 0 } }, back: { c: { yaw: -30, wf: -.85, w: 30, np: -14 }, h: { yaw: 34, wf: -1, w: -18, np: 8 }, f: { yaw: 0, wf: 0, w: 0 } }, spit: { c: { np: -30, hp: 6, wf: -.3, w: 16 }, h: { np: 26, hp: -16, jaw: 18 }, f: { jaw: 0 } }, puff: { c: { wf: -.9, w: 48, pitch: -14, np: -12 }, h: { wf: -.9, w: -34, pitch: 14, np: 10 }, f: { wf: 0, w: 0 } }, lob: { c: { np: -28, hp: -36, wf: -.4, w: 20 }, h: { np: 20, hp: -4, jaw: 12, w: -14 }, f: { jaw: 0, wf: 0, w: 0 } }, pounce: { c: { y: -.12, wf: -.4, np: 10 }, air: { wf: -1, w: 40, hfy: .06 }, h: { wf: -.9, w: 50, np: 24 }, f: { wf: 0, w: 0 } } },
  lampio: { k: 1.1, w: .15, guard: { up: .05, pitch: -3 }, sway: [.8, { yaw: 11, up: .07, roll: 4 }], bow: 1.1, back: { c: { yaw: -58, pitch: 12, roll: -24, up: .12, w: 40 }, h: { spin: 180, yaw: 0, roll: -10, glow: 1.2, up: .06, twist: 0 }, f: { spin: 360, roll: 0, yaw: 0 } }, claw: { h: { glow: 1.2 }, c: { glow: .5 } }, spit: { c: { glow: .8, pitch: -20 }, h: { glow: 1.6, pitch: 16 } } },
};
for (const k of ['hornlance', 'ironyoke', 'horncaptain', 'mooguard']) KIND[k] = { own: 1, k: 1, w: 1, guard: { y: -.03, np: 5, hp: -4, arp: 6 }, sway: [.5, { hr: 4, bend: 2 }] }; // own: its blows and its rest are its own clips (echo/beasts/mooguard.js): the pole stays in its right hand
Object.assign(KIND, STANCE); // ONLY TO FIGHT: view_foes.js
const PLAIN = { k: 1, w: .5, guard: { y: -.04, np: 5 }, sway: [1.2, { hr: 5 }] };
export const kindOf = B => KIND[B.id] || PLAIN;

// The other side: left and right change places, and what leans one way leans the other.
const FLIP = new Set(['side', 'spin', 'roll', 'x', 'yaw', 'lean', 'twist', 'tilt', 'ny', 'nr', 'hy', 'hr', 'taily', 'flx', 'frx', 'hlx', 'hrx']), OTHER = {};
for (const k of CH) { const m = k.match(/^([fh])([lr])([xyzp])$/) || k.match(/^(a)([lr])([pse])$/); if (m) OTHER[k] = m[1] + (m[2] === 'l' ? 'r' : 'l') + m[3]; } OTHER.earl = 'earr'; OTHER.earr = 'earl';
export const mirror = p => Object.fromEntries(Object.entries(p).map(([k, v]) => [OTHER[k] || k, FLIP.has(k) ? -v : v]));
const WHOLE = new Set(['spin', 'tip', 'roll', 'lid', 'open', 'glow', 'wide']);
const GAIN = { c: 1.42, h: 1.2, f: 1.05, air: 1 }; // small on a phone: what you must read is larger than life
// Every channel that one part names, the parts after it name too: nothing stays behind in the air.
function clipOf(B, id, left) {
  const form = B.body.form, key = id + (left ? 'l' : 'r'), known = form.blows ||= {}; if (known[key]) return known[key];
  const word = id === 'back' ? 'claw' : id, base = BASE[word], plan = PLAN[planOf(B)]?.[word], own = KIND[B.id]?.[id] || (id === 'back' ? KIND[B.id]?.claw : null), k = kindOf(B).k, heavy = kindOf(B).w;
  if (!base) return known[key] = null;
  const part = n => { let p = { ...single(base[n] || {}), ...single(plan?.[n] || {}), ...single(own?.[n] || {}) }; for (const c in p) if (!WHOLE.has(c)) p[c] *= k * GAIN[n]; return left ? mirror(p) : p; };
  const c = part('c'), h = part('h'), f = part('f'), air = base.air && part('air'), names = new Set([...Object.keys(c), ...Object.keys(h), ...Object.keys(f), ...(air ? Object.keys(air) : [])]);
  const full = p => { const o = {}; for (const n of names) o[n] = p[n] ?? 0; return o; }, soft = p => { const o = {}; for (const n in p) o[n] = p[n] * .82; return o; };
  const F = full(f), H = full(h), G = full(c), end = {}; for (const n of names) end[n] = ['spin', 'tip', 'roll'].includes(n) ? 360 * Math.round((F[n] || 0) / 360) : 0;
  const run = base.run || 0, hit = base.early || 1, slow = .3 + .18 * heavy, keys = [];
  // POSE: quick into it, at its largest a little past half, then nothing moves until all of it comes at once.
  if (air) keys.push([.22, full(c), 'out'], [.44, G], [.6, full(air), 'out'], [.88, full(air)], [1, H, 'in']);
  else keys.push([hit * .3, full(soft(c)), 'out'], [hit * .56, G, 'out'], [hit * .84, G], [hit, H, 'in']);
  const t = hit < 1 ? 1 : 1 + (run ? .02 : 0);
  // What goes up high it looks after until it is down.
  if (hit < .6) keys.push([hit + .16, F, 'out'], [1, F]); else if (hit < 1) keys.push([hit + .3, F, 'out']); else { if (run) keys.push([t + run * .8, H, 'io']); keys.push([t + run + .09, F, 'out']); }
  const last = keys.at(-1)[0]; keys.push([last + slow, end, 'io']);
  return known[key] = compile({ dur: last + slow, at: 1, mood: 'keen', blend: .1, keys });
}
// Which side it comes from: every next blow from the other one, from where the last one ended.
export function leftOf(B, e) {
  const q = e.cue, s = e.string; if (q.id === 'back') return true;
  if (q.id === 'claw') return !!s && e.beat > 1 && s.steps[e.beat - 1]?.id === 'claw';
  return (s ? e.beat : e.sequence || 0) % 2 === 1;
}
export const poseOf = (B, e) => e.cue?.light && !e.dummy && !(KIND[B.id]?.own && B.body.form.acts['blow_' + e.cue.id]) ? clipOf(B, e.cue.id, leftOf(B, e)) : null;
// The heavy one that is held back: it seems to go, draws in again, and only then it comes (`time`: the part of its pose at a part of the sign).
export const heldBack = e => !!e.string?.steps[e.beat]?.ticks && !e.cue?.light && !e.cue?.own;

export const late = u => u < .24 ? u / .24 * .54 : u < .36 ? .54 : u < .5 ? .54 - (u - .36) / .14 * .4 : u < .66 ? .14 + (u - .5) / .16 * .4 : u < .9 ? .54 + (u - .66) / .24 * .34 : .88 + (u - .9) / .1 * .12;

// After a whole string it has to catch its breath: this is when you come in. Longer than any opening, the opening itself ends it.
export function recoverOf(B) {
  const form = B.body.form; if (KIND[B.id]?.own && form.acts.rest) return form.acts.rest; if (form.blows?.breath) return form.blows.breath;
  const w = kindOf(B).w, P = planOf(B), k = .75 + .5 * w, low = P === 'air' ? { up: -.26 * k, w: -34, y: 0, lean: 14 } : P === 'slug' ? { sq: -.12, lean: 7 } : { y: -.12 * k, lean: 7 };
  const more = P === 'two' ? { ap: 22, ae: 16, pitch: 15 * k } : P === 'crab' ? { ap: -14, ae: 8, pitch: 6 } : P === 'bird' ? { wf: -.5, w: -24, pitch: 12 } : P === 'air' ? { pitch: 26 } : { pitch: 9 * k }, keys = [[.13, { ...low, ...more, np: 24 * k, hp: 12, ear: -26, tail: -18, open: .3, hr: 0, bend: 5 }, 'out']];
  for (let i = 0; i < 6; i++) { const t = .13 + (i + 1) * (.21 + .06 * w), o = i % 2; keys.push([t, { open: o ? .25 : .85, np: (o ? 27 : 18) * k, lean: [-6, 4, 8, -3, 5, 2][i], bend: o ? 6 : 1, hr: [7, 4, -6, -3, 5, 0][i], sq: (P === 'slug' ? -.09 : 0) + (o ? -.025 : .03) }, 'io']); }
  return (form.blows ||= {}).breath = compile({ dur: 3, mood: 'worried', blend: .13, keys });
}
const LEAP = compile({ dur: .56, blend: .07, mood: 'keen', keys: [
  [.07, { y: -.12, sq: -.13, pitch: 6 }, 'snap'], [.2, { up: .2, y: .02, sq: .09, pitch: -15, np: 12, fy: .1, fz: .13, hfy: .05, w: 34, ear: 14, ap: 40 }, 'out'], [.36, { up: 0, y: -.14, sq: -.13, pitch: 5, fy: 0, fz: .06, hfy: 0, w: -14, ear: -26, ap: 12 }, 'in'], [.56, {}, 'back'] ] });
export const leapOf = () => LEAP;
// A red one in the open. First it freezes with everything up, then it sinks into its stance and stays there, looking at you.
const NOTICE = compile({ dur: .62, hold: true, blend: .08, mood: 'keen', keys: [
  [.07, { y: .045, sq: .07, np: -17, hp: -5, ear: 30, wide: 1, w: 12, tail: 10 }, 'snap'], [.24, { y: .04, np: -15, ear: 26, wide: .8, sq: .05 }, 'io'], [.42, { y: -.11, sq: -.08, pitch: 6, np: 15, hp: -10, ear: -30, wide: 0, open: .5, tail: 28, w: 24, ap: 16, glow: .8 }, 'snap'], [.62, { y: -.1, np: 12, open: .3, glow: .5, w: 14 }, 'io'] ] });
const THREAT = compile({ dur: .5, at: .16, blend: .08, mood: 'keen', keys: [
  [.16, { y: .02, sq: .09, pitch: -10, np: -8, hp: -14, open: 1, ear: -26, w: 40, wf: -.5, ap: 62, as: 40, tail: 36, glow: 1.2 }, 'snap'], [.3, { hr: 7, open: .85 }], [.5, {}, 'in'] ] });
export function notice(B) { if (B?.body) { B.mood('keen'); B.stop(); B.start(NOTICE, 'notice'); } }
export function threat(B) { if (B?.body) { B.stop(); B.start(THREAT, 'threat'); } }

// ---- between the blows
export function createMoves() {
  const all = new Map(), habits = createHabits(); let age = 0;
  function meet(B, e) {
    let s = all.get(B); if (s && s.e === e) return s;
    s = { B, e, on: 0, off: false, x: null, z: 0, vx: 0, vz: 0, turn: 0, tick: 0, feint: 0, lunge: 0, far: 0, ox: 0, oz: 0, look: 0, way: 0, yaw: e.yaw, next: 1 + Math.random() * 1.6, ph: Math.random() * 9, size: 0, leap: false }; all.set(B, s); hook(s); if (B.what === 'notice' || B.what === 'threat') B.do('idle');
    if (e.leads) { s.size = B.size / B.tall; B.scale(s.size * 1.12); } // the strongest of a group is a head taller
    return s;
  }
  // On top of the gait, under what a blow does to it (view_impact.js puts its own layer round this one).
  function hook(s) { const now = s.B.touch, was = now?.moves ? now.was : now, f = (M, dt, mood) => { mood = was ? was(M, dt, mood) || mood : mood; if (!s.off && s.f === f) layer(s, M, dt); return mood; }; f.moves = true; f.was = was; s.f = f; s.tick = age; s.B.touch = f; }
  function layer(s, M, dt) {
    // Who hangs in the air holds its wings and its long body still while a blow is coming: that stillness is the sign.
    if (!s.B.body.form.rig.legs.length) { if (s.e.cue && !s.e.cue.started && s.e.cue.t < s.e.cue.duration) { s.flap ??= M.flap; const to = s.flap > .5 ? 1 : 0; s.flap += (to - s.flap) * min(1, dt * 14); M.flap = s.flap % 1; } else s.flap = null; }
    const busy = habits.add(s.B, s.e, M, dt); // what it does between its strings
    s.tick = age; const { B, e } = s, K = kindOf(B), A = M.act, own = B.what === '' || B.what === 'idle' || !B.now;
    const want = !(e.hp > 0) || e.stun > 0 || e.broken > 0 || e.peaceful ? 0 : busy ? .25 : own ? 1 : B.what === 'recover' ? 0 : e.cue ? 0 : .3; /* POSE: during a blow only the blow */ s.on += (want - s.on) * min(1, dt * (want ? 7 : 12)); const w = s.on; if (w < .01 && !(abs(s.lunge) > .002)) return;
    for (const k in K.guard) A[C[k]] += K.guard[k] * w;
    const [hz, how] = K.sway, q = sin((age + s.ph) * TAU * hz * (e.spur > 0 ? 1.35 : 1)) * w * (e.cue || e.string ? .2 : own ? 1 : .3); for (const k in how) A[C[k]] += how[k] * (k === 'up' && B.body.form.rig.legs.length ? abs(q) : q);
    if (e.hp < e.max * .3 && own) { const g = sin(age * 8 + s.ph); A[C.open] += (.28 + .22 * g) * w; A[C.np] += (5 + 2 * g) * w; A[C.y] -= .025 * w; } // nearly down: it pants
    if (s.lunge < -.002) A[C.fwd] += s.lunge; if (s.lunge > .002) { A[C.fwd] += s.lunge; A[C.sq] += .05 * min(1, s.lunge); }
    if (s.feint > 0) { const u = 1 - s.feint / .34, g = sin(PI * clamp(u * 1.15)) * w; A[C.fwd] += .17 * g; A[C.np] += 11 * g; A[C.pitch] += 6 * g; A[C.ear] -= 20 * g; A[C.sq] -= .04 * g; s.feint -= dt; }
  }
  // Nobody stands inside you: it lands beside you, and who runs through you brushes past your side. The rules keep their own place (at most 0.9 m away).
  function apart(s, F, dt) {
    const { B, e } = s, P = F.player, R = .3 + B.r * (B.size / B.tall) * .85, x = e.x - P.x, z = e.z - P.z, d = hypot(x, z); let ox = 0, oz = 0;
    if (d < R && abs((e.y || 0) + (e.lift || 0) - (P.y || 0)) < 1.1 && e.side !== 'friend') {
      const fx = sin(e.yaw), fz = cos(e.yaw);
      if (e.cue?.started || e.cue && e.cue.t > e.cue.duration) { const a = x * fx + z * fz, l = x * fz - z * fx, w = max(0, Math.sqrt(max(0, R * R - a * a)) - abs(l)) * (s.way ||= l < 0 ? -1 : 1); ox = fz * w; oz = -fx * w; }
      else if (s.ox || s.oz || d < .05) { const h = hypot(s.ox + x, s.oz + z), nx = h > .05 ? (s.ox + x) / h : -fx, nz = h > .05 ? (s.oz + z) / h : -fz; ox = nx * R - x; oz = nz * R - z; }
      else { ox = x / d * (R - d); oz = z / d * (R - d); }
    } else s.way = 0;
    const k = min(1, dt * 13), h = hypot(ox, oz), c = h > .9 ? .9 / h : 1; s.ox += (ox * c - s.ox) * k; s.oz += (oz * c - s.oz) * k; if (abs(s.ox) + abs(s.oz) < .002) s.ox = s.oz = 0;
    const q = B.root.position; q.x += s.ox; q.z += s.oz;
    const away = hypot(s.ox, s.oz), near = s.way ? 0 : clamp(away / (R * .6)); if (abs(s.look) > .05 && abs(e.yaw - s.yaw) > .3) s.look = wrap(s.look - (e.yaw - s.yaw)); s.yaw = e.yaw; s.look += ((near > .05 ? wrap(atan2(P.x - q.x, P.z - q.z) - e.yaw) * near : 0) - s.look) * min(1, dt * 14); // from beside you it looks at you
    if (abs(s.look) > .002) B.root.rotation.y += s.look;
  }
  // The bite and the claw really come to you: the whole body shoots forward to where you are, and is back before the next one.
  const DART = { nip: 1, claw: .75, back: .75 };
  function reach(s, F, dt) {
    const { B, e } = s, q = e.cue, hit = (!q || q.plain) && strikeOf(e), m = !hit && q?.light && DART[q.id];
    if (m && !e.stun) {
      const u = q.t / q.duration, P = B.root.position, gap = hypot(F.player.x - P.x, F.player.z - P.z) - .25 - B.r * (B.size / B.tall) * .9;
      s.far = clamp(gap * m, 0, 1.1) / (B.body.form.size * B.size); s.lunge = u > .8 ? s.far * clamp((u - .8) / .17) ** 1.6 : 0;
    } else if (hit && hit.kind !== 'shot') { // STRIKES: the plain blow steps in to your side and out again
      const P = B.root.position; if (hit.t <= hit.wind || s.blow !== hit.key) { s.blow = hit.key; s.near = stepOf(B, hit.kind, hypot(F.player.x - P.x, F.player.z - P.z)) / (B.body.form.size * B.size); } s.lunge = s.near * lungeAt(hit);
    } else s.lunge = max(0, s.lunge - dt * (s.lunge * 9 + .25));
  }
  function stand(B, e, F, dt) {
    if (!B.body || e.dummy) return; const s = meet(B, e), R = B.root, p = R.position, K = kindOf(B); if (age - s.tick > .6) hook(s);
    if (!(dt > 0)) { p.x += s.ox; p.z += s.oz; R.rotation.y += s.turn + s.look; return; }
    if (s.x === null || hypot(p.x - s.x, p.z - s.z) > 1.2) { s.x = p.x; s.z = p.z; }
    const k = min(1, dt * 9); s.vx += ((p.x - s.x) / dt - s.vx) * k; s.vz += ((p.z - s.z) / dt - s.vz) * k; s.x = p.x; s.z = p.z;
    apart(s, F, dt); reach(s, F, dt);
    B.bored = 9; // nobody scratches itself in a fight
    const foe = e.side === 'friend' ? F.enemies.find(q => q !== e && q.hp > 0 && q.side !== 'friend') : F.player, own = !B.now;
    if (foe && !e.stun && !e.broken) B.lookAt(foe.x, (foe.y || 0) + (foe === F.player ? 1.05 : .5), foe.z);
    // Its body goes along the way it walks, its head stays with you. For a blow it stands straight again before the line does.
    const v = hypot(s.vx, s.vz); let to = 0;
    if (own && !e.cue && v > .35 && v < 9 && B.body.form.gait.type !== 'crab') { const a = wrap(atan2(s.vx, s.vz) - R.rotation.y); to = abs(a) < 2 ? clamp(a, -1, 1) * (K.bow ?? .9) * clamp((v - .35) / .9) : 0; }
    s.turn += (to - s.turn) * min(1, dt * (e.cue ? 17 : 6)); if (abs(s.turn) > .002) R.rotation.y += s.turn;
    B.walk(0);
    // Who walks sideways (echo/beasts.js) turns its face to you for a blow, and does not go on turning in the middle of it.
    if (B.body.form.gait.type === 'crab') { const M = B.body.move; if (e.cue || e.string) { s.dir ||= M.dir || 1; M.dir = .001; B.side -= B.side * min(1, dt * 9); } else if (s.dir) { M.dir = s.dir; s.dir = 0; } }
    // Now and then it seems to come, and does not. No light on it: only a real blow has that.
    if (own && !e.cue && !e.string && !e.habit && !(e.open > 0) && (s.next -= dt) < 0) { const d = hypot(e.x - F.player.x, e.z - F.player.z); s.next = 1.5 + Math.random() * 2; if (d < 5) s.feint = .34; }
  }
  return { stand, step(dt) { age += dt; habits.step(dt); }, get age() { return age; }, clear() { habits.clear(); for (const s of all.values()) { s.off = true; if (s.dir && s.B.body) s.B.body.move.dir = s.dir; if (s.B.touch === s.f) s.B.touch = s.f.was || null; if (s.size) s.B.scale(s.size); if (['recover', 'anticipate', 'leap'].includes(s.B.what)) s.B.do('idle'); s.B.lookAt(null); } all.clear(); } };
}
