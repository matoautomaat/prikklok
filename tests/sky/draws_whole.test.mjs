// Nothing is drawn from behind the end of its list: such a drawing gives nothing at all, and on a phone a piece of the land is missing (web/sky/echo/lighter.js: ours, web/sky/echo/tales/sea.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { simplify, keep, ours, fit, pick } from '../../web/sky/echo/lighter.js'; import { WATCH, round } from './draw_check.mjs'; import { serve } from './snow/cinema_page.mjs';
let chromium = null; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* no browser here */ }

const finish = g => { for (const _ of simplify(g)); return g; }, before = g => { ours(g); keep(g); }, ends = g => { const l = g.userData.lite; return Math.max(g.drawRange.count === Infinity ? 0 : g.drawRange.start + g.drawRange.count, ...(l?.forms || []).map(f => f.start + f.count), ...(l?.cuts || []).flatMap(c => c.from.map((a, i) => a + c.count[i])), 0); };
const ball = () => new THREE.SphereGeometry(5, 120, 80), short = g => new THREE.BufferAttribute(g.index.array.slice(0, 900), 1);
test('another list in the same shape: the simpler forms of the first list are not used for it, and they are back with their own list', () => {
  const g = ball(), few = short(g); finish(g); const with_ = g.index, notes = g.userData.lite; assert.ok(notes.forms.length > 0 && notes.cuts); before(g); assert.equal(g.userData.lite, notes, 'nothing changed: nothing happens');
  g.setIndex(few); assert.ok(ends(g) > g.index.count, 'this is what went wrong'); before(g); assert.ok(ends(g) <= g.index.count); assert.equal(g.drawRange.count, Infinity, 'all of the new list'); assert.equal(pick(g, 9), null);
  g.setIndex(with_); before(g); assert.equal(g.userData.lite, notes); assert.equal(g.drawRange.count, notes.full, 'and not the simpler forms on top of it');
});
test('a longer list (somebody sits down) is drawn to its end', () => {
  const g = ball(), long = new THREE.BufferAttribute(new Uint16Array([...g.index.array, ...g.index.array, ...g.index.array, ...g.index.array]), 1); finish(g); g.setIndex(long); before(g); assert.equal(Math.min(g.drawRange.count, g.index.count), long.count);
});
test('a copy that was made before shares the notes of the first: it gets its own, and the first keeps his', () => {
  const g = ball(), c = g.clone(), n = c.index.count; assert.equal(c.userData, g.userData); finish(g); assert.ok(ends(c) > n); before(c); assert.ok(ends(c) <= n && fit(c), 'it may still get simpler forms'); assert.ok(g.userData.lite.forms.length); before(g); assert.ok(g.userData.lite.forms.length); finish(c); before(c); assert.ok(ends(c) === c.index.count && c.userData.lite !== g.userData.lite);
  const late = g.clone(); before(late); assert.equal(late.userData.lite, g.userData.lite, 'a copy made afterwards has the same list, so the notes are right'); 
});
test('changed again and again: it is left whole, no endless work', () => {
  const g = ball(), a = g.index, b = short(g); let made = 0; for (let i = 0; i < 12; i++) { g.setIndex(i % 2 ? b : a.clone()); before(g); assert.ok(ends(g) <= g.index.count); assert.ok(g.drawRange.count >= g.index.count); if (fit(g)) { made++; finish(g); } } assert.ok(made < 6, 'made ' + made + ' times');
});
test('Ebbstone Coast on a small phone: every drawing stays inside its list, near and far, there and back', { skip: !chromium && 'no browser here', timeout: 420000 }, async () => {
  const S = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), said = []; try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); p.on('console', m => { if (/GL_INVALID|Insufficient buffer/.test(m.text())) said.push(m.text()); }); await p.addInitScript(WATCH);
    await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?place=skerry&tier=low&hour=.4&weather=clear&lang=en&combat=0&fresh=1`); await p.waitForFunction(() => window.__sky?.state === 'play' && __sky.w.unseen, null, { timeout: 170000 });
    const grotto = () => p.evaluate(() => { let o = null; __sky.w.scene.traverse(q => { if (q.name === 'grotto') o = q; }); if (!o) return null; o.geometry.computeBoundingSphere(); const c = o.localToWorld(o.geometry.boundingSphere.center.clone()); return { x: c.x, z: c.z, index: o.geometry.index.count, forms: o.geometry.userData.lite?.forms?.length || 0 }; }); await p.waitForFunction(() => __sky.parts.tales?.all?.some(q => q.row.id === 'sea'), null, { timeout: 90000 }); await p.evaluate(() => { const [x, z] = __sky.parts.tales.all.find(q => q.row.id === 'sea').row.at; __sky.set(x + 11, 1, z, Math.PI * 1.5); }); /* it is fetched when you come near */ await p.waitForFunction(() => { let o = null; __sky.w.scene.traverse(q => { if (q.name === 'grotto') o = q; }); return !!o; }, null, { timeout: 90000 });
    const at = await grotto(), from = async m => { await p.evaluate(([x, z]) => __sky.set(x, 1, z, Math.PI * 1.5), [at.x + m, at.z]); await new Promise(r => setTimeout(r, 1500)); }; await from(9); // before its door, until its simpler forms are there
    for (let i = 0; i < 40 && !(await grotto()).forms; i++) { await p.evaluate(() => __sky.w.unseen.hurry()); await new Promise(r => setTimeout(r, 500)); } const near = await grotto(); assert.ok(near.forms > 0, 'the near one has simpler forms');
    await from(33); const far = await grotto(); assert.ok(far.index < near.index, 'from afar the wider net'); await from(9); const r = await round(p, { far: 210, step: 60 }); assert.ok(r.drawn > 1000, 'it looked along with ' + r.drawn); assert.deepEqual(r.bad, {}); assert.deepEqual(r.lists, []); assert.deepEqual(said, []);
  } finally { await b.close(); S.end(); }
});
