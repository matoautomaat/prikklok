// A player who climbs the three rocks with a chest on Ebbstone Coast, with a thumb on the stick and one on the jump button, and opens the chest. In the real page, tier low.
//   python3 -m http.server 8080 -d web      NODE_PATH=$(npm root -g) node tests/play/skerry_climb.mjs http://localhost:8080 <folder for the pictures>
import { createRequire } from 'node:module'; import fs from 'node:fs';
import { CLIMBS } from '../../web/sky/places/skerry_climb.js';
const { chromium } = createRequire(process.env.NODE_PATH.split(':')[0] + '/')('playwright'), [, , BASE, OUT] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(240000); let bad = 0;
p.on('pageerror', e => { bad++; console.log('PAGE', e.message); });
await p.goto(`${BASE}/sky/play.html?place=skerry&tier=low&hour=.4&weather=clear&lang=en&notales&fresh=1`); await p.waitForFunction(() => window.__sky?.state === 'play'); await p.evaluate(() => __sky.store.do('start', { species: 'bambas' })); await p.waitForTimeout(15000);
for (const { id, steps } of CLIMBS) {
  const [a, z] = steps[0], [d, e] = steps[1], l = Math.hypot(d - a, e - z), from = [a - (d - a) / l * 4, z - (e - z) / l * 4, Math.atan2(d - a, e - z)];
  await p.evaluate(([x, z, y]) => { __sky.set(x, 3, z, y); __sky.cam.yaw = y; }, from); await p.waitForTimeout(5000);
  const r = await p.evaluate(steps => new Promise(done => {
    for (const n of ['setPointerCapture', 'releasePointerCapture']) { const real = Element.prototype[n]; if (!real.mine) { const f = function (i) { if (i !== 71 && i !== 72) return real.call(this, i); }; f.mine = true; Element.prototype[n] = f; } }
    const pad = document.querySelector('.sky-pad'), jump = () => document.querySelector('.sky-tb-jump'), t0 = performance.now(), cx = 110, cy = 290; let i = 0, held = 0, jumps = 0, on = false, falls = 0, top = 0;
    const send = (e, type, id, x, y) => e.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y, isPrimary: id === 71, buttons: type === 'pointerup' ? 0 : 1 }));
    const stop = ok => { if (on) send(pad, 'pointerup', 71, cx, cy); done({ ok, jumps, falls, s: +((performance.now() - t0) / 1000).toFixed(1), at: [__sky.p.x, __sky.p.y, __sky.p.z].map(v => +v.toFixed(1)) }); };
    const frame = () => { const P = __sky.p, n = performance.now(); if (held && n - held > 90) { send(jump(), 'pointerup', 72, 790, 320); held = 0; } if (n - t0 > 45000) return stop(false);
      const [x, z, r, h] = steps[i], D = Math.hypot(x - P.x, z - P.z) || 1; if (P.ground && P.y > h - .1 && D < r * .6) { top = h; if (++i === steps.length) return stop(true); requestAnimationFrame(frame); return; }
      if (P.ground && P.y < top - .4) { falls++; i = 0; top = 0; } if (P.ground && !held && P.y < h - .3 && D < r + 1.6) { send(jump(), 'pointerdown', 72, 790, 320); held = n; jumps++; }
      const y = __sky.cam.yaw, S = Math.sin(y), C = Math.cos(y), k = D < .4 ? .3 : 1, X = (x - P.x) / D * k, Z = (z - P.z) / D * k; if (!on) { send(pad, 'pointerdown', 71, cx, cy); on = true; } send(pad, 'pointermove', 71, cx + (X * -C + Z * S) * 52, cy - (X * S + Z * C) * 52); requestAnimationFrame(frame); }; frame();
  }), steps);
  await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${id}_top.jpg`, type: 'jpeg', quality: 85 });
  const words = await p.evaluate(() => { const e = [...document.querySelectorAll('button')].filter(e => e.getClientRects().length && /^\s*Open/.test(e.textContent)).at(-1); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); if (words) await p.touchscreen.tap(...words); await p.waitForTimeout(3000); await p.screenshot({ path: `${OUT}/${id}_open.jpg`, type: 'jpeg', quality: 85 });
  const got = await p.evaluate(id => JSON.stringify(__sky.store.state).includes(id), id); if (!r.ok || !words || !got) bad++; console.log(id, JSON.stringify(r), 'button', !!words, 'kept', got);
}
await b.close(); console.log(bad ? 'NOT OK' : 'OK'); process.exitCode = bad ? 1 : 0;
