// What a blow does to the picture. The rules (rt_hits.js) only say: hit, how hard, by whom. Here the two who touch stand still
// for a moment (never the game, never a button), the body gives way in the direction of the blow, bits of its own family
// fly off, the lens is nudged and the phone taps. Nothing here is ever read back by the rules, so a replay stays equal.
// Every size, time and weight stands in WEIGH: one place to tune.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { CH } from '../echo/beasts/_move.js';
import { DOWN, SLIDE } from './rt_hits.js';
import { INK } from './view_ink.js';

const { sin, cos, PI, min, max, abs, exp, random, hypot, atan2 } = Math, TAU = PI * 2;
const C = Object.fromEntries(CH.map((k, i) => [k, i])), V = () => new T.Vector3();
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

// still: seconds the two who touch stand still · amp: how far the body gives way · cut: length of the bright line in metres
// push: metres the lens moves along with the blow · zoom: how much closer it comes · bits: how much comes off · buzz: the phone, ms
export const LONGEST = .11;
export const WEIGH = {
  tick:      { still: 0,    amp: .16, cut: 0,    push: 0,   zoom: 0,    bits: 1,  buzz: 0 },
  braced:    { still: .03,  amp: .2,  cut: .5,   push: 0,   zoom: 0,    bits: 0,  buzz: 6 },
  light:     { still: .045, amp: .66, cut: 1,    push: 0,   zoom: 0,    bits: 3,  buzz: 8 },
  spell:     { still: .055, amp: .78, cut: 0,    push: .02, zoom: 0,    bits: 4,  buzz: 10 },
  third:     { still: .07,  amp: 1,   cut: 1.4,  push: .03, zoom: 0,    bits: 7,  buzz: 14 },
  heavy:     { still: .095, amp: 1.3, cut: 1.7,  push: .06, zoom: .012, bits: 10, buzz: 22 },
  interrupt: { still: .095, amp: 1.4, cut: 1.7,  push: .06, zoom: .02,  bits: 8,  buzz: [22, 24, 14] },
  break:     { still: .11,  amp: 1.5, cut: 0,    push: .05, zoom: .05,  bits: 12, buzz: [28, 26, 34] },
  last:      { still: .11,  amp: 1.7, cut: 2,    push: .06, zoom: .06,  bits: 22, buzz: [40, 34, 70] },
};
const CRIT = { still: .02, amp: .16, push: .02, zoom: .008, bits: 3 };
export const kindOf = e => e.broke ? 'interrupt' : e.braced ? 'braced' : WEIGH[e.tier] ? e.tier : e.heavy ? 'heavy' : e.combo ? 'light' : 'spell';
export function weigh(kind, crit) {
  const w = WEIGH[kind]; if (!crit || kind === 'tick') return w;
  return { ...w, still: min(LONGEST, w.still + CRIT.still), amp: w.amp + CRIT.amp, push: w.push + CRIT.push, zoom: w.zoom + CRIT.zoom, bits: w.bits + CRIT.bits };
}

// What each kind is made of, and the two colours of what comes off. No blood: hair, down, shards, leaves, drops.
export const MATTER = {
  vonkel: ['fur', 0xe9a463, 0xffdf9a], theepo: ['shell', 0xe8f1ee, 0x4f86a8], porsela: ['shell', 0xf4f7fa, 0x3f74bd], zijdra: ['water', 0x9fe3f2, 0xe9fdff],
  bambas: ['plant', 0x86bb52, 0xd9e58a], mosso: ['plant', 0x6f9f45, 0xb6d36d], vliero: ['feather', 0xf7e3a1, 0xb9a3ea], tingel: ['fur', 0xe7c374, 0xfff2c4],
  dakko: ['stone', 0x7f8d99, 0xc9b28d], geodor: ['stone', 0xa695cf, 0xe5d6ff], lumi: ['fur', 0xc9cdf3, 0xffffff], inkra: ['water', 0x2b3c63, 0x8fa4e6],
  kwaki: ['water', 0x67c9d8, 0xd6fbff], zegella: ['stone', 0xb8776c, 0xf0d1bd], lotil: ['plant', 0xf0a6bd, 0x8fc777], snippo: ['fur', 0xd8794f, 0xffe2c4],
  trommo: ['fur', 0xb97a4a, 0xf2d8a4], oeli: ['feather', 0x8f86c9, 0xe9e4ff], lampio: ['water', 0x7ed5e6, 0xffd98a],
  nian: ['fur', 0xd64b3c, 0xffcf6b], krakel: ['stone', 0x8e8a9b, 0xc7b8ea], diepbek: ['water', 0x3d8fb0, 0xc7f4ff], donderwiek: ['feather', 0x6c7fc4, 0xf6e68d], holle: ['stone', 0x6f6a6a, 0xd9c6a0],
};
const NONE = ['fur', 0xe6d3b0, 0xffffff], INKY = 0x202b3d, DUST = 0xe9d6b4, GOLD = 0xffcf4a, STAR = 0xffe98a;
export const matterOf = e => MATTER[e?.species] || NONE;

// From the blow to rest again: gives way at once, swings back past the middle, stands. peak: how late this part of the body is.
function give(t, peak, first) {
  if (t < peak) return first + (1.12 - first) * smooth(t / peak);
  const u = t - peak; return exp(-u * 9.5) * cos(u * 15) * (peak ? 1.12 : 1);
}

export function createImpact({ ink, beast, floor, you, cam, camera, input }) {
  const a = V(), b = V(), c = V(), d = V(), n = V(), ax = V(), ay = V(), az = V(), p0 = V(), p1 = V(), p2 = V(), p3 = V();
  const bodies = new Map(); // beast -> how it stands after the last blow
  const cuts = Array.from({ length: 10 }, () => ({ left: 0, at: V(), dir: V() }));
  const bits = Array.from({ length: 84 }, () => ({ left: 0, at: V(), v: V() }));
  const puffs = Array.from({ length: 14 }, () => ({ left: 0, at: V(), v: V() }));
  const rings = Array.from({ length: 6 }, () => ({ left: 0, at: V() }));
  const lens = { x: 0, z: 0, zoom: 0, t: 1, still: 0 };
  let nc = 0, nb = 0, np = 0, nr = 0, age = 0, low = false, reduced = false, player = null, slow = 0;

  // ---- the body
  function own(B, e) {
    let s = bodies.get(B); if (s) { s.e = e; return s; }
    s = { B, e, still: 0, rate: 1, t: 9, amp: 0, dx: 0, dz: 0, swing: 0, kind: '', hold: V(), shown: V(), off: V(), n: 0, quiet: 0, down: 0, was: B.touch, seen: false, last: 0, hop: 0 };
    const tick = B.tick;
    // The clock of this one body. Never quite zero: its hair and gait divide by it.
    B.tick = (dt, near, simple) => tick.call(B, dt * s.rate, near, simple);
    B.touch = (M, dt, mood) => layer(s, M, s.was ? s.was(M, dt, mood) || mood : mood);
    bodies.set(B, s); return s;
  }
  function let_go(s) { if (s.B.body && s.B.what === 'catch-breath') s.B.do('idle'); delete s.B.tick; if (s.was) s.B.touch = s.was; else delete s.B.touch; }

  function layer(s, M, mood) {
    const A = M.act, e = s.e, yaw = s.B.root.rotation.y, k = s.amp;
    if (s.t < 1 && k) {
      const x = s.dx * cos(yaw) - s.dz * sin(yaw), z = s.dx * sin(yaw) + s.dz * cos(yaw);
      const body = k * give(s.t, 0, 1), head = k * give(s.t, .035, .8), far = k * give(s.t, .07, .45);
      A[C.fwd] += z * .15 * body; A[C.side] += x * .15 * body; A[C.y] -= .035 * abs(body);
      A[C.pitch] += z * 13 * body; A[C.lean] -= x * 16 * body; A[C.twist] += s.swing * 11 * body; A[C.sq] -= .13 * body;
      A[C.bend] += z * 9 * head; A[C.hp] += z * 21 * head; A[C.hr] -= x * 15 * head; A[C.hy] += (x * 24 + s.swing * 10) * head;
      A[C.ear] -= 34 * abs(far); A[C.earo] += 8 * far; A[C.tail] += 24 * far; A[C.taily] -= (x * 38 + s.swing * 22) * far; A[C.tailc] += 12 * far;
      A[C.w] += 24 * far; A[C.as] += 24 * far; A[C.ap] += 13 * far;
      A[C.open] += .8 * max(0, head) * (k > .5 ? 1 : .4);
      // Small ones squeeze their eyes shut, a big blow opens them wide.
      const eyes = clamp(1 - s.t / .2);
      if (k > 1.15) { A[C.wide] += .9 * eyes; A[C.lid] = 0; } else if (k > .4) A[C.lid] = max(A[C.lid], smooth(eyes * 1.6));
      if (s.still > 0 && !reduced) { s.n++; const j = (s.n % 2 ? 1 : -1) * .016 * min(1, k + .4); A[C.side] += z * j; A[C.fwd] += x * j; }
      if (k > .4) mood = 'worried';
    }
    if (e.broken > 0 || s.last > 0) {
      // Sits there with its head going round; just before the end it shakes itself awake.
      const full = e.boss ? DOWN.boss : DOWN.small, gone = s.last > 0 ? 9 : full - e.broken, left = s.last > 0 ? 9 : e.broken, w = smooth(gone / .4) * smooth(left / .3);
      const q = age * 4.4, trip = max(0, 1 - gone / .5);
      A[C.lean] += 6 * sin(q) * w + trip * 17 * sin(gone * 15); A[C.hr] += 13 * sin(q - .5) * w; A[C.hp] += (7 + 6 * cos(q)) * w; A[C.hy] += 9 * cos(q - .4) * w;
      A[C.x] += .05 * sin(q) * w; A[C.ear] -= 18 * w; A[C.lid] = max(A[C.lid], .42 * w);
      if (left < .36) { const h = sin(age * 46) * smooth(left / .3) * (reduced ? 6 : 17); A[C.hy] += h; A[C.hr] += h * .5; A[C.ear] += h; }
      mood = 'worried';
    } else if (e.stun > 0) { // its own attack was broken off: where did that come from?
      const w = clamp(e.stun / .3); A[C.wide] += .8 * w; A[C.hy] += 11 * sin(age * 19) * w; A[C.ear] -= 26 * w; A[C.y] -= .05 * w; mood = 'worried';
    }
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
  function mark(at, dir, w, col, o) { const m = cuts[nc++ % cuts.length]; m.at.copy(at); m.dir.copy(dir).normalize(); Object.assign(m, { size: w, col, left: .15, life: .15, star: 0, gold: false, dull: false, ring: 0 }, o); m.left = m.life; }
  function bit(kind, at, v, col, edge, size, life, g) { const m = bits[nb++ % bits.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { kind, col, edge, size, left: life, life, g, turn: random() * TAU, spin: (random() - .5) * 17, sway: random() * TAU, y: ground(at.x, at.y, at.z) }); }
  function puff(at, v, col, size, life) { const m = puffs[np++ % puffs.length]; m.at.copy(at); m.v.copy(v); Object.assign(m, { col, size, left: life, life, turn: random() * TAU }); }
  function ring(e, col, from, to, life, y = .06) { const m = rings[nr++ % rings.length]; m.at.set(e.x, ground(e.x, e.y || 0, e.z) + y, e.z); Object.assign(m, { col, from, to, left: life, life }); }

  const SIZE = { fur: .115, feather: .15, shell: .09, stone: .1, water: .085, plant: .125 }, FALL = { fur: 3.2, feather: 2.2, shell: 11, stone: 12, water: 10, plant: 3 };
  function shed(e, at, dir, amount, force = 1, round = false) {
    const [kind, col, edge] = matterOf(e), B = beast(e), big = clamp((B?.h || .6) * (B ? B.size / B.tall : 1), .5, 1.6);
    const count = max(1, Math.round(amount * (reduced ? .4 : low ? .6 : 1)));
    for (let i = 0; i < count; i++) {
      const h = (round ? random() * TAU : atan2(dir.x, dir.z) + (random() - .5) * 2.3), r = (1 + random() * 2.1) * force * (kind === 'fur' || kind === 'plant' || kind === 'feather' ? .8 : 1);
      a.set(sin(h) * r, (1.1 + random() * 1.9) * force, cos(h) * r);
      const s = SIZE[kind] * (.7 + random() * .6) * (.75 + big * .4), light = i % 3 === 0;
      bit(kind, at, a, light ? edge : col, light ? col : edge, s, .42 + random() * .4 + (FALL[kind] < 4 ? .25 : 0), FALL[kind]);
    }
  }
  function dust(e, dir, count, size = .2) {
    if (reduced) count = min(2, count);
    for (let i = 0; i < count; i++) {
      const h = atan2(dir.x, dir.z) + (i / max(1, count - 1) - .5) * 2.4, r = .5 + random() * .8;
      b.set(e.x + dir.x * .1 + sin(h) * .18, ground(e.x, e.y || 0, e.z) + .07, e.z + dir.z * .1 + cos(h) * .18);
      puff(b, a.set(sin(h) * r, .35 + random() * .4, cos(h) * r), DUST, size * (.8 + random() * .5), .32 + random() * .16);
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
    if (w.push + w.zoom <= 0 || lens.t < .1 && hypot(lens.x, lens.z) > w.push) return;
    lens.x = dir.x * w.push; lens.z = dir.z * w.push; lens.zoom = w.zoom; lens.t = 0;
  }
  function body(e, dir, w, kind, swing) {
    const B = beast(e); if (!B) return null;
    const s = own(B, e), size = clamp(.62 / ((B.h || .6) * B.size / B.tall), .42, 1) * (e.boss ? .72 : 1);
    if (!s.seen) { s.shown.copy(B.root.position); s.seen = true; }
    // Quick little hits, burning, do not stop it again and again; a stronger one always counts.
    const still = s.quiet > 0 && w.still < .09 ? 0 : w.still;
    if (still > s.still) { s.hold.copy(s.shown); s.still = still; s.rate = .03; s.quiet = still + .09; }
    if (kind === 'tick' && s.t < .3) return s;
    s.dx = dir.x; s.dz = dir.z; s.amp = w.amp * (.55 + .45 * size); s.t = 0; s.kind = kind; s.swing = swing; s.n = 0;
    B.flash = max(B.flash, reduced ? .18 : kind === 'tick' ? .12 : kind === 'braced' ? .16 : w.amp > 1.2 ? .95 : w.amp > .9 ? .75 : .55);
    return s;
  }
  // chest: where its breast is (view.js). hero: did the player do this himself?
  function hit(e, chest) {
    const E = e.to, kind = kindOf(e), w = weigh(kind, e.crit), dir = away(E, e.from).clone(), B = beast(E), hero = e.from === player || !e.from;
    const swing = e.combo === 1 ? 1 : e.combo === 2 ? -1 : 0, col = INK[e.element] || INK.physical, at = skin(p0, B, chest, dir);
    body(E, dir, w, kind, swing);
    if (hero && kind !== 'tick') { nudge(dir, w); if (w.buzz) input?.tick?.(w.buzz); }
    if (kind === 'tick') { shed(E, at, dir, 1, .6); return w; }
    const size = w.cut * (B ? clamp((B.h || .6) * B.size / B.tall, .62, 1.35) : 1);
    if (kind === 'braced') { // a dull tock: it holds on
      mark(at, c.set(cos(E.yaw), .25, -sin(E.yaw)), size, 0xaeb9bf, { life: .1, dull: true }); return w;
    }
    // The bright line lies across the skin the way the blade went: down across, back up, straight down.
    const rx = dir.z, rz = -dir.x; // to the right of the one who strikes
    if (e.combo) c.set(rx * (e.combo === 1 ? -1 : e.combo === 2 ? 1 : .18), e.combo === 1 ? -.52 : e.combo === 2 ? .5 : -1.1, rz * (e.combo === 1 ? -1 : e.combo === 2 ? 1 : .18)); else c.set(rx * .6, .9, rz * .6);
    const strong = kind === 'third' || kind === 'heavy' || kind === 'interrupt';
    mark(at, c, size, col, { life: strong ? .19 : .14, star: e.crit ? .62 : strong ? .42 : e.combo ? .2 : .34, gold: !!e.crit, ring: e.combo ? 0 : .5 });
    shed(E, at, dir, w.bits, strong ? 1.15 : .85);
    if (e.combo) splash(at, dir, strong ? 7 : 4, strong ? .085 : .06);
    if (strong || e.crit) dust(E, dir, strong ? 4 : 2);
    if (kind === 'heavy' || kind === 'interrupt' || kind === 'third' && e.heavy) ring(E, col, .3, 1.55, .3);
    return w;
  }
  function interrupt(e, chest) {
    const E = e.to, dir = away(E, e.from).clone(), at = skin(p0, beast(E), chest, dir), r = reduced ? .5 : 1;
    // The ring that was drawing itself round it falls apart.
    for (let i = 0; i < (low ? 6 : 10); i++) {
      const h = i / 10 * TAU; b.set(chest.x + sin(h) * .5, chest.y + cos(h) * .5, chest.z).addScaledVector(d.copy(camera.position).sub(chest).normalize(), .2);
      bit('ringbit', b, a.set(sin(h) * 2.6 * r, cos(h) * 2.2 + .6, 0).applyAxisAngle(UP, atan2(d.x, d.z)), 0xfff1b0, INK[e.element] || GOLD, .13, .36, 5);
    }
    mark(at, c.set(0, 1, 0), 1.1, 0xfff1b0, { life: .24, star: .75, ring: 1 });
  }
  function stagger(e, chest) {
    const E = e.to, dir = away(E, e.from).clone(), w = WEIGH.break, hero = !e.from || e.from === player;
    body(E, dir, w, 'break', 0); if (hero) { nudge(dir, w); input?.tick?.(w.buzz); }
    mark(skin(p0, beast(E), chest, dir), c.set(.2, 1, 0), 1.7, GOLD, { life: .3, star: 1.05, gold: true, ring: 1.2 });
    shed(E, chest, dir, w.bits, 1.2, true); dust(E, dir, 6, .26); ring(E, STAR, .35, 2.1, .42);
  }
  // The last one: half a second in slow time, its whole family flies up, and it sits there dazed until it goes home.
  function death(e, chest, first) {
    const E = e.to, dir = away(E, e.from).clone(), w = WEIGH.last, B = beast(E), col = INK[e.element] || INK.physical, s = body(E, dir, w, 'last', 0);
    if (s) { s.last = .001; s.off.copy(s.shown).sub(p1.set(E.x, E.y, E.z)); s.hop = B.h * B.size / B.tall; }
    if (first) { slow = .5; nudge(dir, w); input?.tick?.(w.buzz); }
    mark(skin(p0, B, chest, dir), c.set(dir.z * -.7, -.8, dir.x * .7), 2.1, col, { life: .34, star: 1.25, gold: true, ring: 1.6 });
    shed(E, chest, dir, w.bits, 1.45, true); splash(chest, dir, 9, .11); dust(E, dir, 6, .3); ring(E, matterOf(E)[2], .3, 2.6, .55);
  }
  function hurt(e) { // you: clear, but you keep walking
    input?.tick?.(e.amount > 0 ? 18 : 8);
    const from = e.from, dir = from ? away(e, from).clone() : n.set(0, 0, 0).clone();
    nudge(dir, { push: .045, zoom: 0 });
  }

  // ---- once a picture, after the bodies have been put where the rules say
  function settle(F, dt) {
    player = F.player; slow = max(0, slow - dt); lens.t += dt;
    for (const s of bodies.values()) {
      const e = s.e, B = s.B, p = B.root.position; if (!B.body) continue;
      if (s.last > 0) { p.set(e.x, e.y + (e.lift || 0), e.z); s.last += dt; }
      s.quiet = max(0, s.quiet - dt);
      const was = s.still; s.still = max(0, s.still - dt);
      if (was > 0 && s.still > 0) { p.copy(s.hold); s.rate = .03; }
      else {
        if (was > 0) s.off.copy(s.hold).sub(p); // from where it stood still to where it really is
        const speed = s.last > 0 ? slow > 0 ? .45 : 1 : 1; s.rate = speed; s.t += dt * speed;
        s.off.multiplyScalar(exp(-dt * (s.last > 0 ? 7 : 30) * speed)); if (s.off.lengthSq() < 1e-6) s.off.set(0, 0, 0);
        p.add(s.off);
        if (s.last > 0 && s.hop) { const u = s.t / .34; if (u < 1) p.y += 4 * u * (1 - u) * .3 * min(1, s.hop + .3) * (reduced ? .4 : 1); else { s.hop = 0; dust(e, d.set(0, 0, 1), 4, .22); } }
      }
      s.shown.copy(p);
    }
  }
  // The lens goes along with the blow and comes back; it never turns.
  function look() {
    if (lens.t > .4 || !camera) return;
    const k = lens.t < .04 ? smooth(lens.t / .04) : exp(-(lens.t - .04) * 13) * cos((lens.t - .04) * 9), z = lens.t < .09 ? smooth(lens.t / .09) : exp(-(lens.t - .09) * 9);
    camera.position.x += lens.x * k; camera.position.z += lens.z * k;
    if (lens.zoom && player) camera.position.lerp(c.set(player.x, player.y + 1, player.z), lens.zoom * z);
  }

  const face = (m, x, y, out) => out.copy(m).addScaledVector(ax, x).addScaledVector(ay, y);
  function drawBit(m, k) {
    const s = m.size * min(1, k * 3), t = m.turn, u = cos(t), w = sin(t), o = min(1, k * 2.4);
    const at = (x, y, out) => face(m.at, (x * u - y * w) * s, (x * w + y * u) * s, out);
    switch (m.kind) {
      case 'plant': at(0, 1.1, p0); at(.42, 0, p1); at(0, -1.1, p2); at(-.42, 0, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'feather': at(.1, 1.25, p0); at(.3, .1, p1); at(0, -1.2, p2); at(-.3, .2, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'fur': // a little lock: two hairs with a bend
        for (let i = -1; i <= 1; i += 2) { at(i * .1, -.8, p0); at(i * .34, .1, p1); at(i * .75, .95, p2); at(i * .12, .2, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); } break;
      case 'stone': case 'shell': at(-.7, -.4, p0); at(.35, -.75, p1); at(.8, .25, p2); at(-.2, .8, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      case 'ringbit': at(-1, 0, p0); at(-.2, .28, p1); at(1, 0, p2); at(-.2, -.1, p3); ink.quad(p0, p1, p2, p3, m.col, o, o, m.edge); break;
      default: { // a drop, long in the direction it flies
        const l = hypot(m.v.x, m.v.y, m.v.z) || 1, f = m.kind === 'ink' ? .8 : .9; d.copy(m.v).multiplyScalar(s * 1.7 / l); c.crossVectors(d, az).setLength(s * .55);
        p0.copy(m.at).add(d); p1.copy(m.at).add(c); p2.copy(m.at).addScaledVector(d, -.7); p3.copy(m.at).sub(c); ink.quad(p0, p1, p2, p3, m.col, o * f, o * f, m.edge);
      }
    }
  }
  function drawCut(m, dt) {
    const k = m.left / m.life, t = 1 - k, grow = smooth(t / .22), thin = k * k * (3 - 2 * k), L = m.size, col = m.gold ? GOLD : m.col, soft = reduced ? .55 : 1;
    if (L > 0) {
      // A lens of light that shoots through along the blade and closes from behind.
      const tail = -.5 * L + L * smooth((t - .3) / .7) * .8, head = -.5 * L + L * grow, mid = (tail + head) / 2, w = (m.dull ? .05 : .1) * (.5 + .5 * L) * thin;
      c.crossVectors(m.dir, az); if (c.lengthSq() < 1e-6) c.copy(ax); c.normalize();
      for (const [f, q, o] of [[2.5, m.dull ? 0x55636b : col, .5], [1, m.dull ? 0xdfe6e8 : 0xfffdf2, 1]]) {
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
      if (m.left <= 0) continue; const k = m.left / m.life, r = m.size * (.45 + .75 * smooth((1 - k) * 1.6)) * (k < .35 ? k / .35 : 1), al = .82 * min(1, k * 1.8);
      for (let i = 0; i < 4; i++) { const h = m.turn + i * TAU / 4, r1 = r * (i % 2 ? .92 : 1.06); face(m.at, 0, 0, p0); face(m.at, cos(h) * r, sin(h) * r, p1); face(m.at, cos(h + TAU / 8) * r1, sin(h + TAU / 8) * r1, p2); face(m.at, cos(h + TAU / 4) * r, sin(h + TAU / 4) * r, p3); ink.quad(p0, p1, p2, p3, m.col, al); }
      m.left -= step; m.at.addScaledVector(m.v, step); m.v.multiplyScalar(exp(-step * 5));
    }
    for (const m of rings) { if (m.left <= 0) continue; const k = m.left / m.life, r = m.from + (m.to - m.from) * (1 - k * k); ink.loop(m.at, 0, r, .05 + .2 * k, m.col, .8 * k * (reduced ? .6 : 1)); m.left -= step; }
    for (const m of bits) {
      if (m.left <= 0) continue; drawBit(m, m.left / m.life);
      m.left -= step; m.turn += m.spin * step; m.v.y -= m.g * step; m.at.addScaledVector(m.v, step);
      if (m.g < 4) { m.v.multiplyScalar(exp(-step * 2.6)); m.sway += step * 9; m.at.addScaledVector(ax, sin(m.sway) * .5 * step); } // light things sail down
      if (m.at.y < m.y + .03) { m.at.y = m.y + .03; if (m.g > 8 && m.kind !== 'water' && m.kind !== 'ink') { m.v.y *= -.36; m.v.x *= .6; m.v.z *= .6; } else m.v.set(0, 0, 0); m.spin *= .4; }
    }
    for (const m of cuts) if (m.left > 0) drawCut(m, m.life > .25 ? step : dt);
    if (F) for (const e of F.enemies) { // little stars round a dizzy head
      const s = bodies.get(beast(e)); if (!(e.broken > 0 || s?.last > .25 && s.last < 1.6)) continue;
      const B = beast(e), h = B ? B.h * B.size / B.tall : 1, r = clamp(h * .42, .26, .62), top = (B ? B.root.position.y : e.y) + (e.boss ? 1.9 : h * .98 + .06), x = B?.root.position.x ?? e.x, z = B?.root.position.z ?? e.z;
      const on = e.broken > 0 ? smooth(e.broken / .25) : smooth((1.6 - s.last) / .3);
      for (let i = 0; i < 3; i++) {
        const q = age * 3.6 + i * TAU / 3, w = .1 * on * (1 + .2 * sin(age * 9 + i * 2)); c.set(x + sin(q) * r, top + .05 * sin(q * 2), z + cos(q) * r);
        for (let j = 0; j < 5; j++) { const g = j * TAU / 5 + age * 2 + PI / 2; face(c, cos(g) * w, sin(g) * w, p0); face(c, cos(g + .63) * w * .45, sin(g + .63) * w * .45, p1); face(c, cos(g - .63) * w * .45, sin(g - .63) * w * .45, p3); ink.quad(c, p1, p0, p3, STAR, on, on, 0xffb52e); }
      }
    }
  }
  // Everybody but the one you met goes off in the puff, a moment after it has come down.
  const over = e => { const s = bodies.get(beast(e)); return !s || s.last > .62; };
  return { hit, over, interrupt, stagger, death, hurt, settle, draw, look,
    get slow() { return slow > 0 ? .45 : 1; },
    get busy() { return cuts.some(m => m.left > 0) || bits.some(m => m.left > 0) || puffs.some(m => m.left > 0) || rings.some(m => m.left > 0) || bodies.size > 0; },
    stateOf: B => bodies.get(B),
    clear() { for (const s of bodies.values()) let_go(s); bodies.clear(); for (const l of [cuts, bits, puffs, rings]) for (const m of l) m.left = 0; lens.t = 1; slow = 0; player = null; } };
}
const UP = new T.Vector3(0, 1, 0);
