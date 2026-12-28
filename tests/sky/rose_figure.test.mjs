// The Hundred-Year Night: the Uninvited, the old lady, the chair, the clock of thirteen hours and the spool are whole, light enough for a phone, and move with bones that exist
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readPack } from '../../web/sky/echo/beasts.js';
import { chair, create, HOLD, piece, TALL, TREAD } from '../../web/sky/echo/rose/figure.js';
import recipe from '../../web/sky/echo/beasts/uninvited.js';

const open = p => { const raw = readFileSync(new URL(`../../web/sky/assets/${p}.pack`, import.meta.url)); return { kb: raw.length / 1024, f: readPack(raw[0] === 0x1f ? new Uint8Array(gunzipSync(raw)) : new Uint8Array(raw)).find(Boolean) }; };

test('the giant: 25 bones with the names the fight uses, under 200 kB', () => {
  const { kb, f } = open('beasts/uninvited'), names = f.bones.map(b => b[0]); assert.ok(kb < 200, kb + ' kB'); assert.equal(names.length, 25); assert.ok(f.h > 7.5 && f.h < 9.5, f.h);
  for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'hl1', 'hl3', 'hr3', 'pl1', 'pl3', 'pr3', 'x_hair1', 'x_hair2', 'x_shawl_l', 'x_shawl_r', 'x_hem_f', 'x_hem_b', 'x_thread_l', 'x_thread_r']) assert.ok(names.includes(n), n); assert.ok(TALL <= f.h);
});
test('every movement the quest asks for is there', () => { const a = recipe.grown.do; for (const k of ['attack', 'sweep', 'walls', 'clock', 'unravel', 'hit', 'broken', 'kneel', 'chair', 'fall', 'stoop', 'tread']) assert.ok(a[k]?.keys?.length, k); });
test('the small pieces: light, in metres, and the hands of the clock can turn', () => {
  for (const [n, h, kb] of [['chair', 1.075, 60], ['lady', 1.4, 100], ['clock13', 1.13, 60], ['spool', .5, 40], ['hat', .17, 60]]) { const o = open('rose/' + n); assert.ok(o.kb < kb, `${n} ${o.kb}`); assert.ok(Math.abs(o.f.h - h) < .12, `${n} ${o.f.h}`); }
  const c = open('rose/clock13').f.bones.map(b => b[0]); assert.ok(c.includes('x_hour') && c.includes('x_minute')); const l = open('rose/lady').f.bones.map(b => b[0]); for (const b of ['head', 'chest', 'x_hat', 'x_ball', ...Object.keys(HOLD.lap.pose), ...Object.keys(HOLD.give.pose)]) assert.ok(l.includes(b), b); for (const [i, b] of open('rose/lady').f.bones.entries()) assert.ok(b[1] < i, 'a parent stands before its children: ' + b[0]);
  for (const f of [chair, create, piece]) assert.equal(typeof f, 'function');
});
test('her heavy walk: two uneven steps, she stands still after each, and never goes back', () => {
  let was = 0; for (let t = 0; t < TREAD.secs * 2; t += .02) { const m = TREAD.at(t); assert.ok(m >= was - 1e-9); was = m; } assert.ok(Math.abs(TREAD.at(TREAD.secs) - TREAD.far) < 1e-6); assert.equal(TREAD.at(1.2), TREAD.at(1.8)); assert.equal(TREAD.at(2.7), TREAD.at(3.3)); assert.ok(TREAD.at(1.5) > TREAD.far * .55); assert.equal(recipe.grown.do.tread.dur, TREAD.secs);
});
