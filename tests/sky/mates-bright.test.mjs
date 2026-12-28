// WOLKENTUIN: the small and medium spells of a friend while you only look on (echo/mates_bright.js). What it draws is counted here with a brush that only writes down; how it looks was seen in the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBright, ground, MOST } from '../../web/sky/echo/mates_bright.js';
import { SPELLS, isUltimate } from '../../web/sky/echo/rules/spells.js';
import { OWN_COLOUR } from '../../web/sky/combat/own_colour.js';

const IDS = Object.keys(SPELLS).map(Number).filter(id => !isUltimate(id) && ![1, 9, 15, 39, 43].includes(id)), WHO = Object.keys(OWN_COLOUR), red = c => (c >> 16 & 255) > 150 && (c >> 8 & 255) < 110 && (c & 255) < 110;
function brush() {
  const D = { list: [], reset() { D.list = []; }, top: () => Math.max(0, ...D.list.filter(q => q.k > .1).map(q => q.y)), strong: () => Math.max(0, ...D.list.map(q => q.k)), tris: () => D.list.reduce((n, q) => n + q.n, 0) };
  const add = (kind, col, k, n, ...v) => { for (const p of v) assert.ok([p.x, p.y, p.z, k].every(Number.isFinite), kind); D.list.push({ kind, col, k, n, y: Math.max(...v.map(p => p.y)) }); };
  D.ink = { quad: (a, b, c, d, col, k = 1) => add('quad', col, k, 2, a, b, c, d), stroke: (a, b, w, col, k = 1) => add('stroke', col, k, 2, a, b), loop: (p, y, r, w, col, k) => add('loop', col, k, 64, { x: p.x + r, y: p.y + y, z: p.z }) }; return D;
}
const o = { x: 0, y: 0, z: 0, hero: {}, skill: 0, load: 0, k: 1, low: true, dt: 1 / 30 }, camera = new T.PerspectiveCamera(), from = { x: 0, y: 1.05, z: 0 };
const event = (B, S, skill, stage, now, far = 0) => B.event(S, { type: 'spell', skill, stage, rank: 3, x: 0, y: 0, z: far, yaw: 0 }, now, from);

test('every small and medium spell stands up, higher than a person at its best, comes softly and lasts about a second', () => {
  for (const id of IDS) for (const stage of SPELLS[id].how === 'move' ? ['wind'] : ['start', 'peak']) {
    const D = brush(), B = createBright(D.ink, camera), S = {}; event(B, S, id, stage, 1000); D.reset(); B.draw(S, 1016, o); assert.ok(D.strong() < .3, `${id} ${stage} comes softly: ${D.strong()}`);
    let top = 0, last = 0; for (let t = 1016; t < 9000; t += 33) { D.reset(); B.draw(S, t, o); top = Math.max(top, D.top()); if (D.strong() > .1) last = t; }
    assert.ok(top > (id === 51 || id === 56 ? .8 : 1.4), `${id} ${stage} stands ${top}`); assert.ok(last - 1000 > 750, `${id} ${stage} lasts ${last - 1000}`); assert.equal(S.glow.length, 0, id + ' goes away');
  }
});

test('nothing of it is red, on the ground least of all, whoever casts it', () => {
  for (const c of [0xee2744, 0xff6317, 0xe2486c, 0xff0000]) assert.ok(!red(ground(c)), c.toString(16)); assert.equal(ground(0x22d67c), 0x22d67c);
  for (const who of WHO) for (const id of IDS) for (const stage of ['start', 'peak']) { const D = brush(), B = createBright(D.ink, camera), S = { who }; event(B, S, id, stage, 0); for (const dark of [0, 1]) { D.reset(); B.draw(S, 300, { ...o, dark }); for (const q of D.list) assert.ok(!red(q.col), `${who} ${id} ${q.col.toString(16)}`); } }
});

test('the cloud of 19 stays under him as long as he rides it, and goes when he steps off', () => {
  const D = brush(), B = createBright(D.ink, camera), S = {}; for (let t = 0; t < 6000; t += 33) { D.reset(); B.draw(S, t, { ...o, hero: { cloud: 1 } }); if (t > 500) assert.ok(D.strong() > .5, 't ' + t); }
  for (let t = 0; t < 600; t += 33) { D.reset(); B.draw(S, t, o); } assert.equal(D.list.length, 0);
});

test('light for a phone: at most a few at once, and never white over the picture', () => {
  const D = brush(), B = createBright(D.ink, camera), S = {}; for (let i = 0; i < 30; i++) event(B, S, IDS[i % IDS.length], i % 2 ? 'start' : 'peak', i * 5); assert.ok(S.glow.length <= MOST); B.draw(S, 400, { ...o, hero: { cloud: 1 }, skill: 16, load: 1 }); assert.ok(D.tris() < 2200, D.tris() + ' triangles'); for (const q of D.list) assert.notEqual(q.col, 0xffffff);
});

test('what stays ends when he says so', () => { const D = brush(), B = createBright(D.ink, camera), S = {}; event(B, S, 56, 'start', 0); B.draw(S, 500, o); assert.equal(S.glow.length, 1); event(B, S, 56, 'end', 600); B.draw(S, 1000, o); assert.equal(S.glow.length, 0); });

test('40, 55 and 59 come when the film is over: until then he gathers for them, and it goes the moment they are there', () => {
  for (const id of [40, 55, 59]) { const D = brush(), B = createBright(D.ink, camera), S = {}; B.event(S, { type: 'epic', skill: id }, 0, from); for (let t = 500; t < 12000; t += 100) { D.reset(); B.draw(S, t, o); assert.ok(D.top() > .8, id + ' at ' + t); assert.ok(D.tris() < 400); } B.comes(S, id, 12000); D.reset(); B.draw(S, 12400, o); assert.equal(D.list.length, 0); }
  const D = brush(), B = createBright(D.ink, camera), S = {}; B.event(S, { type: 'epic', skill: 8 }, 0, from); assert.ok(!S.glow?.length, 'the others are told themselves'); B.event(S, { type: 'epic', skill: 40 }, 0, from); B.draw(S, 21000, o); assert.equal(S.glow.length, 0, 'never for ever');
});

test('20, 28 and 33 are seen where he goes and where he comes out', () => {
  for (const id of [20, 28, 33]) { const D = brush(), B = createBright(D.ink, camera), S = {}; event(B, S, id, 'wind', 0); assert.equal(S.glow.length, 1, id + ''); event(B, S, id, 'end', 300, 6); assert.equal(S.glow.length, 2); event(B, S, id, 'wind', 400); event(B, S, id, 'end', 500, 1); assert.equal(S.glow.length, 3, 'on the same place once'); }
});

test('in daylight there is a fuller, darker edge (pale light on sunny grass was not seen); in the dark the picture is as it was; from further off larger', () => {
  const light = c => (c >> 16 & 255) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11;
  const shot = (dark, z = 0) => { const D = brush(), lens = new T.PerspectiveCamera(); lens.position.z = z; const B = createBright(D.ink, lens), S = {}; event(B, S, 38, 'start', 0); B.draw(S, 300, { ...o, dark }); return D; }, day = shot(0), night = shot(1), low = D => Math.min(...D.list.filter(q => q.k > .3).map(q => light(q.col)));
  assert.ok(day.list.length > night.list.length && low(day) < low(night) - 20, `${low(day)} ${low(night)}`); assert.ok(day.strong() <= .95 && day.tris() < 700, day.tris() + ''); assert.ok(shot(1, 25).top() > shot(1, 5).top() * 1.4);
});
