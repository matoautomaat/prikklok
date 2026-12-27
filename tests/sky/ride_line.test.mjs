// The button for riding never lies over the quest line, the small map or the buttons at the top right: lying and upright, with a long text, in English and Chinese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { QUESTS } from '../../web/sky/echo/rules/quests.js';
const { chromium } = createRequire(import.meta.url)('playwright'), read = f => readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8');
test('ride stands beside the quest line lying and under it upright', async () => {
  const css = read('quest.js').match(/const CSS = `([\s\S]*?)`;/)[1] + read('pals.css') + read('ride.css'), room = read('pals.js').match(/room = \(\) => \{([^}]*)\}/)[1], texts = QUESTS.flatMap(q => q.steps.flatMap(s => s.text)), b = await chromium.launch();
  try {
    for (const [width, height] of [[844, 390], [667, 375], [390, 844], [320, 640]]) for (const wish of [false, true]) {
      const p = await b.newPage({ viewport: { width, height } }); await p.setContent(`<style>:root{--l:14px;--r:14px;--t:10px;--mini:96px;--ivory:#fff;--sans:system-ui,sans-serif;--serif:Georgia,serif}*{transition:none!important;animation:none!important}${css}</style><div class="sky is-touch is-upright" data-view="play" style="position:absolute;inset:0"><i class="sky-wish${wish ? ' is-on' : ''}"></i><button class="qu-line"><svg></svg><span><b>x</b><em></em></span></button><div class="pl on"><div class="pl-main"><button class="pl-ride">Get off</button></div></div></div>`);
      const bad = await p.evaluate(([L, room, W]) => {
        const line = document.querySelector('.qu-line'), el = document.querySelector('.pl'), ride = document.querySelector('.pl-ride'), make = new Function('line', 'el', room), out = [];
        for (const t of [...L, null]) { line.hidden = !t; if (t) line.querySelector('em').textContent = t; make(line, el); const r = ride.getBoundingClientRect(), q = line.getBoundingClientRect();
          if (!r.width || t && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) out.push('over the line: ' + t); if (r.left < 110 && r.top < 100) out.push('over the map: ' + t); if (r.right > W - 14 || r.right > W - 110 && r.top < 56) out.push('at the right: ' + t); }
        return out;
      }, [texts, room, width]); assert.deepEqual(bad, [], `${width}x${height}`); await p.close();
    }
  } finally { await b.close(); }
});
test('the quest marker keeps clear of the button and of its own long words', () => {
  const s = read('quest_mark.js').match(/function measure\(\) \{.*\}/)[0], box = q => ({ '.sky-mini:not([hidden])': { right: 102, bottom: 98 }, '.qu-line:not([hidden])': { right: 224, bottom: 179 }, '.pl-ride': ride })[q]; let ride = { right: 288, bottom: 155 };
  const map = wide => new Function('win', 'root', 'e', `let W, H, box, map; ${s} measure(); return map;`)({ innerWidth: 844, innerHeight: 390 }, { querySelector: q => ({ getBoundingClientRect: () => box(q) }) }, { lastChild: { offsetWidth: wide } });
  assert.deepEqual(map(50), [328, 231]); assert.deepEqual(map(140), [364, 231]); ride = { right: 0, bottom: 0 }; assert.deepEqual(map(50), [264, 231]);
});
