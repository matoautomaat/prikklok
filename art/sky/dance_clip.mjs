// A short film of a dance with its song, from the real game, to show somebody. Nothing of it belongs in the project: give a path outside of it.
//   NODE_PATH=$(npm root -g) node art/sky/dance_clip.mjs fan /tmp/big_fan.mp4            kite or fan; needs Playwright and ffmpeg, some minutes
//   more: --dancers 1..5 (3 for kite, 5 for fan)   --size 848x392   --sharp 1.5   --seconds 20 (one round and a bit)   --still 4,29.2 a picture on those beats (all in one out.png) instead of a film
// The first dancer is the player, the others stand beside him in the page and get their places in the group pose from the same code as real friends. The clock of the page
// goes on by exactly one picture at a time, so a slow machine gives the same film; the sound is the mp3 of the game, laid under it on the beat.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DANCES } from '../../web/sky/echo/dances.js';
import { frontOf, lengthOf } from '../../web/sky/echo/dance_song.js';

const [name, out, ...more] = process.argv.slice(2), opt = (k, d) => { const i = more.indexOf('--' + k); return i < 0 ? d : more[i + 1]; }, d = DANCES[name];
if (!d?.song || !out) { console.error('node art/sky/dance_clip.mjs kite|fan out.mp4 [--dancers n] [--size WxH] [--sharp s] [--seconds s] [--still beat]'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), WEB = resolve(fileURLToPath(new URL('../../web', import.meta.url))), FPS = 30, RATE = 44100, still = opt('still'), [W, H] = opt('size', '848x392').split('x').map(Number), n = Number(opt('dancers', d.group ? 5 : 3));
const long = Number(opt('seconds', (lengthOf(d) + 2.2).toFixed(2))), dir = mkdtempSync(join(tmpdir(), 'dance-')), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, a) => { try { const p = resolve(WEB, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(WEB + sep)) throw 0; const b = readFileSync(p); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); } });
await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: Number(opt('sharp', 1.5)) })).newPage(); page.setDefaultTimeout(200000); page.on('pageerror', e => console.error('page:', e.message));
  await page.clock.install(); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?tier=low&lang=en&fresh=1&weather=clear&hour=.35&friends=1&me=clip`); await page.waitForFunction(() => window.__sky?.parts?.dance); await page.waitForTimeout(6000); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 4000));
  await page.evaluate(async ([name, n, bpm]) => {
    const s = __sky, w = s.w, { createDancer } = await import('/sky/echo/dance_body.js'), { DANCES } = await import('/sky/echo/dances.js'), css = document.createElement('style'), me = s.parts.dance.me, group = DANCES[name].group; css.textContent = '.sky :not(canvas){visibility:hidden!important} .sky canvas:not([class]){visibility:visible!important}'; document.head.append(css);
    Object.defineProperty(s.cam, 'view', { get: () => ({ dist: group ? 4.4 : 4.1, up: group ? .35 : .3 }), set() {} }); s.parts.dance.start(name); const yaw = s.p.yaw, G = { look: 'grass' }, side = group ? [[-1.35, .75], [1.35, .75], [-2.5, 1.7], [2.5, 1.7]] : [[-1.5, 1.1], [1.5, 1.1], [-2.8, 2], [2.8, 2]];
    const all = ['asami', 'bo', 'xin', 'masker'].slice(0, n - 1).map((who, i) => { const q = w.people.make('clip' + i, { who }), [a, b] = side[i], x = s.p.x + Math.cos(yaw) * a - Math.sin(yaw) * b, z = s.p.z - Math.sin(yaw) * a - Math.cos(yaw) * b; if (!q.root.parent) w.scene.add(q.root); return { id: 'q' + i, q, x, z, yaw, d: createDancer(() => me.beat * 60000 / bpm) }; }); let at = null, last = performance.now(), next = 0;
    if (group) Object.defineProperty(me, 'part', { get: () => at?.get('me'), set() {} });
    const f = () => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000), y = s.p.y; last = t; if (group && t > next) { next = t + 300; at = group([{ id: 'me', x: s.p.x, z: s.p.z, yaw: s.p.yaw }, ...all], w.camera.position); for (const o of all) o.d.part = at.get(o.id); }
      for (const o of all) { if (!o.q.look || !o.q.model) continue; o.d.set(name); w.people.pose(o.q, { ground: G, vx: 0, vy: 0, vz: 0, yaw: o.yaw, x: o.x, y, z: o.z }, o.x, y, o.z, o.yaw, dt, t / 1000, { anim: 'idle', body: o.d.body, face: o.d.face, look: o.d.look(o.x, y, o.z, o.yaw) }); } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }, [name, n, d.bpm]);
  const beat = () => page.evaluate(() => __sky.parts.dance.me.beat), go = async (ms, step = 1000 / 30) => { for (let q = Math.ceil(ms / step), i = 0; i < q; i++) await page.clock.fastForward(Math.round((i + 1) * ms / q) - Math.round(i * ms / q)); };
  const reach = async b => { let ms = (b - await beat() + 2 * d.beats) % d.beats * 60000 / d.bpm; if (ms < 2500) ms += lengthOf(d) * 1000; await page.clock.fastForward(Math.round(ms - 2400)); await go(2400, 40); }; // most of the way at once, the end in small steps: then hair, clothes and group are where they belong
  await page.waitForTimeout(5000); await go(2000, 50);
  if (still) {
    const list = still.split(',').map(Number); for (const [i, b] of list.entries()) { await reach(b); await page.screenshot({ path: join(dir, `s${i}.png`) }); console.log('beat', (await beat()).toFixed(2)); }
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', join(dir, 's%d.png'), '-vf', `tile=${Math.min(3, list.length)}x${Math.ceil(list.length / 3)}`, '-frames:v', '1', out]); console.log(out);
  }
  else {
    await reach(0); const b0 = await beat(), t0 = await page.evaluate(() => Date.now()), N = Math.round(long * FPS);
    for (let i = 0; i < N; i++) { await page.screenshot({ path: join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 }); await page.clock.fastForward(Math.round(t0 + (i + 1) * 1000 / FPS) - await page.evaluate(() => Date.now())); if (i % 60 === 0) console.log(`${i} of ${N}`); }
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', join(WEB, `sky/assets/song/${d.song}.mp3`), '-f', 's16le', '-ac', '2', '-ar', String(RATE), join(dir, 'song.raw')]); // one loop of it, from the beat of the first picture, round and round
    const raw = readFileSync(join(dir, 'song.raw')), L = raw.length >> 2, l = lengthOf(d) * RATE, from = frontOf(d, L / RATE) * RATE, M = Math.round(long * RATE), wav = Buffer.alloc(M * 4);
    for (let i = 0; i < M; i++) { const j = Math.min(L - 1, Math.round(from + (b0 / d.beats * l + i) % l)), v = Math.min(1, (M - i) / (.9 * RATE)); for (const c of [0, 2]) wav.writeInt16LE(Math.round(raw.readInt16LE(j * 4 + c) * v), i * 4 + c); } writeFileSync(join(dir, 'loop.raw'), wav);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', join(dir, 'f%04d.jpg'), '-f', 's16le', '-ar', String(RATE), '-ac', '2', '-i', join(dir, 'loop.raw'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', out]); console.log(out, long, 's, begins on beat', b0.toFixed(2));
  }
} finally { await browser.close(); server.close(); rmSync(dir, { recursive: true, force: true }); }
