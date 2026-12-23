// node game.cjs: the real game at phone size: start as Lan, choose Xin in the menu, start again with the saved look, run, jump, glide, sit, wave
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }), p = await c.newPage(), seen = new Set(), got = [];
  p.on('console', m => { const s = m.type() + ' ' + m.text().slice(0, 260); if (/GPU stall|ReadPixels|KHR_parallel/.test(s) || seen.has(s)) return; seen.add(s); if (m.type() !== 'log') console.log('[page]', s); }); p.on('pageerror', e => console.log('[ERR]', e.message.slice(0, 300))); p.on('request', r => { if (/xin/.test(r.url())) got.push(r.url().split('/').pop()); });
  const T0 = Date.now(), go = async q => { await p.goto(`http://127.0.0.1:8157/sky/play.html?lang=nl&film=0&weather=clear&tier=medium&hour=0.4&${q}`); await p.waitForFunction(() => window.__sky && window.__sky.state === 'play', null, { timeout: 90000 }); console.log('play', Date.now() - T0); await p.waitForTimeout(1500); await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.includes('Toch zo') && b.offsetParent) b.click(); }); };
  const nap = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: 'g/' + n + '.png' });
  const part = process.argv[2] || 'menu';
  if (part === 'menu') {
    await go('at=lawn'); console.log('before', JSON.stringify(got), await p.evaluate(() => __sky.save.look.who)); await p.keyboard.press('Escape'); await nap(2500); await p.evaluate(() => document.querySelector('[data-tab=me]').click()); await nap(1500);
    await p.evaluate(() => document.querySelector('[data-look=who][data-v=xin]').click()); await nap(6000); await shot('g_menu'); console.log('asked', JSON.stringify(got)); await p.evaluate(() => document.querySelector('[data-look=palette][data-v="1"]').click()); await nap(4000); await shot('g_menu1');
    await p.keyboard.press('Escape'); await nap(3000); console.log('look', await p.evaluate(() => JSON.stringify(__sky.save.look)), await p.evaluate(() => { const l = __sky.w.people.list.get('me'); return [l.who, l.model.visible, l.isFar].join(); }));
    got.length = 0; await go('at=lawn'); await nap(1000); console.log('again', JSON.stringify(got), await p.evaluate(() => __sky.w.people.list.get('me').who)); await shot('g_back');
  } else {
    await go('at=lawn&who=xin'); await p.keyboard.down('KeyW'); await nap(2500); await shot('g_run'); await p.keyboard.press('Space'); await nap(500); await shot('g_jump'); await nap(900); await p.keyboard.up('KeyW');
    await p.evaluate(() => { const q = __sky.p; q.y += 22; q.vy = 0; q.ground = false; }); await p.keyboard.press('Space'); await nap(1500); await p.keyboard.down('Space'); await nap(900); console.log('glide', await p.evaluate(() => [__sky.p.glide, __sky.p.y.toFixed(1), __sky.w.people.list.get('me').motion.name].join())); await shot('g_glide'); await p.keyboard.up('Space'); await nap(5000); for (const k of ['sit', 'wave']) { await p.evaluate(k => __sky.w.people.play(__sky.w.people.list.get('me'), k), k); await nap(900); console.log(k, await p.evaluate(() => __sky.w.people.list.get('me').motion.name)); await shot('g_' + k); } console.log('info', await p.evaluate(() => { const r = __sky.w.renderer?.info?.render; return r ? r.calls + ' calls ' + r.triangles : ''; }));
  }
  console.log('done', Date.now() - T0); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
