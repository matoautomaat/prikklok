
const R = new URL('../../web/sky/', import.meta.url).href;
globalThis.fetch = async u => { try { return new Response(readFileSync(new URL(u))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} }); globalThis.self ||= globalThis;
import { readFileSync } from 'node:fs';
const THREE = await import(R + '../vendor/three-0.188.0/three-wok.min.js'), T = (await import(R + 'echo/beasts/trommo.js')).default;
class Mat extends THREE.MeshToonMaterial { get sk() { return { u: { skQ: { value: { x: 0 } } } }; } }
const look = { U: { night: { value: 0 }, fogNear: { value: 50 }, fogFar: { value: 90 } }, Q: {}, toon: () => new Mat() }, camera = new THREE.PerspectiveCamera(50, 0.46, 0.1, 100);
const { createBeasts } = await import(R + 'echo/beasts.js');
camera.position.set(3, 1.5, 3); camera.lookAt(0, 0.5, 0); camera.updateMatrixWorld(true); const scene = new THREE.Scene();
const beasts = await createBeasts(look); await beasts.load('trommo');

for (const st of [0, 1]) for (const act of ['none', 'sit', 'sleep', 'call', 'happy']) { const B = beasts.make('trommo', st); scene.add(B.root); B.place(0, 0, 0, 0); B.idles = []; let t = 0; const g = B.body.mesh.geometry.attributes, form = B.body.form, by = form.rig.by, k = form.rig.P[by.chest * 3 + 1] / (st ? 0.60 : 0.53); const H = st ? [0.376, 0.2, 0.09] : [0.355, 0.39, 0.10];
  const tip = s => { let v0 = 0, d0 = 9; for (let v = 0; v < g.position.count; v++) { const d = Math.hypot(g.position.array[v * 3] / k - H[0] * s, g.position.array[v * 3 + 1] / k - H[1], g.position.array[v * 3 + 2] / k - H[2]); if (d < d0) { d0 = d; v0 = v; } } return v0; }, a = tip(1), b = tip(-1);
  if (act !== 'none') B.do(act); const bones = B.body.frame.boneMatrices, at = v => { const o = [0, 0, 0]; for (let e = 0; e < 4; e++) { const w = g.skinWeight.array[v * 4 + e] / 255, j = g.skinIndex.array[v * 4 + e] * 16, P = [0, 1, 2].map(z => g.position.array[v * 3 + z]); for (let r = 0; r < 3; r++) o[r] += w * (bones[j + r] * P[0] + bones[j + 4 + r] * P[1] + bones[j + 8 + r] * P[2] + bones[j + 12 + r]); } return o.map(v => (v / k).toFixed(2)).join(' '); }, line = [];
  for (let i = 0; i < 126; i++) { beasts.update(1 / 60, t += 1 / 60, camera); if (i % 25 === 24) line.push(at(a) + ' | ' + at(b)); } console.log(st, act, B.body.now === null ? 'none' : B.body.what, line.join('  //  ')); beasts.free(B); }
process.exit(0);
