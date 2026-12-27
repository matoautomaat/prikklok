// Small screens: the name of somebody in Vesper's hall is never behind the small map or the quest line, and on a low phone Dance does not stand on Carry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aside, boxOf, TOP, LOW, ROOM } from '../../web/sky/echo/vesper/beside.js';
const map = { left: 10, top: 10, right: 96, bottom: 94 }, line = { left: 10, top: 97, right: 210, bottom: 150 }, B = [map, line], free = (o, w, h) => B.every(b => o.x - w / 2 >= b.right || o.x + w / 2 <= b.left || o.y - h >= b.bottom || o.y <= b.top);

test('a name that is free stays where it is', () => { assert.deepEqual(aside(500, 140, 100, 46, B), { x: 500, y: 140, side: '' }); assert.deepEqual(aside(500, 140, 100, 46, []), { x: 500, y: 140, side: '' }); });
test('wherever the head is, on every phone: before neither of the two and on the screen', () => {
  for (const [W, H] of [[568, 320], [844, 390], [390, 844], [320, 568]]) for (let x = 60; x < W - 58; x += 7) for (let y = 100; y <= H - LOW; y += 5) for (const was of ['', 'right', 'left', 'under', 'over']) { const o = aside(x, y, 100, 46, B, was, W, H); assert.ok(free(o, 100, 46), `${W} ${x} ${y} ${was} -> ${JSON.stringify(o)}`); assert.ok(o.x - 50 >= 0 && o.x + 50 <= W && (!o.side || o.y - 46 >= TOP && o.y <= H - LOW)); if (!o.side) assert.ok(o.x === x && o.y === y); }
});
test('three heads close together: no name on another one', () => {
  const on = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; for (let x = 120; x < 460; x += 9) for (let y = 110; y < 200; y += 7) for (const d of [0, 30, 70]) { const set = [...B]; for (const [k, w, h] of [[0, 88, 44], [-1, 104, 46], [1, 132, 46]]) { const o = aside(Math.min(568 - 8 - w / 2, x + k * d) /* the hall keeps them on the screen */, y - k * 4, w, h, set, '', 568, 320); set.push(boxOf(o, w, h)); } for (let i = 2; i < 5; i++) for (let j = 0; j < i; j++) assert.ok(!on(set[i], set[j]), `${x} ${y} ${d}: ${i} on ${j}`); }
});
test('it changes sides only when another one is clearly nearer', () => { const a = aside(212, 172, 100, 46, B); assert.equal(a.side, 'under'); assert.equal(aside(240, 170, 100, 46, B).side, 'right'); assert.equal(aside(222, 174, 100, 46, B, 'under').side, 'under'); assert.equal(aside(232, 178, 100, 46, B, 'right').side, 'right'); });
test('the hall asks for it, and measures not in every picture', () => { const s = readFileSync(new URL('../../web/sky/echo/vesper/hall.js', import.meta.url), 'utf8'); assert.match(s, /aside\(x0, y0/); assert.match(s, /boxT = n \+ 400/); });
test('a low phone lying down: Dance beside the chat, not under it', () => { const s = readFileSync(new URL('../../web/sky/echo/online.js', import.meta.url), 'utf8'); assert.match(s, /orientation:landscape\) and \(max-height:389px\)\{\.sky \.da-btn\{top:calc\(var\(--t\) \+ 92px\);right:calc\(var\(--r\) \+ 48px\)/); });
