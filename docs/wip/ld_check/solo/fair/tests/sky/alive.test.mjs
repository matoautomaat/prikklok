// the small life (web/sky/echo/alive.js): what it needs is in the pack, everything stands on the site, and the secrets have words and fit in the profile
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { YARD, WORLD, SECRETS, SOLIDS } from '../../web/sky/places/life.js';
import { SITE } from '../../web/sky/places/resto_plan.js';
const web = f => new URL('../../web/sky/' + f, import.meta.url), code = readFileSync(web('echo/alive.js'), 'utf8');
const glb = gunzipSync(readFileSync(web('assets/alive.pack'))), json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()), names = json.meshes.map(m => m.name);

test('every shape that alive.js asks for is in the pack, and the pack is small', () => {
  for (const [, n] of code.matchAll(/(?:body|model)\((?:b, )?'(\w+)'(?! \+)/g)) if (n !== 'fly_') assert.ok(names.includes(n), n);
  for (const n of ['fly_a', 'fly_b', 'fly_c']) assert.ok(names.includes(n), n);
  assert.ok(statSync(web('assets/alive.pack')).size < 450e3); for (const f of ['alive.webp', 'alive_s.webp']) assert.ok(statSync(web('assets/' + f)).size < 300e3, f);
});
test('everything round the restaurant stands on its site', () => {
  const on = (x, z, k) => assert.ok(x > SITE.x0 && x < SITE.x1 && z > SITE.z0 && z < SITE.z1, `${k} ${x} ${z}`);
  for (const k of ['birds', 'bloom', 'water', 'hares', 'heron', 'tortoise', 'drums', 'lamps', 'gates', 'heaps']) for (const [x, z] of YARD[k]) on(x, z, k);
  for (const [x, , z] of [...YARD.spoons, YARD.cat]) on(x, z, 'spoon or cat'); on(YARD.scope[0], YARD.scope[1], 'scope'); on(...YARD.kite, 'kite'); for (const s of SOLIDS) on(s.x, s.z, s.kind);
  assert.equal(YARD.spoons.length, 5); assert.ok(WORLD.heaps[WORLD.den]);
});
test('every secret is told once, with a short name', () => {
  assert.equal(new Set(SECRETS).size, 11); for (const k of SECRETS) { assert.ok(code.includes(`found('${k}'`), k); assert.ok(('al.' + k).length < 40); }
});
