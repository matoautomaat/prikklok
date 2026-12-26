// The tools the sounds of the spells are made with. Only numbers, so another thread can use them too (sound_maker.js).
const { sin, exp, PI, min, max, abs } = Math, TAU = PI * 2;
export const RATE = 32000;
export const grain = seed => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
// fn(t, st) -> sample; st: what it wants to remember. peak: how loud its loudest point may be. fade: seconds at the end (0 for a loop).
export function wave(seconds, fn, peak = .7, fade = .012) {
  const n = Math.ceil(seconds * RATE), o = new Float32Array(n), st = {}; let top = 1e-6;
  for (let i = 0; i < n; i++) { const v = fn(i / RATE, st) * (fade ? min(1, (n - i) / (fade * RATE)) : 1); o[i] = v; if (abs(v) > top) top = abs(v); }
  for (let i = 0; i < n; i++) o[i] *= peak / top; return o;
}
// Air: noise between two pitches (0..1, how fast each filter follows). r = grain(seed).
export const air = (st, r, up, down) => { const z = r(); st.a = (st.a || 0) + (z - (st.a || 0)) * up; st.b = (st.b || 0) + (st.a - (st.b || 0)) * down; return st.a - st.b; };
export const fall = (f0, f1, k, t) => sin(TAU * (f1 * t + (f0 - f1) * (1 - exp(-t * k)) / k)); // a tone that drops from f0 to f1
// A loop without a seam: the end is laid over the beginning.
export function ring(seconds, fn, peak = .6, lap = .15) { const all = wave(seconds + lap, fn, peak, 0), n = Math.ceil(seconds * RATE), m = all.length - n, o = all.slice(0, n); for (let i = 0; i < m; i++) { const k = i / m; o[i] = all[i] * Math.sqrt(k) + all[n + i] * Math.sqrt(1 - k); } return o; }
