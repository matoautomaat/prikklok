// WHAT A FRIEND GIVES HIS ANIMAL, as you see it: the bowl before him with hearts over it, or the tray of a feast with light round it. Only a picture;
// his page says one short word (meal.js, main.js: 'feed.tide', 'feast.tide'), a page of before says nothing and then there is nothing to see.
//   const S = createFed({ w, C })     S.see(F, doing, at)  every picture, for every friend     S.sweep()  once a picture, before them: who is done, his bowl goes     S.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { bowlOf, bowlPaint } from './lights.js';
import { FAMILIES } from './rules/species.js';
import { charms } from './befriend.js';
import { floorAt } from '../sim.js';

export const fedOf = what => { const m = /^(feed|feast)\.([a-z]+)$/.exec(what || ''); return m && Object.hasOwn(FAMILIES, m[2]) ? { feast: m[1] === 'feast', family: m[2] } : null; };
export function createFed({ w, C }) {
  const L = new Map(), charm = charms(w, null); let turn = 0;
  const drop = (F, o) => { o.g.removeFromParent(); L.delete(F); };
  return {
    sweep() { for (const [F, o] of L) if (o.turn !== turn) drop(F, o); turn++; },
    see(F, doing, at) {
      const f = fedOf(doing?.what); if (!f || !at) return; let o = L.get(F); if (!o && L.size >= 3) return; // three bowls at once is enough
      if (!o || o.since !== doing.since) {
        if (o) drop(F, o); const x = at.x + Math.sin(at.yaw || 0) * (f.feast ? 1.6 : 0.8), z = at.z + Math.cos(at.yaw || 0) * (f.feast ? 1.6 : 0.8), g = new THREE.Mesh(bowlOf(f.family, f.feast), bowlPaint(w)); g.name = 'their bowl'; g.userData.first = true; g.position.set(x, floorAt(C, x, z, at.y + 0.6) + 0.01, z); w.scene.add(g); o = { g, since: doing.since, turn, next: 900 }; L.set(F, o);
      }
      o.turn = turn; if (doing.for > o.next && doing.for < 9000) { o.next += 1500; const p = o.g.position; charm.hearts(p.x, p.y + 0.55, p.z, 3, 0.25); if (f.feast) w.fx?.burst?.('sparkle', p.x, p.y + 0.6, p.z); }
    },
    dispose() { for (const [F, o] of L) drop(F, o); charm.dispose(); },
  };
}
