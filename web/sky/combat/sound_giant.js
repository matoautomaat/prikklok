// The voice of a giant and the weight of it. Everything by formula, no recordings; made one a picture before the first blow.
// Kept round and not too loud: a phone speaker has to carry it, so every deep sound has something above 200 Hz in it.
import { desk } from './sound_level.js'; // HIT
import { away } from './sound_away.js';
const RATE = 24000, { sin, exp, min, max, abs, PI, random } = Math, TAU = PI * 2;
const grain = s => () => { s = s * 1664525 + 1013904223 | 0; return s / 2147483648; };
function make(d, f, peak) { const n = Math.ceil(d * RATE), o = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) { o[i] = Math.tanh(f(i / RATE, i)); m = max(m, abs(o[i])); } const e = RATE * .02; for (let i = 0; i < n; i++) o[i] *= peak / (m || 1) * min(1, i / 40, (n - i) / e); return o; }
const air = (seed, cut) => { const r = grain(seed); let a = 0, b = 0; return k => { const c = cut * k; a += (r() - a) * c; b += (a - b) * c; return b; }; };
const fall = (a, b, k, t) => sin(TAU * (b * t + (a - b) / k * (1 - exp(-k * t))));
const throat = (f0, shape, d, rough, seed) => { let ph = 0; const n = air(seed, .5); return t => { const u = t / d, f = f0 * shape(u) * (1 + .02 * sin(TAU * 7 * t)); ph += f / RATE; const g = 1 - rough * (.5 + .5 * sin(TAU * 38 * t)), env = min(1, t / .04) * max(0, 1 - u) ** .7; let s = 0; for (let h = 1; h < 9; h++) s += sin(TAU * ph * h) / h * (.5 + exp(-(((f * h - 1150) / 520) ** 2)) * 2.2); return (s * g * .8 + n(1) * 1.4) * env; }; };
const RECIPES = {
  call: () => make(.42, throat(330, u => 1.25 - .5 * u + .3 * exp(-u * 9), .42, .4, 5), .6),
  cry: () => make(.85, throat(265, u => 1 + .55 * sin(PI * min(1, u * 1.25)) - .25 * u, .85, .5, 6), .72),
  roar: () => { const a = throat(150, u => 1 + .5 * sin(PI * min(1, u * 1.1)), 1.7, .65, 7), b = throat(452, u => 1.1 + .35 * sin(PI * u) - .2 * u, 1.7, .5, 8); return make(1.7, t => a(t) * .9 + b(t) * .5, .9); },
  wing: () => { const a = air(9, .09); return make(.55, t => 7 * a(.5 + 1.6 * sin(PI * min(1, t / .5))) * sin(PI * min(1, t / .55)) ** 1.5, .6); },
  step: () => { const a = air(10, .12); return make(.3, t => .8 * fall(150, 62, 18, t) * exp(-t * 15) + 2 * a(1) * exp(-t * 17), .5); },
  land: () => { const a = air(11, .14), b = air(12, .4); return make(.8, t => 1.3 * fall(190, 48, 12, t) * exp(-t * 7) + 3.4 * a(1) * exp(-t * 7) + .7 * b(1) * exp(-t * 26), .92); },
  thunder: () => { const a = air(13, .1), b = air(14, .75), c = grain(15); let g = 1; return make(1.5, (t, i) => { if (i % 900 === 0) g = .45 + .55 * abs(c()); return 1.6 * b(1) * exp(-t * 15) * 2 + 5 * a(.6 + exp(-t * 3)) * g * exp(-t * 2.6) + .5 * fall(120, 55, 5, t) * exp(-t * 4); }, .9); },
  charge: () => { const b = air(16, .5); return make(1, t => { const u = t; return (.4 * sin(TAU * (110 * t + 130 * t * t)) + .25 * sin(TAU * (222 * t + 262 * t * t)) + 1.3 * b(1) * (sin(TAU * (20 + 24 * u) * t) > .3 ? 1 : .1)) * u * u * (t > .93 ? max(0, (1 - t) / .07) : 1); }, .5); },
  crackle: () => { const b = air(17, .8), c = grain(18); let g = 0; return make(.5, () => { if (c() > .9985) g = 1; g *= .994; return 3 * b(1) * g + .05 * c(); }, .4); },
  crack: () => { const b = air(19, .7); return make(.45, t => 2.6 * b(1) * exp(-t * 20) + .6 * sin(TAU * 1240 * t) * exp(-t * 16) + .4 * sin(TAU * 1865 * t) * exp(-t * 20) + .5 * fall(420, 160, 20, t) * exp(-t * 12), .7); },
  open: () => make(.9, t => { let s = 0; [523, 784, 1175].forEach((f, i) => { const q = t - i * .08; if (q > 0) s += sin(TAU * f * q) * exp(-q * 5) * .4; }); return s; }, .4),
  // BELLHART: a cracked bronze bell, a bell that breaks loose, a hoof, a hoof over stone, a crown through the air, a breath through the nose
  toll: () => make(2.2, t => { let s = 0; [[1, .8, 1.5], [2.01, .55, 2.1], [2.42, .34, 2.6], [3.02, .28, 3.4], [4.15, .2, 5], [5.4, .12, 8]].forEach(([r, g, k]) => { s += sin(TAU * 233 * r * t) * g * exp(-k * t) + sin(TAU * 235.6 * r * t) * g * .4 * exp(-k * t); }); return s * min(1, t * 400); }, .8),
  clank: () => { const b = air(21, .8); return make(.9, t => { let s = 0; [612, 947, 1430, 2210].forEach((f, i) => { s += sin(TAU * f * t) * exp(-t * (6 + i * 4)) * .4; const q = t - .16; if (q > 0) s += sin(TAU * f * 1.12 * q) * exp(-q * (9 + i * 4)) * .25; }); return s + 1.6 * b(1) * exp(-t * 34); }, .7); },
  hoof: () => { const a = air(22, .3); return make(.5, t => 1.5 * fall(260, 88, 26, t) * exp(-t * 13) + 1.7 * a(1) * exp(-t * 30) + .4 * sin(TAU * 640 * t) * exp(-t * 48), .9); },
  scrape: () => { const a = air(23, .55), b = air(24, .2); return make(.8, t => { const u = (t % .38) / .38; return (1.7 * a(1) + 2.4 * b(1)) * sin(PI * min(1, u * 1.2)) ** 2 * (u < .84 ? 1 : 0); }, .5); },
  swish: () => { const a = air(25, .3), b = air(26, .12); return make(.9, t => { const g = exp(-(((t - .72) / .11) ** 2)); return 1.6 * a(.6 + g) * g + 1.4 * b(1) * min(1, t * 3) * (t < .7 ? .35 : 0) + .12 * sin(TAU * (90 + 60 * t) * t) * min(1, t * 2) * (t < .75 ? 1 : 0); }, .6); },
  snort: () => { const a = air(27, .35); return make(.34, t => 2.2 * a(1) * sin(PI * min(1, t / .32)) ** 1.4 * (1 + .4 * sin(TAU * 32 * t)), .5); },
  // PEARL CROAKER: the throat fills, a bead leaves, a bead falls into the water
  gulp: () => make(.42, t => { const u = t / .42, f = 105 + 150 * u * u; return (sin(TAU * f * t) + .5 * sin(TAU * f * 2.02 * t) + .22 * sin(TAU * f * 3.1 * t)) * (.62 + .38 * sin(TAU * 27 * t)) * sin(PI * min(1, u)) ** .7; }, .7),
  spit: () => { const a = air(28, .5); return make(.3, t => 1.1 * fall(620, 240, 16, t) * exp(-t * 16) + 1.3 * a(1) * exp(-t * 26), .55); },
  plop: () => { const a = air(29, .4); return make(.55, t => { const q = max(0, t - .05); return 1.1 * sin(TAU * (260 * q + 620 * q * q)) * exp(-q * 13) * min(1, q * 200) + 1.9 * a(1) * exp(-t * 15) + .5 * fall(190, 80, 18, t) * exp(-t * 12); }, .7); },
  // SKERROK: a chest like a cave, jaws that shut, water that comes up a beach, water over somebody
  bellow: () => { const a = throat(92, u => 1 + .35 * sin(PI * min(1, u * 1.2)) - .2 * u, 2.3, .75, 31), b = throat(236, u => .9 + .3 * sin(PI * u), 2.3, .6, 32), c = air(33, .12); return make(2.3, t => a(t) + b(t) * .45 + 2.2 * c(1) * sin(PI * min(1, t / 2.3)) * (.6 + .4 * sin(TAU * 21 * t)), .9); },
  jaw: () => { const a = air(34, .7), b = air(35, .25); return make(.5, t => 2.4 * a(1) * exp(-t * 42) + 1.1 * fall(380, 120, 30, t) * exp(-t * 15) + .5 * sin(TAU * 910 * t) * exp(-t * 40) + 1.6 * b(1) * exp(-t * 11), .9); },
  surf: () => { const a = air(36, .34), b = air(37, .8), c = air(38, .07); return make(2.8, t => { const u = t / 2.8, g = sin(PI * min(1, u * 1.05)) ** 1.6; return 2.6 * a(.35 + g) * g + .8 * b(1) * g * g * (.7 + .3 * sin(TAU * 9 * t)) + 5 * c(1) * g; }, .85); },
  splash: () => { const a = air(39, .5), b = air(40, .16), c = grain(41); let d = 0; return make(1.1, t => { if (c() > .9975) d = 1; d *= .985; return 2.2 * a(1) * exp(-t * 6) + 3 * b(1) * exp(-t * 5) + .7 * a(.8) * d * min(1, t * 6) + .7 * fall(240, 70, 14, t) * exp(-t * 9); }, .85); },
  // THE EMPRESS: a hundred small feet on stone, venom through teeth, two blades past each other
  patter: () => { const a = air(42, .75), c = grain(43); let g = 0, f = 900; return make(1.1, (t, i) => { if (i % 1100 === 0 || i % 1700 === 0) { g = .6 + .4 * abs(c()); f = 760 + 520 * abs(c()); } g *= .9965; return (1.5 * a(1) + .55 * sin(TAU * f * t)) * g * sin(PI * min(1, t / 1.1)) ** .5; }, .6); },
  hiss: () => { const a = air(44, .85), b = air(45, .3); return make(.9, t => (1.5 * (a(1) - b(1)) + .8 * b(1)) * sin(PI * min(1, t / .9)) ** .8 * (1 + .3 * sin(TAU * 23 * t)), .5); },
  blade: () => { const a = air(46, .5); return make(.7, t => { let s = 1.8 * a(.7) * exp(-(((t - .1) / .09) ** 2)); [1320, 1985, 2870].forEach((f, i) => { const q = t - .09; if (q > 0) s += sin(TAU * f * (1 + .02 * q) * q) * exp(-q * (7 + i * 4)) * .28; }); return s; }, .6); },
  home: () => make(1.6, t => { let s = 0; [392, 523, 659, 784].forEach((f, i) => { const q = t - i * .13; if (q > 0) s += sin(TAU * f * q) * exp(-q * 2.8) * .35; }); return s; }, .42),
};
export const GIANT_SOUNDS = Object.keys(RECIPES), recipe = k => RECIPES[k]();
export function giantSound(audio) {
  const store = new Map(), queue = [], out = new Set(), live = []; let home = null, bus = null;
  const open = () => { const t = audio?.tap; if (!t?.ctx || !t.loud) return null; if (home !== t.ctx) { home = t.ctx; store.clear(); live.length = 0; bus = home.createGain(); bus.gain.value = .8; bus.connect(desk(t).small); /* HIT: one limiter for all */ } return t; };
  function hold(k, d = null) { let b = store.get(k); if (b) return b; try { d ||= RECIPES[k](); b = home.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); store.set(k, b); } catch { return null; } return b; }
  return {
    update(F, kinds) { if (!F?.enemies.some(e => kinds[e.boss])) return; if (!open()) return; if (!store.size && !queue.length && !out.size) queue.push(...GIANT_SOUNDS); if (queue.length && !away.feed('giant', queue, out, { key: k => k, how: k => [k], has: k => store.has(k), put: (k, d) => home && hold(k, d) })) hold(queue.shift()); },
    play(k, vol = 1, lag = 0, rate = 1) {
      if (!open()) return; const b = store.get(k); if (!b) return; const now = home.currentTime; for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1);
      if (live.length > 7) { let n = 0; live.forEach((q, i) => { if (q.vol < live[n].vol) n = i; }); if (live[n].vol >= vol) return; try { live[n].s.stop(); } catch { /* over already */ } live.splice(n, 1); }
      const s = home.createBufferSource(), g = home.createGain(); s.buffer = b; if (s.playbackRate) s.playbackRate.value = rate * (.97 + random() * .06); g.gain.value = vol; s.connect(g); g.connect(bus); if (!desk(audio.tap).claim('hit', vol * .5, s, g, now + lag, now + lag + b.duration / rate)) return; /* HIT */ s.start(now + lag); live.push({ s, vol, end: now + lag + b.duration / rate });
    },
  };
}
