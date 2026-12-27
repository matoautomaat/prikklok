// The three charges of your ultimate, on you: one light for each full charge goes round your weapon (or your hand), in the colour of that spell; with
// three of them the weapon burns. A charge that has just come flies in from the ground round you. Short strokes of the shared ink: no mesh, no texture, no light of its own.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { CHARGES, isUltimate, SPELLS } from '../echo/rules/spells.js';
import { inkOf } from './own_colour.js';

const { sin, cos, PI, min, max } = Math, TAU = PI * 2, V = () => new T.Vector3(), WHITE = 0xffffff, COME = .5;
export const TINT = { lightning: 0x80ccff, fire: 0xff9257, wind: 0x76f4c7, ice: 0x8ceaff, water: 0x8ceaff, shadow: 0xcba9ff, gravity: 0xcba9ff, light: 0xffe996, physical: 0xffe4a0 }; // the same as the buttons (diamond.css)
export const tintOf = (who, id) => inkOf(who, id) ?? TINT[SPELLS[id]?.element] ?? TINT.physical;

export function createCharges({ ink, you, camera }) {
  const a = V(), b = V(), c = V(), d = V(), o = V(), x = V(), y = V(); let age = 0, come = 0, now = 0;
  function star(at, r, col, alpha, w) { // a small star, the same from every side: four points, two long and two short, that turn slowly
    for (let i = 0; i < 4; i++) {
      const g = w + i * PI / 2, l = i % 2 ? r * .6 : r; c.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(cos(g) * l); d.setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(sin(g) * l); d.add(c).add(at);
      ink.stroke(at, d, r * .85, col, alpha * .6, .02); ink.stroke(at, d, r * .4, WHITE, alpha, .02);
    }
  }
  return {
    cue(e) { if (e.type === 'charged') { come = COME; now = e.n; } },
    reset() { come = 0; },
    draw(F, dt, { low, reduced, weapon }) {
      age += dt; come = max(0, come - dt);
      const id = F.stats.skills.find(isUltimate), n = id ? F.hero.gems?.[id] || 0 : 0; if (!n || F.result || F.hero.hidden > 0 || !you.bones) return;
      const col = tintOf(F.stats.who, id), top = weapon?.userData.length || 0, full = n === CHARGES, busy = F.hero.action?.kind === 'swing' ? .55 : 1; // a blow must stay readable
      if (top) { weapon.updateWorldMatrix(true, false); a.set(0, top < .3 ? -.12 : .12, 0).applyMatrix4(weapon.matrixWorld); b.set(0, top * 1.03, 0).applyMatrix4(weapon.matrixWorld); }
      else { you.bones.hand_r.getWorldPosition(a); b.copy(a); b.y += .22; }
      o.lerpVectors(a, b, .5); y.subVectors(b, a).normalize(); x.set(-y.z, 0, y.x); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize(); d.crossVectors(y, x); const zx = d.x, zy = d.y, zz = d.z, long = min(.42, a.distanceTo(b) * .4);
      if (full) { const k = .8 + .2 * sin(age * (reduced ? 2 : 9)); ink.stroke(a, b, .3 * k, col, .42 * busy, .5); ink.stroke(a, b, .1, WHITE, .5 * busy * k, .4); }
      for (let i = 0; i < n; i++) {
        const fresh = i === now - 1 && come > 0 ? come / COME : 0, w = age * (reduced ? 1 : 2.6 + n * .5) + i * TAU / CHARGES, r = .2 + 1.1 * fresh * fresh, up = (i - 1) * long * .8 - .9 * fresh * fresh;
        const at = s => c.set(o.x + y.x * up + (x.x * cos(s) + zx * sin(s)) * r, o.y + y.y * up + (x.y * cos(s) + zy * sin(s)) * r, o.z + y.z * up + (x.z * cos(s) + zz * sin(s)) * r);
        for (let j = low ? 2 : 4; j > 0; j--) { a.copy(at(w - j * .2)); b.copy(at(w - j * .2 + .2)); ink.stroke(a, b, .07 * (1 - j * .17), col, (.75 - j * .13) * busy, 1.1); }
        a.copy(at(w)); star(a, .13 + .1 * fresh + (full ? .03 : 0), col, busy, .6 + i + age * (reduced ? 0 : .7));
      }
      if (full && !low && !reduced && Math.random() < .25) { a.copy(o).addScaledVector(y, (Math.random() - .5) * long * 2); b.set(0, .9, 0); ink.speck(a, b, col, .35, .07, 0); }
    },
  };
}
