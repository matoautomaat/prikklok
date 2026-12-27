// THE DEMON CASTLE - pictures of its models in the running game: its own light, haze and materials. Nothing of the game is changed.
//   python3 -m http.server 8099 -d web &      NODE_PATH=$(npm root -g) node art/sky/demon_shots.mjs <list.json> <out folder> [--pack file.pack] [--tier low] [--port 8099] [--phone]
// list: [{ file, at: 'knell' | 'vesper' ..., put: [{ name, x, y, z, yaw, k }], eye: [x, y, z], look: [x, y, z], fov, w, h, hide: [names], only: true (nothing of the castle itself) }]
//   put.name of demon.pack, castle.pack or --pack. x, y, z in the world of the sky castle.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)('playwright'), A = process.argv.slice(2), opt = (n, d) => (A.includes(n) ? A[A.indexOf(n) + 1] : d), list = JSON.parse(readFileSync(A[0], 'utf8')), out = A[1], tier = opt('--tier', 'medium'), port = opt('--port', '8099'), extra = opt('--pack', null); mkdirSync(out, { recursive: true });
const packs = { demon: 'web/sky/assets/demon.pack', castle: 'web/sky/assets/castle.pack', ...(extra ? { demon2: extra } : {}) }, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('page:', e.message)); page.on('console', m => m.type() === 'error' && console.log('console:', m.text().slice(0, 400)));
for (const [k, f] of Object.entries(packs)) await page.route(`**/__see/${k}.glb`, r => r.fulfill({ body: gunzipSync(readFileSync(f)), contentType: 'application/octet-stream' }));
let here = null;
for (const S of list) {
  const at = S.at || 'demon';
  if (here !== at) {
    here = at; await page.goto(`http://localhost:${port}/sky/play.html?place=castle&at=${at}&tier=${tier}&fresh=1&lang=en&combat=0&hour=0.5&weather=clear`); await page.waitForFunction(() => window.__sky?.w?.look && window.__sky.state, null, { timeout: 180000 }); await page.evaluate(async () => { const s = window.__sky.w.look.share; for (let i = 0, was = -1; i < 45; i++) { await new Promise(r => setTimeout(r, 700)); if (Math.abs(s.demon - was) < .004 && s.demon > .3) return; was = s.demon; } }); await page.waitForTimeout(800); // the evening of the castle has come
    await page.evaluate(async names => {
      const T = await import('/vendor/three-0.188.0/three-wok.min.js'), { w } = window.__sky, look = w.look, models = new Map(), url = { demon: '/sky/assets/demon.webp', demon2: '/sky/assets/demon.webp', castle: '/sky/assets/castle.webp' }, maps = {};
      const tex = async u => (maps[u] ||= await new Promise((ok, no) => new T.TextureLoader().load(u, t => { t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; ok(t); }, null, no)));
      const mat = (map, castle) => { const m = look.toon({ kind: 'stone', map, vertexColors: true }).clone(); if (m.sk) m.sk.brush = false; if (!castle) { const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `
  vec3 raw = pow( max( diffuseColor.rgb, 0.0 ), vec3( 0.4545 ) ); float hot = max( smoothstep( 0.52, 0.68, raw.r - raw.b ), smoothstep( 0.27, 0.37, raw.g - raw.r ) ); vec3 ember = diffuseColor.rgb;
  #include <color_fragment>
  totalEmissiveRadiance += ember * vColor.rgb * hot * 1.0; diffuseColor.rgb *= 1.0 - hot;`); }; m.customProgramCacheKey = function () { return k.call(this) + '|see'; }; } return m; };
      const zz = v => (v >>> 1) ^ -(v & 1), hue = Float32Array.from({ length: 256 }, (_, i) => Math.pow(Math.min(48, i) / 48, 2.2));
      for (const p of names) { const b = new Uint8Array(await (await fetch(`/__see/${p}.glb`)).arrayBuffer()), dv = new DataView(b.buffer), n0 = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n0))), V = j.bufferViews.map(v => b.subarray(28 + n0 + v.byteOffset, 28 + n0 + v.byteOffset + v.byteLength)), [P, N, U, C, I] = V, a = [0, 0, 0, 0, 0], M = mat(await tex(url[p]), p === 'castle');
        const twos = (b, o, n, k, d) => { const r = new Float32Array(n * k); for (let c = 0; c < k; c++) { let v = 0; const lo = o + c * 2 * n, hi = lo + n; for (let i = 0; i < n; i++) r[i * k + c] = (v += zz(b[lo + i] | b[hi + i] << 8)) / d[c]; } return r; };
        for (const [name, l] of Object.entries(j.nodes[0].extras.pieces)) models.set(name, l.map(([kind, n, m]) => { const g = new T.BufferGeometry(), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint16Array(m); let hi = 0;
          for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0, o = a[1] + c * n; i < n; i++) { v = (v + N[o + i]) << 24 >> 24; nor[i * 3 + c] = v / 127; } } for (let i = 0, o = a[3]; i < n * 3; i++) col[i] = hue[C[o + i]]; for (let i = 0, o = a[4]; i < m; i++) { const q = I[o + i] | I[o + m + i] << 8; idx[i] = hi - q; if (!q) hi++; }
          g.setAttribute('position', new T.BufferAttribute(twos(P, a[0], n, 3, [1024, 1024, 1024]), 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(twos(U, a[2], n, 2, [2048, 4096]), 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); a[0] += n * 6; a[1] += n * 3; a[2] += n * 4; a[3] += n * 3; a[4] += m * 2; return { g, M, kind }; })); }
      window.__see = { T, models, G: null };
    }, Object.keys(packs));
  }
  await page.setViewportSize({ width: S.w || 844, height: S.h || 390 }); await page.waitForTimeout(400);
  const png = await page.evaluate(async S => {
    const { T, models } = window.__see, { w } = window.__sky, look = w.look, scene = window.__sky.scene?.isScene ? window.__sky.scene : w.scene, see = window.__see; see.G?.removeFromParent(); const G = see.G = new T.Group(); G.userData.first = true; scene.add(G); let tri = 0; const miss = [];
    for (const o of S.put || []) { const l = models.get(o.name); if (!l) { miss.push(o.name); continue; } const q = new T.Group(); q.position.set(o.x || 0, o.y || 0, o.z || 0); q.rotation.set(o.rx || 0, o.yaw || 0, o.rz || 0, 'YXZ'); q.scale.set(...(Array.isArray(o.k) ? o.k : [o.k || 1, o.k || 1, o.k || 1])); for (const { g, M, kind } of l) { const m = new T.Mesh(g, o.clear && kind === 'glow' ? (() => { const c = M.clone(); c.onBeforeCompile = M.onBeforeCompile; c.customProgramCacheKey = M.customProgramCacheKey; if (M.sk) c.sk = M.sk; c.fog = false; return c; })() : M); m.frustumCulled = false; tri += g.index.count / 3; q.add(m); } G.add(q); }
    for (const o of S.erupt || []) { const E = (await import('/sky/echo/demon/eruption.js')).createEruption({ T, ...o }); E.update(o.t ?? 7.3, w.renderer.domElement.height, S.fov || 50); E.points.frustumCulled = false; G.add(E.points); }
    G.updateMatrixWorld(true); scene.updateMatrixWorld(true); const awake = () => G.traverse(o => { o.layers.mask = 1; o.visible = true; }); const away = []; if (S.only) for (const o of scene.children) if (o !== G && !o.isLight && /keep|dc_|herd|folk|beast|giant|you|nature|turtle|castle|decor|solid|veil|people|deco/i.test(o.name) && o.visible) { o.visible = false; away.push(o); } if (S.hide) scene.traverse(o => { if (S.hide.includes(o.name) && o.visible) { o.visible = false; away.push(o); } });
    // the same camera object as the game, for one picture
    const cam = w.camera || look.camera || window.__sky.cam?.camera || (() => { let c = null; const r = w.renderer; const f = r.render; r.render = (s, k) => { c ||= k; return f.call(r, s, k); }; look.render(0); r.render = f; return c; })(), was = [cam.position.clone(), cam.quaternion.clone(), cam.fov, cam.far];
    const shot = () => { awake(); cam.position.set(...S.eye); cam.up.set(0, 1, 0); cam.lookAt(...S.look); cam.fov = S.fov || 50; cam.far = 900; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); look.follow?.(...S.look); look.render(0); return w.renderer.domElement.toDataURL('image/png'); };
    shot(); const url = shot(); cam.position.copy(was[0]); cam.quaternion.copy(was[1]); cam.fov = was[2]; cam.far = was[3]; cam.updateProjectionMatrix(); for (const o of away) o.visible = true; return { url, tri, miss, kids: S.names ? scene.children.map(o => o.name + ':' + o.visible) : null };
  }, S);
  writeFileSync(`${out}/${S.file}.png`, Buffer.from(png.url.split(',')[1], 'base64')); console.log(S.file, 'tris', png.tri, png.miss.length ? 'MISSING ' + png.miss : '', png.kids ? png.kids.join(' ') : '');
}
await browser.close();
