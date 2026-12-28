// The fight with the Uninvited in half a minute, from the real game and with its own sound: entrance, a needle that misses, one that hits, the last act, the end.
//   NODE_PATH=$(npm root -g) node art/sky/uninvited_clip.mjs out.mp4 [--size 844x390] [--sharp 1.5] [--fps 24] [--still 1]   (--still: small pictures only, every so many seconds)
// One fight, one take; what is not shown goes by unseen. The clock of the page goes on one picture at a time, and the sound is made on that same clock (an offline
// sound context that stops after every picture), so a slow machine gives the same film. Only here your life is kept up and hers is set. Needs Playwright and ffmpeg.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out, ...more] = process.argv.slice(2), opt = (k, d) => { const i = more.indexOf('--' + k); return i < 0 ? d : more[i + 1]; }; if (!out) { console.error('node art/sky/uninvited_clip.mjs out.mp4'); process.exit(1); }
const { chromium } = createRequire(import.meta.url)('playwright'), WEB = resolve(fileURLToPath(new URL('../../web', import.meta.url))), FPS = +opt('fps', 24), still = +opt('still', 0), [W, H] = opt('size', '844x390').split('x').map(Number), dir = join(tmpdir(), 'uninvited-clip-' + process.pid); mkdirSync(dir, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, a) => { try { const p = resolve(WEB, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(WEB + sep)) throw 0; const b = readFileSync(p); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); } }); await new Promise(ok => server.listen(0, '127.0.0.1', ok));

// ---- the sound: the game gets an offline context in the place of the real one; __tick(to) renders it up to that second
const EAR = ([FPS, MOST]) => {
  const Off = window.OfflineAudioContext, RATE = 44100; let c = null, stop = null, done = null;
  window.AudioContext = window.webkitAudioContext = function () {
    if (c) return c; c = new Off(2, RATE * MOST, RATE); const hold = Off.prototype.suspend.bind(c), go = Off.prototype.resume.bind(c); let state = 'running';
    Object.defineProperty(c, 'state', { get: () => state }); c.suspend = async () => {}; c.resume = async () => {}; c.close = async () => {};
    window.__tick = to => new Promise(ok => { if (to >= MOST) return ok(); hold(to).then(ok); if (!done) done = c.startRendering(); else go(); });
    window.__ear = async () => { go(); const b = await done, L = b.getChannelData(0), R = b.getChannelData(1), o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } window.__wav = new Uint8Array(o.buffer); return __wav.length; };
    window.__piece = (a, z) => { let s = ''; for (let i = a; i < z; i += 8192) s += String.fromCharCode(...__wav.subarray(i, Math.min(z, i + 8192))); return btoa(s); }; return c;
  };
};
const MOST = 400, b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: still ? 1 : +opt('sharp', 1.5) })).newPage(); p.setDefaultTimeout(240000);
p.on('pageerror', e => console.error('page:', e.message)); await p.addInitScript(EAR, [FPS, MOST]); await p.clock.install();
await p.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=haunt&tier=${opt('tier', 'high')}&lang=en&id=x&rose=boss`); await p.waitForFunction(() => window.__sky?.parts?.rose?.conductor?.parts?.boss?.body?.body, null, { polling: 500 }); await p.waitForTimeout(4000);
await p.touchscreen.tap(W / 2, 40); await p.waitForTimeout(3000); console.log('sound', await p.evaluate(() => !!window.__tick));

// ---- one picture further; shown or not
let n = 0, shots = 0, zero = 0; const cuts = []; await p.clock.pauseAt(await p.evaluate(() => Date.now() + 2000));
const F = () => p.evaluate(() => { const T = __sky.parts.combat, f = T?.fight, e = f?.primary; return f ? { r: f.result, hp: e?.hp, ph: e?.phase, id: e?.cue?.id ?? null, u: e?.cue ? e.cue.t / e.cue.duration : 0, me: f.hero.hp } : null; });
async function on(show) {
  n++; await p.clock.fastForward(Math.round(n * 1000 / FPS) - Math.round((n - 1) * 1000 / FPS)); await p.evaluate(t => window.__tick?.(t), n / FPS);
  if (show && (!still || Math.round((n - zero) % (still * FPS)) === 0)) await p.screenshot({ path: join(dir, String(still ? shots++ : cuts.reduce((a, c) => a + c.n, 0)).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 }); if (show) cuts.at(-1).n++;
}
const film = async (id, sec, each) => { cuts.push({ id, from: n / FPS, n: 0 }); zero = n + 1; for (let i = 0; i < sec * FPS; i++) { await each?.(i / FPS); await on(true); } console.log(id, sec, 's from', cuts.at(-1).from.toFixed(1), JSON.stringify(await F())); };
const until = async (f, most, each) => { for (let i = 0; i < most * FPS; i++) { const q = await F(); if (f(q)) return q; await each?.(q, i); await on(false); } throw new Error('it did not come'); };
const key = k => p.evaluate(k => { const e = document.querySelector(`[data-rt-key="${k}"]`); if (!e) return; const r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 74, pointerType: 'touch', clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; const E = Element.prototype; for (const k of ['setPointerCapture', 'releasePointerCapture']) if (!E[k].own) { const real = E[k]; E[k] = function (id) { if (id !== 74) return real.call(this, id); }; E[k].own = 1; } e.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => e.dispatchEvent(new PointerEvent('pointerup', o)), 60); }, k);
const life = (mine, hers) => p.evaluate(([m, h]) => { const f = __sky.parts.combat.fight; if (m) f.hero.hp = f.hero.max * m; if (h) f.primary.hp = Math.max(1, Math.round(f.primary.max * h)); }, [mine, hers]);
const busy = every => async (q, i) => { if (q && !q.r) await face(i % 12 ? 0 : 5); if (i % every === 0) await key('attack'); if (q && q.me < 60) await life(.9); };
const near = d => p.evaluate(d => { const f = __sky.parts.combat.fight, h = f.player, e = f.primary, x = h.x - e.x, z = h.z - e.z, l = Math.hypot(x, z) || 1; if (l > d + .6) { h.x = e.x + x / l * d; h.z = e.z + z / l * d; } }, d);

// he stands before her and the lens looks past him at her
const face = (d, off = .3) => p.evaluate(([d, off]) => { const g = __sky, f = g.parts.combat?.fight; if (!f || f.result) return; const h = f.player, e = f.primary; let x = h.x - e.x, z = h.z - e.z; const l = Math.hypot(x, z) || 1; if (d && Math.abs(l - d) > .8) { h.x = e.x + x / l * d; h.z = e.z + z / l * d; } g.cam.yaw = Math.atan2(-x, -z) + off; }, [d, off]);

// ---- the film
for (let i = 0; i < FPS; i++) await on(false);
const begun = () => p.evaluate(() => { const o = __sky.parts.rose.conductor.parts.boss; return o.body.what === 'enter' || o.fighting ? 1 : 0; });
for (let i = 0; !await begun(); i++) { if (i > 60 * FPS) throw new Error('she does not begin'); if (i % (4 * FPS) === 0) console.log(await p.evaluate(() => { const c = __sky.parts.rose.conductor, q = c.near; q?.use(); return JSON.stringify([q?.id, c.parts.boss.body.what, __sky.state, __sky.p.y]); })); if (i % 30 === 0) await p.touchscreen.tap(200, 60); await on(false); }
await film('entrance', 8.6);
await until(q => q, 30); await life(1);
await until(q => q.id === 'prick' && q.u < .25, 90, busy(14)); let went = false; await film('misses', 3, async () => { const q = await F(); if (!went && q.id === 'prick' && q.u > .78) { went = true; await key('dodge'); } });
await until(q => !q.id, 20); await life(1); await until(q => q.id === 'prick' && q.u < .25, 90, busy(14)); await film('hits', 2.8);
await life(1, .6); await until(q => q.ph === 2, 30, busy(10)); await until(q => !q.id, 20); await life(1, .27); await until(q => q.ph === 3, 40, busy(10)); await film('last act', 7, async t => { await face(0); if (Math.round(t * FPS) % 18 === 0) await key('attack'); });
await life(1, .004); await until(q => !q || q.r, 60, async (q, i) => { await near(2.6); await busy(8)(q, i); }); await p.addStyleTag({ content: '[class*="qu-"]{visibility:hidden!important}' }); /* her life was set here, so the story does not count it and its line would be wrong */ await film('end', 7);

const all = cuts.reduce((a, c) => a + c.n, 0) / FPS; console.log(cuts.map(c => c.id + ' ' + c.n).join(', '), all.toFixed(1), 's');
if (still) { const o = out.replace(/\.\w+$/, '.jpg'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(dir, '%05d.jpg'), '-vf', `scale=560:-1,tile=4x${Math.ceil(shots / 4)}`, '-frames:v', '1', o]); console.log(o); }
else {
  const size = await p.evaluate(() => __ear()), bits = []; for (let i = 0; i < size; i += 3e6) bits.push(Buffer.from(await p.evaluate(([a, z]) => __piece(a, z), [i, Math.min(size, i + 3e6)]), 'base64')); writeFileSync(join(dir, 'ear.raw'), Buffer.concat(bits));
  const f = cuts.map((c, i) => `[1:a]atrim=${c.from}:${c.from + c.n / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st=${(c.n / FPS - .12).toFixed(3)}:d=0.12[a${i}]`).join(';') + ';' + cuts.map((_, i) => `[a${i}]`).join('') + `concat=n=${cuts.length}:v=0:a=1,loudnorm=I=-18:TP=-2,afade=t=out:st=${(all - 1.2).toFixed(2)}:d=1.2[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', join(dir, 'ear.raw'), '-filter_complex', f, '-map', '0:v', '-map', '[a]', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf', '23'), '-maxrate', '1200k', '-bufsize', '2400k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]); console.log(out);
}
await b.close(); server.close(); rmSync(dir, { recursive: true });
