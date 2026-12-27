// At the block of ice and at the archer's rock you stand before them, not in them. Their drawn foot was wider than the body that stops you: against the ice you vanished up to 0.7 m deep in it, at the rock 1.2 m.
// From 24 sides somebody walks to the middle with the real rules; where he stands still, nothing drawn may close round him.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { TALES } from '../../web/sky/echo/rules/tales.js';
const { open } = createRequire(import.meta.url)('./tools/crawl.cjs');
for (const [place, id, least] of [['skerry', 'ice', 18], ['peak', 'archer', 14]]) test(`${id}: you never stand in what is drawn`, async () => {
  const G = await open({ place, wait: 2000 }), p = G.p;
  try {
    await p.waitForFunction(() => __sky.parts.tales?.all, null, { timeout: 200000, polling: 500 });
    const row = TALES.find(q => q.id === id); if (row.closed) { // told anew (rules/snow.js): its block is not drawn any more, so nothing may stop you there either
      const l = await p.evaluate(([x, z]) => ({ drawn: __sky.parts.tales.all.some(q => q.row.at[0] === x && q.row.at[1] === z), body: __sky.C.near(x, z).filter(s => s.look === 'ice' && !s.gone && Math.hypot(s.x - x, s.z - z) < 1).length }), row.at); assert.deepEqual(l, { drawn: false, body: 0 }); return; }
    await p.evaluate(id => { const [x, z] = __sky.parts.tales.all.find(q => q.id === id).row.at; __sky.set(x, 1, z + 12, 3.14); }, id);
    await p.waitForFunction(id => !!__sky.parts.tales.all.find(q => q.id === id).art, id, { timeout: 100000, polling: 300 });
    const { n, bad } = await p.evaluate(async id => {
      const T = await import('/vendor/three-0.188.0/three-wok.min.js'), { createRace, newRunner } = await import('/sky/sim.js'), C = __sky.C, o = __sky.parts.tales.all.find(q => q.id === id), [cx, cz] = o.row.at, M = [], bad = []; let n = 0;
      o.art.group.updateMatrixWorld(true); o.art.group.traverse(m => { if (m.isMesh && m.visible) { m.layers.mask = 1; M.push(m); } }); // the layer is 0 while the card gets it ready: a ray would go through
      const u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }), rc = new T.Raycaster(), floor = (x, z) => { let t = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && s.sd(x, z) < 0 && s.top(x, z) < 9) t = Math.max(t, s.top(x, z)); return t; };
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, x = cx + Math.sin(a) * 11, z = cz + Math.cos(a) * 11, y = floor(x, z); if (y < -9) continue;
        Object.assign(u, newRunner('me'), { x, y: y + .1, z, last: { x, y, z } }); W.t = 10; let still = 0; for (let i = 0; i < 260 && still < 12; i++) { const X = u.x, Z = u.z; W.step({ me: { x: -Math.sin(a), z: -Math.cos(a), jump: false } }); still = Math.hypot(u.x - X, u.z - Z) < .02 ? still + 1 : 0; } if (still < 12) continue; n++;
        const out = new T.Vector3(Math.sin(a), 0, Math.cos(a)); for (const h of [.6, 1.1, 1.5]) { rc.set(new T.Vector3(u.x, u.y + h, u.z), out); rc.far = 3; const q = rc.intersectObjects(M, false)[0]; if (q && q.distance > .1 && q.face.normal.clone().transformDirection(q.object.matrixWorld).dot(out) > .05) bad.push(`side ${k}, ${h} m up: ${q.distance.toFixed(2)} m deep`); } // the first thing outward is seen from its inside: you are in it
      } return { n, bad };
    }, id);
    assert.ok(n >= least, 'came up against it from ' + n + ' sides'); assert.deepEqual(bad, []);
  } finally { await G.close(); }
});
