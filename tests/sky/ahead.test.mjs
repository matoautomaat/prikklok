// What a phone would stand still for right after a land arrives, done before that in small pieces: the sheet of brush marks (combat/spell_kit.js), and the first drawing of what stands behind you (look.js). In a real browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './snow/cinema_page.mjs';
const text = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

test('the painted sheet is the same, dot for dot, in pieces and in one go, and it is painted once for all lands', { timeout: 120000 }, async () => {
  const S = await serve(), { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage();
  try {
    await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?tier=low&place=nowhere`).catch(() => {});
    const r = await p.evaluate(async () => {
      const kit = await import('/sky/combat/spell_kit.js'), T = await import('/vendor/three-0.188.0/three-wok.min.js'); await import('/sky/combat/view_spells.js');
      const of = () => { const scene = new T.Scene(), k = kit.createKit({ scene, camera: new T.PerspectiveCamera(), you: {} }), t = scene.children[0].material.uniforms.map.value; return { d: t.image.data, h: t.image.height, k, uv: JSON.stringify(kit.cellsOf().map(c => [c.x, c.y, c.u0, c.v0, c.u1, c.v1])) }; };
      let breaths = 0; await kit.prepare(async () => { breaths++; if (breaths % 9 === 0) await new Promise(r => setTimeout(r)); }); const one = of(); one.k.dispose(); const again = of(); again.k.dispose();
      return { breaths, marks: kit.cellsOf().length, same: again.d === one.d, uv: again.uv === one.uv, lit: one.d.reduce((n, v) => n + (v > 0), 0), h: one.h, sum: one.d.reduce((n, v) => (n * 31 + v) >>> 0, 7) };
    });
    const q = await b.newPage(); await q.goto(`http://127.0.0.1:${S.port}/sky/play.html?tier=low&place=nowhere`).catch(() => {});
    const w = await q.evaluate(async () => { const kit = await import('/sky/combat/spell_kit.js'), T = await import('/vendor/three-0.188.0/three-wok.min.js'); await import('/sky/combat/view_spells.js'); const scene = new T.Scene(); kit.createKit({ scene, camera: new T.PerspectiveCamera(), you: {} }); const d = scene.children[0].material.uniforms.map.value.image.data; return { n: d.length, sum: d.reduce((n, v) => (n * 31 + v) >>> 0, 7) }; });
    assert.ok(r.breaths > r.marks + 20, 'the long marks breathe too: ' + r.breaths); assert.ok(r.marks > 40 && r.lit > 50000, JSON.stringify(r)); assert.ok(r.same && r.uv, 'not painted again for the next land'); assert.equal(w.n, 1024 * r.h); assert.equal(w.sum, r.sum, 'whoever cannot wait gets the same picture');
  } finally { await b.close(); S.end(); }
});
test('the fights of a land wait for it', () => { assert.match(text('combat/integration.js'), /export \{ prepare \} from '\.\/spell_kit\.js'/); assert.match(text('main.js'), /if \(m\.prepare\) \{ await m\.prepare\(\); if \(closed\) return null; \}/); });
test('no picture after arriving has the first drawing of a whole row of long paints', { timeout: 240000 }, async () => {
  const S = await serve(), { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 422, height: 195 } });
  try {
    await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?place=isles&tier=low&hour=.4&weather=clear&lang=en&fresh=1&combat=0`);
    await p.waitForFunction(() => { const R = window.__sky?.w?.renderer; if (!R) return false; if (R.__w) return true; const W = R.__w = { seen: new Set(), at: new Map(), pic: 0 }, o = R.renderBufferDirect, f = () => { W.pic++; requestAnimationFrame(f); }; f();
      R.renderBufferDirect = function (c, s, g, m, ob, k) { const n = R.info.render.calls; o.call(this, c, s, g, m, ob, k); if (R.info.render.calls === n || !m.isMeshLambertMaterial) return; const key = R.properties.get(m).currentProgram?.id + '|' + Object.entries(g.attributes).map(([k, a]) => k + a.itemSize + a.array?.constructor.name).sort(); if (W.seen.has(key)) return; W.seen.add(key); W.at.set(W.pic, [...(W.at.get(W.pic) || []), ob.name || ob.type]); }; return true; }, null, { polling: 5, timeout: 120000 });
    await p.waitForFunction(() => __sky.state === 'play', null, { polling: 50, timeout: 170000 }); const from = await p.evaluate(() => __sky.w.renderer.__w.pic); await p.waitForTimeout(30000);
    const l = await p.evaluate(from => [...__sky.w.renderer.__w.at].filter(([k]) => k > from + 1).map(q => q[1]), from), most = l.sort((a, b) => b.length - a.length)[0]; assert.ok(l.length > 8, 'nothing came: ' + l.length); assert.ok(most.length <= 2, 'at once: ' + most);
  } finally { await b.close(); S.end(); }
});
