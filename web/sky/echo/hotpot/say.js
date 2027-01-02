// A speech balloon above somebody who talks. One for the house: who speaks last has it.
//   const S = createSay({ root, w })     S.say(text, () => [x, y, z], seconds)     S.update(dt)     S.off()     S.dispose()
import { balloonCss } from '../captain.js';
const { min, max, abs } = Math, clamp = (v, a, b) => max(a, min(b, v));
export function createSay({ root, w }) {
  const doc = root.ownerDocument, e = doc.createElement('div'); balloonCss(doc); e.className = 'sky-cap hp-say'; root.append(e); let left = 0, at = null, V = null;
  return {
    get on() { return left > 0; }, say(text, where, sec = 3.4) { e.textContent = text; at = where; left = sec; }, off() { left = 0; },
    update(dt) { left -= dt; let on = false; if (left > 0 && at) { V ||= w.camera.position.clone(); const q = at(); V.set(q[0], q[1], q[2]); const d = V.distanceTo(w.camera.position); V.project(w.camera); on = V.z < 1 && abs(V.x) < 1.05 && abs(V.y) < 1.4 && d < 24; if (on) { const W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight, h = e.offsetWidth / 2 + 8; e.style.transform = `translate(${clamp((V.x + 1) / 2 * W, h, W - h).toFixed(1)}px,${clamp((1 - V.y) / 2 * H - 8, e.offsetHeight + 54, H - 120).toFixed(1)}px) translate(-50%,-100%)`; } } if (e.classList.contains('on') !== on) e.classList.toggle('on', on); },
    dispose() { e.remove(); },
  };
}
