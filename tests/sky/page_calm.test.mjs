// The page over the picture: every change of it makes a phone put the whole glass together again, and that work is never in our own script time. So: nothing is written that stays the same, and what glows is not painted again for every picture. In a real browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './snow/cinema_page.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), sky = new URL('../../web/sky/', import.meta.url), text = f => readFileSync(new URL(f, sky), 'utf8'), ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], VIEW = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };

test('three ultimates wait: the button breathes, and the browser paints nothing for it', { timeout: 90000 }, async () => {
  const S = await serve(), b = await chromium.launch({ args: ARGS }); try {
    const c = await b.newContext(VIEW), p = await c.newPage(); await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?tier=low&place=nowhere`).catch(() => {});
    await p.setContent('<!doctype html><base href="/sky/"><link rel=stylesheet href="/sky/sky.css"><link rel=stylesheet href="/sky/combat/interface.css"><div class="sky is-touch is-playing rt-arms rt-live" data-view=play style="position:fixed;inset:0;--rx:120px;--ry:60px;--sx:230px;--sy:60px;--bx:150px;--by:90px;--rr:110px"></div>');
    const seen = await p.evaluate(async () => { const { createDiamond } = await import('/sky/combat/diamond.js'), root = document.querySelector('.sky'), D = createDiamond({ root, word: a => a }), F = { t: 9, frame: 9, stats: { skills: [47, 1, 48], who: 'x', family: 'sword', cdr: 0, up: {} }, hero: { dodgeCd: 0, charge: { 47: 1e5, 1: 1e5, 48: 1e5 } }, enemies: [{ hp: 9, side: 'foe' }] }; D.size(844, 390); D.begin(F); window.calmD = D; window.calmF = F; for (let i = 0; i < 3; i++) D.update(F, []); await new Promise(r => setTimeout(r, 1500)); return { full: document.querySelectorAll('.is-full[data-charges="3"]').length, run: document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName) }; });
    assert.equal(seen.full, 2); assert.equal(seen.run.filter(n => n === 'rt-burn3').length, 2, 'it does breathe');
    const cdp = await c.newCDPSession(p), ev = []; cdp.on('Tracing.dataCollected', e => ev.push(...e.value)); await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline'] } }); await p.evaluate(() => { document.querySelector('.rt-weapon').style.background = '#123'; }); await p.waitForTimeout(3000); const end = new Promise(r => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await end;
    const n = ev.filter(e => e.name === 'Paint').length / 3; assert.ok(n > 0, 'the one change we made ourselves was seen'); assert.ok(n < 5, n.toFixed(0) + ' paints a second'); // it was 153 a second
    const runs = how => p.evaluate(async how => { const r = document.querySelector('.sky'); r.className = 'sky is-touch is-playing rt-arms ' + how; await new Promise(q => setTimeout(q, 700)); return document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || a.transitionProperty); }, how);
    await p.evaluate(() => { document.querySelector('.sky').insertAdjacentHTML('beforeend', '<div class="sky-hint is-on" data-at="stick"><div class="sky-hint-in"><span class="sky-swipe"><i class="sky-i"></i></span></div></div>'); });
    const fight = await runs('rt-live'); assert.ok(fight.includes('rt-burn3') && fight.includes('rt-walk') && fight.includes('sky-up'), 'in a fight they move: ' + fight); // else the next lines prove nothing
    assert.deepEqual(await runs('rt-live rt-film'), [], 'nothing moves under the film of an ultimate'); assert.deepEqual((await runs('')).filter(n => n !== 'sky-up'), [], 'the fight is over: the hidden buttons stand still');
    // saving the battery: star and glow go along with our picture, so the glass itself rests in between
    assert.deepEqual((await runs('rt-live is-saving')).filter(n => n !== 'sky-up'), [], 'the browser moves nothing by itself');
    const at = () => p.evaluate(() => document.getAnimations().filter(a => /rt-walk|rt-burn3/.test(a.animationName)).map(a => a.currentTime)), was = await at(); await p.evaluate(async () => { for (let i = 0; i < 5; i++) { calmD.update(calmF, []); await new Promise(r => setTimeout(r, 33)); } }); const now = await at();
    assert.ok(was.length >= 4 && now.length === was.length && now.every((t, i) => t - was[i] > 90 && t - was[i] < 1000), 'but they do move, as fast as before: ' + was + ' > ' + now);
    await p.evaluate(() => document.querySelector('.sky-hint').classList.remove('is-on')); assert.deepEqual(await runs(''), [], 'the hint has gone: its hand stands still');
  } finally { await b.close(); S.end(); }
});
test('standing still: the buttons are not written again, and the page hardly changes', { timeout: 200000 }, async () => {
  const S = await serve(), b = await chromium.launch({ args: ARGS }); try {
    const c = await b.newContext(VIEW), p = await c.newPage(), url = `http://127.0.0.1:${S.port}/sky/play.html?place=haunt&tier=low&me=v&hour=.4&weather=clear&lang=en`, ready = () => p.waitForFunction(() => window.__sky?.state === 'play', null, { timeout: 90000 }); await p.goto(url); await ready(); await p.evaluate(() => __sky.store.do('start', { species: 'porsela' })); await p.goto(url); await ready();
    await p.waitForSelector('.rt-diamond', { state: 'attached', timeout: 60000 }); await p.evaluate(() => { __sky.w.sharpness(.2); __sky.w.sharpness = () => {}; __sky.set(9.5, 0, 11, Math.PI); }); await p.waitForTimeout(9000);
    const r = await p.evaluate(async () => { const n = {}; let pics = 0, on = true; const o = new MutationObserver(l => { for (const m of l) { const e = m.target.nodeType === 3 ? m.target.parentElement : m.target, k = (e?.getAttribute?.('class') || e?.nodeName || '').split(' ')[0]; n[k] = (n[k] || 0) + 1; } }); o.observe(document.querySelector('.sky'), { subtree: true, childList: true, attributes: true, characterData: true }); const f = () => { pics++; if (on) requestAnimationFrame(f); }; f(); await new Promise(q => setTimeout(q, 8000)); on = false; o.disconnect(); return { n, pics, all: Object.values(n).reduce((a, v) => a + v, 0) }; });
    const saver = v => p.evaluate(async v => { __sky.save.set({ saver: v }); await new Promise(q => setTimeout(q, 600)); return document.querySelector('.sky').classList.contains('is-saving'); }, v); assert.equal(await saver(true), true); assert.equal(await saver(false), false, 'the switch in the book reaches the buttons');
    assert.ok(r.pics > 30, 'pictures: ' + r.pics); assert.ok((r.n['rt-diamond'] || 0) <= 4, 'the five buttons: ' + r.n['rt-diamond'] + ' in ' + r.pics + ' pictures'); /* an animal that comes or goes is a real change; it was once for every picture */ assert.ok(r.all / 8 < 6 && r.all / r.pics < .4, `${(r.all / 8).toFixed(1)} changes a second, ${(r.all / r.pics).toFixed(2)} a picture ${JSON.stringify(r.n)}`); // it was more than one for every picture
  } finally { await b.close(); S.end(); }
});
test('no blur of what lies behind over the moving picture, and no shadow that breathes for ever in the world', () => {
  for (const f of ['sky.css', 'combat/interface.css', 'combat/diamond.css', ...readdirSync(new URL('echo', sky)).filter(f => f.endsWith('.js')).map(f => 'echo/' + f)]) assert.doesNotMatch(text(f), /backdrop-?filter\s*:/i, f);
  const d = text('combat/diamond.css'); for (const m of d.matchAll(/animation(?:-name)?:\s*(rt-\w+)[^;}]*infinite/g)) if (m[1] !== 'rt-told') assert.doesNotMatch(d.slice(d.indexOf(`@keyframes ${m[1]} `)).split('} }')[0], /shadow|filter|background/, m[1]); // rt-told: only while a new player is being told about that button
});
