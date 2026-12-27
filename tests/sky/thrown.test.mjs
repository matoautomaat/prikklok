// WOLKENTUIN: nobody is thrown. Whatever you jump against, onto or under, one step moves you as far as you run in one step, not to the far side of what you touched.
// It used to be: from the stream of Bellwater 50 metres across the land, on the mountain 102, off the deck of the ship 3, out from under the stairs of the isles 2.5,
// and through the front door of the haunted house. The places come from tests/sky/tools/crawl.cjs, which walks every square metre of every land.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, newRunner, DT, P } from '../../web/sky/sim.js';
import { moor } from '../../web/sky/places/wharf.js';

const SPOTS = {
  isles: [[27.88, 0, 17.65], [76.14, 3.6, 37.17], [13.46, -0.6, -65.34], [79.48, 6.6, 52.06], [64.89, 0.6, 29.62], [48.2, 15.7, -72.2]],
  castle: [[1.07, 0.9, 80.73], [1.02, 0.9, 81.51], [17.92, 4.3, 1.16]], haunt: [[1.07, 0.9, 59.87], [0, 0.6, -7.28], [3.18, 0.6, -6.26]],
  peak: [[-37.59, -26.8, 13.88], [1.02, 0.9, 81.51], [-14.47, 122.26, -1.56], [-0.35, 66.8, 9.56]],
  bellwater: [[1.07, -0.9, 5.32], [8.02, -0.64, 5.45], [1.18, -0.93, 6.33], [14.18, 11, 88.14], [28.35, 6.4, 107.33]],
  skerry: [[1.52, 1.25, 58.8], [-81.29, -1.25, 71.46], [-51.03, -0.22, 56.62]],
};
for (const [land, spots] of Object.entries(SPOTS)) test(`${land}: no step is longer than a step`, async () => {
  const { makeCourse } = await import(`../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); let worst = 0, where = '';
  for (const [x, y, z] of spots) for (let a = 0; a < 16; a++) for (const jump of [false, true]) {
    const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }; W.clock = 0; W.t = 1000; Object.assign(p, { x, y, z, last: { x, y, z } }); W.step({ me: I });
    I.x = Math.sin(a * Math.PI / 8); I.z = Math.cos(a * Math.PI / 8); p.vx = I.x * P.RUN; p.vz = I.z * P.RUN;
    for (let k = 0; k < 60; k++) { const ox = p.x, oz = p.z, v = Math.hypot(p.vx, p.vz); I.jump = jump && (k < 13 || k > 15) && k < 34; W.ev.length = 0; W.step({ me: I }); C.tend?.(p); if (p.dead > 0 || W.ev.some(e => /respawn|splash|swept|fell/.test(e.type))) break; const d = Math.hypot(p.x - ox, p.z - oz) - v * DT; if (d > worst) { worst = d; where = `${[ox, p.y, oz].map(q => q.toFixed(2))} -> ${[p.x, p.z].map(q => q.toFixed(2))}`; } }
  }
  assert.ok(worst < 0.75, `${land}: thrown ${worst.toFixed(1)} m, ${where}`);
});
test('the mountain: on top of the hidden rock beside it there is nowhere room to walk, behind the caves in the dark', async () => {
  const { makeCourse, M } = await import('../../web/sky/places/peak.js'), C = makeCourse({ level: 1 }); C.late(); let open = 0, seen = 0;
  for (const k of ['B']) { const r = C.rock[k], y = r.cy ?? r.y; for (let x = r.x - r.hx + 1; x < r.x + r.hx; x += 2) for (let z = r.z - r.hz + 1; z < r.z + r.hz; z += 2) { if (r.sd(x, z) > -0.6 || Math.hypot(x - M[0], z - M[1]) < 44 /* under the mountain itself there is rock above it, and rooms */) continue; seen++; if (!C.near(x, z).some(s => { if (s === r || s.gone) return false; const top = s.kind === 'land' ? s.top(x, z) : s.cy; const over = top > y + 0.5 && top - s.h < y + P.H; return over && (s.kind === 'land' ? s.sd(x, z, y + 0.6) < 0 : s.kind === 'cyl' ? Math.hypot(x - s.cx, z - s.cz) < s.r : Math.abs(x - s.cx) < s.hx && Math.abs(z - s.cz) < s.hz); })) open++; } }
  assert.ok(seen > 800, `${seen} places looked at`); assert.equal(open, 0, `${open} of ${seen} places where you can walk in the dark`);
});
