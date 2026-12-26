// WOLKENTUIN, the snow quest: the palace from far away. STUB; builder D replaces this file.
import { stub } from './stub.js';
export function createFar(K) {
  const S = stub(K), { H } = K.places, a = S.box(H.x, 10, H.z, 26, 20, 20, 0x9fc4dc), b = S.box(H.x, 22, H.z - 5, 4, 45, 4, 0xbfe0f2); S.g.visible = false; a.userData.always = b.userData.always = true;
  return { rough: true, /* not in the film */ show(k) { S.g.visible = k > .01; }, melt(k) { S.g.scale.y = Math.max(.01, 1 - k); }, lit() {}, time() {}, update() {}, get calls() { return S.calls; }, get tris() { return S.tris; }, dispose() { S.dispose(); } };
}
