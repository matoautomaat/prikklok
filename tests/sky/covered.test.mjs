// Squares of a wide thing that stand behind a wall (web/sky/echo/covered.js): found, left out, and back in time
import test from 'node:test'; import assert from 'node:assert/strict'; import { memory, COVER } from '../../web/sky/echo/covered.js';
const N = 40, view = Array.from({ length: N }, (_, i) => i), dist = new Float32Array(N).fill(12);
// `late` pictures pass before an answer comes; seen(i, x): is square i visible from x. -> per picture the squares that are drawn
function run(m, from, to, seen, at = () => 0, late = 2) { const way = [], out = []; for (let n = from; n < to; n++) { for (const a of way.splice(0)) if (a.n <= n) m.answer(a.q, a.s); else way.push(a); const x = at(n); m.plan(n, x, 0, 0, way.length < COVER.most, view, dist);
  const drawn = view.filter(i => !m.hidden(i, dist[i])); if (m.asking) { const q = m.sent(); way.push({ n: n + late, q, s: q.l.some(i => seen(i, x)) }); } out.push(drawn); } return out; }

test('what is hidden is found within two seconds and what is seen is always drawn', () => {
  const vis = i => i % 13 === 4, m = memory(N), l = run(m, 0, 120, vis); for (const d of l) for (const i of view) if (vis(i)) assert.ok(d.includes(i), 'square ' + i);
  const mean = l.slice(60).reduce((s, d) => s + d.length, 0) / 60; assert.ok(mean < N * .45, 'drawn on average ' + mean); assert.ok(l.slice(60).some(d => d.length <= 6), 'only what is seen');
});
test('a wall slides away: every square is back within a moment, standing still and walking', () => {
  const m = memory(N); run(m, 0, 120, () => false); assert.ok(m.left > N * .9); const l = run(m, 120, 150, () => true); assert.ok(l[COVER.hide + 4].length === N, 'standing still: ' + l.map(d => d.length));
  const k = memory(N); run(k, 0, 120, () => false); const w = run(k, 120, 150, (i, x) => x > .5, n => (n - 119) * .13); assert.ok(w[9].length === N, 'walking: ' + w.map(d => d.length));
});
test('no answer comes any more, or a leap to another place: then everything is simply drawn', () => {
  const m = memory(N); run(m, 0, 120, () => false); for (let n = 120; n < 120 + COVER.hide * 2; n++) m.plan(n, 0, 0, 0, false, view, dist); assert.equal(view.filter(i => m.hidden(i, 12)).length, 0);
  const k = memory(N); run(k, 0, 120, () => false); k.plan(120, 30, 0, 0, false, view, dist); assert.equal(view.filter(i => k.hidden(i, 12)).length, 0);
});
test('out of the door: what is far away comes back as fast as what is near, and does not blink while the answer is on its way', () => {
  const far = new Float32Array(N).fill(300), m = memory(N); run(m, 0, 120, () => false); assert.ok(m.left > N * .9); const n0 = 120, way = []; let since = -1;
  for (let n = n0; n < n0 + 40; n++) { for (const a of way.splice(0)) if (a.n <= n) m.answer(a.q, true); else way.push(a); const x = (n - n0) * .08; m.plan(n, x, 0, 0, way.length < COVER.most, view, far); const k = view.filter(i => !m.hidden(i, 300)).length; if (m.asking) way.push({ n: n + 3, q: m.sent() });
    if (x > COVER.step * 2) assert.equal(k, N, 'after ' + x.toFixed(2) + ' m'); if (since >= 0) assert.ok(k >= since, 'it blinks: ' + since + ' -> ' + k); if (x > COVER.step) since = k; }
});
test('a square at the edge of the picture: hidden as long as you stand still, there again as soon as you turn or step aside', () => { // the part outside the picture was never asked about
  const stand = () => { const m = memory(N); m.aim(0, 0, 1); for (let n = 0; n < 120; n++) { for (const i of view) m.part(i, i % 2 === 0); m.plan(n, 0, 0, 0, true, view, dist); if (m.asking) m.answer(m.sent(), false); } return m; }, back = (m, x, a) => { for (const i of view) m.part(i, i % 2 === 0); m.aim(Math.sin(a), 0, Math.cos(a)); m.plan(120, x, 0, 0, false, view, dist); return view.filter(i => !m.hidden(i, 12)); };
  assert.equal(back(stand(), 0, 0).length, 0, 'standing still'); const even = view.filter(i => i % 2 === 0); for (const [x, a] of [[0, .02], [0, -.02], [.06, 0]]) { const l = back(stand(), x, a); for (const i of even) assert.ok(l.includes(i), `square ${i} after ${x} m and ${a}`); }
});
test('what is seen from the same spot is asked less and less, and who has nothing to ask does not want a turn', () => {
  const m = memory(N), asked = []; for (let n = 0; n < 1600; n++) { const w = m.wants(n, 0, 0, 0, view); m.plan(n, 0, 0, 0, w, view, dist); assert.ok(w || !m.asking); if (m.asking) { asked.push(n); m.answer(m.sent(), true); } }
  const k = asked.filter(n => n >= 400).length / 1200; assert.ok(k < .3, 'in so many of the pictures: ' + k); assert.ok(k > 0, 'but never not at all'); // always every 45 pictures would keep it busy without a pause: 75 questions each time
});
