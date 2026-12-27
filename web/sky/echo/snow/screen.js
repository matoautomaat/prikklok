// WOLKENTUIN, the snow quest: a small screen of ice on the headland, before the palace. It stands there once she has sung for you, also when the palace is back in the
// sea: the film (cinema.js) can be seen again. Two things to draw; its picture is the small still.
//   const S = createScreen(K)   S.shown(on)   S.at (where you stand before it)   S.update(dt)   S.solids   S.dispose()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, spot, box, gem, blend, hex } from '../tales/shapes.js';
import { picture } from '../../fetch.js';
import { heightAt } from './land.js';
import { H, SCREEN as Q } from './places.js';
const { sin, cos, min, max, abs } = Math, W = 2.1, T = W * 9 / 16, UP = .62, ICE = hex('#a9d9f2'), DEEP = hex('#5f9fd0'), FROST = hex('#eef9ff');
function frameOf(y) {
  const m = maker(), S = spot([Q.x, Q.z], Q.yaw, y), ice = (x, y_, z) => blend(blend(DEEP, ICE, .5 + .5 * sin(x * 5 + y_ * 4)), FROST, .3 + .3 * sin(y_ * 7 + z * 5) ** 2), w = W / 2 + .07, top = UP + T + .07;
  for (const s of [-1, 1]) box(m, S, '#9ed2ef', [s * w, (top + .1) / 2 - .1, 0], [.15, top + .3, .17]); box(m, S, '#cdeafa', [0, top + .02, 0], [W + .42, .13, .2]); box(m, S, '#9ed2ef', [0, UP - .08, 0], [W + .2, .12, .18]);
  for (const [x, h, r] of [[-w - .1, .5, .14], [w + .12, .62, .16], [w - .16, .34, .11], [-w + .2, .3, .1]]) m.add(gem(1, 6), ice, { at: S.at(x, h * .55, .1), size: [r, h, r], turn: [0, x * 3, x * .08] }); // grown out of the snow
  for (const [x, h] of [[0, .34], [-.24, .22], [.24, .22]]) m.add(gem(1, 6), ice, { at: S.at(x, top + .1 + h * .5, 0), size: [.07, h * .62, .07], turn: [0, 0, -x * .9] }); // three points on top
  return { geo: m.done(), S };
}
export function createScreen(K) {
  const { look, w, C } = K, y = heightAt((x, z) => C.ground(x, z), Q.x - H.x, Q.z - H.z), { geo, S } = frameOf(y), G = new THREE.Group(); G.name = 'snow screen'; G.visible = false; let gone = false, map = null, asked = false, k = 0;
  const ice = new THREE.Mesh(geo, look.toon({ kind: 'plain', vertexColors: true, gloss: 5, glow: .12, side: THREE.DoubleSide })), dark = new THREE.MeshBasicMaterial({ color: '#23406f', fog: true, side: THREE.DoubleSide }), pane = new THREE.Mesh(new THREE.PlaneGeometry(W, T), dark);
  pane.position.set(...S.at(0, UP + T / 2, .02)); pane.rotation.y = Q.yaw; G.add(ice, pane); w.scene.add(G);
  async function still() { asked = true; try { const { STILL } = await import('./cinema.js'), i = await picture(STILL.split('?')[0]); if (gone) return; map = new THREE.Texture(i); map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true; dark.map = map; dark.needsUpdate = true; } catch { /* then it is only blue ice */ } }
  return {
    group: G, at: { x: Q.x + sin(Q.yaw) * 1.5, z: Q.z + cos(Q.yaw) * 1.5 }, solids: [{ kind: 'box', name: 'snow screen', x: Q.x, z: Q.z, y: y + UP + T + .2, hx: abs(cos(Q.yaw)) * (W / 2 + .1) + .1, hz: abs(sin(Q.yaw)) * (W / 2 + .1) + .1, h: UP + T + .4 }],
    shown(on) { G.visible = on; if (on && !asked) still(); },
    update(dt) { if (!G.visible) return; k = map ? min(1, k + dt) : 0; dark.color.setRGB(.14 + .72 * k, .25 + .61 * k, .44 + .42 * k).multiplyScalar(max(.6, 1 - .35 * (look.U?.night?.value || 0))); },
    dispose() { gone = true; G.removeFromParent(); geo.dispose(); pane.geometry.dispose(); ice.material.dispose(); dark.dispose(); map?.dispose(); },
  };
}
