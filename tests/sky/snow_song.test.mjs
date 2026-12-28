// The song of the snow quest: its table of times holds together.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSong, FILE, HOOK, heardAt, REACH, KEEP } from '../../web/sky/echo/snow/song.js';
import { BPM, BEAT, BAR, END, PARTS, GROW, LIFT, LIT, HANDS, LINES, MOUTH } from '../../web/sky/echo/snow/cues.js';
test('96 seconds: 32 bars of four beats, and every part begins on a bar', () => {
  assert.equal(BEAT, 60 / BPM); assert.equal(BAR, 4 * BEAT); assert.equal(END, 32 * BAR); const p = Object.values(PARTS); assert.deepEqual(p, [...p].sort((a, b) => a - b)); for (const t of p) assert.equal(t % BAR, 0);
});
test('the lines: one syllable has one sign and one sound, none lies over the next; the words of the hook are the same both times', () => {
  let last = 0; for (const [a, b, zh, py, en] of LINES) { assert.ok(a >= last && b > a && b <= END, zh); last = b; assert.equal([...zh.replace(/[，。]/g, '')].length, py.replace(/,/g, '').split(' ').length, zh); assert.ok(en); }
  assert.equal(LINES.length, 12); assert.equal(LINES[6][2], LINES[10][2]);
});
test('what grows: known kinds, inside the song, each name once, and nothing moves from 46.5 to 48', () => {
  assert.equal(new Set(GROW.map(g => g[0])).size, GROW.length); for (const [id, t, s, k] of GROW) { assert.ok(t >= 0 && s > 0 && t + s <= END, id); assert.ok(['burst', 'soft'].includes(k)); assert.ok(t + s <= 46.5 || t >= 48, id); }
  for (const c of [LIFT, LIT]) assert.ok(c.t0 < c.t1 && c.y0 < c.y1); assert.deepEqual(HANDS, [...HANDS].sort((a, b) => a - b)); for (const g of GROW.filter(g => g[3] === 'burst')) assert.ok(HANDS.includes(g[1]), g[0]);
});
test('the mouth: in order, between shut and open, nearly shut when she hums and shut when she is silent', () => {
  assert.ok(MOUTH.length > 100); for (let i = 0; i < MOUTH.length; i++) { const [t, k] = MOUTH[i]; assert.ok(k >= 0 && k <= 1); if (i) assert.ok(t > MOUTH[i - 1][0], `${t}`); }
  for (let t = 0; t < END; t += .25) if (!LINES.some(l => t > l[0] - .2 && t < l[1] + .01)) { const p = MOUTH.filter(m => m[0] <= t).at(-1); assert.ok(!p || p[1] <= .17, `open at ${t}`); }
});
test('the times of the words come from one table', async () => {
  const d = JSON.parse(await readFile(new URL('../../art/sky/snow/song_times.json', import.meta.url))); assert.deepEqual(LINES, d.lines.map(l => l.slice(0, 5))); assert.deepEqual(MOUTH, d.mouth);
  for (const [a, b, zh, py, , on] of d.lines) { assert.equal(on.length, py.split(' ').length); assert.ok(on[0] >= a && on.at(-1) < b, zh); for (let i = 1; i < on.length; i++) assert.ok(on[i] > on[i - 1], zh); }
});
test('the files: small enough, 96.2 seconds', async () => {
  const b = await readFile(new URL(FILE.song)); assert.ok(b.length < 1.5e6); assert.ok(Math.abs(b.length * 8 / 112000 - END - FILE.pad) < .2); assert.ok((await readFile(new URL(FILE.hum))).length < 1e5);
});
// ---- the clock, with a sound card made of nothing
function card() {
  const log = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }), node = k => ({ kind: k, gain: param(), frequency: param(), connect() {}, disconnect() {}, start(t, o) { log.push([k, t, o]); }, stop() { log.push(['stop ' + k]); } });
  const ctx = { state: 'running', currentTime: 0, createBufferSource: () => node('src'), createGain: () => node('gain'), createBiquadFilter: () => node('low'), createOscillator: () => node('osc') }; return { ctx, log, tap: { ctx, mus: {}, sfx: {}, wet: {}, musWet: {}, music: 1, loud: 1 } };
}
function rig(o = {}) { let t = 100; const c = card(), K = { audio: { get tap() { return o.none ? null : c.tap; } } }; class Offline { async decodeAudioData() { if (o.broken) throw new Error('no'); return { duration: 96.2 }; } } const S = createSong(K, { clock: () => t, get: async () => new ArrayBuffer(8), Offline }); return { S, c, go(d, sound = true) { t += d; if (sound && c.ctx.state === 'running') c.ctx.currentTime += d; } }; }
test('T without a sound card runs to the end and stops there', async () => {
  const { S, go } = rig({ none: true }); assert.equal(S.T, 0); assert.equal(S.running, false); S.play(); let last = 0; for (let i = 0; i < 1000; i++) { go(.1); const T = S.T; assert.ok(T >= last); last = T; } assert.equal(last, END); assert.equal(S.running, false); S.dispose();
});
test('T follows the sound, runs on when the card falls asleep, and the sound joins again at the right place', async () => {
  const { S, c, go } = rig(); assert.equal(await S.load(), true); S.play(); assert.equal(S.sounding, true); let last = 0; const step = (n, d = .05, s = true) => { for (let i = 0; i < n; i++) { go(d, s); const T = S.T; assert.ok(T >= last - 1e-9, `${T} after ${last}`); last = T; } };
  step(200); assert.ok(Math.abs(last - 10) < .1); c.ctx.state = 'suspended'; step(100); assert.equal(S.sounding, false); assert.ok(Math.abs(last - 15) < .1); c.ctx.state = 'running'; step(1); assert.equal(S.sounding, true); const s = c.log.filter(l => l[0] === 'src').at(-1); assert.ok(Math.abs(s[2] - FILE.pad - last) < .1, 'the sound begins where the film is');
  step(20, .05, false); assert.ok(last > 15.9, 'a card that hangs does not hold the film'); step(40); assert.ok(Math.abs(last - 18.05) < .3); S.stop(); assert.equal(S.running, false); const T = S.T; go(5); assert.equal(S.T, T); S.play({ from: 48 }); assert.ok(Math.abs(S.T - 48) < .05); S.dispose();
});
test('the song comes while the film runs already: it joins; a file that cannot be read costs nothing', async () => {
  const a = rig(); a.S.play(); a.go(3); assert.ok(Math.abs(a.S.T - 3) < 1e-6); assert.equal(a.S.sounding, false); await a.S.load(); a.go(.1); a.S.T; assert.equal(a.S.sounding, true); a.S.dispose();
  const w = console.warn; console.warn = () => {}; const b = rig({ broken: true, none: true }); assert.equal(await b.S.load(), false); console.warn = w; b.S.play(); b.go(2); assert.ok(Math.abs(b.S.T - 2) < 1e-6); b.S.dispose();
});
test('from afar: nothing out of reach, softer the farther, never under the film', async () => {
  for (const r of Object.values(REACH)) { assert.equal(heardAt(r, r), 0); assert.ok(heardAt(2, r) === 1 && heardAt(r * .3, r) > heardAt(r * .6, r)); }
  const { S, c, go } = rig(); assert.equal(S.far(60), 0); S.far(5); await new Promise(r => setTimeout(r, 5)); for (let i = 0; i < 10; i++) { go(.1); S.far(5); } assert.ok(c.log.some(l => l[0] === 'src'), 'she hums'); for (let i = 0; i < 30; i++) { go(.1); S.far(5, 'box'); } assert.equal(c.log.filter(l => l[0] === 'osc').length, HOOK.length * 3); S.play(); assert.equal(S.far(5, 'box'), 0); S.dispose();
});
