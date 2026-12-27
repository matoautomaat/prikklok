// The lens in the demon castle: what is drawn high round a court is known to the lens, and only to the lens: nobody can stand on it or bump into it, and no court is any smaller for it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
const { makeCourse } = await import('../../web/sky/places/castle.js'), { floorAt } = await import('../../web/sky/sim.js'), { clear } = await import('../../web/sky/camera.js'), { COURTS, YARDS } = await import('../../web/sky/echo/rules/keep_places.js');
const C = makeCourse({ level: 1 }); C.late?.(); const S = C.solids.filter(s => s.gone && s.lens && s.kind !== 'land'), D = C.demon, of = id => COURTS.find(q => q.id === id);
const see = (q, x, z, ex, ey, ez) => { clear.tight = true; const u = clear(C, q.x + x, q.y + 1.35, q.z + z, q.x + ex, q.y + ey, q.z + ez); clear.tight = false; return u; };

test('the towers round the courts stop the lens, and from the middle of a court it stays free', () => {
  assert.equal(D.screens.length, 4); assert.ok(S.length >= 5);
  assert.ok(see(of('vesper'), -11.2, 11, -24.4, 11.2, 14) < 1, 'the tower at the corner of Vesper'); assert.ok(see(of('vhorrak'), -11.6, -.7, -18.8, 10.2, -11.3) < 1, 'the tower beside Vhorrak'); assert.ok(see(of('vhorrak'), -2, -11.5, 1.4, 5.7, -16.6) < 1, 'the keep behind Vhorrak, as thick as it is drawn');
  for (const q of COURTS) for (let a = 0; a < 6.28; a += .2) assert.equal(see(q, 0, 0, Math.sin(a) * 11, 8, Math.cos(a) * 11), 1, q.id);
});
test('nothing of it is ground, and no court or yard has it inside', () => {
  for (const [x, z, y, hx, hz] of D.screens) { const f = floorAt(C, x, z, y + .3); assert.ok(!(Math.abs(f - y) < .3), 'you could stand on it'); for (const q of [...COURTS, ...YARDS]) if (q.y < y && q.y > y - 14) assert.ok(Math.abs(x - q.x) > q.half + hx || Math.abs(z - q.z) > q.half + hz, q.id); }
});
test('and it never comes between you and whom you fight: a body for the lens also stops sight in the rules (combat/profile_ground.js), so none lies over a court or a yard', () => {
  for (const q of [...COURTS, ...YARDS]) for (const s of S) { if (s.cy < q.y || s.cy - s.h > q.y + 6) continue; for (let u = -1; u <= 1; u += .25) for (let v = -1; v <= 1; v += .25) { const x = Math.abs(q.x + u * q.half - s.cx), z = Math.abs(q.z + v * q.half - s.cz); assert.ok(s.kind === 'cyl' ? Math.hypot(x, z) > s.r : x > s.hx || z > s.hz, `${q.id} ${s.kind} ${s.cx},${s.cz}`); } }
});
test('who watches a friend gets a real shape for every demon', async () => {
  const { DEMON_KINDS: l } = await import('../../web/sky/echo/rules/giants.js'), { readPack } = await import('../../web/sky/echo/beasts.js'); assert.ok(l.length > 15 && l.every(s => s.demon));
  for (const s of l) { const b = readFileSync(new URL(`../../web/sky/assets/beasts/${s.id}.pack`, import.meta.url)), f = readPack(new Uint8Array(b[0] === 31 ? gunzipSync(b) : b)); assert.ok(f[1], s.id + ' has no form 1'); }
  for (const p of ['echo/mates_foes.js', 'combat/integration.js']) assert.match(readFileSync(new URL('../../web/sky/' + p, import.meta.url), 'utf8'), /demon \? 1 : /, p);
});
