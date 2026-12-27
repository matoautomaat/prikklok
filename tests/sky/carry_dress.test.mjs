// WOLKENTUIN: a dress in somebody's arms (echo/drape.js), on the real shapes: it lies round both legs, bends at the knee, and is itself again when she stands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { read } from '../../web/sky/echo/folk_draw.js';
import { lay, rows, createDrape, draping } from '../../web/sky/echo/drape.js';

const load = (file, kind) => { let b = readFileSync(new URL(`../../web/sky/assets/${file}.pack`, import.meta.url)); if (b[0] === 0x1f) b = gunzipSync(b); const { extras, parts } = read(new Uint8Array(b)), names = extras.bones.human.map(q => q[0]); return { I: Object.fromEntries(names.map((n, i) => [n, i])), names, REST: extras.folk[kind].rest, near: parts[kind], far: parts[kind + '~'], light: parts[kind + '-'] /* a weak phone draws this one near by */ }; };
const DRESS = ['sable', 'eira', 'elowen', 'maud', 'orin', 'kael', 'vesperman'], all = [...DRESS.map(k => ['tales_' + k, k]), ['folk', 'princess']];

test('the skirt goes with the legs: nothing of it stays on the bones that hang straight down', () => {
  for (const [file, kind] of all) { const { I, names, REST, near, far, light } = load(file, kind); for (const part of [near, far, light]) { if (!part) continue; const p = rows(part, I, REST), n = lay(p, I, REST); assert.ok(n, kind); assert.ok(n.at.length > 60, kind);
    const free = new Set(['skf', 'skb', 'skl', 'skr'].map(k => I[k])); let left = 0; for (let k = 0; k < n.at.length; k++) for (let j = 0; j < 4; j++) if (n.W[k * 4 + j] && free.has(n.J[k * 4 + j])) left++;
    assert.equal(left, 0, `${kind}: points on ${names[I.skf]} and its like`); for (const v of n.P) assert.ok(Number.isFinite(v), kind); assert.ok(p.v < 65536, kind + ' fits the corners of 16 bits'); } }
});
test('enough points at the knee to bend, and the old ones keep their place in the list', () => {
  for (const [file, kind] of all) { const { I, REST, near } = load(file, kind), p = rows(near, I, REST); assert.ok(p.v >= near.v); for (let i = 0; i < near.v * 3; i++) assert.equal(p.P[i], near.P[i]); for (const c of p.I) assert.ok(c < p.v); }
});
test('set down: the dress is exactly what it was, and the light shape too', () => {
  for (const [file, kind] of all) { const { I, REST, near, far, light } = load(file, kind); const make = part => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(part.P.slice(), 3)); g.setAttribute('normal', new T.BufferAttribute(part.N.slice(), 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(part.J.slice(), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(part.W.slice(), 4, true)); g.setIndex(new T.BufferAttribute(part.I.slice(), 1)); return g; };
    const L = [near, far, light].filter(Boolean).map(part => ({ part, g: make(part) })), D = createDrape(L.map(q => ({ part: q.part, all: [{ g: q.g }] })), T, I, REST), same = when => { for (const { part, g } of L) { const A = g.attributes; for (const [k, a, s] of [['position', part.P, 3], ['normal', part.N, 4], ['skinIndex', part.J, 4], ['skinWeight', part.W, 4]]) for (let i = 0; i < part.v * s; i++) if (A[k].array[i] !== a[i]) assert.fail(`${kind} ${when}: ${k} ${i}`); assert.equal(g.index.count, part.I.length, `${kind} ${when}: no more corners than before`); } };
    same('before'); D.set(0.4); D.set(1); assert.ok(L.some(q => q.g.index.count > q.part.I.length || q.g.attributes.position.array.some((v, i) => i < q.part.v * 3 && v !== q.part.P[i])), kind + ' changes'); D.set(0.2); D.set(0); same('after'); D.set(1); D.set(0); same('a second time'); }
});
test('the dress is made for the shape that is drawn: a weak phone has a lighter one near by', () => {
  const pose = readFileSync(new URL('../../web/sky/echo/carry_pose.js', import.meta.url), 'utf8'), draw = readFileSync(new URL('../../web/sky/echo/folk_draw.js', import.meta.url), 'utf8');
  assert.match(pose, /of\(D\.lot\(P\.kindKey\)\.shape, \['near', 'pen'\]\)/); assert.match(draw, /geometry\(shape\)/); assert.ok(load('tales_kael', 'kael').light, 'the men have one');
});
test('the work on a dress comes in small steps, so nothing stands still when you lift', () => {
  const { I, REST, near } = load('tales_sable', 'sable'), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(near.P.slice(), 3)); for (const [k, l, m, n] of [['normal', near.N, 4, true], ['skinIndex', near.J, 4], ['skinWeight', near.W, 4]]) g.setAttribute(k, new T.BufferAttribute(l.slice(), m, n)); g.setIndex(new T.BufferAttribute(near.I.slice(), 1)); const was = g.attributes.position.array.slice(0, 300);
  const work = draping([{ part: near, all: [{ g }] }], T, I, REST); let n = 0, q; while (!(q = work.next()).done) n++; assert.ok(n > 60, `${n} steps`); assert.deepEqual(g.attributes.position.array.slice(0, 300), was); q.value.set(1); q.value.set(0); assert.deepEqual(g.attributes.position.array.slice(0, 300), was);
  const carry = readFileSync(new URL('../../web/sky/echo/carry.js', import.meta.url), 'utf8'); assert.match(carry, /if \(soon\) hold\.ready\(soon\)/);
});
