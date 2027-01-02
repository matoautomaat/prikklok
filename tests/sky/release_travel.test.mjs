// Sailing on a page that is older than the files of the other land: they do not fit the scripts in memory, so the ship turns back. Then the line of
// echo/release.js stands there ("The game was renewed"), not "Too much wind", and after the tap the same trip works. Without a new release it is the wind.
//   node --test tests/sky/release_travel.test.mjs        needs Playwright (NODE_PATH=$(npm root -g))
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { STAMP } from '../../web/sky/early.js';
const WEB = new URL('../../web/', import.meta.url), NEW = '0123456789ab', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html' }, WIND = 'Too much wind. It will work again soon', LINE = 'The game was renewed. Tap to get everything';
async function world(run) {
  const S = { now: STAMP, pages: 0, down: false }, { chromium } = createRequire(import.meta.url)('playwright');
  const s = createServer((q, r) => {
    let u = q.url.split('?')[0]; if (u.endsWith('.html')) S.pages++; if (u === '/sky/inapp.html') u = '/sky/play.html'; // another name than play.html: then nothing opens by itself, as in the staff app
    const f = new URL('.' + u, WEB), castle = u === '/sky/places/castle.js', book = u === '/sky/echo/book.js'; if (!existsSync(f) || statSync(f).isDirectory() || (castle || book) && S.down) { r.writeHead(404); return r.end(); }
    let b = readFileSync(f); if (/early\.js$|release\.txt$/.test(u)) b = b.toString().replaceAll(STAMP, S.now);
    if (S.now === NEW && (castle || book)) b = `import { onlyInTheNew } from '../courses.js'; void onlyInTheNew;\n${b}`; if (S.now === NEW && u === '/sky/courses.js') b = `${b}\nexport const onlyInTheNew = 1;\n`; // what every release does that adds an export
    r.writeHead(200, { 'content-type': TYPE[u.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(b);
  });
  await new Promise(r => s.listen(0, r)); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: .5 }); p.setDefaultTimeout(150000);
  await p.addInitScript(() => { window.said = []; new MutationObserver(l => { for (const m of l) { const s = (m.target.nodeType === 3 ? m.target.parentElement : m.target)?.textContent || ''; if (s.length < 400) window.said.push(s); } }).observe(document, { subtree: true, childList: true, characterData: true }); });
  const ready = () => p.waitForFunction(() => window.__sky?.state === 'play' && window.__sky.parts.travel), sail = async () => { await p.evaluate(() => { window.said.length = 0; }); await p.waitForFunction(() => { const T = window.__sky.parts.travel; if (!T.busy) T.fly('castle'); return T.busy; }); /* the ship itself comes a little after you */ }, back = () => p.waitForFunction(() => window.__sky.parts.travel && !window.__sky.parts.travel.busy), wind = () => p.evaluate(w => window.said.some(s => s.includes(w)), WIND);
  try { await p.goto(`http://127.0.0.1:${s.address().port}/sky/inapp.html?place=haunt&tier=low&lang=en&fresh=1`); await ready(); await run({ S, p, ready, sail, back, wind }); } finally { await b.close(); s.closeAllConnections?.(); s.close(); }
}
test('a new release: its line instead of the wind, and after the tap you get there', () => world(async ({ S, p, ready, sail, back, wind }) => {
  S.now = NEW; await sail(); const k = p.locator('.sky-renewed button'); await k.waitFor(); await back(); assert.equal(await k.textContent(), LINE); assert.equal(await p.evaluate(() => window.__sky.C.key), 'haunt', 'you stand where you were'); assert.equal(await wind(), false); assert.equal(S.pages, 1, 'nothing opens by itself');
  await k.click(); await p.waitForFunction(() => !window.said?.length || !document.querySelector('.sky-renewed')); await p.waitForFunction(() => window.__sky?.state === 'play' && !document.querySelector('.sky-renewed')); assert.equal(S.pages, 2); await ready(); await sail(); await p.waitForFunction(() => window.__sky?.C?.key === 'castle' && window.__sky.state === 'play'); assert.equal(S.pages, 2, 'without opening it again');
}));
test('no new release, only a file that does not come: the wind, no line, and the next time it works', () => world(async ({ S, p, sail, back, wind }) => {
  S.down = true; await sail(); await back(); await p.waitForFunction(w => window.said.some(s => s.includes(w)), WIND); assert.equal(await wind(), true); assert.equal(await p.locator('.sky-renewed').count(), 0); S.down = false; await sail(); await p.waitForFunction(() => window.__sky?.C?.key === 'castle' && window.__sky.state === 'play');
}));
test('the book, opened for the first time after a new release: the line says so, and after the tap it opens; a file that does not come: no line', () => world(async ({ S, p, ready }) => {
  const k = p.locator('.sky-renewed button'), open = () => p.evaluate(() => { window.__sky.openBook('bag'); }); await p.waitForFunction(() => window.__sky.G.full); await p.waitForTimeout(3000); /* every other part is in: what comes now is about the book */ S.down = true; await open(); await p.waitForTimeout(4000); assert.equal(await k.count(), 0); assert.equal(await p.evaluate(() => window.__sky.state), 'play'); S.down = false;
  S.now = NEW; await p.waitForTimeout(3000); assert.equal(await k.count(), 0, 'nothing else asks'); await open(); await k.waitFor({ timeout: 15000 }); assert.equal(await k.textContent(), LINE); assert.equal(S.pages, 1); await k.click(); await p.waitForFunction(() => window.__sky?.state === 'play' && !document.querySelector('.sky-renewed')); assert.equal(S.pages, 2); await ready(); await open(); await p.waitForFunction(() => window.__sky.state === 'book');
}));
test('a game left open from before the parks: every land with a park fails at its import, so you stay on the jetty', async () => {
  const { readFile, readdir } = await import('node:fs/promises'); let n = 0;
  for (const f of await readdir('web/sky/places')) { if (!f.endsWith('.js')) continue; const s = await readFile('web/sky/places/' + f, 'utf8'); if (!/lay\([^)]*'park'|^ *\['park', 'park'/m.test(s)) continue; n++; assert.match(s, /^import \{[^}]*\bPARK\b[^}]*\} from '(\.\.\/kit|\.\/discover)\.js'/m, f); }
  assert.ok(n >= 8, n + ' lands');
});
