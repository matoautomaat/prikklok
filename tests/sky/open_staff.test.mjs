// The staff app opens the game itself: import('./sky/main.js') and start(), not by way of open.js (web/app.js, openSky). Its later files are asked for again there too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
const WEB = new URL('../../web/', import.meta.url), TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp', mp3: 'audio/mpeg' };
test('started as the staff app does, with files refused: it still plays, with its creatures', async () => {
  const app = readFileSync(new URL('app.js', WEB), 'utf8'), policy = JSON.parse(readFileSync(new URL('vercel.json', WEB), 'utf8')).headers[0].headers[0].value;
  assert.match(app, /import\('\.\/sky\/early\.js'\)\.then\(m => m\.early\(\{ id: S\.me\.id \}\)\)/); assert.match(app, /Promise\.all\(\[import\('\.\/sky\/main\.js'\), skyStyles\(\)\]\)/); // the way below is still the way of the app
  const { chromium } = createRequire(import.meta.url)('playwright'), left = { '/sky/places/isles.js': 2, '/sky/people.js': 1, '/sky/echo/beasts.js': 2, '/sky/echo/wild.js': 2, '/sky/assets/base.pack': 2 }, no = { ...left }, asked = {}; let shut = false;
  const s = createServer((q, r) => { const u = q.url.split('?')[0], f = new URL('.' + u, WEB); asked[u] = (asked[u] || 0) + 1; const deny = no[u] > 0 ? no[u]-- : shut && u === '/sky/main.js'; if (deny) { r.writeHead(403, { 'content-type': 'text/html' }); return r.end('no'); }
    const page = u === '/staff.html'; if (!page && !existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[u.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', 'content-security-policy': policy }); r.end(page ? '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><body>the staff app</body></html>' : readFileSync(f)); });
  await new Promise(r => s.listen(0, r)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async p => { await p.goto(`http://127.0.0.1:${s.address().port}/staff.html`); return p.evaluate(async () => {
    const root = document.createElement('div'); root.id = 'sky-root'; document.body.append(root); import('/sky/early.js').then(m => m.early({ id: 'one' })).catch(() => {});
    const css = new Promise(res => document.head.append(Object.assign(document.createElement('link'), { id: 'sky-css', rel: 'stylesheet', href: 'sky/sky.css', onload: res, onerror: res })));
    try { const [m] = await Promise.all([import('/sky/main.js'), css]); window.game = await m.start({ root, lang: 'en', me: { id: 'one' }, onExit() {}, opts: { combat: 'wild', tier: 'low' } }); return 'started'; } catch (e) { root.remove(); return 'the message of the app: ' + e.message; } }); };
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: .5 }); p.setDefaultTimeout(120000); assert.equal(await open(p), 'started');
    await p.waitForFunction(() => window.game.debug?.state === 'play' && window.game.debug.parts.beasts); for (const u in left) if (u !== '/sky/echo/wild.js') assert.ok(asked[u] > left[u], `${u}: refused ${left[u]} times, asked ${asked[u]}`);
    await p.close(); shut = true; const q = await b.newPage(); assert.match(await open(q), /the message of the app: Failed to fetch/); assert.equal(await q.locator('#sky-root').count(), 0, 'the start script itself refused: back to the app at once, nothing hangs');
  } finally { await b.close(); s.closeAllConnections?.(); s.close(); }
});
