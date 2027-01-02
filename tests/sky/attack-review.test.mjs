// What an independent review of the normal attack, ultimate 67 and Mirror Self found on 1-1-2027. Each of these failed before it was repaired.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createCombat } from '../../web/sky/combat/rules.js';
import { CHAINS, paceAt } from '../../web/sky/combat/rt_chain.js';
import { standIn } from '../../web/sky/combat/finale_spare.js';
import { dome, wall, hollow, tracks, ribbons, drift, galePaints } from '../../web/sky/combat/gale_look.js';
import { serve } from './snow/cinema_page.mjs';

const world = (stats = {}, enemies = [{ id: 'a', species: 'dakko', level: 40, x: 0, y: 0, z: 3, yaw: Math.PI }], seed = 5) => createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0, seed, stats: { crit: 0, hp: 1e6, level: 40, skills: [1], ...stats }, enemies });

test('who keeps the button down while stepping back is fighting, and does not run away; who only walks away still gets out', () => {
  const run = press => { const F = world({ family: 'bow' }); F.primary.hp = F.primary.max = 1e7; for (let i = 0; i < 600 && !F.result; i++) { const e = F.primary, p = F.player, d = Math.hypot(p.x - e.x, p.z - e.z) || 1, x = (p.x - e.x) / d, z = (p.z - e.z) / d; if (d < 7) { p.x += x * 2 / 60; p.z += z * 2 / 60; } F.hero.hp = F.hero.max; F.step({ attack: press && !i, press, x, z, move: Math.atan2(x, z) }); } return F; };
  const F = run(true); assert.equal(F.result || '', '', 'after ' + (F.frame / 60).toFixed(1) + ' s'); assert.ok(!(F.leaving > 0)); assert.equal(run(false).result, 'escape');
});
test('a held blow goes to the animal you walk towards, as a tap does, and only when it falls', () => {
  const F = world({ family: 'sword' }, [{ id: 'a', species: 'dakko', level: 1, x: 0, y: 0, z: 1.8, yaw: 0 }, { id: 'b', species: 'dakko', level: 1, x: 2, y: 0, z: 0, yaw: 0 }]), [a, b] = F.enemies; let held = null, early = false;
  for (let i = 0; i < 160 && !held; i++) { for (const [e, x, z] of [[a, 0, 1.8], [b, 2, 0]]) { e.x = x; e.z = z; e.hp = e.max = 1e7; e.rest = 999; e.stagger = e.stun = 0; } F.player.x = F.player.z = 0; const h = F.hero, go = h.gather > .1; F.step({ attack: !i, press: true, ...(go ? { x: 1, z: 0, move: Math.PI / 2 } : {}) }); if (h.gather > .15 && F.target === b) early = true; held = F.events.find(v => v.type === 'swing' && v.form === 'held') && F.target; }
  assert.equal(held, b); assert.equal(early, false, 'not while you still gather');
});
test('67 throws an animal out of its blow: no red zone of that blow stays behind', () => {
  let cut = 0; for (let seed = 1; seed <= 24; seed++) for (const species of ['dakko', 'vonkel', 'geodor']) {
    const F = world({ skills: [67], ranks: { 67: 2 } }, [[0, 3], [2.5, 1], [-2.5, 1]].map(([x, z], i) => ({ id: 'e' + i, species, level: 40, x, y: 0, z, yaw: Math.PI })), seed); for (const e of F.enemies) e.hp = e.max = 9e6; F.hero.charge[67] = 400; const wait = 60 + seed * 7; let was = new Set();
    for (let i = 0; i < wait + 300; i++) { F.hero.hp = F.hero.max; const cues = F.enemies.filter(e => e.cue && !e.fly); F.step({ skill: i === wait ? 67 : 0 }); for (const e of cues) if (e.fly?.skill === 67) { was.add(e); cut++; }
      for (const e of was) if (e.fly || e.down > 0) for (const s of F.warnings) if (s.source === e && !s.lies) assert.ok(e.cue?.marks.includes(s), `${species} ${seed}: a zone of a blow that is over`); }
  }
  assert.ok(cut >= 10, cut + ' blows broken off: else this proves nothing');
});
test('the copies of Mirror Self never strike with the whole of a held blow', () => {
  for (const family of ['dual', 'sword', 'hammer']) { const F = world({ family, skills: [55], ranks: { 55: 1 } }, [{ id: 'a', species: 'dakko', level: 1, x: 0, y: 0, z: 1.9, yaw: Math.PI }]); F.hero.charge[55] = 400; let most = 0, n = 0, yours = 0;
    for (let i = 0; i < 700; i++) { const e = F.primary; e.hp = e.max = 1e7; e.rest = 999; e.stun = e.stagger = 0; F.step({ skill: i ? 0 : 55, attack: i === 90, press: i > 90 }); const a = F.hero.action; if (a?.form === 'held') yours = Math.max(yours, a.power); for (const m of F.hero.mirror?.all || []) if (m.h.action?.both) { n++; most = Math.max(most, m.h.action.power); } }
    assert.ok(n > 20 && yours > 30, family + ': they did strike along, and yours was a great one'); assert.ok(most <= 25, `${family}: ${most}`); }
});
test('the bonus for a whole calm row asks for every blow after the first', () => {
  for (const l of [...Object.values(CHAINS)]) { const last = l.length - 1, beat = (step, good) => ({ presses: good ? 1 : 2, at: .2, contact: .1, end: 1, step, slow: 1 });
    const go = bad => { const h = { comboTime: 1, calm: 0 }; let q; for (let n = 2; n <= last; n++) { h.beat = beat(n - 2 /* as rt_hero.js counts */, n !== bad); q = paceAt(h, n === last, 1); } return q.pace; };
    assert.equal(go(0), 'whole'); for (let bad = 2; bad < last; bad++) assert.notEqual(go(bad), 'whole', 'blow ' + bad + ' was hasty'); }
});
test('the paint of 67 that is made during the fight is the paint of its film', () => {
  const key = o => [o.type, !!o.isInstancedMesh, !!o.geometry.attributes.normal, o.material.side, o.material.vertexShader, o.material.fragmentShader].join('|'), had = galePaints(null).map(standIn).map(key), mesh = o => o.isMesh ? o : o.mesh || o.m || Object.values(o).find(v => v?.isMesh);
  const real = [dome(true), wall(true, null), ribbons(4), hollow(true, null, () => 0), tracks(null, () => 0, 0, 1, 1, 2, .5), ...['leaf', 'drop', 'stone', 'chip'].map(k => drift(k, 4, null))].map(mesh); assert.ok(real.every(Boolean)); assert.equal(new Set(had).size, had.length, 'nothing twice');
  for (const o of real) assert.ok(had.includes(key(o)), 'made only in the film: ' + o.material.fragmentShader.slice(0, 90)); assert.equal(real.length, had.length);
});
test('a fight that ends while you hold takes the ring off the button', { timeout: 90000 }, async () => {
  const { chromium } = createRequire(import.meta.url)('playwright'), S = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); try {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); await p.goto(`http://127.0.0.1:${S.port}/sky/play.html?tier=low&place=nowhere`).catch(() => {}); await p.setContent('<!doctype html><base href="/sky/"><div class="sky rt-live" data-view=play></div>');
    const seen = await p.evaluate(async () => { const { createDiamond } = await import('/sky/combat/diamond.js'), root = document.querySelector('.sky'), D = createDiamond({ root, word: a => a }), F = { t: 9, frame: 9, stats: { skills: [1], who: 'x', family: 'sword', cdr: 0, up: {} }, hero: { dodgeCd: 0, charge: {}, gather: 2 }, enemies: [{ hp: 9, side: 'foe' }] }, ring = () => document.querySelectorAll('.is-gather, .is-whole').length; D.size(844, 390); D.begin(F); D.update(F, []); const was = ring(); D.end(); return [was, ring()]; });
    assert.deepEqual(seen, [1, 0]);
  } finally { await b.close(); S.end(); }
});
