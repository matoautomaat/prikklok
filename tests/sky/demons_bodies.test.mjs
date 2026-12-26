// The demons of the Hundred Wicks have a body of their own each: a pack that fits a phone, a file that moves it, and eyes on bones that are there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { FACES, faceOf } from '../../web/sky/combat/view_wicks.js';

const HORDE = 'wickimp wickblister wickcantor wickslag wicktoller wicklamp wickpurse wickwarden wicktwin wickkite'.split(' '), BOSS = ['knell', 'ozmarel', 'vhorrak', 'vesper'], NEW = ['wickwarden', 'wicktwin', 'wickkite', 'vesper'];
const pack = id => { const z = fs.readFileSync(new URL(`../../web/sky/assets/beasts/${id}.pack`, import.meta.url)), b = gunzipSync(z), n = b.readUInt32LE(4); assert.equal(b.toString('latin1', 0, 4), 'EIB2'); return { size: z.length, form: JSON.parse(b.toString('utf8', 8, 8 + n)).forms[1] }; };

test('every kind has its own pack, light enough for a crowd or for one boss', () => {
  for (const id of HORDE) { const { size, form } = pack(id); assert.ok(size <= 100 * 1024, `${id}: ${size} bytes`); if (NEW.includes(id)) assert.ok(form.ranges[0][1] / 3 <= 1800, `${id}: ${form.ranges[0][1] / 3} triangles`); }
  for (const id of BOSS) { const { size, form } = pack(id); assert.ok(size <= 205000, id); assert.ok(form.ranges[0][1] / 3 <= 7000, id); }
});
test('eyes and flames sit on bones that the body has, and nobody borrows a face', () => {
  for (const id of [...HORDE, ...BOSS]) { const f = FACES[id], bones = new Set(pack(id).form.bones.map(b => b[0])); assert.ok(f && f === faceOf(id), id); assert.ok(f.eyes.length >= 2 && f.wax && f.shadow, id); for (const s of [...f.eyes, ...f.flames]) assert.ok(bones.has(s[0]) && s.length === 5 && s.slice(1).every(Number.isFinite), `${id} ${s}`); }
  assert.equal(FACES.wicktwin.eyes.length, 4); assert.equal(FACES.wicktwin.flames.length, 2);
});
test('the four new ones move: what hangs loose is a bone, and each has its blow, its fall and its cry', async () => {
  const blow = { wickwarden: ['blow_shove'], wicktwin: ['blow_sweep', 'blow_sweepr'], wickkite: ['blow_dive'], vesper: ['blow_lunge', 'blow_claw', 'blow_vigil', 'blow_balls', 'blow_roots'] };
  for (const id of NEW) { const g = (await import(`../../web/sky/echo/beasts/${id}.js`)).default.grown, bones = new Set(pack(id).form.bones.map(b => b[0])); for (const k in g.loose) assert.ok(bones.has(k), `${id}: ${k}`); for (const k of [...blow[id], 'hit', 'faint', 'call', 'sit']) assert.ok(g.do[k]?.keys.length, `${id}: ${k}`); }
});
