// The small quest line on a phone held upright: every step can be read in full, in two lines at most, in English and Chinese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { QUESTS } from '../../web/sky/echo/rules/quests.js';
const { chromium } = createRequire(import.meta.url)('playwright');
test('no step of a quest is cut off', async () => {
  const css = readFileSync(new URL('../../web/sky/echo/quest.js', import.meta.url), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1], texts = QUESTS.flatMap(q => q.steps.flatMap(s => s.text)); assert.ok(texts.length >= 12);
  const b = await chromium.launch(); try {
    for (const width of [320, 360, 390, 430]) {
      const p = await b.newPage({ viewport: { width, height: 844 } }); await p.setContent(`<style>:root{--l:14px;--t:14px;--mini:100px;--sans:system-ui,sans-serif;--serif:Georgia,"Noto Serif",serif}${css}</style><div class="sky" style="position:absolute;inset:0"></div>`);
      const cut = await p.evaluate(L => L.filter(t => { const e = document.createElement('div'); e.className = 'qu-line'; e.innerHTML = '<button class="qu-main"><svg></svg><span><b>x</b><em></em></span></button><button class="qu-fold"><svg></svg></button>'; /* with the arrow that folds it */ const m = e.querySelector('em'); m.textContent = t; document.querySelector('.sky').append(e); const no = m.scrollHeight > m.clientHeight + 2; e.remove(); return no; }), texts);
      assert.deepEqual(cut, [], `cut off at ${width} wide`); await p.close();
    }
  } finally { await b.close(); }
});
