// The Hundred-Year Night, film 1 (web/sky/echo/rose/film1.js): it keeps its promise to the conductor, and the picture of the land comes back. The pictures themselves: art/sky/change/film.cjs
import test from 'node:test';
import assert from 'node:assert/strict';
const box = () => ({ style: {}, append() {}, addEventListener(k, f) { this[k] = f; }, remove() { this.out = true; }, get offsetWidth() { return 0; } });
const made = []; globalThis.document = { body: box(), createElement: () => { const b = box(); made.push(b); return b; } };
const { create, LONG } = await import('../../web/sky/echo/rose/film1.js'), nap = ms => new Promise(r => setTimeout(r, ms));
function game(stage) { const land = [], seen = [], w = { render: dt => land.push(dt) }, S = { warm: async () => {}, run: t => seen.push(t), draw() {}, dispose() { S.gone = (S.gone || 0) + 1; } }; const F = create({ w, X: { root: box(), t: { lang: 'zh' }, audio: null } }, { stage: stage || (async () => S) }); return { F, w, S, land, seen, own: w.render }; }
const begin = async g => { await g.F.ready; const ends = []; g.F.play(h => ends.push(h)); await nap(1000); return ends; };

test('it runs to its end, says so once, holds its last picture for two more, and gives the land back', async () => {
  const g = game(), ends = await begin(g); assert.notEqual(g.w.render, g.own); assert.equal(g.land.length, 0); for (let i = 0; i < LONG * 20 + 5 && !ends.length; i++) g.w.render(.05);
  assert.deepEqual(ends, ['end']); assert.ok(g.seen.at(-1) < LONG && g.seen.at(-1) > LONG - .1); assert.ok(g.seen.every((t, i) => !i || t >= g.seen[i - 1])); g.w.render(.05); g.w.render(.05); assert.equal(g.land.length, 0); g.w.render(.05); assert.equal(g.land.length, 1); assert.equal(g.w.render, g.own);
  g.F.stop(); assert.deepEqual(ends, ['end']); g.F.dispose(); g.F.dispose(); assert.equal(g.S.gone, 1);
});
test('skipped with the button or stopped: once "skip", and the land is there at once', async () => {
  const g = game(), ends = await begin(g); g.w.render(.05); made.filter(b => b.textContent === '跳过').at(-1).click(); assert.deepEqual(ends, ['skip']); assert.equal(g.w.render, g.own); g.F.stop(); assert.equal(ends.length, 1); g.F.dispose();
});
test('stopped while it is still going dark: the film does not begin after all', async () => {
  const g = game(); await g.F.ready; const ends = []; g.F.play(h => ends.push(h)); g.F.stop(); await nap(1000); assert.deepEqual(ends, ['skip']); assert.equal(g.w.render, g.own); g.F.dispose();
});
test('a stage that does not come, or comes too late, stops nobody', async () => {
  const g = game(async () => { throw new Error('no line'); }); await g.F.ready.catch(() => {}); const ends = []; g.F.play(h => ends.push(h)); assert.deepEqual(ends, ['end']); g.F.dispose();
  let come; const l = game(() => new Promise(r => { come = r; })); l.F.dispose(); come(l.S); await l.F.ready; assert.equal(l.S.gone, 1);
});
test('the next film begins in the same breath: after that one the land is drawn again, no still picture and nothing of this film', async () => {
  for (const gone of [false, true]) {
    const g = game(), ends = await begin(g); let drawn = 0; g.S.draw = () => { drawn++; }; for (let i = 0; i < LONG * 20 + 5 && !ends.length; i++) g.w.render(.05); drawn = 0;
    const had = g.w.render; let stage = true; g.w.render = dt => { if (!stage) had.call(g.w, dt); }; /* film 2 lays its own over it (film2.js, hold) */ g.w.render(.05); await nap(450); stage = false; g.w.render(.05); assert.equal(g.land.length, 1, 'its last part is played in the land itself');
    if (gone) g.F.dispose(); g.w.render = had; /* and gives back what it found */ if (!gone) g.F.dispose(); for (let i = 0; i < 5; i++) g.w.render(.05); assert.equal(g.land.length, 6); assert.equal(drawn, 0); assert.equal(g.w.render, g.own);
  }
});
