// The sound of The Last Guest: its moments, its length, its clock.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { END, GUEST as G } from '../../web/sky/echo/rose/guest_cues.js';
import { PAD } from '../../web/sky/echo/rose/song.js';
import { createGuestSong } from '../../web/sky/echo/rose/guest_song.js';
import { at } from '../../web/sky/echo/rose/files.js';
const text = f => readFile(new URL('../../' + f, import.meta.url), 'utf8'), wait = () => new Promise(r => setTimeout(r, 0));
test('the moments are what the script was given, in the order of the story, with two seconds of nothing after the last candle', async () => {
  const D = JSON.parse(await text('art/sky/rose_sound/guest_times.json')); assert.equal(D.end, END); for (const k in G) assert.deepEqual(G[k], D[k], k);
  const all = [G.hat, G.wave, G.crown, G.eye, G.needle, G.shadow, G.party, G.strokes, G.pull, G.sew, G.thirteen, G.midnight, G.back, ...G.smile, G.card, G.thread, ...G.candles, ...G.chairs, G.last, G.place, G.hand, ...G.strike, G.unravel[0], G.hatfall, G.boot, G.open, G.breath, G.window, G.empty, G.spool[0], G.hum, END];
  for (let i = 1; i < all.length; i++) assert.ok(all[i] > all[i - 1], `${i}: ${all[i]}`); assert.ok(G.chairs[0] - G.candles[3] >= 1.99); assert.ok(G.strokes + 11 * D.beat < G.pull, 'twelve strokes, then she pulls');
  for (let i = 1; i < D.lamp.length; i++) assert.ok(D.lamp[i][0] - D.lamp[i - 1][0] > .5, 'never more than two flashes a second'); for (let i = 1; i < D.teller.length; i++) assert.ok(D.teller[i] > D.teller[i - 1]);
});
test('the file is as long as the film, and small', async () => { const n = (await readFile(new URL(at('guest')))).length; assert.ok(Math.abs(n * 8 / 96000 - PAD - END - 1) < .25); assert.ok(n < 1.2e6); });
test('the clock of the film: with the file, and without any sound', async () => {
  let t = 5; const log = [], asked = [], param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }), node = () => ({ gain: param(), connect() {}, disconnect() {}, start(...a) { log.push(a); }, stop() {} }), ctx = { state: 'running', currentTime: 0, createBufferSource: node, createGain: node };
  class Offline { async decodeAudioData() { return {}; } } const o = { clock: () => t, Offline, get: async u => { asked.push(u.split('/').at(-1)); return new ArrayBuffer(8); } }, go = d => { t += d; ctx.currentTime += d; };
  const S = createGuestSong({ audio: { tap: { ctx, mus: {}, music: 1 } } }, o); assert.equal(await S.load(), true); assert.deepEqual(asked, ['guest.mp3']); S.play(); assert.ok(S.sounding); assert.ok(Math.abs(log[0][1] - PAD) < .05); go(61); assert.ok(Math.abs(S.T - 61) < .1); go(40); assert.equal(S.T, END); assert.equal(S.running, false); S.dispose();
  const Q = createGuestSong({}, o); Q.play(); let last = 0; for (let i = 0; i < 1000; i++) { go(.1); assert.ok(Q.T >= last); last = Q.T; } assert.equal(last, END); Q.dispose();
});
