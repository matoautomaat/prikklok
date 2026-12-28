// A GIANT THAT COMES APART: for the film of spell 57, and for every other film that wants it. Only the picture; only a giant, never a person.
//   const P = createPieces(S, { seed })      once, in make(S) of the film. The giant is still whole and alive
//   P.cut()                                  freezes the pose of this moment; comes by itself with the first hold, tear or slump
//   P.list -> [{ id, kind, at, size, held, loose, down, gone }]       5 to 7; kind: head arm wing leg tail front back. at: its middle, in the world
//   P.find('leg')                            the first of that kind that is still on the body, else the nearest thing it has
//   P.where(piece, out)                      the seam where it will tear, or has torn · P.end(piece, out) its far end
//   P.hold(piece, point, quat?)              once a picture: that seam hangs from this point. Still on the body: the whole body is dragged and shaken by it
//   P.tear(piece, { v, spin, burst, stay })  it comes off, with blood. v: metres a second. stay: it stays in the hold
//   P.slump(v?)                              all that is still together goes limp and falls (also by itself at the first tear)
//   P.swallow(piece, point, k)               k 0..1: into the throat, and gone
//   P.burst(point, dir, k) · P.drip(point, k) once a picture · P.show(yes) · P.on = { land(piece, speed), tear(piece) }
//   P.step(t, dt)                            once a picture, last in the step of the film · P.dispose() gives the giant back whole
// All of it is one drawing for the body (its own skin, cut once in its shape of rest, every piece with frozen bones of its own) and three for blood, pools and splinters.
// The same seed and the same calls give the same picture: everything moves in fixed steps of the clock of the film.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { Frame } from '../echo/beasts/_move.js';

const { sin, cos, min, max, abs, hypot, floor, PI, sqrt, exp } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const dice = seed => { let s = (seed * 7919 + 13) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };

// ------------------------------------------------------------------ where each giant comes apart
// [kind, root bone(s)]: everything that hangs on that bone goes along. What is left is cut in two: front (chest) and back (hips). hard: what it splinters into
const SPLIT = {
  nian: { cut: [['head', 'neck'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['tail', 'tail1']] },
  krakel: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['tail', 'b2'], ['tail', 'b6']], hard: [0x5f7f78, 0x3c4f52, 0x9fb5a4] },
  diepbek: { cut: [['head', 'x_s1'], ['wing', 'pl1'], ['wing', 'pr1'], ['tail', 'tail1']] },
  donderwiek: { cut: [['head', 'neck'], ['wing', 'wl1'], ['wing', 'wr1'], ['leg', 'hl1'], ['leg', 'hr1']] },
  holle: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['tail', 'tail1']], hard: [0x7f8ba6, 0x39415a, 0xcfd8ea] },
  bellhart: { cut: [['head', 'neck'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['leg', 'hr1']] },
  croaker: { cut: [['head', 'neck'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['leg', 'hr1']] },
  plough: { cut: [['head', 'neck'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['leg', 'hr1']] },
  skerrok: { cut: [['head', 'neck'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['tail', 'tail1']], hard: [0x6d7a6a, 0x3f4a48, 0xb9b59a] },
  empress: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['tail', 'b2']], hard: [0x2a2836, 0x3f8f74, 0xcfc6b4] },
  uninvited: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1']], hard: [0x8b8496, 0x5b4a63, 0xc9c3d6] },
  ashyoke: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['leg', 'hl1'], ['leg', 'hr1']], hard: [0x4a4446, 0x8d3b2c, 0xa08a6a] },
  knell: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['leg', 'hl1'], ['leg', 'hr1']], hard: [0x7a6238, 0x4a3b28, 0xc79a52] },
  ozmarel: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['leg', 'hl1'], ['leg', 'hr1']], hard: [0xd9c79a, 0x8a5a34, 0xefe2c0] },
  vhorrak: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['leg', 'hl1'], ['leg', 'hr1']], hard: [0x7b4a34, 0x3a2a26, 0xb9774a] },
  vesper: { cut: [['head', 'neck'], ['arm', 'pl1'], ['arm', 'pr1'], ['tail', 'x_tail_l']] },
};
export function splitOf(id, bones) { // a giant that nobody has written down yet: its head, and what limbs it has
  if (SPLIT[id]) return SPLIT[id]; const has = n => bones.some(b => b[0] === n), cut = []; for (const [k, n] of [['head', 'neck'], ['head', 'head'], ['wing', 'wl1'], ['wing', 'wr1'], ['arm', 'pl1'], ['arm', 'pr1'], ['leg', 'fl1'], ['leg', 'fr1'], ['leg', 'hl1'], ['leg', 'hr1'], ['tail', 'tail1'], ['tail', 'b1']]) if (has(n) && cut.length < 5 && !(k === 'head' && cut.length)) cut.push([k, n]);
  return { cut };
}

// ------------------------------------------------------------------ cutting: in the shape of rest, so it is the same for every pose and is kept
// A = { P, N, UV, M, J, W, I }: plain lists as in a pack (J, W four a point; W 0..255). bones: [[name, parent, x, y, z], ...]
// -> { pieces: [{ kind, tris, seam: [x, y, z], out, r }], P, N, UV, M, J, W, C, piece, I, skin } C: [stain, seam] a point; skin: how many of I are skin (the rest is flesh)
export const cutShape = (A, bones, def) => { const g = cutting(A, bones, def); for (;;) { const r = g.next(); if (r.done) return r.value; } };
function* cutting(A, bones, def) { // in steps: one cut, then a breath
  const n0 = A.P.length / 3, nb = bones.length, name = Object.fromEntries(bones.map((b, i) => [b[0], i])), under = (i, r) => { for (; i >= 0; i = bones[i][1]) if (i === r) return true; return false; };
  name.chest ??= name.spine ?? name.head ?? name.hips; // a small animal on two legs has no chest of its own (porsela)
  const P = Array.from(A.P), N = Array.from(A.N, x => x / 127), UV = Array.from(A.UV), M = Array.from(A.M), J = Array.from(A.J), W = Array.from(A.W, x => x / 255); let I = Array.from(A.I); let lo = 1e9, hi = -1e9; for (let i = 1; i < P.length; i += 3) { lo = min(lo, P[i]); hi = max(hi, P[i]); } const tall = hi - lo;
  // points in one place are one point: that is how a line of the cut finds its way round
  const at = new Map(), weld = []; for (let i = 0; i < n0; i++) { const k = `${Math.round(P[i * 3] * 2e3)},${Math.round(P[i * 3 + 1] * 2e3)},${Math.round(P[i * 3 + 2] * 2e3)}`; let w = at.get(k); if (w === undefined) at.set(k, w = at.size); weld.push(w); } let welds = at.size; yield;
  const up = Array.from({ length: welds }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = root(weld[I[i]]); up[root(weld[I[i + 1]])] = a; up[root(weld[I[i + 2]])] = a; }
  yield; let part = []; for (let i = 0; i < I.length; i += 3) part.push(root(weld[I[i]])); // of which loose shell a triangle is
  const roots = def.cut.map(([, ...r]) => r.map(q => name[q])).map(r => r.filter(q => q !== undefined)), G = roots.length, own = bones.map((_, i) => { let best = -1, deep = -1; roots.forEach((r, g) => { for (const q of r) if (under(i, q)) { let d = 0; for (let j = q; j >= 0; j = bones[j][1]) d++; if (d > deep) { deep = d; best = g; } } }); return best; });
  let label = new Int16Array(I.length / 3).fill(-1); const seams = [], R = dice(97);
  const add = (p, n, uv, m, j, w, id) => { P.push(...p); N.push(...n); UV.push(...uv); M.push(...m); J.push(...j); W.push(...w); weld.push(id); return weld.length - 1; };
  const blend = list => { const s = new Map(); let sum = 0; for (const [v, k] of list) for (let a = 0; a < 4; a++) if (W[v * 4 + a]) s.set(J[v * 4 + a], (s.get(J[v * 4 + a]) || 0) + W[v * 4 + a] * k); const l = [...s].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4); for (const q of l) sum += q[1]; while (l.length < 4) l.push([0, 0]); return [l.map(q => q[0]), l.map(q => q[1] / sum)]; };
  const area = (a, b, c) => { const x = i => P[b * 3 + i] - P[a * 3 + i], y = i => P[c * 3 + i] - P[a * 3 + i]; return hypot(x(1) * y(2) - x(2) * y(1), x(2) * y(0) - x(0) * y(2), x(0) * y(1) - x(1) * y(0)) / 2; };

  // One cut: field(point) above 0 goes to `yes`, of the triangles that are labelled `from`; the rest to `no`
  function cut(from, yes, no, field, seam) {
    const f = new Float64Array(weld.length), done = new Map(); for (let t = 0; t < label.length; t++) if (label[t] === from) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (!done.has(weld[v])) { let x = field(v); if (abs(x) < 1e-3) x = 1e-3; done.set(weld[v], x); } f[v] = done.get(weld[v]); }
    const shell = new Map(); for (let t = 0; t < label.length; t++) if (label[t] === from) { const [a, b, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], s = area(a, b, c), q = shell.get(part[t]) || shell.set(part[t], [0, 0, 1e9, -1e9]).get(part[t]); q[0] += s * ((f[a] > 0) + (f[b] > 0) + (f[c] > 0)) / 3; q[1] += s; }
    const whole = new Map(); for (const [k, [a, b]] of shell) { const u = a / b; if (u > 0 && u < 1 && (sqrt(min(a, b - a)) < tall * .035 || sqrt(b) < tall * .16)) whole.set(k, u >= .5 ? 1 : -1); } // a tuft, a plate or a bead goes with the side it is mostly on, it is never sliced
    const I2 = [], L2 = [], S2 = [], news = new Map(), ends = new Map(), lines = []; const put = (a, b, c, l, s) => { I2.push(a, b, c); L2.push(l); S2.push(s); };
    const mid = (a, b) => { if (weld[a] > weld[b]) [a, b] = [b, a]; const key = a * 4e6 + b; let v = news.get(key); if (v !== undefined) return v; const wk = weld[a] * 4e6 + weld[b]; let id = ends.get(wk); if (id === undefined) ends.set(wk, id = welds++); const u = clamp(f[a] / (f[a] - f[b]), .04, .96), m = (Q, s) => Array.from({ length: s }, (_, i) => Q[a * s + i] + (Q[b * s + i] - Q[a * s + i]) * u), nn = m(N, 3), h = hypot(...nn) || 1, [j, w] = blend([[a, 1 - u], [b, u]]); v = add(m(P, 3), nn.map(x => x / h), m(UV, 2), m(M, 4), j, w, id); news.set(key, v); return v; };
    for (let t = 0; t < label.length; t++) {
      const v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], s = part[t]; if (label[t] !== from) { put(...v, label[t], s); continue; } const w = whole.get(s); if (w) { put(...v, w > 0 ? yes : no, s); continue; }
      const p = v.map(i => f[i] > 0), n = p[0] + p[1] + p[2]; if (n === 0 || n === 3) { put(...v, n ? yes : no, s); continue; }
      const one = n === 1, i = p.indexOf(one), a = v[i], b = v[(i + 1) % 3], c = v[(i + 2) % 3], x = mid(a, b), y = mid(a, c); put(a, x, y, one ? yes : no, s); put(x, b, c, one ? no : yes, s); put(x, c, y, one ? no : yes, s);
      if (weld[x] !== weld[y]) lines.push([x, y, s, one ? a : b, one ? b : a]);
    }
    I = I2; part = S2; label = Int16Array.from(L2); close(lines, yes, no, seam);
  }
  // Every opening gets its lid of flesh, on both sides. Lines -> rings; a ring that does not close (a sheet: a robe, a wing) is closed straight across
  function close(lines, yes, no, seam) {
    const next = new Map(), rep = new Map(), way = [0, 0, 0]; lines.forEach(([x, y, , p, q], i) => { for (const [a, b] of [[x, y], [y, x]]) { const w = weld[a]; rep.has(w) || rep.set(w, a); next.has(w) || next.set(w, []); next.get(w).push([weld[b], i]); } for (let k = 0; k < 3; k++) way[k] += P[q * 3 + k] - P[p * 3 + k]; });
    const used = new Uint8Array(lines.length), rings = [], walk = w => { const r = [w]; let s = -1; for (;;) { const g = next.get(w).find(e => !used[e[1]]); if (!g) break; used[g[1]] = 1; s = lines[g[1]][2]; w = g[0]; if (w === r[0]) break; r.push(w); } return [r, s]; };
    for (const [w, l] of next) if (l.length === 1 && !used[l[0][1]]) rings.push(walk(w)); for (const [w, l] of next) while (l.some(e => !used[e[1]])) rings.push(walk(w));
    const wl = hypot(...way) || 1, D = way.map(x => x / wl), sum = [0, 0, 0]; let far = 0, weight = 0; const pts = [];
    for (const [ring, s] of rings) { if (ring.length < 3) continue; let V = ring.map(w => rep.get(w)); const c = [0, 0, 0], nn = [0, 0, 0], X = (v, k) => P[v * 3 + k]; let long = 0;
      V.forEach((v, i) => { const u = V[(i + 1) % V.length], l = hypot(X(u, 0) - X(v, 0), X(u, 1) - X(v, 1), X(u, 2) - X(v, 2)); long += l; for (let k = 0; k < 3; k++) c[k] += (X(u, k) + X(v, k)) / 2 * l; nn[0] += (X(v, 1) - X(u, 1)) * (X(v, 2) + X(u, 2)); nn[1] += (X(v, 2) - X(u, 2)) * (X(v, 0) + X(u, 0)); nn[2] += (X(v, 0) - X(u, 0)) * (X(v, 1) + X(u, 1)); });
      for (let k = 0; k < 3; k++) c[k] /= long || 1; const big = hypot(...nn); if (big < 1e-9) continue; for (let k = 0; k < 3; k++) nn[k] /= big; if (nn[0] * D[0] + nn[1] * D[1] + nn[2] * D[2] < 0) { V.reverse(); for (let k = 0; k < 3; k++) nn[k] *= -1; }
      const r = sqrt(big / 2 / PI); for (const v of V) pts.push([X(v, 0), X(v, 1), X(v, 2)]); for (let k = 0; k < 3; k++) sum[k] += c[k] * big; weight += big; far = max(far, r);
      const flat = [seam, 0], w0 = V.map(v => weld[v]), F = [0, 255 * .75, 0, 255], tri = []; const top = (sign, rim, extra) => { const nx = nn.map(x => x * sign), id = rim.map(([p, j, w, q]) => add(p, nx, flat, F, j, w, q)); for (const [a, b, c2] of extra) { if (sign > 0) I.push(id[a], id[b], id[c2]); else I.push(id[a], id[c2], id[b]); part.push(s); tri.push(sign > 0 ? yes : no); } };
      const rim = V.map((v, i) => [[X(v, 0), X(v, 1), X(v, 2)], J.slice(v * 4, v * 4 + 4), W.slice(v * 4, v * 4 + 4), w0[i]]), m = V.length; let bad = 0, all = 0;
      V.forEach((v, i) => { const u = V[(i + 1) % m], a = [0, 1, 2].map(k => X(v, k) - c[k]), b = [0, 1, 2].map(k => X(u, k) - c[k]), q = (a[1] * b[2] - a[2] * b[1]) * nn[0] + (a[2] * b[0] - a[0] * b[2]) * nn[1] + (a[0] * b[1] - a[1] * b[0]) * nn[2]; all += abs(q); if (q < 0) bad -= q; });
      if (bad < all * .03 && m > 5) { // round enough: torn flesh, uneven, with a hollow heart
        const [cj, cw] = blend(V.map(v => [v, 1])), ext = []; const lift = V.map(() => (R() - .5) * .3 * r); for (const [k, h] of [[.72, .06], [.38, -.04]]) V.forEach((v, i) => { const y = lift[i] * k + h * r, g = k + (R() - .5) * .12, [j, w] = blend([[v, k], ...V.filter((_, q) => q % 7 === 0).map(q => [q, (1 - k) * 7 / m])]); rim.push([[0, 1, 2].map(q => c[q] + (X(v, q) - c[q]) * g + nn[q] * y), j, w, welds++]); });
        rim.push([[0, 1, 2].map(q => c[q] - nn[q] * r * .1), cj, cw, welds++]); for (let i = 0; i < m; i++) { const j = (i + 1) % m; ext.push([i, j, m + j], [i, m + j, m + i], [m + i, m + j, 2 * m + j], [m + i, 2 * m + j, 2 * m + i], [2 * m + i, 2 * m + j, 3 * m]); } top(1, rim, ext); top(-1, rim, ext);
      } else { const e1 = [0, 1, 2].map(k => X(V[0], k) - c[k]), d = e1[0] * nn[0] + e1[1] * nn[1] + e1[2] * nn[2]; for (let k = 0; k < 3; k++) e1[k] -= d * nn[k]; const h = hypot(...e1) || 1, u = e1.map(x => x / h), w = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]];
        const flat2 = V.map(v => new T.Vector2([0, 1, 2].reduce((q, k) => q + (X(v, k) - c[k]) * u[k], 0), [0, 1, 2].reduce((q, k) => q + (X(v, k) - c[k]) * w[k], 0))), ext = T.ShapeUtils.triangulateShape(flat2, []); top(1, rim, ext); top(-1, rim, ext); }
      const l = new Int16Array(label.length + tri.length); l.set(label); l.set(tri, label.length); label = l;
    }
    seams.push({ id: seam, yes, at: sum.map(x => x / (weight || 1)), out: D, r: far, pts, none: !weight });
  }

  // No bit in the air: what is in a piece without touching its largest lump goes to the piece it does touch; a scrap that touches nothing is left out
  function* tidy() {
    const cell = tall * .022, node = new Map(), up2 = [], find2 = i => { while (up2[i] !== i) i = up2[i] = up2[up2[i]]; return i; }, id = (p, v) => { const k = p * 4e6 + weld[v]; let n = node.get(k); if (n === undefined) { node.set(k, n = up2.length); up2.push(n); spots.push([p, v]); } return n; }, spots = [];
    for (let t = 0; t < label.length; t++) { const a = find2(id(label[t], I[t * 3])); up2[find2(id(label[t], I[t * 3 + 1]))] = a; up2[find2(id(label[t], I[t * 3 + 2]))] = a; } yield;
    const grid = new Map(), key = (p, x, y, z) => (((p * 512 + x) * 512 + y) * 512 + z), g3 = v => [0, 1, 2].map(k => Math.floor(P[v * 3 + k] / cell) + 256); spots.forEach(([p, v], i) => { const k = key(p, ...g3(v)), o = grid.get(k); if (o === undefined) grid.set(k, i); else up2[find2(i)] = find2(o); }); yield;
    for (const [k, i] of grid) { const [p, v] = spots[i], [x, y, z] = g3(v); for (let a = 0; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { if (!a && (b < 0 || !b && c <= 0)) continue; const o = grid.get(key(p, x + a, y + b, z + c)); if (o !== undefined) up2[find2(o)] = find2(i); } } yield;
    const lump = new Map(), of = t => find2(id(label[t], I[t * 3])), mainOf = []; for (let t = 0; t < label.length; t++) { const k = of(t), q = lump.get(k) || lump.set(k, { p: label[t], s: 0, v: [] }).get(k); q.s += area(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); q.v.push(I[t * 3]); } for (const q of lump.values()) if (!mainOf[q.p] || q.s > mainOf[q.p].s) mainOf[q.p] = q; yield;
    for (const q of lump.values()) { if (q === mainOf[q.p]) continue; let best = 1e9, to = q.p; const mine = q.v.filter((_, i) => i % (1 + (q.v.length >> 4)) === 0); for (const m of mainOf) if (m) for (let i = 0; i < m.v.length; i += 2) { const b = m.v[i]; for (const a of mine) { const l = (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2; if (l < best) { best = l; to = m.p; } } } q.to = sqrt(best) < tall * .07 ? to : sqrt(q.s) < tall * .2 ? -9 : q.p; yield; }
    const keep = [], L2 = [], S2 = []; for (let t = 0; t < label.length; t++) { const q = lump.get(of(t)), to = q.to ?? label[t]; if (to === -9) continue; keep.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); L2.push(to); S2.push(part[t]); } I = keep; label = Int16Array.from(L2); part = S2;
  }
  const wOf = (v, test) => { let s = 0; for (let a = 0; a < 4; a++) if (W[v * 4 + a] && test(J[v * 4 + a])) s += W[v * 4 + a]; return s; }, rag = v => .1 * (sin(P[v * 3] * 9 / tall * 6 + 1) + sin(P[v * 3 + 1] * 11 / tall * 6 + 2) + sin(P[v * 3 + 2] * 10 / tall * 6)) / 3;
  const deep = roots.map((r, g) => { let d = 0; for (let j = r[0]; j >= 0; j = bones[j][1]) d++; return [g, d]; }).sort((a, b) => b[1] - a[1]); // the furthest out first: a tail in two, an arm on a wing
  for (const [g] of deep) if (roots[g].length) { cut(-1, g, -1, v => wOf(v, j => own[j] === g) - .5 + rag(v), g); yield; }
  // what is left: in two, square to the line from the hips to the chest, but what hangs on the chest or on the hips stays with it
  const at3 = i => bones[i].slice(2, 5), H = at3(name.hips), Q = at3(name.chest), sp = at3(name.spine ?? name.chest), ax = Q.map((x, i) => x - H[i]), al = hypot(...ax) || 1, core = new Set([name.hips, name.spine, name.chest]), high = i => { for (; i >= 0; i = bones[i][1]) if (i === name.chest) return true; return false; }, mid = def.half ?? .5, M0 = H.map((x, i) => x + ax[i] * mid);
  cut(-1, G, G + 1, v => { let s = 0, c = 0; for (let a = 0; a < 4; a++) { const w = W[v * 4 + a], j = J[v * 4 + a]; if (!w) continue; if (core.has(j)) c += w; else s += high(j) ? w : -w; } const d = ((P[v * 3] - M0[0]) * ax[0] + (P[v * 3 + 1] - M0[1]) * ax[1] + (P[v * 3 + 2] - M0[2]) * ax[2]) / al; return s + c * clamp(d / (tall * .12), -1, 1) + rag(v) * .6 * c; }, G);

  yield; yield* tidy(); yield;
  // every piece its own points, so that nothing stretches between two of them
  const kinds = [...def.cut.map(c => c[0]), 'front', 'back'], O = { P: [], N: [], UV: [], M: [], J: [], W: [], C: [], piece: [], I: [] }, flesh = [], pieces = kinds.map(kind => ({ kind, tris: 0 })), map = kinds.map(() => new Map());
  const near = (v, p) => { let best = 0, which = 0; for (const s of seams) { if (s.none || (s.yes !== p && !(p >= G) && !(s.id !== G && kinds[p] === 'tail'))) continue; const reach = clamp(s.r * .5, tall * .03, tall * .075); for (let i = 0; i < s.pts.length; i += 1 + (s.pts.length >> 6)) { const q = s.pts[i], d = 1 - hypot(q[0] - P[v * 3], q[1] - P[v * 3 + 1], q[2] - P[v * 3 + 2]) / reach; if (d > best) { best = d; which = s.id; } } } return [best, which]; };
  for (let t = 0; t < label.length; t++) { const p = label[t], v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], meat = v.every(i => M[i * 4 + 3] > 250); if (!(t & 511)) yield; if (weld[v[0]] === weld[v[1]] || weld[v[1]] === weld[v[2]] || weld[v[0]] === weld[v[2]]) continue; pieces[p].tris++; const l = meat ? flesh : O.I;
    for (const i of v) { let o = map[p].get(i); if (o === undefined) { map[p].set(i, o = O.piece.length); O.piece.push(p); for (const [k, s, a] of [['P', 3, P], ['N', 3, N], ['UV', 2, UV], ['M', 4, M], ['J', 4, J], ['W', 4, W]]) for (let q = 0; q < s; q++) O[k].push(a[i * s + q]); O.C.push(...(meat ? [1, UV[i * 2]] : near(i, p))); } l.push(o); } }
  O.skin = O.I.length; for (const i of flesh) O.I.push(i);
  // which piece hangs on which: along the bones; and where its seam is, also for one that was never one skin with the rest (a claw in a socket)
  const parent = g => { let j = bones[roots[g][0]]?.[1] ?? -1; for (; j >= 0; j = bones[j][1]) { if (own[j] >= 0) return own[j]; if (j === name.chest || j === name.spine) return G; if (j === name.hips) return G + 1; } return G + 1; };
  pieces.forEach((p, i) => { const s = seams.find(q => q.yes === i) || seams.at(-1); p.id = i; p.cut = i > G ? G : i; p.on = i < G ? parent(i) : i > G ? G : G + 1; p.seam = s.at; p.out = i > G ? s.out.map(x => -x) : s.out; p.r = s.r; p.wound = !s.none;
    if (s.none && i < G) { const b = at3(roots[i][0]), o = at3(max(0, bones[roots[i][0]][1])), l = hypot(...b.map((x, k) => o[k] - x)) || 1; p.seam = b; p.out = b.map((x, k) => (o[k] - x) / l); p.r = tall * .05; } });
  O.pieces = pieces; O.bones = nb; O.tall = tall; return O;
}

// The shape for the graphics card: body, its dark line and the flesh in one. Kept for as long as the form of that giant lives
const kept = new WeakMap();
function* shaping(form) {
  const g = form.geometry, at = g.attributes, n = at.position.count / 2, [from, long] = g.userData.ranges[0], F = (a, s, k = 1) => { const o = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) o[i * s + q] = [a.getX, a.getY, a.getZ, a.getW][q].call(a, i) * k; return o; };
  const A = { P: at.position.array.subarray(0, n * 3), N: F(at.normal, 3, 127), UV: at.uv.array.subarray(0, n * 2), M: at.mat.array.subarray(0, n * 4).slice(), J: at.skinIndex.array.subarray(0, n * 4), W: at.skinWeight.array.subarray(0, n * 4), I: g.index.array.subarray(from, from + long) }; for (let i = 0; i < n; i++) A.M[i * 4 + 3] = 0;
  const O = yield* cutting(A, form.bones, splitOf(form.id, form.bones)); yield;
  const m = O.piece.length, two = m * 2, G = new T.BufferGeometry(), put = (name, size, Kind, a, k = 1, norm = false) => { const o = new Kind(two * size); for (let i = 0; i < m * size; i++) o[i] = o[m * size + i] = Math.round(a[i] * k * 1e6) / 1e6; G.setAttribute(name, new T.BufferAttribute(o, size, norm)); return o; };
  put('position', 3, Float32Array, O.P); put('normal', 3, Float32Array, O.N); put('uv', 2, Uint16Array, O.UV, 1, true); put('skinWeight', 4, Float32Array, O.W); const M = put('mat', 4, Uint8Array, O.M, 1, true), J = put('skinIndex', 4, Uint16Array, O.J), C = put('cut', 4, Float32Array, Array.from({ length: m * 4 }, (_, i) => i % 4 < 2 ? O.C[(i >> 2) * 2 + i % 4] : 0));
  for (let i = 0; i < two; i++) { M[i * 4 + 2] = i < m ? 0 : 255; for (let k = 0; k < 4; k++) J[i * 4 + k] += O.piece[i % m] * O.bones; } yield;
  const I = new (two > 65535 ? Uint32Array : Uint16Array)(O.I.length + O.skin); I.set(O.I); for (let i = 0; i < O.skin; i += 3) { I[O.I.length + i] = O.I[i] + m; I[O.I.length + i + 1] = O.I[i + 2] + m; I[O.I.length + i + 2] = O.I[i + 1] + m; } G.setIndex(new T.BufferAttribute(I, 1)); G.boundingSphere = new T.Sphere(new T.Vector3(), 1e3);
  form.geometry.addEventListener('dispose', () => { G.dispose(); kept.delete(form); }); const R = { G, pieces: O.pieces, bones: O.bones, tall: O.tall, P: O.P, J: O.J, W: O.W, piece: O.piece, flesh: O.I.length - O.skin }; kept.set(form, R); return R;
}
export const shapeOfPieces = form => { if (kept.has(form)) return kept.get(form); const g = shaping(form); for (;;) { const r = g.next(); if (r.done) return r.value; } };
// Ahead of time (while the giant is still fighting), a little at a time, so that the film begins without a hitch. B: the creature (echo/beasts.js)
export function preparePieces(B, ms = 5) { const form = B?.body?.form; if (!form || kept.has(form)) return Promise.resolve(); return new Promise(ok => { const g = shaping(form), go = () => { const t = performance.now(); while (performance.now() - t < ms) { if (kept.has(form) || g.next().done) return ok(); } setTimeout(go, 30); }; setTimeout(go); /* not in the first picture of the film */ }); }

// ------------------------------------------------------------------ how it is drawn
const FLESH = `
  bool ebMeat = ebM.w > 0.5; float ebRaw = ebMeat && ! ebLine ? 1.0 : 0.0; vec3 ebQ = ebO * ebGrain; if ( ! ebMeat ) { float s = ebStain * ( 0.45 + 1.1 * ebN( ebQ * 0.35 ) ) + ebStain * 0.35 * ( ebN( ebQ * 1.3 ) - 0.5 ); s = smoothstep( 0.4, 0.52, s ); ebC = mix( ebC, vec3( 0.075, 0.002, 0.004 ), 0.95 * s ); ebRaw = ebLine ? 0.0 : 0.8 * s; }
  else { float a = ebN( ebQ * 0.16 ), b = ebN( ebQ * vec3( 0.9, 0.25, 0.9 ) + a * 3.0 ), c = ebN( ebQ * 1.6 ); ebC = mix( vec3( 0.018, 0.001, 0.002 ), vec3( 0.1, 0.004, 0.006 ), smoothstep( 0.25, 0.8, 0.45 * a + 0.4 * b + 0.15 * c ) ); ebClear = 0.0; }
  diffuseColor.rgb = ebC;`;
function skinOf(body, torn, grain) {
  const src = body.mat, m = src.clone(); m.eb = src.eb;
  m.onBeforeCompile = function (p, r) { src.onBeforeCompile.call(this, p, r); p.uniforms.ebTorn = torn; p.uniforms.ebGrain = { value: grain }; const v = p.vertexShader, end = v.lastIndexOf('}');
    p.vertexShader = `attribute vec4 cut; uniform float ebTorn[ 8 ]; varying float ebStain;\n${v.slice(0, end)}  { float k = ebTorn[ int( cut.y + 0.5 ) ]; ebStain = cut.x * k; if ( mat.w > 0.5 && k < 0.5 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }\n}`; // flesh is only there where something is torn
    p.fragmentShader = `varying float ebStain; uniform float ebGrain; float ebR( vec3 p ) { p = fract( p * vec3( 0.1031, 0.103, 0.0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }\n  float ebN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); vec2 e = vec2( 0.0, 1.0 ); return mix( mix( mix( ebR( i ), ebR( i + e.yxx ), f.x ), mix( ebR( i + e.xyx ), ebR( i + e.yyx ), f.x ), f.y ), mix( mix( ebR( i + e.xxy ), ebR( i + e.yxy ), f.x ), mix( ebR( i + e.xyy ), ebR( i + 1.0 ), f.x ), f.y ), f.z ); }\n${p.fragmentShader.slice(0, p.fragmentShader.lastIndexOf('}')).replace('diffuseColor.rgb = ebC;', FLESH)}\n  gl_FragColor.rgb *= mix( vec3( 1.0 ), vec3( 0.85, 0.42, 0.42 ), ebRaw );\n}`; }; // the light of the sky never makes it pink
  m.customProgramCacheKey = function () { return `${src.customProgramCacheKey.call(this)}pieces`; }; return m;
}
const FALL = 13; // how fast things of this size come down, m/s2: a little more than real, for the weight
const WET = `uniform float now, lum; `, DONE = '\n#include <colorspace_fragment>\n';
// One quad each: a drop drawn out along its flight, a breath of red mist, a cloud of dust. a: where, when · v: speed, how long · s: size, kind, stretch, seed
function dropsOf(n) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = ['a', 'v', 's', 'c'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) L[0].array[i * 4 + 3] = -99;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { now: { value: 0 }, lum: { value: 1 } }, vertexShader: `${WET} attribute vec4 a, v, s, c; varying vec2 q; varying vec4 k; varying vec3 col;
    void main() { float t = now - a.w, u = t / max( v.w, 0.001 ); q = position.xy; col = c.rgb; k = vec4( s.y, u, s.w, c.a ); if ( u < 0.0 || u > 1.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
      vec3 p, w; float size = s.x; if ( s.y < 0.5 ) { w = v.xyz - vec3( 0.0, ${FALL.toFixed(1)} * t, 0.0 ); p = a.xyz + v.xyz * t - vec3( 0.0, ${(FALL / 2).toFixed(2)} * t * t, 0.0 ); } else { float d = 2.6; p = a.xyz + v.xyz * ( 1.0 - exp( - d * t ) ) / d - vec3( 0.0, ( s.y < 1.5 ? 0.5 : 0.1 ) * t * t, 0.0 ); w = vec3( 0.0 ); size *= 0.45 + 1.1 * sqrt( u ); }
      vec4 e = viewMatrix * vec4( p, 1.0 ); vec2 x = ( viewMatrix * vec4( w, 0.0 ) ).xy; float l = length( x ); vec2 f = l > 0.01 ? x / l : vec2( cos( s.w * 6.3 ), sin( s.w * 6.3 ) ), r = vec2( f.y, - f.x ); float far = size * ( 1.0 + l * s.z );
      e.xy += f * position.y * far + r * position.x * size; gl_Position = projectionMatrix * e; }`,
  fragmentShader: `${WET} varying vec2 q; varying vec4 k; varying vec3 col; float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 43758.5 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + 1.0 ), f.x ), f.y ); }
    void main() { float o; vec3 c = col; if ( k.x < 0.5 ) { float w = mix( 0.95, 0.35, smoothstep( 0.2, -1.0, q.y ) ), r = length( vec2( q.x / w, q.y ) ); o = smoothstep( 1.0, 0.72, r ); if ( o < 0.05 ) discard; c *= 0.75 + 0.5 * smoothstep( 0.6, -0.4, q.x ); c += vec3( 0.55, 0.22, 0.2 ) * smoothstep( 0.24, 0.05, length( vec2( q.x + 0.25, ( q.y - 0.45 ) * 0.8 ) ) ); }
      else { float r = length( q ), z = n( q * 2.3 + k.z * 31.0 ) * 0.6 + n( q * 5.1 + k.z * 17.0 ) * 0.4; o = smoothstep( 1.0, 0.15, r + ( 0.5 - z ) * 0.75 ) * ( 1.0 - k.y ) * smoothstep( 0.0, 0.12, k.y ) * k.w; c *= 0.8 + 0.4 * z; }
      gl_FragColor = vec4( c * lum, o ); ${DONE} }` });
  return field(g, m, L, n, 5);
}
// What has come down: dark, wet, with an edge of its own. a: where, when it lands · v: how the ground lies, how long it grows · s: size, seed, round (1) or thrown (its way in c.xy)
function poolsOf(n) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = ['a', 'v', 's'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) L[0].array[i * 4 + 3] = 1e6;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { now: { value: 0 }, lum: { value: 1 } }, vertexShader: `${WET} attribute vec4 a, v, s; varying vec2 q; varying vec3 k, e;
    void main() { float t = now - a.w; q = position.xz * 1.25; k = vec3( s.y, s.z, 0.0 ); if ( t < 0.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; } float r = s.x * ( 0.3 + 0.7 * ( 1.0 - exp( - 3.0 * t / max( v.w, 0.01 ) ) ) ), an = s.w; vec2 d = vec2( position.x, position.z * ( 1.0 + s.z ) ) * r * 1.25; d = vec2( d.x * cos( an ) + d.y * sin( an ), d.y * cos( an ) - d.x * sin( an ) );
      vec3 p = a.xyz + vec3( d.x, 0.035 - ( v.x * d.x + v.z * d.y ) / max( v.y, 0.3 ), d.y ); e = cameraPosition - p; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
  fragmentShader: `${WET} varying vec2 q; varying vec3 k, e; void main() { float a = atan( q.y, q.x ), r = length( q ), s = k.x * 40.0, edge = 0.78 + 0.09 * sin( a * 3.0 + s ) + 0.07 * sin( a * 5.0 + s * 1.7 ) + 0.05 * sin( a * 9.0 + s * 2.3 ) + 0.05 * k.y * sin( a * 13.0 + s ), d = edge - r, o = smoothstep( 0.0, 0.05, d );
      for ( int i = 0; i < 4; i ++ ) { float f = s + float( i ) * 1.9; vec2 c = vec2( cos( f ), sin( f ) ) * ( 0.95 + 0.12 * sin( f * 3.1 ) ); o = max( o, smoothstep( 0.0, 0.04, 0.05 + 0.04 * sin( f * 5.3 ) - length( q - c ) ) ); } if ( o < 0.02 ) discard;
      vec3 c = mix( vec3( 0.13, 0.004, 0.006 ), vec3( 0.05, 0.001, 0.003 ), smoothstep( 0.0, 0.35, d ) ); vec3 E = normalize( e ), N = normalize( vec3( 0.12 * sin( q.x * 7.0 + s ) + ( 1.0 - smoothstep( 0.0, 0.16, d ) ) * cos( a ) * 0.8, 1.0, 0.12 * sin( q.y * 8.0 + s ) + ( 1.0 - smoothstep( 0.0, 0.16, d ) ) * sin( a ) * 0.8 ) ); float w = max( 0.0, dot( normalize( E + normalize( vec3( 0.4, 0.8, 0.3 ) ) ), N ) );
      c += vec3( 0.5, 0.3, 0.3 ) * pow( w, 60.0 ) * 0.5 + vec3( 0.1, 0.05, 0.06 ) * pow( 1.0 - max( 0.0, E.y ), 4.0 ); gl_FragColor = vec4( c * lum, 0.94 * o ); ${DONE} }` });
  return field(g, m, L, n, 2);
}
// Splinters of tile, iron, shell or wax: they fly, turn, hop once and stay. a: where, when · v: speed, when it lands · s: size, seed, turns, y of the ground · c: colour
function shardsOf(n) {
  const g = new T.InstancedBufferGeometry(), p = [[-.5, -.12, -.3], [.55, -.1, -.22], [.12, -.12, .5], [-.4, .13, -.16], [.42, .1, -.12], [.05, .14, .32]], F = [[0, 1, 2], [3, 5, 4], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [2, 3, 0]]; g.setAttribute('position', new T.Float32BufferAttribute(F.flatMap(f => f.flatMap(i => p[i])), 3)); g.computeVertexNormals();
  const L = ['a', 'v', 's', 'c'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }); for (let i = 0; i < n; i++) L[0].array[i * 4 + 3] = 1e6;
  const m = new T.ShaderMaterial({ toneMapped: false, side: T.DoubleSide, uniforms: { now: { value: 0 }, lum: { value: 1 } }, vertexShader: `${WET} attribute vec4 a, v, s, c; varying vec3 col, w; varying float y; vec3 turn( vec3 p, vec3 x, float r ) { return p * cos( r ) + cross( x, p ) * sin( r ) + x * dot( x, p ) * ( 1.0 - cos( r ) ); }
    void main() { float t = now - a.w, g = ${FALL.toFixed(1)}; col = c.rgb; if ( t < 0.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; } float d = min( t, v.w ), h = max( 0.0, t - v.w ), up = min( 3.0, max( 0.0, g * v.w - v.y ) * 0.28 ), hop = 2.0 * up / g, b = min( h, hop );
      vec3 p = a.xyz + v.xyz * d - vec3( 0.0, 0.5 * g * d * d, 0.0 ); p.xz += v.xz * 0.35 * b; p.y += up * b - 0.5 * g * b * b; vec3 x = normalize( vec3( sin( s.y * 40.0 ), 0.35, cos( s.y * 57.0 ) ) ); float r = s.y * 20.0 + s.z * ( d + b * 0.7 ), rest = smoothstep( 0.0, 1.0, h / max( hop, 0.01 ) );
      vec3 q = turn( position, x, r ), l = turn( position, vec3( 0.0, 1.0, 0.0 ), s.y * 9.0 ); q = mix( q, l, rest ); w = normalize( mix( turn( normal, x, r ), turn( normal, vec3( 0.0, 1.0, 0.0 ), s.y * 9.0 ), rest ) ); p += q * s.x + vec3( 0.0, 0.1 * s.x, 0.0 ); y = s.y; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
  fragmentShader: `${WET} varying vec3 col, w; varying float y; void main() { vec3 n = normalize( w ); if ( ! gl_FrontFacing ) n = - n; float l = 0.45 + 0.6 * smoothstep( -0.2, 0.6, dot( n, normalize( vec3( 0.4, 0.8, 0.3 ) ) ) ); vec3 c = mix( col, vec3( 0.16, 0.005, 0.008 ), step( 0.72, fract( y * 7.7 ) ) * 0.8 ); gl_FragColor = vec4( c * l * lum, 1.0 ); ${DONE} }` });
  return field(g, m, L, n, 0);
}
function field(g, m, L, n, order) { // a fixed number of places, filled round and round; only what was written goes to the card
  g.instanceCount = 1; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.name = 'combat-pieces'; o.userData.always = true; let at = 0, low = 1e9, high = -1, top = 0;
  return { o, m, n, put(rows, from = 0, to = n) { if (at < from || at >= to) at = from; const i = at; at = at + 1 >= to ? from : at + 1; rows.forEach((r, k) => { const a = L[k].array; for (let q = 0; q < 4; q++) a[i * 4 + q] = r[q] || 0; }); low = min(low, i); high = max(high, i); top = max(top, i + 1); return i; },
    set(i, rows) { rows.forEach((r, k) => { const a = L[k].array; for (let q = 0; q < 4; q++) a[i * 4 + q] = r[q] || 0; }); low = min(low, i); high = max(high, i); top = max(top, i + 1); },
    send(t) { m.uniforms.now.value = t; if (high < 0) return; for (const b of L) { if (b.updateRanges.length > 6) { b.clearUpdateRanges(); b.addUpdateRange(0, n * 4); } else b.addUpdateRange(low * 4, (high - low + 1) * 4); b.needsUpdate = true; } /* three empties the list itself once it has been sent: a picture that was not drawn loses nothing */ g.instanceCount = top; low = 1e9; high = -1; }, dispose() { g.dispose(); m.dispose(); o.removeFromParent(); } };
}

// ------------------------------------------------------------------ what a film uses
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), STEP = 1 / 120, WAYS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) WAYS.push(V(x, y, z).normalize());
const RED = [0x5a0508, 0x3c0204, 0x780a0c].map(c => new T.Color(c)), MIST = new T.Color(0x4a0508), DUST = new T.Color(0x9a8d78);
// The same paint before the film, for its stand-ins (finale_spare.js). Only the names of what a corner carries count: the cut itself takes 3 MB and steps of many milliseconds, so that waits for the film
export function piecePaints(B) {
  const l = [poolsOf, dropsOf, shardsOf].map(f => f(1).o); if (!B?.body?.mat || !B.body.form) return l; const g = new T.BufferGeometry(), F = { position: 3, normal: 3, uv: 2, skinWeight: 4, mat: 4, skinIndex: 4, cut: 4 }; for (const k in F) g.setAttribute(k, new T.BufferAttribute(new Float32Array(F[k] * 3), F[k]));
  const m = new T.SkinnedMesh(g, skinOf(B.body, { value: new Float32Array(8) }, 1)); m.receiveShadow = true; return [m, ...l];
}
export function createPieces(S, { seed = 7, light = 1 } = {}) {
  const e = S.foe.e, B = S.pieceBody?.() || S.kit.beast?.(e), scene = S.w.scene, low = S.w.tier === 'low' || S.low, R = dice(seed), u = max(.6, S.foe.tall / 6), form = B?.body?.form, def = form && SPLIT[form.id], hard = def?.hard?.map(c => new T.Color(c));
  const on = {}, none = { list: [], on, whole: true }; const drops = dropsOf(low ? 420 : 760), pools = poolsOf(low ? 150 : 260), shards = shardsOf(low ? 44 : 90), all = [pools, drops, shards], BIG = low ? 22 : 34; for (const f of all) { f.m.uniforms.lum.value = light; scene.add(f.o); }
  const X = form ? shapeOfPieces(form) : null, G = X ? X.pieces.length : 0, torn = { value: new Float32Array(8) }, frame = X && new Frame(X.bones * G), mat = X && skinOf(B.body, torn, 60 / X.tall), mesh = X && new T.SkinnedMesh(X.G, mat);
  if (X) { mesh.bindMode = T.DetachedBindMode; mesh.bind(frame, new T.Matrix4()); mesh.frustumCulled = false; mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1e3); mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.castShadow = B.body.mesh.castShadow; mesh.name = 'combat-pieces'; mesh.userData.always = true; frame.boneMatrices.fill(0); scene.add(mesh); } // drawn from the first picture on, as nothing: so its program is ready before the first bite
  const list = X ? X.pieces.map(p => ({ id: p.id, kind: p.kind, at: V(), size: 1, held: false, loose: false, down: false, gone: !p.tris /* a stand-in body may have no tail */, p, seam: V(), out: V(), far: V(), hull: [], c: V(), body: null, k: 1, eat: V(), mass: 1 })) : [];
  let cutAt = null, bodies = [], tick = null, now = S.t || 0, extra = []; const wounds = [], a = V(), b = V(), c = V(), d = V(), n = V(), q = new T.Quaternion(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), M0 = new T.Matrix4(), I0 = new T.Matrix4(), hidden = [], under = V(), way = V();
  const ground = (x, z) => { const y = S.ground(x, z); return Number.isFinite(y) ? y : S.foe.p.y; }, rnd = (lo, hi) => lo + (hi - lo) * R();
  const slope = (x, z, out) => { const h = ground(x, z), w = .4 * u; out.set(clamp((h - ground(x + w, z)) / w, -1, 1), 1, clamp((h - ground(x, z + w)) / w, -1, 1)).normalize(); return h; };

  // ---------------------------------------------------------------- blood
  // how long until something thrown from p with v is on the ground, and where
  function lands(p, v, out) { let t = 1, y = ground(p.x, p.z); for (let i = 0; i < 3; i++) { const h = max(0, p.y - y); t = (v.y + sqrt(max(0, v.y * v.y + 2 * FALL * h))) / FALL; out.set(p.x + v.x * t, 0, p.z + v.z * t); y = ground(out.x, out.z); } out.y = y; return max(.02, t); }
  function pool(x, z, size, when, grow, long = 0, turn = 0, big = false) { const h = slope(x, z, n); const r = [[x, h, z, when], [n.x, n.y, n.z, grow], [size, R(), long, turn]]; big ? pools.put(r, 0, BIG) : pools.put(r, BIG); }
  function drop(p, v, size, stretch, mark, when) { const t = lands(p, v, under), col = RED[floor(R() * 3) % 3]; drops.put([[p.x, p.y, p.z, when], [v.x, v.y, v.z, t], [size, 0, stretch, R()], [col.r, col.g, col.b, 1]]); if (mark) { const l = hypot(v.x, v.z); pool(under.x, under.z, size * rnd(1.8, 4.6), when + t, .12, clamp(l * .09, 0, .9), Math.atan2(-v.x, v.z)); } }
  function puff(p, v, size, col, k, life, kind, when) { drops.put([[p.x, p.y, p.z, when], [v.x, v.y, v.z, life], [size, kind, 0, R()], [col.r, col.g, col.b, k]]); }
  const cone = (dir, wide, out) => out.set(R() - .5, R() - .5, R() - .5).multiplyScalar(2 * wide).add(dir).normalize();
  function splinters(p, dir, k, when) { if (!hard) return; const m = Math.round((low ? 9 : 16) * k); for (let i = 0; i < m; i++) { cone(dir, .9, d).multiplyScalar(rnd(3, 9) * sqrt(u)); d.y += rnd(1, 4); a.copy(p).add(b.set(R() - .5, R() - .5, R() - .5).multiplyScalar(.7 * u)); const t = lands(a, d, under), l = hard[floor(R() * hard.length) % hard.length]; shards.put([[a.x, a.y, a.z, when], [d.x, d.y, d.z, t], [rnd(.12, .42) * u, R(), rnd(5, 14), under.y], [l.r, l.g, l.b, 1]]); } dust(p, k * .8, when); }
  function dust(p, k, when) { for (let i = 0; i < (low ? 4 : 8); i++) { const w = i * 2.4 + R(), v = rnd(1.4, 3) * u * k; puff(a.copy(p).add(b.set(sin(w) * .3 * u, .1, cos(w) * .3 * u)), d.set(sin(w) * v, rnd(.4, 1.2), cos(w) * v), rnd(.6, 1.3) * u * sqrt(k), DUST, .42, rnd(.9, 1.7), 2, when); } }
  function spray(p, dir, k, when) { // the burst of one bite: a fan of drops, strings of them in arcs, and the thin mist behind it
    const m = Math.round((low ? 34 : 60) * min(1.6, k)), s = sqrt(u) * (.7 + .3 * k); for (let i = 0; i < m; i++) { const v = rnd(2.5, 9.5) * s; cone(dir, .75, d).multiplyScalar(v); d.y += rnd(.5, 3.4) * s; drop(p, d.clone(), rnd(.05, .17) * u * (i % 7 ? 1 : 1.6), .16, i % 2 === 0, when + R() * .05); }
    for (let j = 0; j < (low ? 3 : 5); j++) { cone(dir, .55, c); const v = rnd(5, 10) * s, up = rnd(2, 4.5) * s; for (let i = 0; i < (low ? 7 : 11); i++) { d.copy(c).multiplyScalar(v * (1 - i * .035)); d.y += up * (1 - i * .03); drop(p, d.clone(), rnd(.07, .15) * u, .24, i % 3 === 0, when + i * .014); } }
    for (let i = 0; i < (low ? 7 : 12); i++) puff(a.copy(p), cone(dir, .8, d).multiplyScalar(rnd(1, 5) * s), rnd(.7, 1.6) * u * min(1.4, k), MIST, .85, rnd(.7, 1.5), 1, when);
  }
  function bleed(w, t) { // a wound that is open: it spurts with a heartbeat, less and less, and what drips makes a pool
    const age = t - w.t0, L = list[w.i], O = L.body; if (!O || L.gone || L.k < .5) return; seamNow(L, w, a, way); const k = w.k * exp(-age * .9), beat = max(0, sin(age * 9)) ** 2; if (k < .05) return;
    if (R() < .85 * beat * k + .06) for (let i = 0; i < (low ? 1 : 2); i++) { d.copy(way).multiplyScalar((2 + 5.5 * beat) * sqrt(u) * (.5 + .5 * k)); d.x += rnd(-.5, .5); d.z += rnd(-.5, .5); d.y += 1.6 * beat * sqrt(u); drop(c.copy(a).add(b.set(R() - .5, R() - .5, R() - .5).multiplyScalar(w.r * .7)), d.clone(), rnd(.04, .1) * u, .26, R() < .4, t); }
    if (t > w.next && O.still) { w.next = 1e9; pool(a.x, a.z, max(.75 * u, w.r * rnd(1.9, 2.7)), t, 2.2, .1, R() * 6, true); }
  }

  // ---------------------------------------------------------------- the pieces, as heavy things
  const skinned = (i, out, rest, dir) => { let x = 0, y = 0, z = 0; const P = cutAt, p = rest || X.P, o = rest ? 0 : i * 3, px = p[o], py = p[o + 1], pz = p[o + 2]; for (let k = 0; k < 4; k++) { const w = X.W[i * 4 + k]; if (!w) continue; const m = X.J[i * 4 + k] * 16, one = dir ? 0 : 1; x += w * (P[m] * px + P[m + 4] * py + P[m + 8] * pz + P[m + 12] * one); y += w * (P[m + 1] * px + P[m + 5] * py + P[m + 9] * pz + P[m + 13] * one); z += w * (P[m + 2] * px + P[m + 6] * py + P[m + 10] * pz + P[m + 14] * one); } return dir ? out.set(x, y, z).transformDirection(M0) : out.set(x, y, z).applyMatrix4(M0); };
  function cut() {
    if (cutAt || !X) return P; B.root.updateMatrixWorld(true); M0.copy(B.body.mesh.matrixWorld); I0.copy(M0).invert(); cutAt = Float32Array.from(B.body.frame.boneMatrices.subarray(0, X.bones * 16)); mesh.matrix.copy(M0); mesh.matrixWorldNeedsUpdate = true;
    const best = list.map(() => WAYS.map(() => [-1e9, V()])), sum = list.map(() => [V(), 0, V(1e9, 1e9, 1e9), V(-1e9, -1e9, -1e9)]), near = list.map(() => [1e9, 0]);
    for (let i = 0; i < X.piece.length; i++) { const g = X.piece[i], L = list[g], s = sum[g]; skinned(i, a); s[0].add(a); s[1]++; s[2].min(a); s[3].max(a); const t = best[g]; for (let k = 0; k < 26; k++) { const h = WAYS[k].dot(a); if (h > t[k][0]) { t[k][0] = h; t[k][1].copy(a); } } const r = L.p.seam, l = hypot(X.P[i * 3] - r[0], X.P[i * 3 + 1] - r[1], X.P[i * 3 + 2] - r[2]); if (l < near[g][0]) near[g] = [l, i]; }
    list.forEach((L, g) => { const s = sum[g]; L.c.copy(s[0]).divideScalar(s[1] || 1).lerp(a.copy(s[2]).add(s[3]).multiplyScalar(.5), .5); L.at.copy(L.c); L.size = max(.2, s[3].distanceTo(s[2])); b.copy(s[3]).sub(s[2]); L.mass = max(.02, b.x * b.y * b.z / u ** 3); L.hull = [...new Set(best[g].map(t => t[1]))]; skinned(near[g][1], L.seam, L.p.seam); skinned(near[g][1], L.out, L.p.out, true); if (!L.p.wound) L.seam.lerp(L.c, .1); L.far.copy(L.hull.reduce((p, x) => x.distanceTo(L.seam) > p.distanceTo(L.seam) ? x : p, L.c)); L.r = L.p.r * M0.getMaxScaleOnAxis(); });
    for (const o of [B.body.mesh]) { hidden.push([o, o.layers.mask]); o.layers.mask = 0; }
    B.root.traverse(o => { if (o.isMesh && o !== B.body.mesh && o.visible) { let at = list[0], far = 1e9; o.getWorldPosition(a); for (const L of list) for (const h of L.hull) { const l = h.distanceTo(a); if (l < far) { far = l; at = L; } } const w = new T.Mesh(o.geometry, o.material); w.matrixAutoUpdate = false; w.castShadow = o.castShadow; w.name = 'combat-pieces'; w.userData.always = true; scene.add(w); extra.push({ w, m: o.matrixWorld.clone(), L: at }); hidden.push([o, o.layers.mask]); o.layers.mask = 0; } }); // a bell that hangs on it goes along with the piece it hangs on
    bodies = [bodyOf(list.filter(L => !L.gone), null)]; pose(); return P;
  }
  // Some pieces that are together. was: the body they were in until now (its place, turn and speed go along)
  function bodyOf(l, was) {
    const O = { l, c: V(), x: V(), q: new T.Quaternion(), v: V(), w: V(), m: 0, i: 1, pts: [], live: !!was?.live, still: 0, hit: false, hold: null, far: 0, plane: [0, V(0, 1, 0), -9] }; for (const L of l) { O.c.addScaledVector(L.c, L.mass); O.m += L.mass; L.body = O; } O.c.divideScalar(O.m); O.x.copy(O.c); let r = 0; for (const L of l) for (const h of L.hull) { const p = h.clone().sub(O.c); O.pts.push(p); r += p.lengthSq(); O.far = max(O.far, p.length()); } O.i = max(.02, r / O.pts.length * .55);
    if (was) { O.q.copy(was.q); O.x.copy(O.c).sub(was.c).applyQuaternion(was.q).add(was.x); O.w.copy(was.w); O.v.copy(was.w).cross(a.copy(O.x).sub(was.x)).add(was.v); } return O;
  }
  const place = (O, p, out) => out.copy(p).sub(O.c).applyQuaternion(O.q).add(O.x); // a point of the frozen giant, where it is now
  function seamNow(L, w, p, dir) { if (!L.body) { if (p) p.copy(L.seam); return; } if (w?.of) { place(L.body, w.of.seam, p); dir?.copy(w.of.out).multiplyScalar(w.of === L ? 1 : -1).applyQuaternion(L.body.q); } else { place(L.body, L.seam, p); dir?.copy(L.out).applyQuaternion(L.body.q); } if (L.k < 1) p.lerp(L.eat, 1 - L.k); return p; }
  function tear(L, o = {}) {
    L = get(L); if (!L || L.gone) return L; cut();  const O = L.body, g = L.p.cut, half = L.p.kind === 'front' || L.p.kind === 'back'; if (torn.value[g] && O.l.length === 1 || half && torn.value[g]) { if (o.v) { O.v.copy(o.v); O.live = true; O.still = 0; O.stuck = false; } return L; }
    torn.value[g] = 1; const kin = new Set([L]), other = half ? list.find(q => q !== L && q.p.cut === g && q.p.kind !== L.p.kind) : list[L.p.on]; let more = true; while (more) { more = false; for (const q of O.l) if (!kin.has(q) && q !== other && q.id < list.length - 2 && !torn.value[q.p.cut] && kin.has(list[q.p.on])) { kin.add(q); more = true; } }
    const mine = O.l.filter(q => kin.has(q)), rest = O.l.filter(q => !kin.has(q)), t = o.at ?? now; if (!rest.length) return L; const N = bodyOf(mine, O), Z = bodyOf(rest, O); bodies.splice(bodies.indexOf(O), 1, N, Z); N.live = Z.live = true; if (O.hold) { (O.hold.L && kin.has(O.hold.L) ? N : Z).hold = O.hold; }
    seamNow(L, null, a, n); const p = a.clone(), dir = n.clone(), share = N.m / (N.m + Z.m); // it is torn off with a jerk: the rest feels it
    if (o.v) { N.v.add(o.v); Z.v.addScaledVector(o.v, -min(.35, share * .5)); } else if (!o.stay && !N.hold) { N.v.addScaledVector(dir, -2.4 * sqrt(u)); N.v.y += 2.2 * sqrt(u); } if (o.spin?.isVector3) N.w.add(o.spin); else N.w.add(b.set(R() - .5, (R() - .5) * .6, R() - .5).normalize().multiplyScalar(o.spin ?? 2.2)); Z.w.add(b.set(R() - .5, 0, R() - .5).multiplyScalar(.6));
    L.loose = true; const r = max(.12 * u, L.r); wounds.push({ i: L.id, of: L, t0: t, k: 1, r, next: t + .3 }, { i: other && Z.l.includes(other) ? other.id : Z.l[0].id, of: L, t0: t, k: .9, r, next: t + .3 }); const k = (o.burst ?? 1) * clamp(.6 + r / u * .7, .6, 1.5); if (k > 0) { spray(p, dir, k, t); spray(p, dir.negate(), k * .7, t); splinters(p, dir, k, t); } on.tear?.(L); return L;
  }
  const get = L => typeof L === 'string' ? find(L) : typeof L === 'number' ? list[L] : L;
  const find = kind => list.find(L => L.kind === kind && !L.loose && !L.gone) || list.find(L => ({ arm: 'leg', leg: 'arm', wing: 'arm', tail: 'leg' })[kind] === L.kind && !L.loose && !L.gone) || list.find(L => ({ arm: 'wing', leg: 'wing', tail: 'back', wing: 'leg' })[kind] === L.kind && !L.loose && !L.gone) || list.find(L => !L.gone && !L.loose) || list.find(L => !L.gone) || null;

  // one push at a point of a body: it changes its speed and its turning
  const poke = (O, r, j) => { O.v.addScaledVector(j, 1 / O.m); O.w.addScaledVector(d.copy(r).cross(j), 1 / (O.m * O.i)); }, speedAt = (O, r, out) => out.copy(O.w).cross(r).add(O.v), arm = V(), sp = V(), J = V();
  function move(O, t) {
    if (!O.live && !O.hold) return; if (O.stuck && !O.hold) return; O.stuck = false; const h = STEP; O.v.y -= FALL * h; O.w.multiplyScalar(1 - .25 * h); if (t - O.plane[2] > .12) { O.plane[0] = slope(O.x.x, O.x.z, O.plane[1]); O.plane[2] = t; O.px = O.x.x; O.pz = O.x.z; }
    if (O.hold) { const H = O.hold; O.live = true; if (H.q) { q.copy(H.q).multiply(b4.copy(O.q).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const l = hypot(q.x, q.y, q.z), an = 2 * Math.atan2(l, q.w); if (l > 1e-5) O.w.lerp(J.set(q.x, q.y, q.z).multiplyScalar(an / l * 9), .25); } else O.w.multiplyScalar(1 - 1.4 * h);
      for (let i = 0; i < 2; i++) { place(O, H.L.seam, a); arm.copy(a).sub(O.x); speedAt(O, arm, sp); J.copy(H.p).sub(a).multiplyScalar(22).clampLength(0, 26 * sqrt(u)).sub(sp); const l = arm.lengthSq(); J.multiplyScalar(O.m * .9 / (1 + l / O.i * .67)); poke(O, arm, J); } }
    // the ground: every corner that is in it is pushed out, slides with much friction and hardly bounces
    const [y0, N] = O.plane; let deep = 0, touch = 0, hard_ = 0; const px = O.px, pz = O.pz; if (O.x.y - y0 < O.far + 1.5) for (let round = 0; round < 3; round++) for (const p of O.pts) { arm.copy(p).applyQuaternion(O.q); const y = O.x.y + arm.y - (y0 - (N.x * (O.x.x + arm.x - px) + N.z * (O.x.z + arm.z - pz)) / N.y); if (y > 0) continue; if (!round) { deep = max(deep, -y); touch++; } speedAt(O, arm, sp); const vn = sp.dot(N); if (vn > 0) continue; hard_ = max(hard_, -vn);
      const side = (x) => 1 / (1 / O.m + d.copy(arm).cross(x).lengthSq() / (O.m * O.i)), jn = -vn * (vn < -2.5 ? 1.16 : 1) * side(N); poke(O, arm, J.copy(N).multiplyScalar(jn)); speedAt(O, arm, sp); sp.addScaledVector(N, -sp.dot(N)); const s = sp.length(); if (s > 1e-4) { sp.divideScalar(s); poke(O, arm, J.copy(sp).multiplyScalar(-min(.75 * jn, s * side(sp)))); } }
    if (touch) { O.w.multiplyScalar(1 - 2.6 * h); O.v.multiplyScalar(1 - .8 * h); O.x.y += min(deep * .25, .05 * u); }
    if (touch && hard_ > 2.2 * sqrt(u) && t - (O.hit || -9) > .35) { O.hit = t; const L = O.l.reduce((x, y) => x.mass > y.mass ? x : y), k = clamp(hard_ / 9, .3, 1.2); b.set(O.x.x, y0 + .1, O.x.z); const at = b.clone(); dust(at, k * .9 * clamp(O.far / u, .4, 1.4), t); if (hard) splinters(at, V(0, 1, 0), k * .5, t); if (O.l.some(l => l.loose)) for (let i = 0; i < (low ? 6 : 12); i++) { const w = R() * 6.28, v = rnd(1.5, 5) * k; drop(at, V(sin(w) * v, rnd(1, 3.5) * k, cos(w) * v), rnd(.04, .1) * u, .2, i % 2 === 0, t); } on.land?.(L, hard_); }
    const w2 = O.w.length(), top = 9; if (w2 > top) O.w.multiplyScalar(top / w2); O.x.addScaledVector(O.v, h); q.set(O.w.x * h / 2, O.w.y * h / 2, O.w.z * h / 2, 0).multiply(O.q); O.q.set(O.q.x + q.x, O.q.y + q.y, O.q.z + q.z, O.q.w + q.w).normalize();
    O.still = touch && !O.hold && O.v.lengthSq() < .12 * u && w2 < .45 ? O.still + h : max(0, O.still - h * 2); if (O.still > .35) { O.stuck = true; O.v.set(0, 0, 0); O.w.set(0, 0, 0); }
  } const b4 = new T.Quaternion();
  function pose() { // every piece where its body is: the frozen bones, moved
    const F = frame.boneMatrices, n = X.bones; for (const L of list) { const O = L.body; L.down = !!O?.stuck; L.held = !!O?.hold; if (L.gone) { F.fill(0, L.id * n * 16, (L.id + 1) * n * 16); L.at.copy(L.eat); continue; } place(O, L.c, L.at); m1.makeRotationFromQuaternion(O.q); a.copy(O.c).applyQuaternion(O.q); m1.setPosition(O.x.x - a.x, O.x.y - a.y, O.x.z - a.z);
      if (L.k < 1) { m2.makeScale(L.k, L.k, L.k); m2.setPosition(L.eat.x * (1 - L.k), L.eat.y * (1 - L.k), L.eat.z * (1 - L.k)); m1.premultiply(m2); L.at.lerp(L.eat, 1 - L.k); } L.m = (L.m || new T.Matrix4()).copy(m1); m1.premultiply(I0).multiply(M0); for (let j = 0; j < n; j++) { m2.fromArray(cutAt, j * 16).premultiply(m1); m2.toArray(F, (L.id * n + j) * 16); } }
    for (const x of extra) { x.w.visible = !x.L.gone; if (x.L.m) { x.w.matrix.copy(x.L.m).multiply(x.m); x.w.matrixWorldNeedsUpdate = true; } } frame.fresh = true;
  }

  const P = { list, on, cut, find, tear, get whole() { return !cutAt; }, get mesh() { return mesh; }, seed,
    where(L, out = V()) { L = get(L); cut(); return seamNow(L, null, out); }, end(L, out = V()) { L = get(L); cut(); return L.body ? place(L.body, L.far, out) : out.copy(L.far); },
    // which way it is torn off: out of the piece, towards the body it hung on
    way(L, out = V()) { L = get(L); cut(); return L.body ? out.copy(L.out).applyQuaternion(L.body.q) : out.copy(L.out); },
    hold(L, point, quat = null) { L = get(L); if (!L || L.gone) return; cut(); const O = L.body, H = O.hold ||= { p: V() }; H.L = L; H.p.copy(point); H.q = quat ? (H.q || new T.Quaternion()).copy(quat) : null; H.fresh = true; }, // quat: how it is turned since the giant was whole
    slump(v) { cut(); for (const O of bodies) if (!O.live) { O.live = true; if (v) O.v.add(v); } },
    swallow(L, point, k) { L = get(L); if (!L?.p.tris) return; cut(); L.k = clamp(1 - k, .001, 1); L.eat.copy(point); L.gone = k >= 1; },
    burst(p, dir, k = 1) { const w = c.copy(dir || V(0, 1, 0)).normalize().clone(), at = p.clone(); spray(at, w, k, now); splinters(at, w, k * .8, now); },
    drip(p, k = 1) { P.wet = P.wet || []; P.wet.push(p.x, p.y, p.z, k); },
    show(yes = true) { mesh && (mesh.visible = yes); for (const x of extra) x.w.visible = yes; for (const f of all) f.o.visible = yes; },
    step(t, dt) {
      now = t; const to = floor(t / STEP + 1e-6); if (tick === null) tick = to; let work = 0;
      while (tick < to && work++ < 240) { tick++; const at = tick * STEP; for (const O of bodies) if (!O.l.every(L => L.gone)) move(O, at); if (tick % 2 === 0) { for (const w of wounds) if (at - w.t0 < 5) bleed(w, at); if (P.wet) for (let i = 0; i < P.wet.length; i += 4) if (R() < P.wet[i + 3] * .3) drop(a.set(P.wet[i] + rnd(-.1, .1) * u, P.wet[i + 1], P.wet[i + 2] + rnd(-.1, .1) * u).clone(), V(rnd(-.2, .2), rnd(-.6, 0), rnd(-.2, .2)), rnd(.03, .07) * u, .24, R() < .6, at); } }
      tick = to; if (dt > 0) { if (P.wet) P.wet.length = 0; for (const O of bodies) if (O.hold) { if (O.hold.fresh) O.hold.fresh = false; else { O.hold = null; O.still = 0; } } } if (cutAt) pose(); for (const f of all) f.send(t);
    },
    count: () => ({ draws: all.length + (X ? 1 : 0) + extra.length, triangles: (X ? X.G.index.count / 3 : 0) + drops.o.geometry.instanceCount * 2 + pools.o.geometry.instanceCount * 2 + shards.o.geometry.instanceCount * 8 }),
    dispose() { for (const [o, m] of hidden) o.layers.mask = m; hidden.length = 0; for (const f of all) f.dispose(); for (const x of extra) x.w.removeFromParent(); mesh?.removeFromParent(); mat?.dispose(); frame?.dispose(); },
  };
  return P;
}

// ------------------------------------------------------------------ only the cut, for a film that moves the pieces itself (finale_57.js, in the shape of its own cut())
//   const G = cutLord(body, k)   body: of beasts.js, as it stands now · G.mesh to the scene, hide the giant yourself · G.parts[name] = { o, at, joint, out, r }, in the world: front back head tail armL armR legL legR (a wing is an arm; no hands and feet apart)
//   G.put(name, matrix)          where it goes from where it stood, in the world; null: gone. A seam shows its flesh as soon as its two sides are not in one place · G.U: wet and glow are there, but do nothing here
export function cutLord(body, k = 1) {
  const X = shapeOfPieces(body.form), n = X.bones, M0 = body.mesh.matrixWorld.clone(), I0 = M0.clone().invert(), was = Float32Array.from(body.frame.boneMatrices.subarray(0, n * 16)), torn = { value: new Float32Array(8) }, frame = new Frame(n * X.pieces.length), mat = skinOf(body, torn, 60 / X.tall), mesh = new T.SkinnedMesh(X.G, mat);
  mesh.bindMode = T.DetachedBindMode; mesh.bind(frame, new T.Matrix4()); mesh.frustumCulled = false; mesh.boundingSphere = new T.Sphere(new T.Vector3(), 1e3); mesh.matrixAutoUpdate = false; mesh.matrix.copy(M0); mesh.receiveShadow = true; mesh.castShadow = body.mesh.castShadow; mesh.name = 'spell-pieces'; mesh.userData.first = mesh.userData.always = true;
  const skin = (i, p, one, out) => { let x = 0, y = 0, z = 0; for (let q = 0; q < 4; q++) { const w = X.W[i * 4 + q], m = X.J[i * 4 + q] * 16; if (w) { x += w * (was[m] * p[0] + was[m + 4] * p[1] + was[m + 8] * p[2] + was[m + 12] * one); y += w * (was[m + 1] * p[0] + was[m + 5] * p[1] + was[m + 9] * p[2] + was[m + 13] * one); z += w * (was[m + 2] * p[0] + was[m + 6] * p[1] + was[m + 10] * p[2] + was[m + 14] * one); } } out.set(x, y, z); return one ? out.applyMatrix4(M0) : out.transformDirection(M0); };
  const def = splitOf(body.form.id, body.form.bones), side = b => /^[a-z]r\d/.test(b) ? 'R' : 'L', name = X.pieces.map((p, i) => p.kind === 'wing' || p.kind === 'arm' || p.kind === 'leg' ? (p.kind === 'leg' ? 'leg' : 'arm') + side(def.cut[i][1]) : p.kind), parts = {}, a = V(), far = X.pieces.map(() => [1e9, 0]), mid = X.pieces.map(() => [V(), 0]), wide = X.pieces.map(() => 0);
  for (let i = 0; i < X.piece.length; i++) { const g = X.piece[i], r = X.pieces[g].seam, l = hypot(X.P[i * 3] - r[0], X.P[i * 3 + 1] - r[1], X.P[i * 3 + 2] - r[2]); if (l < far[g][0]) far[g] = [l, i]; mid[g][0].add(skin(i, X.P.slice(i * 3, i * 3 + 3), 1, a)); mid[g][1]++; } mid.forEach(q => q[0].divideScalar(q[1] || 1)); for (let i = 0; i < X.piece.length; i++) wide[X.piece[i]] += skin(i, X.P.slice(i * 3, i * 3 + 3), 1, a).distanceTo(mid[X.piece[i]][0]);
  X.pieces.forEach((p, g) => { if (!p.tris) return; const old = parts[name[g]]; if (old) { old.all.push(g); return; } parts[name[g]] = { o: g, all: [g], at: mid[g][0], joint: skin(far[g][1], p.seam, 1, V()), out: skin(far[g][1], p.out, 0, V()), r: wide[g] / (mid[g][1] || 1) }; }); // two legs or tails on one side go together
  const now = X.pieces.map(() => new T.Matrix4()), none = new T.Matrix4().makeScale(0, 0, 0), m1 = new T.Matrix4(), m2 = new T.Matrix4(), F = frame.boneMatrices, same = (x, y) => { for (let i = 0; i < 16; i++) if (abs(x.elements[i] - y.elements[i]) > 1e-4) return false; return true; };
  const put = (id, M) => { const G = parts[id]; if (!G) return; for (const g of G.all) { now[g].copy(M || none); if (!M) F.fill(0, g * n * 16, (g + 1) * n * 16); else { m1.copy(I0).multiply(M).multiply(M0); for (let j = 0; j < n; j++) { m2.fromArray(was, j * 16).premultiply(m1); m2.toArray(F, (g * n + j) * 16); } } } X.pieces.forEach((p, g) => { if (p.cut === g) torn.value[g] = same(now[g], now[p.on]) ? 0 : 1; }); frame.fresh = true; };
  for (const id in parts) put(id, new T.Matrix4()); return { mesh, parts, U: { wet: { value: 0 }, glow: { value: .5 }, k: { value: k } }, triangles: X.G.index.count / 3, put, dispose() { mesh.removeFromParent(); mat.dispose(); frame.dispose(); } };
}
