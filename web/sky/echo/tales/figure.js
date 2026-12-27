// WOLKENTUIN: a princess who walks with somebody (you: ../guest.js, a friend: ../mates_guest.js). To those who lead her she is what an animal is
// (beasts.js: place, walk, do, fade, ...), so she follows as your own animals do (pack.js). And she has a small umbrella of her own.
//   const B = await createFigure({ w, look, id })     B.float(on)     B.update(dt)     B.end()
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createFolk } from '../folk.js';
import { bench } from '../habitat/shapes_a.js';
import { people } from './looks.js';
import { MAN } from '../vesper/men.js';
import { maker, hex, blend, pole, O, PI } from './shapes.js';
export const WHO_WALKS = { braid: ['princess', '#e79ab0', '#fff3dc'], apple: ['sable', '#c8323e', '#fbeedd'], sea: ['neris', '#3f9f9c', '#e6fbf2'], soldier: ['shuo', '#b8392f', '#e9c36a'], frog: ['juno', '#5f9a4e', '#fff0c4'], ice: ['eira', '#8fbfe6', '#f4fbff'], thorn: ['elowen', '#a86a86', '#f3e6ea'], reader: ['maud', '#b0803c', '#fbf0d6'], carpet: ['samira', '#6a4a9c', '#f0b440'], archer: ['una', '#2f6a56', '#e9dcc0'], orin: ['orin', '#2c3a78', '#dfe8ff'], kael: ['kael', '#23202c', '#b9b3d6'], tove: ['tove', '#d9534a', '#f4fbff'] /* only in somebody's arms */ };
const SAME = { happy: 'laugh', call: 'wave', hop: null };
function brolly(a, b) { // eight ribs, two colours, a hooked stick; it opens from its top
  const m = maker(), n = 8, g = new THREE.SphereGeometry(.62, n * 2, 5, 0, PI * 2, 0, PI * .44), A = hex(a), C = hex(b); g.scale(1, .62, 1);
  m.add(g, (x, y, z, r) => blend(blend(A, C, Math.floor((Math.atan2(r.x, r.z) / PI / 2 + 1) * n) % 2 ? 1 : 0), A, 0), { at: [0, .62, 0] }); pole(m, O, '#8a5a3a', [0, -.12, 0], [0, 1.08, 0], .013, .011, 6); m.add(new THREE.TorusGeometry(.045, .012, 5, 10, PI), '#8a5a3a', { at: [.045, -.12, 0], turn: [0, 0, PI] }); return m;
}
export async function createFigure({ w, look = w.look, id }) {
  const [kind, c1, c2] = WHO_WALKS[id], F = await people({ createFolk, w, look, kinds: [kind], along: true }), P = F.make(kind), K = bench({ row: { id: 'umbrella' }, look, ground: () => 0 }), top = K.mesh(brolly(c1, c2), { name: 'her umbrella' }), root = new THREE.Group(); top.visible = false; w.scene.add(K.G); P.show(false).fade(0); P.mood('happy'); if (id === 'orin') P.band = 'brow'; // his blindfold is up: he sees the way
  let on = false, open = 0, idle = 0;
  const B = {
    root, r: .3, h: 1.62, P, id, words: MAN[id] || null /* VESPER: the men have words of their own */, yaw: 0, get busy() { return P.move !== 'idle'; }, get floats() { return on; },
    place(x, y, z, yaw = B.yaw) { root.position.set(x, y, z); root.rotation.y = B.yaw = yaw; P.set(x, y, z, yaw); return B; }, walk() { return B; }, fade(k) { P.fade(k); P.show(k > .01); return B; }, glow() { return B; }, mood(m) { P.mood(m === 'worried' ? 'open' : 'happy'); return B; },
    lookAt(x, y, z) { P.look(x === null || x === undefined ? null : x, y, z); return B; }, do(k) { const m = k in SAME ? SAME[k] : null; if (m && !on) P.play(m, { once: true }); return B; }, stop() { return B; },
    float(k) { if (on === k) return B; on = k; P.aloft = k; if (!k) P.born = true; if (k) P.play('float'); else P.play('idle'); return B; },
    cheer() { if (!on) P.play(idle++ % 2 ? 'clap' : 'cheer', { once: true }); },
    update(dt) {
      open += Math.max(-dt * 5, Math.min(dt * 4.2, (on ? 1 : 0) - open)); top.visible = open > .02 && P.on && P.shown > .3; F.update(dt);
      if (top.visible) { const h = P.at('handR'), k = open * open * (3 - 2 * open), s = .12 + .88 * k; if (h) { top.position.set(h.x, h.y, h.z); top.rotation.set(.1, B.yaw, .06); top.scale.set(s, .8 + .2 * k, s); } }
    },
    end() { P.show(false); w.scene.remove(K.G); K.dispose(); F.dispose(); },
  }; return B;
}
