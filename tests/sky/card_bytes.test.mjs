// What goes to the graphics card in every picture: only what is drawn, and only what is another than before. (Measure: tests/sky/tools/card-weight.cjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
globalThis.fetch = async () => { throw new Error('no pictures here'); };
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') && /folk_draw/.test(c.parentURL) ? { url: 'data:text/javascript,' + encodeURIComponent("import { readFileSync } from 'node:fs'; export const bytes = async u => readFileSync(new URL(u)), picture = async () => ({ width: 4, height: 4 }), once = () => {}, sheet = u => ({ url: u, q: 1 });"), shortCircuit: true } : n(s, c); }`));

test('people: only the rows of who is drawn go to the card, packed together, and everybody keeps their own bones', async () => {
  const { createDrawing, ROW } = await import('../../web/sky/echo/folk_draw.js'), camera = new T.PerspectiveCamera(57, 2, .1, 300), look = { tier: 'low', shades: new Set(), toon: () => new T.MeshLambertMaterial() }, D = await createDrawing({ w: { look, camera }, look, kinds: ['visitor0', 'princess'] }), W = ROW * 4;
  const sk = D.lot('visitor0').meshes[0][0].skeleton, make = n => Array.from({ length: n }, (_, i) => { const slot = D.slot(); D.rows.fill(slot + 1, slot * W, (slot + 1) * W); return { kindKey: i % 5 ? 'visitor0' : 'princess', d: 3 + i, on: true, seen: true, shown: 1, slot }; }); let all = make(12);
  // what the card would do: the first time it makes the room, and after every sending three calls onUpdate
  let card = null, sent = 0; const picture = (l = all) => { D.frame(l, null); draw(); }, draw = () => { const t0 = sk.boneTexture, v = t0.version; sk.update(); const t = sk.boneTexture, i = t.image; if (card?.t !== t) { card = { t, h: i.height, d: new Float32Array(i.height * W) }; } else if (t.version === v) { sent = 0; return; } assert.ok(i.height <= card.h, 'never more than there is room for'); card.d.set(i.data.subarray(0, i.height * W)); sent = i.height; t.onUpdate?.(t); };
  const right = l => { for (const k of ['visitor0', 'princess']) for (const [o, way, g] of D.lot(k).meshes) { if (!o.visible && way !== 'shade') continue; const L = D.lot(k)[way]; assert.equal(g.instanceCount, L.length); L.forEach((slot, i) => { const row = g.attributes.aSlot.array[i]; assert.equal(card.d[row * W], slot + 1, `${k} ${way}`); assert.equal(card.d[row * W + W - 1], slot + 1); }); } };
  picture(); assert.equal(sent, 16, 'first the whole picture'); right(); picture(); assert.equal(sent, 12); right();
  all.forEach((a, i) => { a.seen = i === 3 || i === 10; a.d = 30; }); picture(); assert.equal(sent, 2, 'who is not seen stays at home'); right(); all.forEach((a, i) => { a.seen = i > 6; }); picture(); assert.equal(sent, 5); right();
  const a = all[8]; D.rows.fill(99, a.slot * W, (a.slot + 1) * W); D.touch(); draw(); assert.ok([...Array(5)].some((_, i) => card.d[i * W] === 99), 'moved after the others were drawn (carry.js)'); D.rows.fill(a.slot + 1, a.slot * W, (a.slot + 1) * W);
  all = [...all, ...make(9)]; picture(); assert.equal(sent, 32, 'more people than there was room for: a new picture, whole'); right(); picture(); assert.equal(sent, 14); right();
  all.forEach(q => { q.seen = false; q.d = 200; }); picture(); assert.equal(sent, 0, 'nobody: nothing'); all[0].seen = true; picture(); assert.equal(sent, 1); right(); sk.boneTexture.dispose(); card = null; draw(); assert.equal(sent, 32, 'taken from the card: whole again'); D.dispose();
});

test('plants and rocks: put in the same place again, nothing is sent', async () => {
  const { createHerds } = await import('../../web/sky/herd.js'), H = createHerds(new T.Group(), { dress: m => m.clone(), holed: m => m.clone() }), ball = new T.SphereGeometry(1, 32, 24), P = H.add([{ geometry: (ball.deleteAttribute('uv'), ball), material: new T.MeshLambertMaterial() }], 2), at = x => new T.Matrix4().makeTranslation(x, .1, 1 / 3); P.set(0, at(.7)); P.set(1, at(2)); H.finish();
  const t = P.near[0].b.near._matricesTexture, far = { e: { x: 0, y: 0, z: 9 }, me: { x: 0, y: 0, z: 0 }, seen: () => true, T: { tiny: 0, far: 1, near: 0, sees: 99 }, open: false }, f = () => { const v = t.version; H.cull(far); return t.version - v; }; f(); assert.equal(f(), 0); P.set(0, at(.7)); P.set(1, at(2)); assert.equal(f(), 0); P.set(0, at(.71)); assert.equal(f(), 1); assert.ok(Math.abs(t.image.data[12] - .71) < 1e-6); assert.equal(f(), 0); H.dispose();
});

test('the map of light: the same lamps handed in again are no new map; a lamp that goes on, moves or comes is', async () => {
  const { createLook } = await import('../../web/sky/look.js'), renderer = { shadowMap: {}, debug: {}, info: { render: {}, programs: [] }, capabilities: {}, setPixelRatio() {}, setSize() {}, setDrawingBufferSize() {}, getDrawingBufferSize: v => v.set(844, 390), getPixelRatio: () => 1, render() {}, setRenderTarget() {}, domElement: {} }, camera = new T.PerspectiveCamera(50, 2, .1, 900), l = createLook(renderer, new T.Scene(), camera, { tier: 'low' }), a = { key: 'a', mood: 'clear', x: 0, z: 0, r: 90 }; l.places({ open: true, areas: [a], areaAt: () => a, start: a });
  const t = l.U.glows.value, run = (n = 30) => { const v = t.version; for (let i = 0; i < n; i++) l.render(1 / 30); return t.version - v; }, hand = { x: 3, y: 1, z: 4, power: 1 }, post = { x: -20, y: 2, z: 9, lit: false }, light = () => t.image.data.reduce((s, q, i) => s + (i % 4 < 3 ? q : 0), 0);
  l.lamps([hand, post]); run(); const one = light(); assert.ok(one > 0); l.lamps([hand, post]); assert.equal(run(), 0, 'the same'); hand.power = 1.08; l.lamps([hand, post, ]); assert.equal(run(), 0, 'it flickers'); l.lamps([{ ...hand }, post]); assert.equal(run(), 0, 'the same lamp in other words');
  hand.x = 4; l.lamps([hand, post]); assert.equal(run(), 1, 'you walked'); hand.power = 2; l.lamps([hand, post]); assert.equal(run(), 1, 'much brighter'); hand.power = 1.08; l.lamps([hand, post]); run();
  const w = light(); post.lit = true; { const n = run(60); assert.ok(n > 1, "it comes on slowly: " + n); }; const both = light(); assert.ok(both > w); assert.equal(run(), 0); post.lit = false; run(60); assert.equal(light(), w, 'and goes out all the way'); l.lamps([hand, post, { x: 30, y: 1, z: 30 }]); assert.equal(run(), 1); l.dispose();
});
