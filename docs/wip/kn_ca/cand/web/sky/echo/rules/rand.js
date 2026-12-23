// ECHO ISLES: chance that is the same on every phone and on the server.
//
// The rules only use + - * / and Math.sqrt, floor, round, min, max, imul: those give
// the same bits in every browser. sin, pow, exp and hypot may differ in the last
// digit, and then a battle would end differently on the server. (A test watches this.)
export function hash(...parts) { // numbers and texts -> a whole number of 32 bits
  let h = 2166136261;
  const eat = b => { h ^= b & 255; h = Math.imul(h, 16777619); };
  for (const p of parts) {
    if (typeof p === 'number') { const lo = p >>> 0, hi = Math.floor(p / 4294967296) >>> 0; for (let k = 0; k < 32; k += 8) { eat(lo >>> k); eat(hi >>> k); } }
    else { const s = String(p); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); eat(c); eat(c >>> 8); } }
    eat(31);
  }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h >>> 0;
}
export function rng(seed) { // a row of numbers from 0 up to 1
  let a = seed >>> 0;
  return () => { a = (a + 1831565813) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function pick(R, list, weight) { // one of the list, by weight; null when nothing weighs anything
  let sum = 0;
  for (const x of list) sum += weight(x);
  if (!(sum > 0)) return null;
  let r = R() * sum;
  for (const x of list) { const w = weight(x); if (w > 0 && (r -= w) < 0) return x; }
  for (let i = list.length - 1; i >= 0; i--) if (weight(list[i]) > 0) return list[i];
  return null;
}
export function shuffle(R, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
  return a;
}
