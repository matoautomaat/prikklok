// The nine who speak with their own lips, opened (art/sky/tales_say.py): every pack carries its small picture, only the piece of the mouth looks there, and it lies before her face where her mouth is.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js';
for (const who of ['sable', 'neris', 'juno', 'una', 'elowen', 'maud', 'samira', 'tove', 'shuo']) test(`${who} speaks with her own lips`, () => {
  const { parts, extras } = read(new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`../../web/sky/assets/tales_${who}.pack`, import.meta.url))))), F = extras.folk[who], { at: [x, y, w, h], of, pic } = F.say, bone = extras.bones.human.findIndex(b => b[0] === 'talk'), q = parts[who], tall = of * 1.75;
  const b = Buffer.from(pic, 'base64'); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); assert.ok(b.length < 4000, 'small'); assert.ok(x >= 0 && y >= 0 && x + w <= of && y + h <= tall, 'inside the sheet');
  const inside = (u, v) => u * of > x && u * of < x + w && v * tall > y && v * tall < y + h; let mouth = 0;
  for (const p of [q, parts[who + '~']]) for (let i = 0; i < p.v; i++) { const talk = p.J[i * 4] === bone && p.W[i * 4] > 0, u = p.U[i * 2] / 65535, v = p.U[i * 2 + 1] / 65535; assert.equal(inside(u, v), talk, 'only the mouth looks there'); if (!talk) continue; mouth++; for (const [a, far] of [[0, .035], [1, .035], [2, .045]]) assert.ok(Math.abs(p.P[i * 3 + a] - F.rest[bone][a]) < far, 'at her mouth'); }
  assert.equal(mouth, 88); assert.ok(q.f < 12700, 'triangles ' + q.f);
});
test('Eira keeps the face of release 58', () => { const { extras } = read(new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL('../../web/sky/assets/tales_eira.pack', import.meta.url))))); assert.equal(extras.folk.eira.face, 'fair'); assert.ok(!extras.folk.eira.say); });
