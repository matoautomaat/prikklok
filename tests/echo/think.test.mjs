// The computer thinks at the stone tables and the picture goes on: measured in a browser whose page is slowed down four times, with the thread and without.   NODE_PATH=$(npm root -g) node --test tests/echo/think.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const need = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/x.js' : import.meta.url), WEB = new URL('../../web/', import.meta.url);

test('strong thinks for a while, and no picture waits for it', async t => {
  const srv = createServer(async (q, r) => { try { if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><title>t</title>'); } const b = await readFile(new URL('.' + q.url.split('?')[0], WEB)); r.setHeader('content-type', 'text/javascript'); r.end(b); } catch { r.statusCode = 404; r.end(); } }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const b = await need('playwright').chromium.launch(); t.after(async () => { await b.close(); srv.close(); });
  for (const thread of [true, false]) {
    const p = await b.newPage(); if (!thread) await p.addInitScript(() => { delete window.Worker; }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const g of ['chess', 'four']) {
      const r = await p.evaluate(async g => {
        const { createThinker } = await import('/sky/echo/tables/think.js'), G = await import(`/sky/echo/rules/${g}.js`), T = createThinker(), S = G.start(5, 2), gaps = [], took = []; await T.ask(g, structuredClone(S), S.t, 2, 5); let on = true, was = performance.now(); // the first one also brings the file
        const tick = () => { const now = performance.now(); gaps.push(now - was); was = now; if (on) requestAnimationFrame(tick); }; await new Promise(ok => requestAnimationFrame(ok)); was = performance.now(); requestAnimationFrame(tick);
        for (let i = 0; i < 14 && !S.o; i++) { const t = performance.now(), m = await T.ask(g, structuredClone(S), S.t, 2, 5); took.push(performance.now() - t); G.play(S, S.t, m); } on = false; T.stop(); return { gap: Math.max(...gaps), frames: gaps.length, most: Math.max(...took) };
      }, g);
      console.log(`# ${g}, ${thread ? 'thread' : 'no thread'}: longest picture ${r.gap.toFixed(0)} ms of ${r.frames}, longest thought ${r.most.toFixed(0)} ms`); assert.ok(r.gap < 120, `${g}: a picture of ${r.gap} ms`); assert.ok(r.most < 3000);
    }
    await p.close();
  }
});
