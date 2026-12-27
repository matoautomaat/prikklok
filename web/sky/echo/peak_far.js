// WOLKENTUIN, the mountain of the giants: its rock seen from far away. All points stay the same (so light and colour do too); far away fewer of them are used.
// The rock is cut in blocks of 18 m; each block has three nets: as it is, one of about 2 m and one of 4.5 m. What lies on the border of a block, or on the open edge of a piece (where the next storey stands on it), never moves, so there is no gap.
//   const F = farForms(pos, idx, cuts, low)   -> { idx, cuts, blocks }  the same list for herd.js Field, longer: every cut knows its block and for which distance it is
//   settle(blocks, eye)                        once a picture: which net each block shows now
import { boxOf } from '../herd.js';
import { coarse } from './cells.js';
const NETS = [2.1, 4.5], { max, hypot } = Math;
export function farForms(pos, idx, cuts, low) {
  const by = new Map(), at = v => pos[v * 3] + ',' + pos[v * 3 + 1] + ',' + pos[v * 3 + 2];
  for (const c of cuts) { const k = (c.i >> 1) * 4096 + (c.j >> 1); let b = by.get(k); if (!b) by.set(k, b = { far: 0, cuts: [], l: [], from: low ? [62, 125] : [100, 190] }); b.cuts.push(c); for (let i = c.from; i < c.from + c.count; i++) b.l.push(idx[i]); }
  const name = new Map(), id = new Int32Array(pos.length / 3); for (let v = 0; v < id.length; v++) { const q = at(v); let n = name.get(q); if (n === undefined) name.set(q, n = name.size); id[v] = n; }
  const block = new Array(name.size), stay = new Uint8Array(name.size), edge = new Map(); for (const b of by.values()) for (const v of b.l) { const n = id[v]; if (block[n] === undefined) block[n] = b; else if (block[n] !== b) stay[n] = 1; }
  for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = id[idx[i + e]], b = id[idx[i + (e + 1) % 3]], k = a < b ? a * name.size + b : b * name.size + a; edge.set(k, (edge.get(k) || 0) + 1); } for (const [k, n] of edge) if (n === 1) { stay[Math.floor(k / name.size)] = 1; stay[k % name.size] = 1; }
  const out = [...cuts], more = []; let n = idx.length;
  for (const b of by.values()) { const box = b.box = boxOf(pos, b.l, 0, b.l.length, .1); let last = b.l;
    for (const c of b.cuts) { c.tile = b; c.away = 0; }
    NETS.forEach((net, k) => { const l = coarse(pos, last, net, v => stay[id[v]] === 1); if (l.length < last.length) last = l; out.push({ from: n, count: last.length, box, i: b.cuts[0].i, j: b.cuts[0].j, tile: b, away: k + 1 }); more.push(last); n += last.length; }); delete b.cuts; delete b.l; }
  const all = new Uint32Array(n); all.set(idx); let o = idx.length; for (const l of more) { all.set(l, o); o += l.length; } return { idx: all, cuts: out, blocks: [...by.values()] };
}
export function settle(blocks, e) { for (const b of blocks) { const q = b.box, d = hypot(max(q[0] - e.x, 0, e.x - q[3]), max(q[1] - e.y, 0, e.y - q[4]), max(q[2] - e.z, 0, e.z - q[5])), [a, z] = b.from, was = b.far; b.far = d > z + (was < 2 ? 3 : 0) ? 2 : d > a + (was < 1 ? 3 : 0) ? 1 : 0; } } // three metres of patience, so nothing flickers on the border
