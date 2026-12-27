// A whole evening in Chen's Garden on real pages against the real service rules: node tests/play/orders_evening.mjs <port of snow_serve.mjs> <folder> [390x844] [minutes, 10] [pair]
// Somebody waits for a wish, cooks that dish with the keys, brings it, and again; with 'pair' a friend does the same in the same room. Then you sit at a table, and at last you leave with a plate in your hands. NODE_PATH=$(npm root -g)
import { createRequire } from 'node:module'; import { DISHES } from '../../web/sky/echo/rules/cook.js'; import { MOST, GAP } from '../../web/sky/echo/rules/orders.js';
const { chromium } = createRequire(import.meta.url)('playwright'), [port, dir, size = '390x844', minutes = '10', pair] = process.argv.slice(2), [width, height] = size.split('x').map(Number), wait = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), ctx = await b.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), errors = [], me = 't_ev' + size.replace('x', '');
let bad = 0; const ok = (v, what) => { console.log(v ? 'ok  ' : 'NOT ', what); if (!v) bad++; }, state = async n => (await fetch(`http://127.0.0.1:${port}/state?me=${n}`)).json();
async function open(name) {
  const p = await ctx.newPage(); p.who = name; p.on('pageerror', e => errors.push(name + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/400 \(Bad/.test(m.text()) && errors.push(name + ' ' + m.text())); await fetch(`http://127.0.0.1:${port}/state?me=${name}`, { method: 'POST', body: JSON.stringify({ coins: 0, orders: null }) });
  await p.goto(URL_(name)); await p.waitForFunction(() => window.__sky?.parts?.resto && __sky.store?.state, null, { timeout: 180000 }); if (pair) await p.evaluate(() => __sky.save.set({ together: true })); return p;
}
const URL_ = name => `http://127.0.0.1:${port}/sky/snow.html?me=${name}&tier=low&hour=0.8&weather=clear&lang=en`;
const stand = (p, x, z, yaw) => p.evaluate(([x, z, yaw]) => { const a = __sky.parts.resto.at; __sky.set(a.x + x, a.y + 0.35, a.z + z, yaw); }, [x, z, yaw]), O = (p, f, a) => p.evaluate(`(${f})(window.__sky.parts.resto.part('orders'),${JSON.stringify(a ?? null)},window.__sky.parts.resto)`);
const until = async (p, f, ms, a) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await O(p, f, a).catch(() => null); if (v) return v; await wait(250); } return null; }, spot = p => stand(p, -2.6, p.who === me ? 0.8 : 1.8, -1.57);
async function beside(p, seat) { for (const a of [2.4, -2.4, 1.6, -1.6, 3.1, 2.4, -2.4, 2.4, -2.4, 1.6, -1.6, 2.4]) { // a waiter may be busy there const q = await O(p, (o, s, R) => { const P = R.crowd.people.find(P => P.at?.id === s); return P && [P.x, P.z, P.yaw]; }, seat); if (!q) return false; const x = q[0] + Math.sin(q[2] + a) * 0.95, z = q[1] + Math.cos(q[2] + a) * 0.95; await stand(p, x, z, Math.atan2(q[0] - x, q[1] - z)); await wait(900); if (await O(p, (o, _, R) => R.near?.id === 'act.give')) return true; } return false; }
// one dish with the keys, as somebody who looks well; burnt: once more
async function cook(p, dish) {
  const P = await p.evaluate(async k => { const { PLACES } = await import('/sky/echo/acts/rules.js'), l = PLACES[k], P = l[0]; return [P.x, P.z, P.yaw]; }, dish); await stand(p, P[0] - Math.sin(P[2]) * 0.18, P[1] - Math.cos(P[2]) * 0.18, P[2]); await wait(700);
  return O(p, async (o, dish, R) => {
    const A = R.part('acts'); A.has = ''; A.start(dish, 0); const t0 = performance.now(), way = [, , , 'up', 'right', 'down', 'left']; let turn = 0, burnt = 0, last = null;
    while (performance.now() - t0 < 150000 && A.state) {
      await new Promise(r => setTimeout(r, 12)); const a = A.state, G = a?.G; if (!G || a.k < 1) continue; if (a.pad?.over === 'again') { if (last !== G) { last = G; burnt++; } G.key('press', false); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); continue; }
      G.key('look', true); if (G.R.phase !== 'do') continue; const q = G.R.step, s = G.R.s;
      if (q.k === 'way') G.key(way[s.l[s.n]], true); else if (q.k === 'stir') { if (s.pace < (s.lo + s.hi) / 2) G.key(way[3 + turn++ % 4], true); } else if (q.k === 'wait') { if (s.u >= s.at - 3) G.key('press', true); }
      else if (q.k === 'ring') { if (Math.abs(s.x - s.aim) < s.g * 0.8) G.key('press', true); } else if (q.k === 'pour') { if (!s.on) { if (s.q === 0) G.key('press', true); } else if (s.q >= s.line - 5) G.key('press', false); }
      else if (q.k === 'beat') { if (!s.on || s.since >= s.n * q.P - 2) G.key('press', true); } else if (q.k === 'flare') { if (s.u >= s.at - 2) G.key('press', true); } else G.key('press', true);
    }
    return { has: A.has, tier: A.dish?.tier, ticket: A.dish?.ticket, burnt, s: Math.round((performance.now() - t0) / 1000) };
  }, dish);
}
async function evening(p, end) {
  const S = { served: 0, late: 0, burnt: 0, lost: 0, most: 0, dishes: {}, tiers: [0, 0, 0, 0] }, short = p.who === me ? 'you   ' : 'friend';
  while (Date.now() < end) {
    await spot(p); const o = await until(p, o => { const q = o.open.find(q => q.id && q.mode === 'ask'); return q && { id: q.id, thing: q.thing, n: o.open.filter(q => q.id && q.mode === 'ask').length }; }, Math.max(1, end - Date.now())); if (!o) break; S.most = Math.max(S.most, o.n);
    const c = await cook(p, Object.keys(DISHES).find(k => DISHES[k].thing === o.thing)); S.burnt += c.burnt; if (!c.has) { S.lost++; console.log(short, o.thing, 'did not come out', JSON.stringify(c)); continue; }
    const seat = await until(p, (o, id) => o.open.find(q => q.id === id && q.mode === 'ask')?.seat, 4000, o.id); if (!seat || !await beside(p, seat)) { S.late++; console.log(short, o.thing, seat ? 'no place beside ' + seat : 'the wish is gone'); await O(p, (o, _, R) => { R.part('acts').has = ''; }); continue; }
    const was = (await state(p.who)).coins | 0, had = await O(p, (o, _, R) => (window.BEFORE = new Set(R.part('acts').gifts.keys()), R.part('acts').has)); await p.evaluate(() => __sky.parts.resto.near.use()); const to = await O(p, (o, _, R) => [...R.part('acts').gifts.keys()].filter(k => !BEFORE.has(k)).join() || 'nobody'); const line = await until(p, (o, s) => o.sheet.querySelector('.has-line')?.textContent, 8000), is = (await state(p.who)).coins | 0; S.served++; S.dishes[o.thing] = (S.dishes[o.thing] || 0) + 1; S.tiers[c.tier]++;
    const pay = is - was; ok(pay === c.tier + 1 && line, `${short} ${o.thing} to ${seat} after ${c.s} s, tier ${c.tier}: ${line} (${pay} coins at the service)${to === seat ? '' : ' IT WENT TO ' + to + ' with ' + had}`); await wait(4500);
  }
  return S;
}
const pages = [await open(me)]; await spot(pages[0]); if (pair) { pages.push(await open(me + 'b')); await spot(pages[1]); }
for (const p of pages) ok(await until(p, (o, _, R) => o?.inside && !__sky.w.look.isWaiting(R.crowd.group), 400000), p.who === me ? 'you are in' : 'the friend is in');
// all the time: what you brought is never changed for the plate of a waiter, and never more than two wishes
await O(pages[0], (o, _, R) => { const W = window.WATCH = { two: 0, many: 0, nobody: 0, n: 0 }; setInterval(() => { W.n++; const C = R.crowd, A = R.part('acts'); for (const [id, g] of A.gifts) { if (!g.ok || !C.dishes.get(id) || g.t < 1) continue; const d = C.dishes.get(id)[0], food = d.startsWith('mine.'); if (food) (W.mine ??= {})[id] = g; else if (W.mine?.[id] === g && g.left > 0.05) { W.two++; W.mine[id] = 0; (W.what ??= []).push(id + ' ' + g.name + ' became ' + d); } if (food) for (const q of C.servers || []) if ((q.list || [q.job]).some(j => j?.id === id && j.kind && !j.done)) W.coming = (W.coming || 0) + 1; } if (o.open.filter(q => q.id && q.mode !== 'heart').length > 2) W.many++; for (const q of o.open) if (q.P?.veil < 0.24 && !q.e.classList.contains('is-out')) W.nobody++; }, 500); });
const from = await Promise.all(pages.map(p => state(p.who))), t0 = Date.now(), res = await Promise.all(pages.map(p => evening(p, t0 + minutes * 60000))), to = await Promise.all(pages.map(p => state(p.who)));
res.forEach((S, i) => { const n = (to[i].orders.n | 0) - (from[i].orders?.n | 0); console.log(i ? 'friend' : 'you   ', JSON.stringify(S), 'coins', to[i].coins - from[i].coins); ok(S.served > 0 && S.most <= MOST, `served ${S.served} in ${minutes} minutes; at the most ${Math.ceil(minutes * 60000 / GAP) + 1} wishes can come`); });
const W = await pages[0].evaluate(() => WATCH); ok(W.n > 20 && !W.two && !W.many && !W.nobody, 'your dish stays on the table, never more than two wishes, no bubble over nobody: ' + JSON.stringify({ ...W, mine: undefined }));
// at your own table
const p = pages[0], chair = await O(p, async (o, _, R) => { const A = R.part('acts'); A.has = ''; const C = R.crowd, on = new Set(C.people.filter(q => q.at).map(q => q.at.table)), s = R.part('play').spots.find(q => q.seat?.table && !q.seat.sofa && !on.has(q.seat.table) && !C.taken(q.seat.id))?.seat; return s && [s.x + Math.cos(s.yaw) * 0.8 - Math.sin(s.yaw) * 0.35, s.z - Math.sin(s.yaw) * 0.8 - Math.cos(s.yaw) * 0.35, s.yaw]; });
if (ok(!!chair, 'a free table') , chair) { await stand(p, ...chair); await wait(1500); await O(p, (o, _, R) => R.near?.use()); ok(await until(p, (o, _, R) => !!R.part('play').seen, 60000), 'you sit at your table'); await O(p, o => { if (!o.open.length) o.wait = 0; }); await until(p, o => o.open.some(q => q.id), 50000); await wait(3000);
  const l = await O(p, o => o.open.map(q => { const r = q.e.getBoundingClientRect(); return { y: Math.round(r.y + r.height / 2), edge: q.edge, shown: +getComputedStyle(q.e).opacity > 0.05 }; })); ok(l.length && l.every(q => !q.shown || !q.edge && q.y < height * 0.45), 'no bubble over your plate: ' + JSON.stringify(l)); await p.screenshot({ path: `${dir}/ev_${size}_table.png` }); await O(p, (o, _, R) => R.near?.use()); await until(p, (o, _, R) => !R.part('play').busy, 60000); }
// away with a plate in your hands
await spot(p); await wait(1500); await O(p, (o, _, R) => { R.part('acts').has = 'tea'; }); await wait(1000); ok(await O(p, (o, _, R) => R.part('acts').has === 'tea'), 'a glass of tea in your hands'); await stand(p, 9, 1.5, 1.57); ok(await until(p, (o, _, R) => !o.inside && !o.open.length && !R.part('acts').has, 20000), 'outside: the food and the wishes are gone'); await spot(p); await wait(1500); ok(await O(p, (o, _, R) => !R.part('acts').has), 'and it does not come back');
ok(!errors.length, 'no errors ' + errors.slice(0, 5).join(' | ')); console.log('END'); await b.close(); process.exit(bad ? 1 : 0);
