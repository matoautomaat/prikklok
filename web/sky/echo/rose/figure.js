// WOLKENTUIN, the Hundred-Year Night, a part: HER FIGURE, the clock and thread pieces. Owner: the model session. This is a plain stand-in: a tall box.
//   create(K) -> { root (THREE.Group, not in the scene yet), h, r, play(name, { once }), phase(1 | 2 | 3), sit(k 0..1), update(dt), dispose(), ready? }
//   play: idle, walk, stab, sweep, walls (threads go up), clock (rings), unravel, hurt, fall, sit     phase 3: she unravels     sit(k): how far she sits on the chair, the thread lets go
export function create(K) {
  const { THREE } = K, root = new THREE.Group(), g = new THREE.BoxGeometry(2, 9, 2), m = new THREE.MeshBasicMaterial({ color: 0x5b4a63 }), o = new THREE.Mesh(g, m); o.position.y = 4.5; root.add(o);
  return { stub: true, root, h: 9, r: 1.4, play() {}, phase() {}, sit(k) { o.scale.y = 1 - .4 * k; o.position.y = 4.5 * o.scale.y; }, update() {}, dispose() { root.removeFromParent(); g.dispose(); m.dispose(); } };
}
