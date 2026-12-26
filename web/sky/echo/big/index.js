// WOLKENTUIN, the big lands: things that are only there while you are near. The ground, the trees and the stones of a land stand from the start (nature.js draws them light
// when far away); this is for what a builder makes himself: a ruin, a cave mouth, a camp, a flock. Made a little at a time before you come there, given back when you are well past.
//   const big = createBig({ root })                                          root: the group of the land
//   const h = big.put({ x, z, r: 8, near: 70, make, free })                  r: how large it is, near: from how many metres off it has to stand
//       make()     gives an Object3D, or is a generator: every `yield` is a good place to go on in the next picture, `return` the Object3D
//       free(o)    when it goes. Without it every geometry in it is given back (not one with userData.shared); paint is never given back here
//   yield* big.first(me)      while the land is loading: everything that has to stand where you begin
//   big.update(me)            once a picture        h.object: there or null        h.remove()        big.dispose()
export const MS = 2, HURRY = 6, CLOSE = 18, LEAVE = 1.35; // ms in one picture, and when you are almost upon it (a jump by lantern); gone at near * LEAVE + 10 m

export function createBig({ root, now = () => performance.now(), ms = MS } = {}) {
  const all = new Set(), away = (q, me) => Math.hypot(q.x - me.x, q.z - me.z) - (q.r || 0);
  const drop = o => o.traverse?.(m => { if (m.geometry && !m.geometry.userData?.shared) m.geometry.dispose(); });
  function step(q) { // one piece of work; true when it stands
    try { if (!q.work) { const o = q.make(); if (typeof o?.next !== 'function') return stand(q, o); q.work = o; } const s = q.work.next(); if (s.done) return stand(q, s.value); } catch (e) { q.bad = true; q.work = null; console.error('big:', q.name || '', e); return true; } // one that cannot be made does not stop the others, and is not tried again
    return false;
  }
  function stand(q, o) { q.work = null; q.object = o || null; q.done = true; if (o) root.add(o); return true; }
  function gone(q) { q.work?.return?.(); q.work = null; q.done = false; const o = q.object; q.object = null; if (!o) return; root.remove(o); (q.free || drop)(o); }
  const need = me => { const l = []; for (const q of all) if (!q.done && !q.bad) { q.d = away(q, me); if (q.d < q.near) l.push(q); } return l.sort((a, b) => a.d - b.d); };
  return {
    put(o) { const q = { near: 70, r: 0, object: null, done: false, ...o, remove() { gone(q); all.delete(q); } }; all.add(q); return q; },
    *first(me) { const l = need(me); for (let i = 0; i < l.length; i++) while (!step(l[i])) yield i / l.length; },
    update(me) {
      let one = false; for (const q of all) if (!one && (q.done || q.work) && away(q, me) > q.near * LEAVE + 10) { gone(q); one = true; } // one in a picture: giving back costs time as well
      const l = need(me); if (!l.length) return 0; const t0 = now(), most = l[0].d < CLOSE ? Math.max(ms, HURRY) : ms; let n = 0; do { if (step(l[n])) n++; } while (n < l.length && now() - t0 < most); return l.length - n;
    },
    get size() { let n = 0; for (const q of all) if (q.object) n++; return n; },
    dispose() { for (const q of all) gone(q); all.clear(); },
  };
}
