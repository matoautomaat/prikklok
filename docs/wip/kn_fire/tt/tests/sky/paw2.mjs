
const R = new URL('../../web/sky/', import.meta.url).href;
globalThis.fetch = async u => { try { return new Response(readFileSync(new URL(u))); } catch { return new Response(null, { status: 404 }); } };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} }); globalThis.self ||= globalThis;
import { readFileSync } from 'node:fs';
const THREE = await import(R + '../vendor/three-0.188.0/three-wok.min.js'), T = (await import(R + 'echo/beasts/trommo.js')).default;
class Mat extends THREE.MeshToonMaterial { get sk() { return { u: { skQ: { value: { x: 0 } } } }; } }
const look = { U: { night: { value: 0 }, fogNear: { value: 50 }, fogFar: { value: 90 } }, Q: {}, toon: () => new Mat() }, camera = new THREE.PerspectiveCamera(50, 0.46, 0.1, 100);
const out = [[], []], tries = [[], []]; for (let p = 20; p <= 190; p += 10) for (let s = -30; s <= 35; s += 10) for (let e = 0; e <= 130; e += 10) { if (p < 100) tries[0].push([p, s, e]); if (p > 60) tries[1].push([p, s, e]); }
const { createBeasts } = await import(R + 'echo/beasts.js');
for (const st of [0, 1]) { const F = st ? T.grown : T.young; F.idles = {}; F.do.call = { dur: 9, keys: tries[st].slice(0, 1).map(q => [0.1, { ap: 1, as: 1, ae: 1 }]) }; }
const pose = [T.young, T.grown].map(F => { F.do.call = { dur: 9000, hold: true, blend: 0.01, keys: tries[+(F === T.grown)].flatMap(([p, s, e], i) => [[0.1 * i + 0.02, { ap: p, as: s, ae: e }, 'line'], [0.1 * i + 0.1, { ap: p, as: s, ae: e }, 'line']]) }; F.do.call.dur = tries[+(F === T.grown)].length * 0.1 + 1; return F; });
camera.position.set(3, 1.5, 3); camera.lookAt(0, 0.5, 0); camera.updateMatrixWorld(true); const scene = new THREE.Scene();
const beasts = await createBeasts(look); await beasts.load('trommo');
for (const st of [1]) { const B = beasts.make('trommo', st); scene.add(B.root); B.place(0, 0, 0, 0); let t = 0; const g = B.body.mesh.geometry.attributes, form = B.body.form, by = form.rig.by, names = form.rig.names, k = form.rig.P[by.chest * 3 + 1] / (st ? 0.60 : 0.53);
  const hand = []; for (let v = 0; v < g.position.count; v++) { for (let e = 0; e < 4; e++) if ((st ? names[g.skinIndex.array[v * 4 + e]] === 'pl3' : /^pl[23]/.test(names[g.skinIndex.array[v * 4 + e]])) && g.skinWeight.array[v * 4 + e] > 180) { hand.push(v); break; } }
  { const own = {}; for (let v = 0; v < g.position.count; v++) { let b = 0; for (let e = 1; e < 4; e++) if (g.skinWeight.array[v*4+e] > g.skinWeight.array[v*4+b]) b = e; const n = names[g.skinIndex.array[v*4+b]]; own[n] = (own[n] || 0) + 1; } console.log(JSON.stringify(own)); }
  const M = b => B.body.frame.boneMatrices.subarray(b * 16, b * 16 + 16), ap = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2] + m[r + 12]);
  const ax = st ? [1, 0.06, 0.34] : [0, 0.09, 1], l = Math.hypot(...ax), n = ax.map(v => v / l), c = st ? [0.332, 0.832, -0.095] : [0, 0.385, 0], skins = (st ? [1, -1] : [1]).map(s => ({ s, p: c.map((v, i) => (v + n[i] * s * (st ? 0.118 : 0.316)) * k), n: n.map(v => v * s) })), bone = by[st ? 'chest' : 'spine'];
  if (!st) { hand.length = 0; for (let v = 0; v < g.position.count; v++) { const P = [0, 1, 2].map(z => g.position.array[v * 3 + z] / k); if (Math.hypot(P[0] - 0.355, P[1] - 0.39, P[2] - 0.10) < 0.06) hand.push(v); } }
  B.do('call'); const res = []; for (let i = 0; i < tries[st].length; i++) { for (let q = 0; q < 6; q++) { t += 0.1 / 6; beasts.update(0.1 / 6, t, camera); } const pts = hand.map(v => { const P = [0, 1, 2].map(z => g.position.array[v * 3 + z]), o = [0, 0, 0]; for (let e = 0; e < 4; e++) { const w = g.skinWeight.array[v * 4 + e] / 255; if (!w) continue; const a = ap(M(g.skinIndex.array[v * 4 + e]), P); o[0] += a[0] * w; o[1] += a[1] * w; o[2] += a[2] * w; } return o; });
    if (st) { const m = M(bone), C = ap(m, c.map(v => v * k)), N = [0, 1, 2].map(r => (m[r] * n[0] + m[r + 4] * n[1] + m[r + 8] * n[2])); let best = 9, w = null; for (const p of pts) { const d = p.map((v, z) => v - C[z]), h = d[0] * N[0] + d[1] * N[1] + d[2] * N[2], r = Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - h * h)), R0 = 0.118 * k, L0 = 0.118 * k, q = Math.max(r - R0, Math.abs(h) - L0); if (q < best) { best = q; w = d.map(v => (v / k).toFixed(2)).join(' '); } } res.push([Math.abs(best), 1, tries[st][i].join('/'), 'gap cm', (best * 100).toFixed(1), 'at', w]); }
  }
  res.sort((a, b) => a[0] - b[0]); console.log(st, 'k', k.toFixed(3), hand.length); for (const r of res.slice(0, 40)) console.log('  ', r.slice(1).join(' ')); for (const s of (st ? ['120/10/130', '130/40/130'] : ['30/-20/30', '60/10/40'])) console.log('   now', ...res.filter(r => r[2] === s).map(r => r.slice(1).join(' '))); }
process.exit(0);
