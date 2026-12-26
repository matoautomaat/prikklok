// A player who does the whole snow quest with a thumb, in the real page: node tests/play/snow_play.mjs <game address> <folder for the pictures> [name=value ...]
//   size=844x390  tier=low  hour=.4  lang=en  order=her|him (who is found first)  still=1 (less movement)  me=a  steps=fight,key,climb,...  break=<step> (closes the page in the middle of it)
// First: NODE_PATH=$(npm root -g) node tests/play/snow_serve.mjs <root of a checkout> <port>
// He sees what a person sees: words, buttons, his place. Every step writes a picture, its time, what stands on the glass, page errors, draws and triangles.
// Between far places he is put near (written down as "carried"); everything else is walked, jumped and tapped.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.split(':')[0] + '/' : import.meta.url)('playwright');
const [, , BASE, OUT, ...rest] = process.argv, O = { size: '844x390', tier: 'low', hour: '.4', lang: 'en', order: 'her', still: '', me: 'a', steps: '', break: '', ...Object.fromEntries(rest.map(a => a.split(/=(.*)/s).slice(0, 2))) };
const [VW, VH] = O.size.split('x').map(Number), tall = VH > VW; fs.mkdirSync(OUT, { recursive: true });
const api = async (p, body) => (await fetch(BASE + p, body ? { method: 'POST', body: JSON.stringify(body) } : undefined)).json();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const c = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: O.still ? 'reduce' : 'no-preference', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
let p, cdp, errs = [], n = 0; const pts = new Map(), book = [], t0 = Date.now(), wait = ms => p.waitForTimeout(ms);
const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, q]) => ({ id, x: q[0], y: q[1] })) });
const down = async (id, x, y) => { pts.set(id, [x, y]); await send('touchStart'); }, move = async (id, x, y) => { pts.set(id, [x, y]); await send('touchMove'); };
const up = async id => { const q = pts.get(id); if (!q) return; pts.delete(id); await cdp.send('Input.dispatchTouchEvent', pts.size ? { type: 'touchEnd', touchPoints: [{ id, x: q[0], y: q[1] }] } : { type: 'touchEnd', touchPoints: [] }); };
const tap = async (x, y, ms = 60, id = 9) => { await down(id, x, y); await wait(ms); await up(id); };
const S = f => p.evaluate(f), snow = () => S(() => { const q = window.__sky?.store?.state?.tales?.snow; return q ? { ...q } : null; });
export async function open(place, extra = '') {
  if (p) await p.close().catch(() => {}); pts.clear(); p = await c.newPage(); p.setDefaultTimeout(240000); cdp = await c.newCDPSession(p);
  p.on('pageerror', e => errs.push('PAGE ' + e.message.slice(0, 200))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|swiftshader|AudioContext/i.test(m.text())) errs.push(m.type() + ' ' + m.text().slice(0, 200)); });
  const t = Date.now(); await p.goto(`${BASE}/sky/snow.html?me=${O.me}&tier=${O.tier}&hour=${O.hour}&lang=${O.lang}&place=${place}${extra}`); await p.waitForFunction(() => window.__sky?.state === 'play', null, { polling: 300 }); const s = Date.now() - t; await p.waitForFunction(() => window.__sky?.parts?.snow, null, { polling: 300, timeout: 150000 }).catch(() => errs.push('the snow part never came')); await wait(2500); return { ready: s, story: Date.now() - t };
}
// ---- what stands on the glass: words, buttons, and words that lie over each other or over a button
const glass = () => S(() => {
  const vis = e => { for (let q = e; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .15) return false; } return true; }, L = [];
  const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let q; while ((q = W.nextNode())) { const s = q.nodeValue.trim(), e = q.parentElement; if (!s || ['SCRIPT', 'STYLE'].includes(e.tagName) || !vis(e)) continue; const R = document.createRange(); R.selectNodeContents(q); const r = R.getBoundingClientRect(); if (r.width < 3 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue; L.push({ s: s.slice(0, 160), e, r }); }
  const B = [...document.querySelectorAll('button,.sky-tb,[role=button]')].filter(e => vis(e) && e.getClientRects().length).map(e => ({ s: (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 40), e, r: e.getBoundingClientRect() })).filter(o => o.r.width > 4 && o.r.right > 0 && o.r.bottom > 0 && o.r.left < innerWidth && o.r.top < innerHeight);
  const hit = (a, z) => { const w = Math.min(a.right, z.right) - Math.max(a.left, z.left), h = Math.min(a.bottom, z.bottom) - Math.max(a.top, z.top); return w > 3 && h > 3 && w * h > 30; }, over = [];
  L.forEach((a, i) => { for (const z of L.slice(i + 1)) if (hit(a.r, z.r) && !a.e.contains(z.e) && !z.e.contains(a.e)) over.push(`"${a.s}" / "${z.s}"`); for (const z of B) if (hit(a.r, z.r) && !z.e.contains(a.e) && !a.e.contains(z.e)) over.push(`"${a.s}" / [${z.s}]`); if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1 || a.r.top < -1) over.push(`"${a.s}" runs off the glass`); });
  return { words: L.map(o => o.s), buttons: B.map(o => o.s), over: [...new Set(over)] };
});
const me = () => S(() => { const g = __sky, P = g.p, F = g.parts?.combat?.fight; return { x: P.x, y: P.y, z: P.z, ground: !!P.ground, yaw: g.cam.yaw, state: g.state, place: g.C?.key || g.C?.id, foe: F && !F.result ? F.primary?.species || 'foe' : null, foeHp: F ? Math.round(F.primary?.hp ?? 0) : 0, hp: F ? Math.round(F.hero?.hp ?? 0) : 0, won: F?.result || null, near: g.parts?.snow?.near?.id || null }; });
export async function see(step, note = '') {
  const f = `${String(++n).padStart(2, '0')}_${step}.jpg`; await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 82 }).catch(e => errs.push('picture ' + e.message.slice(0, 80)));
  const r = await S(() => { const i = __sky.w?.renderer?.info.render, a = []; return { calls: i?.calls, tris: i?.triangles }; }), g = await glass(), m = await me(), o = { file: f, step, note, at: [m.x, m.y, m.z].map(v => +v.toFixed(1)), s: Math.round((Date.now() - t0) / 1000), ...r, ...g, snow: await snow(), errs: errs.splice(0) };
  book.push(o); fs.writeFileSync(path.join(OUT, 'book.json'), JSON.stringify(book, null, 1)); console.log(`${f}  ${o.s}s  ${o.calls}/${o.tris}  ${note}${o.over.length ? '  OVER ' + o.over.slice(0, 3).join(' | ') : ''}${o.errs.length ? '  ERR ' + o.errs.slice(0, 2).join(' | ') : ''}`); return o;
}
// ---- the thumbs
const stick = [Math.round(VW * (tall ? .2 : .13)), Math.round(VH * (tall ? .84 : .74))];
const steer = async (x, z, k = 1) => { const m = await me(), dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz) || 1, F = [Math.sin(m.yaw), Math.cos(m.yaw)], f = (dx * F[0] + dz * F[1]) / l, s = (dx * -F[1] + dz * F[0]) / l; if (!pts.has(1)) { await down(1, ...stick); await move(1, stick[0] + s * 24, stick[1] - f * 24); } await move(1, stick[0] + s * 52 * k, stick[1] - f * 52 * k); return { ...m, d: l }; };
const find = sel => p.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).at(-1); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
const jump = async (ms = 90) => { const q = await find('.sky-tb-jump'); if (q) await tap(...q, ms, 3); return !!q; };
// walk to a place; -> { ok, s, stuck: places where he hung }
export async function go(x, z, r = 1.2, { most = 60, hop = true } = {}) {
  const t = Date.now(), stuck = []; let best = 1e9, bt = t, side = 1; for (;;) { const m = await steer(x, z); if (m.d < r) { await up(1); return { ok: true, s: (Date.now() - t) / 1000, stuck }; } if (m.foe) { await up(1); return { ok: false, foe: m.foe, s: (Date.now() - t) / 1000, stuck }; }
    if (m.d < best - .4) { best = m.d; bt = Date.now(); } else if (Date.now() - bt > 2500) { stuck.push([m.x, m.z].map(v => +v.toFixed(1))); if (hop) await jump(); const a = Math.atan2(x - m.x, z - m.z) + side * 1.3; side = -side; const e = Date.now() + 900; while (Date.now() < e) await steer(m.x + Math.sin(a) * 6, m.z + Math.cos(a) * 6); best = 1e9; bt = Date.now(); }
    if (Date.now() - t > most * 1000) { await up(1); return { ok: false, s: most, at: [m.x, m.y, m.z].map(v => +v.toFixed(1)), stuck }; } }
}
export async function carry(x, z, yaw = 0, y = null) { await p.evaluate(([x, y, z, yaw]) => { const g = __sky; g.set(x, y ?? g.p.y + 30, z, yaw); g.cam.yaw = yaw; }, [x, y, z, yaw]); await wait(1800); }
// press the button a person would read; -> its words, or null when it does not come
export async function press(re, most = 15) { const t = Date.now(); while (Date.now() - t < most * 1000) { const q = await p.evaluate(s => { const R = new RegExp(s, 'i'), l = [...document.querySelectorAll('button,[role=button]')].filter(e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 4 && c.visibility !== 'hidden' && +c.opacity > .3 && R.test((e.getAttribute('aria-label') || '') + ' ' + e.textContent); }).map(e => { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return { x, y, w: Math.round(r.width), h: Math.round(r.height), s: e.textContent.trim().slice(0, 60), free: !!h && (e.contains(h) || h.contains(e)) }; }); return l.find(o => o.free) || l[0] || null; }, re.source); if (q?.free) { await tap(q.x, q.y); return q; } await wait(300); } return null; }
export const words = async re => (await glass()).words.filter(s => re.test(s));
export async function until(f, most = 30, every = 300) { const t = Date.now(); while (Date.now() - t < most * 1000) { const v = await f(); if (v) return v; await wait(every); } return null; }
// a strong hero: level 60 in good things, so that the fight is short and honest (the service plays it again)
export async function strong(root, who = O.me) { const { heroOf } = await import(root + '/web/sky/echo/rules/hero.js'), h = heroOf(null), gear = Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak'].map(k => [k, k + '6'])); gear.weapon = 'sword6'; h.level = 60; h.gear = gear; h.bag = [...new Set([...h.bag, ...Object.values(gear)])]; h.found = h.bag.slice(); h.plus = Object.fromEntries(Object.values(gear).map(k => [k, 5])); await api('/state?me=' + who, { hero: h }); }
// fight whoever is there: stay close, sword without pause, every spell that is ready; -> how it ended
export async function fight(most = 300) {
  const t = Date.now(); let last = null, i = 0, seen = 0; while (Date.now() - t < most * 1000) {
    const q = await S(() => { const g = __sky, F = g.parts.combat?.fight, f = F?.primary; if (!F) return null; const B = [...document.querySelectorAll('button')].filter(e => e.getClientRects().length && !/Pause|Book|Map|Dodge|Pet|Run|Leave/i.test(e.getAttribute('aria-label') || e.textContent)).map(e => { const r = e.getBoundingClientRect(); return { s: e.getAttribute('aria-label') || '', x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }).filter(o => o.x > innerWidth * .45 && o.y > innerHeight * .4); return { hp: Math.round(f?.hp ?? 0), me: Math.round(F.hero?.hp ?? 0), r: F.result, x: f?.x ?? f?.pos?.x ?? f?.p?.x ?? null, z: f?.z ?? f?.pos?.z ?? f?.p?.z ?? null, keys: f && Object.keys(f).slice(0, 30).join(), B }; });
    if (!q) { if (seen) break; const m = await me(), h = await S(() => { const l = __sky.parts.resto?.lair, o = l?.body?.('ashyoke')?.root?.position; return o ? [o.x, o.z] : null; }); if (h && Math.hypot(h[0] - m.x, h[1] - m.z) > 4.5) await steer(...h, .9); else await up(1); await tap(VW - 57, VH - 59, 40, 3); await wait(200); continue; }
    seen = 1; last = q; if (q.r) break; await p.evaluate(() => 0); if (q.x != null) { const m = await me(); if (Math.hypot(q.x - m.x, q.z - m.z) > 3.6) await steer(q.x, q.z, .9); else await up(1); }
    const a = q.B.filter(o => o.w > 70)[0], l = q.B.filter(o => o !== a); if (a && !pts.has(3)) await down(3, a.x, a.y); if (l.length) { const o = l[i++ % l.length]; await tap(o.x, o.y, 40, 4); } // the sword finger stays down: it strikes on by itself
    if (i % 25 === 1) console.log('   fight', Math.round((Date.now() - t) / 1000), 's', q.hp, 'me', q.me, q.x == null ? q.keys : Math.round(q.x) + ',' + Math.round(q.z));
  } await up(3); await up(1); return { s: Math.round((Date.now() - t) / 1000), last: last && { hp: last.hp, me: last.me, r: last.r } };
}
export { p as page, me, snow, glass, wait, tap, jump, steer, up, S, api, O, book, errs, OUT, find };
export const close = async () => { await b.close(); };
