// The faces of the hidden princesses: enough triangles for a round cheek, skin that points one way, and files a phone can carry. (The owner, 26-12: they must look like their own design, with a smooth face.)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js';
const DIR = new URL('../../web/sky/assets/', import.meta.url), WHO = ['sable', 'neris', 'juno', 'shuo', 'eira', 'tove', 'elowen', 'maud', 'samira', 'una'];
const open = n => { let b = fs.readFileSync(new URL(n, DIR)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return read(new Uint8Array(b)); };
const size = n => { const b = fs.readFileSync(new URL(n, DIR)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); const k = b.toString('latin1', 12, 16); return k === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : k === 'VP8L' ? [(b.readUInt32LE(21) & 0x3fff) + 1, (b.readUInt32LE(21) >> 14 & 0x3fff) + 1] : [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
for (const w of WHO) test(`${w}: a smooth face in a small file`, () => {
  const { parts } = open(`tales_${w}.pack`), near = parts[w], far = parts[w + '~'], tri = p => p.I.length / 3; assert.ok(tri(near) > 9000 && tri(near) <= 12600, `near ${tri(near)}`); assert.ok(tri(far) <= 4000, `far ${tri(far)}`);
  const [W, H] = size(`tales_${w}.webp`), [w2, h2] = size(`tales_${w}_s.webp`); assert.ok(W >= 1024 && H >= 1792, `${W}x${H}`); assert.ok(w2 >= W / 2 && h2 >= H / 2, `${w2}x${h2}`);
  assert.ok(fs.statSync(new URL(`tales_${w}.pack`, DIR)).size < 260e3); assert.ok(fs.statSync(new URL(`tales_${w}_s.webp`, DIR)).size < 160e3);
  const at = new Map(); let bad = 0, n = 0; // where two points of the skin of the head lie on one place, they face the same way: no seam in the light
  for (let i = 0; i < near.P.length / 3; i++) { if (Math.abs(near.C[i * 4 + 3] - 153) > 2 || near.P[i * 3 + 1] < 1.42) continue; const k = [0, 1, 2].map(j => Math.round(near.P[i * 3 + j] * 4000)).join(), v = [0, 1, 2].map(j => near.N[i * 4 + j] / 127), o = at.get(k); if (o) { n++; if (o[0] * v[0] + o[1] * v[1] + o[2] * v[2] < .8) bad++; } else at.set(k, v); }
  assert.ok(n > 5, 'there are seams to look at'); assert.ok(bad <= n * .06, `${bad} of ${n} seams show in the light`);
});
