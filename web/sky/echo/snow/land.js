// WOLKENTUIN, the snow quest: the frost land on the headland, and Tove on her dune. STUB in boxes; builder B replaces this file.
import { stub, figure } from './stub.js';
export function createLand(K) {
  const S = stub(K), { H, lantern: l, tove: t } = K.places, id = K.solids.add([{ kind: 'cyl', x: H.x, z: H.z, y: 0, r: 19, h: 6 }]), tove = figure(K, .5, 1.6, 0xd9534a); S.box(H.x, -.06, H.z, 27, .1, 27, 0xe8f2f8); S.box(l.x, .5, l.z, .5, 1, .5, 0x8fa8b8); tove.place(t.x, t.y, t.z, 0).fade(1);
  return { set() {}, glow() {}, prints() {}, aurora() {}, light() {}, figures: { tove }, update() {}, get calls() { return S.calls + tove.calls; }, get tris() { return S.tris + tove.tris; }, dispose() { K.solids.drop(id); tove.end(); S.dispose(); } };
}
