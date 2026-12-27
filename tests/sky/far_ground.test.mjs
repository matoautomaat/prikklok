// CLOUD GARDEN: a large isle on the lightest setting: near you the ground as it is, further on its simpler form, and never a gap between the two (herd.js: Field, nature.js: MIX, LAP). Without a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { Field, chop } from '../../web/sky/herd.js';

const text = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), [, MIX, LAP, LAST] = text('nature.js').match(/MIX = (\d+), LAP = (\d+), LAST = (\d+)/).map(Number);
function ground(step) { const g = new THREE.PlaneGeometry(240, 240, 240 / step, 240 / step).rotateX(-Math.PI / 2), idx = [...g.index.array], cuts = chop(g.attributes.position.array, idx, 16, .4); g.setIndex(idx); g.deleteAttribute('uv'); return { geo: g, cuts, on: true }; }
const planes = Array.from({ length: 6 }, () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6)); // everything is in the picture

test('near the full ground, far the simpler one, and every spot of the isle is covered from every place you stand', t => {
  const isle = { far: false, to: MIX + LAP }, full = ground(1), far = ground(1.5); full.isle = isle; far.from = MIX; const P = [full, far].map(q => q.geo.attributes.position.array.slice()), I = [full, far].map(q => [...q.geo.index.array]), F = new Field(new THREE.MeshBasicMaterial(), [full, far]); let most = 0, all = I[0].length / 3;
  for (const eye of [{ x: 0, z: 0 }, { x: 100, z: -60 }, { x: 7.9, z: 8.1 }, { x: -119, z: 119 }]) {
    F.cull(planes, false, null, null, eye); const w = F.wide, seen = new Uint8Array(240 * 240); let n = 0;
    for (let i = 0; i < F._multiDrawCount; i++) { const at = F._multiDrawStarts[i] / w; n += F._multiDrawCounts[i] / 3; for (const k of [0, 1]) { const o = [full, far][k].at, a = Math.max(0, at - o), b = Math.min(I[k].length, at + F._multiDrawCounts[i] - o); for (let j = a; j < b; j += 3) { const x = I[k].slice(j, j + 3).map(v => P[k][v * 3]), z = I[k].slice(j, j + 3).map(v => P[k][v * 3 + 2]), x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z);
      for (let u = Math.floor(x0 + 120); u < x1 + 120; u++) for (let v = Math.floor(z0 + 120); v < z1 + 120; v++) if (u + .5 - 120 >= x0 && u + .5 - 120 <= x1 && v + .5 - 120 >= z0 && v + .5 - 120 <= z1) seen[v * 240 + u] = 1; } } }
    const bare = [...seen.keys()].filter(i => !seen[i]).map(i => [i % 240 - 119.5, Math.floor(i / 240) - 119.5]); assert.equal(bare.length, 0, `a gap at ${bare.slice(0, 3).join(" ")} (${bare.length}, ${n} drawn), seen from ${eye.x}, ${eye.z}`); most = Math.max(most, n); }
  t.diagnostic(`at most ${most} of ${all} triangles`); assert.ok(most < all * .8);
  isle.to = 0; far.on = false; F.cull(planes, false, null, null, { x: 0, z: 0 }); let n = 0; for (let i = 0; i < F._multiDrawCount; i++) n += F._multiDrawCounts[i] / 3; assert.equal(n, all, 'on the other settings nothing changes'); assert.ok(LAP >= 16 && LAST > MIX + LAP); });

test('sparks take the first free place, so only as many are drawn as there are', () => { const s = text('fx.js'); assert.match(s, /while \(i < N && ends\[i\] > time\) i\+\+/); assert.match(s, /while \(sTop && ends\[sTop - 1\] <= time\) sTop--; sg\.instanceCount = warm \? N : sTop/); });
