// The three acts of Skerrok and Pearl Croaker as you see them: the clips of the blows they only have since then, on the clock of the rules (0..1 the sign, 1 the blow,
// then seconds), and the water that comes up or falls. Rules: rt_waters.js and rt_peril.js; only read. All of it is ink of the fight: no object, no program.
import { CHORUS, SPOUT, SPRING } from './rt_waters.js';
const { sin, cos, min, max, PI, hypot } = Math, TAU = PI * 2, SEA = 0x3f9fb8, PALE = 0xdff8ff, WHITE = 0xffffff, PEARLY = 0xfff1f6, CALM = 0xb8ffd9;
const clip = (dur, keys, blend = .16) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
const croak = t => [[1 + t - .7, { y: .03, sq: .06, np: -12, pitch: -6, open: 0 }, 'io'], [1 + t - .1, { y: .05, sq: .1, np: -17, pitch: -9 }], [1 + t, { y: -.05, sq: -.07, np: 7, pitch: 4, open: 1.5 }, 'in']];
const heave = t => [[1 + t - .8, { y: .08, pitch: -14, fy: .1, np: -10, taily: 26, glow: 1.4 }, 'io'], [1 + t - .1, { y: .1, pitch: -17 }], [1 + t, { y: -.16, pitch: 3, fy: 0, np: 10, taily: -20, glow: 2, sq: -.06 }, 'in']];
export const CLIPS = {
  skerrok: {
    // the head goes into the sand and it blows; the sand trembles under you before it gives way
    spouts: clip(3.2, [[.35, { np: -10, hp: -8, open: .6, y: .02 }, 'out'], [.7, { np: 16, hp: 12, y: -.08, open: 0, glow: 1 }, 'in'], [.94, { np: 18, hp: 13, y: -.1, sq: .05, glow: 1.4 }], [1, { np: 14, hp: 8, y: -.12, sq: -.06, glow: 1.8 }, 'in'], [1 + SPOUT.every - .1, { np: 17, y: -.1, sq: .05, glow: 1.6 }, 'io'], [1 + SPOUT.every, { np: 12, y: -.13, sq: -.07, glow: 2 }, 'in'], [2.6, { np: 6, glow: .4 }, 'out']]),
    // up on its hind legs, and down with all of it; three times, and the tail goes over from one side to the other
    springtide: clip(1 + (SPRING.times - 1) * SPRING.every + 1.1, [[.3, { y: -.05, np: 8, taily: -20, glow: .8 }, 'io'], [.75, { y: .12, pitch: -20, fy: .15, fp: 20, np: -12, hp: -8, open: 1, taily: 26, glow: 2 }, 'out'], [.94, { y: .13, pitch: -21 }], [1, { y: -.17, pitch: 3, fy: 0, fp: 0, np: 11, hp: 0, open: 0, taily: -20, sq: -.07, glow: 2 }, 'in'], ...Array.from({ length: SPRING.times - 1 }, (_, i) => heave((i + 1) * SPRING.every)).flat()]),
  },
  croaker: {
    // it looks up, and spits as high as it can
    pearls: clip(2.9, [[.3, { y: -.05, sq: -.05, np: 5 }, 'io'], [.6, { y: .04, sq: .09, np: -26, pitch: -14 }, 'out'], [.68, { np: -30, open: 1.4, sq: -.03 }, 'in'], [.95, { np: -26, open: .4 }], [1, { np: -20, y: -.03 }, 'in'], [1.6, { np: -22 }], [2, { np: 4, open: 0 }, 'out']]),
    // it blows itself up as big as it gets, and croaks; three times
    chorus: clip(1 + 2 * CHORUS.every + 1, [[.25, { y: -.05, sq: -.05, np: 6 }, 'io'], [.7, { y: .05, sq: .12, np: -16, pitch: -9 }, 'out'], [.94, { y: .06, sq: .14, np: -18, pitch: -10 }], [1, { y: -.06, sq: -.08, np: 8, pitch: 4, open: 1.6 }, 'in'], ...croak(CHORUS.every), ...croak(2 * CHORUS.every)]),
  },
};
const OURS = { spouts: 1, springtide: 1, pearls: 1, chorus: 1 };
// A column of water. h: metres high, w: wide
function column(K, x, y, z, h, w, a, seed) {
  const { ink, p, q } = K; p.set(x, y, z); if (p.distanceTo(K.eye) < 3) return; q.set(x + .25 * sin(seed + K.age * 5), y + h, z); ink.stroke(p, q, w, SEA, .6 * a, .55); ink.stroke(p, q, w * .45, PALE, .9 * a, .4); K.orb(q, w * .5, WHITE, .7 * a, 0, 8);
}
// While the blow comes: bubbles where the jets will be, pearls on their way down, rings of sound
export function see(K, B, e, s, wind) {
  const c = e.cue; if (!c?.marks || !OURS[c.id]) return; const { ink, p, q, r } = K, t = K.age;
  if (c.id === 'spouts') for (const [i, m0] of c.marks.entries()) { const m = m0.full || m0, left = m0.at - c.t; if (left < 0 || left > 1.1 || m0.full) continue; const y = K.ground(m.x, m.z, m.y) + .1, k = 1 - left / 1.1, n = m.range > 2 ? (K.low ? 7 : 11) : 3; for (let j = 0; j < n; j++) { const w = j * 2.4 + i, d = m.range * .75 * Math.sqrt((j + .5) / n), f = (t * 2.2 + j * .37) % 1; p.set(m.x + sin(w) * d, y + f * (.3 + .7 * k), m.z + cos(w) * d); K.orb(p, .1 + .14 * k * (1 - f), j % 2 ? PALE : SEA, .9 * k, 0, 6); } }
  if (c.id === 'pearls') for (const m0 of c.marks) { const m = m0.full || m0, left = m0.at - c.t; if (left < 0 || left > .6) continue; const y = K.ground(m.x, m.z, m.y) + .4 + 11 * left; q.set(m.x, y, m.z); if (q.distanceTo(K.eye) < 3) continue; r.set(m.x, y + 1.6, m.z); ink.stroke(q, r, .5, SEA, .5, .05); K.orb(q, .62, SEA, .6); K.orb(q, .4, PEARLY, 1, .85); }
  if (c.id === 'chorus') { K.bone(p, B, 'jaw', 0, 0, 1); const next = c.marks.find(m => m.at > c.t), k = next ? 1 - min(1, (next.at - c.t) / 1.4) : 0; for (let i = 0; i < 2; i++) { const f = (t * 1.1 + i / 2) % 1; q.set(p.x, p.y + .2, p.z); ink.loop(q, .05, .7 + 2.4 * (1 - f), .12, PALE, .7 * f * k); }
    const last = c.marks.at(-1), m = last?.full || last; if (last && c.t < last.at && !last.full) { q.set(m.x, K.ground(m.x, m.z, m.y) + .1, m.z); ink.loop(q, 0, m.inner - .3, .18, CALM, .9); } }
}
// -> true: this blow is drawn here
export function lands(K, e, s, k) {
  const id = e.cue?.id, m = k.shape; if (!OURS[id] || m.lies) return false; if (m.move === 'burst') { k.set = 'burst'; k.life = .7; K.quake(.9); K.sound.play(id === 'chorus' ? 'cry' : 'splash', 1, 0, id === 'chorus' ? .5 : .8); return true; }
  k.set = m.kind === 'ring' ? 'far' : id; k.life = .75; const key = e.cue.marks.filter(o => o.at === m.at)[0]; // a whole group at once sounds once
  if (key === undefined || key === e.cue.marks.find(o => o.at === m.at && hypot(o.x - m.x, o.z - m.z) < .01)) { K.quake(m.range > 3 ? .9 : .5); K.sound.play(id === 'pearls' ? 'plop' : 'splash', .9, 0, m.range > 3 ? .7 : 1); if (id === 'chorus') K.sound.play('cry', .9, 0, .45); }
  return true;
}
export function strike(K, k, u) {
  if (!k.set) return false; const { ink, q } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y) + .1;
  if (k.set === 'burst') return true; // view_peril.js draws the great wave round its free ways
  if (k.set === 'far') { q.set(m.x, y, m.z); for (const f of [0, .3, .6]) ink.loop(q, .1 + f * .5, m.inner + (12 - m.inner) * min(1, u * 1.4 + f * .3), .7 * a, f ? SEA : PALE, a); return true; }
  const big = m.range > 3, high = (big ? 5.5 : k.set === 'spouts' ? 3.6 : 1.8) * sin(PI * min(1, .12 + u)), n = big ? (K.low ? 6 : 10) : 1;
  for (let i = 0; i < n; i++) { const w = i * 2.4 + (k.seed || 0), d = big ? m.range * .7 * Math.sqrt(i / n) : 0; column(K, m.x + sin(w) * d, y, m.z + cos(w) * d, high * (1 - .4 * i / n), big ? 1.5 : m.range * .8, a, w); }
  q.set(m.x, y, m.z); ink.loop(q, .05, m.range * (.4 + .65 * u), .35 * a + .05, PALE, a); return true;
}
