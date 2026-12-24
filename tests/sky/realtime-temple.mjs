// Fixed-clock Playwright regression for the close pillar, dodge and rapid combo.
// Serve web on localhost:3000. Use realtime-browser.mjs for an unmodified live run.
// Optional SHOTS directory gets the actual gameplay canvas at key frames.
// Add REEL=1 for all 222 frames, ZOOM=1.38 for a closer look at the animation.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const { CHROME, SOFTWARE, TIER = 'low', SHOTS, REEL, ZOOM } = process.env;
const samples = [70, 125, 137, 141, 176, 179, 185, 192, 195, 205, 210, 214, 220, 227, 233, 242, 245, 263];
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME || undefined,
  args: SOFTWARE ? ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', err => { errors.push(err.message); console.error(err.message); });
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
  page.setDefaultTimeout(180_000);
  // Only the test page receives a clock hook. Step the live game, including its
  // real input polling, rig and camera. Omit rasterisation between requested frames.
  await page.route('**/sky/main.js', async route => {
    const response = await route.fetch();
    let code = await response.text();
    function patch(before, after) {
      assert.ok(code.includes(before), 'update test clock hook for ' + before);
      code = code.replace(before, after);
    }
    patch('function frame(ms) {', 'function frame(ms) { if (window.advanceTemple) { raf = win.requestAnimationFrame(frame); return; }');
    patch('w.render(dt);', 'if (window.rasterTemple) w.render(dt); else w.camera.updateMatrixWorld();');
    patch('eye.tick(), 1500', 'void 0, 1500');
    patch('eye.drawn(real,', 'void (real,');
    if (SOFTWARE) {
      patch('await w.warm();', '');
      patch('await parts.beasts.warm?.(w.scene, w.camera);', '');
    }
    patch('G.full = true;', `G.full = true;
      window.advanceTemple = render => {
        step(); real += DT; acc = DT;
        window.rasterTemple = render; draw(DT); acc = 0;
      };`);
    await route.fulfill({ contentType: 'text/javascript', body: code });
  });
  await page.goto('http://127.0.0.1:3000/sky/play.html?combat=raijin&fresh=1&lang=nl&hour=0.36&weather=clear&tier=' + TIER);
  console.log('Waiting for island assets');
  await page.waitForFunction(() => window.advanceTemple && window.__sky?.G.full);
  const ready = await page.evaluate(() => {
    for (let i = 0; i < 49; i++) window.advanceTemple(false);
    const { p, state, parts } = window.__sky;
    return [p.x, p.y, p.z, !!p.ground, state, parts.combat.challenge()?.id];
  });
  console.log('Entering temple', ready);
  // The runner may still be settling on the floor when assets finish loading.
  await page.waitForFunction(() => {
    if (document.querySelector('.rt-weapon')?.offsetWidth) return true;
    window.advanceTemple(false);
    return false;
  }, null, { timeout: 15_000 });
  await page.locator('.rt-weapon').tap({ timeout: 10_000 });
  await page.waitForFunction(() => window.__sky.parts.combat.fight);
  console.log('Encounter started');
  await page.evaluate(zoom => {
    const { w } = window.__sky;
    if (zoom) {
      const render = w.render;
      w.render = dt => { w.camera.zoom = zoom; w.camera.updateProjectionMatrix(); render(dt); };
    }
    window.advanceTemple(false);
    window.templeLog = [];
  }, Number(ZOOM) || 0);
  let frame = 0;
  async function go(to) {
    while (frame < to) {
      const capture = SHOTS && REEL && frame >= 58;
      const next = capture ? frame + 1 : Math.min(to, SHOTS && REEL ? 58 : samples.find(t => t > frame) ?? to);
      const render = !!capture || samples.includes(next);
      const data = await page.evaluate(({ count, render, save }) => {
        const { parts, w } = window.__sky;
        for (let i = 1; i <= count; i++) {
          window.advanceTemple(render && i === count);
          const f = parts.combat.fight;
          for (const e of f.events)
            window.templeLog.push([f.frame, e.type, e.element, e.combo, e.heavy, e.skill, e.name, e.shape?.move, e.amount]);
        }
        if (save) return w.renderer.domElement.toDataURL('image/jpeg', .974).split(',')[1];
      }, { count: next - frame, render, save: !!(SHOTS && render) });
      if (data) await writeFile(join(SHOTS, String(REEL ? next - 59 : next).padStart(4, '0') + '.jpg'), Buffer.from(data, 'base64'));
      frame = next;
      if (frame % 60 === 0 || frame === 137) console.log('Tick', frame);
    }
  }
  const tap = k => page.locator('[data-rt-key=' + k + ']').tap();
  await go(130); await tap('dodge'); await go(139);
  await page.keyboard.down('w'); await go(173); await page.keyboard.up('w');
  for (const end of [183, 196, 224]) { await tap('attack'); await go(end); }
  await tap('dodge'); await go(226); await page.keyboard.down('1');
  await go(280); await page.keyboard.up('1');
  const list = await page.evaluate(() => window.templeLog);
  if (SHOTS) await writeFile(join(SHOTS, 'events.json'), JSON.stringify({ list }));
  const ticks = (type, combo = false) => list.filter(e => e[1] === type && (!combo || e[3])).map(e => e[0]);
  assert.deepEqual(errors, []);
  assert.deepEqual(ticks('perfect'), [137]);
  assert.deepEqual(ticks('hit', true), [177, 192, 210]);
  assert.deepEqual(ticks('dodge'), [131, 225]);
  assert.deepEqual(ticks('cast'), [236]);
  assert.deepEqual(ticks('arc'), [242]);
  console.log(TIER, 'Raijin perfect dodge, three cuts, dodge into lightning passed.');
} finally {
  await browser.close();
}
