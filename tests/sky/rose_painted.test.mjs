// The painted film in the place of the page's own film 2 (rose/painted.js): with a stand-in for the video, so without a browser. In the real page: tests/play/rose_play.mjs steps=painted
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const el = () => { const l = {}, e = { style: {}, kids: {}, l, removed: false, addEventListener(k, f) { (l[k] ||= []).push(f); }, fire(k) { for (const f of l[k] || []) f({}); }, append() { }, prepend(v) { v.isConnected = true; e.v = v; }, remove() { e.removed = true; if (e.v) e.v.isConnected = false; }, querySelector: k => (e.kids[k] ||= el()), setAttribute() { }, removeAttribute() { e.src = ''; } }; return e; };
const taps = {}; let video, boxes, plays, refuse; const seconds = s => new Promise(r => setTimeout(r, s * 1000));
globalThis.document = { hidden: false, body: el(), addEventListener() { }, removeEventListener() { }, createElement(k) { const e = el(); if (k === 'video') { video = e; Object.assign(e, { currentTime: 0, duration: 75, volume: 1, ended: false, muted: false, paused: true, load() { }, pause() { e.paused = true; }, play() { plays.push(e.muted); if (refuse && !e.muted) return Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })); e.paused = false; return Promise.resolve(); } }); } else boxes.push(e); return e; } };
globalThis.addEventListener = (k, f) => { (taps[k] ||= new Set()).add(f); }; globalThis.removeEventListener = (k, f) => taps[k]?.delete(f); globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const { create, MELT, PATIENCE, BEGINS, BACK, AGAIN } = await import('../../web/sky/echo/rose/painted.js'), { LINES } = await import('../../web/sky/echo/rose/wood_cuts.js'), { SHOWN, PAINTED } = await import('../../web/sky/echo/rose/run.js');
function stand({ page = true } = {}) {
  boxes = []; plays = []; refuse = false; const G = { awake: [], sung: [], done: [], page: [], drawn: () => 'land' }, w = { render: G.drawn, renderer: { getClearAlpha: () => 0, getClearColor: c => c, setRenderTarget() { }, setClearColor(c) { G.shade ??= c; }, clear() { G.clears = (G.clears | 0) + 1; } } }, K = { w, THREE: { Color: class { getHexString() { return '000000'; } } }, X: { t: k => k }, part: k => (k === 'forest' ? { setAwake: q => G.awake.push(q) } : { waltz: (on, o) => G.sung.push([on, o?.from]) }) };
  const own = { ready: Promise.resolve(), T: 0, create: () => own, play(f, o) { G.page.push(o.from); own.end = f; }, stop() { own.end?.('skip'); own.end = null; }, update() { }, late() { }, dispose() { G.gone = true; } };
  const P = create(K, 'film/x.mp4', async () => { if (!page) throw new Error('not here'); return own; }); return { P, G, w, own, v: video, play: first => P.play(h => G.done.push(h), { first }), run(s, moves = true) { for (let i = 0; i < s * 10; i++) { if (moves) video.currentTime += .1; P.update(.1); } } };
}
test('it plays to its end: the words are the page\'s, the land rests under it and is awake before it melts', async () => {
  const W = stand(); W.play(true); assert.equal(boxes.at(-1).kids.button.removed, true, 'the first time there is no way out'); assert.notEqual(W.w.render, W.G.drawn, 'nobody draws the land'); W.w.render(.1); assert.equal(W.G.clears, 1); assert.ok(parseInt(W.G.shade.slice(1), 16) > 0x030303, 'never all black: watch.js would build the game again'); W.run(LINES[0][0] + 1); assert.equal(boxes.at(-1).kids.b.textContent, LINES[0][2]); assert.equal(boxes.at(-1).kids.i.textContent, LINES[0][3]);
  W.run(75 - W.v.currentTime - .4); assert.equal(W.G.awake.at(-1), 1); assert.equal(W.w.render, W.G.drawn); assert.deepEqual(W.G.done, [], 'never under the singing'); W.v.ended = true; W.run(.2); assert.deepEqual(W.G.done, ['end']); W.P.dispose(); assert.deepEqual(W.G.done, ['end'], 'once'); assert.equal(boxes.at(-1).removed, false, 'it still melts'); await seconds(MELT + .4); assert.ok(boxes.at(-1).removed); assert.equal(W.v.src, '', 'its memory is free'); assert.deepEqual(W.G.page, []);
});
test('later you may skip it, and you may leave in the middle', async () => {
  const W = stand(); W.play(false); W.run(5); boxes.at(-1).kids.button.fire('click'); assert.deepEqual(W.G.done, ['skip']); assert.equal(W.w.render, W.G.drawn); assert.equal(W.G.awake.at(-1), 1); W.P.dispose();
  const Q = stand(); Q.play(false); Q.run(5); Q.P.dispose(); assert.deepEqual(Q.G.done, ['skip']); assert.equal(Q.w.render, Q.G.drawn);
});
test('no film, no first picture, or the line gone on the way: the page\'s own film takes over, once', async () => {
  { const W = stand(); W.v.fire('error'); W.play(true); await seconds(.05); assert.deepEqual(W.G.page, [0]); assert.equal(W.w.render, W.G.drawn, 'it draws by itself'); W.own.end('end'); assert.deepEqual(W.G.done, ['end']); W.P.dispose(); assert.ok(W.G.gone); assert.deepEqual(W.G.done, ['end']); }
  { const W = stand(); W.play(true); W.run(BEGINS + .5, false); await seconds(.05); assert.deepEqual(W.G.page, [0]); W.P.stop(); assert.deepEqual(W.G.done, ['skip']); W.P.dispose(); }
  { const W = stand(); W.play(true); W.run(20); W.run(PATIENCE + .5, false); await seconds(.05); assert.ok(Math.abs(W.G.page[0] - 20) < .2, 'from the same second: ' + W.G.page[0]); W.P.dispose(); }
  { const W = stand({ page: false }); W.play(true); W.v.fire('error'); await seconds(.05); assert.deepEqual(W.G.done, ['end'], 'nothing at all: the story goes on'); W.P.dispose(); }
  { const W = stand(); W.v.src = ''; W.v.fire('error'); W.run(AGAIN + 1, false); assert.match(W.v.src, /film\/x\.mp4/, 'broken on the way home: asked for again'); W.play(true); W.run(2); assert.deepEqual(W.G.page, []); W.P.dispose(); }
  assert.ok(BACK < 40);
});
test('a tap while it waits gives it its sound; without a finger it runs silent and the game sings', async () => {
  const W = stand(); assert.equal([...taps.click].length, 1); [...taps.click][0](); assert.deepEqual(plays, [false]); assert.ok(W.v.paused); assert.equal(taps.click.size, 0); W.P.dispose();
  const Q = stand(); refuse = true; Q.play(false); await seconds(.05); assert.deepEqual(plays, [false, true]); assert.deepEqual(Q.G.sung, [[true, 0]]); Q.P.stop(); assert.deepEqual(Q.G.sung.at(-1), [false, undefined]); assert.deepEqual(Q.G.page, []); Q.P.dispose(); assert.equal(taps.click.size, 0);
});
test('its file is in the list with its version and small enough, or it is switched off', async () => {
  const { FILES } = await import('../../web/sky/files.js'); for (const k in PAINTED) { assert.ok(k in SHOWN); if (!PAINTED[k]) continue; assert.ok(FILES[PAINTED[k]], PAINTED[k]); const b = fs.readFileSync(new URL('../../web/sky/assets/' + PAINTED[k], import.meta.url)); assert.ok(b.length <= 8 * 1024 * 1024, 'at most 8 MB'); assert.ok(b.indexOf('moov') < b.indexOf('mdat'), 'its header comes first'); }
});
