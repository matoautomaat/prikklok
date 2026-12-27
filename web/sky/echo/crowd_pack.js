// CHEN'S GARDEN: reads crowd.pack, the shapes of everybody in the restaurant (art/sky/crowd_parts/tight.py wrote it: rows of small steps, low and
// high bytes apart, so it is half the size of a GLB).
//   const { extras, parts } = await loadCrowd(url)      parts[name] = BufferGeometry: position (whole numbers, 1/8192 m), normal, uv, color (shade; the
//   fourth: cloth 1, shine .8, skin .6), skinIndex, skinWeight, index      extras: bones, people, white (see art/sky/crowd.py)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes } from '../fetch.js';

export function read(b) { const w = steps(b); let r = w.next(); while (!r.done) r = w.next(); return r.value; } // b: the unpacked bytes
function* steps(b) { // one shape at a time, so that somebody who walks on meanwhile does not notice
  const text = (i, n) => new TextDecoder().decode(b.subarray(i, i + n)); const two = text(0, 4) === 'CRW2'; if (!two && text(0, 4) !== 'CRW1') throw new Error('crowd: another kind of file');
  const n = new DataView(b.buffer, b.byteOffset).getUint32(4, true), { extras, parts: list } = JSON.parse(text(8, n)), nv = list.reduce((a, p) => a + p[1], 0), nf = list.reduce((a, p) => a + p[2], 0), parts = {}; let at = 8 + n;
  const row = k => { const lo = b.subarray(at, at + k), hi = b.subarray(at + k, at + 2 * k); let i = 0; at += 2 * k; return () => { const z = lo[i] | hi[i++] << 8; return z & 1 ? -(z + 1) / 2 : z / 2; }; };
  const index = row(two ? nf : nf * 3), second = two && row(nf), third = two && row(nf), rows = Array.from({ length: 11 }, () => row(nv)), joint = row(nv * 4), weight = row(nv * 4), sum = new Int32Array(11);
  for (const [name, v, f] of list) {
    const I = new Uint16Array(f * 3), P = new Int16Array(v * 3), N = new Int8Array(v * 4), U = new Uint16Array(v * 2), C = new Uint8Array(v * 4), J = new Uint8Array(v * 4), W = new Uint8Array(v * 4); let k = 0; sum.fill(0);
    if (two) for (let i = 0; i < f * 3; i += 3) { I[i] = k += index(); I[i + 1] = k + second(); I[i + 2] = k + third(); } else for (let i = 0; i < f * 3; i++) I[i] = k += index();
    for (let i = 0; i < v; i++) {
      for (let j = 0; j < 11; j++) sum[j] += rows[j]();
      for (let j = 0; j < 3; j++) P[i * 3 + j] = sum[j] * 2; for (let j = 0; j < 2; j++) U[i * 2 + j] = Math.min(65535, sum[5 + j] * 16); { const a = sum[7], c = two ? a + sum[8] : sum[8], e = two ? c + sum[9] : sum[9]; C[i * 4] = a * 2.55 + 0.5; C[i * 4 + 1] = c * 2.55 + 0.5; C[i * 4 + 2] = e * 2.55 + 0.5; C[i * 4 + 3] = sum[10] * 2.55 + 0.5; }
      let x = sum[3] / 63, y = sum[4] / 63; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } const l = 127 / (Math.hypot(x, y, z) || 1); N[i * 4] = Math.round(x * l); N[i * 4 + 1] = Math.round(y * l); N[i * 4 + 2] = Math.round(z * l);
    }
    for (const [o, r, most] of [[J, joint, 0], [W, weight, 63]]) for (let j = 0; j < 4; j++) { let s = 0; for (let i = 0; i < v; i++) { s += r(); o[i * 4 + j] = most ? Math.round(s * 255 / most) : s; } }
    for (let i = 0; i < v; i++) { let s = 0, m = 0; for (let j = 0; j < 4; j++) { s += W[i * 4 + j]; if (W[i * 4 + j] > W[i * 4 + m]) m = j; } W[i * 4 + m] += 255 - s; } // together always exactly 1
    const g = parts[name] = new THREE.BufferGeometry(), put = (a, d, s, norm) => g.setAttribute(a, new THREE.BufferAttribute(d, s, norm)); put('position', P, 3); put('normal', N, 4, true); put('uv', U, 2, true); put('color', C, 4, true); put('skinIndex', J, 4); put('skinWeight', W, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); yield;
  }
  return { extras, parts };
}
// a breath for who puts people together while you walk: after 4 ms of work the rest waits for the next picture
export function breather(ms = 4) { let from = 0; return async () => { const t = performance.now(); if (!from) from = t; if (t - from < ms) return; await new Promise(r => setTimeout(r, 12)); from = performance.now(); }; }
export async function loadCrowd(url, breath = null) { // breath: () => a promise now and then, between two shapes
  let b = new Uint8Array(await bytes(url));
  if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(b);
  if (!breath) return read(b); const w = steps(b); let r = w.next(); while (!r.done) { await breath(); r = w.next(); } return r.value;
}

// HOW SOMEBODY STANDS WHO DOES NOTHING (village_body.js and crowd_body.js, both): nobody's two arms hang alike. The arm on the side of the resting leg
// comes a little forward and bends, the other hangs near the leg; now and then a hand goes to the hip. a: 0 right, 1 left; free: may that hand go there?
export function ease(P, dt, idle, free) { // P.hip[a] 0..1: the hand is on the hip
  const e = P.ease || (P.ease = { t: 2 + (P.i * 2.7) % 6, n: P.i * 5, side: -1, k: [0, 0] });
  if ((e.t -= dt) < 0) { e.n++; const q = (e.n * 7 + P.i * 3) % 10; e.side = q < 3 ? 0 : q < 5 ? 1 : -1; e.t = e.side < 0 ? 5 + q * 0.8 : 7 + q; }
  for (let a = 0; a < 2; a++) { const to = e.side === a && idle > 0.9 && free[a] ? 1 : 0, was = e.k[a]; e.k[a] = was + Math.max(-dt * 2.6, Math.min(dt * 1.5, to - was)); }
  return e;
}
export const loll = (P, a, idle) => { const m = a ? 1 : -1, w = Math.max(-1, Math.min(1, -(P.lag || 0) * m)), own = Math.sin(P.i * 2.3 + a * 1.9), one = ((P.i >> 1 & 1) === a ? 1 : -1) * (1 - Math.abs(w)); return { sw: idle * (0.06 * w + 0.03 * own + 0.05 * one + 0.012 * Math.sin((P.age || 0) * 0.7 + a * 2 + P.i)), bend: idle * (0.14 + 0.09 * w + 0.03 * own + 0.07 * one), out: idle * (0.02 * own - 0.03 * w) }; }; // w: 1 = the side of the resting leg; one: standing on both, one arm is still a little more bent
