// What a giant shows before each of its blows. The landing and the recovery are its old great moves (echo/beasts/<id>.js); the sign is made here:
// one pose a blow, begun at once, largest a little past half of it, then dead still until it lets go. Every pose has its own outline.
//   staged(id, clips)  the same clips, with the sign of that blow in front of the landing. Without a pose here the clip stays as it was.
import { single } from './view_habits.js';
const FLIP = new Set(['yaw', 'lean', 'hy', 'hr', 'ny', 'nr', 'twist', 'taily', 'x', 'side', 'roll']), SWAP = { fl: 'fr', fr: 'fl', hl: 'hr', hr: 'hl', al: 'ar', ar: 'al' };
export const flip = p => Object.fromEntries(Object.entries(p).map(([k, v]) => { if (FLIP.has(k)) return [k, -v]; const s = k.length === 3 && SWAP[k.slice(0, 2)]; return s ? [s + k[2], k[2] === 'x' ? -v : v] : [k, v]; }));
const GRIP = { // z = weight back above feet that stay where they are
  nian: {
    claw: { pitch: -18, yaw: -20, lean: 13, fry: .62, frz: .24, frx: -.12, frp: 40, np: 8, hy: 18, tail: 40, y: .03 },
    nip: { y: -.15, z: -.18, pitch: 11, np: -20, hp: -20, open: 1.3, tail: 52, fz: .14, sq: -.05 },
    sweep: { pitch: -24, yaw: -42, lean: 22, twist: -12, fry: .8, frz: .02, frx: -.3, frp: 20, hy: 34, np: 4, tail: -30, taily: 30, y: .05 },
    dash: { y: -.17, z: -.17, pitch: 13, np: 28, hp: 16, tail: 54, fz: .16, sq: -.05 },
    horns: { y: -.12, z: -.12, pitch: 23, np: 34, hp: 34, hr: 22, tail: 74, hy: 10, fry: .26, frz: -.14, frp: 40 },
    flare: { y: .04, z: -.12, pitch: -17, np: -30, hp: -26, open: 1.7, wf: .7, sq: .12, fz: .13, tail: -20, glow: 1.6 },
    puff: { y: .03, sq: .17, pitch: -8, np: 26, hp: 24, wf: .35, z: -.06, tail: 20 },
    furnace: { y: -.21, sq: .15, pitch: -12, np: -6, hp: -8, wf: 1.25, open: .3, fx: .17, hx: .13, tail: 30, glow: 2.2 },
    flames: { y: .16, z: -.08, pitch: -45, np: -4, hp: 4, fy: .5, fz: .06, fx: .2, fp: 10, open: 1.6, wf: 1, tail: -20, glow: 1.8 },
    lob: { y: -.12, z: -.12, pitch: -22, np: -44, hp: -34, open: .5, tail: -24, sq: .1, fz: .18, glow: 1 },
    thump: { pitch: -29, y: .1, np: 20, hp: 26, fy: .34, fz: .22, fp: 46, tail: 6, z: -.05 },
    quake: { y: .22, z: -.12, pitch: -56, np: 26, hp: 34, fy: .62, fz: .24, fx: .06, fp: 44, hz: .06, tail: -26, open: .7, glow: .7 },
    pounce: { y: -.23, z: -.12, pitch: -6, np: -12, hp: -14, tail: 62, fz: .1, hz: .08, sq: -.08 },
    rush: { y: -.2, z: -.2, pitch: 17, np: 34, hp: 20, tail: 20, taily: 26, fz: .18, fx: .06, open: .6 },
    embers: { y: .1, z: -.1, pitch: -34, np: -34, hp: -30, open: 1.7, wf: 1.3, sq: .16, fy: .3, fz: .3, fx: .22, tail: -44, glow: 2.4 },
    bite: { y: -.1, z: -.24, pitch: -10, np: -30, hp: -10, open: 1.8, hr: 24, tail: 40, fz: .2 },
  },
  krakel: {
    claw: { yaw: -28, twist: -22, bend: -20, lean: -10, np: 12, hy: -14, earo: -54, open: .7, arp: -96, alp: 20 },
    nip: { z: -.16, pitch: -16, bend: -34, np: 40, hp: 12, earo: -44, open: 1.3, sq: .06 },
    dash: { z: -.2, y: -.1, pitch: 22, bend: 18, np: -30, hp: -16, earo: 26, sq: -.12, alp: -40, arp: 40 },
    sweep: { yaw: 50, twist: 34, lean: 16, bend: -10, taily: -30, tail: 16, hy: -30, earo: -20, alp: 60 },
    rush: { z: -.24, y: -.06, pitch: 12, bend: 40, np: -34, hp: -34, earo: -50, open: 1.2 },
    ripple: { y: -.12, sq: -.18, bend: 28, np: 24, hp: 26, earo: 24, tail: 14 },
    thump: { pitch: -18, bend: -36, np: 24, hp: 30, y: .05, earo: -14, alp: -30, arp: 30 },
    tremor: { sq: .14, pitch: -8, bend: -22, np: 30, hp: 40, alp: 120, arp: -120, earo: 20, y: .04 },
    quake: { y: .16, sq: .1, pitch: -30, bend: -58, np: 22, hp: 46, earo: -34, open: .5 },
    crush: { y: .12, pitch: -20, bend: -36, lean: 26, twist: 24, yaw: 14, np: 10, hp: 34, hr: -20, earo: -50, open: 1.2 },
    lob: { bend: -26, pitch: -14, np: -36, hp: -44, open: .7, earo: -10, z: -.08 },
    spit: { sq: .19, bend: 8, np: 30, hp: 26, earo: 34, z: -.12, open: 0 },
    hail: { bend: -30, pitch: -22, np: -34, hp: -40, alp: 104, arp: -104, open: 1.6, earo: -56, sq: .12, y: .07 },
    poison: { y: -.08, sq: .22, bend: 30, pitch: 4, np: -20, hp: -40, alp: 84, arp: -84, open: 1.3, earo: -50 },
  },
  diepbek: {
    nip: { z: -.2, pitch: 14, hp: 12, open: 1, as: 34, ap: -20, tail: 22 },
    claw: { yaw: -44, lean: 26, als: 72, ars: -34, open: -.6, y: .05, taily: 24 },
    puff: { sq: .22, pitch: -6, hp: 12, open: -1.1, as: 50, y: -.04, tail: 10 },
    spit: { pitch: -28, hp: -18, open: .5, as: -10, tail: 30, wf: .8, z: -.12 },
    dart: { pitch: -16, hp: -12, open: 1.1, wf: 1.2, as: 72, sq: .15, y: .06 },
    lashes: { yaw: 64, twist: 18, lean: 20, taily: 44, tail: 10, als: 20, ars: 66, open: -.5 },
    scythe: { yaw: -60, lean: 40, als: 96, ars: -40, y: .1, taily: 34, open: .4 },
    tide: { up: .16, pitch: -32, bend: -30, hp: -10, as: 74, sq: .08, open: -.7, tail: -22 },
    flood: { y: -.16, sq: .2, pitch: 14, hp: 10, as: 78, open: -1.1, tail: 34, wf: .8 },
    ripple: { y: -.14, sq: -.16, pitch: 16, as: -34, tail: 46, hp: 8, open: -.8 },
    thump: { up: .14, pitch: -16, bend: -22, as: 56, open: .5, tail: -16 },
    crush: { up: .2, lean: 32, yaw: 20, pitch: -24, als: 80, ars: 30, open: .9, tail: -20 },
    dash: { z: -.26, y: -.06, open: -1.1, as: -30, sq: -.12, tail: 34, pitch: 10 },
    rush: { z: -.3, open: 1.1, pitch: -18, bend: -14, as: -20, hp: -14, tail: 44, wf: .5 },
    pounce: { y: -.18, pitch: -20, as: 70, open: .6, tail: 40, sq: -.12 },
  },
  holle: {
    claw: { sq: .17, up: .06, twist: 36, yaw: -22, pitch: -20, alp: 156, als: 60, ale: 16, arp: 10, ars: 34, hp: 8 },
    scythe: { sq: .17, up: .06, twist: 54, yaw: 34, lean: 18, pitch: -23, arp: 96, ars: 96, are: 4, alp: 70, als: -10, ale: 30, tail: -18, hy: -30 },
    line: { sq: .17, up: .06, alp: 180, als: 6, ale: 2, arp: -26, ars: 24, pitch: -14, hp: 12, twist: 14, y: .06 },
    ray: { sq: .17, up: .06, ap: 96, as: 6, ae: 2, pitch: -38, np: 18, z: -.12, wf: .7, hp: 10, glow: 1.4 },
    shove: { sq: -.2, ap: 84, as: 4, ae: 118, pitch: -32, z: -.16, hp: 16 },
    quake: { sq: .17, up: .06, ap: 178, as: 20, ae: 8, pitch: -41, y: .17, hp: 26,  },
    spit: { sq: -.2, ap: 60, as: 26, ae: 124, pitch: 38, bend: 14, hp: 24, y: -.1 },
    lance: { sq: .17, up: .06, twist: -38, yaw: 26, arp: 150, ars: 70, are: 80, alp: 96, als: 14, ale: 2, pitch: -23, z: -.1, hy: -20 },
    void: { sq: .17, up: .06, as: 100, ap: 0, ae: 4, wf: 1.2, pitch: -12, hp: -20, y: .1, open: 1.4, glow: 1.8 },
    crush: { sq: .17, up: .06, ap: 160, as: 84, ae: 24, pitch: -29, y: .12, lean: 16, wf: .3, hp: 20, hr: -14 },
    dash: { sq: -.2, pitch: 58, ap: -64, as: 24, ae: 4, z: -.16, hp: -34, y: -.06, tail: 24 },
    lob: { sq: .17, up: .06, arp: 176, ars: 50, are: 60, alp: 26, als: 50, ale: 10, pitch: -38, hp: -24, twist: 22 },
    orbit: { sq: .17, up: .06, alp: 172, als: 24, ale: 6, arp: -30, ars: 86, are: 4, twist: -28, hp: -18, y: .08, wf: .4 },
    thump: { sq: .17, up: .06, ap: 146, as: 4, ae: 84, pitch: -26, hp: 18, y: .06 },
  },
};
for (const id in GRIP) { const G = GRIP[id]; if (G.claw) G.back = flip(G.claw); }
GRIP.krakel.scythe = flip(GRIP.krakel.sweep); GRIP.nian.scythe = flip(GRIP.nian.sweep); GRIP.nian.plunge = GRIP.nian.leap = GRIP.nian.over = GRIP.nian.pounce; GRIP.nian.shove = GRIP.nian.dash; GRIP.diepbek.plunge = GRIP.diepbek.pounce;
// Where the old great move has no word for the moment of the blow itself.
const LANDS = {
  nian: { lob: { pitch: 12, np: 26, hp: 8, open: 1.6, z: .1, y: -.05, tail: 20 }, furnace: { wf: 1, open: 1.7, sq: -.06, np: -18, hp: -14, y: -.05, glow: 2.4 }, flames: { pitch: 8, fy: 0, np: 10, open: 1.8, wf: 1, y: -.08 }, puff: { pitch: 4, np: 4, hp: -12, open: 1.6, z: .1, sq: -.05 } },
  krakel: { lob: { bend: 22, np: 20, hp: -14, open: 1.5, pitch: 8 } },
  holle: { lob: { arp: 70, ars: 4, are: 4, pitch: 16, twist: -20, hp: -6, open: 1 }, spit: { ap: 92, as: 20, ae: 4, pitch: 10, open: 1.6, z: .1 }, line: { alp: 66, als: 0, ale: 2, pitch: 24, twist: -16, open: 1 }, lance: { arp: 92, ars: -6, are: 2, twist: 30, yaw: -10, pitch: 20, open: 1 } },
};
const START = { nian: { y: -.05, np: -8, sq: .02 }, krakel: { np: -10, earo: -16 }, diepbek: { open: .3, y: .03 }, holle: { hp: 10, as: 12 } };

export function staged(id, clips) {
  const G = GRIP[id]; if (!G) return clips; const out = {};
  for (const move in clips) {
    const clip = clips[move], load = G[move] && single(G[move]); if (!load) { out[move] = clip; continue; }
    const after = clip.keys.filter(k => k[0] >= .999).map(([t, p, e]) => [t, single(p), e]), before = clip.keys.filter(k => k[0] < .999).map(([t, p, e]) => [t, single(p), e]), high = Math.max(0, ...before.map(k => k[1].up || 0)), air = move === 'pounce' || move === 'plunge' || move === 'over' || move === 'leap';
    const pose = (k, more = {}) => ({ ...Object.fromEntries(Object.entries(load).map(([n, v]) => [n, v * k])), ...more }), last = {}; for (const [, p] of before) Object.assign(last, p);
    if (after[0][0] > 1.001) after.unshift([1, { ...last }]); // its largest moment came a little early: now it falls together with the blow
    const hit = Object.assign(after[0][1], single(LANDS[id]?.[move] || {}));
    for (const n in last) if (!(n in load) && !(n in hit)) hit[n] = n === 'up' ? 0 : last[n];
    for (const n in load) if (!(n in hit)) hit[n] = 0;
    for (const [, p] of after) for (const n in p) hit[n] ??= 0;
    if (!('glow' in load)) load.glow = .8; hit.glow ??= 1.2;
    const keys = [[.05, START[id], 'out'], [.2, pose(.82), 'out'], [.52, pose(1), 'out']];
    if (air && high) keys.push([.62, pose(1)], [.72, pose(.4, { y: .05, up: high * .8, fly: .2, fry: .2 }), 'out'], [.88, { up: high }, 'out']); else keys.push([.88, pose(1)]);
    if (air && high) hit.up = 0; if (air) { hit.fly ??= 0; hit.fry ??= 0; }
    for (const n in hit) if (!(n in load)) keys.at(-1)[1][n] ??= 0; // what only the blow uses waits for it
    for (const n in START[id]) if (!(n in load)) { keys[1][1][n] = 0; if (!(n in hit)) hit[n] = 0; }
    out[move] = { ...clip, tracks: undefined, blend: .1, keys: [...keys, [after[0][0], hit, 'in'], ...after.slice(1)] };
  }
  return out;
}
