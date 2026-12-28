// The small quest line on a phone held upright: every step can be read in full, in two lines at most, in English and Chinese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { QUESTS, questAt } from '../../web/sky/echo/rules/quests.js';
import { LATER, alsoSays, waits } from '../../web/sky/echo/quest.js';
const { chromium } = createRequire(import.meta.url)('playwright');
test('no step of a quest is cut off', async () => {
  const css = readFileSync(new URL('../../web/sky/echo/quest.js', import.meta.url), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1], texts = QUESTS.flatMap(q => q.steps.flatMap(s => s.text)); assert.ok(texts.length >= 12);
  const b = await chromium.launch(); try {
    for (const width of [320, 360, 390, 430]) {
      const p = await b.newPage({ viewport: { width, height: 844 } }); await p.setContent(`<style>:root{--l:14px;--t:14px;--mini:100px;--sans:system-ui,sans-serif;--serif:Georgia,"Noto Serif",serif}${css}</style><div class="sky" style="position:absolute;inset:0"></div>`);
      const cut = await p.evaluate(L => L.filter(t => { const e = document.createElement('button'); e.className = 'qu-line'; e.innerHTML = '<svg></svg><span><b>x</b><em></em></span>'; const m = e.querySelector('em'); m.textContent = t; document.querySelector('.sky').append(e); const no = m.scrollHeight > m.clientHeight + 2; e.remove(); return no; }), texts);
      assert.deepEqual(cut, [], `cut off at ${width} wide`); await p.close();
    }
  } finally { await b.close(); }
});

test('the big story waits below level 12, only before you have the key, and not in its own land', () => {
  const c = (snow, told = []) => ({ s: { started: true, tales: snow ? { snow } : {} }, now: 1e12, told: k => told.includes(k), areas: [], level: 1 }), at = (...a) => questAt(QUESTS[0], c(...a));
  assert.equal(waits(at(null), 1, 'isles'), true); assert.equal(waits(at(null), 11, 'skerry'), true); assert.equal(waits(at(null), 12, 'isles'), false); assert.equal(waits(at(null), 1, 'peak'), false, 'you went there yourself');
  assert.equal(waits(at(null, ['sn.hint']), 1, 'isles'), true, 'you have heard her and went home again'); assert.equal(waits(at(null, ['sn.hint']), 1, 'peak'), false); assert.equal(waits(at({ key: 1 }), 3, 'isles'), false); assert.equal(waits(at({ n: 1, e: 2, b: 2, until: 2e12 }), 3, 'isles'), false); assert.equal(waits(null, 1, 'isles'), false);
});
test('the line of who still waits for the big story: two lines of one row each, nothing cut off', async () => {
  const css = readFileSync(new URL('../../web/sky/echo/quest.js', import.meta.url), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1], under = QUESTS.filter(q => LATER[q.id]).flatMap(q => alsoSays(q.title)), near = ['Help out: The Scale Roof', '去帮忙：鳞屋顶', 'Meet someone new close by', 'The echo stone has a puzzle for you', "A table is free at Chen's Garden"];
  const b = await chromium.launch(); try {
    for (const [width, height] of [[320, 640], [390, 844], [667, 375], [844, 390]]) {
      const p = await b.newPage({ viewport: { width, height } }); await p.setContent(`<style>:root{--l:14px;--t:14px;--mini:100px;--sans:system-ui,sans-serif;--serif:Georgia,"Noto Serif",serif}${css}</style><div class="sky" style="position:absolute;inset:0"></div>`);
      const bad = await p.evaluate(([N, U]) => N.flatMap(n => U.map(u => { const e = document.createElement('button'); e.className = 'qu-line is-later'; e.innerHTML = '<svg></svg><span><b></b><em></em><small></small></span>'; const f = e.querySelector('b'), g = e.querySelector('em'); f.textContent = n; g.textContent = u; document.querySelector('.sky').append(e); const r = e.getBoundingClientRect(), no = f.scrollWidth > f.clientWidth + 1 || g.scrollWidth > g.clientWidth + 1 || r.height > 52 || r.right > innerWidth ? [n, u, r.width, r.height] : null; e.remove(); return no; })).filter(Boolean), [near, under]);
      assert.deepEqual(bad, [], `${width} x ${height}`); await p.close();
    }
  } finally { await b.close(); }
});
test('who opens the page of the princess has chosen her: the book says so, whoever keeps the near thing first or not', async () => {
  const was = globalThis.document; globalThis.document = { getElementById: () => ({}) }; try {
    const { createQuests } = await import('../../web/sky/echo/book_quest.js'), got = [], page = o => createQuests({ store: { state: { started: true, tales: {}, ...o }, now: () => 1e12 }, save: { told: k => k === 'qu.snow.begin', areas: [], settings: { noquest: [] } }, t: { of: l => l[0] }, hooks: { seek: id => got.push(id) } }), sheet = { querySelectorAll: () => [] };
    const a = page({}); a.open('snow'); a.after(sheet); assert.deepEqual(got, ['snow'], 'from the line'); page({}).after(sheet); assert.deepEqual(got, ['snow', 'snow'], 'from the map');
    page({ tales: { snow: { n: 1, e: 2, b: 2, until: 2e12 } } }).after(sheet); assert.equal(got.at(-1), undefined, 'she is home: nothing to look for');
  } finally { globalThis.document = was; }
});
