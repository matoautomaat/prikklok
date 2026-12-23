// WOLKENTUIN: a giant as a show (echo/giant_duel.js in echo/duel.js), in a world without a picture: node --test tests/sky/giant_duel.test.mjs
// Every fight comes to an end, the bar tells the truth, every sign is shown and goes away again, and nothing stays behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '../../web/sky/echo/beasts.js';
import { createDuel } from '../../web/sky/echo/duel.js';
import { playField } from '../../web/sky/echo/rules/field.js';
import { GIANT_THINGS, GIANTS, giantTeam } from '../../web/sky/echo/rules/giants.js';
import { SIZES, gifts } from '../../web/sky/echo/giant_gifts.js';

const warned = []; console.warn = (...a) => { if (!String(a[0]).startsWith('beasts:')) warned.push(a); };
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} }, beasts = await createBeasts(look), AT = { x: 4, y: 1, z: -3, yaw: 0.6 };
const t = Object.assign(k => k, { of: a => (Array.isArray(a) ? a[0] : a) }), pause = () => new Promise(r => setImmediate(r)), team = level => ['mosso', 'theepo', 'porsela', 'inkra', 'dakko', 'vliero'].map((species, i) => ({ id: 'c' + i, species, stage: 1, level, temper: 'brave', hue: 'plain' }));
async function run(d, w, promise, most = 900) {
  let r, over = false, s = 0, asks = 0, slow = 0; const seen = new Set(), signs = new Set(), before = w.scene.children.length; promise.then(v => { r = v; over = true; }); await pause(); void before;
  while (!over && s < most) { s += 1 / 30; d.update(1 / 30, s); beasts.update(d.pace / 30, s, w.camera); for (const c of w.scene.children) if (/^sign_/.test(c.name)) signs.add(c.name);
    if (d.phase === 'ask') { asks++; slow = 0; const G = d.actors.find(a => a.giant); assert.ok(Math.abs(G.left - G.f.hp / G.f.max) < 0.02, 'the bar tells something else'); assert.equal(G.f.giant.sign?.shape ?? null, w.scene.children.some(c => /^sign_/.test(c.name) && c.material.opacity > 0.01) && G.f.giant.sign ? G.f.giant.sign.shape : null, 'the sign on the floor'); if (G.f.giant.sign) seen.add('sign_' + G.f.giant.sign.shape); assert.ok(d.pick(d.field.advice())); } else slow += 1 / 30;
    assert.ok(slow < 30, 'it hangs in ' + d.phase); for (const a of d.actors) for (const k of ['x', 'y', 'z', 'yaw']) assert.ok(Number.isFinite(a[k])); if (asks % 8 === 0) await pause(); else await null; }
  assert.ok(over, 'never ends'); for (const q of seen) assert.ok(signs.has(q)); return { r, s, asks, signs };
}
test('each of the five, from the roar to the bow', async () => {
  const l = []; for (const g of GIANTS) { const w = { scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400) }, d = createDuel({ w, beasts, t, p: { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 } }), was = w.scene.children.length, mine = team(g.level), theirs = giantTeam(g.id);
    const { r, s, asks, signs } = await run(d, w, d.play({ seed: 31, mine, theirs, kind: 'trainer', skill: 'master', at: AT })); assert.ok(r); assert.ok(['beaten', 'lost'].includes(r.result.how)); assert.deepEqual(playField({ seed: 31, mine, theirs, kind: 'trainer', skill: 'master', choices: r.choices }).result, r.result);
    assert.ok(signs.size > 0); d.dispose(); assert.ok(w.scene.children.length <= was + 6); assert.equal(w.scene.children.filter(c => /^beast|^sign_/.test(c.name)).length, 0, 'something stays behind'); l.push(`${g.id} ${r.result.how} ${asks} choices ${(s / asks).toFixed(1)} s`); }
  console.log(l.join(' · '));
});
test('it is as large as it should be, dark, and looks where the lair wants', async () => {
  for (const g of GIANTS) { const w = { scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400) }, d = createDuel({ w, beasts, t, p: { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 } }); d.play({ seed: 3, mine: team(g.level), theirs: giantTeam(g.id), kind: 'trainer', at: AT }); for (let i = 0; i < 150; i++) { d.update(1 / 30, i / 30); await pause(); }
    const G = d.actors.find(a => a.giant); assert.ok(G.h >= g.size * 0.9 && G.h < g.size * 1.6, `${g.id} ${G.h}`); assert.ok(Math.abs(d.site.ux + Math.sin(AT.yaw)) < 1e-6 && Math.abs(d.site.uz + Math.cos(AT.yaw)) < 1e-6); assert.ok(Math.hypot(G.hx - AT.x, G.hz - AT.z) < 5); d.dispose(); }
});
test('there is a thing for the camp from each of them, small and whole', () => {
  const l = new Map(gifts(look)), names = GIANT_THINGS.map(k => 't_' + k); assert.equal(names.length, 5); assert.deepEqual([...l.keys()].sort(), names.sort()); assert.deepEqual(Object.keys(SIZES).sort(), names.sort());
  for (const [n, parts] of l) { let tris = 0; assert.ok(parts.length <= 2); for (const p of parts) { assert.ok(p.geometry.attributes.normal && p.geometry.attributes.color, n); tris += p.geometry.attributes.position.count / 3; assert.ok([...p.geometry.attributes.position.array].every(Number.isFinite)); } assert.ok(tris < 3000, n + ' ' + tris); }
});
test('nothing stumbled on the way', () => assert.deepEqual(warned.map(a => a.map(String).join(' ').slice(0, 200)), []));
