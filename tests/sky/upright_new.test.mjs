// The first minutes on a phone held upright: the reward of a fight stands alone, and "Jump" is only said where the button jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), file = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');
test('the quest line goes while the reward is shown; no word about jumping over a sword', async () => {
  const quest = file('echo/quest.js').match(/const CSS = `([\s\S]*?)`;/)[1], b = await chromium.launch(); try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.setContent(`<style>*{transition:none!important;animation:none!important}${['sky.css', 'combat/reward.css', 'combat/diamond.css'].map(file).join('\n')}${quest}</style><div class="sky is-touch is-upright rt-arms" data-view="play"><button class="qu-line">q</button><div class="sky-hint is-on" data-at="jump"><b>Jump</b></div><div class="sky-hint is-on" data-at="look"><b>Look</b></div><div class="rt-won">won</div></div>`);
    const see = () => p.evaluate(() => ['.qu-line', '[data-at=jump]', '[data-at=look]'].map(s => +getComputedStyle(document.querySelector(s)).opacity > .5)), set = (s, c, on) => p.evaluate(([s, c, on]) => document.querySelector(s).classList.toggle(c, on), [s, c, on]);
    assert.deepEqual(await see(), [true, true, true]);
    await set('.rt-won', 'on', true); assert.equal((await see())[0], false, 'the reward stands alone'); await set('.rt-won', 'on', false); assert.equal((await see())[0], true, 'and the line is back');
    await set('.sky', 'rt-foe', true); assert.deepEqual(await see(), [true, false, true], 'the sword is there'); await set('.sky', 'rt-foe', false); assert.deepEqual(await see(), [true, true, true]);
  } finally { await b.close(); }
});
