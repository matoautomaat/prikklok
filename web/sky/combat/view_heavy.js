// How a body says that something heavy comes, now that the floor says nearly nothing. One pose a move (LOAD), done the way a body is built (PLAN)
// and the way of one kind (KIND). It starts at once, stands at its largest a little past half of the sign, then nothing moves until it lets go.
//   heavyOf(B, move)  the clip, 0 the sign begins, 1 the moment it lands, after that seconds: overshoot, then tired and out of balance
// Only looks: when it hurts and how far it reaches is decided in rt_threats.js. Degrees and sizes of the body: echo/beasts/_move.js.
// What stands on the ground moves with y z x (the trunk above its feet), never with fwd or side: those take the feet along.
import { compile } from '../echo/beasts/_move.js';
import { planOf, kindOf } from './view_moves.js';
import { single } from './view_habits.js';

const LOAD = {
  charge: { y: -.18, sq: -.14, pitch: 19, np: 19, hp: -19, ear: -36, z: -.16, fz: .22, fx: .06, hz: .06, tail: 42, w: 20 },
  breath: { y: .03, sq: .2, pitch: -24, np: -27, hp: -9, open: .2, z: -.1, fz: .13, fx: .04, ear: -16, tail: -18, w: 20 },
  beam: { y: -.17, sq: -.1, pitch: 13, np: 32, hp: 22, z: -.08, fz: .14, fx: .1, ear: 34, tail: 44, lid: .5 },
  bolt: { y: -.05, z: -.12, yaw: -32, twist: -22, lean: -12, np: -24, hp: -8, hy: 34, ear: 22, tail: 24, taily: 30, arp: 60, are: 80 },
  tail: { y: -.12, yaw: -44, twist: -30, lean: -16, np: 6, hy: 40, taily: -72, tail: 30, ear: -24, fx: .06, arp: 70, ars: 70, are: 30 },
  meteor: { y: .05, sq: .12, pitch: -28, np: -36, hp: -26, open: .8, fy: .16, fz: .06, ear: 26, tail: -20, w: 44, ap: 120, as: 40 },
  slam: { sq: .13, pitch: -34, y: .06, np: -6, hp: 10, fy: .44, fz: .14, ear: 18, tail: -14, w: 40, ap: 150, ae: 14 },
  wave: { y: .07, sq: .08, pitch: 25, np: -16, hp: -8, hfy: .32, hz: -.08, ear: 18, tail: 66, w: 30 },
  blast: { y: .07, sq: .3, np: -16, hp: -18, ear: 26, w: 56, wf: -.7, as: 70, ap: 26, fx: .1, hx: .08, tail: 26, wide: .5 },
  dive: { sq: .08, w: 44, wf: -.4, np: 24, pitch: 24, ear: -26, fy: .16, hfy: .14, tail: -22, ap: 70, as: 40 },
  pool: { y: .02, sq: .24, pitch: -20, np: -36, hp: -20, hr: 10, open: 0, z: -.07, ear: 26, tail: 24, as: 36, w: 16 },
};
const HIT = {
  charge: { y: -.04, sq: .06, pitch: 8, np: 22, hp: -12, ear: -26, z: .06, w: -17, open: .75, tail: 4 },
  breath: { y: -.05, sq: -.1, pitch: 16, np: 23, hp: -19, open: 1, z: .13, w: -16, ear: -30, tail: 22 },
  beam: { y: .02, sq: .06, pitch: -4, np: 2, hp: -13, open: 1, z: .08, ear: -18, tail: -12, ap: 60 },
  bolt: { y: .01, z: .14, yaw: 13, twist: 20, lean: 6, np: 20, hp: -4, hy: -8, open: .8, ear: -26, tail: 6, arp: 92, are: 6 },
  tail: { y: -.06, yaw: 40, twist: 24, lean: 13, hy: -20, taily: 60, tail: 18, open: .5, ear: -14, arp: 60, ars: -20, are: 4 },
  meteor: { y: -.06, sq: -.09, pitch: 13, np: 20, hp: 14, open: .5, fy: 0, ear: -27, tail: 16, w: -34, ap: 20 },
  slam: { up: 0, y: -.14, sq: -.2, pitch: 17, np: 14, hp: 8, fy: 0, hfy: 0, ear: -20, w: -20, ap: 28, open: .8 },
  wave: { y: -.16, sq: -.19, pitch: -8, np: 8, hp: 6, hfy: 0, ear: -22, tail: -26, w: -20, open: .5 },
  blast: { y: -.12, sq: -.16, np: 20, hp: -4, w: -24, wf: 0, ear: -26, as: 84, open: .9, fx: .12, hx: .1 },
  dive: { y: -.13, sq: -.15, pitch: 22, np: 6, w: -34, ear: 12, fy: 0, hfy: 0, tail: 24, ap: 28 },
  pool: { y: -.08, sq: -.13, pitch: 17, np: 32, hp: 14, z: .1, open: 1, ear: -20, tail: 6 },
};
// The same, for who has arms, claws, wings, no feet or one foot.
const PLAN = {
  two: { charge: [{ ap: -44, ae: 30, pitch: 34 }, { ap: 30 }], breath: [{ ap: 74, as: 62, ae: 40, pitch: -22 }, { ap: -30, as: 30, pitch: 26 }], beam: [{ ap: 54, ae: 96, pitch: 24 }, { ap: 88, ae: 6 }], wave: [{ hfy: 0, hz: 0, pitch: -20, y: .06, np: -10, ap: 156, as: 26, ae: 12 }, { pitch: 26, ap: 20 }], pool: [{ ap: 44, ae: 60 }, { ap: -30 }], blast: [{ as: 86, ap: 40 }, { as: 30, ap: 50 }], slam: [{ pitch: -20 }, { pitch: 26 }] },
  bird: { charge: [{ wf: -.6, w: 34, pitch: 30 }, { wf: -.2 }], breath: [{ wf: -.6, w: 40, pitch: -26 }, { w: -20, wf: -.3 }], beam: [{ wf: -.95, w: 44, pitch: 8 }, { wf: -.9, w: 10 }], bolt: [{ wf: -.7, w: 40 }, { wf: -.3, w: -14 }], meteor: [{ wf: -.9, w: 62 }, { wf: -.5 }], wave: [{ hfy: 0, hz: 0, pitch: -12, wf: -.95, w: 70 }, { w: -44, wf: -.6 }], pool: [{ wf: -.5 }, {}] },
  crab: { charge: [{ as: 34, ae: 80, pitch: 10 }, { ap: 60 }], breath: [{ ap: 40, as: 60, ae: 40 }, { ap: 26 }], wave: [{ y: .17, sq: .1, pitch: -27, np: 0, hfy: 0, hz: 0, ap: 138, as: 44, ae: 8 }, { y: -.19, sq: -.17, pitch: 19, ap: 22, as: 20, ae: 20 }], slam: [{ ap: 130, as: 40 }, { ap: 20 }] },
  air: { charge: [{ up: .16, w: 60, wf: -.2, pitch: 26 }, { up: -.04, w: -20, wf: .4 }], breath: [{ up: .12, w: 66, pitch: -30 }, { up: -.02, w: -44, pitch: 14 }], beam: [{ up: -.14, w: -24, pitch: 16 }, { up: .02, w: 26 }], bolt: [{ up: .1, w: 54, pitch: -22, roll: -16 }, { up: -.02, w: -34, pitch: 12, roll: 0 }], tail: [{ up: .06, w: 40, roll: -22 }, { up: 0, w: -20, roll: 16 }], meteor: [{ up: .2, w: 70 }, { up: 0 }], wave: [{ up: .26, w: 58, pitch: -20, np: -12 }, { up: -.08, w: -40, pitch: 16 }], blast: [{ up: .16, w: 70 }, { up: 0 }], pool: [{ up: .14, w: 34 }, { up: 0, w: -20 }], slam: [{}, {}] },
  slug: { charge: [{ sq: -.2 }, { sq: .1 }], bolt: [{ sq: .24, np: -34, ear: 44, z: -.14 }, { sq: -.14, np: 26, ear: -36 }], breath: [{ sq: .28 }, { sq: -.16 }], wave: [{ sq: .28, pitch: -8, np: -24 }, { sq: -.24, np: 14 }], pool: [{ sq: .3 }, { sq: -.16 }] },
};
// What a friend could tell you in one sentence.
const KIND = {
  vonkel: { breath: [{ tail: 78, tailc: 20, pitch: -30, ap: 96, as: 54, ae: 14, np: -16 }, { tail: 30, tailc: 0 }] }, // stands up tall, arms out, flame above its head
  theepo: { blast: [{ sq: .36, w: 84, wf: -.95, hr: 0, np: -26, up: 0 }, { sq: -.2, wf: -.9 }], bolt: [{ yaw: -44, lean: -26, pitch: -14, sq: .14, hr: -20 }, { yaw: 10, lean: 4, hr: 0, pitch: 18 }] }, // swells until its lid stands open; tips over as if it pours
  porsela: { wave: [{}, {}] }, // both claws high above the vase
  zijdra: { bolt: [{ pitch: -44, tail: 40, w: 76 }, { pitch: 16, tail: -10 }] },
  bambas: { slam: [{ ear: 40, pitch: -30, fy: .4 }, { ear: -50 }] },
  mosso: { breath: [{ pitch: -28, np: -36, fz: .17, fy: .05, open: .5, sq: .24, hx: .08 }, { np: 30 }], wave: [{ pitch: 42, hfy: .56, y: .17, np: -44, tail: 74, z: .06 }, { sq: -.24 }] }, // draws its breath in with its whole chest; throws its hind legs up
  vliero: { breath: [{ w: 84, wt: -26, pitch: -46, up: .2, tail: 40, sq: .14 }, { w: -62, wt: 20, pitch: 12, tail: -10 }] }, // hangs upright with its wings wide
  tingel: { blast: [{ pitch: -30, fy: .36, fz: .1, np: -14, hp: 16, sq: .2, hr: 0 }, { np: 30, hp: 22, fy: 0, pitch: 9 }], meteor: [{ np: -52, hp: -34, hr: 24, pitch: -14, y: .08, fy: 0, tail: 40 }, { np: 34, hp: 20, hr: -10 }] }, // up on its hind legs; throws its horns back at the sky
  dakko: { slam: [{ bend: -14, pitch: -40, fy: .5, tail: 30, sq: .16 }, { bend: 12, tail: 34 }] },
  geodor: { wave: [{ pitch: 25, hfy: .3, np: 26, hp: 20, tail: 40 }, { np: 20, hp: 12 }], slam: [{ np: -20, hp: -8, pitch: -36, fy: .46 }, { np: 30, hp: 18 }] },
  lumi: { beam: [{ ap: 50, ae: 118, as: 30, ear: 44, tail: 60, y: -.2, pitch: 30, lid: .7 }, { ap: 96, ae: 0, tail: -14, pitch: -6, wide: .6, lid: 0 }] }, // folds small round the light, then opens
  inkra: { tail: [{ yaw: -64, roll: -34, up: .16, np: -26, ap: 60, as: 40 }, { yaw: 46, roll: 24, up: 0, np: 12 }] },
  kwaki: { pool: [{ sq: .36, np: -26, hp: -16, pitch: -24, ap: 60, as: 70, ae: 30, lid: .5, open: 0, y: .05 }, { sq: -.18, np: 20, ap: 20, lid: 0 }] }, // cheeks and belly full
  zegella: { bolt: [{ sq: .28, np: -42, hp: -16, ear: 56, yaw: -26, twist: -16, pitch: -8 }, { np: 30, ear: -44, sq: -.14, yaw: 6 }] },
  lotil: { tail: [{ yaw: 40, twist: 26, hy: -34, lean: 14, taily: 74, tail: 46, y: -.13, bend: 8 }, { yaw: -44, twist: -24, hy: 20, lean: -10, taily: -72, tail: 24, bend: 0 }] }, // shows you its flank
  snippo: { breath: [{ pitch: -30, np: -36, hr: 30, open: .5, tail: 66, fz: .18, fy: .08, sq: .18 }, { hr: -8, np: 28, tail: 10 }] },
  trommo: { wave: [{ ap: 164, as: 34, ae: 20, pitch: -24, y: .1, sq: .13, np: -20 }, { ap: 26, as: 10, ae: 0, pitch: 28, sq: -.18 }] }, // both arms above its head
  oeli: { beam: [{ w: 58, wf: -1, sq: .16, np: -10, hp: 0, pitch: -14, y: .03, lid: 0, wide: 1, hr: 0 }, { w: 20, wf: -.9, np: 6, wide: .8 }] }, // spreads its wings and only looks
  sleet: { meteor: [{ np: -34, hp: -44, jaw: 18, wf: -.55, w: 30, y: .03, pitch: -6, glow: .8 }, { np: 20, hp: 0, jaw: 0, wf: -.8, w: -26, pitch: 8 }], breath: [{ wf: -1, w: 58, np: -26, hp: 8, pitch: -16, y: .04, glow: 1.2 }, { wf: -.95, w: -44, np: 14, pitch: 18, y: -.04, jaw: 10 }] }, // calls the sky down; its wings become a wall
  lampio: { wave: [{ up: .3, pitch: -30, sq: .16, taily: 50, yaw: -20, w: 70, wf: -.3 }, { up: -.08, taily: -20, yaw: 6, sq: -.14, pitch: 18 }] },
};
const WHOLE = new Set(['spin', 'tip', 'roll', 'lid', 'open', 'glow', 'wide', 'wf']);

export function heavyOf(B, move) {
  if (!LOAD[move]) return null;
  const form = B.body.form, all = form.heavy ||= {}; if (all[move]) return all[move];
  const plan = planOf(B), way = PLAN[plan]?.[move], own = KIND[B.id]?.[move], w = kindOf(B).w, air = plan === 'air';
  const part = (base, i) => ({ ...single(base[move]), ...single(way?.[i] || {}), ...single(own?.[i] || {}) }), c = part(LOAD, 0), h = part(HIT, 1);
  if (move === 'dive') delete c.up; // the rules lift it
  // It goes on too far, then it stands with its head low and one side heavier than the other: come in.
  const tired = single({ np: 21, hp: 11, ear: -22, tail: -12, lean: 7 + 5 * w, open: .7, ...(plan === 'air' ? { up: -.1, w: -14, pitch: 9 } : plan === 'slug' ? { sq: -.1 } : { y: -.1 - .03 * w, pitch: 11, sq: -.04 }), ...(plan === 'two' ? { ap: 16, ae: 14 } : plan === 'bird' ? { wf: -.35, w: -16 } : plan === 'crab' ? { ap: -10, as: 14 } : {}) });
  const names = [...new Set([...Object.keys(c), ...Object.keys(h), ...Object.keys(tired)])], full = (p, k = 1) => Object.fromEntries(names.map(n => [n, (p[n] ?? 0) * (WHOLE.has(n) && k > 1 ? 1 : k)]));
  const C = full(c), H = full(h), keys = [[.05, { wide: .5, ear: 14, ...(move === 'dive' ? {} : { y: air ? 0 : .035 }), np: -9, glow: .2 }, 'out']];
  if (move === 'slam' && !air) keys.push([.2, { ...full({}), y: -.17, sq: -.15, pitch: 9, np: 14, hlz: .04, hrz: .04, alp: -30, arp: -30, glow: .4 }, 'out'], [.44, { ...C, glow: .8 }, 'out'], [.6, { ...C, glow: 1 }], [.76, { ...C, up: .56, hly: .1, hry: .1, hlz: -.12, hrz: -.12, glow: 1.12 }, 'out'], [.88, { ...C, up: .6, hly: .13, hry: .13, hlz: -.12, hrz: -.12, pitch: C.pitch * .4 }, 'io']); // sinks, rears up, stands there, and only then it jumps
  else if (move === 'slam') keys.push([.22, { ...C, up: .3, glow: .4 }, 'out'], [.52, { ...C, up: .62, glow: 1 }, 'out'], [.88, { ...C, up: .62 }]);
  else keys.push([.22, { ...full(c, .8), glow: .5 }, 'out'], [.54, { ...C, glow: 1 }, 'out'], [.88, { ...C, glow: 1.12 }]);
  keys.push([1, { ...H, glow: 1.3, ...(H.wide ? {} : { wide: .2 }) }, 'in']);
  keys.push([1.08, { ...full(h, 1.12), glow: .8 }, 'out'], [1.28, { ...full({}), ...tired, wide: 0, glow: .15 }, 'io'], [1.6, {}, 'io']);
  return all[move] = compile({ dur: 1.6, at: 1, mood: 'keen', blend: .09, keys });
}
