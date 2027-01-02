// The sound of a phone that saves (audio.js: thrift): no convolution, as loud as before, no late notes at the slower beat, and asleep when both volumes are at nothing. NODE_PATH=$(npm root -g)
// Played into a file in memory by a real browser: this says how loud it is, not whether it is pretty. Listen for that.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', opt = { skip, timeout: 200000 };
let server, browser, page;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/sky/files.js`);
  await page.evaluate(() => { window.take = async (thrift, seconds, what, seed = 7, [place, phase, mode] = ['meadow', 'noon', 'walk']) => { // what: 'band' the music of a place with sounds over it, 'hall' only what comes back from the hall
    const { createAudio, BEAT } = await import('/sky/audio.js'), real = Math.random; let s = seed; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const c = new OfflineAudioContext(2, 48000 * seconds, 48000), made = { Convolver: 0, late: 0, notes: 0 }, conv = c.createConvolver.bind(c), src = c.createBufferSource.bind(c); c.createConvolver = () => { made.Convolver++; return conv(); };
    c.createBufferSource = () => { const q = src(), go = q.start.bind(q); q.start = (t = 0, ...a) => { made.notes++; if (t && t < c.currentTime - .002) made.late++; go(t, ...a); }; return q; };
    const A = createAudio(c, { thrift }), T = A.test; T.bake(); A.set({ sfx: 1, music: 1 }); A.resume(); T.pump(0);
    if (what === 'hall') { const b = c.createBuffer(1, 48000 * 3, 48000), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l += (Math.random() * 2 - 1 - l) * .3; d[i] = i % 24000 < 4800 ? l * .25 : 0; } const q = src(); q.buffer = b; q.connect(A.tap.wet); q.start(0); }
    else { A.sky({ phase, weather: 'clear' }); A.zone(0, place); A.music(mode); const beat = BEAT[1] / 1000; /* both, or the dice give another tune */ let n = 0; for (let t = beat; t < seconds - .1; t += beat) c.suspend(t).then(() => { T.pump(c.currentTime + .5); if (++n % 9 === 0) A.play(['jump', 'coin', 'find'][n / 9 % 3 | 0], { vol: .6 }); c.resume(); }); }
    const out = await c.startRendering(); Math.random = real; let e = 0, top = 0; for (const k of [0, 1]) for (const v of out.getChannelData(k)) { e += v * v; top = Math.max(top, Math.abs(v)); } return { ...made, dB: 10 * Math.log10(e / out.length / 2), top }; }; });
});
after(async () => { await browser?.close(); server?.close(); });

// One tune says little: its notes happen to meet the three delays or not, and that alone is half a dB up or down. So every place of the game, each with dice of its own, and the mean of them
test('as loud as the real hall over all the tunes of the game, without a convolution and without a late note', opt, async () => {
  const l = await page.evaluate(async seed => { const { AREAS } = await import('/sky/echo/music.js'), out = []; let i = 0; for (const a in AREAS) { const q = [a, ['noon', 'night', 'dusk', 'morning'][i % 4], i % 4 === 3 ? 'battle' : 'walk']; i++; out.push(['band', a, await take(false, 20, 'band', seed + i, q), await take(true, 20, 'band', seed + i, q)]); }
    for (let k = 1; k < 5; k++) out.push(['hall', 'dice ' + k, await take(false, 5, 'hall', seed + k), await take(true, 5, 'hall', seed + k)]); return out; }, +process.env.SEED || 0);
  const mean = w => { const d = l.filter(q => q[0] === w).map(q => q[3].dB - q[2].dB); console.log(w, d.map(v => v.toFixed(2)).join(' ')); return d.reduce((a, b) => a + b) / d.length; };
  for (const [w, name, a, b] of l) { assert.equal(a.Convolver, 1); assert.equal(b.Convolver, 0); assert.equal(b.late, 0, 'late notes: ' + name); assert.ok(b.top <= .97, name); assert.ok(Math.abs(a.dB - b.dB) < 2, `${name}: ${a.dB} and ${b.dB} dB`); if (w === 'band') assert.ok(b.notes > 30, 'it plays: ' + name); }
  const band = mean('band'), hall = mean('hall'); console.log('mean', band.toFixed(2), hall.toFixed(2)); assert.ok(Math.abs(band) < 1, `all together ${band} dB`); assert.ok(Math.abs(hall) < 1, `only the hall ${hall} dB`);
});
test('both volumes at nothing for two seconds: it sleeps, a touch does not wake it, a volume going up does', opt, async () => {
  const r = await page.evaluate(async () => { const C = AudioContext, all = []; window.AudioContext = function (o) { const c = new C(o); all.push(c); return c; }; const { createAudio } = await import('/sky/audio.js'), nap = ms => new Promise(r => setTimeout(r, ms)), out = [];
    for (const thrift of [true, false]) { const A = createAudio(null, { thrift }); A.unlock(); await nap(300); const c = all.at(-1), l = [c.state]; A.set({ sfx: 0, music: 0 }); await nap(1500); l.push(c.state); await nap(900); l.push(c.state); dispatchEvent(new Event('x')); document.dispatchEvent(new Event('pointerup')); A.resume(); await nap(200); l.push(c.state); A.set({ sfx: .5 }); await nap(300); l.push(c.state); A.close(); out.push(l.join()); } return out; });
  assert.deepEqual(r, ['running,running,suspended,suspended,running', 'running,running,running,running,running']);
});
