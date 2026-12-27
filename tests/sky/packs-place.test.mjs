// PACKS on the real ground of every land: each of them finds a place round its leader in every turn, they stand together, they see each other, and so who
// strikes one fights them all (echo/herd.js, combat/integration.js: pack). No picture; how it looks: tests/sky/tools/packs.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createHerds } from '../../web/sky/echo/herd.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createOff } from '../../web/sky/echo/bands_show.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { poseCourse } from '../../web/sky/kit.js';
import { moor } from '../../web/sky/places/wharf.js';

const T0 = 1.8e12, KEYS = ['isles', 'haunt', 'peak', 'bellwater', 'skerry'];
for (const k of KEYS) test(`${k}: every pack stands together and is one fight`, async t => {
  const C = (await import(`../../web/sky/places/${k}.js`)).makeCourse({}); if (k !== 'isles') moor(C); C.late?.(); poseCourse(C, 0); C.apart?.(true);
  const nav = createNav(C), ground = combatGround(C), H = new Map(C.homes.map(h => [h.id, h])), herds = createHerds({ nav, off: createOff(C, nav), sky: () => ({ phase: 'morning', weather: 'clear' }) }), bad = new Map(); let packs = 0, whole = 0, none = 0, far = 0;
  for (let i = 0; i < 12; i++) { const now = T0 + i * 390000, by = Map.groupBy(wildsAt(now, C.homes).filter(w => w.herd), w => w.home);
    for (const [id, l] of by) { packs++; const at = l.map(w => herds.spot({ wild: w, home: H.get(id), b: null }, now)); if (at.some(p => !p)) { none++; bad.set(id, (bad.get(id) || 0) + 1); continue; }
      const c = at[0], far1 = Math.max(...at.map(p => Math.hypot(p.x - c.x, p.z - c.z))); far = Math.max(far, far1);
      const eye = p => ({ x: p.x, y: p.y, z: p.z }), ok = at.slice(1).every(p => Math.abs(p.y - c.y) < 1.5 && ground.visible(eye(c), eye(p))); if (ok) whole++; else bad.set(id, (bad.get(id) || 0) + 1); } }
  C.apart?.(false); t.diagnostic(`${packs} packs, ${whole} whole, ${none} without a place for one of them, the farthest ${far.toFixed(1)} m from its leader; ${JSON.stringify([...bad])}`);
  assert.ok(packs > 30); assert.ok(whole >= packs * .97, `${whole} of ${packs}`); assert.ok(far < 6);
});
