// THE PARK, SMALLER AND CALMER. One short round walk past the four games by the quay, with arrows on the ground and one clear board; and fewer things moving at once.
// Nothing is gone: all guests and lights are back during the shows, and `calm.on = false` gives the old park.
import { heap, THREE } from './low.js';
import { GAMES } from './list.js';

export const calm = { on: true, far: 38, flock: 3 };
// a walker keeps to the background unless there is a show: every second one stays in, and nobody is drawn further than `far`
export const reach = () => (calm.on ? calm.far : 55), strolls = (i, show) => !calm.on || show || i % 2 === 0, flies = (i, show) => !calm.on || show || i < calm.flock;

export const ROUND = ['bell', 'whisper', 'paper', 'parcel']; // in this order; the train at the end stands by the gate
export const LEGS = [ // the middle of the street and the side paths of places/park.js
  [[0, 199], [0, 179], [-3.4, 178]], [[0, 174], [0, 139], [-17, 139]], [[-15, 137.6], [0, 137.6], [0, 121], [19, 121]], [[17, 119.6], [0, 119.6], [0, 105], [-20, 105]],
];
export const BOARD = [-3.1, 195.4];
export function arrows(legs = LEGS, step = 4.2) { // [x, z, yaw]: one every few metres, never on a corner
  const out = []; for (const l of legs) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b), k = Math.floor((n - 2) / step); for (let j = 0; j <= k; j++) { const u = (1 + (n - 2 - k * step) / 2 + j * step) / n; if (n > 3) out.push([a + (c - a) * u, b + (d - b) * u, Math.atan2(c - a, d - b)]); } } return out;
}
export function createRound(X, spots) {
  const { w, C } = X, zh = X.lang === 'zh' ? 1 : 0, L = arrows(), h = heap(), up = 0.105;
  for (const s of [-1, 1]) h.quad([0, 0, 1.05], [s * 0.6, 0, -0.1], [s * 0.6, 0, -0.85], [0, 0, 0.3], '#0f6d78', 1).quad([0, 0, 0.3], [s * 0.6, 0, -0.85], [s * 0.6, 0, -0.1], [0, 0, 1.05], '#0f6d78', 1);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), way = new THREE.InstancedMesh(h.geo(), mat, L.length), q = new THREE.Object3D();
  L.forEach(([x, z, yaw], i) => { q.position.set(x - Math.cos(yaw) * 1.15, up, z + Math.sin(yaw) * 1.15); /* beside the middle: you see it next to yourself */ q.rotation.y = yaw; q.updateMatrix(); way.setMatrixAt(i, q.matrix); }); way.computeBoundingSphere(); way.renderOrder = 1; w.scene.add(way);
  const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 512; k.height = 400; g.fillStyle = '#143e45'; g.fillRect(0, 0, 512, 400); g.strokeStyle = '#f5dc9a'; g.lineWidth = 8; g.strokeRect(12, 12, 488, 376); g.textBaseline = 'middle'; g.fillStyle = '#f5dc9a'; g.textAlign = 'center'; g.font = '600 44px Georgia, "Songti SC", "Noto Serif SC", serif'; g.fillText(['Round walk', '环游小路'][zh], 256, 58); g.textAlign = 'left'; g.font = '600 38px Georgia, "Songti SC", "Noto Serif SC", serif';
  ROUND.forEach((id, i) => { const s = spots.find(o => o.gate === id), y = 126 + i * 58; g.fillStyle = '#f5dc9a'; g.beginPath(); g.arc(66, y, 22, 0, 7); g.fill(); g.fillStyle = '#143e45'; g.textAlign = 'center'; g.fillText(i + 1, 66, y + 2); g.textAlign = 'left'; g.fillStyle = '#fff8e2'; g.fillText(GAMES[s.game].name[zh], 108, y + 2, 370); });
  g.fillStyle = '#f5dc9a'; g.textAlign = 'center'; g.font = '30px Georgia, "Songti SC", "Noto Serif SC", serif'; g.fillText(['Follow the arrows', '跟着地上的箭头走'][zh], 256, 356);
  const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const b = heap(), [x, z] = BOARD; for (const s of [-1, 1]) b.box(s * 1.36, 0, 0, 0.13, 2.75, 0.13, '#8d4a30'); b.box(0, 0.86, -0.02, 2.62, 1.98, 0.08, '#8d4a30'); b.box(0, 2.84, 0, 3.1, 0.14, 0.34, '#d9a94f');
  const post = b.mesh(), face = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.906), new THREE.MeshBasicMaterial({ map, toneMapped: false })), stand = new THREE.Group(); face.position.set(0, 1.85, 0.03); stand.add(post, face); stand.position.set(x, 0.05, z); stand.rotation.y = 0.3; w.scene.add(stand);
  const wall = C.more?.({ kind: 'box', name: 'board', x, z, hx: 1.45, hz: 0.16, yaw: 0.3, turns: true, y: 2.9, h: 2.9, look: 'none' });
  return { way, stand, show(on) { way.visible = stand.visible = on; }, dispose() { wall?.away?.(); for (const o of [way, stand]) o.removeFromParent(); for (const o of [way, post, face]) { o.geometry.dispose(); o.material.dispose(); } map.dispose(); way.dispose(); } };
}
