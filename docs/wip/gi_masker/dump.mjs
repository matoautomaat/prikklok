// dump.mjs out.bin '[figures as in stage]' : the figures as they really stand in the game (bones, swing, flaps), without a screen
import fs from 'fs'; import { fileURLToPath } from 'url';
const real = globalThis.fetch; globalThis.fetch = async u => { u = String(u); if (u.startsWith('file:')) { const b = fs.readFileSync(fileURLToPath(u.split('?')[0])); return new Response(b, { status: 200 }); } return real(u); };
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const W = '/home/user/prikklok-giants/web/', THREE = await import(W + 'vendor/three-0.188.0/three-wok.min.js'), { createPeople } = await import(W + 'sky/people.js');
const mat = () => { const m = new THREE.MeshBasicMaterial(); m.sk = { u: { skQ: { value: new THREE.Vector4() } } }; const c = m.clone.bind(m); m.clone = () => { const q = c(); q.sk = { u: { skQ: { value: new THREE.Vector4() } } }; return q; }; return m; };
const look = { toon: mat, tier: 'high', U: { wind: { value: new THREE.Vector3(1, 0, 0.3) } } }, scene = new THREE.Scene(), P = await createPeople(scene, look), L = eval('(' + process.argv[3] + ')'), out = [];
const runner = o => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, yaw: 0, ground: true, glide: false, dead: 0, ...o });
for (const [i, l] of L.entries()) {
  const f = P.make('p' + i, { who: l.who || 'masker', palette: 0, umbrella: 0 }, { me: true }); if (l.clip) P.play(f, l.clip, 0); for (let k = 0; k < 3; k++) await Promise.all(f.pics.map(p => p.ready));
  P.detail(f, !!l.far); const n = Math.round((l.sec ?? 2.3) * 30); for (let k = 0; k < n; k++) P.pose(f, runner({ yaw: l.yaw || 0, ...(l.run || {}) }), (l.x || 0) - (l.run?.vx || 0) * (n - k) / 30, l.y || 0, (l.z || 0) - (l.run?.vz || 0) * (n - k) / 30, l.yaw || 0, 1 / 30, 1 + k / 30, l.extra || {});
  P.pose(f, runner({ yaw: l.yaw || 0, ...(l.run || {}) }), l.x || 0, l.y || 0, l.z || 0, l.yaw || 0, 1 / 60, 1 + n / 30, l.extra || {}); scene.updateMatrixWorld(true);
  const v = new THREE.Vector3(); for (const m of l.far ? [f.away] : [f.body, f.hair, f.head]) { const g = m.geometry, c = g.attributes.position.count, V = new Float32Array(c * 3), U = new Float32Array(c * 2); m.skeleton.update(); for (let j = 0; j < c; j++) { m.getVertexPosition(j, v).applyMatrix4(m.matrixWorld); v.toArray(V, j * 3); U[j * 2] = g.attributes.uv.getX(j); U[j * 2 + 1] = g.attributes.uv.getY(j); } out.push({ who: f.who, part: m.name, V, U, F: Uint32Array.from(g.index.array), cell: f.cell, i }); }
  console.log(i, f.who, f.motion.name, f.motion.kind, 'low', Math.min(...out.filter(o => o.i === i).flatMap(o => { let m = 9; for (let j = 1; j < o.V.length; j += 3) m = Math.min(m, o.V[j]); return m; })).toFixed(3));
}
const head = JSON.stringify(out.map(o => ({ who: o.who, part: o.part, cell: o.cell, i: o.i, n: o.V.length / 3, f: o.F.length / 3 }))), b = [Buffer.from(new Uint32Array([Buffer.byteLength(head)]).buffer), Buffer.from(head)]; for (const o of out) b.push(Buffer.from(o.V.buffer), Buffer.from(o.U.buffer), Buffer.from(o.F.buffer)); fs.writeFileSync(process.argv[2], Buffer.concat(b)); process.exit(0);
