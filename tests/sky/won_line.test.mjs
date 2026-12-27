// "You won ..." and what stands under the small map: never two texts through each other, not while the card comes, stays or fades away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const read = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8'), css = f => read(f).match(/const CSS = `([\s\S]*?)`;/)[1].replace(/\$\{[^}]*\}/g, 'gold');
test('the quest line, Ride and the marker wait until the card of a win is gone', async () => {
  const gone = +read('combat/view_win.js').match(/classList\.replace\('on', 'is-going'\); timer = setTimeout\(hide, (\d+)\)/)[1], b = await chromium.launch(); try {
    for (const [width, height] of [[360, 740], [390, 844], [844, 390]]) {
      const p = await b.newPage({ viewport: { width, height } });
      await p.setContent(`<style>:root{--l:14px;--t:14px;--r:14px;--mini:92px;--quw:200px;--quh:53px;--sans:sans-serif;--serif:serif}${read('combat/reward.css')}${read('echo/pals.css')}</style><div class="sky" data-view="play" style="position:absolute;inset:0"><button class="qu-line">Search the mountain</button><div class="pl on by-line"><button class="pl-ride">Ride</button></div><div class="qm-layer"><div class="qm">19 m</div></div><div class="rt"><div class="rt-won" hidden><strong>You won</strong></div></div></div><style>${css('echo/quest.js')}${css('echo/quest_mark.js')}</style>`);
      const worst = await p.evaluate(async gone => {
        const q = s => document.querySelector(s), card = q('.rt-won'), op = e => (e.hidden ? 0 : +getComputedStyle(e).opacity), three = ['.qu-line', '.pl', '.qm-layer'].map(q), out = { through: 0, first: three.map(op), last: null };
        const all = async () => { for (const a of document.getAnimations()) { a.pause(); } const ends = document.getAnimations().map(a => a.effect.getComputedTiming().endTime); for (let t = 0; t <= 700; t += 10) { document.getAnimations().forEach((a, i) => { a.currentTime = Math.min(t, ends[i] - .01); }); if (card.dataset.off && t >= gone) { card.hidden = true; card.classList.remove('is-going'); } const c = op(card); for (const e of three) out.through = Math.max(out.through, Math.min(c, op(e))); if (card.hidden) break; } document.getAnimations().forEach(a => a.finish()); };
        card.hidden = false; void card.offsetWidth; card.classList.add('on'); await all(); out.there = [op(card), ...three.map(op)];
        card.dataset.off = 1; card.classList.replace('on', 'is-going'); await all(); for (const a of document.getAnimations()) a.finish(); out.last = three.map(op); return out;
      }, gone);
      assert.ok(worst.through < .12, `${width}x${height}: through each other ${worst.through}`); assert.deepEqual(worst.there, [1, 0, 0, 0]); assert.deepEqual(worst.last, worst.first); assert.ok(worst.first.every(v => v > .8)); await p.close();
    }
  } finally { await b.close(); }
});
