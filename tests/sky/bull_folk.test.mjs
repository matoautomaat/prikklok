// The peaceful ones of the Horned Kingdom (echo/bull/who.js, people.js): everybody has a free place to stand, a way that can be walked, words in both languages, and is nobody to fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/peak.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { PLACED } from '../../web/sky/places/bull_town.js';
import { TROOPS } from '../../web/sky/places/bull_guard.js';
import { PEOPLE, atAnvil } from '../../web/sky/echo/bull/who.js';
import { DOES } from '../../web/sky/echo/beasts/_folk.js';
import { BY_ID, SPECIES } from '../../web/sky/echo/rules/species.js';

const forges = PLACED.filter(p => p[0] === 'forge'), at = p => (p.forge !== undefined ? atAnvil(forges[p.forge]) : p.at);
test('everybody stands free, on the ground, and has somebody or something to do', async () => {
  const C = makeCourse(); C.late(); const nav = createNav(C); assert.ok(PEOPLE.length >= 12); assert.equal(new Set(PEOPLE.map(p => p.id)).size, PEOPLE.length);
  for (const p of PEOPLE) { const [x, z, yaw] = at(p), y = nav.floor(x, z, 7.5); assert.ok(y > -1 && y < 7, `${p.id} has ground (${y})`); assert.ok(nav.free(x, y, z, .5), `${p.id} stands in something at ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(Number.isFinite(yaw)); assert.ok(DOES[p.does], p.does);
    for (const q of PEOPLE) if (q !== p) { const [a, b] = at(q); assert.ok(Math.hypot(a - x, b - z) > 1.2, `${p.id} and ${q.id}`); } if (p.pals) assert.equal(PEOPLE.find(q => q.id === p.pals).pals, p.id);
    if (p.path) for (let i = 1; i < p.path.length; i++) { const [a, b] = p.path[i - 1], [c, d] = p.path[i]; const o = nav.join({ x: a, y: nav.floor(a, b, 7.5), z: b, r: .5, h: 2, walk: 1.2 }); nav.put(o, a, o.y, b, 0); nav.go(o, c, d, 1.2); for (let k = 0; k < 60 * 40 && o.going; k++) nav.move(o, 1 / 60, null); nav.leave(o); assert.ok(Math.hypot(o.x - c, o.z - d) < .8, `${p.id} gets to ${c}, ${d}: ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`); } }
});
test('nobody lives on the parade ground or on a post of the guards', () => {
  for (const p of PEOPLE) { const [x, z] = at(p); for (const t of TROOPS) { if (t.id === 'pk_hornparade') assert.ok(Math.hypot(x - t.x, z - t.z) > 18, p.id); for (const q of t.posts || []) assert.ok(Math.hypot(x - q[0], z - q[1]) > 2.5, p.id); } }
});
test('words in English and Chinese, short enough for a balloon', () => {
  for (const p of PEOPLE) for (const l of [p.name, ...p.says]) { assert.equal(l.length, 2); assert.match(l[1], /[\u4e00-\u9fff]/); assert.doesNotMatch(l[0], /[\u4e00-\u9fff]/); assert.ok(l[0].length <= 120 && l[1].length <= 48, l[0]); }
});
test('they are no foes and in no list: only a body', async () => {
  for (const k of new Set(PEOPLE.map(p => p.kind))) { assert.ok(!SPECIES.some(s => s.id === k)); assert.ok(!Object.keys(BY_ID).includes(k)); for (const f of [k, k + '_light']) assert.ok(existsSync(new URL(`../../web/sky/assets/beasts/${f}.pack`, import.meta.url)), f); }
  assert.ok(!Object.keys(DOES).some(k => k.startsWith('blow'))); const code = readFileSync(new URL('../../web/sky/echo/bull/people.js', import.meta.url), 'utf8'); assert.doesNotMatch(code, /store|fetch\(|\.act\(/);
});
