// The three acts of the giants of the dark mountain, as you see them: the clips of the blows they only have since then, on the clock of the rules (0..1 the sign,
// 1 the blow, then seconds), and what comes down, holds and breaks round them. Rules: rt_mountain.js and rt_peril.js; only read.
// view_giant_four.js asks for the clips, see, lands and strike; view_peril.js for the floor (floors) and the great blow. All of it is ink of the fight: no object, no program.
const { sin, cos, min, max, PI, floor, abs } = Math, TAU = PI * 2;
const clip = (dur, keys, blend = .18) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
// A sign: large at once, whole by half of it, then dead still until it lets go; then what follows
const sign = (load, ...after) => { const k = n => Object.fromEntries(Object.entries(load).map(([c, v]) => [c, v * n])); return clip(after.at(-1)[0] + .6, [[.12, k(.5), 'out'], [.5, { ...load }, 'out'], [.88, { ...load }], ...after]); };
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
};
const OURS = { rows: 1, reel: 1, cavein: 1 };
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
  const c = e.cue; if (!c || !ours(c.id) || !c.marks) return; const { p, q, r, ink } = K, id = c.id;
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
const SHOWN = 1, turn = a => Math.atan2(sin(a), cos(a)), turnOf = c => { const a = c.marks[0].full || c.marks[0], b = c.marks[1]?.full || c.marks[1]; return b && turn(b.yaw - a.yaw) < 0 ? -1 : 1; };
function chevron(K, x, y, z, yaw, s, a) { const { ink, p, q } = K, u = sin(yaw), w = cos(yaw); for (const o of [-1, 1]) { p.set(x - u * s * .6 + w * s * o, y, z - w * s * .6 - u * s * o); q.set(x + u * s * .5, y, z + w * s * .5); ink.stroke(p, q, .22, PALE, .9 * a, 1); } }

// ---- the moment it lands. -> true: drawn here
export function lands(K, B, e, s, k) {
  const id = e.cue?.id, m = k.shape; if (!ours(id)) return false; k.ours = id; k.lite = false;
  if (id === 'rows') { k.life = .9; K.quake(.35); if (s.beat3 !== m.at) { s.beat3 = m.at; K.sound.play('land', .85, 0, 1.15); K.sound.play('clank', .7, .03, .8); } for (let i = 0; i < 3; i++) { const l = m.range * (i + .7) / 3.4; K.dust(K.q.set(m.x + sin(m.yaw) * l, m.y, m.z + cos(m.yaw) * l), 2, .8, 2, 0xa9b8b0, .8); } }
  if (id === 'reel') { k.life = .6; K.quake(.45); K.sound.play('swish', .9, 0, .8); K.sound.play('land', .7, .04, 1.1); for (let i = 0; i < 3; i++) { const a = m.yaw + (i - 1) * .5; K.dust(K.q.set(m.x + sin(a) * 6, m.y, m.z + cos(a) * 6), 2, .9, 3, 0xa9b8b0, .8); } }
  if (id === 'cavein') { k.life = 1.3; K.quake(1); if (m.kind === 'cone') { if (s.beat3 !== m.at) { s.beat3 = m.at; K.sound.play('crack', 1, 0, .55); K.sound.play('land', 1, .03, .75); } } else { K.sound.play('clank', .9, .05, .6); K.sound.play('crack', .9, .1, .7); } }
  return true;
}
export function strike(K, k, u) {
  if (!k.ours) return false; const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y), b = min(1, a * 2.2);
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
  const id = whose(s); if (id !== 'krakel') return false; const y = K.ground(s.x, s.z, s.y);
  if (!s.started) { const left = s.at - s.t; if (s.id !== 'floor' && left < FALL) { tile(K, s.x, y + .4 + high(left), s.z, 1.9, K.age * 2, K.age * 5); tile(K, s.x + .5, y + 1.3 + high(left), s.z - .4, 1.3, K.age * 3 + 1, K.age * 4 + 2); } return true; }
  if (!s.down) { s.down = true; if (K.fight) { K.sound.play('land', .45, 0, 1.3); K.sound.play('clank', .35, 0, 1.2); } K.dust(K.r.set(s.x, y, s.z), 4, s.range * .6, 2, 0xa9b8b0, .7); }
  shards(K, s.x, y, s.z, s.range, K.low ? 5 : 8, s.x * 3.7 + s.z, min(1, (s.at + s.life - s.t) * 2)); return true;
}
