// WOLKENTUIN, the snow quest: the frost flowers through the wood and where he hides. STUB in boxes; builder C replaces this file.
// near.id: 'pal' at the right cap, 'cap0'..'cap2' at a wrong one; stops(i) tells which of the three stops you passed.
import { stub } from './stub.js';
export function createTrail(K) {
  const S = stub(K), h = K.places.hide, caps = [-1.2, 0, 1.2].map(d => ({ x: h.x + d, y: h.y, z: h.z })); let st = { on: false, n: 0 }, near = null; S.g.visible = false;
  for (const p of K.places.trail) S.box(p.x, p.y + .15, p.z, .25, .3, .25, 0xbfe8ff); for (const c of caps) S.box(c.x, c.y + .3, c.z, .7, .6, .7, 0xffffff);
  return { set(q) { st = { ...st, ...q }; S.g.visible = !!st.on; }, get near() { return near; }, update() { near = null; if (!st.on) return; let best = 1.6; caps.forEach((c, i) => { const d = Math.hypot(c.x - K.me.x, c.z - K.me.z); if (d < best) { best = d; near = { id: i === st.n % 3 ? 'pal' : 'cap' + i, at: c }; } }); }, get calls() { return S.calls; }, get tris() { return S.tris; }, dispose() { S.dispose(); } };
}
