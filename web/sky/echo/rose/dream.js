// WOLKENTUIN, the Hundred-Year Night, a part: THE DREAM CLIMB. The climb itself is ../dream/ (the dream session), hung in the air by echo/haunt.js; this file joins it to the quest,
// and lays the round floor above it where the Uninvited waits.
//   create(K) -> { start(finished), stop(), update(dt), near, dispose(), ready }
//   start(finished): you are brought to the foot, behind the house. finished() when you open the last door: a promise that says whether the door may open; then you stand on the floor above
//   The floor (PLACES.arena) stays there for the fight, until dispose(). hide(true): the fight draws a floor of its own
import { bench } from '../habitat/shapes_a.js';
import { maker, spot, ball, pole } from '../tales/shapes.js';
import { PLACES } from './places.js';
const Q = PLACES.arena, TAU = Math.PI * 2;
export function create(K) {
  const { X } = K, id = K.solids.add([{ kind: 'cyl', x: Q.x, y: Q.y, z: Q.z, r: Q.r, h: 1 }]); let D = null, G = null, gone = false, asked = false, away = null;
  function floor() {
    const o = maker(), at = spot([Q.x, Q.z], 0, Q.y), N = 28; ball(o, at, '#6b6484', [0, -1.2, 0], [Q.r, 1.19, Q.r], { n: 40 }); ball(o, at, '#4d4768', [0, -2.4, 0], [Q.r * .8, 2.2, Q.r * .8], { n: 24 });
    for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; pole(o, at, '#d8b45c', [Math.cos(a) * (Q.r - .7), .03, Math.sin(a) * (Q.r - .7)], [Math.cos(b) * (Q.r - .7), .03, Math.sin(b) * (Q.r - .7)], .05, .05, 5); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 3 ? .3 : .5; ball(o, at, i % 3 ? '#f0dfa8' : '#fff3cf', [Math.cos(a) * (Q.r - 2.4), .02, Math.sin(a) * (Q.r - 2.4)], [r, .04, r], { n: 8 }); } // the hours of a clock without hands
    G = bench({ row: { id: 'rose floor' }, look: K.look, ground: () => 0 }); G.mesh(o, { name: 'floor of the Uninvited' }); K.w.scene.add(G.G);
  }
  floor();
  const O = {
    get climb() { return D; }, get ready() { return null; },
    async start(finished, left) { // left(): you walked away from the foot; the button beside her brings you back
      away = left;
      D = await X.parts?.resto?.dream?.(); if (gone) return void D?.close(); if (!D) return K.sorry();
      D.onTop = async () => { if (asked) return; asked = true; try { if (!await finished()) return; D.unlock(); await K.nap(1.2); if (gone) return; await K.hop({ x: Q.x, y: Q.y + .05, z: Q.z + Q.r - 4, yaw: Math.PI, quick: false }); D.forget(); D.close(); } finally { asked = false; } };
      K.hop({ ...D.foot, yaw: 2.75 });
    },
    hide(yes) { if (G) G.G.visible = !yes; }, stop() { if (D) { D.onTop = null; D.close(); D = null; } }, update() { if (D?.on && !asked && D.at < 0 && Math.hypot(K.me.x - D.foot.x, K.me.z - D.foot.z) > 16) { O.stop(); away?.(); } },
    dispose() { if (gone) return; gone = true; O.stop(); K.solids.drop(id); K.w.scene.remove(G.G); G.dispose(); },
  };
  return O;
}
