// ECHO ISLES: everything you can put on. That every thing exists, fits everybody, stays small, and that nobody wears what he did not find.
//   node --test tests/sky/wear.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { TROPHIES } from '../../web/sky/echo/rules/wear.js';
import { WEAR, WEAR_ID, SLOTS, FREE, allowed, wearAt } from '../../web/sky/echo/rules/wear.js';
import { LANDS, MILESTONES, PEOPLE_FOUND } from '../../web/sky/echo/rules/treasures.js';
import { shapeOf } from '../../web/sky/echo/finds_hints.js';
import { createProfile } from '../../web/sky/profile.js';
import { texts } from '../../web/sky/texts.js';

const web = f => new URL('../../web/sky/' + f, import.meta.url), size = f => statSync(web(f)).size, code = f => readFileSync(web(f), 'utf8');
const glb = gunzipSync(readFileSync(web('assets/wear.pack'))), json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()), names = json.meshes.map(m => m.name), extras = json.scenes[0].extras;
const who = [...code('people.js').match(/export const PEOPLE = \{([\s\S]*?)\n\};/)[1].matchAll(/^ {2}(\w+): \{ name/gm)].map(m => m[1]);

test('the list: fifteen things, six umbrellas, two cloths, each with an English and a Chinese name', () => {
  assert.equal(WEAR.filter(q => SLOTS.includes(q.slot)).length, 15); assert.deepEqual(WEAR.filter(q => q.slot === 'umbrella').map(q => q.n), [6, 7, 8, 9, 10, 11]); assert.deepEqual(WEAR.filter(q => q.slot === 'cloth').map(q => q.n), [6, 7]);
  assert.equal(new Set(WEAR.map(q => q.id)).size, WEAR.length); for (const q of WEAR) { assert.ok(q.name[0].length > 2 && /[\u4e00-\u9fff]/.test(q.name[1]), q.id); assert.ok(!shapeOf(q.id).includes('r="10"'), `${q.id}: no dark shape`); }
});
test('every thing can be found, and at one place only', () => {
  const from = [...LANDS.flatMap(l => l.chests.map(c => c.gives)), ...MILESTONES.map(m => m.gives), ...PEOPLE_FOUND.map(q => q.gives), ...TROPHIES.map(q => q.id)].filter(Boolean);
  assert.deepEqual(from.slice().sort(), WEAR.map(q => q.id).sort());
});
test('the shapes: one file under 300 kB, one mesh each, small enough, a fit for everybody', () => {
  assert.ok(size('assets/wear.pack') < 300e3); assert.ok(size('assets/wear.webp') < 120e3); assert.ok(size('assets/wear_icons.webp') < 90e3);
  for (const q of WEAR.filter(o => SLOTS.includes(o.slot))) { const L = names.filter(n => n === q.id || n.startsWith(q.id + '_')); assert.ok(L.length, q.id); }
  for (const m of json.meshes) assert.ok(json.accessors[m.primitives[0].indices].count / 3 < 5200 && m.primitives.length === 1, m.name);
  assert.ok(who.length >= 4); for (const k of who) { assert.ok(extras.fits[k], `no fit for ${k}`); assert.ok(names.includes('fox_' + k), `no mask for ${k}`); assert.ok(names.includes('straps_' + k), `no straps for ${k}`); }
});
test('the pictures: every umbrella and every cloth for everybody, only fetched when worn', () => {
  for (const q of WEAR.filter(o => o.slot === 'umbrella')) assert.ok(size(`assets/people/silk_${q.n}.webp`) < 95e3, q.id);
  for (const k of who) for (const n of [6, 7]) { assert.ok(size(`assets/people/${k}_${n}s.webp`) < 160e3, `${k} ${n}`); for (const e of ['', 'f']) assert.ok(existsSync(web(`assets/people/${k}_${n}${e}.webp`)), `${k}_${n}${e}`); }
});
test('only what you found: the rest falls back, the first six stay free', () => {
  const look = { who: 'bo', palette: 7, umbrella: 8, head: 'straw', face: 'fox', back: 'lamp' };
  assert.deepEqual(allowed(look, []), { who: 'bo', palette: 0, umbrella: 0, head: '', face: '', back: '' }); assert.deepEqual(allowed(look, ['straw', 'u_stars', 'c_bloom']), { ...look, face: '', back: '' });
  for (let i = 0; i < FREE; i++) assert.equal(allowed({ palette: i, umbrella: i }, []).umbrella, i); assert.equal(allowed({ head: 'lamp' }, ['lamp']).head, '', 'a lantern is no hat'); assert.equal(wearAt('umbrella', 8).id, 'u_stars');
});
test('it is still on after a reload, and nonsense is not', () => {
  const kept = {}, store = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, make = () => createProfile('me', store); const a = make(); if (!Object.keys(kept).length) a.setLook({}); a.setLook({ who: 'lan', head: 'panda', face: 'shades', back: 'wings', umbrella: 9, palette: 6 });
  const l = make().look; assert.deepEqual([l.head, l.face, l.back, l.umbrella, l.palette], ['panda', 'shades', 'wings', 9, 6]); a.setLook({ head: 'wings', back: 'rubbish', umbrella: 99 }); assert.deepEqual([a.look.head, a.look.back], ['', '']); assert.ok(a.look.umbrella < 12);
});
test('the words are there in both languages', () => {
  for (const lang of ['nl', 'zh']) { const t = texts(lang); for (const k of ['wear.head', 'wear.face', 'wear.back', 'wear.later', 'colour', 'umbrella']) assert.ok(t(k) && t(k) !== k, `${k} ${lang}`); }
});
