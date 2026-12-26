// CLOUD GARDEN: a simpler form for what stands far away, made by itself. A pond of 9000 triangles is 67 dots wide at 48 metres: nobody sees those triangles, but a phone draws them.
// Corners that lie in the same small box (and look the same way, in the same colour) become one. The corners themselves stay where they are: only the list of
// triangles gets a few shorter lists behind it, so it costs no second model and whoever made the thing notices nothing.
//   for (const _ of simplify(geometry)) ...     in small pieces, a moment of work each        geometry.userData.lite = { full, forms: [{ cell, start, count }] } when it is done
//   geometry.userData.sections = [3000, 600, ...]: its owner draws only some of these pieces of the list at a time (by drawRange); each gets its own simpler forms, and only slices.js draws them
//   pick(geometry, size)     the form for boxes of at most this size (metres of the model), or null: the whole thing
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { sort, wide } from './slices.js';

export const CELLS = [.06, .14, .3], WORTH = 500; // metres; fewer triangles than this: leave it alone
export const fit = g => !g.userData.lite && !g.isInstancedBufferGeometry && !g.groups.length && !Object.keys(g.morphAttributes).length && (g.userData.sections || g.drawRange.start === 0 && g.drawRange.count === Infinity) && g.attributes.position?.array?.length > 0
  && (!g.index || g.index.array.length > 0) && (g.index?.count || g.attributes.position.count) / 3 >= WORTH;

// painted: it wears a picture. Then only corners that also lie close together in that picture become one, or a leaf would get the colour of a stone
export const BIN = 32; // parts of the picture, each way
export function* simplify(g, cells = CELLS, step = 1500, painted = false, scale = 1) {
  const P = g.attributes.position, n = P.count, old = g.index, full = old ? old.count : n - n % 3, parts = g.userData.sections, changed = () => g.index !== old || !parts && g.drawRange.count !== Infinity;
  g.userData.lite = { full, forms: [] }; // it has its turn: nobody begins a second time
  const lists = yield* coarser(g, cells, painted, step, parts), forms = lists.map(q => ({ cell: q.cell, start: 0, count: q.list.length, ends: q.ends }));
  const cut = wide(g, scale); if (!forms.length && !cut || changed()) return; // nothing gained, or somebody changed it meanwhile
  const all = new (n > 65535 ? Uint32Array : Uint16Array)(full + lists.reduce((s, l) => s + l.list.length, 0)); for (let i = 0; i < full; i++) all[i] = old ? old.getX(i) : i; let o = full; lists.forEach((l, i) => { all.set(l.list, o); forms[i].start = o; o += l.list.length; });
  let cuts = null; if (cut) { cuts = []; let at0 = 0; for (let k = 0; k < (parts || [full]).length; k++) { const n = parts ? parts[k] : full; if (n) cuts.push(...yield* sort(all, [{ start: at0, count: n }, ...forms.map(f => { const a = parts && k ? f.ends[k - 1] : 0; return { start: f.start + a, count: (parts ? f.ends[k] : f.count) - a }; })], P, scale)); at0 += n; } if (changed()) return; } else if (parts) return; // something wide: only the squares in view (slices.js)
  g.setIndex(new THREE.BufferAttribute(all, 1)); if (!parts) g.setDrawRange(0, full); g.userData.lite.forms = forms; if (cuts?.length > 1 || parts) g.userData.lite.cuts = cuts;
}
export function pick(g, size) { const l = g.userData.lite; if (!l || !l.forms.length || g.userData.sections || g.drawRange.start !== 0 || g.drawRange.count !== l.full) return null; let f = null; for (const q of l.forms) if (q.cell <= size) f = q; return f; }

// The work itself, with numbers only and in small pieces -> [{ cell, list, ends }], each at least a fifth shorter than the one before. ends: where each of its owner's pieces ends
function* coarser(g, cells, painted, step, parts) {
  const T = painted ? g.attributes.uv : null, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, n = P.count, I = g.index, full = I ? I.count : n - n % 3, out = []; if (!cells.length) return out;
  const look = new Int32Array(n), pos = new Float32Array(n * 3), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9], bin = v => Math.floor((v - Math.floor(v)) * BIN); let size = 16; while (size < n * 2) size *= 2; const own = new Int32Array(n), near = new Float32Array(n), A = new Int32Array(n), first = new Int32Array(n);
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { const v = pos[i * 3 + c] = P.getComponent(i, c); if (v < low[c]) low[c] = v; if (v > high[c]) high[c] = v; }
    let q = 0; if (N) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); q = b >= a && b >= c ? (y > 0 ? 0 : 1) : a >= c ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5; } if (C) q += 6 * ((C.getX(i) > .5 ? 4 : 0) + (C.getY(i) > .5 ? 2 : 0) + (C.getZ(i) > .5 ? 1 : 0)); if (T) q += 48 * (bin(T.getX(i)) * BIN + bin(T.getY(i))); look[i] = q; if (i % step === step - 1) yield; }
  let before = full; for (const cell of cells) {
    const x0 = Math.floor(low[0] / cell), y0 = Math.floor(low[1] / cell), z0 = Math.floor(low[2] / cell), nx = Math.floor(high[0] / cell) - x0 + 1, ny = Math.floor(high[1] / cell) - y0 + 1, nz = Math.floor(high[2] / cell) - z0 + 1; if (nx * ny * nz > 2e9) continue; const table = new Int32Array(size);
    for (let i = 0; i < n; i++) { const x = pos[i * 3] / cell, y = pos[i * 3 + 1] / cell, z = pos[i * 3 + 2] / cell, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), k = A[i] = a - x0 + nx * (b - y0 + ny * (c - z0)), d = (x - a - .5) ** 2 + (y - b - .5) ** 2 + (z - c - .5) ** 2;
      let h = Math.imul(k, 0x9E3779B1) ^ Math.imul(look[i] + 1, 0x85EBCA6B); h = (h ^ h >>> 15) & size - 1; for (;;) { const j = table[h] - 1; if (j < 0) { table[h] = i + 1; first[i] = i; near[i] = d; own[i] = i; break; } if (A[j] === k && look[j] === look[i]) { first[i] = j; if (d < near[j]) { near[j] = d; own[j] = i; } break; } h = h + 1 & size - 1; } // the corner nearest to the middle stands for all of them
      if (i % step === step - 1) yield; }
    const list = [], had = new Set(), ends = []; let next = parts ? parts[0] : full, sec = 0;
    for (let i = 0; i < full; i += 3) { while (parts && i >= next && sec < parts.length - 1) { ends.push(list.length); had.clear(); next += parts[++sec]; }
      const a = own[first[I ? I.getX(i) : i]], b = own[first[I ? I.getX(i + 1) : i + 1]], c = own[first[I ? I.getX(i + 2) : i + 2]]; if (a !== b && b !== c && a !== c) { const k = a < b && a < c ? (a * n + b) * n + c : b < c ? (b * n + c) * n + a : (c * n + a) * n + b; if (!had.has(k)) { had.add(k); list.push(a, b, c); } } if (i % (step * 3) === 0) yield; }
    while (parts && ends.length < parts.length) ends.push(list.length); if (list.length < before * .8) { out.push({ cell, list, ends }); before = list.length; }
  }
  return out;
}
// at once: for the models of the herds (herd.js), made while a land is being built
export function coarse(g, cells, painted = false, least = 90) {
  if ((g.index?.count || g.attributes.position.count) / 3 < least || !g.attributes.position.array?.length || painted && !g.attributes.uv) return []; const run = coarser(g, cells, painted, 1e9); let r = run.next(); while (!r.done) r = run.next(); return r.value;
}
