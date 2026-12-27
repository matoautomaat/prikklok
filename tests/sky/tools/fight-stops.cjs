// Does the picture ever stop in a fight? Many short fights with the creatures of the castle hill, on the page as it is (nothing replaced, nothing held). The last 3 seconds are always kept;
// a stop of 3 s or more prints them: time, state, fight, what everybody does, events, memory.   NODE_PATH=$(npm root -g) node tests/sky/tools/fight-stops.cjs [web folder] [fights 60] [seconds in all 2700]
// The counter keeps the own requestAnimationFrame of the browser: a test that replaces that function to hold the picture for a photo would otherwise stop the counter as well.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '../../../web')), WANT = +(process.argv[3] || 60), END = Date.now() + (process.argv[4] || 2700) * 1000, T = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml' };
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[q.url.split('?')[0].split('.').pop()] || 'application/octet-stream' }); r.end(d); })).listen(0);
  const b = await chromium.launch(); let fights = 0, plain = 0, hurt = 0, stops = 0;
  while (fights < WANT && Date.now() < END) {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }); p.setDefaultTimeout(90000);
    p.on('pageerror', e => say('PAGEERROR', e.message)); p.on('crash', () => say('CRASH')); p.on('console', m => { const s = m.text(); if (/STOP|WATCH|AGAIN|lost/.test(s)) { say(s.slice(0, 2500)); if (/^STOP/.test(s)) stops++; } });
    await p.addInitScript(() => {
      const NAT = window.requestAnimationFrame.bind(window), D = window.__D = { ring: [], plain: 0, hurt: 0, worst: 0 }; let last = performance.now(), seen = new WeakSet(), tick = last, open = 0;
      const look = () => { const g = window.__sky, F = g?.parts?.combat?.fight; return [Math.round(performance.now()), g?.state || '-', F ? F.result || 'fight' : '-', F ? F.enemies.map(e => (e.cue ? (e.cue.plain ? 'p:' : 'r:') + e.cue.move + (e.cue.t ?? 0).toFixed(2) : e.hp > 0 ? 'up' : 'dead')).join('|') : '', F ? F.events.map(v => v.type).join('|') : '', Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6)]; };
      const f = () => { const n = performance.now(); if (D.on) D.worst = Math.max(D.worst, n - last); last = n; const F = window.__sky?.parts?.combat?.fight; if (F) { for (const e of F.enemies) if (e.cue?.plain && !seen.has(e.cue)) { seen.add(e.cue); D.plain++; } for (const v of F.events) if (v.plain && v.type === 'hurt' && !seen.has(v)) { seen.add(v); D.hurt++; } } D.ring.push(look()); while (D.ring[0][0] < n - 3000) D.ring.shift(); if (open) { console.warn('STOP is over after', Math.round(n - open)); open = 0; } NAT(f); }; NAT(f);
      setInterval(() => { const n = performance.now(), late = Math.round(n - tick - 250); tick = n; if (D.on && !open && n - last > 3000) { open = last; console.warn('STOP', Math.round(n - last), 'ms, timer late', late, document.visibilityState, 'now', JSON.stringify(look()), 'last 3 s', JSON.stringify(D.ring.slice(-40))); } }, 250);
    });
    await p.goto(`http://127.0.0.1:${srv.address().port}/sky/play.html?combat=demo&lang=en&hour=0.36&weather=clear&tier=low&fresh=1&place=castle`);
    await p.waitForFunction(() => window.__sky?.state === 'play' && __sky.parts.combat && document.querySelector('.rt-weapon')?.offsetWidth); await p.evaluate(() => { __sky.store.state.hero.level = 40; __sky.set(-80.4, -.4, -3, Math.PI); }); say('ready');
    let none = 0; while (none < 12 && fights < WANT && Date.now() < END) {
      const o = await p.evaluate(() => { const l = [...__sky.parts.wild.list.values()].filter(o => o.here && o.B && o.b && !o.bye); window.__n = (window.__n ?? -1) + 1; const o = l[window.__n % (l.length || 1)]; if (o) __sky.set(o.b.x + 1.2, o.b.y + .4, o.b.z + 1.2, Math.atan2(-1.2, -1.2)); return o && o.wild.species + ' ' + o.home.id; });
      if (!o) { none++; await p.waitForTimeout(1500); continue; } await p.waitForTimeout(500); let on = false; for (let k = 0; k < 5 && !on; k++) { await p.keyboard.press('j'); await p.waitForTimeout(500); on = await p.evaluate(() => __sky.parts.combat.fight?.enemies.some(e => !e.dummy) || false); }
      if (!on) { none++; continue; } none = 0; const s0 = await p.evaluate(() => { const F = __sky.parts.combat.fight, D = window.__D; D.on = true; for (const e of F.enemies) e.hp = e.max = Math.max(e.max, 1e6); D.a = D.plain; D.h = D.hurt; return F.enemies.length; });
      for (let k = 0; k < 24; k++) { await p.waitForTimeout(500); if (await p.evaluate(() => { const F = __sky.parts.combat.fight, D = window.__D; if (F) F.hero.hp = F.hero.max; return !F || D.hurt - D.h >= 2; })) break; }
      for (let k = 0; k < 25; k++) { if (await p.evaluate(() => { const F = __sky.parts.combat.fight; if (F) { F.hero.hp = F.hero.max; const e = F.enemies.find(e => e.hp > 0); for (const e of F.enemies) if (e.hp > 0) e.hp = 1; if (e) { const y = __sky.p; __sky.set(e.x + .9, e.y + .1, e.z + .9, Math.atan2(-1, -1)); } } return !F || !F.enemies.some(e => !e.dummy && e.hp > 0); })) break; await p.keyboard.press('j'); await p.waitForTimeout(350); }
      const r = await p.evaluate(() => { const D = window.__D, r = [D.plain - D.a, D.hurt - D.h, Math.round(D.worst), Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6), __sky.parts.combat.fight?.result || 'over']; D.worst = 0; return r; }); fights++; plain += r[0]; hurt += r[1]; say('fight', fights, o, 'foes', s0, 'strikes', r[0], 'hits', r[1], 'longest picture ms', r[2], 'MB', r[3], r[4]);
    }
    await p.close();
  }
  say('TOTAL fights', fights, 'strikes', plain, 'hits', hurt, 'STOPS', stops); await b.close(); srv.close();
})().catch(e => { console.log(e); process.exit(1); });
