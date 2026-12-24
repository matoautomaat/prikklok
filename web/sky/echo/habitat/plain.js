// WOLKENTUIN: the simplest home there is: a stone where there is something to touch, and nothing that changes. Two uses: the tests of every kind
// of step, and the place to begin when you make a new home (copy it to habitat/<id>.js and make it beautiful; how: see the top of ../habitat.js).
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../finds_shapes.js';
import { hex, blend, stone, fan, fanInk } from './shells.js';

export function build({ row, look, ground }) {
  const G = new THREE.Group(), own = [], things = {}, bodies = [], paint = look.toon({ vertexColors: true, kind: 'plain', side: THREE.DoubleSide, glow: 0.08 }); G.name = 'habitat ' + row.id;
  const grey = hex('#8f9184'), light = hex('#d8d2bd'), cream = hex('#fff3df'), INK = ['#ff9c84', '#6fb7e8', '#8ccf6a', '#f3c667', '#c9a2e8'].map(hex);
  const put = (kind, i, [x, z]) => {
    const g = maker().add(stone(i + 2, 0.5), (a, b, c, raw) => blend(grey, light, 0.4 + raw.y * 0.7), { at: [0, 0.05, 0], size: [0.34, 0.34, 0.34] }).add(fan({ ribs: 7 }), fanInk(cream, INK[i % 5], blend(INK[i % 5], grey, 0.3), 7), { at: [0, 0.16, 0], size: [0.5, 0.5 + 0.12 * (i % 3), 0.5] }).done(), m = new THREE.Mesh(g, paint);
    m.position.set(x, ground(x, z), z); m.castShadow = m.receiveShadow = true; m.name = `${kind} ${i}`; own.push(g); G.add(m); (things[kind] ??= [])[i] = m; if (kind !== 'place') bodies.push({ x, y: m.position.y + 0.7, z, r: 0.3, h: 0.7 });
  };
  for (const s of row.steps) if (!things[s.kind]) (s.parts ?? s.spots ?? s.things)?.forEach((q, i) => put(s.kind, i, q.at));
  return { group: G, things, bodies, dispose() { for (const g of own) g.dispose(); } };
}
