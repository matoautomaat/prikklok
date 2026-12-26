// CLOUD GARDEN: a simpler form for what stands far away, made by itself. A pond of 9000 triangles is 67 dots wide at 48 metres: nobody sees those triangles, but a phone draws them.
// Corners that lie in the same small box (and look the same way, in the same colour) become one. The corners themselves stay where they are: only the list of
// triangles gets a few shorter lists behind it, so it costs no second model and whoever made the thing notices nothing.
//   for (const _ of simplify(geometry)) ...     in small pieces, a moment of work each        geometry.userData.lite = { full, forms: [{ cell, start, count }] } when it is done
//   pick(geometry, size)     the form for boxes of at most this size (metres of the model), or null: the whole thing
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const CELLS = [.06, .14, .3], WORTH = 500; // metres; fewer triangles than this: leave it alone
export const fit = g => !g.userData.lite && !g.isInstancedBufferGeometry && !g.groups.length && !Object.keys(g.morphAttributes).length && g.drawRange.start === 0 && g.drawRange.count === Infinity && g.attributes.position?.array?.length > 0 && !g.attributes.position.isInterleavedBufferAttribute
  && (!g.index || g.index.array.length > 0) && (g.index?.count || g.attributes.position.count) / 3 >= WORTH;

// painted: it wears a picture. Then only corners that also lie close together in that picture become one, or a leaf would get the colour of a stone
export const BIN = 32; // parts of the picture, each way
export function* simplify(g, cells = CELLS, step = 1500, painted = false) {
  const T = painted ? g.attributes.uv : null, bin = v => Math.floor((v - Math.floor(v)) * BIN), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, n = P.count, old = g.index, full = old ? old.count : n - n % 3, at = old ? i => old.getX(i) : i => i, forms = [], lists = []; let before = full;
  g.userData.lite = { full, forms: [] }; // it has its turn: nobody begins a second time
  for (const cell of cells) {
    const best = new Map(), own = new Uint32Array(n), side = (x, y, z) => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return b >= a && b >= c ? (y > 0 ? 0 : 1) : a >= c ? (x > 0 ? 2 : 3) : z > 0 ? 4 : 5; }, half = v => (v > .5 ? 1 : 0);
    const ids = new Map(), group = new Uint32Array(n), near = [];
    for (let i = 0; i < n; i++) { const x = P.getX(i) / cell, y = P.getY(i) / cell, z = P.getZ(i) / cell, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z);
      const look = (N ? side(N.getX(i), N.getY(i), N.getZ(i)) : 0) + (C ? 6 * (half(C.getX(i)) * 4 + half(C.getY(i)) * 2 + half(C.getZ(i))) : 0), k = a + ',' + b + ',' + c + ',' + look + (T ? ',' + (bin(T.getX(i)) * BIN + bin(T.getY(i))) : '');
      let id = ids.get(k); if (id === undefined) { ids.set(k, id = near.length); near.push(9); } group[i] = id; const d = (x - a - .5) ** 2 + (y - b - .5) ** 2 + (z - c - .5) ** 2; if (d < near[id]) { near[id] = d; best.set(id, i); } // the corner nearest to the middle stands for all of them
      if (i % step === step - 1) yield; }
    for (let i = 0; i < n; i++) own[i] = best.get(group[i]); yield;
    const out = [], had = new Set(); for (let i = 0; i < full; i += 3) { const a = own[at(i)], b = own[at(i + 1)], c = own[at(i + 2)]; if (a !== b && b !== c && a !== c) { const k = a < b && a < c ? a + ',' + b + ',' + c : b < c ? b + ',' + c + ',' + a : c + ',' + a + ',' + b; if (!had.has(k)) { had.add(k); out.push(a, b, c); } } if (i % (step * 3) === 0) yield; }
    if (out.length < before * .8) { lists.push(out); forms.push({ cell, start: 0, count: out.length }); before = out.length; }
  }
  if (!forms.length || g.index !== old || g.drawRange.count !== Infinity) return; // nothing gained, or somebody changed it meanwhile
  const all = new (n > 65535 ? Uint32Array : Uint16Array)(full + lists.reduce((s, l) => s + l.length, 0)); for (let i = 0; i < full; i++) all[i] = at(i); let o = full; lists.forEach((l, i) => { all.set(l, o); forms[i].start = o; o += l.length; });
  g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, full); g.userData.lite.forms = forms;
}
export function pick(g, size) { const l = g.userData.lite; if (!l || !l.forms.length || g.drawRange.start !== 0 || g.drawRange.count !== l.full) return null; let f = null; for (const q of l.forms) if (q.cell <= size) f = q; return f; }
