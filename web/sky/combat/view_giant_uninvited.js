// The Uninvited in the real-time fight: her clips on the clock of the rules (0..1 the sign, 1 the blow, then seconds), the thread that comes up out of the floor,
// the clocks she stops, the needles that fall and the thorns. Rules: rt_uninvited.js. Dust, light and strikes she shares with the others: view_giant_four.js (giant).
// At the end she does not die: she staggers, sinks on her knees and stays there (echo/rose/boss.js keeps her so until the chair is brought).
import { giant } from './view_giant_four.js';
import { DIAL, HOURS, TACKS, BRIARS, UNRAVEL, WEAVE } from './rt_uninvited.js';
import { root } from './view_autumn.js';
const { sin, cos, min, max, PI, floor, abs } = Math, TAU = PI * 2, THREAD = 0xc9c3d6, PALE = 0xf3efff, DUSK = 0x7d6a9c, GREY = 0x8b8496, BRASS = 0xe0c27a, STEEL = 0xdfe6f2, FREE = 0xb8ffd9;
const clip = (dur, keys, blend = .16) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const again = (n, every, back, blow) => Array.from({ length: n - 1 }, (_, i) => (i + 1) * every).flatMap((t, i) => [[1 + t - every * .4, back(i), 'io'], [1 + t, blow(i), 'in']]);
const CLIPS = {
  // the right needle goes back over her shoulder, stays there, and comes down in one straight line
  prick: clip(1.9, [[.45, { twist: -26, arp: -30, are: 96, ars: 20, alp: 24, bend: -6 }, 'out'], [.9, { twist: -32, arp: -38, are: 104, ars: 24, alp: 30, bend: -9, glow: .8 }], [1, { twist: 24, arp: 84, are: 2, ars: 0, alp: -10, bend: 24, y: -.03, glow: 1.6 }, 'in'], [1.35, { twist: 20, arp: 80, bend: 22 }, 'out']]),
  // the left needle low along the floor, from one side to the other
  hem: clip(1.8, [[.5, { twist: 34, alp: 30, ale: 30, als: 46, bend: 14, y: -.04 }, 'io'], [.88, { twist: 42, alp: 34, ale: 24, als: 58, bend: 18, y: -.06 }], [1, { twist: -36, alp: 58, ale: 4, als: -8, bend: 24, y: -.07, glow: 1 }, 'in'], [1.3, { twist: -40, bend: 20 }, 'out']]),
  // both needles into the floor, and she draws the thread up out of it
  weave: clip(2.6, [[.3, { bend: 34, np: 14, ap: 52, ae: 4, as: 14, y: -.09 }, 'io'], [.5, { bend: 38, ap: 50, y: -.1, glow: .6 }], [1, { bend: -14, np: -12, ap: 128, ae: 22, as: 26, y: .03, glow: 1.6 }, 'io'], [1.8, { bend: -10, ap: 120, as: 34 }], [2.1, { ap: 60 }, 'out']]),
  // she lifts one needle like the hand of a clock, and lets it fall three times
  dial: clip(1 + 2 * DIAL.every + .9, [[.35, { arp: 158, are: 8, ars: 4, bend: -10, np: -12, hp: -6 }, 'io'], [.9, { arp: 166, hr: 8, glow: 1 }], [1, { arp: 96, hr: -4, bend: 8, glow: 1.6 }, 'in'], ...again(3, DIAL.every, () => ({ arp: 160, hr: 8, bend: -8 }), () => ({ arp: 96, hr: -6, bend: 8 }))]),
  // both arms wide, a long hand and a short one; she turns with them, tick after tick
  hours: clip(1 + (HOURS.times - 1) * HOURS.every + .9, [[.4, { alp: 80, arp: 84, als: 34, ars: 8, ae: 4, twist: 0, bend: -4 }, 'io'], [.9, { alp: 86, arp: 90, glow: 1 }], [1, { bend: 16, y: -.03, glow: 1.6 }, 'in'], ...again(HOURS.times, HOURS.every, () => ({ bend: -2, y: 0 }), i => ({ bend: 16, y: -.03, twist: [14, -14, 10][i] }))]),
  // both needles up, and down, row after row
  tacks: clip(1 + (TACKS.times - 1) * TACKS.every + .9, [[.45, { ap: 140, ae: 26, as: 12, bend: -18, np: -10, y: .03 }, 'out'], [.9, { ap: 150, bend: -22, glow: 1.2 }], [1, { ap: 70, ae: 2, as: 2, bend: 24, np: 4, y: -.05, glow: 1.8 }, 'in'], ...again(TACKS.times, TACKS.every, () => ({ ap: 140, ae: 22, bend: -16, y: .02 }), () => ({ ap: 70, ae: 2, bend: 24, y: -.05 }))]),
  // a needle into the ground beside her; she leans on it while the thorns come
  briars: clip(1 + BRIARS.every + .9, [[.4, { alp: 120, ale: 30, twist: 14, bend: -10 }, 'out'], [.88, { alp: 132, bend: -14, glow: .8 }], [1, { alp: 46, ale: 2, twist: -10, bend: 32, y: -.07, glow: 1.6 }, 'in'], [1 + BRIARS.every, { alp: 44, bend: 36, y: -.09, glow: 1.8 }]]),
  // she folds up small, and then everything she is made of comes loose, three times
  unravel: clip(1 + UNRAVEL.every + UNRAVEL.last + 1.2, [[.3, { bend: 32, np: 22, hp: 14, ap: 50, ae: 70, as: -8, y: -.08, sq: -.05, glow: .8 }, 'io'], [.85, { bend: 38, np: 26, y: -.1, sq: -.07, glow: 2 }], [1, { bend: -20, np: -16, hp: -10, ap: 60, ae: 6, as: 74, y: .05, sq: .08, glow: 2.6 }, 'in'],
    [1 + UNRAVEL.every - .6, { bend: 14, np: 8, ap: 40, ae: 40, as: 20, y: -.04, sq: -.03 }, 'io'], [1 + UNRAVEL.every, { bend: -20, np: -16, ap: 60, ae: 6, as: 76, y: .05, sq: .08, glow: 2.6 }, 'in'],
    [1 + UNRAVEL.every + UNRAVEL.last - 1, { bend: 30, np: 22, ap: 46, ae: 60, as: 0, y: -.08, sq: -.06, glow: 1.6 }, 'io'], [1 + UNRAVEL.every + UNRAVEL.last, { bend: -24, np: -20, ap: 70, ae: 4, as: 84, y: .06, sq: .1, glow: 3 }, 'in']]),
  claw: clip(1.6, [[.6, { twist: -22, arp: -18, are: 60, ars: 16, bend: -4 }, 'io'], [1, { twist: 22, arp: 76, are: 6, ars: 0, bend: 16 }, 'in'], [1.2, { twist: 18, arp: 66 }, 'out']], .12),
  back: clip(1.6, [[.6, { twist: 24, alp: 30, ale: 66, als: 6 }, 'io'], [1, { twist: -24, alp: 58, ale: 6, als: 40, bend: 10 }, 'in'], [1.2, { twist: -20 }, 'out']], .12),
};
// the last act begins: she bends right down to you, needles beside her, and looks (the short form of `stoop`, beasts/uninvited.js: the rules are quiet for two seconds)
const LOW = clip(2.5, [[.8, { y: -.19, hz: -.11, bend: 70, np: -14, hp: -50, as: 30, ap: 76, ae: 4, glow: .6 }, 'io'], [1.25, { hr: 12, bend: 73 }, 'io'], [1.75, { hr: -9, bend: 69, glow: 1.2 }, 'io']], .22);
const base = giant('uninvited', { room: 4.6, h: 8.4, tall: 9, tint: [DUSK, THREAD, GREY], heart: ['chest', 0, -.02, .1], size: 1.2, voice: 1.25, down: 3, steps: false, map: () => CLIPS });
const ease = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };

// ---- a wall of thread. up: how far it has come up 0..1, cut: how many blows it still takes, a: how clear
const HIGH = 2.7;
function wall(K, s, up, cut, a) {
  const { ink, p, q } = K, n = K.low ? 11 : 18, L = s.range, t = K.age, ux = sin(s.yaw), uz = cos(s.yaw), put = (o, l, h, w) => { o.set(s.x + ux * l + uz * w, 0, s.z + uz * l - ux * w); o.y = K.ground(s.x + ux * L / 2, s.z + uz * L / 2, s.y) + h; return o; };
  for (let i = 0; i < n; i++) { const l = L * (i + .5) / n; if (cut < 2 && i % 3 === 1) continue; const side = (i % 2 ? 1 : -1) * .22, h = HIGH * up * (.8 + .2 * sin(i * 2.7)), sway = .1 * sin(t * 1.6 + i); put(p, l, 0, side); put(q, l + .35 * sin(i * 1.9), h, -side + sway); if (q.distanceTo(K.eye) < 2) continue; ink.stroke(p, q, .11, i % 4 ? THREAD : DUSK, .85 * a, .7); ink.stroke(p, q, .035, PALE, a, .7); }
  for (const h of cut < 2 ? [.55] : [.6, 1.3, 2]) { const m = K.low ? 5 : 8; if (h > HIGH * up) continue; for (let i = 0; i < m; i++) { put(p, L * i / m, h + .16 * sin(i * 2.1 + h), .12 * sin(i * 3)); put(q, L * (i + 1) / m, h + .16 * sin((i + 1) * 2.1 + h), .12 * sin((i + 1) * 3)); if (p.distanceTo(K.eye) < 2) continue; ink.stroke(p, q, .07, i % 2 ? THREAD : GREY, .8 * a, 1); } }
  for (const l of [0, L]) { put(p, l, 0, 0); put(q, l, HIGH * up * 1.08, 0); if (q.distanceTo(K.eye) < 2) continue; ink.stroke(p, q, .2, STEEL, a, .3); } // a needle at each end
}
// What of hers lies on the floor (view_peril.js asks). -> true: drawn here
export function threads(K, s) { if (s.id !== 'wall') return false; wall(K, s, ease(s.t * 4 + .6), s.cuts ?? 2, min(1, (s.at + s.life - s.t) * 1.2)); return true; }

// ---- a clock face on the floor. r: how wide, u: 0..1 until it goes off
function face(K, m, r, u, a) {
  const { ink, p, q } = K, y = K.ground(m.x, m.z, m.y) + .12, at = (o, b, d) => o.set(m.x + sin(b) * d, y, m.z + cos(b) * d), n = K.low ? 6 : 12; q.set(m.x, y, m.z);
  for (let i = 0; i < n; i++) { const b = i * TAU / n; ink.stroke(at(p, b, r * .78), at(q, b, r * .94), i % 3 ? .09 : .16, BRASS, .8 * a, 1); }
  const h = floor(u * 12) / 12 * TAU; at(p, 0, 0); ink.stroke(p, at(q, h, r * .74), .13, BRASS, a, .4); at(p, 0, 0); ink.stroke(p, at(q, h / 12 + 1, r * .48), .2, BRASS, .9 * a, .5); // it moves in ticks
}
function hand(K, m, a) { const { ink, p, q } = K, y = K.ground(m.x, m.z, m.y) + .14, x = sin(m.yaw), z = cos(m.yaw); p.set(m.x + x * 1.6, y, m.z + z * 1.6); q.set(m.x + x * m.range, y, m.z + z * m.range); ink.stroke(p, q, .34, BRASS, .8 * a, .25); q.set(m.x + x * m.range * .82, y, m.z + z * m.range * .82); K.orb(q, .34, BRASS, .9 * a, .2 * a, 8); }
// "here, close to the chair": a pale green ring, and small arrows that run towards it
function shelter(K, o, r, a) {
  const { ink, p, q } = K, y = K.ground(o.x, o.z, o.y) + .12; q.set(o.x, y, o.z); ink.loop(q, 0, r * .92, .2, FREE, a); const n = K.low ? 8 : 12;
  for (let i = 0; i < n; i++) { const b = i * TAU / n, d = r + .4 + 6 * (1 - (K.age * .5 + i * .37) % 1), k = a * min(1, (d - r) * .9) * min(1, (r + 6.4 - d) * .9); for (const w of [-1, 1]) { p.set(o.x + sin(b) * (d + .45) + cos(b) * w * .4, y, o.z + cos(b) * (d + .45) - sin(b) * w * .4); q.set(o.x + sin(b) * d, y, o.z + cos(b) * d); ink.stroke(p, q, .17, FREE, k, 1); } }
}
const SETS = { weave: 1, dial: 1, hours: 1, tacks: 1, briars: 1 };
export default { uninvited: { ...base,
  build(A) { base.build.call(this, A); this.clips = { ...CLIPS }; this.end = A.fall; },
  cover: .2, ahead: .1,
  see(K, B, e, s, dt, wind) {
    base.see(K, B, e, s, dt, wind); const { ink, p, q, r } = K, c = e.cue, t = K.age;
    if (e.phase === 3 || c?.id === 'unravel') { const n = K.low ? 6 : 12, w = c?.id === 'unravel' ? 1 : .55; for (let i = 0; i < n; i++) { const a = i * TAU / n + t * .25; K.bone(p, B, i % 3 ? 'chest' : 'head', 0, (i % 4 - 1.5) * .7, 0); const X = p.x, Y = p.y, Z = p.z; for (let j = 1; j < 4; j++) { const d = j * (.9 + .5 * w), z = a + .3 * sin(t * 1.3 + i + j); q.set(X + sin(z) * d, Y + .5 * sin(t * 1.1 + i * 2 + j) - j * .28, Z + cos(z) * d); ink.stroke(p, q, .07, i % 2 ? THREAD : DUSK, .75 * w, .8); p.copy(q); } } } // her thread hangs loose round her
    if (!c) return; const S = c.marks;
    if (c.id === 'weave' && wind < 1.4) for (const m of S) { const u = m.wait ? m.progress : c.t / c.duration; if (!m.range || c.t > m.at || !(u > 0)) continue; wall(K, { ...m, yaw: m.yaw }, .1 + .25 * u * u, 2, .3 + .5 * u); for (const b of ['pl3', 'pr3']) { K.bone(q, B, b); r.set(m.x + sin(m.yaw) * m.range / 2, K.ground(m.x, m.z, m.y) + .2, m.z + cos(m.yaw) * m.range / 2); ink.stroke(q, r, .06, PALE, .6 * u, .8); } }
    if (c.id === 'dial') for (const m of S) if (m.range && c.t < m.at) { const u = m.wait ? m.progress : c.t / c.duration; face(K, m, m.range, u, min(1, u * 5)); if (u > .02 && floor(u * 12) !== m.tick) { m.tick = floor(u * 12); K.sound.play('clank', .16 + .2 * u, 0, 2.1 + (m.tick % 2) * .25); } }
    if (c.id === 'hours') { for (const m of S) if (m.range && c.t < m.at) hand(K, m, .35 + .65 * (m.wait ? m.progress : c.t / c.duration)); if (c.t < S.at(-1).at) { face(K, e, 4.2, 0, .35); } }
    if (c.id === 'tacks') for (const m of S) if (m.range) { const f = (c.t - (m.at - .28)) / .28; if (f <= 0 || f >= 1) continue; const n = K.low ? 3 : 5, h = 9 * (1 - f); for (let i = 0; i < n; i++) { const l = m.range * (i + .7) / n; q.set(m.x + sin(m.yaw) * l, m.y + .1 + h, m.z + cos(m.yaw) * l); r.set(q.x, q.y + 2.2, q.z); if (q.distanceTo(K.eye) > 2.5) ink.stroke(q, r, .13, STEEL, .95, .6); } }
    if (c.id === 'unravel') { const m = S.at(-1), o = e.home || e; if (c.t > (m.wait || 0) && c.t < m.at) shelter(K, o, UNRAVEL.chair, min(1, (c.t - m.wait) * 3)); }
  },
  lands(K, B, e, s, k) {
    const id = e.cue?.id, m = k.shape; if (m.lies || !SETS[id]) return base.lands(K, B, e, s, k); k.set = id; k.lite = false; k.life = .6; const one = c => (s.last === c ? false : (s.last = c, true));
    if (id === 'weave') { k.life = .35; K.sound.play('swish', .8, 0, .8); K.quake(.25); }
    if (id === 'dial') { K.quake(.5); K.sound.play('clank', 1, 0, .55); K.sound.play('land', .6, 0, 1.2); }
    if (id === 'hours') { k.life = .4; if (one('h' + m.at)) { K.quake(.4); K.sound.play('clank', .9, 0, .7); K.sound.play('swish', .5, 0, .7); } }
    if (id === 'tacks') { k.life = .8; if (one('t' + m.at)) { K.quake(.45); K.sound.play('blade', .7, 0, 1.2); K.sound.play('crack', .5, 0, 1.4); } }
    if (id === 'briars') { k.life = .85; K.quake(.6); K.sound.play('crack', .9, 0, .7); K.dust(m, 10, m.range * .7, 3, GREY); }
  },
  strike(K, B, e, s, k, u) {
    const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y);
    if (k.move === 'beam') { K.bone(p, B, 'pr3'); r.set(m.x + sin(m.yaw) * m.range, y + .5, m.z + cos(m.yaw) * m.range); ink.stroke(p, r, .5 * a, STEEL, a, .25); ink.stroke(p, r, .16 * a, 0xffffff, a, .3); return; } // the needle itself, as far as it goes
    if (!k.set) return base.strike(K, B, e, s, k, u);
    if (k.set === 'weave') { wall(K, m, .35 + .65 * ease(u * 1.6), 2, .9); return; }
    if (k.set === 'dial') { q.set(m.x, y + .15, m.z); ink.loop(q, 0, m.range * (.5 + .5 * u), .5 * a, BRASS, a); ink.loop(q, .1, m.range * .9 * u, .2 * a, PALE, a); for (let i = 0; i < 8; i++) { const b = i * TAU / 8 + k.seed; p.set(m.x + sin(b) * m.range * .3, y + .2, m.z + cos(b) * m.range * .3); q.set(m.x + sin(b) * m.range * (.5 + .4 * u), y + 1.6 * sin(PI * u), m.z + cos(b) * m.range * (.5 + .4 * u)); ink.stroke(p, q, .16 * a, BRASS, a, .2); } return; }
    if (k.set === 'hours') { p.set(m.x + sin(m.yaw) * 1.4, y + .5, m.z + cos(m.yaw) * 1.4); q.set(m.x + sin(m.yaw) * m.range, y + .5, m.z + cos(m.yaw) * m.range); ink.stroke(p, q, m.width * .8 * a, BRASS, .6 * a, .5); ink.stroke(p, q, .3 * a, PALE, a, .5); return; }
    if (k.set === 'tacks') { const n = K.low ? 3 : 6; for (let i = 0; i < n; i++) { const l = m.range * (i + .7) / n; q.set(m.x + sin(m.yaw) * l, y - .1, m.z + cos(m.yaw) * l); r.set(q.x + .12, y + 2 * min(1, a * 2), q.z); if (q.distanceTo(K.eye) > 2.2) { ink.stroke(q, r, .14, STEEL, min(1, a * 2), .7); K.orb(q, .5 * a, THREAD, .5 * a, 0, 6); } } return; }
    if (k.set === 'briars') { const ring = m.kind === 'ring', n = K.low ? (ring ? 14 : 7) : ring ? 26 : 12, h = 2 * sin(PI * min(1, u * 1.1 + .1)); for (let i = 0; i < n; i++) { const b = i * 2.4 + k.seed, d = ring ? m.inner + (m.range - m.inner) * ((i * .37) % 1) : m.range * ((i * .37) % 1) * .9, x = m.x + sin(b) * d, z = m.z + cos(b) * d; root(K, x, y, z, h, i, min(1, a * 3)); } }
  },
  cue(K, B, e, s, ev) {
    base.cue(K, B, e, s, ev);
    if (ev.type === 'cut') { const m = ev.shape; for (let i = 0; i < (ev.left ? 4 : 10); i++) { const l = m.range * Math.random(); K.p.set(m.x + sin(m.yaw) * l, m.y + .4 + Math.random() * 1.8, m.z + cos(m.yaw) * l); K.feather(K.p, 2.2, i % 2 ? THREAD : PALE, 1.5, .3); } K.sound.play(ev.left ? 'swish' : 'crack', ev.left ? .5 : .7, 0, 1.5); }
    if (ev.type === 'act') { this.clips.roar = ev.phase === 3 ? LOW : undefined; K.sound.play('clank', 1, 0, .5); K.sound.play('call', .5, .3, .6); }
  },
  last(K, B, e, s, dt) { // nothing breaks and nothing goes up: the needles are laid down, and thread falls round her like snow
    const { p } = K, t = s.end, on = (x, f) => { if (t >= x && s.beat < x) f(); };
    on(.02, () => { this.clips.roar = undefined; K.sound.play('call', .7, 0, .55); K.quake(.4); }); on(2.1, () => { K.sound.play('land', .7, 0, .9); K.quake(.5); K.dust(e, 12, 2.4, 3, GREY); }); on(3, () => { K.sound.play('clank', .5, 0, 1.3); K.sound.play('home', .5, .3); }); s.beat = t;
    if (t < 5 && (s.snow = (s.snow || 0) - dt) < 0) { s.snow = K.low ? .22 : .12; K.bone(p, B, 'chest', (Math.random() - .5) * 4, 1 + Math.random() * 2, (Math.random() - .5) * 4); K.feather(p, 1, Math.random() < .5 ? THREAD : PALE, 2.6, .28, .3); }
  },
} };
