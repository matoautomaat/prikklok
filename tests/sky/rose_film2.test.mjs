// Film 2 of Elowen's quest: its shots follow each other without a hole, the cuts lie where the music has them, and it always tells the story that it is over, once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUES, END as SONG } from '../../web/sky/echo/rose/cues.js';
import { SHOTS, END } from '../../web/sky/echo/rose/wood.js';
import { TURN, SAID, create } from '../../web/sky/echo/rose/film2.js';
test('one shot after the other, from the first second to the last of the waltz', () => {
  assert.equal(SHOTS[0].from, 0); assert.equal(END, SONG); SHOTS.forEach((s, i) => { assert.ok(s.to > s.from, s.id); if (i) assert.equal(s.from, SHOTS[i - 1].to, s.id); });
  assert.equal(new Set(SHOTS.map(s => s.id)).size, SHOTS.length);
});
test('the cuts and the big moments lie on the music', () => {
  const cut = Object.fromEntries(SHOTS.map(s => [s.id, s.from])); for (const [id, cue] of Object.entries({ crown: 'touch', pond: 'pond', race: 'race', thorn: 'thorn', bark: 'bark', cloth: 'cloth', wave: 'hill', deer: 'life', home: 'house', elowen: 'elowen', awake: 'all' })) assert.equal(cut[id], CUES[cue], id);
  assert.equal(TURN, CUES.light); assert.equal(SAID[0], CUES.words); assert.ok(SAID[1] < END);
});
test('when its pictures do not come the story goes on, and it says so once', async () => {
  const warn = console.warn; console.warn = () => {}; const f = create({ w: { camera: {}, renderer: {} }, low: true, look: { U: { lamps: { value: [] } } }, places: { you: { x: 0, z: 0 } }, part: () => null }); await f.ready.catch(() => {}); const said = []; f.play(h => said.push(h)); f.update(.1); f.late(); f.stop(); f.dispose(); f.dispose(); console.warn = warn; assert.deepEqual(said, ['end']);
});
test('no colour or wall is left behind: what the film borrows it gives back', () => {
  const s = readFileSync(new URL('../../web/sky/echo/rose/film2.js', import.meta.url), 'utf8'); for (const w of ['w.render = own.render', 'cam.fov = own.fov', 'cam.near = own.near', 'light.off()']) assert.ok(s.includes(w), w);
});
