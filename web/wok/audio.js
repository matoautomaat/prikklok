// WOK WARS audio. Everything is synthesised: no sound files, no dependencies.
// Sounds and instrument notes are baked once into small mono buffers (layer by layer, a few ms per slice, starting
// at createAudio so it is done before the first race); playing one is then just a buffer source, a gain and a pan.
// The baking happens in a worker (this same file, see the bottom); without one, in small slices on the main thread.
const SR = 32000, TAU = Math.PI * 2;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const SIN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(TAU * i / 4096)), sin = (x) => SIN[((x - Math.floor(x)) * 4096) | 0]; // x in turns
const PULSE = Float32Array.from({ length: 4097 }, (_, i) => Math.pow(0.5 + 0.5 * Math.cos(TAU * i / 4096), 8) - 0.2); // one glottal pulse
const num = (v, d) => (Number.isFinite(v) ? v : d);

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
// N: filtered noise, filter gliding f -> f2
const N = ({ t = 0, d = 0.1, f = 1000, f2 = f, p = 1, q = 1, g = 1, a = 0.001, c = 2, m = 'b' }) => (b) => run(b, t, d, a, c, (n) => {
  const s = svf();
  return (i) => { if (!(i & 31)) s.set(f * Math.pow(f2 / f, Math.pow(i / n, p)), q); return s.run(Math.random() * 2 - 1, m) * g; };
});
// M: struck object, r = partial ratios, k = decay in seconds of the first (higher ones ring shorter)
const M = ({ t = 0, f = 440, r = [1], k = 0.3, g = 1, tilt = 0.7, damp = 0.6, a = 0 }) => r.map((q, j) => (b) => {
  const w = TAU * f * q / SR, i0 = (t * SR) | 0; if (w > 2.9) return;
  const T60 = k * Math.pow(q, -damp), rr = Math.pow(10, -3 / (T60 * SR)), n = Math.min(b.length - i0, (T60 * 1.2 * SR) | 0), at = a * (0.4 + j * 0.25) * SR;
  const c1 = 2 * rr * Math.cos(w), c2 = rr * rr; let y1 = 0, y2 = -Math.sin(w) / rr * g * Math.pow(tilt, j);
  for (let i = 0; i < n; i++) { const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; b[i0 + i] += i < at ? y * i / at : y; }
});
const VOW = { a: [800, 1250, 2700], e: [520, 1900, 2600], i: [320, 2300, 3000], o: [480, 850, 2600], u: [330, 700, 2400], w: [280, 600, 2200] };
// V: a voice: pitch points f, vowels v (one after the other), breath br; n > 1 = a crowd of voices around that pitch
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
// R: a small tiled kitchen around everything so far
const R = (mix = 0.2, fb = 0.72) => (b) => {
  const src = b.slice();
  for (const D of [907, 1153, 1381, 1613]) { const l = new Float32Array(D); let j = 0, lp = 0; for (let i = 0; i < b.length; i++) { const o = l[j]; lp += (o - lp) * 0.55; l[j] = src[i] + lp * fb; if (++j === D) j = 0; b[i] += o * mix * 0.5; } }
};
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ---------- the sounds: [loudness, seconds, layers(), variants, stereo] ---------- */
const WOOD = [1, 2.57, 4.3], WOK = [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.2], PORC = [1, 2.32, 3.8, 5.4], GLASS = [1, 2.76, 5.1];
const penta = (i) => [0, 2, 4, 7, 9][((i % 5) + 5) % 5] + 12 * Math.floor(i / 5), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const S = {
  jump: [0.5, 0.2, () => [T({ d: 0.17, f: 260, f2: 640, p: 0.6, g: 0.8, h: [1, 0.3, 0.1] }), N({ d: 0.1, f: 900, f2: 2600, g: 0.35, a: 0.01 }), M({ f: 420, r: WOOD, k: 0.05, g: 0.3 })], 2],
  jump2: [0.5, 0.28, () => [T({ d: 0.13, f: 420, f2: 860, p: 0.6, g: 0.7, h: [1, 0.25] }), T({ t: 0.07, d: 0.2, f: 620, f2: 1240, p: 0.6, g: 0.6, h: [1, 0.2] }), N({ d: 0.24, f: 1200, f2: 4200, q: 1.5, g: 0.4, a: 0.05 })], 2],
  land: [0.5, 0.2, () => [T({ d: 0.13, f: 190, f2: 70, p: 0.5, g: 1, c: 2.5, h: [1, 0.4, 0.2] }), N({ d: 0.07, f: 700, f2: 300, g: 0.6, c: 3 }), M({ f: 310, r: WOOD, k: 0.07, g: 0.3 })], 2],
  bounce: [0.62, 0.5, () => [T({ d: 0.42, f: 170, f2: 620, p: 0.45, g: 0.9, h: [1, 0.45, 0.2, 0.1], vib: 0.09, vr: 17, c: 1.6 }), T({ d: 0.12, f: 130, f2: 60, g: 0.9, c: 3, h: [1, 0.5] }), N({ d: 0.05, f: 1500, g: 0.4, c: 3 })], 2],
  pop: [0.62, 0.5, () => [T({ d: 0.09, f: 380, f2: 1150, p: 1.6, g: 1, c: 1.2, h: [1, 0.2] }), M({ t: 0.05, f: 520, r: WOK, k: 0.35, g: 0.35 }), N({ t: 0.02, d: 0.4, f: 3200, f2: 1200, q: 0.8, g: 0.45, a: 0.02 })], 2],
  hit: [0.75, 0.75, () => [T({ d: 0.18, f: 260, f2: 70, p: 0.5, g: 1.1, c: 2, h: [1, 0.6, 0.35, 0.2] }), N({ d: 0.09, f: 1500, f2: 500, g: 0.9, c: 3 }), M({ f: 392, r: WOK, k: 0.75, g: 0.42, tilt: 0.78 }), T({ t: 0.05, d: 0.45, f: 900, f2: 700, vib: 0.12, vr: 13, g: 0.18, c: 1.4 }), R(0.12)], 2],
  slide: [0.42, 0.55, () => [N({ d: 0.5, f: 1100, f2: 2600, q: 1.6, g: 0.9, a: 0.05, c: 1.2 }), N({ d: 0.42, f: 420, f2: 260, q: 1.5, g: 0.7, a: 0.03 }), T({ d: 0.35, f: 300, f2: 520, g: 0.12, a: 0.06, h: [1, 0.4] })], 2],
  mantle: [0.45, 0.32, () => [N({ d: 0.07, f: 800, g: 0.7, c: 3 }), T({ d: 0.09, f: 210, f2: 130, g: 0.8, c: 3, h: [1, 0.4] }), V({ t: 0.05, d: 0.2, f: [300, 430, 380], v: 'uo', g: 1.1, a: 0.03 }), N({ t: 0.15, d: 0.08, f: 1300, g: 0.35 })], 2],
  splash: [0.7, 1.1, () => [T({ d: 0.22, f: 240, f2: 55, p: 0.5, g: 1, h: [1, 0.4] }), N({ d: 0.75, f: 1500, f2: 480, q: 0.7, g: 0.9, a: 0.015, c: 2.2 }), many(7, (i) => T({ t: 0.18 + i * 0.09 + rnd(0.05), d: rnd(0.06, 0.13), f: rnd(180, 420), f2: rnd(500, 950), g: 0.42 * (1 - i * 0.09), a: 0.008 })), R(0.14)], 2],
  swept: [0.6, 0.95, () => [N({ d: 0.6, f: 500, f2: 3000, q: 1.1, g: 0.8, a: 0.16, c: 1.1 }), many(3, (i) => N({ t: 0.1 + i * 0.13, d: 0.13, f: 2600 + i * 300, q: 1.2, g: 0.5, a: 0.03 })), T({ t: 0.42, d: 0.45, f: 700, f2: 150, g: 0.5, a: 0.02, h: [1, 0.3], vib: 0.03, vr: 9 })], 1],
  respawn: [0.55, 0.9, () => [many(5, (i) => M({ t: i * 0.055, f: hz(74 + penta(i)), r: GLASS, k: 0.55, g: 0.4, tilt: 0.35 })), T({ d: 0.4, f: 300, f2: 900, g: 0.35, a: 0.08, h: [1, 0.2] }), N({ d: 0.45, f: 1500, f2: 5200, q: 1.4, g: 0.22, a: 0.2 }), R(0.18)], 1],
  check: [0.62, 1.3, () => [M({ f: hz(81), r: PORC, k: 1, g: 0.6, tilt: 0.4 }), M({ t: 0.09, f: hz(86), r: PORC, k: 1.1, g: 0.6, tilt: 0.4 }), M({ t: 0.18, f: hz(90), r: PORC, k: 1.1, g: 0.5, tilt: 0.35 }), M({ f: 620, r: WOOD, k: 0.07, g: 0.6 }), R(0.2)], 1],
  shortcut: [0.62, 1.3, () => [many(6, (i) => T({ t: i * 0.05, d: 0.35, f: hz(69 + penta(i * 1 + 1)), g: 0.45, h: [1, 0.35, 0.18, 0.08], c: 2.5 })), M({ t: 0.3, f: hz(93), r: GLASS, k: 1, g: 0.35, tilt: 0.4 }), N({ d: 0.35, f: 900, f2: 5000, q: 1.2, g: 0.35, a: 0.2 }), R(0.2)], 1],
  coin: [0.42, 0.42, () => [M({ f: hz(86), r: [1, 2.76, 4.1], k: 0.18, g: 0.6, tilt: 0.45 }), M({ t: 0.05, f: hz(91), r: [1, 2.76, 4.1], k: 0.45, g: 0.7, tilt: 0.4 }), M({ f: 1700, r: WOOD, k: 0.03, g: 0.35 })], 1],
  pick: [0.6, 0.75, () => [T({ d: 0.09, f: 300, f2: 800, p: 1.4, g: 0.8, c: 1.3 }), many(4, (i) => T({ t: 0.07 + i * 0.045, d: 0.28, f: hz(74 + [0, 4, 9, 14][i]), g: 0.5, h: [1, 0.4, 0.2, 0.1], c: 2.6 })), N({ t: 0.05, d: 0.3, f: 4200, q: 1, g: 0.18, a: 0.05 }), R(0.15)], 1],
  power: [0.6, 0.75, () => [T({ d: 0.35, f: 180, f2: 760, p: 0.8, g: 0.7, a: 0.02, h: [1, 0.5, 0.25, 0.12] }), N({ d: 0.45, f: 500, f2: 3600, q: 1.3, g: 0.5, a: 0.12 }), M({ t: 0.22, f: 640, r: WOK, k: 0.5, g: 0.3 }), R(0.12)], 1],
  shield: [0.55, 1, () => [M({ f: 540, r: WOK, k: 0.95, g: 0.45, tilt: 0.72 }), T({ d: 0.6, f: 330, f2: 660, g: 0.35, a: 0.1, vib: 0.02, vr: 8, h: [1, 0.25] }), M({ f: 270, r: WOOD, k: 0.1, g: 0.6 }), R(0.18)], 1],
  shieldbreak: [0.7, 0.95, () => [M({ f: 330, r: WOK, k: 0.5, g: 0.6, tilt: 0.8 }), T({ d: 0.14, f: 220, f2: 80, g: 0.9, h: [1, 0.5] }), many(8, () => M({ t: rnd(0.03, 0.4), f: rnd(1300, 3000), r: PORC, k: rnd(0.08, 0.2), g: 0.22, tilt: 0.5 })), N({ d: 0.12, f: 2600, g: 0.45, c: 3 }), R(0.14)], 1],
  chili: [0.68, 1.1, () => [N({ d: 0.95, f: 380, f2: 1500, p: 0.6, q: 0.7, g: 1, a: 0.05, c: 1.4 }), T({ d: 0.7, f: 90, f2: 210, g: 0.6, a: 0.05, h: [1, 0.7, 0.5, 0.35, 0.2], vib: 0.05, vr: 23 }), V({ t: 0.05, d: 0.5, f: [420, 720, 640], v: 'ia', g: 0.7, c: 1 }), many(9, () => N({ t: rnd(0.1, 0.9), d: 0.02, f: rnd(1500, 3500), g: 0.4, c: 3 }))], 1],
  bounceup: [0.6, 0.65, () => [many(3, (i) => T({ t: i * 0.09, d: 0.3, f: 200 + i * 90, f2: 520 + i * 220, p: 0.5, g: 0.6, h: [1, 0.4, 0.15], vib: 0.07, vr: 16 })), M({ f: 480, r: WOOD, k: 0.08, g: 0.6 })], 1],
  dash: [0.6, 0.5, () => [N({ d: 0.42, f: 700, f2: 3300, p: 0.5, q: 1, g: 1, a: 0.02, c: 1.8 }), T({ d: 0.22, f: 200, f2: 700, p: 0.5, g: 0.55, h: [1, 0.4, 0.2] }), T({ d: 0.09, f: 150, f2: 70, g: 0.8, c: 3 })], 2],
  soy: [0.55, 0.8, () => [T({ d: 0.12, f: 520, f2: 180, p: 0.6, g: 0.7 }), N({ t: 0.04, d: 0.5, f: 1900, f2: 650, q: 1, g: 0.7, a: 0.05 }), many(6, (i) => T({ t: 0.1 + i * 0.08, d: 0.08, f: 260 + rnd(120), f2: 480 + rnd(260), g: 0.4, a: 0.008 }))], 1],
  whirl: [0.6, 1, () => [many(5, (i) => N({ t: i * 0.15, d: 0.26, f: 700 + i * 140, f2: 1700 + i * 240, q: 2, g: 0.8, a: 0.1, c: 1.2 })), T({ d: 0.9, f: 240, f2: 620, g: 0.25, a: 0.2, vib: 0.14, vr: 7, h: [1, 0.3] })], 1],
  rice: [0.55, 0.65, () => [N({ d: 0.1, f: 900, f2: 350, g: 0.9, c: 2.5 }), T({ d: 0.12, f: 280, f2: 110, g: 0.8, h: [1, 0.3] }), many(22, () => N({ t: rnd(0.02, 0.5), d: 0.018, f: rnd(2200, 5200), q: 2, g: rnd(0.25, 0.6), c: 3 }))], 2],
  sticky: [0.55, 0.7, () => [many(3, (i) => T({ t: i * 0.15, d: 0.17, f: 150 + i * 30, f2: 420 + i * 60, p: 1.8, g: 0.8, a: 0.02, c: 1, h: [1, 0.6, 0.3] })), many(3, (i) => N({ t: 0.12 + i * 0.15, d: 0.05, f: 1200, g: 0.7, c: 2.5 }))], 1],
  steamer_drop: [0.85, 0.9, () => [T({ d: 0.42, f: 130, f2: 46, p: 0.4, g: 1.2, c: 2.4, h: [1, 0.55, 0.3, 0.12] }), M({ f: 205, r: [1, 1.83, 2.6, 3.9], k: 0.22, g: 0.7 }), N({ d: 0.16, f: 620, f2: 220, q: 0.8, g: 1, c: 2.5 }), many(3, (i) => M({ t: 0.13 + i * 0.075, f: 330 + i * 45, r: WOOD, k: 0.07, g: 0.3 - i * 0.07 })), N({ t: 0.03, d: 0.6, f: 2500, f2: 900, q: 0.6, g: 0.18, a: 0.08 }), R(0.16)], 2],
  gong: [0.75, 7.5, () => [T({ d: 0.3, f: 120, f2: 70, g: 0.9, h: [1, 0.4] }), N({ d: 0.1, f: 900, g: 0.5 }), M({ f: 447, r: WOK, k: 1.6, g: 0.16, tilt: 0.8 }),
    [1, 1.51, 2.01, 2.68, 3.07].map((q) => [-0.3, 0.35].map((e) => M({ f: 112 * q + e * rnd(0.7, 1.3), k: 8.5 / Math.sqrt(q), g: q === 1 ? 0.22 : 0.34 / q ** 0.2 }))),
    [3.96, 4.55, 5.42, 6.21, 7.3, 8.65, 10.1, 12.3, 14.8].map((q, i) => M({ f: 112 * q + rnd(-1, 1), k: 9 - i * 0.3, g: 0.36 * 0.94 ** i, a: 0.3 + i * 0.05, damp: 0 }))], 1, true],
  count: [0.6, 0.6, () => [M({ f: 640, r: WOOD, k: 0.09, g: 1 }), T({ d: 0.42, f: hz(74), g: 0.6, h: [1, 0.5, 0.25, 0.1], c: 2.8 }), T({ d: 0.1, f: 170, f2: 90, g: 0.6 }), R(0.14)], 1],
  go: [0.8, 1.6, () => [[0, 7, 12, 16].map((k) => T({ d: 0.9, f: hz(74 + k), g: 0.35, h: [1, 0.5, 0.3, 0.12], c: 2.2 })), M({ f: 360, r: WOK, k: 1.4, g: 0.45, tilt: 0.8 }), T({ d: 0.3, f: 160, f2: 60, p: 0.5, g: 1, h: [1, 0.4] }), N({ d: 0.5, f: 3000, f2: 1400, q: 0.7, g: 0.25 }), R(0.2)], 1],
  finish: [0.8, 2.6, () => [[0, 2, 3, 5, 7, 8, 10].map((q, i) => T({ t: i * 0.075, d: i > 5 ? 1.5 : 0.5, f: hz(69 + penta(q)), g: 0.42, h: [1, 0.5, 0.28, 0.12], c: 2.2 })), [0, 4, 7].map((k) => T({ t: 0.53, d: 1.6, f: hz(74 + k), g: 0.3, h: [1, 0.4, 0.2], c: 1.8 })), M({ t: 0.53, f: 330, r: WOK, k: 2, g: 0.4, tilt: 0.82 }), T({ t: 0.53, d: 0.35, f: 140, f2: 60, g: 0.9, h: [1, 0.4] }), many(8, (i) => M({ t: 0.6 + i * 0.09, f: hz(93 + penta(i)), r: GLASS, k: 0.4, g: 0.12, tilt: 0.3 })), R(0.24)], 1],
  crowd_cheer: [0.62, 2.6, () => [many(4, (i) => V({ t: i * 0.1, d: 2.3 - i * 0.12, f: [[210, 330, 340, 260], [320, 480, 470, 390], [250, 420, 380, 300], [400, 620, 560, 470]][i], v: ['ea', 'iea', 'oea', 'ea'][i], g: 0.7, n: 5, spread: 0.22, a: 0.16, br: 0.35, c: 1.1 })), N({ d: 2.4, f: 1500, q: 0.6, g: 0.4, a: 0.3, c: 1.4 }), many(46, () => N({ t: rnd(0.15, 2.3), d: 0.03, f: rnd(1000, 2200), q: 1.5, g: rnd(0.25, 0.7), c: 3 })), many(2, (i) => T({ t: 0.35 + i * 0.7, d: 0.45, f: 1900, f2: 2500, p: 0.6, g: 0.16, a: 0.05, vib: 0.02 }))], 1, true],
  crowd_ooh: [0.55, 1.5, () => [many(3, (i) => V({ t: i * 0.05, d: 1.35, f: [[190, 290, 270, 170], [270, 410, 370, 240], [340, 520, 470, 300]][i], v: 'ouu', g: 0.9, n: 5, spread: 0.12, a: 0.15, br: 0.2, c: 1 })), N({ d: 1.2, f: 600, q: 0.8, g: 0.25, a: 0.25 })], 1, true],
  boo: [0.5, 1.5, () => [many(3, (i) => V({ t: i * 0.06, d: 1.35, f: [[150, 155, 125], [205, 200, 160], [260, 250, 205]][i], v: 'wuu', g: 1, n: 4, spread: 0.1, a: 0.12, br: 0.12, c: 0.8 }))], 1, true],
  ui_tap: [0.4, 0.14, () => [M({ f: 980, r: WOOD, k: 0.05, g: 0.8 }), T({ d: 0.09, f: 620, f2: 820, g: 0.5 })], 1],
  ui_back: [0.4, 0.2, () => [M({ f: 700, r: WOOD, k: 0.05, g: 0.8 }), T({ d: 0.14, f: 640, f2: 380, g: 0.5, h: [1, 0.2] })], 1],
  ui_buy: [0.55, 0.95, () => [M({ f: 1500, r: WOOD, k: 0.03, g: 0.4 }), many(4, (i) => M({ t: 0.03 + i * 0.05, f: hz(86 + [0, 5, 4, 9][i]), r: [1, 2.76, 4.1], k: 0.4, g: 0.45, tilt: 0.4 })), M({ t: 0.24, f: hz(98), r: PORC, k: 0.7, g: 0.45, tilt: 0.3 }), R(0.14)], 1],
  ui_equip: [0.5, 0.4, () => [N({ d: 0.13, f: 700, f2: 2400, q: 1.5, g: 0.7, a: 0.05 }), M({ t: 0.1, f: 520, r: WOOD, k: 0.09, g: 0.9 }), T({ t: 0.11, d: 0.24, f: hz(81), g: 0.45, h: [1, 0.3], c: 2.4 })], 1],
  laugh: [0.6, 1.1, () => { const p = rnd(0.94, 1.08); return many(6, (i) => { const t = i * 0.145 + (i > 3 ? 0.03 : 0), f = [520, 600, 680, 740, 640, 520][i] * p; return [N({ t, d: 0.05, f: 1900, g: 0.3, a: 0.01 }), V({ t: t + 0.02, d: 0.12 + (i === 5 ? 0.09 : 0), f: [f * 1.08, f, f * 0.8], v: ['e', 'e', 'i', 'i', 'e', 'a'][i], g: 1, br: 0.12, a: 0.012, c: 0.9 })]; }); }, 3],
  yelp: [0.6, 0.45, () => { const p = rnd(0.9, 1.12); return [V({ d: 0.38, f: [430 * p, 980 * p, 860 * p, 480 * p], v: ['wai', 'uao', 'wau'][rnd(3) | 0], g: 1, a: 0.012, c: 0.9 }), T({ d: 0.3, f: 500 * p, f2: 900 * p, g: 0.12, a: 0.02 })]; }, 3],
  emote: [0.55, 0.5, () => { const p = rnd(0.92, 1.1); return [V({ d: 0.14, f: [440 * p, 520 * p], v: 'o', g: 1, a: 0.015 }), N({ t: 0.15, d: 0.05, f: 1700, g: 0.2, a: 0.01 }), V({ t: 0.17, d: 0.27, f: [560 * p, 800 * p, 600 * p], v: 'oa', g: 1.1, a: 0.015 }), M({ f: 1000, r: WOOD, k: 0.04, g: 0.3 })]; }, 3],
  confetti: [0.55, 0.95, () => [N({ d: 0.09, f: 1300, f2: 500, g: 1, c: 2.6 }), T({ d: 0.1, f: 420, f2: 130, g: 0.8 }), many(20, () => N({ t: rnd(0.08, 0.8), d: 0.025, f: rnd(3000, 6500), q: 2, g: rnd(0.1, 0.32), c: 2 })), many(6, (i) => M({ t: 0.08 + i * 0.07, f: hz(90 + penta(rnd(8) | 0)), r: GLASS, k: 0.3, g: 0.14, tilt: 0.3 }))], 2],
  // footsteps: tiny shoes, one short tap each
  st_steel: [0.32, 0.22, () => [M({ f: rnd(560, 640), r: WOK, k: 0.17, g: 0.5 }), N({ d: 0.03, f: 2200, g: 0.4, c: 3 }), T({ d: 0.05, f: 180, f2: 110, g: 0.5 })], 3],
  st_wood: [0.34, 0.14, () => [M({ f: rnd(290, 340), r: WOOD, k: 0.07, g: 0.9 }), N({ d: 0.02, f: 1200, g: 0.4, c: 3 })], 3],
  st_tile: [0.3, 0.12, () => [M({ f: rnd(820, 920), r: PORC, k: 0.045, g: 0.6 }), N({ d: 0.025, f: 1900, g: 0.6, c: 3 }), T({ d: 0.04, f: 220, f2: 140, g: 0.5 })], 3],
  st_cloth: [0.24, 0.14, () => [N({ d: 0.11, f: rnd(480, 600), f2: 260, q: 0.8, g: 1, a: 0.008 }), T({ d: 0.06, f: 130, f2: 80, g: 0.5 })], 3],
  st_ice: [0.28, 0.2, () => [M({ f: rnd(1500, 1800), r: GLASS, k: 0.12, g: 0.35, tilt: 0.4 }), N({ d: 0.07, f: 3600, f2: 2400, q: 1.4, g: 0.5 }), T({ d: 0.04, f: 260, f2: 160, g: 0.5 })], 3],
  st_bamboo: [0.34, 0.18, () => [M({ f: rnd(420, 500), r: [1, 2.1, 3.3], k: 0.11, g: 0.9 }), N({ d: 0.02, f: 1500, g: 0.35, c: 3 })], 3],
  st_porcelain: [0.3, 0.28, () => [M({ f: rnd(1050, 1200), r: PORC, k: 0.24, g: 0.45, tilt: 0.45 }), M({ f: 500, r: WOOD, k: 0.04, g: 0.6 })], 3],
  st_soft: [0.28, 0.17, () => [T({ d: 0.13, f: 210, f2: 110, p: 0.6, g: 0.8, h: [1, 0.3], a: 0.008 }), N({ d: 0.09, f: 420, q: 0.8, g: 0.6, a: 0.01 })], 3],
  st_rubber: [0.3, 0.16, () => [T({ d: 0.11, f: 190, f2: 330, g: 0.8, h: [1, 0.35], c: 1.6 }), N({ d: 0.03, f: 900, g: 0.4, c: 3 })], 3],
  // music percussion
  d_low: [0.9, 0.75, () => [T({ d: 0.5, f: 175, f2: 74, p: 0.3, g: 1, c: 3.4, h: [1, 0.6, 0.35, 0.18] }), N({ d: 0.05, f: 900, f2: 300, g: 0.7, c: 3 }), M({ f: 172, r: [1, 1.59, 2.14], k: 0.2, g: 0.25 }), R(0.12)]],
  d_high: [0.8, 0.45, () => [T({ d: 0.32, f: 290, f2: 170, p: 0.3, g: 1, c: 3, h: [1, 0.4, 0.2] }), N({ d: 0.04, f: 1400, f2: 600, g: 0.6, c: 3 }), R(0.12)]],
  d_chop: [0.55, 0.12, () => [M({ f: 1580, r: [1, 1.9, 2.75], k: 0.055, g: 0.9 }), N({ d: 0.012, f: 3000, g: 0.4, c: 3 })], 3],
  d_clv: [0.75, 0.3, () => [M({ f: 335, r: [1, 2.2, 3.1, 4.4], k: 0.11, g: 1 }), N({ d: 0.1, f: 1700, f2: 900, q: 0.8, g: 1, c: 3 }), M({ f: 2300, r: [1, 1.4], k: 0.12, g: 0.12 }), R(0.16)], 2],
  d_lid: [0.5, 0.6, () => [M({ f: 610, r: WOK, k: 0.6, g: 0.5, tilt: 0.88, damp: 0.4 }), N({ d: 0.05, f: 4200, g: 0.35, c: 2 })], 2],
  d_lidm: [0.5, 0.12, () => [M({ f: 640, r: WOK, k: 0.1, g: 0.6, tilt: 0.88, damp: 0.3 }), N({ d: 0.02, f: 3800, g: 0.4 })], 2],
  d_blk: [0.6, 0.16, () => [M({ f: 760, r: [1, 1.52, 2.6], k: 0.1, g: 1 })]],
  d_steam: [0.4, 0.14, () => [N({ d: 0.12, f: 5200, q: 0.8, g: 1, a: 0.012, c: 2 })], 2],
  d_lit: [0.6, 1, () => [many(5, (i) => T({ d: 0.9 - i * 0.12, f: 520 * WOK[i], f2: 600 * WOK[i], p: 0.4, g: 0.5 * 0.72 ** i, c: 2.6 })), N({ d: 0.04, f: 2500, g: 0.4 })]], // little opera gong, pitch bends up
};
// zone ambience and wind: loops, [loudness, layers()] ; dots = events that never cross the loop point
const LEN = 6, dots = (n, f) => many(n, (i) => f((i + rnd(0.1, 0.8)) * (LEN - 0.4) / n + 0.05));
const bed = (f, g, q = 0.7, m = 'l') => N({ d: LEN + 0.5, f, g, q, m, c: 0 }), hum = (f, g, h = [1, 0.5, 0.3]) => T({ d: LEN + 0.5, f, g, h, c: 0, a: 0.001 });
const AMB = [
  [0.03, () => [bed(260, 0.7), hum(100, 0.03), dots(7, (t) => M({ t, f: rnd(900, 1900), r: PORC, k: 0.3, g: rnd(0.02, 0.06), tilt: 0.4 })), dots(3, (t) => N({ t, d: 0.3, f: 500, g: 0.12, a: 0.1 }))]],
  [0.036, () => [bed(320, 0.4), hum(60, 0.03, [0.5, 1, 0.7, 0.4]), hum(121, 0.02), many(12, (i) => [M({ t: i * 0.5 + 0.02, f: 260, r: WOOD, k: 0.08, g: 0.16 }), M({ t: i * 0.5 + 0.21, f: 420, r: WOK, k: 0.12, g: 0.06 })])]],
  [0.03, () => [bed(2600, 0.12, 0.6, 'b'), bed(240, 0.35), dots(4, (t) => N({ t, d: 0.9, f: 2300, f2: 4200, g: 0.3, a: 0.3, c: 1.3 })), dots(22, (t) => T({ t, d: 0.09, f: rnd(180, 300), f2: rnd(350, 560), g: 0.12, a: 0.01 }))]],
  [0.05, () => [bed(170, 1), bed(700, 0.16, 0.7, 'b'), dots(26, (t) => T({ t, d: rnd(0.12, 0.3), f: rnd(70, 150), f2: rnd(200, 380), p: 1.5, g: 0.4, a: 0.03, c: 1.2, h: [1, 0.3] })), dots(5, (t) => N({ t, d: 0.35, f: 1100, f2: 700, g: 0.2, a: 0.03 }))]],
  [0.032, () => [bed(520, 0.25, 3, 'b'), bed(1150, 0.1, 6, 'b'), hum(82, 0.015), dots(8, (t) => M({ t, f: rnd(2000, 3400), r: GLASS, k: 0.4, g: 0.05, tilt: 0.3 })), dots(3, (t) => N({ t, d: 1.2, f: 650, f2: 950, q: 4, g: 0.4, a: 0.5, c: 1 }))]],
  [0.05, () => [bed(210, 0.9), bed(480, 0.18, 0.8, 'b'), dots(38, (t) => N({ t, d: rnd(0.01, 0.04), f: rnd(900, 3200), g: rnd(0.15, 0.5), c: 3 })), V({ d: LEN + 0.5, f: [180, 210, 190, 220, 180], v: 'oauoa', g: 0.1, n: 5, spread: 0.3, c: 0, a: 0.001 }), dots(4, (t) => N({ t, d: 0.9, f: 260, f2: 420, g: 0.5, a: 0.3 }))]],
];

/* ---------- instruments: baked at a few pitches, resampled in between ---------- */
const pluck = (d, bright, ring, pick) => (f) => {
  const s = 0.5, n = Math.round(SR / f + s), out = new Float32Array((d * SR) | 0), l = new Float32Array(n), rho = Math.pow(10, -3 / (f * ring * Math.sqrt(220 / f)));
  let lp = 0, sum = 0; for (let i = 0; i < n; i++) { lp += (rnd(-1, 1) - lp) * bright; l[i] = lp; sum += lp; }
  const e = l.slice(), c = Math.max(1, (n * 0.17) | 0); for (let i = 0; i < n; i++) l[i] = e[i] - 0.8 * e[(i + n - c) % n]; // plucked near the bridge
  let j = 0; for (let i = 0; i < out.length; i++) { const v = l[j]; out[i] = v * Math.min(1, i / 24); const k = j + 1 === n ? 0 : j + 1; l[j] = rho * (v * (1 - s) + l[k] * s); j = k; }
  N({ d: 0.012, f: 2600, g: pick, c: 3 })(out);
  return [out, SR / (n - s)]; // the real pitch of this loop, so playback can correct it exactly
};
const flute = (f) => { const b = new Float32Array(2.4 * SR);
  run(b, 0, 2.4, 0.045, 0.25, () => { let p = 0; return (i) => { const t = i / SR, v = Math.min(1, Math.max(0, t - 0.18) * 3); p += f * (1 + 0.007 * v * sin(5.3 * t)) / SR; return (sin(p) + 0.34 * sin(2 * p) + 0.2 * sin(3 * p) + 0.05 * sin(4 * p) + 0.04 * sin(5 * p)) * (1 + 0.12 * v * sin(5.3 * t + 0.16)) * 0.5; }; });
  N({ d: 2.3, f: f * 2, q: 3, g: 0.12, a: 0.03, c: 0.3 })(b); N({ d: 0.07, f: f * 3, q: 2, g: 0.35, a: 0.01 })(b); return [b, f]; };
const tone = (d, ...ls) => (f) => { const b = new Float32Array((d * SR) | 0); ls.map((l) => l(f)).flat(9).forEach((l) => l(b)); return [b, f]; };
const INS = { // [loudness, base notes, maker]
  gz: [0.5, [50, 55, 60, 65, 70, 75, 80, 85, 90], pluck(1.5, 0.55, 2.6, 0.12)],
  pp: [0.5, [62, 68, 74, 80, 86], pluck(0.8, 0.85, 1.1, 0.3)],
  fl: [0.42, [69, 74, 79, 84, 89], flute],
  bs: [0.75, [33, 40, 47], tone(0.55, (f) => [T({ d: 0.5, f: f * 1.06, f2: f, p: 0.1, g: 0.8, h: [0.8, 0.9, 0.6, 0.35, 0.2, 0.1], c: 1.9 }), N({ d: 0.015, f: 900, g: 0.3 })])],
  mb: [0.5, [62, 70, 78], tone(0.5, (f) => [M({ f, r: [1, 3.93, 9.2], k: 0.45, g: 0.8, tilt: 0.28 }), N({ d: 0.015, f: 1400, g: 0.2 })])],
  bl: [0.4, [74, 82, 90], tone(1.6, (f) => [M({ f, r: [1, 2.76, 5.4], k: 1.6, g: 0.6, tilt: 0.3 })])],
  rd: [0.42, [62, 69, 76], tone(0.6, (f) => [T({ d: 0.55, f: f * 0.96, f2: f, p: 0.15, g: 0.4, a: 0.02, c: 0.9, vib: 0.008, h: [0.7, 1, 0.8, 0.55, 0.32, 0.2, 0.1] })])],
};

/* ---------- the tune: 16 characters = one bar, digits are steps of the D pentatonic scale, - holds, . rests ---------- */
const HOOK = ['5--4--3-5-...3.4', '5--6--7-6-----5.', '4--3--2-4-...2.3', '4--5--3---..2.3.', '5--4--3-5-...5.6', '7--8--7-6-5-6---', '4-5-6-4-5--3--2-', '3-2-1--0--......'];
const BEE = ['7---6-5-4-------', '....4.5.6-5-4-3-', '4---5-6-7---6---', '5-------..3.4.5.', '7---8-7-6-------', '....6.7.9-8-7-5-', '6--7--6-4--5--4-', '3-------8.7.6.5.'];
const RIFF = ['0..0..3.2.......', '....5..5..4.3...', '0..0..3.2.......', '..3.4.5...3.....', '1..1..4.3.......', '....6..6..5.4...', '2.2.3.3.4.4.5.5.', '3333444455556666'];
const SLOW = ['5-------4---3---', '..3-4-5-3-------', '2-------3---4---', '..4-5-6-4-------', '7-------6---5---', '..5-4-3-5-------', '6---5---4---3-1-', '2---1---0-------'];
const SLOW2 = ['......7-6-5-6---', '4-----------3-4-', '......5-4-3-4---', '3---------------', '......7-8-7-6---', '5-----4---5---6-', '7---6---5---4---', '3-------1-------'];
const FAN = ['3.3.3.5-..3.5.7-', '8---7.8.a-------'], SAD = ['5---4---3---2---', '1--1--0-........'], SADV = ['4-----3-2-......', '..2-3-2-0-......', '4-----5-4-......', '3---2---1-------'];
const CH = { D: [0, [0, 2, 3, 5]], B: [-3, [-1, 0, 2, 4]], G: [5, [-1, 0, 1, 4]], A: [-5, [-2, 1, 3, 6]], E: [2, [-1, 1, 4, 6]] }; // bass offset, notes for the accompaniment
const DR = { // drum patterns: digit = strength
  a: { d_low: '9.....6.8.....4.', d_clv: '....8.......9..3', d_chop: '5.35.3525.35.353', d_lid: '..4...4...4...5.' },
  b: { d_low: '9..5....7..5..4.', d_clv: '........9.......', d_chop: '4..4..4.4..4..4.', d_lidm: '5.2.5.2.5.2.5.23', d_blk: '..5..5....5..5..' },
  f: { d_low: '9.....6.9..6..5.', d_high: '..5...5.4.5...55', d_clv: '....9..3....9.35', d_chop: '6353635363536353', d_lid: '6.5...5.6.5...5.' },
  c: { d_low: '9..9..9.....7...', d_high: '..........77..7.', d_chop: '6.636.636.636.63', d_clv: '....6.....6.....' },
  e: { d_low: '9.......9.9.....', d_high: '..5.5.6.....6666', d_lidm: '6..6..6..6..6.6.', d_clv: '......7.......7.', d_blk: '5.55.55.5.55.55.' },
  m: { d_low: '7.........5.....', d_chop: '..3..34...3..35.', d_blk: '....5.......5..3' },
  s: { d_low: '7...............', d_blk: '....5.......3...' },
};
const FILL = { d_low: '9.......9.9.9...', d_clv: '....8.8.....8999', d_high: '......7.77.7.777', d_lid: '9...............' };
const BP = { a: 'r..o..r.f..o..r.', b: 'r.....r.o...f...', f: 'r.oor.o.r.oof.o.', c: 'r..r..o.........', m: 'r.....f...o.....', s: 'r.......f.......' };
const AP = { a: '..1.3.2...1.2.3.', b: '0.1.2.3.2.1.2.1.', f: '0.21302.0.213023', m: '0...1...2...1...' };
// sections: [melody, lead instruments (+12 = octave up), chords, drums, bass, accompaniment, intensity]
const SEC = {
  I: [null, [], 'DD', 'c', 'c', 0], A: [HOOK, ['pp', 'gz-'], 'DDBGDAGA', 'a', 'a', 'm'], A2: [HOOK, ['fl', 'pp-'], 'DDBGDAGA', 'a', 'a', 'a'], A3: [HOOK, ['fl+', 'gz'], 'DDBGDAGA', 'f', 'a', 'b'],
  B: [BEE, ['gz'], 'BBGDBGEA', 'b', 'b', 'b'], B2: [BEE, ['fl', 'gz-'], 'BBGDBGEA', 'a', 'a', 'b'], C: [RIFF, ['pp', 'rd-'], 'DDDDEEGA', 'c', 'c', 0], C2: [RIFF, ['mb', 'pp-'], 'DDDDEEGA', 'e', 'b', 0],
  F: [HOOK, ['fl+', 'pp', 'gz-'], 'DDBGDAGA', 'f', 'f', 'f'], F2: [BEE, ['fl+', 'pp'], 'BBGDBGEA', 'f', 'f', 'f'], F0: [null, [], 'A', 'e', 'f', 0],
  M: [SLOW, ['gz', 'mb'], 'DDBGDAGA', 'm', 'm', 'm'], M2: [SLOW2, ['fl'], 'BGDDBGEA', 'm', 'm', 'm'], W: [FAN, ['fl', 'pp', 'gz-'], 'DD', 'f', 'f', 0], L: [SAD, ['fl', 'gz-'], 'DB', 's', 's', 0], L2: [SADV, ['gz'], 'BGEA', 's', 's', 'm'],
};
const MODE = { // bpm, form, index the form loops back to, transpose, level
  menu: [96, ['M', 'M2', 'M', 'M2'], 0, 0, 0.8], race: [132, ['I', 'A', 'A2', 'B', 'C', 'A3', 'B2', 'C2', 'A2', 'B', 'A3'], 1, 0, 0.8],
  final: [154, ['F0', 'F', 'F2', 'F'], 1, 2, 0.92], win: [138, ['W', 'A3', 'B2', 'A2'], 1, 0, 0.88], lose: [84, ['L', 'L2', 'L2'], 1, -2, 0.75],
};
// per zone: transpose, low-pass, echo, and the mix of drums / strings / bass / lead / colour layer
const ZONE = [
  [0, 15000, 0.1, 0.95, 1.1, 0.9, 1, 0.8], [2, 13000, 0.06, 1.1, 0.8, 1, 0.9, 1], [-2, 9000, 0.16, 0.85, 1, 0.9, 1, 1],
  [-3, 7500, 0.12, 1.1, 0.85, 1.25, 0.9, 1], [3, 16000, 0.32, 0.65, 0.9, 0.75, 1, 1.1], [0, 15000, 0.14, 1.2, 1, 1.1, 1.05, 1],
];
const GROUP = { gz: 1, pp: 1, bs: 2, fl: 3, mb: 4, bl: 4, rd: 4 };

/* ---------- the bakery: a job is a list of small steps; the last one normalises and hands over ---------- */
const variants = (k) => S[k][3] || 1, all = Object.keys(S);
function bakery(done) {
  const todo = [], jobs = new Map();
  const store = (id, chans, level, fHz) => { // even loudness: loudest 40 ms, peaks kept under 0.97
    let pk = 0, rm = 0;
    for (const b of chans) { const w = 1280; for (let i = 0; i < b.length; i += w) { let s = 0; const e = Math.min(b.length, i + w); for (let j = i; j < e; j++) { const v = b[j]; s += v * v; if (v > pk) pk = v; else if (-v > pk) pk = -v; } s = Math.sqrt(s / w); if (s > rm) rm = s; } }
    const g = Math.min(level * 0.42 / (rm || 1), 0.97 / (pk || 1));
    for (const b of chans) { for (let i = 0; i < b.length; i++) b[i] *= g; }
    done(id, chans, fHz);
  };
  const tail = (b) => { for (let i = 0; i < 320; i++) b[b.length - 1 - i] *= i / 320; };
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
  const addS = (k) => { for (let v = 0; v < variants(k); v++) sound(k + ':' + v, S[k]); };
  all.filter((k) => k.startsWith('ui_')).forEach(addS);
  all.filter((k) => k.startsWith('d_')).forEach(addS);
  for (const k in INS) for (const m of INS[k][1]) add(k + m, () => [() => { const [b, f] = INS[k][2](hz(m)); tail(b); store(k + m, [b], INS[k][0], f); }]);
  all.filter((k) => !/^(ui|d)_/.test(k)).forEach(addS);
  AMB.forEach((a, i) => loop('amb' + i, a)); loop('wind', [0.2, () => [bed(1500, 1, 0.6, 'b'), bed(400, 0.5)]]);
  return { todo, jobs, step: stepJob };
}

export function createAudio(testCtx) {
  let ctx = null, timer = 0, bakeTimer = 0, bakeTimer2 = 0, dead = false, unlockAt = -1e9, sleepT = 0;
  let sfxV = 1, musV = 0.8, zoneK = -1, windV = 0, coinT = -9, coinN = 0;
  let G = null; // graph
  const bufs = new Map(), voices = [], notes = [], amb = [], last = {};
  const offline = !!testCtx && typeof OfflineAudioContext !== 'undefined' && testCtx instanceof OfflineAudioContext;

  /* ----- baking ----- */
  const got = (id, chans, f) => {
    if (dead || bufs.has(id)) return; bufs.set(id, { chans, f, buf: null }); jobs.delete(id);
    if (id === 'amb' + zoneK) applyZone(); else if (id === 'wind' && windV) applyWind();
  };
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
      worker = new Worker(import.meta.url, { type: 'module', name: 'wok-audio' }); let last = performance.now();
      worker.onerror = (e) => { e.preventDefault?.(); bakeHere(); };
      worker.onmessage = ({ data }) => { last = performance.now(); if (data.end) { worker.terminate(); worker = null; if (jobs.size) bakeHere(); } else got(data.id, data.chans, data.f); };
      worker.postMessage('bake');
      const watch = () => { if (dead || !worker) return; if (performance.now() - last > 4000) bakeHere(); else bakeTimer2 = setTimeout(watch, 2000); }; bakeTimer2 = setTimeout(watch, 4500);
    } catch { bakeHere(); }
  };
  // not baked yet? small sounds are made on the spot, the long ones are skipped until they are there
  const heavy = (id) => /^(amb|wind|crowd|gong|boo|finish)/.test(id);
  const need = (id, force) => { const j = jobs.get(id); if (j && (force || !heavy(id))) while (!stepJob(j)); return bufs.get(id); };
  const buffer = (id) => { const e = need(id); if (!e) return null; if (!e.buf) { e.buf = ctx.createBuffer(e.chans.length, e.chans[0].length, SR); e.chans.forEach((c, i) => e.buf.getChannelData(i).set(c)); e.chans = null; } return e; };

  /* ----- graph ----- */
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const glide = (p, v, tau = 0.05, t = ctx.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  const panner = (v, to) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = clamp(v, -1, 1); p.connect(to); return p; };
  const build = () => {
    const clip = ctx.createWaveShaper(), cv = new Float32Array(2049); // soft ceiling: straight up to 0.7, never past 0.96
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); }
    clip.curve = cv; clip.connect(ctx.destination);
    const comp = (th, ratio, at, re, knee, to) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.attack.value = at; c.release.value = re; c.knee.value = knee; c.connect(to); return c; };
    const out = gain(1, clip), lim = comp(-7, 20, 0.001, 0.09, 3, out), glue = comp(-20, 2.5, 0.008, 0.2, 12, gain(0.72, lim));
    G = { out, sfx: gain(sfxV, glue), mus: gain(musV, glue), amb: gain(sfxV, glue) };
    G.duck = gain(1, G.mus); G.lp = ctx.createBiquadFilter(); G.lp.type = 'lowpass'; G.lp.frequency.value = 15000; G.lp.Q.value = 0.4; G.lp.connect(G.duck);
    G.echo = gain(0.1); const dl = ctx.createDelay(1), dl2 = ctx.createDelay(1), fb = gain(0.38), ef = ctx.createBiquadFilter(); // ping-pong echo
    dl.delayTime.value = 0.341; dl2.delayTime.value = 0.341; ef.type = 'lowpass'; ef.frequency.value = 2800; G.echo.connect(ef); ef.connect(dl); dl.connect(dl2); dl2.connect(fb); fb.connect(dl);
    dl.connect(panner(-0.5, G.lp)); dl2.connect(panner(0.5, gain(0.7, G.lp))); G.dl = [dl, dl2];
    G.grp = [0, -0.18, 0, 0.14, 0.32].map((p, i) => { const g = gain(1, panner(p, G.lp)); if (i !== 2 && i) g.connect(G.echo); return g; });
    G.windF = ctx.createBiquadFilter(); G.windF.type = 'bandpass'; G.windF.Q.value = 0.8; G.windF.frequency.value = 400; G.windG = gain(0, G.amb); G.windF.connect(G.windG);
  };

  /* ----- one-shot sounds ----- */
  const start = (id, level, rate, pan, cut, dly) => {
    const e = buffer(id); if (!e) return null;
    const t = ctx.currentTime + dly, s = ctx.createBufferSource(), g = gain(level, panner(pan, G.sfx)); s.buffer = e.buf; s.playbackRate.value = rate;
    if (cut < 14000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3; s.connect(f); f.connect(g); } else s.connect(g);
    const v = { s, g, t0: t, dur: e.buf.duration / rate, level };
    s.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); g.disconnect(); };
    s.start(t); voices.push(v); return v;
  };
  const loud = (v, t) => v.level * Math.exp(-3 * Math.max(0, t - v.t0) / v.dur);
  const steal = (v) => { const t = ctx.currentTime; voices.splice(voices.indexOf(v), 1); v.g.gain.setTargetAtTime(0, t, 0.012); try { v.s.stop(t + 0.08); } catch { /* already over */ } };
  const fire = (key, name, o) => {
    if (!ctx || !G || sfxV <= 0 || (!offline && ctx.state !== 'running' && performance.now() - unlockAt > 400)) return;
    const { vol, pan, pitch, dist } = o || {}, d = Math.max(0, num(dist, 0)), t = ctx.currentTime;
    const level = clamp(num(vol, 1), 0, 1.5) / (1 + (d / 8) ** 1.7) * rnd(0.88, 1); if (level < 0.012) return;
    const same = voices.filter((v) => v.key === key), quiet = (l) => l.reduce((a, b) => (loud(b, t) < loud(a, t) ? b : a));
    const max = key === 'step' ? 5 : S[name][1] > 2 ? 2 : 4;
    if (same.some((v) => t - v.t0 < 0.02 && v.level >= level)) return; // two chefs in the same frame: one sound is enough
    for (const l of [same.length >= max ? same : null, voices.length >= 24 ? voices : null]) { if (!l) continue; const q = quiet(l); if (!voices.includes(q)) continue; if (loud(q, t) > level) return; steal(q); }
    let r = clamp(num(pitch, 1), 0.25, 4) * (name === 'gong' ? 1 : name.startsWith('ui') || name === 'count' || name === 'coin' ? rnd(0.99, 1.01) : rnd(0.95, 1.055));
    if (name === 'coin') { coinN = t - coinT < 1.1 ? Math.min(coinN + 1, 9) : 0; coinT = t; r *= Math.pow(2, penta(coinN) / 24); } // a row of coins climbs
    const v = start(name + ':' + ((rnd(variants(name))) | 0), level, r, num(pan, 0), d > 2 ? Math.max(500, 17000 * Math.exp(-d / 13)) : 2e4, key === 'step' || offline ? rnd(0.006) : 0);
    if (v) v.key = key;
    if ((name === 'gong' || name === 'go' || name === 'finish') && level > 0.3) { const p = G.duck.gain; p.cancelScheduledValues(t); p.setTargetAtTime(0.55, t, 0.02); p.setTargetAtTime(1, t + 0.5, 0.5); }
  };

  /* ----- music: a look-ahead sequencer, 0.5 s ahead, one sixteenth at a time ----- */
  let M0 = null; // { mode, bpm, form, back, tr, si (section), bar, st (sixteenth), at, ready, next }
  const mk = (mode) => { const [bpm, form, back, tr, lv] = MODE[mode]; return { mode, bpm, form, back, tr, lv, si: 0, bar: 0, st: 0, at: 0, ready: false, next: null, z: 0 }; };
  const emit = (id, t, vol, rate, group, len, bend) => {
    if (musV <= 0 || vol <= 0.01) return;
    const e = buffer(id), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e.buf;
    const r = e.f ? rate / e.f : rate; if (bend) { s.playbackRate.setValueAtTime(r * bend, t); s.playbackRate.linearRampToValueAtTime(r, t + 0.07); } else s.playbackRate.setValueAtTime(r, t);
    g.gain.setValueAtTime(vol, t); if (len) g.gain.setTargetAtTime(0, t + len, 0.045);
    s.connect(g); g.connect(G.grp[group]); s.start(t); if (len) s.stop(t + len + 0.35);
    const n = { s, g, t }; notes.push(n); s.onended = () => { const i = notes.indexOf(n); if (i >= 0) notes.splice(i, 1); g.disconnect(); };
  };
  const hit = (k, t, vol, rate = 1, grp = 0) => emit(k + ':' + (rnd(variants(k)) | 0), t + rnd(0.004), vol * rnd(0.88, 1.05), rate * rnd(0.985, 1.015), grp, 0);
  const note = (ins, midi, t, vol, len, bend) => { const bs = INS[ins][1]; let b = bs[0]; for (const x of bs) if (Math.abs(x - midi) < Math.abs(b - midi)) b = x; emit(ins + b, t, vol * rnd(0.92, 1.05), hz(midi), GROUP[ins], len, bend); };
  const tick16 = (m, t) => {
    const [mel, leads, chords, dr, bp, ap] = SEC[m.form[m.si]], { bar, st } = m, six = 15 / m.bpm, L = chords.length, k = clamp(zoneK, 0, 5), race = m.mode === 'race' || m.mode === 'final';
    if (!st && !(bar & 3)) m.z = race ? ZONE[k][0] : 0; // the key moves with the zone, only at the start of a phrase
    const tr = m.tr + m.z, key = 62 + tr, V9 = m.lv, slow = m.bpm < 100, [root, tones] = CH[chords[bar]];
    const lastBar = bar === L - 1 && !slow, D = lastBar && L > 2 ? FILL : DR[dr];
    for (const d in D) { const c = +D[d][st]; if (c) hit(d, t, (c / 9) ** 1.4 * V9 * (d === 'd_chop' ? 0.75 : d === 'd_lid' || d === 'd_lidm' ? 0.5 : d === 'd_low' ? 0.5 : 0.62), d === 'd_chop' && st % 3 === 0 ? 0.84 : 1); }
    if (!st && !bar && !slow) { hit('d_lit', t, 0.4 * V9, 0.8); if (m.mode === 'final' && m.si) hit('d_lid', t, 0.8, 0.5); }
    const b = BP[bp][st]; if (b !== '.') note('bs', 38 + tr + root + (b === 'o' ? 12 : b === 'f' ? 7 : 0), t, 0.36 * V9, six * (b === 'r' ? 2.1 : 1.3));
    if (ap) { const a = AP[ap][st]; if (a !== '.') note('gz', key + penta(tones[a]), t, 0.4 * V9, six * 5); }
    if (mel) {
      const row = mel[bar], c = row[st];
      if (c !== '.' && c !== '-') {
        let n = 1; while (row[st + n] === '-') n++;
        const deg = parseInt(c, 36), acc = st % 4 ? 0.86 : 1;
        leads.forEach((l, i) => {
          const ins = l.slice(0, 2), o = l[2] === '+' ? 12 : l[2] === '-' ? -12 : 0, v = [0.85, 0.55, 0.42][i] * acc * V9 * (ins === 'fl' ? (o > 0 ? 0.5 : 0.68) : ins === 'gz' ? 1.15 : 1), mi = key + penta(deg) + o + (ins === 'fl' && !o && deg < 3 ? 12 : 0);
          const bend = ins === 'fl' ? (n > 2 ? 0.944 : 0.98) : n > 2 && ins === 'gz' && rnd() < 0.5 ? 0.891 : 0;
          if (ins === 'pp' && n > 3) for (let q = 0; q < Math.min(n * 2, 12); q++) note('pp', mi, t + q * six / 2, v * (q ? 0.42 + 0.03 * q : 1), six / 2 + 0.05); // pipa tremolo on long notes
          else note(ins, mi, t, v, ins === 'gz' ? six * n + 0.35 : ins === 'pp' ? 0 : six * n * 0.92, bend);
        });
      }
    }
    if (m.mode === 'lose' && !m.si && st === 8 && bar === 1) { hit('d_low', t, 0.8, 0.8); hit('d_lid', t, 0.35, 0.6); }
    if (race) colour(k, t, st, bar, key, tones, 38 + tr + root, V9);
  };
  const colour = (k, t, st, bar, key, tones, bass, v) => { // what each kitchen adds to the band
    const on = (p) => +p[st] || 0;
    if (k === 0) { const c = on('..5.7..4..5.7.4.'); if (c) hit('d_blk', t, c * 0.05 * v, st % 4 ? 1.25 : 0.94, 4); }
    else if (k === 1) { const c = on('7353735373537353'); hit('d_lidm', t, c * 0.034 * v, st % 4 ? 1.3 : 0.8, 4); if (st === 6 || st === 14) hit('d_lid', t, 0.18 * v, 0.55, 4); }
    else if (k === 2) { const c = on('6.3.6.3.6.3.6.33'); if (c) hit('d_steam', t, c * 0.09 * v, 1, 4); const a = '3..2..1.3..2..0.'[st]; if (a !== '.') note('mb', key + penta(tones[a] + 5), t, 0.34 * v, 0); }
    else if (k === 3) { if ('x.x...x.x.x...xx'[st] === 'x') note('rd', bass + 24, t, 0.24 * v, 0.1); if (st === 12 && bar % 2) hit('d_lit', t, 0.4 * v, 0.62, 4); }
    else if (k === 4) { const a = '0...2...3...1..2'[st]; if (a !== '.') note('bl', key + 12 + penta(tones[a] + (bar % 2 ? 5 : 0)), t, 0.36 * v, 0); if (st % 4 === 2) hit('d_steam', t, 0.2 * v, 1.3, 4); }
    else { const c = on('5.5.6.555.5.6.66'); if (c) hit('d_high', t, c * 0.07 * v, 0.9, 0); if (st === 0 || st === 3 || (st === 6 && bar % 2)) for (const q of [1, 2]) note('rd', key + penta(tones[q]), t, 0.2 * v, st ? 0.12 : 0.22, 0.95); }
  };
  const pump = (until) => {
    const m = M0; if (!m || !G) return; const now = ctx.currentTime;
    if (!m.ready) { if (!offline && [...jobs.keys()].some((id) => /^(d_|gz|pp|fl|bs|mb|bl|rd)/.test(id))) return; m.ready = true; m.at = now + 0.08; echoTime(); }
    while (M0.at < until) {
      const c = M0, six = 15 / c.bpm;
      if (!c.st && c.next) { const n = mk(c.next); n.ready = true; n.at = c.at; M0 = n; echoTime(); continue; }
      if (c.at > now + 0.004) tick16(c, c.at + (c.st & 1 ? six * 0.09 : 0)); // too late after a long hang: stay in time, skip the note
      c.at += six;
      if (++c.st > 15) { c.st = 0; if (++c.bar >= SEC[c.form[c.si]][2].length) { c.bar = 0; if (++c.si >= c.form.length) c.si = c.back; } }
    }
  };
  const echoTime = () => G.dl.forEach((d) => glide(d.delayTime, 45 / M0.bpm, 0.02)); // dotted eighth
  const hush = (f) => { const t = ctx.currentTime; for (const n of [...notes]) { if (n.t > t + f * 3) n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, Math.max(t, 0), f); try { n.s.stop(Math.max(n.t, t) + f * 6); } catch { /* over */ } } };
  const beat = () => { if (ctx && ctx.state === 'running') pump(ctx.currentTime + 0.5); };

  /* ----- zones ----- */
  const applyZone = (tau = 0.9) => {
    if (!G) return; const race = !M0 || M0.mode === 'race' || M0.mode === 'final', z = ZONE[race ? clamp(zoneK, 0, 5) : 0];
    glide(G.lp.frequency, z[1], tau); glide(G.echo.gain, z[2] * (M0 && M0.mode === 'menu' ? 2 : 1), tau); for (let i = 0; i < 5; i++) glide(G.grp[i].gain, z[3 + i], tau);
    AMB.forEach((_, i) => {
      const v = i === zoneK ? (race ? 1 : 0.4) : 0; let a = amb[i];
      const e = v && !a && buffer('amb' + i);
      if (e) { const s = ctx.createBufferSource(); s.buffer = e.buf; s.loop = true; a = amb[i] = { s, g: gain(0, G.amb) }; s.connect(a.g); s.start(ctx.currentTime, rnd(LEN)); }
      if (!a) return; glide(a.g.gain, v, tau * 0.7);
      if (!v) { a.s.stop(ctx.currentTime + tau * 5); a.s.onended = () => a.g.disconnect(); amb[i] = null; } // silent loops cost nothing
    });
  };
  const applyWind = () => {
    if (!G) return;
    const e = windV > 0.02 && !G.wind && buffer('wind');
    if (e) { const s = ctx.createBufferSource(); s.buffer = e.buf; s.loop = true; s.connect(G.windF); s.start(); G.wind = s; }
    glide(G.windG.gain, 1.1 * windV ** 1.6, 0.15); glide(G.windF.frequency, 350 + 1500 * windV, 0.2);
  };
  const boot = () => { if (G || dead) return; build(); timer = offline ? 0 : setInterval(beat, 60); if (zoneK >= 0) applyZone(); if (windV) applyWind(); beat(); };

  const api = {
    unlock() {
      if (dead) return;
      if (!ctx) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch { try { ctx = new C(); } catch { ctx = null; return; } } }
      if (ctx.state !== 'running') { unlockAt = performance.now(); boot(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(); } // iOS wants a sound in the tap itself
      api.resume();
    },
    set({ sfx, music } = {}) {
      sfxV = clamp(num(sfx, sfxV), 0, 1); musV = clamp(num(music, musV), 0, 1);
      if (G) { glide(G.sfx.gain, sfxV); glide(G.amb.gain, sfxV); glide(G.mus.gain, musV); }
    },
    play(name, o) { if (Object.hasOwn(S, name) && !/^(d|st)_/.test(name)) fire(name, name, o); },
    step(surface, o) { const k = 'st_' + surface; if (!Object.hasOwn(S, k)) return; if (last.step === k && rnd() < 0.5) o = { ...o, pitch: 1.06 }; last.step = k; fire('step', k, o); },
    music(mode) {
      const m = Object.hasOwn(MODE, mode ?? '') ? mode : null; if ((M0 && !M0.next ? M0.mode : M0 && M0.next) === m || (!M0 && !m)) return;
      if (M0 && M0.ready && M0.mode === 'race' && m === 'final') { M0.next = m; return; } // the last stretch kicks in on the next bar
      if (G) hush(m ? 0.06 : 0.2);
      M0 = m ? mk(m) : null; if (G) { applyZone(0.3); beat(); }
    },
    zone(k) { const z = Number.isInteger(k) && k >= 0 && k < 6 ? k : -1; if (z === zoneK) return; zoneK = z; applyZone(); },
    wind(v) { const w = clamp(num(v, 0), 0, 1); if (Math.abs(w - windV) < 0.02 && w) return; if (w === windV) return; windV = w; applyWind(); },
    suspend() { if (!ctx || offline || dead || sleepT) return; if (G) glide(G.out.gain, 0, 0.012); sleepT = setTimeout(() => { sleepT = 0; if (ctx) ctx.suspend().catch(() => {}); }, 60); },
    resume() { if (!ctx || dead) return; clearTimeout(sleepT); sleepT = 0; if (!offline && ctx.state !== 'running') ctx.resume().catch(() => {}); boot(); glide(G.out.gain, 1, 0.02); },
    close() { dead = true; clearInterval(timer); if (worker) worker.terminate(); worker = null; clearTimeout(bakeTimer); clearTimeout(bakeTimer2); clearTimeout(sleepT); if (ctx && ctx.close && !offline) ctx.close().catch(() => {}); ctx = G = M0 = null; bufs.clear(); jobs.clear(); todo.length = 0; },
  };
  if (testCtx) { ctx = testCtx; api.test = { pump, names: all, voices, notes, bake() { const r = {}; for (const j of [...todo]) { const t = performance.now(); need(j.id, true); r[j.id] = performance.now() - t; } todo.length = 0; return r; }, state: () => M0, left: () => jobs.size }; boot(); }
  if (offline) bakeHere(); else bakeAway();
  return api;
}

if (typeof document === 'undefined' && globalThis.self?.name === 'wok-audio') self.onmessage = () => {
  const b = bakery((id, chans, f) => self.postMessage({ id, chans, f }, chans.map((c) => c.buffer)));
  for (const j of b.todo) while (!b.step(j));
  self.postMessage({ end: true });
};
