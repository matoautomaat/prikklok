// A box with a yaw stands turned only when it also says turns: true (sim.js, probe). Without it the picture is turned and the body is not: a hole where you see a wall, and a wall where you see nothing.
// The rim of the fountain at the fair, its benches, the stage on the beach and the shelves of the reader were like that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { newRunner, createRace } from '../../web/sky/sim.js';
const LANDS = ['castle', 'haunt', 'fair', 'peak', 'bellwater', 'skerry', 'park'], course = async l => { const C = (await import(`../../web/sky/places/${l}.js`)).makeCourse({ level: 1 }); C.late?.(); return C; };

test('no box in a land is drawn turned and stands straight', async () => {
  for (const l of LANDS) { const C = await course(l); assert.deepEqual(C.solids.filter(s => s.kind === 'box' && Math.abs(Math.sin(2 * s.yaw)) > 1e-3 && !s.turns || s.kind === 'box' && s.hx !== s.hz && Math.abs(Math.sin(s.yaw)) > .5 && !s.turns).map(s => `${s.name || s.look} ${s.cx.toFixed(1)}, ${s.cz.toFixed(1)}`), [], l); }
});
test('the rim of the fountain closes all the way round, and nothing sticks out of it', async () => {
  const C = await course('fair'), u = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [u], countdown: 0, course: C }), [fx, fz, fr] = [0, -3, 4.2];
  for (let k = 0; k < 48; k++) { const a = k / 48 * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), y = .05; Object.assign(u, newRunner('me'), { x: fx + s * 7, y, z: fz + c * 7, last: { x: fx + s * 7, y: 0, z: fz + c * 7 } }); W.t = 10; for (let i = 0; i < 150; i++) W.step({ me: { x: -s, z: -c, jump: false } }); const r = Math.hypot(u.x - fx, u.z - fz); assert.ok(r > fr + .3 && r < fr + 1, `${Math.round(k * 7.5)} degrees: you stand ${r.toFixed(2)} from the middle, the rim is at ${fr}`); }
});
test('what a corner puts down later (C.more) stands turned as well', async () => {
  const C = await course('castle'), s = C.more({ kind: 'box', look: 'none', x: 400, z: 400, y: 2, hx: 3, hz: .2, h: 3, yaw: Math.PI / 2, turns: true }); assert.ok(C.near(400, 402.8).includes(s), 'found at its far end'); s.away();
});
// Whatever is put down later, by anybody: every object in the source that says kind: 'box' and gives a yaw must say turns as well. Three places do it themselves: the ways of the guests (crowd_way.js), the restaurant (resto_solids.js makes a row of cylinders of it) and
// the corners of the princesses (their solid(...) in tales.js adds it).
const scan = src => { const out = []; for (const m of src.matchAll(/kind:\s*'box'/g)) { let a = m.index, b = m.index, d = 0; for (; a >= 0; a--) { if (src[a] === '}') d++; if (src[a] === '{' && d-- === 0) break; } for (d = 0, b = a; b < src.length; b++) { if (src[b] === '{') d++; if (src[b] === '}' && --d === 0) break; } const o = src.slice(a, b + 1); if (/\byaw\b/.test(o) && !/\bturns\b/.test(o)) out.push(o.slice(0, 90)); } return out; };
test('a turned box in the source says that it turns', () => {
  assert.equal(scan("C.more({ kind: 'box', x, yaw: .3 })").length, 1); assert.equal(scan("C.more({ kind: 'box', x, yaw: .3, turns: true }); f({ yaw })").length, 0);
  const root = new URL('../../web/sky/', import.meta.url), own = /^(echo|places)[\\/]resto_|^echo[\\/]tales[\\/]|^echo[\\/]crowd_way/, bad = []; let n = 0;
  for (const f of readdirSync(root, { recursive: true })) if (f.endsWith('.js') && !own.test(f)) { n++; for (const o of scan(readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8'))) if (!/id: 0, kind: 'box'/.test(o)) bad.push(f + ': ' + o); }
  assert.ok(n > 100); assert.deepEqual(bad, []); assert.match(readFileSync(new URL('echo/tales.js', root), 'utf8'), /C\.more\(\{[^\n]*turns: !!q\.yaw/);
});
test('on the home isles a quarter turn is swapped by hand: the drawn size, turned, is the size of the body', async () => {
  const C = await course('isles'), bad = []; let n = 0; for (const s of C.solids) if (s.kind === 'box' && s.look !== 'none' && s.yaw && !s.turns) { const c = Math.abs(Math.cos(s.yaw)), q = Math.abs(Math.sin(s.yaw)); n++; if (Math.hypot(c * s.lhx + q * s.lhz - s.hx, q * s.lhx + c * s.lhz - s.hz) > .05) bad.push(`${s.look} ${s.cx}, ${s.cz}`); } // the decks to the push boards were half a metre short: you stood on nothing
  assert.ok(n >= 10); assert.deepEqual(bad, []);
});
