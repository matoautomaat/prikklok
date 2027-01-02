// What a blow does to the picture. The rules (rt_hits.js) only say: hit, how hard, by whom. Here the two who touch stand still
// for a moment (never the game, never a button), the body gives way in the direction of the blow, bits of its own family
// fly off, the lens is nudged and the phone taps. Nothing here is ever read back by the rules, so a replay stays equal.
// Every size, time and weight stands in WEIGH: one place to tune.
import { elementOf, paintOf } from './view_look.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { HUE } from './view_wand.js';
import { CH, compile } from '../echo/beasts/_move.js';
import { DOWN, SLIDE } from './rt_hits.js';
import { INK } from './view_ink.js';
import { dye } from './own_colour.js';
import { REACT, REST } from './view_own.js';
import { createDeaths, adrift, tossed } from './view_death.js';
import { GREAT, greatOf } from './view_force.js';
import { quaked } from './view_quake.js'; // SKYHOLD
import { kindOf as moveOf } from './view_moves.js';

const { sin, cos, PI, min, max, abs, exp, random, hypot, atan2 } = Math, TAU = PI * 2;
const C = Object.fromEntries(CH.map((k, i) => [k, i])), V = () => new T.Vector3();
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// still: seconds the two who touch stand still · amp: how far the body gives way · cut: length of the bright line in metres
// push: metres the lens moves along with the blow · zoom: how much closer it comes · bits: how much comes off · buzz: the phone, ms
// PHONE: the light is added before the picture is made lighter for the glass: a fifth of white over a black giant still came out as half grey, at every blow. This much shows as a short glow.
export const GIANT_LIGHT = .05, SOAK = .6; // SOAK: seconds an animal keeps the colour of the element that struck it
export const LONGEST = .11, PUSH = .06, ONE = .25; // ONE: two heavy blows so close together move the lens once
export const WEIGH = {
  tick:      { still: 0,    amp: .14, cut: 0,    push: 0,   zoom: 0,    bits: 1,  buzz: 0 },
  braced:    { still: .03,  amp: .18, cut: .6,   push: 0,   zoom: 0,    bits: 0,  buzz: 6 },
  light:     { still: .036, amp: .7, cut: 1.35,  push: 0,   zoom: 0,    bits: 5,  buzz: 10 },
  spell:     { still: .065, amp: .88, cut: 0,    push: .025, zoom: 0,   bits: 7,  buzz: 12 },
  third:     { still: .08, amp: .98, cut: 1.8, push: .03, zoom: .004, bits: 10, buzz: 16 },
  heavy:     { still: .105, amp: 1.32, cut: 2.35, push: .06, zoom: .018, bits: 14, buzz: 24 },
  answer:    { still: .11,  amp: 1.6, cut: 2.8, push: .06, zoom: .03,  bits: 18, buzz: [18, 20, 40] }, // your blow after a clear dodge
  interrupt: { still: .095, amp: 1.25, cut: 2,   push: .06, zoom: .02,  bits: 9,  buzz: [22, 24, 14] },
  break:     { still: .11,  amp: 1.45, cut: 0,    push: .05, zoom: .05,  bits: 12, buzz: [28, 26, 34] },
  last:      { still: .11,  amp: 1.6, cut: 2.2,  push: .06, zoom: .06,  bits: 24, buzz: [40, 34, 70] },
};
const CRIT = { still: .02, amp: .14, push: .02, zoom: .008, bits: 3 };
export const kindOf = e => e.answer && !e.braced && e.tier !== 'tick' ? 'answer' : e.broke ? 'interrupt' : e.braced && !greatOf(e) ? 'braced' : WEIGH[e.tier] ? e.tier : e.heavy ? 'heavy' : e.combo ? 'light' : 'spell';
export function weigh(kind, crit) {
  const w = WEIGH[kind]; if (!crit || kind === 'tick') return w;
  return { ...w, still: min(LONGEST, w.still + CRIT.still), amp: w.amp + CRIT.amp, push: min(PUSH, w.push + CRIT.push), zoom: w.zoom + CRIT.zoom, bits: w.bits + CRIT.bits };
}

// What each kind is made of, and the two colours of what comes off. No blood: hair, down, shards, leaves, drops.
export const MATTER = {
  vonkel: ['fur', 0xee7420, 0xffcf7a], theepo: ['shell', 0xe8f1ee, 0x86b6cc], porsela: ['shell', 0xf4f7fa, 0x7fa6df], zijdra: ['water', 0x9fe3f2, 0xe9fdff],
  bambas: ['plant', 0x6aac34, 0xd6e86a], mosso: ['plant', 0x4f8a2c, 0xb4dc55], vliero: ['feather', 0xf7e3a1, 0xb9a3ea], tingel: ['fur', 0xe0a23c, 0xffeeb0],
  dakko: ['stone', 0x7f8d99, 0xc9b28d], geodor: ['stone', 0x8f6fd0, 0xe0c8ff], lumi: ['fur', 0xaab2f0, 0xffffff], inkra: ['water', 0x2b3c63, 0x8fa4e6],
  kwaki: ['water', 0x67c9d8, 0xd6fbff], zegella: ['stone', 0xb8776c, 0xf0d1bd], lotil: ['plant', 0xf0a6bd, 0x8fc777], snippo: ['fur', 0xcf5f2e, 0xffd9b0],
  trommo: ['fur', 0xa85f2c, 0xf2cf8e], oeli: ['feather', 0x8f86c9, 0xe9e4ff], lampio: ['water', 0x7ed5e6, 0xffd98a], sleet: ['shell', 0xe9f6fc, 0x9fd8f2], mooguard: ['fur', 0x2c2a30, 0xf1e6d8], brinehound: ['shell', 0xf2f7f4, 0x56706c], wreckclaw: ['shell', 0x6b5240, 0xffc46b], reedwraith: ['plant', 0x5d6034, 0xe3d6b0], leafreaper: ['plant', 0xe2742c, 0xf2b23a], thornboar: ['plant', 0x6a4a30, 0x7f9a3e], eavesfang: ['shell', 0x868c98, 0xffb347], shroudwing: ['feather', 0x8c8794, 0xe6dfc8], weirfang: ['scale', 0x2f5a50, 0x9fd6e8], shearlynx: ['plant', 0x37622f, 0x9ab45a], hollowmount: ['plant', 0x85603f, 0xe0b878], hornlance: ['fur', 0x7a4424, 0xe0b070], ironyoke: ['stone', 0x3a3840, 0xffb060], horncaptain: ['fur', 0xe9dcc6, 0xd03a2a],
  ashyoke: ['stone', 0x3a3436, 0xff7a2a], uninvited: ['fur', 0x8b8496, 0xf3efff], plough: ['plant', 0x8a4a2e, 0xf2a93b], croaker: ['water', 0x5fb7b0, 0xe6fbff], nian: ['fur', 0xd64b3c, 0xffcf6b], krakel: ['stone', 0x8e8a9b, 0xc7b8ea], diepbek: ['water', 0x3d8fb0, 0xc7f4ff], donderwiek: ['feather', 0x6c7fc4, 0xf6e68d], holle: ['stone', 0x6f6a6a, 0xd9c6a0],
};
// The one small thing each kind leaves when it is beaten (closing, below), and its colour.
export const LEAVES = { vonkel: ['ember', 0xffb03a], snippo: ['inward', 0xff8a3a], lumi: ['dim', 0xdfe6ff], tingel: ['bells', 0xffe08a], trommo: ['ripple', 0xf2cf8e], mosso: ['spores', 0xb9d77a], dakko: ['plates', 0x8d9ba6],
  geodor: ['ripple', 0xb795ff], zegella: ['plates', 0xe0b9a6], bambas: ['leaf', 0x7dbb3e], theepo: ['steam', 0xffffff], oeli: ['feather', 0xb0a7ea], vliero: ['feather', 0xf7dd8a], porsela: ['ripple', 0x8fb7ee], kwaki: ['bubble', 0xaeeff6],
  zijdra: ['ripple', 0x9fe3f2], inkra: ['along', 0x6f9bff], lampio: ['pool', 0xffd98a], sleet: ['feather', 0xd5f1ff], mooguard: ['bells', 0xc9a45a], brinehound: ['bubble', 0xbfe9e0], wreckclaw: ['dim', 0xffc46b], reedwraith: ['spores', 0xe2f08a], leafreaper: ['leaf', 0xe2742c], thornboar: ['leaf', 0x7f9a3e], eavesfang: ['dim', 0xffb347], shroudwing: ['feather', 0xe6dfc8], weirfang: ['drop', 0x9fd6e8], shearlynx: ['leaf', 0x9ab45a], hollowmount: ['dim', 0xe0b878], hornlance: ['bells', 0xc9a45a], ironyoke: ['plates', 0x6a6670], horncaptain: ['bells', 0xffd98a], lotil: ['petal', 0xf39ab8], ashyoke: ['inward', 0xff8a3a], uninvited: ['inward', 0xc9c3d6], plough: ['leaf', 0xe2742c], croaker: ['bubble', 0xe6fbff], nian: ['inward', 0xffb13d], krakel: ['plates', 0xb3a7d6], diepbek: ['bubble', 0x9fdcf2], donderwiek: ['feather', 0x8fa2e8], holle: ['plates', 0x9a9088] };
// What an element itself throws off: [shape, colour, its light, size, up or down (m/s2), speed, how long]
export const SPILL = { fire: ['plant', 0xff6a1c, 0xffd65a, .13, -5, .9, .5], ice: ['shell', 0xc9f4ff, 0xffffff, .12, 9, 2.6, .5], lightning: ['fork', 0x5cc4ff, 0xffffff, .2, 0, 2.4, .2], water: ['water', 0x49c8ff, 0xe6fcff, .1, 10, 2.6, .6],
  wind: ['fur', 0x8af5dc, 0xffffff, .24, .4, 3.4, .42], shadow: ['water', 0x7a4bd0, 0xd3a8ff, .085, -2.4, .9, .6], gravity: ['stone', 0xb84fc0, 0xffb8f4, .075, 15, 1.7, .5], poison: ['water', 0x8fd84a, 0xeaffb0, .1, -1.6, .8, .6] };
const WHITE = new T.Color(0xffffff), light = new T.Color();
const NONE = ['fur', 0xe6d3b0, 0xffffff], INKY = 0x202b3d, DUST = 0xe9d6b4, GOLD = 0xffcf4a, STAR = 0xffe98a;
export const matterOf = e => MATTER[e?.species] || NONE;

// From the blow to rest again: gives way at once, swings back past the middle, stands. peak: how late this part of the body is.
function give(t, peak, first) {
  if (t < peak) return first + (1.12 - first) * smooth(t / peak);
  const u = t - peak; return exp(-u * 9.5) * cos(u * 15) * (peak ? 1.12 : 1);
}

const flatten = v => compile({ dur: 1, hold: true, keys: [[1, v]] }).tracks.map(q => [q.i, q.v[1]]), rests = Object.fromEntries(Object.entries(REST).map(([id, v]) => [id, flatten(v)]));
const answers = Object.fromEntries(Object.entries(REACT).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).map(([k, v]) => [k, flatten(v)]))]));
const SIDED = new Set(['taily', 'hr', 'hy', 'lean', 'roll', 'twist'].map(k => C[k]));

export function createImpact({ ink, art = null, beast, floor, you, cam, camera, input, ramp = () => null }) {
  const a = V(), b = V(), c = V(), d = V(), n = V(), ax = V(), ay = V(), az = V(), p0 = V(), p1 = V(), p2 = V(), p3 = V();
  const bodies = new Map(), heft = e => 1.25 - .55 * moveOf({ id: e.species }).w; // beast -> how it stands after the last blow
  const dizzy = new Map(); // ran its head into something: the stars without the full bar
  const looks = new Map(); // looks aside for a moment
  const closings = []; // what a kind leaves behind, at most two at a time
  const cuts = Array.from({ length: 10 }, () => ({ left: 0, at: V(), dir: V() }));
  const bits = Array.from({ length: 128 }, () => ({ left: 0, at: V(), v: V() }));
  const puffs = Array.from({ length: 22 }, () => ({ left: 0, at: V(), v: V() }));
  const rings = Array.from({ length: 10 }, () => ({ left: 0, at: V() }));
  const lens = { x: 0, z: 0, zoom: 0, t: 1, still: 0 };
  let nc = 0, nb = 0, np = 0, nr = 0, age = 0, low = false, reduced = false, player = null, slow = 0;

  const deaths = createDeaths({ ink, floor, camera, kit: { bit, puff, ring } }); // DEATHS

  // ---- the body
  const tallOf = B => (B.h || .6) * B.size / B.tall;
  function own(B, e) {
    let s = bodies.get(B); if (s) { s.e = e; return s; }
    s = { B, e, still: 0, rate: 1, t: 9, amp: 0, dx: 0, dz: 0, swing: 0, kind: '', hold: V(), shown: V(), off: V(), n: 0, quiet: 0, was: B.touch, seen: false, unit: 1, small: 1, air: 0, bright: 0, shine: 9, tint: null, el: '', how: null };
    s.unit = max(.2, (B.body?.form?.size || 1) * B.size); s.small = clamp(.75 / tallOf(B), .4, 1) * (e.boss ? .4 : 1);
    const tick = B.tick;
    // The clock of this one body. Never quite zero: its hair and gait divide by it.
    B.tick = (dt, near, simple) => tick.call(B, dt * s.rate, near, simple);
    B.touch = (M, dt, mood) => layer(s, M, s.was ? s.was(M, dt, mood) || mood : mood, dt);
    bodies.set(B, s); return s;
  }
  function let_go(s) { s.B.flash = 0; const q = s.B.body?.mat?.eb?.ebSoak?.value; if (q) q.w = 0; if (s.tint) s.B.ink?.(); if (s.B.body && s.B.what === 'catch-breath') s.B.do('idle'); delete s.B.tick; if (s.was) s.B.touch = s.was; else delete s.B.touch; }

  function layer(s, M, mood, dt = 0) {
    const A = M.act, e = s.e, yaw = s.B.root.rotation.y, k = s.amp * (reduced ? .5 : 1), m = 1 / s.unit, calm = reduced ? .6 : 1; // m: one metre in the measure of this body
    if (s.t < 1 && k) {
      const x = s.dx * cos(yaw) - s.dz * sin(yaw), z = s.dx * sin(yaw) + s.dz * cos(yaw);
      const body = k * give(s.t, 0, 1), head = k * give(s.t, .035, .8), far = k * give(s.t, .07, .45), go = .17 * m * body;
      A[C.fwd] += z * go; A[C.side] += x * go; A[C.y] -= .045 * abs(body);
      A[C.pitch] += z * 21 * body; A[C.lean] -= x * 25 * body; A[C.twist] += s.swing * 17 * body; A[C.sq] -= .2 * body;
      A[C.bend] += z * 13 * head; A[C.hp] += z * 29 * head; A[C.hr] -= x * 21 * head; A[C.hy] += (x * 34 + s.swing * 20) * head;
      A[C.ear] -= 46 * abs(far); A[C.earo] += 12 * far; A[C.tail] += 34 * far; A[C.taily] -= (x * 46 + s.swing * 30) * far; A[C.tailc] += 16 * far;
      A[C.w] += 34 * far; A[C.as] += 34 * far; A[C.ap] += 18 * far;
      A[C.open] += .9 * max(0, head) * (k > .5 ? 1 : .4);
      if (s.how) { const u = give(s.t, .05, .6) * (reduced ? .5 : 1), to = s.swing || 1; for (const [i, v] of s.how) A[i] += v * u * (SIDED.has(i) ? to : 1); } // and in its own way
      // Small ones come off the ground for a moment.
      if (s.air && s.still <= 0 && s.t < .24) A[C.up] += 4 * (s.t / .24) * (1 - s.t / .24) * s.air * m * calm;
      // Small ones squeeze their eyes shut, a big blow opens them wide.
      const eyes = clamp(1 - s.t / .24);
      if (k > 1.05) { A[C.wide] += .9 * eyes; A[C.lid] = 0; } else if (k > .3) A[C.lid] = max(A[C.lid], smooth(eyes * 1.6));
      if (s.still > 0 && !reduced) { s.n++; const j = (s.n % 2 ? 1 : -1) * .018 * m * min(1, k + .4); A[C.side] += z * j; A[C.fwd] += x * j; }
      if (k > .3) mood = 'worried';
      if (s.el && s.still <= 0 && s.t < .55) { // every element is felt in its own way
        const w = k * (1 - s.t / .55) * (reduced ? .5 : 1), q = age;
        switch (s.el) {
          case 'lightning': { const j = sin(q * 74) * w; A[C.twist] += 9 * j; A[C.hy] += 15 * j; A[C.hr] += 9 * sin(q * 61) * w; A[C.ear] += 60 * w; A[C.tailc] += 26 * j; A[C.wide] += .8 * w; A[C.lid] = 0; break; }
          case 'ice': A[C.lean] += 4 * sin(q * 48) * w; A[C.hr] += 7 * sin(q * 48 + 1) * w; A[C.sq] -= .1 * w; A[C.w] -= 20 * w; A[C.tail] -= 26 * w; break;
          case 'fire': A[C.up] += .16 * m * abs(sin(min(1, s.t / .5) * TAU)) * w * s.small; A[C.tail] += 40 * w; A[C.hy] += 22 * sin(q * 17) * w; A[C.wide] += .5 * w; break;
          case 'water': A[C.hr] += 20 * sin(q * 30) * w; A[C.ear] += 24 * sin(q * 30 + 1) * w; A[C.lean] += 8 * sin(q * 30 + .5) * w; break;
          case 'wind': A[C.lean] -= x * 20 * w; A[C.pitch] += z * 16 * w; A[C.taily] -= x * 50 * w; A[C.ear] -= 40 * w; break;
          case 'gravity': A[C.sq] -= .2 * w; A[C.y] -= .08 * w; A[C.hp] += 24 * w; A[C.w] -= 30 * w; break;
          default: A[C.hp] += 18 * w; A[C.y] -= .05 * w; A[C.hy] += 12 * sin(q * 9) * w; // shadow, poison
        }
      }
    }
    if (quaked(e, A, m, dt, age, reduced)) mood = 'worried'; // SKYHOLD: too heavy to float, it is only shaken
    const flung = tossed(s, A, s.B.body.form, m, dt, age, reduced); // thrown, or lying where it fell (view_death.js)
    if (flung) mood = flung;
    else if (adrift(s, A, s.B.body.form, m, dt, age, reduced)) mood = 'worried'; // SKYHOLD: it hangs in the air
    else if (e.broken > 0) {
      // Knocked off its feet, then it sits there with its head going round; just before the end it shakes itself awake.
      const full = e.boss ? DOWN.boss : DOWN.small, gone = full - e.broken, left = e.broken, w = smooth((gone - .2) / .4) * smooth(left / .3);
      const q = age * 4.4, over = clamp(gone / .62), fall = sin(PI * smooth(over)) * (1 - over * .3) * s.small * calm, to = s.swing || (s.dx > 0 ? 1 : -1);
      A[C.roll] += to * 78 * fall + 7 * sin(q) * w * s.small; A[C.tip] -= 16 * fall; if (s.still <= 0) A[C.up] += .24 * m * fall;
      A[C.lean] += 7 * sin(q + .4) * w; A[C.hr] += 21 * sin(q - .5) * w; A[C.hp] += (9 + 13 * cos(q)) * w; A[C.hy] += 17 * cos(q - .4) * w;
      A[C.x] += .07 * sin(q) * w; A[C.y] -= .07 * w; A[C.ear] -= 26 * w; A[C.tail] -= 22 * w; A[C.w] -= 14 * w; A[C.lid] = max(A[C.lid], .45 * w);
      if (left < .36) { const h = sin(age * 46) * smooth(left / .3) * (reduced ? 7 : 22); A[C.hy] += h; A[C.hr] += h * .5; A[C.ear] += h; A[C.lean] += h * .3; }
      mood = 'worried';
    } else if (dizzy.get(e) > 0) {
      const w = smooth(dizzy.get(e) / .3), q = age * 5; A[C.hr] += 19 * sin(q) * w; A[C.hy] += 15 * cos(q) * w; A[C.lean] += 7 * sin(q + .5) * w; A[C.y] -= .06 * w; A[C.hp] += 12 * w; A[C.ear] -= 24 * w; A[C.lid] = max(A[C.lid], .45 * w); mood = 'worried';
    } else if (e.stun > 0) { // its own attack was broken off: where did that come from?
      const w = clamp(e.stun / .3); A[C.wide] += .9 * w; A[C.hy] += 17 * sin(age * 19) * w; A[C.ear] -= 34 * w; A[C.y] -= .07 * w; A[C.pitch] -= 9 * w; mood = 'worried';
    }
    const l = looks.get(e); if (l) { const w = smooth(l.t / .2) * smooth((LOOK - l.t) / .1), at = clamp((((atan2(l.at.x - e.x, l.at.z - e.z) - yaw) % TAU + TAU + PI) % TAU - PI) / .9, -1, 1), to = (at < 0 ? -1 : 1) * max(abs(at), .75); /* clearly aside, also when its Echo stood behind you */ A[C.hy] += 52 * to * w; A[C.ny] += 24 * to * w; A[C.yaw] += 26 * to * w; A[C.twist] += 12 * to * w; A[C.ear] += 24 * w; A[C.wide] += .7 * w; A[C.hp] += 8 * w; }
    A[C.open] = clamp(A[C.open], 0, 1.1); A[C.lid] = clamp(A[C.lid]);
    return mood;
  }

  // ---- where, and which way
  function away(e, from) { // unit vector of the blow, over the ground
    const x = e.x - (from?.x ?? e.x), z = e.z - (from?.z ?? e.z), l = hypot(x, z);
    return l > .05 ? n.set(x / l, 0, z / l) : n.set(sin(player?.yaw || 0), 0, cos(player?.yaw || 0));
  }
  const ground = (x, y, z) => { const g = floor(x, z, y); return Number.isFinite(g) && abs(g - y) < 1 ? g : y; };
  // On the skin that faces the blow, a hand's breadth towards the lens so the body never hides it.
  function skin(out, B, chest, dir) {
    const r = (B?.r || .4) * (B ? B.size / B.tall : 1);
    out.copy(chest).addScaledVector(dir, -min(.8, r * .78));
    return out.addScaledVector(d.copy(camera.position).sub(out).normalize(), .16);
  }

  // ---- things in the air
  function mark(at, dir, w, col, o) { const m = cuts[nc++ % cuts.length]; m.at.copy(at); m.dir.copy(dir).normalize(); Object.assign(m, { size: w, col, life: .12, star: 0, gold: false, dull: false, ring: 0 }, o); m.left = m.life; }
  function bit(kind, at, v, col, edge, size, life, g) { const m = bits[nb++ % bits.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { kind, col, edge, size, left: life, life, g, turn: random() * TAU, spin: (random() - .5) * 17, sway: random() * TAU, y: ground(at.x, at.y, at.z) }); }
  function puff(at, v, col, size, life) { const m = puffs[np++ % puffs.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { col, size, left: life, life, turn: random() * TAU }); }
  function ring(e, col, from, to, life, y = .06) { const m = rings[nr++ % rings.length]; m.at.set(e.x, ground(e.x, e.y || 0, e.z) + y, e.z); Object.assign(m, { col, from, to, left: life, life }); }

  const SIZE = { fur: .115, feather: .12, shell: .09, stone: .1, water: .085, plant: .125 }, FALL = { fur: 3.2, feather: 2.2, shell: 11, stone: 12, water: 10, plant: 3 };
  function shed(e, at, dir, amount, force = 1, round = false) {
    const [kind, col, edge] = matterOf(e), B = beast(e), big = clamp((B?.h || .6) * (B ? B.size / B.tall : 1), .5, 1.6);
    const count = max(1, Math.round(amount * (kind === 'feather' ? .6 : 1) * (reduced ? .4 : low ? .6 : 1)));
    for (let i = 0; i < count; i++) {
      const h = (round ? random() * TAU : atan2(dir.x, dir.z) + (random() - .5) * 2.3), r = (1 + random() * 2.1) * force * (kind === 'fur' || kind === 'plant' || kind === 'feather' ? .8 : 1);
      a.set(sin(h) * r, (1.1 + random() * 1.9) * force, cos(h) * r);
      const s = SIZE[kind] * (.7 + random() * .6) * (.75 + big * .4), light = i % 3 === 0, wide = .16 * big; // from all over the spot, not out of one point
      b.set(at.x + (random() - .5) * wide * 2 + sin(h) * wide, at.y + (random() - .4) * wide * 2, at.z + (random() - .5) * wide * 2 + cos(h) * wide);
      bit(kind, b, a, light ? edge : col, light ? col : edge, s, .42 + random() * .4 + (FALL[kind] < 4 ? .25 : 0), FALL[kind]);
    }
  }
  function spill(element, at, dir, count, own = null) {
    const k = SPILL[element]; if (!k) return; const [kind, inner, rim, size, g, speed, life] = k, col = dye(own, inner), edge = dye(own, rim); if (reduced) count = min(2, count); else if (low) count = Math.ceil(count * .6);
    for (let i = 0; i < count; i++) {
      const h = element === 'wind' ? atan2(dir.x, dir.z) + (random() - .5) * .9 : i / count * TAU + random(), v = speed * (.6 + random() * .7);
      const wide = speed < 2 ? .22 + random() * .22 : .14; // slow bits start around the body, never as a lump before the face
      b.set(at.x + sin(h) * wide, at.y + (random() - .5) * (speed < 2 ? .6 : .34), at.z + cos(h) * wide);
      bit(kind, b, a.set(sin(h) * v, g > 8 ? 1 + random() * 1.6 : g < 0 ? .5 + random() * .5 : (random() - .4) * v, cos(h) * v), col, edge, size * (.7 + random() * .6), life * (.75 + random() * .5), g);
    }
  }
  function dust(e, dir, count, size = .2) {
    if (reduced) count = min(2, count);
    for (let i = 0; i < count; i++) {
      const h = atan2(dir.x, dir.z) + (i / max(1, count - 1) - .5) * 2.4, r = .9 + random() * 1.1;
      b.set(e.x + dir.x * .1 + sin(h) * .18, ground(e.x, e.y || 0, e.z) + .07, e.z + dir.z * .1 + cos(h) * .18);
      puff(b, a.set(sin(h) * r, .35 + random() * .4, cos(h) * r), DUST, size * (.7 + random() * .7), .3 + random() * .2);
    }
  }
  function splash(at, dir, count, size) { // the brush leaves a few dark drops
    if (reduced) return;
    for (let i = 0; i < (low ? count * .6 : count); i++) {
      const h = atan2(dir.x, dir.z) + (random() - .5) * 2.6, r = 1.6 + random() * 2.4;
      bit('ink', at, a.set(sin(h) * r, .5 + random() * 2.2, cos(h) * r), INKY, INKY, size * (.5 + random() * .8), .2 + random() * .16, 8);
    }
  }

  // ---- one blow
  function nudge(dir, w) {
    if (cam && !cam.shake || reduced) return;
    if (w.push + w.zoom <= 0 || lens.t < ONE && hypot(lens.x, lens.z) + lens.zoom >= w.push + w.zoom - 1e-6) return;
    lens.x = dir.x * w.push; lens.z = dir.z * w.push; lens.zoom = w.zoom; lens.t = 0;
  }
  function body(e, dir, w, kind, swing, col = null) {
    const B = beast(e); if (!B) return null;
    const s = own(B, e);
    if (!s.seen) { s.shown.copy(B.root.position); s.seen = true; }
    // Quick little hits, burning, do not stop it again and again; a stronger one always counts.
    const still = s.quiet > 0 && w.still < .09 ? 0 : w.still;
    if (still > s.still) { s.hold.copy(s.shown); s.still = still; s.rate = .03; s.quiet = still + .09; }
    if (kind === 'tick' && s.t < .3) return s;
    s.dx = dir.x; s.dz = dir.z; s.amp = w.amp * (.5 + .5 * s.small) * (e.boss ? 1 : heft(e)); s.air = (kind === 'third' ? .1 : w.amp > 1 ? .17 : 0) * s.small * (e.boss ? 1 : max(0, 1.5 - 1.5 * moveOf({ id: e.species }).w)); // a light one is thrown up a little, a heavy one only shakes
    s.t = 0; s.kind = kind; s.swing = swing; s.n = 0; s.el = ''; s.how = kind === 'tick' || kind === 'braced' || kind === 'last' || e.boss ? null : answers[e.species]?.[w.amp > .8 ? 'big' : 'light'] || null;
    // Two or three pictures of light, then its own colours again. Spells give the light their colour.
    s.bright = reduced ? .3 : kind === 'tick' ? .2 : kind === 'braced' ? .22 : kind === 'light' ? .85 : 1.25; if (e.boss) s.bright *= GIANT_LIGHT; s.shine = 0; // a giant fills the picture: at full strength it turned into one flat grey shape at every blow
    const f = B.body?.mat?.eb?.ebFlash?.value; if (f && !B.dark) { light.set(col ?? 0xffffff).lerp(WHITE, col ? .45 : 1); f.x = light.r; f.y = light.g; f.z = light.b; s.tint = true; }
    return s;
  }
  // A blow that takes much of its life bends it further than one that hardly touches it.
  const felt = (w, e, kind) => kind === 'tick' || !(e.to?.max > 0) ? w : { ...w, amp: w.amp * (.85 + .5 * clamp(e.amount / (e.to.max * .14))) };
  // chest: where its breast is (view.js). hero: did the player do this himself?
  function hit(e, chest) {
    const E = e.to, kind = kindOf(e), w = felt(GREAT[greatOf(e)] || weigh(kind, e.crit), e, kind), dir = away(E, e.from).clone(), B = beast(E), hero = e.from === player || !e.from;
    const swing = e.combo === 1 ? 1 : e.combo === 2 ? -1 : 0, own_ = hero && e.skill ? ramp(e) : null, col = own_?.[2] ?? INK[e.element] ?? INK.physical, at = skin(p0, B, chest, dir);
    const took = body(E, dir, w, kind, swing, e.combo && !e.bolt ? null : e.bolt ? HUE[e.element] || col : col); if (took) took.el = e.combo || kind === 'braced' || kind === 'tick' ? '' : e.element;
    if (took && kind !== 'braced') { const el = e.element && e.element !== 'physical' ? e.element : e.combo && art?.tint; if (el && el !== 'physical') { took.soak = max(took.soak || 0, kind === 'tick' ? .3 : kind === 'light' ? .55 : 1); took.of = elementOf(el); took.own = own_?.[2]; } } // LOOK: painted in the element for a moment
    if (hero && kind !== 'tick') { nudge(dir, w); if (w.buzz) input?.tick?.(w.buzz); }
    if (kind === 'tick') { shed(E, at, dir, 1, .6); return w; }
    const own = B ? clamp(tallOf(B), .6, 1.3) : 1, size = w.cut * own;
    if (kind === 'braced') { // a dull tock: it holds on
      mark(at, c.set(cos(E.yaw), .25, -sin(E.yaw)), size, 0xaeb9bf, { life: .1, dull: true }); return w;
    }
    // The bright line lies across the skin the way the blade went: down across, back up, straight down.
    const rx = dir.z, rz = -dir.x; // to the right of the one who strikes
    if (e.combo) c.set(rx * (e.combo === 1 ? -1 : e.combo === 2 ? 1 : .18), e.combo === 1 ? -.52 : e.combo === 2 ? .5 : -1.1, rz * (e.combo === 1 ? -1 : e.combo === 2 ? 1 : .18)); else c.set(rx * .6, .9, rz * .6);
    const duel = !!E.duel /* DUEL: its own crescent and its white body say it; nothing over them */, best = kind === 'answer', strong = best || kind === 'third' || kind === 'heavy' || kind === 'interrupt';
    if (art && e.combo) { // LOOK: star, sparks and, for a heavy one, a crack (W31: no circle on the ground); how they lie follows the blade: down across, back up, from above
      const grade = duel && best ? 1 : best || kind === 'heavy' || kind === 'third' ? 2 : strong || e.crit ? 1 : 0, el = duel ? 'physical' : best ? 'light' : e.element === 'physical' ? art.tint || 'physical' : e.element;
      art.hit(at, dir, grade, el, { roll: e.combo === 1 ? .42 : e.combo === 2 ? -.6 : 1.15, scale: duel ? .62 : clamp(own, .5, 1.1), across: e.combo === 1 ? .8 : e.combo === 2 ? -.8 : 0 });
      if (grade > 1 && hero) { art.ground('crack', E, best ? 1.5 : 1.15, el, .9); art.burst('physical', a.set(E.x, (E.y || 0) + .12, E.z).clone(), { n: 7, r: .8, size: 1.5 }); }
    } else mark(at, c, size, col, { life: strong || e.crit ? .15 : .115, star: own * (best ? .66 : e.crit ? .56 : kind === 'third' ? .32 : strong ? .52 : e.combo ? .26 : .38), gold: best || !!e.crit, ring: best ? .95 * own : e.combo ? 0 : .5 * own });
    if (duel) return w; // no tufts and no feathers from glass and steel: duel/view.js throws its own sparks and water
    shed(E, at, dir, e.combo ? w.bits : 2, best ? 1.4 : strong ? 1.15 : .75); // a spell throws off mostly itself
    spill(e.element, at, dir, e.combo ? 3 : strong ? 12 : 8, own_);
    if (e.combo && strong) splash(at, dir, best ? 8 : kind === 'third' ? 4 : 7, .06); // a light cut leaves only a line and a few bits: the fight stays in view
    if (strong || e.crit) dust(E, dir, best ? 6 : kind === 'third' ? 2 : 4);
    if ((kind === 'heavy' || kind === 'interrupt') && !e.combo) /* W31 */ ring(E, col, .3, 1.7, .32);
    if (best && !duel && !e.combo) { ring(E, GOLD, .3, 2.3, .4); ring(E, 0xfff3d6, .15, 1.4, .3, .08); }
    return w;
  }
  function interrupt(e, chest) {
    const E = e.to, dir = away(E, e.from).clone(), at = skin(p0, beast(E), chest, dir), r = reduced ? .5 : 1;
    // The ring that was drawing itself round it falls apart.
    for (let i = 0; i < (low ? 6 : 10); i++) {
      const h = i / 10 * TAU; b.set(chest.x + sin(h) * .5, chest.y + cos(h) * .5, chest.z).addScaledVector(d.copy(camera.position).sub(chest).normalize(), .2);
      bit('ringbit', b, a.set(sin(h) * 2.6 * r, cos(h) * 2.2 + .6, 0).applyAxisAngle(UP, atan2(d.x, d.z)), 0xfff1b0, INK[e.element] || GOLD, .13, .36, 5);
    }
    mark(at, c.set(0, 1, 0), 0, 0xfff1b0, { life: .19, star: .5, ring: .9 });
  }
  function stagger(e, chest) {
    const E = e.to, dir = away(E, e.from).clone(), w = WEIGH.break, hero = !e.from || e.from === player;
    body(E, dir, w, 'break', 0); if (hero) { nudge(dir, w); input?.tick?.(w.buzz); }
    if (E.duel) return; // DUEL
    mark(skin(p0, beast(E), chest, dir), c.set(.2, 1, 0), 0, GOLD, { life: .2, star: .62, gold: true, ring: 1 });
    shed(E, chest, dir, w.bits, 1.2, true); dust(E, dir, 6, .26); ring(E, STAR, .35, 2.1, .42);
  }
  // The last blow. How the body goes from here, by what beat it: view_death.js. Here only the blow itself; the very last one of a
  // hunt is bigger: the lens leans in for a moment (it is never taken away from you), and light runs out over the ground.
  function death(e, chest, F) {
    const E = e.to, dir = away(E, e.from).clone(), w = WEIGH.last, B = beast(E), own_ = (!e.from || e.from === player) && e.skill ? ramp(e) : null, col = own_?.[2] ?? INK[e.element] ?? INK.physical, all = !!e.last, blade = !!e.combo || !e.skill && e.element === 'physical';
    if (B?.body) {
      const s = bodies.get(B), h = tallOf(B), shown = s?.seen ? s.shown.clone() : B.root.position.clone(); if (s) { let_go(s); bodies.delete(B); }
      const r = deaths.start(e, { B, shown, F, h, small: clamp(.75 / h, .4, 1), rest: rests[E.species] || null });
      closings.unshift({ e, E, r, t: .34 - (r ? r.gone + .07 : 0), h, y: ground(E.x, E.y || 0, E.z) }); closings.length = min(3, closings.length);
    }
    lens.t = max(lens.t, ONE); nudge(dir, all ? w : WEIGH.heavy); input?.tick?.(all ? w.buzz : 24);
    if (all) slow = .4;
    mark(skin(p0, B, chest, dir), blade ? c.set(dir.z * -.7 * (e.combo === 2 ? -1 : 1), e.combo === 3 ? -1.6 : -.6, dir.x * .7 * (e.combo === 2 ? -1 : 1)) : c.set(0, 1, 0), blade ? (all ? 2.6 : 2) : 0, col, { life: .22, star: all ? .64 : .5, gold: all || !!e.crit, ring: blade ? 0 : all ? 1.2 : .8 });
    if (blade) { shed(E, chest, dir, 12, 1.25); splash(chest, dir, 7, .07); } else spill(e.element, chest, dir, 9, own_);
    if (all && !e.combo) { ring(E, GOLD, .4, 4.4, .75, .05); ring(E, 0xfff3d6, .2, 2.7, .55, .07); }
  }
  function hurt(e) { // you: clear, but you keep walking (the tap of the phone: integration.js)
    const from = e.from, dir = from ? away(e, from).clone() : n.set(0, 0, 0).clone();
    nudge(dir, { push: e.normal ? .014 : .045, zoom: 0 }); // STRIKES: hardly for a plain blow
  }

  // ---- once a picture, after the bodies have been put where the rules say
  function settle(F, dt) {
    player = F.player; slow = max(0, slow - dt); lens.t += dt;
    for (const e of F.enemies) if (e.hp > 0 && (e.fly || e.down > 0)) { const B = beast(e); if (B?.body && !bodies.has(B)) own(B, e); } // thrown without a blow: it tumbles all the same
    for (const s of bodies.values()) {
      const e = s.e, B = s.B, p = B.root.position; if (!B.body) continue;
      s.quiet = max(0, s.quiet - dt);
      if (s.shine < .3) { B.flash = s.bright * (s.shine < .03 ? 1 : exp(-(s.shine - .03) * 26)); s.shine += dt; }
      const paint = B.body.mat?.eb?.ebSoak?.value; // LOOK: the element runs over it and drains away; wet, burning or charged it keeps a trace of it
      if (paint) { const keep = e.hp > 0 ? e.burn > 0 ? 'fire' : e.shock > 0 ? 'lightning' : e.wet > 0 ? 'water' : '' : ''; s.soak = max(0, (s.soak || 0) - dt / SOAK); const k = max(smooth(min(1, s.soak * 1.5)) * .8, keep ? .22 : 0) * (reduced ? .6 : 1); if (k > 0) light.set(s.soak > .12 && s.own || paintOf(s.soak > .12 && s.of || keep || s.of)), paint.set(light.r, light.g, light.b, e.boss ? -k : k); else paint.w = 0; }
      const was = s.still; s.still = max(0, s.still - dt);
      if (was > 0 && s.still > 0) { p.copy(s.hold); s.rate = .03; }
      else {
        if (was > 0) s.off.copy(s.hold).sub(p); // from where it stood still to where it really is
        const speed = 1; s.rate = 1; s.t += dt * speed;
        s.off.multiplyScalar(exp(-dt * 30 * speed)); if (s.off.lengthSq() < 1e-6) s.off.set(0, 0, 0);
        p.add(s.off);
      }
      s.shown.copy(p);
    }
    deaths.settle(dt);
  }
  // The lens goes along with the blow and comes back; it never turns.
  function look() {
    if (lens.t > .4 || !camera) return;
    const k = lens.t < .04 ? smooth(lens.t / .04) : exp(-(lens.t - .04) * 13) * cos((lens.t - .04) * 9), z = lens.t < .09 ? smooth(lens.t / .09) : exp(-(lens.t - .09) * 9);
    camera.position.x += lens.x * k; camera.position.z += lens.z * k;
    if (lens.zoom && player) camera.position.lerp(c.set(player.x, player.y + 1, player.z), lens.zoom * z);
  }

  // ---- the one small thing each kind leaves: from .34 to 1.18 seconds after the last blow, calm, near the ground
  function closing(q) {
    const E = q.r ? { species: q.E.species, yaw: q.E.yaw, x: q.r.B.root.position.x, z: q.r.B.root.position.z } : q.E, [kind, col] = LEAVES[E.species] || ['ripple', 0xffe9c0], u = clamp((q.t - .34) / .84); if (u <= 0 || u >= 1) return;
    const h = q.h, on = smooth(u / .12) * smooth((1 - u) / .3), dot = (x, y, z, r, c, o) => { p3.set(x, y, z); for (let i = 0; i < 10; i++) { const g = i * TAU / 10; face(p3, cos(g) * r, sin(g) * r, p1); face(p3, cos(g + TAU / 10) * r, sin(g + TAU / 10) * r, p2); ink.quad(p3, p3, p2, p1, c, o, o * .1); } };
    const flat = (r, w, o) => { p0.set(E.x, q.y, E.z); ink.loop(p0, .05, r, w, col, o); };
    switch (kind) {
      case 'ember': case 'light': { // one light: an ember that settles, or the last glow running along the back
        const y = q.y + (kind === 'ember' ? h * .9 * (1 - smooth(u * 1.25)) + .07 : h * .4), x = kind === 'ember' ? sin(u * 9) * .1 : (u - .5) * h * .8;
        c.set(E.x, 0, E.z).addScaledVector(ax, x); dot(c.x, y, c.z, .24, col, .4 * on); dot(c.x, y, c.z, .085, 0xfffbe6, on); break; }
      case 'along': { const v = E.yaw || 0, x = (.5 - u) * h * 1.7; for (let i = 0; i < 4; i++) { const z = x + i * h * .16; dot(E.x + sin(v) * z, q.y + h * .34, E.z + cos(v) * z, .2 - i * .035, col, (.5 - i * .11) * on); } dot(E.x + sin(v) * x, q.y + h * .34, E.z + cos(v) * x, .07, 0xffffff, on); break; } // brow to tail
      case 'dim': { const v = E.yaw || 0, g = 1 - smooth((u - .35) / .65), z = -h * .6; dot(E.x + sin(v) * z, q.y + h * .3, E.z + cos(v) * z, .1 + .26 * g, col, .6 * g * on); dot(E.x + sin(v) * z, q.y + h * .3, E.z + cos(v) * z, .08, 0xffffff, g); break; } // the tail is the last to go out
      case 'inward': flat(.95 * (1 - smooth(u * 1.4)) + .1, .16 * (1 - u) + .03, .85 * on); if (u > .5) dot(E.x, q.y + .1, E.z, .16, col, .7 * on); break;
      case 'pool': flat(.75 * smooth(u * 2), .6 * smooth(u * 2), .6 * on); if (u > .55) dot(E.x, q.y + .12, E.z, .12, 0xffe27a, on); break;
      case 'ripple': for (let i = 0; i < 2; i++) { const g = clamp(u * 1.5 - i * .32); if (g > 0 && g < 1) flat(.25 + g * .95, .11 * (1 - g) + .02, .8 * (1 - g)); } break;
      case 'bells': for (let i = 0; i < 4; i++) { const g = clamp(u * 2.3 - i * .36); if (g > 0 && g < 1) { c.set(E.x, 0, E.z).addScaledVector(ax, (i - 1.5) * .24); dot(c.x, q.y + h * (1 - i * .24), c.z, .06 + .17 * g, col, 1 - g); dot(c.x, q.y + h * (1 - i * .24), c.z, .06, 0xffffff, 1 - g); } } break;
      case 'plates': for (let i = 0; i < 5; i++) { // one after the other they lie down
        const g = clamp(u * 3.4 - i * .32), y = q.y + .05 + (1 - g * g) * .42; if (g <= 0) continue; c.set(E.x, y, E.z).addScaledVector(ax, (i - 2) * .2); const r = i === 4 ? .13 : .095, a1 = (1 - g) * 1.4;
        face(c, -r, sin(a1) * r * .5, p0); face(c, 0, r * .55, p1); face(c, r, -sin(a1) * r * .5, p2); face(c, 0, -r * .35, p3); ink.quad(p0, p1, p2, p3, col, on, on, 0xf4ece2); } break;
      case 'leaf': case 'feather': case 'petal': { // comes down slowly, from side to side; a petal drifts to you, where the reward lands
        const y = q.y + .06 + (h * 1.15 + .25) * (1 - smooth(u * 1.15)), w = sin(u * 13) * .24 * (1 - u), t = .5 + sin(u * 13 + 1) * .7, l = kind === 'feather' ? .2 : .14, b1 = kind === 'feather' ? .055 : .075; c.set(E.x, y, E.z).addScaledVector(ax, w); if (kind === 'petal' && player) { a.set(player.x - E.x, 0, player.z - E.z).setLength(.95 * smooth(u)); c.add(a); }
        const at = (x, y1, out) => face(c, x * cos(t) - y1 * sin(t), x * sin(t) + y1 * cos(t), out); at(0, l, p0); at(b1, .02, p1); at(0, -l, p2); at(-b1, .02, p3); ink.quad(p0, p1, p2, p3, col, on, on, 0xfff6e0); break; }
      case 'steam': for (let i = 0; i < 3; i++) { const g = clamp(u * 1.4 - i * .16); if (g > 0 && g < 1) { c.set(E.x, 0, E.z).addScaledVector(ax, sin(g * 5 + i) * .09); dot(c.x, q.y + h * .4 + g * .55, c.z, .08 + .16 * g, col, .6 * (1 - g)); } } break;
      case 'spores': for (let i = 0; i < 6; i++) { const g = i * TAU / 6 + 1, r = .3 + .55 * smooth(u * 1.3); dot(E.x + sin(g) * r, q.y + .13 + .05 * sin(i * 3), E.z + cos(g) * r, .16 + .12 * u, col, .5 * on); } break;
      case 'bubble': { const g = u / .62, y = q.y + h * .5 + .28 * min(1, g); if (g < 1) { c.set(E.x, y, E.z); const r = .05 + .13 * smooth(g); for (let i = 0; i < 14; i++) { const s = i * TAU / 14, s2 = s + TAU / 14; face(c, cos(s) * r, sin(s) * r, p0); face(c, cos(s2) * r, sin(s2) * r, p1); face(c, cos(s2) * r * .76, sin(s2) * r * .76, p2); face(c, cos(s) * r * .76, sin(s) * r * .76, p3); ink.quad(p0, p1, p2, p3, col, .95, .25); } dot(c.x - ax.x * r * .4, y + r * .4, c.z - ax.z * r * .4, r * .22, 0xffffff, .9); } else if (!q.pop) { q.pop = true; for (let i = 0; i < 6; i++) { const s = i * TAU / 6; a.set(cos(s) * 1.1, sin(s) * 1.1 + .5, 0); c.set(E.x, y, E.z); bit('water', c, a, col, 0xffffff, .05, .28, 6); } } break; }
    }
  }

  const face = (m, x, y, out) => out.copy(m).addScaledVector(ax, x).addScaledVector(ay, y);
  function drawBit(m, k) {
    const s = m.size * min(1, k * 3), t = m.turn, u = cos(t), w = sin(t), o = min(1, k * 2.4);
    const at = (x, y, out) => face(m.at, (x * u - y * w) * s, (x * w + y * u) * s, out);
    switch (m.kind) {
      case 'plant': at(0, 1.1, p0); at(.42, 0, p1); at(0, -1.1, p2); at(-.42, 0, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'feather': at(.1, 1.25, p0); at(.3, .1, p1); at(0, -1.2, p2); at(-.3, .2, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'fur': // one soft lock: thick at the root, bent, running out in a point
        at(-.95, -.3, p0); at(-.62, .12, p1); at(.02, .3, p2); at(-.1, -.14, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.col);
        at(-.1, -.14, p0); at(.02, .3, p1); at(1, -.42, p2); at(.5, -.2, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'stone': // a chip with a light and a dark side
        at(-.8, -.15, p0); at(-.1, .68, p1); at(.85, .12, p2); at(.12, .02, p3); ink.quad(p0, p1, p2, p3, m.edge, o);
        at(.1, -.62, p1); ink.quad(p0, p3, p2, p1, m.col, o); break;
      case 'shell': { const g = m.spin > 0 ? 1 : -1; at(-1, -.3 * g, p0); at(.15, -.62 * g, p1); at(1.05, .34 * g, p2); at(-.05, .2 * g, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break; } // a curved shard, no two the same way round
      case 'fork': at(-1, -.1, p0); at(-.1, .3, p1); at(.12, .02, p2); at(-.2, .02, p3); ink.quad(p0, p1, p2, p3, m.edge, o); at(-.12, -.02, p0); at(.14, -.06, p1); at(1.1, .12, p2); at(.02, -.34, p3); ink.quad(p0, p1, p2, p3, m.edge, o, o, m.col); break;
      case 'ringbit': at(-1, 0, p0); at(-.2, .28, p1); at(1, 0, p2); at(-.2, -.1, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      default: { // a drop, long in the direction it flies
        const l = hypot(m.v.x, m.v.y, m.v.z) || 1, f = m.kind === 'ink' ? .8 : .9; d.copy(m.v).multiplyScalar(s * 1.7 / l); c.crossVectors(d, az).setLength(s * .55);
        // Round at the front, a point behind.
        p0.copy(m.at).addScaledVector(d, .62); p2.copy(m.at).addScaledVector(d, -1);
        for (let i = -1; i <= 1; i += 2) { p1.copy(m.at).addScaledVector(d, .42).addScaledVector(c, i * .66); p3.copy(m.at).addScaledVector(d, -.05).addScaledVector(c, i * .9); ink.quad(p0, p1, p3, p2, m.col, o * f, o * f, m.edge); }
      }
    }
  }
  function drawCut(m, dt) {
    const k = m.left / m.life, t = 1 - k, grow = .5 + .5 * smooth(t / .2), thin = k * k * (3 - 2 * k), L = m.size, col = m.gold ? GOLD : m.col, soft = reduced ? .55 : 1;
    if (L > 0) {
      // A lens of light that shoots through along the blade and closes from behind.
      const tail = -.5 * L + L * smooth((t - .3) / .7) * .8, head = -.5 * L + L * grow, mid = (tail + head) / 2, w = (m.dull ? .04 : .062) * (.6 + .4 * L) * thin * clamp((head - tail) / (L * .7));
      c.crossVectors(m.dir, az); if (c.lengthSq() < 1e-6) c.copy(ax); c.normalize();
      for (const [f, q, o] of [[2.6, m.dull ? 0x55636b : col, .55], [1, m.dull ? 0xdfe6e8 : 0xfffdf2, 1]]) {
        p0.copy(m.at).addScaledVector(m.dir, tail); p2.copy(m.at).addScaledVector(m.dir, head + (f > 1 ? .12 * L : 0));
        p1.copy(m.at).addScaledVector(m.dir, mid).addScaledVector(c, w * f); p3.copy(m.at).addScaledVector(m.dir, mid).addScaledVector(c, -w * f);
        ink.quad(p0, p1, p2, p3, q, o * min(1, k * 2.2) * soft);
      }
    }
    if (m.star) { // four points, two long: the oldest way to draw "there"
      const r = m.star * (.55 + .6 * smooth(t / .25)) * (reduced ? .6 : 1), w = m.star * .15 * thin;
      for (let i = 0; i < 4; i++) {
        const h = i * PI / 4 + (m.gold ? .2 : .38), l = r * (i % 2 ? .55 : 1); a.copy(ax).multiplyScalar(cos(h)).addScaledVector(ay, sin(h)); b.copy(ax).multiplyScalar(-sin(h)).addScaledVector(ay, cos(h));
        for (const [f, q, o] of [[1.9, col, .55], [1, 0xfffef4, 1]]) {
          p0.copy(m.at).addScaledVector(a, l * (f > 1 ? 1.12 : 1)); p1.copy(m.at).addScaledVector(b, w * f); p2.copy(m.at).addScaledVector(a, -l * (f > 1 ? 1.12 : 1)); p3.copy(m.at).addScaledVector(b, -w * f);
          ink.quad(p0, p1, p2, p3, q, o * min(1, k * 2) * soft);
        }
      }
    }
    if (m.ring) { // a round flash that opens, towards the lens
      const r = m.ring * (.25 + .75 * smooth(t * 1.3)), w = .11 * m.ring * thin, N = 20; let px, py;
      for (let i = 0; i <= N; i++) { const h = i / N * TAU, x = cos(h), y = sin(h); if (i) { face(m.at, px * r, py * r, p0); face(m.at, x * r, y * r, p1); face(m.at, x * (r - w), y * (r - w), p2); face(m.at, px * (r - w), py * (r - w), p3); ink.quad(p0, p1, p2, p3, col, .85 * k * soft, .1 * k); } px = x; py = y; }
    }
    m.left -= dt;
  }
  function draw(F, dt, o = {}) {
    low = !!o.low; reduced = !!o.reduced; age += dt; const step = dt * (slow > 0 ? .5 : 1);
    ax.setFromMatrixColumn(camera.matrixWorld, 0); ay.setFromMatrixColumn(camera.matrixWorld, 1); az.setFromMatrixColumn(camera.matrixWorld, 2);
    for (const m of puffs) {
      if (m.left <= 0) continue; const k = m.left / m.life, r = m.size * (.45 + .75 * smooth((1 - k) * 1.6)) * (k < .35 ? k / .35 : 1), al = .7 * min(1, k * 1.8);
      for (let i = 0; i < 9; i++) { const h = m.turn + i * TAU / 9, h2 = h + TAU / 9; face(m.at, cos(h) * r, sin(h) * r, p1); face(m.at, cos(h2) * r, sin(h2) * r, p2); ink.quad(m.at, m.at, p2, p1, m.col, al, 0); }
      m.left -= step; m.at.addScaledVector(m.v, step); m.v.multiplyScalar(exp(-step * 5));
    }
    for (const m of rings) { if (m.left <= 0) continue; const k = m.left / m.life, r = m.from + (m.to - m.from) * (1 - k * k); ink.loop(m.at, 0, r, .05 + .2 * k, m.col, .8 * k * (reduced ? .6 : 1)); m.left -= step; }
    for (const m of bits) {
      if (m.left <= 0) continue; drawBit(m, m.left / m.life);
      m.left -= step; m.turn += m.spin * step; m.v.y -= m.g * step; m.at.addScaledVector(m.v, step);
      if (m.g < 4) { m.v.multiplyScalar(exp(-step * 2.6)); m.sway += step * 9; m.at.addScaledVector(ax, sin(m.sway) * .5 * step); } // light things sail down
      if (m.at.y < m.y + .03) { m.at.y = m.y + .03; if (m.g > 8 && m.kind !== 'water' && m.kind !== 'ink') { m.v.y *= -.36; m.v.x *= .6; m.v.z *= .6; } else m.v.set(0, 0, 0); m.spin *= .4; }
    }
    deaths.draw(dt, o);
    for (const m of cuts) if (m.left > 0) drawCut(m, dt);
    for (const q of closings) if (q.t < 1.5) { closing(q); q.t += dt; }
    for (const [e, l] of looks) { // startled: three short strokes over its head, only as it turns away from you
      if ((l.t -= dt) <= 0) { looks.delete(e); continue; }
      const u = (LOOK - l.t) / .5; if (u >= 1 || e.hp <= 0) continue;
      const B = beast(e), h = B ? tallOf(B) : 1, r = clamp(h * .4, .3, .6), near = r * (.7 + .5 * smooth(u * 2)), far = near + r * (1 - u * .7); c.set(e.x, e.y + (e.lift || 0) + h * .95, e.z);
      for (let i = -1; i < 2; i++) { const q = PI / 2 + i * .62; face(c, cos(q) * near, sin(q) * near, p0); face(c, cos(q) * far, sin(q) * far, p1); ink.stroke(p0, p1, r * .3 * (1 - u * .5), 0xfff6e2, 1 - u * u * u, .3); }
    }
    if (F) for (const e of F.enemies) { // little stars round a dizzy head
      const dazed = dizzy.get(e) || 0; if (dazed > 0) dizzy.set(e, dazed - dt);
      if (!(e.broken > 0 || dazed > 0) || e.hp <= 0) continue;
      const B = beast(e), h = B ? tallOf(B) : 1, r = clamp(h * .4, .24, .62), H = B?.body?.move?.head, R = B?.root; let x = e.x, z = e.z, top = e.y + (e.boss ? 1.9 : h);
      if (H && R) { const y = R.rotation.y, f = B.size; x = R.position.x + (H[0] * cos(y) + H[2] * sin(y)) * f; z = R.position.z + (H[2] * cos(y) - H[0] * sin(y)) * f; top = max(R.position.y + H[1] * f + h * .3, R.position.y + h * .82) + .08; }
      const on = smooth(max(e.broken, dazed) / .25);
      for (let i = 0; i < 3; i++) {
        const q = age * 3.6 + i * TAU / 3, w = clamp(.12 + h * .05, .13, .2) * on * (1 + .2 * sin(age * 9 + i * 2)); c.set(x + sin(q) * r, top + .05 * sin(q * 2), z + cos(q) * r);
        for (let j = 0; j < 5; j++) { const g = j * TAU / 5 + age * 2 + PI / 2; face(c, cos(g) * w, sin(g) * w, p0); face(c, cos(g + .63) * w * .45, sin(g + .63) * w * .45, p1); face(c, cos(g - .63) * w * .45, sin(g - .63) * w * .45, p3); ink.quad(c, p1, p0, p3, STAR, on, on, 0xffb52e); }
      }
    }
  }
  const over = e => { const r = deaths.of(e); return !r || r.t >= r.end; };
  // No fight any more, but somebody is still falling (view.js).
  function linger(dt, o) { slow = 0; deaths.settle(dt); draw(null, dt, o); }
  return { hit, of: B => bodies.get(B), over, deaths, linger, daze(e, t) { dizzy.set(e, t); }, glance(e, at) { looks.set(e, { t: LOOK, at }); }, interrupt, stagger, death, hurt, settle, draw, look,
    get slow() { return slow > 0 ? .45 : 1; },
    get busy() { return cuts.some(m => m.left > 0) || bits.some(m => m.left > 0) || puffs.some(m => m.left > 0) || rings.some(m => m.left > 0) || bodies.size > 0; },
    stateOf: B => bodies.get(B),
    clear(all) { deaths.clear(all); for (const s of bodies.values()) let_go(s); bodies.clear(); if (!deaths.active) closings.length = 0; dizzy.clear(); looks.clear(); if (!deaths.active) for (const l of [cuts, bits, puffs, rings]) for (const m of l) m.left = 0; lens.t = 1; slow = 0; player = null; } };
}
const UP = new T.Vector3(0, 1, 0), LOOK = .95;
