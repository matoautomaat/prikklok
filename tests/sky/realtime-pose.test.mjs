// The body tells it: every sign begins at once, is at its largest a little past half, stands still, and lands when it hurts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshBasicMaterial } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { CH, compile, sample } from '../../web/sky/echo/beasts/_move.js';
import { poseOf, late } from '../../web/sky/combat/view_moves.js';
import { heavyOf } from '../../web/sky/combat/view_heavy.js';
import { clipOf } from '../../web/sky/combat/view_tells.js';
import { createHabits, poseFor } from '../../web/sky/combat/view_habits.js';
import { HABITS, PHASES } from '../../web/sky/combat/rt_habits.js';
import { KITS, GIANTS } from '../../web/sky/combat/rt_kits.js';
import four from '../../web/sky/combat/view_giant_four.js';
import wing from '../../web/sky/combat/view_giant_wing.js';
const HEAVY = Object.fromEntries([...readFileSync(new URL('../../web/sky/combat/rt_threats.js', import.meta.url), 'utf8').matchAll(/^  (\w+): \['(\w+)'/gm)].map(m => [m[1], [m[2]]])); // name -> kind of blow
assert.equal(HEAVY.tide[0], 'wave');
globalThis.self ??= globalThis;
globalThis.fetch = async uri => new Response(readFileSync(new URL(uri)));
globalThis.createImageBitmap = async () => ({ width: 4, height: 4, close() {} });
const { createBeasts } = await import('../../web/sky/echo/beasts.js');
const beasts = await createBeasts({ toon: () => new MeshBasicMaterial(), tier: 'high' });
const KINDS = Object.keys(HABITS), GREAT = Object.keys(PHASES);
await Promise.all([...KINDS, ...GREAT].map(k => beasts.load(k)));
const DEG = /^(pitch|yaw|lean|bend|twist|tilt|np|ny|nr|hp|hy|hr|ear|earo|tail|taily|tailc|roll|tip|spin|w|wt|al[pse]|ar[pse]|f[lr]p|h[lr]p)$/, GLOW = new Set(['glow', 'wide', 'lid', 'jaw', 'open']);
const at = (clip, t) => { const o = new Float64Array(CH.length); sample(clip.tracks ? clip : compile(clip), t, o); return o; };
const apart = (a, b) => { let s = 0; for (const [i, c] of CH.entries()) if (!GLOW.has(c)) s += Math.abs(a[i] - b[i]) * (DEG.test(c) ? 1 / 40 : 5); return s; };
const zero = new Float64Array(CH.length);
const heavyIds = id => [...new Set(KITS[id].strings.flatMap(s => s.steps).filter(s => s.heavy).map(s => s.id))];
const lightIds = id => [...new Set(KITS[id].strings.flatMap(s => s.steps).filter(s => !s.heavy).map(s => s.id))];
const JUMP = new Set(['over', 'leap', 'pounce', 'plunge', 'swoop', 'final', 'quake', 'hops', 'throat', 'thump']);

test('every light blow of the 21 kinds: begins at once, large by half of it, then still until it goes', () => {
  for (const kind of KINDS) { const B = beasts.make(kind, 1);
    for (const id of lightIds(kind)) { const e = { cue: { id, light: true, t: 0, duration: .45 } }, c = poseOf(B, e) || clipOf(B, e); /* the Mooguard has clips of its own */ assert.ok(c, `${kind} ${id}`);
      const rest = apart(at(c, .2), zero), top = apart(at(c, .62), zero), hold = apart(at(c, .62), at(c, .78));
      assert.ok(rest > .5, `${kind} ${id} starts late: ${rest.toFixed(2)}`); assert.ok(top > 1, `${kind} ${id} is small: ${top.toFixed(2)}`);
      if (!JUMP.has(id)) assert.ok(hold < .35 * top, `${kind} ${id} does not hold: ${hold.toFixed(2)} of ${top.toFixed(2)}`); }
    beasts.free(B); }
});
test('every heavy sign that kinds share: begins within a tenth of a second, dead still before it lets go, comes back tired', () => {
  for (const kind of KINDS) { const B = beasts.make(kind, 1);
    for (const id of heavyIds(kind)) { const move = HEAVY[id]?.[0]; if (!move || clipOf(B, { cue: { id, t: 0, duration: 1 }, move })) continue; const c = heavyOf(B, move); if (!c) continue;
      assert.ok(apart(at(c, .11), zero) > .3, `${kind} ${id} starts late`); assert.ok(apart(at(c, .6), zero) > 1.5, `${kind} ${id} is small`);
      if (move !== 'slam') assert.ok(apart(at(c, .6), at(c, .87)) < .05, `${kind} ${id} moves in the hold`);
      assert.ok(apart(at(c, .87), at(c, 1)) > 1, `${kind} ${id} does not strike at the moment it hurts`); assert.ok(at(c, 1.28)[CH.indexOf('np')] > 10, `${kind} ${id} is not tired after it`); }
    beasts.free(B); }
});
test('Porsela: the tide moves within .12 s; nobody walks its feet along before a heavy blow', () => {
  const B = beasts.make('porsela', 1), c = heavyOf(B, 'wave'); assert.ok(apart(at(c, .11), zero) > .8); beasts.free(B);
  for (const kind of KINDS) { const B = beasts.make(kind, 1); if (B.body.form.rig.legs.length) for (const m of ['breath', 'wave', 'charge', 'tail', 'pool']) { const o = at(heavyOf(B, m), .6); for (const k of ['fwd', 'side']) assert.ok(Math.abs(o[CH.indexOf(k)]) < 1e-6, `${kind} ${m} slides`); } beasts.free(B); }
});
test('the giants: every blow has a pose, large early, still, and no two alike', () => {
  for (const id of GREAT) { const B = beasts.make(id, 1), G = id === 'donderwiek' ? wing : four[id]; G.build?.(B.body.form.acts); const list = [...new Set(GIANTS[id].flatMap(g => g.strings).flatMap(s => s.steps).map(s => s.id))], seen = [];
    for (const m of list) { const c = G.clips[m] || G.clips[G.like?.[m]]; assert.ok(c, `${id} ${m}`); const top = at(c, .6); assert.ok(apart(top, zero) > 1, `${id} ${m} is small`);
      if (id === 'donderwiek' && m === 'gale') continue; assert.ok(apart(at(c, .11), zero) > .4, `${id} ${m} starts late`); if (!JUMP.has(m)) assert.ok(apart(top, at(c, .86)) < .05, `${id} ${m} moves in the hold`);
      for (const [n, o] of seen) if (!(JUMP.has(n) && JUMP.has(m))) assert.ok(apart(o, top) > .5, `${id}: ${m} looks like ${n}`); seen.push([m, top]); assert.ok(apart(at(c, .86), at(c, 1)) > .8, `${id} ${m} does not land`); }
    beasts.free(B); }
});
test('it seems to go and draws in again: never further than the pose before it really goes', () => { let far = 0; for (let u = 0; u < .85; u += .01) far = Math.max(far, late(u)); assert.ok(far > .4 && far < .9); assert.ok(late(1) >= .99); });
test('every part of every habit has a pose, the bones stay whole, and the layer lets go', () => {
  const all = [...Object.entries(HABITS).map(([id, h]) => [id, h]), ...Object.entries(PHASES).flatMap(([id, l]) => l.map(h => [id, h]))];
  for (const [id, h] of all) { const B = beasts.make(id, 1), was = B.touch || null, S = createHabits(), e = { id: 'a', species: id, boss: PHASES[id] && id, hp: 9, max: 9, yaw: 0 }; S.hook(B, e);
    for (const p of h.ways.flatMap(w => w.parts)) { const q = { id: h.id, k: p.k, n: p.n, t: 0, time: p.ticks / 60, side: 1 }; assert.ok(poseFor(q), `${id} ${h.id} ${p.k}`); e.habit = q; let most = 0;
      for (let i = 0; i < p.ticks; i++) { q.t = i / 60; S.step(1 / 60); B.tick(1 / 60, true, false); most = Math.max(most, apart(B.body.move.act, zero)); assert.ok(B.body.frame.boneMatrices.every(Number.isFinite), `${id} ${h.id} ${p.k} at ${i}`); } assert.ok(most > .4, `${id} ${p.k} shows nothing: ${most.toFixed(2)}`); }
    e.habit = null; for (const mood of ['wild', 'tired', 'sly']) { e.mood = mood; let most = 0; for (let i = 0; i < 60; i++) { S.step(1 / 60); B.tick(1 / 60, true, false); most = Math.max(most, apart(B.body.move.act, zero)); } assert.ok(most > .6, `${id} ${mood}`); }
    S.clear(); assert.equal(B.touch || null, was); beasts.free(B); }
  assert.equal(poseFor({ id: 'round', k: 'end' }), null);
});
