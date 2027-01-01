// In the corners of the princesses nobody walks through a wall that is drawn: from 36 sides somebody runs to the middle with the real rules, and a step may not go through the picture at knee and chest at once.
// The archer's steps are plates on a stone that stands nearer to the rock: the air under the plate stopped you, the stone did not. The shell by the sea let you out at the back between two posts; the shelves of the reader and the cottage of the seven were drawn turned while their bodies stood straight.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { open } = createRequire(import.meta.url)('./tools/crawl.cjs');
for (const [place, id, mesh] of [['skerry', 'sea', 'grotto'], ['castle', 'reader', 'library'], ['bellwater', 'apple', 'cottage'], ['peak', 'archer', 'the way']]) test(`${id}: you do not walk through what is drawn`, async () => {
  const G = await open({ place, wait: 2000 }), p = G.p;
  try {
    await p.waitForFunction(() => __sky.parts.tales?.all, null, { timeout: 200000, polling: 500 }); await p.evaluate(id => { const [x, z] = __sky.parts.tales.all.find(q => q.id === id).row.at; __sky.set(x, 1, z + 9, 3.14); }, id);
    await p.waitForFunction(id => { const o = __sky.parts.tales.all.find(q => q.id === id); return !!o.art && !o.firm; }, id, { timeout: 100000, polling: 300 }); // drawn, and since then solid (firm.js)
    const { n, bad } = await p.evaluate(async ([id, mesh]) => {
      const T = await import('/vendor/three-0.188.0/three-wok.min.js'), { createRace, newRunner } = await import('/sky/sim.js'), C = __sky.C, o = __sky.parts.tales.all.find(q => q.id === id), [cx, cz] = o.row.at, M = [], bad = []; let n = 0;
      o.art.group.updateMatrixWorld(true); o.art.group.traverse(m => { if (m.isMesh && m.name === mesh) { m.layers.mask = 1; M.push(m); } }); if (!M.length) return { n: 0, bad };
      const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }), rc = new T.Raycaster(), d = new T.Vector3(), floor = (x, z) => { let t = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && s.sd(x, z) < 0 && s.top(x, z) < 9) t = Math.max(t, s.top(x, z)); return t; };
      for (let k = 0; k < 36; k++) {
        const a = k / 36 * Math.PI * 2, x = cx + Math.sin(a) * 11, z = cz + Math.cos(a) * 11, y = floor(x, z); if (y < -9) continue; n++;
        Object.assign(u, newRunner('me'), { x, y: y + .1, z, last: { x, y, z } }); W.t = 10;
        for (let i = 0; i < 240; i++) { const X = u.x, Y = u.y, Z = u.z; W.step({ me: { x: -Math.sin(a), z: -Math.cos(a), jump: false } }); d.set(u.x - X, 0, u.z - Z); const L = d.length(); if (L < .001) continue; d.normalize(); if ([.7, 1.2].every(h => { rc.set(new T.Vector3(X, Y + h, Z), d); rc.far = L; return rc.intersectObjects(M, false).length; })) { bad.push(`${k * 10} degrees: ${u.x.toFixed(1)}, ${u.z.toFixed(1)}`); break; } }
      } return { n, bad };
    }, [id, mesh]);
    assert.ok(n >= 20, 'came from ' + n + ' sides'); assert.deepEqual(bad, []);
  } finally { await G.close(); }
});
