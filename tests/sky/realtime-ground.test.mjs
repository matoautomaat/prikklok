// What a blow shows on the ground: never more than it really does, nothing for quick blows, and big shapes only for who asks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KITS } from '../../web/sky/combat/rt_kits.js';
import { DT } from '../../web/sky/combat/rt_space.js';
import { groundOf, signsOf } from '../../web/sky/combat/view_ground.js';
import { loadPrefs, savePrefs } from '../../web/sky/combat/preferences.js';

// Every string of every kind once, against somebody who stands still.
function run(species, slot, look, d = 3) {
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true }, enemies: [{ id: 'a', species, level: 8, x: 0, y: 0, z: d, yaw: Math.PI }], floor: () => 0, seed: 7, stats: { hp: 1e6, skills: [1] } });
  const e = F.primary, s = KITS[species].strings[slot]; Object.assign(e, { string: s, beat: 0, rest: 0 }); let seen = false;
  for (let i = 0; i < 900; i++) { F.step({}); for (const w of F.warnings) { seen = true; look(w, w.source.cue, F); } if (seen && !e.string && !F.warnings.length) break; }
}
const each = look => { for (const k in KITS) KITS[k].strings.forEach((s, i) => { for (const d of [2.6, 5]) run(k, i, look, d); }); };

test('a quick blow puts nothing on the ground, only what falls has its shadow and a front that runs is seen', () => {
  let n = 0;
  each((w, q) => { if (!q?.light) return; n++; for (const v of ['a', 'b']) { const o = groundOf(w, v); if (!o) continue; assert.ok(['dive', 'meteor', 'pool'].includes(w.move) && o.look !== 'edge' || w.move === 'wave' && w.started, v + ' ' + w.move); } });
  assert.ok(n > 1000);
});

test('the way of a run is never filled: a waits until just before it goes, b until it can no longer turn; while it runs nothing lies there', () => {
  let a = 0, b = 0;
  each((w, q) => {
    if (w.move !== 'charge' || q.light) return; const A = groundOf(w, 'a'), B = groundOf(w, 'b');
    if (A) { a++; assert.ok(A.arrow && w.at - q.t < .25); } if (B) { b++; assert.equal(B.look, 'edge'); assert.ok(B.fade < 4 && w.locked, 'it still turns'); }
    if (w.started) assert.ok(!A && !B);
  });
  assert.ok(a > 20 && b > 60);
});

test('no edge says "here" while the place can still change, and every large blow has a clear edge before it comes', () => {
  const first = new Map(), all = new Set();
  each((w, q) => {
    if (q?.light || w.started || !['slam', 'blast', 'pool', 'dive', 'meteor', 'breath', 'tail', 'beam', 'bolt'].includes(w.move)) return;
    const o = groundOf(w, 'b'), edge = o ? o.look === 'edge' ? o.power : o.edge : 0;
    if (edge > 0) assert.ok(w.locked, q.id);
    all.add(w); if (edge > .5 && !first.has(w)) first.set(w, { id: q.id, left: w.at - q.t });
  });
  assert.ok(first.size > 60); assert.equal(first.size, all.size); for (const { id, left } of first.values()) assert.ok(left > .3, `${id} only ${left.toFixed(2)} s before`);
});

test('what stays dangerous keeps its clear edge until it is over', () => {
  let n = 0; each((w, q) => { if (w.move === 'pool' && w.started) { const o = groundOf(w, 'a'); n++; assert.ok(o.edge === 1 && o.power === 1 && o.grown === 1); } }); assert.ok(n > 1.5 / DT);
});

test('clear signs are only there for who chose them, and are kept', () => {
  const box = {}, store = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, s = loadPrefs(store);
  assert.equal(s.signs, 'calm'); assert.match(signsOf(s, ''), /^[ab]$/); assert.equal(signsOf(s, '?signs=a'), 'a'); s.signs = 'strong'; savePrefs(s, store); assert.equal(signsOf(loadPrefs(store), '?signs=a'), 'strong');
  each((w, q) => { if (!q?.light && w.source.cue) assert.ok(groundOf(w, 'strong').big); });
});
