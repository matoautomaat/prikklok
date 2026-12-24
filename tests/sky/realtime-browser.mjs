// Optional live smoke test. Serve web on localhost:3000 and install Playwright.
// Uses normal world loading, input and rendering. No clock or game overrides.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: process.env.SOFTWARE ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 540 } });
  page.setDefaultTimeout(240_000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
  const start = Date.now(), tier = process.env.TIER || 'low';
  await page.goto('http://127.0.0.1:3000/sky/play.html?combat=demo&lang=nl&hour=0.36&weather=clear&tier=' + tier);
  await page.waitForFunction(() => window.__sky?.G.full && document.querySelector('.rt-weapon')?.offsetWidth);
  console.log('Ready after', Date.now() - start, 'ms');
  await page.keyboard.press('j');
  await page.waitForFunction(() => window.__sky.parts.combat?.fight?.primary);
  await page.keyboard.down('1');
  await page.waitForFunction(() => {
    const f = window.__sky.parts.combat.fight;
    return f && f.primary.hp < f.primary.max && f.enemies[1].hp < f.enemies[1].max;
  });
  const sample = await page.evaluate(async () => {
    const sky = window.__sky, f = sky.parts.combat.fight;
    const intervals = [];
    let t = await new Promise(requestAnimationFrame);
    for (let i = 0; i < 12; i++) {
      const now = await new Promise(requestAnimationFrame);
      intervals.push(Math.round(now - t)); t = now;
    }
    const canvas = sky.w.renderer.domElement;
    return { tier: sky.w.tier, size: [canvas.width,canvas.height], intervals, tick: f.frame,
      enemies: f.enemies.map(q => [q.species,q.hp,q.max]), heap: performance.memory?.usedJSHeapSize };
  });
  await page.keyboard.up('1');
  console.log(JSON.stringify(sample));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__sky.parts.combat.paused);
  const tick = await page.evaluate(() => window.__sky.parts.combat.fight.frame);
  await page.keyboard.press('j');
  assert.equal(await page.evaluate(() => window.__sky.parts.combat.fight.frame), tick);
  await page.keyboard.press('Escape');
  await page.waitForFunction(n => window.__sky.parts.combat.fight.frame > n, tick);
  assert.deepEqual(errors, []);
  console.log('Lightning hit both targets. Pause and resume passed.');
} finally {
  await browser.close();
}
