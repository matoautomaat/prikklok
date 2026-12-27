// The three ultimates you can save up, round the button: three arcs that fill one after the other, each a whole one. One press empties one. Pictures only; what is full comes from the rules (rt_spells.js, gemsNow).
import { CHARGES } from '../echo/rules/spells.js';

const R = 33, OPEN = 10, EACH = 360 / CHARGES; // degrees between two arcs; the first begins low in the middle, beside the sign of its class, and they go round with the clock
const at = g => { const w = (g + 180) * Math.PI / 180; return `${(38 + R * Math.sin(w)).toFixed(2)} ${(38 - R * Math.cos(w)).toFixed(2)}`; };
const ARCS = Array.from({ length: CHARGES }, (_, i) => `M${at(i * EACH + OPEN)}A${R} ${R} 0 0 1 ${at((i + 1) * EACH - OPEN)}`);
export const arcsArt = () => `<svg class="rt-arcs" viewBox="0 0 76 76" aria-hidden="true" fill="none">${ARCS.map((d, i) => `<g data-arc="${i + 1}"><path class="un" d="${d}"/><path class="bg" d="${d}"/><path class="fg" pathLength="100" d="${d}"/></g>`).join('')}</svg><small class="rt-miss"></small>`;
// whole: how many ultimates there are, 1.5: one waits and the next is half full -> how full each arc is, 0..100
export const fillsOf = whole => Array.from({ length: CHARGES }, (_, i) => Math.round(100 * Math.max(0, Math.min(1, whole - i + 1e-6))));

export function createArcs(button, word, reduced = () => false) {
  const arcs = [...button.querySelectorAll('[data-arc]')], miss = button.querySelector('.rt-miss'), was = arcs.map(() => -1); let n = -1, part = 0, timer = 0;
  return {
    draw(whole, full, fresh) {
      part = Math.min(99, Math.floor(whole * 100 + 1e-4));
      fillsOf(whole).forEach((v, i) => { if (v !== was[i]) { was[i] = v; arcs[i].querySelector('.fg').style.strokeDasharray = `${v} 200`; arcs[i].classList.toggle('no', !v); } });
      if (full === n) return; const more = n >= 0 && full > n; n = full; button.dataset.charges = full; arcs.forEach((g, i) => g.classList.toggle('is-in', i < full));
      if (!more || !fresh) return; arcs[full - 1].animate?.([{ filter: 'brightness(2.4)', opacity: 1 }, { filter: 'brightness(1)', opacity: 1 }], 420);
      if (!reduced() && full < CHARGES) button.animate?.([{ scale: '1' }, { scale: '1.1' }, { scale: '1' }], 260);
    },
    // pressed before the first one is full: how far it is, for a moment, and its arc lights up
    missing() {
      if (n > 0) return; miss.textContent = word(`${part}% full`, `充能 ${part}%`); button.classList.remove('is-missing'); void button.offsetWidth; button.classList.add('is-missing');
      clearTimeout(timer); timer = setTimeout(() => button.classList.remove('is-missing'), 1100);
    },
    end() { clearTimeout(timer); button.classList.remove('is-missing'); delete button.dataset.charges; },
  };
}
