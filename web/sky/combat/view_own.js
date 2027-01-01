// The first move of every kind: how its body says it, and the few lines of light around it. The rules (rt_threats.js) say
// when; nothing here is read back. Vonkel, Geodor and Porsela stand in view_tells.js, the sounds in sound_own.js, the words
// in tell_words.js. The times: 0 begin, `lock` the moment the line stands still, 1 the blow, after that seconds.
//   clip(o)   the body.  o: lock, side (which way it walked), arms/four/wings (what it has), open (seconds it stands open)
//   beats(o)  [time, sound, what you see at that moment]
//   see(...)  every picture of the wind-up      open(...)  every picture while it stands open after a miss
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import { INK } from './view_ink.js';
import mooguard from '../echo/beasts/mooguard.js'; import { HERD } from './view_herd.js'; // the other ranks
import * as FOES from './view_foes.js'; // ONLY TO FIGHT

const { sin, cos, PI, min, max } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const V = () => new T.Vector3(), a = V(), b = V(), c = V(), d = V(), g = V(), h = V();
const GOLD = 0xffd764, PAPER = 0xfff6e2, DUST = 0xe9c69a, PLATE = 0xc9d6de, BELL = 0xffe08a, SPORE = 0xc6de8a, PETAL = 0xf39ab8, LAMP = 0xffd98a;
const TURF = .32; // above the grass: what lies on the ground itself is hidden by the blades in the real world
const both = (o, four, arms) => o.four ? four : arms; // front paws that stand, or arms
const clip = (keys, dur = 1.9, mood = 'keen') => compile({ dur, at: 1, mood, keys });

const MOO = mooguard.grown.do;
const blade = (e, r, out, yaw = e.yaw) => { out.set(e.x + sin(yaw) * r, (e.y || 0) + .12, e.z + cos(yaw) * r); return out; }; // where the end of its pole is over the ground
const hoof = i => ({ B, e, k, n }) => { k.bone(a, B, 'hr3', 'hips'); a.y = (e.y || 0) + .08; k.kick(k.ground(a), e.yaw + PI, (6 + i * 2) * n, 1.8 + i * .4, DUST, .8); };
const rung = ({ B, k }) => { k.bone(a, B, 'x_bell', 'neck'); k.wave(a, .5, BELL); };

export const OWN = {
  ...FOES.OWN,
  ...HERD,
  // Mooguard, three heavy ones. Its body: echo/beasts/mooguard.js. The pole goes up, stands still, comes down in one line and sticks: it tugs twice, and that is your moment.
  cleave: {
    clip: () => compile(MOO.blow_cleave),
    beats: () => [[.12, 'heft', null, 0], [.42, 'heft', null, 1], [1, 'chop', ({ e, k, n }) => { blade(e, 2.7, a); k.ground(a); for (const s of [1.2, -1.2]) k.kick(a, e.yaw + s, 9 * n, 2.6, DUST, 1.3); }],
      [1.66, 'tug', ({ e, k, n }) => k.kick(k.ground(blade(e, 2.7, a)), e.yaw + PI, 5 * n, 1.2, DUST), 0], [2, 'tug', ({ e, k, n }) => k.kick(k.ground(blade(e, 2.7, a)), e.yaw + PI, 5 * n, 1.2, DUST), 1]],
    see({ B, e, q, t, ink }) { // the edge catches the light once, when it no longer turns
      const s = (t - q.lock) * q.duration; if (s < 0 || s > .22 || t >= 1) return; const u = s / .22; a.set(e.x - cos(e.yaw) * B.r * .5, (e.y || 0) + B.h * 1.45, e.z + sin(e.yaw) * B.r * .5); flash(ink, a, .5, u, 0xffffff);
    },
  },
  // Low and wide. Right under the pole nothing happens: the ground shows where.
  reap: {
    clip: () => compile(MOO.blow_reap),
    beats: o => [[.14, 'heft', null, 0], [o.lock, 'heft', null, 2], [1, 'scythe', ({ e, k, n }) => { for (let i = -2; i <= 2; i++) k.kick(k.ground(blade(e, 2.9, a, e.yaw + i * .6)), e.yaw + i * .6 + 1.3, 3 * n, 2, DUST, .6); }]],
    see({ e, q, t, ink }) { if (t < q.lock || t >= 1) return; blade(e, 2.6, a, e.yaw - 1.75); ink.speck(a, b.set(0, .5, 0), DUST, .25, .05, 3); },
  },
  // Three times the hoof, the bell goes with it, then it only runs.
  stampede: {
    clip: () => compile(MOO.blow_stampede),
    beats: o => [[.2, 'hoof', hoof(0), 0], [.24, 'clonk', rung, 0], [.4, 'hoof', hoof(1), 1], [.44, 'clonk', rung, 1], [.6, 'hoof', hoof(2), 2], [Math.max(o.lock, .64), 'clonk', rung, 2], [1, 'gallop', hoof(2), 0], [1.22, 'gallop', hoof(2), 1], [1.44, 'gallop', hoof(2), 0], [1.66, 'gallop', hoof(2), 1]],
    see({ B, e, q, t, n, ink }) { if (t < q.lock || t >= 1 || Math.random() > .5 * n) return; for (const s of [-.1, .1]) { a.set(e.x + sin(e.yaw) * B.r * 1.3 + cos(e.yaw) * s, (e.y || 0) + B.h * .5, e.z + cos(e.yaw) * B.r * 1.3 - sin(e.yaw) * s); ink.speck(a, b.set(sin(e.yaw) * 1.6 + s * 4, -.3, cos(e.yaw) * 1.6), 0xffffff, .35, .09, 0); } }, // it steams from its nose
  },
  // Sleet Crane: one leg up, the bill draws back along its line and ice grows on the tip; then everything is still. It goes like a spear, and its bill sticks.
  lunge: {
    clip: o => clip([
      [.12, { hly: .1, hlp: 30, np: -10, wide: .6, y: .02 }, 'out'], [o.lock - .06, { hly: .14, hlp: 42, np: -34, hp: 26, pitch: -8, wf: -.3, w: 14, sq: .04 }, 'io'], [o.lock, { np: -44, hp: 34, hly: .14, hlp: 42, wf: -.85, w: 34, y: -.05, fwd: -.1, glow: .9, wide: 1 }, 'snap'], [.9, { np: -46, hp: 36, hly: .12, hlp: 42, w: 40, wf: -.85, fwd: -.14 }],
      [1, { np: 52, hp: -30, pitch: 18, hly: 0, hlp: 0, wf: -.5, w: -30, fwd: .12, y: 0, sq: -.04 }, 'in'], [1.3, { np: 62, hp: -4, pitch: 24, w: -20, y: -.06, fwd: .1, glow: 0, wide: 0 }, 'out'],
      [1.44, { np: 50, w: 26 }, 'out'], [1.54, { np: 62, w: -14 }, 'in'], [1.7, { np: 50, w: 28 }, 'out'], [1.8, { np: 62, w: -14 }, 'in'], [2.02, { np: -16, hp: 0, pitch: -6, w: 20, y: 0, fwd: 0 }, 'back'], [2.4, {}, 'io'] ], 2.4),
    beats: o => [[.08, 'icing', null, 0], [o.lock * .6, 'icing', null, 1], [o.lock, 'drawn', ({ B, k, ink, n }) => { k.bone(a, B, 'jaw', 'head'); ink.burst(a, 0xdff6ff, 6 * n, .4, 3); }], [1, 'spear'], [1.42, 'stuck', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 5 * n, 1.4, DUST), 0], [1.68, 'stuck', null, 1]],
    see({ B, e, q, t, k, ink }) { // ice grows on the tip; at the lock one glint runs down the line it will take
      const s = (t - q.lock) * q.duration; if (t >= 1) return; k.bone(a, B, 'jaw', 'head'); a.x += sin(e.yaw) * B.h * .12; a.z += cos(e.yaw) * B.h * .12; const on = smooth(t / q.lock);
      dot(ink, k, a, B.h * .05 * on, 0xdff6ff, .9 * on); if (s > 0) { b.set(a.x + sin(q.yaw) * 5.5, e.y + TURF, a.z + cos(q.yaw) * 5.5); c.copy(a).lerp(b, clamp(s / .16)); ink.stroke(a, c, .05, 0xeafaff, .9 * clamp((1 - t) * 6), .5); dot(ink, k, c, .12, 0xffffff, clamp(1.4 - s * 4)); if (s < .2) flash(ink, a, .5, s / .2, 0xffffff); }
    },
    open({ B, e, s, k, ink, age }) { // stuck: now is the time
      if (!e.soft || e.shaken) return; k.bone(a, B, 'neck', 'chest'); const on = clamp(e.open * 5) * clamp(s * 6), p = .75 + .25 * sin(age * 11); dot(ink, k, a, B.h * .12 * p, GOLD, .75 * on); dot(ink, k, a, B.h * .05, 0xffffff, on);
    },
  },
  // Dakko: a ripple from nose to tail, the front plate shuts, a short tackle; then its last plate stands up. That is the way in.
  tile: {
    clip: o => clip([
      [.07, { np: -12, hp: -8, ear: 14, wide: .4, y: .02 }, 'out'], [.15, { np: 10, hp: 4, bend: -9, y: .03 }, 'io'], [.23, { bend: 14, pitch: -13, tail: 40, tailc: 14, y: .06 }, 'io'], [o.lock - .05, { np: -16, hp: -8, pitch: -4, tail: -8, bend: 0, wide: .3 }, 'out'],
      [o.lock, { np: 40, hp: 34, y: -.21, sq: -.23, pitch: 17, bend: 12, ear: -34, tail: 46, tailc: 0, glow: .5, lid: .35, wide: 0, fz: .13, fx: .07, hx: .05, z: -.16 }, 'snap'], [.9, { np: 40, hp: 34, y: -.21, sq: -.23, z: -.16, pitch: 17, bend: 12, tail: 46 }],
      [1, { z: .1, sq: .1, y: -.04, pitch: 4, bend: 6, tail: 4, fz: 0, fx: 0, hx: 0 }, 'in'], [1.2, { z: 0, bend: 0, sq: -.05, np: 12, hp: 8, pitch: 7, y: -.07, lid: 0, glow: 0, tail: 34 }, 'out'],
      [1.34, { tail: 58, tailc: 16, pitch: 12, np: 4, hp: 10, y: -.06, sq: 0 }, 'back'], [1.62, { taily: 13 }], [1.84, { taily: -11, tail: 54 }], [1.98, { taily: 0 }], [2.3, {}, 'io'] ], 2.3),
    beats: o => [[.05, 'plate', null, 0], [.13, 'plate', null, 1], [.21, 'plate', null, 2], [o.lock, 'shut', ({ B, k, ink, n }) => { front(k, B, a); ink.burst(a, PLATE, 7 * n, .5, 4); }], [1, 'tackle', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 8 * n, 2.2, DUST)]],
    see({ B, e, q, t, k, ink }) {
      const back = [['head'], ['neck', 'head'], ['chest'], ['spine', 'chest'], ['hips'], ['tail1'], ['tail2'], ['tail3', 'tail2']], r = B.h * .42;
      if (t < q.lock) for (let i = 0; i < back.length; i++) { // one scale after the other lifts and lights up
        const u = 1 - Math.abs(t / q.lock * 9.5 - 1 - i) / 1.5; if (u <= 0) continue; k.bone(a, B, ...back[i]); a.y += B.h * .06; const n = i > 4 ? .6 : i < 1 ? .8 : 1; hoop(ink, a, e.yaw, r * n, .085 * u, i % 2 ? 0xfff3c4 : 0xffffff, .95 * u, .1 * u);
      }
      const s = (t - q.lock) * q.duration; if (s > 0 && t < 1) { // and the front one is shut: a bright edge round its nose, that stays
        k.bone(a, B, 'head'); a.x += sin(e.yaw) * B.h * .16; a.z += cos(e.yaw) * B.h * .16; const w = 1 - clamp(s / .09), o = clamp((1 - t) * 6); hoop(ink, a, e.yaw, r * (.8 + w), .1, 0x3f5a35, .8 * o, B.h * .05); hoop(ink, a, e.yaw, r * (.8 + w), .055, 0xfff3c4, o, B.h * .05); if (s < .22) flash(ink, a, .55, s / .22, 0xffffff);
      }
    },
    open({ B, e, s, k, ink, age }) { // the seam behind that plate
      if (!e.soft || e.shaken) return; k.bone(a, B, 'tail1', 'hips'); a.y += B.h * .16; const on = clamp(e.open * 5) * clamp(s * 6), p = .75 + .25 * sin(age * 11);
      hoop(ink, a, e.yaw, B.h * .3, .05, 0xfff3c4, on, B.h * .16); dot(ink, k, a, B.h * .24 * p, GOLD, .75 * on); dot(ink, k, a, B.h * .1, 0xffffff, on);
    },
  },
  // Vliero: one wing dips to the side it slips to; both wings shut; low over the ground; it brakes with all its feathers.
  bank: {
    clip: o => { const m = -o.side; return clip([
      [.1, { roll: 14 * m, w: 12, hr: 7 * m, up: .06, wide: .4 }, 'out'], [o.lock - .1, { roll: 40 * m, w: 24, wt: -9, hr: -16 * m, up: .1, tail: 10, glow: .4 }, 'io'],
      [o.lock, { roll: 20 * m, w: -78, wt: 6, sq: -.1, np: 4, hp: 7, up: 0, tail: -14, ear: -22, glow: .9, wide: 0 }, 'io'], [.9, { roll: 17 * m, w: -84, wt: 6, sq: -.14, fwd: -.2, pitch: 10, up: -.12, glow: 1.2 }, 'io'],
      [1, { roll: 6 * m, w: 6, wt: 24, sq: .1, fwd: .1, pitch: 17, up: -.34, open: .6, tail: 0 }, 'io'], [1.18, { w: -12, up: -.3, fwd: 0, pitch: 8, roll: 0 }, 'io'],
      [1.34, { w: 58, wt: -24, pitch: -26, up: -.1, tail: 30, sq: .05, hr: 0, open: .3, glow: 0 }, 'out'], [1.6, { w: 34, wt: -14, pitch: -15, up: -.24 }, 'io'], [1.8, { w: 50, up: -.2 }], [2.3, {}, 'io'] ], 2.3); },
    beats: o => [[.03, 'dip'], [o.lock, 'fold', ({ e, k, n, ink, B, q }) => { tip(k, B, q.side, a); ink.burst(a, 0xf7dd8a, 5 * n, .45, 3); }], [1, 'pass'], [1.3, 'spread', ({ B, k, ink, n }) => { k.bone(a, B, 'chest', 'hips'); for (let i = 0; i < 6 * n; i++) { b.set(sin(i * 2.4) * 1.4, 1 + i % 3 * .4, cos(i * 2.4) * 1.4); ink.speck(a, b, i % 2 ? 0xf7e3a1 : 0xb9a3ea, .6, .09, 2.2); } }]],
    see({ B, e, q, t, k, ink }) {
      tip(k, B, q.side, a); const s = t - q.lock;
      if (s < 0) { // the low wing draws where it goes
        b.copy(a); side(b, a, e.yaw, -q.side * .7 * smooth(t / q.lock)); b.y += .22; ink.stroke(a, b, .1, 0xfff3c4, .8 * smooth(t * 5), .05); dot(ink, k, a, .1, 0xffffff, .9 * smooth(t * 5));
      } else if (t < 1) { // and shut: an arrow on the ground, on the low side
        b.copy(k.foot(e)); b.y += TURF; const p = .74 + .07 * sin(s * 34), on = smooth(s * 12);
        for (let i = 0; i < 2; i++) for (const [w, col, o] of [[.23, 0x4a3a22, .45], [.14, 0xfff3c4, 1]]) for (const m of [-1, 1]) { side(c, b, e.yaw, q.side * (p + .42 + i * .42)); side(a, b, e.yaw, q.side * (p + i * .42)); a.x += sin(e.yaw) * m * .46; a.z += cos(e.yaw) * m * .46; flat(ink, a, c, w, col, o * on); }
      }
      if (t > 1) for (const m of [-1, 1]) { tip(k, B, m, a); b.set(a.x - sin(q.yaw) * 1.1, a.y + .05, a.z - cos(q.yaw) * 1.1); ink.stroke(b, a, .012, 0xe7fff9, .6, 4); }
    },
  },
  // Tingel: it rings from one antler to the other, the last bell points out the line, the hoof comes down, light.
  chime: {
    clip: o => clip([
      [.07, { hr: 15, np: -7, ear: 12, wide: .3 }, 'out'], [.2, { hr: -17, np: -9, hy: 0 }, 'io'], [o.lock - .05, { hr: 9, np: -14, hp: -6, y: .03 }, 'io'],
      [o.lock, { hr: 0, np: 24, hp: 26, y: -.05, ear: -26, glow: .8, wide: 0, bend: 4 }, 'snap'], [.68, { np: 26, hp: 27, y: -.06, glow: 1.1, fry: 0 }, 'io'],
      [.75, { fry: .2, frz: .1, frp: 22, y: 0, pitch: -6 }, 'out'], [.79, { fry: 0, frz: .05, frp: 0, y: -.09, pitch: 5, sq: -.07 }, 'snap'], [.95, { y: -.06, glow: 1.5, sq: -.05 }, 'io'],
      [1, { np: 32, hp: 14, pitch: 0, sq: .04, open: .8, glow: 1.6, frz: 0 }, 'snap'], [1.2, { np: 22, hp: 18, glow: .4, open: .3, y: -.04 }, 'out'], [1.45, { np: 32, hp: 22, hr: 10, glow: 0, ear: -8, y: -.06, sq: 0 }, 'io'], [1.66, { hr: -8 }], [2.1, {}, 'io'] ], 2.1),
    beats: o => [[.05, 'bell', ringAt(1), 0], [.19, 'bell', ringAt(-1), 1], [o.lock, 'point', ringAt(0), 2], [.79, 'stamp', ({ e, B, k, n }) => { k.bone(a, B, 'fr3', 'fr2'); k.kick(k.ground(a), e.yaw, 8 * n, 1.8, DUST); }]],
    see({ B, e, q, t, k, ink, age }) {
      if (t < q.lock || t >= 1) return; const s = smooth((t - q.lock) * 7), on = .45 + .4 * smooth((t - q.lock) / .6);
      antler(k, B, 0, a); dot(ink, k, a, .1 + .04 * sin(age * 21), BELL, .9); dot(ink, k, a, .045, 0xffffff, 1);
      b.set(a.x + sin(q.yaw) * q.range * .55 * s, e.y + .3, a.z + cos(q.yaw) * q.range * .55 * s); ink.stroke(a, b, .075, BELL, on, .25); ink.stroke(a, b, .028, 0xffffff, on, .25);
      window_(k, B, ink, t, .5, .75, ['head'], .34, .25);
    },
    open({ B, e, k, ink, s, age }) { if (s < .4) for (const m of [-1, 1]) { antler(k, B, m, a); dot(ink, k, a, .07 * (1 - s / .4), BELL, .8); } },
  },
  // Theepo: the lid rattles, rattles again and the spout stands still, a fan of steam, the pot bows.
  spout: {
    clip: o => clip([
      [.09, { np: -20, hp: -10, y: -.04, sq: -.12, w: 26, wf: -.4 }, 'out'], ...shake(.17, .28, 4, i => ({ hr: i % 2 ? -7 : 7, y: i % 2 ? .015 : -.02 })), [o.lock, { np: -28, hp: 4, sq: .2, y: .04, w: 44, wf: -.8, pitch: -14, glow: .5, ear: -10 }, 'snap'],
      ...shake(o.lock + .04, o.lock + .2, 6, i => ({ hr: i % 2 ? -9 : 9, sq: i % 2 ? .24 : .18 })), [o.lock + .24, { np: -32, hp: 2, sq: .27, w: 60, wf: -.9, pitch: -18, hr: 0, glow: 1, open: .2 }, 'out'], [.88, { np: -32, sq: .27, w: 60, pitch: -18, wf: -.9, glow: 1.2 }],
      [1, { np: 20, hp: -16, sq: -.1, pitch: 16, open: 1, w: -14, wf: 0, z: .1 }, 'in'], [1.22, { np: 18, hp: -8, open: .8, z: 0, glow: .3 }], [1.42, { pitch: 25, np: 22, hp: 12, open: 0, w: -6, y: -.05, sq: -.04, glow: 0 }, 'io'], [1.72, { pitch: 21 }], [2.1, {}, 'io'] ], 2.1),
    beats: o => [[.18, 'lid', lidAt, 0], [o.lock, 'lid', lidAt, 1], [1, 'steam', ({ B, k, ink, n }) => { lid(k, B, a); ink.burst(a, 0xffffff, 6 * n, .5, -1); }]],
    see({ B, t, k, ink, q, age }) {
      lid(k, B, a); for (const at of [.18, q.lock]) { const u = (t - at) / .17; if (u > 0 && u < 1) for (const m of [-1, 1]) { b.copy(a).addScaledVector(k.right(), m * (.14 + .1 * u)); b.y += .05; c.copy(b).addScaledVector(k.right(), m * .1); c.y += .11; ink.stroke(b, c, .045, 0xffffff, 1 - u, .3); } }
      if (t > q.lock && t < 1) { puff(ink, k, a, age, .09, 0xffffff, .5 * smooth((t - q.lock) * 5)); window_(k, B, ink, t, .3, .62, ['x_lid', 'head'], .26, .12); }
    },
  },
  // Zijdra: a fin curls, it glides to one fixed place, lands, and both tips point where the dart goes.
  ribbon: {
    clip: o => clip([
      [.12, { w: 20, wt: -20, lean: 9, tail: 10, wide: .3 }, 'out'], [o.lock - .04, { w: 36, wt: -32, lean: 16, tail: 18, y: .05, glow: .5 }, 'io'], [o.lock, { w: 8, wt: 10, lean: 0, sq: -.07, glow: .9, pitch: -7 }, 'snap'],
      [.62, { w: 32, wt: -7, pitch: -12, tail: 20 }, 'out'], [.88, { w: -22, pitch: 18, tail: -12, glow: 1.1 }, 'io'], [1, { w: -6, y: -.13, sq: -.12, pitch: 6, glow: .4, tail: 0 }, 'snap'],
      [1.22, { w: -32, wt: 14, y: -.16, sq: -.07, pitch: 3, np: 6 }, 'out'], [1.66, { w: -28, y: -.15 }], [2.1, {}, 'io'] ], 2.1),
    beats: o => [[.04, 'silk', null, 0], [o.lock, 'silk', null, 1], [1, 'wet', ({ e, ink, n }) => { ink.burst(g.set(e.x, e.y + .1, e.z), INK.water, 9 * n, .7, 7); }]],
    see({ B, t, q, k, ink, age }) { if (t < q.lock) for (const m of [-1, 1]) { tip(k, B, m, a); curl(ink, a, k, m, .1 + .12 * t / q.lock, 0xbff4ff, .85); } },
    open({ B, e, s, k, ink }) { const on = clamp(e.open * 5) * clamp(s * 5); for (const m of [-1, 1]) { tip(k, B, m, a); b.set(a.x + sin(e.yaw) * .55, a.y + .02, a.z + cos(e.yaw) * .55); ink.stroke(a, b, .07, 0xbff4ff, .75 * on, .05); } },
  },
  // Bambas: hop, one ear down. Hop, the other. Both ears up: now it jumps.
  hops: {
    clip: o => clip([
      [.03, { y: -.05, sq: -.06 }, 'out'], [.07, { up: .2, sq: .05, y: 0, earl: 100, earr: 18 }, 'out'], [.13, { up: 0, sq: -.07, y: -.04 }, 'in'], [.18, { y: -.05 }], [.225, { up: .2, sq: .05, y: 0, earl: 18, earr: 100 }, 'out'], [o.lock - .02, { up: 0, sq: -.08, y: -.05 }, 'in'],
      [o.lock, { earl: 24, earr: 24, y: -.13, sq: -.13, pitch: 4, np: -14, wide: .5, glow: .6 }, 'snap'], [.42, { y: -.15, sq: -.15, earl: 24, earr: 24 }], [.52, { y: 0, sq: .1, pitch: -14, hy: 0, fy: .1, hfy: .06, earl: 14, earr: 14 }, 'out'], [.9, { pitch: 14, fz: .1, hz: .06 }, 'io'],
      [1, { y: -.13, sq: -.14, pitch: 9, fy: 0, hfy: 0, fz: 0, hz: 0, earl: 34, earr: 34, open: .5, glow: 0, wide: 0 }, 'snap'], [1.25, { y: -.09, earl: 66, earr: 20, np: 10, sq: -.05 }, 'out'], [1.5, { earr: 60, open: .2 }], [2, {}, 'io'] ], 2),
    beats: o => [[.063, 'hop', pat, 0], [.22, 'hop', pat, 1], [o.lock, 'ears'], [1, 'land', pat]],
    see({ B, t, q, k, ink }) { // a light on the ear that stands; both lit: go
      const s = (t - q.lock) * q.duration, one = t < .15 ? 1 : 0; if (t > .55) return; const o = clamp((.55 - t) * 9);
      for (const [i, name] of [['ear_l2', 'ear_l'], ['ear_r2', 'ear_r']].entries()) { const up = s > 0 || i === one && t > .03; if (!up) continue; k.bone(a, B, ...name); a.y += B.h * .22; dot(ink, k, a, B.h * (s > 0 ? .17 : .12), 0xf4ff9a, .9 * o); dot(ink, k, a, B.h * .07, 0xffffff, o); if (s > 0 && s < .2) flash(ink, a, .35, s / .2, 0xf4ff9a); }
    },
  },
  // Mosso: two mushroom caps on its back. The second one shuts: both paws come down.
  caps: {
    clip: o => clip([
      [.12, { lean: 5, y: .02, np: -5 }, 'out'], [.24, { lean: 21, y: -.05, sq: -.06, hr: 14, fly: .16 }, 'snap'], [.4, { lean: 0, y: .02, pitch: -10, sq: .05, hr: 0, fly: 0 }, 'io'], [.55, { lean: -21, pitch: -16, sq: -.02, hr: -14, fry: .18, glow: .6 }, 'snap'], [.63, { lean: -21 }],
      [.8, { lean: 0, hr: 0, pitch: -33, up: .16, fy: .34, fz: .1, np: 8, sq: .07, glow: 1 }, 'out'], [.93, { pitch: -34, up: .19 }], [1, { pitch: 14, up: 0, fy: 0, fz: .05, sq: -.15, y: -.1, hp: 14, open: .7 }, 'in'],
      [1.2, { sq: .02, pitch: 7, y: -.07, np: 10, open: .2, glow: 0, fz: 0 }, 'out'], [1.45, { np: 14, hp: 8, hr: 7 }, 'io'], [1.7, { hr: -7 }], [2.2, {}, 'io'] ], 2.2),
    beats: () => [[.24, 'cap', null, 0], [.63, 'cap', null, 1], [1, 'thud', ({ e, k, n }) => { for (let i = 0; i < 4; i++) k.kick(k.foot(e), i * PI / 2, 3 * n, 2, i % 2 ? DUST : SPORE); }]],
    see({ B, e, t, k, ink, age }) { if (t < 1) for (const [i, at] of [.24, .63].entries()) cap(k, ink, B, e, i, 1 - smooth((t - at) / .06), 1, 0); },
    open({ B, e, s, k, ink, age }) { const on = clamp(e.open * 4); cap(k, ink, B, e, 0, 1, on, 0); cap(k, ink, B, e, 1, .8, on, sin(age * 9) * .35); },
  },
  // Lumi: two steps back, then nothing: ears flat, one foot planted. It waits. Then it hops.
  pause: {
    clip: o => clip([
      [.05, { up: .1, fwd: -.09, y: 0, ear: 10 }, 'out'], [.1, { up: 0, fwd: -.18, y: -.04, sq: -.05 }, 'in'], [.16, { up: .1, fwd: -.27, y: 0, sq: 0 }, 'out'], [.22, { up: 0, fwd: -.36, y: -.05, sq: -.05 }, 'in'],
      [o.lock, { ear: -58, earo: -8, hrz: -.12, y: -.15, sq: -.15, pitch: 11, np: 12, lid: .3, tail: 30, glow: .9 }, 'snap'], [.5, { fwd: -.38, y: -.17, sq: -.17, glow: 1.2 }], [.6, { fwd: -.1, y: 0, sq: .1, hrz: 0, pitch: -12, lid: 0, ear: 20, as: 20 }, 'out'], [.88, { fwd: 0, pitch: 12, hfy: .1, hlp: -20 }, 'io'],
      [1, { hfy: 0, hlp: 0, y: -.12, sq: -.12, pitch: 9, ear: -8, tail: -18, glow: .3, ap: 30, open: .4 }, 'snap'], [1.25, { as: 48, y: -.13, tail: -28, np: 9, sq: -.05, glow: 0 }, 'out'], [1.65, { as: 42 }], [2.1, {}, 'io'] ], 2.1),
    beats: o => [[.09, 'hop', pat, 0], [.21, 'hop', pat, 1], [o.lock, 'hush'], [1, 'land', pat]],
    see({ B, t, q, k, ink, age }) { if (t > q.lock && t < .58) { k.bone(a, B, 'x_glim', 'x_glim3', 'tail4', 'tail3'); const p = .13 + .06 * sin(age * 15); dot(ink, k, a, p, 0xdfe6ff, .7); k.bone(b, B, 'hr3'); k.ground(b); ink.loop(b, TURF, .24, .08, 0xdfe6ff, .85); } },
  },
  // Inkra: both whiskers pull tight on one line. That is where the ink goes; stay on the side you went to.
  whisker: {
    clip: o => clip([
      [.1, { np: -12, hp: -4, wide: .5, y: .04 }, 'out'], [o.lock - .05, { np: -18, hp: 4, w: 20, yaw: -7, glow: .4 }, 'io'], [o.lock, { np: 8, hp: 12, yaw: 0, w: -8, y: -.05, wide: .1, glow: .8, ap: 24 }, 'snap'], [.93, { np: 5, hp: 14, fwd: -.12, open: .25, glow: 1.3, y: -.07 }, 'io'],
      [1, { np: 12, hp: -8, fwd: .08, open: 1, y: 0, glow: 1.5 }, 'snap'], [1.22, { side: .14, lean: -9, open: .6, glow: .4, fwd: 0 }, 'out'], [1.45, { side: 0, lean: 0, np: -26, hp: -14, y: -.1, sq: -.08, open: 0, w: -14, glow: 0, twist: 14 }, 'io'], [1.85, { np: -23 }], [2.25, {}, 'io'] ], 2.25),
    beats: o => [[.05, 'string', null, 0], [o.lock, 'string', null, 1], [1, 'brush']],
    see({ B, q, e, t, k, ink }) {
      if (t >= 1) return; const u = smooth(t / q.lock), s = clamp((t - q.lock) * 6);
      for (const m of [-1, 1]) { k.bone(a, B, m > 0 ? 'x_whisk_l' : 'x_whisk_r', 'head'); const l = .22 + .5 * u; let p = c.copy(a); for (let i = 1; i <= 4; i++) { const w = i / 4, y = q.yaw + m * (.5 * (1 - u) + .1), z = sin(w * 5 + t * 30) * .09 * (1 - u); b.set(a.x + sin(y) * l * w, a.y + z, a.z + cos(y) * l * w); ink.stroke(p, b, .055 - .008 * i, 0x9db4ff, .95, .8); p = c.copy(b); } }
      if (s > 0) { k.bone(a, B, 'head'); a.y -= .03; b.set(a.x + sin(q.yaw) * q.range * .5 * s, e.y + .35, a.z + cos(q.yaw) * q.range * .5 * s); ink.stroke(a, b, .05, 0x9db4ff, .7, .3); }
    },
  },
  // Kwaki: the throat swells, the bowl tips and one foot comes up. That is the side to go to.
  throat: {
    clip: o => clip([
      [.12, { sq: .05, np: -8, y: .02, wide: .3 }, 'out'], [o.lock - .05, { sq: .1, np: -14, hp: -4, y: .03 }, 'io'], [o.lock, { lean: 15, x: .05, [o.four ? 'fry' : 'hry']: .16, [o.four ? 'frz' : 'hrz']: .05, sq: -.03, np: -5, glow: .6 }, 'snap'], [.47, { lean: 17, y: -.05 }],
      [.6, { lean: 0, x: 0, fry: 0, frz: 0, hry: 0, hrz: 0, y: 0, pitch: -15, sq: .1, hz: -.06, as: 26 }, 'out'], [.88, { pitch: 10, hz: 0 }, 'io'], [1, { sq: -.17, y: -.11, pitch: 5, as: 48, open: .6, glow: 0 }, 'snap'], [1.2, { sq: .04, y: -.05 }, 'out'], [1.4, { lean: -7, sq: 0, open: .1, as: 20 }], [1.62, { lean: 5 }], [2.05, {}, 'io'] ], 2.05),
    beats: o => [[.05, 'gulp', null, 0], [o.lock, 'gulp', null, 1], [1, 'plop', ({ e, ink, n }) => ink.burst(g.set(e.x, e.y + .1, e.z), INK.water, 12 * n, .9, 9)]],
    see({ B, e, q, t, k, ink }) { if (t < .6) { k.bone(a, B, 'neck', 'head'); const r = B.h * (.12 + .2 * smooth(t / q.lock)); a.x += sin(e.yaw) * (B.r * .62 + r * .5); a.z += cos(e.yaw) * (B.r * .62 + r * .5); a.y -= B.h * .05; dot(ink, k, a, r, 0xe4f3a8, t < q.lock ? .6 : .6 * (1 - (t - q.lock) / (.6 - q.lock))); bubble(ink, k, a, r, 0xf7ffd8, t < q.lock ? .85 : .85 * (1 - (t - q.lock) / (.6 - q.lock))); if (t > q.lock) { k.bone(b, B, o4(B) ? 'fr3' : 'hr3'); const p = sin(t * 60) * .04; b.y += .16 + p; dot(ink, k, b, .08, 0xffffff, .9); } } },
  },
  // Zegella: one, two, three bells. The shell drops, the ring runs out, the tower leans.
  bells: {
    clip: () => clip([
      [.1, { y: -.04, sq: -.13, np: 12 }, 'out'], [.185, { y: .06, sq: .13, np: -16, hr: 10, ear: 24 }, 'snap'], [.38, { y: .05, sq: .12 }], [.44, { y: .11, sq: .25, np: -28, hp: -8, hr: -10, ear: 40 }, 'snap'], [.64, { y: .1, sq: .25 }], [.70, { y: .18, sq: .38, np: -38, hp: -14, hr: 0, ear: 56, glow: .9, wide: .4 }, 'snap'], [.92, { y: .18, sq: .38, np: -38 }],
      [1, { y: -.09, sq: -.24, np: 18, hp: 10, ear: -30, open: .4, wide: 0 }, 'in'], [1.15, { sq: .03, y: -.03, glow: 0 }, 'out'], [1.4, { lean: 13, np: 8, hr: -8, sq: 0, open: 0 }, 'io'], [1.75, { lean: 10 }], [2.2, {}, 'io'] ], 2.2),
    beats: () => [[.185, 'chime', towerAt(0), 0], [.44, 'chime', towerAt(1), 1], [.70, 'chime', towerAt(2), 2], [1, 'thud', ({ e, k, n }) => { for (let i = 0; i < 4; i++) k.kick(k.foot(e), i * PI / 2, 3 * n, 2, DUST); }]],
    see({ B, e, t, k, ink }) { if (t < 1) for (const [i, at] of [.185, .44, .70].entries()) { tower(k, B, e, i, a); const on = t >= at; dot(ink, k, a, on ? .15 : .06, on ? BELL : PAPER, on ? .95 : .5); if (on) dot(ink, k, a, .06, 0xffffff, 1); } },
  },
  // Lotil: the lotus on its back opens. Open wide: the water comes. Wait for it, and jump.
  bloom: {
    clip: () => clip([
      [.12, { np: 24, hp: 16, y: -.17, sq: -.13, pitch: 10, tail: -20, fx: .07, hx: .07 }, 'out'], [.5, { np: 26, hp: 18, y: -.19, sq: -.15, pitch: 11 }, 'io'], [.66, { np: -32, hp: -18, y: .08, sq: .18, pitch: -16, bend: -10, tail: 60, glow: 1, wide: .3, fx: 0, hx: 0 }, 'out'], [.92, { np: -32, sq: .18, pitch: -16, tail: 60 }],
      [1, { np: 14, hp: 8, y: -.14, sq: -.17, pitch: 8, bend: 5, tail: 20, open: .5, wide: 0 }, 'in'], [1.2, { sq: .02, y: -.05, glow: .2 }, 'out'], [1.5, { taily: 42, twist: -8, np: 6, open: .1, glow: 0 }, 'io'], [1.8, { taily: 46 }], [2.2, {}, 'io'] ], 2.2),
    beats: () => [[.03, 'petal', null, 0], [.8, 'petal', null, 1], [1, 'water']],
    see({ B, t, k, ink, e }) { if (t < 1) lotus(k, ink, B, e, smooth(t / .8), 1, 0); else lotus(k, ink, B, e, 1, clamp(1 - (t - 1) * 3), 0); },
    open({ B, e, k, ink }) { lotus(k, ink, B, e, .75, clamp(e.open * 4), .8); },
  },
  // Snippo: the mane folds to one side; three marks of paper, round, square, star, and three stamps in that order.
  stamps: {
    clip: () => clip([
      [.12, { twist: 26, yaw: 16, hr: 26, hy: 18, lean: 12, y: -.06, tail: 50, wide: .3 }, 'out'], [.33, { twist: 30, yaw: 20, hr: 30, hy: 20, y: -.08 }, 'io'], [.4, { twist: 0, yaw: 0, hr: 0, hy: 0, lean: 0, np: 12, hp: -8, y: -.1, sq: -.1, glow: .6 }, 'snap'], [.6, { pitch: -27, fly: .44, flz: .12, fry: .1, y: .05, sq: .1, glow: 1.1, np: -8, tail: 30 }, 'out'], [.88, { pitch: -27, fly: .44, fry: .1, np: -8 }], [.99, { fry: 0 }, 'in'],
      ...[0, 1, 2].flatMap(i => { const f = i % 2 ? 'r' : 'l', n = i % 2 ? 'l' : 'r', t = 1 + i * .25, down = { ['f' + f + 'y']: 0, ['f' + f + 'z']: .03, pitch: 6, sq: -.09, y: -.06, hp: 8 }; return i < 2 ? [[t, down, 'in'], [t + .15, { ['f' + n + 'y']: .19, ['f' + n + 'z']: .08, ['f' + f + 'z']: 0, pitch: -9, sq: .02, y: 0, hp: -4 }, 'out']] : [[t, down, 'in']]; }),
      [1.72, { np: 18, hp: 12, y: -.06, glow: 0, flz: 0 }, 'out'], [2.05, { np: 15, hr: 5 }], [2.5, {}, 'io'] ], 2.5),
    beats: () => [[.04, 'fold1'], [.37, 'paper'], ...[0, 1, 2].map(i => [1 + i * .25, 'press', ({ q, k, ink, n }) => { const s = q.marks[i]; if (s) ink.burst(g.set(s.x, s.y + .06, s.z), 0xffc27a, 7 * n, .6, 5); }, i])],
    see({ q, t, ink }) { if (t < q.lock) return; const on = clamp((t - q.lock) * 9); for (const [i, s] of q.marks.entries()) if (!s.done) stampOf(ink, s, i, on); },
  },
  // Trommo: two taps that do nothing. The third paw stays up. That one does.
  offbeat: {
    clip: o => clip([
      ...[.24, .56].flatMap((t, i) => { const f = i ? 'l' : 'r'; return [[t - .1, lift(o, f, .8), 'out'], [t, { ...lift(o, f, 0), y: -.04, sq: -.05, hr: i ? -7 : 7 }, 'in'], [t + .05, { y: 0, sq: 0 }, 'out']]; }), [.68, { ...lift(o, 'r', 1.5), ...lift(o, 'l', 1.2), pitch: -20, y: .07, sq: .1, hr: 0, wide: .5, glow: 1 }, 'out'], [.92, { ...lift(o, 'r', 1.5), ...lift(o, 'l', 1.2), pitch: -20, y: .07, sq: .1 }],
      [1, { ...lift(o, 'r', 0), ...lift(o, 'l', 0), pitch: 8, y: -.1, sq: -.14, wide: 0, open: .7 }, 'in'], [1.12, { sq: .09, y: .02, up: .06, glow: 0 }, 'out'], [1.26, { sq: -.04, up: 0, y: -.05, np: 9, open: .2 }], [1.6, { np: 12, hr: 6 }], [2, {}, 'io'] ], 2),
    beats: () => [[.24, 'drum', drumAt, 0], [.56, 'drum', drumAt, 1], [.64, 'held'], [1, 'drum', drumAt, 2]],
    see({ B, t, k, ink, e }) { for (const at of [.24, .56]) { const u = (t - at) / .16; if (u > 0 && u < 1) ink.loop(k.foot(e), TURF, .3 + .45 * u, .08, 0xf2cf8e, .8 * (1 - u)); } if (t > .62 && t < 1) { k.bone(a, B, 'pr3', 'pr2', 'fr3'); window_(k, B, ink, t, .62, .85, ['pr3', 'pr2', 'fr3'], .22, .02); dot(ink, k, a, .07, 0xffffff, .9); } },
  },
  // Oeli: big eyes follow you. They shut: from then on it no longer looks where you are.
  eyes: {
    clip: o => clip([
      [.1, { wide: 1, sq: .05, np: -6, up: .02 }, 'out'], [o.lock - .03, { wide: 1.1, hr: 9 }, 'io'], [o.lock, { wide: 0, lid: 1, hr: 0, sq: -.1, y: -.06, w: -10, np: 9, glow: .4 }, 'snap'], [.45, { y: -.08, sq: -.12 }], [.56, { y: 0, sq: .08, w: 48, pitch: -10 }, 'out'], [.88, { w: -8, pitch: 12, hz: .12, hfy: .06, lid: 1 }, 'io'],
      [1, { w: 62, hz: 0, hfy: 0, pitch: -5, y: -.09, sq: -.09, lid: 0, wide: .6, open: .4, glow: 0 }, 'snap'], [1.2, { w: 44, y: -.07 }, 'out'], [1.4, { lid: 1, w: 12, wide: 0 }], [1.52, { lid: 0 }], [1.66, { lid: .9 }], [1.76, { lid: 0, w: 0 }], [2.1, {}, 'io'] ], 2.1),
    beats: o => [[.05, 'hoot', null, 0], [o.lock, 'hoot', null, 1], [1, 'wings', ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 6 * n, 1.6, DUST)]],
    see({ B, e, q, t, k, ink }) { // the look itself: two threads to you, that break at the lock
      const s = (t - q.lock) * q.duration; if (s > .16) return; k.bone(a, B, 'head'); for (const m of [-1, 1]) { side(b, a, e.yaw, m * B.h * .13); b.x += sin(e.yaw) * B.r * .7; b.z += cos(e.yaw) * B.r * .7; if (s < 0) { dot(ink, k, b, .045, 0xfff6c8, .9 * smooth(t * 8)); c.set(q.marks?.[0]?.x ?? b.x, e.y + .1, q.marks?.[0]?.z ?? b.z); c.lerp(b, .72); ink.stroke(b, c, .03, 0xe9e4ff, .75 * smooth(t * 8), .2); } else { side(c, b, e.yaw, .1); side(d, b, e.yaw, -.1); ink.stroke(c, d, .035, 0xe9e4ff, 1 - s / .16, 1); } }
    },
  },
  // Lampio: the lamp swings to one side, swings back and stays there. That side is where it lashes.
  tassel: {
    clip: o => { const m = o.side; return clip([
      [.16, { lean: -10 * m, taily: 34 * m, hr: 8 * m, w: 10 }, 'io'], [.3, { lean: 8 * m, taily: -20 * m, hr: -6 * m, w: 0 }, 'io'], [o.lock, { lean: 12 * m, taily: -62 * m, yaw: -20 * m, twist: 12 * m, tail: 14, glow: .9, hr: 0 }, 'snap'], [.94, { taily: -76 * m, yaw: -27 * m, twist: 17 * m, sq: -.05, glow: 1.4 }, 'io'],
      [1, { taily: 58 * m, yaw: 28 * m, twist: -16 * m, lean: -11 * m, open: .5, sq: .04 }, 'snap'], [1.22, { taily: 30 * m, yaw: 13 * m, twist: 0, lean: -6 * m, glow: .2 }, 'out'], [1.45, { w: -30, wf: .5, taily: 0, yaw: 0, lean: 8 * m, y: -.06, open: .1, glow: 0 }, 'io'], [1.75, { w: -26 }], [2.1, {}, 'io'] ], 2.1); },
    beats: o => [[.05, 'swing1', null, 0], [o.lock, 'swing1', null, 1], [1, 'lash']],
    see({ B, e, q, t, k, ink, age, o }) {
      if (t >= 1) return; const m = o.side, u = t < .3 ? sin(t / .3 * PI) : -smooth((t - .3) / (q.lock - .3)), x = u * m * .55; k.bone(a, B, 'x_tas', 'x_wh', 'head'); side(b, a, e.yaw, x); b.y -= .28 - .1 * u * u; b.x += sin(e.yaw) * .1; b.z += cos(e.yaw) * .1;
      ink.stroke(a, b, .04, LAMP, .9, .8); dot(ink, k, b, .12 + .02 * sin(age * 17), LAMP, .85); dot(ink, k, b, .055, 0xffffff, 1);
      if (t > q.lock) window_(k, B, ink, t, .66, .86, ['x_tas', 'x_wh', 'head'], .26, 0);
    },
  },
};

// ---- small things drawn with the ink
const o4 = B => B.body?.form.rig.by.fr1 !== undefined;
function side(out, p, yaw, x) { return out.set(p.x + cos(yaw) * x, p.y, p.z - sin(yaw) * x); } // to its left hand
function front(k, B, out) { k.bone(out, B, 'head'); const y = B.root.rotation.y, r = B.r * .75; out.x += sin(y) * r; out.z += cos(y) * r; out.y -= B.h * .04; return out; }
function tip(k, B, m, out) { return k.bone(out, B, ...(m > 0 ? ['wl4', 'wl3', 'wl2', 'x_fin_l', 'ear_l'] : ['wr4', 'wr3', 'wr2', 'x_fin_r', 'ear_r'])); }
function antler(k, B, m, out) { if (m) return k.bone(out, B, ...(m > 0 ? ['x_bell_l1', 'x_bell_l'] : ['x_bell_r1', 'x_bell_r'])); k.bone(out, B, 'x_bell_r1', 'x_bell_r'); return out; }
function lid(k, B, out) { k.bone(out, B, 'x_lid', 'head'); out.y += B.h * .16; return out; }
function tower(k, B, e, i, out) { k.bone(out, B, 'x_shell', 'hips'); out.y += B.h * (.16 + i * .2); return side(out, d.copy(out), e.yaw, (i % 2 ? -1 : 1) * B.r * .55); }
const ringAt = m => ({ B, k, ink, n }) => { antler(k, B, m, a); ink.burst(a, BELL, 5 * n, .4, 2); k.wave(a, m === 0 ? .6 : .46, BELL); };
const towerAt = i => ({ B, e, k, ink, n }) => { tower(k, B, e, i, a); ink.burst(a, BELL, 4 * n, .35, 2); k.wave(a, .42 + i * .08, BELL); };
const lidAt = ({ B, k, ink, n }) => { lid(k, B, a); ink.burst(a, 0xffffff, 4 * n, .35, 3); };
const pat = ({ e, k, n }) => k.kick(k.foot(e), e.yaw + PI, 5 * n, 1.2, DUST);
const drumAt = ({ e, k, n }) => k.kick(k.foot(e), e.yaw, 4 * n, 1, DUST);
const lift = (o, f, k) => o.four ? { ['f' + f + 'y']: .2 * k, ['f' + f + 'z']: .08 * k } : { ['a' + f + 'p']: 96 * k, ['a' + f + 'e']: 30 * k };
const shake = (from, to, n, f) => Array.from({ length: n }, (_, i) => [from + (to - from) * i / (n - 1), f(i), 'io']);
// Flat towards the lens.
function dot(ink, k, p, r, col, o) { if (r <= 0 || o <= 0) return; const x = k.right(), y = k.up(); for (let i = 0; i < 9; i++) { const s = i * TAU / 9, s2 = s + TAU / 9; g.copy(p).addScaledVector(x, cos(s) * r).addScaledVector(y, sin(s) * r); h.copy(p).addScaledVector(x, cos(s2) * r).addScaledVector(y, sin(s2) * r); ink.quad(p, p, h, g, col, o, o * .12); } }
function flash(ink, p, r, u, col) { ink.loop(p, 0, .1 + r * u, .06 * (1 - u) + .01, col, 1 - u); }
function bubble(ink, k, p, r, col, o) { if (o <= 0) return; const x = k.right(), y = k.up(), q = [V1, V2, V3, V4]; for (let i = 0; i < 14; i++) { const s = i * TAU / 14, s2 = s + TAU / 14; for (const [j, [w, z]] of [[s, r], [s2, r], [s2, r * .8], [s, r * .8]].entries()) q[j].copy(p).addScaledVector(x, cos(w) * z).addScaledVector(y, sin(w) * z); ink.quad(...q, col, o, o * .2); } dot(ink, k, V1.copy(p).addScaledVector(x, -r * .35).addScaledVector(y, r * .38), r * .16, 0xffffff, o); }
const V1 = V(), V2 = V(), V3 = V(), V4 = V();
// A line that lies on the ground.
function flat(ink, A, B, w, col, o, end = o) { const x = B.z - A.z, z = A.x - B.x, l = Math.hypot(x, z) || 1, m = w / 2 / l; V1.set(A.x + x * m, A.y, A.z + z * m); V3.set(B.x - x * m, B.y, B.z - z * m); V4.set(B.x + x * m, B.y, B.z + z * m); g.set(A.x - x * m, A.y, A.z - z * m); ink.quad(V1, V4, V3, g, col, o, end); }
// The edge of one scale: a hoop of light over the back, from side to side. lift: how far it stands off.
function hoop(ink, p, yaw, r, w, col, o, lift = 0) {
  for (let i = 0; i <= 14; i++) { const t = (i / 7 - 1) * 1.25, x = sin(t) * r, y = (cos(t) - .45) * r + lift * cos(t * 1.2); V1.set(p.x + cos(yaw) * x, p.y + y, p.z - sin(yaw) * x); if (i) ink.stroke(V2, V1, w * (1 - .55 * Math.abs(t) / 1.25), col, o, 1); V2.copy(V1); }
}
function curl(ink, p, k, m, r, col, o) { const x = k.right(), y = k.up(); let last = null; for (let i = 0; i <= 9; i++) { const s = i / 9 * 5, q = r * (1 - i / 13); V1.copy(p).addScaledVector(x, m * (r - cos(s) * q)).addScaledVector(y, sin(s) * q); if (last) ink.stroke(V2, V1, .05 * (1 - i / 14), col, o, .85); V2.copy(V1); last = V2; } }
function puff(ink, k, p, age, r, col, o) { for (let i = 0; i < 3; i++) { const u = (age * 1.6 + i / 3) % 1; V3.copy(p).addScaledVector(k.right(), sin(age * 4 + i * 2) * .06); V3.y += u * .4; dot(ink, k, V3, r * (.5 + u), col, o * (1 - u)); } }
// The beat in which a strong cut breaks it off, from everywhere: a gold ring that closes. Only the ones that have such a beat.
function window_(k, B, ink, t, from, to, names, r, up) {
  if (t < from || t > to) return; const u = (t - from) / (to - from); k.bone(V3, B, ...names); V3.y += up * B.h; const x = k.right(), y = k.up(), R = r * (1.5 - .6 * u); let px, py;
  for (let i = 0; i <= 18; i++) { const s = i / 18 * TAU, X = cos(s), Y = sin(s); if (i) { V1.copy(V3).addScaledVector(x, px * R).addScaledVector(y, py * R); V2.copy(V3).addScaledVector(x, X * R).addScaledVector(y, Y * R); g.copy(V3).addScaledVector(x, X * R * .82).addScaledVector(y, Y * R * .82); h.copy(V3).addScaledVector(x, px * R * .82).addScaledVector(y, py * R * .82); ink.quad(V1, V2, g, h, GOLD, .95, .5); } px = X; py = Y; }
}
function cap(k, ink, B, e, i, open, o, nod) { // a mushroom on its back: hat wide, or folded round its stem
  k.bone(c, B, 'chest', 'spine'); side(a, c, e.yaw, (i ? -1 : 1) * B.r * .42); a.x -= sin(e.yaw) * B.r * (i ? .5 : .1); a.z -= cos(e.yaw) * B.r * (i ? .5 : .1); a.y += B.h * .3;
  const r = B.h * .2, w = r * (.42 + .85 * open), x = k.right(), tall = r * (1.35 - .5 * open), n = 7; b.copy(a); b.y += r * .95; b.addScaledVector(x, nod * r); ink.stroke(a, b, r * .55, 0xf3ead2, o, .85);
  for (const [f, col, top] of [[1.14, 0x7a4a2a, 0x7a4a2a], [1, i ? 0xe6954a : 0xd8683c, 0xffc98a]]) for (let j = 0; j < n; j++) { const s = j / n * PI, s2 = (j + 1) / n * PI, at = (out, q, z) => { out.copy(b).addScaledVector(x, cos(q) * w * f * z + sin(q) * nod * r * .4); out.y += sin(q) * tall * f * z; return out; }; ink.quad(at(V1, s, 1), at(V2, s2, 1), at(V3, s2, 0), at(V4, s, 0), col, o, o, top); }
  for (const m of [-1, 1]) dot(ink, k, V4.copy(b).addScaledVector(x, m * w * .42).setY(b.y + tall * (m > 0 ? .5 : .34)), r * .13, 0xfff3dc, o);
}
function lotus(k, ink, B, e, open, o, bend) { // petals round one point, from a bud to a flower
  if (o <= 0) return; k.bone(c, B, 'x_lotus', 'x_bud', 'spine'); c.y += B.h * .12; const x = k.right(), y = k.up(), l = B.h * (.26 + .12 * open);
  for (const [n, f, col] of [[5, 1, PETAL], [4, .7, 0xffd9e6]]) for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, s = u * (.18 + 1.25 * open) + bend * .7, w = l * .2 * (1 + open * .4) * f; g.copy(x).multiplyScalar(sin(s)).addScaledVector(y, cos(s)); h.copy(x).multiplyScalar(cos(s)).addScaledVector(y, -sin(s)); V1.copy(c); V2.copy(c).addScaledVector(g, l * f * .55).addScaledVector(h, w); V3.copy(c).addScaledVector(g, l * f); V4.copy(c).addScaledVector(g, l * f * .55).addScaledVector(h, -w); ink.quad(V1, V2, V3, V4, col, .95 * o, .95 * o, 0xffffff); }
  dot(ink, k, c, l * .16, GOLD, open * o);
}
function stampOf(ink, s, i, o) { // on the ground, in the middle of its own circle
  const r = s.range * .42, y = s.y + .1, n = [28, 4, 10][i]; let first = null;
  for (let j = 0; j <= n; j++) { const w = j / n * TAU + (i === 1 ? PI / 4 : 0), q = i === 2 && j % 2 ? r * .45 : i === 1 ? r * 1.15 : r; V1.set(s.x + sin(w) * q, y, s.z + cos(w) * q); if (first) flat(ink, d, c.copy(V1), .13, PAPER, .95 * o); d.copy(first ? c : V1); first = true; }
}

// ---- how each kind answers a cut: on top of the blow (view_impact.js), in the way of its own body. light: every cut that is
// not braced. big: a strong one, or one that breaks it off. Channels of beasts/_move.js, swinging back with the blow.
export const REACT = {
  ...FOES.REACT,
  vonkel: { light: { taily: 52, tailc: 18 }, big: { tail: -60, frz: .12, flz: -.1, hrz: -.1 } }, theepo: { light: { hr: 12, y: .02 }, big: { hr: 26, np: -22 } }, porsela: { light: { hr: 7 }, big: { lean: 20, as: -20, ap: 60 } },
  zijdra: { light: { w: 26, wt: 18 }, big: { y: -.12, np: 18, w: -30 } }, bambas: { light: { earr: 60 }, big: { ear: -55, hz: .14 } }, mosso: { light: { hr: 8, tail: 16 }, big: { roll: 9, lean: 14 } },
  vliero: { light: { roll: 15, wt: -26, w: 18 }, big: { w: 62, pitch: -20, up: -.2 } }, tingel: { light: { hr: 17 }, big: { np: 32, hp: 18 } }, dakko: { light: { tail: 16, sq: -.03 }, big: { y: -.1, tail: 46, fx: .05, hx: .05 } },
  geodor: { light: { hr: 10, hy: 8 }, big: { np: 24, y: -.08, hr: 18 } }, lumi: { light: { ear: 48, up: .04 }, big: { as: 55, tail: -34 } }, inkra: { light: { bend: 14, twist: 12, taily: 24 }, big: { w: -46, tail: -40, bend: 18 } },
  kwaki: { light: { hr: 12, lean: 7 }, big: { lean: 22, hr: 16 } }, zegella: { light: { sq: .05, lean: 6 }, big: { lean: 17, np: 22 } }, lotil: { light: { hr: 6, np: 9 }, big: { np: 24, y: -.06 } },
  snippo: { light: { hr: 14, ear: 18 }, big: { np: 30, hp: 16 } }, trommo: { light: { sq: -.06, y: -.02 }, big: { ap: 70, y: -.05 } }, oeli: { light: { roll: 9, w: 18 }, big: { w: 70, sq: .06 } }, lampio: { light: { lean: 14, taily: 26 }, big: { roll: 34, taily: 60 } }, mooguard: { light: { hr: 9, bend: 5 }, big: { bend: -12, hr: 16, alp: 40, als: 24 } }, hornlance: { light: { hr: 9, bend: 5 }, big: { bend: -12, hr: 16, alp: 40, als: 24 } }, ironyoke: { light: { hr: 5, bend: 3 }, big: { bend: -8, hr: 10, alp: 24 } }, horncaptain: { light: { hr: 9, bend: 5 }, big: { bend: -12, hr: 16, alp: 40, als: 24 } }, sleet: { light: { hr: 13, np: -8 }, big: { wf: -.9, w: 60, np: -24, pitch: -8 } },
};
// How each kind lies when it is over: on top of going down on its side, once it has landed. Always eyes shut, never hurt.
export const REST = {
  ...FOES.REST,
  vonkel: { tail: -26, tailc: 34, hp: 12 }, theepo: { hp: 8, sq: -.05 }, porsela: { lean: 12, as: -26, ap: 24, ae: 30 }, zijdra: { w: -62, wf: .8, tail: -12 }, bambas: { hz: .16, hfy: .05, ear: -44, tailc: 20 }, mosso: { sq: -.12, y: -.05, hp: 12 },
  vliero: { w: -48, wf: .9, spin: 40, tail: -22 }, tingel: { np: 18, hp: 16, ear: -20 }, dakko: { sq: -.1, tail: -18, hp: 12 }, geodor: { np: 20, hp: 18, y: -.08 }, lumi: { tailc: 40, tail: -20, hp: 14, ear: -24 }, inkra: { np: 14, tailc: 24, taily: 20, w: -30 },
  kwaki: { lean: 9, sq: -.08 }, zegella: { sq: -.12, y: -.05, np: 12 }, lotil: { np: 16, hp: 14, sq: -.06 }, snippo: { np: 14, tailc: 30, ear: -26 }, trommo: { ap: 26, hp: 12 }, oeli: { w: 34, wt: -20, hp: 12 }, lampio: { lean: 14, w: -34, taily: 26 }, mooguard: { alp: 20, bend: 6 }, hornlance: { alp: 20, bend: 6 }, ironyoke: { alp: 20, bend: 6 }, horncaptain: { alp: 20, bend: 6 }, sleet: { np: 30, hp: 20, wf: -.5, w: -14 },
};
export const shapeOf = B => { const by = B.body?.form.rig.by || {}; return { four: by.fr1 !== undefined, arms: by.pr1 !== undefined, wings: by.wl1 !== undefined }; };
const made = {};
export function ownClip(B, e) {
  const q = e.cue, own = q && OWN[q.id]; if (!own) return undefined; const s = shapeOf(B), key = q.id + q.lock + sideOf(e, q) + (s.four ? 'f' : 'h');
  return made[key] ||= own.clip({ ...s, lock: q.lock, side: sideOf(e, q) });
}
// Lampio does not walk: its lamp goes left and right in turn.
export const sideOf = (e, q) => q.id === 'tassel' ? (Math.floor((e.sequence || 0) / 3) % 2 ? -1 : 1) : q.side || 1;
