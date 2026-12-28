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
test('inside the keep the lens keeps its arm on every stone along the wall, and only the lens: sight in a fight and whom you bump into stay as they were', () => {
  const way = D.way.filter(q => /^6 keep/.test(q.part) && !Array.isArray(q.s) && q.s.r && !q.lift && !q.vine), all = [D.rim, ...D.walls], q = YARDS.find(q => q.id === 'dc11'), arms = () => way.slice(1).flatMap((o, i) => { const a = way[i].s, b = o.s, yaw = Math.atan2(b.x - a.x, b.z - a.z); return [-.3, 0, .3].map(k => ({ u: clear(C, b.x, b.y + 1.35, b.z, b.x - Math.sin(yaw + k) * 6.3, b.y + 3.95, b.z - Math.cos(yaw + k) * 6.3), by: clear.by })); });
  const sight = () => { const l = []; for (let a = 0; a < 6.28; a += .3) l.push(clear(C, q.x, q.y + 1, q.z, q.x + Math.sin(a) * 5, q.y + 1, q.z + Math.cos(a) * 5)); return l; }, before = sight(), gone = all.map(s => !!s.gone); assert.ok(way.length > 20); assert.ok(arms().some(o => o.u < .3 && o.by === D.rim), 'it was pressed onto your back');
  for (const s of all) s.hollow = true; try { for (const o of arms()) assert.ok(o.u === 1 || o.by.x === q.x && o.by.z === q.z && o.u > .4, 'only the floor of the yard in the middle, over two of them'); assert.deepEqual(sight(), before); assert.deepEqual(all.map(s => !!s.gone), gone); } finally { for (const s of all) s.hollow = false; }
  assert.ok(see(of('vhorrak'), -2, -11.5, 1.4, 5.7, -16.6) < 1, 'outside it stands in the way as before');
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
