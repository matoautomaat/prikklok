// ECHO ISLES, your own hero: what may be kept, that a build never changes how you play, that every head of hair is whole and light, that old saves stay as they were, and that the mirror never keeps anything by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { VERSION, KEYS, PARTS, WORDS, STARTS, HAIR, SKIN, cleanOwn, sameOwn } from '../../web/sky/own/record.js';
import { buildBody, buildFace, NOSE, JAW, BUILDS } from '../../web/sky/own/shape.js';
import { skull, growHair } from '../../web/sky/own/hair.js';
import { createMirror, PAGES } from '../../web/sky/own/mirror.js';
import { placeOf } from '../../web/sky/own/wharf.js';
import { cleanLook } from '../../web/sky/echo/together.js';
import { OWN } from '../../web/sky/echo/rules/wear.js';
import { createProfile } from '../../web/sky/profile.js';

const real = globalThis.fetch; globalThis.fetch = async u => (String(u).startsWith('file:') ? new Response(fs.readFileSync(fileURLToPath(String(u).split('?')[0]))) : real(u)); globalThis.createImageBitmap ??= async () => ({ width: 4, height: 4, close() {} }); globalThis.self ??= globalThis;
const { loadPack } = await import('../../web/sky/look.js'), { unpack } = await import('../../web/sky/people.js'), pack = async who => { const g = {}, p = await loadPack(who === 'xin' ? who : 'people'); p.scene.traverse(o => { if (o.isMesh) g[o.name] = unpack(o.geometry); }); return { g, info: p.scene.userData }; };
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

test('eight adults to begin with, at least twelve heads of hair, ten skins, four builds; every choice has a word in two languages', () => {
  assert.equal(STARTS.length, 8); assert.ok(HAIR.length >= 12); assert.ok(SKIN.length >= 8); assert.equal(PARTS.build[0], 4); assert.equal(BUILDS.length, 4);
  for (const s of STARTS) assert.deepEqual(cleanOwn(s), s); assert.equal(new Set(STARTS.map(s => JSON.stringify(s))).size, 8); assert.equal(new Set(STARTS.map(s => s.hair)).size, 8); assert.ok(new Set(STARTS.map(s => s.skin)).size >= 7);
  assert.deepEqual(Object.fromEntries(Object.entries(PARTS).map(([k, [n]]) => [k, n])), OWN, 'the rules know as many as the mirror shows');
  for (const [k, [n, w]] of Object.entries(PARTS)) { assert.equal(w.length, 2, k); if (WORDS[k]) { assert.equal(WORDS[k].length, n, k); for (const q of WORDS[k]) assert.ok(q.length === 2 && q.every(Boolean), k); } } for (const h of HAIR) assert.ok(h.length === 3 && h.every(Boolean));
});
test('only known values are kept: a whole record, or none', () => {
  for (const v of [null, undefined, 3, 'x', [], {}, { v: 2 }, { v: '1' }, { v: VERSION + 1, hair: 3 }]) assert.equal(cleanOwn(v), null);
  const o = cleanOwn({ v: 1, skin: 99, hair: -1, tone: 1.5, brow: '2', eye: NaN, build: 3, extra: '<b>', __proto__: { nose: 2 } }); assert.deepEqual(Object.keys(o), ['v', ...KEYS]); assert.deepEqual([o.skin, o.hair, o.tone, o.brow, o.eye, o.nose, o.build], [0, 0, 0, 0, 0, 0, 3]);
});
test('your friends see it; who has none sends what he always sent', () => {
  const l = { who: 'bo', palette: 2, umbrella: 3 }; assert.deepEqual(cleanLook(l), l); assert.equal('own' in cleanLook({ ...l, own: { v: 9 } }), false); assert.deepEqual(cleanLook({ ...l, own: STARTS[3] }).own, STARTS[3]);
  assert.ok(JSON.stringify(cleanLook({ ...l, own: STARTS[5] })).length < 420, 'a small message');
});
test('an old save opens with its look, and the last hero you kept stays when you are somebody else for a while', () => {
  const s = box(), P = createProfile('me', s); P.setLook({ who: 'xin', palette: 1 }); assert.equal('own' in P.look, false); assert.equal(P.kept, null); const key = [...s.m.keys()].find(k => /me/.test(k)); assert.ok(!/"own":|"kept":/.test(s.m.get(key)));
  P.keep(STARTS[2]); let Q = createProfile('me', s); assert.deepEqual(Q.look.own, STARTS[2]); assert.equal(Q.look.who, 'xin'); assert.equal(Q.look.palette, 1); Q.setLook({ own: null }); Q = createProfile('me', s); assert.equal('own' in Q.look, false); assert.deepEqual(Q.kept, STARTS[2]); Q.keep({ v: 7 }); assert.deepEqual(Q.kept, STARTS[2]);
});
test('the mirror: nothing is kept until you say so; undo, back and the last one you kept', () => {
  const s = createProfile('me', box()), seen = [], sides = [], M = createMirror({ t: { lang: 'en' }, icon: () => '', esc: x => x, save: s, show: o => seen.push(o), turn: a => sides.push(a), light() {} }), last = () => seen.at(-1), d = q => M.tap(q);
  assert.equal(d({ part: 'hair', v: '3' }), false); d({ own: 'on' }); assert.ok(M.on); assert.deepEqual(last(), STARTS[0]); assert.equal(s.look.own ?? null, null); d({ begin: '4' }); d({ part: 'hair', v: '9' }); assert.equal(last().hair, 9); d({ own: 'undo' }); assert.deepEqual(last(), STARTS[4]); d({ own: 'undo' }); assert.deepEqual(last(), STARTS[0]); assert.equal(d({ own: 'undo' }), false);
  d({ begin: '1' }); d({ own: 'back' }); assert.equal(last(), null, 'as you were'); assert.equal(s.kept, null); d({ own: 'on' }); d({ begin: '6' }); d({ own: 'keep' }); assert.ok(!M.on); assert.deepEqual(s.look.own, STARTS[6]);
  d({ own: 'open' }); d({ begin: '2' }); d({ part: 'skin', v: '1' }); d({ own: 'last' }); assert.deepEqual(last(), STARTS[6]); d({ own: 'undo' }); assert.equal(last().skin, 1); M.leave(); assert.deepEqual(last(), STARTS[6]); assert.deepEqual(s.look.own, STARTS[6]); d({ own: 'off' }); assert.equal(last(), null); d({ own: 'on' }); assert.ok(!M.on, 'one tap back to the last one'); assert.deepEqual(s.look.own, STARTS[6]);
  d({ own: 'open' }); for (const k of ['front', 'side', 'behind']) d({ side: k }); assert.ok(new Set(sides).size >= 3); assert.deepEqual([...new Set(PAGES.flatMap(p => p[1]))].sort(), [...KEYS].sort(), 'every part has its place'); for (const [k] of PAGES) { d({ mirror: k }); assert.ok(M.html().includes('data-own="keep"')); }
  d({ part: 'hair', v: '999' }); assert.ok(M.now.hair < HAIR.length); d({ part: '__proto__', v: '1' }); assert.deepEqual(Object.keys(M.now), ['v', ...KEYS]);
});
test('a build changes no height, no reach, no hand, no foot, for all three sets of clothes', async () => {
  for (const who of ['lan', 'bo', 'xin']) {
    const { g, info } = await pack(who), a = g[`${who}_body`].attributes, bones = info[who].bones, name = i => bones[i][0], b0 = [1e9, -1e9]; for (let i = 0; i < a.position.count; i++) { b0[0] = Math.min(b0[0], a.position.getY(i)); b0[1] = Math.max(b0[1], a.position.getY(i)); } const wide = [];
    for (let k = 0; k < 4; k++) {
      const p = buildBody(a, bones, k); assert.ok(p.every(Number.isFinite)); let lo = 1e9, hi = -1e9, w = 0; for (let i = 0; i < a.position.count; i++) { lo = Math.min(lo, p[i * 3 + 1]); hi = Math.max(hi, p[i * 3 + 1]); if (/^(hips|spine|chest)/.test(name(a.skinIndex.getX(i)))) w += Math.abs(p[i * 3]); const j = a.skinIndex.getX(i); if (a.skinWeight.getX(i) > 0.99 && /^(hand|foot|toe|finger|head)/.test(name(j))) for (let c = 0; c < 3; c++) assert.ok(Math.abs(p[i * 3 + c] - a.position.getComponent(i, c)) < 1e-5, `${who} ${k} ${name(j)}`); }
      assert.ok(Math.abs(lo - b0[0]) < 0.004 && Math.abs(hi - b0[1]) < 0.012, `${who} ${k} height ${lo} ${hi} was ${b0}`); wide.push(w);
    }
    assert.ok(wide[1] > wide[0] * 1.02 && wide[3] > wide[0] * 1.02, 'you do see it');
  }
});
test('every head of hair is whole, sits on bones that exist and is light enough for a phone; a nose or a jaw is only a small change', async () => {
  const { g } = await pack('xin'), h = g.xin_head, S = skull(h), n0 = h.attributes.position;
  for (const [id] of HAIR) { const q = growHair(S, id), n = q.position.length / 3; assert.ok(n > 0, id); for (const k of ['position', 'normal', 'uv', 'skinWeight']) assert.ok(q[k].every(Number.isFinite), `${id} ${k}`); assert.ok(q.index.every(i => i < n), id); assert.ok(q.skinIndex.every(i => i <= 4)); assert.ok(q.index.length / 3 < 11000, `${id}: ${q.index.length / 3} triangles`);
    for (let i = 0; i < n; i++) assert.ok(Math.abs(q.position[i * 3]) < 0.26 && q.position[i * 3 + 1] > 0.75 && q.position[i * 3 + 1] < 1.75 && Math.abs(q.position[i * 3 + 2]) < 0.32, `${id}: a lock flies away`); }
  const base = buildFace(n0, 0, 0); for (let a = 0; a < NOSE.length; a++) for (let b = 0; b < JAW.length; b++) { const p = buildFace(n0, a, b); assert.ok(p.every(Number.isFinite)); let m = 0; for (let i = 0; i < p.length; i++) m = Math.max(m, Math.abs(p[i] - base[i])); assert.ok(m < 0.02, `${a} ${b}: ${m}`); }
});
test('the mirror at the wharf stands level, beside the gate, not in the way; no harbour, no mirror', async () => {
  const { makeCourse } = await import('../../web/sky/places/isles.js'), C = makeCourse({ level: 2 }), m = placeOf(C), g = C.harbour.gate; assert.ok(m); const d = Math.hypot(m.x - g.x, m.z - g.z); assert.ok(d > 2.4 && d < 5, 'beside it: ' + d); assert.equal(placeOf({}), null);
});
test('the small portrait is drawn for every choice, whole and without strange numbers', async () => {
  const { badge, badgeUrl } = await import('../../web/sky/own/badge.js'), seen = new Set(); for (const k of KEYS) for (let i = 0; i < PARTS[k][0]; i++) { const s = badge({ ...STARTS[3], [k]: i }); assert.ok(s.startsWith('<svg') && !/NaN|undefined|null/.test(s), `${k} ${i}`); seen.add(s); assert.ok(s.length < 5000); } assert.ok(seen.size > 40); assert.ok(!/[ "']/.test(badgeUrl(STARTS[0]).slice(5, -2).replace(/'/g, '')));
});
