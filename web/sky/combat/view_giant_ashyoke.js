// Warlord Ashyoke in the real-time fight: his clips on the clock of the rules (0..1 the sign, 1 the blow, then seconds), the chains of his horns when they go round,
// the cracks that fill with light before they open, and his three hammer blows. Rules: rt_ashyoke.js. Dust, light and the end: view_giant_four.js (giant).
import { giant } from './view_giant_four.js';
import { herdCue, herdSee, hide } from './view_wrath.js'; // HIS HERD, and what throws you back
import { ABOUT, ANVIL, CHAINS, TREAD } from './rt_ashyoke.js';
const { sin, cos, min, max, PI, random, floor, hypot } = Math, TAU = PI * 2, LAVA = 0xff5a14, GOLD = 0xffc24a, WHITE = 0xfff3c4, SLAG = 0x4a3f3c, IRON = 0x34302f, EDGE = 0xb98f6a;
const clip = (dur, keys, blend = .16) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
// both fists down, once more and once more: the later blows on the clock of the clip, seconds after the first
const pounds = Array.from({ length: ANVIL.times - 1 }, (_, i) => (i + 1) * ANVIL.every).flatMap(t => [[1 + t - .85, { ap: 150, ae: 26, bend: -16, y: .05, glow: 1.6 }, 'io'], [1 + t - .12, { ap: 156, bend: -18 }], [1 + t, { ap: 44, ae: 4, bend: 32, y: -.07, glow: 2.4 }, 'in']]);
const CLIPS = {
  // his head goes far to one side and low; then the horns come round
  hook: clip(2, [[.34, { twist: -26, hy: -26, hr: -20, bend: 10, np: 12, as: 14, lean: -6 }, 'out'], [.86, { twist: -34, hy: -34, hr: -26, bend: 14, np: 16, as: 18, lean: -8 }], [1, { twist: 30, hy: 28, hr: 18, bend: 16, np: 4, as: 26, lean: 6 }, 'in'], [1.3, { twist: 34, hy: 30 }, 'out']]),
  // horns to the floor, one hoof scrapes, and then it does not move any more
  brunt: clip(2.3, [[.16, { bend: 26, np: 26, hp: 16, y: -.05, as: 12 }, 'out'], [.26, { hrz: -.08 }, 'io'], [.34, { hrz: .03 }, 'in'], [.44, { hrz: -.08 }, 'io'], [.52, { hrz: 0, bend: 34, np: 32, hp: 20, y: -.08, ap: -34, ae: 30, glow: 1 }, 'in'], [.94, { bend: 36, np: 34, y: -.09, ap: -40, glow: 1.4 }], [1, { bend: 40, np: 28, y: -.05, ap: -60, z: .04 }, 'in'], [1.7, { bend: 38, np: 26 }]]),
  // still low from the run: he digs his hooves in, throws his head round to you, and goes again
  veer: clip(2.1, [[.14, { bend: 20, np: 18, hp: 8, y: -.1, twist: -30, hy: -30, lean: -10, as: 30, glow: 1.2 }, 'out'], [.3, { twist: 14, hy: 18, lean: 6, bend: 34, np: 32, hp: 20, y: -.09, ap: -34, ae: 30, as: 14, glow: 1.6 }, 'io'], [.52, { twist: 0, hy: 0, lean: 0, hrz: -.08 }, 'io'], [.68, { hrz: 0 }, 'in'], [.94, { bend: 36, np: 34, ap: -40, glow: 2 }], [1, { bend: 40, np: 28, y: -.05, ap: -60, z: .04 }, 'in'], [1.6, { bend: 38, np: 26 }]]),
  // his horns go wide and come down before him; he looks back under his arm, one hoof comes up, and it goes out behind him
  about: clip(1 + ABOUT.every + 1, [[.36, { twist: -24, hy: -26, bend: 12, np: 12, as: 20, lean: -6 }, 'out'], [.88, { twist: -32, hy: -34, bend: 16, np: 16, as: 24 }], [1, { twist: 28, hy: 26, bend: 24, np: 12, as: 28 }, 'in'], [1.35, { twist: 26, hy: 60, bend: 34, hry: .05, glow: .6 }, 'out'], [.94 + ABOUT.every, { twist: 24, hy: 70, bend: 44, np: 16, hry: .2, hrz: .1, as: 34, glow: 1.4 }, 'io'], [1 + ABOUT.every, { twist: 10, hy: 40, bend: 58, hry: .16, hrz: -.34, y: -.03, as: 46, glow: 1.8 }, 'in'], [1.3 + ABOUT.every, { bend: 30, hry: .02, hrz: -.08, hy: 10 }, 'out']]),
  // he stands wide and stamps from far to near: the floor answers first at the edge, then his knee comes up, and once more at the edge
  tread: clip(1 + TREAD.every + TREAD.last + 1, [[.4, { as: 48, ae: 26, bend: -14, y: .03, glow: .8 }, 'out'], [.88, { as: 56, ae: 30, bend: -18, y: .05, glow: 1.6 }], [1, { as: 20, bend: 20, y: -.07, glow: 2 }, 'in'], [.55 + TREAD.every, { hry: .16, hrz: .06, bend: -8, lean: 7, y: .01 }, 'out'], [.92 + TREAD.every, { hry: .2, hrz: .08, bend: -12, lean: 9, as: 40, glow: .8 }], [1 + TREAD.every, { hry: 0, hrz: 0, lean: -3, bend: 18, y: -.07, as: 12, glow: 1.4 }, 'in'], [.6 + TREAD.every + TREAD.last, { as: 48, ae: 26, bend: -12, y: .02, glow: 1.4 }, 'out'], [1 + TREAD.every + TREAD.last, { as: 18, ae: 4, bend: 24, y: -.08, glow: 2.2 }, 'in'], [1.4 + TREAD.every + TREAD.last, { bend: 20, glow: .8 }]]),
  // one knee as high as it goes, and the whole weight on it
  stamp: clip(2.9, [[.4, { hry: .16, hrz: .06, lean: 7, as: 34, bend: -8, y: .02 }, 'out'], [.88, { hry: .2, hrz: .08, lean: 9, as: 42, bend: -12, glow: .8 }], [1, { hry: 0, hrz: 0, lean: -3, as: 12, bend: 16, y: -.06, sq: -.05, glow: 1.4 }, 'in'], [1.5, { bend: 18, glow: 1.6 }], [2.2, { bend: 22, y: -.07, glow: 2 }, 'io'], [2.4, { bend: 8, y: -.02, glow: .4 }, 'out']]),
  // one fist into the floor, and he leaves it there until the last cracks have opened
  cracks: clip(2.8, [[.4, { arp: 150, are: 30, twist: -16, bend: -12, alp: 20 }, 'out'], [.88, { arp: 162, are: 34, twist: -20, bend: -16, glow: 1 }], [1, { arp: 48, are: 2, twist: 14, bend: 36, y: -.08, glow: 1.8 }, 'in'], [2.1, { arp: 48, bend: 38, y: -.09, glow: 2.2 }], [2.3, { bend: 24, glow: .5 }, 'out']]),
  // he makes himself broad and turns his horns, faster and faster
  chains: clip(2.2, [[.3, { twist: -30, hy: -24, as: 40, ae: 20, bend: 6 }, 'io'], [.55, { twist: 26, hy: 22, as: 46 }, 'io'], [.8, { twist: -34, hy: -28, as: 52, bend: 8 }, 'io'], [1, { twist: 36, hy: 30, as: 62, bend: 10, glow: .6 }, 'in'], [1.4, { twist: 10, hy: 8, as: 40 }, 'out']]),
  // the furnace opens; both fists over his head
  anvil: clip(1 + (ANVIL.times - 1) * ANVIL.every + 1.1, [[.2, { bend: 14, ap: 30, ae: 60, y: -.04, glow: .8 }, 'io'], [.6, { bend: -20, ap: 140, ae: 34, np: -10, y: .04, sq: .08, glow: 2 }, 'io'], [.93, { bend: -24, ap: 160, ae: 26, np: -14, y: .07, sq: .1, glow: 2.6 }], [1, { ap: 44, ae: 4, np: 4, bend: 34, y: -.08, sq: -.05, glow: 2.6 }, 'in'], ...pounds]),
  // he throws back his head and calls, long; then one fist on the anvil
  herdcall: clip(1.9, [[.14, { bend: 16, np: 14, hp: 8, ap: -20, ae: 40, glow: .8 }, 'io'], [.3, { bend: -24, np: -24, hp: -22, ap: -26, as: 56, ae: 24, y: .03, sq: .08, glow: 2.4 }, 'out'], [.46, { hr: 8 }], [.6, { hr: -8, bend: -25 }], [.72, { hr: 0, bend: -20, arp: 60, are: 40 }, 'io'], [.9, { arp: 165, are: 30, twist: -14, bend: -14, np: -8 }, 'out'], [1, { arp: 46, are: 2, twist: 12, bend: 34, np: 14, y: -.08, glow: 2.6 }, 'in'], [1.5, { arp: 46, bend: 32, glow: 1 }]]),
  claw: clip(1.6, [[.6, { twist: -22, arp: -20, are: 66, ars: 16, bend: -5 }, 'io'], [1, { twist: 22, arp: 80, are: 6, ars: 2, bend: 18 }, 'in'], [1.2, { twist: 18, arp: 66 }, 'out']], .12),
  back: clip(1.6, [[.6, { twist: 24, alp: 40, ale: 76, als: -10 }, 'io'], [1, { twist: -24, alp: 60, ale: 6, als: 44, bend: 10 }, 'in'], [1.2, { twist: -20 }, 'out']], .12),
};
const base = giant('ashyoke', { room: 5.6, h: 8.4, tall: 9.2, tint: [LAVA, GOLD, SLAG], heart: ['chest', 0, -.03, .12], size: 1.5, voice: .66, down: 2.5, steps: true, map: () => CLIPS });
const SETS = { stamp: 1, about: 1, tread: 1, cracks: 1, chains: 1, anvil: 1 }, ease = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
// One crack: a broken line of light. wide: how far open, 0..1
function crack(K, m, wide, a, seed) {
  const { ink, q, r } = K, n = K.low ? 7 : 11, at = (o, i) => { const l = m.range * i / n, w = m.width * .24 * sin(i * 2.7 + seed) * (i % n ? 1 : 0); o.set(m.x + sin(m.yaw) * l + cos(m.yaw) * w, 0, m.z + cos(m.yaw) * l - sin(m.yaw) * w); o.y = K.ground(o.x, o.z, m.y) + .1; return o; };
  for (let i = 0; i < n; i++) { at(q, i); at(r, i + 1); ink.stroke(q, r, m.width * (.12 + .5 * wide), LAVA, .75 * a, .7); ink.stroke(q, r, m.width * (.04 + .22 * wide), wide > .5 ? WHITE : GOLD, a, .6); }
}
// A chain that lies in the air from his head to R metres away on yaw: links, one flat and the next on its side
function chain(K, from, yaw, R, e, a, back) {
  const { ink, q, r } = K, n = K.low ? 9 : 14; for (let i = 0; i < n; i++) { const f = i / n, g = (i + .8) / n, put = (o, k) => { const y = yaw - back * k * k; return o.set(from.x + (e.x + sin(y) * R * k - from.x) * min(1, k * 2.2), from.y + (K.ground(e.x, e.z, e.y) + 1.05 - from.y) * ease(k * 1.7), from.z + (e.z + cos(y) * R * k - from.z) * min(1, k * 2.2)); }; put(q, f); put(r, g); if (q.distanceTo(K.eye) < 2.4) continue; ink.stroke(q, r, i % 2 ? .6 : .3, IRON, a, 1); ink.stroke(q, r, .12, f > .6 ? GOLD : EDGE, .9 * a, 1); }
  q.set(e.x + sin(yaw - back) * R, K.ground(e.x, e.z, e.y) + 1.05, e.z + cos(yaw - back) * R); if (q.distanceTo(K.eye) > 2.4) { K.orb(q, .62, IRON, a, .9 * a, 8); K.orb(q, .34, LAVA, .8 * a, 0, 8); }
}
export default { ashyoke: { ...base,
  build(A) { base.build.call(this, A); this.clips = { ...CLIPS }; this.end = { dur: 4.2, blend: .3, hold: true, mood: 'closed', keys: [[.5, { bend: -22, np: -18, hp: -12, as: 54, ae: 20, glow: 2.4 }, 'out'], [1.3, { bend: -8, hr: 10, as: 30, twist: 10, glow: 1.4 }], [2.5, { y: -.14, pitch: 12, bend: 26, np: 18, hp: 14, hr: 0, twist: 0, ap: 40, as: 8, ae: 10, glow: .2 }, 'io'], [4.2, { y: -.16, pitch: 15, bend: 30, np: 22, ap: 44, glow: -.4 }, 'io']] }; },
  cover: .24, ahead: .16,
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); const { ink, p, q, r } = K, c = e.cue, t = K.age; herdSee(K, s, dt); hide(K, e, s, dt); if (!c) return;
    if (c.id === 'chains' && c.marks[0]) { // two chains go round with him, further and further out; what lies inside stays free
      const u = c.t / c.duration, over = max(0, c.t - c.duration), a = min(1, u * 4) * max(0, 1 - over / .5), R = CHAINS.inner + (CHAINS.range - CHAINS.inner) * ease(u * 1.05), y = t * 3 + 7 * u * u + over * 14; if (a > .02) { K.bone(p, B, 'head', 0, .02, 0); const X = p.x, Y = p.y, Z = p.z; for (const d of [0, PI]) { p.set(X, Y, Z); chain(K, p, y + d, R, e, a, .35 + .5 * u); } }
      if (u < 1) { q.set(e.x, K.ground(e.x, e.z, e.y) + .1, e.z); ink.loop(q, 0, CHAINS.inner - .35, .16, 0xb8ffd9, .75 * a); } if ((s.ring = (s.ring || 0) - dt) < 0 && u < 1) { s.ring = .3 - .14 * u; K.sound.play('clank', .5, 0, .7 + .3 * u); } }
    if (c.id === 'cracks') for (const [i, m] of c.marks.entries()) { if (!m.range || c.t > m.at) continue; crack(K, m, 0, .35 + .5 * m.progress * (.7 + .3 * sin(t * (8 + 10 * m.progress))), i * 3); }
    if (c.id === 'anvil') { // his fists glow; sparks run up his arms
      for (const b of ['pl3', 'pr3']) { K.bone(q, B, b); const z = min(1, c.t / c.duration * 1.4); K.orb(q, 1.1 * z, LAVA, .55 * z); K.orb(q, .5 * z, GOLD, .85 * z, .3 * z); if (!K.low) for (let i = 0; i < 4; i++) { r.set(q.x + sin(i * 2.4 + t * 6) * z, q.y + ((t * 1.4 + i * .3) % 1) * 1.6, q.z + cos(i * 2.4 + t * 6) * z); K.orb(r, .1, GOLD, .9 * z, 0, 6); } } }
  },
  lands(K, B, e, s, k) {
    const id = e.cue?.id, m = k.shape; if (!SETS[id] || m.lies) return base.lands(K, B, e, s, k); k.set = id; k.lite = false; k.life = .6;
    if (id === 'about') { k.life = .5; K.quake(.55); K.sound.play('swish', .9, 0, m.at > e.cue.duration + .1 ? .5 : .62); K.sound.play('land', .8, .03, .7); K.dust(m, 10, 3, 5, SLAG); }
    if (id === 'stamp' || id === 'tread') { const out = m.kind === 'ring'; k.life = out ? .8 : .55; K.quake(out ? .7 : .9); K.sound.play('land', 1, 0, out ? 1 : .7); if (out) K.sound.play('crackle', .7); K.dust(m, 14, out ? 6 : 2.4, out ? 3 : 6, SLAG); }
    if (id === 'cracks') { k.life = .75; if (s.split !== c4(e, m)) { s.split = c4(e, m); K.quake(.6); K.sound.play('crack', .9, 0, .6); K.sound.play('crackle', .6, .05, .7); } }
    if (id === 'chains') { k.life = .45; K.quake(.4); K.sound.play('swish', .9, 0, .6); K.sound.play('clank', .8, 0, .6); }
    if (id === 'anvil') { k.life = .7; K.quake(1); K.sound.play('clank', 1, 0, .45); K.sound.play('land', 1, 0, .7); K.dust(m, 12, 3, 8, SLAG); }
  },
  strike(K, B, e, s, k, u) {
    if (!k.set) return base.strike(K, B, e, s, k, u); const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y);
    if (k.set === 'cracks') { crack(K, m, 1 - u * .5, a, k.seed); const n = K.low ? 6 : 10; for (let i = 0; i < n; i++) { const l = m.range * (i + .5) / n, x = m.x + sin(m.yaw) * l, z = m.z + cos(m.yaw) * l, h = (1.6 + (i * .37) % 1.4) * sin(PI * min(1, u * 1.3 + .1)); q.set(x, y + .1, z); r.set(x, y + h, z); if (q.distanceTo(K.eye) < 2.6) continue; ink.stroke(q, r, m.width * .5 * a, LAVA, .75 * a, .1); ink.stroke(q, r, m.width * .2 * a, WHITE, .9 * a, .1); } return; }
    if (k.set === 'chains') { for (const f of [.95, .7]) { q.set(m.x, y + .9, m.z); ink.loop(q, 0, m.range * f, .5 * a, f > .9 ? GOLD : EDGE, .8 * a); } return; }
    if (k.set === 'about') { const n = K.low ? 7 : 12; for (const f of [.5, .75, .95]) for (let i = 0; i < n; i++) { const w = m.angle * .5, g = m.yaw - w + 2 * w * i / n, h = g + 2 * w / n, R = m.range * f * (.7 + .3 * min(1, u * 3)); q.set(m.x + sin(g) * R, y + .5, m.z + cos(g) * R); r.set(m.x + sin(h) * R, y + .5, m.z + cos(h) * R); if (q.distanceTo(K.eye) < 2.6) continue; ink.stroke(q, r, .4 * a, f > .9 ? GOLD : EDGE, .8 * a, .5); } return; }
    if ((k.set === 'stamp' || k.set === 'tread') && m.kind !== 'ring') { q.set(m.x, y, m.z); ink.loop(q, .12, m.range * (.3 + .8 * u), .9 * a, SLAG, a); ink.loop(q, .2, m.range * (.2 + .75 * u), .35 * a, GOLD, a); return; }
    // the floor that bursts: tongues of lava, in the ring of the hoof; and round the hammer a wall of them runs out (the wall itself: view_peril.js)
    const n = K.low ? 14 : 24, tall = k.set === 'stamp' || k.set === 'tread', mid = tall ? (m.inner + m.range) / 2 : 3 + 9 * u; for (let i = 0; i < n; i++) { const g = i * TAU / n + k.seed, R = mid + sin(i * 2.7) * (tall ? 1.7 : .4), h = (1.5 + (i * .37) % 1.3) * sin(PI * min(1, u * 1.2 + .12)) * (tall ? 1 : .5); q.set(m.x + sin(g) * R, y, m.z + cos(g) * R); r.set(q.x, y + h, q.z); if (q.distanceTo(K.eye) < 2.8) continue; ink.stroke(q, r, .7 * a, LAVA, .8 * a, .1); ink.stroke(q, r, .28 * a, WHITE, .9 * a, .1); }
  },
  cue(K, B, e, s, ev) { base.cue(K, B, e, s, ev); if (ev.type === 'act') { K.sound.play('clank', 1, 0, .5); if (ev.arena) K.dust(e, 18, 4, 7, SLAG); } herdCue(K, B, e, s, ev); },
} };
const c4 = (e, m) => `${e.cue?.marks[0] ? floor(e.cue.marks[0].x * 10) : 0}:${m.at}`;
