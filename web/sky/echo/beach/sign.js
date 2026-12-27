// Coral Beach: the name on wood. At the wharf a small board with an arrow (always there), at the end of the way the big one (build.js).
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../skerry/build.js';
import { SIGN } from '../../places/skerry_beach.js';
const { sin, cos, hypot, PI } = Math;
// Right before the lens a board is only a wall of wood: it goes wholly, letters and all, and comes back a little further off. x, y, z: its middle; half: half its width; yaw: how it stands
export const CLEAR = [2.5, 2.8]; // metres
export function blocks(eye, { x, y, z, half, yaw }, was = false) { const dx = eye.x - x, dz = eye.z - z, a = Math.max(0, Math.abs(dx * cos(yaw) - dz * sin(yaw)) - half); return hypot(a, dx * sin(yaw) + dz * cos(yaw), Math.max(0, Math.abs(eye.y - y) - .4)) < CLEAR[was ? 1 : 0]; }
export function nameplate(look) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#7a3b22'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 62px Georgia,serif'; q.fillText('Coral Beach', 256, 44); q.font = '600 44px "Noto Serif SC","Songti SC",serif'; q.fillText('珊瑚海滩', 256, 98);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mat = look.toon({ kind: 'plain', map, transparent: true }), geo = new THREE.PlaneGeometry(3.1, .78);
  return { mesh() { const m = new THREE.Mesh(geo, mat); m.name = 'beach-name'; return m; }, dispose() { map.dispose(); geo.dispose(); } };
}
export function wharfSign({ C, w, plate }) { // seen from where you arrive; the point of the board shows the way
  const M = maker(), { x, z, yaw } = SIGN, y = C.ground(x, z), c = cos(yaw), s = sin(yaw), at = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], root = new THREE.Group(); root.name = 'beach-sign';
  M.beam(0xb98050, at(0, -.2, -.07), at(0, 2.0, -.07), .07); for (let i = 0; i < 2; i++) M.box(i ? 0xecd3a4 : 0xd9ab74, ...at(0, 1.52 + i * .25, 0), 1.75, .24, .07, { yaw }); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .25, .035, 0, -.25, .035, -.34, 0, .035, 0, .25, -.035, 0, -.25, -.035, -.34, 0, -.035], 3)); g.setIndex([0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]); g.computeVertexNormals(); M.put(g, 0xe0b77f, ...at(-.87, 1.645, 0), { yaw }); }
  M.ball(0xe04a3a, ...at(.66, 1.98, 0), [.13, .1, .13]); const geo = M.done(), wood = new THREE.Mesh(geo, w.look.toon({ kind: 'wood', vertexColors: true, gloss: .25 })); wood.castShadow = true; root.add(wood); const n = plate.mesh(); n.scale.setScalar(.52); n.position.set(...at(0, 1.645, .045)); n.rotation.y = yaw; root.add(n); w.scene.add(root); let gone = false; const board = { x, y: y + 1.65, z, half: .9, yaw }; return { see(me) { gone = blocks(w.camera.position, board, gone); root.visible = !gone && hypot(me.x - x, me.z - z) < 48; }, dispose() { root.removeFromParent(); geo.dispose(); } };
}
