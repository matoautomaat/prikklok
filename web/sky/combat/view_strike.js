// STRIKES: the plain blow of an animal, the one without a red mark that simply lands when you are near: how its body does it, and the small mark where it
// touches you. Clearly less than an ability: no ring, no glint before it, nothing on the ground. Only looks: when it lands is decided by the rules.
//   strikeOf(e) -> { kind, t, wind, back, side, key } or null: the one place that knows how the rules tell it (e.cue with plain: true, or a friend's e.strike in echo/mates_foes.js)
//   strikeClip(B, kind, left)   its pose; contact is at WIND, in seconds     strikeAt(s)   where the clip stands at that moment
//   createStrikes({ ink, bone, right, up }) -> { shot(e, B, you, seconds, reach), land(B, e, kind, you, left) -> where, draw(dt), clear() }
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import { single } from './view_habits.js';
import { kindOf as natureOf, mirror, planOf } from './view_moves.js';

const { sin, cos, PI, min, max, hypot } = Math, TAU = PI * 2;
export const WIND = .25, KINDS = ['bite', 'claw', 'butt', 'peck', 'slap', 'shot'];
// What suits each of them.
export const KIND_OF = {
  vonkel: 'bite', theepo: 'shot', porsela: 'claw', zijdra: 'shot', bambas: 'claw', mosso: 'claw', vliero: 'peck', tingel: 'shot', dakko: 'claw', geodor: 'butt',
  lumi: 'bite', inkra: 'bite', kwaki: 'butt', zegella: 'butt', lotil: 'shot', snippo: 'bite', trommo: 'slap', oeli: 'shot', sleet: 'peck', lampio: 'shot',
  wickimp: 'claw', wickblister: 'butt', wickcantor: 'shot', wickslag: 'butt', wicktoller: 'slap', wicklamp: 'shot', wickpurse: 'slap', wickwarden: 'butt', wicktwin: 'slap', wickkite: 'claw',
};
// How a kind strikes: far off it shoots, whatever it is; one that only shoots and stands close gives a slap.
export const kindFor = (e, far) => far ? 'shot' : KIND_OF[e?.species] === 'shot' ? 'slap' : KIND_OF[e?.species] || 'bite';
export const FLIGHT = .26; // seconds a shot is on its way: it leaves so long before the rules let it land
const boltOf = q => q?.move === 'bolt', turnOf = e => (e.sequence || 0) & 1 ? 1 : -1; // left and right in turn
export function strikeOf(e) {
  if (!e || !(e.hp > 0) || e.stun > 0 || e.broken > 0) return null; const q = e.cue;
  if (q) return q.plain ? { kind: kindFor(e, boltOf(q)), t: q.t, wind: max(.12, q.duration - (boltOf(q) ? FLIGHT : 0)), back: .35, side: turnOf(e), key: q } : null; // your own fight: rt_plain.js, rt_demons.js
  const s = e.strike; return s ? { kind: KINDS.includes(s.kind) ? s.kind : kindFor(e), t: s.t || 0, wind: s.wind || WIND, back: s.back || .35, side: s.side || 1, key: s } : null; // a friend's
}
// The event 'hurt' of a plain blow -> what touched you, and with which side.
export const struckBy = v => ({ kind: kindFor(v.from, !!v.shape?.projectile), side: turnOf(v.from || {}) });
// The rules forget a blow the moment it lands; its body still has to go back. Broken off before that: nothing more.
export function afterOf(last, e, dt) {
  if (!last || e.cue || !(e.hp > 0) || e.stun > 0 || e.broken > 0 || last.t < last.wind - .15) return null; const t = max(last.t, last.wind) + dt; return t > last.wind + last.back ? null : { ...last, t };
}
export const strikeAt = s => s.t < s.wind ? s.t / s.wind * WIND : WIND + s.t - s.wind;

// ---- the poses, for its right side. c: it draws back, m: on its way (feet off the ground: it steps, it does not slide), h: it touches you, f: a tenth of a second later.
const BASE = {
  bite: { c: { fwd: -.1, y: -.07, sq: -.07, pitch: -5, np: -22, hp: -8, open: .5, ear: -24, tail: 14, hr: 9 }, m: { up: .05, fy: .1, fz: .1, open: 1.1, np: 8, sq: .08 }, h: { fwd: .06, y: -.05, pitch: 9, np: 24, hp: -6, open: 0, hr: -10, sq: .04, fz: .1 }, f: { np: 14, pitch: 3, hr: 12, hp: 8, fwd: -.02, fz: .04 } },
  claw: { c: { pitch: -11, twist: -22, yaw: -14, lean: -8, np: -4, hy: 12, ear: -18, taily: 18, fry: .34, frz: -.06, frp: 40, arp: 96, ars: 52, are: 50, y: .02 }, m: { up: .03, frp: 0, fry: .36, frz: .14 }, h: { twist: 24, yaw: 16, lean: 10, pitch: 8, np: 8, hy: -10, fwd: .05, y: -.05, fry: .1, frz: .3, frx: .2, frp: -22, arp: 58, ars: -14, are: 8, taily: -18, open: .4 }, f: { twist: 17, yaw: 10, fry: 0, frz: .18, frx: .14, frp: 0, arp: 26, ars: -18, are: 10 } },
  butt: { c: { fwd: -.13, y: -.08, sq: -.06, pitch: 5, np: 20, hp: 16, ear: -28, tail: 12 }, m: { up: .03, fy: .1, np: 32, hp: 24, pitch: 11, fz: .08 }, h: { fwd: .08, y: -.03, pitch: 6, np: 26, hp: 22, sq: .06, fz: .12, tail: -8 }, f: { fwd: 0, np: -10, hp: -8, pitch: -6, sq: -.03, fz: .06 } },
  peck: { c: { fwd: -.06, np: -30, hp: 14, pitch: -10, y: .02, w: 12 }, m: { np: 6 }, h: { fwd: .1, np: 34, hp: -8, pitch: 17, y: -.05, open: .2, w: -10 }, f: { np: 6, hp: 6, pitch: 3, open: 0 } },
  slap: { c: { twist: -26, yaw: -18, lean: -8, pitch: -6, arp: 60, ars: 84, are: 26, y: .03, hy: 14, fry: .3, frz: -.04, frx: -.12 }, m: { up: .03 }, h: { twist: 30, yaw: 20, lean: 8, pitch: 5, arp: 66, ars: -20, are: 0, fry: .14, frz: .28, frx: .24, hy: -12, y: -.04, fwd: .04 }, f: { twist: 22, yaw: 12, arp: 34, ars: -26, fry: 0, frx: .1, frz: .14 } },
  shot: { c: { np: -22, hp: -10, pitch: -9, sq: .08, fwd: -.05, ear: 14, glow: .5 }, m: { np: 0 }, h: { np: 18, hp: 2, pitch: 8, open: .9, fwd: .07, sq: -.07, ear: -20, glow: 1 }, f: { np: -5, fwd: -.05, pitch: -4, open: .2, glow: .2 } },
};
const PLAN = {
  two: { bite: { c: { ap: 26, ae: 50 }, h: { ap: 46, ae: 20 }, f: { ap: 20 } }, butt: { c: { bend: 14, ap: -24, ae: 40 }, m: { bend: 24 }, h: { bend: 22, ap: -34 } }, shot: { c: { ap: 26, ae: 60 }, h: { ap: 56, ae: 14 } } },
  bird: { claw: { c: { up: .16, hry: .2, hrz: 0, hrp: 24, w: 40, wf: -.7, pitch: -18, fry: 0, frz: 0 }, m: { up: .2 }, h: { up: .06, hry: .22, hrz: .34, hrp: -36, w: -18, wf: -.7, pitch: -20 }, f: { up: 0, hry: 0, hrz: .06, hrp: 0, wf: 0, w: 4, pitch: 0 } }, bite: { h: { np: 32 } }, slap: { c: { wf: -.8, w: 46 }, h: { wf: -.9, w: -36 }, f: { wf: 0, w: 0 } } },
  crab: { claw: { c: { arp: 70, ars: 56, are: 46, alp: 14, als: 20, ale: 60, pitch: -8, np: 0 }, h: { arp: 74, ars: -18, are: 0, pitch: 7, fwd: .08 }, f: { arp: 40, ars: -10, are: 40 } } },
  air: { bite: { c: { fwd: -.18, up: .06, w: 26 }, m: { up: .02 }, h: { fwd: .1, up: -.02, w: -22 }, f: { w: 6, up: 0 } }, peck: { c: { fwd: -.2, up: .14, w: 44, pitch: -16 }, m: { up: .06, w: 0, pitch: 16 }, h: { fwd: .1, up: 0, w: -30, pitch: 20 }, f: { fwd: -.08, up: .08, w: 34, pitch: -12 } }, slap: { c: { yaw: -44, up: .06, roll: -10, w: 26 }, m: { up: .03 }, h: { yaw: 38, up: 0, roll: 12, w: -16, fwd: .08 }, f: { yaw: 22, roll: 4, w: 0 } }, claw: { c: { up: .12, w: 40, yaw: -20 }, h: { up: 0, w: -26, yaw: 20 }, f: { w: 8 } }, shot: { c: { w: 26, up: .05 }, h: { w: -22, up: 0 }, f: { w: 6 } }, butt: { c: { up: .06, w: 24 }, h: { up: 0, w: -20 } } },
  slug: { butt: { c: { sq: -.14, np: -20, hp: 4, z: -.06, ear: 20, pitch: -4 }, m: { sq: .08, np: 10, hp: 8, ear: -30 }, h: { sq: .1, z: .12, np: 26, hp: 6, ear: -36 }, f: { sq: -.05, z: .03, np: 6, ear: -10 } }, bite: { c: { sq: -.12, z: -.05 }, h: { sq: .1, z: .12 } } },
};
// What makes one kind itself. The demons name their own arms.
const KIND = {
  vonkel: { bite: { c: { tail: 30, glow: .5 }, h: { tail: 24, glow: .9 } } },
  porsela: { claw: { c: { arp: 104, ars: 62, are: 58, twist: -14, up: .02 }, h: { arp: 96, ars: -16, are: 0, y: .03, pitch: -4, twist: 16 }, f: { arp: 88, ars: -6, are: 46, twist: 10 } } }, // the big claw reaches out and shuts
  bambas: { claw: { c: { ear: -34, y: -.06 }, m: { up: .1 }, h: { ear: 20, pitch: 12 } } },
  mosso: { claw: { c: { pitch: -24, fry: .46, up: 0, np: 6, open: .3 }, m: { up: 0, fry: .5, pitch: -20 }, h: { pitch: 6, frz: .26, fry: .14, sq: -.05, y: -.03 }, f: { sq: -.08, y: -.08 } } }, // it comes up a little and lets its weight fall
  lumi: { bite: { c: { ap: 40, ae: 80, ear: -40 }, h: { np: 14, ap: 60 } } },
  inkra: { bite: { c: { np: -34, hp: 18, fwd: -.18, roll: 9 }, h: { np: 32, hp: 10, up: -.08, pitch: 22 }, f: { np: 8, pitch: 4 } } },
  kwaki: { butt: { c: { y: -.12, sq: -.13, np: 6, hp: 6, pitch: 0 }, m: { up: .1, sq: .1, np: 4, hp: 6, pitch: -6, hz: -.12 }, h: { up: .03, sq: .05, np: 10, hp: 8, pitch: -4, hz: -.08 }, f: { up: 0, sq: -.12, np: -4, y: -.05, hz: 0 } } }, // the frog throws its belly and its bowl against you
  snippo: { bite: { c: { hr: 20, np: -30, open: .9 }, h: { hr: -12, up: .03 }, f: { hr: 18 } } },
  sleet: { peck: { c: { np: -34, hp: 24, wf: -.3, w: 12 }, h: { np: 27, hp: 0, pitch: 12, y: -.02, open: 0 }, f: { np: -4, wf: 0, w: 0 } } },
  zegella: { butt: { m: { np: 4 }, h: { np: 12, z: .1 } } },
  geodor: { butt: { c: { fry: .1, frp: 24, np: 24 }, m: { fry: .14, np: 34 }, h: { np: 34, hp: 26 }, f: { np: -8, hp: -10 } } },
  trommo: { slap: { c: { bend: -4 }, h: { are: 6 } } },
  wickimp: { claw: { c: { bend: -12, arp: 128, are: 30 }, h: { bend: 30, arp: 44, up: 0 }, f: { bend: 26 } } }, wickkite: { claw: { c: { up: .2, hz: .1 }, h: { up: -.1, hz: .26, hfy: .08, spin: 0 }, f: { hz: 0, hfy: 0 } } },
  wicktoller: { slap: { h: { arp: 46, are: 4, bend: 34, up: -.06 }, f: { arp: 30, bend: 26 } } }, // it is twice your height: down on you
  wickslag: { butt: { c: { bend: 26 }, m: { bend: 34, np: 14 }, h: { bend: 10, np: -8, hp: -12, pitch: 6 } } }, wickcantor: { shot: { c: { alp: 60, arp: 60, bend: -8 }, h: { ap: 88, ae: 0, bend: 10 } } }, wicklamp: { shot: { c: { arp: 70, are: 70, twist: -12 }, h: { arp: 92, are: 0, twist: 12 }, f: { arp: 60 } } },
};
// How far the part that touches you comes in front of its middle at the contact, in metres (young, grown): measured on the drawn body, art/sky/beasts/strikes.cjs ... reach.
export const REACH = {
  vonkel: [0.67, 0.77], porsela: [0.56, 1.28], bambas: [0.9, 0.82], mosso: [0.59, 1.1], vliero: [0.44, 0.68], dakko: [0.59, 1.06], geodor: [0.8, 1.24], lumi: [0.43, 0.52], inkra: [0.82, 1.23], kwaki: [0.49, 0.83], zegella: [0.74, 1.12], snippo: [0.58, 0.99], trommo: [0.42, 0.95], sleet: [0.66, 1.67],
  wickimp: [1.08, 0.37], wickblister: [2.05, 0.55], wickslag: [1.77, 0.86], wicktoller: [2.43, 0.79], wickpurse: [1.04, 0.37], wickwarden: [1.91, 0.89], wicktwin: [1.73, 0.83], wickkite: [0.95, 1.06],
};
const front = (B, kind) => (KIND_OF[B.id] === kind && REACH[B.id]?.[B.stage] ? REACH[B.id][B.stage] * B.size / B.tall : B.r * (B.size / B.tall) * 1.1);
// What it still has to step to reach your side from there; below nothing: it stands so close that it leans back.
export const stepOf = (B, kind, far) => max(-.3, min(1.2, far - .2 - front(B, kind)));
const GAIN = { c: 1.25, m: 1.1, h: 1.2, f: 1 }, WHOLE = new Set(['open', 'glow', 'lid', 'wide', 'wf', 'spin', 'roll']);
export function strikeClip(B, kind, left = false) {
  const form = B.body.form, known = form.strikes ||= {}, key = kind + (left ? 'l' : 'r'); if (known[key]) return known[key];
  const plan = PLAN[planOf(B)]?.[kind], own = KIND[B.id]?.[kind], { k, w } = natureOf(B), legs = form.rig.legs.length > 0;
  const part = n => { const p = { ...single(BASE[kind][n] || {}), ...single(plan?.[n] || {}), ...single(own?.[n] || {}) }; for (const c in p) if (!WHOLE.has(c)) p[c] *= k * GAIN[n]; return left ? mirror(p) : p; };
  const c = part('c'), m = part('m'), h = part('h'), f = part('f'), names = new Set([c, m, h, f].flatMap(Object.keys)), full = p => { const o = {}; for (const n of names) o[n] = p[n] ?? 0; return o; };
  const half = {}; for (const n of names) half[n] = (c[n] || 0) * .8;
  // A heavy one gathers longer and stays longer in it; a light one is gone at once.
  const keys = [[.09, half, 'out'], [WIND - .075, full(c), 'io'], [WIND - .032, { ...full(c), ...m }, 'in'], [WIND, full(h), 'out'], [WIND + .035 + .04 * w, full(h)], [WIND + .12 + .05 * w, full(f), 'out']], dur = WIND + .34 + .14 * w, end = {};
  for (const n of names) end[n] = ['spin', 'roll', 'tip'].includes(n) ? 360 * Math.round((f[n] || 0) / 360) : 0; keys.push([dur, end, 'io']);
  return known[key] = compile({ dur, at: WIND, mood: 'keen', blend: legs ? .06 : .08, keys });
}

// ---- how far its body comes to you: from where the rules have it to your side, there at the contact, back in its recovery (view_moves.js, reach).
export const lungeAt = s => { if (s.kind === 'shot') return 0; const t = strikeAt(s); return t < WIND - .1 ? 0 : t < WIND ? ((t - WIND + .1) / .1) ** 1.6 : t < WIND + .1 ? 1 : max(0, 1 - (t - WIND - .1) / .26); };

// ---- what flies: [colour, colour of its edge, shape, size]
export const FLIES = {
  theepo: [0xd98a3a, 0xfff0c8, 'drop', .13], zijdra: [0xbfeef0, 0xffffff, 'ball', .13], tingel: [0xffd76a, 0xfffbe0, 'ring', .15], oeli: [0xc9b6ea, 0xffffff, 'leaf', .16], lotil: [0x9fcf6a, 0xf4ffd8, 'leaf', .16], lampio: [0xffb35c, 0xfff4cf, 'ball', .12],
  wickcantor: [0x9a68dc, 0xeadcff, 'ball', .15], wicklamp: [0x8ddc6a, 0xf0ffe0, 'ball', .15],
};
const FLY = [0xf2dfb0, 0xffffff, 'ball', .12], BONE = 0xfff3d8, DUST = 0xdcc7a0, LIFE = { bite: .17, claw: .19, butt: .2, peck: .13, slap: .18, shot: .19 };
const HEAD = ['head', 'neck', 'chest', 'hips'], paw = s => ['f' + s + '3', 'p' + s + '3', 'a' + s + '3', 'f' + s + '2', 'p' + s + '2', 'a' + s + '2', 'w' + s + '2', 'head', 'chest'];

export function createStrikes({ ink, bone, right, up, lens = null }) { // lens: the camera; from far the mark is drawn a little larger, so a phone shows it too
  const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), hits = Array.from({ length: 6 }, () => ({ left: 0, at: V() })), shots = Array.from({ length: 6 }, () => ({ left: 0, from: V(), pos: V(), old: V() })); let next = 0, fly = 0, age = 0;
  // The part of it that touches you, as it is now.
  function limb(out, B, kind, left) {
    const s = left ? 'l' : 'r', p = planOf(B); if (kind === 'claw' || kind === 'slap' && p !== 'air') return bone(out, B, ...(p === 'bird' ? ['h' + s + '3', 'h' + s + '2'] : []), ...paw(s));
    if (kind === 'slap') return bone(out, B, 'tail2', 'b4', 'b3', 'wr2', 'chest'); return bone(out, B, ...HEAD);
  }
  // On your body, on the side it came from, as high as what touched you: from your shin to your shoulder.
  function land(B, e, kind, you, left = false) {
    const h = hits[next++ % hits.length], y = you.y || 0; if (B?.body) limb(a, B, kind, left); else a.set(e.x, (e.y || 0) + .6, e.z);
    let x = a.x - you.x, z = a.z - you.z, l = hypot(x, z); if (l < .12) { x = e.x - you.x; z = e.z - you.z; l = hypot(x, z) || 1; }
    h.at.set(you.x + x / l * .3, min(y + 1.35, max(y + .38, a.y)), you.z + z / l * .3); const R = right(), side = h.at.x * R.x + h.at.z * R.z - you.x * R.x - you.z * R.z; if (Math.abs(side) < .24) h.at.addScaledVector(R, (side || (left ? -.01 : .01)) > 0 ? .24 - side : -.24 - side); /* straight before you your own back would hide it: then beside your ribs */ Object.assign(h, { left: 1, kind, turn: left ? -1 : 1, col: kind === 'shot' ? FLIES[e.species] || FLY : null, size: min(1.25, max(.85, .75 + (B?.h || .8) * .25)) * (lens ? min(2, max(1, lens.position.distanceTo(h.at) / 4.2)) : 1) });
    return h.at;
  }
  function shot(e, B, you, time, reach = 99) { const s = shots[fly++ % shots.length]; if (B?.body) { bone(s.from, B, ...HEAD); const h = B.root.rotation.y; s.from.x += sin(h) * B.r * .5; s.from.z += cos(h) * B.r * .5; } else s.from.set(e.x, (e.y || 0) + .7, e.z); s.old.copy(s.from); Object.assign(s, { left: 1, t: -1, time: max(.08, time), you, look: FLIES[e.species] || FLY, reach }); }
  // A piece of a circle seen from the lens, thick in the middle.
  function bow(at, r, from, to, w, col, alpha, flat = 1) {
    const R = right(), U = up(), n = 5; let ox, oy; for (let i = 0; i <= n; i++) { const t = from + (to - from) * i / n, x = cos(t) * r, y = sin(t) * r * flat; if (i) { b.copy(at).addScaledVector(R, ox).addScaledVector(U, oy); c.copy(at).addScaledVector(R, x).addScaledVector(U, y); ink.stroke(b, c, w * sin(PI * (i - .5) / n), col, alpha, 1); } ox = x; oy = y; }
  }
  const ray = (at, t, r0, r1, w, col, alpha, flat = 1) => { const R = right(), U = up(); b.copy(at).addScaledVector(R, cos(t) * r0).addScaledVector(U, sin(t) * r0 * flat); c.copy(at).addScaledVector(R, cos(t) * r1).addScaledVector(U, sin(t) * r1 * flat); ink.stroke(b, c, w, col, alpha, .08); };
  function mark(h) {
    const u = 1 - h.left, o = min(1, h.left * 2.2), q = h.size, p = h.at;
    switch (h.kind) {
      case 'bite': { const g = .15 * (1 - min(1, u * 2.6)) * q; // two rows of teeth that close
        for (const s of [1, -1]) { d.copy(p).addScaledVector(up(), s * g); bow(d, .15 * q, s > 0 ? PI * .08 : -PI * .92, s > 0 ? PI * .92 : -PI * .08, .045 * q, BONE, o, .55); for (let i = -1; i <= 1; i++) { const t = PI / 2 * s + i * .62; b.copy(d).addScaledVector(right(), cos(t) * .14 * q).addScaledVector(up(), sin(t) * .08 * q); c.copy(b).addScaledVector(up(), -s * .085 * q); ink.stroke(b, c, .05 * q, 0xffffff, o, .05); } } break; }
      case 'claw': { const t = min(1, u * 3 + .3), f = h.turn; for (let i = -1; i <= 1; i++) { const x = i * .085 * q, l = (i ? .15 : .19) * q; b.copy(p).addScaledVector(right(), x + f * l * .6).addScaledVector(up(), l); c.copy(p).addScaledVector(right(), x + f * l * .6 - f * 1.2 * l * t).addScaledVector(up(), l - 2 * l * t); ink.stroke(c, b, .05 * q * h.left + .012, i ? BONE : 0xffffff, o, .1); } break; }
      case 'butt': { const r = (.07 + .17 * (1 - (1 - u) ** 2)) * q; bow(p, r, 0, PI, .06 * q * h.left + .01, DUST, .9 * o); bow(p, r, PI, TAU, .06 * q * h.left + .01, DUST, .9 * o); for (let i = 0; i < 5; i++) ray(p, .3 + i * TAU / 5, r * 1.15, r * 1.15 + .09 * q * h.left, .05 * q, BONE, o); break; }
      case 'peck': for (let i = 0; i < 4; i++) ray(p, PI / 4 + i * PI / 2, .01, (.09 + .1 * u) * q, .055 * q, 0xffffff, o); break;
      case 'slap': { const f = h.turn, r = (.1 + .13 * u) * q; for (let i = 0; i < 3; i++) bow(p, r + i * .055 * q, f > 0 ? PI * .72 : -PI * .28, f > 0 ? PI * 1.28 : PI * .28, (.05 - i * .012) * q, i ? DUST : BONE, o * (1 - i * .22)); break; }
      default: { const [col, edge] = h.col || FLY; for (let i = 0; i < 6; i++) ray(p, .4 + i * TAU / 6, (.04 + .1 * u) * q, (.1 + .17 * u) * q, .055 * q * h.left + .012, i % 2 ? edge : col, o); }
    }
  }
  function flying(s, dt) {
    s.t = s.t < 0 ? 0 : s.t + dt; /* its first picture is where it leaves */ const u = min(1, s.t / s.time), [col, edge, shape, r] = s.look; a.set(s.you.x, (s.you.y || 0) + .95, s.you.z); const l = s.from.distanceTo(a) || 1; a.lerp(s.from, max(.28 / l, 1 - s.reach / l)); /* out of its reach it falls short of you */ s.pos.lerpVectors(s.from, a, u); s.pos.y += sin(u * PI) * min(.45, l * .06);
    d.copy(s.pos).sub(a.lerpVectors(s.from, a, max(0, u - .22))); if (u > .04) { b.copy(s.pos).sub(d); b.y -= .03; ink.stroke(s.pos, b, r * 1.1, col, .5, .02); }
    if (shape === 'ring') { bow(s.pos, r, 0, PI, .07, col, 1); bow(s.pos, r, PI, TAU, .07, col, 1); for (let i = 0; i < 4; i++) ray(s.pos, age * 7 + i * PI / 2, 0, r * .7, .05, edge, 1); }
    else if (shape === 'leaf') { const t = age * 13; ray(s.pos, t, 0, r * 1.3, .12, col, 1); ray(s.pos, t + PI, 0, r * 1.3, .12, col, 1); ray(s.pos, t, 0, r, .04, edge, 1); ray(s.pos, t + PI, 0, r, .04, edge, 1); }
    else { b.copy(s.pos).addScaledVector(up(), -r); c.copy(s.pos).addScaledVector(up(), r); disc(s.pos, r, col, 1); a.copy(s.pos).addScaledVector(up(), r * .25).addScaledVector(right(), -r * .2); disc(a, r * .5, edge, 1); }
    if (u >= 1) s.left = 0;
  }
  function disc(at, r, col, o) { const R = right(), U = up(); for (let i = 0; i < 4; i++) { const t = i * PI / 4, t2 = t + PI / 4, y1 = cos(t) * r, y2 = cos(t2) * r, x1 = sin(t) * r, x2 = sin(t2) * r; q1.copy(at).addScaledVector(R, -x1).addScaledVector(U, y1); q2.copy(at).addScaledVector(R, x1).addScaledVector(U, y1); q3.copy(at).addScaledVector(R, x2).addScaledVector(U, y2); q4.copy(at).addScaledVector(R, -x2).addScaledVector(U, y2); ink.quad(q1, q2, q3, q4, col, o); } }
  const q1 = V(), q2 = V(), q3 = V(), q4 = V();
  return { land, shot, limb, get busy() { return hits.some(h => h.left > 0) || shots.some(s => s.left > 0); },
    draw(dt) { age += dt; for (const s of shots) if (s.left > 0) flying(s, dt); for (const h of hits) if (h.left > 0) { mark(h); h.left -= dt / LIFE[h.kind]; } },
    clear() { for (const h of hits) h.left = 0; for (const s of shots) s.left = 0; } };
}
