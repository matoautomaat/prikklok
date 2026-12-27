// CLOUD GARDEN: the land, the rock and the water from afar. Of an isle at 200 metres a phone drew every block of its edge: more than half of all triangles in a view lay beyond 80 metres.
// Here a thing gets a few simpler forms of itself: corner after corner is let go where the shape moves less than a given number of metres. The corners that stay are its own
// (so nothing but a shorter list is needed), and its edges stay where they are. Where two paints or two sides meet, a place has more than one corner: those go together, each along its own side.
//   for (const _ of thin(pos, idx, extra, cells)) ...     in small pieces, a moment of work each      -> [{ cell, idx }], each at least a fifth shorter than the one before
//     extra: [{ a, size, w }]     numbers that belong to a corner (which way it looks, its colour): one whole of them counts as w metres
//   request(geometry, cells, { painted, scale })       what it has to know of a model
//   createThinner()   .step(fields, ms) once a picture: the fields (herd.js: Field) that stand there now     .ask({ pos, idx, extra, cells }) -> a promise of those forms     .waiting: how many are still to come

import { posts, mend } from './posts.js';
export const CELLS = [.15, .4, 1], HERD = [.05, .1, .2, .35, .6, 1.2, 2.5], LEAST = 60, TRUE = .55, HOLD = .02, NEAR = .12; // metres; fewer triangles than this: leave it alone. TRUE: the sums above are careful (colour and light count along): what really moves is much less than was allowed, so a form says it is this much finer
const key = (a, b, n) => a < b ? a * n + b : b * n + a;

export function* thin(pos, idx, extra = [], cells = CELLS, step = 600, hold = 0, upon = null) { // upon: spots [x, y, z, ...] of an ornament that lies on it, drawn apart: they stay before it. hold: the part of a cell that a border may shift, so what lies next to it, in another form, still fits to within half a point of the screen; 0: like everything else
  const out = [], T = Uint32Array.from(idx), C = [0, 0, 0], many = pos.length / 3, at = new Uint32Array(many), first = []; let m = T.length, before = m;
  // corners on one spot are one place
  { const fine = 2048, seen = new Map(); let k = 1e-9; for (let i = 0; i < pos.length; i++) k = Math.max(k, Math.abs(pos[i])); const f = Math.min(fine, 1e6 / k) || fine; for (let i = 0; i < many; i++) { const h = (Math.round(pos[i * 3] * f) * 2097169 + Math.round(pos[i * 3 + 1] * f)) * 1.000001 + ',' + Math.round(pos[i * 3 + 2] * f); let q = seen.get(h); if (q === undefined) { seen.set(h, q = first.length); first.push(i); } at[i] = q; if (i % step === 0) yield; } }
  const n = first.length, Q = new Float64Array(n * 10), W = new Float64Array(n), rim = new Uint8Array(n), lock = new Uint8Array(n), X = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) X[i * 3 + c] = pos[first[i] * 3 + c];
  { let o = 0; for (let i = 0; i < m; i += 3) { const a = at[T[i]], b = at[T[i + 1]], c = at[T[i + 2]]; if (a !== b && b !== c && a !== c) { T[o++] = T[i]; T[o++] = T[i + 1]; T[o++] = T[i + 2]; } } m = o; }
  const cross = (a, b, c) => { const ux = X[b * 3] - X[a * 3], uy = X[b * 3 + 1] - X[a * 3 + 1], uz = X[b * 3 + 2] - X[a * 3 + 2], vx = X[c * 3] - X[a * 3], vy = X[c * 3 + 1] - X[a * 3 + 1], vz = X[c * 3 + 2] - X[a * 3 + 2]; C[0] = uy * vz - uz * vy; C[1] = uz * vx - ux * vz; C[2] = ux * vy - uy * vx; };
  // the flat a triangle lies in, for its three places. Of all the flats that were ever joined in a place we know how far it is from them together
  const flat = (v, x, y, z, d, w) => { const o = v * 10; Q[o] += w * x * x; Q[o + 1] += w * x * y; Q[o + 2] += w * x * z; Q[o + 3] += w * x * d; Q[o + 4] += w * y * y; Q[o + 5] += w * y * z; Q[o + 6] += w * y * d; Q[o + 7] += w * z * z; Q[o + 8] += w * z * d; Q[o + 9] += w * d * d; W[v] += w; };
  const count = new Map(), sides = function* () { count.clear(); for (let i = 0; i < m; i += 3) { const a = at[T[i]], b = at[T[i + 1]], c = at[T[i + 2]]; for (const e of [key(a, b, n), key(b, c, n), key(c, a, n)]) count.set(e, (count.get(e) || 0) + 1); if (i % (step * 3) === 0) yield; } }; yield* sides();
  for (let i = 0; i < m; i += 3) { const p = [at[T[i]], at[T[i + 1]], at[T[i + 2]]]; cross(...p); const l = Math.hypot(...C); if (i % (step * 3) === 0) yield; if (l < 1e-12) continue; const x = C[0] / l, y = C[1] / l, z = C[2] / l, d = -(x * X[p[0] * 3] + y * X[p[0] * 3 + 1] + z * X[p[0] * 3 + 2]); for (const v of p) flat(v, x, y, z, d, l);
    for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3]; if (count.get(key(a, b, n)) !== 1) continue; rim[a] = rim[b] = 1; // the edge itself: a wall straight up from it, so the coast stays where it is
      const ex = X[b * 3] - X[a * 3], ey = X[b * 3 + 1] - X[a * 3 + 1], ez = X[b * 3 + 2] - X[a * 3 + 2]; let nx = ey * z - ez * y, ny = ez * x - ex * z, nz = ex * y - ey * x; const s = Math.hypot(nx, ny, nz); if (s < 1e-9) continue; nx /= s; ny /= s; nz /= s; const e = -(nx * X[a * 3] + ny * X[a * 3 + 1] + nz * X[a * 3 + 2]); flat(a, nx, ny, nz, e, s * s * 2); flat(b, nx, ny, nz, e, s * s * 2); } }
  const far = (v, t) => { const o = v * 10, x = X[t * 3], y = X[t * 3 + 1], z = X[t * 3 + 2]; return Math.max(0, Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]) / (W[v] || 1); };
  const other = (a, b) => { let s = 0; for (const q of extra) { let r = 0; for (let k = 0; k < q.size; k++) { const g = q.a[a * q.size + k] - q.a[b * q.size + k]; r += g * g; } s += r * q.w * q.w; } return s; };
  // A corner that goes leaves its spot on one of the triangles that stay: how different is it there from what it was itself? (its colour, its place in the picture, its bones)
  const bent = (v, t, a, b) => { let best = 1e9, i0 = -1, i1 = 0, i2 = 0, w0 = 0, w1 = 0, w2 = 0; const x = X[v * 3], y = X[v * 3 + 1], z = X[v * 3 + 2];
    for (let k = start[v]; k < start[v + 1]; k++) { const f = fan[k]; let has = false, over = false; for (let j = 0; j < 3; j++) { if (T[f + j] === a) has = true; else if (at[T[f + j]] === t) over = true; } if (!has || over) continue; const p = T[f] === a ? b : T[f], q = T[f + 1] === a ? b : T[f + 1], r = T[f + 2] === a ? b : T[f + 2], P = at[p] * 3, G = at[q] * 3, R = at[r] * 3;
      const e0 = X[G] - X[P], e1 = X[G + 1] - X[P + 1], e2 = X[G + 2] - X[P + 2], g0 = X[R] - X[P], g1 = X[R + 1] - X[P + 1], g2 = X[R + 2] - X[P + 2], d0 = x - X[P], d1 = y - X[P + 1], d2 = z - X[P + 2], ee = e0 * e0 + e1 * e1 + e2 * e2, eg = e0 * g0 + e1 * g1 + e2 * g2, gg = g0 * g0 + g1 * g1 + g2 * g2, de = d0 * e0 + d1 * e1 + d2 * e2, dg = d0 * g0 + d1 * g1 + d2 * g2, det = ee * gg - eg * eg; if (det < 1e-18) continue;
      let u = Math.max(0, (gg * de - eg * dg) / det), h = Math.max(0, (ee * dg - eg * de) / det); const over1 = u + h; if (over1 > 1) { u /= over1; h /= over1; } const m0 = d0 - u * e0 - h * g0, m1 = d1 - u * e1 - h * g1, m2 = d2 - u * e2 - h * g2, off = m0 * m0 + m1 * m1 + m2 * m2; if (off < best) { best = off; i0 = p; i1 = q; i2 = r; w0 = 1 - u - h; w1 = u; w2 = h; } }
    if (i0 < 0) { const w = t * 3; return other(a, b) + (x - X[w]) * (x - X[w]) + (y - X[w + 1]) * (y - X[w + 1]) + (z - X[w + 2]) * (z - X[w + 2]); } /* nothing of it stays there, the last bit of a twig: then all of its length counts */ let s = best; for (const q of extra) { let r = 0; for (let k = 0; k < q.size; k++) { const c = q.size, g = q.a[a * c + k] - w0 * q.a[i0 * c + k] - w1 * q.a[i1 * c + k] - w2 * q.a[i2 * c + k]; r += g * g; } s += r * q.w * q.w; } return s; };
  const kept = posts(pos, idx); yield;
  const lies = upon?.length ? resting(X, T, at, upon) : null, debt = new Float32Array(many); // what a corner already took over from those that went before it
  const start = new Uint32Array(n + 1), fan = new Uint32Array(m), was = [], now = [], owe = [];
  for (const cell of cells) {
    const most = cell * cell / 4, jump = cell * .3; for (let round = 0; round < 40; round++) { // the mean of a few flats is less than the worst of them: so half of what we may. jump: what it costs to go over to another side
      start.fill(0); for (let i = 0; i < m; i++) start[at[T[i]] + 1]++; for (let i = 0; i < n; i++) start[i + 1] += start[i]; const to = start.slice(0, n); for (let i = 0; i < m; i++) fan[to[at[T[i]]]++] = i - i % 3; yield; yield* sides();
      const list = []; let c = 0; for (const [e, times] of count) { if (++c % (step * 2) === 0) yield; const a = Math.floor(e / n), b = e - a * n; let best = -1, v = 0, t = 0; for (let k = 0; k < 2; k++) { const p = k ? b : a, q = k ? a : b; if (rim[p] && (!rim[q] || times !== 1)) continue; const s = far(p, q); if (hold && rim[p] && s > hold * hold * cell * cell) continue; if (s <= most && (best < 0 || s < best)) { best = s; v = p; t = q; } } if (best >= 0) list.push([best, v, t]); }
      if (!list.length) break; list.sort((a, b) => a[0] - b[0]); yield; lock.fill(0); let gone = 0;
      for (let i = 0; i < list.length; i++) { if (i % step === step - 1) yield; const [cost, v, t] = list[i]; if (lock[v] || lock[t]) continue; let ok = true; was.length = now.length = 0;
        for (let k = start[v]; k < start[v + 1]; k++) { const f = fan[k]; let a = -1, b = -1; for (let j = 0; j < 3; j++) { const w = T[f + j]; if (at[w] === v) a = w; else if (at[w] === t) b = w; } const j = was.indexOf(a); if (j < 0) { was.push(a); now.push(b); } else if (b >= 0) now[j] = b; } // each corner of the place goes to the corner of the next place on its own side
        for (let j = 0; j < was.length && ok; j++) { let s = cost; if (now[j] < 0) { let best = 1e9; for (let k = start[t]; k < start[t + 1]; k++) for (let i = fan[k], e = i + 3; i < e; i++) if (at[T[i]] === t) { const r = other(was[j], T[i]); if (r < best) { best = r; now[j] = T[i]; } } s += jump * jump + best; } else s = Math.max(s, bent(v, t, was[j], now[j])); s = Math.sqrt(s) + debt[was[j]]; if (s * s > most) ok = false; owe[j] = s; }
        for (let k = start[v]; k < start[v + 1] && ok; k++) { const f = fan[k], a = at[T[f]], b = at[T[f + 1]], d = at[T[f + 2]]; if (a === t || b === t || d === t) continue; cross(a, b, d); const x = C[0], y = C[1], z = C[2], l = Math.hypot(x, y, z); cross(a === v ? t : a, b === v ? t : b, d === v ? t : d); const r = Math.hypot(...C); if (x * C[0] + y * C[1] + z * C[2] < .5 * l * r || r < l * 1e-4) ok = false; } // no triangle turns over
        if (ok && lies && !lies(v, t, fan, start[v], start[v + 1])) ok = false; if (!ok) continue; for (let j = 0; j < was.length; j++) debt[now[j]] = Math.max(debt[now[j]], owe[j] * .5); for (let k = 0; k < 10; k++) Q[t * 10 + k] += Q[v * 10 + k]; W[t] += W[v]; gone++; for (let k = start[v]; k < start[v + 1]; k++) { const f = fan[k]; for (let j = 0; j < 3; j++) { const w = T[f + j]; lock[at[w]] = 1; if (at[w] === v) T[f + j] = now[was.indexOf(w)]; } } lock[t] = lock[v] = 1; }
      if (!gone) break; let o = 0; for (let i = 0; i < m; i += 3) { const a = at[T[i]], b = at[T[i + 1]], d = at[T[i + 2]]; if (a !== b && b !== d && a !== d) { T[o++] = T[i]; T[o++] = T[i + 1]; T[o++] = T[i + 2]; } } m = o; yield; if (gone < list.length * .004) break;
    }
    const flat_ = T.subarray(0, m), post = kept?.(cell * TRUE, flat_), form = post ? Uint32Array.from(mend(idx, flat_, post)) : T.slice(0, m); yield; /* the posts of a stall stay */
    if (form.length && form.length < before * .8) { out.push({ cell: cell * TRUE, idx: form }); before = form.length; } if (!m) break;
  }
  return out;
}

// A ring of light on a stone: the stone moves half a hand forward, nobody sees that, but half of the ring is gone behind it. So a step that brings one of its spots
// to the other side of a face, or almost, is not taken.   -> (v, t, fan, from, to): may corner v go to t?
const height = (S, i, X, a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = x * x + y * y + z * z; if (l < 1e-18) return NaN; // how far before that face; NaN: beside it
  const px = S[i] - X[a], py = S[i + 1] - X[a + 1], pz = S[i + 2] - X[a + 2], g = ((uy * pz - uz * py) * x + (uz * px - ux * pz) * y + (ux * py - uy * px) * z) / l, h = ((py * vz - pz * vy) * x + (pz * vx - px * vz) * y + (px * vy - py * vx) * z) / l; return g < -.001 || h < -.001 || g + h > 1.001 ? NaN : (px * x + py * y + pz * z) / Math.sqrt(l); };
const nearer = (a, b) => b === b && !(Math.abs(b) >= Math.abs(a)) ? b : a; // of two heights, either may be NaN
const resting = (X, T, at, S) => (v, t, fan, from, to) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], see = p => { for (let c = 0; c < 3; c++) { const q = X[p * 3 + c]; if (q < lo[c]) lo[c] = q; if (q > hi[c]) hi[c] = q; } }; see(t); for (let k = from; k < to; k++) for (let j = 0; j < 3; j++) see(at[T[fan[k] + j]]); const w = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * .5;
  for (let i = 0; i < S.length; i += 3) { if (S[i] < lo[0] - w || S[i] > hi[0] + w || S[i + 1] < lo[1] - w || S[i + 1] > hi[1] + w || S[i + 2] < lo[2] - w || S[i + 2] > hi[2] + w) continue; let old = NaN, now = NaN; for (let k = from; k < to; k++) { const f = fan[k], a = at[T[f]], b = at[T[f + 1]], c = at[T[f + 2]]; old = nearer(old, height(S, i, X, a, b, c)); if (a !== t && b !== t && c !== t) now = nearer(now, height(S, i, X, a === v ? t : a, b === v ? t : b, c === v ? t : c)); }
    if (old > 0 && now < Math.min(old * .5, .02)) return false; } return true; };
// Is g an ornament on h: does most of it lie just before its faces?   -> its spots, or nothing
export function ornament(g, h, near = NEAR) {
  const P = g.attributes.position, H = h.attributes.position, I = g.index?.array, J = h.index?.array; if (!I || !J || I.length > 1500 || I.length > J.length || J.length > 9000) return null; const S = [], X = new Float32Array(H.count * 3); for (let i = 0; i < H.count; i++) { X[i * 3] = H.getX(i); X[i * 3 + 1] = H.getY(i); X[i * 3 + 2] = H.getZ(i); }
  for (let i = 0; i < I.length; i += 3) for (const [a, b, c] of [[1, 0, 0], [1, 1, 1]]) { const n = a + b + c, f = q => (a * q(I[i]) + b * q(I[i + 1]) + c * q(I[i + 2])) / n; S.push(f(k => P.getX(k)), f(k => P.getY(k)), f(k => P.getZ(k))); } let on = 0, of = 0; const skip = Math.max(1, Math.floor(S.length / 3 / 40)) * 3;
  for (let i = 0; i < S.length; i += skip) { let d = NaN; for (let k = 0; k < J.length; k += 3) d = nearer(d, height(S, i, X, J[k], J[k + 1], J[k + 2])); of++; if (Math.abs(d) <= near) on++; } return on > of * .8 ? Float32Array.from(S) : null;
}

// What thin() has to know of a model. painted: it wears a picture; scale: metres in one unit of the model; only: these triangles (their corners)
export function request(g, cells, { painted = !!g.attributes.uv, scale = 1, only = null, upon = null } = {}) {
  const A = g.attributes, P = A.position, k = 1 / scale, extra = []; let n = P.count, back = null, idx; if (only) { idx = new Uint32Array(only.length); const seen = new Int32Array(P.count).fill(-1), l = []; for (let i = 0; i < only.length; i++) { const v = only[i]; if (seen[v] < 0) { seen[v] = l.length; l.push(v); } idx[i] = seen[v]; } back = Uint32Array.from(l); n = l.length; } else idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n - n % 3 }, (_, i) => i);
  const of = i => back ? back[i] : i, take = (a, size = a.itemSize) => { const o = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) o[i * size + c] = a.getComponent(of(i), c); return o; }, add = (a, w, size) => { if (a) extra.push({ a: take(a, size), size: size || a.itemSize, w: w * k }); };
  add(A.normal, .04, 3); add(A.color, .25, 3); if (painted) add(A.uv, 1); add(A.mat, .15, 2); add(A.aL, .25); if (A.skinIndex) { // which bones carry it, as a place in a room of three numbers: two corners that move alike are close together there
    const o = new Float32Array(n * 3), J = A.skinIndex, W = A.skinWeight, spot = (i, c) => { const s = Math.sin(i * 127.1 + c * 311.7) * 43758.5; return s - Math.floor(s); }; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const w = W.getComponent(of(i), j); if (w) for (let c = 0; c < 3; c++) o[i * 3 + c] += w * spot(J.getComponent(of(i), j), c); } extra.push({ a: o, size: 3, w: .1 * k }); }
  return { pos: take(P, 3), idx, extra, cells: cells.map(c => c * k), back, upon };
}

// The work is done beside the game (a worker: this same file), so no picture waits for it. Can this browser not do that, then in small pieces here.
//   spawn: for the tests
const hire = () => { try { return typeof Worker === 'function' && typeof document !== 'undefined' ? new Worker(new URL(import.meta.url), { type: 'module', name: 'garden-thinner' }) : null; } catch { return null; } };
export function createThinner({ spawn = hire } = {}) {
  let hand = null, able = true, seen = null, job = null, ids = 0, closed = false; const todo = []; // todo: { id, r, done }: the first one is being worked on
  // the first one alone, to see whether it can do it at all; from then on a pile lies ready, so it never waits for a picture to be done
  let proven = false; const PILE = 40, give = q => { q.sent = true; hand.postMessage({ id: q.id, r: q.r }, [...new Set([q.r.pos, q.r.idx, ...q.r.upon ? [q.r.upon] : [], ...q.r.extra.map(e => e.a)].map(a => a.buffer))]); };
  const next = () => { if (!todo.length) return; hand ||= able ? spawn() : null; if (!hand) { able = false; return; }
    hand.onmessage = e => { const i = todo.findIndex(q => q.id === e.data.id); proven = true; if (i >= 0) todo.splice(i, 1)[0].done(e.data.made); next(); }; hand.onerror = () => { hand?.terminate(); hand = null; able = false; for (const q of todo.filter(q => q.sent)) { todo.splice(todo.indexOf(q), 1); q.done([]); } }; // it cannot: what it had keeps its whole form, the others are done here
    for (let i = 0; i < Math.min(todo.length, proven ? PILE : 1); i++) if (!todo[i].sent) give(todo[i]); };
  // everything it is given has to be a copy: it does not come back
  const ask = (r, { least = LEAST, hold = 0, rank = r.idx.length } = {}) => new Promise(done => { if (closed || r.idx.length / 3 < least) return done([]); r.hold = hold; for (const e of r.extra ||= []) if (!ArrayBuffer.isView(e.a)) e.a = Float32Array.from(e.a); const { back } = r; r.back = null; let at = todo.length; while (at > 0 && !todo[at - 1].sent && todo[at - 1].rank < rank && !(at === 1 && job)) at--; todo.splice(at, 0, { id: ++ids, r, rank, done: back ? l => { for (const f of l) for (let i = 0; i < f.idx.length; i++) f.idx[i] = back[f.idx[i]]; done(l); } : done }); next(); }); // the heaviest first: that helps most
  // of something that is drawn in pieces, geometry.userData.sections, or in squares (lighter.js: squares): each piece by itself and its border stays, so any two forms fit -> [{ cell, list, ends, squares }]
  async function parts(g, cells, sizes, o, tile = null) {
    const I = g.index ? g.index.array : Uint32Array.from({ length: g.attributes.position.count - g.attributes.position.count % 3 }, (_, i) => i), k = 1 / (o.scale || 1), out = [], all = []; let at = 0, before = 0; (sizes || [I.length]).forEach((n, sec) => {
      const by = new Map(), q = tile && n ? tile(I, at, n) : null; for (let i = 0; i < n; i += 3) { const no = q ? q[i / 3] : 0; let l = by.get(no); if (!l) by.set(no, l = []); l.push(I[at + i], I[at + i + 1], I[at + i + 2]); } at += n; before += n;
      for (const [no, s] of by) all.push({ sec, no, s, wait: ask(request(g, cells, { ...o, only: s }), { least: 12, hold: q ? HOLD : 0, rank: I.length }) }); });
    for (const q of all) q.forms = await q.wait;
    for (const c of cells) { const cell = c * k * TRUE, list = [], ends = [], where = []; let sec = 0; for (const q of all) { while (sec < q.sec) { ends.push(list.length); sec++; } const f = q.forms.filter(f => f.cell <= cell * 1.0001).at(-1), a = f ? f.idx : q.s; for (let i = 0; i < a.length; i++) list.push(a[i]); for (let i = 0; i < a.length; i += 3) where.push(q.no); } while (ends.length < (sizes || [0]).length) ends.push(list.length); if (list.length < before * .8) { out.push({ cell, list, ends, squares: tile ? Uint16Array.from(where) : undefined }); before = list.length; } } return out;
  }
  // The ground: what came back, behind the old list. A piece has one form at a time, whole: so there is never a hole between a coarse square and a fine one
  async function ground(f) {
    const raws = f.list.map(q => { const r = q.raw; q.raw = null; return r; }), made = await Promise.all(raws.map(r => r ? ask(r) : [])), all = f.held; if (f.gone || !all) return; let to = f.full; const more = []; made.forEach((l, i) => { for (const o of l) more.push({ q: f.list[i], ...o }); }); more.sort((a, b) => a.cell - b.cell);
    for (const { q, cell, idx } of more) { if (to + idx.length > all.length) break; for (let i = 0; i < idx.length; i++) all[to + i] = idx[i] + q.base; (q.forms ||= []).push({ cell, from: to, count: idx.length }); to += idx.length; } f.longer(to);
  }
  // The things that stand there in numbers: the same, behind the list of their batch
  async function crowd(H) {
    // one thing in more paints: what lies on another part keeps its shape three times as long, and that part does not swell over it
    const kin = new Map(), upon = new Map(), fine = new Set(); for (const b of H.flock.values()) for (const [g, r] of b.geo) if (g.name && r.away) kin.get(g.name)?.push(g) || kin.set(g.name, [g]); let t = performance.now();
    for (const l of kin.values()) for (const g of l) for (const h of l) { if (g === h) continue; if (performance.now() - t > 1.5) { await new Promise(r => setTimeout(r)); if (H.gone || closed) return; t = performance.now(); } const s = ornament(g, h); if (s) { fine.add(g); upon.set(h, Float32Array.from([...upon.get(h) || [], ...s])); } }
    for (const b of H.flock.values()) { if (!b.held) continue; const l = [...b.geo].filter(([g, r]) => r.away && g.index.array.length / 3 >= LEAST && !b.m.alphaTest && !b.m.transparent && (!b.m.map || g.attributes.uv)), made = await Promise.all(l.map(([g]) => ask(request(g, HERD, { painted: !!b.m.map, upon: upon.get(g) })))); if (H.gone || !b.held) return;
      const all = b.held, w = all.BYTES_PER_ELEMENT; let to = b.full; made.forEach((forms, i) => { const r = l[i][1], base = r.base, more = []; for (const f of forms) { if (to + f.idx.length > all.length) continue; for (let k = 0; k < f.idx.length; k++) all[to + k] = f.idx[k] + base; more.push({ cell: f.cell * (fine.has(l[i][0]) ? 3 : 1), start: to * w, count: f.idx.length }); to += f.idx.length; } if (more.length) r.next = more; }); b.longer(to); for (const [, r] of l) if (r.next) { r.forms = r.next; r.next = null; } }
  }
  let crowds = null; return {
    ask, request, parts, get waiting() { return todo.length; },
    step(fields, ms = .8, H = null) { // fields: what stands there now. Once a picture
      if (H && H !== crowds) { crowds = H; crowd(H); } if (fields !== seen) { seen = fields; for (const f of fields) if (f.held) ground(f); } if (able || !todo.length) return;
      const end = performance.now() + ms; do { job ||= thin(todo[0].r.pos, todo[0].r.idx, todo[0].r.extra, todo[0].r.cells, 600, todo[0].r.hold, todo[0].r.upon); const r = job.next(); if (r.done) { job = null; todo.shift().done(r.value); if (!todo.length) return; } } while (performance.now() < end);
    },
    dispose() { closed = true; hand?.terminate(); hand = null; able = false; job = null; for (const q of todo.splice(0)) q.done([]); },
  };
}
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') self.onmessage = e => { const { id, r } = e.data, g = thin(r.pos, r.idx, r.extra, r.cells, 1e5, r.hold, r.upon); let q = g.next(); while (!q.done) q = g.next(); self.postMessage({ id, made: q.value }, q.value.map(o => o.idx.buffer)); };
