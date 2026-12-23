// WOLKENTUIN: the fight in turns as a show (echo/duel.js). The real rules and the real creatures play in a world without a picture:
// what is shown must be what the rules said, nothing may hang, everything is gone afterwards, and the server gets the same fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createBeasts } from '../../web/sky/echo/beasts.js';
import { createDuel } from '../../web/sky/echo/duel.js';
import { playField } from '../../web/sky/echo/rules/field.js';
import { MOVES, movesOf, learnt } from '../../web/sky/echo/rules/moves.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const warned = []; console.warn = (...a) => { if (!String(a[0]).startsWith('beasts:')) warned.push(a); };
const look = { toon: () => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = () => {}; return m; }, U: {} };
const beasts = await createBeasts(look); await Promise.all(SPECIES.map(s => beasts.load(s.id))); const kinds = SPECIES.map(s => s.id);
const world = () => ({ scene: new THREE.Scene(), look, tier: 'high', camera: new THREE.PerspectiveCamera(50, 390 / 844, 0.1, 400) });
const cr = (species, i, o = {}) => ({ id: 'c' + i, species, stage: 0, level: 8, xp: 0, temper: 'calm', hue: 'plain', ...o }), AT = { x: 4, y: 1, z: -3 };
const t = Object.assign(k => k, { of: a => (Array.isArray(a) ? a[0] : a) }), pause = () => new Promise(r => setImmediate(r));
const make = (w, o = {}) => createDuel({ w, beasts, t, p: { x: 0, y: 1, z: 0, vx: 0, vz: 0, yaw: 0 }, ...o });

// play it at 30 pictures a second; hand(F, duel) -> the choice when it is your turn
async function run(d, w, promise, hand, most = 600) {
  let r, over = false, s = 0, asks = 0, slow = 0; promise.then(v => { r = v; over = true; }); await pause();
  while (!over && s < most) { s += 1 / 30; d.update(1 / 30, s); beasts.update(d.pace / 30, s, w.camera); if (d.phase === 'ask') { asks++; slow = 0; assert.ok(d.pick(hand(d.field, d)), 'the choice is not taken'); } else slow += 1 / 30; assert.ok(slow < 25, 'it hangs in ' + d.phase); for (const a of d.actors) for (const k of ['x', 'y', 'z', 'yaw', 'kx', 'tip']) assert.ok(Number.isFinite(a[k]), `${a.s.id} ${k}`); for (const v of w.camera.position.toArray()) assert.ok(Number.isFinite(v), 'the camera is nowhere'); await pause(); }
  assert.ok(over, 'the fight never ends'); return { r, s, asks };
}
const same = (F, seen) => { for (const a of seen) assert.equal(Math.round(a.left * 100), Math.round(a.f.hp / a.f.max * 100), 'the bar tells something else'); };
const empty = (w, was) => { assert.ok(w.scene.children.length <= was + 6, 'something stays behind: ' + w.scene.children.map(c => c.name || c.type).join()); assert.equal(w.scene.children.filter(c => /^beast|duel_lantern/.test(c.name)).length, 0); };


const P = [], part = +process.env.PART, only = process.env.ONLY;
let q = 0; for (let i = 0; i < kinds.length; i++) for (let j = 0; j < kinds.length; j++) { if (i === j || q++ % 3 !== part) continue;
 const w = world(), d = make(w), mine = [cr(kinds[i], 0)], theirs = [cr(kinds[j], 9, { stage: (i + j) % 2, level: 7 })]; let first = 0; const { r, s, asks } = await run(d, w, d.play({ seed: 11 + i * 31 + j, mine, theirs, at: AT }), F => { return F.advice(); }); P.push([s / asks, s, asks, kinds[i], kinds[j], (i + j) % 2]); d.dispose(); }
console.log(JSON.stringify(P));
