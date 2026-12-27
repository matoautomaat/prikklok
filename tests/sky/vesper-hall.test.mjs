// Vesper's hall after the fight: every word in English and Chinese, a figure for everybody, the monster away until you ask for it, and the castle draws who stands with you.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { MAN, SAYS } from '../../web/sky/echo/vesper/men.js';
import { hallOf } from '../../web/sky/echo/vesper/door.js';
import { FILMS } from '../../web/sky/echo/vesper/film.js';
import { MEN } from '../../web/sky/echo/rules/tales.js';
import { SKILLS } from '../../web/sky/combat/rt_skills.js';
import { packOf } from '../../web/sky/echo/tales/looks.js';
import { LOOKS, MOVES } from '../../web/sky/echo/folk_moves.js';
import { FILES } from '../../web/sky/files.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import { createWay } from '../../web/sky/echo/demon/way.js';

test('every line in English and in Chinese, short enough for a phone', () => {
  let n = 0; const go = (v, at) => { if (Array.isArray(v) && typeof v[0] === 'string') { n++; assert.equal(v.length, 2, at); assert.doesNotMatch(v[0], /[\u4e00-\u9fff]/, at); assert.match(v[1], /[\u4e00-\u9fff]/, at); assert.ok(v[0].length <= 90 && v[1].length <= 40, at); } else if (v && typeof v === 'object') for (const k in v) go(v[k], at + '.' + k); };
  go(MAN, 'MAN'); go(SAYS, 'SAYS'); assert.ok(n > 25); for (const id in MEN) { assert.equal(MAN[id].skill, MEN[id]); assert.ok(SKILLS[MEN[id]] && FILMS[MEN[id]], id); for (const k of ['hail', 'yours', 'waits', 'again', 'later', 'along', 'go', 'tired']) assert.ok(MAN[id][k], id + ' ' + k); }
});
test('all three are grown men with a figure that is there', () => {
  for (const id of ['orin', 'kael', 'vesperman']) { assert.ok(LOOKS[id].tall >= 1.75 && LOOKS[id].tall <= 1.95, id); const pack = `${packOf(id)}.pack`; assert.equal(pack, `tales_${id}.pack`); assert.ok(FILES[pack], pack); if (id !== 'vesperman') assert.ok(FILES[`tales/${id}.webp`], id + ' has a face on the card'); }
  for (const id of ['orin', 'kael']) for (const m of ['float', 'nod', 'bow']) assert.equal(typeof MOVES[id][m], 'function', `${id} ${m}`); assert.equal(typeof MOVES.orin.blindfold, 'function'); for (const m of ['knees', 'hands', 'rise', 'ground']) assert.equal(typeof MOVES.vesperman[m], 'function', m);
});
test('the monster is away once it is beaten, comes back when you ask, and as ever when the people do not come', () => {
  const X = { me: { x: 0, y: 0, z: 0 }, store: { state: { hero: { bosses: {} } } } }, H = hallOf(X, { x: 500, y: 0, z: 0 }, () => null); H.update(.1); assert.equal(H.part, null, 'far off nothing is fetched'); assert.equal(H.absent(), false);
  X.store.state.hero.bosses.vesper = 1; assert.equal(H.absent(), true); H.part = { called: true, update() {}, dispose() {} }; assert.equal(H.absent(), false); H.part.called = false; assert.equal(H.absent(), true); H.lost = true; assert.equal(H.absent(), false); H.dispose();
});
test('at the castle the people of the island are not drawn, but who walks with you is', async () => {
  const C = makeCourse(), { gate } = C.demon, scene = new THREE.Scene(), me = { x: gate.x - 60, y: gate.y, z: gate.z, vx: 0, vz: 0 }, look = { tier: 'low', toon: () => new THREE.MeshBasicMaterial(), U: {} };
  const group = along => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BufferGeometry()); g.name = m.name = 'folk'; if (along) g.userData.along = true; g.add(m); scene.add(g); return m; }, far = group(false), mine = group(true);
  const W = await createWay({ C, w: { scene, look, fx: {}, tier: 'low' }, p: me, me, t: k => k, save: { told: () => false, tell() {} }, ui: { say() {} }, store: { state: {} } }); for (let i = 0; i < 200; i++) W.update(1 / 60, i / 60);
  assert.equal(far.layers.mask, 0); assert.equal(mine.layers.mask, 1); W.dispose(); assert.equal(far.layers.mask, 1);
});
