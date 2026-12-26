// The three acts of Bellhart and Maple Plough, as you see them: the clips of their new blows on the clock of the rules (0..1 the sign, 1 the blow, then seconds),
// the bands of sound, the three furrows, the roots that come up, and the great bell that swings over the shelf. Rules: rt_autumn.js and rt_peril.js; only read.
// view_giant_hart.js and view_giant_boar.js ask for the first part, view_peril.js for the second. Everything is drawn with the ink of the fight: no object, no program.
const { sin, cos, min, max, PI, floor, abs } = Math, TAU = PI * 2, GOLD = 0xffc24a, PALE = 0xfff1c0, BLUE = 0x8fdcff, BRONZE = 0xb9822f, DARK = 0x6e4419, EARTH = 0x7a4a2c, WOOD = 0x6b3f24, BARK = 0xa86a3a, TIP = 0xf3cf8e;
const clip = (dur, keys, blend = .18) => { const o = {}; for (const [, p] of keys) for (const k in p) o[k] = 0; return { dur, at: 1, blend, mood: 'keen', keys: [...keys, [dur, o, 'io']] }; };
export const HART = {
  // its head goes up and to one side, and every time it swings back a band of sound goes over the floor
  peal: clip(3.5, [[.34, { np: -20, hp: -8, y: .03, ear: 16 }, 'io'], [.84, { np: -27, hr: 24, nr: 9, glow: .6 }, 'io'], [1, { np: -14, hr: -26, nr: -9, y: -.02 }, 'in'], [1.8, { np: -24, hr: -30, y: .02 }, 'io'], [1.95, { np: -14, hr: 26, nr: 9, y: -.02 }, 'in'], [2.75, { np: -24, hr: 30, y: .02 }, 'io'], [2.9, { np: -12, hr: -24, nr: -9, y: -.02 }, 'in']]),
  // low first, then the whole animal stands up under its crown; both hoofs come down and it rings, and once more from the neck alone
  knell: clip(3.9, [[.24, { np: 24, hp: 16, y: -.07, pitch: 6 }, 'io'], [.66, { pitch: -20, fry: .4, frz: .12, frp: 54, np: -24, hp: -6, y: .05, glow: 1, tail: 20 }, 'io'], [.93, { pitch: -25, np: -30, hr: 16, glow: 2, y: .07 }, 'out'], [1, { pitch: 8, fry: 0, frz: .05, frp: 0, np: 6, hr: -20, y: -.09, glow: 1.2 }, 'in'], [1.7, { pitch: -4, np: -26, hr: -24, y: .02 }, 'io'], [2.6, { np: -32, hr: 26, glow: 1.6 }, 'io'], [2.75, { pitch: 5, np: 8, hr: -22, y: -.06, glow: .6 }, 'in'], [3.2, { np: 12, hr: 0 }]]),
};
export const BOAR = {
  // it looks along the first line, along the second, scrapes, and pulls itself together; then it only runs
  acre: clip(4.2, [[.2, { np: 14, hr: 14, ny: 16, y: -.03 }, 'io'], [.42, { hr: -14, ny: -16 }, 'io'], [.54, { ny: 0, hr: 0, frz: -.1, fry: .03 }, 'out'], [.64, { frz: .06, fry: 0 }, 'in'], [.84, { frz: 0, np: 17, hp: 5, z: -.09, y: -.06, sq: -.03 }, 'io'], [1, { z: .03, np: 14, hp: 2, y: -.03, pitch: 3, sq: .02 }, 'in'], [3.6, { np: 13, pitch: 2 }]]),
  // everything of its front goes up, twice; the second time is heavier
  harvest: clip(3.2, [[.26, { np: 20, hp: 10, y: -.06, open: .3 }, 'io'], [.7, { y: .08, pitch: -18, fy: .15, np: -14, hp: 4, open: 1 }, 'io'], [.93, { y: .1, pitch: -22, np: -18, open: 1.5 }, 'out'], [1, { y: -.11, pitch: 5, fy: 0, np: 16, sq: -.06, open: 0 }, 'in'], [1.3, { y: -.05, sq: 0 }, 'out'], [2.02, { y: .07, pitch: -15, fy: .12, np: -8 }, 'io'], [2.25, { y: -.11, pitch: 6, fy: 0, np: 18, sq: -.06 }, 'in'], [2.5, { sq: 0 }, 'out']]),
};
export const ours = id => id === 'peal' || id === 'knell' || id === 'acre' || id === 'harvest';

// ---- while the blow comes. Two thin grooves for every line of an acre, from the first moment on: where you may stand is what lies between them
export function acre(K, e, c, wind) {
  const { ink, q, r } = K, a = min(1, wind * 3); c.marks.forEach((m, i) => {
    const s = m.full || m, n = c.t - m.at; if (n > .3 || !s.width) return; const y = s.yaw, far = s.range * min(1, wind * 2.2 - i * .3), set = m.wait === undefined || c.t >= m.wait; if (far <= 0) return;
    for (const o of [-1, 1]) { const x = s.x + cos(y) * o * .75, z = s.z - sin(y) * o * .75; q.set(x, K.ground(x, z, e.y) + .1, z); const X = x + sin(y) * far, Z = z + cos(y) * far; r.set(X, K.ground(X, Z, e.y) + .1, Z); ink.stroke(q, r, set ? .3 : .16, set ? GOLD : EARTH, (set ? .9 : .7) * a, .8); }
  });
}
// ---- the moment it lands. -> true: drawn here
export function lands(K, B, e, s, k) {
  const id = e.cue?.id, m = k.shape; if (!ours(id)) return false; k.ours = id; k.lite = false;
  if (id === 'peal') { k.life = .75; const deep = m.inner > 5 ? .8 : m.inner ? .95 : 1.12; K.sound.play('toll', .95, 0, deep); K.quake(.4); B.bells?.ring((s.rung = -(s.rung || 1)) > 0 ? 'l' : 'r', 1.1); }
  if (id === 'knell') { k.life = .9; K.sound.play('toll', 1, 0, m.wait ? .72 : .9); K.sound.play('toll', .6, .07, 1.35); B.bells?.ring('l', 1.6); B.bells?.ring('r', 1.6); }
  if (id === 'acre') { k.life = 1.7; K.sound.play('scrape', .9, 0, .8); K.sound.play('land', .7, .1, 1.1); K.quake(.5); for (let i = 0; i < 5; i++) { const l = m.range * (i + .5) / 5; K.dust(K.q.set(m.x + sin(m.yaw) * l, m.y, m.z + cos(m.yaw) * l), 3, .8, 2.4, 0xa9805a, .9); } }
  if (id === 'harvest') { k.life = 1.1; K.sound.play('crack', .9, 0, .6); K.sound.play('land', .9, 0, .7); }
  return true;
}
export function strike(K, k, u) {
  if (!k.ours) return false; const { ink, p, q, r } = K, m = k.shape, a = 1 - u, y = K.ground(m.x, m.z, m.y);
  if (k.ours === 'peal') { // the band itself, bright from side to side, and a rim that lifts off the floor
    const f = min(1, u * 3), mid = (m.inner + m.range) / 2, wide = m.range - m.inner; q.set(m.x, y, m.z); ink.loop(q, .1, m.range, wide, BLUE, .6 * a * a); ink.loop(q, .14 + .9 * u, m.inner + wide * f, .32, PALE, a); ink.loop(q, .12 + .5 * u, m.inner + wide * f * .6, .2, GOLD, .8 * a);
    const n = K.low ? 8 : 14; for (let i = 0; i < n; i++) { const g = i * TAU / n + k.seed; p.set(m.x + sin(g) * mid, y + .2 + 1.4 * u, m.z + cos(g) * mid); if (p.distanceTo(K.eye) > 2.5) K.orb(p, .22 * a + .04, i % 2 ? GOLD : PALE, .9 * a, 0, 6); }
  } else if (k.ours === 'acre') { // turned earth on both sides of the line, clods that go up and come down
    const g = min(1, u * 5), b = min(1, a * 2); for (const o of [-1, 1]) { const x = m.x + cos(m.yaw) * o * .8, z = m.z - sin(m.yaw) * o * .8, X = x + sin(m.yaw) * m.range * g, Z = z + cos(m.yaw) * m.range * g; q.set(x, K.ground(x, z, m.y) + .1, z); r.set(X, K.ground(X, Z, m.y) + .1, Z); ink.stroke(q, r, .5, EARTH, .75 * b, .75); }
    const n = K.low ? 6 : 11; if (u < .5) for (let i = 0; i < n; i++) { const l = m.range * (i + .5) / n, w = (i % 2 ? 1 : -1) * (.6 + 1.6 * u), h = 2.4 * sin(PI * min(1, u * 2)) * (.5 + (i * .37) % .5); q.set(m.x + sin(m.yaw) * l + cos(m.yaw) * w, y + h, m.z + cos(m.yaw) * l - sin(m.yaw) * w); if (q.distanceTo(K.eye) < 2) continue; r.copy(q); r.y += .3; ink.stroke(q, r, .34, i % 3 ? EARTH : 0xa9805a, 1, .7); }
  }
  return true;
}

// ---- for view_peril.js. A root that stands up out of the floor and bends over at its tip
export function root(K, x, y, z, high, n, a) {
  const { ink, p, q } = K, w = n * 2.4, h = high * (.75 + .25 * sin(n * 3.7)), wide = .1 + .085 * high; p.set(x, y - .1, z); if (p.distanceTo(K.eye) < 2.6) return; let was = wide;
  for (let i = 1; i < 5; i++) { const t = i / 4, out = h * .55 * t * t, at = wide * (1 - t * .95); q.set(x + sin(w) * out, y + h * sin(t * 1.6), z + cos(w) * out); ink.stroke(p, q, was, i < 3 ? WOOD : BARK, a, at / was); ink.stroke(p, q, was * .3, i < 4 ? BARK : TIP, .85 * a, at / was); p.copy(q); was = at; }
}
// The great blow of the bells: three walls of sound that run outwards over all that was not free, one behind the other
export function sound(K, o, off) {
  const { ink, p, q } = K, s = o.s, f = o.t / o.life, n = K.low ? 36 : 60, y = K.ground(s.x, s.z, s.y), step = TAU / n;
  for (let k = 0; k < 3; k++) { const g = min(1, max(0, f * 1.35 - k * .16)), a = 1 - g * g, R = 1.5 + 17 * (1 - (1 - g) * (1 - g)); if (!g || a <= 0) continue;
    for (let i = 0; i < n; i++) { const b = i * step; if (off(b) || off(b + step)) continue; const h = (2.3 - k * .5) * a; p.set(s.x + sin(b) * R, y + h * .5, s.z + cos(b) * R); q.set(s.x + sin(b + step) * R, y + h * .5, s.z + cos(b + step) * R); if (p.distanceTo(K.eye) < 3) continue; ink.stroke(p, q, h, k % 2 ? BLUE : GOLD, .42 * a, 1); p.y = q.y = y + h; ink.stroke(p, q, .16, PALE, a, 1); p.y = q.y = y + .1; ink.stroke(p, q, .3, k % 2 ? BLUE : GOLD, a, 1); } }
}
// The great bell: a chain that comes from nowhere, a bronze body that leans with its swing, the line it keeps to, and a light where it is lowest.
const FORM = [[0, 0.25], [.12, .62], [.4, .84], [.72, .98], [.9, 1.22], [1, 1.5]]; // from its crown down: how far, how wide
export function swinging(K, s) {
  const { ink, p, q, r } = K, on = s.started, u = on ? 1 : K.smooth(s.t / s.at), y = K.ground(s.x, s.z, s.y), M = s.mid, top = 19, dx = (s.x - M.x) / top, dz = (s.z - M.z) / top, down = y + .7 + 9 * (1 - u), tall = 3.1, near = Math.hypot(s.x - K.eye.x, s.z - K.eye.z), me = K.fight?.player, mine = me ? Math.hypot(me.x - K.eye.x, me.z - K.eye.z) : 0, a = min(1, u * 1.6) * (near < mine + 1 ? .3 : 1); // between you and the lens it is glass
  const at = (o, h) => o.set(s.x - dx * h, down + h, s.z - dz * h);
  q.set(M.x - sin(s.way) * s.reach, y + .07, M.z - cos(s.way) * s.reach); r.set(M.x + sin(s.way) * s.reach, y + .07, M.z + cos(s.way) * s.reach); ink.stroke(q, r, .14, PALE, .4 * a, 1);
  if (at(p, tall * .5).distanceTo(K.eye) > 3.4) {
    ink.stroke(at(q, tall), at(r, top - down + y), .16, DARK, .9 * a, .5);
    for (let i = 0; i < FORM.length - 1; i++) { const [h, w] = FORM[i], [g, v] = FORM[i + 1]; ink.stroke(at(q, tall * (1 - g)), at(r, tall * (1 - h) + .02), v * 2.05, DARK, a, w / v); ink.stroke(at(q, tall * (1 - g)), at(r, tall * (1 - h) + .02), v * 1.7, BRONZE, a, w / v); }
    for (const [h, w, c] of [[.03, 1.55, GOLD], [.13, 1.25, PALE], [.62, .84, GOLD]]) ink.loop(at(q, tall * h), 0, w, .2, c, .95 * a);
    ink.stroke(at(q, .25), at(r, tall * .82), .3, PALE, .35 * a, .3); K.orb(at(p, -.15), .42, DARK, a, a, 10);
  }
  if (on) { const n = K.low ? 3 : 5; q.set(s.x, y, s.z); for (let i = 0; i < n; i++) { const f = (K.age * 1.3 + i / n) % 1; ink.loop(q, .08, .4 + (s.range - .4) * f, .16, i % 2 ? BLUE : PALE, .8 * (1 - f)); } }
  const end = floor(max(0, s.t - s.at) / s.every * 2); if (on && s.end !== end) { s.end = end; K.sound.play('toll', .4, 0, .62); }
}
