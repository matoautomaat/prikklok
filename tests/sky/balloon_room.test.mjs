// Who speaks never covers the quest line, the small map, the card of a quest, the name of a land or a message; and the card of a quest waits for who is speaking.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const web = f => new URL('../../web' + f, import.meta.url), read = f => readFileSync(web('/sky/' + f), 'utf8'), SIZES = [[402, 874], [360, 640], [844, 390]];
const PAGE = '<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/sky/sky.css"><body style="margin:0"><div class="sky is-touch is-playing" data-view="play" style="position:absolute;inset:0;--mini:88px"><div class="sky-hud"><div class="sky-mini" style="position:absolute;left:14px;top:10px;width:88px;height:88px"></div><p class="sky-wish"><b></b></p><div class="sky-near"><p>Vliero</p></div><p class="sky-say"><b></b></p></div></div>';
async function pages(run) {
  const s = http.createServer((q, a) => { const f = q.url.split('?')[0]; if (f === '/') { a.setHeader('content-type', 'text/html'); return a.end(PAGE); } try { a.setHeader('content-type', f.endsWith('.css') ? 'text/css' : 'text/javascript'); a.end(readFileSync(web(f))); } catch { a.statusCode = 404; a.end(); } }); await new Promise(r => s.listen(0, '127.0.0.1', r)); const b = await chromium.launch();
  try { for (const [width, height] of SIZES) { const p = await b.newPage({ viewport: { width, height } }); await p.goto(`http://127.0.0.1:${s.address().port}/`); await run(p, `${width}x${height}`); await p.close(); } } finally { await b.close(); s.close(); }
}
test('a balloon stays off everything that is to be read, wherever the head is', () => pages(async (p, size) => {
  const bad = await p.evaluate(async css => {
    const { balloonRoom } = await import('/sky/echo/tales/clear.js'), { balloonCss } = await import('/sky/echo/captain.js'), st = document.createElement('style'); st.textContent = css + '*{transition:none!important;animation:none!important}.qu-card div{opacity:1!important}'; document.head.append(st); balloonCss(document);
    const root = document.querySelector('.sky'), hud = root.firstChild, line = document.createElement('button'), e = document.createElement('div'), W = innerWidth, H = innerHeight, out = [], clamp = (x, a, b) => Math.max(a, Math.min(b, x)); line.className = 'qu-line'; line.innerHTML = '<svg></svg><span><b>A princess is lost</b><em>Look for the gate of thorns in the wood</em><small>120 m</small></span>'; hud.append(line); e.className = 'sky-cap on'; root.append(e);
    const card = document.createElement('div'); card.className = 'qu-card'; card.innerHTML = '<div><svg></svg><small>NEW QUEST</small><b>A princess is lost</b><i></i></div>'; const set = (q, on, text) => { const o = root.querySelector(q); o.classList.toggle('is-on', on); if (text) o.querySelector('b').textContent = text; };
    const states = { line() {}, map() { line.hidden = true; }, card() { line.hidden = true; root.append(card); }, wish() { card.remove(); line.hidden = false; set('.sky-wish', true, 'Someone could use some help: The Sunny Pond'); }, near() { set('.sky-wish', false); set('.sky-near', true); }, say() { set('.sky-near', false); set('.sky-say', true, 'The great ship brings you to other lands'); } };
    for (const text of ['Welcome! Hit anything you like.', "Back to your own three: Lightning row, Fire Blossom, Heaven's Shield.", '欢迎！想打哪个就打哪个。']) { e.textContent = text; line.hidden = false; set('.sky-say', false); for (const [k, go] of Object.entries(states)) { go(); const hang = balloonRoom(document, () => 0), h = e.offsetWidth / 2 + 8, t = e.offsetHeight;
      const l = ['.qu-line', '.sky-mini', '.qu-card > div', '.sky-wish.is-on', '.sky-near.is-on', '.sky-say.is-on'].map(q => root.querySelector(q)).filter(o => o && !o.hidden).map(o => [o.className || 'card', o.getBoundingClientRect()]);
      for (let x = 0; x <= W; x += 23) for (let y = 40; y < H; y += 19) { hang(e, clamp(x, h, W - h), clamp(y - 10, t + 56, H - 130), y, W); const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > W || r.bottom > H || r.top < 0) out.push([k, 'out', x, y]); for (const [n, b] of l) if (Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1) out.push([k, n, x, y]); } } }
    return [out.length, out.slice(0, 5)];
  }, read('echo/quest.js').match(/const CSS = `([\s\S]*?)`;/)[1]); assert.deepEqual(bad, [0, []], size);
}));
test('a message that comes while the card of a quest is there does not lie under it', () => pages(async (p, size) => {
  const over = await p.evaluate(css => { const st = document.createElement('style'); st.textContent = css + '*{transition:none!important;animation:none!important}'; document.head.append(st); const c = document.createElement('div'), s = document.querySelector('.sky-say'); c.className = 'qu-card'; document.querySelector('.sky').append(c); s.classList.add('is-on'); return ['A princess is lost', '有位公主不见了', 'The clock behind the waterfall stands still'].map(t => { c.innerHTML = `<div><small>NEW QUEST</small><b>${t}</b><i></i></div>`; s.lastChild.textContent = 'The great ship brings you to other lands'; const a = c.firstChild.getBoundingClientRect(), b = s.getBoundingClientRect(); return b.top < a.bottom && b.bottom > a.top; }); }, read('echo/quest.js').match(/const CSS = `([\s\S]*?)`;/)[1]); assert.deepEqual(over, [false, false, false], size);
}));
test('the card of a quest waits until nobody speaks and no message is there', () => pages(async (p, size) => {
  const seen = await p.evaluate(async () => {
    const { createQuest } = await import('/sky/echo/quest.js'), { HOME } = await import('/sky/echo/rules/quests.js'), root = document.querySelector('.sky'), told = new Set(), layer = c => { const e = document.createElement('div'); e.className = c; root.append(e); return e; };
    const q = createQuest({ ui: { root, layer }, t: Object.assign((k, v) => String(k), { lang: 'en', of: l => l[0] }), store: { state: { started: true, tales: {}, creatures: [], bag: {} }, now: () => 1.8e12 }, save: { areas: [], settings: { noquest: [] }, told: k => told.has(k), tell: k => told.add(k), set() {} }, here: HOME ?? 'isles', calm: () => true, hide: () => false }), out = [];
    const go = s => { for (let i = 0; i < s * 4; i++) q.update(.25); return q.card; }; const s = root.querySelector('.sky-say'); go(8); for (const c of ['sky-cap on', 'cs-b is-on', 'fr-b is-on', 'ht-b is-on', 'tl-b is-on']) { const e = layer(c); out.push(go(c[0] === 's' ? 3 : 2)); e.remove(); } s.classList.add('is-on'); out.push(go(1)); s.classList.remove('is-on'); out.push(go(1)); return out;
  }); assert.deepEqual(seen, [false, false, false, false, false, false, true], size);
}));
test('who talks on and on does not keep the card back: twelve seconds at most, twenty one after you became calm', () => pages(async (p, size) => {
  const at = await p.evaluate(async () => {
    const { createQuest } = await import('/sky/echo/quest.js'), root = document.querySelector('.sky'), told = new Set(), layer = c => { const e = document.createElement('div'); e.className = c; root.append(e); return e; }, out = [];
    for (const before of [0, 60]) { told.clear(); let calm = true; const q = createQuest({ ui: { root, layer }, t: Object.assign(k => String(k), { lang: 'en', of: l => l[0] }), store: { state: { started: true, tales: {}, creatures: [], bag: {} }, now: () => 1.8e12 }, save: { areas: [], settings: { noquest: [] }, told: k => told.has(k), tell: k => told.add(k), set() {} }, here: 'isles', calm: () => calm, hide: () => false }); if (before) { calm = false; for (let i = 0; i < before * 4; i++) q.update(.25); calm = true; } const e = layer('tl-b is-on'); let s = 0; while (!q.card && s < 90) { q.update(.25); s += .25; } out.push(s); e.remove(); q.dispose(); }
    return out;
  }); for (const s of at) assert.ok(s > 15 && s <= 22, `${size}: ${at}`);
}));
test('everybody with a balloon over the head uses it', () => {
  for (const f of ['captain', 'camp', 'castle', 'fair_folk', 'haunt', 'tales/talk']) { const s = read(`echo/${f}.js`); assert.match(s, /balloonRoom\(/, f); assert.match(s, /\bhang\((b\.)?e, /, f); assert.match(s, /calc\(50% \+ var\(--tail,0px\)\)/.test(s) ? /./ : /balloonCss/, f); }
});
