// What a blow shows on the ground: never more than it really does, nothing for quick blows, and big shapes only for who asks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KITS, LIGHT } from '../../web/sky/combat/rt_kits.js';
import { DT } from '../../web/sky/combat/rt_space.js';
import { PerspectiveCamera } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createGround, groundOf, signsOf } from '../../web/sky/combat/view_ground.js';
import { loadPrefs, savePrefs } from '../../web/sky/combat/preferences.js';

// Every string of every kind once, against somebody who stands still.
function run(species, slot, look, d = 3) {
  const F = createCombat({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, ground: true }, enemies: [{ id: 'a', species, level: 8, x: 0, y: 0, z: d, yaw: Math.PI }], floor: () => 0, seed: 7, stats: { hp: 1e6, skills: [1] } });
  const e = F.primary, s = typeof slot === 'number' ? KITS[species].strings[slot] : slot; Object.assign(e, { string: s, beat: 0, rest: 0 }); let seen = false;
  for (let i = 0; i < 900; i++) { F.step({}); for (const w of F.warnings) { seen = true; look(w, w.source.cue, F); } if (seen && !e.string && !F.warnings.length) break; }
}
// PLAIN, 26-12: ordinary monsters no longer use the quick blows as a red attack, giants and helpers still do. So every one of them once here, on its own.
const QUICK = Object.keys(LIGHT).map(id => ({ from: 0, to: 99, tag: '', line: id + '28', open: 30, cool: 9, steps: [{ id, heavy: false, ticks: 32, gap: 0 }] }));
const each = look => { for (const k in KITS) KITS[k].strings.forEach((s, i) => { for (const d of [2.6, 5]) run(k, i, look, d); }); QUICK.forEach((s, i) => { for (const k of ['vonkel', 'theepo', 'geodor']) for (const d of [2.6, 5]) run(k, s, look, d); }); };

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

test('a giant shows the whole place of everything it does, from the first moment, and it only gets clearer', () => {
  const kinds = ['tail', 'breath', 'charge', 'slam', 'blast', 'dive', 'meteor', 'pool', 'wave', 'beam', 'bolt'];
  for (const move of kinds) for (const light of [false, true]) for (const v of ['a', 'b']) {
    const w = { move, at: .9, progress: 0, locked: false, source: { boss: 'nian', cue: { id: 'x', t: 0, duration: .9, lock: .5, light } } }; let was = 0;
    for (let i = 0; i <= 20; i++) { w.source.cue.t = .9 * i / 20; w.locked = i > 10; const o = groundOf(w, v, true); assert.equal(o?.look, 'zone', move); assert.ok(o.power >= .7 && o.edge >= .6 && o.grown >= was && o.grown <= 1); was = o.grown; }
    assert.equal(was, 1); w.started = true; assert.equal(groundOf(w, v, true)?.look, { pool: 'zone', wave: 'front' }[move], move + ' is over'); // water stays, a front runs on
  }
});

test('RED: everybody sees the whole place of every blow of every animal, quick ones too, from its first moment until it comes down', () => {
  const s = signsOf(loadPrefs({ getItem: () => null }), ''), kinds = new Set(), quick = new Set(); let n = 0;
  each((w, q, F) => {
    if (!q || w.started && w.move !== 'charge' || w.lies) return; const o = groundOf(w, s); n++; kinds.add(w.move); if (q.light) quick.add(w.move);
    assert.equal(o?.look, 'zone', `${q.id} ${w.move}`); assert.ok(o.power > .8 && o.edge >= .75 && o.grown >= 0 && o.grown <= 1);
    assert.equal(groundOf(w, 'strong')?.big || groundOf(w, 'strong')?.look === 'zone', true);
  });
  assert.ok(n > 3000 && kinds.size >= 8 && quick.size >= 3, [n, ...kinds, '|', ...quick].join(' '));
  const seen = [], ground = createGround({ marks: { paint: (s, age, side, color, fill, o) => seen.push([color, o.look]) }, ink: { quad() {} }, camera: new PerspectiveCamera(), floor: () => 0 });
  const blow = side => ({ source: { x: 0, y: 0, z: 0, hp: 9, side, cue: { t: .3, duration: .6, light: true, lock: .5 } }, move: 'tail', at: .6, x: 0, y: 0, z: 0, yaw: 0, element: 'ice' });
  ground.show({ warnings: [blow()] }, 0, 1 / 60, s); assert.deepEqual(seen.pop(), [0xff2414, 'zone']); // the same red for every element
  ground.show({ warnings: [blow('friend')] }, 0, 1 / 60, s); assert.equal(seen.length, 0); // who fights for you never lays red under you
});

test('what stays dangerous keeps its clear edge until it is over', () => {
  let n = 0; each((w, q) => { if (w.move === 'pool' && w.started) { const o = groundOf(w, 'a'); n++; assert.ok(o.edge === 1 && o.power === 1 && o.grown === 1); } }); assert.ok(n > 1.5 / DT);
});

test('clear signs are only there for who chose them, and are kept', () => {
  const box = {}, store = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, s = loadPrefs(store);
  assert.equal(s.signs, 'calm'); assert.match(signsOf(s, ''), /^[abc]$/); assert.equal(signsOf(s, '?signs=a'), 'a'); s.signs = 'strong'; savePrefs(s, store); assert.equal(signsOf(loadPrefs(store), '?signs=a'), 'strong');
  each((w, q) => { if (!q?.light && w.source.cue) assert.ok(groundOf(w, 'strong').big); });
});

test('who strikes from outside the picture gets a small sign at that side, whole in the picture, also on a phone', () => {
  for (const aspect of [390 / 844, 1280 / 720]) {
    const camera = new PerspectiveCamera(aspect < 1 ? 62 : 50, aspect, .05, 400), seen = []; camera.position.set(0, 2.9, -6); camera.lookAt(0, .6, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const ground = createGround({ marks: { paint() {} }, ink: { quad: (...v) => { for (const p of v.slice(0, 4)) seen.push(p.clone().project(camera)); } }, camera, floor: () => 0 });
    const at = (x, z) => { seen.length = 0; const e = { x, y: 0, z, hp: 9, cue: { t: .3, duration: .6, light: true, lock: .5 } }; ground.show({ warnings: [{ source: e, move: 'tail', at: .6, x, y: 0, z, yaw: 0, element: 'physical' }] }, 0, 1 / 60, 'b'); return seen; };
    assert.equal(at(0, 3).length, 0, 'you see it: no sign');
    for (const [x, z] of [[9, 0], [-9, 0], [3, -9], [-3, -9], [0, -10]]) {
      const l = at(x, z); assert.ok(l.length > 0, `${x} ${z}`); for (const v of l) assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `cut off at ${x} ${z}: ${v.x.toFixed(2)} ${v.y.toFixed(2)}`);
      const mid = l.reduce((a, v) => a + v.x, 0) / l.length; if (Math.abs(x) > 5) assert.equal(Math.sign(mid), -Math.sign(x)); // looking along +z the right hand is -x
    }
  }
});
