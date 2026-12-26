// The three acts of the giants of the dark mountain, as you see them: the clips of the blows they only have since then, on the clock of the rules (0..1 the sign,
// 1 the blow, then seconds), and what comes down, holds and breaks round them. Rules: rt_mountain.js and rt_peril.js; only read.
// view_giant_four.js asks for the clips, see, lands and strike; view_peril.js for the floor (floors) and the great blow. All of it is ink of the fight: no object, no program.
const { sin, cos, min, max, PI, floor, abs } = Math, TAU = PI * 2;
const clip = (dur, keys, blend = .18) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
// A sign: large at once, whole by half of it, then dead still until it lets go; then what follows
const sign = (load, ...after) => { for (const [, p] of after) for (const c in p) load[c] ??= 0; const k = n => Object.fromEntries(Object.entries(load).map(([c, v]) => [c, v * n])); return clip(after.at(-1)[0] + .6, [[.12, k(.5), 'out'], [.5, { ...load }, 'out'], [.88, { ...load }], ...after]); };
const JADE = 0x2fd6a0, PALE = 0xd9ffe6, SLATE = 0x4f7268, DEEP = 0x263b38, RIM = 0x9fc7b8, WOOD = 0x7a4630, WARM = 0xe8a868;

export const CLIPS = {
  krakel: {
    // it looks up and holds its rattling tail as high as it can; every time a row comes down it nods with it
    rows: sign({ np: -38, hp: -30, tail: 44, taily: 16, earo: -44, sq: .12, y: .04, open: 1, glow: 1 }, [1, { np: 14, hp: 10, sq: -.07, tail: 10, taily: 0, earo: 16, y: 0, open: 0 }, 'in'], [1.45, { np: -22, hp: -18, sq: .06, tail: 30 }, 'io'], [1.95, { np: 12, hp: 8, sq: -.06, tail: 10 }, 'in'], [2.4, { np: -22, hp: -18, sq: .06, tail: 30 }, 'io'], [2.9, { np: 14, hp: 10, sq: -.08, tail: 6 }, 'in']),
    // drawn up like a spring, low; then it goes round and round, each quarter with its whole length
    reel: sign({ bend: 34, twist: 34, y: -.11, sq: -.14, np: 24, earo: 30, glow: .8, alp: -50, arp: 50 }, [1, { bend: -12, twist: -26, y: .02, sq: .05, np: -12, open: 1.1, earo: -46, alp: 70, arp: -70 }, 'in'], [1.35, { twist: 12, bend: 8, y: -.04 }, 'io'], [1.75, { twist: -26, bend: -12, y: .02 }, 'in'], [2.1, { twist: 12, bend: 8, y: -.04 }, 'io'], [2.5, { twist: -26, bend: -12, y: .02 }, 'in'], [2.85, { twist: 12, bend: 8, y: -.04 }, 'io'], [3.25, { twist: -28, bend: -14, y: .02 }, 'in']),
    // it stands up as high as it is, all its legs out, and strikes the roof; then it ducks under its own beams
    cavein: sign({ y: .2, bend: -56, pitch: -30, np: -20, hp: -26, alp: 110, arp: -110, sq: .18, open: 1.6, earo: -50, glow: 2 }, [1, { y: -.08, bend: 34, pitch: 8, np: 16, hp: 20, alp: 10, arp: -10, sq: -.1, open: 0, glow: .8 }, 'in'], [1.9, { y: -.1, bend: 38, np: 20 }, 'io'], [2.35, { y: -.04, bend: 20, hr: 10 }, 'out'], [2.6, { hr: -8 }, 'io']),
  },
  diepbek: {
    // its mouth goes shut and its lamp goes up; at every bite the whole head snaps, and the lamp swings on
    lamp: sign({ pitch: -22, hp: -26, open: -1.1, as: 40, ap: 24, y: .08, tail: -20, glow: 2, sq: .06 }, [1, { pitch: 8, hp: 6, open: .8, as: -20, ap: 0, y: -.04, tail: 14, sq: -.05, glow: 1.4 }, 'in'], [1.4, { pitch: -12, hp: -16, open: -.9, as: 26, y: .04 }, 'io'], [2.1, { pitch: -14, hp: -18 }], [2.2, { pitch: 8, hp: 6, open: .8, as: -20, y: -.04 }, 'in'], [2.6, { pitch: -12, hp: -16, open: -.9, as: 26, y: .04 }, 'io'], [3.3, { pitch: -14, hp: -18 }], [3.4, { pitch: 10, hp: 8, open: .8, as: -20, y: -.05 }, 'in']),
    // as wide open as it can, its throat full of light; it shuts, swells, and lets go
    gulp: sign({ pitch: 6, hp: -20, open: 1.5, wf: 1.1, as: 60, z: -.16, y: -.05, tail: 34, glow: 1.6 }, [1, { pitch: -4, hp: 8, open: -1.2, wf: 0, as: 10, z: .06, sq: .2, tail: 0, glow: 1 }, 'in'], [1.95, { sq: .28, hp: 12, pitch: -14, as: 40, z: -.14, y: .05 }, 'io'], [2.15, { sq: -.1, hp: -14, pitch: 8, open: 1.4, wf: .8, as: -20, z: .1, y: -.04, glow: 2 }, 'in'], [2.6, { open: .8 }, 'out']),
    // high up out of the water with both fins; it goes under to its eyes and turns the whole lake
    maelstrom: sign({ up: .26, pitch: -36, bend: -20, hp: -16, as: 96, ap: 30, open: 1.1, wf: .8, tail: -30, sq: .1, glow: 2.4 }, [1, { up: 0, y: -.14, pitch: 12, bend: 8, hp: 6, as: -30, ap: 0, yaw: 24, open: -.5, wf: 0, tail: 20, sq: -.1 }, 'in'], [1.7, { yaw: -10, as: 30, y: -.06 }, 'io'], [2.2, { yaw: 26, as: -30, y: -.14 }, 'in'], [2.9, { yaw: -10, as: 30, y: -.06 }, 'io'], [3.4, { yaw: 28, as: -34, y: -.15 }, 'in']),
  },
  holle: {
    // both arms up and crossed over its helmet; every turn of the cross it pulls them apart and crosses them again
    crosses: sign({ sq: .17, up: .06, ap: 168, as: -34, ae: 30, pitch: -24, hp: 18, y: .08, glow: 1.6 }, [1, { ap: 60, as: 96, ae: 4, pitch: 14, hp: -8, y: -.05, sq: -.1, up: 0, glow: 1.2 }, 'in'], [1.5, { ap: 150, as: -28, ae: 30, pitch: -16, hp: 12, y: .05 }, 'io'], [1.95, { ap: 60, as: 96, ae: 4, pitch: 14, hp: -8, y: -.05 }, 'in'], [2.45, { ap: 150, as: -28, ae: 30, pitch: -16, hp: 12, y: .05 }, 'io'], [2.9, { ap: 60, as: 96, ae: 4, pitch: 16, hp: -8, y: -.06 }, 'in']),
    // one hand lifts the moon, the body leans to that side; then the other hand takes it over
    halves: sign({ sq: .1, up: .06, alp: 176, als: 30, ale: 8, arp: -20, ars: 40, are: 10, lean: -24, twist: -30, hp: 20, hr: 14, glow: 1.4 }, [1, { alp: 40, als: 80, ale: 2, arp: 30, ars: 40, lean: 16, twist: 26, hp: -6, hr: 0, up: 0, sq: -.08 }, 'in'], [1.5, { arp: 176, ars: 30, are: 8, alp: -20, als: 40, lean: 24, twist: 30, hp: 18, hr: -14 }, 'io'], [2, { arp: 40, ars: 80, are: 2, lean: -16, twist: -26, hp: -6, hr: 0 }, 'in'], [2.5, { alp: 176, als: 30, ale: 8, arp: -20, ars: 40, are: 10, lean: -24, twist: -30, hp: 18, hr: 14 }, 'io'], [3, { alp: 40, als: 80, ale: 2, lean: 16, twist: 26, hp: -6, hr: 0 }, 'in']),
    // its arms wide open under the moon, its breast an empty hole; it closes over it, opens, and lets the dark go
    eclipse: sign({ up: .24, sq: .17, as: 104, ap: 40, ae: 4, pitch: -34, bend: -18, hp: -30, open: 1.6, wf: 1.2, tail: -24, glow: 2.6 }, [1, { up: 0, as: 14, ap: 96, ae: 110, pitch: 24, bend: 16, hp: 22, y: -.12, sq: -.14, open: 0, wf: 0, tail: 18, glow: 1 }, 'in'], [2.3, { as: 10, ap: 92, ae: 118, pitch: 28, y: -.14 }], [2.5, { as: 100, ap: 20, ae: 4, pitch: -18, bend: -10, hp: -20, y: .06, sq: .12, open: 1.4, glow: 2.4 }, 'in'], [3.6, { ap: 172, as: 20, ae: 6, pitch: -34, hp: 20, y: .1 }, 'io'], [4, { ap: 34, as: 24, ae: 4, pitch: 36, hp: 10, y: -.12, sq: -.12 }, 'in']),
  },
};
const OURS = { rows: 1, reel: 1, cavein: 1, lamp: 1, gulp: 1, maelstrom: 1, crosses: 1, halves: 1, eclipse: 1 };
export const ours = id => !!OURS[id];

// ---- roof tiles. One of them: a bent plate with a light rim, turned as it falls
function tile(K, x, y, z, size, turn, tip, a = 1) {
  const { ink, p, q, r, u } = K; p.set(x, y, z); const near = p.distanceTo(K.eye); if (near < 4.5) return; a *= min(1, (near - 4.5) / 1.5);
  const s = sin(turn), c = cos(turn), w = size * .46, l = size * .62, up = sin(tip) * l, out = cos(tip) * l, h = size * .24 * cos(tip); // bent: its back is higher than its sides
  p.set(x - s * out, y - up + h, z - c * out); q.set(x + s * out, y + up + h, z + c * out);
  for (const o of [-1, 1]) { r.set(x + o * c * w - s * out, y - up, z - o * s * w - c * out); u.set(x + o * c * w + s * out, y + up, z - o * s * w + c * out); ink.quad(p, q, u, r, o < 0 ? SLATE : DEEP, a, a); ink.stroke(q, u, size * .1, RIM, a, 1);}
}
const shards = (K, x, y, z, R, n, seed, a) => { for (let i = 0; i < n; i++) { const w = i * 2.4 + seed, d = R * .82 * Math.sqrt((i + .5) / n); tile(K, x + sin(w) * d, y + .22, z + cos(w) * d, .62 + .3 * ((i * .37) % 1), w * 1.7, .55 + .5 * sin(i * 3.1 + seed), a); } };
// What falls in its last half second. left: seconds
const HIGH = 9, FALL = .5, high = left => HIGH * left / FALL * (.35 + .65 * left / FALL);

// ---- while the blow comes
export function see(K, B, e, s, dt, wind) {
  const c = e.cue; if (!c || !ours(c.id) || !c.marks) return; const { p, q, r, ink } = K, id = c.id; if (id === 'lamp' || id === 'gulp' || id === 'maelstrom') return deep(K, B, e, s, dt, wind); if (id === 'crosses' || id === 'halves' || id === 'eclipse') return moon(K, e, s, dt, wind);
  if (id === 'rows') { for (const m0 of c.marks) { const m = m0.full || m0, left = m0.at - c.t; if (left < 0 || left > FALL || !m.width) continue; const n = K.low ? 5 : 8, y = high(left); for (let i = 0; i < n; i++) { const l = 1.4 + (m.range - 1.8) * i / (n - 1), x = m.x + sin(m.yaw) * l, z = m.z + cos(m.yaw) * l; tile(K, x, K.ground(x, z, e.y) + .3 + y * (1 + .16 * sin(i * 2.6)), z, 1.15, m.yaw + i, K.age * 4 + i); } }
    if (wind < 1 && (s.rattle = (s.rattle || 0) - dt) < 0) { s.rattle = .32; K.sound.play('clank', .3, 0, 1.5); } }
  if (id === 'reel') { const n = c.marks.length; for (let i = 0; i < n; i++) { const m = c.marks[i], f = m.full || m, t = c.t - m.at; if (t > 0 || t < -SHOWN) continue; const y = K.ground(e.x, e.z, e.y) + .13, a = 1 + t / SHOWN; for (const w of [-.24, .1, .44]) { const g = f.yaw + turnOf(c) * w, R = 4 + 2.4 * ((K.age * 1.4 + w) % 1); chevron(K, e.x + sin(g) * R, y, e.z + cos(g) * R, g + turnOf(c) * PI / 2, .7, a); } } }
  if (id === 'cavein') { // the beams that hold, over the three free ways; what comes down everywhere else; and then the beams themselves
    const g = c.gap || c.marks[0]?.gap, first = c.marks[0]?.at ?? c.duration, last = c.marks.at(-1)?.at ?? first; if (!g) return; const y = K.ground(e.x, e.z, e.y), k = K.smooth(wind * 3), left = last - c.t;
    if (left > 0) for (let i = 0; i < g.n; i++) { const a = g.yaw + i * TAU / g.n, shake = c.t > first ? .1 * sin(K.age * 47 + i) : 0, h = left < FALL ? .3 + 4.6 * high(left) / HIGH : 4.9 + shake, sx = sin(a), cz = cos(a); for (const o of [-.7, .7]) { p.set(e.x + sx * 3 + cz * o, y + h, e.z + cz * 3 - sx * o); q.set(e.x + sx * 12.4 + cz * o * 2.6, y + h, e.z + cz * 12.4 - sx * o * 2.6); if (p.distanceTo(K.eye) < 2) continue; ink.stroke(p, q, .5, WOOD, .96 * k, 1); p.y += .16; q.y += .16; ink.stroke(p, q, .14, WARM, .9 * k, 1); } for (const l of [4.5, 7.5, 10.5]) { const w = .8 + l * .12; p.set(e.x + sx * l + cz * w, y + h + .1, e.z + cz * l - sx * w); q.set(e.x + sx * l - cz * w, y + h + .1, e.z + cz * l + sx * w); ink.stroke(p, q, .3, WOOD, .9 * k, 1); } }
    const f = first - c.t; if (f > 0 && f < FALL) { const n = K.low ? 16 : 30; for (let i = 0; i < n; i++) { const a = i * 2.4, R = 2.4 + 9.5 * ((i * .618) % 1), o = turn(a - g.yaw), k3 = TAU / g.n; if (abs(o - k3 * Math.round(o / k3)) < g.angle / 2 + .12) continue; const x = e.x + sin(a) * R, z = e.z + cos(a) * R; tile(K, x, y + .3 + high(f) * (1 + .2 * sin(i)), z, 1.2, a, K.age * 4 + i); } }
    if (wind < 1 && (s.rattle = (s.rattle || 0) - dt) < 0) { s.rattle = .45; r.set(e.x + (Math.random() - .5) * 12, y + 5, e.z + (Math.random() - .5) * 12); K.dust(r, 2, .5, .6, 0xb7c4bd, -1.4); K.sound.play('crack', .25, 0, .7); }
  }
}
// ---- DIEPBEK
const SEA = 0x2f9fe0, FOAM = 0xe2fbff, ABYSS = 0x0d3d63, LIT = 0xffd9a0, EYE = 0xfff3cf;
function deep(K, B, e, s, dt, wind) {
  const c = e.cue; if (!c?.marks) return; const { p, q, r, u, ink } = K, id = c.id, t = K.age;
  if (id === 'lamp') { // the light that falls from its lamp, where it goes next, and what looks at you out of the dark
    const all = c.marks.map(m => m.full || m), i = c.marks.findIndex(m => m.at > c.t); if (i < 0) return; const m = all[i], to = all[i + 1], left = c.marks[i].at - c.t, y = K.ground(m.x, m.z, m.y) + .1, a = min(1, i ? 1 : wind * 4), was = i && all[i - 1], go = was ? K.smooth(1 - (left - .75) / .45) : 1, X = was ? was.x + (m.x - was.x) * go : m.x, Z = was ? was.z + (m.z - was.z) * go : m.z;
    K.bone(u, B, 'x_lamp', 0, -.6, 0); q.set(X, y, Z); K.orb(u, .9 + .1 * sin(t * 9), LIT, .7 * a, 0, 12); for (const w of [1, 2.4, 4]) ink.stroke(u, q, .3, LIT, .1 * a, w * 1.8 + 1); ink.loop(q, .02, m.inner, .2, LIT, .95 * a); ink.loop(q, .02, m.inner * .5, m.inner * .95, LIT, .3 * a);
    if (to) { const d = Math.hypot(to.x - m.x, to.z - m.z), g = Math.atan2(to.x - m.x, to.z - m.z); for (let k = 0; k < 2; k++) { const l = m.inner * .5 + (d - m.inner * .6) * ((t * .9 + k / 2) % 1); chevron(K, m.x + sin(g) * l, y, m.z + cos(g) * l, g, .5, .8 * a); } r.set(to.x, y, to.z); ink.loop(r, 0, m.inner, .1, LIT, .55 * a); }
    const n = K.low ? 7 : 12; for (let k = 0; k < n; k++) { const g = k * 2.4 + 1, R = 4 + 6 * ((k * .618) % 1), x = m.x + sin(g) * R, z = m.z + cos(g) * R, up = .35 + .25 * sin(k * 3), open = sin(t * 1.3 + k * 2) > -.8 ? 1 : 0; if (!open) continue; for (const o of [-.16, .16]) { p.set(x, y + up, z); if (p.distanceTo(K.eye) < 4) break; p.addScaledVector(K.view[0], o); K.orb(p, .075, EYE, .9 * a, .2, 6); } }
  }
  if (id === 'gulp') { const t1 = c.marks[1]?.at ?? c.duration, y = K.ground(e.x, e.z, e.y) + .12; K.bone(u, B, 'head', 0, -.6, .8);
    if (wind < 1) { const n = K.low ? 12 : 22, k = min(1, wind * 4); for (let i = 0; i < n; i++) { const f = (t * 1.3 + i * .618) % 1, g = i * 2.4 + f * .9, R = 7.6 * (1 - f) + .6, R2 = R + 1.5 * (1 - f) + .3, h = f > .72 ? (f - .72) / .28 : 0; p.set(e.x + sin(g) * R, y + (u.y - y) * h, e.z + cos(g) * R); q.set(e.x + sin(g - .16) * R2, y + (u.y - y) * max(0, h - .3), e.z + cos(g - .16) * R2); if (p.distanceTo(K.eye) > 2.6) ink.stroke(p, q, .3, i % 3 ? SEA : FOAM, .85 * k * min(1, f * 5), .15); }
      if ((s.suck = (s.suck || 0) - dt) < 0) { s.suck = .5; K.sound.play('gulp', .45, 0, .6); } }
    else if (c.t < t1) { const f = 1 - (t1 - c.t) / (t1 - c.duration); K.orb(u, .8 + 1.1 * f, SEA, .7 * f, .1, 12); K.orb(u, .4 + .6 * f, FOAM, .8 * f, 0, 10); }
  }
  if (id === 'maelstrom') { const y = K.ground(e.x, e.z, e.y) + .12, n = K.low ? 14 : 26, w = c.side < 0 ? -1 : 1, k = min(1, wind * 2) * (c.t > (c.marks.at(-1)?.at ?? 9) ? 0 : 1); for (let i = 0; i < n; i++) { const R = 3 + 8.5 * ((i * .618) % 1), g = i * 2.4 + w * t * (.8 + 3.4 / R), d = w * 1.3 / R; p.set(e.x + sin(g) * R, y, e.z + cos(g) * R); q.set(e.x + sin(g - d) * R, y, e.z + cos(g - d) * R); if (p.distanceTo(K.eye) > 2.6) ink.stroke(p, q, .2, i % 3 ? SEA : FOAM, .7 * k, .1); } }
}
function water(K, k, u) {
  const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y) + .06;
  if (k.ours === 'lamp') { const n = K.low ? 18 : 34, h = min(1, u * 7) * min(1, a * 1.8); for (let i = 0; i < n; i++) { const g = i * 2.4, R = m.inner + .5 + 8.5 * ((i * .618) % 1), l = (1 + .8 * ((i * .37) % 1)) * h, x = m.x + sin(g) * R, z = m.z + cos(g) * R; p.set(x, y, z); if (p.distanceTo(K.eye) < 3.4) continue; q.set(x - sin(g) * .5 * h, y + l, z - cos(g) * .5 * h); ink.stroke(p, q, .34, FOAM, a, .05); ink.stroke(p, q, .16, SEA, .7 * a, .05); } return; }
  if (k.ours === 'gulp') { if (m.kind !== 'cone') { for (const f of [1, .7, .4]) ink.loop(p.set(m.x, y, m.z), .1 + (1 - f) * 1.4, m.range * f * a + .3, .5 * a, f < .8 ? FOAM : SEA, .8 * a); return; }
    const n = K.low ? 16 : 30, f = min(1, .2 + u * 2); for (let i = 0; i < n; i++) { const g = m.yaw + m.angle * (((i * .618) % 1) - .5) * .95, l = m.range * f * (.35 + .65 * ((i * .37) % 1)), h = .3 + 1.2 * ((i * .73) % 1) * a; p.set(m.x + sin(g) * 1.6, y + 2.4 * (1 - f) + .4, m.z + cos(g) * 1.6); r.set(m.x + sin(g) * l, y + h, m.z + cos(g) * l); q.lerpVectors(p, r, .5); if (r.distanceTo(K.eye) < 2.8) continue; ink.stroke(q, r, .75 * a, i % 3 ? SEA : FOAM, .7 * a, .4); K.orb(r, .34 * a, FOAM, .7 * a, 0, 7); } return; }
  const g0 = m.gap, step = TAU / (g0?.n || 1), n = K.low ? 40 : 66, R = 1.8 + 11.5 * (1 - a * a); // a wall of water that runs out and leans the way the lake turns
  for (const [d, h, col] of [[0, 1.7, SEA], [1.5, 1.1, ABYSS], [2.8, .7, SEA]]) { const l = R - d; if (l < 1.4) continue; for (let i = 0; i < n; i++) { const b = i * TAU / n, o = g0 ? turn(b - g0.yaw) : 9; if (g0 && abs(o - step * Math.round(o / step)) < g0.angle / 2 + .03) continue; const b2 = b + TAU / n, hh = h * a * (1 + .25 * sin(i * 2.3 + K.age * 9)); p.set(m.x + sin(b) * l, y + hh * .5, m.z + cos(b) * l); if (p.distanceTo(K.eye) < 3) continue; q.set(m.x + sin(b2) * l, y + hh * .5, m.z + cos(b2) * l); ink.stroke(p, q, hh, col, .55 * a, 1); p.y = q.y = y + hh; ink.stroke(p, q, .17, FOAM, a, 1); } }
}
// The lake over the edge of its island, and the cold stream it leaves behind where it shot past
function lake(K, s) {
  const { ink, p, q } = K, y = K.ground(s.x, s.z, s.y), t = K.age, end = s.at + s.life - s.t, on = s.started ? min(1, end * 1.6) : 0;
  if (s.kind === 'ring') { const back = s.started ? 1 - on : 1 - K.smooth(s.t / s.at), I = s.inner + back * 2.6 + .12 * sin(t * 2.2), a = s.started ? .3 + .7 * on : .75 * (s.t / s.at); p.set(s.x, y, s.z); ink.loop(p, .12, I + 2.2, 4.4, SEA, .34 * a); ink.loop(p, .14, I, .3, FOAM, .95 * a); ink.loop(p, .13, I + 1 + .3 * sin(t * 1.7), .22, FOAM, .55 * a); ink.loop(p, .13, I + 2.4 + .4 * sin(t * 1.3 + 1), .2, FOAM, .4 * a);
    if (s.started && !s.down) { s.down = true; if (K.fight) K.sound.play('surf', .45, 0, 1.2); } return; }
  if (!s.started) return; const x = sin(s.yaw || 0), z = cos(s.yaw || 0), n = K.low ? 7 : 12; for (let i = 0; i < n; i++) { const l = ((i + .5) / n + t * .06) % 1 * s.range, w = s.width * .36 * sin(i * 2.7 + t * .8), L = .5; p.set(s.x + x * l + z * w - x * L, y + .12, s.z + z * l - x * w - z * L); q.set(s.x + x * l + z * w + x * L, y + .12, s.z + z * l - x * w + z * L); ink.stroke(p, q, .2, i % 2 ? FOAM : SEA, .85 * on, .2); }
}
// ---- HOLLE
const MOON = 0xe6efff, VEIL = 0x8f7bff, INK = 0x0b0a1c;
// A curtain of light on the floor from p to q, so high. It fades upwards.
function curtain(K, ax, az, bx, bz, y, h, a, n = 6) {
  const { ink, p, q } = K; for (let i = 0; i < n; i++) { const f = i / n, g = (i + 1) / n; for (const [lo, w, col, b] of [[.12, .24, MOON, 1], [h * .5, h, VEIL, .3], [h * .28, h * .56, MOON, .34]]) { p.set(ax + (bx - ax) * f, y + lo, az + (bz - az) * f); q.set(ax + (bx - ax) * g, y + lo, az + (bz - az) * g); if (p.distanceTo(K.eye) < 3.2 || q.distanceTo(K.eye) < 3.2) continue; ink.stroke(p, q, w, col, a * b, 1); } }
}
// Its moon: a pale ball; shut: how far it is covered
function ball(K, x, y, z, R, a, shut) {
  const { p, q, view } = K; p.set(x, y, z); if (p.distanceTo(K.eye) < 5) return; K.orb(p, R * 1.9, VEIL, .28 * a, 0, 14); K.orb(p, R, MOON, a, 0, 18);
  if (shut > 0) { q.copy(p).addScaledVector(view[0], R * 2.1 * (1 - shut)); q.addScaledVector(view[2] || q.clone().sub(K.eye).normalize().negate(), .3); K.orb(q, R * 1.06, INK, a, 0, 18); K.orb(q, R * .8, INK, a, 0, 18); }
}
function moon(K, e, s, dt, wind) {
  const c = e.cue; if (!c?.marks) return; const { p, q, ink } = K, id = c.id, t = K.age, i = c.marks.findIndex(m => m.at > c.t), y = K.ground(e.x, e.z, e.y); if (i < 0) return; const m0 = c.marks[i], m = m0.full || m0, left = m0.at - c.t, k = min(1, wind * 4);
  if (wind < 1 && (s.hum = (s.hum || 0) - dt) < 0) { s.hum = .55; K.sound.play('toll', .3, 0, id === 'eclipse' ? .5 : .8); }
  if (id === 'crosses') for (const o of c.marks) { const f = o.full || o, l = o.at - c.t; if (l < 0 || l > 1 || f.kind !== 'lane') continue; const n = K.low ? 7 : 12, d = 1 - l, x = sin(f.yaw), z = cos(f.yaw); for (let j = 0; j < n; j++) { const at = (j + .5) / n * f.range, h = 7 * (1 - d * d), X = f.x + x * at, Z = f.z + z * at; p.set(X, y + h + .1, Z); if (p.distanceTo(K.eye) < 3) continue; q.set(X, y + h + 1.1 + d, Z); ink.stroke(p, q, .1 + .08 * d, MOON, .8 * d, .3); } } // blades of light that come down on it
  if (id === 'halves') { const was = i ? -1 : 1, go = i ? K.smooth((1 - left) / .45) : 1, w = was + (1 - was) * go, x = e.x + sin(m.yaw) * 4.6 * w, z = e.z + cos(m.yaw) * 4.6 * w, h = 5.6 + 1.6 * (1 - w * w); // the moon hangs over the half that it will light, and goes over to the other one
    ball(K, x, y + h, z, .95, k, 0); for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + t * .3; p.set(x, y + h - .6, z); q.set(x + sin(a) * 2.6, y + .1, z + cos(a) * 2.6); if (q.distanceTo(K.eye) > 3.4) ink.stroke(p, q, .12, MOON, .4 * k * abs(w), .15); }
    for (const o of [-1, 1]) for (let j = 0; j < 3; j++) { const l = 5 + j * 2.2, g = (t * 1.2 + j * .33) % 1, u = m.yaw + PI; chevron(K, e.x + sin(c.yaw) * o * l + sin(u) * (g * 1.6 - 1.4), y + .14, e.z + cos(c.yaw) * o * l + cos(u) * (g * 1.6 - 1.4), u, .5, .8 * k * (1 - g)); } }
  if (id === 'eclipse') { ball(K, e.x, y + 9.4, e.z, 1.5, k, i ? 1 - .5 * K.smooth((c.t - c.marks[0].at) / 3) : .02 + .98 * K.smooth(wind));
    if (i === 1) for (let j = 0; j < 8; j++) { const a = j * TAU / 8, r = m.inner + 2.4 - 2 * ((t * .8 + (j % 2) / 2) % 1); chevron(K, e.x + sin(a) * r, y + .14, e.z + cos(a) * r, a + PI, .6, .85); } // come close
    if (i === 2) for (let j = 0; j < 8; j++) { const a = j * TAU / 8, r = m.range - 2 + 2 * ((t * .8 + (j % 2) / 2) % 1); chevron(K, e.x + sin(a) * r, y + .14, e.z + cos(a) * r, a, .6, .85); } } // and away
}
function light(K, k, u) {
  const { ink, p, q } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y) + .04, h = 2.6 * min(1, u * 9) * (.35 + .65 * a);
  if (k.ours === 'crosses') { curtain(K, m.x, m.z, m.x + sin(m.yaw) * m.range, m.z + cos(m.yaw) * m.range, y, h, a, K.low ? 6 : 9); return; }
  if (k.ours === 'halves') { const n = K.low ? 20 : 36; for (let i = 0; i < n; i++) { const g = m.yaw + m.angle * (((i * .618) % 1) - .5) * .97, R = 1.6 + 9.5 * Math.sqrt((i + .5) / n), x = m.x + sin(g) * R, z = m.z + cos(g) * R; p.set(x, y, z); if (p.distanceTo(K.eye) < 3.4) continue; q.set(x, y + h * (.6 + .6 * ((i * .37) % 1)), z); ink.stroke(p, q, .3, VEIL, .7 * a, .05); ink.stroke(p, q, .14, MOON, a, .05); }
    curtain(K, m.x + sin(m.yaw - PI / 2) * 11, m.z + cos(m.yaw - PI / 2) * 11, m.x + sin(m.yaw + PI / 2) * 11, m.z + cos(m.yaw + PI / 2) * 11, y, .7 * h, .7 * a, K.low ? 6 : 10); return; }
  const n = K.low ? 40 : 64, g0 = m.gap, step = TAU / (g0?.n || 1), out = min(1, u * 1.6), rings = m.kind === 'ring' ? [m.inner + .2 + 7 * out, m.inner + .1 + 3 * out, m.inner + .1] : g0 ? [2 + 11 * out, 1.6 + 8 * out] : [m.range * out, m.range * .66 * out];
  for (const R of rings) for (let i = 0; i < n; i++) { const b = i * TAU / n, o = g0 ? turn(b - g0.yaw) : 9; if (g0 && abs(o - step * Math.round(o / step)) < g0.angle / 2 + .03) continue; curtain(K, m.x + sin(b) * R, m.z + cos(b) * R, m.x + sin(b + TAU / n) * R, m.z + cos(b + TAU / n) * R, y, h * .7, a, 1); }
}
// The line of light across its hall
function seam(K, s) {
  const { ink, p, q } = K, y = K.ground(s.x, s.z, s.y), n = K.low ? 8 : 14, x = sin(s.yaw || 0), z = cos(s.yaw || 0), end = s.started ? min(1, (s.at + s.life - s.t) * 2) : .25 + .5 * (s.t / s.at);
  if (s.id === 'floor') { if (!s.started) return; for (let i = 0; i < 6; i++) { const g = i * TAU / 6 + K.age * .5, r = s.range * .7; p.set(s.x + sin(g) * r, y + .1, s.z + cos(g) * r); q.copy(p); q.y += .9 + .3 * sin(K.age * 3 + i * 2); ink.stroke(p, q, .16, MOON, .85 * end, .1); } return; }
  if (s.started) curtain(K, s.x + x * 1.5, s.z + z * 1.5, s.x + x * (s.range - 1.5), s.z + z * (s.range - 1.5), y, .95 + .12 * sin(K.age * 3), .85 * end, n);
  else for (let i = 0; i < n; i++) { const l = ((i / n + K.age * .05) % 1) * s.range; p.set(s.x + x * l, y + .12, s.z + z * l); q.set(p.x + x * .9, p.y, p.z + z * .9); if (p.distanceTo(K.eye) > 2.6) ink.stroke(p, q, .16, MOON, end, .2); }
  if (s.started && !s.down) { s.down = true; if (K.fight) K.sound.play('toll', .5, 0, .6); }
}
const SHOWN = 1, turn = a => Math.atan2(sin(a), cos(a)), turnOf = c => { const a = c.marks[0].full || c.marks[0], b = c.marks[1]?.full || c.marks[1]; return b && turn(b.yaw - a.yaw) < 0 ? -1 : 1; };
function chevron(K, x, y, z, yaw, s, a) { const { ink, p, q } = K, u = sin(yaw), w = cos(yaw); for (const o of [-1, 1]) { p.set(x - u * s * .6 + w * s * o, y, z - w * s * .6 - u * s * o); q.set(x + u * s * .5, y, z + w * s * .5); ink.stroke(p, q, .22, PALE, .9 * a, 1); } }

// ---- the moment it lands. -> true: drawn here
export function lands(K, B, e, s, k) {
  const id = e.cue?.id, m = k.shape; if (!ours(id)) return false; k.ours = id; k.lite = false;
  if (id === 'rows') { k.life = .9; K.quake(.35); if (s.beat3 !== m.at) { s.beat3 = m.at; K.sound.play('land', .85, 0, 1.15); K.sound.play('clank', .7, .03, .8); } for (let i = 0; i < 3; i++) { const l = m.range * (i + .7) / 3.4; K.dust(K.q.set(m.x + sin(m.yaw) * l, m.y, m.z + cos(m.yaw) * l), 2, .8, 2, 0xa9b8b0, .8); } }
  if (id === 'reel') { k.life = .6; K.quake(.45); K.sound.play('swish', .9, 0, .8); K.sound.play('land', .7, .04, 1.1); for (let i = 0; i < 3; i++) { const a = m.yaw + (i - 1) * .5; K.dust(K.q.set(m.x + sin(a) * 6, m.y, m.z + cos(a) * 6), 2, .9, 3, 0xa9b8b0, .8); } }
  if (id === 'cavein') { k.life = 1.3; K.quake(1); if (m.kind === 'cone') { if (s.beat3 !== m.at) { s.beat3 = m.at; K.sound.play('crack', 1, 0, .55); K.sound.play('land', 1, .03, .75); } } else { K.sound.play('clank', .9, .05, .6); K.sound.play('crack', .9, .1, .7); } }
  if (id === 'lamp') { k.life = .55; K.quake(.4); K.sound.play('jaw', .9, 0, .75); K.sound.play('splash', .4, .05, 1.2); }
  if (id === 'gulp') { const out = m.kind === 'cone'; k.life = out ? .8 : .5; K.quake(out ? .7 : .5); K.sound.play(out ? 'splash' : 'jaw', 1, 0, .7); if (out) K.sound.play('surf', .6, 0, 1.4); }
  if (id === 'maelstrom') { k.life = .85; K.quake(.8); K.sound.play('splash', 1, 0, .6); K.sound.play('surf', .7, 0, 1.3); }
  if (id === 'crosses' || id === 'halves' || id === 'eclipse') { k.life = id === 'eclipse' ? .85 : .6; K.quake(id === 'eclipse' ? .9 : .45); if (s.beat3 !== m.at) { s.beat3 = m.at; K.sound.play('toll', 1, 0, id === 'eclipse' ? .5 : 1); K.sound.play(id === 'eclipse' ? 'thunder' : 'swish', .7, .02, id === 'eclipse' ? .7 : .7); } }
  return true;
}
export function strike(K, k, u) {
  if (!k.ours) return false; if (k.ours === 'lamp' || k.ours === 'gulp' || k.ours === 'maelstrom') { water(K, k, u); return true; } if (k.ours === 'crosses' || k.ours === 'halves' || k.ours === 'eclipse') { light(K, k, u); return true; }
  const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y), b = min(1, a * 2.2);
  if (k.ours === 'rows') { const n = K.low ? 5 : 8; for (let i = 0; i < n; i++) { const l = 1.4 + (m.range - 1.8) * i / (n - 1), w = .55 * sin(i * 2.3 + k.seed), h = 1.3 * sin(PI * min(1, u * 2.4)) * (.5 + (i * .37) % .5), x = m.x + sin(m.yaw) * l + cos(m.yaw) * w, z = m.z + cos(m.yaw) * l - sin(m.yaw) * w; tile(K, x, y + .16 + max(0, h), z, .95 * (.5 + .5 * b), m.yaw + i * 2 + u * 3, u < .4 ? u * 12 + i : .25, b); }
    q.set(m.x + sin(m.yaw) * 1.2, y + .1, m.z + cos(m.yaw) * 1.2); r.set(m.x + sin(m.yaw) * m.range, y + .1, m.z + cos(m.yaw) * m.range); ink.stroke(q, r, m.width * .9 * a, PALE, .4 * a * a, 1); return true; }
  if (k.ours === 'reel') { const n = K.low ? 9 : 14, f = min(1, u * 2.6); for (const [R, w, col] of [[8.2, 1.1, JADE], [6, .8, PALE], [3.9, .6, JADE]]) for (let i = 0; i < n * f; i++) { const g = m.yaw + m.angle * (i / n - .5), g2 = g + m.angle / n; p.set(m.x + sin(g) * R, y + .5 + .5 * a, m.z + cos(g) * R); q.set(m.x + sin(g2) * R, y + .5 + .5 * a, m.z + cos(g2) * R); if (p.distanceTo(K.eye) > 2.6) ink.stroke(p, q, w * a, col, .8 * a, 1); } return true; }
  if (m.kind === 'cone') { const x = sin(m.yaw), z = cos(m.yaw), n = K.low ? 4 : 7; for (let i = 0; i < n; i++) { const l = 3 + 8.6 * i / (n - 1), w = .8 * sin(i * 2.7 + k.seed), g = m.yaw + i * 1.9, L = 1.1; p.set(m.x + x * l + z * w - sin(g) * L, y + .2, m.z + z * l - x * w - cos(g) * L); q.set(m.x + x * l + z * w + sin(g) * L, y + .35 + .8 * max(0, sin(PI * min(1, u * 2.2))), m.z + z * l - x * w + cos(g) * L); ink.stroke(p, q, .46, WOOD, b, .8); ink.stroke(p, q, .13, WARM, .8 * b, .8); } return true; }
  const n = K.low ? 14 : 26, g0 = m.gap; for (let i = 0; i < n; i++) { const g = i * 2.4, R = 2.4 + 9.5 * ((i * .618) % 1), o = g0 ? turn(g - g0.yaw) : 0, k3 = TAU / (g0?.n || 1); if (g0 && abs(o - k3 * Math.round(o / k3)) < g0.angle / 2 + .12) continue; tile(K, m.x + sin(g) * R, y + .2 + 1.2 * max(0, sin(PI * min(1, u * 2.4))), m.z + cos(g) * R, 1.1 * (.5 + .5 * b), g + u * 3, u < .4 ? u * 12 + i : .3, b); }
  return true;
}

// ---- for view_peril.js: the floor that stays, by whose it is. -> true: drawn here
const whose = s => s.source?.boss || s.who;
export function floors(K, s) {
  const id = whose(s); if (id === 'diepbek') { lake(K, s); return true; } if (id === 'holle') { seam(K, s); return true; } if (id !== 'krakel') return false; const y = K.ground(s.x, s.z, s.y);
  if (!s.started) { const left = s.at - s.t; if (s.id !== 'floor' && left < FALL) { tile(K, s.x, y + .4 + high(left), s.z, 1.9, K.age * 2, K.age * 5); tile(K, s.x + .5, y + 1.3 + high(left), s.z - .4, 1.3, K.age * 3 + 1, K.age * 4 + 2); } return true; }
  if (!s.down) { s.down = true; if (K.fight) { K.sound.play('land', .45, 0, 1.3); K.sound.play('clank', .35, 0, 1.2); } K.dust(K.r.set(s.x, y, s.z), 4, s.range * .6, 2, 0xa9b8b0, .7); }
  shards(K, s.x, y, s.z, s.range, K.low ? 5 : 8, s.x * 3.7 + s.z, min(1, (s.at + s.life - s.t) * 2)); return true;
}
