// CLOUD GARDEN audio: every sound and the music are made here, in code. No sound files, nothing from anywhere else.
//   unlock() in the first tap, before that it is silent   set({ sfx, music }) 0..1   suspend() resume() close()
//   on(event, p, { vol, pan, dist })   an event of W.ev (or its name) -> its sound
//   flow(p, dt)      every frame, the runner you play: footsteps, wind, umbrella, rail, scraping, steam, and how full the music is
//   play(name, { vol, pan, pitch, dist })   by hand, see S below; ui_tap ui_back ui_buy ui_equip count go gong finish ...
//   music('menu' | 'race' | 'final' | 'win' | 'lose' | null)   zone(k) the place: birds, falls, workshop, evening
//   step(surface), wind(0..1)   only for who does not use flow()
// Sounds and the notes of the instruments are baked once into small buffers, in a worker (this same file, see the
// bottom); without a worker in small slices. Playing one is then only a buffer, a gain and a pan. The hall is a real
// convolution with an echo that is also made here.
const SR = 32000, TAU = Math.PI * 2;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
const SIN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(TAU * i / 4096)), sin = (x) => SIN[((x - Math.floor(x)) * 4096) | 0]; // x in turns
const PULSE = Float32Array.from({ length: 4097 }, (_, i) => Math.pow(0.5 + 0.5 * Math.cos(TAU * i / 4096), 8) - 0.2); // one glottal pulse
const num = (v, d) => (Number.isFinite(v) ? v : d);

// the course that is played (fx.course gives it): for the floor under your feet and the steam that is near
export const place = { C: null };
// what a floor sounds and dusts like, from the name of its look
export const floorKind = (l = '') => /water|pond|shallow/.test(l) ? 'water' : /grass|land|lawn|moss|earth|sand|path_dirt/.test(l) ? 'grass' : /roof|tile/.test(l) ? 'tiles' : /^gear|^vent|piston|bronze|copper/.test(l) ? 'metal' : /wood|plank|bridge|deck|pier|bamboo|rail|beam|walk|boat|raft|bucket|barrel|crate|door|stairs|hub|drum/.test(l) && !/stone/.test(l) ? 'wood' : 'stone';
// what is under this runner: grass is stone on a path, and water where a pond is
export function floorAt(p, look, C = place.C) {
  const s = p?.ground, k = floorKind(look || s?.look || 'grass'); if (k !== 'grass' || !C || !p) return k;
  if (C.water) for (const w of C.water) if (w.blobs && p.y < w.y + 0.05 && p.y > w.y - 0.8) for (const b of w.blobs) if ((p.x - w.x - b[0]) ** 2 + (p.z - w.z - b[1]) ** 2 < b[2] * b[2]) return 'water';
  if (C.paths) for (const q of C.paths) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((p.x - a[0]) * ux + (p.z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); if ((p.x - a[0] - ux * t) ** 2 + (p.z - a[1] - uz * t) ** 2 < q.w * q.w / 4) return 'stone'; }
  return k;
}

/* ---------- layers: each call returns a function that adds one layer to a Float32Array ---------- */
const run = (b, t, d, a, c, make) => { // shared envelope: linear attack, (1-x)^c decay that really reaches zero
  const i0 = (t * SR) | 0, n = Math.min((d * SR) | 0, b.length - i0), at = Math.max(1, a * SR);
  let e = 1, de = 0;
  const f = make(n);
  for (let i = 0; i < n; i++) {
    if (!(i & 15)) { e = Math.pow(1 - i / n, c); de = (Math.pow(Math.max(0, 1 - (i + 16) / n), c) - e) / 16; }
    b[i0 + i] += f(i) * e * (i < at ? i / at : 1); e += de;
  }
};
// T: tone gliding f -> f2 (p < 1 = fast at first), h = strength of the harmonics
const T = ({ t = 0, d = 0.2, f = 440, f2 = f, p = 1, g = 1, a = 0.003, c = 2, h = [1], vib = 0, vr = 6 }) => (b) => run(b, t, d, a, c, (n) => {
  let ph = rnd(), w = 0;
  return (i) => {
    if (!(i & 15)) w = f * Math.pow(f2 / f, Math.pow(i / n, p)) * (1 + vib * Math.sin(TAU * vr * i / SR)) / SR;
    ph += w; let s = 0;
    for (let j = 0; j < h.length; j++) s += h[j] * sin(ph * (j + 1));
    return s * g;
  };
});
// state variable filter, returns low / band / high
const svf = () => {
  let x = 0, y = 0, a1 = 0, a2 = 0, a3 = 0, k = 1;
  return { set(f, q) { const g = Math.tan(Math.PI * clamp(f, 20, SR * 0.46) / SR); k = 1 / q; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; },
    run(v, m) { const v3 = v - y, v1 = a1 * x + a2 * v3, v2 = y + a2 * x + a3 * v3; x = 2 * v1 - x; y = 2 * v2 - y; return m === 'l' ? v2 : m === 'h' ? v - k * v1 - v2 : k * v1; } };
};
// N: filtered noise, filter gliding f -> f2; w, wd: it whirls round w times a second, that deep
const N = ({ t = 0, d = 0.1, f = 1000, f2 = f, p = 1, q = 1, g = 1, a = 0.001, c = 2, m = 'b', w = 0, wd = 0.4 }) => (b) => run(b, t, d, a, c, (n) => {
  const s = svf(), p0 = rnd(6); let am = 1;
  return (i) => { if (!(i & 31)) { const o = w ? Math.sin(TAU * w * i / SR + p0) : 0; s.set(f * Math.pow(f2 / f, Math.pow(i / n, p)) * (1 + wd * 0.6 * o), q); am = w ? 1 - wd * 0.5 + wd * 0.5 * o : 1; } return s.run(Math.random() * 2 - 1, m) * g * am; };
});
// M: struck object, r = partial ratios, k = decay in seconds of the first (higher ones ring shorter)
const M = ({ t = 0, f = 440, r = [1], k = 0.3, g = 1, tilt = 0.7, damp = 0.6, a = 0 }) => r.map((q, j) => (b) => {
  const w = TAU * f * q / SR, i0 = (t * SR) | 0; if (w > 2.9) return;
  const T60 = k * Math.pow(q, -damp), rr = Math.pow(10, -3 / (T60 * SR)), n = Math.min(b.length - i0, (T60 * 1.2 * SR) | 0), at = Math.max(24, a * (0.4 + j * 0.25) * SR);
  const c1 = 2 * rr * Math.cos(w), c2 = rr * rr; let y1 = 0, y2 = -Math.sin(w) / rr * g * Math.pow(tilt, j);
  for (let i = 0; i < n; i++) { const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; b[i0 + i] += i < at ? y * i / at : y; }
});
const VOW = { a: [800, 1250, 2700], e: [520, 1900, 2600], i: [320, 2300, 3000], o: [480, 850, 2600], u: [330, 700, 2400], w: [280, 600, 2200] };
// V: a voice: pitch points f, vowels v (one after the other), breath br; n > 1 = more voices round that pitch
const V = ({ t = 0, d = 0.3, f = [400], v = 'a', g = 1, br = 0.06, a = 0.02, c = 0.8, n: many = 1, spread = 0 }) => (b) => run(b, t, d, a, c, (n) => {
  const F = [svf(), svf(), svf()], ph = [], mul = [], ws = [], vb = [];
  for (let j = 0; j < many; j++) { ph.push(rnd()); mul.push(Math.pow(2, rnd(-spread, spread))); vb.push(rnd(4, 6.5)); ws.push(0); }
  const at = (l, x) => { const y = x * (l.length - 1), i = Math.min(l.length - 2, y | 0); return l.length < 2 ? l[0] : l[i] + (l[i + 1] - l[i]) * (y - i); };
  return (i) => {
    if (!(i & 31)) {
      const x = i / n, p = at(f, x), y = x * (v.length - 1), k = Math.min(v.length - 1, y | 0), A = VOW[v[k]], B = VOW[v[Math.min(v.length - 1, k + 1)]];
      for (let j = 0; j < 3; j++) F[j].set((A[j] + (B[j] - A[j]) * (y - k)) * 1.12, 5 + j * 2);
      for (let j = 0; j < many; j++) ws[j] = p * mul[j] * (1 + 0.012 * Math.sin(TAU * vb[j] * i / SR + j)) / SR;
    }
    let s = 0;
    for (let j = 0; j < many; j++) { const q = ph[j] + ws[j]; ph[j] = q >= 1 ? q - 1 : q; s += PULSE[(ph[j] * 4096) | 0]; }
    s = s / Math.sqrt(many) + (Math.random() * 2 - 1) * br;
    return (F[0].run(s) * 1.3 + F[1].run(s) * 0.8 + F[2].run(s) * 0.35 + s * 0.08) * g;
  };
});
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ---------- the sounds: [loudness, seconds, layers(), variants, stereo, how much hall] ---------- */
const HOLLOW = [1, 2.57, 4.3, 6.1], CLAY = [1, 2.32, 3.8, 5.4], GLASS = [1, 2.76, 5.4], BELL = [0.5, 1, 1.19, 1.5, 2, 2.51, 2.67, 3.01, 4.17, 5.43], BRONZE = [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.2];
const penta = (i) => [0, 2, 4, 7, 9][((i % 5) + 5) % 5] + 12 * Math.floor(i / 5), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const chime = (t, m, k = 0.9, g = 0.4) => [M({ t, f: hz(m), r: GLASS, k, g, tilt: 0.28 }), M({ t, f: hz(m) * 1.003, k: k * 0.8, g: g * 0.4 }), N({ t, d: 0.012, f: 5000, g: g * 0.2, c: 3 })];
const bell = (t, m, k = 3, g = 0.3) => [M({ t, f: hz(m), r: BELL, k, g, tilt: 0.84, damp: 0.85 }), M({ t, f: hz(m) * 1.0045, r: [0.5, 1, 2], k: k * 0.9, g: g * 0.5, tilt: 0.8 }), N({ t, d: 0.03, f: 1800, g: g * 0.5, c: 3 })];
const air = (o) => N({ q: 0.8, a: 0.04, c: 1.7, ...o }), thud = (f, g = 1, d = 0.13, t = 0) => T({ t, d, f, f2: f * 0.5, p: 0.5, g, c: 2.6, h: [1, 0.3] }), tick = (n, t0, t1, f0, f1, g) => many(n, () => N({ t: rnd(t0, t1), d: rnd(0.008, 0.022), f: rnd(f0, f1), q: 2, g: g * rnd(0.4, 1), c: 3 }));
const string = (t, m, g = 0.5, d = 1.2) => (b) => { const o = zither(d)(hz(m))[0][0], i0 = (t * SR) | 0; for (let i = 0; i < o.length && i0 + i < b.length; i++) b[i0 + i] += o[i] * g * (1 - i / o.length); }; // a string of the zither, inside a sound
const S = {
  // ---- moving
  jump: [0.3, 0.3, () => [air({ d: 0.24, f: 480, f2: 1700, p: 0.7, g: 0.9, a: 0.025 }), air({ t: 0.02, d: 0.2, f: 3400, g: 0.2 }), thud(150, 0.5, 0.08), N({ d: 0.03, f: 1500, g: 0.25, c: 3 })], 3],
  jump_long: [0.44, 0.5, () => [air({ d: 0.42, f: 420, f2: 2300, p: 0.6, g: 1, a: 0.05 }), air({ t: 0.05, d: 0.34, f: 2800, f2: 4600, g: 0.3 }), thud(130, 0.9, 0.11), tick(5, 0, 0.08, 900, 2400, 0.4)], 2],
  jump2: [0.42, 0.75, () => [N({ d: 0.5, f: 700, f2: 2900, p: 0.6, q: 1.5, g: 1, a: 0.05, c: 1.5, w: 13, wd: 0.6 }), air({ d: 0.4, f: 3600, f2: 5200, g: 0.18 }), many(3, (i) => chime(0.05 + i * 0.05, 81 + [0, 5, 9][i], 0.5, 0.11))], 3, false, 0.2],
  dive: [0.52, 0.55, () => [N({ d: 0.16, f: 900, f2: 4800, p: 1.4, q: 1.6, g: 1, a: 0.05, c: 0.9 }), N({ t: 0.13, d: 0.36, f: 4600, f2: 700, p: 0.6, q: 1.1, g: 0.95, a: 0.012, c: 1.9 }), N({ t: 0.12, d: 0.05, f: 620, q: 0.8, g: 0.9, c: 2.4 }), T({ d: 0.24, f: 210, f2: 90, g: 0.3, a: 0.03 })], 3],
  land_grass: [0.4, 0.34, () => [thud(120, 1), N({ d: 0.1, f: 620, f2: 260, q: 0.8, g: 0.8, c: 2.5 }), air({ t: 0.005, d: 0.24, f: 3000, f2: 1900, g: 0.32, a: 0.012 }), tick(7, 0.01, 0.2, 2600, 5200, 0.3)], 3],
  land_stone: [0.42, 0.26, () => [thud(135, 1, 0.1), N({ d: 0.045, f: 1300, f2: 600, g: 0.8, c: 2.8 }), M({ f: rnd(480, 560), r: [1, 2.3, 4.1], k: 0.035, g: 0.4 }), tick(6, 0.01, 0.16, 1800, 4600, 0.35)], 3],
  land_wood: [0.44, 0.4, () => [M({ f: rnd(150, 172), r: HOLLOW, k: 0.2, g: 0.9 }), M({ f: rnd(360, 400), r: HOLLOW, k: 0.08, g: 0.4 }), thud(110, 0.7, 0.1), N({ d: 0.03, f: 900, g: 0.4, c: 3 })], 3],
  land_tiles: [0.4, 0.3, () => [M({ f: rnd(860, 980), r: CLAY, k: 0.07, g: 0.5 }), M({ t: 0.03, f: rnd(1150, 1300), r: CLAY, k: 0.05, g: 0.28 }), thud(140, 0.9, 0.09), N({ d: 0.03, f: 2100, g: 0.4, c: 3 })], 3],
  land_metal: [0.4, 0.6, () => [M({ f: rnd(300, 340), r: BRONZE, k: 0.4, g: 0.32, tilt: 0.75 }), thud(130, 0.9, 0.1), N({ d: 0.03, f: 1600, g: 0.4, c: 3 })], 2],
  land_water: [0.6, 0.85, () => [thud(150, 0.8, 0.14), N({ d: 0.5, f: 1700, f2: 700, q: 0.7, g: 0.85, a: 0.01, c: 2.3 }), air({ d: 0.4, f: 4200, f2: 2600, g: 0.35, a: 0.02 }), many(8, (i) => T({ t: 0.12 + i * 0.07 + rnd(0.04), d: rnd(0.04, 0.09), f: rnd(420, 800), f2: rnd(900, 1700), g: 0.3 * (1 - i * 0.09), a: 0.006 }))], 3],
  land_big: [0.72, 1, () => [T({ d: 0.5, f: 92, f2: 40, p: 0.4, g: 1.3, c: 2.4, h: [1, 0.35, 0.12] }), N({ d: 0.2, f: 380, f2: 140, q: 0.7, g: 0.8, c: 2.4 }), air({ t: 0.02, d: 0.8, f: 1700, f2: 520, g: 0.4, a: 0.05, c: 1.9 }), tick(9, 0.05, 0.5, 1200, 3800, 0.2)], 2, false, 0.12],
  slide: [0.36, 0.4, () => [air({ d: 0.36, f: 900, f2: 2100, g: 1, a: 0.03 }), N({ d: 0.12, f: 420, q: 0.8, g: 0.8, c: 2 })], 2],
  wall: [0.46, 0.42, () => [thud(170, 1, 0.1), N({ d: 0.05, f: 1100, f2: 500, g: 0.9, c: 2.6 }), tick(6, 0, 0.12, 1600, 4200, 0.4), air({ t: 0.03, d: 0.34, f: 800, f2: 2600, p: 0.6, g: 0.65, a: 0.03 })], 3],
  touch: [0.24, 0.2, () => [N({ d: 0.05, f: 900, f2: 400, g: 1, c: 2.4 }), thud(160, 0.4, 0.07), air({ d: 0.16, f: 2200, f2: 1300, g: 0.35 })], 2],
  mantle: [0.34, 0.42, () => [N({ d: 0.05, f: 700, g: 0.9, c: 2.8 }), N({ t: 0.09, d: 0.05, f: 820, g: 0.8, c: 2.8 }), air({ t: 0.1, d: 0.28, f: 600, f2: 1500, g: 0.6 }), V({ t: 0.1, d: 0.16, f: [330, 380, 340], v: 'uo', g: 0.22, br: 0.6, a: 0.04 })], 2],
  glide: [0.5, 0.7, () => [N({ d: 0.13, f: 240, f2: 520, q: 0.8, g: 1.2, a: 0.02, c: 1.6 }), N({ t: 0.05, d: 0.06, f: 900, q: 0.9, g: 0.9, c: 2 }), M({ t: 0.02, f: 620, r: HOLLOW, k: 0.05, g: 0.35 }), M({ t: 0.09, f: 780, r: HOLLOW, k: 0.05, g: 0.3 }), many(3, (i) => N({ t: 0.16 + i * 0.1, d: 0.09, f: 520 - i * 60, q: 0.8, g: 0.4 - i * 0.1, a: 0.02 })), air({ t: 0.08, d: 0.55, f: 1100, f2: 2100, g: 0.4, a: 0.1 })], 2],
  fold: [0.32, 0.32, () => [N({ d: 0.12, f: 700, f2: 280, q: 0.8, g: 1, a: 0.02 }), M({ t: 0.07, f: 700, r: HOLLOW, k: 0.05, g: 0.45 }), air({ d: 0.2, f: 2000, f2: 900, g: 0.4 })], 2],
  lift: [0.56, 1.3, () => [air({ d: 1.15, f: 500, f2: 3000, p: 0.7, g: 1, a: 0.12, c: 1.4 }), N({ d: 1, f: 4200, f2: 5600, q: 0.6, g: 0.4, a: 0.06, c: 1.6, w: 9, wd: 0.3 }), thud(110, 0.8, 0.22), T({ d: 0.8, f: 170, f2: 420, g: 0.1, a: 0.2, h: [1, 0.3] })], 2, false, 0.15],
  rail: [0.46, 0.6, () => [M({ f: 340, r: [1, 2.1, 3.3, 4.9], k: 0.24, g: 0.8 }), M({ t: 0.05, f: 455, r: [1, 2.1, 3.3], k: 0.18, g: 0.5 }), N({ d: 0.4, f: 1500, f2: 3600, q: 1.2, g: 0.5, a: 0.05 }), chime(0.03, 86, 0.4, 0.12)], 2, false, 0.15],
  grab: [0.36, 0.5, () => [tick(16, 0, 0.35, 2200, 5200, 0.6), N({ d: 0.07, f: 500, g: 0.7, c: 2.2 }), many(6, (i) => T({ t: 0.08 + i * 0.035, d: 0.03, f: 210 + i * 12, g: 0.25, h: [1, 0.7, 0.5] }))], 2],
  letgo: [0.4, 0.5, () => [air({ d: 0.45, f: 520, f2: 2200, p: 0.6, g: 1, a: 0.05 }), tick(6, 0, 0.2, 2400, 4800, 0.3)], 2],
  bounce: [0.56, 0.75, () => [T({ d: 0.5, f: 98, f2: 128, p: 0.4, g: 1.1, c: 2.2, h: [1, 0.3] }), M({ f: 112, r: [1, 1.59, 2.14, 2.65], k: 0.5, g: 0.5, tilt: 0.65 }), N({ d: 0.05, f: 700, g: 0.6, c: 3 }), air({ t: 0.02, d: 0.5, f: 600, f2: 2600, g: 0.6, a: 0.07 })], 2, false, 0.12],
  pop: [0.55, 0.7, () => [thud(150, 1, 0.12), N({ d: 0.6, f: 3600, f2: 1800, q: 0.6, g: 0.8, a: 0.008, c: 2 }), M({ f: 390, r: BRONZE, k: 0.25, g: 0.2 }), air({ d: 0.5, f: 700, f2: 2200, g: 0.5 })], 2],
  smash: [0.8, 1.1, () => [thud(120, 1.2, 0.2), N({ d: 0.09, f: 1500, f2: 500, g: 1.1, c: 2.4 }), many(6, (i) => M({ t: rnd(0.12) + i * 0.012, f: rnd(240, 760), r: HOLLOW, k: rnd(0.05, 0.12), g: 0.5 })), tick(26, 0.02, 0.6, 900, 4200, 0.6), many(5, () => M({ t: rnd(0.25, 0.8), f: rnd(420, 900), r: HOLLOW, k: 0.05, g: 0.22 })), N({ t: 0.02, d: 0.25, f: 3600, f2: 2200, q: 0.7, g: 0.5, w: 40, wd: 0.8 })], 2, false, 0.14],
  smash_jar: [0.7, 1.1, () => [thud(170, 0.8, 0.12), N({ d: 0.05, f: 2600, g: 0.8, c: 2.6 }), many(5, () => M({ t: rnd(0.02), f: rnd(700, 1500), r: CLAY, k: rnd(0.1, 0.22), g: 0.35, tilt: 0.6 })), many(16, () => M({ t: rnd(0.05, 0.8), f: rnd(1500, 3800), r: CLAY, k: rnd(0.04, 0.12), g: rnd(0.08, 0.24), tilt: 0.5 })), tick(14, 0.02, 0.5, 2600, 6000, 0.3)], 2, false, 0.16],
  creak: [0.34, 0.7, () => [many(20, (i) => M({ t: i * 0.028 * (1 + i * 0.012) + rnd(0.006), f: 260 + 60 * Math.sin(i * 0.35), r: HOLLOW, k: 0.045, g: 0.5 * Math.sin(Math.PI * (i + 1) / 21) })), N({ d: 0.55, f: 600, q: 2, g: 0.12, a: 0.1 })], 2],
  crack: [0.6, 0.8, () => [N({ d: 0.03, f: 1900, g: 1.2, c: 2.4 }), M({ f: 210, r: HOLLOW, k: 0.12, g: 0.8 }), many(5, (i) => M({ t: 0.05 + rnd(0.3), f: rnd(300, 800), r: HOLLOW, k: 0.06, g: 0.35 })), tick(16, 0.02, 0.6, 700, 3000, 0.4), thud(90, 0.6, 0.3, 0.1)], 2],
  hit: [0.6, 0.55, () => [thud(190, 1.2, 0.14), N({ d: 0.07, f: 1000, f2: 400, g: 0.9, c: 2.6 }), air({ d: 0.25, f: 1800, f2: 800, g: 0.3 }), chime(0.02, 79, 0.35, 0.12)], 2],
  yelp: [0.34, 0.35, () => { const p = rnd(0.9, 1.1); return [V({ d: 0.26, f: [360 * p, 470 * p, 380 * p], v: 'ao', g: 0.9, br: 0.35, a: 0.015, c: 1 })]; }, 3],
  splash: [0.6, 1.5, () => [air({ d: 1.3, f: 1300, f2: 320, p: 0.6, g: 1, a: 0.06, c: 1.7 }), N({ d: 0.9, f: 500, f2: 180, q: 0.7, g: 0.7, a: 0.05 }), T({ d: 0.9, f: 420, f2: 130, g: 0.12, a: 0.04, h: [1, 0.2] }), many(5, (i) => N({ t: 0.1 + i * 0.13, d: 0.3, f: 700 + rnd(500), q: 0.8, g: 0.35, a: 0.08 }))], 2, false, 0.2], // down into the clouds
  respawn: [0.42, 1.5, () => [many(8, (i) => string(0.15 + i * 0.07, 62 + penta(i + 1), 0.3 + i * 0.03, 1)), N({ d: 0.9, f: 900, f2: 3800, q: 1, g: 0.32, a: 0.4, c: 1.3, w: 7, wd: 0.4 }), chime(0.72, 86, 0.9, 0.22), tick(14, 0.1, 0.8, 3000, 6000, 0.12)], 1, false, 0.3],
  // ---- things
  perfect: [0.4, 1, () => [chime(0, 86, 0.6, 0.5), chime(0.055, 93, 0.95, 0.5), chime(0.09, 98, 0.7, 0.16), N({ d: 0.14, f: 5200, q: 0.8, g: 0.12, a: 0.02 })], 1, false, 0.3],
  coin: [0.34, 0.7, () => [M({ f: hz(86), r: [1, 2.42, 3.9, 5.2], k: 0.22, g: 0.5, tilt: 0.5 }), M({ t: 0.045, f: hz(93), r: [1, 2.42, 3.9], k: 0.6, g: 0.55, tilt: 0.38 }), N({ d: 0.01, f: 5200, g: 0.3, c: 3 })], 1, false, 0.22],
  lantern: [0.56, 3, () => [N({ d: 0.42, f: 260, f2: 900, q: 0.7, g: 0.9, a: 0.07, c: 1.7 }), N({ t: 0.05, d: 0.7, f: 1500, f2: 700, q: 0.8, g: 0.3, a: 0.04, w: 21, wd: 0.7 }), tick(7, 0.15, 0.9, 1400, 3200, 0.16), bell(0.12, 62, 2.8, 0.34), bell(0.3, 69, 2.4, 0.2), chime(0.46, 86, 1.2, 0.1)], 1, true, 0.35],
  gem: [0.66, 3.8, () => [many(11, (i) => string(i * 0.05, 50 + penta(i + 2), 0.36 + i * 0.02, 1.2)), [62, 69, 74, 78].map((m, i) => string(0.6 + i * 0.018, m, 0.62, 2.4)), [74, 78, 81, 86].map((m, i) => chime(0.62 + i * 0.09, m, 1.8, 0.22)), bell(0.6, 50, 3, 0.26), many(9, (i) => chime(1 + i * 0.13, 86 + penta(rnd(8) | 0), 0.7, 0.06)), air({ t: 0.2, d: 1.6, f: 3000, f2: 5000, g: 0.1, a: 0.4 }), thud(80, 0.5, 0.4, 0.6)], 1, true, 0.35],
  check: [0.62, 4, () => [bell(0, 57, 4, 0.42), bell(0.004, 69, 2.4, 0.13), N({ d: 0.05, f: 700, g: 0.5, c: 3 }), thud(110, 0.4, 0.12), [74, 81, 86].map((m, i) => chime(0.35 + i * 0.12, m, 1.2, 0.09))], 1, true, 0.35],
  gong: [0.72, 6, () => [thud(95, 0.9, 0.35), N({ d: 0.1, f: 700, g: 0.5 }), [1, 1.51, 2.01, 2.68, 3.07].map((q) => [-0.3, 0.35].map((e) => M({ f: 98 * q + e * rnd(0.7, 1.3), k: 7 / Math.sqrt(q), g: q === 1 ? 0.3 : 0.34 / q ** 0.3 }))), [3.96, 4.55, 5.42, 6.21, 7.3, 8.65, 10.1].map((q, i) => M({ f: 98 * q + rnd(-1, 1), k: 6 - i * 0.4, g: 0.26 * 0.9 ** i, a: 0.3 + i * 0.05, damp: 0 }))], 1, true, 0.3],
  count: [0.46, 0.8, () => [M({ f: 520, r: HOLLOW, k: 0.09, g: 0.9 }), string(0, 74, 0.6, 0.8), thud(120, 0.4, 0.1)], 1, false, 0.2],
  go: [0.62, 2, () => [[62, 69, 74, 78].map((m, i) => string(i * 0.014, m, 0.6, 1.9)), bell(0, 62, 2, 0.16), thud(90, 1, 0.3), air({ d: 0.8, f: 900, f2: 3000, g: 0.25, a: 0.08 })], 1, false, 0.3],
  finish: [0.7, 4.2, () => [[2, 3, 4, 5, 6, 7, 8, 9, 10].map((q, i) => string(i * 0.06, 57 + penta(q), 0.4, 1.2)), [50, 62, 69, 74, 78, 81].map((m, i) => string(0.6 + i * 0.016, m, 0.55, 2.8)), bell(0.6, 50, 3.4, 0.28), [86, 90, 93, 98].map((m, i) => chime(0.75 + i * 0.14, m, 1.5, 0.12)), thud(70, 1, 0.5, 0.6)], 1, true, 0.35],
  confetti: [0.3, 1.4, () => [tick(60, 0, 1.2, 2400, 6500, 0.5), air({ d: 1, f: 1800, f2: 900, g: 0.4, a: 0.1 }), many(6, (i) => chime(0.1 + i * 0.13, 86 + penta(rnd(8) | 0), 0.5, 0.08))], 2, false, 0.2],
  crowd_cheer: [0.4, 2.4, () => [many(3, (i) => V({ t: i * 0.1, d: 2 - i * 0.12, f: [[250, 330, 300], [320, 440, 390], [210, 280, 250]][i], v: ['ea', 'iea', 'oea'][i], g: 0.6, n: 5, spread: 0.18, a: 0.2, br: 0.4, c: 1.2 })), many(50, () => N({ t: rnd(0.1, 2.1), d: 0.03, f: rnd(900, 2000), q: 1.4, g: rnd(0.2, 0.6), c: 3 }))], 1, true, 0.3],
  pick: [0.46, 0.8, () => [chime(0, 81, 0.5, 0.4), chime(0.06, 86, 0.7, 0.4), air({ d: 0.3, f: 2400, f2: 4200, g: 0.2 })], 1, false, 0.25],
  power: [0.5, 1, () => [air({ d: 0.7, f: 500, f2: 3200, g: 0.9, a: 0.1 }), many(4, (i) => string(0.05 + i * 0.05, 69 + penta(i * 2), 0.4, 0.8))], 1, false, 0.25],
  laugh: [0.46, 1, () => { const p = rnd(0.94, 1.08); return many(5, (i) => { const t = i * 0.15, f = [420, 480, 520, 460, 390][i] * p; return V({ t, d: 0.13 + (i === 4 ? 0.08 : 0), f: [f * 1.06, f, f * 0.84], v: ['e', 'e', 'i', 'e', 'a'][i], g: 1, br: 0.3, a: 0.02, c: 1 }); }); }, 3, false, 0.15],
  emote: [0.42, 0.5, () => { const p = rnd(0.94, 1.08); return [V({ d: 0.14, f: [360 * p, 420 * p], v: 'o', g: 1, a: 0.02, br: 0.2 }), V({ t: 0.17, d: 0.26, f: [440 * p, 600 * p, 480 * p], v: 'oa', g: 1.1, a: 0.02, br: 0.2 })]; }, 3, false, 0.15],
  // ---- buttons: small wood and a drop of glass
  ui_tap: [0.3, 0.2, () => [M({ f: 740, r: HOLLOW, k: 0.05, g: 0.7 }), M({ f: hz(86), r: GLASS, k: 0.14, g: 0.18, tilt: 0.3 }), thud(200, 0.2, 0.04)], 1],
  ui_back: [0.3, 0.22, () => [M({ f: 560, r: HOLLOW, k: 0.06, g: 0.8 }), M({ f: hz(79), r: GLASS, k: 0.14, g: 0.16, tilt: 0.3 })], 1],
  ui_equip: [0.38, 0.6, () => [air({ d: 0.2, f: 700, f2: 2200, g: 0.6 }), M({ t: 0.08, f: 520, r: HOLLOW, k: 0.08, g: 0.6 }), chime(0.1, 81, 0.5, 0.25)], 1, false, 0.15],
  ui_buy: [0.44, 1, () => [M({ f: 900, r: HOLLOW, k: 0.04, g: 0.4 }), many(4, (i) => chime(0.03 + i * 0.06, 81 + [0, 5, 9, 12][i], 0.7, 0.3))], 1, false, 0.25],
  // ---- footsteps: soft shoes, a heel and a toe
  st_grass: [0.17, 0.2, () => [N({ d: 0.07, f: rnd(420, 560), f2: 240, q: 0.8, g: 0.9, a: 0.004, c: 2.4 }), air({ t: 0.008, d: 0.15, f: rnd(2600, 3600), f2: 1900, g: 0.5, a: 0.015 }), tick(4, 0.01, 0.12, 2800, 5200, 0.3), thud(105, 0.5, 0.06)], 6],
  st_stone: [0.18, 0.15, () => [N({ d: 0.02, f: rnd(1300, 1800), g: 0.8, c: 2.6 }), M({ f: rnd(560, 700), r: [1, 2.3, 4.1], k: 0.025, g: 0.4 }), thud(rnd(120, 145), 0.7, 0.06), N({ t: rnd(0.035, 0.05), d: 0.03, f: rnd(2000, 2900), g: 0.25, c: 2.4 }), tick(3, 0.01, 0.09, 2400, 4800, 0.2)], 6],
  st_wood: [0.2, 0.2, () => [M({ f: rnd(185, 235), r: HOLLOW, k: 0.1, g: 0.8 }), M({ f: rnd(430, 520), r: HOLLOW, k: 0.04, g: 0.25 }), N({ d: 0.018, f: 1100, g: 0.4, c: 3 }), thud(110, 0.35, 0.05)], 6],
  st_tiles: [0.18, 0.16, () => [M({ f: rnd(980, 1220), r: CLAY, k: 0.045, g: 0.4 }), M({ t: 0.028, f: rnd(1300, 1500), r: CLAY, k: 0.03, g: 0.16 }), N({ d: 0.02, f: 2000, g: 0.4, c: 3 }), thud(130, 0.6, 0.05)], 5],
  st_water: [0.24, 0.34, () => [N({ d: 0.2, f: rnd(1300, 1900), f2: 800, q: 0.8, g: 0.8, a: 0.006, c: 2.2 }), many(4, () => T({ t: rnd(0.03, 0.2), d: rnd(0.03, 0.07), f: rnd(450, 900), f2: rnd(1000, 1900), g: 0.3, a: 0.005 })), thud(130, 0.4, 0.06)], 5],
  st_metal: [0.17, 0.3, () => [M({ f: rnd(420, 500), r: BRONZE, k: 0.16, g: 0.24 }), N({ d: 0.02, f: 1700, g: 0.5, c: 3 }), thud(130, 0.6, 0.06)], 4],
  // ---- drums of the music
  d_fr: [0.5, 0.7, () => [T({ d: 0.42, f: 128, f2: 88, p: 0.25, g: 1, c: 3, h: [1, 0.25, 0.08] }), M({ f: 92, r: [1, 1.59, 2.14, 2.65], k: 0.4, g: 0.35, tilt: 0.55 }), N({ d: 0.03, f: 900, f2: 500, g: 0.35, c: 3 })], 3], // a frame drum with the hand
  d_tap: [0.3, 0.2, () => [M({ f: 330, r: [1, 1.59, 2.3], k: 0.09, g: 0.6 }), N({ d: 0.03, f: 1900, g: 0.5, c: 3 })], 3],
  d_sh: [0.16, 0.12, () => [N({ d: 0.09, f: 6200, q: 0.8, g: 1, a: 0.022, c: 1.8 })], 4],
  d_wd: [0.26, 0.2, () => [M({ f: 690, r: [1, 1.9, 2.75], k: 0.085, g: 0.9 }), N({ d: 0.01, f: 2400, g: 0.25, c: 3 })], 2],
  d_ta: [0.72, 1.3, () => [T({ d: 0.9, f: 104, f2: 58, p: 0.2, g: 1.1, c: 3, h: [1, 0.35, 0.12] }), M({ f: 60, r: [1, 1.59, 2.14, 2.65, 3.2], k: 0.8, g: 0.4, tilt: 0.55 }), N({ d: 0.06, f: 420, f2: 200, q: 0.7, g: 0.6, c: 2.6 })], 2],
  d_sw: [0.26, 2.4, () => [(b) => { N({ d: 2.4, f: 5200, q: 0.5, g: 1, c: 2.4 })(b); M({ f: 1130, r: BRONZE, k: 1.6, g: 0.1, tilt: 0.95 }).forEach(l => l(b)); b.reverse(); for (let i = 0; i < 2400; i++) b[b.length - 1 - i] *= i / 2400; }], 1], // a small cymbal that comes up
};
// loops: the places, the wind, and what goes on as long as you do it. [loudness, layers()]; dots = events that never cross the seam
const LEN = 6, dots = (n, f) => many(n, (i) => f((i + rnd(0.1, 0.8)) * (LEN - 0.4) / n + 0.05));
const bed = (f, g, q = 0.7, m = 'l', w = 0, wd = 0.4) => N({ d: LEN + 0.5, f, g, q, m, c: 0, w, wd });
const bird = (t, f, k) => [() => many(4, (i) => T({ t: t + i * 0.11, d: 0.08, f: f * (1 + i * 0.05), f2: f * 1.32, p: 0.6, g: 0.1, a: 0.012, c: 1.2 })), () => many(2, (i) => T({ t: t + i * 0.24, d: 0.2, f: f * 1.2, f2: f * 0.86, g: 0.1, a: 0.03, c: 1, vib: 0.03, vr: 26 })), () => [T({ t, d: 0.34, f, f2: f * 1.18, p: 2, g: 0.09, a: 0.05, c: 0.9 }), T({ t: t + 0.36, d: 0.16, f: f * 1.5, f2: f * 1.1, g: 0.08, a: 0.02 })]][k % 3]();
const LOOP = {
  amb0: [0.026, () => [bed(560, 0.4, 0.6, 'b', 0.33, 0.3), bed(3200, 0.1, 0.6, 'b', 0.5, 0.45), dots(5, (t) => bird(t, rnd(2300, 3600), rnd(3) | 0)), dots(12, (t) => T({ t, d: rnd(0.05, 0.1), f: rnd(380, 700), f2: rnd(800, 1300), g: 0.03, a: 0.01 }))]], // a garden with a pond
  amb1: [0.036, () => [bed(620, 0.6, 0.6, 'b'), bed(1500, 0.3, 0.6, 'b', 0.33, 0.3), bed(3600, 0.12, 0.6, 'b'), dots(22, (t) => T({ t, d: rnd(0.06, 0.14), f: rnd(220, 480), f2: rnd(500, 900), g: 0.08, a: 0.015 })), dots(2, (t) => bird(t, rnd(2200, 3000), 1))]], // waterfalls
  amb2: [0.026, () => [bed(480, 0.5, 0.6, 'b'), bed(4200, 0.08, 0.6, 'b', 0.33, 0.5), many(6, (i) => [M({ t: i + 0.05, f: 210, r: HOLLOW, k: 0.09, g: 0.12 }), M({ t: i + 0.55, f: 300, r: HOLLOW, k: 0.07, g: 0.07 })]), dots(3, (t) => N({ t, d: 0.8, f: 3400, f2: 4600, q: 0.7, g: 0.14, a: 0.2 }))]], // wooden wheels and steam
  amb3: [0.02, () => [bed(520, 0.45, 0.6, 'b', 0.33, 0.3), dots(10, (t) => many(5, (i) => T({ t: t + i * 0.045, d: 0.03, f: 4150, g: 0.05, a: 0.006, c: 1 }))), dots(2, (t) => chime(t, 86 + penta(rnd(6) | 0), 1.2, 0.05))]], // evening: crickets, wind bells
  wind: [0.2, () => [bed(1100, 1, 0.5, 'b', 0.5, 0.35), bed(420, 0.6), bed(2600, 0.12, 4, 'b', 0.83, 0.3)]],
  flap: [0.2, () => [dots(44, (t) => N({ t, d: rnd(0.05, 0.11), f: rnd(260, 620), q: 0.8, g: rnd(0.3, 1), a: 0.012, c: 1.6 })), dots(20, (t) => N({ t, d: 0.03, f: rnd(1200, 2200), g: rnd(0.1, 0.3), a: 0.004 })), bed(500, 0.2)]],
  hum: [0.18, () => [T({ d: LEN + 0.5, f: 132, g: 0.5, h: [1, 0.55, 0.32, 0.22, 0.12, 0.08], c: 0, a: 0.001, vib: 0.006, vr: 7 }), T({ d: LEN + 0.5, f: 198.5, g: 0.16, h: [1, 0.4, 0.2], c: 0, a: 0.001 }), bed(900, 0.3, 1.2, 'b', 11, 0.5), many(36, (i) => M({ t: 0.02 + i / 6, f: rnd(330, 370), r: [1, 2.1, 3.3], k: 0.07, g: rnd(0.25, 0.4) }))]],
  scrape: [0.2, () => [bed(1500, 0.8, 0.7, 'b', 17, 0.5), bed(420, 0.4), dots(90, (t) => N({ t, d: rnd(0.01, 0.03), f: rnd(1200, 3800), g: rnd(0.2, 0.9), c: 2.6 }))]],
  swish: [0.17, () => [bed(2700, 0.8, 0.6, 'b', 9, 0.5), bed(500, 0.4, 0.8, 'b'), dots(70, (t) => N({ t, d: rnd(0.02, 0.05), f: rnd(2600, 5200), g: rnd(0.15, 0.6), a: 0.004 }))]],
  steam: [0.18, () => [bed(3600, 0.8, 0.5, 'b', 5, 0.35), bed(300, 0.8, 0.7, 'l', 7, 0.3), bed(1300, 0.3, 0.7, 'b', 3, 0.5)]],
};

/* ---------- instruments: baked at a few pitches, resampled in between ---------- */
// a plucked string: the shape the finger pulls it into runs round in a loop the length of one wave, loses its edge, and a wooden body sings along
const pluck = ({ d, bright, ring, pick, pos = 0.17, body = [210, 430, 810], wood = 0.5, twin = 0.0011, loss = 6 }) => (f) => {
  const out = new Float32Array((d * SR) | 0);
  const strike = (ff) => {
    const w = TAU * ff / SR, q = Math.min(0.25, loss / (ff * 4.34 * w * w)), s = 0.5 - Math.sqrt(0.25 - q); // how much of its neighbour every point takes: high strings must not go dull at once
    const n = Math.round(SR / ff + s), l = new Float32Array(n), rho = Math.pow(10, -3 / (ff * ring * Math.sqrt(220 / ff)));
    for (let h = 1; h < n / 2 && h * ff < SR * 0.42; h++) { const a = (0.12 + Math.abs(Math.sin(Math.PI * h * pos))) * Math.pow(h, -0.7) * Math.exp(-h * ff / bright), p = rnd(0.7); for (let i = 0; i < n; i++) l[i] += a * Math.sin(TAU * h * i / n + p); }
    let m = 0, j = 0; for (const v of l) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) l[i] = l[i] / m + rnd(-0.05, 0.05);
    for (let i = 0; i < out.length; i++) { const v = l[j], k = j + 1 === n ? 0 : j + 1; out[i] = v * Math.min(1, i / 30); l[j] = rho * (v + (l[k] - v) * s); j = k; }
    return SR / (n - s) / ff; // the loop is a whole number of samples: this is how far off that is
  };
  const real = f * strike(f); if (twin) { const o = out.slice(); const e = Math.min(o.length, ((o.length - 2) / (1 + twin)) | 0); for (let i = 60; i < e; i++) { const x = (i - 60) * (1 + twin), k = x | 0; out[i] += 0.42 * (o[k] + (o[k + 1] - o[k]) * (x - k)); } } // a second string, a hair sharper, beats softly against the first
  const F = body.map((b, i) => { const q = svf(); q.set(b, 3.5 + i); return q; }), dry = out.slice(); for (let i = 0; i < out.length; i++) { let x = 0; for (const q of F) x += q.run(dry[i]); out[i] = dry[i] + x * wood; }
  N({ d: 0.012, f: 2600, g: pick, c: 3 })(out); N({ d: 0.03, f: 380, q: 1.5, g: pick * 0.8, c: 3 })(out);
  return [[out], real]; // the real pitch, so playing it back can correct it exactly
};
const zither = (d = 2.6) => pluck({ d, bright: 5600, ring: 3.6, pick: 0.2 });
// a bamboo flute: a breath that becomes a tone, and trembles only when it is held
const flute = (f) => { const D = 2.8, b = new Float32Array(D * SR), hi = clamp((f - 440) / 900, 0, 1), h = [1, 0.4 - hi * 0.2, 0.2 - hi * 0.13, 0.075 - hi * 0.05, 0.04 - hi * 0.03]; let wob = 0;
  run(b, 0, D, 0.055, 0.2, () => { let p = 0; return (i) => { const t = i / SR, v = clamp((t - 0.28) * 2.2, 0, 1), on = Math.exp(-t * 28); if (!(i & 63)) wob += (rnd(-1, 1) - wob) * 0.05; const l = sin(4.9 * t + 0.1 * sin(0.7 * t));
    p += f * (1 - 0.02 * on + 0.0062 * v * l + 0.0016 * wob) / SR; let s = 0; for (let j = 0; j < h.length; j++) s += h[j] * (j ? 1 - on * 0.7 : 1) * sin(p * (j + 1)); return s * (1 + 0.13 * v * l + 0.05 * wob) * 0.5; }; });
  N({ d: D, f, q: 5, g: 0.16, a: 0.04, c: 0.3 })(b); N({ d: D, f: f * 2.02, q: 2.2, g: 0.07, a: 0.05, c: 0.3 })(b); N({ d: D, f: 4200, q: 0.7, g: 0.02, a: 0.05, c: 0.3 })(b); N({ d: 0.09, f: f * 1.5, q: 1.2, g: 0.32, a: 0.012 })(b); return [[b], f]; };
// one wave of a bowed string: all its harmonics, coloured by the box
const bowed = (f, box, roll) => { const w = new Float32Array(2049), top = Math.min(48, (SR * 0.42 / f) | 0); for (let h = 1; h <= top; h++) { const q = h * f; let a = 1 / h; for (const [c, g, bw] of box) a *= 1 + g * Math.exp(-(((q - c) / bw) ** 2)); a /= 1 + (q / roll) ** 2.4; const p = h * h * 0.37; for (let i = 0; i < 2049; i++) w[i] += a * Math.sin(TAU * (h * i / 2048 + p)); } let m = 0; for (const v of w) m = Math.max(m, Math.abs(v)); for (let i = 0; i < 2049; i++) w[i] /= m; return w; };
const rd = (w, p) => { const x = (p - Math.floor(p)) * 2048, i = x | 0; return w[i] + (w[i + 1] - w[i]) * (x - i); };
const strings = (f) => { const D = 3.6, n = (D * SR) | 0, L = new Float32Array(n), R = new Float32Array(n), w = bowed(f, [[290, 0.5, 90], [520, 0.7, 160], [1100, 0.5, 350]], 1700); // eight players
  for (let v = 0; v < 8; v++) { const det = 1 + (v - 3.5) * 0.0021 + rnd(-0.0006, 0.0006), vr = rnd(4.5, 5.7), p0 = rnd(), pan = v / 7, gl = Math.sqrt(1 - pan * 0.85), gr = Math.sqrt(0.15 + pan * 0.85); let p = rnd(), dr = 0; for (let i = 0; i < n; i++) { if (!(i & 255)) dr += (rnd(-1, 1) - dr) * 0.06; p += f * det * (1 + 0.0035 * sin(vr * i / SR + p0) + 0.0015 * dr) / SR; const s = rd(w, p) * 0.2 * (1 + dr * 0.12); L[i] += s * gl; R[i] += s * gr; } }
  for (const b of [L, R]) N({ d: D, f: 2600, q: 0.7, g: 0.012, c: 0 })(b); return [[L, R], f]; };
const fiddle = (f) => { const D = 2.8, b = new Float32Array(D * SR), w = bowed(f, [[620, 1.6, 170], [1350, 1.8, 260], [2700, 1.6, 420]], 3400); // two strings and a small box: it sings through the nose
  run(b, 0, D, 0.09, 0.15, () => { let p = 0; return (i) => { const t = i / SR, v = clamp((t - 0.22) * 2.6, 0, 1), l = sin(5.4 * t); p += f * (1 - 0.018 * Math.exp(-t * 16) + 0.0105 * v * l) / SR; return rd(w, p) * (1 + 0.1 * v * l) * 0.6; }; }); N({ d: D, f: 3000, q: 0.8, g: 0.02, a: 0.05, c: 0.2 })(b); N({ d: 0.08, f: 1500, q: 0.8, g: 0.12, a: 0.02 })(b); return [[b], f]; };
const ring = (f) => { const b = new Float32Array(2.2 * SR); chime(0, 69 + 12 * Math.log2(f / 440), 1.9, 0.5).flat(9).forEach((l) => l(b)); return [[b], f]; };
const INS = { // [loudness, base notes, maker]
  gz: [0.5, [38, 45, 50, 55, 60, 65, 70, 75, 80, 86], zither()], pp: [0.46, [62, 68, 74, 80, 86], pluck({ d: 1.2, bright: 5200, ring: 2.6, pick: 0.2, pos: 0.1, body: [330, 640, 1250], twin: 0, loss: 9 })],
  bs: [0.6, [31, 38, 45], pluck({ d: 1.9, bright: 800, ring: 1.6, pick: 0.06, pos: 0.25, body: [95, 180, 300], wood: 0.7, twin: 0 })],
  fl: [0.4, [69, 74, 79, 84, 89], flute], st: [0.34, [52, 58, 64, 70, 76], strings], eh: [0.36, [66, 72, 78, 84], fiddle], bl: [0.36, [74, 82, 90, 98], ring],
};

/* ---------- the tune: 16 characters = one bar, digits are steps of the D pentatonic scale (0 = d, 5 = the d above), - holds, . rests ---------- */
const HOME = ['5-----6-7-------', '6---5-4-3-------', '4---5-6-7---8---', '7-------6---5-6-', '7---6-5-4-------', '3---4-5-6-5-----', '6-----5-4---5---', '6-------........'];
const HOME2 = ['5-----6-7-------', '8---7-6-5---6---', '7-----6-5---4---', '3-------..3-4-5-', '7---6-5-6---7---', '8-----7-6---5---', '4---5-6-5---4---', '5-----------....'];
const ROAD = ['9---8-7-8-------', '7---6-5-4---5---', '7---8-9-8---7---', '6-----------....', '9---a-9-8-7-----', '9---8-7-6-5-----', '6---7-8-6-5-4---', '6---7---8-------'];
const ANSWER = ['........4-5-7-6-', '5-------..4-3-2-', '........5-7-9-8-', '..4-3-4-6-------', '........5-6-7---', '4-------..3-4-5-', '........8---6---', '4-------6-------'];
const SKY = ['..7-6-5-7-------', '..8-7-6-8-------', '..9-8-7-9-------', 'a-------9---8---', '..7-6-5-7-------', '..8-7-6-8---9---', 'a-----9-8---7---', '6-------........'];
const JOY = ['5-6-7---8---9---', 'a-----------....'], CALM = ['5-------4---3---', '1-----------....', '5---6---4-------', '3-----------....'];
// chords: bass, the four notes of the strings, the notes the zither walks over
const CH = {
  D: [38, [57, 62, 66, 69], [50, 57, 62, 64, 66, 69, 74, 76]], A: [37, [57, 61, 64, 69], [49, 57, 61, 64, 69, 71, 73, 76]], b: [35, [57, 62, 66, 71], [47, 54, 59, 62, 66, 69, 74, 78]], f: [42, [57, 61, 64, 69], [42, 54, 57, 61, 64, 66, 69, 73]],
  G: [43, [59, 62, 66, 69], [43, 50, 59, 62, 66, 69, 71, 74]], d: [42, [57, 62, 66, 69], [42, 54, 57, 62, 66, 69, 74, 78]], e: [40, [59, 62, 64, 67], [40, 52, 59, 62, 64, 67, 71, 74]], s: [45, [57, 62, 64, 69], [45, 52, 57, 62, 64, 69, 74, 76]],
};
const WALK = [['0.......4...3...', '0...2.......5...'], ['0...2.4...3.5...', '0...3.5...4.2...'], ['0.2.4.5.3.5.4.2.', '0.3.4.6.5.4.3.2.'], ['0.2342.50.23465.', '0.3453.60.45675.']]; // the zither, quiet -> full
const LIGHT = [{ d_fr: '8.........5.....', d_sh: '....3.......3...' }, { d_fr: '8.....5...6.....', d_sh: '..3.4.3...3.4.32', d_wd: '....4.......5...' }, { d_fr: '8..4..6...5.4...', d_sh: '3.4.5.4.3.4.5.43', d_wd: '....5..3....5..4', d_tap: '..........3..4..' }];
const BIG = { d_ta: '9.....4...7.....', d_tap: '....5...3...5.35' }, TURN = { d_ta: '9.......7...7.8.', d_fr: '....5.6...6.6.78' };
const LOW = ['r...............', 'r.........f.....', 'r.....f...o...f.'];
// parts of the piece: [melody, who sings it, the second voice, who, chords]
const PART = {
  I: [null, '', null, '', 'DG'], A: [HOME, 'gz', null, '', 'DAbfGdes'], A2: [HOME2, 'fl', HOME2, 'pp-', 'DAbfGdsD'], B: [ROAD, 'gz', ANSWER, 'fl', 'bGDAbGes'], B2: [ROAD, 'fl', ROAD, 'eh-', 'bGDAbGes'],
  C: [SKY, 'eh', ANSWER, 'gz', 'GAfbGAbs'], A3: [HOME, 'fl', HOME, 'gz-', 'DAbfGdes'], W: [JOY, 'fl', JOY, 'gz', 'GD'], L: [CALM, 'eh-', null, '', 'bGes'],
};
const MODE = { // beats a minute, parts, the part it goes back to, key, how full when nobody tells
  menu: [84, ['I', 'A', 'A2', 'C'], 1, 0, 0.42], race: [100, ['I', 'A', 'A2', 'B', 'C', 'A3', 'B2'], 1, 0, 0.5], final: [110, ['B2', 'A3', 'B2', 'C'], 0, 2, 0.85], win: [104, ['W', 'A3', 'A2', 'C'], 1, 0, 0.8], lose: [76, ['L', 'A'], 0, -2, 0.3],
};
const KEYS = [0, 2, -3, -5, 0, 2]; // each place its own key
// the players: [place left..right, how much hall, loudness(fullness 0..1)]
const BAND = [
  [0.12, 0.16, f => ramp(f, 0.3, 0.55)], [-0.24, 0.3, f => 0.62 + 0.3 * f], [0, 0.05, f => ramp(f, 0.14, 0.4)], [0.16, 0.42, f => 0.12 + 0.88 * ramp(f, 0.16, 0.42)],
  [0, 0.45, f => 0.5 + 0.5 * f], [-0.12, 0.34, f => ramp(f, 0.5, 0.75)], [0, 0.2, f => ramp(f, 0.62, 0.88)], [0.34, 0.6, f => 0.3 + 0.7 * f],
], LIGHTS = 0, ZITHER = 1, BASS = 2, LEAD = 3, PAD = 4, SECOND = 5, DRUMS = 6, BELLS = 7;

// the echo of an open pavilion: some early walls, then a soft tail that gets darker
const HALL = () => many(2, (c) => {
  const n = (2.1 * SR) | 0, d = new Float32Array(n), p = (0.016 * SR) | 0; let l = 0, l2 = 0;
  for (let i = p; i < n; i++) { const t = (i - p) / SR, k = 0.7 * Math.exp(-t * 2.2) + 0.06; l += (rnd(-1, 1) - l) * k; l2 += (l - l2) * 0.016; d[i] = (l - l2) * Math.exp(-t * 3.1) * Math.min(1, t * 60) * Math.min(1, (n - i) / 2000); }
  for (const [t, g] of [[0.011, 0.5], [0.019, -0.4], [0.027, 0.36], [0.041, -0.28], [0.058, 0.2]]) d[((t + c * 0.0033) * SR) | 0] += g * 0.5;
  return d;
});

/* ---------- the bakery: a job is a list of small steps; the last one makes it equally loud and hands it over ---------- */
const variants = (k) => S[k][3] || 1, all = Object.keys(S);
function bakery(done) {
  const todo = [], jobs = new Map();
  const store = (id, chans, level, fHz) => { // the loudest 40 ms decide, peaks stay under 0.97
    let pk = 0, rm = 0;
    for (const b of chans) { const w = 1280; for (let i = 0; i < b.length; i += w) { let s = 0; const e = Math.min(b.length, i + w); for (let j = i; j < e; j++) { const v = b[j]; s += v * v; if (v > pk) pk = v; else if (-v > pk) pk = -v; } s = Math.sqrt(s / w); if (s > rm) rm = s; } }
    const g = Math.min(level * 0.42 / (rm || 1), 0.97 / (pk || 1));
    for (const b of chans) { for (let i = 0; i < b.length; i++) b[i] *= g; }
    done(id, chans, fHz);
  };
  const tail = (b) => { const n = Math.min(b.length, 640); for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n; for (let i = 0; i < 16; i++) b[i] *= i / 16; };
  const add = (id, make) => { const j = { id, make, steps: null }; jobs.set(id, j); todo.push(j); };
  const stepJob = (j) => { if (!j.steps) j.steps = j.make(); j.steps.shift()(); if (!j.steps.length) { jobs.delete(j.id); return true; } return false; };
  const sound = (id, [lv, d, layers, , st]) => add(id, () => {
    const ch = many(st ? 2 : 1, () => new Float32Array((d * SR) | 0));
    return [...ch.flatMap((b) => [layers()].flat(9).map((l) => () => l(b))), () => { ch.forEach(tail); store(id, ch, lv); }];
  });
  const loop = (id, [lv, layers]) => add(id, () => {
    const n = LEN * SR, b = new Float32Array(n + SR / 2);
    return [...[layers()].flat(9).map((l) => () => l(b)), () => { // the overhang fades out over the start: no seam
      for (let i = 0; i < SR / 2; i++) { const x = i / (SR / 2); b[i] = b[i] * Math.sqrt(x) + b[n + i] * Math.sqrt(1 - x); }
      const o = b.slice(0, n); let s = 0; for (let i = 0; i < n; i++) s += o[i] * o[i]; s = lv / Math.sqrt(s / n); for (let i = 0; i < n; i++) o[i] = clamp(o[i] * s, -0.9, 0.9);
      done(id, [o]); }];
  });
  const addS = (k) => { for (let v = 0; v < variants(k); v++) sound(k + ':' + v, S[k]); }, notes = (l) => { for (const k of l) for (const m of INS[k][1]) add(k + m, () => [() => { const [ch, f] = INS[k][2](hz(m)); ch.forEach(tail); store(k + m, ch, INS[k][0], f); }]); };
  all.filter((k) => k.startsWith('ui_')).forEach(addS); notes(['gz', 'st']); add('hall', () => [() => done('hall', HALL())]); loop('amb0', LOOP.amb0);
  all.filter((k) => /^(st_|jump|land|coin|perfect|slide|dive|go$)/.test(k)).forEach(addS); loop('wind', LOOP.wind); notes(['bs', 'fl', 'bl']); all.filter((k) => k.startsWith('d_')).forEach(addS); notes(['pp', 'eh']);
  all.filter((k) => !jobs.has(k + ':0')).forEach(addS); for (const k in LOOP) if (!jobs.has(k)) loop(k, LOOP[k]);
  return { todo, jobs, step: stepJob };
}

export function createAudio(testCtx) {
  let ctx = null, timer = 0, bakeTimer = 0, bakeTimer2 = 0, dead = false, unlockAt = -1e9, sleepT = 0;
  let sfxV = 1, musV = 0.8, zoneK = -1, full = 0.4, fullAt = -9, energy = 0, coinT = -9, coinN = 0, goodT = -9, goodN = 0;
  let G = null; // graph
  const bufs = new Map(), voices = [], notes = [], loops = new Map();
  const offline = !!testCtx && typeof OfflineAudioContext !== 'undefined' && testCtx instanceof OfflineAudioContext;

  /* ----- baking ----- */
  const got = (id, chans, f) => { if (dead || bufs.has(id)) return; bufs.set(id, { chans, f, buf: null }); jobs.delete(id); };
  const { todo, jobs, step: stepJob } = bakery(got);
  const slice = () => {
    bakeTimer = 0; const t = performance.now(), lim = M0 && !M0.ready ? 8 : 4;
    while (todo.length && performance.now() - t < lim) { if (!jobs.has(todo[0].id) || stepJob(todo[0])) todo.shift(); }
    if (todo.length && !dead) bakeTimer = setTimeout(slice, 14);
  };
  let worker = null;
  const bakeHere = () => { if (worker) worker.terminate(); worker = null; if (!dead && !bakeTimer) bakeTimer = setTimeout(slice, 0); };
  const bakeAway = () => {
    try {
      worker = new Worker(import.meta.url, { type: 'module', name: 'cloud-garden-audio' }); let last = performance.now();
      worker.onerror = (e) => { e.preventDefault?.(); bakeHere(); };
      worker.onmessage = ({ data }) => { last = performance.now(); if (data.end) { worker.terminate(); worker = null; if (jobs.size) bakeHere(); } else got(data.id, data.chans, data.f); };
      worker.postMessage('bake');
      const watch = () => { if (dead || !worker) return; if (performance.now() - last > 5000) bakeHere(); else bakeTimer2 = setTimeout(watch, 2000); }; bakeTimer2 = setTimeout(watch, 5500);
    } catch { bakeHere(); }
  };
  // not baked yet? small sounds are made on the spot, the long ones are skipped until they are there
  const heavy = (id) => Object.hasOwn(LOOP, id) || /^(hall|crowd|gong|finish|gem|check|lantern|respawn|st\d|eh)/.test(id);
  const need = (id, force) => { const j = jobs.get(id); if (j && (force || !heavy(id))) while (!stepJob(j)); return bufs.get(id); };
  const buffer = (id) => { const e = need(id); if (!e) return null; if (!e.buf) { e.buf = ctx.createBuffer(e.chans.length, e.chans[0].length, SR); e.chans.forEach((c, i) => e.buf.getChannelData(i).set(c)); e.chans = null; } return e; };

  /* ----- graph ----- */
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const glide = (p, v, tau = 0.05, t = ctx.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  const panner = (v, to) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = clamp(v, -1, 1); p.connect(to); return p; };
  const hall = () => { // the echo comes from the bakery too; until it is there the sounds are dry
    if (!G || G.hall.buffer || !need('hall')) return; const { chans } = bufs.get('hall'), r = ctx.sampleRate, n = (chans[0].length * r / SR) | 0, b = ctx.createBuffer(2, n, r);
    chans.forEach((c, k) => { const d = b.getChannelData(k), q = SR / r; for (let i = 0; i < n - 2; i++) { const x = i * q, y = x | 0; d[i] = c[y] + (c[y + 1] - c[y]) * (x - y); } }); G.hall.buffer = b; bufs.get('hall').chans = null;
  };
  const build = () => {
    const clip = ctx.createWaveShaper(), cv = new Float32Array(2049); // soft ceiling: straight up to 0.7, never past 0.96
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); }
    clip.curve = cv; clip.connect(ctx.destination);
    const comp = (th, ratio, at, re, knee, to) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.attack.value = at; c.release.value = re; c.knee.value = knee; c.connect(to); return c; };
    const out = gain(1, clip), lim = comp(-7, 20, 0.001, 0.09, 3, out), glue = comp(-18, 2, 0.012, 0.25, 14, gain(0.86, lim));
    G = { out, sfx: gain(sfxV, glue), mus: gain(musV, glue), amb: gain(sfxV, glue) }; const eq = (type, f, g, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; b.connect(to); return b; }; G.duck = gain(0.86, eq('peaking', 400, -2.5, 0.8, eq('highshelf', 2300, 5.5, 0.7, G.mus))); // less wool, more air
    G.hall = ctx.createConvolver(); G.hall.connect(gain(1.5, glue)); G.sfxWet = gain(sfxV, G.hall); G.musOut = gain(musV, G.hall); G.musWet = gain(1, G.musOut); // both follow their own volume
    const dl = ctx.createDelay(1), dl2 = ctx.createDelay(1), fb = gain(0.3), ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2400; G.echo = gain(1, ef); ef.connect(dl); dl.connect(dl2); dl2.connect(fb); fb.connect(dl); dl.connect(panner(-0.6, G.duck)); dl2.connect(panner(0.6, gain(0.7, G.duck))); G.dl = [dl, dl2];
    G.grp = BAND.map(([p, wet], i) => { const g = gain(0), o = panner(p, G.duck); g.connect(o); g.connect(gain(wet, G.musWet)); if (i === ZITHER || i === BELLS || i === LEAD) g.connect(gain(i === BELLS ? 0.22 : 0.09, G.echo)); return g; });
  };

  /* ----- sounds that happen once ----- */
  const start = (id, level, rate, pan, cut, dly, wet) => {
    const e = buffer(id); if (!e) return null;
    const t = ctx.currentTime + dly, s = ctx.createBufferSource(), g = gain(level, panner(pan, G.sfx)); s.buffer = e.buf; s.playbackRate.value = rate; if (wet > 0.01) g.connect(gain(wet, G.sfxWet));
    if (cut < 14000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3; s.connect(f); f.connect(g); } else s.connect(g);
    const v = { s, g, t0: t, dur: e.buf.duration / rate, level };
    s.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); g.disconnect(); };
    s.start(t); voices.push(v); return v;
  };
  const loud = (v, t) => v.level * Math.exp(-3 * Math.max(0, t - v.t0) / v.dur);
  const steal = (v) => { const t = ctx.currentTime; voices.splice(voices.indexOf(v), 1); v.g.gain.setTargetAtTime(0, t, 0.012); try { v.s.stop(t + 0.08); } catch { /* already over */ } };
  const awake = () => ctx && G && (offline || ctx.state === 'running' || performance.now() - unlockAt < 400);
  const fire = (key, name, o) => {
    if (!awake() || sfxV <= 0) return;
    const { vol, pan, pitch, dist } = o || {}, d = Math.max(0, num(dist, 0)), t = ctx.currentTime;
    const level = clamp(num(vol, 1), 0, 1.5) / (1 + (d / 8) ** 1.7) * rnd(0.88, 1); if (level < 0.012) return;
    const same = voices.filter((v) => v.key === key), quiet = (l) => l.reduce((a, b) => (loud(b, t) < loud(a, t) ? b : a));
    const max = key === 'step' ? 4 : S[name][1] > 2 ? 2 : 4;
    if (same.some((v) => t - v.t0 < 0.02 && v.level >= level)) return; // twice in the same frame: one sound is enough
    for (const l of [same.length >= max ? same : null, voices.length >= 22 ? voices : null]) { if (!l) continue; const q = quiet(l); if (!voices.includes(q)) continue; if (loud(q, t) > level) return; steal(q); }
    let r = clamp(num(pitch, 1), 0.25, 4) * (/^(gong|go|finish|gem|check|lantern|perfect|coin|ui|count|respawn)/.test(name) ? 1 : rnd(0.94, 1.06));
    if (name === 'coin') { coinN = t - coinT < 1.6 ? Math.min(coinN + 1, 10) : 0; coinT = t; r *= Math.pow(2, (penta(coinN) - 5) / 12); } // a row of coins climbs, after a pause it starts again
    if (name === 'perfect') { goodN = t - goodT < 6 ? Math.min(goodN + 1, 5) : 0; goodT = t; r *= Math.pow(2, penta(goodN) / 12); }
    const v = start(name + ':' + ((rnd(variants(name))) | 0), level, r, num(pan, 0), d > 2 ? Math.max(500, 17000 * Math.exp(-d / 13)) : 2e4, 0, (S[name][5] || 0.04) * (1 + Math.min(1, d / 12)));
    if (v) v.key = key;
    if (/^(gong|go|finish|gem|check|lantern)$/.test(name) && level > 0.3) { const p = G.duck.gain, l = name === 'gem' || name === 'finish'; p.cancelScheduledValues(t); p.setTargetAtTime(l ? 0.27 : 0.52, t, 0.05); p.setTargetAtTime(0.86, t + (l ? 2 : 0.7), 0.7); } // the music steps back
  };

  /* ----- sounds that go on: hold(name, how loud, speed, cut); at 0 it fades and stops ----- */
  const hold = (name, v, rate = 1, cut = 0, tau = 0.08) => {
    let l = loops.get(name); if (!l) { if (v < 0.01) return; if (!awake()) return; const e = buffer(name); if (!e) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0, G.amb); f.type = 'lowpass'; f.frequency.value = cut || 15000; f.Q.value = 0.5; s.buffer = e.buf; s.loop = true; s.connect(f); f.connect(g); if (name === 'hum' || name === 'flap') g.connect(gain(0.12, G.sfxWet)); s.start(ctx.currentTime, rnd(LEN)); loops.set(name, l = { s, f, g, v: -1, r: 0, c: 0, off: 0 }); }
    const t = ctx.currentTime; if (Math.abs(v - l.v) > 0.015 || (v === 0 && l.v)) { l.v = v; glide(l.g.gain, v, tau); } if (Math.abs(rate - l.r) > 0.01) { l.r = rate; glide(l.s.playbackRate, rate, 0.1); } if (cut && Math.abs(cut - l.c) > 40) { l.c = cut; glide(l.f.frequency, cut, 0.12); }
    if (v < 0.01) { l.off ||= t; if (t - l.off > tau * 6 + 0.6) { try { l.s.stop(); } catch { /* over */ } l.g.disconnect(); loops.delete(name); } } else l.off = 0; // silent loops cost nothing
  };

  /* ----- music: it looks half a second ahead and writes one sixteenth at a time ----- */
  let M0 = null; // { mode, bpm, form, back, tr, si (part), bar, st (sixteenth), at, ready, next, z (key of the place), f (how full, for this bar) }
  const mk = (mode) => { const [bpm, form, back, tr, f] = MODE[mode]; return { mode, bpm, form, back, tr, f0: f, f, si: 0, bar: 0, st: 0, at: 0, ready: false, next: null, z: 0 }; };
  const emit = (id, t, vol, rate, group, len = 0, { bend = 0, up = 0, off = 0.06 } = NONE) => {
    if (musV <= 0 || vol <= 0.008) return;
    const e = buffer(id); if (!e) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e.buf;
    const r = e.f ? rate / e.f : rate; if (bend) { s.playbackRate.setValueAtTime(r * bend, t); s.playbackRate.setValueAtTime(r * bend, t + 0.03); s.playbackRate.linearRampToValueAtTime(r, t + 0.11); } else s.playbackRate.setValueAtTime(r, t);
    if (up) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + up); } else g.gain.setValueAtTime(vol, t); if (len) g.gain.setTargetAtTime(0, t + Math.max(len, up), off);
    s.connect(g); g.connect(G.grp[group]); s.start(t); if (len) s.stop(t + len + off * 7);
    const n = { s, g, t }; notes.push(n); s.onended = () => { const i = notes.indexOf(n); if (i >= 0) notes.splice(i, 1); g.disconnect(); };
  }, NONE = {};
  const open = (g, f) => BAND[g][2](f) > 0.03; // who does not play, costs nothing
  const beatOn = (k, t, vol, grp, rate = 1) => emit(k + ':' + (rnd(variants(k)) | 0), t + rnd(0.007), vol * rnd(0.82, 1.05), rate * rnd(0.985, 1.015), grp);
  const note = (ins, midi, t, vol, len, grp, o) => { const bs = INS[ins][1]; let b = bs[0]; for (const x of bs) if (Math.abs(x - midi) < Math.abs(b - midi)) b = x; emit(ins + b, t, vol * rnd(0.88, 1.04), hz(midi), grp, len, o); };
  const LOUD = { gz: 0.95, pp: 0.6, fl: 0.6, eh: 0.5, st: 1, bs: 1, bl: 0.5 };
  const sing = (who, row, st, t, six, key, grp, vol) => { // one voice of the melody
    const c = row[st]; if (c === '.' || c === '-') return; let n = 1; while (row[st + n] === '-') n++;
    const ins = who.slice(0, 2), deg = parseInt(c, 36), oct = who[2] === '+' ? 12 : who[2] === '-' ? -12 : 0, mi = key + penta(deg) + oct + (ins === 'fl' && deg + oct / 12 * 5 < 3 ? 12 : 0), v = vol * LOUD[ins] * (st % 8 ? st % 4 ? 0.84 : 0.92 : 1), len = six * n;
    if (ins === 'fl') { const g = n >= 6 && rnd() < 0.4 ? 0.075 : 0; if (g) note('fl', key + penta(deg + 1) + oct, t, v * 0.7, g, grp, { off: 0.02 }); note('fl', mi, t + g, v, len * 0.94 - g, grp, { bend: n > 3 && rnd() < 0.5 ? 0.965 : 0, up: g ? 0.02 : 0, off: 0.07 }); }
    else if (ins === 'eh') note('eh', mi, t, v, len * 0.98, grp, { bend: n > 2 ? 0.95 : 0.985, up: 0.05, off: 0.09 });
    else { note(ins, mi, t, v, Math.min(2.4, len + 0.7), grp, { bend: n >= 4 && rnd() < 0.35 ? 0.891 : 0, off: 0.25 }); if (ins === 'gz' && n >= 8) for (let q = 0; q < 5; q++) note('gz', mi + 12, t + six * 2 + q * six / 2, v * (0.12 + 0.05 * Math.sin(q)), 0.4, grp, { off: 0.1 }); }
  };
  const tick16 = (m, t) => {
    const [mel, who, mel2, who2, chords] = PART[m.form[m.si]], { bar, st } = m, six = 15 / m.bpm, L = chords.length, own = m.mode === 'race' || m.mode === 'final';
    if (!st) { m.f = own && ctx.currentTime - fullAt < 3 ? full : m.f0; if (!(bar & 3)) m.z = own ? KEYS[clamp(zoneK, 0, 5)] : 0; } // the key moves with the place, only at the start of a phrase
    const f = m.f, tr = m.tr + m.z, key = 62 + tr, [low, pad, walk] = CH[chords[bar]], last = bar === L - 1 && L > 2;
    if (!st) for (let i = 0; i < 4; i++) note('st', pad[i] + tr + (i === 3 && f > 0.7 ? 12 : 0), t, (i ? 0.27 : 0.32), six * 16.4, PAD, { up: 0.55, off: 0.38 }); // the strings breathe with every bar
    const wk = WALK[f < 0.28 ? 0 : f < 0.5 ? 1 : f < 0.8 ? 2 : 3][bar & 1][st], lead = who.startsWith('gz') && mel;
    if (wk !== '.') note('gz', walk[+wk] + tr, t + rnd(0.012), (st ? 0.3 : 0.42) * (lead ? 0.75 : 1), 1.5, ZITHER, { off: 0.3 });
    if (last && st === 13 && f > 0.3) for (let i = 0; i < 9; i++) note('gz', key - 12 + penta(i + (chords[0] === 'b' ? 3 : 1)), t + i * six * 3 / 9, 0.1 + i * 0.018, 0.9, ZITHER, { off: 0.2 }); // the hand over all the strings, into the next part
    if (open(BASS, f)) { const b = LOW[f < 0.45 ? 0 : f < 0.72 ? 1 : 2][st]; if (b !== '.') note('bs', low + tr + (low < 36 ? 12 : 0) + (b === 'o' ? 12 : b === 'f' ? 7 : 0), t, 0.5, six * (b === 'r' ? 9 : 4), BASS, { off: 0.12 }); }
    if (open(LIGHTS, f)) { const D = LIGHT[f < 0.45 ? 0 : f < 0.7 ? 1 : 2]; for (const d in D) { const c = +D[d][st]; if (c) beatOn(d, t, (c / 9) ** 1.3 * (d === 'd_fr' ? 0.8 : 0.62), LIGHTS, d === 'd_wd' && st > 8 ? 0.84 : 1); } }
    if (open(DRUMS, f)) { const D = last ? TURN : BIG; for (const d in D) { const c = +D[d][st]; if (c) beatOn(d, t, (c / 9) ** 1.4 * 0.8, DRUMS); } } if (last && !st && f > 0.45) emit('d_sw:0', t + six * 16 - 2.4, 0.5, 1, LIGHTS);
    if (mel) sing(who, mel[bar], st, t, six, key, LEAD, 0.9); if (mel2 && open(SECOND, f)) sing(who2, mel2[bar], st, t + 0.012, six, key, SECOND, 0.62);
    if (st === 6 && bar % 2 && rnd() < 0.35 + 0.5 * f) for (let i = 0; i < 3; i++) note('bl', walk[4 + i] + tr + 24 - (walk[4 + i] > 68 ? 12 : 0), t + i * six, 0.2 - i * 0.04, 0, BELLS);
  };
  const pump = (until) => {
    const m = M0; if (!m || !G) return; const now = ctx.currentTime;
    if (!m.ready) { if (!offline && [...jobs.keys()].some((id) => /^(gz|st\d)/.test(id))) return; m.ready = true; m.at = now + 0.08; echoTime(); mix(0.3); }
    while (M0.at < until) {
      const c = M0, six = 15 / c.bpm;
      if (!c.st && c.next) { const n = mk(c.next); n.ready = true; n.at = c.at; M0 = n; echoTime(); continue; }
      if (c.at > now + 0.004) tick16(c, c.at + (c.st & 1 ? six * 0.05 : 0)); // too late after a long hang: stay in time, leave the note out
      c.at += six;
      if (++c.st > 15) { c.st = 0; if (++c.bar >= PART[c.form[c.si]][4].length) { c.bar = 0; if (++c.si >= c.form.length) c.si = c.back; } }
    }
  };
  let mixT = -9; const mix = (tau = 0.7) => { if (!G) return; mixT = ctx.currentTime; const f = M0 && (M0.mode === 'race' || M0.mode === 'final') && mixT - fullAt < 3 ? full : M0 ? M0.f0 : 0.4; BAND.forEach((b, i) => glide(G.grp[i].gain, b[2](f), tau)); };
  const echoTime = () => G.dl.forEach((d) => glide(d.delayTime, 45 / M0.bpm, 0.02)); // three sixteenths
  const hush = (f) => { const t = ctx.currentTime; for (const n of [...notes]) { if (n.t > t) { n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(0, t); } else { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, f); } try { n.s.stop(Math.max(n.t, t) + f * 6); } catch { /* over */ } } };
  const beat = () => { if (!ctx || ctx.state !== 'running') return; hall(); pump(ctx.currentTime + 0.5); if (ctx.currentTime - mixT > 0.3) mix(); ambient(); calm(); };

  /* ----- the place you are in ----- */
  const ambient = () => { const own = !M0 || M0.mode === 'race' || M0.mode === 'final', k = zoneK < 0 ? 0 : zoneK % 4; for (let i = 0; i < 4; i++) hold('amb' + i, i === k ? (own ? 1 : 0.7) : 0, 1, 0, 1.2); };
  const boot = () => { if (G || dead) return; build(); timer = offline ? 0 : setInterval(beat, 60); beat(); };

  /* ----- everything the runner does ----- */
  const HITS = { go: 0.1, jump: 0.02, jump2: 0.05, dive: 0.07, perfect: 0.16, wall: 0.12, rail: 0.14, lift: 0.1, bounce: 0.08, glide: 0.05, coin: 0.035, lantern: 0.2, gem: 0.4, check: 0.25, smash: 0.12, letgo: 0.08 };
  const U = { walk: 0, side: 1, railT: 0, still: 0, foot: -9, was: false, near: 0, nearT: 0, p: null };
  const calm = () => { if (ctx.currentTime - fullAt > 0.4) for (const k of ['wind', 'flap', 'hum', 'scrape', 'swish', 'steam']) if (loops.has(k)) hold(k, 0); }; // nobody runs any more (finish, menu): all of it dies away
  const blow = (w) => hold('wind', w && 0.02 + 0.62 * w ** 1.5, 0.8 + 0.5 * w, 900 + 6000 * w, 0.18);
  const flow = (p, dt = 0.016) => {
    if (!p || !G) return; U.p = p; const t = ctx.currentTime, sp = Math.hypot(p.vx || 0, p.vz || 0), dead2 = p.dead > 0, g = p.ground, C = place.C;
    // steps, unless somebody else calls step()
    if (g && !p.rail && !(p.slide > 0) && !dead2 && sp > 1.2) { U.walk += sp * dt; const len = 0.95 + Math.min(sp, 10) * 0.085; if (U.walk > len) { U.walk = 0; U.side = -U.side; if (t - U.foot > 2) stepOn(floorAt(p), { vol: clamp(0.35 + sp * 0.065, 0.3, 1), pan: U.side * 0.07 }); } } else if (!g) U.walk = 0.5;
    const fall = Math.max(0, -(p.vy || 0) - 5), w = dead2 ? 0 : clamp((Math.max(sp - 5, p.glide ? 4 : 0) + fall * 0.7) / 14, 0, 1);
    blow(w); // a breath when you run, a real wind when you fly
    hold('flap', p.glide && !dead2 ? clamp(0.18 + sp * 0.014, 0, 0.34) : 0, 0.85 + sp * 0.025, 0, 0.09);
    if (p.rail && !dead2) U.railT += dt; else U.railT = 0; hold('hum', U.railT ? 0.3 : 0, 0.8 + clamp(sp / 26, 0, 0.6) + Math.min(U.railT, 4) * 0.11, 0, 0.06); // it sings higher the longer you ride
    const sl = g && p.slide > 0 && sp > 2 && !dead2, soft = sl && floorAt(p) === 'grass'; hold('scrape', p.sinking && !dead2 ? 0.26 : sl && !soft ? 0.36 : 0, p.sinking ? 0.85 : 0.8 + sp * 0.03, p.sinking ? 3200 : 5200, 0.05); hold('swish', soft ? 0.42 : 0, 0.8 + sp * 0.03, 0, 0.05);
    if ((U.nearT -= dt) < 0) { U.nearT = 0.2; U.near = 0; if (C?.lifts) for (const l of C.lifts) { const d = Math.hypot(l.x - p.x, l.z - p.z), y = Math.max(0, l.y0 - p.y, p.y - l.y1); U.near = Math.max(U.near, 1 / (1 + ((Math.max(0, d - l.r) + y) / 3.2) ** 2)); } } hold('steam', U.near > 0.03 ? U.near * 0.4 : 0, p.lift ? 1.2 : 1, 0, 0.25);
    // how full the music is: speed, what you just did, how far you are; less when you stand still
    U.still = sp < 0.6 && g ? U.still + dt : 0; energy = Math.max(0, energy - dt * 0.055);
    const f = C?.finish, far = f && C.checkpoints?.[0] ? clamp((p.z - C.checkpoints[0].z) / (f.z - C.checkpoints[0].z || -1), 0, 1) : 0, want = U.still > 1.5 ? 0.16 : 0.24 + 0.3 * clamp(sp / 9, 0, 1) + 0.34 * energy + 0.16 * far;
    if (t - fullAt > 3) full = Math.min(full, 0.35); full += (clamp(want, 0, 1) - full) * (1 - Math.exp(-dt / (want > full ? 1.1 : 3))); fullAt = t;
  };
  const stepOn = (k, o) => fire('step', Object.hasOwn(S, 'st_' + k) ? 'st_' + k : 'st_stone', o);
  const VOL = { jump: 0.9, touch: 0.8 };
  const on = (e, p, o) => {
    const ev = typeof e === 'string' ? NONE : e, k = typeof e === 'string' ? e : e.type; if (HITS[k]) energy = Math.min(1, energy + HITS[k]); const at = (v, q) => ({ ...o, vol: num(o?.vol, 1) * v, ...q });
    switch (k) {
      case 'jump': fire('jump', ev.k === 'long' || ev.k === 'spring' ? 'jump_long' : 'jump', at(1)); break;
      case 'land': { const v = -num(ev.v, -10), fl = ev.look && floorKind(ev.look) !== 'grass' ? floorKind(ev.look) : p ? floorAt(p, ev.look) : floorKind(ev.look || 'grass'); U.walk = 0.3; if (v < 4) { stepOn(fl, at(0.9)); break; } fire('land', 'land_' + fl, at(clamp(0.28 + v * 0.045, 0.35, 1.1))); if (v > 14.5) fire('big', 'land_big', at(clamp((v - 10) / 10, 0.4, 1))); break; }
      case 'smash': { const s = place.C?.solids?.[ev.s]; fire('smash', /jar|pot|vase/.test(s?.look || '') ? 'smash_jar' : 'smash', at(1)); break; }
      case 'hit': fire('hit', 'hit', at(1)); fire('yelp', 'yelp', at(0.8)); break;
      case 'emote': fire('emote', ev.k === 'laugh' ? 'laugh' : 'emote', at(1)); break;
      case 'swept': fire('splash', 'splash', at(1)); break; case 'shieldbreak': fire('smash', 'smash_jar', at(0.7)); break; case 'claim': break;
      default: if (Object.hasOwn(S, k) && !/^(d|st)_/.test(k)) fire(k, k, at(VOL[k] ?? 1));
    }
  };

  const api = {
    unlock() {
      if (dead) return;
      if (!ctx) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch { try { ctx = new C(); } catch { ctx = null; return; } } }
      if (ctx.state !== 'running') { unlockAt = performance.now(); boot(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(); } // iOS wants a sound in the tap itself
      api.resume();
    },
    set({ sfx, music } = {}) {
      sfxV = clamp(num(sfx, sfxV), 0, 1); musV = clamp(num(music, musV), 0, 1);
      if (G) { glide(G.sfx.gain, sfxV); glide(G.amb.gain, sfxV); glide(G.sfxWet.gain, sfxV); glide(G.mus.gain, musV); glide(G.musOut.gain, musV); }
    },
    play(name, o) { const n = Object.hasOwn(S, name) ? name : Object.hasOwn(S, 'ui_' + name) ? 'ui_' + name : ''; if (n && !/^(d|st)_/.test(n)) fire(n, n, o); else if (name === 'land') on(name, null, o); },
    on, flow,
    step(surface, o) { if (G) U.foot = ctx.currentTime; U.side = -U.side; stepOn(U.p ? floorAt(U.p, surface) : floorKind(surface), { pan: U.side * 0.07, ...o }); },
    music(mode) {
      const m = Object.hasOwn(MODE, mode ?? '') ? mode : null; if ((M0 && !M0.next ? M0.mode : M0 && M0.next) === m || (!M0 && !m)) return;
      if (M0 && M0.ready && (m === 'final' || m === 'race') && M0.mode !== 'win' && M0.mode !== 'lose') { M0.next = m; return; } // from the menu into the game and into the last stretch: on the next bar
      if (G) hush(m ? 0.12 : 0.3);
      M0 = m ? mk(m) : null; if (G) beat();
    },
    zone(k) { zoneK = Number.isInteger(k) && k >= 0 && k < 24 ? k : -1; },
    wind(v) { if (!G) return; const w = clamp(num(v, 0), 0, 1); blow(w); if (!w) for (const k of ['flap', 'hum', 'scrape', 'swish', 'steam']) hold(k, 0); },
    suspend() { if (!ctx || offline || dead || sleepT) return; if (G) glide(G.out.gain, 0, 0.012); sleepT = setTimeout(() => { sleepT = 0; if (ctx) ctx.suspend().catch(() => {}); }, 60); },
    resume() { if (!ctx || dead) return; clearTimeout(sleepT); sleepT = 0; if (!offline && ctx.state !== 'running') ctx.resume().catch(() => {}); boot(); glide(G.out.gain, 1, 0.02); },
    close() { dead = true; clearInterval(timer); if (worker) worker.terminate(); worker = null; clearTimeout(bakeTimer); clearTimeout(bakeTimer2); clearTimeout(sleepT); if (ctx && ctx.close && !offline) ctx.close().catch(() => {}); ctx = G = M0 = null; bufs.clear(); jobs.clear(); loops.clear(); todo.length = 0; },
  };
  if (testCtx) { ctx = testCtx; api.test = { pump(t) { hall(); pump(t); if (ctx.currentTime - mixT > 0.3) mix(); ambient(); calm(); }, names: all, voices, notes, loops, note, groups: () => G.grp, bake() { const r = {}; for (const j of [...todo]) { const t = performance.now(); need(j.id, true); r[j.id] = performance.now() - t; } todo.length = 0; return r; }, state: () => M0, full: () => full, left: () => jobs.size }; boot(); }
  if (offline) bakeHere(); else bakeAway();
  return api;
}

if (typeof document === 'undefined' && globalThis.self?.name === 'cloud-garden-audio') self.onmessage = () => {
  const b = bakery((id, chans, f) => self.postMessage({ id, chans, f }, chans.map((c) => c.buffer)));
  for (const j of b.todo) while (!b.step(j));
  self.postMessage({ end: true });
};
