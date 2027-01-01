// The look of "Save battery" on a phone (look.js: COOL): lighter shadows and no ink lines in the middle tier, nothing else changes, and it is chosen once for every land.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window ||= { devicePixelRatio: 3 };
globalThis.fetch = async () => { throw new Error('no pictures here'); };
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
const { createLook, TIERS, COOL } = await import('../../web/sky/look.js'), { DAY } = await import('../../web/sky/echo/rules/clock.js'), { createHeat, been, MANY, SURE } = await import('../../web/sky/echo/heat.js');
const make = o => { const size = [], scene = new T.Scene(), renderer = { shadowMap: {}, debug: {}, info: { render: {}, programs: [] }, capabilities: {}, setPixelRatio() {}, setSize() {}, setDrawingBufferSize(w, h, d) { size.push(d); }, getDrawingBufferSize: v => v.set(844, 390), getPixelRatio: () => 1, render() {}, setRenderTarget() {}, getContext: () => ({}), domElement: {} }, look = createLook(renderer, scene, new T.PerspectiveCamera(50, 2, .1, 900), o), mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial()); scene.add(mesh); return { look, size, line: look.outline(mesh) }; };
const chunk = () => T.ShaderChunk.shadowmap_pars_fragment.match(/shadow = \(\s*texture[^;]*;/)[0].split('vogelDiskSample').length - 1;

test('the saver on a phone: the middle tier with its own shadow setting and without lines, sharpness and name as they were', () => {
  const plain = make({ tier: 'medium' }); assert.equal(plain.look.sun.castShadow, true); assert.equal(plain.line.visible, true); assert.equal(chunk(), 5); plain.look.resize(400, 800, 3);
  const c = make({ tier: 'medium', cool: true }); assert.equal(c.look.tier, 'medium'); assert.equal(c.look.sun.castShadow, COOL.shadow > 0); assert.equal(c.line.visible, COOL.outline); c.look.resize(400, 800, 3); assert.equal(c.size.at(-1), plain.size.at(-1));
  plain.look.dispose(); c.look.dispose();
});

test('shadows are one line: with them a look at the map twice instead of five times, and a land without the saver has all five again', () => {
  const was = COOL.shadow; COOL.shadow = 1024; const c = make({ tier: 'medium', cool: true }); assert.equal(c.look.sun.castShadow, true); assert.equal(c.look.sun.shadow.mapSize.x, 1024); assert.equal(c.line.visible, false); assert.equal(chunk(), 2); c.look.dispose(); COOL.shadow = was;
  const l = make({ tier: 'medium', lean: 1 }); assert.equal(chunk(), 5); assert.equal(l.look.sun.shadow.mapSize.x, 768); l.look.dispose();
});

test('low and high are what they were, also with the saver', () => {
  for (const tier of ['low', 'high']) { const a = make({ tier }), b = make({ tier, cool: true }); for (const o of [a, b]) { assert.equal(o.look.sun.castShadow, TIERS[tier].shadow > 0); assert.equal(o.line.visible, TIERS[tier].outline); } a.look.dispose(); b.look.dispose(); }
});

test('the land is chosen once: a phone, picture on auto, and saving or warm before; the switch during play never makes the land anew', () => {
  const main = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), sets = main.match(/function sets\(o\) \{.*\}/)[0], saver = sets.match(/if \('saver' in o\) \{(.*?)\} if \('together'/)[1];
  assert.match(main, /simpler = \(\) => input\.touch && save\.settings\.quality === 'auto' && \(!!save\.settings\.saver \|\| been\.warm\), cool = simpler\(\)/); assert.doesNotMatch(saver, /setTier|life\./); assert.match(saver, /say\.simpler/);
});

test('a phone that became warm is remembered for the next land, and forgotten when it is cool', () => {
  let ms = 1, now = 0, t = 0; const H = createHeat({ clock: () => now, work: () => { now += ms; } }), windows = n => { for (let i = 0; i < n * MANY; i++) H.beat(t += 1); }; windows(5); assert.equal(been.warm, false); ms = 2; windows(SURE); assert.equal(been.warm, true); ms = 1; windows(6); assert.equal(H.on, false); assert.equal(been.warm, false);
});

test('on a phone the shared colours go in steps too small to see: a slow sunset still ends where it should, and most pictures have nothing new to tell', () => {
  const run = phone => { const { look: l } = make({ tier: 'medium', phone }); { const a = { key: 'a', mood: 'clear', x: 0, z: 0, r: 90 }; l.places({ open: true, areas: [a], areaAt: () => a, start: a }); } l.time({ hour: .6, weather: 'clear' }, true); l.render(1 / 30); let news = 0, all = 0, was = ''; const say = () => l.U.skyMid.value.toArray().join(); const N = .1 * DAY / 1000 * 30; /* the evening as long as it really is */ for (let i = 0; i <= N; i++) { l.time({ hour: .6 + .1 * i / N, weather: 'clear' }); l.render(1 / 30); const s = say(); all++; if (s !== was) news++; was = s; } for (let i = 0; i < 400; i++) l.render(1 / 30); const o = Object.fromEntries(Object.entries(l.U).filter(([, u]) => u.value?.isColor).map(([k, u]) => [k, u.value.toArray()])); o.sun = l.U.sunDir.value.toArray(); l.dispose(); return { o, news: news / all }; };
  const a = run(false), b = run(true); for (const k in a.o) a.o[k].forEach((v, i) => assert.ok(Math.abs(v - b.o[k][i]) <= (Math.abs(v) < .05 ? 1 / 8192 : 1 / 2048), `${k} ${v} ${b.o[k][i]}`)); assert.ok(b.news < a.news / 2, `${b.news} against ${a.news}`); console.log('new sky colour in', b.news, 'of the pictures, was', a.news);
});
test('a line stays away whoever turns it on, and never says that its figure is not whole yet (king.js and finds.js wait for a mask on every part)', () => {
  const c = make({ tier: 'medium', cool: true }); assert.ok(c.line.layers.mask, 'the mask is not ours to use'); c.line.visible = true; c.line.layers.mask = 1; assert.equal(c.line.material.visible, COOL.outline); c.look.dispose();
  const a = make({ tier: 'medium' }); assert.equal(a.line.material.visible, true); a.look.dispose();
});
