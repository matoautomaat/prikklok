// 23 Heaven's Shield: a blue line round your own body, glass where it is hit.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import './view_spell_3_marks.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createSkin } from './view_spell_3_rim.js';
const { sin, cos, PI, min, max, random } = Math, TAU = PI * 2;
const BLUE = 0xf09a14, GLASS = 0xfff4c8;

export function ward(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), P = Array.from({ length: 21 }, V), skin = createSkin(kit.scene, 'spell-ward'), one = new T.Matrix4();
  let on = false, k = 0, rank = 1, panes = [], flash = 0, gone = 0, t = 0, side = 0, own = null;
  const U = skin.u; U.edge.value.set(BLUE); U.core.value.setRGB(0, .05, .13); U.power.value = 2.9; U.push.value = .014;
  function wear() { const y = kit.you; if (!y.away?.geometry || !y.skeleton) return skin.on(null); if (own?.geometry !== y.away.geometry || own?.skeleton !== y.skeleton) own = { geometry: y.away.geometry, skeleton: y.skeleton, bindMode: T.DetachedBindMode, bindMatrix: one, bindMatrixInverse: one, matrixWorld: one, updateWorldMatrix() {} }; skin.on(own); skin.follow(); }
  function thread(turn, from, to, r, wide, o) { const p = kit.p, m = P.length; for (let i = 0; i < m; i++) { const u = i / (m - 1), y = mix(from, to, u), q = turn + u * 5.2, w = r * (.72 + .34 * sin(clamp(y / 1.7) * PI)); P[i].set(p.x + sin(q) * w, p.y + y, p.z + cos(q) * w); } style(BLUE, GLASS, o, .7); kit.ribbon('line', P, m, u => wide * sin(u * PI) ** .5, u => u); }
  return {
    event(e) {
      rank = e.rank; if (e.stage === 'start') { on = true; t = 0; } if (e.stage === 'end') { on = false; gone = 0; }
      if (e.stage === 'pulse' || e.stage === 'break') { const p = kit.p, weak = clamp((e.amount || 8) / 30, .4, 1), yaw = e.yaw; side = yaw; flash = 1; panes.push({ yaw, t: 0, k: weak, big: e.stage === 'break' ? 1.35 : 1 });
        for (let i = 0; i < (kit.reduced ? 3 : 7); i++) { const q = yaw + (random() - .5) * 1.5; kit.fly({ cell: 'shard', at: A.set(p.x + sin(q) * .55, p.y + .5 + random() * .9, p.z + cos(q) * .55), v: B.set(sin(q) * (1.5 + random() * 2), 1 + random() * 1.6, cos(q) * (1.5 + random() * 2)), g: 7, life: .35 + random() * .2, size: .2, to: .07, spin: 9, edge: BLUE, core: 0xffffff, add: .5 }); } }
      if (e.stage === 'break') { on = false; k = 0; const p = kit.p; for (let i = 0; i < (kit.reduced ? 8 : 26); i++) { const q = i * 2.399, y = .1 + noise(i) * 1.6; kit.fly({ cell: 'shard', at: A.set(p.x + sin(q) * .4, p.y + y, p.z + cos(q) * .4), v: B.set(sin(q) * (1.4 + noise(i + 4) * 2.4), 1.2 + noise(i + 9) * 2, cos(q) * (1.4 + noise(i + 4) * 2.4)), g: 7.5, life: .6 + noise(i) * .3, size: .28 + .16 * noise(i + 1), to: .1, spin: 7, edge: BLUE, core: 0xffffff, add: .45 }); } }
    },
    step(dt) {
      if (!on && kit.H?.ward) { on = true; t = 9; } if (on && !kit.H?.ward) on = false; t += dt; flash = max(0, flash - dt * 6); const a = kit.H?.action, wind = a?.skill === 23 && a.t < a.contact ? clamp(a.t / a.contact) : 0;
      k = on || wind ? min(1, max(k, wind * .5) + dt * 7) : max(0, k - dt * 5); const p = kit.p, seen = k > .01 && kit.hidden <= 0; wear(); skin.mesh.visible = seen && !!skin.of; const breath = .5 + .5 * sin(kit.age * 2.2);
      U.base.value = p.y; U.tall.value = 1.72; U.time.value = kit.age; U.fill.value = k >= 1 ? 2.5 : k * 1.08; U.soft.value = .04; U.line.value = k < 1 ? 1.4 : 0; U.strength.value = (k < 1 ? .9 : .42 + .1 * rank + .08 * breath) * (1 + flash); U.cover.value = .05; U.hit.value = flash * 2.2; U.from.value.set(sin(side), .12, cos(side)).normalize();
      if (seen) { style(0xe08a10, 0xffe08a, .3 * k, .2); kit.flat('glow', p.x, p.y, p.z, .85); style(0xf09a14, GLASS, .6 * k, .3); kit.flat('ring', p.x, p.y, p.z, .56 + .03 * breath, 0, .05); if (rank > 1) { style(BLUE, GLASS, .5 * k, .5); kit.flat('ring', p.x, p.y, p.z, .7 + .03 * breath, 0, .05); }
        if (t < .3) { const u = smooth(t / .22); thread(t * 9, 0, 1.75 * u, .62, .1, 1 - clamp((t - .16) / .14)); thread(t * 9 + PI, 0, 1.75 * u, .62, .1, 1 - clamp((t - .16) / .14)); } // the line that draws itself, from your feet up
        for (let j = 0; j < (rank > 2 ? 2 : 1); j++) { const u = (kit.age * .42 + j * .5) % 1, y = mix(-.1, 1.5, u); thread(kit.age * 1.6 + j * PI, y, y + .32, .52 + .05 * j, .05 + .008 * rank, .95 * k * sin(u * PI)); } // and then one that keeps going round
        if (rank > 3) for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + kit.age * .35, l = .34 + .05 * sin(kit.age * 2 + i); A.set(p.x + sin(q) * .58, p.y + .05, p.z + cos(q) * .58); B.set(p.x + sin(q) * .8, p.y + .05 + l, p.z + cos(q) * .8); style(BLUE, 0xffffff, .8 * k, .5); kit.beam('petal3', A, B, .2, .2); } // a flower of light round your feet
      }
      for (const w of panes) { w.t += dt; const u = w.t / .24, o = (1 - u) ** 1.2, r = .72 * w.big * (.7 + .3 * smooth(u * 4)), m = 5; // a curved pane between you and who struck
        for (let i = 0; i < m; i++) { const q = v => w.yaw + (v / m - .5) * 1.7, s = (v, y, out) => out.set(p.x + sin(q(v)) * .78, p.y + .95 + y * r * 1.15, p.z + cos(q(v)) * .78); style(BLUE, 0xffffff, w.k * o, .5, u * .25); kit.quad('pane', s(i, -1, A), s(i + 1, -1, B), s(i + 1, 1, C), s(i, 1, D), 0, 1, 1, 1, i / m, (i + 1) / m); }
        kit.light(0xffe08a, 1.3 * o, A.set(p.x + sin(w.yaw) * 1.1, p.y + 1.2, p.z + cos(w.yaw) * 1.1)); }
      panes = panes.filter(w => w.t < .24);
    },
    clear() { on = false; k = 0; panes = []; flash = 0; skin.mesh.visible = false; skin.on(null); own = null; },
    dispose() { skin.on(null); skin.dispose(); },
  };
}
const D = new T.Vector3();
