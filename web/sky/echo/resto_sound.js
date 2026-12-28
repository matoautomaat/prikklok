// CHEN'S GARDEN: how it sounds there. Nobody talks: a soft piece of music comes first; far behind it a plate, a glass, the wok behind the wall, a
// piece for strings indoors (our own), water and koi, birds, a car far away, and everything you do yourself (resto_play.js).
// All of it is worked out here once, in small bits between the pictures, and played through the volumes of audio.js.
//
//   const S = createRestoSound(() => audio, { plan, yard })
//   S.update(dt, { x, z }, room, night, yaw)   every picture: where you are (metres of the site), in which room (null: outside), where you look
//   S.play(name, place, { vol, pitch, at: [x, y, z], n })   S.dispose()
// Far away nothing runs. S.levels says how loud everything should be, so a test can read it.
const SR = 22050, TAU = Math.PI * 2, { sin, cos, exp, min, max, abs, floor, hypot, random } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), rnd = (a, b) => a + random() * (b - a), hz = m => 440 * 2 ** ((m - 69) / 12);

// ---------------------------------------------------------------- how it is made
const blank = d => new Float32Array((d * SR) | 0);
const ring = (b, t, f, g, d) => { const w = TAU * f / SR, c = 2 * cos(w), k = exp(-4.6 / (d * SR)); let i = (t * SR) | 0, y1 = 0, y2 = -sin(w), a = g; const n = min(b.length, i + (d * 1.3 * SR | 0)); for (; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; b[i] += y * a; a *= k; } }; // one tone that dies away
const hiss = (b, t, d, f, q, g, { f2 = f, a = 0.005, p = 2, wrap = false } = {}) => { let u = 0, v = 0; const n = (d * SR) | 0, i0 = (t * SR) | 0, L = b.length; for (let i = 0; i < n; i++) { const x = i / n, w = Math.tan(Math.PI * min(0.42, (f + (f2 - f) * x) / SR)), bp = (u + w * (random() * 2 - 1 - v)) / (1 + w * (w + 1 / q)), lo = v + w * bp; u = 2 * bp - u; v = 2 * lo - v; const e = min(1, i / SR / a) * (1 - x) ** p, j = i0 + i; if (j < L) b[j] += bp * e * g; else if (wrap) b[j % L] += bp * e * g; } }; // breath of noise round a pitch
const slide = (b, t, d, f, f2, g, { p = 2, wob = 0, wr = 8, h = 0 } = {}) => { let ph = 0; const n = (d * SR) | 0, i0 = (t * SR) | 0; for (let i = 0; i < n && i0 + i < b.length; i++) { const x = i / n, q = f * (f2 / f) ** x * (1 + wob * sin(TAU * wr * i / SR)); ph += TAU * q / SR; b[i0 + i] += (sin(ph) + h * sin(ph * 2)) * g * min(1, i / 60) * (1 - x) ** p; } };
const hit = (d, l, n = 0) => { const b = blank(d); for (const [f, g, q] of l) ring(b, 0, f * rnd(0.985, 1.015), g, q); if (n) hiss(b, 0, 0.012, 5000, 0.8, n); return b; };
const ONCE = { // name: [how loud, how many kinds, how]
  clink: [0.2, 3, () => { const k = rnd(0.85, 1.2), b = hit(0.3, [[2150 * k, 0.6, 0.1], [3480 * k, 0.8, 0.16], [4900 * k, 0.6, 0.12], [6300 * k, 0.4, 0.07]], 0.3); if (random() < 0.6) { const t = rnd(0.05, 0.11); ring(b, t, 3300 * k, 0.4, 0.09); ring(b, t, 5100 * k, 0.3, 0.06); } return b; }],
  plate: [0.34, 2, () => { const k = rnd(0.9, 1.1); return hit(0.5, [[830 * k, 0.7, 0.16], [1720 * k, 0.8, 0.26], [2790 * k, 0.5, 0.2], [4350 * k, 0.3, 0.1]], 0.35); }],
  glass: [0.17, 3, () => { const k = rnd(0.9, 1.25), b = hit(0.9, [[1880 * k, 0.7, 0.6], [4320 * k, 0.5, 0.4], [7200 * k, 0.25, 0.2]], 0.1); if (random() < 0.4) ring(b, 0.07, 2140 * k, 0.5, 0.5); return b; }],
  wok: [0.2, 3, () => { const k = rnd(0.85, 1.15), b = hit(0.6, [[610 * k, 0.6, 0.2], [1490 * k, 0.7, 0.32], [2380 * k, 0.6, 0.24], [3790 * k, 0.4, 0.14]], 0.4); hiss(b, 0.08, 0.22, 2600, 1.2, 0.25, { f2: 3600 }); return b; }],
  chair: [0.3, 2, () => { const b = blank(0.4); for (let t = 0.01; t < 0.24; t += rnd(0.012, 0.022)) { ring(b, t, rnd(260, 330), 0.5, 0.03); ring(b, t, rnd(690, 830), 0.3, 0.02); } hiss(b, 0, 0.3, 480, 0.8, 0.4, { a: 0.04 }); return b; }],
  spring: [0.6, 2, () => { const b = blank(0.75); slide(b, 0, 0.6, 82, 150, 0.9, { wob: 0.05, wr: 17, h: 0.3 }); for (let i = 0; i < 7; i++) ring(b, 0.02 + i * 0.045 + rnd(0, 0.01), rnd(900, 1500), 0.1 * (1 - i / 8), 0.12); hiss(b, 0, 0.12, 240, 0.7, 0.8); return b; }],
  mat: [0.5, 1, () => { const b = blank(0.35); slide(b, 0, 0.25, 110, 55, 1); hiss(b, 0, 0.16, 500, 0.6, 0.6); return b; }],
  hop: [0.26, 2, () => { const b = blank(0.4); hiss(b, 0, 0.34, 500, 0.7, 0.8, { f2: 1300, a: 0.08 }); return b; }],
  step: [0.26, 2, () => { const k = rnd(0.92, 1.08); return hit(0.3, [[340 * k, 0.7, 0.12], [910 * k, 0.5, 0.16], [1660 * k, 0.25, 0.1]], 0.3); }],
  creak: [0.17, 3, () => { const b = blank(0.6), k = rnd(0.9, 1.15); let t = 0.02, gap = 0.03; while (t < 0.44) { const g = sin(t / 0.46 * Math.PI); ring(b, t, 740 * k, 0.5 * g, 0.03); ring(b, t, 1530 * k, 0.45 * g, 0.022); ring(b, t, 2480 * k, 0.2 * g, 0.016); gap = 0.011 + 0.02 * abs(t - 0.23); t += gap * rnd(0.9, 1.1); } return b; }],
  push: [0.3, 1, () => { const b = blank(0.5); hiss(b, 0, 0.45, 380, 0.7, 1, { f2: 900, a: 0.12 }); return b; }],
  pong: [0.42, 2, () => hit(0.12, [[1080, 1, 0.05], [2290, 0.5, 0.03], [3650, 0.2, 0.02]], 0.35)], tock: [0.36, 2, () => hit(0.12, [[720, 0.9, 0.05], [1530, 0.7, 0.035], [2900, 0.2, 0.02]], 0.25)],
  dribble: [0.55, 1, () => { const b = hit(0.4, [[86, 1, 0.16], [196, 0.6, 0.14], [418, 0.25, 0.16], [905, 0.08, 0.12]], 0.12); hiss(b, 0, 0.03, 900, 0.8, 0.5); return b; }],
  blaze: [0.75, 2, () => { const b = blank(0.75); slide(b, 0, 0.34, 150, 46, 1.1, { h: 0.35 }); hiss(b, 0, 0.09, 1500, 0.7, 0.8, { f2: 500 }); hiss(b, 0.02, 0.62, 520, 0.6, 0.75, { f2: 1900, a: 0.05, p: 1.6 }); for (let i = 0; i < 9; i++) hiss(b, 0.06 + random() * 0.45, 0.012, 3200, 0.9, 0.35 * random()); return b; }], // a burning ball: a heavy thump, a rush, some crackle
  smash: [0.6, 2, () => { const b = hit(0.2, [[940, 1, 0.05], [1980, 0.8, 0.04], [3300, 0.4, 0.03], [190, 0.9, 0.07]], 0.7); hiss(b, 0, 0.12, 2600, 0.7, 0.5, { f2: 900 }); return b; }], sweet: [0.2, 1, () => hit(0.5, [[1568, 0.6, 0.35], [2349, 0.35, 0.25], [3136, 0.15, 0.15]])],
  oh: [0.8, 2, () => { const b = blank(0.75); for (let v = 0; v < 7; v++) { const f0 = [128, 146, 164, 205, 232, 262, 118][v] * rnd(0.97, 1.03), t0 = 0.02 + 0.09 * random(), d = rnd(0.45, 0.62), n = (d * SR) | 0, i0 = (t0 * SR) | 0; let ph = 0; for (let i = 0; i < n && i0 + i < b.length; i++) { const x = i / n, f = f0 * (1.12 - 0.3 * x * x); ph += TAU * f / SR; let y = 0; for (let h = 1; h < 9; h++) { const q = f * h; y += sin(ph * h) * (exp(-(((q - 470) / 150) ** 2)) + 0.6 * exp(-(((q - 850) / 170) ** 2)) + 0.05); } b[i0 + i] += y * 0.11 * min(1, x * 14) * (1 - x) ** 1.2; } } return b; }], // the people on the grass
  tnet: [0.4, 2, () => { const b = hit(0.25, [[210, 0.5, 0.06], [330, 0.3, 0.05]]); hiss(b, 0, 0.18, 900, 0.8, 0.9, { f2: 500 }); return b; }], whiff: [0.3, 2, () => { const b = blank(0.24); hiss(b, 0, 0.22, 700, 1.1, 1, { f2: 1900, a: 0.06, p: 1.6 }); return b; }],
  claps: [0.4, 2, () => { const b = blank(2.1); for (let i = 0; i < 46; i++) { const t = 0.04 + 1.7 * random() ** 1.15; hiss(b, t, 0.035, rnd(900, 1900), 1.6, rnd(0.5, 1) * (1 - t / 2.4), { a: 0.001, p: 3 }); } return b; }],
  rim: [0.36, 2, () => hit(0.7, [[286, 0.5, 0.2], [472, 0.7, 0.45], [1018, 0.5, 0.35], [1690, 0.35, 0.2], [2840, 0.2, 0.12]], 0.3)], swish: [0.3, 1, () => { const b = blank(0.45); hiss(b, 0, 0.4, 2300, 0.9, 1, { f2: 4400, a: 0.05, p: 1.4 }); return b; }],
  bell: [0.42, 1, () => { const b = hit(2, [[2093, 0.9, 1.7], [2098, 0.5, 1.5], [4312, 0.45, 0.9], [5760, 0.22, 0.6], [7900, 0.12, 0.25]], 0.35); return b; }],
  hum: [0.24, 1, () => { const b = blank(1.7); for (let i = 0; i < b.length; i++) { const t = i / SR, e = min(1, t / 0.15) * min(1, (1.7 - t) / 0.25); b[i] = e * (0.5 * sin(TAU * 100 * t) + 0.3 * sin(TAU * 200 * t) + 0.16 * sin(TAU * 301 * t) + 0.07 * sin(TAU * 700 * t) * (1 + sin(TAU * 25 * t))); } return b; }],
  thunk: [0.55, 1, () => { const b = hit(0.4, [[96, 1, 0.13], [231, 0.5, 0.1], [640, 0.3, 0.06]], 0.5); hiss(b, 0.1, 0.05, 1400, 0.9, 0.5); return b; }],
  bite: [0.26, 3, () => { const b = blank(0.24); for (const t of [0, rnd(0.03, 0.05), rnd(0.07, 0.1), rnd(0.12, 0.15)]) hiss(b, t, rnd(0.025, 0.05), rnd(1200, 2600), 1.1, rnd(0.5, 1), { a: 0.001 }); return b; }], slurp: [0.17, 2, () => { const b = blank(0.4); hiss(b, 0, 0.34, 900, 3, 1, { f2: 2500, a: 0.06, p: 0.7 }); return b; }],
  stone: [0.2, 2, () => { const b = blank(0.5); hiss(b, 0, 0.45, 620, 0.7, 1, { f2: 420, a: 0.14 }); return b; }],
  plop: [0.32, 3, () => { const b = blank(0.2), f = rnd(420, 620); slide(b, 0, 0.09, f, f * 2.3, 1, { p: 1.2 }); slide(b, 0.07, 0.06, f * 1.6, f * 2.8, 0.35, { p: 1.4 }); return b; }],
  splash: [0.34, 1, () => { const b = blank(0.7); hiss(b, 0, 0.5, 1500, 0.6, 0.8, { f2: 700, a: 0.02 }); for (let i = 0; i < 6; i++) { const f = rnd(420, 900); slide(b, rnd(0.02, 0.4), 0.07, f, f * 2, 0.4, { p: 1.3 }); } return b; }],
  whee: [0.36, 1, () => { const b = blank(1.05); hiss(b, 0, 1, 350, 0.7, 1, { f2: 1500, a: 0.5, p: 0.8 }); return b; }],
  bird: [0.13, 5, () => { const b = blank(1), f = rnd(2700, 4300), n = 2 + floor(rnd(0, 4)), up = random() < 0.5 ? 1.28 : 0.78; for (let i = 0, t = 0; i < n && t < 0.85; i++) { const d = rnd(0.05, 0.12); slide(b, t, d, f * rnd(0.94, 1.06), f * up * rnd(0.95, 1.05), 0.9, { p: 0.9, wob: 0.03, wr: 38 }); t += d + rnd(0.03, 0.09); } return b; }],
  car: [0.22, 2, () => { const b = blank(6); let l = 0, l2 = 0; for (let i = 0; i < b.length; i++) { const x = i / b.length, e = sin(x * Math.PI) ** 3, k = 0.02 + 0.05 * e; l += (random() * 2 - 1 - l) * k; l2 += (l - l2) * k * 1.6; b[i] = l2 * e; } return b; }],
};
// a string of the zither: a short breath of noise that runs round and round
const PLUCK = [45, 54, 62, 69, 76]; function pluck(m) { const f = hz(m), d = clamp(3.4 - (m - 45) * 0.055, 1.5, 3.2), b = blank(d), N = SR / f - 0.38, n = floor(N), fr = N - n, line = new Float32Array(n + 2); let l = 0, i, prev = 0; for (i = 0; i < n + 2; i++) { l += (random() * 2 - 1 - l) * 0.55; line[i] = l; } const pk = floor(n * 0.18); for (i = n + 1; i >= pk; i--) line[i] -= line[i - pk] * 0.8; const loss = 0.9962 ** (110 / f * 2); let p = 0; for (i = 0; i < b.length; i++) { const q = (p + 1) % (n + 1), v = line[p] * fr + line[q] * (1 - fr); b[i] = v * min(1, i / 20); line[p] = (v * 0.62 + prev * 0.38) * loss; prev = v; p = q; } for (i = 0; i < 700; i++) b[b.length - 1 - i] *= i / 700; return b; }
const LOOP = { // a while that goes round without a seam. Each is a generator, so it is made in small bits
  *water() { const b = blank(4.7); for (let i = 0; i < 26; i++) hiss(b, rnd(0, 4.7), rnd(0.5, 1.3), rnd(500, 1500), 0.7, 0.16, { a: 0.2, p: 1, wrap: true }), yield; for (let i = 0; i < 150; i++) { const f = rnd(480, 1500), t = rnd(0, 4.6); slide(b, t, rnd(0.03, 0.07), f, f * rnd(1.4, 2.1), rnd(0.05, 0.28), { p: 1.3 }); if (i % 40 === 0) yield; } return b; },
  *kitchen() { const b = blank(5.3), L = b.length; let l = 0, h = 0, a = 0.5, to = 0.5; for (let i = 0; i < L; i++) { if (i % 2600 === 0) to = rnd(0.25, 1); a += (to - a) * 0.0006; const n = random() * 2 - 1; l += (n - l) * 0.012; h += (n - h) * 0.35; const seam = min(1, i / 2200, (L - i) / 2200); b[i] = (l * 1.6 + (n - h) * 0.2 * a + (random() < 0.0007 ? rnd(-0.7, 0.7) : 0)) * (0.7 + 0.3 * seam); if (i % 40000 === 0) yield; } return b; },
};
const GAIN = { water: 0.3, kitchen: 0.12 }; // no voices: the owner wants soft music and nobody talking

// ---------------------------------------------------------------- the piece indoors: slow, in five tones, for zither and a bowed string. [tone, eighths]; 0: rest
const TUNE = [
  [[74, 3], [71, 1], [69, 2], [66, 2]], [[64, 2], [66, 1], [69, 1], [71, 4]], [[69, 3], [71, 1], [74, 2], [76, 2]], [[71, 6], [0, 2]], [[78, 3], [76, 1], [74, 2], [71, 2]], [[69, 2], [71, 1], [74, 1], [66, 4]], [[64, 2], [66, 2], [69, 1], [66, 1], [64, 2]], [[62, 6], [0, 2]],
  [[76, 2], [78, 2], [81, 3], [78, 1]], [[76, 2], [74, 2], [71, 4]], [[69, 1], [71, 1], [74, 2], [76, 2], [74, 2]], [[71, 7], [0, 1]], [[69, 3], [66, 1], [69, 2], [71, 2]], [[74, 2], [71, 2], [69, 2], [66, 2]], [[64, 3], [66, 1], [69, 2], [64, 2]], [[62, 7], [0, 1]],
];
const UNDER = 'D B A B D B A D A B D A D B A D'.split(' '), HARP = { D: [50, 57, 62, 66, 69, 66, 62, 57], B: [47, 54, 59, 66, 71, 66, 62, 54], A: [45, 52, 57, 64, 69, 64, 61, 57] }, EIGHTH = 60 / 66 / 2;
export const piece = () => ({ TUNE, UNDER, HARP, EIGHTH }); // for the test: every bar is full

export function* all() { for (const k in ONCE) yield [k, ONCE[k][2]()]; for (const k in LOOP) { const g = LOOP[k](); let r; do r = g.next(); while (!r.done); yield [k, r.value]; } for (const m of PLUCK) yield ['string ' + m, pluck(m)]; } // everything once, for the test

// ---------------------------------------------------------------- how loud what is, from where you are
const boxFar = (b, x, z) => hypot(max(b[0] - x, 0, x - b[2]), max(b[1] - z, 0, z - b[3])), fall = (d, r) => 1 / (1 + (d / r) ** 2);
export function levels(plan, yard, x, z, room, night = 0) {
  const inn = !!room, S = plan.SITE, away = 1 - clamp((hypot(max(S.x0 - x, 0, x - S.x1), max(S.z0 - z, 0, z - S.z1)) - 3) / 12), house = Math.min(boxFar(plan.HOUSE.front, x, z), boxFar(plan.HOUSE.main, x, z), boxFar(plan.HOUSE.veranda, x, z)), wing = plan.HOUSE.wing, kd = boxFar(plan.ROOMS.kitchen?.box || wing, x, z), p = yard.POND.box, bar = plan.BAR.box;
  return { away, inn, kitchen: away * (inn ? 0.7 * fall(kd, 5) : 0.3 * fall(boxFar(wing, x, z), 3)), kitchenCut: kd <= 0 ? 9000 : inn ? 5000 : 1500,
    water: away * (inn ? 0.05 : 0.85) * fall(boxFar(p, x, z), 3.4), music: inn ? 1 : 0.16 * fall(house, 2.5), bar: inn ? fall(boxFar(bar, x, z), 3.5) : 0.7 * fall(boxFar(yard.PAVILION.bar, x, z), 4), kitchenNear: inn ? fall(kd, 6) : 0, birds: inn ? 0.06 : 1 - night, cars: inn ? 0.12 : clamp(1.1 - abs(x - 16) / 55, 0.2, 1) };
}

export function createRestoSound(audioOf, { plan, yard }) {
  const audio = typeof audioOf === 'function' ? audioOf : () => audioOf, me = { x: 0, z: 0, yaw: 0, room: null }, bufs = new Map(), jobs = [], live = new Set(); let G = null, L = null, tick = 0, soft = false, dead = false, many = 0;
  const seats = plan.SEATS, when = { ware: 1, glass: 2, wok: 1.5, bird: 1, car: 4, koi: 2 }, song = { bar: 0, t: 0, on: false, turn: 0 };
  const level = b => { let m = 1e-6; for (let i = 0; i < b.length; i++) m = max(m, abs(b[i])); const k = 0.9 / m, n = min(200, b.length); for (let i = 0; i < b.length; i++) b[i] *= k; return n && b; }, soften = b => { for (let i = 0, n = min(300, b.length); i < n; i++) b[b.length - 1 - i] *= i / n; return b; };
  const put = (k, b) => { const q = G.ctx.createBuffer(1, b.length, SR); q.getChannelData(0).set(level(b)); bufs.set(k, q); return q; };
  function plan_() { for (const m of PLUCK) jobs.push(['p' + m, function* () { return pluck(m); }]); for (const k in LOOP) jobs.push([k, LOOP[k]]); for (const k in ONCE) for (let i = 0; i < ONCE[k][1]; i++) jobs.push([k + i, function* () { return soften(ONCE[k][2]()); }]); }
  function bake(ms = 2.5) { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < ms) { const j = jobs[0]; j.run ||= j[1](); const r = j.run.next(); if (r.done) { if (!bufs.has(j[0])) put(j[0], r.value); jobs.shift(); } } }
  const get = k => bufs.get(k) || (/^[a-z]+\d$/.test(k) && ONCE[k.slice(0, -1)] ? put(k, soften(ONCE[k.slice(0, -1)][2]())) : null); // asked for before its turn: made at once
  function open() { // the graph, the first time something may sound
    const T = audio()?.tap; if (!T?.ctx) return null; if (G?.ctx === T.ctx) return G; const c = T.ctx, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    bufs.clear(); jobs.length = 0; const wetIn = gain(0.16, T.wet), out = gain(1, T.sfx); G = { ctx: c, gain, out, wet: wetIn, mus: gain(0, T.mus), loops: {} }; G.musWet = gain(0.3, T.musWet); G.mus.connect(G.musWet); plan_(); return G;
  }
  const glide = (p, v, k = 0.25) => p.setTargetAtTime(v, G.ctx.currentTime, k);
  function loop(id, k, v, cut = 9000, pan = 0, rate = 1) { // on at v, or fading out and gone at 0
    let q = G.loops[id]; if (v < 0.006) { if (q && !q.end) { glide(q.g.gain, 0, 0.3); q.end = G.ctx.currentTime + 1.6; } if (q?.end && G.ctx.currentTime > q.end) { q.s.stop(); q.g.disconnect(); delete G.loops[id]; } return; }
    if (!q) { const b = bufs.get(k); if (!b) return; const s = G.ctx.createBufferSource(), f = G.ctx.createBiquadFilter(), g = G.gain(0, G.out); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.4; s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(f); if (G.ctx.createStereoPanner && pan) { const p = G.ctx.createStereoPanner(); p.pan.value = pan; f.connect(p); p.connect(g); } else f.connect(g); g.connect(G.wet); s.start(0, random() * b.duration); q = G.loops[id] = { s, f, g }; }
    q.end = 0; glide(q.g.gain, v * GAIN[k]); if (q.cut !== cut) { q.cut = cut; q.f.frequency.setTargetAtTime(cut, G.ctx.currentTime, 0.3); }
  }
  function fire(k, v, { pan = 0, pitch = 1, cut = 0, wet = 0.4, to = null, t = 0 } = {}) {
    const b = get(k); if (!b || v < 0.008 || !to && many > 16) return; if (!to) many++; const c = G.ctx, s = c.createBufferSource(), g = G.gain(v, to || G.out); s.buffer = b; s.playbackRate.value = pitch; let o = s; if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); o = f; } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); o.connect(p); o = p; } o.connect(g); if (wet && !to) { const w = G.gain(wet, G.wet); g.connect(w); s.onended = () => { many--; live.delete(s); g.disconnect(); w.disconnect(); }; } else s.onended = () => { if (!to) many--; live.delete(s); g.disconnect(); };
    live.add(s); s.start(t || c.currentTime); return s;
  }
  const at = (x, z) => { const dx = x - me.x, dz = z - me.z, d = hypot(dx, dz); return { d, k: 1 / (1 + (d / 6) ** 1.7), pan: d > 0.6 ? (-dx * cos(me.yaw) + dz * sin(me.yaw)) / d * min(1, d / 4) * 0.8 : 0 }; }, kind = k => k + floor(random() * ONCE[k][1]);
  const note = (m, v, t, to) => { const b = PLUCK.reduce((a, q) => (abs(q - m) < abs(a - m) ? q : a)); fire('p' + b, v, { pitch: hz(m) / hz(b), to, t, wet: 0.7 }); };

  function play(name, place, o = {}) {
    if (dead || !open()) return; const p = o.at ? at(o.at[0], o.at[2]) : { k: 1, pan: 0 }, now = G.ctx.currentTime;
    if (name === 'good') return note(69 + [0, 2, 5, 7, 9, 12, 14, 17][min(7, max(0, (o.n || 1) - 1))], 0.3, now, null); if (name === 'soft') return note(57, 0.2, now, null); if (name === 'yum') return [74, 78, 81].forEach((m, i) => note(m, 0.26, now + i * 0.09, null));
    if (ONCE[name]) fire(kind(name), ONCE[name][0] * (o.vol ?? 1) * p.k, { pan: p.pan, pitch: (o.pitch ?? 1) * rnd(0.97, 1.03), wet: me.room ? 0.6 : 0.2 });
  }
  function bow(m, len, t, v) { // the string that is bowed: it leans into every tone and trembles a little when it is long
    const c = G.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = G.gain(0, G.mus), e = t + len; o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m) * 0.982, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.09); f.type = 'lowpass'; f.frequency.value = min(2600, hz(m) * 3.2); f.Q.value = 1.1; o.connect(f); f.connect(g);
    if (len > 0.7) { const w = c.createOscillator(), d = c.createGain(); w.frequency.value = 5.3; d.gain.setValueAtTime(0, t + 0.3); d.gain.linearRampToValueAtTime(hz(m) * 0.0075, t + 0.8); w.connect(d); d.connect(o.frequency); w.start(t); w.stop(e + 0.3); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.14); g.gain.setTargetAtTime(v * 0.75, t + 0.2, 0.4); g.gain.setTargetAtTime(0, e - 0.06, 0.09); o.start(t); o.stop(e + 0.5); live.add(o); o.onended = () => { live.delete(o); g.disconnect(); };
  }
  function music(on) { // one bar at a time, a little ahead
    if (!on) { song.on = false; return; } const now = G.ctx.currentTime; if (!bufs.has('p76')) return; if (!song.on) { song.on = true; song.t = now + 0.6; }
    if (song.t < now - 1) song.t = now + 0.1; if (song.t > now + 0.5) return; const i = song.bar, turn = song.turn, h = HARP[UNDER[i]], T = song.t, last = i === 15; let e = 0;
    h.forEach((m, k) => { if (turn % 3 === 2 && k % 2 || last && k > 4) return; note(m, (k ? 0.13 : 0.22) * rnd(0.85, 1), T + k * EIGHTH + rnd(0, 0.012) + 0.0, G.mus); });
    for (const [m, n] of TUNE[i]) { const t = T + e * EIGHTH; if (m) { if (turn % 3 !== 1) { note(m, 0.32 * rnd(0.9, 1), t + rnd(0, 0.015), G.mus); if (n >= 4) for (let k = 1; k < 5; k++) note(m + (k % 2 ? 0 : 12), 0.06 * (5 - k) / 4, t + EIGHTH * 2 + k * 0.11, G.mus); } if (turn % 3) bow(m - (turn % 3 === 2 ? 12 : 0), n * EIGHTH, t, 0.05); } e += n; }
    song.t += 8 * EIGHTH * (last ? 1.5 : 1); if (++song.bar > 15) { song.bar = 0; song.turn++; }
  }

  function update(dt, p, room, night = 0, yaw = 0) {
    if (dead) return; me.x = p.x; me.z = p.z; me.yaw = yaw; me.room = room; if (jobs.length && G) bake(); if ((tick -= dt) > 0) return; const step = 0.1 - tick; tick = 0.1; L = levels(plan, yard, p.x, p.z, room, +night || 0);
    const A = audio(); if (!!room !== soft) { soft = !!room; A?.music?.(soft ? 'off' : 'walk'); } // indoors they play their own piece
    if (L.away <= 0 && !G) return; if (!open()) return;
    loop('kitchen', 'kitchen', L.kitchen, L.kitchenCut); loop('water', 'water', L.water, 7000); glide(G.mus.gain, L.music * L.away * 1.35, 0.5); if (L.away <= 0) { song.on = false; return; } music(L.music > 0.03);
    const often = (k, a, b, f) => { if ((when[k] -= step) < 0) { when[k] = rnd(a, b); f(); } }, hear = (k, v, x, z, cut) => { const q = at(x, z); fire(kind(k), ONCE[k][0] * v * q.k * L.away * rnd(0.6, 1), { pan: q.pan, pitch: rnd(0.93, 1.07), cut, wet: room ? 0.7 : 0.25 }); };
    often('ware', room ? 2.2 : 2.5, room ? 6 : 7, () => { const l = room ? seats : null, s = l ? l[floor(random() * l.length)] : null, o = s ? null : yard.OUT_TABLES[floor(random() * yard.OUT_TABLES.length)]; hear(random() < 0.75 ? 'clink' : random() < 0.6 ? 'plate' : 'chair', 0.55, s ? s.x : o[1], s ? s.z : o[2]); });
    often('glass', 5, 12, () => { const b = room ? plan.BAR.box : yard.PAVILION.counter; if (L.bar > 0.1) hear('glass', 0.6, (b[0] + b[2]) / 2, rnd(b[1], b[3])); }); often('wok', 3, 9, () => { if (L.kitchenNear > 0.08) hear('wok', 0.7, plan.HOUSE.wing[2] - 6, -1.5, room === 'kitchen' ? 8000 : 3500); });
    often('bird', 1.4, 5.5, () => { if (L.birds > 0.03) { const x = me.x + rnd(-14, 14), z = me.z + rnd(-14, 14), q = at(x, z); fire(kind('bird'), ONCE.bird[0] * L.birds * rnd(0.4, 1) * L.away, { pan: q.pan, pitch: rnd(0.85, 1.15), wet: 0.8, cut: room ? 1800 : 0 }); } });
    often('car', 9, 22, () => fire(kind('car'), ONCE.car[0] * L.cars * L.away, { pan: at(16, me.z).pan * 0.6, pitch: rnd(0.8, 1.15), cut: room ? 260 : 900, wet: 0.1 })); often('koi', 3, 9, () => { const b = yard.POND.box; if (!room) hear('plop', 0.7, rnd(b[0] + 0.6, b[2] - 0.6), rnd(b[1] + 0.6, b[3] - 0.6)); });
  }
  return { update, play, get levels() { return L; }, get ready() { return !!G && !jobs.length; }, get graph() { return G; },
    dispose() { if (dead) return; dead = true; if (soft) audio()?.music?.('walk'); if (G) { for (const k in G.loops) try { G.loops[k].s.stop(); } catch { /* over */ } for (const s of live) try { s.stop(); } catch { /* over */ } for (const g of [G.out, G.mus, G.wet, G.musWet]) g.disconnect(); } bufs.clear(); live.clear(); jobs.length = 0; G = null; } };
}
