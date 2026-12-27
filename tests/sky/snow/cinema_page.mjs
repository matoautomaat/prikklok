// A page with the film of the snow quest, for the tests of the cinema: the server gives pieces (206), and can hold them back or break off.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { WORDS } from '../../../web/sky/echo/snow/texts.js'; import { PLACES, SCREEN } from '../../../web/sky/echo/snow/places.js';
export const ROOT = fileURLToPath(new URL('../../../web/', import.meta.url)), wait = ms => new Promise(r => setTimeout(r, ms));
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp4: 'video/mp4' };
export function serve() {
  const S = { film: [], mode: 'good', open: new Set() }, srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x'), f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname))), type = T[f.split('.').pop()] || 'application/octet-stream'; if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } const size = fs.statSync(f).size;
    if (!f.endsWith('.mp4')) { s.writeHead(200, { 'content-type': type, 'content-length': size }); return fs.createReadStream(f).pipe(s); }
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? Math.min(size - 1, +m[2]) : size - 1; S.film.push({ range: q.headers.range, v: u.searchParams.get('v'), mode: S.mode }); if (S.mode === 'gone') return s.destroy();
    s.writeHead(m ? 206 : 200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': b - a + 1, ...(m && { 'content-range': `bytes ${a}-${b}/${size}` }) }); S.open.add(s); s.on('close', () => S.open.delete(s)); if (S.mode === 'silent') return s.flushHeaders();
    fs.createReadStream(f, { start: a, end: S.mode === 'short' ? Math.min(b, a + 900000) : b }).on('end', () => { if (S.mode === 'short') setTimeout(() => s.destroy(), 200); }).pipe(s, { end: S.mode !== 'short' });
  }); return new Promise(r => srv.listen(0, '127.0.0.1', () => r(Object.assign(S, { port: srv.address().port, end: () => { for (const s of S.open) s.destroy(); srv.close(); srv.closeAllConnections?.(); } }))));
}
export let chromium = null; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* no browser here */ }
export const SIZES = [[844, 390], [390, 844]], only = process.env.SNOW_SHOTS;
export async function game(S, [width, height], snow, lang = 'en') {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), bad = []; p.on('pageerror', e => bad.push(e.message));
  await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?place=skerry&tier=low&hour=.4&weather=clear&lang=${lang}&combat=0&snow=${snow}`); await p.waitForFunction(() => window.__sky && __sky.state === 'play' && __sky.parts.snow?.conductor, null, { timeout: 170000 });
  return { b, p, bad, near: id => p.waitForFunction(id => __sky.parts.snow.conductor.near?.id === id && __sky.parts.snow.conductor.cinema, id, { timeout: 90000 }), shot: n => only && p.screenshot({ path: `${only}/${n}_${width}.png` }), frames: () => p.evaluate(() => __sky.w.renderer.info.render.frame), v: () => p.evaluate(() => { const v = document.querySelector('.cine video'); return v && { t: v.currentTime, paused: v.paused, muted: v.muted, inline: v.playsInline, w: v.videoWidth, h: v.videoHeight, cls: v.parentNode.className }; }) };
}
export const press = (p, w) => p.waitForFunction(w => { const o = __sky.offer; if (o?.label !== w) return false; __sky.act(); return true; }, w, { timeout: 170000 }); // an animal of yours beside you may have the button first
export const before = p => p.evaluate(({ x, z, yaw }) => __sky.set(x + Math.sin(yaw) * 1.6, 1, z + Math.cos(yaw) * 1.6, yaw + Math.PI), SCREEN), playing = p => p.waitForFunction(() => { const v = document.querySelector('.cine video'); return v && v.currentTime > .4 && !v.paused; }, null, { timeout: 40000 });
export const sings = p => p.evaluate(({ x, z }) => __sky.set(x, 1, z, 3), PLACES.open).then(() => p.waitForFunction(() => __sky.parts.snow.conductor.cinema, null, { timeout: 90000 })).then(() => press(p, WORDS.b_rise[0])), story = p => p.waitForFunction(() => __sky.parts.snow.conductor.film?.on, null, { timeout: 90000 });
// Her palace stands and is really drawn (the drawing library asks each piece just before it draws it), and the lens looks at it by itself. A switch that says "visible" is no proof: once it was left out as "beside the picture"
export const stands = async (p, when) => {
  await p.waitForFunction(() => !__sky.parts.snow.conductor.film && __sky.parts.snow.conductor.solids.length > 100, null, { timeout: 90000 }); await wait(1200);
  const r = await p.evaluate(() => new Promise(ok => { const S = __sky.parts.snow.conductor, m = S.parts.castle.mesh, names = ['foot', 'front', 'roofs'], drawn = new Set(); for (const n of names) m[n].onBeforeRender = () => drawn.add(n); setTimeout(() => { for (const n of names) m[n].onBeforeRender = () => {}; const c = __sky.w.camera, d = c.getWorldDirection(c.position.clone()), H = m.front.parent.position, l = Math.hypot(H.x - c.position.x, H.z - c.position.z); ok({ drawn: [...drawn].sort().join(), towards: (d.x * (H.x - c.position.x) + d.z * (H.z - c.position.z)) / l / Math.hypot(d.x, d.z) }); }, 1500); }));
  if (r.drawn !== 'foot,front,roofs' || r.towards < .9) throw new Error(`the palace is not before you ${when}: ${JSON.stringify(r)}`);
};
