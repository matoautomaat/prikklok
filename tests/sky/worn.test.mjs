// WORN: the helmet and the armour you see on somebody. The shapes are plain numbers, so all of them are measured here on all bodies.
//   node --test tests/sky/worn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { helm, styleOf, wornOf } from '../../web/sky/echo/helm.js';
import { LOOKS, bodyOf, build, flat } from '../../web/sky/combat/worn_shapes.js';
import { packGear, cleanGear } from '../../web/sky/echo/mates_say.js';
import { ITEMS } from '../../web/sky/echo/rules/hero.js';

const root = new URL('../../', import.meta.url), EYE = eval(`(${readFileSync(new URL('web/sky/people.js', root), 'utf8').match(/const EYE = (\{[^}]*\})/)[1]})`);
function people() {
  const out = {}; for (const f of ['people', 'xin', 'asami', 'masker']) {
    const b = gunzipSync(readFileSync(new URL(`web/sky/assets/${f}.pack`, root))), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), off = 28 + n;
    const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], m = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [s, fn, top] = { 5120: [1, 'getInt8', 127], 5121: [1, 'getUint8', 255], 5122: [2, 'getInt16', 32767], 5123: [2, 'getUint16', 65535], 5126: [4, 'getFloat32', 1] }[a.componentType], st = v.byteStride || m * s, d = new DataView(b.buffer, b.byteOffset + off + (v.byteOffset || 0) + (a.byteOffset || 0)), o = []; for (let k = 0; k < a.count; k++) for (let q = 0; q < m; q++) o.push(d[fn](k * st + q * s, true) / (a.normalized ? top : 1)); return o; };
    const ex = j.scenes[0].extras; for (const w in ex) if (ex[w]?.bones) out[w] = { bones: ex[w].bones };
    for (const m of j.meshes) { const [w, k] = m.name.split('_'), a = m.primitives[0].attributes, P = acc(a.POSITION), q = Math.max(...P.map(Math.abs)) > 50 ? 8192 : 1; if (out[w]) out[w][k] = { position: P.map(v => v / q), skinIndex: acc(a.JOINTS_0), skinWeight: acc(a.WEIGHTS_0) }; }
  } return out;
}
const P = people(), WHO = Object.keys(EYE), body = who => bodyOf({ bones: P[who].bones, body: P[who].body, head: P[who].head.position, eye: EYE[who] });
const pieces = slot => Object.keys(ITEMS).filter(k => ITEMS[k].slot === slot);

test('every helmet and every harness in the rules has a look of its own', () => {
  for (const slot of ['helmet', 'chest', 'gloves', 'boots']) { const ids = pieces(slot), seen = new Set(); assert.ok(ids.length >= 7); for (const id of ids) { const k = styleOf(id); assert.notEqual(k, null, id); assert.ok(LOOKS[k], id); assert.ok(!seen.has(k), `${id}: the look of another`); seen.add(k); } }
  assert.equal(styleOf('helmet9'), null); assert.equal(styleOf('__proto__'), null); assert.equal(styleOf(undefined), null);
});

test('it fits everybody: light enough, sound numbers, tied to bones that are there', () => {
  assert.deepEqual([...WHO].sort(), ['asami', 'bo', 'lan', 'masker', 'xin']);
  for (const who of WHO) { const B = body(who), n = P[who].bones.length; for (const chest of pieces('chest')) { const k = styleOf(chest), n_ = k === 'titan' ? 6 : k, helmet = `helmet${n_}`, s = build(B, { helmet, chest, gloves: `gloves${n_}`, boots: `boots${n_}` });
    assert.ok(s.tris > 300 && s.tris <= 2500, `${who} ${chest}: ${s.tris}`); assert.equal(s.position.length, s.tris * 9);
    assert.ok(s.position.every(Number.isFinite) && s.normal.every(Number.isFinite) && s.color.every(v => v >= 0 && v < 4), `${who} ${chest}`);
    for (let i = 0; i < s.tris * 3; i++) { let w = 0; for (let j = 0; j < 4; j++) { w += s.skinWeight[i * 4 + j]; assert.ok(s.skinIndex[i * 4 + j] < n); } assert.ok(Math.abs(w - 1) < 1e-3, `${who} ${chest} ${i}: ${w}`); assert.ok(Math.abs(s.position[i * 3]) < 0.55 && s.position[i * 3 + 1] > -0.03 && s.position[i * 3 + 1] < 1.95, `${who} ${chest}`); } } }
});

test('you know a helmet by its outline', () => {
  const B = body('lan'), out = pieces('helmet').map(helmet => { const s = build(B, { helmet }), o = new Set(); for (let i = 0; i < s.position.length; i += 9) for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) { const c = 4 - a - b, q = j => (s.position[i + j] * a + s.position[i + 3 + j] * b + s.position[i + 6 + j] * c) / 4; o.add(`${Math.round(q(0) / 0.02)},${Math.round(q(1) / 0.02)}`); } return [helmet, o]; });
  for (const [a, A] of out) for (const [b, C] of out) if (a < b) { const both = [...A].filter(k => C.has(k)).length, all = new Set([...A, ...C]).size; assert.ok(both / all < 0.82, `${a} and ${b}: ${(both / all).toFixed(2)}`); }
});

test('a helmet leaves the eyes free, and the hair goes under it', () => {
  for (const who of WHO) { const B = body(who); for (const helmet of pieces('helmet')) { const s = build(B, { helmet });
    for (let i = 0; i < s.position.length; i += 3) { const [x, y, z] = s.position.slice(i, i + 3); assert.ok(!(z > 0.05 && Math.abs(x) < 0.05 && y < EYE[who] + 0.012), `${who} ${helmet}: before an eye, ${y - EYE[who]}`); }
    const far = P[who].hair, f = flat(B, far, helmet); let high = -9, was = -9; for (let i = 1; i < f.position.length; i += 3) { high = Math.max(high, f.position[i]); was = Math.max(was, far.position[i]); } assert.ok(high < EYE[who] + 0.045 + 0.16 && high <= was + 1e-6, `${who} ${helmet}: hair above it`);
    for (let i = 0; i < f.skinWeight.length; i += 4) assert.ok(Math.abs(f.skinWeight[i] + f.skinWeight[i + 1] + f.skinWeight[i + 2] + f.skinWeight[i + 3] - 1) < 0.02); } }
});

test('nothing on, or the suit of the storm: nothing to see', () => {
  assert.equal(wornOf(null), ''); assert.equal(wornOf({}), ''); assert.equal(wornOf({ worn: {} }), ''); assert.equal(wornOf({ form: 'storm', worn: { helmet: 'helmet3' } }), '');
  assert.equal(wornOf({ worn: { helmet: 'chest3', chest: 'nonsense' } }), ''); assert.equal(wornOf({ worn: { helmet: 'helmet3', chest: 'titan' } }), 'helmet3,titan,,');
});

test('the switch hides your helmet for you and for your friends, and nobody else can hide it for you', () => {
  const hero = { gear: { helmet: 'helmet2', chest: 'chest2' } }, w = { worn: hero.gear }; assert.equal(helm.shown, true);
  try { const open = cleanGear(packGear(hero)); assert.equal(open.bare, undefined); assert.equal(wornOf({ gear: open }, false), 'helmet2,chest2,,');
    helm.shown = false; assert.equal(wornOf(w), ',chest2,,'); assert.equal(wornOf({ gear: open }, false), 'helmet2,chest2,,', 'a friend has a switch of his own');
    const shut = cleanGear(packGear(hero)); assert.equal(shut.bare, true); assert.equal(shut.helmet, 'helmet2', 'it still counts'); helm.shown = true; assert.equal(wornOf({ gear: shut }, false), ',chest2,,'); } finally { helm.shown = true; }
  assert.equal(cleanGear(['helmet99', '__proto__', { a: 1 }, 7]), null);
});

test('gloves and boots are where the hands and feet are, left and right alike', () => {
  for (const who of WHO) { const B = body(who), names = P[who].bones.map(b => b[0]); for (let k = 0; k < 7; k++) for (const [slot, on] of [['gloves', /^(forearm|hand)_[lr]$/], ['boots', /^(shin|foot|toe)_[lr]$/]]) {
    const s = build(B, { [slot]: slot + k }), used = new Set(); let left = 0; for (let i = 0; i < s.tris * 3; i++) for (let j = 0; j < 4; j++) if (s.skinWeight[i * 4 + j] > 0) { const n = names[s.skinIndex[i * 4 + j]]; used.add(n); assert.match(n, on); if (n.endsWith('_l')) left++; }
    assert.ok(s.tris > 100 && s.tris <= 240, `${who} ${slot}${k}: ${s.tris}`); assert.equal(left * 2, s.tris * 3, `${who} ${slot}${k}`); assert.equal(used.size, slot === 'gloves' ? 4 : 6); } }
});
