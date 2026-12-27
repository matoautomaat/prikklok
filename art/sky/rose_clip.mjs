// A short walk through the Hundred-Year Night from the real game, to show somebody: the best moments one after the other, with the game's own sound under it.
//   NODE_PATH=$(npm root -g) node art/sky/rose_clip.mjs out.mp4 [--only carry,awake] [--still 2]  (a picture every so many seconds, one sheet for every scene, no film)
//   more: --dir D (pictures that are there are not made again)   --size 844x390   --sharp 1.5   --tier high   --fps 24
// The clock of the page goes on by exactly one picture at a time, so a slow machine gives the same film. Needs Playwright and ffmpeg.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out, ...more] = process.argv.slice(2), opt = (k, d) => { const i = more.indexOf('--' + k); return i < 0 ? d : more[i + 1]; }; if (!out) { console.error('node art/sky/rose_clip.mjs out.mp4'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), WEB = resolve(fileURLToPath(new URL('../../web', import.meta.url))), SOUND = join(WEB, 'sky/assets/rose'), FPS = +opt('fps', 24), still = +opt('still', 0), [W, H] = opt('size', '844x390').split('x').map(Number), dir = opt('dir', join(tmpdir(), 'rose-clip')); mkdirSync(dir, { recursive: true });

// ---- the scenes. rose: the moment of rose/try.js   before(D): on the real clock, until everything stands   roll: seconds that pass unseen   sec: seconds in the film   at: [[second, what]]
const P = Math.PI, view = (yaw, pitch, v) => D => D.run(([yaw, pitch, v]) => { const c = __sky.cam; if (yaw !== null) c.yaw = yaw; if (pitch !== null) c.pitch = pitch; if (v) Object.defineProperty(c, 'view', { configurable: true, get: () => v, set() {} }); }, [yaw, pitch, v]), key = (k, on) => D => D.p.keyboard[on ? 'down' : 'up'](k), jump = async D => { await D.p.keyboard.down('Space'); await D.pass(.12); await D.p.keyboard.up('Space'); };
const pin = yaw => D => D.run(y => Object.defineProperty(__sky.cam, 'yaw', { configurable: true, get: () => y, set() {} }), yaw), loose = D => D.run(() => { const c = __sky.cam, y = c.yaw; delete c.yaw; c.yaw = y; }); // pin: the lens looks one way, whatever he does
const lifted = async D => { await D.set(27, 0, -5.4, P); await D.nap(3); await D.act(); await D.nap(3); };
const climb = async (D, i) => { await D.p.waitForFunction(() => __sky.parts.rose.conductor.parts.dream?.climb); await D.run(() => { const d = __sky.parts.rose.conductor.parts.dream; d.start(async () => false, () => {}); }); await D.nap(5); await pin(await D.run(i => { const C = __sky.parts.rose.conductor.parts.dream.climb; if (i) C.to(i); return C.plan[i].h; }, i))(D); await D.nap(5); }; // on the piece i of the dream, looking the way it goes
const SCENES = [
  { id: 'midnight', rose: 'midnight', sec: 8, roll: 19, before: async D => { await D.set(44, .5, -14.6, P); await D.nap(3); await D.act(); await D.nap(2); await D.press('.tl-q button'); await D.set(44.9, .5, -15.3, P); await pin(P - .5)(D); await view(null, .08, { dist: 2.5, up: 1.2 })(D); } },
  { id: 'arms', rose: 'moss', sec: 5, roll: 1.2, before: async D => { await lifted(D); await D.set(20, 0, 4, -1.35); await pin(1.85)(D); await view(null, .08, { dist: 2.9, up: 1.15 })(D); }, at: [[0, key('KeyS', 1)], [4.9, key('KeyS', 0)]] },
  { id: 'carry', rose: 'moss', sec: 5, roll: 1, before: async D => { await lifted(D); await D.set(0, 0, 18.5, P); await pin(P)(D); await view(null, .14)(D); }, at: [[0, key('KeyW', 1)], [4.9, key('KeyW', 0)]] },
  { id: 'candles', rose: 'dream', sec: 6, roll: 2, before: async D => { await D.set(-8.6, .6, -8.6, 2.6); await pin(2.6)(D); await view(null, .2, { dist: 2.6, up: 1.4 })(D); await D.nap(4); }, },
  { id: 'dream', rose: 'boss', sec: 7, roll: 1.5, before: async D => { await climb(D, 0); await view(null, .1)(D); }, at: [[0, key('KeyW', 1)], [6.9, key('KeyW', 0)]] },
  { id: 'dream2', rose: 'boss', sec: 5, roll: 1.5, before: async D => { await climb(D, 11); await view(null, .02, { dist: 8.5, up: 1.6 })(D); } },
  { id: 'her', rose: 'boss', sec: 7, roll: .3, before: async D => { await D.nap(6); await D.act(); } },
  { id: 'fight', rose: 'boss', sec: 6, roll: 26, before: async D => { await D.nap(6); await D.act(); } },
  { id: 'film1', rose: 'film1', sec: 8, roll: 20 },
  { id: 'film2', rose: 'film2', sec: 14, roll: 46 },
  { id: 'awake', rose: 'awake', sec: 12, roll: 2, before: async D => { await D.set(-2, 0, 17, 3.3); await view(3.3, .16)(D); await D.nap(12); }, at: [[0, key('KeyW', 1)], [11.8, key('KeyW', 0)]] },
];
const only = opt('only')?.split(','), list = SCENES.filter(s => !only || only.includes(s.id)), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, a) => { try { const p = resolve(WEB, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(WEB + sep)) throw 0; const b = readFileSync(p); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); } }); await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), HIDE = '.sky>:not(canvas):not(.tl-layer):not([class*="film"]),.sky button,.sky-act,.sky-pad{opacity:0!important}', ff = a => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
for (const s of list) {
  const N = Math.round(s.sec * FPS), file = i => join(dir, `${s.id}_${String(i).padStart(4, '0')}.jpg`); if (!still && existsSync(file(N - 1))) { console.log(s.id, 'is there'); continue; } const t0 = Date.now();
  const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: still ? 1 : +opt('sharp', 1.5) })).newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => console.error(s.id, 'page:', e.message)); await p.clock.install();
  const D = { p, run: (f, a) => p.evaluate(f, a), nap: x => p.waitForTimeout(x * 1000), set: (...a) => p.evaluate(q => __sky.set(...q), a), act: () => p.evaluate(() => document.querySelector('.sky-act.is-on .sky-do')?.click()), press: q => p.evaluate(q => document.querySelector(q)?.click(), q) }; let own = 0; D.pass = async sec => { const to = own + sec; while (own < to - 1e-6) { const d = Math.min(1 / FPS, to - own); own += d; await p.clock.fastForward(Math.round(own * 1000) - Math.round((own - d) * 1000)); } };
  await p.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=haunt&tier=${opt('tier', 'high')}&lang=en&weather=clear&rose=${s.rose}`); await p.waitForFunction(() => window.__sky?.parts?.rose?.conductor?.her); if (/^film/.test(s.rose)) await p.waitForFunction(() => window.__sky.parts.rose.conductor.film, null, { polling: 50 }); else await p.waitForTimeout(7000);
  await s.before?.(D); await p.addStyleTag({ content: HIDE }); await p.clock.pauseAt(await p.evaluate(() => Date.now() + 3000)); own = 0; await D.pass(s.roll || 0); const at = [...s.at || []], pics = []; let i = 0; const zero = own;
  // what goes on for some pictures (a jump) runs beside the pictures: it only asks for keys, the clock is ours
  D.pass = null; const keys = []; D.pass = sec => new Promise(ok => keys.push([now + sec, ok])); let now = 0;
  for (; i < N; i++) { now = i / FPS; while (at[0]?.[0] <= now + 1e-6) at.shift()[1](D); for (const q of [...keys]) if (q[0] <= now) { keys.splice(keys.indexOf(q), 1); q[1](); } await p.evaluate(() => 0);
    if (!still || i % Math.round(still * FPS) === 0) { await p.screenshot({ path: file(i), type: 'jpeg', quality: 93 }); pics.push(file(i)); } own += 1 / FPS; await p.clock.fastForward(Math.round((zero + (i + 1) / FPS) * 1000) - Math.round((zero + i / FPS) * 1000)); }
  if (still) { const o = join(dir, `sheet_${s.id}.jpg`), c = 3; writeFileSync(join(dir, 'l.txt'), pics.map(f => `file '${f}'`).join('\n')); ff(['-f', 'concat', '-safe', '0', '-i', join(dir, 'l.txt'), '-vf', `scale=560:-1,tile=${c}x${Math.ceil(pics.length / c)}`, '-frames:v', '1', o]); console.log(o); }
  console.log(s.id, N, 'pictures', Math.round((Date.now() - t0) / 1000), 's', JSON.stringify(await p.evaluate(() => { const g = __sky, c = g.parts.rose.conductor; return { at: [g.p.x, g.p.y, g.p.z].map(v => +v.toFixed(1)), film: !!c.film, awake: c.awake, arms: !!c.night?.arms }; }))); await p.context().close();
}
await b.close(); server.close();
if (!still) {
  const X = .5, len = list.reduce((a, s) => a + s.sec, 0) - X * (list.length - 1), start = []; let t = 0; for (const s of list) { start.push(t); t += s.sec - X; }
  const v = list.map((s, i) => ['-framerate', String(FPS), '-i', join(dir, `${s.id}_%04d.jpg`)]).flat(); let f = '', last = '[0:v]'; for (let i = 1; i < list.length; i++) { f += `${last}[${i}:v]xfade=transition=fade:duration=${X}:offset=${start[i].toFixed(3)}[v${i}];`; last = `[v${i}]`; }
  const n = list.length, i2 = list.findIndex(s => s.id === 'film2'), song = i2 < 0 ? len : start[i2], from = 46; // the song of film 2 where that scene begins, on until the end; before it the music of the night
  f += `[${n}:a]atrim=0:${song + 1},afade=t=in:d=1,afade=t=out:st=${Math.max(0, song - .5)}:d=1.5,volume=.8[n];[${n + 1}:a]atrim=${from}:${from + len - song},asetpts=PTS-STARTPTS,afade=t=in:d=.8,afade=t=out:st=${Math.max(0, len - song - 2)}:d=2,adelay=${Math.round(song * 1000)}:all=1[s];[n][s]amix=inputs=2:normalize=0:duration=longest[a]`;
  ff([...v, '-stream_loop', '-1', '-i', opt('night', join(SOUND, 'wind.mp3')), '-i', join(SOUND, 'song.mp3'), '-filter_complex', f, '-map', last, '-map', '[a]', '-t', len.toFixed(2), '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]); console.log(out, len.toFixed(1), 's');
}
