// THE PARTY PLAZA - pictures of its models in the running park: the game's own light, ground and materials. Nothing of the game is changed.
//   python3 -m http.server 8080 -d web &      NODE_PATH=$(npm root -g) node art/sky/party_shots.mjs <list.json> <out folder> [--packs folder] [--tier low] [--hour .5] [--scale 1]
// list: [{ file, put: [[name, x, y, z, yaw, scale]], eye: [x, y, z], look: [x, y, z], fov, w, h, only: true }]     only: without the rest of the park
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), A = process.argv.slice(2), opt = (n, d) => (A.includes(n) ? A[A.indexOf(n) + 1] : d), list = JSON.parse(readFileSync(A[0], 'utf8')), out = A[1], tier = opt('--tier', 'medium'), from = opt('--packs', 'web/sky/assets'), packs = readdirSync(from).filter(f => /^party_\w+\.pack$/.test(f)).map(f => f.slice(0, -5));
mkdirSync(out, { recursive: true }); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: +opt('--scale', '1') });
page.on('pageerror', e => console.log('page:', e.message)); for (const p of packs) await page.route(`**/${p}.pack*`, r => r.fulfill({ body: readFileSync(`${from}/${p}.pack`), contentType: 'application/octet-stream' }));
await page.goto(`http://localhost:8080/sky/play.html?place=park&tier=${tier}&fresh=1&lang=en&combat=0&hour=${opt('--hour', '.45')}&weather=clear`); await page.waitForFunction(() => window.__sky?.w?.look && window.__sky.state, null, { timeout: 180000 });
await page.evaluate(() => window.__sky.set(0, 0, 40, Math.PI)); await page.waitForTimeout(9000);
for (const S of [list[0], ...list]) { // the first one twice: the game is still making its materials
  await page.setViewportSize({ width: S.w || 844, height: S.h || 390 }); await page.waitForTimeout(300);
  const r = await page.evaluate(async ({ S, packs, low }) => {
    const g = window.__sky, { w } = g, look = w.look, parts = w.pieces || g.pieces || g.parts, see = window.__see ||= { ok: Promise.all(packs.map(p => parts.add(p, {}, false))) }; await see.ok; see.G?.removeFromParent();
    const scene = g.scene?.isScene ? g.scene : w.scene, first = parts.make((S.put || [])[0]?.[0] || 'bush'), Group = first.constructor, G = see.G = new Group(); G.userData.first = true; let tri = 0; const kinds = new Set(), miss = [];
    for (const [n, x, y, z, yaw = 0, k = 1] of S.put || []) { const name = low && parts.has(n + '_lo') ? n + '_lo' : n; if (!parts.has(name)) { miss.push(name); continue; } const o = parts.make(name); o.position.set(x, y, z); o.rotation.y = yaw; o.scale.set(...(Array.isArray(k) ? k : [k, k, k])); o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; tri += m.geometry.index.count / 3; kinds.add(m.name); } }); G.add(o); }
    scene.add(G); G.updateMatrixWorld(true); const away = []; if (S.only) for (const o of scene.children) if (o !== G && !o.isLight && o.visible && !/sky|cloud|sun|star/i.test(o.name)) { o.visible = false; away.push(o); }
    const cam = w.camera || look.camera || g.cam?.camera || (() => { let c = null; const r = w.renderer, f = r.render; r.render = (s, k) => { c ||= k; return f.call(r, s, k); }; look.render(0); r.render = f; return c; })(), was = [cam.position.clone(), cam.quaternion.clone(), cam.fov];
    const shot = () => { G.traverse(o => { o.layers.mask = 1; o.visible = true; }); // the game hides what is new until its materials are made
      cam.position.set(...S.eye); cam.up.set(0, 1, 0); cam.lookAt(...S.look); cam.fov = S.fov || 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); look.follow?.(...S.look); look.render(0); return w.renderer.domElement.toDataURL('image/png'); }; shot(); await new Promise(r => setTimeout(r, 900)); shot(); const url = shot(); cam.position.copy(was[0]); cam.quaternion.copy(was[1]); cam.fov = was[2]; cam.updateProjectionMatrix(); for (const o of away) o.visible = true; return { url, tri, kinds: [...kinds], miss };
  }, { S, packs, low: tier === 'low' });
  writeFileSync(`${out}/${S.file}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(S.file, 'triangles', r.tri, r.kinds.join(' '), r.miss.length ? 'MISSING ' + r.miss : '');
}
await browser.close();
