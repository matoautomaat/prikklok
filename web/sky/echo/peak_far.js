// WOLKENTUIN, the mountain of the giants: its rock seen from far away. All points stay the same (so light and colour do too); far away fewer of them are used.
// The rock is cut in blocks of 18 m; each block has three nets: as it is, one of about 2 m and one of 4.5 m. What lies on the border of a block, or on the open edge of a piece (where the next storey stands on it), never moves, so there is no gap.
//   const job = farForms(field, list, low)     a generator, small pieces: made while you play (it cost 0.4 s of the waiting on a slow phone). Until then the rock is drawn as it is. -> blocks
//     list: [{ q: a piece of the field, pos, idx: its own points and triangles }]; the field was made with room behind its list (herd.js: raw)
//   settle(blocks, eye)                        once a picture: which net each block shows now
import { boxOf } from '../herd.js';
import { coarse } from './cells.js';
const NETS = [2.1, 4.5], { max, hypot } = Math;
export function* farForms(field, list, low, step = 900) {
  const blocks = [], more = []; let n = field.full;
  for (const { q, pos, idx } of list) {
    const by = new Map(); let c_ = 0; for (const c of q.cuts) { const k = (c.i >> 1) * 4096 + (c.j >> 1); let b = by.get(k); if (!b) by.set(k, b = { far: 0, cuts: [], l: [], from: low ? [56, 112] : [74, 145] }); b.cuts.push(c); for (let i = c.from; i < c.from + c.count; i++) b.l.push(idx[i]); if ((c_ += c.count) > step * 4) { c_ = 0; yield; } }
    const name = new Map(), id = new Int32Array(pos.length / 3); for (let v = 0; v < id.length; v++) { const q = pos[v * 3] + ',' + pos[v * 3 + 1] + ',' + pos[v * 3 + 2]; let n = name.get(q); if (n === undefined) name.set(q, n = name.size); id[v] = n; if (v % step === 0) yield; }
    const block = new Array(name.size), stay = new Uint8Array(name.size), edge = new Map(); for (const b of by.values()) { for (const v of b.l) { const n = id[v]; if (block[n] === undefined) block[n] = b; else if (block[n] !== b) stay[n] = 1; } yield; }
    for (let i = 0; i < idx.length; i += 3) { for (let e = 0; e < 3; e++) { const a = id[idx[i + e]], b = id[idx[i + (e + 1) % 3]], k = a < b ? a * name.size + b : b * name.size + a; edge.set(k, (edge.get(k) || 0) + 1); } if (i % (step * 3) === 0) yield; }
    let e_ = 0; for (const [k, n] of edge) { if (n === 1) { stay[Math.floor(k / name.size)] = 1; stay[k % name.size] = 1; } if (++e_ % (step * 4) === 0) yield; }
    for (const b of by.values()) { const box = b.box = boxOf(pos, b.l, 0, b.l.length, .1); let last = b.l;
      for (const [k, net] of NETS.entries()) { const l = coarse(pos, last, net, v => stay[id[v]] === 1); if (l.length < last.length) last = l; more.push({ q, b, l: last, cut: { from: n - q.at, count: last.length, box, i: b.cuts[0].i, j: b.cuts[0].j, tile: b, away: k + 1 } }); n += last.length; yield; } blocks.push(b); }
  }
  const all = field.held; if (field.gone || !all || n > all.length) return []; // no room: it stays as it is
  let o = field.full; for (const { q, l } of more) { for (let i = 0; i < l.length; i++) all[o + i] = l[i] + q.base; o += l.length; yield; }
  for (const b of blocks) { for (const c of b.cuts) { c.tile = b; c.away = 0; } delete b.cuts; delete b.l; } for (const { q, cut } of more) q.cuts.push(cut);
  const many = field.list.reduce((s, q) => s + q.cuts.length, 0); field._multiDrawStarts = new Int32Array(many); field._multiDrawCounts = new Int32Array(many); field.longer(o); return blocks;
}
export function settle(blocks, e) { for (const b of blocks) { const q = b.box, d = hypot(max(q[0] - e.x, 0, e.x - q[3]), max(q[1] - e.y, 0, e.y - q[4]), max(q[2] - e.z, 0, e.z - q[5])), [a, z] = b.from, was = b.far; b.far = d > z + (was < 2 ? 3 : 0) ? 2 : d > a + (was < 1 ? 3 : 0) ? 1 : 0; } } // three metres of patience, so nothing flickers on the border
