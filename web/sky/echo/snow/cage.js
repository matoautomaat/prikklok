// WOLKENTUIN, the snow quest: the cage above the Slag Yard, the key and the seven shields. STUB in boxes; builder B replaces this file. The solids are the real ones.
import { stub } from './stub.js';
export const SHIELDS = [[-62.92, -23.98, 2.85, 1.5], [-66.25, -25.06, 4.3, 1.45], [-69.75, -25.06, 5.75, 1.4], [-73.08, -23.98, 7.2, 1.35], [-75.92, -21.92, 8.6, 1.3], [-77.98, -19.08, 10, 1.25]];
export const LEDGE = [-78.5, -15.48, 11.3, .9];
export function createCage(K) {
  const S = stub(K), c = K.places.cage; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; S.box(c.x + Math.sin(a) * 1.3, c.y + 1.45, c.z + Math.cos(a) * 1.3, .08, 2.9, .08, 0x4a4650); } S.box(c.x, c.y - .1, c.z, 2.6, .2, 2.6, 0x4a4650);
  const she = S.box(c.x, c.y + .7, c.z, .5, 1.4, .5, 0xb09a86), way = SHIELDS.map(([x, z, y, r]) => S.box(x, y - .17, z, r * 1.8, .35, r * 1.8, 0x7a5a3c)); way.push(S.box(LEDGE[0], LEDGE[2] - .17, LEDGE[1], 1.8, .35, 1.8, 0x7a5a3c));
  let id = null, on = false, st = { held: true, key: false, open: false }; const N = { id: 'open', at: { x: c.x, y: c.y, z: c.z } };
  const list = () => [...SHIELDS.map(([x, z, y, r]) => ({ kind: 'cyl', x, z, y, r, h: .35 })), { kind: 'box', x: LEDGE[0], z: LEDGE[1], y: LEDGE[2], hx: LEDGE[3], hz: LEDGE[3], h: .35 }];
  const path = v => { if (v === on) return; on = v; for (const m of way) m.visible = v; if (v) id = K.solids.add(list()); else { K.solids.drop(id); id = null; } }; for (const m of way) m.visible = false;
  return {
    at: N.at, set(q) { st = { ...st, ...q }; she.visible = st.held; path(!!st.key); }, swing() {}, way: path, async unlock() { she.visible = false; },
    get near() { return st.key && st.held && Math.hypot(K.me.x - LEDGE[0], K.me.z - LEDGE[1]) < 1.8 && K.me.y > 10.6 ? N : null; }, update() {}, get calls() { return S.calls; }, get tris() { return S.tris; }, dispose() { path(false); S.dispose(); },
  };
}
