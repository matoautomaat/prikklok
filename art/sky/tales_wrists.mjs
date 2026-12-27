// Mends what is tied to the wrong bone in the packs of the tales, so that it is not pulled out of shape when an arm goes up:
// hands that were tied a little to a cape or skirt, and bags, ropes and pouches that were tied a little to an arm. Nothing else of the pack changes; run again it finds nothing.
//   node art/sky/tales_wrists.mjs [--dry]      then: node art/sky/files.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { read } from '../../web/sky/echo/folk_draw.js';
const DIR = new URL('../../web/sky/assets/', import.meta.url), ARM = /^(ua|fa|ha|fi)[lr]$/, LOW = /^(fa|ha|fi)[lr]$/, dry = process.argv.includes('--dry');
// what: 'hand' loose pieces that are an arm for at least this part; 'hang' loose pieces that belong to the body and may not hang on an arm: boxes [x0, y0, z0, x1, y1, z1] they lie in, whole
const WHO = {
  elowen: { hand: .93 },
  maud: { hang: [[.11, .74, -.07, .33, 1.06, .22]] },
  tove: { hand: .93, hang: [[0, .67, -.16, .28, 1.24, .19], [-.11, .90, .03, .20, 1.24, .18]], belt: [-.21, .88, -.05, -.12, 1.0, .12] },
  samira: { hang: [[-.25, .85, -.01, -.12, 1.03, .17]], cut: true },
};
function pieces(q) { const m = new Map(), up = [], id = []; for (let i = 0; i < q.v; i++) { const s = [0, 1, 2].map(c => Math.round(q.P[i * 3 + c] * 2000)).join(); if (!m.has(s)) { m.set(s, up.length); up.push(up.length); } id.push(m.get(s)); } const top = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }; for (let i = 0; i < q.I.length; i += 3) { up[top(id[q.I[i + 1]])] = top(id[q.I[i]]); up[top(id[q.I[i + 2]])] = top(id[q.I[i]]); } const L = new Map(); for (let i = 0; i < q.v; i++) { const t = top(id[i]); L.has(t) ? L.get(t).push(i) : L.set(t, [i]); } return [...L.values()]; }
for (const [who, rule] of Object.entries(WHO)) {
  const file = new URL(`tales_${who}.pack`, DIR), raw = zlib.gunzipSync(fs.readFileSync(file)), b = new Uint8Array(raw), { parts, extras } = read(b), names = extras.bones.human.map(x => x[0]), head = 8 + new DataView(b.buffer, b.byteOffset).getUint32(4, true), list = JSON.parse(new TextDecoder().decode(b.subarray(8, head))).parts;
  const nv = list.reduce((a, p) => a + p[1], 0), nf = list.reduce((a, p) => a + p[2], 0), at = { I: head, W: head + 2 * (nf * 3 + 11 * nv + 4 * nv) }; let vi = 0, fi = 0; const said = [];
  const row = (from, n) => ({ get: i => { const z = b[from + i] | b[from + n + i] << 8; return z & 1 ? -(z + 1) / 2 : z / 2; }, set: (i, d) => { const z = d < 0 ? -d * 2 - 1 : d * 2; b[from + i] = z & 255; b[from + n + i] = z >> 8; } }), idx = row(at.I, nf * 3), wt = row(at.W, nv * 4);
  for (const [name, v, f] of list) { const q = parts[name];
    if (name.replace('~', '') === who) { const w = [0, 1, 2, 3].map(j => { let s = 0; return Array.from({ length: v }, (_, i) => s += wt.get(vi * 4 + j * v + i)); }), share = i => { let on = 0, all = 0; for (let j = 0; j < 4; j++) { all += w[j][i]; if (ARM.test(names[q.J[i * 4 + j]])) on += w[j][i]; } return on / (all || 1); };
      const keep = (i, ok) => { let on = 0, all = 0, k = -1; for (let j = 0; j < 4; j++) { all += w[j][i]; if (ok(names[q.J[i * 4 + j]])) { on += w[j][i]; if (k < 0 || w[j][i] > w[k][i]) k = j; } } if (!on || on === all) return 0; let s = 0; for (let j = 0; j < 4; j++) { w[j][i] = ok(names[q.J[i * 4 + j]]) ? Math.round(w[j][i] * 63 / on) : 0; s += w[j][i]; } w[k][i] += 63 - s; return 1; };
      let hand = 0, hang = 0, cut = 0; for (const L of pieces(q)) { const a = L.reduce((s, i) => s + share(i), 0) / L.length; if (rule.hand && a > rule.hand && a < 1) for (const i of L) hand += keep(i, n => ARM.test(n)); else if (rule.hang?.some(B => L.every(i => [0, 1, 2].every(c => q.P[i * 3 + c] >= B[c] && q.P[i * 3 + c] <= B[c + 3])))) for (const i of L) hang += keep(i, n => !ARM.test(n)); }
      if (rule.belt) { const B = rule.belt; for (let i = 0; i < q.v; i++) { const a = share(i); if (a > 0 && a < .35 && [0, 1, 2].every(c => q.P[i * 3 + c] >= B[c] && q.P[i * 3 + c] <= B[c + 3])) hang += keep(i, n => !ARM.test(n)); } } // the end of a belt that is sewn to the coat
      if (rule.cut) { const low = i => { let s = 0; for (let j = 0; j < 4; j++) if (LOW.test(names[q.J[i * 4 + j]])) s += w[j][i]; return s / 63; }, body = i => { let s = 0; for (let j = 0; j < 4; j++) if (!ARM.test(names[q.J[i * 4 + j]])) s += w[j][i]; return s / 63; }, I = Array.from(q.I); for (let t = 0; t < f; t++) { const c = [0, 1, 2].map(j => I[t * 3 + j]); if (new Set(c).size === 3 && Math.max(...c.map(low)) > .55 && Math.max(...c.map(body)) > .55) { I[t * 3 + 1] = I[t * 3 + 2] = I[t * 3]; cut++; } } let k = 0; for (let i = 0; i < f * 3; i++) { idx.set(fi * 3 + i, I[i] - k); k = I[i]; } } // a triangle between a hand and the skirt it touched
      for (let j = 0; j < 4; j++) { let s = 0; for (let i = 0; i < v; i++) { wt.set(vi * 4 + j * v + i, w[j][i] - s); s = w[j][i]; } } said.push(`${name}: hands ${hand}, hanging things ${hang}, triangles between hand and skirt ${cut}`); }
    vi += v; fi += f; }
  console.log(said.join(' | ')); const back = read(b); for (const k in parts) for (const a of ['P', 'N', 'U', 'C', 'J']) if (Buffer.compare(Buffer.from(parts[k][a].buffer), Buffer.from(back.parts[k][a].buffer))) throw new Error(who + ': something else changed: ' + k + ' ' + a);
  if (!dry && !/: hands 0, hanging things 0, triangles between hand and skirt 0( \||$)/.test(said[0]) ) fs.writeFileSync(file, zlib.gzipSync(b, { level: 9 }));
}
