// The small Bellwater turtle in the sky of the other lands: the same animal as the great one, in one light piece. Taken from the real model in flight (stone_turtles.js far, level f):
// the picture on its skin goes into the colours of its points, so no land has to fetch the great pictures. uv holds how far down a leg a point lies and when that leg strokes (echo/stone_far.js).
//   python3 -m http.server 8080 -d web   then   NODE_PATH=$(npm root -g) node art/sky/stone/far.mjs [port]     -> web/sky/assets/stone_far.pack
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(process.env.NODE_PATH + '/')('playwright'), port = process.argv[2] || 8080, here = p => fileURLToPath(new URL(p, import.meta.url));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.setDefaultTimeout(240000); p.on('pageerror', e => console.log(e.message));
await p.goto(`http://127.0.0.1:${port}/sky/play.html?place=isles&tier=high&hour=.4&weather=clear&lang=en&fresh=1&combat=0`); await p.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.travel, null, { polling: 300 });
const data = await p.evaluate(async () => {
  const THREE = await import('/vendor/three-0.188.0/three-wok.min.js'), { createStoneTurtles } = await import('/sky/echo/stone_turtles.js'), w = __sky.w, T = await createStoneTurtles({ look: w.look || __sky.look, pieces: w.pieces || __sky.pieces }), G = T.far('bellwater', { id: 'bake', value: { value: new THREE.Vector4(9000, 90000, -900, -1000) } }, 'f');
  G.live.look(0, 0, 1, 60); for (let i = 0; i < 60; i++) G.live.update(1 / 20, i / 20, null); const rock = G.body.parent; rock.position.set(0, 0, 0); rock.rotation.set(0, 0, 0); G.group.updateMatrixWorld(true);
  const back = rock.matrixWorld.clone().invert(), out = { skin: { P: [], N: [], U: [], C: [], T: [] }, glow: { P: [], N: [], U: [], C: [], T: [] } }, v = new THREE.Vector3(), n = new THREE.Vector3(), pics = new Map();
  const pixels = t => { if (!pics.has(t)) { const i = t.image, c = document.createElement('canvas'), W = c.width = 256, H = c.height = 256, x = c.getContext('2d'); x.drawImage(i, 0, 0, W, H); pics.set(t, { d: x.getImageData(0, 0, W, H).data, W, H }); } return pics.get(t); }; // small: a point takes the middle colour round it
  const { COATS } = await import('/sky/echo/turtle_looks.js'), coat = COATS.bellwater, wear = (c, m) => { if (!m.isSkinnedMesh) return c; const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, g = Math.max(0, Math.min(1, ((c[1] - Math.max(c[0], c[2])) / Math.max(l, 0.02) - 0.03) / 0.31)), k = g * g * (3 - 2 * g); return c.map((q, j) => q * coat.tone[j] * (1 - k) + coat.grow[j] * l * 4.2 * k); }; // the coat of this land, as in turtle_looks.js clothe()
  const wood = (c, m, v) => m.isSkinnedMesh || m.name === 'glow' || v.y < 2 || v.y > 66 || c[0] < c[1] * 1.15 ? c : (l => [l * 0.62, l * 1.12, l * 0.3])(Math.min(0.3, c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11)); // the wood on the great one is green all over: so is this one
  const lin = q => Math.pow(q / 255, 2.2), at = (t, u, k) => { const { d, W, H } = pixels(t), X = ((Math.floor((u * t.repeat.x + t.offset.x) * W) % W) + W) % W, Y = ((Math.floor((k * t.repeat.y + t.offset.y) * H) % H) + H) % H; let r = [0, 0, 0]; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const i = (((Y + a + H) % H) * W + (X + c + W) % W) * 4; for (let j = 0; j < 3; j++) r[j] += lin(d[i + j]) / 9; } return r; };
  const legs = G.live.legs, PH = [0, 0.5, 0.5, 0], mid = [];
  rock.traverse(m => {
    if (!m.isMesh || !m.visible) return; const g = m.geometry, A = g.attributes, o = m.name === 'glow' ? out.glow : out.skin, s0 = o.P.length, map = m.name === 'glow' ? null : m.material.map, M = new THREE.Matrix4().multiplyMatrices(back, m.matrixWorld), R = new THREE.Matrix3().getNormalMatrix(M), q = new THREE.Vector3();
    for (let i = 0; i < A.position.count; i++) {
      v.fromBufferAttribute(A.position, i); n.fromBufferAttribute(A.normal, i); let leg = 0, ph = 0;
      if (m.isSkinnedMesh) { q.copy(v).addScaledVector(n, 0.05); m.applyBoneTransform(i, v); m.applyBoneTransform(i, q); n.copy(q).sub(v); const w4 = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { const k = A.skinIndex.getComponent(i, j) - 13; if (k >= 0 && k < 16) w4[k >> 2] += A.skinWeight.getComponent(i, j); } const k = w4.indexOf(Math.max(...w4)); if (w4[k] > 0.3) { leg = w4[k]; ph = k; mid[k] ||= m.skeleton.bones[13 + k * 4].getWorldPosition(new THREE.Vector3()).applyMatrix4(back); } }
      v.applyMatrix4(M); n.applyMatrix3(R).normalize(); const c = map ? at(map, A.uv.getX(i), A.uv.getY(i)) : [1, 1, 1];
      o.P.push([v.x, v.y, v.z]); o.N.push([n.x, n.y, n.z]); o.U.push([leg ? Math.min(1, v.distanceTo(mid[ph]) / 52) * Math.min(1, leg) : 0, leg ? PH[ph] : 0]); o.C.push(wood(wear(c.map((q, j) => q * (A.color ? A.color.getComponent(i, j) : 1)), m), m, v).map(q => Math.pow(Math.min(1, q), 1 / 2.2)));
    }
    const I = g.index?.array || Array.from({ length: A.position.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) o.T.push([I[i] + s0, I[i + 1] + s0, I[i + 2] + s0]);
  });
  const { P, N } = out.skin, near = new Map(); P.forEach((q, i) => { const k = q.map(v => Math.round(v * 4)).join(); near.has(k) ? near.get(k).push(i) : near.set(k, [i]); }); const N0 = N.map(q => [...q]); // round, not cut: points in one place share their light where the bend is not sharp
  for (const l of near.values()) for (const i of l) { const s = [0, 0, 0]; for (const j of l) if (N0[i][0] * N0[j][0] + N0[i][1] * N0[j][1] + N0[i][2] * N0[j][2] > 0.2) for (let c = 0; c < 3; c++) s[c] += N0[j][c]; const h = Math.hypot(...s) || 1; N[i] = s.map(v => v / h); }
  return { ...out, legs: !!legs };
}); await b.close();
const r = spawnSync('python3', ['-c', `
import sys, json, gzip; from unittest.mock import MagicMock; [sys.modules.setdefault(m, MagicMock()) for m in ('bpy', 'bmesh', 'mathutils', 'mathutils.bvhtree', 'mathutils.noise', 'mathutils.geometry')]; sys.path.insert(0, sys.argv[1]); import numpy as np, garden as G
d = json.load(sys.stdin); k = {n: (np.array(q['P']) / 8, np.array(q['N']), np.array(q['U']), np.array(q['C']), np.array(q['T'])) for n, q in d.items() if n != 'legs'}
g = gzip.compress(G.glb([('ls_sky_bellwater', k)], {}), 9, mtime=0); open(sys.argv[2], 'wb').write(g); print(len(g) // 1000, 'kB', {n: len(q[4]) for n, q in k.items()}, 'x y z', k['skin'][0].min(0) * 8, k['skin'][0].max(0) * 8)`, here('..'), here('../../../web/sky/assets/stone_far.pack')], { input: JSON.stringify(data) }); process.stdout.write(r.stdout + r.stderr);
