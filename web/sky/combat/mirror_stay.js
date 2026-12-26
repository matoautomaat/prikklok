// MIRROR: when a fight is over and your three copies (55) still have time, they stay with you; this says from when to when. How they walk: mirror_walk.js, how they look:
// view_more_mirror.js. Until when is one number, the same the service counts from its own replay and lets the next fight begin with (rt_carry.js: ahead().v.mirror):
// so whoever walks with you is exactly who fights along. Whoever loses, loses them; between straw figures it is only for show.
import { createWalk } from './mirror_walk.js';
import { ahead, staying } from './rt_carry.js';
import { bring } from './rt_does_mirror.js';
const SAME = new Set(['wave', 'cheer']); // what they do with you while you stand
export function createStay({ view, floor, visible, store, parts, p, me, X = null }) {
  const W = createWalk({ floor, visible }), until = () => ahead(store).v?.mirror || 0; let known = false, straw = false, told = 0; view.walk(W);
  Object.defineProperty(W, 'left', { get: () => (W.until - store.now()) / 1000 });
  return {
    walk: W,
    after(F, how, practice = false) { // the fight F is over
      const all = F.hero.mirror?.all.filter(m => !m.gone), to = practice ? store.now() + staying(F) * 1000 : until(); F.hero.mirror = null; known = true; straw = practice;
      if (all?.length && how !== 'lose' && Number.isFinite(to)) W.begin(all.map(m => ({ x: m.p.x, y: m.p.y, z: m.p.z, yaw: m.p.yaw })), to); // over at once: then they go in their own way
    },
    yard(F) { if (W.on) bring(F, W.left); },
    step(dt, active, skills) { // once a picture
      if (active) { W.end(); known = true; }
      else {
        if (!known && store.state?.hero) { known = true; if (skills.includes(55) && until() - store.now() > 1500) W.begin(null, until()); } // you come from another land
        if (W.on && (W.left <= 0 || !skills.includes(55) || !straw && until() < store.now())) W.end();
        const ride = !!parts.ride?.on; W.step(dt, me, p, { wide: ride ? 1.7 : 1, hidden: p.dead > 0 || !!parts.duel?.on || !!parts.arena?.on, anim: SAME.has(X?.anim) ? X.anim : null });
      }
      const say = W.on ? W.until : 0; if (say !== told && parts.friends?.mirror) { told = say; parts.friends.mirror(W.on ? W.left * 1000 : 0); }
    },
  };
}
