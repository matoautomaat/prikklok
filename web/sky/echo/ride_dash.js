// WOLKENTUIN: the sprint of an animal you ride. One press: a burst of about three seconds, then ten seconds (from the press) before the next. The runner gets no new rules
// for it, only a higher speed (runScale), let up and down so slowly that it never jerks. Here are also the two buttons you have while riding: sprint with its
// ring, and right above it the one that sets you down. The wind is drawn with what fx.js has already: no draw call more.
//   const dash = createDash({ root, input, fx, audio, lang, off })   off(): get down
//   dash.go() -> it began · dash.step(dt) every step of the rules · dash.scale (1..1.6) · dash.k (0..1) · dash.tick(dt) every picture · dash.wind(at, dt, how much) · dash.show(on)
import { icon } from '../icons.js';

export const LASTS = 3, WAITS = 10, MORE = 0.6, IN = 0.15, OUT = 0.6; // s, s, so much faster, s to get there, s to go back
export function createDash({ root = null, input = null, fx = null, audio = null, lang = 'en', off = () => {} } = {}) {
  let left = 0, wait = 0, k = 0, on = false, drawn = -1, lines = 0, air = 0; const act = input?.where?.('act') || null, o = { n: 1, scale: 3.4, dx: 0, dy: 0, dz: 0 }, soft = { n: 2, scale: 1.1 };
  let ring = null, down = null; const shy = () => { act?.classList.remove('rd-no'); };
  if (act && root) {
    ring = document.createElement('i'); ring.className = 'rd-ring'; act.append(ring); act.addEventListener('animationend', shy);
    down = document.createElement('button'); down.type = 'button'; down.className = 'rd-off'; down.innerHTML = icon('stepdown'); down.setAttribute('aria-label', lang === 'zh' ? '下来' : 'Get off');
    down.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); down.held = true; input.tick?.(7); off(); }); down.addEventListener('click', e => { e.stopPropagation(); if (!down.held) off(); down.held = false; down.blur(); }); root.append(down); // at the press, not when the finger leaves; click: a keyboard or a reader
  }
  return {
    get k() { return k; }, get scale() { return 1 + MORE * k; }, get wait() { return wait; }, get on() { return left > 0; },
    go() { if (wait > 0) { act?.classList.add('rd-no'); return false; } left = LASTS; wait = WAITS; lines = air = 0; audio?.play?.('dive', { vol: 0.9 }); audio?.play?.('lift', { vol: 0.5 }); input?.tick?.(16); return true; },
    stop() { left = 0; },
    step(dt) { if (left > 0) left = Math.max(0, left - dt); k = on && left > 0 ? Math.min(1, k + dt / IN) : on ? Math.max(0, k - dt / OUT) : 0; },
    tick(dt) { if (wait > 0) wait = Math.max(0, wait - dt); if (!ring) return; const n = Math.ceil(wait / WAITS * 120); if (n !== drawn) { drawn = n; act.classList.toggle('rd-wait', n > 0); ring.style.setProperty('--rd', `${360 - n * 3}deg`); } },
    wind(at, dt, k) { // white lines past the two of you, and pale air over its back
      if (!fx || k < 0.15) return; const v = Math.hypot(at.vx, at.vz); if (v < 4) return; const x = at.vx / v, z = at.vz / v; lines += dt * 80 * k; air += dt * 9 * k; o.dx = -x; o.dz = -z; o.dy = -0.06 + Math.random() * 0.16;
      while (lines > 1) { lines--; const a = Math.random() * Math.PI * 2, r = 0.55 + Math.random() * 1.5, s = Math.cos(a) * r, f = 1 + Math.random() * 3.6; fx.burst('lines', at.x + x * f + z * s, at.y + Math.max(0.2, 1.15 + Math.sin(a) * r), at.z + z * f - x * s, o); }
      while (air > 1) { air--; const s = (Math.random() - 0.5) * 0.9; fx.burst('puff', at.x + x * 0.4 + z * s, at.y + 0.9 + Math.random() * 0.9, at.z + z * 0.4 - x * s, soft); }
    },
    show(v) { on = v; if (!v) { left = 0; k = 0; } },
    dispose() { act?.removeEventListener('animationend', shy); act?.classList.remove('rd-wait', 'rd-no'); ring?.remove(); down?.remove(); },
  };
}
