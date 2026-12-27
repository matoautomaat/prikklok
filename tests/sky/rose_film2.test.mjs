// Film 2 of Elowen's quest: its shots follow each other without a hole, the cuts lie where the music has them, and it always tells the story that it is over, once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHOTS } from '../../web/sky/echo/rose/wood.js';
import { CUTS, END, TURN, LINES, cutAt, lineAt, mouth } from '../../web/sky/echo/rose/wood_cuts.js';
import { SAID, create } from '../../web/sky/echo/rose/film2.js';
test('one shot after the other, from the first second to the last of the song, each within its own seconds', () => {
  const by = Object.fromEntries(SHOTS.map(s => [s.id, s])); assert.equal(CUTS[0][0], 0); assert.equal(END, 75);
  CUTS.forEach(([T, id, a, b], i) => { const s = by[id], to = CUTS[i + 1]?.[0] ?? END, pace = (b - a) / (to - T); assert.ok(s, id); assert.ok(to - T > 1.5, `${id} is long enough to see`); assert.ok(a >= s.from && b <= s.to, `${id} ${a} ${b}`); assert.ok(pace > .55 && pace < 2, `${id} runs at ${pace}`); });
  for (const id of Object.keys(by)) assert.ok(CUTS.some(c => c[1] === id), `${id} is used`);
  for (let T = 0; T <= END; T += .25) { const c = cutAt(T); assert.ok(c.own >= c.a && c.own <= c.b, `${T}`); }
});
test('the big moments lie on the song', () => {
  const at = (id, n = 0) => CUTS.filter(c => c[1] === id)[n][0]; assert.equal(at('crown'), 9.3); assert.ok(Math.abs(at('crown') - LINES[0][0]) < .2); // one drop of water: the sound of it lies at 9.3
  assert.ok(at('pond') < LINES[1][0] && at('race') > LINES[1][0] + 3); assert.ok(Math.abs(at('thorn') - LINES[2][0]) < .2); assert.equal(at('awake'), LINES[3][0]); // the whole orchestra: everything in full colour
  for (const [n, l] of [[0, 5], [1, 7]]) assert.ok(at('sing', n) <= LINES[l][0] && at('sing', n) > LINES[l][0] - .5); // she is there just before she sings assert.equal(CUTS.at(-1)[0], TURN);
});
test('two lines of text, one at a time, and a mouth that moves with the words', () => {
  LINES.forEach((l, i) => { assert.match(l[2], /^[\u4e00-\u9fff，]+$/); assert.match(l[3], /^[\w ,']+$/); assert.ok(l[1] > l[0] && (!i || l[0] >= LINES[i - 1][1]), l[3]); }); assert.equal(lineAt(5), null); assert.equal(lineAt(33)[2], '醒来吧，我的森林'); assert.ok(SAID[0] > LINES.at(-1)[1] && SAID[1] < END);
  assert.equal(mouth(5), 0); let shut = 0, open = 0; for (let T = 46.9; T < 53.8; T += .05) { const m = mouth(T); assert.ok(m >= 0 && m <= 1); if (m < .42) shut++; if (m > .8) open++; } assert.ok(shut > 5 && open > 8, `${shut} ${open}`);
});
test('when its pictures do not come the story goes on, and it says so once', async () => {
  const warn = console.warn; console.warn = () => {}; const f = create({ w: { camera: {}, renderer: {} }, low: true, look: { U: { lamps: { value: [] } } }, places: { you: { x: 0, z: 0 } }, part: () => null }); await f.ready.catch(() => {}); const said = []; f.play(h => said.push(h)); f.update(.1); f.late(); f.stop(); f.dispose(); f.dispose(); console.warn = warn; assert.deepEqual(said, ['end']);
});
test('no colour or wall is left behind: what the film borrows it gives back', () => {
  const s = readFileSync(new URL('../../web/sky/echo/rose/film2.js', import.meta.url), 'utf8'); for (const w of ['w.render = own.render', 'cam.fov = own.fov', 'cam.near = own.near', 'light.off()']) assert.ok(s.includes(w), w);
});
