// The lords of the demon castle stay on the floor of their court, whatever you do: jump, fall, or stand on the ledge below it. Pale Vesper comes up beside you after she sank away,
// and used to come up at YOUR height: in the air after a jump, in the floor after a step down. There no blow reached her and she never moved again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { strong } from '../../web/sky/combat/rt_keep.js';
import { guests } from '../../web/sky/combat/rt_guests.js';
import { statsOf, heroOf } from '../../web/sky/echo/rules/hero.js';

const TOP = 30.2, LEDGE = 28.7, HALF = 12; // as at Vesper's own court (places/demon.js)
const floor = (x, z, y) => Math.abs(x) <= HALF + .4 && Math.abs(z) <= HALF + .4 && y >= TOP - .7 ? TOP : Math.abs(x) <= HALF + 4 && Math.abs(z) <= HALF + 4 && y >= LEDGE - .7 ? LEDGE : -Infinity;
function fight(who, move, seconds, part = 1) {
  const p = { x: 0, y: TOP, z: 4, yaw: Math.PI, ground: true, vx: 0, vz: 0 }, boss = strong({ species: who, id: who }, 47), stats = { ...statsOf(heroOf({})), hp: 1e6 };
  const F = createCombat({ player: p, enemies: [{ ...boss, x: 0, y: TOP, z: -3, yaw: 0 }], stats, seed: 5, floor, keep: { at: { x: 0, y: TOP, z: 0 }, half: HALF, level: 47 } }), e = F.primary, off = new Map(), blows = new Set(); e.hp = Math.round(e.max * part);
  for (let i = 0; i < seconds * 60; i++) { F.hero.hp = F.hero.max; move(p, i / 60, e); F.step({}); if (e.cue) blows.add(e.cue.id); if (Math.abs(e.y - TOP) > .1) off.set(e.cue?.id || 'between', +(e.y - TOP).toFixed(2)); for (const g of F.horde.ghosts || []) if (Math.abs(g.y - TOP) > .1) off.set('ghost', +(g.y - TOP).toFixed(2)); for (const l of F.horde.lights || []) if (Math.abs(l.y - TOP) > .1) off.set('light', +(l.y - TOP).toFixed(2)); if (F.result) break; }
  return { off: [...off], blows, e, F };
}
const jumping = (p, t) => { const u = t % .8; p.y = TOP + 6.5 * u - 8.1 * u * u; p.ground = u < .02; }; // one jump after another
const below = p => { p.x = HALF + 2; p.z = 1; p.y = LEDGE; p.ground = true; }, falling = (p, t) => { p.x = HALF + 6; p.z = 1; p.y = TOP - 14 * (t % 3) ; p.ground = false; };

test('whatever you do, a lord stands on the floor of his court', () => {
  assert.ok(guests, 'the rules of the demons are loaded');
  for (const who of ['vesper', 'knell', 'ozmarel', 'vhorrak']) for (const part of [1, .6, .3]) for (const [name, move] of [['jumping', jumping], ['on the ledge', below], ['falling', falling]]) {
    const { off } = fight(who, move, 45, part); assert.deepEqual(off, [], `${who}, ${name}, from ${part} of its life`);
  }
});
test('Vesper really did sink and come up in that time, and walks on afterwards', () => {
  const { blows, e, F } = fight('vesper', jumping, 60, .6); assert.ok(blows.has('gone'), [...blows].join()); const was = { x: e.x, z: e.z }; let far = 0;
  for (let i = 0; i < 1200; i++) { F.hero.hp = F.hero.max; F.player.x = 9 * Math.sin(i / 90); F.player.z = 9 * Math.cos(i / 90); F.player.y = TOP; F.player.ground = true; F.step({}); far = Math.max(far, Math.hypot(e.x - was.x, e.z - was.z)); } assert.ok(far > 3, 'she moved ' + far.toFixed(1) + ' m');
});
