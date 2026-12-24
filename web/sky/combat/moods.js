// The sign of who attacks first: a red triangle with an exclamation mark, or a yellow open circle. Never the colour alone. Small above
// an animal that is near, and next to its name at the top (echo/nametag.js). Nothing in a fight: then its bar hangs there.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

export const NEAR = 14, MOST = 6;
export const MARK = {
  red: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8 18.800 17.500H1.200Z" fill="#e5342b" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/><path d="M10 7v5" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><circle cx="10" cy="14.800" r="1.250" fill="#fff"/></svg>',
  yellow: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6.200" fill="none" stroke="#2b2114" stroke-opacity=".55" stroke-width="5"/><circle cx="10" cy="10" r="6.200" fill="none" stroke="#ffd43b" stroke-width="2.800"/></svg>',
};
export const says = (mood, word) => mood === 'red' ? word('valt aan', '会攻击') : word('rustig', '不主动攻击');
export function createMoods({ root, w, word, name }) {
  const box = document.createElement('div'), told = document.createElement('p'), pool = [], v = new Vector3(), near = [];
  box.className = 'rt-moods'; box.setAttribute('aria-hidden', 'true'); told.className = 'rt-told'; told.setAttribute('role', 'status'); root.append(box, told);
  let cw = root.clientWidth, ch = root.clientHeight; const eye = new ResizeObserver(([e]) => { cw = e.contentRect.width; ch = e.contentRect.height; }); eye.observe(root);
  const put = (el, k, val) => { if (el[k] !== val) { el[k] = val; return true; } };
  function update(on, list, mood, p) {
    near.length = 0;
    if (on) for (const o of list) { if (!o.B || o.bye || o.out || o.gift || o.inCombat || o.fade < .45 || o.wild.stage > 1) continue; const d = Math.hypot(o.b.x - p.x, o.b.z - p.z); if (d < NEAR && Math.abs(o.b.y - p.y) < 6) { o.markAt = d; near.push(o); } }
    near.sort((a, b) => a.markAt - b.markAt); let n = 0;
    for (const o of near) {
      if (n >= MOST) break;
      v.set(o.b.x, o.b.y + Math.max(.6, (o.b.h || .6) * 1.15) + .3, o.b.z).project(w.camera);
      if (v.z > 1 || Math.abs(v.x) > .97 || Math.abs(v.y) > .97) continue;
      let el = pool[n]; if (!el) { el = pool[n] = document.createElement('i'); box.append(el); }
      const m = mood(o), hot = !!o.anger && o.anger.k !== 'home'; n++;
      if (put(el, '_m', m)) { el.innerHTML = MARK[m]; el.className = 'is-' + m; el._h = false; }
      if (put(el, '_h', hot)) el.classList.toggle('is-hot', hot);
      if (put(el, '_o', true)) el.hidden = false;
      el.style.transform = `translate(${Math.round((v.x + 1) * cw / 2)}px,${Math.round((1 - v.y) * ch / 2)}px)`;
      const fade = Math.round(Math.min(1, (NEAR - o.markAt) / 3) * 10) / 10; if (put(el, '_f', fade)) el.style.opacity = fade;
    }
    for (; n < pool.length; n++) if (put(pool[n], '_o', false)) pool[n].hidden = true;
  }
  return { update, tell(o) { told.textContent = name(o.wild) + ' ' + says('red', word); }, dispose() { eye.disconnect(); box.remove(); told.remove(); } };
}
