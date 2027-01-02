// WOLKENTUIN audio: every sound and the music are made here, in code. No sound files, nothing from anywhere else.
//   unlock() in the first tap (any touch does it by itself), before that it is silent   set({ sfx, music }) 0..1   suspend() resume() close()
//   on(event, p, { vol, pan, dist })   an event of W.ev (or its name) -> its sound; { type: 'echo', kind, species, x, y, z } a creature
//   flow(p, dt, yaw)     every frame, the runner you play: footsteps, wind, umbrella, what is near, and how full the music is
//   play(name, { vol, pan, pitch, dist })   by hand: a name of S, of TUNES (echo/music.js) or of a voice ('call' with { species, stage })
//   music('walk' | 'battle' | 'win' | 'lose' | null | 'off')   null: back to the calm music of the place
//   voice(who) whose voice you have   grunt('jump' | 'land' | 'climb' | 'push' | 'ouch' | 'oh' | 'glad' | 'yawn', { vol }) -> was it heard (echo/voices.js; when: echo/feel.js)
//   zone(k, key) the place you are in   sky({ phase, weather }) the hour and the weather: crickets, birds, rain, and how it is played
//   step(surface), wind(0..1)   only for who does not use flow()
// Sounds and the notes of the instruments are baked once into small buffers, in a worker (this same file, see the
// bottom); without a worker in small slices. Playing one is then only a buffer, a gain and a pan. The hall is a real
// convolution with an echo that is also made here. Never more than 24 things sound at once.
import { AREAS, createBand, TUNES, KINDS, sounds, penta } from './echo/music.js';
import { voices } from './echo/voices.js';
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
// V: a voice: pitch points f, vowels v (one after the other), breath br, fs how small the throat is; n > 1 = more voices round that pitch
const V = ({ t = 0, d = 0.3, f = [400], v = 'a', g = 1, br = 0.06, a = 0.02, c = 0.8, n: many = 1, spread = 0, fs = 1.12 }) => (b) => run(b, t, d, a, c, (n) => {
  const F = [svf(), svf(), svf()], ph = [], mul = [], ws = [], vb = [];
  for (let j = 0; j < many; j++) { ph.push(rnd()); mul.push(Math.pow(2, rnd(-spread, spread))); vb.push(rnd(4, 6.5)); ws.push(0); }
  const at = (l, x) => { const y = x * (l.length - 1), i = Math.min(l.length - 2, y | 0); return l.length < 2 ? l[0] : l[i] + (l[i + 1] - l[i]) * (y - i); };
  return (i) => {
    if (!(i & 31)) {
      const x = i / n, p = at(f, x), y = x * (v.length - 1), k = Math.min(v.length - 1, y | 0), A = VOW[v[k]], B = VOW[v[Math.min(v.length - 1, k + 1)]];
      for (let j = 0; j < 3; j++) F[j].set((A[j] + (B[j] - A[j]) * (y - k)) * fs, 5 + j * 2);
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
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const chime = (t, m, k = 0.9, g = 0.4) => [M({ t, f: hz(m), r: GLASS, k, g, tilt: 0.28 }), M({ t, f: hz(m) * 1.003, k: k * 0.8, g: g * 0.4 }), N({ t, d: 0.012, f: 5000, g: g * 0.2, c: 3 })];
const bell = (t, m, k = 3, g = 0.3) => [M({ t, f: hz(m), r: BELL, k, g, tilt: 0.84, damp: 0.85 }), M({ t, f: hz(m) * 1.0045, r: [0.5, 1, 2], k: k * 0.9, g: g * 0.5, tilt: 0.8 }), N({ t, d: 0.03, f: 1800, g: g * 0.5, c: 3 })];
const air = (o) => N({ q: 0.8, a: 0.04, c: 1.7, ...o }), thud = (f, g = 1, d = 0.13, t = 0) => T({ t, d, f, f2: f * 0.5, p: 0.5, g, c: 2.6, h: [1, 0.3] }), tick = (n, t0, t1, f0, f1, g) => many(n, () => N({ t: rnd(t0, t1), d: rnd(0.008, 0.022), f: rnd(f0, f1), q: 2, g: g * rnd(0.4, 1), c: 3 }));
const string = (t, m, g = 0.5, d = 1.2) => (b) => { const o = zither(d)(hz(m))[0][0], i0 = (t * SR) | 0; for (let i = 0; i < o.length && i0 + i < b.length; i++) b[i0 + i] += o[i] * g * (1 - i / o.length); }; // a string of the zither, inside a sound
const S = {
  // ---- moving
  wings: [0.3, 0.5, () => [0, 0.11, 0.21, 0.32].flatMap((t, i) => [air({ t, d: 0.09, f: 520, f2: 1300, p: 0.6, g: 0.9 - i * 0.15, a: 0.012 }), N({ t, d: 0.05, f: 340, q: 0.8, g: 0.5 - i * 0.08, c: 2 })]), 3],
  rustle: [0.24, 0.45, () => [0, 0.05, 0.12, 0.2, 0.27].flatMap((t, i) => [N({ t, d: 0.05, f: 2900 + i * 300, q: 0.7, g: 0.6 - i * 0.08, a: 0.004, c: 2 }), air({ t, d: 0.1, f: 3600, g: 0.25 })]), 3],
  brush: [0.24, 0.35, () => [air({ d: 0.26, f: 1800, f2: 3400, p: 0.6, g: 0.8, a: 0.05 }), N({ t: 0.04, d: 0.12, f: 3000, q: 0.7, g: 0.35, a: 0.03, c: 2 })], 3],
  drone: [0.3, 1.4, () => [T({ d: 1.3, f: 132, f2: 128, p: 0.5, g: 0.8, a: 0.25, c: 1.2, h: [1, 0.5, 0.3] }), T({ d: 1.3, f: 198, f2: 196, p: 0.5, g: 0.4, a: 0.3, c: 1.2, h: [1, 0.3] })], 2],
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
  mantle: [0.34, 0.42, () => [N({ d: 0.05, f: 700, g: 0.9, c: 2.8 }), N({ t: 0.09, d: 0.05, f: 820, g: 0.8, c: 2.8 }), air({ t: 0.1, d: 0.28, f: 600, f2: 1500, g: 0.6 }), air({ t: 0.1, d: 0.16, f: 1300, g: 0.16, a: 0.04 })], 2],
  // PRINCESS WINGS: ice that opens: a breath of air, and small glass bells that run up; shut: two of them down
  wings_glide: [0.42, 1.1, () => [air({ d: 0.34, f: 420, f2: 1500, g: 0.9, a: 0.07 }), many(6, (i) => M({ t: 0.03 + i * 0.045, f: 1320 * [1, 1.125, 1.335, 1.5, 1.78, 2][i] * rnd(0.995, 1.005), r: GLASS, k: 0.34, g: 0.17, a: 0.004 })), many(3, (i) => air({ t: 0.42 + i * 0.4, d: 0.24, f: 380, f2: 620, g: 0.5 - i * 0.13, a: 0.08 })), air({ t: 0.2, d: 0.8, f: 3800, f2: 5200, g: 0.12, a: 0.2 })], 2],
  wings_fold: [0.26, 0.5, () => [air({ d: 0.2, f: 1100, f2: 420, g: 0.6, a: 0.02 }), M({ t: 0.02, f: 1760, r: GLASS, k: 0.2, g: 0.14 }), M({ t: 0.1, f: 1320, r: GLASS, k: 0.26, g: 0.16 })], 2],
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
  gem: [0.4, 2.2, () => [many(6, (i) => string(i * 0.05, 57 + penta(i + 2), 0.3 + i * 0.03, 1)), [62, 69, 74].map((m, i) => string(0.3 + i * 0.016, m, 0.5, 1.6)), [81, 86, 90, 93].map((m, i) => chime(0.32 + i * 0.08, m, 1.1, 0.2))], 1, true, 0.32],
  check: [0.4, 2.6, () => [bell(0, 62, 2.4, 0.3), bell(0.004, 69, 1.8, 0.12), N({ d: 0.04, f: 700, g: 0.3, c: 3 }), [81, 86].map((m, i) => chime(0.16 + i * 0.1, m, 0.9, 0.1))], 1, true, 0.35],
  gong: [0.72, 6, () => [thud(95, 0.9, 0.35), N({ d: 0.1, f: 700, g: 0.5 }), [1, 1.51, 2.01, 2.68, 3.07].map((q) => [-0.3, 0.35].map((e) => M({ f: 98 * q + e * rnd(0.7, 1.3), k: 7 / Math.sqrt(q), g: q === 1 ? 0.3 : 0.34 / q ** 0.3 }))), [3.96, 4.55, 5.42, 6.21, 7.3, 8.65, 10.1].map((q, i) => M({ f: 98 * q + rnd(-1, 1), k: 6 - i * 0.4, g: 0.26 * 0.9 ** i, a: 0.3 + i * 0.05, damp: 0 }))], 1, true, 0.3],
  go: [0.62, 2, () => [[62, 69, 74, 78].map((m, i) => string(i * 0.014, m, 0.6, 1.9)), bell(0, 62, 2, 0.16), thud(90, 1, 0.3), air({ d: 0.8, f: 900, f2: 3000, g: 0.25, a: 0.08 })], 1, false, 0.3],
  finish: [0.7, 4.2, () => [[2, 3, 4, 5, 6, 7, 8, 9, 10].map((q, i) => string(i * 0.06, 57 + penta(q), 0.4, 1.2)), [50, 62, 69, 74, 78, 81].map((m, i) => string(0.6 + i * 0.016, m, 0.55, 2.8)), bell(0.6, 50, 3.4, 0.28), [86, 90, 93, 98].map((m, i) => chime(0.75 + i * 0.14, m, 1.5, 0.12)), thud(70, 1, 0.5, 0.6)], 1, true, 0.35],
  confetti: [0.3, 1.4, () => [tick(60, 0, 1.2, 2400, 6500, 0.5), air({ d: 1, f: 1800, f2: 900, g: 0.4, a: 0.1 }), many(6, (i) => chime(0.1 + i * 0.13, 86 + penta(rnd(8) | 0), 0.5, 0.08))], 2, false, 0.2],
  pick: [0.46, 0.8, () => [chime(0, 81, 0.5, 0.4), chime(0.06, 86, 0.7, 0.4), air({ d: 0.3, f: 2400, f2: 4200, g: 0.2 })], 1, false, 0.25],
  power: [0.5, 1, () => [air({ d: 0.7, f: 500, f2: 3200, g: 0.9, a: 0.1 }), many(4, (i) => string(0.05 + i * 0.05, 69 + penta(i * 2), 0.4, 0.8))], 1, false, 0.25],
  laugh: [0.46, 1, () => { const p = rnd(0.94, 1.08); return many(5, (i) => { const t = i * 0.15, f = [420, 480, 520, 460, 390][i] * p; return V({ t, d: 0.13 + (i === 4 ? 0.08 : 0), f: [f * 1.06, f, f * 0.84], v: ['e', 'e', 'i', 'e', 'a'][i], g: 1, br: 0.3, a: 0.02, c: 1 }); }); }, 3, false, 0.15],
  emote: [0.42, 0.5, () => { const p = rnd(0.94, 1.08); return [V({ d: 0.14, f: [360 * p, 420 * p], v: 'o', g: 1, a: 0.02, br: 0.2 }), V({ t: 0.17, d: 0.26, f: [440 * p, 600 * p, 480 * p], v: 'oa', g: 1.1, a: 0.02, br: 0.2 })]; }, 3, false, 0.15],
  // ---- buttons: small wood and a drop of glass
  ui_tap: [0.3, 0.2, () => [M({ f: 740, r: HOLLOW, k: 0.05, g: 0.7 }), M({ f: hz(86), r: GLASS, k: 0.14, g: 0.18, tilt: 0.3 }), thud(200, 0.2, 0.04)], 1],
  ui_back: [0.3, 0.22, () => [M({ f: 560, r: HOLLOW, k: 0.06, g: 0.8 }), M({ f: hz(79), r: GLASS, k: 0.14, g: 0.16, tilt: 0.3 })], 1],
  ui_no: [0.3, 0.24, () => [M({ f: 330, r: HOLLOW, k: 0.06, g: 0.7 }), M({ t: 0.08, f: 277, r: HOLLOW, k: 0.07, g: 0.6 })], 1], // not now (echo/duel_ui.js): two soft knocks down
  ui_equip: [0.38, 0.6, () => [air({ d: 0.2, f: 700, f2: 2200, g: 0.6 }), M({ t: 0.08, f: 520, r: HOLLOW, k: 0.08, g: 0.6 }), chime(0.1, 81, 0.5, 0.25)], 1, false, 0.15],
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
const LOOP = {
  crickets: [0.008, () => [bed(520, 0.1, 0.6, 'b'), dots(9, (t) => many(5, (i) => T({ t: t + i * 0.045, d: 0.03, f: 4150, g: 0.05, a: 0.006, c: 1 }))), dots(5, (t) => many(8, (i) => T({ t: t + i * 0.03, d: 0.022, f: 4900, g: 0.02, a: 0.005, c: 1 })))]],
  leaves: [0.012, () => [bed(620, 0.5, 0.6, 'b', 0.33, 0.45), bed(2900, 0.22, 0.6, 'b', 0.5, 0.6), dots(16, (t) => N({ t, d: rnd(0.3, 0.7), f: rnd(2600, 4600), q: 0.8, g: 0.1, a: 0.15, c: 1.2 }))]],
  brook: [0.024, () => [bed(900, 0.14, 0.6, 'b', 0.5, 0.3), dots(34, (t) => T({ t, d: rnd(0.05, 0.12), f: rnd(320, 680), f2: rnd(640, 1250), g: rnd(0.05, 0.16), a: 0.012 }))]],
  falls: [0.045, () => [bed(520, 0.6, 0.6, 'b'), bed(1500, 0.4, 0.6, 'b', 0.33, 0.25), bed(3800, 0.14, 0.6, 'b'), dots(20, (t) => T({ t, d: rnd(0.06, 0.14), f: rnd(220, 480), f2: rnd(500, 900), g: 0.06, a: 0.015 }))]],
  rain: [0.021, () => [bed(3400, 0.3, 0.5, 'b', 0.33, 0.2), bed(900, 0.16, 0.6, 'b'), dots(150, (t) => N({ t, d: rnd(0.008, 0.03), f: rnd(1600, 5600), g: rnd(0.06, 0.4), c: 2.4 })), dots(24, (t) => T({ t, d: 0.04, f: rnd(600, 1100), f2: rnd(1100, 1900), g: 0.08, a: 0.004 }))]],
  fire: [0.022, () => [bed(260, 0.4, 0.7, 'l', 1.33, 0.4), dots(46, (t) => N({ t, d: rnd(0.006, 0.025), f: rnd(900, 3400), g: rnd(0.1, 0.7), c: 2.8 }))]],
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
const PADL = 4; // seconds of the pad: it closes on itself, so a chord may last as long as it wants
const strings = (f) => { const X = 0.6, n = (PADL * SR) | 0, m = ((PADL + X) * SR) | 0, x = m - n, w = bowed(f, [[290, 0.5, 90], [520, 0.5, 160]], 1100), out = [new Float32Array(m), new Float32Array(m)]; // six players, soft and low
  for (let v = 0; v < 6; v++) { const det = 1 + (v - 2.5) * 0.0024 + rnd(-0.0006, 0.0006), vr = rnd(4.2, 5.4), p0 = rnd(), pan = v / 5, gl = Math.sqrt(1 - pan * 0.85), gr = Math.sqrt(0.15 + pan * 0.85); let p = rnd(), dr = 0; for (let i = 0; i < m; i++) { if (!(i & 255)) dr += (rnd(-1, 1) - dr) * 0.06; p += f * det * (1 + 0.003 * sin(vr * i / SR + p0) + 0.0015 * dr) / SR; const s = (rd(w, p) * 0.7 + sin(p) * 0.5) * 0.2 * (1 + dr * 0.12); out[0][i] += s * gl; out[1][i] += s * gr; } }
  return [out.map((b) => { for (let i = 0; i < x; i++) { const q = i / x; b[i] = b[i] * Math.sqrt(q) + b[n + i] * Math.sqrt(1 - q); } return b.slice(0, n); }), f]; };
const ring = (f) => { const b = new Float32Array(2.2 * SR); chime(0, 69 + 12 * Math.log2(f / 440), 1.9, 0.5).flat(9).forEach((l) => l(b)); return [[b], f]; };
const INS = { // [loudness, base notes, maker]
  gz: [0.5, [38, 45, 50, 55, 60, 65, 70, 75, 80, 86], zither()], pp: [0.46, [62, 68, 74, 80, 86], pluck({ d: 1.2, bright: 5200, ring: 2.6, pick: 0.2, pos: 0.1, body: [330, 640, 1250], twin: 0, loss: 9 })],
  bs: [0.6, [31, 38, 45], pluck({ d: 1.9, bright: 800, ring: 1.6, pick: 0.06, pos: 0.25, body: [95, 180, 300], wood: 0.7, twin: 0 })],
  fl: [0.4, [69, 74, 79, 84, 89], flute], st: [0.34, [50, 57, 64, 71], strings], bl: [0.36, [74, 82, 90, 98], ring],
};

// where the players sit: [place left..right, how much hall, how much echo]; 'hand' is for the small tunes, they follow the volume of the sounds
const SEAT = { zither: [-0.24, 0.34, 0.09], bass: [0, 0.06, 0], lead: [0.16, 0.45, 0.1], pad: [0, 0.4, 0], drum: [0.12, 0.2, 0], bell: [0.34, 0.6, 0.2], hand: [0, 0.4, 0] };

// the echo of an open pavilion: some early walls, then a soft tail that gets darker
const HALL = () => many(2, (c) => {
  const n = (2.1 * SR) | 0, d = new Float32Array(n), p = (0.016 * SR) | 0; let l = 0, l2 = 0;
  for (let i = p; i < n; i++) { const t = (i - p) / SR, k = 0.7 * Math.exp(-t * 2.2) + 0.06; l += (rnd(-1, 1) - l) * k; l2 += (l - l2) * 0.016; d[i] = (l - l2) * Math.exp(-t * 3.1) * Math.min(1, t * 60) * Math.min(1, (n - i) / 2000); }
  for (const [t, g] of [[0.011, 0.5], [0.019, -0.4], [0.027, 0.36], [0.041, -0.28], [0.058, 0.2]]) d[((t + c * 0.0033) * SR) | 0] += g * 0.5;
  return d;
});

Object.assign(S, sounds({ T, N, M, V, many, rnd, chime, bell, string, thud, air, tick, HOLLOW, CLAY, GLASS })); // voices, signs and small life
Object.assign(S, voices({ V, N, air, rnd })); // the small voice of who you are: g_<who>_<kind>

/* ---------- the bakery: a job is a list of small steps; the last one makes it equally loud and hands it over ---------- */
const variants = (k) => S[k][3] || 1, all = Object.keys(S);
const small = (b) => { const o = new Int16Array(b.length); for (let i = 0; i < b.length; i++) o[i] = clamp(b[i], -1, 1) * 32767; return o; }; // half the memory until it is played for the first time
function bakery(done) {
  const todo = [], jobs = new Map();
  const store = (id, chans, level, fHz) => { // the loudest 40 ms decide, peaks stay under 0.97
    let pk = 0, rm = 0;
    for (const b of chans) { const w = 1280; for (let i = 0; i < b.length; i += w) { let s = 0; const e = Math.min(b.length, i + w); for (let j = i; j < e; j++) { const v = b[j]; s += v * v; if (v > pk) pk = v; else if (-v > pk) pk = -v; } s = Math.sqrt(s / w); if (s > rm) rm = s; } }
    const g = Math.min(level * 0.42 / (rm || 1), 0.97 / (pk || 1));
    for (const b of chans) { for (let i = 0; i < b.length; i++) b[i] *= g; }
    done(id, chans.map(small), fHz);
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
      done(id, [small(o)]); }];
  });
  const addS = (k) => { for (let v = 0; v < variants(k); v++) sound(k + ':' + v, S[k]); }, notes = (l) => { for (const k of l) for (const m of INS[k][1]) add(k + m, () => [() => { const [ch, f] = INS[k][2](hz(m)); if (k !== 'st') ch.forEach(tail); store(k + m, ch, INS[k][0], f); }]); };
  all.filter((k) => k.startsWith('ui_')).forEach(addS); notes(['gz', 'st']); add('hall', () => [() => done('hall', HALL())]); all.filter((k) => /^(st_|jump|land|find|pick|boom|swell|bird)/.test(k)).forEach(addS);
  notes(['fl', 'bl', 'bs']); all.filter((k) => k.startsWith('d_')).forEach(addS); for (const k of ['leaves', 'falls', 'wind']) loop(k, LOOP[k]); all.filter((k) => k.startsWith('v_') && !k.endsWith('yawn')).forEach(addS); notes(['pp']);
  all.filter((k) => !jobs.has(k + ':0') && !k.startsWith('g_')).forEach(addS); for (const k in LOOP) if (!jobs.has(k)) loop(k, LOOP[k]);
  return { todo, jobs, step: stepJob, addS };
}

// thrift: a phone that saves its battery. The hall is then three short delays instead of a convolution (that one alone was half of all the sound costs), the beat is slower, and
// with both volumes at nothing the whole machine sleeps.
export const ECHO = { at: [0.037, 0.047, 0.067], back: 0.55, dark: 4500, loud: 0.62 }, BEAT = [60, 120], DOZE = 2000;
export function createAudio(testCtx, { thrift = false } = {}) {
  let ctx = null, timer = 0, bakeTimer = 0, bakeTimer2 = 0, dead = false, unlockAt = -1e9, sleepT = 0;
  let sfxV = 1, musV = 0.8, low = 1, full = 0.4, fullAt = -9, energy = 0, gladT = -99, coinT = -9, coinN = 0, goodT = -9, goodN = 0;
  let G = null, dozeT = 0, doze = false; // graph; doze: asleep because nothing may sound
  const bufs = new Map(), voices = [], notes = [], loops = new Map(), TOP = 24; // sounds, notes and loops together; the notes leave two places free
  const HUSH = new Set(), band = createBand(), WISH = { mode: '', area: 'camp', phase: 'noon', weather: 'clear', full: 0.4 }, M = { on: false, ready: false, at: 0 }, NONE = {};
  const offline = !!testCtx && typeof OfflineAudioContext !== 'undefined' && testCtx instanceof OfflineAudioContext;

  /* ----- baking ----- */
  const got = (id, chans, f) => { if (dead || bufs.has(id)) return; if (thrift && id === 'hall') return void jobs.delete(id); bufs.set(id, { chans, f, buf: null }); jobs.delete(id); };
  const { todo, jobs, step: stepJob, addS } = bakery(got);
  const slice = () => {
    bakeTimer = 0; const t = performance.now(), lim = M.on && !M.ready ? 8 : 4;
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
  const heavy = (id) => Object.hasOwn(LOOP, id) || /^(hall|gong|finish|gem|check|lantern|respawn|st\d|v_|sign_|fx_|boom|thunder|chest)/.test(id);
  const need = (id, force) => { const j = jobs.get(id); if (j && (force || !heavy(id))) while (!stepJob(j)); return bufs.get(id); };
  const buffer = (id) => { const e = need(id); if (!e) return null; if (!e.buf) { e.buf = ctx.createBuffer(e.chans.length, e.chans[0].length, SR); e.chans.forEach((c, i) => { const d = e.buf.getChannelData(i); for (let q = 0; q < c.length; q++) d[q] = c[q] / 32767; }); e.chans = null; } return e; };

  /* ----- graph ----- */
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const glide = (p, v, tau = 0.05, t = ctx.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  const panner = (v, to) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = clamp(v, -1, 1); p.connect(to); return p; };
  let laying = null; const hall = (all = false) => { // the echo comes from the bakery too; until it is there the sounds are dry
    if (!G || thrift || G.hall.buffer || !laying && !need('hall')) return; laying ||= layHall(); while (!laying.next().done) if (!all) return; laying = null; // a piece a beat: in one go it held up the picture of your first touch
  };
  const layHall = function* () {
    const { chans } = bufs.get('hall'), r = ctx.sampleRate, n = (chans[0].length * r / SR) | 0, b = ctx.createBuffer(2, n, r);
    for (const [k, c] of chans.entries()) { const d = b.getChannelData(k), q = SR / r; for (let i = 0; i < n - 2; i++) { const x = i * q, y = x | 0; d[i] = c[y] + (c[y + 1] - c[y]) * (x - y); if (i % 16384 === 16383) yield; } } G.hall.buffer = b; bufs.get('hall').chans = null;
  };
  const build = () => {
    const clip = ctx.createWaveShaper(), cv = new Float32Array(2049); // soft ceiling: straight up to 0.7, never past 0.96
    for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); }
    clip.curve = cv; clip.connect(ctx.destination);
    const comp = (th, ratio, at, re, knee, to) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ratio; c.attack.value = at; c.release.value = re; c.knee.value = knee; c.connect(to); return c; };
    const out = gain(1, clip), lim = comp(-7, 20, 0.001, 0.09, 3, out), glue = comp(-18, 2, 0.012, 0.25, 14, gain(0.86, lim));
    G = { out, sfx: gain(sfxV, glue), mus: gain(musV, glue), amb: gain(sfxV, glue) }; const eq = (type, f, g, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = g; b.Q.value = q; b.connect(to); return b; }; G.duck = gain(0.86, eq('peaking', 400, -2.5, 0.8, eq('highshelf', 2300, 5.5, 0.7, G.mus))); // less wool, more air
    if (thrift) { const f = ctx.createBiquadFilter(), sum = gain(ECHO.loud, f); f.type = 'lowpass'; f.frequency.value = ECHO.dark; f.connect(glue); G.hall = gain(1); ECHO.at.forEach((s, i) => { const d = ctx.createDelay(0.1), b = gain(ECHO.back, d); d.delayTime.value = s; G.hall.connect(d); d.connect(b); d.connect(panner(0.7 * (i - 1), sum)); }); }
    else { G.hall = ctx.createConvolver(); G.hall.connect(gain(1.5, glue)); } G.sfxWet = gain(sfxV, G.hall); G.musOut = gain(musV, G.hall); G.musWet = gain(1, G.musOut); // both follow their own volume
    const dl = ctx.createDelay(1), dl2 = ctx.createDelay(1), fb = gain(0.3), ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2400; G.echo = gain(1, ef); ef.connect(dl); dl.connect(dl2); dl2.connect(fb); fb.connect(dl); dl.connect(panner(-0.6, G.duck)); dl2.connect(panner(0.6, gain(0.7, G.duck))); G.dl = [dl, dl2];
    G.grp = {}; for (const k in SEAT) { const [p, wet, eko] = SEAT[k], own = k === 'hand', g = gain(1), to = own ? G.sfx : G.duck; g.connect(p ? panner(p, to) : to); g.connect(gain(wet, own ? G.sfxWet : G.musWet)); if (eko) g.connect(gain(eko, G.echo)); G.grp[k] = g; }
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
  const live = (t, soon = 0) => { let n = voices.length + loops.size; for (const q of notes) if (q.end > t && q.t < t + soon) n++; return n; }; // what sounds now or very soon
  const steal = (v) => { const t = ctx.currentTime; voices.splice(voices.indexOf(v), 1); v.g.gain.setTargetAtTime(0, t, 0.012); try { v.s.stop(t + 0.08); } catch { /* already over */ } };
  const awake = () => ctx && G && (offline || ctx.state === 'running' || performance.now() - unlockAt < 400);
  const fire = (key, name, o) => {
    if (!awake() || sfxV <= 0) return;
    const { vol, pan, pitch, dist } = o || {}, d = Math.max(0, num(dist, 0)), t = ctx.currentTime;
    const level = clamp(num(vol, 1), 0, 1.5) / (1 + (d / 8) ** 1.7) * rnd(0.88, 1); if (level < 0.012) return;
    const same = voices.filter((v) => v.key === key), quiet = (l) => l.reduce((a, b) => (loud(b, t) < loud(a, t) ? b : a));
    const max = key === 'step' ? 4 : key.startsWith('v_') || S[name][1] > 2 ? 2 : 4;
    if (same.some((v) => t - v.t0 < 0.02 && v.level >= level)) return; // twice in the same frame: one sound is enough
    for (const l of [same.length >= max ? same : null, live(t, 0.5) >= TOP ? voices : null]) { if (!l) continue; if (!l.length) return; const q = quiet(l); if (!voices.includes(q)) continue; if (loud(q, t) > level) return; steal(q); }
    let r = clamp(num(pitch, 1), 0.25, 4) * (/^(gong|go|finish|gem|check|lantern|perfect|coin|ui|respawn|pick|power|find|chest|chime|sign|photo|pet)/.test(name) ? 1 : rnd(0.94, 1.06));
    if (name === 'coin') { coinN = t - coinT < 1.6 ? Math.min(coinN + 1, 10) : 0; coinT = t; r *= Math.pow(2, (penta(coinN) - 5) / 12); } // a row of coins climbs, after a pause it starts again
    if (name === 'perfect') { goodN = t - goodT < 6 ? Math.min(goodN + 1, 5) : 0; goodT = t; r *= Math.pow(2, penta(goodN) / 12); }
    const v = start(name + ':' + (o?.nr ?? (rnd(variants(name))) | 0), level, r, num(pan, 0), d > 2 ? Math.max(500, 17000 * Math.exp(-d / 13)) : 2e4, 0, (S[name][5] || 0.04) * (1 + Math.min(1, d / 12)));
    if (v) v.key = key;
    if (/^(gong|go|finish|gem|check|lantern|chest)$/.test(name) && level > 0.3) { const p = G.duck.gain, l = name === 'finish' || name === 'chest'; p.cancelScheduledValues(t); p.setTargetAtTime(l ? 0.27 : 0.52, t, 0.05); p.setTargetAtTime(0.86, t + (l ? 2 : 0.7), 0.7); } // the music steps back
  };

  // the voice of who you are (echo/voices.js). Only that one is made, a small piece at a time; what is not there yet is not heard
  const throat = { who: '', nr: {}, timer: 0 };
  const voice = (who) => {
    if (who === throat.who || dead || !Object.hasOwn(S, `g_${who}_jump`)) return; const mine = (k) => k.startsWith('g_'); for (const k of [...bufs.keys()]) if (mine(k)) bufs.delete(k); for (const k of [...jobs.keys()]) if (mine(k)) jobs.delete(k);
    throat.who = who; const l = all.filter((k) => k.startsWith(`g_${who}_`)); l.forEach(addS); const ids = l.flatMap((k) => many(variants(k), (v) => k + ':' + v)); clearTimeout(throat.timer);
    const next = () => { while (ids.length && !jobs.has(ids[0])) ids.shift(); if (!ids.length || dead || throat.who !== who) return; stepJob(jobs.get(ids[0])); throat.timer = setTimeout(next, 45); }; if (offline || testCtx) return; throat.timer = setTimeout(next, 1500);
  };
  const grunt = (kind, o) => { // true: it was heard. Never the same one twice in a row
    const name = `g_${throat.who}_${kind}`; if (!Object.hasOwn(S, name) || !awake() || sfxV <= 0) return false; const n = variants(name); let nr = (rnd(n)) | 0; if (n > 1 && nr === throat.nr[kind]) nr = (nr + 1) % n; if (!testCtx && !bufs.has(name + ':' + nr)) return false; throat.nr[kind] = nr; fire('grunt', name, { ...o, nr }); return true;
  };

  /* ----- sounds that go on: hold(name, how loud, speed, cut); at 0 it fades and stops ----- */
  const hold = (name, v, rate = 1, cut = 0, tau = 0.08) => {
    let l = loops.get(name); if (!l) { if (v < 0.01) return; if (!awake() || live(ctx.currentTime, 0.5) >= TOP) return; /* full: it is asked for again every picture and comes in softly, so it waits for a place */ const e = buffer(name); if (!e) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0, G.amb); f.type = 'lowpass'; f.frequency.value = cut || 15000; f.Q.value = 0.5; s.buffer = e.buf; s.loop = true; s.connect(f); f.connect(g); if (name === 'hum' || name === 'flap') g.connect(gain(0.12, G.sfxWet)); s.start(ctx.currentTime, rnd(LEN)); loops.set(name, l = { s, f, g, v: -1, r: 0, c: 0, off: 0 }); }
    const t = ctx.currentTime; if (Math.abs(v - l.v) > 0.015 || (v === 0 && l.v)) { l.v = v; glide(l.g.gain, v, tau); } if (Math.abs(rate - l.r) > 0.01) { l.r = rate; glide(l.s.playbackRate, rate, 0.1); } if (cut && Math.abs(cut - l.c) > 40) { l.c = cut; glide(l.f.frequency, cut, 0.12); }
    if (v < 0.01) { l.off ||= t; if (t - l.off > tau * 6 + 0.6) { try { l.s.stop(); } catch { /* over */ } l.g.disconnect(); loops.delete(name); } } else l.off = 0; // silent loops cost nothing
  };

  /* ----- notes: the band looks half a second ahead and writes one eighth at a time ----- */
  const drop = (n, t, f) => { const p = n.g.gain; p.cancelScheduledValues(t); if (n.t > t) p.setValueAtTime(0, t); else p.setTargetAtTime(0, t, f); n.end = Math.min(n.end, t + f * 4); const z = Math.max(n.t, t) + f * 7; if (z < n.z) try { n.s.stop(n.z = z); } catch { /* over */ } }; // never later than it would have stopped by itself: hushed again and again (one short fight after another) it went on and on, unheard
  const emit = (id, t, vol, hzOr, group, len = 0, { bend = 0, up = 0, off = 0.06 } = NONE) => {
    const own = group === 'hand'; if (vol <= 0.004 || (own ? sfxV : musV) <= 0) return; const e = buffer(id); if (!e) return;
    let c = 0, mus = 0, old = null, lo = 9; for (const n of notes) if (n.end > t && n.t < t + 0.6) { c++; if (!n.own) mus++; if (n.t < t - 0.02) { const l = n.held ? n.vol : n.vol * Math.exp(-2.2 * (t - n.t)); if (l < lo) { lo = l; old = n; } } } // full? the note that has nearly died makes room
    for (const v of voices) if (v.t0 + v.dur > t) c++; c += loops.size; if (c >= TOP - 2) return; if (c >= TOP - 5 || (!own && mus >= 11)) { if (!old) return; drop(old, Math.max(t - 0.1, ctx.currentTime), 0.02); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), r = e.f ? hzOr / e.f : hzOr, held = id.startsWith('st') && !id.includes(':'); s.buffer = e.buf;
    if (bend) { s.playbackRate.setValueAtTime(r * bend, t); s.playbackRate.setValueAtTime(r * bend, t + 0.03); s.playbackRate.linearRampToValueAtTime(r, t + 0.11); } else s.playbackRate.setValueAtTime(r, t);
    if (up) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(up, len || up)); } else g.gain.setValueAtTime(vol, t); if (len) g.gain.setTargetAtTime(0, t + Math.max(len, up), off);
    s.connect(g); g.connect(G.grp[group]); if (held) { s.loop = true; s.start(t, rnd(PADL)); } else s.start(t); const stop = t + Math.max(len, up) + off * 7; if (len || held) s.stop(stop);
    const n = { s, g, z: len || held ? stop : 1e9, t, vol, own, held, end: Math.min(held ? 1e9 : t + e.buf.duration / r, len || held ? stop - off * 3 : 1e9) }; notes.push(n); s.onended = () => { const i = notes.indexOf(n); if (i >= 0) notes.splice(i, 1); g.disconnect(); };
  };
  // A tune is written ahead: what started since then did not count on its notes. Just before they begin the quietest thing that is sounding makes room, never the pads or the tune itself.
  const room = () => {
    const t = ctx.currentTime; for (let over = live(t, 0.15) - TOP; over > 0; over--) {
      let v = null, n = null, lo = 9; for (const q of voices) { const l = loud(q, t); if (l < lo) { lo = l; v = q; } }
      for (const q of notes) if (!q.own && !q.held && q.t < t && q.end > t + 0.05) { const l = q.vol * Math.exp(-2.2 * (t - q.t)); if (l < lo) { lo = l; n = q; } }
      if (n) drop(n, t, 0.01); else if (v) steal(v); else return;
    }
  };
  const say = (what, midi, vol, len, o, t) => { t += o?.at || 0; const to = o?.to || 'hand'; if (Object.hasOwn(S, what)) return emit(what + ':' + (rnd(variants(what)) | 0), t, vol, rnd(0.985, 1.015), to); const bs = INS[what][1]; let b = bs[0]; for (const x of bs) if (Math.abs(x - midi) < Math.abs(b - midi)) b = x; emit(what + b, t, vol, hz(midi), to, len, o || NONE); };
  const write = (what, midi, vol, len, o) => say(what, midi, vol, len, o, M.at), hush = (f) => { const t = ctx.currentTime; for (const n of [...notes]) if (!n.own) drop(n, t, f); };
  const pump = (until) => {
    if (G) room(); if (!M.on || !G) return; const now = ctx.currentTime;
    if (!M.ready) { if (!offline && [...jobs.keys()].some((id) => /^(gz|st\d)/.test(id))) return; M.ready = true; M.at = Math.max(M.at, now + 0.1); echoTime(); }
    WISH.full = now - fullAt < 3 ? full : 0.4; band.want(WISH); if (M.at < now) M.at = now + 0.05; // after a long hang: go on from here
    while (M.at < until) { const a = band.area, m = band.mode; M.at += band.tick(write); if (a !== band.area || m !== band.mode) echoTime(); }
  };
  const echoTime = () => G.dl.forEach((d) => glide(d.delayTime, clamp(22.5 / band.bpm, 0.2, 0.5), 0.02)); // three sixteenths
  const wait = (s, f = 0.35) => { M.at = ctx.currentTime + s; hush(f); band.rest(); }; // the band puts its hands down for a while
  // a small tune in the key of the music; for the big moments the band is still first
  const BIG = /^(arrive|arrive_in|song_start|crystal_yes)$/, PAUSE = { song_start: 30, crystal_yes: 5.5, crystal_no: 3, friend: 6 };
  const tune = (name, o) => {
    if (!awake()) return; const t = ctx.currentTime + 0.01, z = o?.zone && AREAS[o.zone];
    if (name === 'arrive_in') wait(num(o?.time, 1.2) + 4); else if (name === 'arrive') { wait(o?.first === false ? 2.4 : 3.8, 0.1); band.want(WISH); band.arrive(o?.zone); if (z) WISH.area = o.zone; } else if (PAUSE[name]) wait(PAUSE[name]);
    if (BIG.test(name)) for (const n of [...notes]) if (n.own && (n.held || n.t > t)) drop(n, t, 0.12); // a big moment takes the place of the one before
    if (name === 'friend' || name === 'crystal_yes') gladT = t;
    TUNES[name]((what, midi, vol, len, q) => say(what, midi, vol * clamp(num(o?.vol, 1), 0, 1.3), len, q, t), z ? z.key : band.key, name === 'note' ? { ...o, vol: 1 } : o || NONE);
  };
  // a creature says something. The higher the voice the smaller it is; far away is soft, and never a whole crowd at once
  const creature = (kind, o, p) => {
    const id = `v_${o.species}_${kind}`, n = kind === 'splash' ? 'splash_s' : Object.hasOwn(S, id) ? id : Object.hasOwn(S, kind) ? kind : ''; if (!n) return; let d = num(o.dist, 0), pan = num(o.pan, 0);
    if (p && Number.isFinite(o.x)) { const x = o.x - p.x, z = o.z - p.z, a = num(U.yaw, num(p.yaw, 0)); d = Math.hypot(x, num(o.y, p.y) - p.y, z); pan = clamp((z * Math.sin(a) - x * Math.cos(a)) / Math.max(2.5, d), -0.8, 0.8); } if (d > 28) return;
    let c = 0; for (const v of voices) if (v.key.startsWith('v_')) c++; if (c > 3 && num(o.vol, 1) < 0.75) return;
    fire(id.startsWith(n) ? 'v_' + o.species : n, n, { vol: num(o.vol, 1), pan, dist: d, pitch: num(o.pitch, 1) * (o.stage ? 0.74 : 1) });
  };
  const beat = () => { if (!ctx || ctx.state !== 'running') return; hall(); pump(ctx.currentTime + 0.5); ambient(); calm(); };

  /* ----- the place you are in ----- */
  // [birds, crickets, leaves, fire] of each place; water is heard where it is
  const LIFE = { camp: [0.8, 0.8, 0.5, 0], resto: [0.7, 0.5, 0.3, 0], meadow: [1, 1, 0.7, 0], grove: [1, 0.9, 1, 0], falls: [0.6, 0.5, 0.4, 0], ember: [0.35, 0.6, 0.4, 0.6], crags: [0.25, 0.15, 1, 0], moon: [0.1, 0.7, 0.35, 0] };
  const AIR = { clear: 0.5, breeze: 1, rain: 0.5, storm: 1.4, mist: 0.25 }; let birdT = 0, nightT = 0, stormT = 0, skyK = 0;
  const ambient = () => {
    const [birds, bugs, leaves, fire0] = LIFE[WISH.area], ph = WISH.phase, night = ph === 'night' ? 1 : ph === 'dusk' ? 0.15 + 0.7 * skyK : ph === 'morning' ? Math.max(0, 0.35 - 1.4 * skyK) : 0, wet = WISH.weather === 'rain' ? 0.7 : WISH.weather === 'storm' ? 1 : 0, t = ctx.currentTime, q = band.mode === 'battle' ? 0.45 : 1;
    hold('crickets', bugs * night * (1 - wet) * q, 1, 0, 1.5); hold('leaves', leaves * (AIR[WISH.weather] || 0.5) * q, 0.9 + 0.12 * (AIR[WISH.weather] || 0.5), 0, 1.5); hold('rain', wet * q, 1, 0, 2); hold('fire', fire0 * q, 1, 0, 1.5);
    hold('falls', U.fall * q, 1, 700 + 9000 * U.fall, 0.5); hold('brook', U.brook * q, 1, 0, 0.5); if (!WISH.mode || q < 1) return;
    if (t > birdT) { const b = birds * (1 - night) * (1 - wet * 0.85) * (ph === 'morning' ? 1.5 : 1); if (birdT && b > 0.06) fire('bird', 'bird', { vol: rnd(0.5, 1), pan: rnd(-0.8, 0.8), dist: rnd(2, 14), pitch: rnd(0.9, 1.1) }); birdT = t + rnd(2, 7) / Math.max(0.3, b); }
    if (t > nightT) { if (nightT && night > 0.6 && !wet) { if (U.brook > 0.1 && rnd() < 0.6) fire('frog', 'frog', { vol: rnd(0.5, 1), pan: rnd(-0.6, 0.6), dist: rnd(3, 10) }); else if (WISH.area === 'grove' || rnd() < 0.3) fire('owl', 'owl', { vol: rnd(0.5, 0.9), pan: rnd(-0.7, 0.7), dist: rnd(4, 14) }); } nightT = t + rnd(6, 16); }
    if (t > stormT) { if (stormT && WISH.weather === 'storm') fire('thunder', 'thunder', { vol: rnd(0.45, 0.9), pan: rnd(-0.5, 0.5), dist: rnd(2, 8), pitch: rnd(0.8, 1.1) }); stormT = t + rnd(16, 34); }
  };
  const boot = () => { if (G || dead) return; build(); timer = offline ? 0 : setInterval(beat, BEAT[+thrift]); beat(); };
  const nod = () => { if (!thrift || offline) return; if (sfxV || musV) { clearTimeout(dozeT); dozeT = 0; if (doze) { doze = false; if (!doc?.hidden) api.resume(); } } else if (ctx && !doze && !dozeT) dozeT = setTimeout(() => { dozeT = 0; if (!dead) { api.suspend(); doze = true; } }, DOZE); };

  /* ----- everything the runner does ----- */
  const HITS = { go: 0.1, jump: 0.02, jump2: 0.05, dive: 0.07, perfect: 0.16, wall: 0.12, rail: 0.14, lift: 0.1, bounce: 0.08, glide: 0.05, coin: 0.035, lantern: 0.2, gem: 0.4, check: 0.25, smash: 0.12, letgo: 0.08 };
  const U = { walk: 0, side: 1, railT: 0, still: 0, foot: -9, near: 0, nearT: 0, fall: 0, brook: 0, yaw: undefined, p: null };
  const calm = () => { if (ctx.currentTime - fullAt > 0.4) for (const k of ['wind', 'flap', 'hum', 'scrape', 'swish', 'steam']) if (loops.has(k)) hold(k, 0); }; // nobody runs any more (finish, menu): all of it dies away
  const blow = (w) => hold('wind', w && 0.02 + 0.62 * w ** 1.5, 0.8 + 0.5 * w, 900 + 6000 * w, 0.18);
  // how near the water is: every fall and every pool a little, the nearest most
  const hear = (p, C) => {
    let f = 0, b = 0; if (C?.falls) for (const q of C.falls) { const d = Math.max(0, Math.hypot(q.x - p.x, q.z - p.z) - (q.w || 2) / 2) + 0.7 * Math.max(0, q.y - (q.drop || 0) - p.y, p.y - q.y - 4); if (d < 40) f += Math.min(1.4, (q.w || 2) / 4 + 0.3) / (1 + (d / 6) ** 2); }
    if (C?.water) for (const w of C.water) if (w.blobs && Math.abs(p.y - w.y) < 8) for (const q of w.blobs) { const d = Math.max(0, Math.hypot(w.x + q[0] - p.x, w.z + q[1] - p.z) - q[2]); if (d < 14) b = Math.max(b, 0.8 / (1 + (d / 3) ** 2)); }
    U.fall = Math.min(1, f * 0.8); U.brook = b * (1 - 0.6 * U.fall);
  };
  const flow = (p, dt = 0.016, yaw, rides = false) => {
    if (!p || !G) return; U.p = p; U.yaw = yaw; const t = ctx.currentTime, sp = Math.hypot(p.vx || 0, p.vz || 0), dead2 = p.dead > 0, g = p.ground, C = place.C;
    // steps, unless somebody else calls step()
    if (g && !p.rail && !(p.slide > 0) && !dead2 && sp > 1.2) { U.walk += sp * dt; const len = 0.95 + Math.min(sp, 10) * 0.085; if (U.walk > len) { U.walk = 0; U.side = -U.side; if (t - U.foot > 2) stepOn(floorAt(p), { vol: clamp(0.35 + sp * 0.065, 0.3, 1), pan: U.side * 0.07 }); } } else if (!g) U.walk = 0.5;
    const fall = Math.max(0, -(p.vy || 0) - 5), w = dead2 ? 0 : clamp((Math.max(sp - 5, p.glide ? 4 : 0) + fall * 0.7) / 14, 0, 1);
    blow(w); // a breath when you run, a real wind when you fly
    hold('flap', p.glide && !rides && !dead2 ? clamp(0.18 + sp * 0.014, 0, 0.34) : 0, 0.85 + sp * 0.025, 0, 0.09);
    if (p.rail && !dead2) U.railT += dt; else U.railT = 0; hold('hum', U.railT ? 0.3 : 0, 0.8 + clamp(sp / 26, 0, 0.6) + Math.min(U.railT, 4) * 0.11, 0, 0.06); // it sings higher the longer you ride
    const sl = g && p.slide > 0 && sp > 2 && !dead2, soft = sl && floorAt(p) === 'grass'; hold('scrape', p.sinking && !dead2 ? 0.26 : sl && !soft ? 0.36 : 0, p.sinking ? 0.85 : 0.8 + sp * 0.03, p.sinking ? 3200 : 5200, 0.05); hold('swish', soft ? 0.42 : 0, 0.8 + sp * 0.03, 0, 0.05);
    if ((U.nearT -= dt) < 0) { U.nearT = 0.2; U.near = 0; hear(p, C); if (C?.lifts) for (const l of C.lifts) { const d = Math.hypot(l.x - p.x, l.z - p.z), y = Math.max(0, l.y0 - p.y, p.y - l.y1); U.near = Math.max(U.near, 1 / (1 + ((Math.max(0, d - l.r) + y) / 3.2) ** 2)); } } hold('steam', U.near > 0.03 ? U.near * 0.4 : 0, p.lift ? 1.2 : 1, 0, 0.25);
    // how full the music is: speed and what you just did; less when you stand still
    U.still = sp < 0.6 && g ? U.still + dt : 0; energy = Math.max(0, energy - dt * 0.055);
    const want = U.still > 1.5 ? 0.3 : 0.4 + 0.3 * clamp(sp / 9, 0, 1) + 0.3 * energy;
    if (t - fullAt > 3) full = Math.min(full, 0.35); full += (clamp(want, 0, 1) - full) * (1 - Math.exp(-dt / (want > full ? 1.1 : 3))); fullAt = t;
  };
  const stepOn = (k, o) => fire('step', Object.hasOwn(S, 'st_' + k) ? 'st_' + k : 'st_stone', o);
  const VOL = { jump: 0.9, touch: 0.8, lantern: 0.6 }, LAMPS = 8; // only every eighth lamp on your way has a bell, the others light up without a sound
  const on = (e, p, o) => {
    const ev = typeof e === 'string' ? NONE : e, k = typeof e === 'string' ? e : e.type; if (k === 'lantern' && ev.l % LAMPS) return; if (HITS[k]) energy = Math.min(1, energy + HITS[k]); const at = (v, q) => ({ ...o, vol: num(o?.vol, 1) * v, ...q });
    switch (k) {
      case 'jump': fire('jump', ev.k === 'long' || ev.k === 'spring' ? 'jump_long' : 'jump', at(1)); break;
      case 'land': { const v = -num(ev.v, -10), fl = ev.look && floorKind(ev.look) !== 'grass' ? floorKind(ev.look) : p ? floorAt(p, ev.look) : floorKind(ev.look || 'grass'); U.walk = 0.3; if (v < 4) { stepOn(fl, at(0.9)); break; } fire('land', 'land_' + fl, at(clamp(0.28 + v * 0.045, 0.35, 1.1))); if (v > 14.5) fire('big', 'land_big', at(clamp((v - 10) / 10, 0.4, 1))); break; }
      case 'smash': { const s = place.C?.solids?.[ev.s]; fire('smash', /jar|pot|vase/.test(s?.look || '') ? 'smash_jar' : 'smash', at(1)); break; }
      case 'hit': fire('hit', 'hit', at(1)); if (!grunt('ouch', at(1))) fire('yelp', 'yelp', at(0.8)); break;
      case 'echo': creature(ev.kind, ev, p); break;
      case 'emote': fire('emote', ev.k === 'laugh' ? 'laugh' : 'emote', at(1)); break;
      case 'swept': fire('splash', 'splash', at(1)); break; case 'shieldbreak': fire('smash', 'smash_jar', at(0.7)); break; case 'claim': break;
      default: if (Object.hasOwn(S, k) && !/^(d|st)_/.test(k)) fire(k, k, at(VOL[k] ?? 1)); else if (Object.hasOwn(TUNES, k)) tune(k, o);
    }
  };

  // any touch wakes the sound, also after a phone call: a walk needs no button
  const doc = !testCtx && globalThis.document, TOUCH = ['touchend', 'pointerup', 'keydown'], wake = () => { if (!dead && !doze && (!ctx || ctx.state !== 'running')) api.unlock(); };

  const api = {
    unlock() {
      if (dead || doze) return;
      if (!ctx) { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; try { ctx = new C({ latencyHint: 'interactive' }); } catch { try { ctx = new C(); } catch { ctx = null; return; } } }
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* only newer iPhones: your own music may go on */ }
      if (ctx.state !== 'running') { unlockAt = performance.now(); boot(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(); } // iOS wants a sound in the tap itself
      api.resume(); nod();
    },
    set({ sfx, music } = {}) {
      sfxV = clamp(num(sfx, sfxV), 0, 1); musV = clamp(num(music, musV), 0, 1);
      if (G) { glide(G.sfx.gain, sfxV); glide(G.amb.gain, sfxV); glide(G.sfxWet.gain, sfxV); glide(G.mus.gain, musV * low); glide(G.musOut.gain, musV * low); } nod();
    },
    play(name, o) {
      if (Object.hasOwn(TUNES, name)) return tune(name, o); if (o?.species && KINDS.includes(name)) return creature(name, o, U.p); if (name === 'land') return on(name, null, o);
      if (name === 'finish' && ctx && ctx.currentTime - gladT < 10) return; // the joy was already heard
      const n = Object.hasOwn(S, name) ? name : Object.hasOwn(S, 'ui_' + name) ? 'ui_' + name : ''; if (n && !/^(d|st)_/.test(n)) fire(n, n, o);
    },
    on, flow, voice, grunt,
    get tap() { return awake() ? { ctx, sfx: G.amb, wet: G.sfxWet, mus: G.mus, musWet: G.musWet, loud: sfxV, music: musV } : null; }, // for the sounds of one place (echo/resto_sound.js): where they go in; null while nothing may sound
    step(surface, o) { if (G) U.foot = ctx.currentTime; U.side = -U.side; stepOn(U.p ? floorAt(U.p, surface) : floorKind(surface), { pan: U.side * 0.07, ...o }); },
    dip(k = 1, s = .17) { low = k; if (G) { glide(G.mus.gain, musV * low, s); glide(G.musOut.gain, musV * low, s); } }, // all music steps back under a great spell (combat/sound_above.js); dip() gives it back
    dim(k = 1, s = .3) { if (G) { const p = G.duck.gain; p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(.86 * k, ctx.currentTime, s); } }, // FINALE: the music steps back for a film; dim() gives it back. Not hush: that is the silence of a place, below
    quiet: false, // true: this place has a sound of its own, the calm music waits (echo/lands_sound.js); a battle still has its music
    hush(on, who = 'place', keep = false) { const was = HUSH.size > 0; if (on) HUSH.add(who); else HUSH.delete(who); if (was === HUSH.size > 0) return; this.quiet = !was; if (!keep) this.music(was ? 'walk' : 'off'); }, // more than one may ask for silence: the music of the land waits for the last of them
    music(mode) {
      if (mode === 'off') { M.on = false; WISH.mode = ''; if (G) hush(0.4); return; } if (mode == null && !M.on) return; const m = mode === 'battle' || mode === 'win' || mode === 'lose' ? mode : 'walk'; if (m === 'walk' && this.quiet) return this.music('off');
      if (M.on && WISH.mode === m) return; const was = WISH.mode; WISH.mode = m; M.on = true; if (!G) return; if (m === 'win') gladT = ctx.currentTime;
      if (was) wait(m === 'walk' ? 1.6 : 0.08, m === 'walk' ? 0.7 : 0.18); beat(); // the last notes die away, then the other music starts from its first bar
    },
    zone(k, key) { if (AREAS[key]) WISH.area = key; },
    sky(o) { if (!o) return; WISH.phase = o.phase || 'noon'; WISH.weather = o.weather || 'clear'; skyK = clamp(num(o.k, 0.5), 0, 1); },
    wind(v) { if (!G) return; const w = clamp(num(v, 0), 0, 1); blow(w); if (!w) for (const k of ['flap', 'hum', 'scrape', 'swish', 'steam']) hold(k, 0); },
    suspend() { if (!ctx || offline || dead || sleepT) return; if (G) glide(G.out.gain, 0, 0.012); sleepT = setTimeout(() => { sleepT = 0; if (ctx) ctx.suspend().catch(() => {}); }, 60); },
    resume() { if (!ctx || dead || doze) return; const awake_ = ctx.state === 'running' && !sleepT; clearTimeout(sleepT); sleepT = 0; if (!offline && ctx.state !== 'running') ctx.resume().catch(() => {}); boot(); if (!awake_ || ctx.currentTime > api.fades) glide(G.out.gain, api.faded, 0.02); }, // a tap in the middle of a fade does not break it off
    faded: 1, fades: 0, fade(k = 1, s = 1.2) { api.faded = k; if (!G) return; const p = G.out.gain, t = ctx.currentTime; api.fades = t + s; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(k, t + s); }, // everything together, slowly: the dark before a film (echo/snow/curtain.js)
    close() { dead = true; if (doc) for (const k of TOUCH) doc.removeEventListener(k, wake, { capture: true }); clearInterval(timer); if (worker) worker.terminate(); worker = null; clearTimeout(bakeTimer); clearTimeout(bakeTimer2); clearTimeout(throat.timer); clearTimeout(sleepT); clearTimeout(dozeT); if (ctx && ctx.close && !offline) ctx.close().catch(() => {}); ctx = G = null; M.on = false; bufs.clear(); jobs.clear(); loops.clear(); todo.length = 0; },
  };
  if (testCtx) { ctx = testCtx; api.test = { pump(t) { hall(true); pump(t); ambient(); calm(); }, names: all, voices, notes, loops, band, wish: WISH, live: () => live(ctx.currentTime, 0.001), near: () => [U.fall, U.brook], bake() { const r = {}; for (const j of [...todo]) { const t = performance.now(); need(j.id, true); r[j.id] = performance.now() - t; } todo.length = 0; return r; }, bytes: () => [...bufs.values()].reduce((n, b) => n + (b.buf ? b.buf.length * b.buf.numberOfChannels * 4 : (b.chans || []).reduce((m, c) => m + c.byteLength, 0)), 0), sizes: () => [...bufs].map(([k, b]) => [k, b.buf ? b.buf.length * b.buf.numberOfChannels * 4 : (b.chans || []).reduce((m, c) => m + c.byteLength, 0)]), left: () => jobs.size }; boot(); }
  if (offline) bakeHere(); else bakeAway();
  if (doc) for (const k of TOUCH) doc.addEventListener(k, wake, { capture: true, passive: true });
  return api;
}

if (typeof document === 'undefined' && globalThis.self?.name === 'cloud-garden-audio') self.onmessage = () => {
  const b = bakery((id, chans, f) => self.postMessage({ id, chans, f }, chans.map((c) => c.buffer)));
  for (const j of b.todo) while (!b.step(j));
  self.postMessage({ end: true });
};
