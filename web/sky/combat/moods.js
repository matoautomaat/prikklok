// The sign of who attacks first: a red triangle with an exclamation mark, or a yellow open circle. Never the colour alone. Small above
// an animal that is near, and next to its name at the top (echo/nametag.js). Nothing in a fight: then its bar hangs there.
import { BY_ID } from '../echo/rules/species.js';
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
// A mark over something that only breathes or shifts its weight stays where it is: it is put down anew when it is two pixels off (or turned, or grown, by `step`).
// Every write makes a phone put the whole page together again.
export const moved = (el, x, y, turn = 0, step = 3) => { if (Math.abs(x - el._x) < 2 && Math.abs(y - el._y) < 2 && Math.abs(turn - el._t) < step) return false; el._x = x; el._y = y; el._t = turn; return true; };

export const NEAR = 14, MOST = 6;
export const MARK = {
  red: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8 18.800 17.500H1.200Z" fill="#e5342b" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/><path d="M10 7v5" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><circle cx="10" cy="14.800" r="1.250" fill="#fff"/></svg>',
  yellow: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.200" fill="none" stroke="#2b2114" stroke-opacity=".55" stroke-width="5"/><circle cx="10" cy="10" r="6.200" fill="none" stroke="#ffd43b" stroke-width="2.800"/></svg>',
};
// The empty sign: it fills from below while it is noticing you (notice.js). And the arrow at the edge of the picture for one you do not see.
const HOLLOW = '<svg class="rt-hollow" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8 18.800 17.500H1.200Z" fill="#2b2114" fill-opacity=".55" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>';
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M17.500 10 4.500 2.800 8 10l-3.500 7.200Z" fill="#e5342b" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/></svg>';
export const RIM = .9; // where the arrow stands, as a share of half the picture
// Where on the edge: x and y in the picture (-1..1), behind you counts as below. -> { x, y, turn } turn in degrees
export function edgeOf(x, y, behind) { if (behind) { x = -x; y = -Math.abs(y) - .4; } const k = RIM / Math.max(Math.abs(x), Math.abs(y) * 1.25, 1e-3); return { x: x * k, y: y * k, turn: Math.atan2(-y, x) * 57.2958 }; }
export const says = (mood, word) => mood === 'red' ? word('attacks', '会攻击') : word('calm', '不主动攻击');
export function createMoods({ root, w, word, name }) {
  const box = document.createElement('div'), told = document.createElement('p'), pool = [], v = new Vector3(), near = [];
  box.className = 'rt-moods'; box.setAttribute('aria-hidden', 'true'); told.className = 'rt-told'; told.setAttribute('role', 'status'); root.append(box, told);
  let cw = root.clientWidth, ch = root.clientHeight; const eye = new ResizeObserver(([e]) => { cw = e.contentRect.width; ch = e.contentRect.height; }); eye.observe(root);
  const put = (el, k, val) => { if (el[k] !== val) { el[k] = val; return true; } };
  function update(on, list, mood, p) {
    near.length = 0;
    if (on) for (const o of list) { if (!o.B || o.bye || o.out || o.gift || o.inCombat || (o.wild.statue || BY_ID[o.wild.species]?.hides) && !o.anger || o.fade < .45 || o.wild.stage > 1 || o.wild.herd && !o.wild.chief && !o.anger /* PACKS: one sign for all of them */) continue; const d = Math.hypot(o.b.x - p.x, o.b.z - p.z); if (d < NEAR && Math.abs(o.b.y - p.y) < 6) { o.markAt = d; near.push(o); } }
    near.sort((a, b) => a.markAt - b.markAt); let n = 0;
    for (const o of near) {
      if (n >= MOST) break;
      v.set(o.b.x, o.b.y + Math.max(.6, (o.b.h || .6) * 1.15) + .3, o.b.z).project(w.camera);
      const hot = !!o.anger && o.anger.k !== 'home', out = v.z > 1 || Math.abs(v.x) > .97 || Math.abs(v.y) > .97; if (out && !hot) continue;
      const at = out ? edgeOf(v.x, v.y, v.z > 1) : v;
      let el = pool[n]; if (!el) { el = pool[n] = document.createElement('i'); box.append(el); }
      const m = out ? 'arrow' : mood(o) === 'red' && !hot && !o.anger ? 'fill' : mood(o); n++;
      if (put(el, '_m', m)) { el.innerHTML = m === 'arrow' ? ARROW : m === 'fill' ? HOLLOW + MARK.red : MARK[m]; el.className = m === 'fill' ? 'is-red is-fill' : 'is-' + m; el._h = false; el._e = -1; }
      if (m === 'fill') { const e = Math.round(Math.min(1, o.eye || 0) * 20) * 5; if (put(el, '_e', e)) el.lastChild.style.clipPath = `inset(${100 - e}% 0 0 0)`; }
      if (put(el, '_h', hot && !out)) el.classList.toggle('is-hot', hot && !out);
      if (put(el, '_o', true)) el.hidden = false;
      const x = Math.round((at.x + 1) * cw / 2), y = Math.round((1 - at.y) * ch / 2); if (moved(el, x, y, out ? at.turn : 999)) el.style.transform = `translate(${x}px,${y}px)${out ? ` rotate(${Math.round(at.turn)}deg)` : ''}`;
      const fade = Math.round(Math.min(1, (NEAR - o.markAt) / 3) * 10) / 10; if (put(el, '_f', fade)) el.style.opacity = fade;
    }
    for (; n < pool.length; n++) if (put(pool[n], '_o', false)) pool[n].hidden = true;
  }
  return { update, tell(o) { told.textContent = name(o.wild) + ' ' + says('red', word); }, dispose() { eye.disconnect(); box.remove(); told.remove(); } };
}
